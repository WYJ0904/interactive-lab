// Sunlit ruins above the cloud sea. Cache only the fixed layers.
function paintSky(){
  if(!sky)sky=doc.createElement('canvas');
  sky.width=canvas.width;sky.height=canvas.height;
  c=sky.getContext('2d');c.setTransform(DPR,0,0,DPR,0,0);
  const rand=rng(2048);
  const g=c.createLinearGradient(0,0,0,H);
  ['#18193c','#41487f','#b7739f','#ffa588','#ffdc98','#d590a3','#946495','#583e76','#382951','#211c3f','#17142f'].forEach((v,i)=>g.addColorStop(i/10,v));
  box(0,0,W,H,g);
  aura(skyX,skyY,sunR*2.4,'#ffd181b0');
  for(let i=0;i<195;i++){
    const x=rand()*W,y=rand()*.33*H,a=rand()*U;
    if(a>.82*U)glint(x,y,a*2,'#ffffc9ac'); else circle(x,y,a,'#ffe9b0ab');
  }
  // Layered sky ribbons.
  for(let i=0;i<49;i++){
    const x=rand()*W,y=(rand()*.28+.114)*H,w=W*(rand()*.21+.08);
    poly([x-w,y,x-.36*w,y-U,x,y-1.8*U,x+w,y-3*U,x+.22*w,y+U],i%2?'#ffc29d42':'#fff5ce35')
  }
  function cloud(x,y,u,col,lit){
    const p=[];
    for(let j=-9;j<=9;j++){
      const v=j/9;
      p.push(x+v*u,y-u*.16*(1-Math.abs(v))*(.68+.68*rand())+v*.018*u)
    }
    poly([...p,x+u*.75,y+u*.035,x-u*.65,y+u*.018],col);
    line(p,lit,U*.65)
  }
  for(let i=0;i<37;i++)cloud(rand()*W,H*(.295+rand()*.19),sunR*(rand()+.25),'#fde1a75d','#fff1c481');
  function ruin(x,y,w,h,col,edge){
    // Tall, empty window arches and chipped pinnacles.
    c.save();c.translate(x,y); c.scale(w,w);
    const q=h/w;
    poly([-.46,0,-.42,-q+.55,-.61,-q+.39,-.52,-q+.28,-.25,-q+.17,0,-q-.65,.23,-q+.17,.55,-q+.28,.6,-q+.39,.42,-q+.55,.47,0],col);
    poly([-.42,-q+.57,-.49,-q+.4,-.05,-q+.5,-.11,0,-.42,0],edge);
    line([-.65,-q+.35,0,-q+.44,.65,-q+.35],edge,.057);
    line([0,-q-.5,0,-q-1.16],col,.037);
    gem(0,-q-1.14,.075,.14,col);
    for(const dx of [-.22,.04,.29]){
      poly([dx-.05,-q+1.4,dx-.05,-q+.84,dx,-q+.7,dx+.04,-q+.85,dx+.04,-q+1.4],'#ffdf9b80')
    }
    c.restore()
  }
  function island(x,y,r,col,edge){
    poly([x-r,y,x-r*.87,y-r*.14,x+r*.71,y-r*.13,x+r,y,x+r*.65,y+r*.26,x+r*.44,y+r*.26,x+.29*r,y+r*.88,x+.09*r,y+r*.7,x-.16*r,y+r*1.27,x-.42*r,y+r*.38,x-.62*r,y+r*.68],col);
    poly([x-r,y,x-r*.87,y-r*.14,x+r*.7,y-r*.13,x+r,y,x-r*.21,y-r*.037],edge);
    for(let j=0;j<6;j++){
      const a=x+r*(rand()-.5)*1.35,b=y+r*(.8+rand()*.93);
      line([a,y,a,b],col,.9*U);
      gem(a,b,r*.025,r*.082,edge);
    }
  }
  for(let i=0;i<13;i++){
    const x=W*(i/12+rand()*.05),y=H*(rand()*.1+.47),r=sunR*(rand()*.28+.1);
    ruin(x,y,r*.75,r*(rand()+.68),'#96648e6b','#d482958f');
    island(x,y,r,'#ac739785','#f4b1978f');
  }
  for(let side=0;side<2;side++){
    const x=side?W*.948:W*.076,y=H*(side?.411:.458),r=sunR*(side?.38:.46);
    const col='#734d7b',edge='#ac6689';
    ruin(x,y,r*.63,r*(side?2.02:1.81),col,edge);
    ruin(x+(side?-1:1)*r*.56,y,r*.36,r*1.03,col,edge);
    island(x,y,r,col,edge);
    const x2=side?W*.79:W*.228;
    island(x2,y-H*.096,r*.22,'#a56685','#f9b791');
  }
  for(let i=0;i<24;i++)cloud(rand()*W,H*(.51+rand()*.19),sunR*(rand()+.6),'#c580a0','#f2acaa');
  // Dark foreground cliffs sweep down towards the rewind controls.
  for(let d=0;d<3;d++){
    const p=[0,H];
    for(let i=0;i<=86;i++){
      const k=i/86;
      p.push(k*W,H*(.588+.073*d+.23*sin(k*PI)-.072*rand()));
    }
    p.push(W,H);poly(p,['#715580','#493966','#29284c'][d]);
    for(let i=0;i<48;i++){
      const k=rand(),x=k*W,y=H*(.591+.073*d+.23*sin(k*PI)),a=(rand()*10+1)*U;
      poly([x-a,y,x-a*.58,y-3*a,x-a*.78,y-3*a,x,y-a*6,x+a*.78,y-2*a,x+a*.53,y-2*a,x+a,y],['#715580','#493966','#29284c'][d]);
    }
  }
  box(0,H*.7,W,H*.3,grad(0,H*.7,0,H,'#18153100','#16142f','#13122a'));
  // The face and glow are fixed. Only the clockwork reacts to world time.
  c.save();c.translate(skyX,skyY);c.scale(sunR,sunR);
  aura(0,0,1.7,'#ffe098aa');
  circle(0,0,.842,grad(0,-.94,0,.78,'#ffffd6','#ffedaa','#ffb570'));
  for(const r of [.763,.9,.932,1.055,1.32])circle(0,0,r,null,r===.763?'#df925773':'#ffebad9e',.007);
  c.restore();
  c=ctx;
}
function heavens(){
  c.drawImage(sky,0,0,W,H);
  const t=s.world*.004, tone=rewinding?'#eeacff':s.rate===0?aqua:s.rate===3?gold:'#fff3b0';
  c.save();c.translate(skyX,skyY);c.scale(sunR,sunR);
  circle(0,0,.842,null,tone,.009);
  c.save();c.rotate(t*.08);
  for(let j=0;j<60;j++){
    c.rotate(TAU/60);
    line([0,-.947,0,j%5?-.982:-1.064],tone,j%5?.009:.024);
    if(j%5===0)gem(0,-1.064,.032,.065,tone);
  }
  c.restore();
  c.save();c.rotate(-.4+t*.125);
  circle(0,0,1.175,null,tone,.009,-.65,1.58);
  circle(0,0,1.175,null,tone,.009,2.4,4.55);
  gem(0,1.175,.045,.09,tone);gem(0,-1.175,.045,.09,tone);
  c.restore();
  // The two hands are driven by the simulated world clock.
  [.91+t*.28,-1.11+t].forEach((a,i)=>{
    c.save();c.rotate(a);const r=i?.742:.542;
    poly([0,.19,-.025,-r*.67,-.049,-r*.71,0,-r,.049,-r*.71,.025,-r*.67],'#c96a48');
    gem(0,-r*.72,.017,.045,tone);c.restore();
  });
  circle(0,0,.081,'#cb704d'); circle(0,0,.044,tone);
  c.save();c.rotate(-.23);
  oval(0,0,1.62,.375,null,'#fff5be99',.026);
  for(let j=0;j<4;j++){
    const a=t*.35+j*PI*.5;
    circle(1.62*cos(a),.375*sin(a),.023,tone);
  }
  c.restore();c.restore();
  if(rewinding||s.rate!==1){
    box(0,0,W,H,rewinding?'#a259db5b':s.rate===0?'#175ca74b':'#ff903a28');
    c.save();c.translate(skyX,skyY);c.rotate(t*.06);
    for(let j=0;j<67;j++){
      const r=sunR*(1.36+(j*71%97)/30);
      c.rotate(2.042);line([r,0,r+(s.rate===0&&!rewinding?.06:.45)*sunR,0],tone+'77',U*.85)
    }
    c.restore();
  }
}
function dust(){
  const t=s.world;
  for(let i=0;i<55;i++){
    const u=mod(i*.61803-t*(.00034+.000023*(i%11)),1);
    const x=W*mod(i*.33285+sin(u*4.4+i)*.092,1),y=H*u;
    const r=U*(.69+(i%8)*.19);
    if(i%7===0)glint(x,y,r*1.45,'#ffeeb4cd');
    else line([x,y,x+r*.84,y-r*(s.rate===3?4:1.3)],i%2?'#ffb978bf':'#fffec19a',r*.79)
  }
}
