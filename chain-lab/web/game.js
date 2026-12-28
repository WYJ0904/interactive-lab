// Game state. The host owns time, resizing, input and animation scheduling.
function createChainLab(canvas,env={}){
  const g=canvas.getContext('2d');
  const scenes=presets(),speeds=[1,.5,.25],STORAGE='chainlab-v1',LIMIT=90;
  let width=0,height=0,dpr=1,ui=1,view=1,layout='',mode='edit',chosen=0,speed=0,trail=true;
  let design=clone(scenes[0]),sim=null,carry=0,clock=0,selected=0,linking=false;
  let panel='',pending=null,toast='',until=0,undo=[],redo=[],drag=null,regions=[],sheet=null;
  let dirty=true,lastClean=false,particles=[],flash=-1,editTools=null,slots=[null,null,null,null];
  const info=id=>design.parts.find(p=>p.id===id);
  const oldPart=(d,id)=>d.parts.some(p=>p.id===id);
  const getSlot=()=>env.storage||localStorage;
  const cloneRaw=JSON.stringify;
  const btnText=['弹珠','骨牌','斜坡','杠杆','转轮','滑轮','弹簧','终点'];
  function clone(v){return JSON.parse(JSON.stringify(v));}
  function resize(w,h,r=1){
    // A WebView can report one or both edges as zero while attaching or rotating.
    if(drag)pointer('cancel',0,0,drag.id);
    sheet=null;regions=[];dirty=true;
    if(!Number.isFinite(w)||!Number.isFinite(h)||w<1||h<1){
      layout='';return false;
    }
    layout=w/h>=1.13?(h<595||w<950?'compact':'wide'):'tall';
    view=layout==='tall'?min(w/390,h/738):layout==='wide'?min(w/1040,h/760):min(w/760,h/412);
    width=w/view;height=h/view;dpr=Number.isFinite(r)?clamp(r,1,3):1;
    if(canvas.width!==round(w*dpr))canvas.width=round(w*dpr);
    if(canvas.height!==round(h*dpr))canvas.height=round(h*dpr);
    return true;
  }
  function announce(s,t=1.7){toast=s;until=clock+t;dirty=true;}
  function valid(d){
    return d&&typeof d.title==='string'&&d.title.length<=18&&Array.isArray(d.parts)&&d.parts.length<=LIMIT&&
      d.parts.every(p=>p&&TYPES.includes(p.type)&&[p.x,p.y,p.a,p.w,p.h,p.c,p.id].every(Number.isFinite)
        &&p.w>0&&p.w<=BW*2&&p.h>0&&p.h<=BH&&abs(p.x)<=BW&&abs(p.y)<=BH&&abs(p.a)<=1000&&p.id>0)&&
      new Set(d.parts.map(p=>p.id)).size===d.parts.length&&Array.isArray(d.links)&&d.links.length<=180&&
      d.links.every(l=>Array.isArray(l)&&l.length===2&&l[0]!==l[1]&&l.every(id=>oldPart(d,id)));
  }
  function readSlots(){
    try{
      const data=JSON.parse(getSlot().getItem(STORAGE)||'null');
      if(Array.isArray(data))for(let i=0;i<4;i++)if(valid(data[i]))slots[i]=data[i];
    }catch(e){announce('无法读取本机存档');}
  }
  function persist(i,d){
    const next=slots.slice();next[i]=d?clone(d):null;
    try{getSlot().setItem(STORAGE,cloneRaw(next));slots=next;return true;}
    catch(e){announce('本机存储不可用，未保存');return false;}
  }
  function start(){
    if(!design.parts.length){announce('从零件栏添加一个弹珠');return false;}
    if(!sim){selected=0;linking=false;sim=physics(design,impact);carry=0;flash=-1;}
    return true;
  }
  function reset(){
    mode='edit';sim=null;carry=0;selected=0;linking=false;drag=null;
    particles=[];flash=-1;toast='';dirty=true;
  }
  function record(old){
    if(cloneRaw(old)===cloneRaw(design))return;
    undo.push(old);if(undo.length>45)undo.shift();redo=[];
  }
  function change(fn){
    const before=clone(design);fn();record(before);dirty=true;
  }
  function choose(d,index){
    const old=design;reset();panel='';design=clone(d);chosen=index;record(old);
  }
  function syncScene(){
    chosen=scenes.findIndex(s=>s.title===design.title);
  }
  function drop(id){
    design.parts=design.parts.filter(p=>p.id!==id);
    design.links=design.links.filter(l=>!l.includes(id));
    selected=0;linking=false;
  }
  function add(type,x,y,copy){
    if(design.parts.length>=LIMIT){announce('最多放置 90 个零件');return null;}
    const p=copy?clone(copy):part(type,x,y,type==='rail'?.28:type==='wheel'?.45:0);
    p.id=1+max(0,...design.parts.map(q=>q.id));
    p.x=x;p.y=y;confine(p);design.parts.push(p);selected=p.id;linking=false;
    return p;
  }
  function confine(p){
    let dx=(abs(cos(p.a))*p.w+abs(sin(p.a))*p.h)/2,dy=(abs(cos(p.a))*p.h+abs(sin(p.a))*p.w)/2;
    if(p.type==='ball'||p.type==='wheel')dx=dy=p.w/2;
    if(p.type==='spring')dy+=7;
    if(p.type==='pulley'){
      const tx=-sin(p.a)*p.h,ty=cos(p.a)*p.h;
      dx=abs(cos(p.a))*p.w/2+30;dy=abs(sin(p.a))*p.w/2+14;
      p.x=clamp(p.x,dx-min(0,tx),BW-dx-max(0,tx));
      p.y=clamp(p.y,dy-min(0,ty),BH-dy-max(0,ty));return;
    }
    p.x=clamp(p.x,min(BW/2,dx),max(BW/2,BW-dx));p.y=clamp(p.y,min(BH/2,dy),max(BH/2,BH-dy));
  }
  function connect(to){
    const a=info(selected),b=info(to);
    if(!a||!b||a===b){linking=false;return;}
    if([a,b].every(p=>p.type==='rail'||p.type==='goal')){
      announce('至少选择一个能移动的零件');return;
    }
    const k=design.links.findIndex(l=>l.includes(a.id)&&l.includes(b.id));
    if(k<0&&design.links.length>=180){announce('连杆已达上限');return;}
    if(hypot(a.x-b.x,a.y-b.y)<3){announce('两个中心需要分开');return;}
    change(()=>k<0?design.links.push([a.id,b.id]):design.links.splice(k,1));linking=false;
    announce(k<0?'已用定长杆连接':'已解除连接');
  }
  function impact(x,y,v,news){
    if(!trail&&!news.includes('goal'))return;
    const won=news.includes('goal');
    if(won)flash=sim.tick;
    if((v<75&&!news.length)||particles.length>105&&!won)return;
    const count=won?82:v>160?9:4;
    for(let i=0;i<count;i++){
      const ang=Math.random()*TAU,s=won?110+Math.random()*400:45+Math.random()*115;
      particles.push({x,y,vx:cos(ang)*s,vy:won?-abs(sin(ang)*s)-142:sin(ang)*s-38,
        color:['#ffca4d','#fff5cb','#4cefd6','#ff7644'][i%4],life:won?1.1+Math.random()*.7:.18+Math.random()*.18,won});
    }
  }
  function advance(){
    sim.advance();
    for(const q of particles){
      q.x+=q.vx*STEP;q.y+=q.vy*STEP;q.vy+=620*STEP;q.life-=STEP;
    }
    if(particles.length)particles=particles.filter(p=>p.life>0);
    dirty=true;
  }
  function update(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    clock+=dt;
    if(toast&&clock>until){toast='';dirty=true;}
    if(mode==='play'&&!panel){
      carry+=min(.25,dt)*speeds[speed];
      while(carry>=STEP-1e-10){advance();carry-=STEP;}
    }
  }
  function action(name,arg){
    dirty=true;toast='';
    const p=info(selected);
    switch(name){
      case 'play':if(mode==='play')mode='pause';else if(start())mode='play';break;
      case 'pause':if(sim)mode='pause';break;
      case 'step':if(start()){mode='pause';advance();advance();carry=0;}break;
      case 'reset':reset();break;
      case 'speed':speed=(speed+1)%speeds.length;break;
      case 'trail':trail=!trail;announce(trail?'轨迹已开启':'轨迹已关闭');break;
      case 'preset':if(scenes[arg])choose(scenes[arg],arg);break;
      case 'new':choose(blueprint('自由搭建',[]),-1);break;
      case 'scenes':case 'files':case 'help':
        if(mode==='play')mode='pause';
        panel=name;break;
      case 'close':panel='';pending=null;break;
      case 'save':case 'erase':
        if(name==='save'&&!slots[arg]){
          if(persist(arg,design)){panel='';announce('已保存至本机 · '+(arg+1));}
        }else{panel='confirm';pending={name,arg};}break;
      case 'confirm':if(pending){
        const {name:op,arg:i}=pending;
        if(persist(i,op==='save'?design:null)){
          panel=op==='save'?'':'files';announce(op==='save'?'已覆盖存档':'已删除存档');
        }pending=null;if(panel==='confirm')panel='files';
      }break;
      case 'load':if(slots[arg]){choose(slots[arg],-1);syncScene();announce('已载入存档 '+(arg+1));}break;
      case 'undo':case 'redo':{
        const [src,dest]=name==='undo'?[undo,redo]:[redo,undo];
        if(src.length){reset();dest.push(design);design=src.pop();syncScene();}
        break;
      }
      case 'done':selected=0;linking=false;break;
      case 'link':linking=!linking;if(linking)announce('轻点另一零件，重复连接可断开',3);break;
      case 'rotate':if(p)change(()=>{p.a=(p.a+(arg||PI/12))%TAU;confine(p);});break;
      case 'copy':if(p)change(()=>add(p.type,p.x+(p.x>BW-45?-26:26),p.y,p));break;
      case 'delete':if(p)change(()=>drop(p.id));break;
      case 'add':if(mode==='edit'&&TYPES.includes(arg))change(()=>add(arg,BW/2,BH/2));break;
    }
  }
  function state(){return {mode,chosen,title:design.title,speed:speeds[speed],trail,selected,linking,panel,toast,
    parts:clone(design.parts),links:clone(design.links),tick:sim?.tick||0,hits:sim?.hits.size||0,
    contacts:sim?.bump||0,wins:sim?.wins.size||0,slots:slots.map(s=>s?.parts.length??null),
    board:sheet?{x:sheet.x*view,y:sheet.y*view,s:sheet.s*view,w:sheet.w*view,h:sheet.h*view}:null,buttons:regions.map(({name,arg,x,y,w,h})=>({name,arg,x:x*view,y:y*view,w:w*view,h:h*view}))};}

