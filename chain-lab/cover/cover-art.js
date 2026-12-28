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
   if(id==='chain'){engine=createChainLab(s,{storage:{getItem:()=>null}});engine.resize(w,h,d)}
   return {engine,s};
 }
 function chain(){
   c.fillStyle=lin(0,0,W*.7,H,'#223e54','#0e2536','#091526');c.fillRect(0,0,W,H);
   for(let j=-H;j<W;j+=32)line(j,0,j+H,H,'#98dbfb0b',2);
   for(let y=18;y<H;y+=32)for(let x=17;x<W;x+=32)orb(x,y,1.4,'#97bfdd38');
   glare(F?350:932,F?623:440,600,'#107d8779');
   const bw=F?625:502,bh=bw*550/420,x=F?(W-bw)/2:690,y=F?359:(H-bh)/2;
   const base=incanvas(435,568,2.5),g=base.engine;
   g.action('play');for(let i=0;i<266;i++)g.update(1/120);
   g.draw(true);
   c.save();shadow('#000818a1',35,12);box(x-7,y-8,bw+14,bh+16,24,'#173652');shadow('transparent',0,0);
   c.beginPath();c.roundRect(x-8,y-7,bw+16,bh+14,23);c.clip();c.drawImage(base.s,x-9,y-8,bw+18,bh+16);c.restore();
   const ax=F?W/2:339,ay=F?289:356;
   c.save();c.translate(ax,ay);
   c.rotate(-.035);shadow('#001020af',12,6);
   type('无限连锁反应',0,0,F?86:84,'#fcf6e6',{weight:950,track:1,outline:'#fcf6e6',lw:2.4,limit:F?624:555});
   shadow('transparent',0,0);
   c.save();c.translate(-112,-91);c.rotate(-.78);c.scale(.83,.83);
   box(-39,-13,49,27,13.5,null,'#ff7b41',9);
   box(-6,-13,49,27,13.5,null,'#5bf5d6',9);line(-10,0,13,0,'#fff8ed',8);c.restore();
   type('CHAIN LAB',52,-91,33,'#ffb15f',{italic:true,weight:900,font:'Arial Black',track:2.5});
   if(!F){type('一颗弹珠，触发整座机关',0,97,25,'#9be7e1',{weight:700,track:4});}
   c.restore();
   const rad=(x,y,r,hue)=>{
      c.save();shadow('#050f1999',15,8);orb(x,y,r+2,'#111e2e');shadow('transparent',0,0);
      const g=c.createRadialGradient(x-.32*r,y-.4*r,r*.035,x-.11*r,y-.14*r,r*1.18);
      const colors=hue?['#e4fffd','#5dfee7','#10bebd','#065372']:['#fff5cb','#ff9950','#ed381b','#85132d'];
      colors.forEach((col,i)=>g.addColorStop(i/3,col));orb(x,y,r,g,'#fff7d8',2.8);
      c.beginPath();c.ellipse(x-.28*r,y-.44*r,.27*r,.135*r,-.65,0,TAU);c.fillStyle='#fff';c.fill();
      c.beginPath();c.arc(x,y,r*.78,.14,1.24);c.lineCap='round';c.lineWidth=r*.105;c.strokeStyle='#fffcdeaa';c.stroke();c.restore();
   };
   if(F){
     rad(35,1136,51,false);rad(684,372,38,true);rad(654,305,10,false);
     for(let i=0;i<3;i++)poly([50+i*23,327,72+i*23,326,62+i*23,342,40+i*23,343],i===0?'#ff8840':'#ffaa47');
   }else{
     rad(111,147,41,true);rad(184,181,14,false);rad(585,540,63,false);
     for(let i=0;i<8;i++){const x=58+i*22;line(x,589,x+12,572,i<3?'#ffad61':'#5591ac',7)}
   }
 }
 chain();
 return o;
}
