  function pad(name,x,y,w,h,arg=null,enabled=true){
    if(enabled)regions.push({name,x,y,w,h,arg});
    return enabled&&drag?.button?.name===name&&drag.button.arg===arg;
  }
  function button(name,x,y,w,h,txt='',arg=null,kind='base',symbol='',size=14,enabled=true){
    const pressed=pad(name,x,y,w,h,arg,enabled),hot=kind==='hot',on=kind==='on';
    const c=!enabled?'#577185':hot?ink:on?mint:kind==='warn'?'#ff946d':white;
    const radius=min(12,h*.27);
    y+=pressed?2:0;
    if(kind!=='bare'||pressed){
      if(!pressed)rect(x,y+2,w,h,radius,hot?'#b44e26':'#081320');
      rect(x,y,w,h,radius,pressed?'#42637a':hot?grad(0,y,0,y+h,'#ffad64','#ff733d'):on?'#143d45':grad(0,y,0,y+h,'#294158','#1a2e43'),hot?'#ffc588':on?'#447c82':'#395268');
    }
    const mid=x+w/2,cy=y+h/2+.5;
    if(symbol)icon(symbol,mid-(txt?txt.length*size/2+4:0),cy,min(h*.61,size+8),c);
    if(txt)label(txt,mid+(symbol?size*.85:0),cy+1,size,c);
  }
  function brand(x,y,sub=true){
    local(x,y,-.72);
    for(let i of [-1,1])rect(i*8-10,-6.5,20,13,6.5,null,i>0?mint:orange,4.4);
    line([-6,0,6,0],white,3.3);g.restore();
    label('Chain Lab',x+26,y+1,25,white,'left',900,'Arial',true);
    if(sub){
      line([x+177,y-9,x+177,y+9],'#466883',1.3);
      label('无限连锁反应',x+193,y+1,15,blue,'left');
    }
  }
  function header(x,y,w){
    brand(x+19,y+22,w>494);
    button('undo',x+w-179,y+2,42,40,'',null,'bare','undo',16,undo.length>0);
    button('redo',x+w-137,y+2,42,40,'',null,'bare','redo',16,redo.length>0);
    button('files',x+w-90,y+2,46,40,'',null,'base','files',15);
    button('help',x+w-42,y+2,42,40,'',null,'bare','help',16);
  }
  const two=n=>('0'+n).slice(-2);
  function status(x,y,w,stacked=false){
    const won=!!sim?.wins.size,cur=sim?.hits.size||0,total=design.parts.length;
    const name=chosen>=0?two(chosen+1)+'  '+design.title:design.title;
    if(pad('scenes',x-3,y-20,stacked?w+6:172,40))rect(x-3,y-20,stacked?w+6:172,40,8,'#233953');
    icon('scenes',x+11,y,22,mint);
    label(name,x+30,y+1,16,white,'left');
    icon('chev',x+(stacked?w-8:144),y,17,blue);
    if(stacked)y+=38;
    const left=stacked?x+10:x+w-167;
    icon(won?'done':'link',left,y,21,won?gold:mint);
    label(two(cur)+' / '+two(total),left+17,y+1,15,won?gold:white,'left');
    icon('time',x+w-70,y,18,blue);
    label(((sim?.tick||0)/120).toFixed(2)+'s',x+w-1,y+1,14,white,'right');
  }
  function transport(x,y,w,h,stacked=false){
    const playing=mode==='play',center=stacked?w:w*.34,side=stacked?w/2:(w-center)/4;
    if(stacked){
      button('play',x,y,w,57,playing?'暂停':mode==='pause'?'继续':'启动',null,'hot',playing?'pause':'play',21);
    }
    for(const [i,name] of ['speed','step','reset','trail'].entries()){
      const tx=stacked?x+(i%2)*side:x+side*i+(i>=2?center:0);
      const ty=stacked?y+68+Math.floor(i/2)*61:y;
      const active=(name==='speed'&&speed)||(name==='trail'&&trail);
      const col=active?mint:white;
      const hh=stacked?57:h;
      if(pad(name,tx,ty,side,hh))rect(tx,ty,side,hh,10,'#284055');
      icon(name,tx+side/2,ty+hh*.33,25,col);
      label([speeds[speed]+'×','单步','复位','轨迹'][i],tx+side/2,ty+hh*.79,13,active?col:blue);
    }
    if(!stacked)button('play',x+side*2+3,y+3,center-6,h-7,playing?'暂停':mode==='pause'?'继续':'启动',null,'hot',playing?'pause':'play',20);
  }
  function componentIcon(t,x,y,z){
    if(t==='tile'){
      local(x,y,-.12,z/55);for(let k=-1;k<=1;k++){local(k*15,0);tile(10,44,k+1);g.restore();}g.restore();return;
    }
    const p=part(t,0,0,t==='wheel'?.48:t==='rail'?-.28:t==='lever'?.2:0);
    if(t==='rail'||t==='lever')p.w=82;
    if(t==='pulley'){p.w=84;p.h=75;}
    const scale=t==='pulley'?z/127:t==='ball'?z/36:t==='spring'?z/66:t==='goal'?z/69:z/p.w;
    local(x,y-(t==='spring'?12:t==='pulley'?36:t==='lever'?6:0)*scale,0,scale);
    piece(p);g.restore();
  }
  function tools(x,y,w,h,columns=8){
    const editing=mode==='edit',p=info(selected),active=!!p;
    const names=active?['rotate','copy','link','delete','done']:TYPES;
    const labels=active?['旋转','复制',linking?'取消':'连接','删除','完成']:NAMES;
    const rowMode=columns===8,cols=rowMode?names.length:columns;
    if(!editing){
      if(rowMode){
        const q=sim.wins.size>0;
        label(q?'已触达终点':mode==='play'?'连锁进行中':'已暂停',x+12,y+h*.36,16,q?gold:mint,'left');
        label('碰撞 '+sim.bump+' 次',x+12,y+h*.70,13,blue,'left');
        label('轻点弹珠施力',x+w-12,y+h*.36,14,white,'right');
        label('复位后可编辑',x+w-12,y+h*.70,13,blue,'right');
      }else{
        const hh=h*.17,mid=x+w/2;
        for(const [i,value] of [sim.hits.size,sim.bump,sim.wins.size].entries()){
          const yy=y+i*(hh+10);
          rect(x,yy,w,hh,12,'#13283b','#2b435a');
          label(['触发零件','碰撞次数','触达终点'][i],x+12,yy+hh/2,14,blue,'left');
          label(value,x+w-12,yy+hh/2,22,i===2?gold:mint,'right');
        }
        label('轻点弹珠施力',mid,y+h*.72,15,white);
        label('复位后可编辑',mid,y+h*.8,13,blue);
      }
      return;
    }
    const tw=w/cols,th=rowMode?h:h/4;
    names.forEach((t,i)=>{
      const tx=x+(i%cols)*tw,ty=y+Math.floor(i/cols)*th;
      const name=active?t:'add',arg=active?null:t;
      const pressed=pad(name,tx,ty,tw,th,arg);
      const sel=active&&((t==='link'&&linking)||t==='done');
      const c=sel?mint:t==='delete'?'#ff946d':white;
      if(!rowMode||pressed||sel)rect(tx+4,ty+4,tw-8,th-8,12,pressed?'#344e65':sel?'#153f48':'#192f44',sel?'#38706f':'#334d65');
      const mid=tx+tw/2,cy=ty+th*.385;
      if(active)icon(t,mid,cy,min(31,th*.38),c);
      else componentIcon(t,mid,cy,min(rowMode?32:53,tw*.68,th*.48));
      label(labels[i],mid,ty+th*.78,rowMode?12.5:14,active?c:'#ddebf6');
    });
    if(active&&!rowMode)label(linking?'轻点另一零件':'拖动圆柄可旋转',x+w/2,y+h*.89,13,blue);
  }
  function sceneGrid(x,y,w,h,withNew){
    const cols=h<365?3:2,tw=w/cols,th=(h-(withNew?58:0))/(6/cols);
    for(const [i,d] of scenes.entries()){
      const tx=x+i%cols*tw,ty=y+Math.floor(i/cols)*th;
      const press=pad('preset',tx,ty,tw,th,i);
      preview(d,tx+5,ty+5,tw-10,th-35,press||i===chosen);
      label(two(i+1)+'  '+d.title,tx+tw/2,ty+th-13,13,i===chosen?mint:blue);
    }
    if(withNew)button('new',x+5,y+h-46,w-10,45,'空白画板',null,'base','new');
  }
  function tall(){
    const bw=min(width-22,(height-254)*BW/BH,536);
    const bh=bw*BH/BW,m=width/2,x=m-bw/2,y=(height-254-bh)*.46+101;
    const w=min(width-12,max(bw+10,378)),left=m-w/2;
    header(left+5,max(7,y-95),w-10);
    status(left+9,y-25,w-18);
    board(x,y,bw/BW);
    const bottom=y+bh+11;
    rect(left,bottom,w,71,14,'#14283c','#2c455a');
    tools(left+3,bottom+1,w-6,69);
    transport(left,bottom+80,w,58);
  }
  function wide(){
    const h=min(height-180,748),w=h*BW/BH,padW=28,lw=222,rw=264;
    const total=w+lw+rw+2*padW,ax=(width-total)/2,ay=(height-h-172)/2;
    header(ax,ay,total);
    line([ax,ay+55,ax+total,ay+55],'#33485d');
    const x=ax+lw+padW,y=ay+98,right=x+w+padW;
    status(x,y-23,w);
    board(x,y,w/BW);transport(x,y+h+10,w,60);
    label(mode==='edit'?(selected?'编辑零件':'零件箱'):'运行记录',ax+4,y-22,17,white,'left');
    label(mode==='edit'?'拖入画板':mode==='play'?'运行中':'已暂停',ax+lw-6,y-22,13,blue,'right');
    tools(ax,y-5,lw,min(h+8,672),2);
    const last=y+h;
    button('files',ax+4,last+8,lw-8,48,'本机存档',null,'base','files',15);
    label('预设装置',right+4,y-22,17,white,'left');
    label('轻点切换',right+rw-5,y-22,13,blue,'right');
    sceneGrid(right,y-5,rw,h+61,true);
  }
  function compact(){
    const h=min(height-27,515),w=h*BW/BH,gap=19,lw=194,rw=190;
    const x=(width-(w+gap*2+lw+rw))/2,y=(height-h)/2,rx=x+lw+w+gap*2;
    brand(x+20,y+19,false);
    tools(x,y+47,lw,h-46,2);
    board(x+lw+gap,y,w/BW);
    status(rx,y+19,rw,true);
    transport(rx,y+79,rw,196,true);
    const b=y+h-99;
    button('undo',rx,b,41,40,'',null,'base','undo',14,undo.length>0);
    button('redo',rx+49,b,41,40,'',null,'base','redo',14,redo.length>0);
    button('files',rx+98,b,41,40,'',null,'base','files',14);
    button('help',rx+147,b,41,40,'',null,'base','help',14);
    button('scenes',rx,b+52,rw,44,'预设装置',null,'base','scenes');
  }

