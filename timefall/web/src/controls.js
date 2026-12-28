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
