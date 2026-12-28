import {makeFactory} from './simulation.js';
export const meta={"id":"cosmic","name":"Cosmic Frontier","title":"宇宙边境","color":"#c6e7ff","ink":"#10162b","tip":"轻点星空，发现下一颗行星","cta":"开启星际航程"};
export function createEdition(canvas,win,doc,storage,font,listen){
  const factory=makeFactory(win,font);
  const w=win.innerWidth,h=win.innerHeight,d=win.devicePixelRatio;
  const game=factory(canvas,w,h,d),key='cosmic-frontier-v1';let saved=-1,enabled=true;
  try{const stored=storage.getItem(key);if(stored)game.action('restore',JSON.parse(stored))}catch(e){console.warn('星图存档不可用',e)}
  let t=0;
  function persist(){if(!enabled||performance.now()<t)return;t=performance.now()+350;
    const s=game.state();if(saved===s.revision)return;
    try{storage.setItem(key,JSON.stringify(s.archive));saved=s.revision}catch(e){enabled=false;console.warn('发现记录无法持久化',e)}
  }
  return {game,resize:game.resize,tick:game.update,persist};
}
export function feedAction(game,pt){
  game.action('next');return game.state().planet.name+'  ·  虚构星球';
}
