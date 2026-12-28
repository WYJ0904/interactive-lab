import {createSurface} from './surface.js';
import {pointerToCanvasUV} from './pointer-coordinates.js';
import {resolveSafeRegions,safeBox,isPointInteractive} from './safe-layout.js';
import {createFeed} from './scenes/feed.js';
import {edition} from './edition.js';

const markReady=dy.deferFeedReady();
const canvas=document.createElement('canvas');
document.body.appendChild(canvas);
canvas.width=Math.max(1,Math.round(window.innerWidth*Math.min(window.devicePixelRatio||1,2.5)));
canvas.height=Math.max(1,Math.round(window.innerHeight*Math.min(window.devicePixelRatio||1,2.5)));
let entering=false,ready=false,cached=null,selection=0,sub=null;
let scene=null,desired='feed',snapshot=null,regions=null,visible=false;
const adapter={
  platform:'mobile',font:'sans-serif',
  canvas(){return document.createElement('canvas');},
  read(key){return localStorage.getItem(key);},
  write(key,data){localStorage.setItem(key,data);},
  share(){return Promise.resolve(false);},
  vibrate(){if(typeof dy.vibrateShort==='function')dy.vibrateShort({});},
  open(){
    if(entering||desired!=='feed')return;
    entering=true;
    dy.enterDetail().catch(e=>console.warn('未能打开详情',String(e))).finally(()=>{entering=false;});
  },
  ready(){
    if(ready)return;
    markReady();ready=true;
    if(desired==='feed')getDetail().catch(e=>console.warn('详情预加载失败',String(e)));
  }
};
try{
  if(typeof dy.loadFont==='function'){
    const name=dy.loadFont('fonts/lab.otf');
    if(name)adapter.font=JSON.stringify(name)+', sans-serif';
  }
}catch(e){ console.warn('字体加载失败，使用系统字体',String(e)); }
const player=createSurface(canvas,edition,adapter);
const feed=createFeed(player,adapter.open);
function getDetail(){
  if(!cached)cached=import('./scenes/detail.js').then(module=>module.createDetail(player))
    .catch(e=>{cached=null;throw e;});
  return cached;
}
function layout(){
  if(!scene)return;
  const w=window.innerWidth,h=window.innerHeight;
  if(w<=0||h<=0)return;
  regions=resolveSafeRegions({left:0,top:0,right:w,bottom:h},snapshot,desired);
  const box=safeBox(regions,snapshot,desired,{minWidth:Math.min(w*.48,180),minHeight:Math.min(h*.4,310)})
    ||safeBox(regions,snapshot,desired);
  if(box){
    // The sound control floats over the lower right corner in the detail player.
    if(desired==='detail')box.bottom-=Math.min(44,(box.bottom-box.top)*.075);
    player.layout(w,h,window.devicePixelRatio||1,box,scene);
  }
}
function mount(next){
  scene=next;
  layout();
  player.visible(visible);
  player.invalidate();
}
function lifecycle(state){
  visible=state.visible!==false&&state.type!=='hide';
  if(!visible){player.visible(false);return;}
  const name=state.scene==='detail'?'detail':'feed';
  if(scene&&name===desired){player.visible(true);layout();return;}
  desired=name;
  const id=++selection;
  player.visible(false);scene=null;
  if(name==='feed')mount(feed);
  else getDetail().then(next=>{if(id===selection)mount(next);}).catch(e=>{
    if(id!==selection)return;
    console.error('详情载入失败',String(e));
    const ctx=canvas.getContext('2d'),d=canvas.width/window.innerWidth;
    ctx.setTransform(d,0,0,d,0,0);ctx.fillStyle=edition.bg;ctx.fillRect(0,0,window.innerWidth,window.innerHeight);
    ctx.font='16px '+adapter.font;ctx.textAlign='center';ctx.fillStyle=edition.accent;
    ctx.fillText('点按重试',window.innerWidth/2,window.innerHeight/2);
  });
}
const activeIds=new Set();
for(const kind of ['down','move','up','cancel']){
  canvas.addEventListener('pointer'+kind,e=>{
    if(!visible)return;
    if(!scene){if(kind==='up'&&!cached)lifecycle({scene:desired,visible:true});return;}
    const uv=pointerToCanvasUV(e,canvas);
    const id=Number.isFinite(e.pointerId)?e.pointerId:1;
    const x=uv?uv.x*window.innerWidth:0,y=uv?uv.y*window.innerHeight:0;
    if(kind==='down'){
      if(!uv||!regions||!isPointInteractive({x,y},regions))return;
      activeIds.add(id);
    }else if(!activeIds.has(id))return;
    if(kind==='up'||kind==='cancel')activeIds.delete(id);
    const now=player.now();
    const stamp=e.timeStamp>0&&Math.abs(now-e.timeStamp)<60000?Math.min(now,e.timeStamp):now;
    scene.input(uv?kind:'cancel',x,y,id,stamp);
  });
}
window.addEventListener('resize',()=>{
  activeIds.clear();
  if(sub&&!sub.supportsChanges)snapshot=dy.refreshSafeArea();
  layout();
});
if(typeof dy.setPreferredFramesPerSecond==='function')dy.setPreferredFramesPerSecond(60);
sub=dy.watchSafeArea(next=>{snapshot=next;layout();});
dy.onLifecycleChange(state=>{
  if(state.type==='hide'||state.type==='scene')activeIds.clear();
  lifecycle(state);
});
window.addEventListener('pagehide',event=>{if(!event.persisted)sub?.unsubscribe();});

