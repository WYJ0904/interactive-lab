/* Browser plugin not available. This suite drives offline index.html files directly in real, isolated browsers.
   No test hooks change application state. The only writes are pointer, keyboard, touch and browser navigation.
   The Douyin packages are tested separately with the official CLI. */
const fs=require('node:fs'), assert=require('node:assert/strict'), {join,resolve}=require('node:path'),
  {pathToFileURL}=require('node:url'),crypto=require('node:crypto'),sharp=require('sharp'),pw=require(process.env.QA_PLAYWRIGHT||'playwright');
const work=__dirname, games=require('./projects.cjs');
const [ids='all',mode='touch',which='chrome',tag='pilot']=process.argv.slice(2);
const out=join(work,'results','web',tag,which,mode);
fs.mkdirSync(out,{recursive:true});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const engine=which==='chrome'||which==='edge'?'chromium':which;
const mobile=mode!=='desktop'&&mode!=='performance';
const sizes={touch:[390,844,2],desktop:[1440,900,1],narrow:[320,568,2],land:[844,390,2],tablet:[768,1024,1.5],performance:[1920,1080,1],challenges:[390,844,1],presets:[390,844,1]};
const launch=async()=>pw[engine].launch({headless:true,...(engine==='chromium'?{channel:which==='edge'?'msedge':'chrome'}:{})});
const pick=(id)=>games.filter(p=>id==='all'||id.split(',').includes(p.id));
function pageState(p,id){
 if(id==='chain')return p.evaluate(()=>chainLab.state());
 if(id==='timefall')return p.evaluate(()=>game.getState());
 if(id==='traffic')return p.evaluate(()=>({...game.state(),...game.bounds()}));
 return p.evaluate(()=>game.state());
}
async function verify(b,item){
 const {id}=item,[width,height,dpr]=sizes[mode];
 const input=join(work,'..',item.folder.slice(3).toLowerCase(),'index.html'),url=pathToFileURL(input).href,sha256=hash(fs.readFileSync(input));
 const ctx=await b.newContext({viewport:{width,height},screen:{width,height},isMobile:mobile&&engine!=='firefox',deviceScaleFactor:dpr,hasTouch:mobile,offline:true,locale:'zh-CN',serviceWorkers:'block'});
 const p=await ctx.newPage(), state=()=>pageState(p,id),data={id,title:item.title,sha256,engine:which,version:b.version(),mode,viewport:[width,height,dpr],touch:mobile,offline:true,requests:[],issues:[],checks:[],images:[],actions:[]};
 p.setDefaultTimeout(25000);
 p.on('request',r=>{if(r.url()!==url)data.requests.push(r.url().slice(0,100))});
 p.on('console',m=>{if(['warning','error'].includes(m.type()))data.issues.push({level:m.type(),text:m.text().slice(0,360)})});
 p.on('pageerror',err=>data.issues.push({level:'uncaught',text:String(err.stack||err).slice(0,490)}));
 const check=(value,label,info)=>{assert.ok(value,label+' '+JSON.stringify(info));data.checks.push({label,...(info!=null?{info}:{} )})};
 const delay=ms=>p.waitForTimeout(ms);
 const visual=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 const save=async name=>{
  const filename=id+'-'+name+'.png', buf=await p.screenshot({path:join(out,filename),timeout:45000});
  const {data:rgb}=await sharp(buf).removeAlpha().resize(72,72).raw().toBuffer({resolveWithObject:true});
  const palette=new Set();for(let j=0;j<rgb.length;j+=3)palette.add((rgb[j]>>3)*1024+(rgb[j+1]>>3)*32+(rgb[j+2]>>3));
  if(name==='start')check(palette.size>40,'首帧有完整绘制',{colors:palette.size});
  data.images.push({filename,sha256:hash(buf),palette:palette.size});
 };
 async function xy(name,value,frac=.5){
  const st=await state();
  const list=st.taps||st.buttons||st.controls||[];
  const v=[...list].reverse().find(b=>b.name===name&&(value===undefined||(id==='chain'?b.arg:b.value)===value));
  if(!v){
   if(id==='timefall'){
    const t=st.tiles.find(t=>t.k===name);
    if(t)return [t.px,t.py];
   }
   throw Error(id+' no visible '+name+' '+value+' in '+list.map(x=>x.name).join(','));
  }
  return id==='timefall'?[v.x,v.y]:[v.x+v.w*frac,v.y+v.h*.5];
 }
 async function point(x,y){
   const size=p.viewportSize();
   assert.ok(x>0&&x<size.width&&y>0&&y<size.height,'out of view '+[x,y]);
   if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
   await visual();
 }
 async function tap(name,value,frac){
   const a=await xy(name,value,frac);
   data.actions.push([name,value,...a.map(Math.round)]);await point(...a);
 }
 async function key(s){data.actions.push(['key',s]);await p.keyboard.press(s);await visual()}
 const wait=async(fn,ms=12500)=>{const end=Date.now()+ms;let v;while(Date.now()<end){v=await state();if(fn(v))return v;await delay(88)}throw Error('State timeout '+String(fn)+' on '+id+' / '+JSON.stringify({time:v?.time,stage:v?.level,won:v?.won,wins:v?.wins,mode:v?.mode,depth:v?.depth,tick:v?.tick}))};
 const drag=async(a,b)=>{
   data.actions.push(['drag',a.map(Math.round),b.map(Math.round)]);
   if(mobile&&engine==='chromium'){
     const session=await ctx.newCDPSession(p);
     const motion=(t,points)=>session.send('Input.dispatchTouchEvent',{type:t,touchPoints:points});
     await motion('touchStart',[{x:a[0],y:a[1],id:1}]);
     for(let i=1;i<=7;i++)await motion('touchMove',[{x:a[0]+(b[0]-a[0])*i/7,y:a[1]+(b[1]-a[1])*i/7,id:1}]);
     await motion('touchEnd',[]);await session.detach();
   }else{
    await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:10});await p.mouse.up();
   }
   await visual();
 };
 const timeMeasure=async(ms=4000)=>p.evaluate(target=>new Promise(resolve=>{
   let start,last;const intervals=[];
   const tick=t=>{if(start==null)start=t;if(last!=null)intervals.push(t-last);last=t;
     if(t-start<target)return requestAnimationFrame(tick);
     intervals.sort((a,b)=>a-b);
     resolve({frames:intervals.length,elapsed:t-start,hz:intervals.length*1000/(t-start),p50:intervals[Math.floor(intervals.length*.5)],p95:intervals[Math.floor(intervals.length*.95)],over50:intervals.filter(x=>x>50).length});
   };
   requestAnimationFrame(tick);
 }),ms);
 const roadPoint=async n=>point(...(await state()).points[n]);
 const setLight=async(n,ew,ns)=>{
   await roadPoint(n);
   await tap('ew',undefined,(16+277*(ew-3)/21)/310);
   await tap('ns',undefined,(16+277*(ns-3)/21)/310);
   const node=(await state()).nodes[n];assert.equal(node.ew,ew);assert.equal(node.ns,ns);
   await tap('ok');
 };
 const world=async(x,y)=>{let board=(await state()).board;return [board.x+x*board.s,board.y+y*board.s]};
 try{
  await p.goto(url,{waitUntil:'load'});await visual();
  const pageInfo=await p.evaluate(()=>{const c=document.querySelector('canvas'),r=c?.getBoundingClientRect();
   return {title:document.title,canvasCount:document.querySelectorAll('canvas').length,bodyText:document.body.innerText.slice(0,130),
     width:innerWidth,height:innerHeight,clientW:r?.width,clientH:r?.height,renderW:c?.width,renderH:c?.height,overflow:document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1}});
  data.page=pageInfo;
  check(p.url()===url&&pageInfo.title.includes(item.title),'本地文件和页面标题');
  check(pageInfo.canvasCount===1&&pageInfo.renderW>0&&pageInfo.renderH>0&&!pageInfo.bodyText,'单一主画布且无错误浮层',pageInfo.bodyText);
  check(Math.abs(pageInfo.clientW-width)<=1&&Math.abs(pageInfo.clientH-height)<=1&&!pageInfo.overflow,'画布铺满且无溢出',[pageInfo.clientW,pageInfo.clientH]);
  await delay(id==='cosmic'?1250:400);
  await save('start');
  if(mode==='performance'){
    if(id==='chain')await tap('play');
    if(id==='colony'){await tap('settings');await tap('startRed',320);await tap('startBlue',320);await tap('reset');data.population=(await state()).population}
    await delay(800);data.sample=await timeMeasure(6500);
    await save('active');
  }else if(mode==='challenges'&&id==='traffic'){
    data.challenge=[];
    for(let j=0;j<5;j++){
      await tap('scenes');await tap('scene'+j);await tap('pause');
      if(j===0)await setLight(17,18,3);
      if(j===2){await setLight(12,3,21);await setLight(22,3,21);}
      if([1,3,4].includes(j)){
        await tap('tool1');
        const roads=({1:[[16,18],[26,28]],3:[[32,30],[32,34],[30,15],[34,19]],4:[[15,0],[0,4],[4,34],[30,34],[30,15]]})[j];
        for(const [x,y] of roads){await roadPoint(x);await roadPoint(y);}
      }
      const before=await state();
      check(before.paused&&!before.blocked&&before.gain===100,'改造方案与车流 '+(j+1));
      await tap('speed');await tap('speed');await tap('pause');
      const s=await wait(s=>s.won,46000);
      check(s.ix===j&&s.gain===100&&s.dropped===0&&s.completed>0,'真实路网挑战达标 '+(j+1));
      data.challenge.push({name:s.title,elapsed:s.timePlayed,percent:s.metrics.jam,goal:s.goal,finished:s.completed,queued:s.queue});
      await save('solved-'+(j+1));
    }
  }else if(mode==='presets'&&id==='chain'){
    data.presets=[];
    for(let i=0;i<6;i++){
     await tap('scenes');await tap('preset',i);await tap('play');
     let s=await wait(s=>s.wins>0,33000);
     if(s.mode==='play')await tap('play');s=await state();
     data.presets.push({title:s.title,tick:s.tick,hits:s.hits,total:s.parts.length,contacts:s.contacts,wins:s.wins});
     check(s.chosen===i&&s.wins===1&&s.contacts>0,'实际点击启动并触发终点 '+(i+1));
     await save('finish-'+(i+1));await tap('reset');
    }
  }else if(['land','narrow','tablet'].includes(mode)||which==='webkit'||which==='firefox'){
    if(id==='traffic'){await tap('pause');check((await state()).paused,'触摸暂停');await tap('scenes');check((await state()).veil==='scenes','打开场景表');}
    if(id==='chain'){await tap('play');await wait(s=>s.contacts>0);await tap('play');check((await state()).mode==='pause','真实碰撞后暂停');}
    if(id==='timefall'){await tap('stop');check((await state()).s.rate===0,'触摸停止时间');await tap('menu');check((await state()).panel,'打开时序图');}
    if(id==='colony'){await tap('pause');check((await state()).paused,'暂停蚁群');await tap('settings');check((await state()).panel==='settings','打开实验设置');}
    if(id==='cosmic'){await tap('seed');check((await state()).dialog==='seed','打开种子面板');}
    await save('controls');
  }else await play({p,id,width,height,mobile,state,check,save,tap,point,xy,key,drag,wait,visual,delay,world,roadPoint,setLight,data,timeMeasure});
  check(data.requests.length===0,'无外部请求或外部文件',data.requests);
  check(data.issues.length===0,'无页面异常、警告和错误',data.issues);
  check(sha256===hash(fs.readFileSync(input)),'全程相同 HTML');
  data.ok=true;
 }catch(error){
  data.ok=false;data.error=String(error.stack||error);console.error('FAIL',id,mode,data.error.slice(0,720),data.issues.slice(0,2));
  await save('at-error').catch(()=>{});process.exitCode=1;
 }finally{
  fs.writeFileSync(join(out,id+'.json'),JSON.stringify(data,null,2));await ctx.close();
  console.log(id,mode,data.ok,data.checks.length,'checks,',data.actions.length,'inputs',data.sample?.hz||'');
 }
}
const play=require('./play.cjs');
(async()=>{const browser=await launch();try{for(let p of pick(ids))await verify(browser,p)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
