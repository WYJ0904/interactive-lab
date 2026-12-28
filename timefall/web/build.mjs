import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const sources=['levels','engine','canvas','sky','world','ui','controls'];
const app='function createTimefall(canvas, win = window, doc = document) {\n'+
 sources.map(src=>fs.readFileSync('src/'+src+'.js','utf8')).join('\n')+'\n}\n';
new Function(app);
fs.writeFileSync('timefall.js',app);
const html=`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Timefall · 时间控制</title>
<style>
html,body{width:100%;height:100%;margin:0;background:#191532;overflow:hidden}
canvas{width:100%;height:100%;display:block;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
</style>
</head>
<body>
<canvas id="game" aria-label="Timefall 时间控制。点石台移动，收集金色晶石并到达光门。"></canvas>
<script>
${app}
</script>
<script>
window.game = createTimefall(document.getElementById('game'));
window.game.start();
</script>
</body>
</html>`;
fs.writeFileSync('index.html',html);
console.log('Built',Buffer.byteLength(html),'bytes')
