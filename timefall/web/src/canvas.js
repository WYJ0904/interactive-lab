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
  c.font=weight+' '+size+'px '+font;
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
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.lineCap='round';ctx.lineJoin='round';
  layout();paintSky();viewportReady=true;
  return true
}
function resize(){if(prepareViewport(true))draw()}
