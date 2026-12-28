export function makeFactory(window,withTypeface){
/* Ant Colony | 蚂蚁文明 · original offline Canvas 2D simulation
 * World units are independent of the viewport. The only clock is update(dt).
 * All sprites, landscapes and icons are drawn here with vector primitives.
 */
function createColony(canvas, width, height, dpr = 1) {
  
  let ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2, {sin, cos, atan2, sqrt, min, max, abs, round, floor} = Math;
  const clamp = (x, lo, hi) => max(lo, min(x, hi));
  const d2 = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
  function sequence(seed) {
    return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  }
  const W = 480, H = 720, CELL = 6, COLS = W/CELL, ROWS = H/CELL, SIZE = COLS*ROWS;
  const DT = 1/30, MAX_FOOD = 25, MAX_STONES = 34, MAX_ANTS = 800;
  const starts = [32,64,144,320,600], rates = [.25,.5,1,2,4];
  const weatherNames = ['自动','晴天','下雨','干旱'], grades = ['节能','标准','高清'];
  const amber = '#ff9b55', blue = '#71ceff', cream = '#fff5cf', gold = '#ffdc7c', muted = '#c5d6b3';
  const teamColors = [amber,blue], teamNames = ['赤蚁','蓝蚁'];
  let w,h,ratio,wide,scale,layout,unit,land,objects,atlas,scentLayer,agentLayer,toolsLayer;
  let lastAntFrame=-1,lastFocus=-1;
  let lastTick=-1,lastOverlay=false,lastPulse=false,frameDirty=true;
  let hudBoundsChanged=true,hudTop,hudBottom,hudDirty=true,hudDay=-1,hudWeather=-1,hudAnt=-1,hudLoad=-1;
  let hudHits=[],counterPositions=[];
  let worldDirty=true, scentDirty=true, nextPaint=0;
  let rng, groups, food, rocks, agents, time, serial, tick, nextFruit, nextRain, nextRock, history;
  let selected = 'food', mode='experiment', speed=1, paused=false, trails=true, weatherChoice=0, weather=1;
  let initial = [64,64], planned=initial.slice(), evaporation=1, quality=1;
  let accumulator=0, uiTime=0, panel='', hits=[], down=null, focus=0, toast='', toastUntil=0, pulses=[];
  const barriers = new Uint8Array(SIZE);
  const index = (x,y) => floor(x/CELL) + floor(y/CELL)*COLS;
  const blocked = (x,y) => x<6 || x>=W-6 || y<6 || y>=H-6 || barriers[index(x,y)]!==0;
  function rebuildBarriers(){
    barriers.fill(0);
    for (const o of rocks) {
      const r=o.r+3;
      for(let y=max(0,floor((o.y-r)/CELL)); y<min(ROWS,(o.y+r)/CELL); y++)
        for(let x=max(0,floor((o.x-r)/CELL)); x<min(COLS,(o.x+r)/CELL); x++){
          const i=x+y*COLS;
          if(((x+.5)*CELL-o.x)**2 + ((y+.5)*CELL-o.y)**2 < r*r){
            barriers[i]=1;
            groups[0].trail[i]=groups[1].trail[i]=0;
          }
        }
    }
    // A newly dropped obstacle pushes residents to the nearest free rim.
    for (const a of agents) if(blocked(a.x,a.y)){
      outer: for(let r=6;r<120;r+=6) for(let k=0;k<16;k++){
        const x=a.x+r*cos(k*TAU/16), y=a.y+r*sin(k*TAU/16);
        if(!blocked(x,y)){a.x=x;a.y=y;break outer;}
      }
    }
    lastAntFrame=-1;
    worldDirty=scentDirty=true;
  }
  function patch(x,y,q,kind=0){
    food.push({x,y,q,capacity:q,kind,seed:floor(rng()*10000),harvest:[0,0]});
    worldDirty=true;
  }
  function stone(x,y,r,life=Infinity,water=false){
    rocks.push({x,y,r,life,water,seed:floor(rng()*10000)});
    rebuildBarriers();
  }
  function freePoint(p,margin){
    return groups.every(g=>d2(g,p)>(margin+42)**2)
      && rocks.every(o=>d2(o,p)>(o.r+margin+3)**2)
      && food.every(f=>d2(f,p)>(margin+18)**2);
  }
  function growRandom(kind){
    for(let n=0;n<26;n++){
      const p={x:40+rng()*(W-80),y:44+rng()*(H-88)};
      if(!freePoint(p,kind===2?29:19))continue;
      if(kind===0) patch(p.x,p.y,90+floor(rng()*90),floor(rng()*3));
      else if(kind===1) stone(p.x,p.y,16+rng()*10,23);
      else stone(p.x,p.y,26+rng()*10,12+rng()*7,true);
      break;
    }
  }
  function colony(id,x,y,count){
    return {id,x,y,n:0,stock:round(count*.75),cap:Math.ceil(count*1.12),chambers:1,
      trail:new Float32Array(SIZE),roles:[0,0,0],delivered:0,shared:0,born:0,lost:0,
      brood:0,build:0,room:0,hungry:0,consumed:0,spent:0,origin:round(count*.75)};
  }
  function spawn(g,founder=false){
    const a=rng()*TAU, radius=founder?4+rng()*55:6;
    const role=g.roles[1]<g.n*.09?1:g.roles[2]<g.n*.095?2:0;
    agents.push({id:++serial,g,role,x:g.x+radius*cos(a),y:g.y+radius*sin(a),a,goal:a,
      speed:39+rng()*14,carry:0,trip:0,life:founder?36+rng()*150:128+rng()*72,
      bias:rng()<.5?-1:1,wall:0,task:rng()*TAU,phase:rng()*8,turn:0});
    g.n++; g.roles[role]++;
    if(!founder)g.born++;
  }
  function reset(counts,settle=false){
    initial=counts.slice();planned=initial.slice();rng=sequence(412789);lastAntFrame=-1;
    groups=[colony(0,134,487,counts[0]),colony(1,346,222,counts[1])];
    agents=[];rocks=[];food=[];history=[];pulses=[];serial=time=tick=focus=accumulator=0;
    nextFruit=8;nextRain=0;nextRock=27;weather=weatherChoice||1;
    patch(102,127,228,2); patch(244,345,340,0); patch(404,412,202,1);
    patch(319,599,260,2); patch(65,340,195,0);patch(415,88,194,0);
    stone(176,258,24);stone(313,459,27);stone(231,93,15);stone(386,548,12);
    stone(240,545,12);stone(50,565,25);stone(392,310,13);
    for(const g of groups)for(let i=0;i<counts[g.id];i++)spawn(g,true);
    if(settle){
      for(let k=0;k<330;k++)simulate(true);
      // The scouting preview seeds discovered trails, not a head start on growth.
      for(const g of groups)g.build=g.brood=0;
    }
    time=tick=0;nextFruit=8;
    history.push(groups.map(g=>g.n));
    worldDirty=scentDirty=true;
  }
  function changeWeather(v){
    weather=v;
    if(weather===2)nextRain=time;
    else {
      rocks=rocks.filter(o=>!o.water);
      rebuildBarriers();
    }
  }
  function environment(){
    if(!weatherChoice){
      const target=[1,2,1,3][floor(time/34)%4];
      if(target!==weather)changeWeather(target);
    }
    if(time>=nextFruit){
      nextFruit=time+(weather===3?13:weather===2?4:7);
      if(food.length<11)growRandom(0);
    }
    if(time>=nextRock){
      nextRock=time+19+rng()*10;
      if(rocks.length<MAX_STONES)growRandom(1);
    }
    if(weather===2 && time>=nextRain){
      nextRain=time+5;
      if(rocks.length<MAX_STONES+3)growRandom(2);
    }
    for(let i=rocks.length-1;i>=0;i--){
      if((rocks[i].life-=DT)<=0){rocks.splice(i,1);rebuildBarriers();}
    }
  }

  // Local food search, a bounded forward cone of scent sensors and path integration.
  // No destination list, route or distance map is shared between agents.
  function nose(field,x,y,dir){
    const px=x+cos(dir)*15,py=y+sin(dir)*15;
    if(blocked(px,py))return -1;
    const i=index(px,py);
    return field[i]+.28*(field[i-1]+field[i+1]+field[i-COLS]+field[i+COLS]);
  }
  function forage(a,dx,dy,home2){
    const g=a.g;
    if(a.carry){
      if(home2<14*14){
        g.stock++;g.delivered++;
        a.carry=0;a.trip=0;a.goal=a.a+=Math.PI+rng()*.76-.38;a.wall=0;
        return;
      }
      // Food scent is strong near the source. A long, unsuccessful trip fades out.
      const i=index(a.x,a.y),field=g.trail,weight=.32/(1+.095*a.trip);
      field[i]=min(7,field[i]+weight);
      if(!barriers[i-1])field[i-1]=min(7,field[i-1]+weight*.22);
      if(!barriers[i+1])field[i+1]=min(7,field[i+1]+weight*.22);
      if(!barriers[i-COLS])field[i-COLS]=min(7,field[i-COLS]+weight*.22);
      if(!barriers[i+COLS])field[i+COLS]=min(7,field[i+COLS]+weight*.22);
      a.goal=atan2(dy,dx)+(rng()-.5)*.29;
      return;
    }
    let nearest=-1,best=56*56;
    for(let i=0;i<food.length;i++){
      const f=food[i],dist=d2(f,a);
      if(dist<best){best=dist;nearest=i;}
    }
    if(nearest>=0){
      const f=food[nearest];
      if(best<15*15){
        const level=floor(f.q*4/f.capacity);
        f.q--; f.harvest[g.id]++; if(f.harvest[1-g.id])g.shared++;
        a.carry=1+(f.kind%2);a.trip=0;a.wall=0;
        a.goal=a.a=atan2(dy,dx);
        if(f.q<=0)food.splice(nearest,1);
        if(!f.q || floor(f.q*4/f.capacity)!==level)worldDirty=true;
      }else a.goal=atan2(f.y-a.y,f.x-a.x);
      return;
    }
    if(a.trip>17){
      if(home2<25*25){a.trip=0;a.goal=a.a+=Math.PI;}
      else a.goal=atan2(dy,dx);
      return;
    }
    // A minority of workers keep scouting even on a well-marked scent trail.
    const exploratory=(a.id%7===0);
    let heading=a.a,high=.036;
    if(!exploratory){
      for(let k=-2;k<=2;k++){
        const dir=a.a+k*.53;
        let reward=nose(g.trail,a.x,a.y,dir);
        if(cos(dir)*dx+sin(dir)*dy>0)reward*=.12;
        reward*= (.86+.28*rng())*(1-abs(k)*.1);
        if(reward>high){heading=dir;high=reward;}
      }
    }
    a.goal=heading+(rng()-.5)*(high>.036?.38:.97);
  }
  function tend(a,dx,dy,home2){
    const g=a.g;
    if(a.role===1){
      // Builders shuttle between the work face and the spoil pile.
      const r=a.carry?45+g.chambers*2:10;
      const tx=dx+r*cos(a.task),ty=dy+r*sin(a.task);
      a.goal=atan2(ty,tx);
      if(tx*tx+ty*ty<9*9 || a.trip>6){
        if(a.carry){
          if(a.trip<=6 && g.chambers<8)g.build++;
          a.carry=0;a.task=rng()*TAU;
        } else a.carry=3;
        a.trip=0;
      }
    }else{
      // Nurses add brood care only when close to the nursery.
      a.task+=.34;
      a.goal=atan2(dy+21*sin(a.task),dx+26*cos(a.task))+(rng()-.5)*.5;
      if(home2<35*35 && g.n<g.cap && g.stock>3)g.brood+=DT*3;
    }
  }
  function move(a){
    const dx=a.g.x-a.x,dy=a.g.y-a.y, home2=dx*dx+dy*dy;
    a.trip+=DT;
    if((tick+a.id)%3===0){
      if(a.role===0)forage(a,dx,dy,home2);
      else tend(a,dx,dy,home2);
      // Test neighbouring headings; retain a side while skirting a barrier.
      if(blocked(a.x+cos(a.goal)*11,a.y+sin(a.goal)*11)){
        if(!a.wall && rng()>.5)a.bias*=-1;
        a.wall=8;
        for(let step=1;step<=6;step++){
          const alt=a.goal+a.bias*.52*step;
          if(!blocked(a.x+cos(alt)*11,a.y+sin(alt)*11)){a.goal=alt;break;}
        }
      }else if(a.wall)a.wall--;
    }
    const delta=a.goal-a.a;
    a.a+=clamp(atan2(sin(delta),cos(delta)),-.37,.37);
    const v=a.speed*DT*(a.role===2?.64:a.carry?.85:1)*(weather===2?.82:1);
    const x=a.x+cos(a.a)*v,y=a.y+sin(a.a)*v;
    if(blocked(x,y)){
      a.a+=a.bias*(1.32+rng()*.45);a.goal=a.a;a.wall=10;
    }else {a.x=x;a.y=y;a.phase+=v*.44;}
  }
  function sustain(g){
    const count=g.n;
    if(!count)return;
    const waterCost=weather===3?1.6:1;
    g.consumed+=count*DT*.018*waterCost;
    if(g.consumed>=1){
      const eat=min(g.stock,floor(g.consumed));g.consumed-=floor(g.consumed);
      g.stock-=eat;g.spent+=eat;
    }
    g.hungry=g.stock?0:g.hungry+DT;
    if(g.build>=6+g.chambers*5+count*.21 && g.stock>=8 && g.chambers<8){
      g.stock-=8;g.spent+=8;g.build=0;g.chambers++;g.cap=min(MAX_ANTS,g.cap+12+floor(initial[g.id]*.055));
      worldDirty=true;
    }
    if(g.n<g.cap && g.brood>=8 && g.stock>=4){
      g.stock-=3;g.spent+=3;g.brood-=8;spawn(g);
    }
  }
  function simulate(settling=false){
    time+=DT;tick++;
    if(!settling)environment();
    if(tick%6===0){
      const k=Math.exp(-.20*evaporation*(weather===2?.28:weather===3?.24:.115));
      for(const g of groups){
        const trail=g.trail;
        for(let i=0;i<SIZE;i++)if(trail[i])trail[i]=trail[i]<.02?0:trail[i]*k;
      }
      scentDirty=true;
    }
    for(let i=agents.length-1;i>=0;i--){
      const a=agents[i],g=a.g;
      if(!settling && (a.life-=DT*(g.hungry>5?6:1))<=0){
        g.n--;g.lost++;g.roles[a.role]--;
        agents[i]=agents[agents.length-1];agents.pop();
        if(focus===a.id)focus=0;
      }else move(a);
    }
    if(!settling){
      for(const g of groups)sustain(g);
      if(tick%60===0){history.push(groups.map(g=>g.n));if(history.length>60)history.shift();}
    }
  }

  // Drawing primitives. Offscreen layers are bounded and regenerated at resize.
  function layer(width,height,previous){
    const node=previous||document.createElement('canvas');
    node.width=max(1,min(2048,Math.ceil(width)));
    node.height=max(1,min(2048,Math.ceil(height)));
    return node;
  }
  function disk(c,x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill();
  }
  function oval(c,x,y,rx,ry,fill,rotation=0){
    c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,TAU);c.fillStyle=fill;c.fill();
  }
  function poly(c,points,fill,edge,size=1){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(edge){c.lineWidth=size;c.strokeStyle=edge;c.stroke();}
  }
  function rounded(c,x,y,bw,bh,r,fill,border,size=1){
    r=min(r,bw*.5,bh*.5);c.beginPath();c.moveTo(x+r,y);
    c.arcTo(x+bw,y,x+bw,y+bh,r);c.arcTo(x+bw,y+bh,x,y+bh,r);
    c.arcTo(x,y+bh,x,y,r);c.arcTo(x,y,x+bw,y,r);c.closePath();
    if(fill){c.fillStyle=fill;c.fill();}
    if(border){c.lineWidth=size;c.strokeStyle=border;c.stroke();}
  }
  function gradient(c,x,y,ex,ey,colors){
    const f=c.createLinearGradient(x,y,ex,ey);
    colors.forEach((color,i)=>f.addColorStop(i/(colors.length-1),color));
    return f;
  }
  function halo(c,x,y,r,colors){
    const f=c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((color,i)=>f.addColorStop(i/(colors.length-1),color));
    disk(c,x,y,r,f);
  }
  function transform(c,x,y,k=1,angle=0){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);if(k!==1)c.scale(k,k);
  }
  function line(c,x,y,x1,y1,color,size=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.strokeStyle=color;c.lineWidth=size;c.stroke();
  }
  function leaf(c,x,y,a,l,b,pal,detail=true){
    transform(c,x,y,1,a);const s=b*.55;
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.27,-b,l,-b*.32);
    c.quadraticCurveTo(l*.72,b,0,0);c.fillStyle=pal[0];c.fill();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.27,-b,l,-b*.32);
    c.quadraticCurveTo(l*.57,-b*.19,0,0);c.fillStyle=pal[1];c.fill();
    if(detail){
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.57,-b*.19,l*.91,-b*.27);
      c.strokeStyle=pal[2];c.lineWidth=max(.5,b*.044);c.stroke();
      for(let j=1;j<=4;j++){
        const q=j*.17;
        line(c,l*q,-q*.30*b,l*(q+.11),-s+q*.07*b,pal[2],b*.03);
        line(c,l*q,-q*.30*b,l*(q+.15),s*(.45-.25*q),pal[2],b*.03);
      }
    }
    c.restore();
  }
  const leaves=[['#29583d','#47783d','#91aa54'],['#174939','#296749','#70a360'],
    ['#56833f','#86a94b','#c3d971'],['#488135','#699d3e','#a9cc5d'],
    ['#2d6738','#53934d','#8ebe60'],['#104938','#246149','#58a15c']];
  function flower(c,x,y,k,r,white=true){
    transform(c,x,y,k,r);
    for(let i=0;i<8;i++){
      c.rotate(TAU/8);
      oval(c,1,6,2.7,4,white?'#fffada':'#ef9931');
      oval(c,.6,4,1.1,2.75,white?'#f2eabc':'#fcbd42');
    }
    disk(c,0,0,3.45,'#e28729');disk(c,-.6,-.7,2.9,'#ffcb37');disk(c,-1.3,-1,.92,'#fff697');c.restore();
  }
  function twig(c,x,y,a,length,k){
    transform(c,x,y,k,a);c.lineCap='round';
    const path=[0,0,length*.3,-4,length*.5,2,length*.8,-1,length,1];
    poly(c,path,null,'#56371e50',5.7);poly(c,path,null,'#996537',4.2);
    poly(c,[length*.51,2,length*.6,8,length*.75,12],null,'#875532',2.9);
    poly(c,[length*.01,-1,length*.3,-5,length*.5,.3,length*.77,-2],null,'#da9d54',1.3);
    c.restore();
  }
  function fern(c,x,y,l,a,p){
    transform(c,x,y,1,a);
    for(let i=0;i<10;i++){
      const f=i/10,len=l*(.30-.22*f),px=f*l,py=l*f*f*.25;
      leaf(c,px,py,-.98+f*.81,len,len*.27,p,false);
      leaf(c,px,py,1.14-f*.21,len,len*.24,p,false);
    }
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.48,0,l,l*.25);
    c.lineWidth=l*.018;c.strokeStyle=p[2];c.stroke();c.restore();
  }
  function mushroom(c,x,y,k,a){
    transform(c,x,y,k,a);
    oval(c,2,11,10,3,'#17291655');oval(c,0,5,3.2,7.3,'#f5dead');
    oval(c,0,4,10,3,'#ad582f');oval(c,0,0,11,7,'#c03f26');oval(c,-1.5,-1.9,9.6,5.6,'#fa6132');
    for(const p of [[0,1,2],[-6,-2,1.8],[5,-3,1.75],[-2,-5,1]])disk(c,...p,'#fff2cf');
    c.restore();
  }
  function terrain(){
    const R=sequence(13137),z=unit;
    const c=land.getContext('2d');c.setTransform(land.width/w,0,0,land.height/h,0,0);
    c.fillStyle=gradient(c,0,0,w*.52,h,['#b88240','#e9b966','#e3a960','#986f35']);c.fillRect(0,0,w,h);
    // Light in the clearing, patches of dry earth and coarse mineral grain.
    halo(c,w*.40,h*.41,max(w,h)*.60,['#ffe8a2c7','#ffda8766','#d68a4500']);
    for(let i=0;i<105;i++){
      const x=R()*w,y=R()*h,r=z*(20+R()*58);
      halo(c,x,y,r,[R()>.55?'#fcf1b039':'#9f501b26','#f0be7900']);
    }
    for(let i=0;i<6800;i++){
      const x=R()*w,y=R()*h,r=(.35+R()*1.18)*z;
      oval(c,x,y,r,r*.56,R()>.54?'#96501a33':'#fff4ba57',R()*2);
    }
    for(let i=0;i<275;i++){
      const x=R()*w,y=R()*h,r=z*(1+R()*3);
      oval(c,x,y+r*.37,r,r*.66,'#94552475');
      oval(c,x,y,r*.91,r*.57,'#d39855');oval(c,x-r*.18,y-r*.3,r*.59,r*.24,'#ffe1a1b0');
      if(R()<.4)oval(c,x+r*1.55,y+r*.75,r*.48,r*.29,'#a56d3f75');
    }
    for(let i=0;i<23;i++)twig(c,R()*w,R()*h,R()*TAU,18+R()*21,z*(.5+R()*.55));
    for(let i=0;i<39;i++){
      const x=R()*w,y=R()*h;
      if(R()<.6){
        for(let j=-1;j<=1;j++)leaf(c,x,y,j*.65-1.6,z*(6+R()*9),z*(2+R()*2.7),leaves[2],false);
      }else leaf(c,x,y,R()*TAU,z*(13+R()*16),z*(5+R()*6),['#be6e24','#e59a35','#f3be5c']);
    }
    // Understory. Anchors follow the edge rather than a stretched design image.
    const th=(wide?33*scale:73*scale)+window.frame.y,bh=(wide?43*scale:87*scale)+window.frame.b;
    const edge=(side,t,offset)=> side===0?[t*w,th+offset]:side===1?[w-offset,t*h]:
      side===2?[t*w,h-bh-offset]:[offset,t*h];
    c.fillStyle=gradient(c,0,0,0,th,['#163629','#284f31','#223e2b00']);c.fillRect(0,0,w,th);
    c.fillStyle=gradient(c,0,h-bh,0,h,['#26412400','#2e5836','#183a2e']);c.fillRect(0,h-bh,w,bh);
    for(let side=0;side<4;side++){
      const count=round((side%2?h:w)/(z*18));
      for(let i=0;i<=count;i++){
        const [x,y]=edge(side,i/count,side%2?-28*z:-10*z);
        halo(c,x,y,(55+R()*32)*z,['#123719ef','#39502da0','#3e461400']);
      }
    }
    for(let pass=0;pass<3;pass++){
      for(let side=0;side<4;side++){
        const count=round((side%2?h:w)/(z*15));
        for(let i=0;i<=count;i++){
          const t=(i+R()*.8)/count,corner=(Math.pow(abs(t-.5)*2,3))*27;
          const delta=side%2?-9+corner:3+corner,theta=(side+1)*Math.PI*.5;
          const [x,y]=edge(side,t,(delta-R()*28-pass*8)*z);
          const len=(19+R()*36-pass*2)*z,rot=theta+(R()-.5)*2.6;
          if(pass===0){
            disk(c,x,y,len*.68,'#193c28');
            leaf(c,x+2,y+3,rot,len+z*5,len*.54,['#26341388','#42351750'],false);
          }
          const p=pass===0?leaves[1]:pass===1?leaves[round(2+R()*2)]:leaves[R()<.5?0:5];
          leaf(c,x,y,rot,len,len*(.31+R()*.21),p);
          if(pass===1 && R()<.26)fern(c,x,y,len*1.3,theta+R()*1.9-.95,leaves[2]);
          if(pass===2 && R()<.19)flower(c,x+cos(rot)*len*.6,y+sin(rot)*len*.6,z*(.5+.51*R()),R(),R()>.26);
        }
      }
    }
    const canopy=sequence(9785);
    for(let side=0;side<2;side++){
      for(let i=0;i<w/(14*z);i++){
        const x=canopy()*w,y=side?h:0,rot=(side?-1:1)*Math.PI*.5+canopy()*2-1;
        const len=(18+canopy()*49)*z;
        leaf(c,x,y,rot,len,len*(.26+canopy()*.33),leaves[canopy()>.51?4:1]);
        if(canopy()>.61)fern(c,x,y,len*.95,rot+.52,leaves[0]);
      }
    }
    for(const p of [[.02,.23,.83],[.955,.78,1.2],[.05,.82,1],[.975,.32,.83]]){
      const x=p[0]*w,y=p[1]*h;
      mushroom(c,x,y,z*p[2],-.21);mushroom(c,x+(p[0]>.5?-1:1)*z*12,y+z*10,z*p[2]*.65,.22);
    }
    for(let i=0;i<12;i++){
      const side=i%4,t=R(),[x,y]=edge(side,t,(4+R()*11)*z);
      flower(c,x,y,z*.86,R());flower(c,x-10*z,y+9*z,z*.55,R());
    }
    // Deep evergreen backdrop for the HUD in the forest canopy.
    const cap=wide?54*scale:91*scale;
    c.fillStyle=gradient(c,0,0,0,cap,['#102c24e0','#102d22a8','#183c2100']);
    c.fillRect(0,0,w,cap);
  }

  function boulder(c,x,y,r,seed){
    const rand=sequence(seed);
    transform(c,x,y,r/25);
    oval(c,2,5,26,22,'#71391850');
    const knots=[];
    for(let i=0;i<8;i++){
      const a=i*TAU/8-.18,k=22+rand()*5;
      knots.push(cos(a)*k,sin(a)*k*.86);
    }
    const k=knots;
    poly(c,k,'#6e6258','#68554b',2.7);
    poly(c,[k[0],k[1],k[2],k[3],k[4],k[5],-5,9,12,3,17,-10],'#857d6d');
    poly(c,[k[4],k[5],k[6],k[7],k[8],k[9],k[10],k[11],-6,-5,-5,10],'#aba18a');
    poly(c,[k[8],k[9],...k.slice(10),12,3,-5,10,-19,3],'#b7b09c');
    poly(c,[...k.slice(10),8,-6,-14,0],'#d0cbb6');
    poly(c,[k[10],k[11],k[12],k[13],k[14],k[15]],null,'#ebe4c9',2);
    poly(c,[k[8],k[9],-16,-7,-7,-9,-13,-9,-15,-15],null,'#8d8a7d',1.5);
    for(let i=0;i<13;i++)disk(c,rand()*28-14,rand()*20-10,.45+rand()*.7,'#544a3d5c');
    for(let i=0;i<6;i++)disk(c,-17+i*2.6,-11+rand()*6,1+rand()*2.45,i%2?'#769046':'#93a44d');
    c.restore();
  }
  function fruit(c,x,y,kind,k,seed){
    transform(c,x,y,k,(seed%17-8)*.042);oval(c,2,6,22,16,'#763b1850');
    if(kind===0){
      c.beginPath();c.moveTo(-18,0);
      c.bezierCurveTo(-24,-24,19,-25,19,-5);
      c.bezierCurveTo(20,3,8,22,0,23);
      c.bezierCurveTo(-5,23,-16,8,-18,0);c.closePath();
      c.fillStyle=gradient(c,-12,-14,12,20,['#ff8e54','#ff4334','#ac1823']);c.fill();
      c.strokeStyle='#a02d1e';c.lineWidth=1.45;c.stroke();
      oval(c,-9,-5,5,6,'#ffad8988',.68);
      for(let j=0;j<4;j++)for(let i=0;i<5-j;i++){
        const sx=(i-(4-j)*.5)*6,sy=j*6-5+sin(i*13);
        oval(c,sx+.6,sy+.6,1.35,2,'#cf3225',-.17);oval(c,sx,sy,.82,1.4,'#ffe197',-.17);
      }
      for(let j=-2;j<=2;j++)leaf(c,0,-14,Math.PI*.5+j*.88,11+abs(j)*3,7,leaves[j%2?2:0],false);
      line(c,0,-13,3,-24,'#326234',2.4);
    } else if(kind===1){
      leaf(c,1,3,-1.12,28,14,leaves[0]);leaf(c,3,0,-.47,27,16,leaves[2]);
      for(const v of [[-10,-7],[8,-1],[-5,10]]){
        const [bx,by]=v;
        disk(c,bx,by,11.7,'#393562');disk(c,bx-1,by-1,10,'#5a5396');disk(c,bx-3,by-3,7,'#7d85c1');
        oval(c,bx-5,by-6,3.8,1.6,'#bcceec',-.44);
        transform(c,bx+2,by+1);
        for(let j=0;j<5;j++){c.rotate(TAU/5);poly(c,[0,0,0,-5,2,0],'#38305a');}
        c.restore();
      }
    } else {
      leaf(c,0,0,-2.04,29,16,leaves[0]);leaf(c,1,1,-1,30,15,leaves[2]);
      disk(c,0,0,21,'#be4d17');disk(c,-.3,-1.2,20.7,'#ff9016');disk(c,-.5,-1.6,18.2,'#ffefac');
      c.translate(-.5,-1.6);c.rotate(.25);
      for(let j=0;j<9;j++){
        c.rotate(TAU/9);c.beginPath();c.moveTo(2.7,0);c.arc(0,0,16.6,-.30,.30);c.closePath();
        c.fillStyle=j%2?'#ff9b18':'#ffb122';c.fill();
        line(c,7,.2,15,-1.2,'#ffce49',1.35);line(c,10,1.5,14,1.3,'#ffe476',.78);
      }
    }
    c.restore();
  }

  function ant(c,x,y,k,angle,id,phase,load,icon=false){
    transform(c,x,y,k,angle);
    c.lineCap='round';c.lineJoin='round';
    const dark=id?'#11253c':'#431914',body=id?'#285d8a':'#a4371d',light=id?'#5ac6e4':'#ff8b36';
    if(!icon)oval(c,-.3,.84,6,1.7,'#6636164a');
    for(let j=-1;j<=1;j+=2){
      const p=phase*j;
      poly(c,[1.2,j*.6,2.6+p*.5,j*2,3.6+p,j*3.9],null,dark,.55);
      poly(c,[.6,j*.4,p*-.69,j*2.36,.7-p,j*4.4],null,dark,.53);
      poly(c,[-.3,j*.35,-2.4+p*.5,j*2.66,-4.3+p*.8,j*3.66],null,dark,.55);
      poly(c,[4,j*.65,5.6,j*.97,6.72,j*2.23],null,dark,.42);
    }
    oval(c,-3.5,0,3.06,2.03,dark);oval(c,-3.68,-.31,2.4,1.56,id?'#223656':'#643021');
    oval(c,-4.7,-.6,1.08,.57,id?'#47759b':'#be5a32');
    line(c,-2.28,-1.25,-2.28,1.25,light,.55);
    oval(c,.58,0,1.85,1.35,dark);oval(c,.55,-.29,1.53,1,body);
    oval(c,.47,-.54,1.08,.56,light);
    oval(c,3.55,0,1.82,1.61,dark);oval(c,3.55,-.25,1.44,1.12,body);disk(c,3.17,-.56,.47,light);
    if(load===1){
      leaf(c,4.35,.4,-.56,7.38,4.9,['#387a25','#8fd432','#d5fa57'],false);
      line(c,4.3,.42,9.9,-3.61,'#d5f361',.42);
    }else if(load===2){
      oval(c,6.4,-.3,2.58,1.73,'#b16615',-.33);oval(c,6.17,-.55,2.17,1.5,'#ffce37',-.33);
      oval(c,5.75,-.81,1.42,.72,'#fff395',-.33);
    }else if(load===3){
      disk(c,6,.1,1.94,'#7e461d');disk(c,6,-.47,1.52,'#b87337');
    }else if(load===4){
      oval(c,5.78,-.46,2.22,1.32,'#ffeac6',.2);disk(c,5.21,-.78,.82,'#fffdf0');
    }
    c.restore();
  }
  function antAtlas(){
    const cell=quality===2?64:quality===1?52:36;
    const phases=quality===0?1:2;
    if(atlas&&atlas.width===32*cell&&atlas.height===10*cell*phases)return;
    atlas=layer(32*cell,10*cell*phases,atlas);
    const c=atlas.getContext('2d');
    for(let id=0;id<2;id++)for(let load=0;load<5;load++)for(let p=0;p<phases;p++){
      const row=(id*5+load)*phases+p;
      for(let a=0;a<32;a++)ant(c,(a+.5)*cell,(row+.5)*cell,cell/24,a*TAU/32,id,p?.93:-.93,load);
    }
  }
  function nest(c,g,x,y,z){
    const rand=sequence(64+g.id*5),sign=g.id?1:-1;
    transform(c,x,y,z);
    // Each new chamber excavates an additional opening with a dirt path.
    for(let j=1;j<g.chambers;j++){
      const a=-1.18+(j-1)*.42;
      const dx=sign*cos(a)*(j%2?50:58),dy=sin(a)*(j%2?50:58);
      line(c,0,0,dx,dy,'#a65a277a',11);
      oval(c,dx,dy,9,7,'#a05828');oval(c,dx,dy-2,9,7,'#e2a253');
      oval(c,dx,dy-1,6,4.6,'#593221');
      if(j%2)for(let k=0;k<4;k++)oval(c,dx+rand()*6-3,dy+rand()*4-2,2.3,1.3,'#ffe5af',k);
    }
    halo(c,0,3,43,['#784018c0','#9f4e1eaa','#73320d00']);
    oval(c,1,5,32,25,'#8b461e');oval(c,0,2,33,25,'#b66c30');
    oval(c,0,-1,32,25,'#cc843c');oval(c,-2,-5,29,21,'#eaa34a');
    for(let i=0;i<97;i++){
      const angle=rand()*TAU,r=19+rand()*21,px=cos(angle)*r,py=sin(angle)*r*.78;
      const size=(1+rand()*2.4)*(r>31?.64:1);
      if(i%3!==1)oval(c,px+.4,py+1.3,size*1.18,size*.95,'#85431d99');
      oval(c,px,py,size*1.2,size*.88,['#c17334','#ecae56','#d88c38','#a7602c'][i%4]);
      if(i%3===0)oval(c,px-.6,py-.85,size*.82,size*.34,'#ffcf7e');
    }
    oval(c,0,0,20,15.4,'#ffc16c');oval(c,0,-1.7,19.7,14.19,'#7c3a1c');
    oval(c,0,-.8,17.3,13.35,'#482011');oval(c,.6,1.2,15.7,11.4,'#29160f');
    oval(c,1,3,13,9,'#180e0b');
    // Grain at the entrance reflects available reserves.
    for(let i=0;i<min(13,Math.ceil(g.stock/9));i++){
      const px=15+rand()*10,py=9+rand()*8;
      oval(c,px+.6,py+1,2.8,1.6,'#85401e',i);
      oval(c,px,py,2.8,1.6,'#ffcf45',i);oval(c,px-.3,py-.5,1.6,.83,'#fff69d',i);
    }
    const pole=sign*16;
    line(c,pole,-12,pole+sign*12,-3,'#48200a55',3);
    line(c,pole,-12,pole,-51,'#543011',3.5);line(c,pole-.3,-13,pole-.3,-51,'#e7ac55',1.4);
    transform(c,pole,-49);c.scale(sign,1);
    poly(c,[1,0,30,2,23,12,29,21,1,19],g.id?'#1281c5':'#e43d26',g.id?'#134568':'#8b2918',1.65);
    poly(c,[2,1,27,3,22,8,2,8],g.id?'#41b7eb':'#ff6b33');
    poly(c,[3,2,26,4,20,12,25,19,3,17],null,g.id?'#aff5ff':'#ffcd72',.85);
    poly(c,[11,5,17,10,11,15,6,10],'#fff4c5');disk(c,11.3,10,1.88,g.id?'#145c9d':'#b72d1c');
    disk(c,0,-1,3,'#8d4b16');disk(c,-.5,-1.4,2.5,'#ffdd78');c.restore();c.restore();
  }

  function sx(x,y){return layout.l+(wide?1-y/H:x/W)*layout.bw;}
  function sy(x,y){return layout.t+(wide?1-x/W:y/H)*layout.bh;}
  function worldPoint(x,y){
    const u=(x-layout.l)/layout.bw,v=(y-layout.t)/layout.bh;
    return {x:(wide?1-v:u)*W,y:(wide?1-u:v)*H};
  }
  function renderObjects(){
    const c=objects.getContext('2d');c.setTransform(objects.width/w,0,0,objects.height/h,0,0);
    c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';
    for(const o of rocks){
      const x=sx(o.x,o.y),y=sy(o.x,o.y),r=o.r*unit;
      if(o.water){
        oval(c,x,y+1,r*1.12,r*.91,'#8460439d');
        oval(c,x,y,r,r*.86,'#4b807e');oval(c,x+1,y+2,r*.96,r*.77,'#67afac');
        oval(c,x-5,y+1,r*.57,r*.39,'#95cdc3');
        oval(c,x-6,y-2,r*.41,r*.074,'#c4eacf');
      } else boulder(c,x,y,r,o.seed);
    }
    for(const g of groups)nest(c,g,sx(g.x,g.y),sy(g.x,g.y),unit);
    for(const f of food)fruit(c,sx(f.x,f.y),sy(f.x,f.y),f.kind,(.6+.11*floor(f.q*4/f.capacity))*unit,f.seed);
    worldDirty=false;
  }
  // Rasterize each colony's active pheromone cells at low resolution.
  function renderScent(){
    const c=scentLayer.getContext('2d'),fw=scentLayer.width,fh=scentLayer.height;
    c.clearRect(0,0,fw,fh);
    for(const g of groups){
      const field=g.trail;c.fillStyle=g.id?'#139ce5':'#eb4c1a';
      for(let y=1;y<ROWS-1;y++)for(let x=1;x<COLS-1;x++){
        const heat=field[y*COLS+x];
        if(heat<.055)continue;
        const px=(wide?ROWS-y-.5:x+.5)*3,py=(wide?COLS-x-.5:y+.5)*3;
        c.globalAlpha=min(.21,heat*.11);c.beginPath();c.arc(px,py,3.3,0,TAU);c.fill();
        if(heat>.6 && (x+y*3)%4===0){
          c.globalAlpha=min(.81,heat*.45);
          disk(c,px,py,.85,g.id?'#a9ffff':'#fff4a8');c.fillStyle=g.id?'#139ce5':'#eb4c1a';
        }
      }
    }
    c.globalAlpha=1;scentDirty=false;
  }
  function renderAgents(c){
    const cell=atlas.width/32,phases=quality===0?1:2;
    const ax=wide?layout.bh/W:layout.bw/W,ay=wide?layout.bw/H:layout.bh/H;
    const size=unit*(agents.length>600?18.1:agents.length>290?20.3:27.0);
    for(let j=0;j<agents.length;j++){
      const a=agents[j],active=focus===a.id;
      const x=sx(a.x,a.y),y=sy(a.x,a.y);
      const angle=wide?atan2(-cos(a.a)*ax,-sin(a.a)*ay):atan2(sin(a.a)*ay,cos(a.a)*ax);
      const col=round(angle*32/TAU)&31;
      const load=a.role===2?4:a.carry,phase=phases===1?0:floor(a.phase)&1;
      const row=(a.g.id*5+load)*phases+phase;
      const s=active?size*1.75:size;
      if(active){
        disk(c,x,y,s*.49,'#ffe38863');
        c.strokeStyle='#fff5ae';c.lineWidth=1.9;c.stroke();
      }
      c.drawImage(atlas,col*cell,row*cell,cell,cell,x-s*.5,y-s*.5,s,s);
    }
  }
  function paintAgents(){
    if(!agentLayer){renderAgents(ctx);return;}
    // Eco mode reuses the same composited swarm between simulation ticks.
    if(lastAntFrame!==tick || lastFocus!==focus){
      const c=agentLayer.getContext('2d');
      c.setTransform(agentLayer.width/w,0,0,agentLayer.height/h,0,0);
      c.clearRect(0,0,w,h);renderAgents(c);
      lastAntFrame=tick;lastFocus=focus;
    }
    ctx.drawImage(agentLayer,0,0,w,h);
  }
  function renderLife(){
    if(weather===3){ctx.fillStyle='#f779192b';ctx.fillRect(-window.frame.x,-window.frame.y,window.frame.w,window.frame.h);}
    else if(weather===2){
      ctx.fillStyle='#073f6333';ctx.fillRect(-window.frame.x,-window.frame.y,window.frame.w,window.frame.h);
      ctx.beginPath();
      for(let i=0;i<(quality===0?55:155);i++){
        const px=((i*543.24-time*34)%w+w)%w,py=(i*147.51+time*(242+i%39))%h;
        ctx.moveTo(px,py);ctx.lineTo(px-1.45,py+8+i%6);
      }
      ctx.lineWidth=1.1;ctx.strokeStyle='#cbf0ff87';ctx.stroke();
    }
    if(quality>0){
      for(let j=0;j<14;j++){
        const x=(w*.21+w*j*.327+20*sin(time*.46+j))%w,y=(h*7+j*143-time*(2+j%4))%h;
        disk(ctx,x,y,unit*(1.1+.54*cos(j*2+time)),'#fff6ae96');
      }
    }
    for(const p of pulses){
      const t=(uiTime-p.start)/.68;if(t>=1)continue;
      ctx.globalAlpha=1-t;
      ctx.beginPath();ctx.arc(sx(p.x,p.y),sy(p.x,p.y),(14+t*30)*unit,0,TAU);
      ctx.strokeStyle=cream;ctx.lineWidth=2;ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  // Interface coordinates are logical pixels. The same rectangles drive hit-testing.
  function label(str,x,y,px,color=cream,align='center',weight=600){
    ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
    ctx.font=withTypeface(weight+' '+px+'px "Microsoft YaHei", "PingFang SC", sans-serif');
    ctx.fillText(String(str),x,y);
  }
  function hotspot(name,x,y,bw,bh,value){
    hits.push({name,x:x*scale,y:y*scale,w:bw*scale,h:bh*scale,value});
  }
  function plate(x,y,bw,bh,r,active=false){
    rounded(ctx,x,y+3,bw,bh,r,'#14231688');
    rounded(ctx,x,y,bw,bh,r,active?'#f3b442':'#142f28ee',active?'#fff1a8':'#8aa66e',1.2);
    rounded(ctx,x+2,y+2,bw-4,bh-4,max(1,r-2),null,active?'#fcd970':'#6b945e44',1);
  }
  function glyph(type,x,y,k=1,color=cream){
    transform(ctx,x,y,k);ctx.lineJoin='round';ctx.lineCap='round';
    const stroke=(p,lineWidth=2.1,col=color)=>poly(ctx,p,null,col,lineWidth);
    const loop=(px,py,r,l=1.9,col=color)=>{
      ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.lineWidth=l;ctx.strokeStyle=col;ctx.stroke();
    };
    if(type==='pause'){
      rounded(ctx,-7,-8,4.5,16,1.1,color);rounded(ctx,2.5,-8,4.5,16,1.1,color);
    }else if(type==='play')poly(ctx,[-5,-9,9,0,-5,9],color);
    else if(type==='settings'){
      for(let j=-1;j<=1;j++){
        const px=j?-3.4:3.8,py=j*6;
        stroke([-8,py,8,py],1.85);disk(ctx,px,py,2.95,color);disk(ctx,px,py,1.3,'#204336');
      }
    }else if(type==='experiment'){
      stroke([-4,-9,4,-9]);stroke([-2.5,-8,-2.5,-3,-8,6,-7,8,7,8,8,6,2.5,-3,2.5,-8],1.85);
      poly(ctx,[-5,5,-3.4,1,3.4,1,5,5],color);disk(ctx,1,-1,.85,color);
    }else if(type==='observe'){
      ctx.beginPath();ctx.moveTo(-10,0);ctx.quadraticCurveTo(0,-13,10,0);ctx.quadraticCurveTo(0,13,-10,0);
      ctx.lineWidth=1.9;ctx.strokeStyle=color;ctx.stroke();disk(ctx,0,0,3.5,color);
    }else if(type==='stock'){
      stroke([-4,8,4,-8],1.5,'#b48729');
      for(let j=0;j<3;j++){
        const px=j*1.9-4.6,py=1.5-j*3.55;
        oval(ctx,px,py,2.16,3.13,'#eab338',-.56);oval(ctx,px+4.9,py+2.5,3.45,1.92,'#ffda60',-.4);
      }
      oval(ctx,4,-7.8,2.22,3.57,'#ffe888',.49);
    }else if(type==='next')stroke([-2,-4,2,0,-2,4],1.8);
    else if(type==='close'){stroke([-6,-6,6,6]);stroke([-6,6,6,-6]);}
    else if(type==='erase'){
      poly(ctx,[-13,5,1,-11,6,-12,14,-4,13,0,2,12,-6,12],'#ff967e','#592f21',1.6);
      poly(ctx,[-13,5,-6,-3,5,8,2,12,-6,12],'#ffdfba','#723b28',1.45);
      poly(ctx,[-4,-3,3,-11,6,-11,11,-6,3,1],'#ffbc93');
      stroke([4,11,14,11],1.8,'#fbcd87');disk(ctx,11,7,1.26,'#e99976');
    }else if(type==='weather'){
      for(let i=0;i<8;i++){ctx.rotate(TAU/8);stroke([10,0,13,0],2.2,'#f9b32d');}
      disk(ctx,0,0,8.3,'#ff9c20');disk(ctx,-1,-1,7.5,'#ffdb44');disk(ctx,-3,-3,2.9,'#fff289');
      if(weather===2){
        disk(ctx,6,2,7,'#90bfd8');disk(ctx,0,3,5,'#b1d9ed');disk(ctx,11,4,4.5,'#b1d9ed');
        for(let i=-2;i<=11;i+=6)stroke([i,10,i-2,14],1.9,'#8ee5ff');
      }else if(weather===3){
        stroke([-8,5,-4,1,-2,6,2,1,6,4],2,'#d86619');
      }
    }else if(type==='trails'){
      const p=[[-11,7],[-9,2],[-5,-2],[0,-3],[4,-6],[6,-11]];
      for(let i=0;i<6;i++)disk(ctx,p[i][0],p[i][1],2.56-i*.17,'#ff9b4f');
      for(let i=0;i<6;i++)disk(ctx,-p[i][0],-p[i][1],2.56-i*.17,'#79e3ff');
      if(!trails)stroke([-12,-11,12,12],2.6);
    }else if(type==='chart'){
      stroke([-8,-8,-8,8,9,8]);stroke([-5,4,-5,-1,-4,-1,-4,4]);stroke([0,4,0,-5,1,-5,1,4]);stroke([5,4,5,-2,6,-2,6,4]);
    }else if(type==='lens'){
      loop(-2,-2,6.4);stroke([3,3,9,9],2.7);
    }
    ctx.restore();
  }
  function crest(x,y){
    disk(ctx,x+21,y+23,21,'#0c261c88');
    disk(ctx,x+21,y+21,21,'#17392a');disk(ctx,x+21,y+21,19.4,'#ffea98');
    disk(ctx,x+21,y+21,17,'#f5b741');disk(ctx,x+20,y+19,15.6,'#ffda6e');
    ant(ctx,x+21,y+21,2.23,-.7,0,.62,0,true);
    leaf(ctx,x+33,y+10,-.65,13,6.7,leaves[2]);
    label('蚂蚁文明',x+50,y+15.6,24,'#0e261e','left',900);
    label('蚂蚁文明',x+50,y+14.1,24,cream,'left',900);
    label('A N T   C O L O N Y',x+51,y+35.3,10.2,gold,'left',700);
  }
  function header(X,Y){
    const left=wide?16:max(15,(X-516)*.5),right=wide?X-16:X-left;
    crest(left,wide?9:13);
    const by=wide?11:14;
    ['pause','speed','settings'].forEach((name,i)=>{
      const x=right-40-(2-i)*47;
      plate(x,by,40,40,14);
      if(i===1)label(speed+'×',x+20,by+21,17,gold);
      else glyph(i===0?(paused?'play':'pause'):'settings',x+20,by+20,.98);
      hotspot(name,x-2,by-2,44,44);
    });
    const bw=wide?min(187,(X-343)/2):min(218,(X-left*2-8)*.5),y=wide?13:65;
    for(const g of groups){
      const x=X*.5+(wide?10:0)+(g.id?4:-bw-4),c=teamColors[g.id];
      plate(x,y,bw,36,15);
      disk(ctx,x+18,y+18,11.7,c);
      ant(ctx,x+18,y+18,1.43,-.84,g.id,.5,0,true);
      const compact=bw<166;
      label(teamNames[g.id],x+33,y+18.5,compact?11.6:12.7,c,'left',700);
      counterPositions[g.id]={n:x+bw*.457,stock:x+bw*.792,y:y+19};
      line(ctx,x+bw*.562,y+10,x+bw*.562,y+26,'#a9b87455',1);
      glyph('stock',x+bw*.638,y+18,.82);
      glyph('next',x+bw-11,y+18,.85,muted);
      hotspot('stats',x,y-1,bw,40,g.id);
    }
  }
  function tabs(x,y,bw,bh){
    plate(x,y,bw,bh,bh*.5);
    ['observe','experiment'].forEach((m,i)=>{
      const xx=x+3+i*(bw-6)*.5,ww=(bw-6)*.5,on=m===mode,fg=on?'#29371d':cream;
      if(on)rounded(ctx,xx,y+3,ww,bh-6,bh*.5-3,'#f9ce66','#ffefa3',1);
      glyph(m,xx+ww*.5-31,y+bh*.5,.85,fg);
      label(i?'互动实验':'自然观察',xx+ww*.5+10,y+bh*.5+1,13.6,fg);
      hotspot('mode',xx,y-1,ww,bh+2,m);
    });
  }
  function toolbar(X,Y){
    const center=X*.5, bw=wide?min(X-26,770):min(X-26,472),bh=wide?67:74;
    const y=Y-bh-(wide?11:16),tx=wide?center-bw*.5:center-108,ty=wide?y+12:y-49;
    const bx=wide?tx+224:center-bw*.5,tw=wide?bw-224:bw;
    tabs(tx,ty,216,41);
    plate(bx,y,tw,bh,23);
    if(mode==='experiment'){
      const item=(tw-12)/5;
      ['food','stone','remove','weather','trails'].forEach((name,i)=>{
        const x=bx+6+item*i,m=x+item*.5,my=y+(wide?23:25),active=selected===name;
        if(active){
          rounded(ctx,x+1,y+5,item-2,bh-10,17,'#e8b24b','#ffed9a',1.5);
          rounded(ctx,x+4,y+8,item-8,bh-16,14,'#f4cb67');
        }
        if(i<2)ctx.drawImage(toolsLayer,i*96,0,96,96,m-20,my-20,40,40);
        else glyph(['','','erase','weather','trails'][i],m,my,1.07);
        const t=['投食','石块','清除',weatherNames[weather],'轨迹'][i];
        label(t,m,y+bh-17,13.2,active?'#482e11':cream);
        if(name==='trails' && trails)disk(ctx,m+15,my-9,2.6,'#96e3a3');
        hotspot(i<3?'tool':name,x,y,item,bh,i<3?name:undefined);
      });
    }else{
      const a=agents.find(a=>a.id===focus),x=bx+16,cy=y+bh*.5;
      if(a){
        disk(ctx,x+14,cy,17,teamColors[a.g.id]);
        ant(ctx,x+14,cy,2.2,-.56,a.g.id,1,a.carry,true);
        label(teamNames[a.g.id]+'  #'+a.id,x+40,cy-10,14,teamColors[a.g.id],'left');
        label(a.role===1?'筑巢蚁 · 搬土扩建':a.role===2?'保育蚁 · 照料幼虫':a.carry?'工蚁 · 搬粮回巢':'工蚁 · 寻找食物',
          x+40,cy+11,13,cream,'left');
      }else{
        glyph('lens',x+11,cy,1.36,gold);
        label('第 '+(1+floor(time/60))+' 天  ·  '+weatherNames[weather],x+36,cy-10,14.5,gold,'left');
        label('轻点蚂蚁，跟踪分工',x+36,cy+11,13.2,cream,'left');
      }
      glyph('trails',bx+tw-88,cy-9,.87,cream);label('轨迹',bx+tw-88,cy+14,11.6);
      hotspot('trails',bx+tw-111,y,46,bh);
      glyph('chart',bx+tw-34,cy-9,1.06,gold);label('记录',bx+tw-34,cy+14,11.6);
      hotspot('stats',bx+tw-57,y,48,bh);
    }
    if(!wide){
      const side=(X-216)/4;
      if(side>35){
        rounded(ctx,center+115,ty+5,side*2-19,31,15,'#17382bea');
        label('第'+(1+floor(time/60))+'天',center+115+(side*2-19)*.5,ty+21,12.2,cream);
        rounded(ctx,side*.5-3,ty+5,side+6,31,15,'#17382bea');
        glyph('chart',side,ty+20.5,1.08,gold);
        hotspot('stats',side-22,ty,44,41);
      }
    }
  }

  // Cache only the two narrow HUD strips. The four live numbers stay independent.
  function paintHud(X,Y){
    const day=floor(time/60);
    const tracked=focus && agents.find(a=>a.id===focus),load=tracked?tracked.carry:0;
    const topH=(wide?57:108)*scale,bottomH=(wide?83:144)*scale;
    if(hudBoundsChanged){
      hudTop=layer(w*ratio,topH*ratio,hudTop);
      hudBottom=layer(w*ratio,bottomH*ratio,hudBottom);
      hudBoundsChanged=false;
    }
    if(hudDirty || hudDay!==day || hudWeather!==weather || hudAnt!==focus || hudLoad!==load){
      const surface=ctx;
      hits=[];
      function strip(target,source,y0,logicalHeight){
        ctx=target.getContext('2d');
        const sx=target.width/w,sy=target.height/logicalHeight;
        ctx.setTransform(sx*scale,0,0,sy*scale,0,-y0*sy);
        ctx.clearRect(0,y0/scale,X,logicalHeight/scale);
        ctx.lineCap='round';ctx.lineJoin='round';source(X,Y);
      }
      strip(hudTop,header,0,topH);
      strip(hudBottom,toolbar,h-bottomH,bottomH);
      ctx=surface;hudHits=hits;
      hudDirty=false;hudDay=day;hudWeather=weather;hudAnt=focus;hudLoad=load;
    }
    hits=hudHits;
    ctx.drawImage(hudTop,0,0,X,topH/scale);
    ctx.drawImage(hudBottom,0,Y-bottomH/scale,X,bottomH/scale);
    for(const g of groups){
      const p=counterPositions[g.id];
      label(g.n,p.n,p.y,g.n>99?14.2:15.2,cream);
      label(g.stock>9999?floor(g.stock/1000)+'k':g.stock,p.stock,p.y,14.7,cream);
    }
  }
  function modal(X,Y){
    const compact=Y<474;
    const bw=min(X-24,compact?480:414),bh=panel==='weather'?181:compact?min(Y-12,344):440;
    const x=(X-bw)*.5,y=(Y-bh)*.5;
    ctx.fillStyle='#0a201d91';ctx.fillRect(-window.frame.x/scale,-window.frame.y/scale,window.frame.w/scale,window.frame.h/scale);
    hits=[];hotspot('dismiss',0,0,X,Y);
    plate(x,y,bw,bh,24);
    rounded(ctx,x+3,y+3,bw-6,bh-6,21,'#173c30');
    hotspot('inside',x,y,bw,bh);
    const xx=x+17,r=x+bw-17,tw=bw-34;
    label(panel==='settings'?'实验参数':panel==='weather'?'林地天气':'蚁群记录',xx,y+28,19,gold,'left',800);
    glyph('close',r-7,y+27,.98);hotspot('close',r-30,y+5,44,44);
    line(ctx,xx,y+48,r,y+48,'#86ab785c',1);
    function choice(title,action,values,titles,current,cy,row=35){
      const lc=title?69:0,ww=(tw-lc+3)/values.length;
      if(title)label(title,xx,cy,13.4,cream,'left');
      values.forEach((v,i)=>{
        const on=v===current,px=xx+lc+i*ww;
        rounded(ctx,px,cy-row*.5,ww-3,row,9,on?'#facd68':'#244d40',on?'#ffe596':'#557959');
        label(titles[i],px+(ww-3)*.5,cy+.6,13.2,on?'#273d23':cream);
        hotspot(action,px,cy-row*.5-1,ww-3,row+2,v);
      });
    }
    if(panel==='weather'){
      choice('','climate',[0,1,2,3],weatherNames,weatherChoice,y+84,39);
      label(['晴雨和干旱按时间自然交替','食物稳定补给，气味缓慢消散','积水阻挡去路，雨水冲淡气味','食物减少，气味加速消散'][weatherChoice],X*.5,y+133,13.2,muted);
    }else if(panel==='settings'){
      const rh=compact?30:36,sh=(bh-52)/388,py=q=>y+49+q*sh;
      choice('画质','quality',[0,1,2],grades,quality,py(32),rh);
      choice('挥发速度','evaporation',rates,['0.25','0.5','1','2','4'],evaporation,py(81),rh);
      label('调低挥发速度，信息素会保留更久',xx,py(119),12.5,muted,'left',500);
      line(ctx,xx,py(145),r,py(145),'#86ab785c');
      label('新蚁群',xx,py(173),16.5,gold,'left',700);
      label('重建后生效',r,py(173),12.5,muted,'right',500);
      choice('赤蚁数量','startRed',starts,starts,planned[0],py(214),rh);
      choice('蓝蚁数量','startBlue',starts,starts,planned[1],py(263),rh);
      const bHeight=compact?33:44;
      rounded(ctx,xx,py(328)-bHeight*.5,tw,bHeight,13,'#f6c85c','#ffe695',1.25);
      label('重建林地',X*.5,py(328)+.5,15,'#263b21');
      hotspot('reset',xx,py(328)-bHeight*.5,tw,bHeight);
      label('将重置地图、粮仓和蚁群记录',X*.5,py(369),11.9,muted,'center',500);
    }else{
      const py=q=>y+49+q*(bh-52)/388;
      const c1=xx+tw*.54,c2=xx+tw*.84;
      label('第 '+(1+floor(time/60))+' 天',xx,py(26),14.3,cream,'left');
      label('赤蚁',c1,py(26),15,amber);label('蓝蚁',c2,py(26),15,blue);
      const metrics=['数量 / 容量','觅食 / 筑巢 / 保育','粮仓 / 运回','争食采集','巢室','出生 / 死亡'];
      for(let i=0;i<metrics.length;i++){
        const cy=py(62+34*i);
        if(i%2===0)rounded(ctx,xx-5,cy-14*(bh/440),tw+10,28*(bh/440),6,'#244d40');
        label(metrics[i],xx,cy,12.7,muted,'left',500);
        for(const g of groups){
          const val=[g.n+' / '+g.cap,g.roles.join(' / '),g.stock+' / '+g.delivered,g.shared,g.chambers,g.born+' / '+g.lost][i];
          label(val,g.id?c2:c1,cy,val.length>11?11.3:12.7);
        }
      }
      label('种群变化 · 近两分钟',xx,py(272),13.2,gold,'left');
      const top=py(297),bottom=py(364);
      for(let i=0;i<=2;i++)line(ctx,xx,top+i*(bottom-top)*.5,r,top+i*(bottom-top)*.5,'#80986b5c');
      let high=10;
      for(const pair of history)high=max(high,pair[0],pair[1]);
      high*=1.15;
      for(const g of groups){
        ctx.beginPath();
        history.forEach((pair,i)=>{
          const px=xx+(tw-2)*i/max(1,history.length-1),py=bottom-pair[g.id]*(bottom-top)/high;
          if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
        });
        ctx.strokeStyle=teamColors[g.id];ctx.lineWidth=1.95;ctx.stroke();
        disk(ctx,history.length<2?xx:r-2,bottom-history[history.length-1][g.id]*(bottom-top)/high,2.5,teamColors[g.id]);
      }
    }
  }
  function message(text,duration=1.75){toast=text;toastUntil=uiTime+duration;frameDirty=true;}
  function selectPanel(name){
    panel=name;down=null;frameDirty=true;
    if(name==='settings')planned=initial.slice();
  }
  function place(kind,p,feed=false){
    if(mode==='observe' && !feed)return false;
    const wx=clamp(p.x,23,W-23),wy=clamp(p.y,24,H-24);
    const q={x:wx,y:wy};
    if(kind==='remove'){
      let list,which=-1,best=36**2;
      for(const arr of [rocks,food])arr.forEach((o,i)=>{
        const d=d2(o,p);if(d<best){best=d;list=arr;which=i;}
      });
      if(!list)return false;
      list.splice(which,1);if(list===rocks)rebuildBarriers();
      worldDirty=true;
    }else{
      if(kind==='food'){
        const same=food.find(f=>d2(q,f)<34**2);
        if(same){same.q=min(999,same.q+125);same.capacity=max(same.q,same.capacity);worldDirty=true;}
        else if(food.length>=MAX_FOOD){message('食物已满，等工蚁搬走一些');return false;}
        else {
          if(!freePoint(q,15)){
            if(!feed){message('请放在空地上');return false;}
            let moved=false;
            for(let k=0;k<24;k++){
              const t=k*TAU/12,r=64+floor(k/12)*35;
              q.x=clamp(wx+cos(t)*r,23,W-23);q.y=clamp(wy+sin(t)*r,24,H-24);
              if(freePoint(q,15)){moved=true;break;}
            }
            if(!moved)return false;
          }
          patch(q.x,q.y,158);
        }
      }else{
        if(rocks.length>=MAX_STONES){message('石块过多，可用清除工具移走');return false;}
        if(!freePoint(q,18))return false;
        stone(q.x,q.y,18+3*rng());
      }
    }
    pulses.push({x:q.x,y:q.y,start:uiTime});if(pulses.length>9)pulses.shift();
    return true;
  }
  function inspect(point){
    let best=48*48,id=0;
    for(const a of agents){
      const d=d2(a,point);if(d<best){best=d;id=a.id;}
    }
    focus=id;frameDirty=true;
    if(!id)message('轻点一只蚂蚁，查看它的工作');
  }
  function action(name,value){
    frameDirty=hudDirty=true;
    if(name==='pause')paused=typeof value==='boolean'?value:!paused;
    else if(name==='speed')speed=[1,2,4].includes(value)?value:speed===4?1:speed*2;
    else if(name==='trails')trails=typeof value==='boolean'?value:!trails;
    else if(name==='mode' && ['observe','experiment'].includes(value)){
      focus=0;mode=value;toastUntil=0;
      if(mode==='observe' && weatherChoice){weatherChoice=0;changeWeather([1,2,1,3][floor(time/34)%4]);}
      if(mode==='experiment')message('选择工具后，轻点林地');
    }
    else if(name==='tool' && ['food','stone','remove'].includes(value)){
      selected=value;mode='experiment';focus=0;
      message({food:'轻点空地，放下草莓',stone:'轻点或拖动，放置石块',remove:'轻点或拖动，移走石块或食物'}[selected]);
    }
    else if(name==='settings'||name==='stats'||name==='weather')selectPanel(name);
    else if(name==='close'||name==='dismiss')selectPanel('');
    else if(name==='quality' && grades[value]!==undefined){
      quality=value;resize(w,h,ratio);
    }else if(name==='climate' && weatherNames[value]!==undefined){
      weatherChoice=value;changeWeather(value||[1,2,1,3][floor(time/34)%4]);
      if(weather===2)growRandom(2);
    }else if(name==='evaporation' && rates.includes(value))evaporation=value;
    else if((name==='startRed'||name==='startBlue') && starts.includes(value))planned[name==='startRed'?0:1]=value;
    else if(name==='reset'){
      const counts=Array.isArray(value) && value.length===2 && value.every(i=>starts.includes(i))?value:planned;
      reset(counts);selectPanel('');paused=false;message('新蚁群已出巢');
    }else if(['food','stone','remove'].includes(name)){
      const target=value || {x:w*.5,y:h*.5};
      if(!Number.isFinite(target.x)||!Number.isFinite(target.y))return false;
      return place(name,worldPoint(target.x,target.y),true);
    }
    return true;
  }
  function findHit(x,y){
    for(let i=hits.length-1;i>=0;i--){
      const t=hits[i];if(x>=t.x && y>=t.y && x<=t.x+t.w && y<=t.y+t.h)return t;
    }
  }
  function pointer(e){
    const b=canvas.getBoundingClientRect();
    return {x:(e.clientX-b.left)*w/b.width,y:(e.clientY-b.top)*h/b.height};
  }
  function touchStart(e){
    if(e.button>0 || down)return;
    const p=pointer(e),hit=findHit(p.x,p.y);
    if(hit){action(hit.name,hit.value);return;}
    if(panel)return;
    const pos=worldPoint(p.x,p.y);
    if(pos.x<-10 || pos.x>W+10 || pos.y<-15 || pos.y>H+15)return;
    if(mode==='observe')inspect(pos);
    else {
      const nestTap=groups.find(g=>d2(g,pos)<32**2);
      if(nestTap){selectPanel('stats');return;}
      const ok=place(selected,pos);
      if(!ok && selected==='stone')message('石块需与巢穴和食物留出距离');
      down={id:e.pointerId,last:pos};
    }
  }
  function touchMove(e){
    const p=pointer(e);
    if(!down || down.id!==e.pointerId || selected==='food'||findHit(p.x,p.y))return;
    const pos=worldPoint(p.x,p.y);
    if(pos.x<0 || pos.x>W || pos.y<0 || pos.y>H)return;
    if(d2(down.last,pos)<(selected==='stone'?42:12)**2)return;
    place(selected,pos);down.last=pos;
  }
  function touchEnd(){down=null;}
  canvas.addEventListener('pointerdown',touchStart);
  canvas.addEventListener('pointermove',touchMove);
  canvas.addEventListener('pointerup',touchEnd);
  canvas.addEventListener('pointercancel',touchEnd);
  canvas.addEventListener('pointerleave',touchEnd);
  if(typeof window!=='undefined' && window.addEventListener){
    window.addEventListener('keydown',e=>{
      if(e.repeat || e.ctrlKey || e.altKey || e.metaKey)return;
      const key=(e.key||'').toLowerCase();
      if(key==='escape')action('close');
      else if(panel)return;
      else if(key===' ' || key==='p')action('pause');
      else if(key==='+' || key==='=' || key==='x')action('speed');
      else if(['1','2','3'].includes(key))action('tool',['food','stone','remove'][Number(key)-1]);
      else if(key==='t')action('trails');
      else if(key==='m')action('mode',mode==='observe'?'experiment':'observe');
      else if(key==='w')action('weather');
      else if(key==='s')action('settings');
      else if(key==='i')action('stats');
      else return;
      if(e.preventDefault)e.preventDefault();
    });
  }
  function resize(newW,newH,newDpr=ratio){
    if(!(newW>0 && newH>0))return;
    const pixelsOnly=w===newW && h===newH && ratio!==newDpr;
    w=max(1,newW);h=max(1,newH);ratio=min(2,max(1,newDpr||1));
    wide=w>h*1.28;
    scale=wide?min(w/725,h/318,1.55):min(w/377,h/588,1.42);
    const l=wide?max(24*scale,w*.055):.038*w,t=wide?55*scale:105*scale;
    layout={l,t,bw:w-2*l,bh:h-t-(wide?80:142)*scale};
    unit=clamp(sqrt(layout.bw*layout.bh/(W*H)),scale*.77,scale*1.31);
    const z=min(ratio,quality===0?1:quality===1?1.6:2,2048/max(w,h));
    agentLayer=quality===0 && ratio>1.4?layer(w*z,h*z,agentLayer):null;lastAntFrame=-1;
    hudBoundsChanged=true;
    frameDirty=hudDirty=true;
    // A standalone DPR change only replaces the backing bitmap and sharp UI.
    if(pixelsOnly)return;
    land=layer(window.frame.w*z,window.frame.h*z,land);objects=layer(w*z,h*z,objects);
    if(!toolsLayer){
      toolsLayer=layer(192,96);
      const c=toolsLayer.getContext('2d');c.lineCap='round';c.lineJoin='round';
      fruit(c,48,48,0,.69*2.4,4);boulder(c,144,50,.66*25*2.4,341);
    }
    scentLayer=layer((wide?ROWS:COLS)*3,(wide?COLS:ROWS)*3,scentLayer);
    antAtlas();
    const sw=w,sh=h;w=window.frame.w;h=window.frame.h;terrain();w=sw;h=sh;scentDirty=worldDirty=true;
    down=null;hits=[];nextPaint=0;
  }
  function update(dtSeconds){
    if(!Number.isFinite(dtSeconds) || dtSeconds<=0)return;
    const dt=min(dtSeconds,.2);
    uiTime+=dt;
    if(paused || panel==='settings')return;
    accumulator+=dt*speed;
    while(accumulator+1e-9>=DT){simulate();accumulator-=DT;}
  }
  function draw(feedOnly=false){
    if(!land)return;
    const fading=pulses.length>0 && uiTime-pulses[pulses.length-1].start<.68;
    const overlay=uiTime<toastUntil;
    // The detail surface retains its pixels. Feed compositing always repaints.
    if(!feedOnly && !frameDirty && !worldDirty && lastTick===tick && !fading && !lastPulse && overlay===lastOverlay)return;
    frameDirty=feedOnly;lastTick=tick;lastPulse=fading;lastOverlay=overlay;
    ctx.save();ctx.setTransform(ratio,0,0,ratio,window.frame.x*ratio,window.frame.y*ratio);ctx.globalAlpha=1;
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.drawImage(land,-window.frame.x,-window.frame.y,window.frame.w,window.frame.h);
    if(trails){
      if(scentDirty && (uiTime>=nextPaint || worldDirty)){
        renderScent();nextPaint=uiTime+(quality===0?.34:.15);
      }
      ctx.drawImage(scentLayer,layout.l,layout.t,layout.bw,layout.bh);
    }
    if(worldDirty)renderObjects();
    ctx.drawImage(objects,0,0,w,h);paintAgents();renderLife();hits=[];
    if(!feedOnly){
      ctx.scale(scale,scale);const X=w/scale,Y=h/scale;
      paintHud(X,Y);
      if(panel)modal(X,Y);
      else if(uiTime<toastUntil || paused){
        const str=uiTime<toastUntil?toast:'已暂停',bw=30+str.length*14;
        rounded(ctx,(X-bw)*.5,wide?Y-123:Y-187,bw,33,16,'#123429eb');
        label(str,X*.5,wide?Y-106:Y-170,13.2,cream);
      }
    }
    ctx.restore();
  }
  function state(){
    return {time,mode,selected,speed,paused,panel,focus,weather,weatherChoice,quality,evaporation,trails,
      width:w,height:h,initial:initial.slice(),planned:planned.slice(),population:agents.length,
      colonies:groups.map(g=>({
        id:g.id,count:g.n,capacity:g.cap,stock:g.stock,roles:g.roles.slice(),delivered:g.delivered,shared:g.shared,
        chambers:g.chambers,births:g.born,deaths:g.lost,spent:g.spent,startingStock:g.origin,
        scent:g.trail.reduce((a,b)=>a+b,0),carrying:agents.filter(a=>a.g===g && !a.role && a.carry).length,
        x:sx(g.x,g.y),y:sy(g.x,g.y)})),
      food:food.map(f=>({x:sx(f.x,f.y),y:sy(f.x,f.y),remaining:f.q,harvest:f.harvest.slice()})),
      obstacles:rocks.map(o=>({x:sx(o.x,o.y),y:sy(o.x,o.y),water:o.water,temporary:Number.isFinite(o.life),radius:o.r*unit})),
      controls:hits.map(t=>({...t})),sample:agents.slice(0,8).map(a=>({id:a.id,x:sx(a.x,a.y),y:sy(a.x,a.y),role:a.role}))};
  }
  reset(initial,true);resize(width,height,dpr);
  return {draw,update,resize,action,state};
}



return createColony;
}
