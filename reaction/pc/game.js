(function(){
"use strict";
const edition={"id":"01-reaction","name":"反应极限","en":"Reflex","bg":"#101014","accent":"#d1fe3a","ink":"#0b1011","cta":"进入挑战"};
function createApp(host) {
  let c = host.ctx;
  const dark = '#101014', ink = '#0B1011', lime = '#D1FE3A', white = '#F8FAF7';
  const muted = '#A7ABB4', red = '#FF704D', tau = 2 * Math.PI;
  const modes = {
    single: {label:'单次', name:'单次测试', goal:1, hint:'出现「点！」时，马上点屏幕'},
    five: {label:'五轮', name:'五轮挑战', goal:5, hint:'看到「点！」就点，测 5 轮平均用时'},
    streak: {label:'连续', name:'连续反应', goal:Infinity, hint:'看到「点！」就点，抢跑结束连击'},
    target: {label:'追靶', name:'随机追靶', goal:5, hint:'点中 5 个随机靶心，越快越好'}
  };
  const ids = Object.keys(modes);
  const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
  const ms = value => String(Math.round(value));
  const blank = () => ({count:0, sum:0, fastest:0, best:0, bestMean:0});
  const stats = {};
  const saved = host.get('personal-v1', {});
  for (const id of ids) {
    const row = saved && saved[id];
    const clean = blank();
    if (row && Object.keys(clean).every(k => Number.isFinite(row[k]) && row[k] >= 0) &&
        Number.isSafeInteger(row.count) && (!row.count || (row.fastest && row.sum))) {
      for (const k of Object.keys(clean)) clean[k] = row[k];
    }
    stats[id] = clean;
  }
  let w=0, h=0, s=1, wide=false, top=0, nav=0, foot=0, cx=0, cy=0, radius=0;
  let mode='single', phase='ready', sheet='', active=true, fresh=false, persistent=true;
  let run=blank(), last=[], target=null, miss=null, pulse=null;
  let since=0, due=0, signalAt=null, lastDraw=null, message='', shareNote='';
  let controls={}, hover='', gesture=null;
  const underway = () => phase==='wait' || phase==='go' || phase==='hit';
  const menu = () => phase==='ready' || phase==='result' || phase==='early';
  const average = row => row.count ? row.sum / row.count : 0;
  const record = (id, row) => !row.best ? '—' : id==='streak' ? row.best+' 连中' : ms(row.best)+' ms';

  function transition(next, t) {
    phase=next; since=t; signalAt=null; target=null; miss=null; hover='';
    refreshControls();
  }
  function choose(id) {
    sheet=''; mode=id; run=blank(); last=[]; fresh=false; message='';
    transition('ready',host.now());
  }
  function arm(t) {
    const quick=mode==='streak' || mode==='target';
    due=t+(quick ? 850+Math.random()*1850 : 1250+Math.random()*2800);
    transition('wait',t);
  }
  function start(t) {
    if (phase!=='paused' && phase!=='retry') {
      run=blank(); last=[]; fresh=false;
    }
    message=''; lastDraw=t; arm(t);
  }
  function finish(t, reason='') {
    const row=stats[mode], mean=average(run);
    fresh=mode==='streak' ? run.count>row.best || (run.count===row.best && mean<row.bestMean)
      : !row.best || mean<row.best;
    if (fresh) {
      row.best=mode==='streak' ? run.count : mean;
      row.bestMean=mean;
    }
    persistent=host.set('personal-v1', stats);
    message=reason;
    transition('result',t);
  }
  function leave(t) {
    if (mode==='streak' && run.count) finish(t);
    else choose(mode);
  }
  function interrupt() {
    if (underway()) transition('paused',host.now());
    lastDraw=null; pulse=null; gesture=null; hover='';
  }
  function early(t) {
    if (mode==='streak' && run.count) finish(t,'抢跑');
    else transition(run.count ? 'retry' : 'early',t);
    host.vibrate();
  }
  function collect(x,y,t) {
    // A queued press can reach us after the render tick even though it preceded the signal.
    if (phase!=='go' || t<=signalAt) { early(host.now()); return; }
    if (mode==='target' && Math.hypot(x-target.x,y-target.y)>target.r) {
      miss={x,y,t:host.now()}; host.vibrate(); return;
    }
    const value=t-signalAt;
    for (const row of [run,stats[mode]]) {
      row.count++; row.sum+=value;
      row.fastest=row.fastest ? Math.min(row.fastest,value) : value;
    }
    if (last.length===5) last.shift();
    last.push(value);
    if (run.count===modes[mode].goal) finish(host.now());
    else {
      transition('hit',host.now());
      persistent=host.set('personal-v1', stats);
    }
    host.vibrate();
  }
  function placeTarget() {
    const r=clamp(Math.min(w,h)*.115,34,77);
    const edge=r+Math.max(9,12*s), start=top+edge, end=h-edge-32*s;
    target={x:edge+Math.random()*(w-2*edge),y:start+Math.random()*(end-start),r};
  }
  function visibility(on) { active=on; if (!on) interrupt(); }
  function resize(width,height) {
    if (host.feed) sheet='';
    gesture=null;
    if (w && (width!==w || height!==h)) interrupt();
    w=width; h=height;
    wide=w>=h*1.4 && w>=540;
    s=wide ? clamp(Math.min(w/1050,h/715),.75,1.75) : clamp(Math.min(w/385,h/735),.79,1.65);
    top=Math.max(46,68*s);
    nav=wide ? top : top+Math.max(40,50*s);
    foot=wide ? h : h-Math.min(.168*h,118*s);
    const bottom=foot-Math.max(46,(wide ? 73 : 78)*s);
    cx=w/2; cy=(nav+bottom)/2;
    radius=Math.min(w*.459,(bottom-nav)*.47);
    refreshControls();
  }
  function control(id,x,y,b,h) { controls[id]={x,y,w:b,h}; }
  function refreshControls() {
    controls={};
    const pad=Math.max(14,s*22);
    if (sheet) {
      const {x,y,b,k}=sheetBox();
      control('close',x+b-25*k,y+26*k,46*k,46*k);
      if (sheet==='records') {
        ids.forEach((id,i)=>control(id,cx,y+(132+i*68)*k,b-24*k,64*k));
      } else if (host.platform==='web') control('save',cx,y+355*k,b-42*k,48*k);
      return;
    }
    if (menu()) {
      if (!host.feed) control('records',w-pad-45*s,top/2,94*s,Math.max(38*s,39));
      const slot=Math.min((w-pad*1.4)/4,wide ? 127*s : 123*s,wide ? (w-330*s)/4 : Infinity);
      ids.forEach((id,i)=>control(id,cx+(i-1.5)*slot,wide ? top/2 : (top+nav)/2,slot,wide ? top : nav-top));
      if (phase==='result') {
        const bw=Math.min(w-30,340*s), y=(foot+cy+radius)/2;
        control('start',cx-(host.feed?0:bw*.223),y,host.feed?bw:bw*.53,Math.max(40,49*s));
        if (!host.feed) control('share',cx+bw*.278,y,bw*.438,Math.max(40,49*s));
      } else control('start',cx,cy,2*radius,2*radius);
    } else {
      control('exit',pad+30*s,top/2,82*s,Math.max(40,44*s));
      if (phase==='paused' || phase==='retry') control('start',cx,h/2,2*radius,2*radius);
      else if (phase==='go') {
        if (target) control('hit',target.x,target.y,2*target.r,2*target.r);
        else control('hit',cx,h/2,w,h-top);
      }
    }
  }
  function pick(x,y) {
    return Object.keys(controls).find(id=>{
      const p=controls[id];
      return Math.abs(p.x-x)<=p.w/2 && Math.abs(p.y-y)<=p.h/2;
    }) || '';
  }
  function share() {
    sheet='share'; shareNote='截图即可分享'; refreshControls();
    if (host.platform!=='web') return;
    const main=mode==='single' ? ms(run.fastest)+' ms' : run.count+' 连中，平均 '+ms(average(run))+' ms，最快 '+ms(run.fastest)+' ms';
    const ref=run;
    host.share('《反应极限》'+modes[mode].name+' · '+main+'。你能比我快吗？').then(ok=>{
      if (ok && sheet==='share' && run===ref) { shareNote='已分享或复制成绩'; host.invalidate(); }
    });
  }
  function down(x,y,id,t) {
    if (!active) return;
    const now=host.now(), action=pick(x,y);
    if (sheet || action==='share' || action==='records' || ids.includes(action)) {
      gesture={id,action}; hover=action; return;
    }
    pulse={x,y,t:now};
    if (action==='exit') { leave(now); return; }
    if (underway()) {
      if (lastDraw!==null && now-lastDraw>750) { interrupt(); return; }
      collect(x,y,t); return;
    }
    if (action==='start' || phase==='ready' || phase==='early' || phase==='paused' || phase==='retry') start(now);
  }
  function move(x,y) { hover=pick(x,y); }
  function up(x,y,id) {
    if (!gesture || gesture.id!==id) return;
    const name=gesture.action;
    gesture=null; hover='';
    if (name!==pick(x,y)) return;
    if (name==='close') { sheet=''; refreshControls(); }
    else if (name==='records') { sheet='records'; refreshControls(); }
    else if (name==='share' && phase==='result') share();
    else if (name==='save' && sheet==='share') saveCard();
    else if (ids.includes(name) && menu()) choose(name);
  }
  function cancel() { gesture=null; hover=''; }
  function key(key,t) {
    if (!active || host.feed) return;
    if (key==='Escape') {
      if (sheet) { sheet=''; refreshControls(); }
      else if (!menu()) leave(host.now());
      else choose(mode);
    } else if (sheet) return;
    else if (menu() && (key==='ArrowRight' || key==='ArrowLeft')) {
      choose(ids[(ids.indexOf(mode)+(key==='ArrowRight'?1:3))%4]);
    } else if (key===' ' || key==='Enter') {
      if (underway() && mode==='target') return;
      down(controls.start?.x || cx,controls.start?.y || h/2,-1,t);
    }
  }


  // All dial geometry uses a 320-unit coordinate space.
  function gradient(x,y,u,v,stops) {
    // Native Canvas can carry the previous solid fill alpha into a gradient.
    c.fillStyle='#101014';
    const g=c.createLinearGradient(x,y,u,v);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color)); return g;
  }
  function radial(x,y,r,stops) {
    c.fillStyle='#101014';
    const g=c.createRadialGradient(x,y,0,x,y,r);
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color)); return g;
  }
  function rect(x,y,b,d,color) { c.fillStyle=color; c.fillRect(x,y,b,d); }
  function rounded(x,y,b,d,r,color,border) {
    c.beginPath(); c.moveTo(x+r,y); c.lineTo(x+b-r,y); c.quadraticCurveTo(x+b,y,x+b,y+r);
    c.lineTo(x+b,y+d-r); c.quadraticCurveTo(x+b,y+d,x+b-r,y+d); c.lineTo(x+r,y+d);
    c.quadraticCurveTo(x,y+d,x,y+d-r); c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
    if (color) { c.fillStyle=color; c.fill(); }
    if (border) { c.strokeStyle=border; c.lineWidth=1; c.stroke(); }
  }
  function circle(x,y,r,color) {
    c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=color; c.fill();
  }
  function ring(x,y,r,color,size=1,a=0,b=360) {
    c.beginPath(); c.arc(x,y,r,tau*a/360,tau*b/360);
    c.strokeStyle=color; c.lineWidth=size; c.stroke();
  }
  function path(points,color,size=0) {
    c.beginPath(); c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    if (size) { c.strokeStyle=color; c.lineWidth=size; c.stroke(); }
    else { c.closePath(); c.fillStyle=color; c.fill(); }
  }
  function text(str,x,y,px,color,bold=true,align='center',slant=0,thicken=0,max=0) {
    c.save(); c.translate(x,y);
    if (slant) c.transform(1,0,-slant,1,0,0);
    c.fillStyle=color; c.textAlign=align; c.textBaseline='middle';
    c.font=(bold?'bold ':'')+px+'px sans-serif';
    if (max) {
      const width=c.measureText(str).width;
      if (width>max) c.scale(max/width,1);
    }
    if (thicken) { c.strokeStyle=color; c.lineWidth=thicken; c.lineJoin='round'; c.strokeText(str,0,0); }
    c.fillText(str,0,0); c.restore();
  }
  function icon(name,x,y,size,color) {
    c.save(); c.translate(x,y); c.scale(size/24,size/24); c.lineJoin='round'; c.lineCap='round';
    const line=(...points)=>path(points,color,2);
    if (name==='single') {
      path([1,-11,-8,2,-1,2,-3,11,8,-3,1,-3,4,-11],color);
    } else if (name==='five') {
      c.transform(1,0,-.14,1,0,0);
      line(-8,10,-8,-9,8,-9,8,2,-8,2);
      for (let i=0;i<4;i++) rect(-8+4*i,-9+5.5*(i%2),4.05,5.6,color);
    } else if (name==='streak') {
      c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(-13,-19,-15,19,0,0);
      c.bezierCurveTo(13,-19,15,19,0,0); c.lineWidth=2.35; c.strokeStyle=color; c.stroke();
    } else if (name==='target') {
      ring(0,0,8,color,1.8); line(-11,0,-6,0); line(6,0,11,0);
      line(0,-11,0,-6); line(0,6,0,11); circle(0,0,2,color);
    } else if (name==='records') {
      line(-9,7,-9,0,-3,0,-3,-8,3,-8,3,-3,9,-3,9,7,-9,7);
      line(-3,0,-3,7); line(3,-3,3,7);
    } else if (name==='trophy') {
      line(-6,-9,6,-9,6,-2,4,2,0,5,-4,2,-6,-2,-6,-9);
      line(6,-6,10,-6,9,-1,5,1); line(-6,-6,-10,-6,-9,-1,-5,1);
      line(0,5,0,9); line(-5,9,5,9);
    } else if (name==='time') {
      ring(0,2,8,color,1.9); line(-3,-10,3,-10); line(0,-10,0,-6); line(0,2,3,-1); line(6,-4,8,-6);
    } else if (name==='back') line(3,-7,-4,0,3,7);
    else if (name==='close') { line(-6,-6,6,6); line(-6,6,6,-6); }
    else if (name==='share') {
      line(-9,8,-7,1,-4,-3,2,-5,2,-10,11,-1,2,7,2,2,-3,3,-9,8);
    } else if (name==='reset') {
      ring(0,0,8,color,2.1,204,490); line(-9,-9,-8,-2,-1,-3);
    } else if (name==='download') {
      line(0,-10,0,3); line(-5,-1,0,4,5,-1); line(-9,4,-9,9,9,9,9,4);
    }
    c.restore();
  }
  function logo(x,y,k,color=white,accent=lime) {
    c.save(); c.translate(x,y); c.scale(k,k);
    path([0,12,13,-12,20,-12,7,12],accent);
    path([11,12,24,-12,31,-12,18,12],accent);
    path([22,12,29,0,36,0,29,12],accent);
    text('反应极限',43,0,23,color,true,'left',.18,1);
    c.restore();
  }
  function bolt(x,y,k) {
    c.save(); c.translate(x,y); c.scale(k,k);
    // Faceted lightning with a brushed bevel and two swept trailing fins.
    circle(0,0,105,radial(0,0,105,['rgba(201,253,44,.21)','rgba(177,229,16,.065)','rgba(170,239,4,0)']));
    path([-68,1,-33,-50,-20,-50,-55,1],gradient(-60,0,-35,-46,['#5C6C27','#C9F535']));
    path([-80,1,-56,-34,-48,-34,-72,1],gradient(-75,0,-54,-36,['#343E27','#96B628']));
    path([-46,9,-2,-53,45,-53,19,-14,55,-14,-27,62,-9,10],'#576808');
    path([-46,6,-4,-56,43,-56,17,-17,55,-17,-28,58,-11,6],gradient(-20,-54,18,43,['#FBFFAC','#D1FE3A','#AADE0A']));
    path([17,-17,-13,0,43,-56],gradient(30,-54,8,-8,['#C4F624','#83A806']));
    path([-46,6,-13,0,55,-17,-11,6],'#CCFC24');
    path([-11,6,55,-17,-28,58],gradient(40,-17,-25,56,['#F2FF82','#D0FD24','#9BC901']));
    path([-46,6,-4,-56,43,-56,-2,-53],'#FCFFDB');
    path([-28,58,55,-17,-8,7],'#C1F322');
    c.restore();
  }
  function scene(x,y,r,t,hot=false) {
    rect(0,0,w,h,dark);
    const shade=hot ? 'rgba(139,38,21,.43)' : 'rgba(134,161,65,.20)';
    rect(0,0,w,h,radial(x,y,r*1.64,[shade,'rgba(70,71,81,.32)','rgba(19,19,25,0)']));
    c.save(); c.translate(x,y); c.scale(r/160,r/160);
    // Etched track lines and a receding halftone field.
    const extent=160*w/r;
    c.save(); c.transform(1,-.16,-.51,1,0,0);
    for (let i=-3;i<=3;i++) {
      const v=i*36;
      path([-extent,v,extent,v],'rgba(204,209,234,.047)',.85);
    }
    for (let j=0;j<2;j++) {
      const side=j ? 1 : -1;
      for (let i=0;i<17;i++) {
        const from=side*(155+(i*43)%192), y0=((i*47)%141-70);
        const alpha=(.08+.26*(.5+.5*Math.sin(t*.002+i)))*(i%3 ? .32 : 1);
        const g=gradient(from,y0,from+side*118,y0,[
          hot?'rgba(238,93,47,'+alpha+')':'rgba(209,254,58,'+alpha+')','rgba(127,143,90,0)']);
        path([from,y0,from+side*118,y0-1.6,from,y0+1.2+i%4],g);
      }
      c.beginPath();
      for (let i=0;i<19;i++) {
        const dx=side*(154+8*i);
        for (let v=-14;v<=14;v++) {
          const dot=1.3*(1-i/22)*(1-Math.abs(v)/17);
          if (dot>.34) c.rect(dx,v*8,dot,dot);
        }
      }
      c.save();
      c.globalAlpha=.27; c.fillStyle='#C3C7DC'; c.fill();
      c.restore();
    }
    c.restore();
    ring(0,0,168,'rgba(198,205,220,.08)',.7,193,327);
    ring(0,0,168,'rgba(198,205,220,.08)',.7,13,147);
    c.restore();
  }
  function bezel(t,hot=false) {
    const accent=hot ? red : lime;
    const sweep=hot ? 408 : phase==='ready' ? 300+6*Math.sin(t*.0025) : 355;
    c.save(); c.lineCap='butt';
    c.save();
    c.globalAlpha=.35; circle(0,5,160,'#000000');
    c.restore();
    circle(0,0,159,gradient(0,-160,0,160,['#45464C','#24252A','#2A2B32','#111215']));
    circle(0,0,157.6,'#15161A');
    ring(0,0,155,'#242529',1.5);
    circle(0,0,149,'#08090C');
    ring(0,0,150,'#47484D',.8,195,345);
    ring(0,0,140,'#303237',10,132,408);
    ring(0,0,140,gradient(-135,34,115,-89,hot?['#DC3C21','#FF815D']:['#8EB90A','#C5F721','#ECFF89']),10,132,sweep);
    for (let i=0;i<=80;i++) {
      const a=132+276*i/80, big=i%8===0;
      c.save(); c.rotate(a*tau/360);
      if (i && i<80 && i%2===0) rect(134,-.63,13,1.26,'#08090C');
      rect(big?116:122,big?-1.08:-.56,big?14:7,big?2.16:1.12,
        a<sweep ? (big?accent:hot?'#B0523B':'#849E38') : (big?'#A1A2AA':'#55585F'));
      c.restore();
    }
    ring(0,0,140,'#FFFFFF',1.5,sweep-4,sweep);
    c.save(); c.rotate(sweep*tau/360);
    path([151,-4,151,4,147,0],white); c.restore();
    ring(0,0,111,gradient(0,-108,0,108,['#4D5055','#15161A','#383940']),1);
    circle(0,0,109,radial(-25,-65,175,['#292B2F','#1B1C21','#0F1012']));
    ring(0,0,105,'#282A2F',.75,205,335);
    const check='#53555B';
    c.save(); c.translate(0,137); c.transform(1,0,-.3,1,0,0);
    for (let i=0;i<10;i++) rect((i-5)*5,(i%2)*5-5,5,5,check);
    c.restore();
    path([-88,113,-75,122,-41,137,-29,137,-42,138,-75,124],'#414349');
    path([88,113,75,122,41,137,29,137,42,138,75,124],'#414349');
    c.restore();
  }



  function header() {
    const pad=Math.max(14,s*22);
    logo(pad,top/2,s);
    const rp=controls.records;
    if (rp) {
      const bg=hover==='records' ? '#35383E' : '#1B1C21';
      rounded(rp.x-46*s,rp.y-17*s,92*s,34*s,18*s,bg,'#37383E');
      icon('records',rp.x-26*s,rp.y,18*s,lime);
      text('战绩',rp.x+10*s,rp.y,15*s,white);
    }
    const slot=controls.single.w;
    const crop=Math.min(slot/88,s*1.03);
    const y=controls.single.y;
    for (const id of ids) {
      const x=controls[id].x, selected=mode===id;
      const clr=selected ? lime : hover===id ? white : '#B2B3BC';
      icon(id,x-19*crop,y-1*s,21*crop,clr);
      text(modes[id].label,x+10*crop,y-s,Math.max(12.5,16*crop),clr,selected);
    }
    rect(pad,nav-1,w-2*pad,1,'#2E2F34');
    const xx=controls[mode].x;
    path([xx-31*crop,nav,xx-29*crop,nav-3*s,xx+31*crop,nav-3*s,xx+29*crop,nav],lime);
  }
  function metrics() {
    const row=stats[mode], round=phase==='result' && mode!=='single';
    const col=wide ? clamp(radius*1.65,radius+68*s,w/2-72*s) : Math.min(w*.239,134*s);
    const y=wide ? cy : (foot+h)/2;
    if (!wide) {
      rect(cx-Math.min(w*.436,249*s),foot,Math.min(.872*w,498*s),1,'#303136');
      rect(cx,y-21*s,1,42*s,'#34353B');
    }
    function unit(x,symbol,label,value) {
      const k=wide ? Math.min(s*1.2, (w/2-col)/82, (col-radius)/72) : s;
      icon(symbol,x-32*k,y-17*k,18*k,muted);
      text(label,x+10*k,y-17*k,14*k,muted,false);
      const size=wide ? 36*k : 30*k;
      const data=value ? ms(value) : '—';
      text(data,x+3*k,y+15*k,size,white,true,'right',.12,1*k,79*k);
      text('ms',x+11*k,y+20*k,15*k,muted,true,'left',.09);
    }
    unit(cx-col,'trophy',round?'本局最快':'历史最快',(round ? run : row).fastest);
    unit(cx+col,'time',round?'本局平均':'历史平均',average(round ? run : row));
  }
  function button(name,label,symbol,primary) {
    const p=controls[name];
    if (!p) return;
    const fg=primary ? ink : white, bg=primary ? (hover===name?'#E6FF84':lime) : (hover===name?'#37383E':'#222329');
    rounded(p.x-p.w/2,p.y-p.h/2,p.w,p.h,13*s,bg,primary?null:'#3A3B41');
    icon(symbol,p.x-35*s,p.y,19*s,fg);
    text(label,p.x+11*s,p.y,15.5*s,fg);
  }
  function score(value,above,below,accent) {
    text(above,0,-56,17,accent);
    text(ms(value),-4,-1,73,white,true,'center',.14,3,176);
    text('ms',0,38,18,muted,true,'center',.13);
    text(below,0,71,15,accent,true,'center',0,0,142);
  }
  function idle(t) {
    const failed=phase==='early', result=phase==='result';
    scene(cx,cy,radius,t,failed);
    header(); metrics();
    c.save(); c.translate(cx,cy);
    const k=radius/160;
    c.scale(k,k); bezel(t,failed);
    if (failed) {
      icon('close',0,-42,72,red);
      text('抢跑了',0,17,36,white,true,'center',.12,1.6);
      text('点击重试',0,61,18,red);
    } else if (result) {
      const title=mode==='single' ? '反应用时' : mode==='streak' ? run.count+' 连中 · 平均' : '五轮平均';
      score(average(run),title,message ? '抢跑 · 结束' : fresh?'新个人纪录':record(mode,stats[mode])+' 纪录',message ? red : lime);
    } else {
      bolt(7,-35+2*Math.sin(t*.0028),.92);
      text('点击开始',0,57,35,white,true,'center',.13,1.55);
    }
    c.restore();
    if (result) {
      button('start','再来一次','reset',true);
      button('share','分享成绩','share',false);
    } else {
      const hint=failed ? (mode==='target'?'靶心出现后再点':'等到「点！」出现再点') : modes[mode].hint;
      text(hint,cx,(cy+radius+foot)/2,Math.max(14,s*17),failed ? '#FFC2B2' : '#E7E7E9',false,'center',0,0,w-26);
    }
  }
  function progress(inverted) {
    const exit=controls.exit;
    const fg=inverted?ink:white, weak=inverted?'#3D4A1C':muted;
    const done=mode==='streak' && run.count>0;
    icon('back',exit.x-23*s,exit.y,21*s,fg);
    text(done?'结束':'退出',exit.x+6*s,exit.y,16*s,fg);
    const id=modes[mode];
    text(id.name,cx,top/2,17*s,fg);
    const rx=w-Math.max(16,24*s);
    const index=run.count+(phase==='hit'?0:1);
    const right=mode==='streak' ? run.count+' 连中' : index+' / '+id.goal;
    text(right,rx,top/2,17*s,weak,true,'right',.08);
    if (id.goal===5) {
      for (let i=0;i<5;i++) {
        rect(cx+(i-2.39)*26*s,top-2,21*s,3*s,i<run.count ? (inverted ? ink : lime) : inverted?'#98BD22':'#37383E');
      }
    }
  }
  function running(t) {
    const y=(top+h)/2-23*s;
    const r=Math.min(.446*w,(h-top-54*s)*.463);
    const scale=r/160, act=phase==='go', retry=phase==='retry', paused=phase==='paused';
    const invert=act && !target;
    const elapsed=t-since;
    let hint='';
    if (invert) {
      rect(0,0,w,h,lime);
      const rad=r*(.9+.45*Math.min(1,elapsed/460));
      ring(cx,y,rad,'rgba(54,72,2,.16)',2*s);
      ring(cx,y,rad+22*s,'rgba(54,72,2,.12)',s);
      c.save(); c.translate(cx,y); c.scale(scale,scale);
      circle(0,0,128,ink); ring(0,0,138,ink,3);
      text('点！',26,1,108,lime,true,'center',.13,3.3);
      c.restore();
      hint='立即点屏幕';
    } else if (act) {
      rect(0,0,w,h,dark);
      const {x,y,r}=target;
      for (let i=0;i<2;i++) {
        const f=(elapsed/900+i*.5)%1;
        ring(x,y,r*(1+.55*f),'rgba(209,254,58,'+(.67*(1-f))+')',s*2);
      }
      circle(x,y,r,lime); circle(x,y,r*.69,ink); circle(x,y,r*.46,lime);
      circle(x,y,r*.2,ink);
      if (miss && t-miss.t<660) {
        icon('close',miss.x,miss.y,33*s,red); hint='没点中，继续点靶心';
      } else hint='点靶心！';
    } else {
      const waiting=phase==='wait';
      rect(0,0,w,h,dark);
      c.save(); c.translate(cx,y); c.scale(scale,scale);
      if (waiting) {
        circle(0,0,209,radial(0,0,209,['#672B22','#391E1C','rgba(37,18,20,0)']));
        circle(0,0,128,'#2E1C1B');
        ring(0,0,129,red,7);
        ring(0,0,143,'#65332C',1.3);
        for (let i=-1;i<=1;i++) {
          circle(i*44,-35,15,red); circle(i*44-3,-40,6,'#FF9D83');
        }
        text('先别点',0,35,47,white,true,'center',.09,2);
        hint=mode==='target'?'等待靶心出现':'等待「点！」出现';
      } else if (phase==='hit') {
        ring(0,0,128,'#596A2A',3);
        score(last[last.length-1],run.count+' 连中','准备下一轮',lime);
        hint='先别点，下一轮自动开始';
      } else {
        ring(0,0,128,paused?muted:red,4);
        if (paused) {
          rect(-19,-60,13,38,white); rect(6,-60,13,38,white);
        } else icon('close',0,-42,69,red);
        text(paused?'已暂停':'抢跑了',0,19,40,white,true,'center',.1,1.5);
        text('点击重试本轮',0,66,18,paused?lime:red);
        hint=run.count ? '已保留前 '+run.count+' 轮成绩' : '本轮未计时';
      }
      c.restore();
    }
    progress(invert);
    text(hint,cx,h-31*s,Math.max(14,18*s),invert ? ink : (act?lime:'#E5E6E9'),act);
  }



  function sheetBox() {
    const k=Math.min((w-22)/350,(h-16)/405,1.48), b=k*350;
    return {x:cx-b/2,y:(h-k*405)/2,b,k};
  }
  function renderCard(file) {
    const id=modes[mode];
    rounded(0,0,350,file?323:405,19,'#1A1B20','#404045');
    logo(22,32,.91);
    icon(mode,34,84,26,lime);
    text(id.name,56,84,17,white,true,'left');
    rect(20,107,310,1,'#424348');
    text(mode==='single'?'本次用时':run.count+' 连中 · 平均用时',22,135,15,muted,false,'left');
    const digits=ms(average(run));
    text(digits,19,193,83,lime,true,'left',.12,3.8,194);
    text('ms',28+Math.min(digits.length*47,194),210,24,lime,true,'left',.12);
    bolt(296,174,.45);
    const row=stats[mode];
    rect(20,246,310,1,'#424348');
    text(mode==='single'?'历史平均':'本局最快',22,270,13,muted,false,'left');
    text('个人纪录',184,270,13,muted,false,'left');
    text(ms(mode==='single' ? average(row) : run.fastest)+' ms',22,294,20,white,true,'left',.08);
    text(record(mode,row),184,294,20,white,true,'left',.08);
    if (file) return;
    if (host.platform==='web') {
      rounded(21,331,308,48,12,lime);
      icon('download',135,355,21,ink);
      text('保存图片',188,355,17,ink);
      text(shareNote,175,392,12,muted,false);
    } else text('截图分享，邀请朋友挑战',175,357,16,lime);
  }
  function saveCard() {
    const out=host.canvas(1050,969);
    const destination=out.getContext('2d');
    if (destination) {
      c=destination;
      try {
        c.scale(3,3); rect(0,0,350,323,dark);
        renderCard(true);
      } finally { c=host.ctx; }
      if (host.saveImage(out,'反应极限-'+modes[mode].label+'-'+ms(average(run))+'ms.png')) {
        shareNote='已生成成绩图片'; return;
      }
    }
    shareNote='截图即可分享';
  }
  function renderSheet() {
    const {x,y,k}=sheetBox();
    c.save();
    c.globalAlpha=.87; rect(0,0,w,h,'#050508');
    c.restore();
    c.save(); c.translate(x,y); c.scale(k,k);
    if (sheet==='records') {
      rounded(0,0,350,405,19,'#1A1B20','#404045');
      text('个人战绩',21,32,21,white,true,'left',.11,.75);
      text(persistent?'本机记录':'仅本次有效',124,32,13,muted,false,'left');
      text('模式',23,79,13,muted,false,'left');
      text('最快 / 平均',159,79,13,muted,false);
      text('个人纪录',322,79,13,muted,false,'right');
      ids.forEach((id,i)=>{
        const row=stats[id], y=132+i*68;
        if (hover===id) rounded(10,y-31,330,62,9,'#26272D');
        rect(16,y-34,318,1,'#333439');
        icon(id,30,y,20,id===mode ? lime : white);
        text(modes[id].label,48,y,16,white,true,'left');
        text(row.count ? ms(row.fastest)+' / '+ms(average(row)) : '—',159,y,15,white,true,'center',0,0,110);
        text(record(id,row),322,y,16,lime,true,'right',0,0,97);
      });
      text('时间单位为毫秒，五轮与追靶取最佳平均用时',175,383,13,muted,false);
    } else renderCard(false);
    icon('close',325,26,24,hover==='close'?lime:white);
    c.restore();
  }
  function draw(t) {
    if (!active) return false;
    if (underway() && lastDraw!==null && t-lastDraw>750) interrupt();
    lastDraw=t;
    if (phase==='hit' && t-since>=720) arm(t);
    if (phase==='wait' && t>=due) {
      transition('go',t);
      if (mode==='target') { placeTarget(); refreshControls(); }
      signalAt=t;
    }
    if (sheet) { scene(cx,cy,radius,t); renderSheet(); return false; }
    if (menu()) idle(t); else running(t);
    if (pulse) {
      const f=(t-pulse.t)/315;
      if (f>=1) pulse=null;
      else if (f>=0) ring(pulse.x,pulse.y,Math.max(1,(10+42*f)*s),'rgba(249,255,226,'+(.74*(1-f))+')',2*s);
    }
    return underway() || (phase==='ready' && t-since<6000) || !!pulse;
  }
  function debug() {
    return {phase,mode,round:run.count+(phase==='hit' || phase==='result'?0:1),
      count:run.count,average:average(run),fastest:run.fastest,last:last.slice(),fresh,
      signalAt,controls,sheet,target,stats,message,shareNote,active,miss,persistent};
  }
  return {resize,draw,down,move,up,cancel,key,visibility,debug};
}



