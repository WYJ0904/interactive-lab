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
   if(id==='traffic')engine=createTrafficLab(s,w,h,d);
   return {engine,s};
 }
 function traffic(){
   const base=F?incanvas(540,960):incanvas(960,540),g=base.engine;
   for(let i=0;i<69;i++)g.update(1/30);
   g.draw(true);c.drawImage(base.s,0,0,W,H);
   const tint=F?lin(0,0,0,385,'#073c56db','#125a76a9','#12455a00'):lin(0,0,636,0,'#063954f7','#08465ae8','#10546c00');
   c.fillStyle=tint;c.fillRect(0,0,W,H);
   const cx=F?360:305,cy=F?303:343,k=F?1:.83;
   c.save();c.translate(cx,cy);c.scale(k,k);c.rotate(F?-.04:-.048);
   shadow('#092d4570',18,12);
   box(-306,-98,612,196,38,'#113144');
   shadow('transparent',0,0);
   box(-306,-111,612,196,38,'#ffdf77','#142d39',7);
   box(-294,-99,588,172,29,'#ffda63','#18374a',3);
   box(-271,-76,70,124,19,'#17374a');
   for(let i=0;i<3;i++){
     const y=-50+i*36;
     orb(-236,y,14,['#fa5d49','#ffcb37','#36dbab'][i]);orb(-240,y-4,4,'#ffffff9c');
   }
   type('AI 交通实验室',39,8,72,'#102f41',{weight:950,outline:'#102f41',lw:1.5,limit:453});
   type('TRAFFIC LAB',36,-54,22,'#18384a',{font:'Arial Black',weight:900,track:6.4});
   line(-182,-54,-111,-54,'#153546',3);line(181,-54,251,-54,'#153546',3);
   for(const x of [-288,288])for(const y of [-76,50]){orb(x,y,4,'#163448');orb(x-1,y-1,1.5,'#fff5cc')}
   c.restore();
   function bird(x,y,r){c.strokeStyle='#fffde9';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(x-r,y-4);c.quadraticCurveTo(x-r*.45,y-11,x,y);c.quadraticCurveTo(x+r*.6,y-8,x+r,y-8);c.stroke()}
   for(let i=0;i<5;i++)bird((F?93:108)+i*27,(F?111:154)+Math.sin(i*1.45)*15-i*4,8+i);
   if(!F){
    c.save();c.translate(301,475);c.rotate(-.048);
    type('修路  ·  调灯  ·  疏通早高峰',0,0,23,'#f4fff7',{track:3,weight:700});
    c.restore();
   }
 }
 traffic();
 return o;
}
