/// <reference path="./.dy/dy.d.ts" />
// One host canvas, one real simulation instance. Feed and detail share progress.
import {pointerToCanvasUV} from './pointer-coordinates.js';
import {resolveSafeRegions} from './safe-layout.js';
import {meta,createEdition} from './edition.js';
import {detailSession} from './scenes/detail.js';
import {feedSession} from './scenes/feed.js';
const pc=false;
const ready=dy.deferFeedReady();
const screen=document.createElement('canvas');
document.body.appendChild(screen);
// The sky compositor already writes a complete frame each time. Render directly to the primary canvas.
const layer=screen;
const ctx=screen.getContext('2d');
const listeners=Object.create(null);
function listen(type,cb){(listeners[type] || (listeners[type]=new Set())).add(cb)}
function off(type,cb){listeners[type]?.delete(cb)}
function emit(type,event){if(listeners[type])listeners[type].forEach(fn=>fn(event))}

// Only scoped key/value pairs belonging to this title are read.
const memory=new Map();
const storage={
 getItem(key){
   if(memory.has(key))return memory.get(key);
   try {return localStorage.getItem(key)}catch(e){console.warn('本地记录不可读',e);return null}
 },
 setItem(key,value){
   localStorage.setItem(key,value);
   memory.set(key,value);
 }
};
const view={innerWidth:1,innerHeight:1,devicePixelRatio:1,localStorage:storage,
  addEventListener:listen,removeEventListener:off};
