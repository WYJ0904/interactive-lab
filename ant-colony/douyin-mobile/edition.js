import {makeFactory} from './simulation.js';
export const meta={"id":"colony","name":"Ant Colony","title":"蚂蚁文明","color":"#dfef8b","ink":"#1e321e","tip":"轻点林地，投放食物","cta":"进入蚁群实验"};
export function createEdition(canvas,win,doc,storage,font,listen){
  const factory=makeFactory(win,font);
  const w=win.innerWidth,h=win.innerHeight,d=win.devicePixelRatio;
  const game=factory(canvas,w,h,d);
  return {game,resize:game.resize,tick:game.update};
}
export function feedAction(game,pt){
  game.action('food',pt);return '观察工蚁如何带回食物';
}
