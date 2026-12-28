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
   if(id==='cosmic')engine=createCosmic(s,w,h,d);
   return {engine,s};
 }
 function cosmic(){
   const {engine:g,s}=F?incanvas(540,960):incanvas(960,540);
   g.draw(true);
   for(let i=0;i<72;i++){g.update(1/60);g.draw(true)}
   c.drawImage(s,0,0,W,H);
   c.fillStyle=F?lin(0,727,0,H,'#06081400','#020711b8','#040914ee'):lin(0,0,720,0,'#080c19df','#070916aa','#07091500');
   c.fillRect(0,0,W,H);
   const ax=F?360:321,ay=F?958:351;
   c.save();c.translate(ax,ay);
   for(let i=0;i<147;i++){
     const x=(rng()-.5)*711,y=(rng()-.5)*456;
     if(Math.abs(y)<106)continue;
     orb(x,y,rng()*1.4+.2,i%4?'#dffaffad':'#fec983cd');
   }
   const col='#f0d09a';
   c.save();c.translate(0,-126);
   c.strokeStyle=col;c.lineWidth=1.5;
   orb(0,0,26,null,col,1.4);c.beginPath();c.ellipse(0,0,49,12,-.38,0,TAU);c.stroke();
   star(0,0,39,'#fff4cc',.47);c.restore();
   line(-219,-126,-73,-126,'#e4cf9a90',1.1);line(73,-126,219,-126,'#e4cf9a90',1.1);
   shadow('#26466c',23,0);
   type('宇宙边境',0,-11,F?121:112,'#f3f1ee',{font:serif,weight:720,track:9,limit:569});
   shadow('transparent',0);
   type('COSMIC FRONTIER',0,91,22,col,{font:'Georgia',weight:500,track:8,limit:478});
   c.restore();
 }
 cosmic();
 return o;
}
