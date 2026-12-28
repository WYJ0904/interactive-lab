// The feed accepts discrete taps. Swipes, holds and multi-touch remain host gestures.
export function createFeed(player,enter) {
  let press=null, button=null, product;
  const inside=(x,y)=>!!button&&Math.abs(x-button.x)<=button.width/2 && Math.abs(y-button.y)<=button.height/2;
  return {
    feed:true,
    cancel(){press=null;},
    place(box,edition) {
      product=edition;
      const width=box.right-box.left, height=box.bottom-box.top;
      const h=Math.min(52,Math.max(38,height*.089));
      button={x:(box.left+box.right)/2,y:box.bottom-h/2-4,width:Math.min(width-4,204),height:h};
      return {...box,bottom:box.bottom-h-14};
    },
    overlay(ctx,font) {
      if(!button)return;
      const {x,y,width:w,height:h}=button;
      ctx.save();
      ctx.translate(x,y);
      if(press?.entry)ctx.scale(.965,.965);
      ctx.fillStyle=product.accent;
      const r=Math.min(h*.49,product.id==='03-archives'?4:product.id==='04-physics'?12:h*.49);
      ctx.beginPath();ctx.moveTo(-w/2+r,-h/2);
      ctx.lineTo(w/2-r,-h/2);ctx.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
      ctx.lineTo(w/2,h/2-r);ctx.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
      ctx.lineTo(-w/2+r,h/2);ctx.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
      ctx.lineTo(-w/2,-h/2+r);ctx.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
      ctx.closePath();ctx.fill();
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=product.ink;
      ctx.font='bold '+Math.min(18,h*.38,(w-44)/product.cta.length)+'px '+font;
      ctx.fillText(product.cta,-7,0);
      const shift=Math.min(w/2-20,ctx.measureText(product.cta).width/2+11);
      ctx.strokeStyle=product.ink;ctx.lineWidth=2.1;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(shift-4,-5);ctx.lineTo(shift+1,0);ctx.lineTo(shift-4,5);ctx.stroke();
      ctx.restore();
    },
    input(kind,x,y,id,t) {
      if(kind==='down'){
        press=press?null:{id,x,y,t,entry:inside(x,y)};
        player.invalidate();
        return;
      }
      if(!press||press.id!==id)return;
      const start=press;
      if(kind==='cancel'||Math.hypot(start.x-x,start.y-y)>16||t-start.t>750){
        press=null;player.invalidate();return;
      }
      if(kind!=='up')return;
      press=null;player.invalidate();
      if(start.entry){if(inside(x,y))enter();return;}
      player.pointer('down',start.x,start.y,id,start.t);
      player.pointer('up',x,y,id,t);
    }
  };
}
