const {launch,open,save,out,wait,products,assert,path}=require('./qa.cjs');
const p=products[2];
// The independent deduction uses the evidence printed on the cards, not the answer table in app.js.
const shareTime = [19*60+52,20*60+7,20*60+4,19*60+58];
const parcels=[6,12,9], manifest=[12,6,9], blue=9;
const stop=24*60+2-4;
const scenarios = [
  {minutes:shareTime,actor:shareTime[2]>20*60+1&&shareTime[2]<shareTime[1]?1:-1,proof:[2,1]},
  {minutes:[17*60+16,17*60+8,17*60+22,17*60+2],actor:manifest.indexOf(blue),proof:[0,1]},
  {minutes:[stop,23*60+45,23*60+50,24*60+1],actor:stop<23*60+55?1:stop<24*60?0:2,proof:[2,0,1]}];
assert.equal(new Set(parcels).size,3);assert.equal(manifest.filter(x=>x===blue).length,1);
const calc=minutes=>minutes.map((_,i)=>i).sort((i,j)=>minutes[i]-minutes[j]);
async function play(browser,w,h,touch,free) {
  const q=await open(browser,p,w,h,touch?2:1,touch);
  const result={...q.result(),cases:[],free};
  const tap=async id=>{
    const s=await q.state(),b=s.hits.find(v=>v.id===id);
    assert.ok(b,id+' missing on '+s.stage+' '+s.hits.map(b=>b.id));
    await q.hit(b.x,b.y,id);
  };
  try{
    if(free){await tap('mode');assert.equal((await q.state()).mode,'free');}
    for(const [n,s] of scenarios.entries()){
      const timeline=calc(s.minutes);
      assert.equal((await q.state()).caseId,n);
      for(const i of [2,2,0,3,1])await tap('clue-'+i);
      assert.equal((await q.state()).found.length,4);
      await tap('timeline');for(const i of [...timeline].reverse())await tap('sort-'+i);
      assert.deepEqual((await q.state()).order,[]);
      for(const i of timeline)await tap('sort-'+i);
      assert.deepEqual((await q.state()).order,timeline);
      await tap('link');await tap('person-'+((s.actor+2)%3));
      for(const i of s.proof)await tap('proof-'+i);
      await tap('submit');assert.equal((await q.state()).stage,'link');
      await tap('person-'+s.actor);
      const replacement=[0,1,2,3].find(i=>!s.proof.includes(i));
      await tap('proof-'+s.proof[0]);await tap('proof-'+replacement);await tap('submit');
      assert.equal((await q.state()).stage,'link');
      await tap('proof-'+replacement);await tap('proof-'+s.proof[0]);
      await q.snap('path-'+w+'-'+(n+1)+'-link');
      await tap('submit');const closed=await q.state();assert.equal(closed.stage,'closed');
      await q.snap('path-'+w+'-'+(n+1)+'-closed');
      result.cases.push({case:n+1,timeline,actor:s.actor,proof:s.proof,stage:closed.stage,secondsLeft:closed.seconds,wrongOrderRejected:true,wrongPersonRejected:true,wrongEvidenceRejected:true});
      if(n<2)await tap('next');
    }
    await q.page.reload();await q.flush();await tap('cases');
    await q.snap('reload-'+w);
    const scores=await q.page.evaluate(()=>JSON.parse(localStorage.getItem('interactive.v1.03-archives.closed')));
    assert.equal(scores.filter(Boolean).length,3);assert(scores.every(n=>free?n===60001:n>0&&n<60001));
    result.scores=scores;q.verify();return result;
  }finally{await q.close()}
}
async function timed(browser){
  const q=await open(browser,p,390,844,2,true);
  const tap=async id=>{
    const box=(await q.state()).hits.find(i=>i.id===id);assert.ok(box,id);await q.hit(box.x,box.y,id);
  };
  try{
    assert.equal((await q.state()).seconds,60);
    await tap('clue-2');const start=Date.now();
    await tap('clue-0');await tap('cases');
    await q.page.waitForFunction(()=>window.__app.debug().stage==='timeout',null,{timeout:70000,polling:100});
    const elapsed=Date.now()-start;
    assert(elapsed>=58700&&elapsed<63000,elapsed);
    await q.snap('timeout'); await tap('mode');
    const state=await q.state();
    assert.equal(state.mode,'free');assert.equal(state.stage,'scene');assert.deepEqual(state.found,[2,0]);
    await tap('mode');assert.equal((await q.state()).stage,'cases');assert.equal((await q.state()).found.length,2);
    await tap('switchmode');const after=await q.state();
    assert.equal(after.mode,'challenge');assert.equal(after.found.length,0);assert.equal(after.seconds,60);
    q.verify();return {...q.result(),elapsed,retained:state.found,confirmedRestart:true};
  } finally{await q.close();}
}
(async()=>{
  const browser=await launch();
  try{
    const tests=await Promise.all([play(browser,390,844,true,false),play(browser,1366,768,false,true),timed(browser)]);
    save(path.join(out,p.id,'investigation.json'),{version:browser.version(),tests});
    console.log('three scenarios x two modes, counterexamples, wall time',tests[2].elapsed);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
