const {chromium} = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const products = require('./products.json');
const projectRoot = path.join(__dirname, '..');
const assert = require('node:assert/strict');
const out = path.join(__dirname,'evidence');
fs.mkdirSync(out,{recursive:true});
const save = (file,obj) => {fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(obj,null,2))};
async function launch(edge=false,args=[]) {
  return chromium.launch({executablePath:edge?process.env.EDGE_EXE:process.env.CHROME_EXE,headless:true,args:['--no-first-run','--disable-background-networking','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling',...args]});
}
const wait = ms => new Promise(r=>setTimeout(r,ms));
async function open(browser,p,width=390,height=844,dpr=1,touch=width<620,dev=true,file=path.join(projectRoot,p.id.slice(3),'index.html')) {
  if (dev) {
    const source = fs.readFileSync(file, 'utf8');
    const html = source.replace('app = createApp(host);', '$& window.__app = app;')
      .replace('lastPaint = t;', 'window.__painted = (window.__painted || 0) + 1; $&');
    assert.ok(html.includes('window.__app = app;') && html.includes('window.__painted'));
    file = path.join(out,p.id,'developer.html');
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, html);
  }
  const ctx=await browser.newContext({viewport:{width,height},offline:true,isMobile:touch,hasTouch:touch,deviceScaleFactor:dpr,locale:'zh-CN',acceptDownloads:true});
  const page=await ctx.newPage();
  const errors=[],warnings=[],network=[],events=[];
  page.on('pageerror',e=>errors.push(String(e.stack||e)));
  page.on('console', c=>{ if(c.type()==='error')errors.push(c.text()); if(c.type()==='warning')warnings.push(c.text()) });
  page.on('crash',()=>errors.push('crash'));
  page.on('request',r=>{ if(!/^(data:|file:|blob:)/.test(r.url())) network.push(r.url()) });
  const url = pathToFileURL(file).href+(dev?'?qa':'');
  await page.goto(url,{waitUntil:'load'});
  const flush=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await flush();
  const dir=path.join(out,p.id);fs.mkdirSync(dir,{recursive:true});
  const snap=async (name,scale='css')=>{const f=path.join(dir,name+'.png');await page.screenshot({path:f,scale,timeout:20000});return f};
  const state=()=>page.evaluate(()=>window.__app?.debug?.());
  const hit=async(x,y,name='')=>{assert(x>=0&&y>=0&&x<=page.viewportSize().width&&y<=page.viewportSize().height, name+' outside viewport at '+x+','+y); events.push({input:touch?'touch':'mouse',x,y,name}); if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);await flush()};
  let cdp;
  const sendTouch=async (type,pts)=>{cdp??=await ctx.newCDPSession(page); await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i+1,radiusX:3,radiusY:3,force:1}))})};
  const drag = async (x,y,u,v,steps=10)=>{
    events.push({input:touch?'touch-drag':'mouse-drag',x,y,u,v});
    if(touch){await sendTouch('Start',[[x,y]]);for(let i=1;i<=steps;i++)await sendTouch('Move',[[x+(u-x)*i/steps,y+(v-y)*i/steps]]); await sendTouch('End',[])}
    else {await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(u,v,{steps});await page.mouse.up()}
    await flush();
  };
  const audit=async()=>page.evaluate(()=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect();return {outer:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],canvas:[r.x,r.y,r.width,r.height],buffer:[c.width,c.height],dpr:devicePixelRatio,online:navigator.onLine,resources:performance.getEntriesByType('resource').map(v=>v.name)}});
  const result=()=>({id:p.id,width,height,dpr,touch,network,errors,warnings,events});
  const verify=()=>{assert.deepEqual(network,[]);assert.deepEqual(errors,[])};
  return {page,ctx,state,errors,warnings,network,events,dir,hit,flush,snap,drag,sendTouch,audit,verify,result,close:()=>ctx.close()};
}
module.exports={launch,open,save,out,wait,products,projectRoot,assert,fs,path};
if (require.main===module) (async()=>{
  const ids=process.argv.slice(2);const browser=await launch();
  try{for(const p of products.filter(p=>ids.includes(p.id))){
    const all=[];
    for(const [w,h,dpr,touch] of [[390,844,2,true],[1366,768,1,false],[320,568,2,true],[812,375,2,true]]){
      const q=await open(browser,p,w,h,dpr,touch);
      await wait(420);await q.snap('first-'+w);
      const row={...q.result(),metrics:await q.audit(),debug:await q.state()};
      console.log(p.id,w,'errors',row.errors,'network',row.network);
      all.push(row);await q.close();
    }
    save(path.join(out,p.id,'first.json'),all);
  }} finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

