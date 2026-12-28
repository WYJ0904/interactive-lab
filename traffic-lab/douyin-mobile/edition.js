import {makeFactory} from './simulation.js';
export const meta={"id":"traffic","name":"Traffic Lab","title":"AI 交通实验室","color":"#ffc94e","ink":"#123348","tip":"点一下，调整路口绿灯","cta":"改造这座城"};
export function createEdition(canvas,win,doc,storage,font,listen){
  const factory=makeFactory(win,font);
  const w=win.innerWidth,h=win.innerHeight,d=win.devicePixelRatio;
  const game=factory(canvas,w,h,d);
  return {game,resize:game.resize,tick:game.update};
}
export function feedAction(game,pt){
  const s=game.state(), n=s.nodes.findIndex(x=>x.kind==='light');
  if(n===-1){game.action('speed');return '车流速度 ×'+game.state().speed}
  const a=s.nodes[n].ew>10?4:18,b=a===18?3:16;
  game.action('light',{n,ew:a,ns:b});if(s.paused)game.action('pause',false);
  return '横向绿灯 '+a+' 秒  ·  纵向 '+b+' 秒';
}
