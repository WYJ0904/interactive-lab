  function modal(){
    const short=height<540;
    const w=min(width-24,short?430:390),h=min(height-22,({files:456,scenes:558,help:444,confirm:188})[panel]);
    const x=(width-w)/2,y=(height-h)/2,m=x+w/2;
    regions=[];pad('close',0,0,width,height);pad('noop',x,y,w,h);
    fill(0,0,width,height,'rgba(1,8,16,.79)');
    rect(x,y,w,h,20,grad(0,y,0,y+h,'#20384f','#0e2032'),'#4a687e',1.2);
    label(({files:'本机存档',scenes:'预设装置',help:'怎么玩',confirm:pending?.name==='erase'?'删除存档':'覆盖存档'})[panel],x+20,y+31,20,white,'left');
    button('close',x+w-52,y+10,42,42,'',null,'bare','close',18);
    if(panel==='scenes')sceneGrid(x+13,y+58,w-26,h-73,true);
    if(panel==='files'){
      const row=(h-110)/4;
      for(let i=0;i<4;i++){
        const s=slots[i],ty=y+59+row*i;
        rect(x+13,ty,w-26,row-6,10,'#10243a','#344d62');
        const cy=ty+row/2-3;
        label(two(i+1),x+28,cy,15,mint,'left');
        label(s?s.title:'空存档',x+58,cy-(s?10:0),15,s?white:blue,'left');
        if(s){
          label(s.parts.length+' 个零件',x+58,cy+13,12,blue,'left');
          button('load',x+w-186,cy-18,58,36,'载入',i,'on','',13);
          button('erase',x+w-62,cy-18,40,36,'',i,'warn','erase',12);
        }
        button('save',x+w-123,cy-18,56,36,s?'覆盖':'保存',i,'base','',13);
      }
      label('保存初始布局和连杆，复位后可继续编辑',m,y+h-25,13,blue);
    }
    if(panel==='confirm'){
      label('确认'+(pending.name==='erase'?'删除':'覆盖')+'存档 '+(pending.arg+1)+'？原布局将丢失。',m,y+83,15,white);
      button('files',x+20,y+121,w/2-26,45,'取消');
      button('confirm',m+6,y+121,w/2-26,45,'确认',null,'hot');
    }
    if(panel==='help'){
      const rows=[
        ['启动','让弹珠触碰方格终点，观察连锁。'],
        ['搭建','拖入零件，点选后可复制或删除。'],
        ['调整','拖圆柄旋转，横杆末端可调长度。'],
        ['连接','选中零件后点连接，再选另一件。'],
        ['断开','重复连接同一对零件即可断开。'],
        ['施力','运行时轻点弹珠，复位后可编辑。'],
        ['单步','每次前进 1/60 秒，可切换慢速。']
      ];
      rows.forEach(([k,v],i)=>{
        const ty=y+74+i*(h-144)/7;
        label(k,x+21,ty,14,mint,'left');label(v,x+72,ty,14,white,'left');
      });
      label('空格 启停  ·  R 复位  ·  → 单步  ·  Z 撤销',m,y+h-69,12.5,blue);
      button('close',x+19,y+h-52,w-38,38,'知道了',null,'on');
    }
  }
  function draw(clean=false){
    if(!layout||(!dirty&&lastClean===clean))return;
    dirty=false;lastClean=clean;regions=[];
    g.save();g.setTransform(dpr*view,0,0,dpr*view,0,0);
    g.lineCap='round';g.lineJoin='round';
    skin();
    if(clean){
      const s=min((width-12)/BW,(height-12)/BH);
      board((width-BW*s)/2,(height-BH*s)/2,s,true);
    }else{
      if(layout==='wide')wide();else if(layout==='compact')compact();else tall();
      if(panel)modal();
      if(toast&&clock<=until){
        const y=panel?height/2:sheet.y+sheet.h*.86,w=min(width-24,42+toast.length*14.5);
        rect((width-w)/2,y-20,w,40,20,'#061420f2','#406377');label(toast,width/2,y+1,14,white);
      }
    }
    g.restore();
  }
  function pick(x,y){
    let best=Infinity,result=null;
    for(let i=design.parts.length-1;i>=0;i--){
      const p=design.parts[i],[u,v,a]=partPose(p,sim?.byId.get(p.id));
      const dx=cos(a)*(x-u)+sin(a)*(y-v),dy=-sin(a)*(x-u)+cos(a)*(y-v);
      let dist=hypot(max(0,abs(dx)-p.w/2),max(0,abs(dy)-p.h/2));
      if(p.type==='ball'||p.type==='wheel')dist=max(0,hypot(dx,dy)-p.w/2);
      if(p.type==='spring')dist=hypot(max(0,abs(dx)-p.w/2),max(0,abs(dy-12)-19));
      if(p.type==='pulley')dist=hypot(max(0,abs(dx)-p.w/2-26),max(0,abs(dy-p.h/2)-p.h/2-10));
      if(dist<best&&dist<15/sheet.s){best=dist;result=p;}
    }
    return result;
  }
  function pointer(type,cx,cy,id=1){
    type=type.replace(/^pointer/,'');
    if(!sheet||lastClean)return;
    const u=cx/view,v=cy/view,x=(u-sheet.x)/sheet.s,y=(v-sheet.y)/sheet.s;
    const inside=x>=0&&x<=BW&&y>=0&&y<=BH;
    dirty=true;
    if(type==='down'){
      if(drag)return;
      const button=regions.slice().reverse().find(b=>u>=b.x&&u<=b.x+b.w&&v>=b.y&&v<=b.y+b.h);
      if(button){drag={id,button,u,v};return;}
      if(!inside||panel)return;
      toast='';
      if(sim){
        const p=pick(x,y);
        if(p&&sim.push(p.id,x,y)&&mode==='pause')announce('已施力，继续或单步查看');
        return;
      }
      const s=info(selected),grab=(xx,yy)=>hypot(x-xx,y-yy)<editTools.r*1.37;
      if(s&&editTools&&!linking){
        const t=editTools;
        if(grab(t.ux,t.uy)){drag={id,kind:'turn',p:s,before:clone(design),base:s.a-t.angle};return;}
        if(t.z!==undefined&&grab(t.z,t.k)){
          drag={id,kind:'length',p:s,before:clone(design),x:s.x-cos(s.a)*s.w/2,y:s.y-sin(s.a)*s.w/2};return;
        }
      }
      const p=pick(x,y);
      if(linking){if(p)connect(p.id);else linking=false;return;}
      selected=p?.id||0;
      if(p)drag={id,kind:'move',p,before:clone(design),x:x-p.x,y:y-p.y};
      return;
    }
    if(!drag||drag.id!==id)return;
    const d=drag;
    if(type==='cancel'){
      if(d.before){design=d.before;selected=0;}drag=null;return;
    }
    if(type==='move'){
      if(d.button?.name==='add'&&inside){
        const before=clone(design),p=add(d.button.arg,x,y);
        drag=p?{id,kind:'move',p,x:0,y:0,before}:null;return;
      }
      const p=d.p;
      if(!p)return;
      if(d.kind==='move'){p.x=x-d.x;p.y=y-d.y;}
      if(d.kind==='turn'){p.a=(atan2(y-p.y,x-p.x)+d.base)%TAU;if(abs(p.a)<.045)p.a=0;}
      if(d.kind==='length'){
        p.w=clamp((x-d.x)*cos(p.a)+(y-d.y)*sin(p.a),36,399);
        p.x=d.x+p.w/2*cos(p.a);p.y=d.y+p.w/2*sin(p.a);
      }
      confine(p);return;
    }
    if(type==='up'){
      drag=null;
      if(d.before)record(d.before);
      const b=d.button;
      if(b&&u>=b.x-3&&u<=b.x+b.w+3&&v>=b.y-3&&v<=b.y+b.h+3)action(b.name,b.arg);
    }
  }
  function key(keyName){
    const k=String(keyName).toLowerCase();
    if(k==='escape'){action(panel?'close':'done');return;}
    if(panel||drag)return;
    if(k===' '||k==='space')action('play');
    if(k==='r')action('reset');
    if(k==='z')action('undo');
    if(k==='y')action('redo');
    if(k==='s')action('files');
    if(k==='t')action('trail');
    if(k==='arrowright'&&!selected)action('step');
    if(selected){
      if(k==='delete'||k==='backspace')action('delete');
      if(k==='q'||k==='e')action('rotate',(k==='q'?-1:1)*PI/12);
      if(k==='c')action('copy');
      if(k==='l')action('link');
      if(k.startsWith('arrow'))change(()=>{
        const p=info(selected);p.x+=(k==='arrowright'?1:k==='arrowleft'?-1:0);
        p.y+=(k==='arrowdown'?1:k==='arrowup'?-1:0);confine(p);
      });
    }
  }
  readSlots();
  return {resize,draw,update,action,pointer,key,state};
}

