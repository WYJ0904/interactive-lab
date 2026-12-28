import {makeFactory} from './simulation.js';
export const meta={"id":"timefall","name":"Timefall","title":"时间控制","color":"#ffd488","ink":"#271b3d","tip":"轻点石台，收集晶石","cta":"踏入时间之门"};
export function createEdition(canvas,win,doc,storage,font,listen){
  const factory=makeFactory(win,font);
  const w=win.innerWidth,h=win.innerHeight,d=win.devicePixelRatio;
  const game=factory(canvas,win,doc);let debt=0;
  function tick(dt){debt+=dt*60;const n=Math.floor(debt);game.step(n);debt-=n;}
  return {game,resize:game.resize,tick:tick};
}
export function feedAction(game,pt){
  const q=game.getState();
  if(q.s.win){game.action('next');return '下一关 · '+game.getState().stage.title}
  if(q.s.fail){game.action('retry');return '重新出发'}
  if(q.level===0){const to=q.tiles.findIndex(t=>t.k===(q.s.gems?'X':'*'));game.action('tile',to);return q.s.gems?'驶向光门':'拿到晶石后，再点一次'}
  game.action('stop');return game.getState().s.rate===0?'时间暂停 · 再点继续':'时间已恢复';
}
