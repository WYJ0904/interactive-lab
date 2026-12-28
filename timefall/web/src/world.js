const ember='#ff6748', ruby='#ff4065', mint='#6aff93';
function dockRails(){
  tiles.forEach(t=>{
    if(!t.to)return;
    const a=iso(t),b=iso({x:t.to[0],y:t.to[1]});
    const n=Math.round((Math.abs(a.px-b.px)/R)*7);
    line([a.px,a.py,b.px,b.py],'#39577999',U*3);
    for(let j=0;j<=n;j++){
      const u=j/n;
      gem(a.px+(b.px-a.px)*u,a.py+(b.py-a.py)*u,R*.048,R*.033,aqua)
    }
    for(const {px,py} of [a,b])gem(px,py,R*.91,Y*.91,'#31387940',aqua,U*1.2);
  })
}
function tileColor(i){
  const k=tiles[i].k;
  if(k==='B')return mint;
  if('FfX'.includes(k))return aqua;
  if('EP'.includes(k))return violet;
  if('ep'.includes(k))return '#76c9ff';
  if('Rr'.includes(k))return ruby;
  if('TQ'.includes(k))return '#ff8c44';
  if('GA*'.includes(k))return gold;
  return '#fff1bc'
}
// Bake stationary island geometry into a single reusable atlas. Keep per-tile
// draw order so a passing ferry still goes behind nearer stones.
let blocks, blocksReady=false, cells=[];
function bakeBlocks(){
  if(!blocks)blocks=doc.createElement('canvas');
  const w=Math.ceil(R*DPR*2.12)+2,h=Math.ceil(R*DPR*2.74)+2;
  const columns=Math.ceil(Math.sqrt(tiles.length));
  blocks.width=w*columns;blocks.height=h*Math.ceil(tiles.length/columns);
  c=blocks.getContext('2d');
  c.lineJoin='round';c.lineCap='round';
  cells=tiles.map((t,i)=>{
    if(t.to)return null;
    const p=point(i),sx=w*(i%columns),sy=h*Math.floor(i/columns);
    // Keep fractional vertex placement, snap only the transparent cell edges.
    const dx=Math.floor((p.px-1.06*R)*DPR),dy=Math.floor((p.py-.66*R)*DPR);
    c.setTransform(R*DPR,0,0,R*DPR,sx+p.px*DPR-dx,sy+p.py*DPR-dy);
    paintBlock(i);
    return {sx,sy,w,h,x:dx/DPR,y:dy/DPR};
  });
  c=ctx;blocksReady=true;
}
function chunk(i){
  const t=tiles[i],k=t.k;
  const {px:x,py:y}=point(i);
  const cell=cells[i],partly=k==='B'&&!open(i);
  if(cell&&!partly){
    const {sx,sy,w,h}=cell;
    c.drawImage(blocks,sx,sy,w,h,cell.x,cell.y,w/DPR,h/DPR);
  }
  const path=s.queue.includes(i)||s.dest===i;
  const pulse=choosing||(!s.win&&level===0&&k==='*'&&!collected(i));
  if(cell&&!partly&&!path&&!pulse)return;
  c.save();c.translate(x,y);c.scale(R,R);
  if(partly){
    gem(0,0,.937,.56,'#25586f7a',mint,.03);
    const grow=s.clocks[i].time/GROW;
    if(grow>0){
      c.save();c.scale(grow,grow);
      gem(0,0,.913,.54,'#276758',mint,.05);
      c.restore();
    }
    c.restore();return;
  }
  if(t.to)paintBlock(i);
  if(path){
    gem(0,0,.83,.484,'#fff3b88c','#ffffff',.045);
    circle(0,0,.097,'#ffffff');
  }
  if(pulse){
    if(choosing&&!independent(i))gem(0,0,.988,.579,'#34234f84');
    else gem(0,0,.96,.568,null,choosing?aqua:ivory,.061+.019*sin(visualTime*.066));
  }
  c.restore()
}
function paintBlock(i){
  const t=tiles[i],k=t.k, col=tileColor(i);
  const on=t.to||k==='B'||k==='X';
  const r=rng(i+44);
  const h=t.to?.36:.6+r()*.45;
  if(!t.to){
    // Broken crystalline roots tapered towards the cloud layer.
    const off=(r()-.5)*.55;
    poly([-.85,.28,.87,.27,.61,h+.06,.32,h+.16,.18,h+.43,off,h+.72,-.2,h+.31,-.58,h+.21],'#151637');
    for(let j=0;j<4;j++){
      const q=r()-.5;
      poly([q,.51,q+.2,.58,q*.64,h+r()*.63,q*.46,h+.12],j%2?'#44326d':'#211f4c');
    }
    if(i%3===1){
      line([-.38,.64,-.38,h+.82],'#ffd797',.013);
      gem(-.38,h+.85,.054,.125,gold);
      gem(.45,h+.38,.047,.089,'#ffb76d')
    }
  }else{
    aura(0,.36,1.36,'#6cfbff90');
    for(let j=0;j<3;j++)gem(0,.32+j*.182,.76-.21*j,.34-.12*j,'#26cfc7');
  }
  poly([-.976,0,0,.45,0,h+.51,-.925,h],grad(0,.14,0,h+.42,'#795084','#39315c','#221b43'),ink,.042);
  poly([.976,0,0,.45,0,h+.51,.925,h],grad(0,.04,0,h+.42,'#413560','#1d1a42','#181634'),ink,.042);
  for(const d of [-1,1]){
    line([d*.935,h-.1,0,h+.41],on?col:'#b8856f',.022);
    line([d*.958,.226,0,.766],on?col:'#d78850',.041);
    for(let a=0;a<2;a++){
      const u=.26+a*.45;
      poly([u*d,.74-u*.55,(u+.11)*d,.679-u*.55,(u+.11)*d,h+.36-u*.55,u*d,h+.418-u*.55],d>0?'#0f142b':'#342451')
    }
    gem(d*.45,.55+h*.34,.064,h*.224,on?col:'#ffcc8a',ink,.022);
  }
  gem(0,.11,.97,.57,'#774461',ink,.055);
  const tile=on?grad(-1,0,.83,.47,'#e1fff4','#5bccbd','#27759a'):grad(-.58,-.48,.58,.5,'#fff6d3','#eab285','#c98471');
  gem(0,0,.981,.578,tile,'#482847',.037);
  gem(0,-.008,.877,.511,null,on?'#eefcf9':'#fff5ca',.038);
  gem(0,0,.77,.45,null,on?'#359999':'#b77360',.018);
  const styled='XRrBFTfEAQGPep'.includes(k);
  if(!styled){
    gem(0,0,.245,.14,'#d99876','#fff1c3',.024);
    gem(0,0,.117,.071,'#ffe7b9');
    for(const dx of [-1,1])gem(dx*.477,0,.061,.031,'#a85b4a');
  }
  if(k==='B'){
    for(let v=-1;v<=1;v+=.5)leaf(v*.55,.04,v-.09,.24,'#2b8c70');
  }
}
function leaf(x,y,dir,h,color){
  poly([x,y,x+dir*h*.13,y-h*.68,x+dir*h,y-h,x+dir*h*.58,y-h*.31],color)
}
function crystal(i){
  const y=-.45+.061*sin(s.world*.062+i);
  oval(0,.04,.229,.091,'#8743398f');aura(0,y,.88,'#ffe34dcc');
  c.save();c.translate(0,y);
  gem(0,0,.224,.368,'#ffb028','#793527',.074);
  gem(0,0,.224,.368,'#ffb028','#fff6af',.037);
  poly([0,-.35,-.187,0,0,.094,.112,-.062],'#fffbbe');
  poly([0,.345,.193,0,0,.083],'#f77019');
  glint(.25,-.205,.097,'#fffcea');glint(-.3,.125,.058,ivory);c.restore();
}
function portal(){
  const b=complete(), pulse=.5+.5*sin(s.world*.057);
  const light=b?'#a1fff4':'#69e1d2';
  aura(0,-.58,b?1.35:.91,b?'#a2fffae3':'#57fff4ad');
  oval(0,.015,.611,.27,'#123343','#e9ffe1',.035);
  const arch=[-.55,.047,-.55,-.85,-.435,-1.174,0,-1.563,.435,-1.174,.55,-.85,.55,.047];
  poly(arch,'#144355','#352742',.13);
  line(arch,'#ffe09b',.081);
  poly([-.438,.013,-.439,-.785,-.313,-1.125,0,-1.388,.313,-1.125,.439,-.785,.438,.013],grad(0,-1.391,0,0,'#1e4968','#27adae',b?'#d2ffff':'#75f8df'),light,.046);
  for(const d of [-1,1]){
    poly([d*.69,.071,d*.647,-.799,d*.513,-.999,d*.471,.059],'#302344','#ffd083',.038);
    gem(d*.55,-.54,.06,.18,light);
    glint(d*.655,-.82,.064,ivory);
  }
  gem(0,-1.492,.136,.202,'#22d8c4',ivory,.038);
  for(let v=0;v<3;v++){
    const a=mod(v*.333+s.world*.003,1);
    line([-.212*(1-a),-.16-a*.766,0,-.352-a*.821,.212*(1-a),-.16-a*.766],'#d4ffed',.036)
  }
  if(b)glint(0,-.745,.14+pulse*.04,'#f3fff2');
}
function obstacle(i){
  const k=tiles[i].k, clock=s.clocks[i],col=tileColor(i);
  if(k==='*'&&!collected(i))crystal(i);
  if(k==='X')portal();
  if('EPAGTQep'.includes(k)){
    const lit='Ee'.includes(k)?held(k):k==='T'?timer()>0:k==='A'?s.brass:open(i);
    oval(0,0,.66,.371,ink,col,.058);
    oval(0,-.054,.535,.282,lit?col:'#443549',ivory,.038);
    if('AG'.includes(k))gem(0,-.05,.19,.115,lit?ink:col);
    if('EP'.includes(k)){
      for(const d of [-1,1])gem(.14*d,-.05,.114,.151,lit?ink:col);
    }
    if('ep'.includes(k)){
      oval(0,-.052,.279,.143,null,lit?ink:col,.07);
    }
    if('TQ'.includes(k)){
      poly([-.198,-.18,.198,-.18,-.198,.07,.198,.07],lit?ink:col)
    }
    if(!lit&&'QGPp'.includes(k)){
      for(let j=-1;j<=1;j++) {
        const a=j*.256,b=a*.52;
        plate(a-.083,b-.85,.166,.934,.038,ink,col,.036);
        gem(a,b-.637,.067,.106,col)
      }
      line([-.42,-.66,.42,-.207],ink,.165);line([-.42,-.66,.42,-.207],col,.075);
    }
  }
  if('Rr'.includes(k)){
    const up=spike(i);
    gem(0,0,.82,.479,up?'#b6134e':'#5f253f','#ff8290',.045);
    c.save();c.scale(1,.57);
    circle(0,0,.532,null,'#fff5e9',.067,-PI/2,TAU*(1-clock.time%105/105)-PI/2);
    c.restore();
    for(const j of [-1,1,0]){
      const x=j*.244,y=j*.064;
      oval(x,y,.149,.083,ink);
      if(up){
        const h=j?.59:.832;
        poly([x-.122,y,x,y-h,x+.122,y],ruby,'#811643',.035);
        line([x-.091,y-.082,x,y-h],'#fff1ce',.037)
      }else gem(x,y,.078,.045,'#ff6c7e')
    }
  }
  if(k==='B'&&!open(i)){
    const a=clock.time/GROW;
    circle(0,-.091,.323,'#19334c',mint,.022);
    if(a>0)circle(0,-.091,.326,null,ivory,.064,-PI/2,TAU*a-PI/2);
    line([0,.082,0,-.214],mint,.041);
    leaf(0,-.027,-1,.181,mint);leaf(0,-.105,1,.193,mint);
  }
  if(tiles[i].to){
    c.save();c.rotate(tiles[i].to[0]===tiles[i].x?-.53:.53);
    for(const d of [-1,1])line([d*.161,-.16,d*.389,0,d*.161,.16],ink,.071);
    c.restore();
    if(docked(i))gem(0,0,.818,.47,null,ivory,.037)
  }
}
function bunny(t,dir,hop=0,ghost=false,blue=false){
  c.save();c.scale(dir,1);
  const white=blue?'#c2f7ff':ghost?'#f0bcff':'#fff4d4',dark=blue?'#23598c':ghost?'#613a95':'#362243';
  const red=blue?'#47c0ff':ghost?'#ab78e8':'#ff6440';
  const flutter=.075*sin(t*.106);
  const bob=.025*sin(t*.083);
  if(ghost){ c.globalAlpha=.77;aura(0,-.66,1.12,blue?'#71d4ffd0':'#c47fffe1') }
  // Long ears, a dark enamel visor and a scarf caught in the updraft.
  poly([-.18,-.53,-.54,-.514+flutter,-.874,-.77+flutter,-.808,-.559+flutter,-.939,-.478+flutter,-.582,-.27,-.151,-.321],red,dark,.047);
  line([-.696,-.461+flutter,-.645,-.409+flutter],'#ffb457',.061);
  for(const d of [-1,1])oval(.169*d,-.062+hop*.078*d,.133,.105,dark);
  c.translate(0,bob);
  poly([-.204,-.532,-.308,-.145,-.088,-.087,.237,-.116,.195,-.544],dark,dark,.057);
  poly([.092,-.477,-.031,-.196,.116,-.164,.201,-.312],white);
  oval(-.145,-.352,.229,.121,red,dark,.053);
  circle(-.274,-.32,.092,white,dark,.035);
  for(const d of [-1,1]){
    c.save();c.translate(d*.19,-.936);
    c.rotate(d*.21-.136-.1*hop);
    oval(0,-.249,.115,.384,white,dark,.061);
    oval(.01,-.3,.052,.237,'#f59f88'); c.restore()
  }
  oval(-.018,-.765,.446,.432,white,dark,.064);
  oval(.068,-.716,.37,.28,dark);
  for(const d of [-1,1]){
    oval(.089+.143*d,-.739,.042,.088,'#9bfff1');
    circle(.085+.143*d,-.775,.027,'#ffffff')
  }
  gem(-.246,-1.04,.126,.143,'#d5914d',dark,.038);
  gem(-.246,-1.04,.071,.081,ivory);
  line([-.286,-.481,-.126,-.435,.096,-.426,.235,-.465],dark,.174);
  line([-.286,-.481,-.126,-.435,.096,-.426,.235,-.465],red,.101);
  circle(.166,-.4,.07,gold,dark,.029);
  circle(.21,-.296,.085,white,dark,.045);
  c.restore();
}
function playerPos(state){
  const a=point(state.hero,state);
  if(state.dest<0)return {...a,hop:0}
  const b=point(state.dest,state),u=1-state.rest/HOP;
  return {px:a.px+(b.px-a.px)*u,py:a.py+(b.py-a.py)*u,hop:sin(PI*u)}
}
function scene(){
  if(!blocksReady)bakeBlocks();
  dockRails();
  const order=tiles.map((_,i)=>i).sort((a,b)=>point(a).py-point(b).py);
  order.forEach(chunk);
  order.forEach(i=>{
    const {px:x,py:y}=point(i);
    c.save();c.translate(x,y);c.scale(R,R);obstacle(i);
    if(i===s.shadow)bunny(s.tick,1,0,true);
    if(i===s.echo)bunny(s.tick,-1,0,true,true);
    c.restore()
  });
  const pos=playerPos(s);
  if(rewinding){
    for(let j=1;j<=4;j++){
      const st=history[history.length-j*5]; if(!st)continue;
      const p=playerPos(st);
      c.save();c.globalAlpha=.32-j*.056;
      c.translate(p.px,p.py-p.hop*R*.867);c.scale(R,R);bunny(st.tick,st.dir,p.hop);c.restore();
    }
  }
  c.save();c.translate(pos.px,pos.py);c.scale(R,R);
  oval(0,.03,.392-.167*pos.hop,.169-.09*pos.hop,'#36193b86');
  c.translate(0,-pos.hop*.867);
  if(s.fail){c.rotate(.3);aura(0,-.567,1.45,'#ff193aae')}
  bunny(s.tick,s.dir,pos.hop);
  c.restore();
}
