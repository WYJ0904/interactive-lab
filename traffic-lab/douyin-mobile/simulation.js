export function makeFactory(window,withTypeface){
/* Traffic Lab. Time and distance use simulation seconds and blocks.
 * No browser dependency inside the traffic engine. Pass null for a deterministic test.
 */
function createTrafficLab(canvas, width, height, dpr) {
  dpr = dpr || 1;
  const TAU = Math.PI * 2, PI = Math.PI, clamp = (v,l,h) => Math.max(l,Math.min(v,h));
  const X = n => n % 5, Y = n => Math.floor(n/5), id = (x,y) => y*5+x;
  const loc = s => id(+s[0],+s[1]), cell = n => '' + X(n) + Y(n);
  const key = (a,b) => Math.min(a,b) * 40 + Math.max(a,b), arc = (a,b) => a*40+b;
  const neighbors = n => [X(n)>0?n-1:-1,X(n)<4?n+1:-1,n>=5?n-5:-1,n<30?n+5:-1].filter(i=>i>=0);
  const steps = (a,b) => Math.abs(X(a)-X(b))+Math.abs(Y(a)-Y(b));
  const R = .32, END = 1-R, GAP = .231, OFFSET = .101, SPEED = .60, DT = 1/30;
  const scenes = [
    {title:'东港早高峰',hint:'东西向车多，试试延长绿灯', goal:23,seed:82,
     roads:'03 43,20 26,13 11 31 32,33 35 05', lights:[[23,4,16]], rings:[35],
     demand:'03 43 19,43 03 16,20 26 7,26 20 6,05 43 5,20 05 4'},
    {title:'海湾断桥',hint:'东西两岸之间缺少捷径',goal:22,seed:589,
     roads:'00 06,40 46,01 41,03 13,43 33,05 15,45 35,13 15,33 35', lights:[[21,7,12]],rings:[41],
     demand:'03 43 15,45 05 12,05 45 9,43 03 10,00 46 5,40 06 4'},
    {title:'双灯走廊',hint:'南北干道的两组灯配时过短',goal:21,seed:414,
     roads:'20 26,02 42,04 44,12 10 20,34 36 26', lights:[[22,15,4],[24,12,4]],rings:[],
     demand:'20 26 21,26 20 18,02 42 6,44 04 5,42 04 4,20 44 4'},
    {title:'球场散场',hint:'拆分三股离场车流',goal:23,seed:11,
     roads:'01 11 31 41,11 15 35 31,13 33,23 26,21 23,03 13,33 43',lights:[[23,15,4],[25,13,5],[33,5,14]],rings:[13],
     demand:'26 03 11,26 43 11,26 01 10,41 26 7,03 43 7,43 03 6'},
    {title:'中央换乘岛',hint:'改造环岛，或在外围建设分流道',goal:23,seed:769,
     roads:'03 43,20 26,11 31 33,11 13,15 35,13 15,33 35,22 24',lights:[[13,4,12],[33,5,15],[21,11,4],[25,14,4]],rings:[23],
     demand:'03 20 13,20 43 13,43 26 14,26 03 13,03 43 9,20 26 6'},
    {title:'自由建造',hint:'连接任意两点，车辆会自动上路',seed:107,roads:'',lights:[],rings:[],demand:''}
  ];
  let ix, scene, edges, net, lanes, nodes, routes, crossings, sources, time, backlog, finished, completed;
  let serial, random, seed, routeTick, metricTick, blocked, metrics, history, gain, hold, won, base, since, dropped;
  let tool = 0, speed = 1, paused = false, stack = [], anchor = null, focus = -1, veil = '', taps = [];
  let toast = '', toastTime = 0, drag = null, preview = null, clock = 0, acc = 0, chosen = -1;
  let cityDirty = true, uiDirty = true, metricsDirty = true, trafficDirty = true;
  const rand = () => (seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296;
  function path(a,b) {
    const p = [a], across = Math.abs(X(a)-X(b)) >= Math.abs(Y(a)-Y(b));
    for (const horizontal of [across,!across]) {
      const f = horizontal ? X : Y;
      while(f(a)!==f(b)) { a += Math.sign(f(b)-f(a)) * (horizontal?1:5); p.push(a); }
    }
    return p;
  }
  function pave(a,b) {
    const p = path(a,b);
    for(let i=1;i<p.length;i++) edges.add(key(p[i-1],p[i]));
  }
  function load(index) {
    ix=clamp(index|0,0,5); scene=scenes[ix]; seed=scene.seed; gain=100;
    time=completed=serial=routeTick=metricTick=dropped=0; hold=0; won=false; speed=1; paused=false;
    toastTime=anchor=preview=drag=base=null; focus=chosen=-1; acc=0; stack=[]; veil=''; since=0;
    tool=ix===5?1:0;
    edges=new Set(); lanes=new Map(); crossings=[]; sources=[]; finished=[]; backlog=[]; history=[];
    nodes=Array.from({length:35},()=>({kind:'plain',ew:9,ns:9,offset:0}));
    if (scene.roads) for(const line of scene.roads.split(',')){
      let last;
      for(const s of line.split(' ')){ const n=loc(s); if(last!=null) pave(last,n); last=n; }
    }
    for(const [n,ew,ns] of scene.lights) Object.assign(nodes[loc(String(n))],{kind:'light',ew,ns});
    for(const n of scene.rings) nodes[loc(String(n))].kind='ring';
    if(scene.demand) sources=scene.demand.split(',').map(line=>{
      const [a,b,r]=line.split(' '); return {a:loc(a),b:loc(b),rate:+r,next:rand()*2};
    });
    rebuild();
    // Every visible car has actually driven here. Run the same integrator before showing the challenge.
    if(ix!==5) for(let i=0;i<36/DT;i++) step(true);
    collect(); since=time; base=metrics.jam; cityDirty=uiDirty=true;
  }
  function rebuild(){
    const old=lanes; lanes=new Map(); net=nodes.map(()=>[]);
    for(const k of edges){
      const l=Math.floor(k/40),h=k%40;
      for(const [a,b] of [[l,h],[h,l]]){
        const k=arc(a,b), lane=old.get(k)||{a,b,k,cars:[],reserved:false,dx:X(b)-X(a),dy:Y(b)-Y(a)};
        net[a].push(lane); lane.reserved=false; lanes.set(k,lane);
      }
    }
    for(const lane of old.values()) if(!lanes.has(lane.k)) for(const car of lane.cars) requeue(car);
    crossings=crossings.filter(c=>{
      if(c.out && !lanes.has(c.out.k)) { requeue(c.car);return false; }
      if(c.out) c.out.reserved=true;
      return true;
    });
    if(ix===5) {
      // Free play gives each non-empty connected component its own demand.
      const seen=new Set(); sources=[];
      for(let n=0;n<35;n++) if(net[n].length && !seen.has(n)){
        const comp=[n]; seen.add(n);
        for(const i of comp) for(const l of net[i]) if(!seen.has(l.b)){seen.add(l.b);comp.push(l.b);}
        let ends=comp.filter(i=>net[i].length===1);
        if(ends.length<2) ends=comp.slice().sort((a,b)=>a-b).filter((_,j)=>j%Math.ceil(comp.length/5)===0);
        for(const a of ends) {
          const sorted=ends.filter(b=>b!==a).sort((i,j)=>steps(a,j)-steps(a,i));
          for(const b of sorted.slice(0,2)) sources.push({a,b,rate:sorted.length>1?6:11,next:time+rand()*.4});
        }
      }
      backlog=backlog.filter(c=>sources.some(s=>s.a===c.a&&s.b===c.b));
    }
    updateRoutes(); cityDirty=uiDirty=true;
  }
  function requeue(car){
    car.p=car.v=0; car.start=time; car.trips=0; car.wait=0; backlog.push(car);
  }
  function signal(n) {
    const s=nodes[n], t=(time+s.offset)%(s.ew+s.ns+1.4);
    return t<s.ew ? 1 : t<s.ew+.7 ? 0 : t<s.ew+.7+s.ns ? 2 : 0;
  }
  function updateRoutes(){
    routeTick=time+.65; routes=new Map();
    for(const s of sources) if(!routes.has(s.b)) routes.set(s.b,distances(s.b));
    blocked=sources.filter(s=>!isFinite(routes.get(s.b)[s.a])).length;
  }
  // Reverse Dijkstra with non-negative travel, queue and signal costs on each directed lane.
  function distances(dst){
    let d=Array(35).fill(Infinity), done=Array(35).fill(false); d[dst]=0;
    for(let t=0;t<35;t++){
      let n=-1, min=Infinity;
      for(let i=0;i<35;i++) if(!done[i]&&d[i]<min) {min=d[i];n=i;}
      if(n===-1) break;
      done[n]=true;
      for(const rev of net[n]){
        const l=lanes.get(arc(rev.b,n));
        if(done[l.a]) continue;
        const c=min+cost(l,dst);
        if(c<d[l.a]) d[l.a]=c;
      }
    }
    return d;
  }
  function cost(l,dest){
    const s=nodes[l.b], light=s.kind==='light' && l.b!==dest;
    let factor=1.67+l.cars.length*.22+(l.reserved?.25:0);
    if(l.cars[0] && l.cars[0].v<.13) factor+=.82 + Math.min(3,l.cars[0].wait*.24);
    if(light) {
      const delay=l.dx?s.ns:s.ew;
      factor+=delay*delay/(2*(s.ew+s.ns))+.25;
    }
    return factor;
  }
  function nextLane(n,car,prev) {
    if(!routes.has(car.b)) routes.set(car.b,distances(car.b));
    const dist=routes.get(car.b);
    let best=null, min=Infinity;
    // Only move downhill in the routing potential. Re-evaluate at the stop line after every edit.
    for(const l of net[n]){
      if(dist[l.b]>=dist[n]) continue;
      const c=cost(l,car.b)+dist[l.b]+(l.b===prev?.8:0);
      if(c<min) {min=c;best=l;}
    }
    return best;
  }
  function tail(l){return l.cars[l.cars.length-1];}
  function moveCars(dt){
    const heads=[];
    for(const l of lanes.values()){
      let front=null;
      for(const car of l.cars){
        const gap=front ? front.p-car.p-GAP : END-car.p;
        const vmax=front?Math.min(SPEED,Math.sqrt(Math.max(0,front.v**2+1.5*gap))):SPEED;
        car.v=Math.max(0,Math.min(vmax,car.v+.93*dt,gap/dt));
        car.p+=car.v*dt;
        if(!front && car.p>=END-1e-6) heads.push(l);
        car.wait=car.v<.10?car.wait+dt:0;
        front=car;
      }
    }
    heads.sort((a,b)=>b.cars[0].wait-a.cars[0].wait || a.cars[0].seq-b.cars[0].seq);
    for(const lane of heads) admit(lane);
  }
  // Parametrise paths through a node by actual arc length, including entries, exits and the island.
  const curves=new Map();
  function curve(l,o,ring){
    const ax=l.dx,ay=l.dy,bx=o?o.dx:ax,by=o?o.dy:ay;
    const key=[ax,ay,bx,by,ring,!!o].join();
    if(curves.has(key)) return curves.get(key);
    const pts=[], push=(x,y)=>{
      const p=pts[pts.length-1]; pts.push({x,y,s:p?p.s+Math.hypot(p.x-x,p.y-y):0});
    };
    function bez(x,y,u,v,w,z,r,t,count){
      for(let j=1;j<=count;j++){
        const a=j/count,b=1-a;
        push(b*b*b*x+3*b*b*a*u+3*b*a*a*w+a*a*a*r,b*b*b*y+3*b*b*a*v+3*b*a*a*z+a*a*a*t);
      }
    }
    const sx=-R*ax-OFFSET*ay,sy=-R*ay+OFFSET*ax,ex=R*bx-OFFSET*by,ey=R*by+OFFSET*bx;
    push(sx,sy);
    if(!o) {
      for(let j=1;j<=6;j++) push(sx+j*R*ax/6,sy+j*R*ay/6);
    } else if(ring) {
      const start=Math.atan2(ay,ax)+PI-.58,end=Math.atan2(by,bx)+.58;
      const sweep=(start-end+TAU*2)%TAU;
      const u=Math.cos(start),v=Math.sin(start),r=.231;
      bez(sx,sy,sx+.06*ax,sy+.06*ay,r*u-.043*v,r*v+.043*u,r*u,r*v,6);
      for(let i=1;i<=18;i++) push(r*Math.cos(start-sweep*i/18),r*Math.sin(start-sweep*i/18));
      const q=Math.cos(end),t=Math.sin(end);
      bez(q*r,t*r,r*q+.043*t,r*t-.043*q,ex-.06*bx,ey-.06*by,ex,ey,6);
    } else {
      const handle=ax===-bx && ay===-by?.22:(ax*by-ay*bx>0?.125:.231);
      bez(sx,sy,sx+ax*handle,sy+ay*handle,ex-bx*handle,ey-by*handle,ex,ey,14);
    }
    pts.total=pts[pts.length-1].s;curves.set(key,pts);return pts;
  }
  function position(pts,s){
    let j=1;
    while(j<pts.length-1 && pts[j].s<s) j++;
    const p=pts[j-1],q=pts[j],f=clamp((s-p.s)/(q.s-p.s||1),0,1);
    return {x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f,angle:Math.atan2(q.y-p.y,q.x-p.x)};
  }
  function admit(l){
    const n=l.b, s=nodes[n], car=l.cars[0], arrive=car.b===n;
    if(!arrive && s.kind==='light' && signal(n)!==(l.dx?1:2)) return;
    const o=arrive?null:nextLane(n,car,l.a);
    if(!arrive && !o) {
      if(ix===5){ l.cars.shift(); dropped++; }
      return;
    }
    if(o && (o.reserved || tail(o) && tail(o).p<R+GAP)) return;
    const pts=curve(l,o,s.kind==='ring');
    // A vehicle may not enter unless its exit has room and its path clears all active movements.
    for(const c of crossings) if(c.n===n){
      for(const p of pts) for(const q of c.pts) {
        if(q.s+.04<c.s) continue;
        if((p.x-q.x)**2+(p.y-q.y)**2<.18**2) return;
      }
    }
    l.cars.shift(); if(o) o.reserved=true;
    car.v=SPEED; car.wait=0; car.trips++;
    crossings.push({n,car,out:o,pts,s:0,v:s.kind==='ring'?.52:SPEED});
  }
  function advance(dt){
    for(let i=crossings.length-1;i>=0;i--){
      const c=crossings[i]; c.s+=c.v*dt;
      if(c.s<c.pts.total) continue;
      crossings.splice(i,1);
      if(!c.out){
        completed++; finished.push({t:time,duration:time-c.car.born});
      } else {
        c.out.reserved=false;
        c.car.p=R; c.car.v=c.v; c.out.cars.push(c.car);
      }
    }
  }
  function births(){
    for(const s of sources) if(time>=s.next){
      s.next=time+60/s.rate*(.72+.56*rand())*100/gain;
      if(backlog.length>=250){dropped++;continue;}
      backlog.push({a:s.a,b:s.b,born:time,start:time,seq:++serial,v:0,p:0,wait:0,trips:0,color:Math.floor(rand()*7)});
    }
    const tried=new Set();
    for(let i=0;i<backlog.length;i++){
      const car=backlog[i]; if(tried.has(car.a)) continue;
      tried.add(car.a);
      const l=nextLane(car.a,car,-1);
      if(!l || l.reserved || tail(l)&&tail(l).p<R+GAP) continue;
      if(crossings.some(c=>c.n===l.a)) continue;
      // Throttle launches at junctions, where through cars also need to use the same lane.
      car.p=net[car.a].length>1?R:0; car.v=.28; car.start=time; l.cars.push(car);
      backlog.splice(i--,1);
    }
  }
  function collect() {
    metricTick=time+.25;
    let stalled=0, count=crossings.length, waiting=0;
    for(const l of lanes.values()) {
      count+=l.cars.length;
      for(const c of l.cars) if(c.wait>.4) stalled++;
    }
    for(const c of backlog) if(time-c.start>1.2) waiting++;
    while(finished.length && time-finished[0].t>45) finished.shift();
    const jam=Math.round(100*(stalled+waiting)/Math.max(1,count+waiting));
    const mean=finished.length?finished.reduce((v,q)=>v+q.duration,0)/finished.length:0;
    metrics={jam,mean,use:Math.min(100,Math.round(count*GAP*100/(lanes.size||1))),count,waiting,stalled};
    if(!history.length || history[history.length-1].t<=time-.95) {
      history.push({...metrics,t:time}); if(history.length>24)history.shift();
    }
    metricsDirty=true;
  }
  function step(warm=false){
    trafficDirty=true;
    time+=DT;
    if(time>=routeTick) updateRoutes();
    advance(DT); moveCars(DT); births();
    if(time>=metricTick) collect();
    if(!warm && !won && scene.goal){
      const ok=metrics.jam<=scene.goal && !blocked && gain>=100 && finished.length>=5;
      hold=ok?hold+DT:0;
      if(hold>=12){ won=true; message('通行达标！点场景名称继续挑战',5); }
    }
  }
  function update(dt) {
    dt=clamp(dt||0,0,.25); clock+=dt;
    if(toastTime>0) {toastTime-=dt;if(toastTime<=0)uiDirty=true;}
    if(paused||veil==='scenes'||veil==='help'||veil==='reset') return;
    acc+=dt*speed;
    while(acc>=DT){ step(); acc-=DT; }
  }
  const labels=['查看','修路','十字路','环岛','信号灯','拆除'];
  function message(s,ttl=2.2){toast=s;toastTime=ttl;uiDirty=true;}
  function snapshot(){ return {edges:[...edges],nodes:nodes.map(n=>({...n})),gain}; }
  function remember(){
    if(stack.length===30)stack.shift();
    stack.push(snapshot()); hold=0; base=metrics.jam; since=time;
  }
  function change(n,m=-1){
    if(!Number.isInteger(n)||n<0||n>34)return;
    if(tool===0) {
      if(!net[n].length) {message('选择「修路」，再点起点和终点');return;}
      focus=n; veil='node'; return;
    }
    if(tool===1) {
      if(anchor==null) {anchor=n;return;}
      if(anchor===n) {anchor=null;return;}
      const a=anchor; anchor=null;
      const route=path(a,n);
      if(route.slice(1).every((b,i)=>edges.has(key(route[i],b)))){message('这两个点已有道路');return;}
      remember(); pave(a,n); rebuild();message('已连接 '+(route.length-1)+' 段道路');return;
    }
    if(tool===5) {
      if(m>=0 && edges.has(key(n,m))) {remember(); edges.delete(key(n,m));}
      else if(nodes[n].kind!=='plain') {remember();nodes[n].kind='plain';}
      else if(net[n].length) {remember(); for(const l of net[n]) edges.delete(key(n,l.b));}
      else {message('点道路中段，或点路口清除');return;}
      rebuild();message('已拆除，可撤销');return;
    }
    const kind=['','','plain','ring','light'][tool];
    if(kind==='light' && nodes[n].kind==='light') {focus=n;veil='node';return;}
    remember();
    if(tool===2 || net[n].length<2) for(const b of neighbors(n)) pave(n,b);
    nodes[n].kind=kind; rebuild();
    if(kind==='light'){focus=n;veil='node';} else message(kind==='ring'?'已设环岛 · 环内优先':'已接通相邻道路');
  }
  function setGain(v){
    uiDirty=true;
    const old=gain; gain=clamp(Math.round(v/5)*5,40,200);
    for(const s of sources) s.next=time+(s.next-time)*old/gain;
    hold=0;
  }
  function setLight(n,ew,ns){
    uiDirty=true;
    const s=nodes[n]; if(!s)return;
    s.ew=clamp(Math.round(ew),3,24); s.ns=clamp(Math.round(ns),3,24);
    routeTick=0; hold=0;
  }
  function action(name,v){
    switch(name){
      case 'scenario':load(v);break;
      case 'pause':paused=v==null?!paused:!!v;break;
      case 'speed':speed=[1,2,4].includes(v)?v:(speed===1?2:speed===2?4:1);break;
      case 'reset':load(ix);break;
      case 'tool':tool=clamp(v|0,0,5);anchor=preview=null;veil='';toastTime=0;break;
      case 'tap':change(v);break;
      case 'flow':remember();setGain(v);break;
      case 'light':if(nodes[v.n]?.kind==='light'){remember();setLight(v.n,v.ew,v.ns);} break;
      case 'undo':{
        const old=stack.pop();
        if(old){edges=new Set(old.edges);nodes=old.nodes;setGain(old.gain);rebuild(); message('已撤销上一步');}
        else message('还没有可撤销的操作');
        anchor=preview=null;break;
      }
      case 'close':veil='';anchor=preview=null;break;
    }
    uiDirty=true;
  }
  function state(){
    return {ix,title:scene.title,time,timePlayed:time-(ix===5?0:36),paused,speed,tool,gain,blocked,won,hold,
      demand:sources.map(s=>[s.a,s.b,s.rate]),queue:backlog.length,completed,dropped,created:serial,
      edges:[...edges].map(k=>[Math.floor(k/40),k%40]),nodes:nodes.map(n=>({...n})),focus,veil,anchor,
      moving:crossings.length,metrics:{...metrics},goal:scene.goal,
      vehicles:[...lanes.values()].flatMap(l=>l.cars.map(c=>({id:c.seq,a:l.a,b:l.b,p:c.p,v:c.v,wait:c.wait,dst:c.b})))};
  }
  // Drawing. The geometric map and all touch controls share the same canvas.
  const ink='#18374b', muted='#607888', cream='#fffdf4', sea='#44b8c4', gold='#ffcd55', red='#ed5443', green='#088b77';
  const colors=['#ff7049','#ffe267','#fdf9f5','#60c7ff','#ffa7b2','#ffe269','#fcfff4'];
  let W=width,H=height,D=dpr,g=canvas&&canvas.getContext('2d'),ctx=g;
  let map,ui,cache,cachedKey='',atlas,atlasScale=0,atlasW,atlasH,toolbarTaps=[];
  const none=()=>{};
  function resize(w,h,d){
    W=Math.max(1,w); H=Math.max(1,h);D=clamp(d||1,1,2);
    if(canvas){canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);}
    cityDirty=uiDirty=true; drag=null; preview=null; layout();
  }
  function layout(){
    const side=W/H>=1.18 && W>=540, wide=side&&W>=1050&&H>560;
    const sw=clamp(Math.floor(W*.318),Math.min(272,W*.43),wide?416:346);
    const panel=side?sw:W;
    const k=side?Math.min(1.22,panel/315,H/370):Math.min(1.28,W/372,Math.max(.76,H/740));
    const top=Math.min(side?30:16,Math.max(5,H*.015)),bot=Math.max(side?8:13,Math.min(28,H*.023));
    // Align HUD/map boundaries with backing pixels so the cached base can be blitted 1:1.
    const head=Math.round(((side?160:130)*k+top)*D)/D;
    const foot=Math.round(((side?164:159)*k+bot)*D)/D;
    ui={side,wide,panel,k,head,foot,top,bot,x:side?W-panel:0};
    map=view(0,side?0:head,side?W-panel:W,side?H:H-head-foot);
  }
  function view(x,y,w,h){
    const rot=w>h*1.11, scale=Math.min(w/(rot?7.05:5.08),h/(rot?5.08:7.05));
    return {x,y,w,h,rot,scale,cx:x+w/2,cy:y+h/2};
  }
  function coordinates(m,x,y) {
    return [m.cx+(m.rot?3-y:x-2)*m.scale,m.cy+(m.rot?x-2:y-3)*m.scale];
  }
  const worldXY=(m,n)=>coordinates(m,X(n),Y(n));
  function place(m){
    ctx.translate(m.cx,m.cy); if(m.rot) ctx.rotate(PI/2);
    ctx.scale(m.scale,m.scale);ctx.translate(-2,-3);
  }
  function rr(x,y,w,h,r){
    r=Math.min(r,w/2,h/2);ctx.beginPath();
    ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function box(x,y,w,h,c,r=0,stroke=null,lw=1){
    if(w<=0 || h<=0)return;
    if(!r&&!stroke){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);return;}
    rr(x,y,w,h,r);
    if(c){ctx.fillStyle=c;ctx.fill();}
    if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function dot(x,y,r,c,stroke=null,lw=1){
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(c){ctx.fillStyle=c;ctx.fill();}
    if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function poly(a,c,stroke=null,lw=1){
    ctx.beginPath();ctx.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)ctx.lineTo(a[i],a[i+1]);
    if(c){ctx.closePath();ctx.fillStyle=c;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke();}
  }
  function line(x1,y1,x2,y2,c,lw){
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.stroke();
  }
  function text(s,x,y,size,color=ink,weight=600,align='center',limit){
    ctx.fillStyle=color;
    ctx.font=withTypeface(weight+' '+size+'px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif');
    ctx.textAlign=align;ctx.textBaseline='middle';
    if(limit)ctx.fillText(String(s),x,y,limit);else ctx.fillText(String(s),x,y);
  }
  function seeded(n){return ()=> (n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296;}
  function tree(x,y,r,s){
    const t=s%3, leaf=['#3ab779','#6ebe65','#2a9f73'][t], high=['#7cd36c','#afe26e','#57c677'][t];
    dot(x+r*.36,y+r*.54,r*1.06,'rgba(39,95,80,.24)');
    dot(x,y+r*.18,r,'#287e61');dot(x,y,r,leaf);dot(x-r*.23,y-r*.23,r*.75,high);
    dot(x-r*.44,y-r*.45,r*.24,'rgba(251,255,176,.46)');
  }
  function house(x,y,w,h,i){
    const palette=[['#77c2d4','#418297','#31617a'],['#f5b476','#cf795c','#944e46'],['#ffedd5','#c7aca0','#917e80'],
      ['#91acd6','#6682ba','#475f8a'],['#fffaf1','#e1d1b6','#8da6ae'],['#f78861','#d55643','#a54242']];
    const [roof,wall,shade]=palette[i%6],rise=(i%4)*.014+.047;
    box(x+.03,y+rise+.035,w+.028,h+.027,'rgba(33,85,83,.22)',.03);
    box(x,y+rise,w,h,shade,.026);box(x,y+.026,w,h+rise-.042,wall,.018);
    for(let j=.045;j<w-.02;j+=.063) box(x+j,y+h-.01,.031,rise*.8,'#3b6278',.004);
    box(x,y,w,h,roof,.02);line(x+.021,y+.014,x+w-.021,y+.014,'#fff8e6',.014);
    if(i%3===0){
      const a=Math.floor(w/.082),b=Math.floor(h/.084);
      for(let t=0;t<a;t++)for(let u=0;u<b;u++)box(x+.023+.077*t,y+.026+.078*u,.065,.056,u%2?'#548da6':'#4e7894',.005);
    }else{
      box(x+.031,y+.031,w-.062,h-.06,wall,.012);box(x+.041,y+.044,w-.078,h-.071,roof,.011);
      if(i%2){
        box(x+.059,y+.059,w*.36,h*.42,shade,.01);box(x+.059,y+.046,w*.36,h*.42,'#ecf6ef',.01);
        dot(x+.059+w*.18,y+.046+h*.21,.031,'#75909d');dot(x+.059+w*.18,y+.046+h*.21,.02,'#526f80');
      }
      if(w>.3 && h>.25) for(let j=0;j<3;j++)box(x+w-.12,y+.06+j*.045,.065,.028,shade,.005);
    }
  }
  function lot(x,y,i,r){
    ctx.save();ctx.translate(x,y);
    if(i===4){
      box(-.224,-.26,.448,.52,'#328765',.065);box(-.21,-.253,.42,.489,'#5cb76f',.056);
      for(let k=0;k<4;k++)box(-.195,-.203+k*.112,.39,.055,'#79c773');
      box(-.17,-.2,.34,.4,null,.015,'#fffae8',.012);line(-.17,0,.17,0,'#fffae8',.013);
      dot(0,0,.07,null,'#fffae8',.012);
      for(const t of [-1,1])box(-.085,t*.16-.04,.17,.08,null,.005,'#fffae8',.011);
      tree(-.207,-.14,.063,2);tree(.2,.17,.064,1);
    }else if(i===5){
      dot(0,0,.248,'#d1dfac');dot(0,0,.198,'#fef2d7');dot(0,0,.167,'#3695a5');
      dot(0,.01,.155,'#6fe3df');dot(.009,.02,.086,'#21acba');dot(.002,.004,.079,'#fff5d2');dot(0,0,.055,'#6ce5ef');
      for(let j=0;j<6;j++){ const a=j*TAU/6;tree(.226*Math.cos(a),.226*Math.sin(a),.061,j); }
    }else if(i===8){
      // Basketball court with two backboards.
      box(-.225,-.238,.45,.481,'#af614e',.03);
      box(-.225,-.254,.45,.477,'#ef8d5a',.025);
      box(-.19,-.218,.38,.41,null,.013,'#fff6df',.012);
      line(-.19,-.012,.19,-.012,'#fff6df',.012);dot(0,-.012,.054,null,'#fff6df',.011);
      for(let s of [-1,1]){
        const a=-.012+s*.153;
        box(-.065,a-.048,.13,.095,'#55acc6',.004,'#fff6df',.012);
        dot(0,a-s*.049,.058,null,'#fff6df',.01);line(-.041,a+s*.022,.041,a+s*.022,ink,.013);
        dot(0,a,.018,null,cream,.009);
      }
    }else if(i===9){
      // Market hall with warm striped awnings.
      box(-.224,-.236,.447,.46,'#e6c89a',.045);house(-.208,-.192,.41,.236,4);
      for(let z=0;z<7;z++)box(-.206+z*.059,.046,.059,.091,z%2?'#fff5de':'#ff6c51',.01);
      box(-.092,-.13,.182,.08,'#539caa',.023);
      tree(-.163,.15,.058,1);tree(.173,.15,.056,2);
    }else if(i===10){
      box(-.23,-.24,.46,.48,'#668187',.04);
      for(let j=0;j<4;j++)for(let s of [-1,1]){
        const a=j*.112-.175;line(a-.05,.06*s,a-.05,.222*s,'#efecd8',.011);
        if((j+s+4)%3!==0){
          box(a-.034,s*.14-.067,.078,.134,colors[(j+s+3)%7],.014);
          box(a-.024,s*.14-.034,.058,.068,ink,.007);
        }
      }
      tree(.151,.156,.078,2);
    }else if(i===11){
      // Container terminal.
      box(-.236,-.244,.472,.469,'#baa992',.03);
      for(let z=0;z<3;z++)for(let j=0;j<2;j++){
        const u=-.204+j*.216,v=-.22+z*.144;
        box(u+.007,v+.015,.196,.122,'#776e69',.012);box(u,v,.196,.116,['#e35b48','#efe3b1','#4784aa','#60ceb4','#f7bc59','#ff8346'][z*2+j],.01);
        for(let q=0;q<4;q++)line(u+.032+q*.043,v+.02,u+.032+q*.043,v+.092,'rgba(31,57,61,.24)',.009);
      }
    }else if(i===12){
      house(-.2,-.209,.408,.346,3);
      dot(0,-.035,.155,'#407b99','#fffbdf',.018);
      line(-.053,-.105,-.053,.034,cream,.026);line(.053,-.105,.053,.034,cream,.026);line(-.053,-.035,.053,-.035,cream,.024);
      tree(.177,.174,.071,0);
    }else if(i===13){
      dot(0,.032,.215,'#577b93');
      dot(0,0,.219,'#e4edf3');dot(0,0,.17,'#2d6e89');dot(-.018,-.016,.152,'#4cbad7');
      dot(-.052,-.065,.086,'#99e1ec');dot(-.075,-.082,.043,'#defbff');
      line(.065,-.212,-.078,.2,'#fef2d7',.023);
      tree(.16,.145,.067,2);
    }else if(i===14){
      box(-.236,-.237,.472,.475,'#df8257',.149);box(-.208,-.21,.416,.42,'#ffc987',.125);
      box(-.162,-.185,.324,.37,'#50a464',.03);box(-.14,-.166,.28,.332,null,.023,cream,.014);
      line(-.14,0,.14,0,cream,.013);dot(0,0,.055,null,cream,.012);
      for(const s of [-1,1]) for(let q=0;q<6;q++) dot(.185*s,q*.052-.132,.019,q%2?cream:red);
    }else if(i===6 || i===7){
      line(-.23,-.23,.23,.23,'#f4e8be',.054);line(-.17,.24,.205,-.235,'#f4e8be',.046);
      for(let j=0;j<7;j++)tree((r()-.5)*.4,(r()-.5)*.4,.052+r()*.056,j);
    }else{
      box(-.235,-.24,.47,.47,'#91bc9b',.054);box(-.235,-.256,.47,.47,'#d4dfbf',.054);
      if(i===0 || i===3) {
        house(-.196,-.212,.37,.322,Math.floor(r()*6));tree(-.154,.14,.074,1);tree(.16,.122,.06,0);
      } else if(i===1){
        house(-.21,-.205,.202,.31,Math.floor(r()*6));house(.02,-.203,.174,.223,Math.floor(r()*6));
        tree(.137,.133,.087,2);
      }else{
        house(-.212,-.213,.4,.2,Math.floor(r()*6));house(-.19,.046,.283,.135,Math.floor(r()*6));tree(.159,.134,.072,0);
      }
    }
    ctx.restore();
  }
  function boat(x,y,a){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    line(-.11,.064,-.29,.09,'#95e7df',.015);line(-.11,-.064,-.3,-.08,'#95e7df',.015);
    poly([-.13,-.06,.062,-.06,.15,0,.062,.066,-.13,.066],'#236f8e');
    poly([-.13,-.078,.062,-.078,.15,-.018,.062,.048,-.13,.048],'#fff6d9');
    box(-.083,-.059,.129,.085,'#3c7290',.022);box(-.068,-.059,.086,.067,'#f18654',.01);
    ctx.restore();
  }
  function drawCity(m){
    const r=seeded(2381+ix);
    const ocean=ctx.createLinearGradient(-4,-1,7,7);ocean.addColorStop(0,'#6dd2c4');ocean.addColorStop(1,'#2aa6bf');
    box(-16,-16,36,36,ocean);
    for(let i=0;i<550;i++){
      const x=r()*16-6,y=r()*16-5;
      line(x,y,x+.036+r()*.22,y,i%3?'rgba(154,248,241,.44)':'rgba(31,147,170,.47)',.016);
    }
    const coast=[-.38,.77,-.14,.54,.67,.54,.9,.24,.9,-.04,1.28,-.37,2.81,-.37,3.14,-.07,3.14,.37,3.46,.63,4.04,.63,4.36,.93,4.36,3.39,4.13,3.63,3.68,3.63,3.46,3.83,3.46,5.15,3.2,5.46,2.81,5.46,2.56,5.8,2.56,6,2.25,6.33,.93,6.33,.66,6.04,.66,5.63,.36,5.37,-.25,5.37,-.4,5.21,-.4,3.12,-.26,2.88,-.26,2.15,-.4,2.05];
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.save();ctx.translate(.035,.103);poly(coast,'#188ca0','#188ca0',.22);ctx.restore();
    poly(coast,'#fbebbf','#b6eee0',.226);poly(coast,'#ffebbd','#ffebbd',.144);
    poly(coast,'#a1d792','#73be8b',.048);
    for(let j=0;j<35;j++){
      if(!net[j].length) continue;
      box(X(j)-.286,Y(j)-.284,.572,.568,'#a1d792',.21);
    }
    function terra(x,y){
      let inside=false;
      for(let i=0,j=coast.length-2;i<coast.length;j=i,i+=2){
        const ax=coast[i],ay=coast[i+1],bx=coast[j],by=coast[j+1];
        if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
      } return inside;
    }
    for(let i=0;i<235;i++){const px=r()*5-.5,py=r()*7-.5,rr0=.008+r()*.018;
      if(terra(px,py))dot(px,py,rr0,i%2?'#95cc85':'#bfe9a1');}
    for(let j=0;j<6;j++) for(let i=0;i<4;i++){
      if((j===0&&(i===0||i===3))||(j>=4&&i===3)||(j===5&&(i===0||i===2)))continue;
      const marks=[
        {4:4,5:8,7:9,10:12,14:10,15:11,17:5},
        {4:9,7:10,8:8,14:13,16:11},
        {1:9,5:10,7:12,8:4,11:9,18:5},
        {5:9,7:10,10:13,13:14,16:8,17:10,18:14},
        {5:13,6:9,10:5,11:12,12:4,17:10},
        {4:4,7:8,9:12,15:9,18:11}
      ];
      const t=marks[ix][j*4+i]??[0,1,2,3,6,1,7][Math.floor(r()*7)];
      lot(i+.5,j+.5,t,r);
    }
    if(ix===1){
      line(2,-.65,2,6.9,'#fff0c5',.72);
      line(2,-.7,2,6.9,'#268fa6',.62);
      line(2,-.75,2,6.9,'#4cc1c9',.56);
      for(let j=0;j<36;j++) {
        const z=1.79+r()*.3,t=r()*7-.5;
        line(z,t,z+.068,t,'#aae8df',.014);
      }
      if(!net[22].length)boat(2,4,-1.47);
    }
    for(let j=0;j<35;j++){
      const x=X(j),y=Y(j);
      if(ix===1 && x===2)continue;
      if(!net[j].length && ((y>0&&y<4)||(y===4&&x<4)||(y===5&&x<4))) {
        if(r()>.55) lot(x,y,Math.floor(r()*4),r);
        else for(let k=0;k<5;k++) tree(x+(r()-.5)*.41,y+(r()-.5)*.35,.065+r()*.064,k);
      }
    }
    for(const [x,y] of [[.06,.85],[.44,.8],[.92,.17],[1.42,-.07],[2.64,-.05],[3.78,.84],[4.09,1.31],[3.91,2.56],[.06,2.53],[.02,3.51],[.42,4.24],[.53,4.64],[.94,5.85],[1.45,6.05],[2.48,5.53],[3.11,5.04],[3.24,4.04]]){
      for(let k=0;k<3;k++)tree(x+(r()-.5)*.29,y+(r()-.5)*.18,.056+r()*.049,k+1);
    }
    if(!net[24].length){
      for(let j=0;j<2;j++){
        box(3.38,4.053+j*.58,.68,.107,'#795d58',.02);
        for(let t=0;t<10;t++)box(3.39+t*.066,4.02+j*.58,.058,.095,'#f9bf77',.01);
      }
      boat(3.82,4.32,-.08);boat(3.78,4.89,-.21);
    }
    if(!net[0].length)boat(.33,.085,-.27);
    if(!net[34].length)boat(3.56,5.83,-1.19);
    drawRoads();
  }
  function drawRoads(){
    const asphalt='#34485b';
    for(const [stroke,width,shift] of [['#53847d',.553,.036],['#ffefcd',.531,0],['#21394b',.445,0],[asphalt,.404,0]]){
      for(const l of lanes.values()) if(l.a<l.b)
        line(X(l.a),Y(l.a)+shift,X(l.b),Y(l.b)+shift,stroke,width);
      for(let n=0;n<35;n++)if(net[n].length&&nodes[n].kind==='ring')
        dot(X(n),Y(n)+shift,width/2+.105,stroke);
    }
    for(const l of lanes.values()) if(l.a<l.b) {
      ctx.save();ctx.translate(X(l.a),Y(l.a));if(l.dy)ctx.rotate(PI/2);
      for(const s of [-1,1]){
        line(.241,.185*s,.759,.185*s,'#9ab2b8',.011);
        for(const a of [.31,.46,.61])line(a,-.004,a+.075,-.004,'#fff3bf',.021);
      }
      ctx.restore();
    }
    for(let n=0;n<35;n++){
      if(!net[n].length) continue;
      ctx.save();ctx.translate(X(n),Y(n));
      if(nodes[n].kind==='ring'){
        dot(0,0,.148,'#f5ddae','#183b49',.019);dot(0,0,.119,'#57c67d');
        tree(.003,-.019,.082,1);
        for(let j=0;j<4;j++){
          ctx.rotate(PI/2);
          poly([.207,-.04,.238,-.092,.269,-.04],null,'#fff8de',.019);
        }
      } else if(net[n].length>=3||nodes[n].kind==='light'){
        for(const l of net[n]){
          ctx.save();ctx.rotate(Math.atan2(l.dy,l.dx));
          for(let i=-3;i<=3;i++) box(.223,i*.052-.014,.064,.028,'#eeeeda');
          line(.307,-.178,.307,-.021,'#fffbd8',.019);ctx.restore();
        }
      } else if(net[n].length===1){
        const l=net[n][0];ctx.rotate(Math.atan2(l.dy,l.dx));
        for(const a of [-.109,-.025])poly([a-.023,-.08,a+.036,0,a-.023,.08],null,'#ffcc54',.031);
      } else if(net[n][0].dx===-net[n][1].dx){
        if(net[n][0].dy)ctx.rotate(PI/2);
        for(let k=-1;k<2;k++)line(k*.155-.039,0,k*.155+.039,0,'#fff3bf',.021);
      }
      ctx.restore();
    }
  }
  function lamp(n) {
    ctx.save();ctx.translate(X(n),Y(n));
    const v=signal(n);
    for(const l of net[n]){
      const c=v===(l.dx?1:2)?'#45ff9b':'#ff5747';
      ctx.save();ctx.rotate(Math.atan2(l.dy,l.dx));
      box(.192,-.311,.141,.127,ink,.045,'#fef8df',.013);
      dot(.262,-.247,.046,c);dot(.246,-.263,.013,'rgba(255,255,255,.73)');
      ctx.restore();
    }
    ctx.restore();
  }
  function carArt(x,y,a,c) {
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    box(-.094,-.049,.199,.125,'rgba(12,23,40,.64)',.039);
    box(-.099,-.057,.193,.114,colors[c.color],.034,'#11283e',.009);
    box(-.069,-.045,.13,.089,'#234862',.019);
    box(-.042,-.042,.076,.084,colors[c.color],.012);
    box(-.02,-.04,.046,.009,'rgba(255,255,255,.6)',.004);
    box(.037,-.036,.01,.067,'#6194ab',.005);
    for(const d of [-1,1]){
      dot(.08,.032*d,.012,'#fffbd8');
      dot(-.088,.035*d,c.wait>.18?.017:.011,c.wait>.18?'#ff1c21':'#af3a32');
    }
    ctx.restore();
  }
  // The same vector artwork supplies 7 paints × brake on/off for moving vehicles.
  // This replaces repeated paths every tick while retaining subpixel positions and turns.
  function carsFor(scale){
    if(!cache)return;
    const s=Math.max(192,Math.ceil(scale*D*1.6));
    if(s===atlasScale&&atlas)return;
    if(!atlas)atlas=document.createElement('canvas');
    atlasScale=s;atlasW=Math.ceil(s*.132)*2;atlasH=Math.ceil(s*.093)*2;
    atlas.width=colors.length*atlasW;atlas.height=2*atlasH;
    ctx=atlas.getContext('2d');ctx.save();ctx.scale(s,s);
    for(let color=0;color<colors.length;color++)for(let brake=0;brake<2;brake++)
      carArt((color+.5)*atlasW/s,(brake+.5)*atlasH/s,0,{color,wait:brake});
    ctx.restore();ctx=g;
  }
  function carBody(x,y,a,c){
    if(!atlas)return carArt(x,y,a,c);
    const w=atlasW/atlasScale,h=atlasH/atlasScale;
    ctx.save();ctx.translate(x,y);if(a)ctx.rotate(a);
    ctx.drawImage(atlas,c.color*atlasW,c.wait>.18?atlasH:0,atlasW,atlasH,-w/2,-h/2,w,h);
    ctx.restore();
  }
  function drawTraffic(){
    for(let n=0;n<35;n++)if(net[n].length && nodes[n].kind==='light')lamp(n);
    for(const l of lanes.values()){
      const x=X(l.a)-l.dy*OFFSET,y=Y(l.a)+l.dx*OFFSET;
      if(l.cars.some(c=>c.wait>.4)){
        const t=tail(l).p-.07;
        line(x+l.dx*t,y+l.dy*t,x+l.dx*.76,y+l.dy*.76,'rgba(255,79,54,.67)',.193);
        line(x+l.dx*t-l.dy*.085,y+l.dy*t+l.dx*.085,x+l.dx*.77-l.dy*.085,y+l.dy*.77+l.dx*.085,'#ff583f',.035);
      }
      for(const c of l.cars)carBody(x+l.dx*c.p,y+l.dy*c.p,Math.atan2(l.dy,l.dx),c);
    }
    for(const c of crossings){
      const p=position(c.pts,c.s);carBody(X(c.n)+p.x,Y(c.n)+p.y,p.angle,c.car);
    }
  }
  function grid(m){
    const s=m.scale;
    if(tool>0) {
      if(tool===1)box(m.x,m.y,m.w,m.h,'rgba(17,50,73,.12)');
      if(tool===1 && anchor!=null && preview!=null){
        const pathPts=path(anchor,preview).flatMap(n=>worldXY(m,n));
        poly(pathPts,null,'rgba(28,68,82,.62)',.29*s);
        poly(pathPts,null,gold,.193*s);
      }
      for(let n=0;n<35;n++){
        const [x,y]=worldXY(m,n),selected=n===anchor||n===preview;
        if(tool===5&&!net[n].length)continue;
        const c=selected?gold:tool===5?'#ff7560':'#fffdf3';
        dot(x,y,clamp(s*.105,5,12)*(selected?1.35:1),c,ink,1.6);
        if(tool!==5) line(x-s*.038,y,x+s*.038,y,ink,1.7);
        if(tool!==5&&tool!==3) line(x,y-s*.038,x,y+s*.038,ink,1.7);
        if(tool===3)dot(x,y,s*.044,null,ink,1.5);
      }
    } else {
      const queues={};
      for(const car of backlog)if(time-car.start>1.2) queues[car.a]=(queues[car.a]||0)+1;
      for(const [k,v] of Object.entries(queues)){
        const [x,y]=worldXY(m,+k),b=clamp(s*.22,15,24),t=Math.max(m.y+b*.6,y-s*.298);
        box(x-b*.95,t-b*.57,b*1.9,b*1.14,red,b*.38,cream,1.5);
        text('+'+v,x,t,b*.75,cream,800,'center',b*1.72);
      }
    }
  }
  function drawMap(m,only){
    const frame=window.frame;
    if(frame.x>0&&m.x===0) m={...m,x:-frame.x,w:m.w+frame.x+frame.r};
    const k=[m.x,m.y,m.w,m.h,D].join();
    ctx.save();
    if(!cache && typeof document!=='undefined'&&document.createElement) cache=document.createElement('canvas');
    if(cache) {
      if(k!==cachedKey||cityDirty){
        cache.width=Math.ceil(m.w*D);cache.height=Math.ceil(m.h*D);
        ctx=cache.getContext('2d');ctx.save();ctx.scale(D,D);ctx.translate(-m.x,-m.y);place(m);
        drawCity(m);ctx.restore();ctx=g;cachedKey=k;cityDirty=false;
      }
      ctx.drawImage(cache,m.x,m.y,cache.width/D,cache.height/D);
    } else {
      ctx.save();place(m);drawCity(m);ctx.restore();
    }
    carsFor(m.scale);
    ctx.save();place(m);drawTraffic();ctx.restore();
    if(!only)grid(m);
    ctx.restore();
  }
  // HUD in CSS-pixel coordinates. Tap regions are registered by the same layout that paints them.
  function tap(name,x,y,w,h,run,slide=false){taps.push({name,x,y,w,h,run,slide});}
  function chip(x,y,w,h,c,r){
    box(x,y+2,w,h,'#c1c9b9',r);box(x,y,w,h,c,r);
  }
  function icon(type,x,y,r,c=ink){
    ctx.save();ctx.translate(x,y);ctx.scale(r/16,r/16);
    ctx.lineJoin=ctx.lineCap='round';
    const p=(a,l=2.2,t=c)=>poly(a,null,t,l);
    if(type===0){
      dot(-2.5,-2.5,8,'#abe2e9',c,2.6);p([3,3,11,11],4);
      p([-6,-4,-4,-6,-2,-6],1.8,'#fff');
    } else if(type===1){
      poly([-12,11,-6,-11,6,-11,12,11],c);
      p([0,-7,0,-3],2,cream);p([0,2,0,8],2,cream);
      p([-9,10,-4,-10],1,'#a8c3c4');p([9,10,4,-10],1,'#a8c3c4');
    } else if(type===2){
      box(-13,-5,26,10,c,1);box(-5,-13,10,26,c,1);
      for(let z=0;z<4;z++){ctx.rotate(PI/2);p([0,7,0,11],1.6,cream);}
    } else if(type===3){
      dot(0,0,10.5,c);dot(0,0,4.4,'#80d58b');
      for(let z=0;z<4;z++){ctx.rotate(PI/2);box(-3,8,6,5,c,1);p([-7,-2,-5,-.5,-8,1],1.4,cream);}
    } else if(type===4){
      box(-7.5,-13,15,26,c,5);dot(0,-7,3,'#ff634f');dot(0,0,3,gold);dot(0,7,3,'#62e197');
    } else if(type===5){
      ctx.rotate(-.72);box(-7,-12,14,24,'#ff896d',2,c,2.2);box(-6,1,12,10,cream,1);
      p([-6,1,6,1]);ctx.restore();return;
    } else if(type==='help'){
      dot(0,0,11,null,c,2);text('?',0,-.15,17,c,800);
    } else if(type==='down')p([-6,-3,0,3,6,-3],2.7);
    else if(type==='cross'){p([-6,-6,6,6],2.6);p([-6,6,6,-6],2.6);}
    else if(type==='ok'){p([-8,0,-3,5,8,-6],3.3);}
    else if(type==='reset'||type==='undo'){
      ctx.beginPath();ctx.arc(0,1,8.3,-PI*.79,PI*.83,type==='undo');ctx.lineWidth=2.5;ctx.strokeStyle=c;ctx.stroke();
      p([-8,-10,-8,-3,-1,-3],2.7);
    } else if(type==='play')poly([-6,-9,10,0,-6,9],c);
    else if(type==='pause'){box(-7,-8,5,16,c,1);box(2,-8,5,16,c,1);}
    else if(type==='flow'){
      p([-10,-5,10,-5]);p([-10,5,10,5]);dot(-4,-5,3,gold,c,2.2);dot(4,5,3,gold,c,2.2);
    } else if(type==='logo'){
      box(-14,-14,28,28,ink,8);
      box(-10,-10,20,20,gold,5);
      box(-8,-8,9,16,ink,3);dot(-3.5,-4.5,2.2,'#ff715b');dot(-3.5,1,2.2,'#90e6b1');
      box(4,-7,2.5,5,ink,1);box(4,2,2.5,5,ink,1);
    }
    ctx.restore();
  }
  function spark(field,x,y,w,h,c){
    if(history.length<2)return;
    const high=Math.max(8,...history.map(d=>d[field]));
    const pts=history.flatMap((d,i)=>[x+w*i/(history.length-1),y+h-h*d[field]/high]);
    poly(pts.concat([x+w,y+h,x,y+h]),c+'24');poly(pts,null,c,1.6);
  }
  function instruction(){
    if(toastTime>0)return toast;
    if(blocked)return '有 '+blocked+' 条出行路线断开，修路重新连接';
    if(tool===0)return ix===5?'点道路查看，选工具改造路网':scene.hint.replace('东西向',map.rot?'纵向':'横向').replace('南北',map.rot?'横向':'纵向').replace('东西两岸',map.rot?'上下两岸':'左右两岸');
    if(tool===1)return anchor==null?'点起终点或拖动修路，交叉处自动连接':'再点终点修路，点起点取消';
    if(tool===2)return '点格点建十字路口，自动接通邻格';
    if(tool===3)return '点格点建环岛，环内车辆优先';
    if(tool===4)return '点格点加信号灯，可调两个方向的绿灯';
    return '点路段拆路，点路口移除设施或支路';
  }
  function header(){
    const {head,panel:w,x,k,top,side}=ui;
    const arena=window.frame;
    box(x-arena.x,0,w+arena.x+arena.r,head,cream);
    const cy=top+18*k, margin=13*k;
    icon('logo',x+29*k,cy,19*k);
    text('AI 交通实验室',x+51*k,cy,side?21*k:19*k,ink,900,'left',side?w-106*k:w-236*k);
    const hx=x+w-24*k;
    icon('help',hx,cy,17*k);tap('help',hx-19*k,cy-20*k,38*k,40*k,()=>veil='help');
    const ww=side?w-2*margin:134*k, xx=side?x+margin:x+w-ww-44*k, sy=side?cy+38*k:cy;
    chip(xx,sy-15*k,ww,30*k,ink,10*k);
    text(ix===5?'自由建造':'0'+(ix+1)+'  '+scene.title,xx+ww*.45,sy,13.5*k,cream,800,'center',ww-29*k);
    icon('down',xx+ww-16*k,sy,12*k,gold);
    tap('scenes',xx,sy-19*k,ww,38*k,()=>veil='scenes');
    const y=head-80*k;
    const items=[['平均通行',metrics.mean?metrics.mean.toFixed(1)+'s':'—','mean','#3983af'],
      ['道路利用率',metrics.use+'%','use',green],['拥堵程度',metrics.jam+'%','jam',metrics.jam>25?red:green]];
    const dw=(w-2*margin)/3;
    for(let i=0;i<3;i++){
      const [s,v,f,c]=items[i],l=x+margin+i*dw+5*k;
      if(i)line(l-10*k,y+4*k,l-10*k,y+40*k,'#d8dfcf',1);
      text(s,l,y+8*k,12.2*k,muted,650,'left');
      text(v,l,y+30*k,22*k,i===2?c:ink,850,'left',dw*.62);
      spark(f,l+dw*.62,y+23*k,dw*.22,14*k,c);
    }
    const a=head-30*k;
    box(x-arena.x,a,w+arena.x+arena.r,30*k,won?'#087f70':ink);
    const goal=won?'通行达标 · 选择下一关':ix===5?'自由建造 · 路网连通后自动发车':gain<100?'恢复至 100% 车流可继续挑战':
      blocked?'修复断开的出行路线':'拥堵 ≤ '+scene.goal+'%  持续 12 秒';
    text(goal,x+15*k,a+15*k,12.5*k,cream,700,'left',w-114*k);
    if(scene.goal&&!won&&gain>=100&&!blocked){
      const v=w*.26,tx=x+w-v-17*k;
      box(tx,a+12*k,v,6*k,'#476375',3*k);
      box(tx,a+12*k,v*hold/12,6*k,gold,3*k);
    } else text(won?'已完成':metrics.count+' 辆在途',x+w-14*k,a+15*k,12*k,gold,700,'right');
    tap('goal',x,a,w,30*k,()=>veil=won?'scenes':'help');
  }
  function dock(){
    const {panel:w,x,k,foot,side,head}=ui;
    const y=H-foot,margin=11*k;
    box(x-window.frame.x,y,w+window.frame.x+window.frame.r,foot+window.frame.b,cream);
    if(side){
      const h=y-head;
      box(x,head,w,h,cream);
      if(h>104*k){
        const l=x+17*k;
        text('实时路况',l,head+25*k,16*k,ink,800,'left');
        const change=metrics.jam-base;
        if(base!=null)text((change>0?'+':'')+change+' 个百分点',x+w-17*k,head+25*k,13*k,change>0?red:green,750,'right');
        spark('jam',l,head+44*k,w-34*k,h-83*k,red);
        text('在途 '+metrics.count+'   排队 '+(metrics.stalled+metrics.waiting)+'   已到达 '+completed,l,y-21*k,13*k,muted,650,'left',w-30*k);
      }else if(h>32*k)text('在途 '+metrics.count+'    排队 '+(metrics.stalled+metrics.waiting)+'    已到达 '+completed,x+w/2,(y+head)/2,13*k,muted);
      line(x,0,x,H,'#294b5c',2);
    }
    const hintY=y+19*k;
    text(instruction(),x+16*k,hintY,12.5*k,blocked?red:ink,650,'left',w-86*k);
    const undoX=x+w-39*k;
    const uc=stack.length?green:muted;
    poly([undoX-7*k,hintY-4*k,undoX-12*k,hintY,undoX-7*k,hintY+4*k],null,uc,2*k);
    poly([undoX-12*k,hintY,undoX-3*k,hintY,undoX+1*k,hintY+5*k],null,uc,2*k);
    text('撤销',undoX+17*k,hintY,12.5*k,uc,700);
    tap('undo',undoX-21*k,y,60*k,37*k,()=>action('undo'));
    const dw=(w-margin*2)/6;
    for(let j=0;j<6;j++){
      const bx=x+margin+j*dw,cy=y+67*k, active=j===tool;
      if(active)chip(bx+1,cy-28*k,dw-2,56*k,j===5?'#ffad92':gold,12*k);
      icon(j,bx+dw/2,cy-8*k,16*k);
      text(labels[j],bx+dw/2,cy+14*k,12.4*k,ink,active?800:650,'center',dw-4);
      tap('tool'+j,bx,cy-30*k,dw,60*k,()=>action('tool',j));
    }
    const by=y+128*k,fx=x+margin, fw=w-margin*2;
    const a=.232*fw,b=.168*fw,c=.224*fw;
    chip(fx,by-20*k,a-4*k,40*k,ink,11*k);
    icon(paused?'play':'pause',fx+a*.23,by,12.5*k,cream);
    text(paused?'继续':'暂停',fx+a*.63,by,13*k,cream,800);
    tap('pause',fx,by-23*k,a,46*k,()=>action('pause'));
    chip(fx+a,by-20*k,b-4*k,40*k,'#e5ece4',11*k);
    text(speed+'×',fx+a+b*.45,by,17*k,ink,800);
    tap('speed',fx+a,by-23*k,b,46*k,()=>action('speed'));
    chip(fx+a+b,by-20*k,c-4*k,40*k,'#e5ece4',11*k);
    icon('reset',fx+a+b+c*.22,by,13*k);
    text('重置',fx+a+b+c*.64,by,13*k,ink,750);
    tap('reset',fx+a+b,by-23*k,c,46*k,()=>veil='reset');
    const p=fx+a+b+c, v=fw-a-b-c;
    chip(p,by-20*k,v,40*k,gold,11*k);
    icon('flow',p+.16*v,by,13*k);
    text('车流 '+gain+'%',p+.6*v,by,13.5*k,ink,800,'center',v*.72);
    tap('flow',p,by-23*k,v,46*k,()=>veil='flow');
  }
  function modal(){
    const ew=map.rot?'纵向':'横向',ns=map.rot?'横向':'纵向';
    const name=veil, node=nodes[focus], light=name==='node'&&node?.kind==='light';
    const title={help:'交通实验室指南',scenes:'选择场景',node:light?'信号灯配时':node?.kind==='ring'?'环岛管理':'路口管理',reset:'重置当前场景？',flow:'车流与配时'}[name];
    const tall={help:370,scenes:404,node:light?316:202,reset:170,flow:332}[name];
    const k=Math.min(W/365,H/(tall+25),1.26),w=335*k,h=tall*k;
    const x=(W-w)/2,y=(H-h)/2;
    taps=[];box(-window.frame.x,-window.frame.y,window.frame.w,window.frame.h,'rgba(12,36,54,.48)');
    tap('backdrop',0,0,W,H,()=>veil='');tap('dialog',x,y,w,h,none);
    box(x,y+5*k,w,h,'#35717a',20*k);box(x,y,w,h,cream,20*k);
    const px=t=>x+t*k,py=t=>y+t*k;
    text(title,px(20),py(29),20*k,ink,850,'left');
    icon('cross',px(307),py(28),16*k);
    tap('close',px(284),py(6),46*k,43*k,()=>veil='');
    function button(id,copy,l,t,d,c,fn){
      chip(px(l),py(t),d*k,40*k,c,11*k);
      text(copy,px(l+d/2),py(t+20),14*k,c===ink?cream:ink,750);
      tap(id,px(l),py(t),d*k,42*k,fn);
    }
    function note(copy,y,c=muted){
      text(copy,px(20),py(y),13*k,c,600,'left',294*k);
    }
    function slider(id,caption,value,min,max,t,fx,suffix){
      text(caption,px(20),py(t),14*k,ink,750,'left');
      text(value+suffix,px(315),py(t),16*k,green,800,'right');
      const barY=py(t+24),left=px(29),width=277*k,p=(value-min)/(max-min);
      box(left,barY-3*k,width,6*k,'#d1dfd3',3*k);
      box(left,barY-3*k,width*p,6*k,green,3*k);dot(left+p*width,barY,10*k,gold,ink,2*k);
      tap(id,px(13),barY-17*k,310*k,36*k,x=>fx(min+(max-min)*clamp((x-left)/width,0,1)),true);
    }
    if(name==='scenes'){
      note('切换场景会重新开始，当前改造不会保留。',57);
      scenes.forEach((s,i)=>{
        const t=76+i*52, c=i===ix?gold:'#e5eee6';
        chip(px(17),py(t),301*k,45*k,c,10*k);
        text(i===5?'∞':'0'+(i+1),px(41),py(t+22),16*k,i===ix?ink:green,850);
        text(s.title,px(64),py(t+22),15*k,ink,800,'left');
        text(i===ix?'当前':s.goal?'≤ '+s.goal+'%':'沙盒',px(300),py(t+22),13*k,ink,700,'right');
        tap('scene'+i,px(17),py(t),301*k,46*k,()=>{if(i===ix)veil='';else load(i);});
      });
    } else if(name==='reset'){
      note('恢复初始路网、车流与计时，无法撤销。',76);
      button('cancel','取消',18,107,139,'#e5eee6',()=>veil='');
      button('confirm','确认重置',171,107,145,gold,()=>load(ix));
    } else if(name==='help'){
      for(const [i,s] of [
        '修路可拖动或点两处，转弯自动接通。',
        '用十字路、环岛或信号灯点格点改造。',
        '红色车道在排队，入口的 + 数字为等候车辆。',
        '点「查看」再点信号灯，拖动调整绿灯。',
        '平均通行取近 45 秒到达车辆，含入口等待。',
        '道路利用率按在途车辆占双向容量估算。',
        '拥堵程度为慢停及入口积压车辆占比。',
        '挑战需车流 ≥100%，连续 12 秒满足目标。',
        '空格暂停，1–6 切换工具，Z 撤销。'
      ].entries())note(s,65+i*27,i<4?ink:muted);
      button('ok','明白了',18,311,299,gold,()=>veil='');
    } else if(name==='flow'){
      slider('gain','发车流量',gain,40,200,67,setGain,'%');
      const lights=nodes.filter((n,i)=>n.kind==='light'&&net[i].length);
      if(lights.length){
        const q=lights[0], edit=(axis,v)=>lights.forEach(s=>setLight(nodes.indexOf(s),axis==='ew'?v:s.ew,axis==='ns'?v:s.ns));
        slider('ew','全部信号灯 · '+ew+'绿灯',q.ew,3,24,128,v=>edit('ew',v),' 秒');
        slider('ns','全部信号灯 · '+ns+'绿灯',q.ns,3,24,189,v=>edit('ns',v),' 秒');
        note('滑动后统一该方向配时，选中单灯可单独改。',247);
      }else{
        note('当前没有信号灯。',145,ink);note('选择「信号灯」点格点放置并设置配时。',175);
      }
      button('ok','完成',18,272,299,gold,()=>veil='');
    } else if(name==='node'){
      const n=focus;
      if(light){
        slider('ew',ew+'绿灯',node.ew,3,24,68,v=>setLight(n,v,node.ns),' 秒');
        slider('ns',ns+'绿灯',node.ns,3,24,132,v=>setLight(n,node.ew,v),' 秒');
        const v=signal(n);note('当前'+(v===1?ew+'放行':v===2?ns+'放行':'路口清空')+' · 相位切换保留 0.7 秒全红',192);
      }else note('此处有 '+net[n].length+' 条连接道路，可切换路口类型。',69);
      const t=light?212:94;
      ['普通路口','环岛','信号灯'].forEach((s,i)=>{
        const kind=['plain','ring','light'][i];
        button('kind'+i,s,18+i*102,t,94,node.kind===kind?gold:'#e3ede6',()=>{
          if(node.kind!==kind){remember();node.kind=kind;cityDirty=true;routeTick=0;}
        });
      });
      button('ok','完成',18,t+49,299,ink,()=>veil='');
    }
  }
  function draw(only=false){
    // The host may composite its own graphics after draw(true); always restore that view in full.
    if(!g || (!only&&!uiDirty&&!metricsDirty&&!trafficDirty&&!cityDirty))return;
    ctx=g;ctx.save();ctx.setTransform(D,0,0,D,window.frame.x*D,window.frame.y*D);ctx.lineCap=ctx.lineJoin='round';
    if(!only&&window.frame.y>0&&(uiDirty||cityDirty||veil)){
     const pad=window.frame;
     box(-pad.x,-pad.y,pad.w,pad.y+1,'#153b50');
     for(let i=0;i<37;i++){const k=((i*391)%193)/193*pad.w-pad.x, yy=-pad.y*((i*211)%101)/104;
       line(k,yy,k+4+i%13,yy,'rgba(159,226,230,.19)',1.4)}
    }
    if(only)drawMap(view(0,0,W,H),true);
    else {
      const full=uiDirty||cityDirty||!!veil;
      if(full||trafficDirty)drawMap(map,false);
      // Retain the static HUD on the main canvas. Its metrics have a separate refresh clock.
      if(full||metricsDirty){
        taps=[];header();
        if(full||ui.side){
          const cut=taps.length;dock();toolbarTaps=taps.slice(cut);
        }else taps.push(...toolbarTaps);
        if(veil)modal();
      }
      uiDirty=metricsDirty=trafficDirty=false;
    }
    if(only)uiDirty=true;
    ctx.restore();
  }
  function snap(m,x,y) {
    const sx=(x-m.cx)/m.scale, sy=(y-m.cy)/m.scale;
    const u=2+(m.rot?sy:sx), v=3+(m.rot?-sx:sy);
    const a=clamp(Math.round(u),0,4), b=clamp(Math.round(v),0,6), n=id(a,b);
    const dx=u-a,dy=v-b;
    if(tool===5 && Math.max(Math.abs(dx),Math.abs(dy))>.255) {
      const o=Math.abs(dx)>Math.abs(dy)?id(a+Math.sign(dx),b):id(a,b+Math.sign(dy));
      if(neighbors(n).includes(o)&&edges.has(key(n,o)))return [n,o];
      return [-1,-1];
    }
    if(Math.max(Math.abs(dx),Math.abs(dy))>.64)return [-1,-1];
    return [n,-1];
  }
  function onDown(e) {
    if(drag)return;
    const x=e.clientX,y=e.clientY;
    if(canvas.setPointerCapture && e.pointerId!=null)canvas.setPointerCapture(e.pointerId);
    const hit=taps.slice().reverse().find(t=>x>=t.x&&y>=t.y&&x<=t.x+t.w&&y<=t.y+t.h);
    if(hit){
      drag={hit,x,y,id:e.pointerId};
      if(hit.slide){remember();hit.run(x);}
    } else if(!veil&&x>=map.x&&y>=map.y&&x<map.x+map.w&&y<map.y+map.h){
      const [n,m]=snap(map,x,y); if(n<0)return;
      drag={n,m,x,y,prior:anchor,id:e.pointerId};
      if(tool===1 && anchor==null)anchor=n;
      preview=n;trafficDirty=true;uiDirty=true;
    }
  }
  function onMove(e){
    if(!drag||drag.id!==e.pointerId)return;
    const x=e.clientX,y=e.clientY;
    if(drag.hit){
      if(drag.hit.slide)drag.hit.run(x);
      return;
    }
    const [n]=snap(map,x,y); if(n>=0&&n!==preview){preview=n;trafficDirty=true;}
  }
  function onUp(e) {
    if(!drag || drag.id!==e.pointerId)return;
    const d=drag,x=e.clientX,y=e.clientY;drag=null; preview=null;
    if(d.hit){
      const t=d.hit;
      if(t.slide)t.run(x);
      else if(x>=t.x-8&&x<=t.x+t.w+8&&y>=t.y-8&&y<=t.y+t.h+8)t.run(x);
    } else {
      const [n,m]=snap(map,x,y);
      if(tool===1) {
        anchor=d.prior;
        if(n>=0){ if(anchor==null && n!==d.n)anchor=d.n;change(n); }
      }else if(n===d.n || tool===5)change(n,m);
    }
    uiDirty=true;
  }
  function onCancel(){if(drag&&!drag.hit)anchor=drag.prior;drag=preview=null;uiDirty=true;}
  function onKey(e){
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(e.key==='Escape'){action('close');return;}
    if(veil)return;
    uiDirty=true;
    if(e.key===' '){action('pause');if(e.preventDefault)e.preventDefault();}
    else if(e.key>='1'&&e.key<='6')action('tool',+e.key-1);
    else if(e.key==='z'||e.key==='Z')action('undo');
    else if(e.key==='+'||e.key==='=')action('speed');
    else if(e.key==='r'||e.key==='R')veil='reset';
    else if(e.key==='?')veil='help';
  }
  const bind=[['pointerdown',onDown],['pointermove',onMove],['pointerup',onUp],['pointercancel',onCancel]];
  function destroy(){
    if(canvas&&canvas.removeEventListener)for(const [name,fn] of bind)canvas.removeEventListener(name,fn);
    if(typeof window!=='undefined'&&window.removeEventListener)window.removeEventListener('keydown',onKey);
    cache=atlas=null;
  }
  if(canvas&&canvas.addEventListener)for(const [name,fn] of bind)canvas.addEventListener(name,fn);
  if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('keydown',onKey);
  resize(width,height,dpr);load(0);
  function bounds(){return {taps:taps.map(({name,x,y,w,h})=>({name,x,y,w,h})),points:nodes.map((_,i)=>worldXY(map,i)),map};}
  return {draw,update,resize,scenario:load,action,state,bounds,destroy};
}

return createTrafficLab;
}
