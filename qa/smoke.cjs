const assert = require('node:assert/strict');
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
 const root=path.resolve(__dirname,'..');
 const files=fs.readdirSync(root).map(d=>path.join(root,d,'index.html')).filter(p=>fs.existsSync(p));
 assert.equal(files.length,11);
 const browser=await chromium.launch({executablePath:process.env.CHROME_EXE});
 try{
  for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
   const touch=viewport.width<600;
   const ctx=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,offline:true});
   for(const file of files){
    const p=await ctx.newPage();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await p.goto(pathToFileURL(file).href);
    const canvas=p.locator('canvas').first();
    await canvas.waitFor({state:'visible'});
    const box=await canvas.boundingBox();
    assert.ok(box.width>0&&box.height>0);
    if(touch)await canvas.tap();else await canvas.click();
    await p.reload();
    await canvas.waitFor({state:'visible'});
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    assert.deepEqual(errors,[]);
    console.log(path.basename(path.dirname(file)),viewport.width,'OK');
    await p.close();
   }
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
