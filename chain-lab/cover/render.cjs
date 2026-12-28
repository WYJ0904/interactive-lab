// Offline marketing frames. No gameplay HUDs, downloaded artwork or external service.
const fs=require('fs'),path=require('path'),{join}=path,{chromium}=require('playwright');
const work=path.dirname(__dirname),books=[{"id":"chain","num":"02","folder":"02-Chain-Lab","title":"无限连锁反应","name":"Chain Lab","source":"core.js","factory":"createChainLab","color":"#ff9253","ink":"#121e30","bg":"#0e1e30","accent":"#58f2d7","tip":"轻点弹珠，启动连锁","cta":"搭建我的装置","label":"机械沙盒","promo":"第一颗弹珠落下，能把最后一块骨牌推倒吗？","intro":"从弹珠、杠杆到滑轮，拼起一条会动的机关。按下启动，或用慢动作逐步看清每一次碰撞。"}];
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
