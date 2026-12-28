export function makeFactory(window,withTypeface){
function createTimefall(canvas, win = window, doc = document) {
// Tiles occupy grid coordinates. Each ferry moves in the same row or column.
// S origin, X portal, * glint, A brass plate, G brass gate, R/r pulse, B sprout,
// T timed plate, Q timed gate, E/e memory plates, P/p memory gates, F/f ferry.
const stages = [
  {
    title:'初次跃迁', hint:'点亮晶石，再跳入光门',
    tip:'点石台即可跳跃，点远处会自动沿路连跳。收齐金色晶石后，进入青色光门。',
    rows:['...#X','...#.','..#*.','..#..','S##..']
  },
  {
    title:'铜铃回响', hint:'踏上铜色开关，落下栅栏',
    tip:'先沿岔路踏上铜色开关，再转身通过栅栏。金色晶石也要带走。',
    rows:['..G#X','..#..','A##..','..*..','S##..']
  },
  {
    title:'静止一瞬', hint:'红刺收起时，点「停时」再通过',
    tip:'看红色圆环的倒计时。刺缩回去时停住世界，你仍然可以走。踩到刺可以倒流。',
    rows:['...#X','...*.','..RR.','..#..','S##..']
  },
  {
    title:'渡云', hint:'跳上蓝色渡台，随它抵达对岸',
    tip:'渡台停靠时可以上下。登上后等它到对面，再点岸边。也可以在停靠时停时。',
    rows:['..*#X','..#..','.....','.....','S#F..'], ferry:{F:[2,2]}
  },
  {
    title:'萌发之桥', hint:'踩铜盘浇灌种子，加速让桥生长',
    tip:'踩铜盘给绿芽供能，按加速使它们迅速长成石台。长成的桥不会消失。',
    rows:['...*X','...B.','..BB.','..#..','S#A..']
  },
  {
    title:'错开的脉搏', hint:'点「局部」再点缩回的刺，单独停住它',
    tip:'两片刺交替出现。先在第一片刺缩回时局部停住它，等第二片也缩回，再停住全局。',
    rows:['..*#X','..r..','..R..','..#..','S##..']
  },
  {
    title:'留在昨天', hint:'站上紫盘，按住倒流离开它，留下影子',
    tip:'踏上紫盘后立刻按住倒流，退回岔路再松开。留在原地的影子可一直压住紫盘。',
    rows:['..P#X','..#..','E##..','..*..','S##..']
  },
  {
    title:'沙漏将尽', hint:'橙盘只开门一瞬，停时能延长它',
    tip:'先取岔路上的晶石，再踏上橙盘。用停时留住倒计时，走过橙门。再踏一次可以重置。',
    rows:['...QX','...#.','.*##.','..#..','S#T..'], timer:78
  },
  {
    title:'春日迟到', hint:'先停时，再让绿芽局部加速',
    tip:'踩橙盘并停时。对绿芽使用两次局部，令它单独加速。等桥长成，再经过橙门。橙盘超时会停止供能。',
    rows:['..Q*X','..#..','..B..','..#..','S#T..'], timer:100
  },
  {
    title:'双向航线', hint:'在两次停靠之间换乘，收齐两枚晶石',
    tip:'第一座渡台向上，第二座渡台向右。中途踩到两颗晶石，注意第二座渡台的停靠位置。',
    rows:['....X','..f..','.**#.','.....','SF...'], ferry:{F:[1,3],f:[4,1]}
  },
  {
    title:'回声渡口', hint:'先过河，再去紫盘上倒流',
    tip:'离开渡台后向左跳到紫盘，按倒流留下影子。若退回此岸，还可以搭渡台重新过河。',
    rows:['..*PX','..#..','E##..','.....','SF...'], ferry:{F:[1,3]}
  },
  {
    title:'穿针引线', hint:'停住刺，让渡台独自加速靠岸',
    tip:'到达第一座渡台前先取晶石。两岸红刺相位相反，用局部先锁住一片，再让渡台送你过岸。',
    rows:['...*X','...r.','.....','.....','S*RF.'], ferry:{F:[3,2]}
  },
  {
    title:'双生影', hint:'紫盘、蓝盘各留一影，第二次别退太远',
    tip:'分别在紫盘和蓝盘轻点倒流，留下两个影子。退到第一个影子出现之前，它会消失。收齐两枚晶石。',
    rows:['...pX','..*P.','E##..','..#*e','S##..']
  },
  {
    title:'逆风生长', hint:'冻结橙盘倒计时，分别唤醒渡台和绿桥',
    tip:'踩橙盘后全局停时，对绿芽和渡台各用两次局部，让它们在静止的世界中加速。',
    rows:['..BQX','..*..','.....','.....','STF..'], ferry:{F:[2,2]}, timer:120
  },
  {
    title:'日轮重启', hint:'两岸各留一影，带着停住的沙漏过桥',
    tip:'紫盘留影后踩橙盘停时，局部加速渡台和芽。过岸后去蓝盘轻点倒流。等刺缩回再穿过三道门。',
    rows:['.PpQX','.B...','.R*e.','E....','STF..'], ferry:{F:[2,3]}, timer:108
  }
];

// One tick is 1/60s. Snapshots include in-flight jumps, queued paths and every
// clock. Visual-only UI fields (selection, hint, menu) stay outside the tape.
const HOP = 22, LIMIT = 12 * 60, DOCK = 98, SAIL = 154, GROW = 330;
const mod = (x,n) => ((x%n)+n)%n;
const ease = v => v*v*(3-2*v);
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
let level, stage, tiles, s, history, rewindOrigin, rewinding, rewindTicks;
let toast='', toastTicks=0, panel='', choosing=false, ripple=null, cleared=0;
let visualTime=0;
try { cleared=Number(win.localStorage.getItem('timefall.medals.v1')) & 32767; } catch {}
function say(msg, ticks=136){ toast=msg; toastTicks=ticks }
function fresh(){
  return {
    tick:0, world:0, rate:1, hero:tiles.findIndex(t=>t.k==='S'), dir:1,
    dest:-1, rest:0, queue:[], gems:0, brass:false, shadow:-1, echo:-1,
    clocks:tiles.map(t=>({time:t.k==='r'?105:0, speed:1})),
    fail:false, win:false
  }
}
function load(index){
  level=clamp(index|0,0,stages.length-1);
  stage=stages[level]; tiles=[];
  stage.rows.forEach((row,y)=>[...row].forEach((k,x)=>{
    if(k!=='.') tiles.push({k,x,y,to:stage.ferry?.[k]});
  }));
  history=[]; s=fresh(); rewindOrigin=-1; rewinding=false; rewindTicks=0;
  panel=''; choosing=false; toastTicks=0; ripple=null;
  layout();
}
function copy(v){
  return {...v,queue:v.queue.slice(),clocks:v.clocks.map(c=>({...c}))};
}
function coord(i, state=s){
  const t=tiles[i];
  if(!t.to)return t;
  let u=state.clocks[i].time % (2*(DOCK+SAIL));
  if(u>DOCK+SAIL)u=2*(DOCK+SAIL)-u+DOCK;
  const a=ease(clamp((u-DOCK)/SAIL,0,1));
  return {x:t.x+(t.to[0]-t.x)*a,y:t.y+(t.to[1]-t.y)*a};
}
function docked(i){
  return !tiles[i].to || s.clocks[i].time%(DOCK+SAIL)<DOCK;
}
function timer(){
  const i=tiles.findIndex(t=>t.k==='T');
  return i<0?0:Math.max(0,s.clocks[i].time);
}
function spike(i){ return s.clocks[i].time%210>=105; }
function active(i){
  return s.hero===i && s.dest===-1;
}
function held(color){
  const blue=color==='e'||color==='p';
  return (blue?s.echo:s.shadow)>=0||tiles.some((t,i)=>t.k===(blue?'e':'E')&&active(i));
}
function open(i){
  switch(tiles[i].k){
    case 'G':return s.brass;
    case 'Q':return timer()>0;
    case 'P':case 'p':return held(tiles[i].k);
    case 'B':return s.clocks[i].time>=GROW;
    default:return true;
  }
}
function collected(i){return !!(s.gems&(1<<i))}
function complete(){return tiles.every((t,i)=>t.k!=='*'||collected(i))}
function independent(i){return 'FfRrBT'.includes(tiles[i].k)}
function targets(){return tiles.map((t,i)=>i).filter(independent)}
function neighbours(i,j){
  if(i===j||!docked(i)||!docked(j))return false;
  const a=coord(i), b=coord(j);
  return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
}
function route(start,end){
  const queue=[[start]], seen=new Set([start]);
  for(const path of queue){
    const head=path[path.length-1];
    if(head===end)return path.slice(1);
    tiles.forEach((t,i)=>{
      if(!seen.has(i)&&open(i)&&neighbours(head,i)){
        seen.add(i);queue.push(path.concat(i));
      }
    })
  }
  return [];
}
function plan(end){
  if(s.fail||s.win||rewinding||panel||!tiles[end])return;
  if(choosing){
    if(!independent(end)){say('请点渡台、红刺、橙盘或绿芽');return}
    const clock=s.clocks[end];
    clock.speed=clock.speed===1?0:clock.speed===0?3:1;
    choosing=false;
    say(['已单独停住 · 再调一次可加速','已跟随全局时间','','已单独加速 · 再调一次可恢复'][clock.speed],105);
    return;
  }
  if(active(end)){
    if(tiles[end].k==='T')s.clocks[end].time=stage.timer;
    s.queue=[];return;
  }
  const path=route(s.dest<0?s.hero:s.dest,end);
  if(!path.length){
    const reason={G:'先踩铜色开关',Q:'需要橙盘的倒计时',P:'紫盘上需要一个影子',p:'蓝盘上需要一个影子',B:'等绿桥长成再跳'};
    say((!open(end)&&reason[tiles[end].k])||'路还不通，等渡台停靠或先开门',105);return;
  }
  s.queue=path;
  toastTicks=0;
}
function beginRewind(){
  if(panel||s.win||rewinding)return;
  if(!history.length){say('已经回到起点');return}
  choosing=false; rewinding=true; rewindTicks=0; toastTicks=0;
  rewindOrigin='Ee'.includes(tiles[s.hero].k)&&active(s.hero)?s.hero:-1;
}
function rewindOne(){
  if(!history.length)return;
  s=history.pop();rewindTicks++;
}
function endRewind(){
  if(!rewinding)return;
  // A short click rewinds one hop rather than a single imperceptible tick.
  while(history.length&&rewindTicks<HOP+2)rewindOne();
  rewinding=false;
  if(rewindOrigin>=0){
    const blue=tiles[rewindOrigin].k==='e';
    if(blue)s.echo=rewindOrigin;
    else s.shadow=rewindOrigin;
    say(blue?'蓝色影子留下了，蓝门已开':'紫色影子留下了，紫门已开');
  }
  // At a branch the current jump finishes, future planned jumps are cancelled.
  s.queue=[];rewindOrigin=-1;
}
function arrive(){
  const i=s.hero;
  switch(tiles[i].k){
    case 'A':s.brass=true;break;
    case 'T':s.clocks[i].time=stage.timer;break;
    case '*':s.gems|=1<<i;break;
    case 'X':
      if(!complete()){say('还需要金色晶石');return}
      s.win=true; cleared|=1<<level;
      try { win.localStorage.setItem('timefall.medals.v1',String(cleared)); } catch {}
      break;
  }
}
function tick(){
  visualTime++;
  if(toastTicks>0)toastTicks--;
  if(panel)return;
  if(rewinding){rewindOne();rewindOne();return}
  if(s.fail||s.win)return;
  history.push(copy(s));
  if(history.length>LIMIT)history.shift();
  s.tick++;s.world+=s.rate;
  const power=s.brass||timer()>0;
  tiles.forEach((t,i)=>{
    const c=s.clocks[i];
    const speed=c.speed===1?s.rate:c.speed;
    if(t.k==='T')c.time=Math.max(0,c.time-speed);
    else if(t.k==='B'){if(power)c.time=Math.min(GROW,c.time+speed)}
    else if(t.to||'Rr'.includes(t.k))c.time+=speed;
  });
  if(s.dest<0&&s.queue.length){
    const j=s.queue.shift();
    if(open(j)&&neighbours(s.hero,j)){
      s.dest=j;s.rest=HOP;
      const a=coord(s.hero), b=coord(j);
      s.dir=(b.x-b.y>a.x-a.y)?1:-1;
    }else{
      s.queue=[]; say('通路变了，等下次机会',75);
    }
  }
  if(s.dest>=0&&--s.rest===0){
    s.hero=s.dest;s.dest=-1;
    if(open(s.hero))arrive();
  }
  if(s.dest<0&&!s.win){
    const i=s.hero;
    if(!open(i)||('Rr'.includes(tiles[i].k)&&spike(i))){
      s.fail=true; choosing=false;toastTicks=0;
    }
  }
}
function action(name,value){
  if(name==='load'){load(value);return}
  if(name==='release'){endRewind();return}
  if(name==='retry'){load(level);return}
  if(name==='next'&&s.win){load((level+1)%stages.length);return}
  if(name==='menu'||name==='help'){
    endRewind();choosing=false; panel=panel===name?'':name;return;
  }
  if(name==='close'){panel='';choosing=false;return}
  if(panel)return;
  if(name==='rewind'){beginRewind();return}
  if(rewinding||s.fail||s.win)return;
  if(name==='stop'||name==='fast'){
    choosing=false;toastTicks=0;
    const n=name==='stop'?0:3;
    s.rate=s.rate===n?1:n;
  }
  if(name==='local'){
    if(!targets().length){say('本关没有可以单独控制的机关');return}
    choosing=!choosing;toastTicks=0
  }
  if(name==='tile')plan(value);
  if(name==='move'){
    const i=s.dest>=0?s.dest:s.hero, a=coord(i);
    const j=tiles.findIndex((_,k)=>{
      const b=coord(k);
      return b.x===a.x+value[0]&&b.y===a.y+value[1];
    });
    if(j>=0)plan(j);
  }
}
function step(n=1){ for(let i=0;i<n;i++)tick() }
function getState(){
  return {level,stage,s:copy(s),tiles:tiles.map((t,i)=>({...t,...coord(i),...point(i),open:open(i),docked:docked(i)})),
    history:history.length,rewinding,choosing,cleared,panel,buttons:buttons.map(b=>({...b}))};
}

// All geometry is in CSS pixels, including hit testing.
const ctx=canvas.getContext('2d');
let pixelCap=2,viewportReady=false;
let c=ctx,W=0,H=0,DPR=1,U=1,R=1,Y=1,ox=0,oy=0,sky,skyX=0,skyY=0,sunR=0,compact=false;
const PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos;
const ivory='#fff4ce', gold='#ffcb77', aqua='#86f8ee', violet='#e4adff', ink='#191630';
const serif='"Songti SC","STSong","SimSun",serif';
const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
function poly(pts,fill,stroke,w=1,closed=true){
  c.beginPath(); c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  if(closed)c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function line(pts,stroke,w=1){poly(pts,null,stroke,w,false)}
function circle(x,y,r,fill,stroke,w=1,start=0,end=TAU){
  if(r<=0)return;
  c.beginPath(); c.arc(x,y,r,start,end);
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function oval(x,y,a,b,col,border,w=1){
  c.save(); c.translate(x,y); c.scale(1,b/a);
  circle(0,0,a,col,border,w);c.restore()
}
function box(x,y,w,h,fill,stroke,width=1){
  if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.strokeRect(x,y,w,h)}
}
function plate(x,y,w,h,r,fill,stroke,width=1){
  poly([x+r,y,x+w-r,y,x+w,y+r,x+w,y+h-r,x+w-r,y+h,x+r,y+h,x,y+h-r,x,y+r],fill,stroke,width);
}
function grad(x1,y1,x2,y2,...colors){
  const g=c.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
function aura(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  box(x-r,y-r,r*2,r*2,g);
}
function label(str,x,y,size,col=ivory,weight=600,align='center',font=sans,max=0){
  c.font=withTypeface(weight+' '+size+'px '+font);
  c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;
  if(max)c.fillText(str,x,y,max);else c.fillText(str,x,y)
}
function gem(x,y,a,b,fill,stroke,width=1){
  poly([x,y-b,x+a,y,x,y+b,x-a,y],fill,stroke,width)
}
function glint(x,y,r,col){
  poly([x-r,y,x-r*.18,y-r*.18,x,y-r*1.55,x+r*.18,y-r*.18,x+r,y,x+r*.18,y+r*.18,x,y+r*1.55,x-r*.18,y+r*.18],col);
}
function rng(seed){
  let q=seed;
  return ()=>{ q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296 }
}
function iso(a){return {px:ox+(a.x-a.y)*R,py:oy+(a.x+a.y)*Y}}
function point(i,state=s){return iso(coord(i,state))}
function layout(){
  if(!tiles||!W)return;
  blocksReady=false;interfaceKey='';
  compact=W>H*1.35&&H<540;
  U=clamp(Math.min(W/390,H/(compact?360:732)),.76,W<H?2.8:1.33);
  const pts=tiles.flatMap(t=>t.to?[t,{x:t.to[0],y:t.to[1]}]:[t]);
  const xx=pts.map(a=>a.x-a.y),yy=pts.map(a=>a.x+a.y);
  const minX=Math.min(...xx),maxX=Math.max(...xx),minY=Math.min(...yy),maxY=Math.max(...yy);
  const roomW=W-(compact?136*U:0),roomH=H-(compact?94:230)*U;
  const hFactor=(maxY-minY+2)*.59+2.53;
  R=Math.min(.953*roomW/(maxX-minX+2),roomH/hFactor,(compact?.153:.137)*H,.135*roomW);
  R=Math.max(R,12);Y=R*.59;
  ox=roomW/2-R*(minX+maxX)/2+(compact?24*U:0);
  oy=H*(compact?.52:W>H?.49:.535)-Y*(minY+maxY)/2;
  skyX=compact?W*.26:W*.5;skyY=H*(compact?.31:W>H?.258:.255);
  sunR=Math.min(.251*W,H*(compact?.215:.148));
}
// Android WebView can attach before layout or briefly lose either dimension
// during rotation. Keep the last good surfaces and resume on the next valid RAF.
function hasViewport(){
  const f=win.frame;
  return win.innerWidth>=1&&win.innerHeight>=1&&(!f||(f.w>=1&&f.h>=1))
}
function prepareViewport(force=false){
  if(!hasViewport()){
    viewportReady=false;prev=0;sampleMs=sampleFrames=0;
    return false;
  }
  const w=win.innerWidth,h=win.innerHeight;
  const scale=Math.min(pixelCap,win.devicePixelRatio||1,2200/Math.max(w,h));
  if(!force&&viewportReady&&w===W&&h===H&&scale===DPR)return true;
  W=w;H=h;DPR=scale;
  canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
  ctx.setTransform(DPR,0,0,DPR,window.frame.x*DPR,window.frame.y*DPR);
  ctx.lineCap='round';ctx.lineJoin='round';
  layout();paintSky();viewportReady=true;
  return true
}
function resize(){if(prepareViewport(true))draw()}

// Sunlit ruins above the cloud sea. Cache only the fixed layers.
function paintSky(){
  const frame=win.frame,sw=W,sh=H;W=frame.w;H=frame.h;skyX+=frame.x;skyY+=frame.y;
  if(!sky)sky=doc.createElement('canvas');
  sky.width=Math.round(W*DPR);sky.height=Math.round(H*DPR);
  c=sky.getContext('2d');c.setTransform(DPR,0,0,DPR,0,0);
  const rand=rng(2048);
  const g=c.createLinearGradient(0,0,0,H);
  ['#18193c','#41487f','#b7739f','#ffa588','#ffdc98','#d590a3','#946495','#583e76','#382951','#211c3f','#17142f'].forEach((v,i)=>g.addColorStop(i/10,v));
  box(0,0,W,H,g);
  aura(skyX,skyY,sunR*2.4,'#ffd181b0');
  for(let i=0;i<195;i++){
    const x=rand()*W,y=rand()*.33*H,a=rand()*U;
    if(a>.82*U)glint(x,y,a*2,'#ffffc9ac'); else circle(x,y,a,'#ffe9b0ab');
  }
  // Layered sky ribbons.
  for(let i=0;i<49;i++){
    const x=rand()*W,y=(rand()*.28+.114)*H,w=W*(rand()*.21+.08);
    poly([x-w,y,x-.36*w,y-U,x,y-1.8*U,x+w,y-3*U,x+.22*w,y+U],i%2?'#ffc29d42':'#fff5ce35')
  }
  function cloud(x,y,u,col,lit){
    const p=[];
    for(let j=-9;j<=9;j++){
      const v=j/9;
      p.push(x+v*u,y-u*.16*(1-Math.abs(v))*(.68+.68*rand())+v*.018*u)
    }
    poly([...p,x+u*.75,y+u*.035,x-u*.65,y+u*.018],col);
    line(p,lit,U*.65)
  }
  for(let i=0;i<37;i++)cloud(rand()*W,H*(.295+rand()*.19),sunR*(rand()+.25),'#fde1a75d','#fff1c481');
  function ruin(x,y,w,h,col,edge){
    // Tall, empty window arches and chipped pinnacles.
    c.save();c.translate(x,y); c.scale(w,w);
    const q=h/w;
    poly([-.46,0,-.42,-q+.55,-.61,-q+.39,-.52,-q+.28,-.25,-q+.17,0,-q-.65,.23,-q+.17,.55,-q+.28,.6,-q+.39,.42,-q+.55,.47,0],col);
    poly([-.42,-q+.57,-.49,-q+.4,-.05,-q+.5,-.11,0,-.42,0],edge);
    line([-.65,-q+.35,0,-q+.44,.65,-q+.35],edge,.057);
    line([0,-q-.5,0,-q-1.16],col,.037);
    gem(0,-q-1.14,.075,.14,col);
    for(const dx of [-.22,.04,.29]){
      poly([dx-.05,-q+1.4,dx-.05,-q+.84,dx,-q+.7,dx+.04,-q+.85,dx+.04,-q+1.4],'#ffdf9b80')
    }
    c.restore()
  }
  function island(x,y,r,col,edge){
    poly([x-r,y,x-r*.87,y-r*.14,x+r*.71,y-r*.13,x+r,y,x+r*.65,y+r*.26,x+r*.44,y+r*.26,x+.29*r,y+r*.88,x+.09*r,y+r*.7,x-.16*r,y+r*1.27,x-.42*r,y+r*.38,x-.62*r,y+r*.68],col);
    poly([x-r,y,x-r*.87,y-r*.14,x+r*.7,y-r*.13,x+r,y,x-r*.21,y-r*.037],edge);
    for(let j=0;j<6;j++){
      const a=x+r*(rand()-.5)*1.35,b=y+r*(.8+rand()*.93);
      line([a,y,a,b],col,.9*U);
      gem(a,b,r*.025,r*.082,edge);
    }
  }
  for(let i=0;i<13;i++){
    const x=W*(i/12+rand()*.05),y=H*(rand()*.1+.47),r=sunR*(rand()*.28+.1);
    ruin(x,y,r*.75,r*(rand()+.68),'#96648e6b','#d482958f');
    island(x,y,r,'#ac739785','#f4b1978f');
  }
  for(let side=0;side<2;side++){
    const x=side?W*.948:W*.076,y=H*(side?.411:.458),r=sunR*(side?.38:.46);
    const col='#734d7b',edge='#ac6689';
    ruin(x,y,r*.63,r*(side?2.02:1.81),col,edge);
    ruin(x+(side?-1:1)*r*.56,y,r*.36,r*1.03,col,edge);
    island(x,y,r,col,edge);
    const x2=side?W*.79:W*.228;
    island(x2,y-H*.096,r*.22,'#a56685','#f9b791');
  }
  for(let i=0;i<24;i++)cloud(rand()*W,H*(.51+rand()*.19),sunR*(rand()+.6),'#c580a0','#f2acaa');
  // Dark foreground cliffs sweep down towards the rewind controls.
  for(let d=0;d<3;d++){
    const p=[0,H];
    for(let i=0;i<=86;i++){
      const k=i/86;
      p.push(k*W,H*(.588+.073*d+.23*sin(k*PI)-.072*rand()));
    }
    p.push(W,H);poly(p,['#715580','#493966','#29284c'][d]);
    for(let i=0;i<48;i++){
      const k=rand(),x=k*W,y=H*(.591+.073*d+.23*sin(k*PI)),a=(rand()*10+1)*U;
      poly([x-a,y,x-a*.58,y-3*a,x-a*.78,y-3*a,x,y-a*6,x+a*.78,y-2*a,x+a*.53,y-2*a,x+a,y],['#715580','#493966','#29284c'][d]);
    }
  }
  box(0,H*.7,W,H*.3,grad(0,H*.7,0,H,'#18153100','#16142f','#13122a'));
  // The face and glow are fixed. Only the clockwork reacts to world time.
  c.save();c.translate(skyX,skyY);c.scale(sunR,sunR);
  aura(0,0,1.7,'#ffe098aa');
  circle(0,0,.842,grad(0,-.94,0,.78,'#ffffd6','#ffedaa','#ffb570'));
  for(const r of [.763,.9,.932,1.055,1.32])circle(0,0,r,null,r===.763?'#df925773':'#ffebad9e',.007);
  c.restore();
  if(frame.y>0){
    const end=frame.y+96*U;
    const dusk=c.createLinearGradient(0,0,0,end);
    dusk.addColorStop(0,'#100b2455');dusk.addColorStop(.72,'#140e32ad');dusk.addColorStop(1,'#140e3200');
    c.fillStyle='#150b27';c.fillStyle=dusk;c.fillRect(0,0,W,end);
  }
  W=sw;H=sh;skyX-=frame.x;skyY-=frame.y;c=ctx;
}
function heavens(){
  c.drawImage(sky,-win.frame.x,-win.frame.y,win.frame.w,win.frame.h);
  const t=s.world*.004, tone=rewinding?'#eeacff':s.rate===0?aqua:s.rate===3?gold:'#fff3b0';
  c.save();c.translate(skyX,skyY);c.scale(sunR,sunR);
  circle(0,0,.842,null,tone,.009);
  c.save();c.rotate(t*.08);
  for(let j=0;j<60;j++){
    c.rotate(TAU/60);
    line([0,-.947,0,j%5?-.982:-1.064],tone,j%5?.009:.024);
    if(j%5===0)gem(0,-1.064,.032,.065,tone);
  }
  c.restore();
  c.save();c.rotate(-.4+t*.125);
  circle(0,0,1.175,null,tone,.009,-.65,1.58);
  circle(0,0,1.175,null,tone,.009,2.4,4.55);
  gem(0,1.175,.045,.09,tone);gem(0,-1.175,.045,.09,tone);
  c.restore();
  // The two hands are driven by the simulated world clock.
  [.91+t*.28,-1.11+t].forEach((a,i)=>{
    c.save();c.rotate(a);const r=i?.742:.542;
    poly([0,.19,-.025,-r*.67,-.049,-r*.71,0,-r,.049,-r*.71,.025,-r*.67],'#c96a48');
    gem(0,-r*.72,.017,.045,tone);c.restore();
  });
  circle(0,0,.081,'#cb704d'); circle(0,0,.044,tone);
  c.save();c.rotate(-.23);
  oval(0,0,1.62,.375,null,'#fff5be99',.026);
  for(let j=0;j<4;j++){
    const a=t*.35+j*PI*.5;
    circle(1.62*cos(a),.375*sin(a),.023,tone);
  }
  c.restore();c.restore();
  if(rewinding||s.rate!==1){
    box(-win.frame.x,-win.frame.y,win.frame.w,win.frame.h,rewinding?'#a259db5b':s.rate===0?'#175ca74b':'#ff903a28');
    c.save();c.translate(skyX,skyY);c.rotate(t*.06);
    for(let j=0;j<67;j++){
      const r=sunR*(1.36+(j*71%97)/30);
      c.rotate(2.042);line([r,0,r+(s.rate===0&&!rewinding?.06:.45)*sunR,0],tone+'77',U*.85)
    }
    c.restore();
  }
}
function dust(){
  const t=s.world;
  for(let i=0;i<55;i++){
    const u=mod(i*.61803-t*(.00034+.000023*(i%11)),1);
    const x=W*mod(i*.33285+sin(u*4.4+i)*.092,1),y=H*u;
    const r=U*(.69+(i%8)*.19);
    if(i%7===0)glint(x,y,r*1.45,'#ffeeb4cd');
    else line([x,y,x+r*.84,y-r*(s.rate===3?4:1.3)],i%2?'#ffb978bf':'#fffec19a',r*.79)
  }
}

const ember='#ff6748', ruby='#ff4065', mint='#6aff93';
function dockRails(){
  tiles.forEach(t=>{
    if(!t.to)return;
    const a=iso(t),b=iso({x:t.to[0],y:t.to[1]});
    const n=Math.round((Math.abs(a.px-b.px)/R)*7);
    line([a.px,a.py,b.px,b.py],'#39577999',U*3);
    for(let j=0;j<=n;j++){
      const u=j/n;
      gem(a.px+(b.px-a.px)*u,a.py+(b.py-a.py)*u,R*.048,R*.033,aqua)
    }
    for(const {px,py} of [a,b])gem(px,py,R*.91,Y*.91,'#31387940',aqua,U*1.2);
  })
}
function tileColor(i){
  const k=tiles[i].k;
  if(k==='B')return mint;
  if('FfX'.includes(k))return aqua;
  if('EP'.includes(k))return violet;
  if('ep'.includes(k))return '#76c9ff';
  if('Rr'.includes(k))return ruby;
  if('TQ'.includes(k))return '#ff8c44';
  if('GA*'.includes(k))return gold;
  return '#fff1bc'
}
// Bake stationary island geometry into a single reusable atlas. Keep per-tile
// draw order so a passing ferry still goes behind nearer stones.
let blocks, blocksReady=false, cells=[];
function bakeBlocks(){
  if(!blocks)blocks=doc.createElement('canvas');
  const w=Math.ceil(R*DPR*2.12)+2,h=Math.ceil(R*DPR*2.74)+2;
  const columns=Math.ceil(Math.sqrt(tiles.length));
  blocks.width=w*columns;blocks.height=h*Math.ceil(tiles.length/columns);
  c=blocks.getContext('2d');
  c.lineJoin='round';c.lineCap='round';
  cells=tiles.map((t,i)=>{
    if(t.to)return null;
    const p=point(i),sx=w*(i%columns),sy=h*Math.floor(i/columns);
    // Keep fractional vertex placement, snap only the transparent cell edges.
    const dx=Math.floor((p.px-1.06*R)*DPR),dy=Math.floor((p.py-.66*R)*DPR);
    c.setTransform(R*DPR,0,0,R*DPR,sx+p.px*DPR-dx,sy+p.py*DPR-dy);
    paintBlock(i);
    return {sx,sy,w,h,x:dx/DPR,y:dy/DPR};
  });
  c=ctx;blocksReady=true;
}
function chunk(i){
  const t=tiles[i],k=t.k;
  const {px:x,py:y}=point(i);
  const cell=cells[i],partly=k==='B'&&!open(i);
  if(cell&&!partly){
    const {sx,sy,w,h}=cell;
    c.drawImage(blocks,sx,sy,w,h,cell.x,cell.y,w/DPR,h/DPR);
  }
  const path=s.queue.includes(i)||s.dest===i;
  const pulse=choosing||(!s.win&&level===0&&k==='*'&&!collected(i));
  if(cell&&!partly&&!path&&!pulse)return;
  c.save();c.translate(x,y);c.scale(R,R);
  if(partly){
    gem(0,0,.937,.56,'#25586f7a',mint,.03);
    const grow=s.clocks[i].time/GROW;
    if(grow>0){
      c.save();c.scale(grow,grow);
      gem(0,0,.913,.54,'#276758',mint,.05);
      c.restore();
    }
    c.restore();return;
  }
  if(t.to)paintBlock(i);
  if(path){
    gem(0,0,.83,.484,'#fff3b88c','#ffffff',.045);
    circle(0,0,.097,'#ffffff');
  }
  if(pulse){
    if(choosing&&!independent(i))gem(0,0,.988,.579,'#34234f84');
    else gem(0,0,.96,.568,null,choosing?aqua:ivory,.061+.019*sin(visualTime*.066));
  }
  c.restore()
}
function paintBlock(i){
  const t=tiles[i],k=t.k, col=tileColor(i);
  const on=t.to||k==='B'||k==='X';
  const r=rng(i+44);
  const h=t.to?.36:.6+r()*.45;
  if(!t.to){
    // Broken crystalline roots tapered towards the cloud layer.
    const off=(r()-.5)*.55;
    poly([-.85,.28,.87,.27,.61,h+.06,.32,h+.16,.18,h+.43,off,h+.72,-.2,h+.31,-.58,h+.21],'#151637');
    for(let j=0;j<4;j++){
      const q=r()-.5;
      poly([q,.51,q+.2,.58,q*.64,h+r()*.63,q*.46,h+.12],j%2?'#44326d':'#211f4c');
    }
    if(i%3===1){
      line([-.38,.64,-.38,h+.82],'#ffd797',.013);
      gem(-.38,h+.85,.054,.125,gold);
      gem(.45,h+.38,.047,.089,'#ffb76d')
    }
  }else{
    aura(0,.36,1.36,'#6cfbff90');
    for(let j=0;j<3;j++)gem(0,.32+j*.182,.76-.21*j,.34-.12*j,'#26cfc7');
  }
  poly([-.976,0,0,.45,0,h+.51,-.925,h],grad(0,.14,0,h+.42,'#795084','#39315c','#221b43'),ink,.042);
  poly([.976,0,0,.45,0,h+.51,.925,h],grad(0,.04,0,h+.42,'#413560','#1d1a42','#181634'),ink,.042);
  for(const d of [-1,1]){
    line([d*.935,h-.1,0,h+.41],on?col:'#b8856f',.022);
    line([d*.958,.226,0,.766],on?col:'#d78850',.041);
    for(let a=0;a<2;a++){
      const u=.26+a*.45;
      poly([u*d,.74-u*.55,(u+.11)*d,.679-u*.55,(u+.11)*d,h+.36-u*.55,u*d,h+.418-u*.55],d>0?'#0f142b':'#342451')
    }
    gem(d*.45,.55+h*.34,.064,h*.224,on?col:'#ffcc8a',ink,.022);
  }
  gem(0,.11,.97,.57,'#774461',ink,.055);
  const tile=on?grad(-1,0,.83,.47,'#e1fff4','#5bccbd','#27759a'):grad(-.58,-.48,.58,.5,'#fff6d3','#eab285','#c98471');
  gem(0,0,.981,.578,tile,'#482847',.037);
  gem(0,-.008,.877,.511,null,on?'#eefcf9':'#fff5ca',.038);
  gem(0,0,.77,.45,null,on?'#359999':'#b77360',.018);
  const styled='XRrBFTfEAQGPep'.includes(k);
  if(!styled){
    gem(0,0,.245,.14,'#d99876','#fff1c3',.024);
    gem(0,0,.117,.071,'#ffe7b9');
    for(const dx of [-1,1])gem(dx*.477,0,.061,.031,'#a85b4a');
  }
  if(k==='B'){
    for(let v=-1;v<=1;v+=.5)leaf(v*.55,.04,v-.09,.24,'#2b8c70');
  }
}
function leaf(x,y,dir,h,color){
  poly([x,y,x+dir*h*.13,y-h*.68,x+dir*h,y-h,x+dir*h*.58,y-h*.31],color)
}
function crystal(i){
  const y=-.45+.061*sin(s.world*.062+i);
  oval(0,.04,.229,.091,'#8743398f');aura(0,y,.88,'#ffe34dcc');
  c.save();c.translate(0,y);
  gem(0,0,.224,.368,'#ffb028','#793527',.074);
  gem(0,0,.224,.368,'#ffb028','#fff6af',.037);
  poly([0,-.35,-.187,0,0,.094,.112,-.062],'#fffbbe');
  poly([0,.345,.193,0,0,.083],'#f77019');
  glint(.25,-.205,.097,'#fffcea');glint(-.3,.125,.058,ivory);c.restore();
}
function portal(){
  const b=complete(), pulse=.5+.5*sin(s.world*.057);
  const light=b?'#a1fff4':'#69e1d2';
  aura(0,-.58,b?1.35:.91,b?'#a2fffae3':'#57fff4ad');
  oval(0,.015,.611,.27,'#123343','#e9ffe1',.035);
  const arch=[-.55,.047,-.55,-.85,-.435,-1.174,0,-1.563,.435,-1.174,.55,-.85,.55,.047];
  poly(arch,'#144355','#352742',.13);
  line(arch,'#ffe09b',.081);
  poly([-.438,.013,-.439,-.785,-.313,-1.125,0,-1.388,.313,-1.125,.439,-.785,.438,.013],grad(0,-1.391,0,0,'#1e4968','#27adae',b?'#d2ffff':'#75f8df'),light,.046);
  for(const d of [-1,1]){
    poly([d*.69,.071,d*.647,-.799,d*.513,-.999,d*.471,.059],'#302344','#ffd083',.038);
    gem(d*.55,-.54,.06,.18,light);
    glint(d*.655,-.82,.064,ivory);
  }
  gem(0,-1.492,.136,.202,'#22d8c4',ivory,.038);
  for(let v=0;v<3;v++){
    const a=mod(v*.333+s.world*.003,1);
    line([-.212*(1-a),-.16-a*.766,0,-.352-a*.821,.212*(1-a),-.16-a*.766],'#d4ffed',.036)
  }
  if(b)glint(0,-.745,.14+pulse*.04,'#f3fff2');
}
function obstacle(i){
  const k=tiles[i].k, clock=s.clocks[i],col=tileColor(i);
  if(k==='*'&&!collected(i))crystal(i);
  if(k==='X')portal();
  if('EPAGTQep'.includes(k)){
    const lit='Ee'.includes(k)?held(k):k==='T'?timer()>0:k==='A'?s.brass:open(i);
    oval(0,0,.66,.371,ink,col,.058);
    oval(0,-.054,.535,.282,lit?col:'#443549',ivory,.038);
    if('AG'.includes(k))gem(0,-.05,.19,.115,lit?ink:col);
    if('EP'.includes(k)){
      for(const d of [-1,1])gem(.14*d,-.05,.114,.151,lit?ink:col);
    }
    if('ep'.includes(k)){
      oval(0,-.052,.279,.143,null,lit?ink:col,.07);
    }
    if('TQ'.includes(k)){
      poly([-.198,-.18,.198,-.18,-.198,.07,.198,.07],lit?ink:col)
    }
    if(!lit&&'QGPp'.includes(k)){
      for(let j=-1;j<=1;j++) {
        const a=j*.256,b=a*.52;
        plate(a-.083,b-.85,.166,.934,.038,ink,col,.036);
        gem(a,b-.637,.067,.106,col)
      }
      line([-.42,-.66,.42,-.207],ink,.165);line([-.42,-.66,.42,-.207],col,.075);
    }
  }
  if('Rr'.includes(k)){
    const up=spike(i);
    gem(0,0,.82,.479,up?'#b6134e':'#5f253f','#ff8290',.045);
    c.save();c.scale(1,.57);
    circle(0,0,.532,null,'#fff5e9',.067,-PI/2,TAU*(1-clock.time%105/105)-PI/2);
    c.restore();
    for(const j of [-1,1,0]){
      const x=j*.244,y=j*.064;
      oval(x,y,.149,.083,ink);
      if(up){
        const h=j?.59:.832;
        poly([x-.122,y,x,y-h,x+.122,y],ruby,'#811643',.035);
        line([x-.091,y-.082,x,y-h],'#fff1ce',.037)
      }else gem(x,y,.078,.045,'#ff6c7e')
    }
  }
  if(k==='B'&&!open(i)){
    const a=clock.time/GROW;
    circle(0,-.091,.323,'#19334c',mint,.022);
    if(a>0)circle(0,-.091,.326,null,ivory,.064,-PI/2,TAU*a-PI/2);
    line([0,.082,0,-.214],mint,.041);
    leaf(0,-.027,-1,.181,mint);leaf(0,-.105,1,.193,mint);
  }
  if(tiles[i].to){
    c.save();c.rotate(tiles[i].to[0]===tiles[i].x?-.53:.53);
    for(const d of [-1,1])line([d*.161,-.16,d*.389,0,d*.161,.16],ink,.071);
    c.restore();
    if(docked(i))gem(0,0,.818,.47,null,ivory,.037)
  }
}
function bunny(t,dir,hop=0,ghost=false,blue=false){
  c.save();c.scale(dir,1);
  const white=blue?'#c2f7ff':ghost?'#f0bcff':'#fff4d4',dark=blue?'#23598c':ghost?'#613a95':'#362243';
  const red=blue?'#47c0ff':ghost?'#ab78e8':'#ff6440';
  const flutter=.075*sin(t*.106);
  const bob=.025*sin(t*.083);
  if(ghost){ c.globalAlpha=.77;aura(0,-.66,1.12,blue?'#71d4ffd0':'#c47fffe1') }
  // Long ears, a dark enamel visor and a scarf caught in the updraft.
  poly([-.18,-.53,-.54,-.514+flutter,-.874,-.77+flutter,-.808,-.559+flutter,-.939,-.478+flutter,-.582,-.27,-.151,-.321],red,dark,.047);
  line([-.696,-.461+flutter,-.645,-.409+flutter],'#ffb457',.061);
  for(const d of [-1,1])oval(.169*d,-.062+hop*.078*d,.133,.105,dark);
  c.translate(0,bob);
  poly([-.204,-.532,-.308,-.145,-.088,-.087,.237,-.116,.195,-.544],dark,dark,.057);
  poly([.092,-.477,-.031,-.196,.116,-.164,.201,-.312],white);
  oval(-.145,-.352,.229,.121,red,dark,.053);
  circle(-.274,-.32,.092,white,dark,.035);
  for(const d of [-1,1]){
    c.save();c.translate(d*.19,-.936);
    c.rotate(d*.21-.136-.1*hop);
    oval(0,-.249,.115,.384,white,dark,.061);
    oval(.01,-.3,.052,.237,'#f59f88'); c.restore()
  }
  oval(-.018,-.765,.446,.432,white,dark,.064);
  oval(.068,-.716,.37,.28,dark);
  for(const d of [-1,1]){
    oval(.089+.143*d,-.739,.042,.088,'#9bfff1');
    circle(.085+.143*d,-.775,.027,'#ffffff')
  }
  gem(-.246,-1.04,.126,.143,'#d5914d',dark,.038);
  gem(-.246,-1.04,.071,.081,ivory);
  line([-.286,-.481,-.126,-.435,.096,-.426,.235,-.465],dark,.174);
  line([-.286,-.481,-.126,-.435,.096,-.426,.235,-.465],red,.101);
  circle(.166,-.4,.07,gold,dark,.029);
  circle(.21,-.296,.085,white,dark,.045);
  c.restore();
}
function playerPos(state){
  const a=point(state.hero,state);
  if(state.dest<0)return {...a,hop:0}
  const b=point(state.dest,state),u=1-state.rest/HOP;
  return {px:a.px+(b.px-a.px)*u,py:a.py+(b.py-a.py)*u,hop:sin(PI*u)}
}
function scene(){
  if(!blocksReady)bakeBlocks();
  dockRails();
  const order=tiles.map((_,i)=>i).sort((a,b)=>point(a).py-point(b).py);
  order.forEach(chunk);
  order.forEach(i=>{
    const {px:x,py:y}=point(i);
    c.save();c.translate(x,y);c.scale(R,R);obstacle(i);
    if(i===s.shadow)bunny(s.tick,1,0,true);
    if(i===s.echo)bunny(s.tick,-1,0,true,true);
    c.restore()
  });
  const pos=playerPos(s);
  if(rewinding){
    for(let j=1;j<=4;j++){
      const st=history[history.length-j*5]; if(!st)continue;
      const p=playerPos(st);
      c.save();c.globalAlpha=.32-j*.056;
      c.translate(p.px,p.py-p.hop*R*.867);c.scale(R,R);bunny(st.tick,st.dir,p.hop);c.restore();
    }
  }
  c.save();c.translate(pos.px,pos.py);c.scale(R,R);
  oval(0,.03,.392-.167*pos.hop,.169-.09*pos.hop,'#36193b86');
  c.translate(0,-pos.hop*.867);
  if(s.fail){c.rotate(.3);aura(0,-.567,1.45,'#ff193aae')}
  bunny(s.tick,s.dir,pos.hop);
  c.restore();
}

let buttons=[];
function hit(name,x,y,w,h,value){
  buttons.push({name,x,y,w,h,value});
}
function glyph(name,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r);
  if(name==='menu'){
    for(const a of [-1,1])for(const b of [-1,1])gem(a*.432,b*.432,.359,.359,col)
  }else if(name==='retry'){
    circle(0,.02,.68,null,col,.16,-2.52,2.711);
    poly([-.855,-.82,-.797,-.15,-.195,-.47],col)
  }else if(name==='help'){
    label('?',0,.08,1.95,col,800,'center','Georgia,serif')
  }else if(name==='close'){
    line([-.565,-.565,.565,.565],col,.159);line([-.565,.565,.565,-.565],col,.159)
  }else if(name==='rewind'||name==='fast'){
    if(name==='rewind')c.scale(-1,1);
    for(const u of [-.721,.023])poly([u,-.647,u+.811,0,u,.647],col)
  }else if(name==='stop'){
    for(const u of [-.51,.17])plate(u,-.64,.34,1.28,.034,col)
  }else if(name==='local'){
    circle(0,0,.684,null,col,.102);
    gem(0,0,.351,.415,col);
    for(let j=0;j<4;j++){c.rotate(PI/2);line([0,.56,0,.918],col,.121)}
  }
  c.restore()
}
function small(name,x,y,r){
  circle(x,y,r,'#1b183cc7','#e7bc8a',U*1.02);
  glyph(name,x,y,r*.691,ivory);
  hit(name,x,y,Math.max(41*U,r*2),Math.max(41*U,r*2))
}
function hud(withTimer=true){
  if(compact)box(0,0,W,93*U,grad(0,0,0,93*U,'#171736a2','#17173600'));
  const y=compact?29*U:44*U;
  const start=compact?30*U:34*U;
  const end=W-(compact?92:0)*U;
  small('menu',start,y,17.5*U);
  label(String(level+1).padStart(2,'0'),start+29*U,y+1*U,30*U,ivory,600,'left','Georgia,serif');
  label('/15',start+66*U,y+5*U,15*U,'#f5d3ad',500,'left','Georgia,serif');
  label(stage.title,start+100*U,y+1*U,17*U,ivory,700,'left',sans,Math.max(54*U,end-start-220*U));
  small('retry',end-79*U,y,17.5*U);
  small('help',end-33*U,y,17.5*U);
  const gems=tiles.map((_,i)=>i).filter(i=>tiles[i].k==='*');
  gems.forEach((i,n)=>{
    const a=start+17*U*n;
    gem(a,y+33*U,5.3*U,8.5*U,collected(i)?gold:'#392b4b',gold,1.25*U);
    if(collected(i))glint(a,y+33*U,3.2*U,ivory);
  });
  const active=rewinding||s.rate!==1;
  if(active){
    const color=rewinding?violet:s.rate===0?aqua:gold;
    const txt=rewinding?'倒流 '+(history.length/60).toFixed(1)+' 秒':s.rate===0?'时间静止':'加速 ×3';
    const x=start+(gems.length*17+54)*U;
    plate(x-51*U,y+22*U,102*U,23*U,6*U,ink,color,1*U);
    label(txt,x,y+34*U,12*U,color)
  }
  if(stage.timer&&withTimer)timerBar()
}
function timerBar(){
  const x=W-(compact?208:116)*U,b=(compact?57:72)*U;
  box(x,b,97*U,7*U,ink,'#ffba7b',1*U);
  box(x,b,97*U*timer()/stage.timer,7*U,'#ff8c44');
}
function notes(){
  let text=stage.hint;
  if(level===0)text=complete()?'点青色光门，穿过日轮':'点金色晶石，沿石台连跳';
  if(s.shadow>=0&&level===6)text='影子压住了紫盘，去找光门';
  if(toastTicks)text=toast;
  if(choosing)text='点编号或按数字键，切换停住、加速、跟随';
  if(rewinding)text=history.length?'松手后从这里继续':'已回到记录起点，松手继续';
  if(s.fail)text='碰到机关了，按住「倒流」回到安全处';
  const y=compact?H-24*U:H-(W>H?129:158)*U;
  const x=compact?W*.5-38*U:W/2;
  const w=Math.min((compact?W-114*U:W-20*U),(text.length*14.5+58)*U);
  const col=s.fail?'#ffb2a4':choosing?aqua:ivory;
  plate(x-w/2,y-17*U,w,34*U,12*U,'#201933e8','#ce9c7966',1*U);
  for(const d of [-1,1])gem(x+(w*.5-12*U)*d,y,2.6*U,4*U,gold);
  label(text,x,y,14.1*U,col,600,'center',sans,w-35*U)
}
let rewindRing;
function drawRing(){
  if(history.length)circle(rewindRing.x,rewindRing.y,rewindRing.r,null,violet,2.64*U,-PI/2,-PI/2+TAU*history.length/LIMIT);
}
function controls(withRing=true){
  const y0=H-(W>H?74:98)*U;
  const d=Math.min(W*.228,89*U);
  const data=[
    ['rewind','按住倒流',violet,rewinding],
    ['stop',s.rate===0?'恢复':'停时',aqua,s.rate===0],
    ['fast',s.rate===3?'常速':'加速',gold,s.rate===3],
    ['local',choosing?'取消':'局部','#f5cfad',choosing]
  ];
  data.forEach(([name,title,col,on],i)=>{
    const x=compact?W-43*U:W/2+(i-1.5)*d;
    const y=compact?H*.49+(i-1.5)*H*.236:y0;
    const r=compact?22*U:Math.min(29.2*U,d*.345);
    c.save();
    if(s.fail&&i!==0)c.globalAlpha=.41;
    if(on||(s.fail&&i===0))aura(x,y,r*1.81,col+'a3');
    circle(x,y,r+2*U,'#0e1028','#a882708c',U);
    circle(x,y,r,on?col:grad(x,y-r,x,y+r,'#443457','#211c37'),col,1.4*U);
    circle(x,y,r-3.4*U,null,on?ink+'94':col+'60',.96*U);
    glyph(name,x,y,r*.562,on?ink:col);
    if(i===0){
      rewindRing={x,y,r:r+2.9*U};
      if(withRing)drawRing()
    }
    label(title,x,y+r+16.5*U,13.4*U,on?col:ivory,600);
    if(!compact&&W>=860)label(['R','空格','F','E'][i],x,y+r+34*U,11*U,'#cfb697',500);
    hit(name,x,y+7*U,compact?68*U:d*.92,compact?H*.23:88*U);
    c.restore()
  })
}
// Reuse two small strips in one surface. Live timer and rewind progress stay
// outside the cache. Landscape side controls and rewind labels use direct paint.
let interfaceSheet,interfaceKey='',hits;
function interfaceLayer(){
  if(compact||rewinding||H<300*U){hud();notes();controls();return}
  const key=[level,s.rate,s.gems,s.shadow,s.fail,choosing,toastTicks?toast:''].join('|');
  const top=Math.ceil(91*U*DPR),bottom=Math.ceil(181*U*DPR);
  const width=Math.ceil(W*DPR),offset=Math.round(H*DPR)-bottom;
  if(key!==interfaceKey){
    if(!interfaceSheet)interfaceSheet=doc.createElement('canvas');
    if(interfaceSheet.width!==width||interfaceSheet.height!==top+bottom){
      interfaceSheet.width=width;interfaceSheet.height=top+bottom;
    }
    c=interfaceSheet.getContext('2d');
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,width,top+bottom);
    c.lineCap='round';c.lineJoin='round';
    c.setTransform(DPR,0,0,DPR,0,0);
    hud(false);
    c.setTransform(DPR,0,0,DPR,0,top-offset);
    notes();controls(false);
    c=ctx;
    hits=buttons;interfaceKey=key;
  }
  buttons=hits;
  c.drawImage(interfaceSheet,0,0,width,top,0,0,width/DPR,top/DPR);
  c.drawImage(interfaceSheet,0,top,width,bottom,0,offset/DPR,width/DPR,bottom/DPR);
  if(stage.timer)timerBar();
  drawRing();
}
function badge(i){
  const p=point(i);
  return {x:p.px+.462*R,y:p.py+.388*R,r:clamp(R*.222,9*U,13*U)}
}
function modifiers(){
  let n=0;
  tiles.forEach((t,i)=>{
    if(!independent(i))return;
    n++;
    const speed=s.clocks[i].speed;
    if(!choosing&&speed===1)return;
    const {x,y,r}=badge(i);
    const col=speed===1?ivory:speed===0?aqua:gold;
    circle(x,y,r,ink,col,1.3*U);
    if(choosing)label(String(n),x,y+.03*r,r*1.35,col,700,'center','Arial,sans-serif');
    else glyph(speed===0?'stop':'fast',x,y,r*.69,col)
  })
}
function menu(){
  const u=Math.min(U,W/373,H/(panel==='menu'?408:418));
  const w=344*u, h=(panel==='menu'?360:386)*u;
  const x=W/2,y=H/2-h/2;
  box(-win.frame.x,-win.frame.y,win.frame.w,win.frame.h,'#0f0b29af');
  plate(x-w/2,y,w,h,22*u,grad(x,y,x,y+h,'#352649','#18172f'),gold,1.5*u);
  plate(x-w/2+6*u,y+6*u,w-12*u,h-12*u,19*u,null,'#d1a47955',u);
  small('close',x+w/2-32*u,y+32*u,14*u);
  if(panel==='menu'){
    label('时 序 图',x,y+40*u,22*u,ivory,700,'center',serif);
    label('已完成 '+stages.filter((_,i)=>cleared&(1<<i)).length+' / 15',x,y+74*u,13*u,gold);
    for(let j=0;j<15;j++){
      const X=x+(j%5-2)*58*u, Y=y+(126+Math.floor(j/5)*66)*u;
      const a=cleared&(1<<j), here=j===level;
      const col=here?ivory:a?aqua:'#daba9b';
      plate(X-24*u,Y-25*u,48*u,50*u,9*u,here?'#845c51':'#25203d',col,here?1.9*u:1*u);
      label(String(j+1).padStart(2,'0'),X,Y-3*u,19*u,col,700,'center','Georgia,serif');
      if(a)gem(X,Y+15*u,4*u,5.6*u,aqua);
      hit('load',X,Y,57*u,64*u,j)
    }
    label('轻点任意关卡进入',x,y+320*u,13*u,'#d6c0c2')
  }else{
    label(stage.title,x,y+40*u,21*u,ivory,700,'center',serif);
    let rows=[],part='';
    for(const ch of stage.tip){
      part+=ch;
      if(part.length>=19){rows.push(part);part=''}
    }
    if(part)rows.push(part);
    rows.forEach((str,j)=>label(str,x-140*u,y+(80+24*j)*u,14*u,gold,600,'left',sans,280*u));
    line([x-136*u,y+171*u,x+136*u,y+171*u],'#cfac8677',u);
    ['点石台连跳，收齐晶石后进入光门。','停时和加速对角色无效，再点恢复。','局部后点机关，切换停住、加速、跟随。','按住倒流，最多可回到 12 秒前。'].forEach((str,j)=>{
      label(str,x-140*u,y+(194+26*j)*u,13*u,ivory,500,'left',sans,280*u)
    });
    label('方向键移动  ·  R 倒流  ·  空格停时',x,y+326*u,12.5*u,aqua);
    label('F 加速  ·  E 局部  ·  Z 重试',x,y+348*u,12.5*u,aqua);
  }
}
function victory(){
  const u=Math.min(U,H/315,W/335),x=W/2,y=H/2,final=level===14;
  box(-win.frame.x,-win.frame.y,win.frame.w,win.frame.h,'#16103699');
  plate(x-148*u,y-115*u,296*u,230*u,28*u,grad(0,y-120*u,0,y+120*u,'#473157','#17152f'),gold,1.5*u);
  aura(x,y-91*u,80*u,'#ffcb615e');
  glint(x,y-96*u,22*u,ivory);
  label(final?'日轮重启':'穿越成功',x,y-43*u,25*u,ivory,700,'center',serif);
  label(final?'时序图已更新':'第 '+(level+2)+' 关  ·  '+stages[level+1].title,x,y-7*u,14*u,gold);
  plate(x-88*u,y+18*u,176*u,41*u,12*u,aqua);
  label(final?'查看时序图':'下一关',x,y+39*u,16*u,ink);
  hit(final?'menu':'next',x,y+39*u,182*u,47*u);
  label('重新挑战',x,y+84*u,14*u,ivory);
  hit('retry',x,y+85*u,137*u,39*u)
}
function draw(clean=false){
  if(!prepareViewport())return;
  heavens();scene();dust();
  if(clean)return;
  buttons=[];
  if(panel){menu();return}
  if(s.win){victory();return}
  modifiers();interfaceLayer();
  if(ripple){
    const u=(visualTime-ripple.start)/24;
    if(u>=1)ripple=null;
    else circle(ripple.x,ripple.y,7*U+21*u*U,null,'#fff8cf',2.5*(1-u)*U)
  }
}

let heldId=null,frameId=null,prev=0,debt=0;
let sampleMs=0,sampleFrames=0;
function shouldResize(delta){
  // Native owns its backing store. In the standalone page, lower resolution
  // once if a full active window stays below 32 Hz. Never change tick timing.
  if(win.frame||DPR<=1.5)return false;
  if(!delta||delta>250||panel||s.fail||s.win){sampleMs=sampleFrames=0;return false}
  sampleMs+=delta;sampleFrames++;
  if(sampleMs<1800)return false;
  const slow=sampleFrames*1000<sampleMs*32;
  sampleMs=sampleFrames=0;
  if(slow)pixelCap=1.5;
  return slow;
}
function pointerDown(e){
  if(!viewportReady||!hasViewport()||e.button>0||heldId!==null)return;
  const x=e.clientX,y=e.clientY;
  const b=buttons.find(item=>Math.abs(item.x-x)<=item.w/2&&Math.abs(item.y-y)<=item.h/2);
  if(b){
    if(b.name==='rewind'){
      heldId=e.pointerId??0;
      if(e.isTrusted&&canvas.setPointerCapture&&e.pointerId!=null)canvas.setPointerCapture(e.pointerId);
    }
    action(b.name,b.value);
    draw();return;
  }
  if(panel||s.win||s.fail||rewinding)return;
  if(choosing){
    const target=targets().find(i=>{
      const b=badge(i);
      return (x-b.x)**2+(y-b.y)**2<=(b.r*1.32)**2;
    });
    if(target!==undefined){action('tile',target);return}
  }
  let best=-1,dist=1.246;
  tiles.forEach((t,i)=>{
    if(choosing&&!independent(i))return;
    const p=point(i);
    const score=Math.abs(x-p.px)/R+Math.abs(y-p.py)/Y;
    if(score<dist){best=i;dist=score}
  });
  if(best<0)tiles.forEach((t,i)=>{
    if(choosing&&!independent(i))return;
    const p=point(i),dx=(x-p.px)/R,dy=(y-p.py)/R;
    if(t.k==='X'&&Math.abs(dx)<.68&&dy>=-1.63&&dy<.112)best=i;
    else if(Math.abs(dx)<.78&&dy>=-.752&&dy<.642&&best<0)best=i;
  });
  if(best>=0){
    ripple={x,y,start:visualTime};action('tile',best);
  }
}
function release(e){
  if(heldId===(e.pointerId??0)){heldId=null;endRewind()}
}
function keyDown(e){
  const k=(e.key||'').toLowerCase();
  const dirs={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
  const shortcuts={r:'rewind',' ':'stop',f:'fast',e:'local',z:'retry',m:'menu',escape:'close','?':'help'};
  if(s.win&&k==='enter'){action(level===14?'menu':'next');return}
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(choosing&&/^[1-9]$/.test(k)){action('tile',targets()[Number(k)-1]);return}
  if(dirs[k])action('move',dirs[k]);else if(shortcuts[k])action(shortcuts[k]);else return;
  if(e.preventDefault)e.preventDefault();
}
function keyUp(e){
  if((e.key||'').toLowerCase()==='r')endRewind()
}
function frame(t){
  if(!viewportReady||!hasViewport()||W!==win.innerWidth||H!==win.innerHeight){
    resize();
    prev=viewportReady?t:0;
    frameId=win.requestAnimationFrame(frame);
    return;
  }
  const delta=prev?t-prev:0;
  debt+=clamp(delta,0,100)*.06;
  prev=t;
  const n=Math.floor(debt);
  if(n){step(n);debt-=n}
  if(shouldResize(delta))resize();
  else if(n)draw();
  frameId=win.requestAnimationFrame(frame)
}
function start(){
  if(frameId===null){prev=debt=0;frameId=win.requestAnimationFrame(frame)}
}
function stop(){
  if(frameId!==null){win.cancelAnimationFrame(frameId);frameId=null}
}
load(0);resize();
canvas.addEventListener('pointerdown',pointerDown);
canvas.addEventListener('pointerup',release);
canvas.addEventListener('pointercancel',release);
win.addEventListener('resize',resize);
win.addEventListener('keydown',keyDown);
win.addEventListener('keyup',keyUp);
win.addEventListener('blur',()=>{heldId=null;endRewind();prev=0});
return {draw,step,action,getState,resize,start,stop,load}

}

return createTimefall;
}