let pixelWidth=1,pixelHeight=1;
const surface={
 getContext:()=>layer.getContext('2d'),
 get width(){return pixelWidth}, set width(n){
   pixelWidth=n;const px=Math.round(n*view.frame.w/view.innerWidth);
   if(px!==layer.width)layer.width=px
 },
 get height(){return pixelHeight}, set height(n){
   pixelHeight=n;const px=Math.round(n*view.frame.h/view.innerHeight);
   if(px!==layer.height)layer.height=px
 },
 getBoundingClientRect(){return {left:0,top:0,width:view.innerWidth,height:view.innerHeight}},
 addEventListener:listen,removeEventListener:off
};
let family='';
function font(spec){
  if(!family)return spec;
  spec=spec.replace(/^[7-9][0-9][0-9] /,'600 ');
  const pos=spec.indexOf('px ');
  return pos<0?spec:spec.slice(0,pos+3)+family+', '+spec.slice(pos+3)
}
function setFont(){
  if(typeof dy.loadFont==='function'){
    const name=dy.loadFont('fonts/IsletSans.ttf');
    if(name)family=JSON.stringify(name);
  }
}
let left=0,top=0,width=0,height=0;
let edition=null,visible=false,inDetail=false,snapshot=null,active=null,started=false;
let prev=0,raf=null,pending=false;
const app={
  view,ctx,font,regions:null,w:0,h:0,dpr:1,time:0,
  get engine(){return edition?.game},
  local(p){return {x:(p.x-left)*view.innerWidth/width,y:(p.y-top)*view.innerHeight/height}},
  fit(x,y,w,h,vw,vh){
    if(!w||!h||vw<=0||vh<=0)return;
    left=x;top=y;width=w;height=h;
    const d=Math.max(1,Math.min(2,app.dpr*w/vw));
    const f={x:x*vw/w,y:y*vh/h,w:app.w*vw/w,h:app.h*vh/h};
    f.r=f.w-vw-f.x;f.b=f.h-vh-f.y;
    if(edition && view.innerWidth===vw && view.innerHeight===vh && Math.abs(d-view.devicePixelRatio)<.001 &&
       f.x===view.frame.x&&f.y===view.frame.y&&f.w===view.frame.w&&f.h===view.frame.h)return;
    view.frame=f;
    view.innerWidth=vw;view.innerHeight=vh;view.devicePixelRatio=d;
    surface.width=Math.round(vw*d);surface.height=Math.round(vh*d);
    if(!edition)edition=createEdition(surface,view,document,storage,font,listen);
    else edition.resize(vw,vh,d);
  },
  key(type,event){emit(type,event)},
  forward(type,p,e,id){
    const q=app.local(p);
    emit(type,{type,pointerId:id,clientX:q.x,clientY:q.y,button:e.button??0,buttons:e.buttons,
      pointerType:e.pointerType||'touch',deltaY:e.deltaY||0,deltaX:e.deltaX||0,
      preventDefault(){if(e.preventDefault)e.preventDefault()}});
  },
  enter(){
    if(!pending&&!pc){
      pending=true;
      dy.enterDetail().then(()=>{pending=false},e=>{pending=false;console.warn('未能进入详情',e)});
    }
  },
  paint(clean){
    edition.game.draw(clean);
    if(edition.persist)edition.persist();
    const w=app.w,h=app.h,d=app.dpr;
    ctx.setTransform(d,0,0,d,0,0);

  }
};
const detail=detailSession(app),feed=pc?null:feedSession(app);
function size(){
  const w=window.innerWidth,h=window.innerHeight;
  if(w<1||h<1)return;
  const d=Math.min(window.devicePixelRatio||1,2);
  app.w=w;app.h=h;app.dpr=d;
  if(screen.width!==Math.round(w*d))screen.width=Math.round(w*d);
  if(screen.height!==Math.round(h*d))screen.height=Math.round(h*d);
  const viewport={left:0,top:0,right:w,bottom:h};
  let safe=snapshot;
  if(pc){
    const base=safe?.safeArea||{...viewport,top:Math.min(84,h*.10),bottom:h-36};
    safe={safeArea:base,avoidAreas:(safe?.avoidAreas||[]).filter(r=>r.bottom-r.top<h*.5)};
  }
  app.regions=resolveSafeRegions(viewport,safe,inDetail?'detail':'feed');
  if(active){active.cancel();active.layout();if(visible)paint()}
}
function paint(){
  if(!edition||!active)return;
  active.paint();
  if(!started){started=true;ready()}
}
function frame(t){
  raf=null;
  if(!visible||!active)return;
  const dt=prev?Math.max(0,Math.min(.1,(t-prev)*.001)):0;
  prev=t;app.time+=dt;
  if(edition)edition.tick(dt);
  paint();raf=requestAnimationFrame(frame);
}
function refresh(){
  snapshot=typeof dy.refreshSafeArea==='function'?dy.refreshSafeArea():dy.getSafeArea?.();
  size();
}
function life(s){
  visible=s.visible!==false && s.type!=='hide';
  if(!visible){
    active?.cancel();
    if(raf!==null)cancelAnimationFrame(raf);
    raf=null;prev=0;return;
  }
  inDetail=pc||s.scene==='detail';
  const scene=inDetail?detail:feed;
  if(active!==scene){active?.cancel();active=scene;prev=0}
  refresh();
  if(raf===null)raf=requestAnimationFrame(frame);
}
function dispatchPointer(type,e){
    if(!visible||!active)return;
    const uv=pointerToCanvasUV(e,screen);
    if(!uv)return;
    if(type==='pointerdown'&&screen.setPointerCapture&&e.pointerId!=null)screen.setPointerCapture(e.pointerId);
    active.send(type,{x:uv.x*app.w,y:uv.y*app.h},e);
}
screen.addEventListener('pointerdown',e=>dispatchPointer('pointerdown',e));
screen.addEventListener('pointermove',e=>dispatchPointer('pointermove',e));
screen.addEventListener('pointerup',e=>dispatchPointer('pointerup',e));
screen.addEventListener('pointercancel',e=>dispatchPointer('pointercancel',e));
screen.addEventListener('wheel',e=>dispatchPointer('wheel',e));
['keydown','keyup'].forEach(type=>window.addEventListener(type,e=>{
  if(visible&&inDetail)app.key(type,e)
}));
window.addEventListener('blur',()=>{active?.cancel();prev=0});
window.addEventListener('resize',refresh);
setFont();
if(typeof dy.setPreferredFramesPerSecond==='function')dy.setPreferredFramesPerSecond(60);
if(typeof dy.watchSafeArea==='function'){
  dy.watchSafeArea(s=>{snapshot=s;size()});
}else if(typeof dy.onSafeAreaChange==='function'){
  dy.onSafeAreaChange(s=>{snapshot=s;size()});
}
dy.onLifecycleChange(life);
