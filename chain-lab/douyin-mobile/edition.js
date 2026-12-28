import {makeFactory} from './simulation.js';
export const meta={"id":"chain","name":"Chain Lab","title":"无限连锁反应","color":"#ff9253","ink":"#121e30","tip":"轻点弹珠，启动连锁","cta":"搭建我的装置"};
export function createEdition(canvas,win,doc,storage,font,listen){
  const factory=makeFactory(win,font);
  const w=win.innerWidth,h=win.innerHeight,d=win.devicePixelRatio;
  const game=factory(canvas,{storage});game.resize(w,h,d);
  for(const t of ['pointerdown','pointermove','pointerup','pointercancel'])listen(t,e=>game.pointer(t,e.clientX,e.clientY,e.pointerId));
  listen('keydown',e=>{if(e.key&&!e.altKey&&!e.ctrlKey&&!e.metaKey)game.key(e.key)});
  return {game,resize:game.resize,tick:game.update};
}
export function feedAction(game,pt){
  const s=game.state();if(s.mode==='play'||s.wins){game.action('reset');return '已复位，轻点再次启动'}
  game.action('play');return '连锁启动，再点一次复位';
}
