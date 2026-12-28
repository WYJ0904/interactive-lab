// Offline marketing frames. No gameplay HUDs, downloaded artwork or external service.
const fs=require('fs'),path=require('path'),{join}=path,{chromium}=require('playwright');
const work=path.dirname(__dirname),books=[{"id":"colony","num":"04","folder":"04-Ant-Colony","title":"蚂蚁文明","name":"Ant Colony","source":"game.js","factory":"createColony","color":"#dfef8b","ink":"#1e321e","bg":"#18291f","accent":"#ffb041","tip":"轻点林地，投放食物","cta":"进入蚁群实验","label":"生态模拟","promo":"撒下一粒食物，两窝蚂蚁会怎么选路？","intro":"放下食物，看第一只工蚁如何带回消息。改变障碍和信息素的挥发速度，观察两座巢穴争夺资源。"}];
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
