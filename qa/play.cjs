// All state reads are observation-only. Visible controls drive this playthrough at normal browser timer speed.
const assert=require('node:assert/strict');
module.exports=async ({p,id,width,height,mobile,state,check,save,tap,point,xy,key,drag,wait,visual,delay,world,roadPoint,setLight,data,timeMeasure})=>{
 const reload=async()=>{await p.reload();await visual();await delay(220)};
 const orient=async(w,h)=>{await p.setViewportSize({width:w,height:h});await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h]);await delay(260);await visual()};
 if(id==='traffic'){
  const opening=await state();check(opening.vehicles.length>0&&opening.time>0,'首屏车流已运行');
  if(!mobile)await key('Space');else await tap('pause');
  const a=await state();await delay(370);let s=await state();
  check(s.paused&&s.time===a.time,'暂停后模拟时间不变');
  await tap('speed');check((await state()).speed===2,'切换二倍速');
  await roadPoint(17);check((await state()).veil==='node','点击中心灯查看路口');
  await save('signal');
  await tap('ew',undefined,.69);await tap('ns',undefined,.025);
  await tap('ok');
  const light=(await state()).nodes[17];check(light.ew===18&&light.ns===3,'修改两个方向的绿灯秒数',[light.ew,light.ns]);
  await tap('flow');await tap('gain',undefined,.91);await tap('ok');
  check((await state()).gain>160,'调节交通需求');await tap('undo');
  check((await state()).gain===100,'撤销恢复流量');
  await tap('speed');await tap('pause');
  const win=await wait(x=>x.won,30000);
  check(win.completed>opening.completed&&win.dropped===0&&win.goal>=win.metrics.jam,'通过首关',{finished:win.completed,goal:win.goal,jam:win.metrics.jam});
  await save('won');
  await tap('scenes');await tap('scene5');
  check((await state()).edges.length===0,'自由建造清空道路');
  const b=await state();
  await drag(b.points[15],b.points[19]);await drag(b.points[2],b.points[32]);
  check((await state()).edges.length===10,'拖动建设横纵路网');
  await tap('tool2');await roadPoint(6);
  await tap('tool3');await roadPoint(17);
  await tap('tool4');await roadPoint(6);await tap('ok');
  let c=await state();
  check(c.nodes[6].kind==='light'&&c.nodes[17].kind==='ring'&&c.edges.length===14,'十字路、环岛与信号灯');
  await tap('tool5');await point((c.points[15][0]+c.points[16][0])/2,(c.points[15][1]+c.points[16][1])/2);
  check((await state()).edges.length===13,'删除一段道路');
  if(!mobile)await key('z');else await tap('undo');
  await tap('tool0');await wait(x=>x.created>0);await save('built');
  check((await state()).edges.length===14,'自由道路上自主发车');
  await tap('reset');await tap('confirm');check((await state()).edges.length===0,'重置自由模式');
 } else if(id==='chain'){
  const start=await state();check(start.parts.length===28,'预设装置有 28 个组件');
  if(mobile)await tap('play');else await key('Space');
  await wait(s=>s.hits>=7,13000);await save('fall');
  await tap('play');let s=await state();await delay(330);
  check(s.mode==='pause'&&(await state()).tick===s.tick&&s.contacts>0,'运行、碰撞、暂停与计时冻结',s.contacts);
  await tap('step');check((await state()).tick===s.tick+2,'单步推进两个 1/120 秒物理步');
  await tap('speed');check((await state()).speed===.5,'半速');await tap('speed');check((await state()).speed===.25,'四分之一速');
  await tap('speed');await tap('play');await wait(x=>x.wins>0,24500);await save('goal');
  s=await state();check(s.wins===1&&s.hits>=27,'首套装置通过真实连锁触发终点',{hits:s.hits,tick:s.tick});
  await tap('reset');check((await state()).tick===0,'一键回到设计态');
  if(!mobile)await orient(896,620);
  await tap('scenes');await tap('new');
  await drag(await xy('add','ball'),await world(72,113));await tap('done');
  await drag(await xy('add','rail'),await world(235,277));await tap('rotate');await tap('link');await point(...await world(72,113));
  s=await state();
  check(s.links.length===1&&s.parts.length===2&&s.parts[1].a>.5,'拖入、旋转、连接两件装置');
  await tap('copy');await tap('delete');check((await state()).parts.length===2,'复制与删除');await save('construct');
  await tap('files');await tap('save',0);
  const saved=(await state()).slots[0];check(saved===2,'本地存档记录零件数',saved);
  await reload();await tap('files');await save('slots');await tap('load',0);s=await state();
  check(s.parts.length===2&&s.links.length===1,'重新加载后仍保留连接与零件');
  if(mobile){await orient(844,390);await save('landscape');check((await state()).parts.length===2,'横竖屏切换保持内容')}
 } else if(id==='timefall'){
  let s=await state();check(s.level===0&&!s.panel&&s.tiles.some(t=>t.k==='*'),'直接进入第一关');
  await tap('*');await wait(x=>x.s.gems>0,12000);await save('crystal');await tap('X');await wait(x=>x.s.win,13000);
  await save('won');check((await state()).cleared>=1,'收晶石后第一关通关');
  if(mobile)await tap('next');else await key('Enter');
  check((await state()).level===1,'进入第二关');
  await tap('menu');await save('levels');await tap('load',2);
  if(mobile)await tap('stop');else await key('Space');
  const paused=await state();await delay(340);
  check(paused.s.rate===0&&(await state()).s.world===paused.s.world,'全局停时冻结环境');
  await tap('X');await wait(x=>x.s.win);check((await state()).s.win,'停时穿过尖刺');
  await tap('next');await tap('menu');await tap('load',4);
  if(mobile)await tap('fast');else await key('f');
  check((await state()).s.rate===3,'加速到三倍');await save('fast');
  await tap('menu');await tap('load',5);await tap('local');await tap('R');
  const st=await state(),i=st.tiles.findIndex(t=>t.k==='R');
  await delay(325);s=await state();
  check(st.s.clocks[i].time===s.s.clocks[i].time&&st.s.world!==s.s.world,'局部停时不冻结其他装置');
  await save('local');await tap('menu');await tap('load',6);
  await tap('E');await wait(x=>x.tiles[x.s.hero]?.k==='E'&&x.s.dest<0);
  const before=await state(),[mx,my]=await xy('rewind');
  if(mobile){
    const session=await p.context().newCDPSession(p);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:mx,y:my,id:4}]});
    await wait(x=>x.rewinding&&x.s.tick<before.s.tick-14,4200);await save('rewind');
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
  }else{
    await p.mouse.move(mx,my);await p.mouse.down();await wait(x=>x.rewinding&&x.s.tick<before.s.tick-14,4200);await p.mouse.up();
  }
  await visual();s=await state();
  check(!s.rewinding&&s.s.shadow>=0,'倒流后产生留影，角色可继续操作',{before:before.s.tick,after:s.s.tick,shadow:s.s.shadow});
  await save('shadow');
  if(mobile)await orient(844,390);
  await tap('X');await wait(x=>x.s.win,14000);check((await state()).s.win,'留影维持开关并通关');
  await reload();s=await state();check((s.cleared&(1<<6))>0,'历史过关标记保留');
 }else if(id==='colony'){
  const start=await state();check(start.colonies.length===2&&start.colonies.every(g=>g.delivered&&g.scent>0),'两个蚁群自主觅食并留下信息素');
  if(mobile)await tap('pause');else await key('p');
  const a=await state();await delay(240);check(a.paused&&(await state()).time===a.time,'暂停冻结生态');
  await tap('speed');await tap('speed');check((await state()).speed===4,'四倍速');
  await tap('tool','food');await point(width*.43,height*.62);check((await state()).food.length===a.food.length+1,'放置食物');
  const x=width*.49,y=height*.53;
  await tap('tool','stone');await point(x,y);check((await state()).obstacles.length===a.obstacles.length+1,'增加障碍');
  await tap('tool','remove');await point(x,y);check((await state()).obstacles.length===a.obstacles.length,'移除障碍');
  await tap('weather');await tap('climate',2);await tap('close');
  let s=await state();check(s.weather===2&&s.obstacles.some(o=>o.water),'降雨形成临时水域');
  await save('rain');await tap('pause');await wait(x=>x.time>a.time+15,16000);s=await state();
  check(s.colonies.some((c,i)=>c.delivered>a.colonies[i].delivered),'运行中可见搬运入库量增长');
  await tap('mode','observe');await tap('stats');await save('report');check((await state()).panel==='stats','自然观察及记录面板');await tap('close');
  await tap('mode','experiment');await tap('settings');await tap('quality',0);await tap('evaporation',4);
  await tap('startRed',32);await tap('startBlue',144);await save('lab');await tap('reset');
  s=await state();check(s.initial[0]===32&&s.initial[1]===144&&s.evaporation===4&&s.quality===0,'自定义初始蚁数、挥发率、性能');
  if(mobile){await orient(844,390);await save('landscape');check((await state()).initial[1]===144,'切换横屏保留初始配置')}
  else {await key('i');check((await state()).panel==='stats','键盘打开统计');await key('Escape')}
 }else if(id==='cosmic'){
  const a=await state(),level=n=>wait(x=>x.depth===n,19500);
  check(a.planet.name==='云澜'&&a.seed==='728416'&&a.total===152,'默认种子生成有限宇宙',{planet:a.planet.name,total:a.total});
  await tap('moon',0);check((await state()).dialog==='moon','选中卫星');await tap('close');
  await tap('report');check((await state()).dialog==='report','查看虚构行星环境');await save('report');await tap('close');
  await drag([width*.26,height*.37],[width*.58,height*.28]);const r=await state();
  check(Math.abs(r.rotation-a.rotation)>.1&&Math.abs(r.roll)>.02,'拖动旋转星球与倾斜视角');
  if(mobile){
   const session=await p.context().newCDPSession(p);
   const pair=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
   await pair('touchStart',[[155,342],[235,342]]);await pair('touchMove',[[102,342],[288,342]]);await pair('touchEnd',[]);await session.detach();
  }else{await p.mouse.move(width*.34,height*.45);await p.mouse.wheel(0,-480)}
  await wait(x=>x.zoom>1.6);await save('closeup');check((await state()).zoom>1.6,'双指或滚轮放大');
  await tap('out');await wait(x=>x.zoom===1);
  await tap('next');await level(3);await wait(x=>x.discovered>=2);await save('neighbor');
  await tap('journal');await save('journal');await tap('visit',0);await level(3);
  check((await state()).planet.id===0,'发现记录可回访');
  await tap('map');await level(2);await save('orbits');await tap('back');await level(1);await tap('back');await level(0);await save('galaxies');
  await tap('select',3);await level(1);await tap('select',2);await level(2);await tap('select',1);await level(3);
  const target=await state();check(target.galaxy!==a.galaxy&&target.star!==a.star&&target.discovered===3,'星图穿越星系、恒星与行星',target.selection);
  await tap('seed');await tap('inc',0);await tap('dec',5);await save('seed');await tap('apply');const other=await state();
  check(other.seed==='828415'&&other.discovered===1,'种子切换与独立图鉴');
  if(!mobile){await key('s');await p.keyboard.type('728416');await key('Enter')}
  else{await tap('seed');await tap('dec',0);await tap('inc',5);await tap('apply')}
  await wait(x=>x.seed===a.seed);const restore=await state();
  check(JSON.stringify(restore.planet)===JSON.stringify(a.planet)&&restore.discovered===3,'同种子星体数据完整复现');
  await reload();check((await state()).discovered===3,'重开浏览器页面保留发现');
  if(mobile){await orient(844,390);await save('landscape')}
  else{await key('m');await level(2);check((await state()).level===2,'键盘打开星图')}
 }
};
