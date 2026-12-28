// The cover art is re-rendered with the real simulation and its procedural drawing code.
// All dimensions below describe the 720 x 1280 / 1280 x 720 Code Clock reference frames.
function composePoster(meta,portrait,pixels) {
 const id=meta.id,W=portrait?720:1280,H=portrait?1280:720,F=portrait?1:0;
 const o=document.createElement('canvas');o.width=W*pixels;o.height=H*pixels;
 const c=o.getContext('2d');c.scale(pixels,pixels);
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 const PI=Math.PI,TAU=2*PI;
 let v=100+meta.num*121;
 function rng(){v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296}
 const ui='"Microsoft YaHei","Noto Sans SC",sans-serif';
 const serif='"Noto Serif SC","SimSun",serif';
 function box(x,y,w,h,r,color,stroke,lw=1){
   c.beginPath();c.roundRect(x,y,w,h,r);if(color){c.fillStyle=color;c.fill()}
   if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
 }
 function lin(x,y,u,z,...colors){
   const g=c.createLinearGradient(x,y,u,z);
   colors.forEach((a,i)=>{if(Array.isArray(a))g.addColorStop(a[0],a[1]);else g.addColorStop(i/(colors.length-1),a)});
   return g;
 }
 function orb(x,y,r,body,stroke,lw=1){
   c.beginPath();c.arc(x,y,r,0,TAU);if(body){c.fillStyle=body;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
 }
 function line(x,y,u,z,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,z);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function poly(points,color){
   c.beginPath();for(let i=0;i<points.length;i+=2){if(i)c.lineTo(points[i],points[i+1]);else c.moveTo(points[i],points[i+1])}
   c.closePath();c.fillStyle=color;c.fill();
 }
 function glare(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.substring(0,7)+'00');orb(x,y,r,g);
 }
 function star(x,y,r,col,s=1){
   poly([x,y-r,x+.15*r*s,y-.16*r,x+r*s,y,x+.15*r*s,y+.16*r,x,y+r,x-.15*r*s,y+.16*r,x-r*s,y,x-.15*r*s,y-.16*r],col);
 }
 function type(text,x,y,size,color,opts={}){
   const {font=ui,weight=900,track=0,align='center',outline=false,lw=4,italic=false,limit=Infinity}=opts;
   c.save();c.fillStyle=color;c.lineJoin='round';c.textBaseline='middle';c.textAlign='left';
   c.font=(italic?'italic ':'')+weight+' '+size+'px '+font;
   const a=[...text];
   let total=a.reduce((s,m)=>s+c.measureText(m).width,0)+(a.length-1)*track;
   const scale=Math.min(1,limit/total);c.translate(x,y);c.scale(scale,scale);
   let off=align==='center'?-total*.5:align==='right'?-total:0;
   for(const ch of a){
     if(outline){c.strokeStyle=outline;c.lineWidth=lw;c.strokeText(ch,off,0)}
     c.fillText(ch,off,0);off+=c.measureText(ch).width+track;
   }
   c.restore();
 }
 function shadow(col,blur=20,offset=4){c.shadowBlur=blur*pixels;c.shadowOffsetY=offset*pixels;c.shadowColor=col}
 function incanvas(w,h,d=2){
   const s=document.createElement('canvas');s.width=Math.round(w*d);s.height=Math.round(h*d);
   let engine;
   if(id==='timefall')engine=createTimefall(s,{innerWidth:w,innerHeight:h,devicePixelRatio:d,addEventListener(){},localStorage:{getItem:()=>null,setItem(){}}},document);
   return {engine,s};
 }
 function timefall(){
   const {engine:g,s}=F?incanvas(521,926):incanvas(965,544);
   g.load(F?12:14);g.step(54);g.draw(true);c.drawImage(s,0,0,W,H);
   const cx=F?360:320,cy=F?938:357;
   c.save();c.fillStyle=F?lin(0,720,0,1280,'#18112f00','#1b113ad6','#120e29'):lin(0,0,630,0,'#18112afa','#271637e0','#1e143000');c.fillRect(0,0,W,H);c.restore();
   const n=F?238:259;
   c.save();c.translate(cx,cy);const gold='#ffde93',pale='#fff5d3';
   for(const r of [n-10,n,n+16]){
     c.beginPath();c.arc(0,0,r,-2.68,-.46);c.strokeStyle=r===n?'#ffdd96c2':'#ffe7a433';c.lineWidth=1.2;c.stroke();
     c.beginPath();c.arc(0,0,r,.46,2.68);c.strokeStyle='#ffd99f61';c.stroke();
   }
   for(let i=0;i<120;i++){
     if(Math.abs(Math.sin(i*TAU/120))>.48)line(n-3,0,n+(i%10===0?17:i%5===0?10:4),0,'#ffe6a0a6',i%10===0?3:1);
     c.rotate(TAU/120);
   }
   shadow('#1c0c35aa',10,5);
   type('时间控制',0,-1,F?112:108,pale,{font:serif,weight:850,track:7,limit:F?577:552});
   shadow('transparent',0,0);
   type('TIMEFALL',0,97,29,gold,{font:'Georgia',weight:700,track:13});
   for(const d of [-1,1]){line(d*146,97,d*201,97,'#ffd77e',1.6);star(d*216,97,9,gold)}
   star(0,-100,26,gold,.63);star(-38,-100,9,pale);star(38,-100,9,pale);
   c.restore();
 }
 timefall();
 return o;
}
