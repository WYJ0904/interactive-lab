let buttons=[];
function hit(name,x,y,w,h,value){
  buttons.push({name,x,y,w,h,value});
}
function glyph(name,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r);
  if(name==='menu'){
    for(const a of [-1,1])for(const b of [-1,1])gem(a*.432,b*.432,.359,.359,col)
  }else if(name==='retry'){
    circle(0,.02,.68,null,col,.16,-2.52,2.711);
    poly([-.855,-.82,-.797,-.15,-.195,-.47],col)
  }else if(name==='help'){
    label('?',0,.08,1.95,col,800,'center','Georgia,serif')
  }else if(name==='close'){
    line([-.565,-.565,.565,.565],col,.159);line([-.565,.565,.565,-.565],col,.159)
  }else if(name==='rewind'||name==='fast'){
    if(name==='rewind')c.scale(-1,1);
    for(const u of [-.721,.023])poly([u,-.647,u+.811,0,u,.647],col)
  }else if(name==='stop'){
    for(const u of [-.51,.17])plate(u,-.64,.34,1.28,.034,col)
  }else if(name==='local'){
    circle(0,0,.684,null,col,.102);
    gem(0,0,.351,.415,col);
    for(let j=0;j<4;j++){c.rotate(PI/2);line([0,.56,0,.918],col,.121)}
  }
  c.restore()
}
function small(name,x,y,r){
  circle(x,y,r,'#1b183cc7','#e7bc8a',U*1.02);
  glyph(name,x,y,r*.691,ivory);
  hit(name,x,y,Math.max(41*U,r*2),Math.max(41*U,r*2))
}
function hud(withTimer=true){
  if(compact)box(0,0,W,93*U,grad(0,0,0,93*U,'#171736a2','#17173600'));
  const y=compact?29*U:44*U;
  const start=compact?30*U:34*U;
  const end=W-(compact?92:0)*U;
  small('menu',start,y,17.5*U);
  label(String(level+1).padStart(2,'0'),start+29*U,y+1*U,30*U,ivory,600,'left','Georgia,serif');
  label('/15',start+66*U,y+5*U,15*U,'#f5d3ad',500,'left','Georgia,serif');
  label(stage.title,start+100*U,y+1*U,17*U,ivory,700,'left',sans,Math.max(54*U,end-start-220*U));
  small('retry',end-79*U,y,17.5*U);
  small('help',end-33*U,y,17.5*U);
  const gems=tiles.map((_,i)=>i).filter(i=>tiles[i].k==='*');
  gems.forEach((i,n)=>{
    const a=start+17*U*n;
    gem(a,y+33*U,5.3*U,8.5*U,collected(i)?gold:'#392b4b',gold,1.25*U);
    if(collected(i))glint(a,y+33*U,3.2*U,ivory);
  });
  const active=rewinding||s.rate!==1;
  if(active){
    const color=rewinding?violet:s.rate===0?aqua:gold;
    const txt=rewinding?'倒流 '+(history.length/60).toFixed(1)+' 秒':s.rate===0?'时间静止':'加速 ×3';
    const x=start+(gems.length*17+54)*U;
    plate(x-51*U,y+22*U,102*U,23*U,6*U,ink,color,1*U);
    label(txt,x,y+34*U,12*U,color)
  }
  if(stage.timer&&withTimer)timerBar()
}
function timerBar(){
  const x=W-(compact?208:116)*U,b=(compact?57:72)*U;
  box(x,b,97*U,7*U,ink,'#ffba7b',1*U);
  box(x,b,97*U*timer()/stage.timer,7*U,'#ff8c44');
}
function notes(){
  let text=stage.hint;
  if(level===0)text=complete()?'点青色光门，穿过日轮':'点金色晶石，沿石台连跳';
  if(s.shadow>=0&&level===6)text='影子压住了紫盘，去找光门';
  if(toastTicks)text=toast;
  if(choosing)text='点编号或按数字键，切换停住、加速、跟随';
  if(rewinding)text=history.length?'松手后从这里继续':'已回到记录起点，松手继续';
  if(s.fail)text='碰到机关了，按住「倒流」回到安全处';
  const y=compact?H-24*U:H-(W>H?129:158)*U;
  const x=compact?W*.5-38*U:W/2;
  const w=Math.min((compact?W-114*U:W-20*U),(text.length*14.5+58)*U);
  const col=s.fail?'#ffb2a4':choosing?aqua:ivory;
  plate(x-w/2,y-17*U,w,34*U,12*U,'#201933e8','#ce9c7966',1*U);
  for(const d of [-1,1])gem(x+(w*.5-12*U)*d,y,2.6*U,4*U,gold);
  label(text,x,y,14.1*U,col,600,'center',sans,w-35*U)
}
let rewindRing;
function drawRing(){
  if(history.length)circle(rewindRing.x,rewindRing.y,rewindRing.r,null,violet,2.64*U,-PI/2,-PI/2+TAU*history.length/LIMIT);
}
function controls(withRing=true){
  const y0=H-(W>H?74:98)*U;
  const d=Math.min(W*.228,89*U);
  const data=[
    ['rewind','按住倒流',violet,rewinding],
    ['stop',s.rate===0?'恢复':'停时',aqua,s.rate===0],
    ['fast',s.rate===3?'常速':'加速',gold,s.rate===3],
    ['local',choosing?'取消':'局部','#f5cfad',choosing]
  ];
  data.forEach(([name,title,col,on],i)=>{
    const x=compact?W-43*U:W/2+(i-1.5)*d;
    const y=compact?H*.49+(i-1.5)*H*.236:y0;
    const r=compact?22*U:Math.min(29.2*U,d*.345);
    c.save();
    if(s.fail&&i!==0)c.globalAlpha=.41;
    if(on||(s.fail&&i===0))aura(x,y,r*1.81,col+'a3');
    circle(x,y,r+2*U,'#0e1028','#a882708c',U);
    circle(x,y,r,on?col:grad(x,y-r,x,y+r,'#443457','#211c37'),col,1.4*U);
    circle(x,y,r-3.4*U,null,on?ink+'94':col+'60',.96*U);
    glyph(name,x,y,r*.562,on?ink:col);
    if(i===0){
      rewindRing={x,y,r:r+2.9*U};
      if(withRing)drawRing()
    }
    label(title,x,y+r+16.5*U,13.4*U,on?col:ivory,600);
    if(!compact&&W>=860)label(['R','空格','F','E'][i],x,y+r+34*U,11*U,'#cfb697',500);
    hit(name,x,y+7*U,compact?68*U:d*.92,compact?H*.23:88*U);
    c.restore()
  })
}
// Reuse two small strips in one surface. Live timer and rewind progress stay
// outside the cache. Landscape side controls and rewind labels use direct paint.
let interfaceSheet,interfaceKey='',hits;
function interfaceLayer(){
  if(compact||rewinding||H<300*U){hud();notes();controls();return}
  const key=[level,s.rate,s.gems,s.shadow,s.fail,choosing,toastTicks?toast:''].join('|');
  const top=Math.ceil(91*U*DPR),bottom=Math.ceil(181*U*DPR);
  const width=Math.ceil(W*DPR),offset=Math.round(H*DPR)-bottom;
  if(key!==interfaceKey){
    if(!interfaceSheet)interfaceSheet=doc.createElement('canvas');
    if(interfaceSheet.width!==width||interfaceSheet.height!==top+bottom){
      interfaceSheet.width=width;interfaceSheet.height=top+bottom;
    }
    c=interfaceSheet.getContext('2d');
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,width,top+bottom);
    c.lineCap='round';c.lineJoin='round';
    c.setTransform(DPR,0,0,DPR,0,0);
    hud(false);
    c.setTransform(DPR,0,0,DPR,0,top-offset);
    notes();controls(false);
    c=ctx;
    hits=buttons;interfaceKey=key;
  }
  buttons=hits;
  c.drawImage(interfaceSheet,0,0,width,top,0,0,width/DPR,top/DPR);
  c.drawImage(interfaceSheet,0,top,width,bottom,0,offset/DPR,width/DPR,bottom/DPR);
  if(stage.timer)timerBar();
  drawRing();
}
function badge(i){
  const p=point(i);
  return {x:p.px+.462*R,y:p.py+.388*R,r:clamp(R*.222,9*U,13*U)}
}
function modifiers(){
  let n=0;
  tiles.forEach((t,i)=>{
    if(!independent(i))return;
    n++;
    const speed=s.clocks[i].speed;
    if(!choosing&&speed===1)return;
    const {x,y,r}=badge(i);
    const col=speed===1?ivory:speed===0?aqua:gold;
    circle(x,y,r,ink,col,1.3*U);
    if(choosing)label(String(n),x,y+.03*r,r*1.35,col,700,'center','Arial,sans-serif');
    else glyph(speed===0?'stop':'fast',x,y,r*.69,col)
  })
}
function menu(){
  const u=Math.min(U,W/373,H/(panel==='menu'?408:418));
  const w=344*u, h=(panel==='menu'?360:386)*u;
  const x=W/2,y=H/2-h/2;
  box(0,0,W,H,'#0f0b29af');
  plate(x-w/2,y,w,h,22*u,grad(x,y,x,y+h,'#352649','#18172f'),gold,1.5*u);
  plate(x-w/2+6*u,y+6*u,w-12*u,h-12*u,19*u,null,'#d1a47955',u);
  small('close',x+w/2-32*u,y+32*u,14*u);
  if(panel==='menu'){
    label('时 序 图',x,y+40*u,22*u,ivory,700,'center',serif);
    label('已完成 '+stages.filter((_,i)=>cleared&(1<<i)).length+' / 15',x,y+74*u,13*u,gold);
    for(let j=0;j<15;j++){
      const X=x+(j%5-2)*58*u, Y=y+(126+Math.floor(j/5)*66)*u;
      const a=cleared&(1<<j), here=j===level;
      const col=here?ivory:a?aqua:'#daba9b';
      plate(X-24*u,Y-25*u,48*u,50*u,9*u,here?'#845c51':'#25203d',col,here?1.9*u:1*u);
      label(String(j+1).padStart(2,'0'),X,Y-3*u,19*u,col,700,'center','Georgia,serif');
      if(a)gem(X,Y+15*u,4*u,5.6*u,aqua);
      hit('load',X,Y,57*u,64*u,j)
    }
    label('轻点任意关卡进入',x,y+320*u,13*u,'#d6c0c2')
  }else{
    label(stage.title,x,y+40*u,21*u,ivory,700,'center',serif);
    let rows=[],part='';
    for(const ch of stage.tip){
      part+=ch;
      if(part.length>=19){rows.push(part);part=''}
    }
    if(part)rows.push(part);
    rows.forEach((str,j)=>label(str,x-140*u,y+(80+24*j)*u,14*u,gold,600,'left',sans,280*u));
    line([x-136*u,y+171*u,x+136*u,y+171*u],'#cfac8677',u);
    ['点石台连跳，收齐晶石后进入光门。','停时和加速对角色无效，再点恢复。','局部后点机关，切换停住、加速、跟随。','按住倒流，最多可回到 12 秒前。'].forEach((str,j)=>{
      label(str,x-140*u,y+(194+26*j)*u,13*u,ivory,500,'left',sans,280*u)
    });
    label('方向键移动  ·  R 倒流  ·  空格停时',x,y+326*u,12.5*u,aqua);
    label('F 加速  ·  E 局部  ·  Z 重试',x,y+348*u,12.5*u,aqua);
  }
}
function victory(){
  const u=Math.min(U,H/315,W/335),x=W/2,y=H/2,final=level===14;
  box(0,0,W,H,'#16103699');
  plate(x-148*u,y-115*u,296*u,230*u,28*u,grad(0,y-120*u,0,y+120*u,'#473157','#17152f'),gold,1.5*u);
  aura(x,y-91*u,80*u,'#ffcb615e');
  glint(x,y-96*u,22*u,ivory);
  label(final?'日轮重启':'穿越成功',x,y-43*u,25*u,ivory,700,'center',serif);
  label(final?'时序图已更新':'第 '+(level+2)+' 关  ·  '+stages[level+1].title,x,y-7*u,14*u,gold);
  plate(x-88*u,y+18*u,176*u,41*u,12*u,aqua);
  label(final?'查看时序图':'下一关',x,y+39*u,16*u,ink);
  hit(final?'menu':'next',x,y+39*u,182*u,47*u);
  label('重新挑战',x,y+84*u,14*u,ivory);
  hit('retry',x,y+85*u,137*u,39*u)
}
function draw(clean=false){
  if(!prepareViewport())return;
  heavens();scene();dust();
  if(clean)return;
  buttons=[];
  if(panel){menu();return}
  if(s.win){victory();return}
  modifiers();interfaceLayer();
  if(ripple){
    const u=(visualTime-ripple.start)/24;
    if(u>=1)ripple=null;
    else circle(ripple.x,ripple.y,7*U+21*u*U,null,'#fff8cf',2.5*(1-u)*U)
  }
}