// Shared simulation instance. Layout and pointer coordinates use the exact same transform.
function createSurface(target, edition, adapter) {
  const ctx=target.getContext('2d');
  const pointers=new Map();
  let width=1, height=1, density=1, bounds=null, mode=null, raf=null;
  let paused=true, last=null, ready=false, dirty=false, idle=true;
  let lastBuzz=-500;
  const now=()=>performance.now();
  const host={
    ctx, platform:adapter.platform, dpr:1, feed:adapter.platform==='mobile',
    get font(){return adapter.font||'sans-serif'},
    now, invalidate, detail:()=>adapter.open(),
    canvas(w=1,h=1) {
      const layer=adapter.canvas();
      layer.width=Math.max(1,Math.round(w));layer.height=Math.max(1,Math.round(h));
      return layer;
    },
    get(key,fallback=null) {
      try {
        const raw=adapter.read(edition.id+'.'+key);
        return raw ? JSON.parse(raw) : fallback;
      } catch(e){console.warn('未能恢复本机记录',String(e));return fallback;}
    },
    set(key,value) {
      try {adapter.write(edition.id+'.'+key,JSON.stringify(value));return true;}
      catch(e){console.warn('未能写入本机记录',String(e));return false;}
    },
    saveImage(){return false;},
    share(text){return adapter.share(text);},
    vibrate(){const t=now();if(t-lastBuzz>75){lastBuzz=t;adapter.vibrate();}}
  };
  const app=createApp(host);
  function cancelAll(){
    for (const [id,p] of pointers) app.cancel?.(p.x,p.y,id,now());
    pointers.clear();
    if(mode)mode.cancel();
  }
  function layout(w,h,dpr,rectangle,view) {
    if (!view||!rectangle||w<=0||h<=0)return;
    cancelAll();
    mode=view;host.feed=mode.feed;
    width=w;height=h;
    density=Math.min(dpr||1,2.5,Math.sqrt(6400000/(w*h)));
    const bw=Math.round(w*density),bh=Math.round(h*density);
    if(target.width!==bw)target.width=bw;
    if(target.height!==bh)target.height=bh;
    const box=mode.place(rectangle,edition);
    const a=box.right-box.left,b=box.bottom-box.top;
    if(a<=0||b<=0){bounds=null;return;}
    const scale=Math.min(1,a/(a>b?556:308),b/(a>b?298:480));
    bounds={x:box.left,y:box.top,w:a,h:b,scale};
    host.bleed={left:Math.max(0,box.left/scale),top:Math.max(0,box.top/scale),
      right:Math.max(0,(w-box.right)/scale),bottom:Math.max(0,(h-box.bottom)/scale)};
    host.dpr=density*scale;
    app.resize(a/scale,b/scale,host.dpr);
    last=null;invalidate();
  }
  function visible(on) {
    if(paused===!on)return;
    paused=!on;
    if(paused) {
      cancelAll();
      if(raf!==null)cancelAnimationFrame(raf);
      raf=null;last=null;
    }
    app.visibility?.(on);
    if(on)invalidate();
  }
  function invalidate() {
    dirty=true;
    if(!paused&&bounds&&raf===null)raf=requestAnimationFrame(draw);
  }
  function draw(){
    raf=null;
    if(paused||!mode||!bounds)return;
    const t=now(),dt=last===null||idle?0:Math.min(.1,Math.max(0,(t-last)/1000));
    last=t;dirty=false;
    const {x,y,w,h,scale}=bounds;
    ctx.setTransform(density,0,0,density,0,0);
    ctx.globalAlpha=1;
    ctx.fillStyle=edition.bg;
    ctx.fillRect(0,0,width+1,height+1);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    const more=app.draw(t,dt)!==false;
    ctx.restore();
    mode.overlay(ctx,host.font);
    if(!ready){ ready=true;adapter.ready(); }
    idle=!more;
    if(more||dirty)invalidate();
  }
  function pointer(kind,x,y,id,stamp) {
    if(!bounds||paused||!mode)return;
    const t=Number.isFinite(stamp)&&stamp>0?stamp:now();
    const p={x:(x-bounds.x)/bounds.scale,y:(y-bounds.y)/bounds.scale};
    if(kind==='down'){
      if(x<bounds.x||x>bounds.x+bounds.w||y<bounds.y||y>bounds.y+bounds.h)return;
      pointers.set(id,p);
    }else if(!pointers.has(id)){
      if(!(kind==='move'&&host.platform==='pc'))return;
    }else if(kind==='move')pointers.set(id,p);
    else pointers.delete(id);
    app[kind]?.(p.x,p.y,id,t);
    invalidate();
  }
  function wheel(x,y,amount){
    if(paused||!bounds)return;
    app.wheel?.((x-bounds.x)/bounds.scale,(y-bounds.y)/bounds.scale,amount,now());
    invalidate();
  }
  function key(name){
    if(paused)return;
    app.key?.(name,now());invalidate();
  }
  return {layout,pointer,wheel,key,visible,cancelAll,invalidate,now};
}

