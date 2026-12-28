const {launch,open,save,out,wait,products,assert,path,fs}=require('./qa.cjs');
const {PNG}=require('pngjs');
async function reaction(browser,w,h,touch) {
 const p=products[0],q=await open(browser,p,w,h,touch?2:1,touch);
 const result={...q.result(),modes:[],browser:browser.version()};
 const tap=async(id)=>{const s=await q.state();const pt=s.controls[id];assert(pt,id+' unavailable on '+s.phase);await q.hit(pt.x,pt.y,id)};
 const phase=async(expected)=>await q.page.waitForFunction(expect=>window.__app.debug().phase===expect,expected,{timeout:11000});
 const collect=async(index)=>{
   await phase('go');
   const s=await q.state();
   if(s.target){
     if(index===0){
       const missX=s.target.x>w/2?w*.11:w*.89;
       await q.hit(missX,h*.53,'miss');
       assert.equal((await q.state()).phase,'go');
     }
     assert(s.target.x>=s.target.r&&s.target.y>=s.target.r&&s.target.x+s.target.r<=w&&s.target.y+s.target.r<=h);
   }
   const point=s.controls.hit;
   if(index===0)await q.snap('signal-'+w+'-'+s.mode);
   await wait(120+index*14);
   await q.hit(point.x,point.y,'sample');
   const state=await q.state();
   assert.equal(state.count,index+1);
   const value=state.last.at(-1);
   const stamp=await q.page.evaluate(()=>window.lastInputTime);
   assert(Math.abs(stamp-s.signalAt-value)<1,'timing should be event minus displayed frame');
   return {value,signal:s.signalAt,input:stamp,target:s.target};
 };
 try{
  await q.page.evaluate(()=>{document.addEventListener('pointerdown',e=>window.lastInputTime=e.timeStamp,true)});
  assert.equal((await q.state()).phase,'ready');
  await tap('start');await phase('wait');await q.hit(w/2,h/2,'jump-start');
  assert.equal((await q.state()).phase,'early');assert.equal((await q.state()).stats.single.count,0);
  await q.snap('too-fast-'+w);
  for(const [mode,n] of [['single',1],['five',5],['streak',3],['target',5]]){
    await tap(mode);await tap('start');await phase('wait');const rows=[];
    for(let i=0;i<n;i++){
      if(mode==='five'&&i===1){await phase('wait');await q.hit(w/2,h/2,'early-mid-series');await phase('retry');
        assert.equal((await q.state()).count,1);await tap('start');}
      rows.push(await collect(i));
    }
    if(mode==='streak'){await phase('wait');await q.hit(w/2,h/2,'end-streak');}
    await phase('result');
    const r=await q.state(),times=rows.map(row=>row.value);
    assert.equal(r.fastest,Math.min(...times));
    assert(Math.abs(r.average-times.reduce((a,b)=>a+b,0)/n)<.001);
    assert.equal(r.stats[mode].count,n);
    assert.equal(r.stats[mode].best,mode==='streak'?3:r.average);
    if(mode==='target')assert.equal(new Set(rows.map(v=>v.target.x)).size,n);
    result.modes.push({mode,rows,mean:r.average,min:r.fastest,best:r.stats[mode].best});
    await q.snap('result-'+w+'-'+mode);
  }
  // Keep sharing inside the test context. Never invoke a real recipient.
  await q.page.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async obj=>{window.receipt=obj}})});
  await tap('share');assert.equal((await q.state()).sheet,'share');
  const shared=await q.page.evaluate(()=>window.receipt);assert(shared.text.includes('追靶')&&!/全网|击败|排名/.test(shared.text));
  await q.snap('share-'+w);
  const dl=q.page.waitForEvent('download',{timeout:12000});
  await tap('save');const png=await dl;const card=PNG.sync.read(fs.readFileSync(await png.path()));
  result.card=[card.width,card.height];assert(card.height>=800&&card.width>480);
  await tap('close');await tap('records');await q.snap('history-'+w);await tap('close');
  const records=(await q.state()).stats;
  await q.page.reload();await q.flush();assert.deepEqual((await q.state()).stats,records);result.reloaded=true;
  if(!touch){
    await q.page.keyboard.press('Space');await phase('wait');
    await q.page.setViewportSize({width:w-40,height:h-30});await phase('paused');
    await q.page.keyboard.press('Escape');await phase('ready');
    await q.page.keyboard.press('Enter');await phase('go');await wait(190);await q.page.keyboard.press('Enter');await phase('result');
    result.keyboard=true;result.resized=true;
  }
  q.verify();
 }finally{save(path.join(q.dir,'timing-'+w+'.json'),result);await q.close()}
 return result;
}
async function illusion(browser,w,h,touch){
 const p=products[1],q=await open(browser,p,w,h,touch?2:1,touch);
 const truths=[1,1,2,0,0,1,1,0,1,0,1,0];
 const result={...q.result(),rounds:[],browser:browser.version()};
 const tap=async(id)=>{const s=await q.state();const pt=s.controls.find(v=>v.id===id);assert(pt,id+' unavailable in '+s.phase+' level '+s.level);await q.hit(pt.x,pt.y,id)};
 try{
  for(let i=0;i<12;i++){
    const before=await q.state();
    assert.equal(before.phase,'guess');assert.equal(before.level,i+1);assert.equal(before.solved,i);
    assert(!before.controls.some(b=>['art','next','slider'].includes(b.id)));
    const qid=touch?truths[i]:(truths[i]+1)%before.options.length;
    await q.snap('quiz-'+w+'-'+i);
    await tap('answer'+qid);
    const locked=await q.state();assert.equal(locked.phase,'verify');assert.equal(locked.choice,qid);
    assert.equal(locked.solved,i);assert(!locked.controls.some(b=>b.id.startsWith('answer')));
    const {start:a,end:b}=locked.verification,mid=(a.x+b.x)/2;
    await q.drag(a.x,a.y,mid,a.y,6);const half=await q.state();
    assert(half.progress>.38&&half.progress<.62);assert.equal(half.phase,'verify');assert.equal(half.solved,i);
    await q.drag(mid,a.y,b.x,b.y,6);
    const after=await q.state();assert.equal(after.phase,'result');assert.equal(after.solved,i+1);
    assert.equal(after.score,touch?i+1:0);
    await q.snap('reveal-'+w+'-'+i);
    const probe=after.verification;
    await q.drag(probe.end.x,probe.end.y,probe.start.x,probe.start.y,4);assert((await q.state()).progress<.05);
    await q.drag(probe.start.x,probe.start.y,probe.end.x,probe.end.y,5);assert((await q.state()).progress>.98);
    result.rounds.push({level:i+1,choice:qid,answer:after.answer,half:half.progress,score:after.score});
    await tap('next');
  }
  assert.equal((await q.state()).mode,'summary');await q.snap('summary-'+w);
  await tap('review');await tap('level11');assert.equal((await q.state()).level,11);
  await q.page.reload();await q.flush();assert.equal((await q.state()).solved,12);
  result.reloaded=true;q.verify();
 }finally{save(path.join(q.dir,'verify-'+w+'.json'),result);await q.close()}
 return result;
}
(async()=>{
 const browser=await launch();try{
   const name=process.argv[2]||'both';
   for(const [kind,workflow] of [['reaction',reaction],['illusion',illusion]]){
     if(name!=='both'&&name!==kind)continue;
     for(const [w,h,touch] of [[390,844,true],[1366,768,false]]){
       const result=await workflow(browser,w,h,touch);
       console.log(kind,w,'pass',result.events.length,'inputs',result.reloaded,'clean',!result.errors.length);
     }
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
