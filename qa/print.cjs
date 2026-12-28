const {launch,fs,path,products,projectRoot}=require('./qa.cjs');
function loadApp(product) {
  const folder = path.join(projectRoot,product.id.slice(3),'src');
  const read = file => fs.readFileSync(path.join(folder,file),'utf8').replace(/^\uFEFF/,'');
  return (fs.existsSync(path.join(folder,'vendor.js')) ? read('vendor.js') + '\n;\n' : '') + read('app.js');
}

const art=[
  'resize,scene,bezel,bolt',
  'eye',
  'museum:t=>{seed=7133;museum(t)}',
  'screw,timber,sphere,cog,dominoFace,bearing,logo',
  'leafBug,bellBug,finBug,shine,paintSea:(w,h,d)=>{width=viewW=w;height=viewH=h;side=false;unit=1;field={x:0,y:0,w,h};background(d);ctx.drawImage(backdrop,0,0,w,h)}',
  'preset,tables,raster,shift:(s,x,y,w,h)=>{const d=3.2/(Math.min(w,h)*s.zoom);s.x+=(Math.cos(s.angle)*x+Math.sin(s.angle)*y)*d;s.y+=(Math.sin(s.angle)*x-Math.cos(s.angle)*y)*d},scatter:(w,h)=>{W=w;H=h;S=.87;stardust()}'
];
(async()=>{
 const args=process.argv.slice(2),all=args.length===0;
 const browser=await launch();
 try{
  for(const [i,p] of products.entries()){
    if(!all&&!args.includes(p.id))continue;
    const page=await browser.newPage({offline:true});
    await page.setContent('<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"></head><body style="margin:0"><canvas></canvas></body></html>');
    const script=loadApp(p).replace(/return \{resize,draw,down,move,up,cancel[^}]+\}/,'return {'+art[i]+'}');
    await page.addScriptTag({content:'(()=>{'+script+'\nwindow.engine=createApp;})();'});
    await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'posters.js'),'utf8')});
    const dir=path.join(__dirname,'results',p.id,'covers');
    fs.mkdirSync(dir,{recursive:true});
    for(const portrait of [true,false])for(const scale of [2,3]){
      const data=await page.evaluate(({n,portrait,scale})=>{
        const canvas=document.querySelector('canvas');
        drawPoster(canvas,window.engine,n,portrait,scale);
        return canvas.toDataURL('image/jpeg',.965).split(',')[1];
      },{n:i+1,portrait,scale});
      const stem=(portrait?'mobile':'desktop')+(scale===2?'':'-hd')+'.jpg';
      fs.writeFileSync(path.join(dir,stem),Buffer.from(data,'base64'));
      if(scale===2){
        const f=path.join(__dirname,'results','art-check');fs.mkdirSync(f,{recursive:true});
        await page.setViewportSize({width:portrait?720:1280,height:portrait?1280:720});
        await page.screenshot({path:path.join(f,p.id+'-'+(portrait?'p':'h')+'.png')});
      }
    }
    console.log(p.id,'four renders');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
