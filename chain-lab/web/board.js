  function skin(){
    fill(0,0,width,height,grad(0,0,width,height,'#13283b','#081424','#0e2033'));
    g.beginPath();
    for(let j=0;j<height+width;j+=18*ui){
      g.moveTo(j,0);g.lineTo(j-height,height);
    }
    paint(null,'#4368870c',2*ui);
  }
  function board(x,y,s,clean=false){
    const w=s*BW,h=s*BH;
    sheet={x,y,s,w,h};editTools=null;
    local(x,y,0,s);
    rect(-5,-4,BW+10,BH+12,15,'#040d18','#30485e',1.3);
    rect(-3,-3,BW+6,BH+6,13,'#0c1d2e','#48647d');
    curve(0,0,BW,BH,11);g.clip();
    fill(0,0,BW,BH,grad(0,0,0,BH,'#19354b','#142c43','#102339'));
    glow(84,88,280,'rgba(47,128,147,.24)');glow(394,496,260,'rgba(10,41,85,.23)');
    g.beginPath();
    for(let i=10;i<BW;i+=20)for(let j=15;j<BH;j+=20)g.rect(i-1,j-1,2,2);
    paint('#09182bab');
    g.beginPath();
    for(let i=10;i<BW;i+=20)for(let j=15;j<BH;j+=20)g.rect(i-1,j+.6,2,.7);
    paint('#90b7d242');
    g.beginPath();
    for(let i=10;i<BW;i+=100)for(let j=15;j<BH;j+=100){
      g.moveTo(i-3,j);g.lineTo(i+3,j);g.moveTo(i,j-3);g.lineTo(i,j+3);
    }
    paint(null,'#46627a');
    g.beginPath();
    for(let i=10;i<BW;i+=10)for(const yy of [0,BH]){
      g.rect(i,yy===0?0:yy-(i%50===0?6:3),1,i%50===0?6:3);
    }
    paint('#769fb561');
    if(!design.parts.length){
      dot(210,245,33,null,'#537994',2);line([194,245,226,245],mint,3);line([210,229,210,261],mint,3);
      label('把零件拖到这里',210,308,20,white);label('也可以轻点零件，再拖动摆放',210,340,14,blue);
    }
    for(const p of design.parts){
      if(p.type==='wheel'){
        const r=p.w/2;
        local(p.x,p.y);dot(0,0,r+6,'#10283b77','#34546b',1);
        for(let i=0;i<32;i++){
          g.rotate(TAU/32);
          line([r+8,0,r+(i%4===0?13:10),0],i%4===0?'#63879b':'#416177',1.3);
        }
        for(let i=0;i<4;i++){
          g.rotate(PI/2);arc(0,0,r+6,.08,.48,'#578094',2.1);arc(0,0,r+6,.56,.63,'#f7974790',2);
        }
        g.restore();
      }
      if(p.type==='goal'){
        local(p.x,p.y,p.a);
        glow(0,0,71,'rgba(255,193,58,.15)');
        for(let i=-2;i<=2;i++)rect(i*11-3.5,-24,7,3,1.5,sim?.wins.has(p.id)?mint:'#f7ba4f');
        g.restore();
      }
      if(p.type==='lever'){
        local(p.x,p.y);
        for(const sign of [-1,1]){
          const a=p.a+(sign===1?0:PI);
          arc(0,0,p.w*.49,a-.55,a+.55,'#49647b',1.4);
          for(let j=-3;j<=3;j++){
            local(0,0,a+.18*j);line([p.w*.49+3,0,p.w*.49+6,0],'#597b90',1.2);g.restore();
          }
        }g.restore();
      }
    }
    links();trails();
    for(const p of design.parts)piece(p,sim?.byId.get(p.id));
    if(sim)for(const q of particles){
      g.globalAlpha=min(1,q.life*5);
      local(q.x,q.y,q.life*7);rect(-1.5,-3,3,q.won?8:5,1,q.color);g.restore();
    }
    g.globalAlpha=1;
    if(selected&&!clean)selection(info(selected));
    if(!sim&&!selected&&chosen===0&&design.parts[2]?.type==='ball'&&!undo.length){
      const {x:bx,y:by}=design.parts[2];
      arc(bx,by,24,PI*.27,PI*1.75,'#ffb76fa6',1.4);
      for(let j=0;j<3;j++)line([bx+31+j*10,by-4+j*3,bx+35+j*10,by+2+j*3,bx+29+j*10,by+5+j*3],['#ffe6a9','#fbc777','#ce9f58'][j],2.6);
    }
    if(sim&&flash>=0&&sim.tick-flash<190&&!clean){
      const f=clamp((sim.tick-flash)/20,0,1);
      local(210,64+(1-f)*-22,0,.85+.15*f);
      rect(-92,-21,184,42,21,'#081a29eb',mint,1.6);dot(-66,0,11,mint);
      line([-71,0,-67,4,-60,-4],ink,2.5);label('成功触达终点',14,1,18,white);
      g.restore();
    }
    g.restore();
  }
  function selection(p){
    if(!p)return;
    const {x,y,a,w,h,type:t}=p,col=linking?gold:mint;
    const bh=t==='spring'?40:t==='pulley'?h+28:h,bw=t==='pulley'?w+60:w;
    const cy=t==='spring'?12:t==='pulley'?h/2:0;
    local(x,y,a);rect(-bw/2-5,cy-bh/2-5,bw+10,bh+10,7,'#52ead61a',col,1.9);g.restore();
    const r=max(13,14*ui/sheet.s),relY=min(-r*2.9,-bh/2-9-r)+cy;
    let ux=x-relY*sin(a),uy=y+relY*cos(a);
    if(uy<r+4||uy>BH-r-4||ux<r+4||ux>BW-r-4){
      ux=x+relY*sin(a);uy=y-relY*cos(a);
    }
    ux=clamp(ux,r+4,BW-r-4);uy=clamp(uy,r+4,BH-r-4);
    editTools={ux,uy,r,angle:atan2(uy-y,ux-x)};
    if(!linking){
      line([x,y,ux,uy],col,1.5);dot(ux,uy,r,col,ink,1.4);icon('rotate',ux,uy,r*1.37,ink);
      if(t==='rail'||t==='lever'){
        const z=x+w/2*cos(a),k=y+w/2*sin(a);
        editTools.z=z;editTools.k=k;
        dot(z,k,r,col,ink,1.5);local(z,k,a);line([-7,0,7,0],ink,2);line([4,-3,7,0,4,3],ink,2);line([-4,-3,-7,0,-4,3],ink,2);g.restore();
      }
    }
    dot(x,y,4.5,col,ink,1.6);
  }
  function preview(d,x,y,w,h,active=false){
    rect(x,y,w,h,8,active?'#1e4050':'#102337',active?mint:'#334961',active?1.7:1);
    if(!d.parts.length){icon('new',x+w/2,y+h/2,min(w,h)*.38,mint);return;}
    const s=min((w-12)/BW,(h-10)/BH);
    local(x+w/2-s*BW/2,y+h/2-s*BH/2,0,s);
    for(const p of d.parts){
      const {x:u,y:v,a,w:q,h:z,c,type:t}=p;
      local(u,v,a);
      if(t==='ball')dot(0,0,q*.62,[orange,gold,mint][c%3]);
      if(t==='tile')rect(-6.5,-z/2,13,z,3,[mint,gold,orange][c%3]);
      if(t==='wheel'||t==='lever'||t==='rail'){
        rect(-q/2,-8,q,16,5,t==='rail'?'#b7d2e6':t==='lever'?gold:orange);
        if(t==='wheel')rect(-8,-q/2,16,q,5,orange);
        if(t!=='rail')dot(0,0,9,white);
      }
      if(t==='spring'||t==='goal')rect(-q/2,-12,q,24,5,t==='goal'?gold:mint);
      if(t==='pulley'){line([-q/2,z,-q/2,0,q/2,0,q/2,z],gold,7);for(const k of [-1,1])rect(k*q/2-30,z-6,60,12,4,mint);}
      g.restore();
    }
    g.restore();
  }
  function icon(t,x,y,size,c=white){
    local(x,y,0,size/24);
    const l=(...p)=>line(p,c,2.1);
    if(t==='play')poly([-6,-9,9,0,-6,9],c);
    if(t==='pause'){rect(-7,-8,5,16,1,c);rect(2,-8,5,16,1,c);}
    if(t==='step'){poly([-8,-8,5,0,-8,8],c);l(8,-8,8,8);}
    if(t==='reset'||t==='rotate'){arc(0,0,8.3,-PI*.8,PI*.96,c,2.1);l(-8,-9,-7,-4,-2,-5);}
    if(t==='speed'){arc(0,2,8.6,-PI*1.15,.47,c,2);l(-8,6,8,6);l(0,2,4,-5);dot(0,2,2,c);}
    if(t==='trail'){arc(2,6,12,-2.93,-1.2,c,2);dot(-9,5,1.4,c);dot(7,-5,4,c);dot(-5,8,1,c);}
    if(t==='scenes'||t==='files'){
      if(t==='scenes')for(const i of [-1,1])for(const j of [-1,1])rect(5*i-3.5,5*j-3.5,7,7,1.7,null,c,1.85);
      else {l(-8,9,-8,-9,4,-9,9,-4,9,9,-8,9);l(-4,-9,-4,-3,4,-3,4,-9);l(-4,9,-4,2,5,2,5,9);}
    }
    if(t==='help'){dot(0,0,9,null,c,2);label('?',0,.8,14,c);}
    if(t==='close'){l(-6,-6,6,6);l(-6,6,6,-6);}
    if(t==='done'){l(-8,0,-2,6,8,-6);}
    if(t==='link'){
      local(0,0,-.8);for(let k of [-1,1])rect(5*k-5,-4,10,8,4,null,c,2.1);l(-4,0,4,0);g.restore();
    }
    if(t==='undo'||t==='redo'){
      if(t==='redo')g.scale(-1,1);
      l(-4,-8,-9,-3,-4,2);g.beginPath();g.moveTo(-8,-3);g.bezierCurveTo(3,-4,8,-3,9,7);paint(null,c,2.1);
    }
    if(t==='new'){l(0,-8,0,8);l(-8,0,8,0);}
    if(t==='copy'){rect(-4,-4,13,13,2,null,c,1.9);l(4,-8,-8,-8,-8,4);}
    if(t==='delete'||t==='erase'){l(-9,-6,9,-6);l(-3,-9,3,-9);l(-7,-5,-6,9,6,9,7,-5);l(-2,-2,-2,5);l(2,-2,2,5);}
    if(t==='next')l(-3,-6,3,0,-3,6);
    if(t==='chev')l(-5,-2,0,3,5,-2);
    if(t==='time'){dot(0,1.5,8,null,c,2);l(-2,-10,2,-10);l(0,-4,0,2,3,4);}
    g.restore();
  }

