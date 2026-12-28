// 此模块只处理详情里的连续指针。进入详情时沿用推荐流中真实运行的实例。
import {safeBox, isPointInteractive} from '../safe-layout.js';

export function detailSession(app) {
  const held = new Map();
  let rect;
  function layout(){
    const b=app.regions, w=app.w, h=app.h;
    rect={...(safeBox(b,null,'detail',{minWidth:w*.48,minHeight:h*.46}) || b.safe)};
    // Some host versions report no avoidAreas even though the audio control is visible.
    if(w<h)rect.bottom=Math.min(rect.bottom,h-Math.max(65,Math.min(86,h*.088)));
    const width=rect.right-rect.left, height=rect.bottom-rect.top;
    const m=Math.max(1,Math.min(1.35,328/width));
    app.fit(rect.left,rect.top,width,height,Math.round(width*m),Math.round(height*m));
  }
  function send(type,p,e){
    const id=e.pointerId ?? 1;
    if(type==='pointerdown'){
      if(!isPointInteractive(p,app.regions)||p.x<rect.left||p.x>rect.right||p.y<rect.top||p.y>rect.bottom)return;
      held.set(id,p);
    }
    if(!held.has(id)&&type!=='wheel'&&!(type==='pointermove'&&e.pointerType==='mouse'))return;
    if(type==='pointerup'||type==='pointercancel')held.delete(id);
    if(held.has(id))held.set(id,p);
    app.forward(type,p,e,id);
  }
  function cancel(){
    held.forEach((p,id)=>app.forward('pointercancel',p,{},id));
    held.clear();app.key('blur',{});
  }
  return {layout,send,cancel,paint(){app.paint(false)}};
}
