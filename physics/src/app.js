function createApp(host) {
  const P = planck, V = P.Vec2, TAU = 2 * Math.PI;
  const W = 360, H = 480, SCALE = 50, DT = 1/120, LIMIT = 80;
  const vec = (x, y) => V(x / SCALE, y / SCALE);
  const bound = (v,a,b) => Math.min(b, Math.max(a,v));
  const defaults = {g:9.8, mass:1, grip:0.55, bounce:0.35, spring:2.6};
  let cfg = {...defaults}, scene = 0, world, ground, items, links, fixed, machine;
  let steps, pulses, running = false, speed = 1, grab = null, highlighted = null, usingDenseStep=false;
  const paint = ['blue', 'red', 'gold', 'aqua'];
  function material(item) {
    return {
      density:item.baseDensity * (item.payload ? cfg.mass : 1),
      friction:item.grip * cfg.grip,
      restitution:item.elasticity * cfg.bounce
    };
  }
  function create(kind, x, y, w, h, color, opts={}) {
    const stationary = kind === 'wall' || kind === 'rail';
    const body = world.createBody({
      type:stationary?'static':'dynamic', position:vec(x,y), angle:opts.angle || 0,
      angularDamping:opts.damping || 0.02, linearDamping:0.005, bullet:kind==='ball'
    });
    const item = {
      kind,body,w,h,color,
      baseDensity:1, grip:1, elasticity:1,
      payload:kind==='ball' || kind==='box', ...opts
    };
    body.setUserData(item);
    const mat = material(item); mat.restitution = Math.min(mat.restitution,1);
    if (kind==='wheel') {
      for(let i=0; i<3; i++) body.createFixture(P.Box(w/2/SCALE,h/2/SCALE,V(),TAU*i/6),mat);
    } else {
      const shape = kind==='ball' ? P.Circle(w/2/SCALE) : P.Box(w/2/SCALE,h/2/SCALE);
      body.createFixture(shape,mat);
    }
    (stationary?fixed:items).push(item);
    return item;
  }
  function ball(x,y,r,color,opts) { return create('ball',x,y,r*2,r*2,color,opts); }
  function box(x,y,s,color,opts) { return create('box',x,y,s,s,color,opts); }
  function rail(x1,y1,x2,y2,color='steel',h=13) {
    return create('rail',(x1+x2)/2,(y1+y2)/2,Math.hypot(x2-x1,y2-y1),h,color,
      {angle:Math.atan2(y2-y1,x2-x1),elasticity:0.35});
  }
  function pivot(item,limits={}) {
    item.pivot = world.createJoint(P.RevoluteJoint(limits,ground,item.body,item.body.getPosition()));
    return item;
  }
  function pendulum(x,y,length,angle,radius,color,opts) {
    const a = angle * Math.PI / 180;
    const item = ball(x+length*Math.sin(a),y+length*Math.cos(a),radius,color,opts);
    item.tether = {x,y,length};
    const joint = world.createJoint(P.DistanceJoint({},ground,item.body,vec(x,y),item.body.getPosition()));
    links.push({kind:'rod',joint,item});
    return item;
  }
  function spring(x,y,item,bx,by,length,ratio=0.08) {
    const joint = world.createJoint(P.DistanceJoint({
      frequencyHz:cfg.spring, dampingRatio:ratio, length:length/SCALE
    },ground,item.body,vec(x,y),vec(bx,by)));
    links.push({kind:'spring',joint,item});
  }
  function domino(x, floor, index, h=54, w=10) {
    return create('domino',x,floor-h/2-0.7,w,h,['blue','aqua','blue','blue','aqua','blue','blue'][index%7],
      {elasticity:0.25,grip:1.45,baseDensity:1.2,dots:index%3+1});
  }
  function chain() {
    machine.bob = pendulum(130,32,100,-61,24,'red',{baseDensity:1.65,elasticity:0.5});
    rail(92,192,316,192);
    for(let i=0;i<7;i++) domino(162+21*i,185.5,i);
    machine.runner = ball(312,167.8,17,'gold',{baseDensity:0.8,elasticity:0.65});
    rail(88,335,360,248,'blue',14);
    machine.wheel = pivot(create('wheel',135,247,69,11,'red',{baseDensity:0.28,damping:0.16}));
    machine.lever = pivot(create('lever',135,406,226,15,'gold',{baseDensity:0.23,elasticity:0.6}),
      {enableLimit:true,lowerAngle:-0.42,upperAngle:0.42});
    spring(70,472,machine.lever,70,406,65.17);
    machine.shot = ball(223,383,14.5,'red',{baseDensity:0.25});
    for(let j=0;j<3;j++) {
      box(294,459-37*j,36,paint[j%2?3:0]);
      box(332,459-37*j,36,paint[j%2?0:3]);
    }
    box(313,348,36,'gold');
  }
  function cradle() {
    rail(65,75,295,75,'blue');
    for(let i=0; i<5; i++) pendulum(108+36.1*i,76,214,i?0:-23,18,
      ['red','gold','aqua','blue','red'][i],{elasticity:2.8,grip:0.01});
    for(let i=0;i<10;i++) domino(48+i*29,477,i,72,15);
  }
  function oscillators() {
    rail(26,39,334,39);
    for(let i=0;i<4;i++){
      const x = 54+i*84;
      const item = ball(x,[222,100,276,152][i],25,paint[i]);
      spring(x,39,item,x,[222,100,276,152][i],135+i*19,0.018);
    }
    for(let i=0;i<3;i++) {
      const x = 68+i*112;
      let item = create('lever',x,375,92,15,paint[i+1]);
      item.slide = world.createJoint(P.PrismaticJoint({
        enableLimit:true,lowerTranslation:-42/SCALE,upperTranslation:83/SCALE
      },ground,item.body,item.body.getPosition(),V(0,1)));
      spring(x,475,item,x,375,85);
      box(x,348,37,paint[(i+2)%4]);
    }
  }
  function builder() {
    rail(0,162,159,219,'blue');
    rail(220,323,360,260,'gold');
    pivot(create('wheel',157,330,98,15,'red',{baseDensity:0.55,damping:0.1}));
    for(let i=0;i<3;i++) ball(43+48*i,87+9*i,20,paint[(i+1)%4]);
    for(let i=0;i<5;i++) box(182+38*i,457,36,paint[i%4]);
  }
  function construct(index=scene) {
    scene = index;
    world = P.World(V(0,cfg.g));
    ground = world.createBody();
    items=[]; links=[]; fixed=[]; pulses=[]; machine={};
    steps=0; running=false; grab=null; highlighted=null; usingDenseStep=false;
    create('wall',-50,H/2,100,H+200);
    create('wall',W+50,H/2,100,H+200);
    create('wall',W/2,-50,W,100);
    create('wall',W/2,H+47,W,100);
    [chain,cradle,oscillators,builder][scene]();
    world.on('post-solve',(contact,impulse)=>{
      if(pulses.length>=14 || impulse.normalImpulses[0]<0.39) return;
      const point=contact.getWorldManifold(null).points[0];
      if(!point) return;
      const x=point.x*SCALE, y=point.y*SCALE;
      if(!pulses.some(p=>Math.hypot(p.x-x,p.y-y)<23)) pulses.push({x,y,life:0});
    });
  }
  function updatePhysics() {
    world.setGravity(V(0,cfg.g));
    for(const {kind,joint} of links) if(kind==='spring') joint.setFrequency(cfg.spring);
    for(const item of items.concat(fixed)) {
      const m=material(item);
      for(let f=item.body.getFixtureList(); f; f=f.getNext()) {
        f.setDensity(m.density); f.setFriction(m.friction); f.setRestitution(Math.min(m.restitution,1));
      }
      if(item.payload) item.body.resetMassData();
      item.body.setAwake(true);
    }
    for(let c=world.getContactList();c;c=c.getNext()) {
      c.resetFriction(); c.resetRestitution();
    }
  }
  // Highly elastic contacts can reverse a light domino's motion within one step.
  // Use the full 120 Hz solver for energetic setups, including springs that would
  // otherwise get fewer than 12 samples per cycle. Wall-clock load never sets dt.
  function frameStep() {
    if(items.length<=32 || cfg.bounce>=.8 || cfg.g>=19.6)return 1;
    if(cfg.spring>5 && links.some(link=>link.kind==='spring'))return 1;
    return 2;
  }
  function tick(units) {
    const dense=units===2;
    if(dense || dense!==usingDenseStep) {
      let continuous=!dense;
      for(const item of items){
        const body=item.body;
        let fast=item.kind==='ball';
        if(dense){
          const v=body.getLinearVelocity();
          // Bound travel at the outer edge of the shape. Rotation of a circle
          // does not change its collision shape. A grabbed body can accelerate
          // in this very step, even when its current speed is zero.
          const edge=item.kind==='ball'?0:Math.abs(body.getAngularVelocity())*(item.w+item.h)/2;
          const travel=((Math.abs(v.x)+Math.abs(v.y))*SCALE+edge)*units*DT;
          fast=grab?.item===item || travel>=.25*Math.min(item.w,item.h);
        }
        if(body.isBullet()!==fast)body.setBullet(fast);
        if(fast)continuous=true;
      }
      world.setContinuousPhysics(continuous);
      usingDenseStep=dense;
    }
    if(dense)world.step(2*DT,8,3);
    else world.step(DT,10,5);
    steps+=units;
    for(let i=pulses.length-1;i>=0;i--) if((pulses[i].life+=units)>27) pulses.splice(i,1);
  }

  // All machine geometry and its rendering use the same 360 x 480 workbench.
  const ink='#1d3851', warm='#f5f1e7', light='#fffdf6', muted='#64737c', red='#ef5839';
  const swatch={
    red:['#ff6944','#b13423','#ffb18a','#762e28'],
    blue:['#4181e7','#2052a1','#99d0ff','#173b72'],
    gold:['#ffbf36','#d0811e','#ffe58b','#90531b'],
    aqua:['#43c7ae','#128b83','#98f0d3','#145966'],
    steel:['#49647b','#263f58','#90a7b6','#193047']
  };
  let c=host.ctx, plate=null, dpr=1, clock=0, stage;
  function finish(fill,stroke,width) {
    if(fill){ c.fillStyle=fill; c.fill(); }
    if(stroke){ c.strokeStyle=stroke; c.lineWidth=width||1; c.stroke(); }
  }
  function rounded(x,y,w,h,r,fill,stroke,width) {
    r=Math.min(w/2,h/2,r);
    c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);
    c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);
    c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();finish(fill,stroke,width);
  }
  function path(points,stroke,width,fill) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if(fill)c.closePath();
    finish(fill,stroke,width);
  }
  function circle(x,y,r,fill,stroke,width) {
    c.beginPath(); c.arc(x,y,r,0,TAU); finish(fill,stroke,width);
  }
  function arc(x,y,r,start,end,color,width) {
    c.beginPath(); c.arc(x,y,r,start,end); finish(null,color,width);
  }
  function text(s,x,y,size,color=ink,align='center',bold=true) {
    c.fillStyle=color; c.textAlign=align; c.textBaseline='middle';
    c.font=(bold?'bold ':'')+size+'px sans-serif'; c.fillText(s,x,y);
  }
  function screw(x,y,r=4.5) {
    circle(x,y+1,r,'#728084',ink,1);
    circle(x,y-0.3,r,'#f8f3de',ink,1);
    path([x-r*0.48,y+r*0.36,x+r*0.48,y-r*0.5],ink,1.2);
  }
  function bearing(x,y,r=10) {
    circle(x,y+1.5,r,ink);
    circle(x,y,r,'#e0dac9',ink,1.6);
    circle(x,y,r*0.66,'#607785',ink,1.3);
    screw(x,y,r*0.38);
  }
  function sphere(r,color,mark=true) {
    const [face,dark,pale,base]=swatch[color];
    circle(1.8,3,r+0.6,'rgba(31,40,52,.16)');
    // Some native renderers reuse the previous solid fill's alpha for gradients.
    c.fillStyle='#ffffff';
    const grad=c.createRadialGradient(-r*.43,-r*.51,0,-r*.12,-r*.24,r*1.29);
    grad.addColorStop(0,pale); grad.addColorStop(.44,face);
    grad.addColorStop(.82,dark); grad.addColorStop(1,base);
    circle(0,0,r,grad,ink,1.75);
    arc(0,0,r*.87,.34,1.72,'#ffffff55',1.35);
    arc(0,0,r*.64,3.77,4.41,'#fffdeb',r*.17);
    circle(r*-.68,-r*.17,r*.068,'#fffdeb');
    if(mark)arc(0,0,r*.68,-.6,-.36,'#ffffff90',r*.065);
  }
  function timber(w,h,color,r=4,depth=3) {
    const [face,dark,pale]=swatch[color], x=-w/2, y=-h/2;
    rounded(x+1.3,y+2.6,w,h,r,'rgba(40,43,49,.13)');
    rounded(x,y,w,h,r,dark,ink,1.6);
    rounded(x+.9,y+.9,w-1.8,h-depth-1,r-.55,face);
    path([x+r,y+1.95,w/2-r,y+1.95],pale,1.5);
  }
  function drawRail(item) {
    const {w,h,color,body}=item, p=body.getPosition();
    c.save(); c.translate(p.x*SCALE,p.y*SCALE); c.rotate(body.getAngle());
    timber(w,h,color,4,3.2);
    for(let x=-w/2+23; x<w/2-23; x+=8) path([x,1,x+2.5,-2],'#ffffff40',1.65);
    screw(-w/2+8,-1,3.3);screw(w/2-8,-1,3.3);
    c.restore();
  }
  function cog(w,h,color) {
    const [face,dark,pale]=swatch[color];
    circle(0,0,w*.38,null,ink,6.8);
    circle(0,0,w*.38,null,dark,4.1);
    for(let i=0;i<6;i++){
      c.rotate(TAU/6);
      rounded(-h/2,-w/2,h,w/2+1,3,dark,ink,1.7);
      rounded(-h/2+1,-w/2+1,h-3,w/2+1,2,face);
      path([-h/2+2,-w/2+4,-h/2+2,-11],pale,1.4);
      circle(0,-w/2+5,1.6,ink);
    }
    circle(0,0,15,face,ink,1.6);
    bearing(0,0,10);
  }
  function dominoFace(item) {
    const {w,h,dots,color}=item;
    timber(w,h,color,2.8,3.5);
    const r=Math.min(1.5,w*.13);
    path([-w*.33,-1,w*.33,-1],swatch[color][3],1.1);
    for(let i=0;i<dots;i++)circle(0,-h*.26+(i-(dots-1)/2)*5.2,r,light);
    for(let i=0;i<4-dots;i++)circle(0,h*.2+(i-(3-dots)/2)*5.2,r,light);
  }
  function blockFace(w,color) {
    timber(w,w,color,4.4,4);
    const [face,dark,pale]=swatch[color], a=w*.31;
    rounded(-a,-a-1,2*a,2*a,3,dark);
    rounded(-a+.8,-a+.5,2*a-1.6,2*a-1.6,2,face);
    path([-a+2,a-4,a-2,-a+2],dark,3);
    path([-a+2,a-3,a-2,-a+3],pale,1.25);
    for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2) circle(a*i*1.28,a*j*1.24-1,1,ink);
  }
  function faceArt(item) {
    const {w,h,kind,color}=item;
    if(kind==='ball') sphere(w/2,color,false);
    if(kind==='box') blockFace(w,color);
    if(kind==='domino') dominoFace(item);
    if(kind==='wheel') cog(w,h,color);
    if(kind==='lever') {
      timber(w,h,color);
      for(let x=-w/2+12; x<w/2-9;x+=11) path([x-2,1,x+1,-3],swatch[color][1],1.6);
      if(item.pivot) bearing(0,0,11.5);
      else { screw(-w/2+8,0); screw(w/2-8,0); }
    }
  }
  function spriteKey(item){
    return [item.kind,item.w,item.h,item.color,item.dots].join('/');
  }
  function objectArt(item) {
    const {body,w,h,kind}=item, p=body.getPosition(), angle=body.getAngle();
    const x=p.x*SCALE,y=p.y*SCALE,ball=kind==='ball';
    const sprite=plate && (item.sprite || (item.sprite=plate.sprites.get(spriteKey(item))));
    if(!ball){c.save(); c.translate(x,y); c.rotate(angle);}
    if(grab?.item===item || highlighted===item) {
      if(ball) circle(x,y,w/2+4,null,red,2);
      else if(kind==='wheel') circle(0,0,w/2+4,null,red,2);
      else rounded(-w/2-4,-h/2-4,w+8,h+8,6,null,red,2);
    }
    if(sprite){
      const {sx,sy,sw,sh,dw,dh}=sprite;
      c.drawImage(plate.surface,sx,sy,sw,sh,(ball?x:0)-dw/2,(ball?y:0)-dh/2,dw,dh);
    } else {
      if(ball){c.save();c.translate(x,y);}
      faceArt(item);
      if(ball)c.restore();
    }
    // The specular highlight stays under the light. Only the tick turns with the ball.
    if(ball)arc(x,y,w*.34,angle-.6,angle-.36,'#ffffff90',w*.0325);
    else c.restore();
  }
  function drawLink(link) {
    const a=link.joint.getAnchorA(), b=link.joint.getAnchorB();
    const x=a.x*SCALE,y=a.y*SCALE, dx=b.x*SCALE-x,dy=b.y*SCALE-y;
    if(link.kind==='rod'){
      path([x+1,y+2,x+dx+1,y+dy+2],'rgba(23,45,61,.13)',6);
      path([x,y,x+dx,y+dy],ink,6);
      path([x,y,x+dx,y+dy],'#a6b9c3',2.5);
      bearing(x,y,10.4);
    } else {
      c.save(); c.translate(x,y); c.rotate(Math.atan2(dy,dx));
      const d=Math.hypot(dx,dy), n=d>105?19:11;
      const line=[0,0,d*.07,0];
      for(let i=0;i<n;i++)line.push(d*(.1+.8*i/(n-1)),i%2?-9:9);
      line.push(.93*d,0,d,0);
      path(line,ink,4.4); path(line,'#78b7cf',1.55);
      c.restore();
      if(y>H-10) { rounded(x-20,y-4,40,10,3,'#677f8f',ink,1.7);screw(x-13,y,3);screw(x+13,y,3); }
      else bearing(x,y,7);
    }
  }
  function plateArt() {
    c.fillStyle='#ffffff';
    const paper=c.createLinearGradient(0,0,0,H);
    paper.addColorStop(0,'#fffdf4');paper.addColorStop(1,'#f0eada');
    rounded(0,0,W,H,12,paper);
    c.beginPath();
    for(let x=15;x<W;x+=15)for(let y=15;y<H;y+=15) {
      c.moveTo(x+1,y); c.arc(x,y,.97,0,TAU);
    }
    finish('#d9d6c9');
    for(let y=26;y<H-22;y+=6){
      const major=(y-26)%30===0;
      path([1,y,major?8:4,y],major?'#798692':'#bcbeb6',1);
    }
    for(let x=4;x<W-6;x+=10) path([x,H-1,x+4,H-6],'#c1bda9',2.4);
    if(scene===0){
      // The swing guide follows the pendulum radius. It is not a collision surface.
      const {x,y,length}=machine.bob.tether;
      for(let i=0;i<=24;i++){
        const theta=Math.PI*.49+i*.048;
        circle(x+length*Math.cos(theta),y+length*Math.sin(theta),1.45,'#d77853');
      }
      path([x-15,y+length-5,x-6,y+length,x-15,y+length+6],red,2.5);
      rounded(93,23,74,19,8,'#cfcebc',ink,1.7);
      rounded(95,24,70,12,6,'#f7f1dd');
      screw(103,32,4); screw(157,32,4);
      path([135,398,102,476,168,476],ink,1.8,'#91a5b2');
      path([135,412,112,474,157,474],ink,1.5,'#516c86');
      circle(135,449,7,'#ede5cb',ink,1.5);
      rounded(93,466,84,12,4,'#476478',ink,1.8);
      screw(103,472,3.7);screw(167,472,3.7);
      for(let i=0;i<4;i++){
        const x=264-i*16;
        path([x+3,251+i*5,x-3,259+i*5,x+6,261+i*5],'#72a4c6',2.6);
      }
      // Secondary mounting holes and directional marks.
      for(const [x,y] of [[107,212],[296,212],[236,306],[325,277]]){
        circle(x,y,6.7,'#d8d8c9',ink,1.25);screw(x,y,3.7);
      }
      for(let k=0;k<3;k++){
        const y=337+k*10;
        path([37,y,43,y+5,49,y],k===0?'#eac29f':k===1?'#e79152':'#d66937',2.3);
      }
    }
    for(const item of fixed) if(item.kind==='rail') drawRail(item);
  }
  // Store a sheet of the reusable faces directly below the static workbench.
  // All copies of a part share one source rectangle, including newly added pieces.
  function preparePlate() {
    const scale=bound(stage.s*dpr,1.2,3);
    const width=Math.ceil(W*scale), height=Math.ceil(H*scale), sprites=new Map();
    function add(item) {
      const key=spriteKey(item);
      if(sprites.has(key))return;
      const sw=Math.ceil((item.w+10)*scale);
      const sh=Math.ceil(((item.kind==='wheel'?item.w:item.h)+10)*scale);
      sprites.set(key,{item,sw,sh,dw:sw/scale,dh:sh/scale});
    }
    for(const item of items)add(item);
    for(const color of paint){
      add({kind:'ball',w:28,h:28,color});
      add({kind:'box',w:29,h:29,color});
      add({kind:'domino',w:11,h:46,dots:2,color});
    }
    let x=0,y=height+10,row=0;
    for(const sprite of Array.from(sprites.values()).sort((a,b)=>b.sh-a.sh)){
      if(x+sprite.sw>width){x=0;y+=row+1;row=0;}
      sprite.sx=x;sprite.sy=y;
      x+=sprite.sw+1;row=Math.max(row,sprite.sh);
    }
    const surface=host.canvas(width,y+row);
    if(!surface)return;
    const main=c;
    c=surface.getContext('2d');
    c.lineJoin='round';c.lineCap='round';
    c.save();c.scale(width/W,height/H);plateArt();c.restore();
    for(const {item,sx,sy,sw,sh} of sprites.values()){
      c.save();c.translate(sx+sw/2,sy+sh/2);c.scale(scale,scale);
      faceArt(item);c.restore();
    }
    c=main;
    plate={surface,width,height,sprites};
    for(const item of items)item.sprite=sprites.get(spriteKey(item));
  }
  function drawPlate() {
    if(!plate && host.canvas)preparePlate();
    if(plate)c.drawImage(plate.surface,0,0,plate.width,plate.height,0,0,W,H);
    else plateArt();
  }
  function readout() {
    const x=scene===0?225:236, y=scene===0?17:8;
    if(scene!==0 && scene!==1)return;
    rounded(x,y,108,scene===0?57:34,7,'#f5f0e2','#a7afa9',1.25);
    const lamp=running?'#30c591':steps?'#e69134':red;
    circle(x+12,y+16,3.1,lamp);
    text((steps*DT).toFixed(2),x+79,y+17,steps>11999?16:20,ink,'right');
    text('s',x+88,y+18,14,muted,'left');
    if(scene===0){
      path([x+8,y+32,x+100,y+32],'#c8c9bb',1);
      text('g  '+cfg.g.toFixed(1)+' m/s²',x+54,y+44,12,muted);
    }
  }
  function gauge() {
    const x=55,y=249;
    circle(x+1,y+3,34,'#d6cfc0');
    circle(x,y,34,'#b1bec4',ink,1.7);
    circle(x,y,29,'#fffbee',ink,1.3);
    const a=Math.PI*.8, span=Math.PI*1.4;
    arc(x,y,23,a+span*.71,a+span,red,3);
    for(let i=0;i<=12;i++) {
      const ang=a+i*span/12, dx=Math.cos(ang),dy=Math.sin(ang), r=i%3?20:17;
      path([x+dx*r,y+dy*r,x+dx*24,y+dy*24],ink,i%3?1:1.8);
    }
    const v=machine.runner.body.getLinearVelocity().length(),angle=a+span*bound(v/6,0,1);
    path([x,y,x+18*Math.cos(angle),y+18*Math.sin(angle)],red,2.5);
    circle(x,y,3,red,ink,1);
    text('m/s',x,y+12,8.3,ink);
  }
  function drawFrame() {
    // Paint the bezel last. The two curved masks also cover sparks near corners.
    const pad=64;
    c.fillStyle=warm;
    c.fillRect(-pad,11,pad,H-22);
    c.fillRect(W,11,pad,H-22);
    for(const y of [0,H]){
      const outer=y===0?-pad:H+pad, inner=y===0?12:H-12;
      c.beginPath();
      c.moveTo(-pad,outer); c.lineTo(W+pad,outer);
      c.lineTo(W+pad,inner);c.lineTo(W,inner);
      c.quadraticCurveTo(W,y,W-12,y);c.lineTo(12,y);
      c.quadraticCurveTo(0,y,0,inner);c.lineTo(-pad,inner);
      c.closePath();c.fill();
    }
    c.beginPath();c.moveTo(-.5,H-9);
    c.quadraticCurveTo(-.5,H+4.5,13,H+4.5);c.lineTo(W-13,H+4.5);
    c.quadraticCurveTo(W+.5,H+4.5,W+.5,H-9);
    finish(null,'#b5b7a9',3);
    rounded(-1,-1,W+2,H+3,14,null,'#e6e5d6',2);
    rounded(-2,-2,W+4,H+5,15,null,ink,2);
  }
  function drawWorld() {
    const {x,y,s}=stage;
    c.save(); c.translate(x,y); c.scale(s,s);
    rounded(0,0,W,H,12,'#f8f4e9');
    drawPlate(); readout();
    if(scene===0)gauge();
    for(const link of links) drawLink(link);
    for(const item of items) objectArt(item);
    if(!running && steps===0 && scene===0 && !grab){
      const b=machine.bob.body.getPosition(),a=(clock%1800)/1800;
      c.globalAlpha=(1-a)*.73;
      circle(b.x*SCALE,b.y*SCALE,26+a*14,null,red,1.7);
      c.globalAlpha=1;
    }
    for(const pulse of pulses){
      const a=pulse.life/27;
      c.globalAlpha=1-a;
      for(let k=0;k<7;k++){
        const x=Math.cos(k*TAU/7),y=Math.sin(k*TAU/7);
        path([pulse.x+x*(4+11*a),pulse.y+y*(4+11*a),pulse.x+x*(8+15*a),pulse.y+y*(8+15*a)],'#ec793b',2.3);
      }
      c.globalAlpha=1;
    }
    drawFrame();
    c.restore();
  }

  // Responsive instrument panel. Hit rectangles are rebuilt from the painted controls.
  let width=360,height=700,settings=false, controls=[], active=null, layout, undo=[];
  const scenes=['连锁机关','牛顿摆','弹簧阵','自由搭建'];
  const parameters=[
    ['g','重力',0,24,.1,' m/s²'],
    ['mass','球块质量',.2,5,.1,' 倍'],
    ['grip','摩擦',0,1,.01,''],
    ['bounce','弹性',0,1,.01,''],
    ['spring','弹簧频率',.5,7,.1,' Hz']
  ];
  function region(id,x,y,w,h,opts={}) {
    controls.push({id,x:x+w/2,y:y+h/2,w,h,...opts});
  }
  function unitSymbol(icon,x,y,u,color) {
    c.save(); c.translate(x,y); c.scale(u,u);
    if(icon==='play')path([-6,-9,8,0,-6,9],color,2,color);
    if(icon==='pause'){
      rounded(-7,-9,5,18,1,color); rounded(2,-9,5,18,1,color);
    }
    if(icon==='reset') {
      arc(0,0,8.5,-2.15,3.2,color,2.3); path([-9,-9,-4,-7,-5,-13],color,2);
    }
    if(icon==='step'){
      path([-8,-7,2,0,-8,7],color,2); path([6,-8,6,8],color,2.4);
    }
    if(icon==='speed'){
      arc(0,1,8.5,-3.65,.52,color,2.25);
      path([-3,4,4,-3],color,2.25); circle(-3,4,1.7,color);
    }
    if(icon==='settings')for(let i=0;i<3;i++){
      let y=i*7-7; path([-9,y,9,y],color,1.75);
      circle(i===1?3:-3,y,2.25,warm,color,1.6);
    }
    if(icon==='undo'){
      path([-8,-2,-3,-7,-8,-2,-3,3],color,2);
      path([-7,-2,2,-2],color,2); arc(2,3,5,-Math.PI/2,Math.PI/2,color,2);
      path([2,8,-2,8],color,2);
    }
    if(icon==='check')path([-7,0,-2,5,8,-6],color,2.6);
    c.restore();
  }
  function logo(x,y,u) {
    c.save();c.translate(x,y);c.scale(u,u);
    c.rotate(-.46);
    for(let j=0;j<2;j++){
      c.save();c.scale(1,.45);circle(0,0,19,null,ink,2.8);c.restore();c.rotate(Math.PI/2);
    }
    circle(0,0,5.4,red,ink,1.3);circle(0,-19,3.4,'#ffc139',ink,1.4);c.restore();
  }
  function resize(w,h,pixelRatio) {
    width=w;height=h;dpr=pixelRatio||host.dpr||1;plate=null;
    const side=w>h*1.03, u=side ? Math.min(w/710,h/445,1.45) : Math.min(w/374,h/685,1.45);
    const spacious=side && h >= 480*u;
    const full=!host.feed && (spacious||settings);
    const panelW=side?Math.min(w*.51,382*u):Math.min(w-30*u,414*u);
    const gap=side?32*u:0, headerH=54*u, navH=42*u, footerH=116*u;
    const settingsH=full?202*u:0, infoH=26*u;
    const minH=headerH+navH+footerH+infoH+(side&&!host.feed?202*u:0);
    const outerScale=side?Math.min((h-48*u)/H,(w-panelW-gap-42*u)/W):Math.min((h-minH-44*u)/H,(panelW-6*u)/W);
    const extra=side?0:Math.max(0,(h-minH-44*u-H*outerScale)/2);
    const s=side?outerScale:Math.min(outerScale,(h-minH-44*u-settingsH-2*extra)/H);
    const x=side?(w-W*s-panelW-gap)/2+W*s+gap:(w-panelW)/2;
    const y=side?(h-minH)/2:10*u+extra;
    const boardY=side?(h-H*s)/2:y+headerH+navH+14*u;
    stage={x:side?(w-W*s-panelW-gap)/2:(w-W*s)/2,y:boardY,s};
    const infoY=side?y+headerH+navH:boardY+H*s+8*u;
    layout={x,y,u,headerH,navH,infoY,side,panelW,settingsH,spacious,footerY:infoY+infoH+(side&&!host.feed?202*u:settingsH)};
  }
  function header() {
    const {x,y,u,headerH,navH,panelW,spacious}=layout;
    const cy=y+headerH*.4;
    logo(x+20*u,cy,1.02*u);
    text('物理实验室',x+49*u,cy-6*u,22*u,ink,'left');
    text('P H Y S I C S   L A B',x+50*u,cy+13*u,9.5*u,muted,'left');
    const bw=81*u,bx=x+panelW-bw;
    if(!host.feed) {
      const on=(!spacious&&settings)||active?.id==='settings';
      rounded(bx,cy-17*u,bw,34*u,10*u,on?ink:'#fffdf6',ink,1.3*u);
      unitSymbol(on?'check':'settings',bx+19*u,cy,.91*u,on?light:ink);
      text(spacious?'默认':settings?'收起':'参数',bx+52*u,cy,14*u,on?light:ink);
      region('settings',bx-2*u,cy-23*u,bw+4*u,46*u);
    }
    const ny=y+headerH, nw=panelW/4;
    rounded(x,ny,panelW,navH,12*u,'#e7e3d8','#d4d1c6',u);
    for(let i=0;i<4;i++){
      if(i===scene) rounded(x+nw*i+2.7*u,ny+2.7*u,nw-5.4*u,navH-5.4*u,9*u,ink);
      text(scenes[i],x+(i+.5)*nw,ny+navH/2,14.2*u,i===scene?light:ink);
      region('scene'+i,x+i*nw,ny,nw,navH);
    }
  }
  function sliderPanel() {
    const {settingsH,x,infoY,panelW,u,spacious}=layout;
    const y=infoY+26*u;
    if(!settingsH){
      if(layout.side && !host.feed){
        const readings=[['实验用时',(steps*DT).toFixed(2)+' s'],['重力加速度',cfg.g.toFixed(1)+' m/s²'],['模拟速度',speed+' ×']];
        for(let i=0;i<readings.length;i++){
          const yy=y+(41+i*53)*u;
          text(readings[i][0],x+5*u,yy,15*u,muted,'left');
          text(readings[i][1],x+panelW-5*u,yy,21*u,ink,'right');
          path([x+5*u,yy+23*u,x+panelW-5*u,yy+23*u],'#ceccc1',u);
        }
      }
      return;
    }
    for(let i=0;i<parameters.length;i++) {
      const [key,name,lo,hi,step,suffix]=parameters[i];
      const left=x+76*u,right=x+panelW-87*u,cy=y+(i+.5)*37*u;
      const v=cfg[key], thumb=left+(v-lo)/(hi-lo)*(right-left);
      text(name,x+4*u,cy,13*u,ink,'left');
      rounded(left,cy-2.7*u,right-left,5.4*u,3*u,'#d4d3c8');
      if(thumb>left)rounded(left,cy-2.7*u,thumb-left,5.4*u,3*u,'#4683dc');
      circle(thumb,cy+u,8.5*u,ink);circle(thumb,cy-u,8.4*u,light,ink,1.6*u);
      text(v.toFixed(step===.01?2:1)+suffix,x+panelW-4*u,cy,13*u,ink,'right');
      region(key,left-10*u,cy-18*u,right-left+20*u,36*u,{left,right});
    }
  }
  function info() {
    const {x,u,infoY,panelW}=layout;
    const y=infoY+12*u;
    let hint=host.feed?'轻点小球，启动实验':running?'拖动物体，松手抛出':'可拖动摆放，点击启动';
    if(steps && !running)hint='已暂停，可逐帧观察';
    if(items.length===LIMIT)hint='已达上限，可撤销或重置';
    if(grab) hint=running?'松手释放':'移动到合适的位置';
    if(layout.settingsH&&!layout.spacious){
      hint='点击恢复默认参数';
      region('default',x,y-12*u,152*u,25*u);
    }
    circle(x+6*u,y,3.2*u,running?'#159376':red);
    text(hint,x+16*u,y,12.7*u,layout.settingsH&&!layout.spacious ? ink : muted,'left');
    text(items.length+' / '+LIMIT+' 件',x+panelW-2*u,y,12.7*u,muted,'right');
  }
  function footer() {
    const {x,u,footerY:y,panelW}=layout;
    const size=panelW/4;
    for(let i=0;i<4;i++){
      const id=['ball','box','domino','undo'][i],bx=x+i*size;
      const off=i===3?!undo.length:items.length===LIMIT, col=off?'#969c9a':ink;
      if(active?.id===id)rounded(bx+u,y+5*u,size-2*u,40*u,8*u,'#e6dfce');
      c.save(); c.translate(bx+size*.23,y+25*u); c.scale(u,u);
      if(i===0)sphere(9.5,'red');
      if(i===1)blockFace(17.5,'blue');
      if(i===2){ c.rotate(.15);dominoFace({w:10,h:23,dots:1,color:'gold'}); }
      if(i===3)unitSymbol('undo',0,-u,1,col);
      c.restore();
      text(['加球','方块','骨牌','撤销'][i],bx+size*.64,y+25*u,14*u,col);
      region(id,bx,y,size,49*u);
    }
    const wide=panelW*.35, small=(panelW-wide)/3, h=53*u;
    for(let i=0;i<4;i++){
      const id=['play','step','speed','reset'][i],hot=active?.id===id;
      const selected=i===2&&speed!==1, main=!i, w=(main?wide:small)-6*u;
      const bx=x+(main?0:wide+(i-1)*small)+3*u,by=y+(55+(hot?3:0))*u;
      const bg=main?(running?ink:red):selected?ink:light,col=main||selected?light:ink;
      rounded(bx,by+(hot?0:3.5)*u,w,h,12*u,ink);
      rounded(bx,by,w,h,12*u,bg,ink,1.8*u);
      unitSymbol(main?(running?'pause':'play'):id,bx+w*(main?.28:.5),by+(main?26:17)*u,main?1.03*u:.85*u,col);
      text(main?(running?'暂停':steps?'继续':'启动'):['','单步',selected?'0.25×':'慢放','重置'][i],bx+w*(main?.65:.5),by+(main?26:38.5)*u,(main?18:12.8)*u,col);
      region(id,bx-2*u,y+52*u,w+4*u,61*u);
    }
  }

  // Pointer and keyboard handling. The simulation clock counts 1/120 s units.
  let accumulator=0, pressedUntil=0, resumedAt=null;
  function startScene(index=scene) {
    construct(index);undo=[]; accumulator=0; resumedAt=null; plate=null;
  }
  function locationOnBoard(x,y) {
    return {x:(x-stage.x)/stage.s,y:(y-stage.y)/stage.s};
  }
  function within(control,x,y) {
    return Math.abs(x-control.x)<=control.w/2 && Math.abs(y-control.y)<=control.h/2;
  }
  function nearest(x,y) {
    const point=vec(x,y);
    let best=Infinity,hit=null;
    for(const item of items){
      const a=item.body.getLocalPoint(point);
      let d;
      if(item.kind==='ball'||item.kind==='wheel')d=Math.hypot(a.x*SCALE,a.y*SCALE)-item.w/2;
      else d=Math.max(Math.abs(a.x*SCALE)-item.w/2,Math.abs(a.y*SCALE)-item.h/2);
      if(d<best && d<11/stage.s) {best=d;hit=item;}
    }
    return hit;
  }
  function spawn(kind) {
    if(items.length>=LIMIT)return;

    const color=paint[undo.length%4];
    let place=null,w,h;
    // Narrow phase rejects actual overlaps. Broad-phase proxies alone add several
    // pixels of padding and would exhaust a partly filled board prematurely.
    for(const size of [1,.78,.62]){
      w=(kind==='domino'?11:kind==='ball'?28:29)*size;
      h=kind==='domino'?46*size:w;
      const shape=kind==='ball'?P.Circle((w/2+.45)/SCALE):P.Box((w/2+.45)/SCALE,(h/2+.45)/SCALE);
      for(let y=h/2+4;y<H-h/2-5&&!place;y+=5){
        for(let x=w/2+4;x<W-w/2-2;x+=5){
          if(scene===0 && y<85 && x>198)continue;
          if(scene===0 && Math.hypot(55-x,249-y)<50)continue;
          const transform=P.Transform(vec(x,y));
          let free=true;
          world.queryAABB(P.AABB(vec(x-w/2-1,y-h/2-1),vec(x+w/2+1,y+h/2+1)),fixture=>{
            if(P.testOverlap(shape,0,fixture.getShape(),0,transform,fixture.getBody().getTransform()))free=false;
            return free;
          });
          if(free){place={x,y};break;}
        }
      }
      if(place)break;
    }
    if(!place)return;
    const item=create(kind,place.x,place.y,w,h,color,kind==='domino'?{dots:2,elasticity:.25,grip:1.45}:{});
    undo.push(item); highlighted=item;
    pressedUntil=host.now()+550;
  }
  function activate(id) {
    highlighted=null;
    if(id.startsWith('scene')) startScene(Number(id.slice(5)));
    else if(id==='play') { running=!running; accumulator=0; resumedAt=running?host.now():null; }
    else if(id==='step') {
      running=false; accumulator=0; resumedAt=null;
      const units=frameStep();
      for(let n=0;n<2;n+=units)tick(units);
    }
    else if(id==='speed') speed=speed===1?.25:1;
    else if(id==='reset') startScene();
    else if(id==='settings'){
      if(layout.spacious) {cfg={...defaults};updatePhysics();}
      else {settings=!settings; resize(width,height,dpr);}
    }
    else if(id==='default'){cfg={...defaults};updatePhysics();}
    else if(id==='undo'){
      const item=undo.pop();
      if(item){world.destroyBody(item.body);items.splice(items.indexOf(item),1);}
    }
    else if(['ball','box','domino'].includes(id)) spawn(id);
    host.invalidate();
  }
  function slide(x) {
    const [key,name,lo,hi,step]=active.spec;
    const t=bound((x-active.left)/(active.right-active.left),0,1);
    cfg[key]=Number((lo+Math.round(t*(hi-lo)/step)*step).toFixed(2));
    updatePhysics();
  }
  function down(x,y,id,t) {
    if(active||grab)return;
    const target=controls.find(control=>within(control,x,y));
    if(target){
      active={...target,pointer:id,spec:parameters.find(s=>s[0]===target.id)};
      if(active.spec)slide(x);
      return;
    }
    const p=locationOnBoard(x,y);
    if(p.x<0||p.y<0||p.x>W||p.y>H)return;
    const item=nearest(p.x,p.y);
    if(host.feed || !item) {
      active={id:'board',pointer:id,x,y,w:32,h:32,item};
      return;
    }
    const body=item.body, pos=body.getPosition();
    highlighted=null;
    grab={item,id,x:p.x,y:p.y,ox:pos.x*SCALE-p.x,oy:pos.y*SCALE-p.y,moved:false,
      phase:body.getAngle()-Math.atan2(p.y-pos.y*SCALE,p.x-pos.x*SCALE)};
    if(running){
      grab.joint=world.createJoint(P.MouseJoint({
        maxForce:Math.max(1,body.getMass())*115,frequencyHz:7,dampingRatio:.84
      },ground,body,vec(p.x,p.y)));
      body.setAwake(true);
    }
  }
  function move(x,y,id,t) {
    if(active?.pointer===id && active.spec) {slide(x);return;}
    if(!grab || grab.id!==id)return;
    const p=locationOnBoard(x,y);
    if(!grab.moved && Math.hypot(grab.x-p.x,grab.y-p.y)<3/stage.s)return;
    grab.moved=true;
    if(grab.joint){
      grab.joint.setTarget(vec(bound(p.x,4,W-4),bound(p.y,4,H-4)));
      return;
    }
    const {item}=grab,{body,w,h,tether}=item, pos=body.getPosition();
    let bx=bound(p.x+grab.ox,w/2+1,W-w/2-1), by=bound(p.y+grab.oy,h/2+1,H-h/2-4);
    if(item.pivot){
      let a=Math.atan2(p.y-pos.y*SCALE,p.x-pos.x*SCALE)+grab.phase;
      if(item.kind==='lever')a=bound(Math.atan2(Math.sin(a),Math.cos(a)),-.42,.42);
      body.setAngle(a);
    }else{
      if(tether){
        const a=Math.atan2(bx-tether.x,by-tether.y);
        bx=tether.x+tether.length*Math.sin(a); by=tether.y+tether.length*Math.cos(a);
        if(bx<w*.5 || bx>W-w*.5 || by<h*.5 || by>H-h*.5)return;
      }
      if(item.slide){ bx=pos.x*SCALE;by=bound(by,333,458); }
      body.setPosition(vec(bx,by));
    }
    body.setLinearVelocity(V());body.setAngularVelocity(0);body.setAwake(true);
  }
  function release() {
    if(grab?.joint)world.destroyJoint(grab.joint);
    grab=null; active=null;
  }
  function up(x,y,id,t) {
    if(active?.pointer===id){
      if(active.spec)slide(x);
      else if(within(active,x,y)){
        if(active.id==='board'){
          if(!running)activate('play');
          else if(active.item&&!active.item.pivot){
            const b=active.item.body;
            b.applyLinearImpulse(V(b.getMass()*.85,b.getMass()*-2.4),b.getWorldCenter(),true);
          }
        } else activate(active.id);
      }
      active=null;
    }else if(grab?.id===id){
      const tap=!grab.moved;
      release();
      if(!running&&tap)activate('play');
    }
  }
  function cancel(x,y,id) { if(grab?.id===id||active?.pointer===id)release(); }
  function visibility(show) { if(!show){release();accumulator=0;} else if(running)resumedAt=host.now(); }
  function key(name) {
    if(grab||active)return;
    const action={' ':'play','ArrowRight':'step',r:'reset',s:'speed',z:'undo'}[name];
    if(action)activate(action);
  }
  function draw(t,dt) {
    if(!layout)return;
    clock=t;
    if(running) {
      // A sleeping canvas may deliver a long first delta. Ignore the paused interval.
      if(resumedAt!==null){dt=Math.min(dt,(t-resumedAt)/1000);resumedAt=null;}
      accumulator+=bound(dt,0,.1)*speed;
      const units=frameStep(), quantum=units*DT;
      while(accumulator>=quantum-1e-10) {tick(units);accumulator-=quantum;}
    }
    if(t>=pressedUntil)highlighted=null;
    c.fillStyle=warm; c.fillRect(0,0,width,height);
    c.lineCap='round';c.lineJoin='round';controls=[];
    drawWorld();header();info();sliderPanel();footer();
    return running||!!grab||!!highlighted||(scene===0 && !steps);
  }
  function debug() {
    return {scene,running,speed,steps,count:items.length,limit:LIMIT,settings:!!layout.settingsH,cfg,
      controls,stage,grab:!!grab,links:links.length,objects:items.map(item=>{
        const p=item.body.getPosition();
        return {kind:item.kind,x:stage.x+p.x*SCALE*stage.s,y:stage.y+p.y*SCALE*stage.s,
          bx:p.x*SCALE,by:p.y*SCALE,angle:item.body.getAngle(),mass:item.body.getMass(),
          speed:item.body.getLinearVelocity().length(),tether:item.tether};
      })};
  }
  startScene(0);
  return {resize,draw,down,move,up,cancel,visibility,key,debug};
}
