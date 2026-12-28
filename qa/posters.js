// Artwork pass: compose brand illustrations from the same geometry, creatures
// and mathematical kernels as the interactive editions, at print resolution.
function drawPoster(canvas,game,number,vertical,ratio) {
  const W=vertical?360:640,H=vertical?640:360;
  canvas.width=W*ratio;canvas.height=H*ratio;
  const c=canvas.getContext('2d',{alpha:false});
  c.scale(ratio,ratio);
  c.lineJoin='round';c.lineCap='round';
  const make=(w=1,h=1)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a;};
  const a=game({ctx:c,dpr:ratio,platform:'web',font:'sans-serif',canvas:make,now:()=>0,get:(k,f)=>f,invalidate:()=>{}});
  const x=vertical?180:54,align=vertical?'center':'left';
  const tau=Math.PI*2;
  const at=(x,y,k,fn,angle=0)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);fn();c.restore();
  };
  function type(t,x,y,size,color,opt={}){
    c.save();c.translate(x,y);if(opt.skew)c.transform(1,0,-opt.skew,1,0,0);
    c.font=(opt.weight||900)+' '+size+'px '+(opt.face||'"Microsoft YaHei","Noto Sans CJK SC",sans-serif');
    c.textAlign=opt.align||align;c.textBaseline='middle';c.fillStyle=color;
    if(opt.tracking)c.letterSpacing=opt.tracking+'px';
    const fit=opt.max?Math.min(1,opt.max/c.measureText(t).width):1;
    c.scale(fit,fit);
    if(opt.bold){c.strokeStyle=color;c.lineWidth=opt.bold;c.strokeText(t,0,0);}
    c.fillText(t,0,0);c.restore();
  }
  const line=(xy,t,w=1)=>{
    c.beginPath();c.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
    c.strokeStyle=t;c.lineWidth=w;c.stroke();
  };
  const ball=(x,y,r,color,stroke,w=1)=>{
    c.beginPath();c.arc(x,y,r,0,tau);
    if(color){c.fillStyle=color;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  };
  function fill(color,x=0,y=0,w=W,h=H){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function shade(x0,y0,x1,y1,colors){
    const g=c.createLinearGradient(x0,y0,x1,y1);
    for(const [n,col] of colors)g.addColorStop(n,col);
    return g;
  }
  const sub=(t,color,y,px=16)=>type(t,x,y,px,color,{weight:600,tracking:.55,max:vertical?305:288});
  function cta(t,bg,ink,stroke,r=18){
    const bx=vertical?114:54,by=vertical?501:245,bw=132,bh=36;
    if(stroke){c.beginPath();c.roundRect(bx,by+2,bw,bh,r);c.fillStyle=stroke;c.fill();}
    c.beginPath();c.roundRect(bx,by,bw,bh,r);c.fillStyle=bg;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1.6;c.stroke()}
    type(t,bx+bw*.5-6,by+17.8,15,ink,{align:'center',weight:800,tracking:1});
    const tx=bx+104,ty=by+18;line([tx-3,ty-4,tx+1,ty,tx-3,ty+4],ink,1.9);
  }
  function spark(x,y,r,col){
    c.save();c.translate(x,y);c.beginPath();
    for(let i=0;i<8;i++){const rad=i%2?r*.21:r;c.lineTo(Math.cos(i*tau/8)*rad,Math.sin(i*tau/8)*rad)}
    c.closePath();c.fillStyle=col;c.fill();c.restore();
  }
  if(number===1){
    const center=vertical?[180,341]:[479,179], rad=vertical?145:154;
    a.resize(W,H);
    a.scene(...center,rad,780);
    const lime='#d1fe3a';
    at(...center,rad/160,()=>{a.bezel(375);a.bolt(10,-2,1.43)});
    if(!vertical){
      for(let i=0;i<3;i++)at(56+i*12,87,1,()=>{c.transform(1,0,-.5,1,0,0);fill(lime,0,0,8,16)});
    }
    type('反应极限',x,vertical?124:150,vertical?56:61,'#ffffff',{skew:.15,bold:1.85,tracking:1});
    sub('亮灯就点，能进 200 毫秒吗？',lime,vertical?171:203,vertical?16:17);
    cta('测一下',lime,'#0b1011',null,8);
  }
  if(number===2){
    const lime='#dbfa62',purple='#5041f7',paper='#fdfaf2';
    fill(purple);
    for(let j=-8;j<W;j+=18)for(let k=6;k<H;k+=18)ball(j,k,.65,'#7263ff');
    const group=(x,y,k,petals,r,R,name,bx,by)=>{
      at(x,y,k,()=>{
        for(let i=0;i<petals;i++){const b=i*tau/petals+.01;ball(R*Math.cos(b),R*Math.sin(b),r,lime);}
        ball(0,0,30,'#ff6c2a');
      });
      ball(bx,by,13,paper);type(name,bx,by+.5,15,'#17162a',{align:'center'});
    };
    if(vertical){
      group(85,266,1,10,12,45,'A',36,221);
      group(228,381,1,6,39,80,'B',322,290);
      spark(258,230,13,paper);spark(277,217,5,lime);spark(64,410,13,paper);
    }else{
      group(360,91,1.05,10,12,45,'A',307,39);
      group(503,219,1.05,6,39,80,'B',605,122);
      spark(547,57,15,paper);spark(567,43,6,lime);spark(337,288,15,paper);
      a.eye(80,88,54);
    }
    type('眼睛在骗你',x,vertical?130:149,vertical?46:48,paper,{bold:1.5,tracking:.5});
    sub('哪颗橙球更大？',lime,vertical?175:202,vertical?20:22);
    cta('猜一猜',paper,'#261f47','#161628',9);
  }
  if(number===3){
    fill('#00070b');
    const side=vertical?418:438;
    const ax=vertical?(W-side)*.5:235,ay=vertical?126:-44;
    at(ax,ay,side/700,()=>a.museum(0));
    if(vertical){
      fill(shade(0,0,0,H,[[0,'#03080c'],[.204,'#03080c'],[.37,'rgba(0,7,9,0)'],[.65,'rgba(0,7,9,0)'],[.843,'#000709'],[1,'#000709']]));
    }else fill(shade(0,0,W,0,[[0,'#000608'],[.37,'#000608'],[.57,'rgba(0,6,8,.23)'],[.7,'rgba(0,6,8,0)']]));
    const mx=vertical?175:449,my=vertical?350:195;
    at(mx,my,vertical?1:1.11,()=>{
      line([33,34,67,68],'#0a1118',16);line([33,34,67,68],'#fff0ce',10);
      ball(0,0,48,'rgba(247,225,163,.09)','#00151c',8);
      ball(0,0,48,null,'#fff2db',4);
      c.beginPath();c.arc(0,0,40,3.83,4.49);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=3;c.stroke();
    },-.08);
    const start=vertical?54:54,y=vertical?142:144;
    type('60',start-2,y,74,'#ff3d2d',{align:'left',face:'Impact, sans-serif',weight:500,skew:.09});
    type('秒档案',start+84,y+2,52,'#fff9ee',{align:'left',bold:1.3});
    type('裂痕档案  /  三案短篇',x,vertical?93:87,13,'#f4ded0',{weight:700,tracking:1.9});
    sub('谁取走了月牙石？','#f2d39c',vertical?195:202,17);
    cta('查现场','#e73129','#ffffff',null,4);
  }
  if(number===4){
    const navy='#1d3851',red='#ed5634';
    fill('#f6f2e7');
    for(let j=7;j<W;j+=16)for(let k=10;k<H;k+=16)ball(j,k,.78,'#d7cdb7');
    const center=vertical?[180,339]:[470,177];
    at(...center,vertical?1.05:1.13,()=>{
      c.setLineDash([2,5]);c.beginPath();c.arc(-14,-105,122,1.51,2.45);c.strokeStyle='#ff7954';c.lineWidth=2.5;c.stroke();c.setLineDash([]);
      line([-19,10,-10,17,-20,21],red,2.4);
      at(-42,-82,1,()=>{a.timber(100,21,'steel',5);a.screw(-39,0);a.screw(39,0);});
      line([-41,-82,-104,-19],navy,8);line([-41,-82,-104,-19],'#aec9d3',4);a.bearing(-41,-82,12);
      at(-104,-19,1,()=>a.sphere(34,'red',0));
      at(42,47,1,()=>{a.timber(188,16,'steel',5);a.screw(-83,0);a.screw(83,0);});
      for(let i=4;i>=0;i--){
        const xt=-33+i*29;
        at(xt,38,1,()=>{c.translate(0,-34);a.dominoFace({w:16,h:67,dots:i%3+1,color:i%2?'aqua':'blue'})},i===0?.38:i===1?.18:0);
      }
      at(115,16,1,()=>a.sphere(22,'gold',.3));
      at(21,89,.85,()=>a.cog(75,14,'red',0),.25);
      at(103,87,.89,()=>{a.timber(102,16,'blue');a.screw(-42,0);a.screw(42,0);},-.34);
      at(-96,75,.87,()=>{a.timber(133,16,'gold');a.screw(-55,0);a.screw(55,0);},.27);
      const spring=[];for(let i=0;i<12;i++)spring.push(-100+(i%2?12:-12),86+i*3.2);line(spring,navy,3);
      line([-30,-14,-34,-33,-38,-37],red,2.5);line([-39,-11,-52,-19],red,2.5);
    });
    const p=vertical?180:118, y=vertical?98:83;
    a.logo(p-56,y,.7);type('Physics Lab',p+17,y+1,16,navy,{align:'center',face:'Arial, sans-serif',weight:700,tracking:.2});
    type('物理实验室',x,vertical?141:146,vertical?46:49,navy,{bold:1.4,tracking:.4});
    sub('一推，能连锁到哪一步？',navy,vertical?184:201,16);
    cta('推一下',red,'#ffffff',navy,9);
  }
  if(number===5){
    const mint='#b4fa89';
    a.paintSea(W,H,ratio);
    const cx=vertical?180:464,cy=vertical?341:179;
    at(cx,cy,vertical?1:1.07,()=>{
      const bubble=(x,y,r)=>{ball(x,y,r,'rgba(191,251,236,.048)','rgba(162,255,240,.2)',.7);ball(x-r*.3,y-r*.4,r*.18,'rgba(231,255,183,.49)')};
      for(const [xx,yy,r] of [[-129,-119,10],[-100,-116,4],[112,1,13],[122,-17,3],[138,10,5],[-67,86,11],[-86,104,5],[112,96,5],[-147,-2,9]])bubble(xx,yy,r);
      for(const [xx,yy] of [[-12,-40],[58,16],[-122,81],[121,-100],[-52,100],[12,-129]]){
        a.shine(c,xx,yy,16,'rgba(252,221,127,.8)','rgba(255,232,117,0)');
        ball(xx,yy,3.6,'#fff388');
      }
      at(-73,-62,1.9,()=>a.leafBug(c,.3),.31);
      at(76,-48,1.61,()=>a.bellBug(c,-.48),2.78);
      at(-19,52,2.38,()=>a.finBug(c,.72),-.27);
      at(108,52,.61,()=>a.leafBug(c,-.12),-.9);
      at(-121,32,.51,()=>a.bellBug(c,.5),-.47);
    });
    if(vertical)fill(shade(0,0,0,H,[[0,'#021914'],[.31,'rgba(2,25,20,0)'],[.68,'rgba(2,25,20,0)'],[1,'#021914']]));
    else fill(shade(0,0,W,0,[[0,'#021914'],[.2,'rgba(2,25,20,.86)'],[.55,'rgba(2,25,20,0)']]));
    type('EvoLab',x,vertical?97:85,24,mint,{face:'Arial, sans-serif',weight:700,tracking:-.6});
    type('数字生命',x,vertical?143:148,vertical?50:57,'#f4fff7',{bold:1,tracking:2});
    sub('喂一粒食物，看谁能活下来',mint,vertical?187:203,15);
    cta('去投食',mint,'#0d2a23');
  }
  if(number===6){
    const m=vertical?.91:1.02;
    const pw=canvas.width,ph=canvas.height;
    const state=a.preset(0),u=c.createImageData(pw,ph);
    state.zoom*=m;
    if(!vertical)a.shift(state,-.285*W,0,W,H);
    else a.shift(state,-3,-45,W,H);
    a.raster({...state,iter:350},pw,ph,0,ph,a.tables[state.pal],u.data);
    c.putImageData(u,0,0);
    if(vertical)fill(shade(0,0,0,H,[[0,'#050a15'],[.24,'rgba(5,10,21,.48)'],[.36,'rgba(5,10,21,0)'],[.64,'rgba(5,10,21,0)'],[.81,'rgba(5,10,21,.84)'],[1,'#050a15']]));
    else fill(shade(0,0,W,0,[[0,'#040d1a'],[.29,'rgba(5,10,21,.85)'],[.58,'rgba(5,10,21,.0)']]));
    const mint='#8cf3de';
    a.scatter(W,H);
    type('Fractal Universe',x,vertical?103:86,16,mint,{face:'Arial, sans-serif',tracking:1.1,weight:600});
    type('分形宇宙',x,vertical?151:149,vertical?49:53,'#f6fcff',{weight:700,tracking:5});
    sub('无限细节，藏在一个公式里','#dafffa',vertical?193:203,14);
    cta('去漫游',mint,'#08182c');
  }
}