// The detail scene continues play without recreating the simulation.
function createDetail(player){
  return {
    feed:false, place:rect=>rect, overlay(){}, cancel(){},
    input(kind,x,y,id,t){player.pointer(kind,x,y,id,t);}
  };
}

// Desktop OffscreenCanvas entry point. The host injects dy and owns immersion.
const firstFrame=dy.deferFeedReady();
const screenCanvas=dy.createCanvas();
const getView=()=>typeof dy.getWindowInfo==='function'?dy.getWindowInfo():dy.getSystemInfoSync();
const system=getView();
let width=system.windowWidth||1280,height=system.windowHeight||720;
let density=system.pixelRatio||1,shown=true,passive=false,pressed=false;
let snap=dy.getSafeArea?.()||dy.getHostSafeArea?.()||null;
const desktop={
  platform:'pc',font:'sans-serif',ready:firstFrame,
  canvas(){return dy.createCanvas();},
  read(key){return dy.getStorageSync(key);},
  write(key,data){dy.setStorageSync(key,data);},
  open(){},vibrate(){},
  async share(text){
    if(!dy.setClipboardData)return false;
    try{await dy.setClipboardData({data:text});return true;}
    catch(e){console.warn('复制不可用',String(e));return false;}
  }
};
const player=createSurface(screenCanvas,edition,desktop);
const detail=createDetail(player);
function resize(){
  const v={left:0,top:0,right:width,bottom:height};
  const outer=snap?.safeArea||snap;
  const have=outer&&[outer.top,outer.left,outer.right,outer.bottom].every(Number.isFinite);
  const base=have?outer:v;
  const avoids=(snap?.avoidAreas||[]).filter(r=>r.bottom-r.top<height*.5);
  let top=base.top,left=base.left,right=base.right,bottom=base.bottom;
  // Some PC feed versions leave the player overlay out of the safe rectangle.
  // Reserve room for the host search box, action rail and playback controls.
  top=Math.max(top,Math.min(passive?96:84,height*.138));
  left=Math.max(left,Math.min(width*.057,70));
  right=Math.min(right,width-Math.min(width*.057,70));
  bottom=Math.min(bottom,height-Math.min(height*.095,86));
  for(const r of avoids) {
    if(r.top<height*.28&&r.bottom>top)top=Math.max(top,r.bottom);
    if(r.bottom>height*.8&&r.top<bottom)bottom=Math.min(bottom,r.top);
  }
  const box={left:Math.max(0,left),top:Math.max(0,top),right:Math.min(width,right),bottom:Math.min(height,bottom)};
  player.layout(width,height,density,box,detail);
}
function changeSafe(value){snap=value;resize();}
function allow(){return shown&&!passive;}
dy.onMouseDown?.(e=>{
  if(!allow()||(e.button!=null&&e.button!==0))return;
  pressed=true;player.pointer('down',e.x,e.y,1,player.now());
});
dy.onMouseMove?.(e=>{
  if(!allow())return;
  if(pressed&&e.buttons===0){pressed=false;player.cancelAll();player.invalidate();return;}
  player.pointer('move',e.x,e.y,1,player.now());
});
dy.onMouseUp?.(e=>{
  if(!pressed||(e.button!=null&&e.button!==0))return;
  pressed=false;player.pointer('up',e.x,e.y,1,player.now());
});
dy.onKeyDown?.(e=>{if(allow()&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)player.key(e.key);});
dy.onWheel?.(e=>{if(allow())player.wheel(e.x,e.y,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1));});
dy.onWindowResize?.(e=>{
  if(!(e.windowWidth>0&&e.windowHeight>0))return;
  width=e.windowWidth;height=e.windowHeight;density=getView().pixelRatio||density;
  pressed=false;resize();
});
dy.onSafeAreaChange?.(changeSafe);
dy.onHostSafeAreaChange?.(changeSafe);
dy.onLifecycleChange?.(state=>{
  shown=state.visible!==false&&state.type!=='hide';
  passive=state.scene==='feed';
  if(!allow()){pressed=false;player.cancelAll();}
  if(shown)resize();
  player.visible(shown);
});
resize();
player.visible(shown);

})();
