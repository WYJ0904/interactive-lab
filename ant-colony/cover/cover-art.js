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
   if(id==='colony')engine=createColony(s,w,h,d);
   return {engine,s};
 }
 function colony(){
   const {engine:g,s}=F?incanvas(507,901):incanvas(900,507);
   for(let i=0;i<103;i++)g.update(1/30);g.draw(true);c.drawImage(s,0,0,W,H);
   const fade=F?lin(0,0,0,506,'#051c0cee','#102f17df','#18362400'):lin(0,0,763,0,'#092719e6','#102919db','#0d2c1600');
   c.fillStyle=fade;c.fillRect(0,0,W,H);
   function sprig(x,y,a,k){
      c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);
      const g0=lin(-80,0,0,24,'#115530','#4c9039','#89bb4a');
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-26,-60,-96,-74,-168,-24);
      c.bezierCurveTo(-130,15,-65,58,0,0);c.fillStyle=g0;c.fill();
      c.strokeStyle='#a7d555';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-42,-8,-168,-24);c.stroke();
      for(let m=1;m<6;m++){const x=-m*23,y=x*.14;line(x,y,x-19,y-23,'#113f2682',1.3);line(x,y,x-22,y+20,'#d8e9745c',1.3)}
      c.restore();
   }
   const ax=F?360:333,ay=F?295:344;
   c.save();c.translate(ax,ay);c.rotate(-.024);
   shadow('#1a250ced',16,7);
   type('蚂蚁文明',0,0,F?127:124,'#fff4c9',{weight:970,track:2,outline:'#fff4c9',lw:1.8,limit:590});
   shadow('transparent',0,0);
   type('ANT  COLONY',0,-98,29,'#fff2a6',{track:7,weight:900,font:'Arial Black'});
   if(!F)type('一粒食物，两座蚁巢',0,104,27,'#ffecae',{track:6,weight:800});
   c.restore();
   c.save();shadow('#11231899',18,12);
   if(F){
    sprig(0,32,-2.58,1.4);sprig(747,41,-.55,1.4);
    sprig(744,1232,.6,1.34);sprig(-14,1194,2.65,1.07);
   }else {sprig(0,0,-2.7,1.34);sprig(-8,739,2.8,1.83);}
   shadow('transparent',0,0);
   if(F){g.coverAnt(c,151,1100,16,-.54,0,.57,1);g.coverAnt(c,594,1069,12,3.79,1,-.34,0)}
   else {g.coverAnt(c,145,630,14,-.42,0,.5,1);g.coverAnt(c,469,127,11,2.9,1,-.36,0)}
   c.restore();
 }
 colony();
 return o;
}
