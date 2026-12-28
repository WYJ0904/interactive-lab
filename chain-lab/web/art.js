  const white='#ecf6ff',blue='#9cbbd2',ink='#0a1625',mint='#57e2cc',gold='#ffcb4e',orange='#ff7238';
  const finishes=[
    ['#fffbd2','#ffdb5c','#ef9823','#914420'],
    ['#f2fff9','#63efd5','#12b8b0','#1f586e'],
    ['#fff8e2','#ff9157','#fc542e','#892939'],
    ['#f4fbff','#c8dce9','#7d9db9','#394f6e']
  ];
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function curve(x,y,w,h,r){
    r=max(0,min(r,w/2,h/2));g.beginPath();
    g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
    g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
  }
  function paint(c,s,t=1){
    if(c){g.fillStyle=c;g.fill();}if(s){g.strokeStyle=s;g.lineWidth=t;g.stroke();}
  }
  function rect(x,y,w,h,r,c,s,t){curve(x,y,w,h,r);paint(c,s,t);}
  function dot(x,y,r,c,s,t){g.beginPath();g.arc(x,y,r,0,TAU);paint(c,s,t);}
  function arc(x,y,r,a,b,c,t=1){g.beginPath();g.arc(x,y,r,a,b);paint(null,c,t);}
  function line(pts,c,t=1,solid=false){
    g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    if(solid){g.closePath();paint(c);}else paint(null,c,t);
  }
  const poly=(pts,c)=>line(pts,c,1,true);
  function grad(x,y,u,v,...colors){
    const z=g.createLinearGradient(x,y,u,v);colors.forEach((c,k)=>z.addColorStop(k/(colors.length-1),c));return z;
  }
  function glow(x,y,r,c){
    const z=g.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,c);z.addColorStop(1,'rgba(14,33,48,0)');
    fill(x-r,y-r,2*r,2*r,z);
  }
  function label(txt,x,y,size,c=white,align='center',weight=700,font='Arial',italic=false){
    g.textAlign=align;g.textBaseline='middle';
    g.font=(italic?'italic ':'')+weight+' '+size+'px '+font+',"Microsoft YaHei",sans-serif';
    g.fillStyle=c;g.fillText(String(txt),x,y);
  }
  function local(x,y,a=0,scale=1){
    g.save();g.translate(x,y);if(a)g.rotate(a);if(scale!==1)g.scale(scale,scale);
  }
  function bolt(x,y,r=3){
    dot(x,y+.6,r+.65,'#091623');dot(x,y,r,grad(x,y-r,x,y+r,'#c7e1ef','#54718f'));
    line([x-.45*r,y+.38*r,x+.45*r,y-.38*r],'#2b4463',r*.37);
  }
  function marble(r,c,a){
    const cols=[finishes[2],finishes[0],finishes[1]][c%3]||finishes[2];
    dot(1,3,r+1,'#040c166b');
    const z=g.createRadialGradient(-r*.4,-r*.52,r*.06,r*.04,r*.02,r*1.06);
    [cols[0],cols[1],cols[2],cols[3],cols[1]].forEach((f,i)=>z.addColorStop([0,.28,.68,.92,1][i],f));
    dot(0,0,r,z,'#0d1724',1.6);arc(0,0,r-.8,PI*.84,PI*1.87,cols[0],1.3);
    local(0,0,a);arc(0,0,r*.69,.23,1.97,'rgba(255,243,202,.62)',r*.095);
    dot(r*.61,r*.28,r*.081,'#fff9ca');g.restore();
    local(-.39*r,-.46*r,-.69);rect(-r*.26,-r*.12,r*.52,r*.25,r*.15,'rgba(255,255,255,.94)');g.restore();
  }
  function tile(w,h,c){
    const f=[finishes[1],finishes[0],finishes[2]][c%3]||finishes[1],x=-w/2,y=-h/2;
    rect(x+1,y+1.6,w+1,h,2.8,'#050f1d88');
    rect(x,y,w,h,2.4,grad(0,y,0,-y,f[1],f[1],f[2]),'#101e2c',1.1);
    rect(x+.8,y+.7,w-1.8,2.1,1,f[0]);rect(x+.7,y+2,1.6,h-6,.8,'#ffffff5c');
    rect(-x-2.8,y+2,2,h-3,1,'#04142530');
    line([x+1,0,-x-1,0],'#19334860',1.2);
    for(const j of [-1,1]){
      dot(0,j*h*.245,1.55,'#173449');if(c%2&&j===1)dot(0,j*h*.37,1.52,'#173449');
    }
  }
  function beam(w,h,finish=3,tread=true){
    const x=-w/2,y=-h/2,f=finishes[finish];
    rect(x+.5,y+3,w,h,3,'#020d178c');
    rect(x,y,w,h,3,grad(0,y,0,-y,f[1],f[2],f[3]),'#06141e',1.2);
    rect(x+1,y+1,w-2,2,1,f[0]);
    if(w>29){
      rect(x+12,y+4,w-24,h-6,1.7,finish===3?'#20384c':'#0c1c3890');
      if(tread){
        for(let i=x+20;i<-x-16;i+=17)line([i-2,-y-2.7,i+2,y+5],finish===3?'#6987a4':'#ffd161',2.6);
        for(const i of [x+7,-x-7])bolt(i,.5,2.8);
      }
    }
  }
  function spokeRing(x,y,r,a){
    dot(x,y,r,'#213955','#435e78',1.8);dot(x,y,r*.8,'#0d1e31','#101c2d',2);
    local(x,y,a);
    for(let i=0;i<6;i++){g.rotate(TAU/6);line([0,0,0,r*.85],'#496982',r*.18);}
    bolt(0,0,r*.26);g.restore();
  }
  function pulley(p,it){
    const x=p.w/2;
    line([-x,-14,x,-14],ink,6);line([-x,-14,x,-14],gold,2.5);
    for(let j=0;j<2;j++){
      const s=j?1:-1,body=j?it?.second:it?.body,cy=body?((body.getPosition().y*UNIT-p.y)*cos(p.a)-(body.getPosition().x*UNIT-p.x)*sin(p.a)):p.h;
      line([s*(x+13),0,s*(x+13),cy-21,s*x,cy-12],ink,5);
      line([s*(x+13),0,s*(x+13),cy-21,s*x,cy-12],gold,2);
      line([s*x-22,cy-5,s*x,cy-14,s*x+22,cy-5],blue,2);
      local(s*x,cy);beam(60,11,j?1:2);g.restore();
      spokeRing(s*x,0,14,(cy-p.h)*s/14);
    }
  }
  function spring(p,it){
    const x=p.w/2,d=it?.slide?it.slide.getJointTranslation()*UNIT:0;
    rect(-x+2,21,p.w-4,9,3,grad(0,21,0,30,blue,'#364b66'),ink,1.1);
    for(const z of [-x+15,x-15]){
      const coil=[z,22];for(let i=1;i<7;i++)coil.push(z+(i%2?7:-7),22-(17-d)*i/7);
      coil.push(z,5+d);line(coil,'#071c2a',5);line(coil,mint,2.3);
    }
    local(0,d);beam(p.w,11,1,false);
    for(let i=-1;i<=1;i++)line([i*13-4,2,i*13,-1,i*13+4,2],'#e6fff3',1.8);
    g.restore();
  }
  function goal(w,h,won){
    const x=-w/2,y=-h/2;
    if(won)glow(0,0,72,'rgba(66,252,198,.62)');
    rect(x,y,w,h,5,won?mint:gold,'#07121f',1.8);
    rect(x+4,y+4,w-8,h-8,2,ink);
    const count=8,cell=(w-10)/count;
    for(let j=0;j<3;j++)for(let i=0;i<count;i++)if(!((j+i)%2))fill(x+5+i*cell,-cell*1.5+j*cell,cell,cell,won?mint:'#fff4d8');
    if(won){dot(0,0,12,mint,ink,2);line([-6,0,-2,4,6,-5],ink,3);}
  }
  function partPose(p,it){
    const fixed=p.type==='pulley'||p.type==='spring',pos=it&&!fixed?it.body.getPosition():null;
    return pos?[pos.x*UNIT,pos.y*UNIT,it.body.getAngle()]:[p.x,p.y,p.a];
  }
  function piece(p,it=null){
    const [x,y,a]=partPose(p,it),{type:t,w,h,c}=p;
    const hot=it&&it.hot>=0?max(0,1-(sim.tick-it.hot)/32):0;
    if(hot>.15&&trail)glow(x,y,42,'rgba(87,226,204,'+(.36*hot)+')');
    local(x,y,t==='ball'?0:a);
    switch(t){
      case 'ball':marble(w/2,c,a);break;
      case 'tile':tile(w,h,c);break;
      case 'rail':beam(w,h);break;
      case 'wheel':{
        const r=w/2;
        dot(0,0,r+2,null,'#335371',1.1);
        for(let i=0;i<4;i++){arc(0,0,r-6,i*PI/2+.21,i*PI/2+1.36,'#69859c',1.3);}
        beam(w,15,2);g.rotate(PI/2);beam(w,15,2);
        dot(0,0,15,'#1b3549',gold,3);bolt(0,0,8);break;
      }
      case 'lever':
        local(0,0,-a);
        poly([-21,30,0,-6,21,30],ink);poly([-18,28,0,-3,18,28],gold);
        poly([-10,25,0,9,10,25],'#233a50');rect(-24,26,48,6,2,'#7995ac',ink);g.restore();
        beam(w,h,0);dot(0,0,12,'#132b3e','#f8cd64',2);bolt(0,0,7);break;
      case 'pulley':pulley(p,it);break;
      case 'spring':spring(p,it);break;
      case 'goal':goal(w,h,!!it&&sim.wins.has(p.id));break;
    }
    g.restore();
  }
  function linkPoint(p){
    const it=sim?.byId.get(p.id);
    if(p.type==='pulley'){
      const q=it?.body.getPosition();
      return q?[q.x*UNIT,q.y*UNIT]:[p.x-p.w/2*cos(p.a)-p.h*sin(p.a),p.y-p.w/2*sin(p.a)+p.h*cos(p.a)];
    }
    return partPose(p,it);
  }
  function links(){
    for(const [a,b] of design.links){
      const [x,y]=linkPoint(info(a)),[u,v]=linkPoint(info(b));
      line([x,y,u,v],ink,7);line([x,y,u,v],gold,3.4);line([x,y-1,u,v-1],'#fff2ab',1.1);
    }
  }
  function trails(){
    if(!trail||!sim)return;
    for(const [id,pts] of sim.traces){
      const c=[orange,gold,mint][sim.byId.get(id).p.c%3];
      for(let k=1;k<pts.length;k++){
        const [x,y]=pts[k-1],[u,v]=pts[k];if(hypot(x-u,y-v)<.5)continue;
        g.globalAlpha=.68*k/pts.length;line([x,y,u,v],c,1+6*k/pts.length);
      }
    }
    g.globalAlpha=1;
  }

