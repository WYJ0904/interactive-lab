// Offline marketing frames. No gameplay HUDs, downloaded artwork or external service.
const fs=require('fs'),path=require('path'),{join}=path,{chromium}=require('playwright');
const work=path.dirname(__dirname),books=[{"id":"timefall","num":"03","folder":"03-Timefall","title":"时间控制","name":"Timefall","source":"timefall.js","factory":"createTimefall","color":"#ffd488","ink":"#271b3d","bg":"#1c1839","accent":"#9df6ea","tip":"轻点石台，收集晶石","cta":"踏入时间之门","label":"时序解谜","promo":"让整座遗迹停下，只给一块石台加速","intro":"带着晶石穿过十五座浮空遗迹。让时间暂停、加速或倒流，给不同机关安排自己的节奏。"}];
const ids=process.argv.slice(2);
const out=join(__dirname,'rendered');
fs.mkdirSync(out,{recursive:true});
function gameCode(p,port){
  let s=fs.readFileSync(join(work,'web',p.source),'utf8');
  if(p.id==='traffic'){
    s=s.replace('scale=Math.min(w/(rot?7.05:5.08),h/(rot?5.08:7.05));','scale='+ (port?.94:.81)+'*Math.min(w/(rot?7.05:5.08),h/(rot?5.08:7.05));');
    s=s.replace('cx:x+w/2,cy:y+h/2','cx:x+w*'+(port?.50:.692)+',cy:y+h*'+(port?.628:.50));
  }
  if(p.id==='colony')s=s.replace('return {draw,update,resize,action,state};','return {draw,update,resize,action,state,coverAnt:ant};');
  if(!port&&p.id==='timefall'){
    s=s.replace('ox=roomW/2-R*','ox=roomW*.695-R*');
    s=s.replace("skyX=compact?W*.26:W*.5;",'skyX=W*.672;');
    s=s.replace('R=Math.max(R,12);Y=R*.59;','R=Math.max(R,12)*.91;Y=R*.59;');
    s=s.replace('oy=H*(compact?.52:W>H?.49:.535)','oy=H*.615');
  }
  return s;
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
   for(const p of books.filter(p=>!ids.length||ids.includes(p.id))){
     for(const port of [true,false]){
       const page=await browser.newPage({viewport:{width:1280,height:1280},offline:true});
       const errors=[];page.on('pageerror',e=>errors.push(e.message));
       const source=gameCode(p,port),render=fs.readFileSync(join(__dirname,'cover-art.js'),'utf8');
       await page.setContent('<!doctype html><meta charset=utf-8><body><script>'+source.replaceAll('</script','<\\/script')+'\n'+render+'<\/script>');
       for(const z of [1,1.5]){
         const b=await page.evaluate(([item,portrait,ratio])=>composePoster(item,portrait,ratio).toDataURL('image/png').split(',')[1],[p,port,z]);
         const file=p.id+'-'+(port?'mobile':'pc')+(z>1?'-hd':'')+'.png';
         fs.writeFileSync(join(out,file),Buffer.from(b,'base64'));console.log(file,Math.round(b.length*3/4096)+' KB');
       }
       await page.close();if(errors.length)throw Error(errors.join(';'));
     }
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
