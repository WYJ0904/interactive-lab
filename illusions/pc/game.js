(function(){
"use strict";
const edition={"id":"02-illusions","name":"眼睛在骗你","en":"Optical Illusions","bg":"#f4f1ea","accent":"#5540fb","ink":"#ffffff","cta":"挑战全关"};
function createApp(host) {
  const c = host.ctx;
  const paper = '#f4f1ea', ink = '#191723', violet = '#5540fb', white = '#fffef8';
  const jade = '#08744b', coral = '#bf3922', lime = '#dbfa62', orange = '#ff692e';
  const PI = Math.PI, TWO = PI * 2;
  const lessons = [
    ['双生花', '哪颗橙球更大？', ['A 更大','一样大','B 更大'], 1,
      '移开花瓣，靠拢橙球', '两颗橙球一样大', '大花瓣衬得中心更小。两颗球的直径相同。', flowers],
    ['光与影', '哪块灰色更亮？', ['左边','右边','一样亮'], 1,
      '换成同一背景', '右边的灰色更亮', '深色背景会提亮观感。右侧灰度值更高。', contrast],
    ['箭头阵', '哪条橙色线段更长？', ['上面','一样长','下面'], 2,
      '收起箭头，对齐刻度', '下面的线更长', '外张的箭头让上面的线显长。下方长约 8%。', arrows],
    ['落日轨道', '哪根横杆更长？', ['一样长','上面','下面'], 0,
      '升起下方横杆', '两根横杆一样长', '轨道向远处收窄，让上面的横杆显得更长。', tracks],
    ['瓷砖墙', '灰色横缝互相平行吗？', ['平行','不平行'], 0,
      '把每行砖块对齐', '横缝互相平行', '错开的黑白砖会让笔直的横缝看起来歪斜。', cafe],
    ['斑马赛道', '哪个色块更快？', ['黄色','一样快','蓝色'], 1,
      '淡化条纹，加上标线', '两个色块一样快', '边缘与条纹的对比度变化，让色块看似在变速。', racers],
    ['回旋舞', '每颗小球走什么路线？', ['绕圈','直线往返'], 1,
      '展开每颗球的轨道', '小球沿直线往返', '每颗球都在走直径，合起来像滚动的圆环。', orbit],
    ['断桥', '左边的线能接上哪段？', ['接 A','接 B','都接不上'], 0,
      '拉开遮挡的色块', '左边的线接上 A', '遮挡物的竖边会干扰我们判断斜线的方向。', bridge],
    ['变色球', '两颗球的底色一样吗？', ['不一样','一样'], 1,
      '抽走彩条，靠拢圆球', '底色都是浅黄色', '盖在球上的彩条不同，让同一底色看起来变了。', colors],
    ['隐形三角', '白三角有几条完整边？', ['0 条','1 条','3 条'], 0,
      '转动三个缺口', '三条边都没画全', '三个缺口对齐时，大脑自动补全白色轮廓。', gaps],
    ['悬空楼梯', '方块搭成了闭环吗？', ['是闭环','有缺口'], 1,
      '转动视角，检查接头', '两端隔着一段距离', '从特定角度看，远近两端恰好重叠了。', staircase],
    ['螺旋迷阵', '紫色花纹是什么形状？', ['同心圆','螺旋线'], 0,
      '褪去斜纹，描出轨迹', '每一圈都是圆', '斜纹让视线向内偏。沿任意一圈都能回到原点。', spiral]
  ];
  const count = lessons.length;
  const clamp = (a,min=0,max=1) => Math.max(min, Math.min(max,a));
  const mix = (a,b,k) => a+(b-a)*k;
  const ease = p => p*p*(3-2*p);
  const num = n => n<10?'0'+n:String(n);
  const digits = n => 'rgb('+n+','+n+','+n+')';
  let width=0, height=0, u=1, wide=false, layout={}, controls=[];
  let mode='play', phase='guess', progress=0, choice=-1, anim=null, touch=null, hover='';
  let time=0, passedAt=-1, active=true;
  const saved = host.get('gallery-v1',[]);
  const record = lessons.map((item,i) => Array.isArray(saved) && Number.isInteger(saved[i]) &&
    saved[i]>=0 && saved[i]<item[2].length ? saved[i] : -1);
  let index = Math.max(0, record.indexOf(-1));
  const solved = () => record.filter(i=>i!==-1).length;
  const score = () => record.filter((j,i)=>j===lessons[i][3]).length;

  function rect(x,y,w,h,color) {
    c.fillStyle=color; c.fillRect(x,y,w,h);
  }
  function rounded(x,y,w,h,r,color,edge,sw=1) {
    r=Math.min(r,w/2,h/2);
    c.beginPath(); c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
    if(color){c.fillStyle=color; c.fill();}
    if(edge){c.strokeStyle=edge;c.lineWidth=sw;c.stroke();}
  }
  function circle(x,y,r,color,edge,sw=1) {
    if (r<=0) return;
    c.beginPath();c.arc(x,y,r,0,TWO);
    if(color){c.fillStyle=color;c.fill();}
    if(edge){c.lineWidth=sw;c.strokeStyle=edge;c.stroke();}
  }
  function path(points,color,sw,close=false) {
    c.beginPath(); c.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
    if(close)c.closePath();
    if(sw){c.strokeStyle=color;c.lineWidth=sw;c.stroke();}
    else{c.closePath();c.fillStyle=color;c.fill();}
  }
  function line(x,y,a,b,color,sw=1){path([x,y,a,b],color,sw);}
  function text(str,x,y,size,color=ink,align='center',weight=600,max=Infinity,mono=false) {
    const family = mono && host.platform==='web' ? 'Arial, sans-serif' : 'sans-serif';
    c.font=weight+' '+size+'px '+family;
    if(max<Infinity) {
      const w=c.measureText(str).width;
      if(w>max)c.font=weight+' '+(size*max/w)+'px '+family;
    }
    c.fillStyle=color; c.textAlign=align; c.textBaseline='middle';
    c.fillText(str,x,y);
  }
  function fade(opacity,render) {
    if(opacity<=0)return;
    c.save(); c.globalAlpha*=Math.min(1,opacity);render();c.restore();
  }
  function mark(x,y,r,color) {
    path([x-r*.84,y,x-r*.16,y+r*.62,x+r*.91,y-r*.65],color,r*.4);
  }
  function arrow(x,y,r,color,sign=1) {
    line(x-sign*r,y,x+sign*r,y,color,r*.23);
    path([x+sign*.25*r,y-.72*r,x+sign*r,y,x+sign*.25*r,y+.72*r],color,r*.23);
  }
  function badge(str,x,y) {
    circle(x,y,13,white);text(str,x,y+.7,15,ink,'center',800);
  }
  function dots(w,h,color,step=18) {
    const nx=Math.floor((w/2-2)/step), ny=Math.floor((h/2-2)/step);
    for(let i=-nx;i<=nx;i++)
      for(let j=-ny;j<=ny;j++)
        circle(180+i*step,150+j*step,.83,color);
  }
  function star(x,y,r,color) {
    const pts=[];
    for(let i=0;i<8;i++) {const a=i*PI/4, l=i%2?r*.23:r;pts.push(x+Math.cos(a)*l,y+Math.sin(a)*l);}
    path(pts,color);
  }
  function dashed(x,y,x2,y2,color,thickness=1.5) {
    const n=Math.ceil(Math.hypot(x2-x,y2-y)/8);
    for(let i=0;i<n;i++) line(mix(x,x2,i/n),mix(y,y2,i/n),mix(x,x2,(i+.47)/n),mix(y,y2,(i+.47)/n),color,thickness);
  }
  function base(color,w,h) {rect(180-w/2,150-h/2,w,h,color);}
  // Art is in a 360 x 300 coordinate system. w and h include any surplus canvas.
  function flowers(p,w,h) {
    base(violet,w,h); dots(w,h,'#806fff',21);
    const dy=Math.min(36,(h-300)*.28);
    const ax=87, ay=84-dy, bx=232, by=181+dy;
    const slide=ease(clamp((p-.23)/.77)), away=ease(clamp(p/.65));
    const left=mix(ax,151,slide), right=mix(bx,209,slide);
    const ya=mix(ay,150,slide), yb=mix(by,150,slide);
    fade(1-away,()=>{
      star(268,50-dy,12,white);star(287,34-dy,5,lime);star(58,232+dy,10,white);
      star(74,248+dy,5,lime);
      for(const [cx,cy,petals,r,R,off] of [[ax,ay,10,12,45,0],[bx,by,6,39,80,.017]]) {
        for(let i=0;i<petals;i++) {
          const angle=i*TWO/petals+off+away*.55;
          circle(cx+Math.cos(angle)*(R+away*r*.7),cy+Math.sin(angle)*(R+away*r*.7),r*(1-away*.98),lime);
        }
      }
    });
    fade(slide,()=>{
      for (const y of [121,179]) {
        line(82,y,278,y,white,1.5);
        for(const x of [82,278])line(x,y-4,x,y+4,white,1.5);
      }
      text('58',66,151,15,white,'center',700,32,true);
      text('58',294,151,15,white,'center',700,32,true);
    });
    circle(left,ya,29,orange); circle(right,yb,29,orange);
    badge('A',mix(ax-59,151,slide),mix(ay-50,94,slide));
    badge('B',mix(bx+93,209,slide),mix(by-97,94,slide));
  }
  function contrast(p,w,h) {
    const l=17+Math.round(105*p), r=246-Math.round(124*p);
    base(digits(l),w,h);
    rect(180,150-h/2,w/2,h,digits(r));
    fade(1-p,()=>{
      for (let i=0;i<4;i++) {
        rounded(12+7*i,72+7*i,156-14*i,156-14*i,3,null,'#2b2b2b',1);
        rounded(192+7*i,72+7*i,156-14*i,156-14*i,3,null,'#d7d7d7',1);
      }
    });
    const dx=90-42*p;
    rect(180-dx-48,102,96+p,96,digits(149));rect(180+dx-48,102,96,96,digits(156));
    fade((p-.45)*2,()=>{
      text('149',180-dx,224,18,white,'center',700,80,true);
      text('156',180+dx,224,18,white,'center',700,80,true);
      text('灰度值',180,74,14,white);
    });
  }
  function arrows(p,w,h) {
    base('#112a3e',w,h);dots(w,h,'#365165');
    const left=180-92*p;
    fade(p,()=>{
      for(const y of [91,209]) {
        for(let i=0;i<=20;i++)line(left+10*i,y+11,left+10*i,y+(i%5===0?23:17),'#c0deeb',1.4);
      }
      dashed(left,55,left,244,white);dashed(left+170,55,left+170,244,white);
      dashed(left+184,55,left+184,244,white);
    });
    for(const [i,y,len] of [[1,91,170],[-1,209,184]]) {
      const x=mix(180-len/2,left,p), end=x+len;
      for(const sign of [-1,1]){
        const a=sign===1?end:x, dx=sign*i*47*(1-p), dy=44*(1-p);
        path([a+dx,y-dy,a,y,a+dx,y+dy],'#91e8d9',6);
      }
      c.lineCap='butt'; line(x,y,end,y,'#ff7734',8);c.lineCap='round';
      fade((p-.52)*2.1,()=>text(String(len),x+len*.5,y-24,20,white,'center',700,88,true));
    }
  }
  function tracks(p,w,h) {
    // All perspective ties use a common vanishing point at (180, 8).
    const sky=c.createLinearGradient(0,150-h/2,0,150+h/2);
    sky.addColorStop(0,'#32134e');sky.addColorStop(.39,'#ef6890');sky.addColorStop(.7,'#492160');sky.addColorStop(1,'#1d1642');
    base(sky,w,h);
    fade(1-.86*p,()=>{
      circle(180,51,49,'#ffb358');
      for(let i=0;i<4;i++) rect(130,41+i*10,100,1+1.2*i,'#ec6381');
      const bottom=150+h/2;
      for(const s of [-1,1]){
        path([180,72,180+s*34,58,180+s*66,66,180+s*100,33,180+s*119,39,180+s*w/2,8,180+s*w/2,bottom,180,bottom],'#46205c');
        path([180,72,180+s*70,84,180+s*118,54,180+s*w/2,75,180+s*w/2,150+h/2,180,150+h/2],'#241642');
        for(let i=0;i<10;i++) {
          const d=95+i*43, k=Math.min(1,(w/2-12)/(d-11));
          line(180+s*11,72,180+s*mix(11,d,k),mix(72,bottom-1,k),'#71396f',1.4);
        }
      }
      for(let i=0;i<20;i++){
        const z=62*Math.pow(1.126,i);
        if(z*1.02+8>bottom)break;
        const d=Math.min(z*.54,w/2-z/65);
        line(180-d,z+8,180+d,z+8,'#92528d',z/36);
      }
      for(const s of [-1,1]){
        const z=Math.min(bottom-8,w/2/.455);
        path([180+s*.39*62,70,180+s*.39*z,z+8,180+s*.455*z,z+8,180+s*.455*62,70],'#f7c4d7');
      }
    });
    fade(p,()=>{for(const x of [105,255])dashed(x,59,x,259,white,2);});
    for(const y of [104,235-117*p]) {
      rounded(105,y-6,150,12,2,lime);
    }
  }
  function cafe(p,w,h) {
    base('#878787',w,h);
    const tile=48, gap=1.8;
    for(let j=-Math.ceil(.5*h/tile);j<.5*h/tile;j++){
      const shift=tile*.5*(1-p)*([0,1,2,1][Math.abs(j)%4]-1);
      const top=Math.max(-h/2,j*tile+gap/2),bottom=Math.min(h/2,(j+1)*tile-gap/2);
      for(let i=-Math.ceil(.5*w/tile)-2;i<w/(2*tile)+1;i++){
        const left=Math.max(-w/2,i*tile+shift),right=Math.min(w/2,(i+1)*tile+shift+.2);
        if(right>left && bottom>top) rect(180+left,150+top,right-left,bottom-top,i%2?'#161526':'#fff9ea');
      }
      if(Math.abs(j*tile)<h/2-2)fade(p,()=>line(182-w/2,150+j*tile,178+w/2,150+j*tile,'#fa4e2e',2.5));
    }
  }
  function racers(p,w,h) {
    base('#818580',w,h);
    fade(1-p,()=>{
      for(let i=-Math.ceil(w/36);i<w/36;i++) {
        const x=Math.max(-w/2,i*18),right=Math.min(w/2,(i+1)*18);
        rect(180+x,150-h/2,right-x,h,i%2?'#101217':'#fdf9e9');
      }
    });
    const cycle=(time/6000)%1;
    const x=41+278*(1-Math.abs(2*cycle-1));
    fade(p,()=>{
      dashed(x,47,x,253,white,2);
      for(let y of [95,205]) {
        for(let i=0;i<=28;i++)line(40+i*10,y+32,40+i*10,y+32+(i%4===0?10:5),'#ced6d7',1.2);
      }
    });
    // Four stripe widths put both edges on the same background color.
    for(const y of [95,205])rect(x-36,y-19,72,38,y===95?'#fdfa26':'#111286');
  }
  function orbit(p,w,h) {
    base('#152f35',w,h);
    const r=120, t=time*.00133, n=12;
    circle(180,150,r,null,'#82bcb0',1.2);
    for(let j=n-1;j>=0;j--){
      const a=j*PI/n, x=r*Math.cos(a),y=r*Math.sin(a), k=Math.cos(t-a);
      fade(p,()=>line(180-x,150-y,180+x,150+y,j===0?lime:'#407065',j===0?2:1.3));
      fade(j===0?1:1-.68*p,()=>circle(180+k*x,150+k*y,8.5,j===0&&p>.16?lime:'#ff7752'));
    }
  }
  function bridge(p,w,h) {
    base('#fee6b6',w,h);
    const y=x=>150-(x-180)*.54;
    for(const shift of [0,43])line(226,y(226)+shift,303,y(303)+shift,ink,6);
    line(45,y(45),226,y(226),ink,6);
    badge('A',325,y(303));badge('B',325,y(303)+43);
    const hh=(h/2+1)*(1-p);
    rect(134,150-h/2,92,hh,'#f65f3d');
    rect(134,150+h/2-hh,92,hh,'#f65f3d');
    fade(p,()=>line(45,y(45),303,y(303),violet,6));
  }
  function colors(p,w,h) {
    base('#232046',w,h);
    const orb='#ffe5a6', stripe=['#ff441e','#2eddeb'];
    const retract=ease(clamp(p*1.37)), dx=mix(88,65,ease(clamp((p-.35)/.65)));
    const left=180-w/2, right=180+w/2, n=Math.floor((h/2-3)/7);
    for(let side=0;side<=1;side++){
      const x=side?180+dx:180-dx;
      // One stripe set sits behind each disc and the other lies over it.
      // Both discs use the exact same fill throughout the transition.
      for(let pass=0;pass<=1;pass++){
        if(pass===1)circle(x,150,65,orb);
        for(let j=-n;j<=n;j++){
          const parity=Math.abs(j)%2;
          if((parity===side)!==(pass===1))continue;
          const len=(right-180)*(1-retract);
          if(len>0)rect(side?right-len:left,148+j*7,len,4,stripe[parity]);
        }
      }
    }
    fade((p-.68)*3.125,()=>{
      rounded(144,138,72,24,6,orb);
      text('#FFE5A6',180,245,18,white,'center',700,120,true);
    });
  }
  function gaps(p,w,h) {
    base('#fffcf3',w,h);
    for(let i=0;i<3;i++) {
      const a=i*TWO/3-PI/2;
      const x=180+107*Math.cos(a),y=165+107*Math.sin(a);
      const center=a+PI+p*PI*.77;
      c.beginPath(); c.moveTo(x,y); c.arc(x,y,46,center+PI/6,center+11*PI/6); c.closePath();
      c.fillStyle=ink;c.fill();
      fade(p,()=>circle(x,y,2.8,orange));
    }
  }
  function staircase(p,w,h) {
    base('#242044',w,h); dots(w,h,'#454067',20);
    // Unit cubes follow the three perpendicular axes. Orthographic view from
    // (1,1,1) initially maps (0,0,0) and (n,n,n) to precisely the same pixel.
    const az=PI/4+p*.54, el=Math.asin(1/Math.sqrt(3))+p*.21;
    const ca=Math.cos(az),sa=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
    const project=([x,y,z])=>[(x*ca-y*sa),(x*sa+y*ca)*se-z*ce];
    const n=10, blocks=[[0,0,0]];
    for(let i=0;i<3;i++)for(let j=1;j<=n;j++){
      const b=blocks[blocks.length-1].slice();b[i]++;blocks.push(b);
    }
    const centers=blocks.map(project);
    const xs=centers.map(a=>a[0]),ys=centers.map(a=>a[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    const s=Math.min(307/(r-l+1.6),260/(b-t+1.7));
    c.save();c.translate(180-s*(r+l)/2,150-s*(b+t)/2);c.scale(s,s);
    for(const pos of blocks){
      for(let axis=0;axis<3;axis++){
        const pts=[];
        for(const pair of [[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]]){
          const vertex=pos.slice();
          vertex[axis]+=.5;vertex[(axis+1)%3]+=pair[0]; vertex[(axis+2)%3]+=pair[1];
          pts.push(...project(vertex));
        }
        path(pts,['#ff6637','#ffaf64','#ffedb1'][axis]);
        path(pts,'#291c3d',.048,true);
      }
    }
    c.restore();
    const x=180-s*(r+l)/2,y=150-s*(b+t)/2;
    const end=centers[n*3];
    fade((p-.32)*1.5,()=>{
      dashed(x,y,x+s*end[0],y+s*end[1],lime,2);
      for(const [a,b] of [[0,0],end])circle(x+s*a,y+s*b,6,lime,ink,1.5);
    });
  }
  function spiral(p,w,h) {
    base('#feeec5',w,h);
    for(let j=1;j<=7;j++) {
      const r=18*j+5, n=j*8+8, t=TWO/n;
      circle(180,150,r,null,'#42309b',9-5*p);
      fade(1-p,()=>{
        for(let i=0;i<n;i++) {
          c.save();c.translate(180,150);c.rotate(i*t+j*.125);c.translate(r,0);
          path([-5.7,-10,5.7,-1,5.7,6,-5.7,-3],'#fbf1d8');
          c.restore();
        }
      });
    }
    fade(p,()=>{
      const a=time*.0018;
      circle(180,150,95,null,orange,5);
      line(180,150,180+95*Math.cos(a),150+95*Math.sin(a),orange,2);
      circle(180+95*Math.cos(a),150+95*Math.sin(a),7,ink);
    });
  }

  function art(i,box,p,thumbnail=false) {
    const {x,y,w,h}=box;
    const s=Math.min(w/360,h/300);
    c.save();
    c.translate(x+w/2-180*s,y+h/2-150*s);
    c.scale(s,s);
    lessons[i][7](p,w/s,h/s);
    c.restore();
    // Each scene stays within its own bounds. Cover just the four corners so
    // this also runs on native canvas implementations without clipping paths.
    const r=Math.min((thumbnail?10:22)*u,w/2,h/2);
    for(let i=0;i<4;i++) {
      c.save();
      c.translate(x+(i===1||i===2?w:0),y+(i>=2?h:0));
      c.rotate(i*PI/2);
      c.beginPath();c.moveTo(-.6,-.6);c.lineTo(-.6,r);c.arc(r,r,r,PI,1.5*PI);
      c.lineTo(r,-.6);c.closePath();c.fillStyle=thumbnail&&i>=2?white:paper;c.fill();
      c.restore();
    }
  }
  function eye(x,y,size) {
    c.save();c.translate(x,y);c.rotate(-.16);c.scale(size/50,size/50);
    c.beginPath(); c.moveTo(-25,0);c.quadraticCurveTo(0,-31,25,0);c.quadraticCurveTo(0,31,-25,0);
    c.fillStyle=ink;c.fill();
    circle(0,0,13,paper);circle(0,0,10.6,violet);circle(0,0,5,ink);circle(3,-4,2.7,white);
    for(const i of [-1,0,1])line(13*i,-18+4*Math.abs(i),16*i,-23+4*Math.abs(i),ink,2.5);
    c.restore();
  }
  function gridIcon(x,y,s,color) {
    for(let dx of [-1,1])for(let dy of [-1,1])rounded(x+dx*.31*s-s*.2,y+dy*.31*s-s*.2,s*.4,s*.4,s*.09,color);
  }
  function box(x,y,w,h) {return {x,y,w,h};}
  function target(id,b) {controls.push({id,x:b.x+b.w/2,y:b.y+b.h/2,w:b.w,h:b.h});}
  function at(x,y) {
    for(let i=controls.length-1;i>=0;i--){
      const a=controls[i];
      if(Math.abs(x-a.x)<=a.w*.5 && Math.abs(y-a.y)<=a.h*.5)return a.id;
    }
    return '';
  }
  function resize(w,h) {
    touch=null;hover='';width=w;height=h;
    if(host.feed && mode==='menu')mode=beforeMenu;
    wide=w>=h*1.1 && w>=475;
    u=wide ? clamp(Math.min(w/920,h/617),.69,1.76) : clamp(Math.min(w/390,h/742),.735,1.8);
    const margin=wide?Math.min(w*.055,h*.066):Math.max(w*.045,18*u);
    const span=Math.min(w-2*margin,wide?h*1.76:Math.min(490*u,h*.819));
    const x=(w-span)/2, compact=wide?h<426:h<615;
    const top=(compact?8:wide?22:19)*u, headH=40*u;
    const ruleY=top+headH+(compact?8:16)*u;
    let stage,question,steps,panel,buttons,stack;
    if(wide) {
      const gap=Math.min(.071*span,70*u);
      const room=h-ruleY-2*margin;
      const aw=Math.min((span-gap)*.589,room*1.28);
      stage=box(x,ruleY+margin,aw,room);
      const right=x+aw+gap,rw=span-aw-gap;
      stack=room>=405*u && rw>=260*u;
      const blockH=stack?388*u:252*u;
      const start=stage.y+(room-blockH)/2;
      panel=box(right,start,rw,blockH);
      steps=start+13*u;question=start+(stack?72:65)*u;
      buttons=box(right,start+(stack?132:104)*u,rw,blockH-(stack?132:104)*u);
    }else{
      const bottom=compact?15*u:clamp(h*.04,22*u,48*u);
      const buttonH=(compact?142:155)*u;
      const gap=(compact?16:24)*u;
      const yy=ruleY+(compact?96:115)*u;
      const ah=Math.min(h-yy-bottom-buttonH-gap,span*1.26);
      const extra=h-yy-bottom-buttonH-gap-ah;
      stage=box(x,yy+.5*extra,span,ah);
      steps=ruleY+(compact?24:30)*u+extra*.23;
      question=ruleY+(compact?63:77)*u+extra*.4;
      panel=box(x,ruleY,span,h-ruleY);
      buttons=box(x,stage.y+ah+gap+extra*.18,span,buttonH);
      stack=false;
    }
    layout={x,span,top,headH,ruleY,compact,stage,steps,question,panel,buttons,stack};
    computeControls();
  }
  function menuBoxes() {
    const {x,span,ruleY}=layout;
    const cols=wide?4:3, rows=count/cols;
    const gap=(wide?13:10)*u, y=ruleY+(wide?49:61)*u;
    const cw=(span-gap*(cols-1))/cols;
    const ch=(height-y-(wide?17:24)*u-gap*(rows-1))/rows;
    return lessons.map((_,i)=>box(x+(i%cols)*(cw+gap),y+Math.floor(i/cols)*(ch+gap),cw,ch));
  }
  function summaryButtons() {
    const {x,span,ruleY}=layout;
    const w=Math.min(385*u,span), h=Math.min(59*u,(height-ruleY)*.16);
    const bx=(width-w)/2, by=height-h-(wide?26:40)*u;
    return [box(bx,by,w*.395,h),box(bx+.43*w,by,.57*w,h)];
  }
  function answerBoxes() {
    const {buttons:b,stack}=layout;
    const n=lessons[index][2].length, gap=11*u;
    const bw=stack?b.w:(b.w-gap*(n-1))/n, bh=stack?60*u:64*u;
    const start=stack?b.y+(3-n)*5*u:b.y+b.h*.34;
    return lessons[index][2].map((_,i)=>box(b.x+(stack?0:i*(bw+gap)),start+(stack?i*(bh+gap):0),bw,bh));
  }
  function proofBoxes() {
    const {buttons:b,stack}=layout;
    const result=phase==='result';
    const bh=(stack?58:51)*u;
    const y=stack?b.y+b.h*.51:b.y+b.h-bh-4*u;
    const btnW=result&&!stack?Math.min(111*u,b.w*.33):0;
    const slider=box(b.x,y,b.w-(btnW?btnW+13*u:0),bh);
    const next=stack?box(b.x,b.y+b.h-bh,b.w,bh):box(b.x+b.w-btnW,y,btnW,bh);
    return {slider,next};
  }
  function computeControls() {
    controls=[];
    const {span,x,top,headH,stage}=layout;
    if(!host.feed)target('menu',box(x+span-89*u,top-3*u,89*u,headH+6*u));
    if(mode==='menu'){
      menuBoxes().forEach((b,i)=>target('level'+(i+1),b));
    }else if(mode==='summary'){
      const [a,b]=summaryButtons();target('review',a);target('restart',b);
    }else if(phase==='guess'){
      answerBoxes().forEach((b,i)=>target('answer'+i,b));
    }else{
      const {slider,next}=proofBoxes();
      if(!host.feed)target('art',stage);
      target(host.feed?'toggle':'slider',slider);
      if(phase==='result')target('next',next);
    }
  }
  function header() {
    const {x,top,headH,ruleY,span}=layout;
    const cy=top+headH*.5;
    eye(x+21*u,cy+2*u,43*u);
    text('眼睛在骗你',x+51*u,cy,21*u,ink,'left',800);
    if(!host.feed) {
      const on=mode==='menu', hot=hover==='menu'||touch?.id==='menu';
      const bx=x+span-85*u, fg=hot?white:ink;
      rounded(bx,cy-18*u,85*u,36*u,18*u,hot?ink:null,ink,1.3*u);
      if(on)arrow(bx+21*u,cy,7*u,fg,-1);
      else gridIcon(bx+22*u,cy,14*u,fg);
      text(on?'返回':'选关',bx+55*u,cy+.2*u,15*u,fg,'center',700);
    } else {
      text(num(index+1)+' / '+count,x+span,cy,15*u,ink,'right',750,92*u,true);
    }
    line(x,ruleY,x+span,ruleY,'#d7d4cd',1);
  }
  function progressLine() {
    const {steps:y,panel:b}=layout;
    text(num(index+1),b.x,y,18*u,violet,'left',800,31*u,true);
    text('/ 12',b.x+28*u,y,13.5*u,'#706e78','left',500,49*u,true);
    const label=lessons[index][0], lw=label.length*14.5*u;
    const x=b.x+80*u, size=b.w-98*u-lw;
    const pad=3.5*u, bw=(size-(count-1)*pad)/count;
    for(let i=0;i<count;i++){
      const h=(i===index?8:5)*u;
      const color=i===index?violet:record[i]>=0?ink:'#d9d6cf';
      rounded(x+i*(bw+pad),y-h/2,bw,h,h*.5,color);
    }
    text(label,b.x+b.w,y,14*u,'#575464','right',600,lw);
  }
  function button(id,b,label,primary=false,arrowAtEnd=false) {
    const held=touch?.id===id, over=hover===id;
    const color=primary||over?white:ink;
    const fill=primary?(over?'#4131cc':violet):over?ink:white;
    const dy=held?3*u:0;
    const r=15*u;
    if(!held)rounded(b.x,b.y+3.4*u,b.w,b.h,r,primary?'#3020a2':ink);
    rounded(b.x,b.y+dy,b.w,b.h,r,fill,primary?violet:ink,1.6*u);
    const cy=b.y+dy+b.h/2, pad=arrowAtEnd?49:16;
    const left=arrowAtEnd && b.w>220*u;
    const font=id.startsWith('answer')?19:17;
    text(label,left?b.x+21*u:b.x+b.w*.5-(arrowAtEnd?10*u:0),cy+.6*u,font*u,
      color,left?'left':'center',700,b.w-pad*u);
    if(arrowAtEnd)arrow(b.x+b.w-(left?26:16)*u,cy,(left?8:6)*u,color);
  }
  function guess() {
    const {stack,buttons:b}=layout;
    const subtitle=host.feed?'点选一个答案，动手验证':'先凭直觉选，再动手验证';
    const y=stack?b.y+b.h-14*u:b.y+b.h*.115;
    text(subtitle,stack?b.x:b.x+b.w/2,y,15*u,'#6b6872',stack?'left':'center',500,b.w);
    answerBoxes().forEach((r,j)=>button('answer'+j,r,lessons[index][2][j],false,stack));
  }
  function slider(b) {
    if(host.feed){
      button('toggle',b,phase==='result'?(progress>.5?'重看原图':'再验证'):'点击验证',phase!=='result');
      return;
    }
    const cy=b.y+b.h/2;
    const radius=b.h*.45;
    const x=b.x+b.h*.5, end=b.x+b.w-b.h*.5;
    const k=mix(x,end,progress);
    rounded(b.x,cy-b.h/2,b.w,b.h,b.h/2,'#e4e0da');
    if(phase==='verify' && progress<.18 && !touch) {
      const tx=x+(end-x)*.55;
      for(let i=-1;i<=1;i++) {
        const ax=tx+i*13*u, a=time/260-i;
        fade(.59+.36*Math.sin(a),()=>path([ax-3*u,cy-5*u,ax+2*u,cy,ax-3*u,cy+5*u],violet,2.7*u));
      }
    } else {
      line(x,cy,end,cy,'#beb9b5',3*u);
      line(x,cy,k,cy,violet,3*u);
    }
    circle(end,cy,5*u,violet);
    circle(k,cy,radius,violet);
    if(phase==='verify')arrow(k,cy,9*u,white);
    else {
      for(const i of [-1,0,1])line(k+i*5*u,cy-6*u,k+i*5*u,cy+6*u,white,2*u);
    }
  }
  function proof() {
    const {buttons:b,stack}=layout;
    const {slider:bar,next}=proofBoxes();
    const item=lessons[index], correct=choice===item[3];
    const y=b.y+(stack?15:14)*u;
    const align=stack?'left':'center', x=stack?b.x:b.x+b.w/2;
    if(phase==='verify'){
      text('已选「'+item[2][choice]+'」',x,y,16*u,'#686575',align,550,b.w);
      text((host.feed?'轻点验证，':'向右拖，')+item[4],x,y+(stack?47:40)*u,21*u,ink,align,750,b.w);
    }else{
      const label=correct?'猜对了':'看走眼了';
      const color=correct?jade:coral;
      const pill=(label.length*14+21)*u;
      rounded(b.x,y-14*u,pill,28*u,12*u,color);
      text(label,b.x+pill/2,y+.5*u,14*u,white,'center',700,pill-9*u);
      text(item[5],b.x+pill+10*u,y,20*u,ink,'left',800,b.w-pill-10*u);
      text(item[6],b.x,y+(stack?47:39)*u,15.5*u,'#565263','left',500,b.w);
      if(passedAt>=0 && time-passedAt<550){
        const k=(time-passedAt)/550;
        fade(1-k,()=>rounded(b.x-4*k*u,y-(14+4*k)*u,pill+8*k*u,(28+8*k)*u,14*u,null,color,1.5*u));
      }
      button('next',next,solved()===count?'看结果':'下一关',true,true);
    }
    slider(bar);
  }
  function play() {
    const {stage,question,panel:b}=layout;
    art(index,stage,ease(progress));
    progressLine();
    text(lessons[index][1],wide?b.x:width/2,question,(wide?32:28)*u,ink,wide?'left':'center',800,b.w);
    if(phase==='guess')guess();else proof();
  }
  function menu() {
    const {x,span,ruleY}=layout, y=ruleY+(wide?24:31)*u;
    text('选择关卡',x,y,21*u,ink,'left',800);
    text('已验证 '+solved()+' / '+count,x+span,y,15*u,violet,'right',700);
    menuBoxes().forEach((b,i)=>{
      const hot=hover==='level'+(i+1)||touch?.id==='level'+(i+1);
      const cap=Math.min(31*u,b.h*.35);
      const cy=b.y+b.h-cap*.5;
      rounded(b.x,b.y,b.w,b.h,11*u,hot?'#e2dcff':white);
      art(i,box(b.x,b.y,b.w,b.h-cap),0,true);
      rounded(b.x,b.y,b.w,b.h,11*u,null,hot||index===i?violet:'#d9d6cd',hot||index===i?2*u:1);
      text(num(i+1),b.x+8*u,cy,12*u,'#655d7b','left',650,17*u,true);
      text(lessons[i][0],b.x+28*u,cy,13*u,ink,'left',700,b.w-48*u);
      if(record[i]!==-1){
        circle(b.x+b.w-11*u,cy,6.8*u,jade);mark(b.x+b.w-11*u,cy,3.6*u,white);
      }
    });
  }
  function summary() {
    const [a,b]=summaryButtons();
    const {ruleY}=layout;
    const dh=a.y-ruleY, cx=width/2, cy=ruleY+dh*.33;
    const r=Math.min(109*u,dh*.26);
    for(let i=0;i<count;i++){
      const a=(i-3)*TWO/count-PI/12;
      const good=record[i]===lessons[i][3];
      c.beginPath();c.arc(cx,cy,r*.82,a+.074,a+PI/6-.074);
      c.strokeStyle=good?violet:'#d6d2ca';c.lineWidth=r*.165;c.stroke();
    }
    eye(cx,cy,r*1.06);
    text('猜对了 '+score()+' / '+count+' 关',cx,ruleY+dh*.694,32*u,ink,'center',800,width*.89);
    text('已亲手验证全部错觉，成绩按每关最近一次判断统计',cx,ruleY+dh*.84,15*u,'#5a5767','center',500,width*.89);
    button('review',a,host.feed?'进入详情':'回看关卡');button('restart',b,'再玩一轮',true,true);
  }
  let beforeMenu='play';
  function load(i) {
    mode='play';index=i;phase='guess';progress=0;choice=-1;anim=null;passedAt=-1;
  }
  function reveal() {
    if(phase!=='verify'||progress<.97)return;
    progress=1;
    phase='result';passedAt=time;
    record[index]=choice;host.set('gallery-v1',record.slice());
    computeControls();
  }
  function animate(target) {
    anim={from:progress,to:target,elapsed:0,duration:Math.abs(progress-target)*640+80};
  }
  function activate(id) {
    if(!id)return;
    if(id==='menu'){
      if(mode==='menu')mode=beforeMenu;
      else{beforeMenu=mode;mode='menu';}
    }else if(id.startsWith('level')){
      load(Number(id.slice(5))-1);
    }else if(id==='restart'){
      record.fill(-1);host.set('gallery-v1',record.slice());
      load(0);
    }else if(id==='review'){
      if(host.feed)host.detail();
      else{beforeMenu=mode;mode='menu';}
    }else if(id.startsWith('answer')){
      choice=Number(id.slice(6));phase='verify';
    }else if(id==='toggle'||id==='art'){
      animate(phase==='result'&&progress>.88?0:1);
    }else if(id==='next'){
      if(solved()===count) mode='summary';
      else {
        let i=(index+1)%count;
        while(record[i]!==-1)i=(i+1)%count;
        load(i);
      }
    }
    hover='';computeControls();
  }
  function draw(t,dt) {
    if(!active)return false;
    if(mode==='play'){
      time+=1000*dt;
      if(anim){
        anim.elapsed+=1000*dt;
        const k=clamp(anim.elapsed/anim.duration);
        progress=mix(anim.from,anim.to,k);
        if(k>=1){anim=null;reveal();}
      }
    }
    c.lineCap='round';c.lineJoin='round';
    rect(0,0,width,height,paper);
    header();
    if(mode==='menu')menu();else if(mode==='summary')summary();else play();
    return mode==='play' && (!!anim || phase==='verify' || index===5 || index===6 ||
      (index===11 && progress>0) || (passedAt>=0 && time-passedAt<550));
  }
  function down(x,y,pointer) {
    if(touch)return;
    const id=at(x,y);hover='';
    if(!id)return;
    touch={id,pointer,x,y,origin:progress,moved:false};
    if(id==='slider'||id==='art'){
      anim=null;
      const b=proofBoxes().slider;
      touch.extent=id==='slider'?b.w-b.h:layout.stage.w*.43;
      touch.offset=id==='slider'?b.x+b.h/2:x-progress*touch.extent;
    }
  }
  function move(x,y,pointer) {
    if(!touch){hover=at(x,y);return;}
    if(pointer!==touch.pointer)return;
    if(Math.hypot(x-touch.x,y-touch.y)>5)touch.moved=true;
    if(touch.moved&&touch.extent)progress=clamp((x-touch.offset)/touch.extent);
  }
  function up(x,y,pointer) {
    if(!touch||pointer!==touch.pointer)return;
    move(x,y,pointer);
    const a=touch;touch=null;
    if(a.extent && a.moved) {
      if(progress>.93){progress=1;reveal();}
      else if(progress<.035)progress=0;
    }else if(at(x,y)===a.id){
      if(a.id==='slider') {
        const p=clamp((x-a.offset)/a.extent);
        animate(p>.84?1:p<.16?0:p);
      }else activate(a.id);
    }
  }
  function cancel(x,y,pointer) {
    if(touch && (pointer===undefined||touch.pointer===pointer)){
      progress=touch.origin;touch=null;
    }
    hover='';
  }
  function visibility(on) {
    active=on;
    if(!active)cancel();
  }
  function key(k) {
    if(host.feed||touch)return;
    if(k==='Escape'){activate('menu');return;}
    if(mode==='menu') {
      if(k>='1'&&k<='9'&&k.length===1)activate('level'+k);
      return;
    }
    if(mode==='summary'){
      if(k==='Enter')activate('restart');
      return;
    }
    if(phase==='guess') {
      const num=Number(k)-1;
      if(Number.isInteger(num)&&num>=0&&num<lessons[index][2].length)activate('answer'+num);
    }else if(phase==='result'&&k==='Enter')activate('next');
    else if(k==='ArrowRight'||k==='Enter')animate(1);
    else if(k==='ArrowLeft')animate(0);
    else if(k===' ')activate('art');
  }
  function debug() {
    const s=proofBoxes().slider;
    return {
      mode,phase,level:index+1,answer:lessons[index][3],choice,options:lessons[index][2].slice(),
      progress,solved:solved(),score:score(),stage:layout.stage,controls:controls.slice(),
      verification:{
        start:{x:s.x+s.h/2,y:s.y+s.h/2}, end:{x:s.x+s.w-s.h/2,y:s.y+s.h/2}
      }
    };
  }
  return {resize,draw,down,move,up,cancel,visibility,key,debug};
}


// Shared simulation instance. Layout and pointer coordinates use the exact same transform.
function createSurface(target, edition, adapter) {
  const ctx=target.getContext('2d');
  const pointers=new Map();
  let width=1, height=1, density=1, bounds=null, mode=null, raf=null;
  let paused=true, last=null, ready=false, dirty=false, idle=true;
  let lastBuzz=-500;
  const now=()=>performance.now();
  const host={
    ctx, platform:adapter.platform, dpr:1, feed:adapter.platform==='mobile',
    get font(){return adapter.font||'sans-serif'},
    now, invalidate, detail:()=>adapter.open(),
    canvas(w=1,h=1) {
      const layer=adapter.canvas();
      layer.width=Math.max(1,Math.round(w));layer.height=Math.max(1,Math.round(h));
      return layer;
    },
    get(key,fallback=null) {
      try {
        const raw=adapter.read(edition.id+'.'+key);
        return raw ? JSON.parse(raw) : fallback;
      } catch(e){console.warn('未能恢复本机记录',String(e));return fallback;}
    },
    set(key,value) {
      try {adapter.write(edition.id+'.'+key,JSON.stringify(value));return true;}
      catch(e){console.warn('未能写入本机记录',String(e));return false;}
    },
    saveImage(){return false;},
    share(text){return adapter.share(text);},
    vibrate(){const t=now();if(t-lastBuzz>75){lastBuzz=t;adapter.vibrate();}}
  };
  const app=createApp(host);
  function cancelAll(){
    for (const [id,p] of pointers) app.cancel?.(p.x,p.y,id,now());
    pointers.clear();
    if(mode)mode.cancel();
  }
  function layout(w,h,dpr,rectangle,view) {
    if (!view||!rectangle||w<=0||h<=0)return;
    cancelAll();
    mode=view;host.feed=mode.feed;
    width=w;height=h;
    density=Math.min(dpr||1,2.5,Math.sqrt(6400000/(w*h)));
    const bw=Math.round(w*density),bh=Math.round(h*density);
    if(target.width!==bw)target.width=bw;
    if(target.height!==bh)target.height=bh;
    const box=mode.place(rectangle,edition);
    const a=box.right-box.left,b=box.bottom-box.top;
    if(a<=0||b<=0){bounds=null;return;}
    const scale=Math.min(1,a/(a>b?556:308),b/(a>b?298:480));
    bounds={x:box.left,y:box.top,w:a,h:b,scale};
    host.bleed={left:Math.max(0,box.left/scale),top:Math.max(0,box.top/scale),
      right:Math.max(0,(w-box.right)/scale),bottom:Math.max(0,(h-box.bottom)/scale)};
    host.dpr=density*scale;
    app.resize(a/scale,b/scale,host.dpr);
    last=null;invalidate();
  }
  function visible(on) {
    if(paused===!on)return;
    paused=!on;
    if(paused) {
      cancelAll();
      if(raf!==null)cancelAnimationFrame(raf);
      raf=null;last=null;
    }
    app.visibility?.(on);
    if(on)invalidate();
  }
  function invalidate() {
    dirty=true;
    if(!paused&&bounds&&raf===null)raf=requestAnimationFrame(draw);
  }
  function draw(){
    raf=null;
    if(paused||!mode||!bounds)return;
    const t=now(),dt=last===null||idle?0:Math.min(.1,Math.max(0,(t-last)/1000));
    last=t;dirty=false;
    const {x,y,w,h,scale}=bounds;
    ctx.setTransform(density,0,0,density,0,0);
    ctx.globalAlpha=1;
    ctx.fillStyle=edition.bg;
    ctx.fillRect(0,0,width+1,height+1);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    const more=app.draw(t,dt)!==false;
    ctx.restore();
    mode.overlay(ctx,host.font);
    if(!ready){ ready=true;adapter.ready(); }
    idle=!more;
    if(more||dirty)invalidate();
  }
  function pointer(kind,x,y,id,stamp) {
    if(!bounds||paused||!mode)return;
    const t=Number.isFinite(stamp)&&stamp>0?stamp:now();
    const p={x:(x-bounds.x)/bounds.scale,y:(y-bounds.y)/bounds.scale};
    if(kind==='down'){
      if(x<bounds.x||x>bounds.x+bounds.w||y<bounds.y||y>bounds.y+bounds.h)return;
      pointers.set(id,p);
    }else if(!pointers.has(id)){
      if(!(kind==='move'&&host.platform==='pc'))return;
    }else if(kind==='move')pointers.set(id,p);
    else pointers.delete(id);
    app[kind]?.(p.x,p.y,id,t);
    invalidate();
  }
  function wheel(x,y,amount){
    if(paused||!bounds)return;
    app.wheel?.((x-bounds.x)/bounds.scale,(y-bounds.y)/bounds.scale,amount,now());
    invalidate();
  }
  function key(name){
    if(paused)return;
    app.key?.(name,now());invalidate();
  }
  return {layout,pointer,wheel,key,visible,cancelAll,invalidate,now};
}

// The detail scene continues play without recreating the simulation.
function createDetail(player){
  return {
    feed:false, place:rect=>rect, overlay(){}, cancel(){},
    input(kind,x,y,id,t){player.pointer(kind,x,y,id,t);}
  };
}

// Desktop OffscreenCanvas entry point. The host injects dy and owns immersion.
const firstFrame=dy.deferFeedReady();
const screenCanvas=dy.createCanvas();
const getView=()=>typeof dy.getWindowInfo==='function'?dy.getWindowInfo():dy.getSystemInfoSync();
const system=getView();
let width=system.windowWidth||1280,height=system.windowHeight||720;
let density=system.pixelRatio||1,shown=true,passive=false,pressed=false;
let snap=dy.getSafeArea?.()||dy.getHostSafeArea?.()||null;
const desktop={
  platform:'pc',font:'sans-serif',ready:firstFrame,
  canvas(){return dy.createCanvas();},
  read(key){return dy.getStorageSync(key);},
  write(key,data){dy.setStorageSync(key,data);},
  open(){},vibrate(){},
  async share(text){
    if(!dy.setClipboardData)return false;
    try{await dy.setClipboardData({data:text});return true;}
    catch(e){console.warn('复制不可用',String(e));return false;}
  }
};
const player=createSurface(screenCanvas,edition,desktop);
const detail=createDetail(player);
function resize(){
  const v={left:0,top:0,right:width,bottom:height};
  const outer=snap?.safeArea||snap;
  const have=outer&&[outer.top,outer.left,outer.right,outer.bottom].every(Number.isFinite);
  const base=have?outer:v;
  const avoids=(snap?.avoidAreas||[]).filter(r=>r.bottom-r.top<height*.5);
  let top=base.top,left=base.left,right=base.right,bottom=base.bottom;
  // Some PC feed versions leave the player overlay out of the safe rectangle.
  // Reserve room for the host search box, action rail and playback controls.
  top=Math.max(top,Math.min(passive?96:84,height*.138));
  left=Math.max(left,Math.min(width*.057,70));
  right=Math.min(right,width-Math.min(width*.057,70));
  bottom=Math.min(bottom,height-Math.min(height*.095,86));
  for(const r of avoids) {
    if(r.top<height*.28&&r.bottom>top)top=Math.max(top,r.bottom);
    if(r.bottom>height*.8&&r.top<bottom)bottom=Math.min(bottom,r.top);
  }
  const box={left:Math.max(0,left),top:Math.max(0,top),right:Math.min(width,right),bottom:Math.min(height,bottom)};
  player.layout(width,height,density,box,detail);
}
function changeSafe(value){snap=value;resize();}
function allow(){return shown&&!passive;}
dy.onMouseDown?.(e=>{
  if(!allow()||(e.button!=null&&e.button!==0))return;
  pressed=true;player.pointer('down',e.x,e.y,1,player.now());
});
dy.onMouseMove?.(e=>{
  if(!allow())return;
  if(pressed&&e.buttons===0){pressed=false;player.cancelAll();player.invalidate();return;}
  player.pointer('move',e.x,e.y,1,player.now());
});
dy.onMouseUp?.(e=>{
  if(!pressed||(e.button!=null&&e.button!==0))return;
  pressed=false;player.pointer('up',e.x,e.y,1,player.now());
});
dy.onKeyDown?.(e=>{if(allow()&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)player.key(e.key);});
dy.onWheel?.(e=>{if(allow())player.wheel(e.x,e.y,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1));});
dy.onWindowResize?.(e=>{
  if(!(e.windowWidth>0&&e.windowHeight>0))return;
  width=e.windowWidth;height=e.windowHeight;density=getView().pixelRatio||density;
  pressed=false;resize();
});
dy.onSafeAreaChange?.(changeSafe);
dy.onHostSafeAreaChange?.(changeSafe);
dy.onLifecycleChange?.(state=>{
  shown=state.visible!==false&&state.type!=='hide';
  passive=state.scene==='feed';
  if(!allow()){pressed=false;player.cancelAll();}
  if(shown)resize();
  player.visible(shown);
});
resize();
player.visible(shown);

})();
