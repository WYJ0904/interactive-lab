const canvas=document.querySelector('canvas'),chainLab=createChainLab(canvas);
let last=0,awaitingSize=true;
function fit(){
  awaitingSize=!chainLab.resize(window.innerWidth,window.innerHeight,Math.min(2.5,window.devicePixelRatio||1));
  if(awaitingSize){last=0;return;}
  chainLab.draw();
}
function animate(now){
  requestAnimationFrame(animate);
  if(awaitingSize)fit();
  if(awaitingSize)return;
  if(last)chainLab.update((now-last)*.001);
  last=now;chainLab.draw();
}
for(const t of ['pointerdown','pointermove','pointerup','pointercancel']){
  canvas.addEventListener(t,e=>{
    if(t==='pointermove'&&!e.buttons&&e.pointerType==='mouse')return;
    e.preventDefault();
    if(t==='pointerdown')canvas.setPointerCapture(e.pointerId);
    chainLab.pointer(t,e.clientX,e.clientY,e.pointerId);
    chainLab.draw();
  });
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key===' '||e.key.startsWith('Arrow'))e.preventDefault();
  chainLab.key(e.key);
});
window.addEventListener('resize',fit);
window.addEventListener('blur',()=>{chainLab.action('pause');last=0;});
requestAnimationFrame(animate);fit();
