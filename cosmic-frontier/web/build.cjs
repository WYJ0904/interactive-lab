const fs = require('node:fs');
const source=fs.readFileSync(__dirname+'/game.js','utf8');
fs.writeFileSync(__dirname+'/index.html',`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="openplay-orientation" content="portrait">
<title>Cosmic Frontier · 宇宙边境</title>
<style>
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#030617;touch-action:none}
canvas{display:block;width:100%;height:100%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
</style>
</head>
<body>
<canvas aria-label="宇宙边境，程序生成的虚构宇宙"></canvas>
<script>
${source}
const canvas=document.querySelector('canvas');
canvas.getContext('2d',{alpha:false});
let game,prev,lastWidth=0,lastHeight=0,lastDpr=0,storedRevision=-1,allowStore=true;
const saveKey='cosmic-frontier-v1';
function fit(){
  const w=innerWidth,h=innerHeight;
  // A WebView can report a collapsed viewport during startup or rotation.
  // Defer the whole frame until the scene has room for its rounded paths.
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<32||h<32) {
    prev=0;lastWidth=0;return false;
  }
  const ratio=window.devicePixelRatio;
  const d=Number.isFinite(ratio)&&ratio>0?Math.min(2,ratio):1;
  if(lastWidth===w&&lastHeight===h&&lastDpr===d)return true;
  lastWidth=w;lastHeight=h;lastDpr=d;
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  if(game)game.resize(w,h,d);
  else {
    game=createCosmic(canvas,w,h,d);
    game.action('retainFrame',true);
    try {
      const save=localStorage.getItem(saveKey);
      if(save)game.action('restore',JSON.parse(save));
    } catch(error){console.warn('本地发现记录暂不可读取',error);}
  }
  return true;
}
function frame(time) {
  if(!fit()){requestAnimationFrame(frame);return;}
  game.update(prev?(time-prev)*.001:0);
  prev=time;
  game.draw();
  if(allowStore){
    const s=game.state();
    if(storedRevision!==s.revision) {
      try{localStorage.setItem(saveKey,JSON.stringify(s.archive));storedRevision=s.revision;}
      catch(error){allowStore=false;console.warn('本次发现仅保留在当前页面',error);}
    }
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{prev=0;if(game)game.action('retainFrame',true);});
frame(0);
</script>
</body>
</html>
`);
