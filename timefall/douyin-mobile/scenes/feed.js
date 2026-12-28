// 推荐流只接受独立轻触，拖动或按住不改变世界；下钻到详情后开放编辑和连续手势。
import {isPointInteractive,placeCenteredHitbox,centeredBand} from '../safe-layout.js';
import {meta,feedAction} from '../edition.js';
function round(c,x,y,w,h,r) {
  r=Math.min(w/2,h/2,r);
  c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
}
export function feedSession(app){
  let btn,press,ping,tag='',headline,unit;
  const onButton=(p)=>p.x>=btn.x&&p.y>=btn.y&&p.x<=btn.x+btn.width&&p.y<=btn.y+btn.height;
  function layout(){
    const r=app.regions, s=r.safe, w=app.w,h=app.h;
    unit=Math.min(1.5,Math.max(.8,Math.min(w/376,h/700)));
    const buttonHeight=Math.max(46,51*unit);
    const preferredY=s.bottom-buttonHeight/2-12*unit;
    btn=placeCenteredHitbox({width:202*unit,height:buttonHeight,preferredY,hardMinWidth:116,minHeight:44,bottomGap:8,avoidGap:7},r);
    headline=centeredBand(s.top,Math.min(s.bottom,s.top+94*unit),r);
    // 真实场景延伸到整个推荐流。对固定尺寸的机械台，额外留出标头和操作带。
    if(meta.id==='chain'){
      const y=Math.min(s.top+99*unit,h*.29),end=Math.max(btn.y-8*unit,y+h*.42);
      const band=centeredBand(y,end,r);
      const bw=Math.min(w,band.width-4,(end-y)*.78);
      app.fit((w-bw)/2,y,bw,end-y,Math.round(bw),Math.round(end-y));
    }else if(meta.id==='timefall'){
      const b=centeredBand(h*.44,h*.74,r);
      const ww=Math.min(w-8,b.width-4),hh=h*.815;
      app.fit((w-ww)/2,h*.155,ww,hh,Math.round(ww),Math.round(hh));
    }else if(meta.id==='cosmic'){
      app.fit(0,h*.14,w,h*.85,Math.round(w),Math.round(h*.85));
    }else app.fit(0,0,w,h,Math.round(w),Math.round(h));
  }
  function cancel(){press=null;ping=null}
  function send(type,p,e){
    const id=e.pointerId??1;
    if(type==='pointercancel'){press=null;return}
    if(type==='pointerdown'){
      if(press||!isPointInteractive(p,app.regions)){press=null;return}
      press={id,x:p.x,y:p.y,button:onButton(p),start:app.time};return;
    }
    if(!press||press.id!==id)return;
    if(Math.hypot(press.x-p.x,press.y-p.y)>18||app.time-press.start>.73||!isPointInteractive(p,app.regions)){press=null;return}
    if(type!=='pointerup')return;
    const hit=press.button;press=null;
    if(hit){if(onButton(p))app.enter();return}
    if(onButton(p))return;
    ping={x:p.x,y:p.y,time:app.time};
    tag=feedAction(app.engine,app.local(p),app.view)||'';
  }
  function paint(){
    app.paint(true);
    const c=app.ctx, w=app.w,h=app.h,k=unit,b=btn,H=headline;
    c.save();c.setTransform(app.dpr,0,0,app.dpr,0,0);
    const top=H.top+11*k;
    const g=c.createLinearGradient(0,0,0,top+127*k);
    g.addColorStop(0,meta.id==='traffic'?'#073a4fe8':'#060f20e6');
    g.addColorStop(.7,meta.id==='traffic'?'#073a4fe8':'#080c1ed4');
    g.addColorStop(.785,meta.id==='traffic'?'#073a4fbd':'#080c1ec1');
    g.addColorStop(1,'rgba(6,14,26,0)');
    c.fillStyle='#081123';c.fillStyle=g;c.fillRect(0,0,w,top+127*k);
    function text(s,x,y,size,col,max,weight=700){
      c.font=app.font(weight+' '+size+'px sans-serif');const m=c.measureText(s).width;
      if(m>max)c.font=app.font(weight+' '+size*max/m+'px sans-serif');
      c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);
    }
    text(meta.name.toUpperCase(),H.cx,top+8*k,12*k,meta.color,H.width-12);
    text(meta.title,H.cx,top+34*k,27*k,'#fffaf0',H.width-12,800);
    text(tag||meta.tip,H.cx,top+62*k,14.5*k,'#fffff7',H.width-10,600);
    if(ping&&app.time-ping.time<.6){
      const t=(app.time-ping.time)/.6;
      c.globalAlpha=1-t;c.beginPath();c.arc(ping.x,ping.y,(11+43*t)*k,0,Math.PI*2);c.strokeStyle=meta.color;c.lineWidth=3*k;c.stroke();c.globalAlpha=1;
    }
    const radius=meta.id==='timefall'?7*k:meta.id==='chain'?13*k:b.height/2;
    const y=b.y+(press?.button?3*k:0);
    c.fillStyle=meta.ink;round(c,b.x-1,b.y+3,b.width+2,b.height+2,radius);c.fill();
    c.fillStyle=meta.color;c.strokeStyle=meta.ink;c.lineWidth=1.7;
    round(c,b.x,y,b.width,b.height,radius);c.fill();c.stroke();
    text(meta.cta,b.cx-7*k,y+b.height*.49,18*k,meta.ink,b.width-53*k,800);
    const ax=b.x+b.width-26*k, ay=y+b.height*.5;
    c.beginPath();c.moveTo(ax-4*k,ay-6*k);c.lineTo(ax+2*k,ay);c.lineTo(ax-4*k,ay+6*k);c.strokeStyle=meta.ink;c.lineCap=c.lineJoin='round';c.lineWidth=2.8*k;c.stroke();
    c.restore();
  }
  return {layout,send,paint,cancel};
}
