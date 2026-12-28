const fs=require('node:fs');
const source=fs.readFileSync('game.js','utf8');
const page=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Traffic Lab · AI 交通实验室</title>
<style>*{margin:0;padding:0}html,body,canvas{display:block;overflow:hidden;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;background:#44b8c4}</style>
</head><body><canvas aria-label="AI 交通实验室，道路交通模拟与建造"></canvas><script>
${source}
const surface=document.querySelector('canvas');
let game=null,last=0,viewW=0,viewH=0,viewD=0;
function fit(){
  const w=innerWidth,h=innerHeight,d=devicePixelRatio||1;
  // A WebView can expose a zero-sized surface while starting or rotating.
  // Leave room for the stacked controls on narrow displays before allocating.
  if(!(w>=120 && h>=(w>=540?120:240))){
    last=0;viewW=0;
    return false;
  }
  if(w!==viewW || h!==viewH || d!==viewD){
    if(game)game.resize(w,h,d);
    else game=createTrafficLab(surface,w,h,d);
    viewW=w;viewH=h;viewD=d;
  }
  return true;
}
function tick(t){
  // Recheck even without a resize event, and skip the suspended time interval.
  if(fit()){
    if(last)game.update((t-last)/1000);
    game.draw();last=t;
  }
  requestAnimationFrame(tick);
}
fit();
window.addEventListener('resize',fit);
document.addEventListener('visibilitychange',()=>{last=0;});
requestAnimationFrame(tick);
</script></body></html>`;
fs.writeFileSync('index.html',page);

