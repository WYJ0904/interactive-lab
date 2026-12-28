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
