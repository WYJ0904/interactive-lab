// Offline marketing frames. No gameplay HUDs, downloaded artwork or external service.
const fs=require('fs'),path=require('path'),{join}=path,{chromium}=require('playwright');
const work=path.dirname(__dirname),books=[{"id":"cosmic","num":"05","folder":"05-Cosmic-Frontier","title":"宇宙边境","name":"Cosmic Frontier","source":"game.js","factory":"createCosmic","color":"#c6e7ff","ink":"#10162b","bg":"#080e21","accent":"#89dbff","tip":"轻点星空，发现下一颗行星","cta":"开启星际航程","label":"星图探索","promo":"输入 728416，去看云澜的金色星环","intro":"从星系间穿行到行星近旁，转动星球，收录新的世界。用相同的种子重访这片程序生成的幻想宇宙。"}];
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
