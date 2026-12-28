// Chain Lab. World coordinates use screen pixels at a 420 × 550 reference size.
const BW=420, BH=550, UNIT=40, STEP=1/120, PI=Math.PI, TAU=2*PI;
const {sin,cos,abs,min,max,sqrt,hypot,round,atan2}=Math;
const clamp=(x,a,b)=>min(max(x,a),b);
const TYPES=['ball','tile','rail','lever','wheel','pulley','spring','goal'];
const NAMES=['弹珠','骨牌','斜坡','杠杆','转轮','滑轮','弹簧','终点'];
const SIZES=[[32,32],[10,49],[134,13],[128,14],[86,86],[120,90],[68,30],[64,28]];
function part(type,x,y,a=0,w,h,c=0){
  const dims=SIZES[TYPES.indexOf(type)];
  return {type,x,y,a,w:w||dims[0],h:h||dims[1],c};
}
function blueprint(title,parts,links=[]){
  return {title,parts:parts.map((p,k)=>({...p,id:k+1})),links};
}
function rail(x,y,ex,ey,c=0){
  return part('rail',(x+ex)/2,(y+ey)/2,atan2(ey-y,ex-x),hypot(ex-x,ey-y),13,c);
}
const ball=(x,y,d=32,c=0)=>part('ball',x,y,0,d,d,c);
function row(x,base,count,space=22,c=0,h=49) {
  return Array.from({length:count},(_,i)=>part('tile',x+i*space,base-h/2-7.1,0,10,h,(c+Math.floor(i/3))%3));
}
function presets(){
  return [
   blueprint('星火接力',[
    rail(18,52,120,84),rail(121,106,337,106),ball(42,25,40),
    ...row(152,106,8,21),ball(336,83),
    rail(257,199,410,139),rail(71,219,253,219),...row(227,219,6,-23,2),ball(72,196,32,1),
    part('lever',88,290,-.13,119),part('wheel',251,318,.6,85,85),
    rail(13,382,157,426),rail(340,436,410,395),
    part('spring',216,451,.32),rail(83,535,353,495),
    part('goal',42,525)
   ]),
   blueprint('引力瀑布',[
    rail(11,100,314,180),rail(75,318,410,233),rail(11,386,272,449),
    ...[0,1,2,3,4,5,6].map(i=>ball(37+i*41,34+i*8,28,i%3)),
    ball(129,217,34,2),
    ball(170,370,31,1),rail(126,536,420,478),part('goal',85,520)
   ],[[1,11],[2,12]]),
   blueprint('双塔升降',[
    part('pulley',183,65,.13,176,96),
    ball(83,27,44),ball(258,151,30,1),
    rail(298,289,409,240),rail(76,310,298,310),
    ...row(266,310,8,-22),ball(77,287,32,2),
    rail(10,359,263,445),part('wheel',317,404,.2,80,80),
    rail(12,477,315,537),part('goal',360,524)
   ]),
   blueprint('弹射航线',[
    ball(46,26,30),part('spring',47,227,.32),part('spring',267,338,-.4),
    rail(326,186,411,150),part('wheel',211,154,.7,84,84),
    rail(13,400,160,452),rail(159,452,345.5,452),
    ...row(183,452,7,21,1),ball(345,431,28),part('goal',379,525)
   ]),
   blueprint('齿轮风暴',[
    ...[0,1,2,3,4,5].map(i=>ball(80+i*48,27+(i%2)*22,31,i%3)),
    ...[0,1,2].flatMap(j=>Array.from({length:3-j%2},(_,i)=>part('wheel',76+i*134+(j%2)*67,139+j*112,.15+i*.3+j*.2,104,104,(i+j)%3))),
    rail(10,406,170,498),rail(250,498,410,406),part('goal',210,524)
   ]),
   blueprint('跷板交响',[
    ball(45,29,44),part('lever',118,155,.21,170),ball(186,147,28,1),
    part('lever',299,252,-.2,180),ball(237,241,29,2),
    part('lever',110,346,.21,164),ball(172,336,29,1),
    rail(16,409,175,470),rail(174,470,333,470),
    ...row(195,470,6,22,1),ball(332,447,32),part('goal',379,525)
   ])
  ];
}
function physics(design,impact=()=>{}){
  const P=planck,V=P.Vec2,pt=(x,y)=>V(x/UNIT,y/UNIT);
  const world=new P.World(V(0,820/UNIT)), ground=world.createBody();
  const list=[], byId=new Map(), traces=new Map(), hits=new Set(), wins=new Set();
  let tick=0, bump=0, queued=[];
  function box(body,w,h,a=0,density=1,friction=.48,bounce=.09) {
    body.createFixture(P.Box(w/(2*UNIT),h/(2*UNIT),V(0,0),a),{density,friction,restitution:bounce});
  }
  for(const [x,y,w,h] of [[-12,BH/2,24,BH],[BW+12,BH/2,24,BH],[BW/2,BH+12,BW+48,24],[BW/2,-12,BW+48,24]]){
    world.createBody(pt(x,y)).createFixture(P.Box(w/(2*UNIT),h/(2*UNIT)),{friction:.4,restitution:.25});
  }
  for(const p of design.parts){
    const {type:t,w,h,x,y,a}=p;
    const item={p,hot:-1,last:-9999};
    list.push(item); byId.set(p.id,item);
    const at=(dx,dy)=>pt(x+dx*cos(a)-dy*sin(a),y+dx*sin(a)+dy*cos(a));
    const make=(position,dynamic)=>world.createBody({
      type:dynamic?'dynamic':'static',position,angle:a,userData:item,
      angularDamping:t==='wheel'?.25:.06,linearDamping:.015,bullet:t==='ball'
    });
    if(t==='pulley'){
      const pans=[-1,1].map(side=>{
        const base=at(side*w/2,h), pan=make(base,true);
        box(pan,60,11,0,1.45,.48,.06);
        world.createJoint(P.PrismaticJoint({enableLimit:true,lowerTranslation:-h*.67/UNIT,upperTranslation:h*.67/UNIT},ground,pan,base,V(-sin(a),cos(a))));
        return pan;
      });
      world.createJoint(P.PulleyJoint({collideConnected:true},pans[0],pans[1],at(-w/2,0),at(w/2,0),pans[0].getPosition(),pans[1].getPosition(),1));
      item.body=pans[0]; item.second=pans[1];
      continue;
    }
    const b=item.body=make(pt(x,y),t!=='rail'&&t!=='goal');
    if(t==='ball'){
      b.createFixture(P.Circle(w/(2*UNIT)),{density:2.45,friction:.44,restitution:.24});
      traces.set(p.id,[]);
    }else if(t==='tile'){
      box(b,w,h,0,1.0,.98,.08);
    }else if(t==='wheel'||t==='lever'){
      box(b,w,t==='wheel'?15:h,0,t==='wheel'?.7:.95,.58,.17);
      if(t==='wheel')box(b,w,15,PI/2,.7,.58,.17);
      world.createJoint(P.RevoluteJoint({enableLimit:t==='lever',lowerAngle:-.55,upperAngle:.55},ground,b,b.getPosition()));
    }else if(t==='spring'){
      box(b,w,10,0,1.2,.46,.08);
      item.slide=world.createJoint(P.PrismaticJoint({enableLimit:true,lowerTranslation:-6/UNIT,upperTranslation:12/UNIT},ground,b,b.getPosition(),V(-sin(a),cos(a))));
    }else box(b,w,h,0,1,.92,.07);
  }
  for(const [a,b] of design.links){
    const aa=byId.get(a)?.body, bb=byId.get(b)?.body;
    if(aa&&bb&&aa!==bb&&(aa.isDynamic()||bb.isDynamic())){
      world.createJoint(P.DistanceJoint({collideConnected:true},aa,bb,aa.getPosition(),bb.getPosition()));
    }
  }
  world.on('begin-contact',c=>{
    const aa=c.getFixtureA().getBody(),bb=c.getFixtureB().getBody();
    const a=aa.getUserData(),b=bb.getUserData();
    if(!a&&!b)return;
    const m=c.getWorldManifold(null);
    if(!m||!m.points[0])return;
    const q=m.points[0],v=aa.getLinearVelocityFromWorldPoint(q),z=bb.getLinearVelocityFromWorldPoint(q);
    const speed=((v.x-z.x)*m.normal.x+(v.y-z.y)*m.normal.y)*UNIT;
    if(speed<19)return;
    const news=[];
    for(const [o,other,sign] of [[a,bb,1],[b,aa,-1]]){
      if(!o)continue;
      const p=o.p;
      if(p.type==='spring'&&other.isDynamic()&&tick-o.last>20&&sign*(sin(p.a)*m.normal.x-cos(p.a)*m.normal.y)>.6){
        o.last=tick;queued.push([o,other]);
      }
      if(!hits.has(p.id))news.push(p.type);
      hits.add(p.id);o.hot=tick;
      if(p.type==='goal')wins.add(p.id);
    }
    if(news.length||speed>40){bump++;impact(q.x*UNIT,q.y*UNIT,speed,news,a,b);}
  });
  function advance(){
    tick++;
    for(const it of list)if(it.slide){
      const length=it.slide.getJointTranslation(),speed=it.slide.getJointSpeed();
      const force=it.body.getMass()*(-1900*length-19*speed),a=it.p.a;
      if(abs(force)>.01)it.body.applyForceToCenter(V(-sin(a)*force,cos(a)*force),true);
    }
    world.step(STEP,10,5);
    // A latched launcher releases stored energy only when its top face is hit.
    for(const [o,b] of queued){
      const a=o.p.a,n=V(sin(a),-cos(a)), v=b.getLinearVelocity();
      const j=max(0,530/UNIT-(v.x*n.x+v.y*n.y))*b.getMass();
      b.applyLinearImpulse(V(n.x*j,n.y*j),b.getWorldCenter(),true);
      o.body.applyLinearImpulse(V(-n.x*1.5,-n.y*1.5),o.body.getWorldCenter(),true);
    }
    queued=[];
    if(tick%3===0)for(const [id,trace] of traces){
      const pos=byId.get(id).body.getPosition();
      trace.push([pos.x*UNIT,pos.y*UNIT]);
      if(trace.length>32)trace.shift();
    }
  }
  function push(id,x,y){
    const it=byId.get(id);
    if(!it||!it.body.isDynamic())return false;
    const b=it.body,p=b.getPosition(),sgn=p.x*UNIT<=BW/2?1:-1,m=b.getMass();
    const v=it.p.type==='pulley'?[0,4]:it.p.type==='tile'?[sgn*2,-.4]:[sgn*3,-4];
    b.applyLinearImpulse(V(v[0]*m,v[1]*m),pt(x,y),true);
    return true;
  }
  return {advance,push,byId,list,traces,hits,wins,get tick(){return tick;},get bump(){return bump;}};
}

