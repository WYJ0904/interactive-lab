const {launch,open,save,out,wait,products,assert,path,fs}=require('./qa.cjs');
const {PNG}=require('pngjs');
async function metric(q,seconds=5){
 return q.page.evaluate(seconds=>new Promise(resolve=>{
  const start=performance.now(),initial=window.__painted;let last=start;const samples=[];
  function loop(){const t=performance.now();samples.push(t-last);last=t;
   if(t-start<seconds*1000)requestAnimationFrame(loop);
   else{
    const sec=(t-start)/1000;samples.sort((a,b)=>a-b);
    resolve({elapsed:+sec.toFixed(3),paints:window.__painted-initial,paintFps:+((window.__painted-initial)/sec).toFixed(1),raf:samples.length,rafPerSecond:+(samples.length/sec).toFixed(1),p95ms:+samples[Math.floor(samples.length*.95)].toFixed(2),over50ms:samples.filter(d=>d>50).length});
   }
  }requestAnimationFrame(loop);
 }),seconds);
}
async function physical(q,log){
 const item=async id=>{const h=(await q.state()).controls.find(c=>c.id===id);assert(h,'control '+id);return h};
 const tap=async id=>{const b=await item(id);await q.hit(b.x,b.y,id)};
 const state=async()=>{const s=await q.state();assert(s.count<=80);for(const o of s.objects)assert([o.x,o.y,o.bx,o.by,o.angle,o.speed].every(Number.isFinite),'nonfinite body');return s};
 const cases=[];
 const baseline=await state();assert.equal(baseline.scene,0);assert(!baseline.running);
 await tap('play');
 const check=await q.page.evaluate(()=>new Promise(resolve=>{
  let wheel=0,lever=0,shot=500,fallen=0,when=performance.now(),steps=0,firstFall=null;const samples=[];
  function sample() {
   const v=window.__app.debug();
   steps=v.steps;
   const n=v.objects.filter(b=>b.kind==='domino'&&Math.abs(b.angle)>.72).length;
   if(n>0&&firstFall===null)firstFall=steps/120;
   fallen=Math.max(fallen,n);
   wheel=Math.max(wheel,Math.abs(v.objects.find(b=>b.kind==='wheel').angle));
   lever=Math.max(lever,Math.abs(v.objects.find(b=>b.kind==='lever').angle));
   shot=Math.min(shot,v.objects.filter(b=>b.kind==='ball')[2].by);
   if(steps>=900||performance.now()-when>30000)resolve({fallen,firstFall,wheel,lever,shot,steps,elapsed:performance.now()-when});
   else requestAnimationFrame(sample);
  }sample();
 }));
 log.chain=check;assert.equal(check.fallen,7);assert(check.wheel>1&&check.lever>.14&&check.shot<356);
 await q.snap('domino-collapse-'+log.width);await tap('play');const paused=(await state()).steps;
 await wait(300);assert.equal((await state()).steps,paused);
 await tap('step');assert.equal((await state()).steps,paused+2);
 await tap('speed');assert.equal((await state()).speed,.25);
 await tap('play');await wait(1380);await tap('play');
 const slow=(await state()).steps-paused-2;assert(slow>=15&&slow<100,'slow steps '+slow);log.slowSteps=slow;
 await tap('speed');await tap('reset');const s=await state();assert.equal(s.steps,0);
 const bob=s.objects[0];await q.drag(bob.x,bob.y,s.stage.x+130*s.stage.s,s.stage.y+132*s.stage.s);
 const dragged=(await state()).objects[0];assert(dragged.bx>bob.bx+45);assert(Math.abs(Math.hypot(dragged.bx-130,dragged.by-32)-100)<.01);log.constraint=dragged;
 if(!s.settings)await tap('settings');
 for(const id of ['g','mass','grip','bounce','spring']){
   const b=await item(id);await q.drag(b.x,b.y,id==='g'?b.left:b.right,b.y,5);
 }
 const params=await state();log.params=params.cfg;
 assert.deepEqual(params.cfg,{g:0,mass:5,grip:1,bounce:1,spring:7});
 assert(Math.abs(params.objects[0].mass/bob.mass-5)<.001);
 await q.snap('settings-'+log.width);
 if(params.controls.some(b=>b.id==='default'))await tap('default');await tap('settings');
 assert.deepEqual((await state()).cfg,baseline.cfg);
 for(const i of [1,2,3]){
   await tap('scene'+i);let sc=await state();assert.equal(sc.scene,i);assert.equal(sc.steps,0);
   await tap('play');await wait(600);sc=await state();assert(sc.steps>6);
   await q.snap('preset-'+log.width+'-'+i);cases.push([i,sc.count,sc.links,sc.steps]);await tap('play');
 }
 log.presets=cases;
 await tap('reset');const base=(await state()).count;
 await tap('ball');await tap('box');await tap('domino');assert.equal((await state()).count,base+3);
 await tap('undo');assert.equal((await state()).count,base+2);
 for(let i=base+2;i<82;i++)await tap(['ball','box','domino'][i%3]);
 const full=await state();assert.equal(full.count,full.limit);
 await tap('play');await wait(650);
 const body=(await state()).objects.find(b=>b.kind==='ball');
 await q.drag(body.x,body.y,full.stage.x+185*full.stage.s,full.stage.y+158*full.stage.s,12);
 log.pressure=await metric(q,6);const end=await state();assert.equal(end.count,80);
 const escaped=end.objects.filter(o=>o.bx<0||o.by<0||o.by>480||o.bx>360);
 assert.deepEqual(escaped,[]);log.pressure.bodies=end.count;log.pressure.steps=end.steps;log.pressure.escaped=escaped.length;
 await q.snap('ceiling-'+log.width);
 await tap('reset');assert.equal((await state()).count,base);assert.equal((await state()).steps,0);
}
async function life(q,log){
 const tap=async id=>{const s=await q.state(),c=s.controls[id];assert(c,id+' '+s.panel+' '+Object.keys(s.controls));await q.hit(c.x,c.y,id)};
 const inspect=async()=>{const s=await q.state(),v=s.stats,n=v.population.reduce((a,b)=>a+b,0);
   assert.equal(n,29+v.born-v.died,'conservation of individuals');
   assert.equal(v.died,v.aged+v.starved+v.hunted);assert(n>=0&&n<=s.limits.animals&&v.food>=0&&v.food<=s.limits.food);
   assert(v.traits.flat().every(n=>n===null||Number.isFinite(n)));return s};
 await tap('pause');const init=await inspect();assert(init.paused);await wait(420);assert.equal((await inspect()).tick,init.tick);
 await q.hit(init.sample.x,init.sample.y,'observe');const o=await inspect();assert(o.selected?.alive&&o.panel==='observe');log.genes=o.selected.genes;await q.snap('creature-'+log.width);
 await tap('close');const pond=await inspect();await q.hit(pond.empty.x,pond.empty.y,'feed');
 const fed=await inspect();assert(fed.stats.fed>0);const a=fed.field;
 await q.drag(a.x+a.w*.18,a.y+a.h*.33,a.x+a.w*.88,a.y+a.h*.8,10);
 assert((await inspect()).stats.fed>fed.stats.fed);
 for(let i=1;i<4;i++){await tap('metric'+i);assert.equal((await inspect()).metric,i);}
 await q.snap('genes-'+log.width);
 if(pond.controls.environment)await tap('environment');
 for(const i of [0,1,2]){
   const slider=(await inspect()).controls['slider'+i];assert(slider,'environment bar '+i);
   await q.drag(slider.x,slider.y,slider.x+slider.w*.48,slider.y,7);
 }
 const adjusted=await inspect();assert(adjusted.settings.every((v,i)=>v!==init.settings[i]));log.changed=adjusted.settings;
 await q.snap('environment-'+log.width);await tap('defaults');assert.deepEqual((await inspect()).settings,init.settings);
 if(pond.controls.environment)await tap('environment');
 await tap('seed');const d=await inspect();assert(d.editing);
 await tap('plus0');await tap('minus1');const number=Number((await inspect()).pendingSeed);assert.notEqual(number,init.seed);
 await tap('apply');const newWorld=await inspect();assert.equal(newWorld.seed,number);
 await tap('seed');await tap('random');assert.notEqual(Number((await inspect()).pendingSeed),number);await tap('cancelSeed');
 assert.equal((await inspect()).seed,number);await tap('restart');assert.equal((await inspect()).seed,number);
 for(const speed of [1,2,5,10]){await tap('speed'+speed);assert.equal((await inspect()).speed,speed);}
 const start=await inspect();log.stress=await metric(q,8);const end=await inspect();
 assert(end.tick>start.tick+350,'fast-forward failed');assert(end.stats.born>0&&end.stats.died>0&&end.stats.hunted>0);
 assert(end.stats.generation>1&&end.stats.mutations>0);assert(end.series<=91);
 log.stress.seed=end.seed;log.stress.deltaSteps=end.tick-start.tick;log.stress.stats=end.stats;
 await q.snap('selection-'+log.width);
}
async function fractal(q,log,cpu){
 const tap=async id=>{const b=(await q.state()).buttons[id];assert(b,id+' unavailable');await q.hit(...b,id)};
 const ready=async()=>q.page.waitForFunction(()=>window.__app.debug().ready,undefined,{timeout:55000});
 await ready();const init=await q.state();log.renderer=init.render;assert(!init.gpuFault,'GPU failure '+init.gpuFault);
 if(cpu)assert.equal(init.render,'CPU 64');
 const {width:w,height:h}=log;
 await q.drag(w*.5,h*.42,w*.6,h*.52,7);await ready();const moved=await q.state();
 assert(moved.x!==init.x||moved.y!==init.y);
 if(log.touch){
   await q.sendTouch('Start',[[w*.4,h*.47],[w*.6,h*.47]]);
   for(let i=1;i<=8;i++)await q.sendTouch('Move',[[w*(.4-.0125*i),h*.47],[w*(.6+.0125*i),h*.47]]);
   await q.sendTouch('End',[]);await ready();log.pinch=(await q.state()).zoom/moved.zoom;assert(Math.abs(log.pinch-2)<.02);
 }else{
   await q.page.mouse.move(w*.5,h*.5);await q.page.mouse.wheel(0,-186);await wait(200);await ready();const s=await q.state();
   assert(s.zoom>moved.zoom);assert(Math.abs(s.x-moved.x)<1e-10&&Math.abs(s.y-moved.y)<1e-10);log.wheel=s.zoom/moved.zoom;
 }
 await tap('favorite');const stored=await q.state();assert.equal(stored.stars,1);
 await q.page.reload();await q.flush();await ready();await tap('stars');await tap('restore0');await ready();
 const restore=await q.state();for(const k of ['scene','x','y','zoom','angle','phase','density'])assert.equal(restore[k],stored[k]);
 await tap('stars');await tap('remove0');assert.equal((await q.state()).stars,0);await tap('close');
 log.restored=true;
 await tap('focus');assert((await q.state()).focus);await q.hit(w*.5,h*.42,'back');assert(!(await q.state()).focus);
 await tap('home');await ready();
 await tap('auto');let auto1=await q.state();log.motion=await metric(q,6);let auto2=await q.state();
 assert(auto2.auto&&auto1.zoom!==auto2.zoom);await tap('auto');await ready();assert(!(await q.state()).auto);
 log.views=[];
 for(const n of (cpu?[0,2,4,6]:[0,1,2,3,4,5,6,7,8])){
   const started=Date.now();await tap('atlas');await tap('view'+n);await ready();const s=await q.state();assert.equal(s.scene,n);
   const preview=PNG.sync.read(fs.readFileSync(await q.snap('space-'+w+'-'+n)));
   const colors=new Set();for(let y=Math.floor(h*.22);y<h*.65;y+=5)for(let x=20;x<w-30;x+=5)colors.add(preview.data.readUInt32BE((y*w+x)*4));
   assert(colors.size>55,'too few colors in view '+n);
   log.views.push({n,kind:s.kind,zoom:s.zoom,render:s.render,ms:Date.now()-started,colors:colors.size});
 }
 if(!cpu){
  assert.equal(new Set(log.views.map(v=>v.kind)).size,6);
  await tap('atlas');await tap('view1');await tap('tune');await tap('a');await tap('b');await tap('quality');
  const tuned=await q.state();assert(Math.abs(tuned.a)<.03&&Math.abs(tuned.b)<.03);assert(tuned.quality>1);
  await tap('defaults');await tap('close');await tap('color');await tap('palette3');await tap('density');assert.equal((await q.state()).pal,3);
  await tap('close');await tap('atlas');await tap('view0');await ready();await tap('photo');await tap('cancelPhoto');
  assert.equal((await q.state()).photo,null);
  const dl=q.page.waitForEvent('download',{timeout:90000});await tap('photo');const file=await dl;
  const img=PNG.sync.read(fs.readFileSync(await file.path()));assert.equal(Math.max(img.width,img.height),2560);
  log.export=[img.width,img.height];await file.saveAs(path.join(q.dir,'export-'+w+'.png'));
 }
 await tap('atlas');await tap('view6');await ready();
 await q.page.mouse.move(w*.5,h*.5);
 // Wheel deltas are CSS-pixel values. At DPR 2, Chrome can report half the
 // requested physical delta. Drive to each boundary and require the exact limit.
 let inward=0,outward=0;
 for(;inward<64&&(await q.state()).zoom<1e10;inward++){await q.page.mouse.wheel(0,-520);await q.flush()}
 await wait(200);await ready();const deep=await q.state();assert.equal(deep.zoom,1e10);assert.equal(deep.render,'CPU 64');
 log.deep={zoom:deep.zoom,render:deep.render,x:deep.x,y:deep.y};await q.snap('depth-'+w);
 for(;outward<80&&(await q.state()).zoom>.25;outward++){await q.page.mouse.wheel(0,520);await q.flush()}
 log.wheelEvents={inward,outward};
 await wait(200);await ready();assert.equal((await q.state()).zoom,.25);
 await tap('home');await ready();assert.equal((await q.state()).zoom,128000);
}
const jobs={'04-physics':physical,'05-evolab':life,'06-fractal':fractal};
(async()=>{
 const args=process.argv.slice(2);
 const cpu=args.includes('cpu');const browser=await launch(false,cpu?['--disable-webgl']:[]);
 try{
  for (const p of products.filter(p=>args.includes(p.id))){
   const sizes=cpu?[[360,760,true]]:args.includes('desktop')?[[1366,768,false]]:args.includes('mobile')?[[390,844,true]]:[[390,844,true],[1366,768,false]];
   for(const [w,h,touch] of sizes){
    const q=await open(browser,p,w,h,touch?2:1,touch);
    const log={...q.result(),version:browser.version(),cpuOnly:cpu,pass:false};
    try{await jobs[p.id](q,log,cpu);q.verify();log.pass=true;
     console.log(p.id,w,'passed',JSON.stringify(log.pressure||log.stress||log.motion).slice(0,240));
    }catch(e){console.error(p.id,w,String(e.stack).slice(0,720));log.failed=String(e.stack);log.last=await q.state();await q.snap('failure-'+w);process.exitCode=1;}
    finally{save(path.join(q.dir,'lab-'+w+'.json'),log);await q.close()}
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
