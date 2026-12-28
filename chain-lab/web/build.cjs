const fs=require('fs');
const read=p=>fs.readFileSync(p,'utf8');
const source=read('package/dist/planck.js');
const vendor=source.substring(source.indexOf('function(exports2) {'),source.lastIndexOf('});')+1);
const game=['physics','game','art','board','ui','input'].map(k=>read(k+'.js')).join('\n');
const core='const createChainLab = (function(){\n"use strict";\nconst planck={};\n('+vendor+')(planck);\n'+game+'\nreturn createChainLab;\n})();\n';
fs.writeFileSync('core.js',core);
fs.writeFileSync('index.html',`<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,height=device-height,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Chain Lab · 无限连锁反应</title>
<style>html,body,canvas{width:100%;height:100%;margin:0;overflow:hidden;background:#0a1724;touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}canvas{display:block}</style>
</head><body><canvas aria-label="Chain Lab · 无限连锁反应"></canvas><script>
${core}
${read('host.js')}
</script></body></html>`);
