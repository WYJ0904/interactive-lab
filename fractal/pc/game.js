(function(){
"use strict";
const edition={"id":"06-fractal","name":"Fractal Universe · 分形宇宙","en":"Fractal Universe","bg":"#050a15","accent":"#8cf3de","ink":"#091c26","cta":"自由探索"};
// Fractal Universe · 分形宇宙
// Every brushstroke of the field comes from a complex recurrence. All positions
// are in logical pixels. Complex coordinates and saved views use JS doubles.
function createApp(host) {
  'use strict';
  let ctx=host.ctx;
  const PI=Math.PI, TAU=PI*2, mint='#8cf3de', white='#f6fbff', soft='#b8cad7';
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const mix=(a,b,u)=>a+(b-a)*u, smooth=u=>u*u*(3-2*u);
  const number=(v,p)=>Number(v).toFixed(p);
  const magnification=z=>z>=1e8?number(z/1e8,2)+' 亿×':z>=10000?number(z/10000,2)+' 万×':z>=100?Math.round(z)+'×':number(z,z<10?2:1)+'×';
  const maxZoom=1e10, minZoom=.25;
  const families=['Mandelbrot','Julia','Burning Ship','Tricorn','Multibrot','Celtic'];
  const formula=['z² + c','z² + c','(|x| + i|y|)² + c','(x − iy)² + c','z³ + c','|x² − y²| + 2xyi + c'];
  // name, type, real, imaginary, zoom, palette, phase, density, rotation, Julia c
  const atlas=[
    ['海马星云',0,-.74521,.11276,2350,0,.03,.4,-2.25],
    ['紫藤花环',1,0,0,1.49,1,.88,.9,.88,-.79,.15],
    ['燃烧之船',2,-1.76,-.036,73,3,.04,.76,PI],
    ['三角星芒',3,0,0,1.05,2,.11,1,-.52],
    ['三次引力',4,0,0,1.45,1,.8,.96,.45],
    ['凯尔特之眼',5,-.61,0,1.07,4,.6,1,0],
    ['深海回声',0,-.743645127887151,.13182745335533,128000,2,.21,.28,.76],
    ['双子珊瑚',1,0,0,1.33,3,.08,.68,-.85,-.70176,-.3842],
    ['初始宇宙',0,-.55,0,.99,0,.92,1,0]
  ];
  function preset(scene) {
    const [,kind,x,y,zoom,pal,phase,density,angle,a=-.79,b=.15]=atlas[scene];
    return {scene,kind,x,y,zoom,pal,phase,density,angle,a,b,quality:1};
  }
  function iterations(s) {
    const bonus=s.kind===0&&s.zoom>12000?Math.max(0,Math.log2(s.zoom/12000)*32):0;
    return clamp(Math.round((118+Math.log2(Math.max(1,s.zoom))*10+bonus)*s.quality),48,1536);
  }
  function valid(v) {
    if(!v || !Number.isInteger(v.scene)||!atlas[v.scene]||v.kind!==atlas[v.scene][1]) return false;
    if(!Number.isInteger(v.pal)||!palettes[v.pal]) return false;
    return [['x',-4,4],['y',-4,4],['zoom',minZoom,maxZoom],['phase',0,1],['density',.1,2],['angle',-PI,PI],['quality',.5,2],['a',-2,2],['b',-2,2]]
      .every(([k,l,h])=>Number.isFinite(v[k])&&v[k]>=l&&v[k]<=h);
  }
  const palettes = [
    ["潮汐鎏金","030714 0b1a3a 12416b 1e93a9 76efd9 fff4cc f5b775 df6939 742842 1b1328 030714"],
    ["星际紫晶","08081b 311461 7840b5 b881ec f3c4ff fff1d9 ff888f bf365e 50194c 1e0d32 08081b"],
    ["冰川极光","010d18 0b2457 074f91 29b7de 9bfaf6 edfff9 89eeaa 20938f 0d4c6c 071731 010d18"],
    ["红莲暮色","110711 2c132c 84133e e13444 fc7e50 fff8cd fcca73 d66133 6d1926 280d1c 110711"],
    ["月光白银","050508 121320 303444 6e758b c5cbdb fffef8 dbd6c4 9d998b 444444 202124 050508"]
  ];
  function gradient(id) {
    const colors=palettes[id][1].split(" ").map(c=>c.match(/../g).map(v=>parseInt(v,16)));
    const bytes=new Uint8Array(4096);
    for(let i=0;i<1024;i++) {
      const t=i/1024*(colors.length-1), k=Math.floor(t), p=t-k;
      for(let j=0;j<3;j++) bytes[i*4+j]=Math.round(colors[k][j]*(1-p)+colors[k+1][j]*p);
      bytes[4*i+3]=255;
    }
    return bytes;
  }
  // The camera is anchored to the safe rectangle, even when its rendered
  // field extends beyond it on all four sides. Account for rounded raster
  // dimensions independently along the axes, including for the HD export.
  function projection(s,w,h) {
    const f=s.field;
    if(!f)return {cx:w*.5,cy:h*.5,unit:3.2/(Math.min(w,h)*s.zoom),aspect:1};
    return {
      cx:(W*.5-f.x)*w/f.w,cy:(H*.5-f.y)*h/f.h,
      unit:3.2*f.w/(Math.min(W,H)*s.zoom*w),aspect:f.h*w/(f.w*h)
    };
  }
  // Double precision kernel shared by the detail renderer and the export path.
  function raster(s,w,h,start,end,lut,out,p=0) {
    const {x:cx,y:cy,zoom,kind,a,b,phase,density,angle,iter}=s;
    const {cx:ox,cy:oy,unit,aspect}=projection(s,w,h);
    const dx=Math.cos(angle)*unit,dy=Math.sin(angle)*unit;
    const julia=kind===1, cubic=kind===4;
    const inv=Math.log2(cubic?3:2);
    for (let row=start;row<end;row++) {
      const vrow=(row+.5-oy)*aspect;
      const real=cx+vrow*dy,imag=cy-vrow*dx;
      for (let col=0;col<w;col++) {
        const x0=real+(col+.5-ox)*dx,y0=imag+(col+.5-ox)*dy;
        let x=julia?x0:0,y=julia?y0:0;
        const r=julia?a:x0,i=julia?b:y0;
        let gx=julia?1:0,gy=0,dc=julia?0:1;
        let n=0,xx=x*x,yy=y*y,trap=1.e6,pr=0,pi=0;
        if(kind===0) {
          const t=(r-.25)**2+i*i;
          if(t*(t+r-.25)<.25*i*i||(r+1)**2+i*i<.0625) n=iter;
        }
        for(;n<iter&&xx+yy<256;n++) {
          let u=xx-yy,v=2*x*y;
          if (kind===0||julia||cubic) {
            const dr=cubic?3*u:2*x,di=cubic?3*v:2*y;
            const xr=dr*gx-di*gy,yi=di*gx+dr*gy;
            gx=xr+dc;gy=yi;
            if(gx>1e15||gx< -1e15||gy>1e15||gy< -1e15) {gx*=1e-15;gy*=1e-15;dc=0;}
          }
          if(kind===2) v=Math.abs(v);
          else if(kind===3) v=-v;
          else if(cubic) {u=x*(xx-3*yy);v=y*(3*xx-yy)}
          else if(kind===5) u=Math.abs(u);
          x=u+r;y=v+i;
          xx=x*x;yy=y*y;
          if(n>0) trap=Math.min(trap,xx+yy);
          if((n&31)===31){
            if(pr===x&&pi===y){n=iter;break}
            pr=x;pi=y;
          }
        }
        if(n>=iter) {
          const j=Math.max(0,1-Math.sqrt(Math.min(1,trap)));
          out[p++]=3+4*j;out[p++]=5+10*j;out[p++]=14+14*j;
        } else {
          const f=n+1-Math.log2(.5*Math.log(xx+yy))/inv;
          const t=(.031*f+.3*Math.log(1+Math.max(.01,f)))*density+phase;
          const k=(Math.floor(t*1024)&1023)*4;
          const ux=x*gx+y*gy,uy=y*gx-x*gy;
          const ray=(ux*.62+uy*.7846)/Math.sqrt(ux*ux+uy*uy+1e-30);
          const l=(kind===0||julia||cubic ? .76+ray*.4 : .95)*(.94+.06*Math.cos(3.14159*f));
          out[p++]=lut[k]*l;out[p++]=lut[k+1]*l;out[p++]=lut[k+2]*l;
        }
        out[p++]=255;
      }
    }
  }
  

  // WebGL 1 and 2. The orbit texture holds a double-precision CPU reference
  // rounded only after iteration. Above ~100x we follow the small separation
  // dz instead of adding screen offsets to a low-precision center coordinate.
  function makeGPU() {
    const glLayer=host.canvas(2,2);
    if(!glLayer) return null;
    const gl=glLayer.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
    if(!gl || gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision<22) return null;
    const floatTex=!!gl.getExtension('OES_texture_float');
    const program=gl.createProgram();
    function attach(type,src) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader); gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,'attribute vec2 pt; void main(){gl_Position=vec4(pt,0.,1.);}');
    attach(gl.FRAGMENT_SHADER,`
      precision highp float;
      precision highp int;
      uniform int kind, limit, steps;
      uniform vec2 center, origin, juliaC, unit, colorParam;
      uniform float aspect;
      uniform sampler2D colors;
      uniform highp sampler2D orbit;
      vec2 mul(vec2 a,vec2 b) {
        return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);
      }
      void main() {
        vec2 offset=mul((gl_FragCoord.xy-origin)*vec2(1.,aspect),unit);
        vec2 point=center+offset;
        vec2 c=kind==1?juliaC:point;
        vec2 z=kind==1?point:vec2(0.);
        vec2 g=kind==1?vec2(1.,0.):vec2(0.);
        float dc=kind==1?0.:1.;
        float trap=1.e6;
        vec2 delta=vec2(0.), ref=vec2(0.);
        int j=0, n=0;
        for(int i=0;i<1536;i++) {
          if(i>=limit||dot(z,z)>=256.) break;
          vec2 z2=mul(z,z);
          if(kind==0||kind==1||kind==4) {
            g=mul(kind==4?3.*z2:2.*z,g)+vec2(dc,0.);
            if(max(abs(g.x),abs(g.y))>1.e15){g*=1.e-15;dc=0.;}
          }
          if(steps>0) {
            delta=mul(2.*ref+delta,delta)+offset;
            j++;
            ref=texture2D(orbit,vec2((float(j)+.5)/2048.,.5)).xy;
            z=ref+delta;
            // Rebase at z0=0 to keep the relative error small near a return.
            if(dot(z,z)<dot(delta,delta)||j>=steps){
              delta=z;ref=vec2(0.);j=0;
            }
          } else {
            if(kind==2) z2.y=abs(z2.y);
            else if(kind==3) z2.y=-z2.y;
            else if(kind==4) z2=mul(z2,z);
            else if(kind==5) z2.x=abs(z2.x);
            z=z2+c;
          }
          if(i>0)trap=min(trap,dot(z,z));
          n++;
        }
        vec3 rgb;
        if(n>=limit) {
          rgb=(vec3(3.,5.,14.)+vec3(4.,10.,14.)*(1.-sqrt(min(1.,trap))))/255.;
        } else {
          float f=float(n)+1.-log2(.5*log(dot(z,z)))/(kind==4?1.5849625:1.);
          float u=(.031*f+.3*log(1.+max(.01,f)))*colorParam.y+colorParam.x;
          float light=.95;
          if(kind==0||kind==1||kind==4) {
            vec2 dir=mul(z,vec2(g.x,-g.y));
            float ray=dot(dir,vec2(.62,.7846))*inversesqrt(dot(dir,dir)+1.e-30);
            light=.76+.4*ray;
          }
          rgb=texture2D(colors,vec2(fract(u),.5)).rgb*light*(.94+.06*cos(3.14159*f));
        }
        gl_FragColor=vec4(rgb,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u={};
    for(const name of ['kind','limit','steps','origin','aspect','unit','center','colorParam','juliaC','colors','orbit'])
      u[name]=gl.getUniformLocation(program,name);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pt=gl.getAttribLocation(program,'pt');
    gl.enableVertexAttribArray(pt); gl.vertexAttribPointer(pt,2,gl.FLOAT,false,0,0);
    function initTexture(texNum,name){
      gl.activeTexture(gl.TEXTURE0+texNum);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.uniform1i(u[name],texNum);
      for (const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
      for (const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    }
    initTexture(0,'colors');initTexture(1,'orbit');
    const samples=new Float32Array(2048*4);
    if(gl.getError()!==gl.NO_ERROR)throw Error('GPU initialization failed');
    let oldPal=-1,refX,refY,refSteps=0,refDone=false,firstDraw=true;
    function run(s,w,h,finalPass) {
      if(gl.isContextLost && gl.isContextLost()) throw Error('context lost');
      if(glLayer.width!==w||glLayer.height!==h){glLayer.width=w;glLayer.height=h;}
      gl.viewport(0,0,w,h);
      if(oldPal!==s.pal){
        gl.activeTexture(gl.TEXTURE0);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1,0,gl.RGBA,gl.UNSIGNED_BYTE,tables[s.pal]);
        oldPal=s.pal;
      }
      const useOrbit=s.kind===0&&floatTex&&s.zoom>90;
      // The reference orbit depends only on the center. Zooming, rotation
      // and palette changes can use the same floating-point texture.
      if(useOrbit&&(refX!==s.x||refY!==s.y||(!refDone&&refSteps<s.iter))) {
        let zx=0,zy=0;
        refX=s.x;refY=s.y;refSteps=0;
        const count=Math.min(1536,s.iter+64);
        while(refSteps<count && zx*zx+zy*zy<256) {
          const next=zx*zx-zy*zy+s.x;
          zy=2*zx*zy+s.y;zx=next;
          refSteps++;
          samples[refSteps*4]=zx;samples[refSteps*4+1]=zy;
        }
        refDone=zx*zx+zy*zy>=256;
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,1,0,gl.RGBA,gl.FLOAT,samples);
      }
      const steps=useOrbit?Math.min(refSteps,s.iter):0;
      gl.uniform1i(u.kind,s.kind);gl.uniform1i(u.limit,s.iter);gl.uniform1i(u.steps,steps);
      gl.uniform2f(u.center,s.x,s.y);gl.uniform2f(u.juliaC,s.a,s.b);
      const {cx,cy,unit,aspect}=projection(s,w,h);
      gl.uniform2f(u.origin,cx,h-cy);gl.uniform1f(u.aspect,aspect);
      gl.uniform2f(u.unit,unit*Math.cos(s.angle),unit*Math.sin(s.angle));
      gl.uniform2f(u.colorParam,s.phase,s.density);
      gl.drawArrays(gl.TRIANGLES,0,3);
      // getError can block until the GPU queue drains on Android. Validate
      // first use and settled renders, never the continuous animation loop.
      if(firstDraw||finalPass){
        firstDraw=false;
        if(gl.getError()!==gl.NO_ERROR) throw Error('render failed');
      }
      return glLayer;
    }
    return {floatTex,run};
  }
  const tables=palettes.map((_,i)=>gradient(i));
  let W=0,H=0,D=1,S=1,land=false,pad=0,scene=preset(0);
  let field={x:0,y:0,w:0,h:0},extended=false;
  let revision=0,changed=-1e6,rendered=-1,stage=-1,frame=null,job=null,gpu,render='pending';
  let gpuFault='',detail=0,paused=false;
  // Use fixed size steps and hysteresis to avoid reallocating the WebGL
  // backbuffer or changing the sampling grid on every animation frame.
  const motionSizes=[14500,23000,36000,56000,95000,150000,220000,315000];
  const performanceBands=[0,1].map(()=>({level:-1,fast:0,stalls:0,cpu:false}));
  let compact=false,lastPass=null,displayPose=null;
  let panel='',focus=false,auto=null,tween=null,photo=null,still=null;
  let hint='',hintEnd=0,controls=[],press=null,grab=null,points=new Map();
  let previewSheet=null,photoLayer=null;
  // Stable ping-pong buffers keep the last complete CPU frame available
  // during a render and are reused across quality levels and resizes.
  const layers=[host.canvas(1,1),host.canvas(1,1)];
  const maskLayer=host.canvas(1,1),motionLayer=host.canvas(1,1);
  const previewBudgets=[5200,7500,11000,16000,23000,33000,48000,69000];
  let maskDirty=true,previewData=null,sampleLevel=3,sampleSeconds=.16;
  try {gpu=makeGPU();} catch(e) {gpu=null;gpuFault=String(e);}
  // A sparse, deterministic star field belongs to the interface. The hidden
  // controls mode and all PNG exports show only the mathematical field.
  const sky=[];
  let seed=1903;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  for(let i=0;i<1800;i++)sky.push([random(),random(),random()]);
  function stardust(){
    const count=Math.min(sky.length,Math.round(field.w*field.h/(1300*S)));
    ctx.save();
    for(let i=0;i<count;i++) {
      const [u,v,l]=sky[i];
      const x=field.x+u*field.w,y=field.y+v*field.h;
      if(l>.972) {
        ctx.globalAlpha=.58;
        const radius=2.25*S;
        path([x-radius,y,x+radius,y],'#c9ffe8',.6*S);
        path([x,y-radius,x,y+radius],'#c9ffe8',.6*S);
        circle(x,y,radius*.34,white);
      } else {
        ctx.globalAlpha=.12+.54*l;
        circle(x,y,(.24+l*l*.55)*S,white);
      }
    }
    ctx.restore();
  }
  const saved=host.get('stars',[]);
  const stars=Array.isArray(saved)?saved.filter(valid).slice(0,6):[];
  const favoriteKeys=Object.keys(scene);
  const sessionOnly=new Set();
  function matchesView(entry){
    for(const key of favoriteKeys)if(entry[key]!==scene[key])return false;
    return true;
  }
  function persistStars(){
    if(!host.set('stars',stars))return false;
    sessionOnly.clear();
    return true;
  }
  function say(str) {hint=str;hintEnd=host.now()+2150;}
  function touch() {
    changed=host.now(); revision++;
    scene.zoom=clamp(scene.zoom,minZoom,maxZoom);
    scene.x=clamp(scene.x,-4,4);scene.y=clamp(scene.y,-4,4);
    scene.angle=scene.angle>PI?scene.angle-TAU:scene.angle< -PI?scene.angle+TAU:scene.angle;
    if(scene.phase<0||scene.phase>1)scene.phase-=Math.floor(scene.phase);
  }
  function resize(w,h,dpr){
    W=w;H=h;D=dpr||1;land=W>=H*1.18;
    const {left=0,top=0,right=0,bottom=0}=host.bleed||{};
    field={x:-left,y:-top,w:w+left+right,h:h+top+bottom};
    extended=left+top+right+bottom>0;
    compact=host.platform==='mobile'||Math.min(W,H)<=580;
    lastPass=null;displayPose=null;maskDirty=true;
    S=clamp(Math.min(W/366,H/620),.8,1.24);
    if(land)S=clamp(Math.min(W/670,H/391),.78,1.18);
    pad=Math.round((land?21:18)*S);
    job=null;rendered=-1;stage=-1;changed=-1e6;
    if(photo){photo=null;say('尺寸已变化，请重新拍摄');}
    if(host.feed){panel='';focus=false;hintEnd=0;}
    still=null;controls=[];cancel();revision++;
  }
  // CPU work is split into small horizontal strips. The previous complete
  // image remains available to the compositor while a sharper frame builds.
  function makeJob(state,w,h,canvas,level) {
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    const c=canvas.getContext('2d');
    // Moving previews have one reusable pixel buffer and one upload per
    // complete field. Keep tiny rows interruptible even at deep coordinates.
    const moving=level===0;
    const strip=Math.max(1,Math.min(20,Math.floor((moving?68000:850000)/(w*state.iter))));
    if(moving&&(!previewData||previewData.width!==w||previewData.height!==h)){
      previewData=c.createImageData(w,h);
    }
    const data=moving?previewData:c.createImageData(w,strip);
    return {state,w,h,canvas,c,data,strip,row:0,level,revision,started:host.now(),moving};
  }
  function advance(b,budget) {
    const deadline=host.now()+budget;
    do {
      const end=Math.min(b.h,b.row+b.strip);
      raster(b.state,b.w,b.h,b.row,end,tables[b.state.pal],b.data.data,b.moving?b.row*b.w*4:0);
      if(!b.moving)b.c.putImageData(b.data,0,b.row);
      b.row=end;
    } while(b.row<b.h && host.now()<deadline);
    if(b.row!==b.h)return false;
    if(b.moving)b.c.putImageData(b.data,0,0);
    return true;
  }
  function renderState(){
    return {...scene,iter:iterations(scene),field:extended?field:null};
  }
  function adapt(t){
    const pass=lastPass;
    lastPass=null;
    if(!pass)return;
    const {band,start,continuous,pixels,elapsed}=pass;
    // Report compositor latency as well as JS submission time. An idle gap
    // between pointer events or opening a menu is not a GPU workload.
    const interval=continuous&&t-start<800?t-start:0;
    const ms=Math.max(elapsed,interval);
    if(ms>50){
      band.fast=0;
      band.level=Math.max(0,band.level-(ms>88?2:1));
      if(pixels<62000&&(ms>85||band.level===0)){
        if(++band.stalls>=2)band.cpu=true;
      }
    }else{
      if(ms<38)band.stalls=0;
      if(ms<23&&++band.fast>=15){
        band.level=Math.min(motionSizes.length-1,band.level+1);
        band.fast=0;
      }else if(ms>=23)band.fast=0;
    }
  }
  function update(t) {
    if(!W||!H||still) return false;
    const state=renderState();
    const orbit=state.kind===0&&gpu&&gpu.floatTex&&state.zoom>90;
    const band=performanceBands[orbit||(state.kind===0&&performanceBands[1].cpu)?1:0];
    if(band.level<0)band.level=compact?2:4;
    const active=!!(tween||auto||grab||t-changed<150);
    const glOK=gpu&&!band.cpu&&(active||!band.stalls)&&(state.zoom<105||(orbit&&state.zoom<3e8));
    // Grade 0 gives motion feedback, 1 is a quick preview, 2 is the final pass.
    const preview=stage===0||((compact||!glOK)&&rendered!==revision);
    const target=active||(!glOK&&!frame)?0:preview?1:2;
    if(rendered===revision&&stage>=target) return active;
    const area=field.w*field.h;
    const maxArea=Math.min(area*Math.max(1.45,D)**2,host.platform==='mobile'?1200000:2050000);
    const movingBudget=motionSizes[band.level];
    const middle=compact&&!frame?36000:Math.max(115000,stage===0?detail:0);
    const newChapter=displayPose&&displayPose.scene!==scene.scene;
    const motionLimit=newChapter?7500:Math.min(previewBudgets[sampleLevel],clamp(7000000/state.iter,7500,69000));
    const budget=glOK?(target===2?maxArea:target===1?middle:movingBudget)
      :target===2?Math.min(maxArea,state.iter>700?400000:980000):target===1?middle:
        frame?motionLimit:clamp(3500000/state.iter,6000,30000);
    const scale=Math.sqrt(Math.min(maxArea,budget)/area);
    const w=Math.max(2,Math.round(field.w*scale)),h=Math.max(2,Math.round(field.h*scale));
    if(glOK) {
      job=null;
      try {
        const submitted=host.now();
        frame=gpu.run(state,w,h,target===2);
        displayPose=state;
        rendered=revision;stage=target;render=orbit?'GPU + orbit':'GPU';
        detail=w*h;
        if(target<2)lastPass={band,start:t,submitted,pixels:detail,elapsed:0,continuous:!!(auto||tween)};
        return active||target!==2;
      } catch(e) {gpu=null;gpuFault=String(e);return true;}
    }
    if(job&&job.revision!==revision&&(job.level!==0||!active||job.state.scene!==scene.scene)) job=null;
    if(!job){
      const canvas=layers[0]===frame?layers[1]:layers[0];
      if(active&&frame){
        if(auto){
          // Sample the next point along the actual orbit. The full frame
          // will be reprojected to the current pose when it becomes ready.
          camera(auto,auto.elapsed+Math.min(.12,sampleSeconds*.55),state);
          state.iter=iterations(state);
          state.predicted=true;
        }
        // An extra margin covers camera movement while the next strips render.
        state.field={x:field.x-.09*field.w,y:field.y-.09*field.h,w:field.w*1.18,h:field.h*1.18};
      }
      job=makeJob(state,w,h,canvas,target);
    }
    const ready=advance(job,!frame?Infinity:job.moving?(compact?3.2:5):8);
    if(ready){
      if(job.moving&&auto&&displayPose?.scene===job.state.scene){
        const seconds=(host.now()-job.started)/1000;
        sampleSeconds=.6*sampleSeconds+.4*seconds;
        if(seconds>.32)sampleLevel=Math.max(0,sampleLevel-(seconds>.55?2:1));
        else if(seconds<.105)sampleLevel=Math.min(previewBudgets.length-1,sampleLevel+1);
      }
      frame=job.canvas;rendered=job.revision;stage=job.level;detail=job.w*job.h;
      displayPose=job.state;job=null;render='CPU 64';
    }

    return !!job||rendered!==revision||stage<2||active;
  }
  function drawField(){
    if(still){ctx.drawImage(still,field.x,field.y,field.w,field.h);return;}
    if(!frame)return;
    const p=displayPose,b=p?.field||field;
    // Redisplay the last complete mathematical field at the current camera
    // while a CPU refinement is pending. Scale, rotation and translation are
    // precisely the same complex-plane projection used by the input code.
    if((job||rendered!==revision||p?.predicted)&&p&&p.scene===scene.scene&&p.a===scene.a&&p.b===scene.b){
      const ratio=scene.zoom/p.zoom,tilt=scene.angle-p.angle;
      const dx=p.x-scene.x,dy=p.y-scene.y,k=Math.min(W,H)*scene.zoom/3.2;
      const c=Math.cos(scene.angle),s=Math.sin(scene.angle);
      const x=k*(dx*c+dy*s),y=k*(dx*s-dy*c);
      if(ratio>.7&&(ratio<2.4||auto)&&Math.abs(x)<.3*W&&Math.abs(y)<.3*H){
        ctx.save();ctx.translate(W/2+x,H/2+y);ctx.rotate(tilt);ctx.scale(ratio,ratio);
        ctx.drawImage(frame,b.x-W/2,b.y-H/2,b.w,b.h);
        ctx.restore();
        return;
      }
    }
    ctx.drawImage(frame,b.x,b.y,b.w,b.h);
  }
  const previewSize=96;
  function buildPreviews(){
    const n=previewSize,radius=10;
    previewSheet=host.canvas(n*3,n*3);
    const c=previewSheet.getContext('2d'),data=c.createImageData(n,n);
    for(let i=0;i<atlas.length;i++){
      const p=preset(i);
      raster({...p,iter:iterations(p)},n,n,0,n,tables[p.pal],data.data);
      // Precompute the four transparent corners once. Mobile canvases do not
      // all support path clipping, but already support RGBA pixel buffers.
      for(let y=0;y<radius;y++)for(let x=0;x<radius;x++){
        const alpha=255*clamp(radius+.5-Math.hypot(radius-x-.5,radius-y-.5),0,1);
        for(const row of [y,n-1-y])for(const col of [x,n-1-x])data.data[4*(row*n+col)+3]=alpha;
      }
      c.putImageData(data,n*(i%3),n*Math.floor(i/3));
    }
  }
  function snap(){
    stop();panel='';
    const scale=Math.min(2560/Math.max(field.w,field.h),Math.sqrt(4200000/(field.w*field.h)));
    try {
      if(!photoLayer)photoLayer=host.canvas(1,1);
      photo=makeJob(renderState(),Math.round(field.w*scale),Math.round(field.h*scale),photoLayer,2);
    }
    catch(e){focus=true;say('已隐藏控件，可使用系统截屏');}
  }
  function processPhoto(){
    try {
      if(!advance(photo,10))return;
      const ok=host.saveImage(photo.canvas,'Fractal-'+(scene.scene+1)+'-'+Date.now()+'.png');
      if(ok) say('高清原图已导出  '+photo.w+' × '+photo.h);
      else {still=photo.canvas;focus=true;say('请使用系统截屏，轻点画面返回');}
    } catch(e) {focus=true;say('可使用系统截屏，轻点画面返回');}
    photo=null;
  }
  function saveHere(){
    stop();
    const same=stars.find(matchesView);
    if(same){say(sessionOnly.has(same)?'这处坐标仅本次可用':'这处坐标已收藏');return}
    if(stars.length>=6){panel='stars';say('已满 6 处，请先移除一处');return}
    const entry={...scene};
    stars.unshift(entry);
    if(persistStars())say('已收藏当前坐标');
    else {sessionOnly.add(entry);say('未能写入设备，仅本次可用');}
  }
  function load(s){
    stop();scene={...s};panel='';touch();
  }
  function stop(){auto=null;tween=null;}
  function offset(x,y,view) {
    const k=3.2/(Math.min(W,H)*view.zoom);
    const dx=(x-W/2)*k,dy=(H/2-y)*k,c=Math.cos(view.angle),s=Math.sin(view.angle);
    return [dx*c-dy*s,dx*s+dy*c];
  }
  function anchor(x,y,zoom) {
    const u=offset(x,y,scene);
    zoom=clamp(zoom,minZoom,maxZoom);
    const v=offset(x,y,{...scene,zoom});
    return {x:scene.x+u[0]-v[0],y:scene.y+u[1]-v[1],zoom};
  }
  function animatedZoom(f,x=W/2,y=H/2) {
    const from={...scene};stop();
    const to=anchor(x,y,scene.zoom*f);
    if(to.zoom===from.zoom){say(f>1?'已到当前精度上限':'已到全景范围');return;}
    tween={from,to,start:host.now(),duration:480};
  }
  function camera(route,elapsed,view){
    const {first,origin}=route;
    const time=first?10:origin.scene===6?30:15;
    const p=clamp(elapsed/time,0,1);
    const travel=smooth(p);
    const z0=first?origin.zoom:origin.scene===6?1:origin.zoom*.5;
    const z1=first?origin.zoom*2.4:origin.scene===6?1e7:origin.zoom*1.6;
    view.zoom=clamp(z0*(z1/z0)**travel,minZoom,maxZoom);
    view.angle=origin.angle+travel*(origin.scene===6?1.95:.66);
    view.phase=origin.phase+.17*travel;
    return p;
  }
  function tick(t,dt) {
    if(tween){
      const {from,to,start,duration}=tween;
      const p=smooth(clamp((t-start)/duration,0,1));
      const z=from.zoom*(to.zoom/from.zoom)**p;
      const u=(1/from.zoom-1/z)/(1/from.zoom-1/to.zoom);
      scene.x=mix(from.x,to.x,u);scene.y=mix(from.y,to.y,u);scene.zoom=z;
      if(p>=1)tween=null;
      touch();
    }
    if(!auto)return;
    auto.elapsed+=dt;
    const {elapsed,origin}=auto;
    const p=camera(auto,elapsed,scene);
    touch();
    if(p>=1) {
      const order=[0,6,1,2,4,3,7,5,8];
      const next=order[(order.indexOf(origin.scene)+1)%order.length];
      scene=preset(next);auto={first:false,origin:{...scene},elapsed:0};
      if(next===6)scene.zoom=1;
    }
  }
  // Canvas typography, custom vector glyphs, and hit regions share coordinates.
  function setPaint(paint){
    // Some native 2D hosts otherwise carry the alpha of the previous solid
    // color into a gradient. Each gradient has its own explicit alpha stops.
    if(typeof paint!=='string'){
      ctx.globalAlpha=1;
      ctx.fillStyle='#ffffff';
    }
    ctx.fillStyle=paint;
  }
  function rect(x,y,w,h,r,fill,line,weight=1) {
    r=Math.min(r,w/2,h/2);
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
    if(fill){setPaint(fill);ctx.fill();}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=weight;ctx.stroke();}
  }
  function circle(x,y,r,fill,line,weight=1) {
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){setPaint(fill);ctx.fill();}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=weight;ctx.stroke();}
  }
  function path(points,color,width=1,fill=false) {
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill();}
    else {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  function txt(str,x,y,size,color=white,align='left',bold=false,mono=false,max=1000){
    ctx.font=(bold?'bold ':'')+(size*S)+'px '+(mono?'monospace':'sans-serif');
    ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillStyle=color;
    ctx.fillText(String(str),x,y,max);
  }
  function spaced(str,x,y,size,spacing,col){
    for(const ch of str) {
      txt(ch,x,y,size,col,'left',true);
      x+=ctx.measureText(ch).width+spacing*S;
    }
  }
  function gradientY(y,h,stops) {
    const g=ctx.createLinearGradient(0,y,0,y+h);
    for(const [k,color] of stops)g.addColorStop(k,color);
    return g;
  }
  function glyph(name,x,y,size,color=white){
    ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);
    const line=(...v)=>path(v,color,1.8);
    switch(name){
      case 'atlas':
        line(-9,-7,-3,-10,3,-7,9,-10,9,7,3,10,-3,7,-9,10,-9,-7);
        line(-3,-10,-3,7);line(3,-7,3,10);break;
      case 'color':
        for(const [x,y] of [[0,-4.3],[-4.2,3.5],[4.2,3.5]])circle(x,y,5.7,null,color,1.65);
        break;
      case 'play':path([-6,-9,9,0,-6,9],color,1,true);break;
      case 'pause':rect(-6,-8,4,16,1,color);rect(2,-8,4,16,1,color);break;
      case 'tune':
        for(let i=0;i<3;i++){
          const y=i*6.8-6.8,x=i===1?-4:3;
          line(-10,y,x-2.4,y);line(x+2.4,y,10,y);circle(x,y,2.25,null,color,1.7);
        }
        break;
      case 'stars':line(-7,-9,7,-9,7,10,0,5,-7,10,-7,-9);line(-3,-3,3,-3);break;
      case 'saved':case 'favorite':{
        const p=[];
        for(let i=0;i<=10;i++){const a=(i-2.5)*PI/5,r=i%2?5.3:10.5;p.push(r*Math.cos(a),r*Math.sin(a));}
        path(p,color,1.7,name==='saved');break;
      }
      case 'photo':
        line(-10,-5,-5,-5,-3,-8,3,-8,5,-5,10,-5,10,8,-10,8,-10,-5);
        circle(0,1,4.25,null,color,1.7);break;
      case 'focus':
        for(const a of [-1,1])for(const b of [-1,1])line(4*a,9*b,9*a,9*b,9*a,4*b);
        break;
      case 'home':circle(0,0,7,null,color,1.8);circle(0,0,2,color);
        for(const d of [-1,1]){line(7*d,0,10*d,0);line(0,7*d,0,10*d);}break;
      case 'plus':line(0,-7,0,7);line(-7,0,7,0);break;
      case 'minus':line(-7,0,7,0);break;
      case 'close':line(-6,-6,6,6);line(-6,6,6,-6);break;
      case 'next':line(-3,-6,3,0,-3,6);break;
      case 'check':line(-7,0,-2,5,7,-5);break;
      case 'trash':line(-8,-6,8,-6);line(-3,-9,3,-9);line(-6,-3,-5,9,5,9,6,-3);line(0,-2,0,5);break;
    }
    ctx.restore();
  }
  function region(id,x,y,w,h,fn,drag){
    controls.push({id,x,y,w,h,fn,drag});
  }
  function ringButton(id,x,y,icon=id,back=true){
    const entry=id==='favorite'&&stars.find(matchesView);
    const accent=entry?(sessionOnly.has(entry)?'#ffbd7d':mint):white;
    if(back)circle(x,y,19*S,press?.b.id===id?'#1e5057':'rgba(4,15,28,.58)',entry?accent:'rgba(206,242,255,.25)');
    glyph(entry?'saved':icon,x,y,21*S,accent);
    region(id,x-21*S,y-21*S,42*S,42*S,()=>act(id));
  }
  function logo(x,y) {
    ctx.save();ctx.translate(x,y);ctx.scale(S,S);
    for(let j=0;j<10;j++){
      ctx.rotate(TAU/10);ctx.beginPath();ctx.moveTo(0,-3);
      ctx.bezierCurveTo(6,-3,11,1,12.6,10.3);
      ctx.bezierCurveTo(10,6,6,2,0,2);
      ctx.strokeStyle=mint;ctx.lineWidth=1.25;ctx.stroke();
    }
    ctx.restore();
  }
  function header(){
    const y=pad+18*S;
    logo(pad+16*S,y);
    txt('分形宇宙',pad+41*S,y-5*S,19,white,'left',true);
    spaced('FRACTAL UNIVERSE',pad+42*S,y+12*S,7.2,1.06,mint);
    const r=W-pad-18*S;
    if(!host.feed) {
      ringButton('focus',r,y);
      ringButton('photo',r-46*S,y);
      ringButton('favorite',r-92*S,y);
    }
  }
  function marker(x,y,col){
    path([x-6*S,y,x-1.5*S,y-1.5*S,x,y-6*S,x+1.5*S,y-1.5*S,x+6*S,y,x+1.5*S,y+1.5*S,x,y+6*S,x-1.5*S,y+1.5*S],col,1,true);
  }
  function hud(t){
    const barW=Math.min(W-2*pad,423*S),left=(W-barW)/2,barH=76*S;
    const base=H-pad-barH*.5;
    const wide=land&&W>914*S;
    const textY=wide?H-pad-45*S:base-100*S;
    const tx=pad+4*S;
    const code=String(scene.scene+1).padStart(2,'0');
    marker(tx+6*S,textY-31*S,mint);
    spaced(code+'   '+families[scene.kind].toUpperCase(),tx+19*S,textY-30*S,10,1.45,mint);
    const name=atlas[scene.scene][0];
    txt(name,tx,textY+2*S,30,white,'left',true);
    const nameWidth=ctx.measureText(name).width;
    if(!host.feed)glyph('next',tx+nameWidth+14*S,textY+2*S,20*S);
    region('scene',tx-5*S,textY-40*S,nameWidth+36*S,65*S,()=>host.feed?load(preset((scene.scene+1)%atlas.length)):act('atlas'));
    const mag=magnification(scene.zoom);
    txt(mag,tx,textY+34*S,13,white,'left',true,true);
    const pos=tx+ctx.measureText(mag).width+11*S;
    path([pos,textY+29*S,pos,textY+39*S],'rgba(222,250,255,.55)');
    txt(palettes[scene.pal][0],pos+11*S,textY+34*S,12,soft);
    if(!host.feed){
      const zx=W-pad-20*S,zy=wide?H-pad-67*S:textY-14*S;
      rect(zx-20*S,zy-63*S,40*S,126*S,20*S,'rgba(4,15,28,.58)','rgba(207,242,255,.25)');
      for(const [n,id] of ['plus','minus','home'].entries())ringButton(id,zx,zy+(n-1)*42*S,id,false);
      for(const d of [-1,1])path([zx-10*S,zy+d*21*S,zx+10*S,zy+d*21*S],'rgba(215,243,255,.22)');
      if(!land&&H/S>690&&W/S>=344&&mag.length<8) {
        const label=auto?'轻点画面暂停漫游':host.platform==='mobile'?'双指缩放 · 拖动探索':'轻点放大 · 拖动探索';
        txt(label,zx-37*S,textY+34*S,10.6,'rgba(215,236,249,.78)','right',false,false,102*S);
      }
    }
    const ids=host.feed?['previous','auto','nextView']:['atlas','color','auto','tune','stars'];
    const labels=host.feed?['上一处',auto?'暂停漫游':'自动漫游','下一处']:['星图','色彩',auto?'暂停漫游':'自动漫游','参数','收藏'];
    rect(left,base-barH*.5,barW,barH,25*S,'rgba(7,19,34,.89)','rgba(183,229,240,.21)');
    for(let i=0;i<ids.length;i++) {
      const id=ids[i],bw=barW/ids.length,x=left+bw*(i+.5);
      if(id==='auto'){
        const y=base-12.5*S;
        const g=gradientY(y-21*S,42*S,[[0,'#c8ffec'],[1,'#62decb']]);
        circle(x,y,22.5*S,'rgba(77,224,204,.16)','rgba(145,255,233,.52)',1);
        circle(x,y,20*S,g);
        if(auto){
          const angle=t/590;
          circle(x+Math.cos(angle)*23*S,y+Math.sin(angle)*23*S,2.4*S,white);
        }
        glyph(auto?'pause':'play',x+(!auto?1:0),y,21*S,'#052634');
      } else if(host.feed) {
        txt(i===0?'‹':'›',x,base-10*S,27,white,'center');
      } else glyph(id,x,base-9*S,23*S,press?.b.id===id?mint:white);
      txt(labels[i],x,base+19.5*S,11.8,id==='auto'?mint:white,'center',id==='auto');
      region(id,x-bw/2,base-barH/2,bw,barH,()=>act(id));
    }
  }
  function section(){
    const title={atlas:'分形星图',color:'色彩实验室',tune:'探索参数',stars:'坐标收藏'}[panel];
    const height={atlas:372,color:349,tune:scene.kind===1?402:305,stars:384}[panel];
    const w=Math.min(W-2*pad,land?Math.min(402*S,W*.56):442*S);
    const h=Math.min(H-2*pad,height*S);
    const x=land?W-w-pad:(W-w)*.5,y=H-h-pad;
    const left=x+17*S,right=x+w-17*S,inner=right-left,top=y+55*S,bottom=y+h-15*S;
    controls=[];
    region('outside',0,0,W,H,()=>{panel='';});
    region('sheet',x,y,w,h,()=>{});
    rect(x,y,w,h,23*S,'rgba(5,15,29,.96)','rgba(199,243,253,.23)');
    txt(title,left,y+28*S,18,white,'left',true);
    ringButton('close',right-9*S,y+27*S,'close',false);
    if(panel==='atlas') {
      const gap=7*S,cw=(inner-2*gap)/3,ch=(bottom-top-2*gap)/3;
      if(!previewSheet)buildPreviews();
      for(let i=0;i<atlas.length;i++) {
        const cx=left+(i%3)*(cw+gap),cy=top+Math.floor(i/3)*(ch+gap);
        const radius=Math.min(cw,ch)*10/96;
        const n=previewSize;
        ctx.drawImage(previewSheet,n*(i%3),n*Math.floor(i/3),n,n,cx,cy,cw,ch);
        const sh=gradientY(cy+ch*.28,ch*.72,[[0,'rgba(2,8,19,0)'],[1,'rgba(2,8,19,.95)']]);
        rect(cx,cy,cw,ch,radius,sh);
        txt(atlas[i][0],cx+cw/2,cy+ch-14*S,12,white,'center',true,false,cw-5*S);
        if(i===scene.scene)rect(cx,cy,cw,ch,radius,null,mint,2);
        region('view'+i,cx,cy,cw,ch,()=>load(preset(i)));
      }
      return;
    }
    function slider(id,label,cy,lo,hi,show){
      const f=(scene[id]-lo)/(hi-lo),px=left+f*inner;
      txt(label,left,cy-16*S,12,soft);
      txt(show,right,cy-16*S,12,mint,'right',true,true);
      rect(left,cy,inner,3.5*S,S*2,'#37445a');
      if(px>left)rect(left,cy,px-left,3.5*S,S*2,mint);
      circle(px,cy+1.75*S,6.6*S,white,'#6ad4c6',1.3);
      region(id,left-9*S,cy-24*S,inner+18*S,35*S,()=>{},px=>{
        scene[id]=lo+(hi-lo)*clamp((px-left)/inner,0,1);
        touch();
      });
    }
    if(panel==='color'){
      const gap=(bottom-top)/7.65;
      for(let i=0;i<palettes.length;i++) {
        const cy=top+gap*(i+.47),pal=palettes[i];
        const g=ctx.createLinearGradient(left,0,right-93*S,0);
        pal[1].split(' ').forEach((s,j,list)=>g.addColorStop(j/(list.length-1),'#'+s));
        rect(left,cy-gap*.32,inner-93*S,gap*.64,8*S,g,i===scene.pal?mint:'rgba(200,244,255,.18)');
        txt(pal[0],right-79*S,cy,12,i===scene.pal?mint:white);
        if(i===scene.pal)glyph('check',right-7*S,cy,17*S,mint);
        region('palette'+i,left,cy-gap/2,inner,gap,()=>{scene.pal=i;touch();});
      }
      slider('phase','色相偏移',bottom-gap*1.52,0,1,Math.round(scene.phase*360)+'°');
      slider('density','色带密度',bottom-gap*.25,.1,2,number(scene.density,2));
      return;
    }
    if(panel==='tune'){
      const z=scene.zoom,dp=clamp(Math.ceil(Math.log10(z))+5,7,15);
      const fields=scene.kind===1?['a','b','quality','angle']:['quality','angle'];
      const unit=(bottom-top)/(fields.length+2.75);
      txt(families[scene.kind],left,top+7*S,13,mint,'left',true);
      txt('z → '+formula[scene.kind],right,top+7*S,12,white,'right',false,true,inner*.56);
      txt('Re   '+number(scene.x,dp),left,top+unit*.86,12,soft,'left',false,true,inner);
      txt('Im   '+number(scene.y,dp),left,top+unit*1.34,12,soft,'left',false,true,inner);
      txt(magnification(scene.zoom),right,top+unit*.86,11,white,'right',true,true,inner*.32);
      const opts={
        a:['常数实部',-1.5,1.5,number(scene.a,5)],
        b:['常数虚部',-1.5,1.5,number(scene.b,5)],
        quality:['迭代上限',.5,2,iterations(scene)+' 次'],
        angle:['观察角度',-PI,PI,Math.round(scene.angle/PI*180)+'°']
      };
      fields.forEach((id,i)=>{
        const [name,min,max,s]=opts[id];slider(id,name,top+unit*(2.33+i),min,max,s);
      });
      const yy=bottom-unit*.41;
      rect(left,yy-unit*.36,inner,unit*.72,10*S,'#172e40');
      txt('恢复初始参数',x+w/2,yy,12,white,'center');
      region('defaults',left,yy-unit*.46,inner,unit*.92,()=>{scene=preset(scene.scene);touch();});
      return;
    }
    txt(stars.length+' / 6',left+89*S,y+29*S,12,mint,'left',false,true);
    const step=(bottom-top)/7;
    if(!stars.length) {
      glyph('favorite',x+w/2,top+step*2.25,40*S,mint);
      txt('收藏喜欢的画面，随时回到这里',x+w/2,top+step*3.36,13,white,'center');
      txt('坐标、角度和配色会一起保存',x+w/2,top+step*4.02,11.5,soft,'center');
    }
    stars.forEach((s,i)=>{
      const cy=top+step*(i+.5);
      const col='#'+palettes[s.pal][1].split(' ')[4];
      marker(left+8*S,cy,col);
      const temporary=sessionOnly.has(s);
      txt(atlas[s.scene][0]+(temporary?' · 仅本次':''),left+23*S,cy-7*S,12.5,temporary?'#ffbd7d':white,'left',true,false,inner-134*S);
      txt(magnification(s.zoom),right-38*S,cy-7*S,11,soft,'right',false,true);
      txt(number(s.x,9)+'  '+number(s.y,9),left+23*S,cy+9*S,10,soft,'left',false,true,inner-57*S);
      glyph('trash',right-9*S,cy,17*S,soft);
      region('restore'+i,left,cy-step*.48,inner-37*S,step*.96,()=>load(s));
      region('remove'+i,right-31*S,cy-step*.48,40*S,step*.96,()=>{
        stars.splice(i,1);sessionOnly.delete(s);say(persistStars()?'已移除坐标':'更改仅本次有效');
      });
    });
    rect(left,bottom-step*.82,inner,step*.82,11*S,mint);
    txt('收藏当前坐标',x+w/2,bottom-step*.41,13,'#052634','center',true);
    region('capture',left,bottom-step,inner,step,saveHere);
  }

  function backdrop(paint){
    setPaint(paint);
    ctx.fillRect(field.x,field.y,field.w,field.h);
  }
  function shade(){
    if(!extended){
      backdrop(gradientY(0,H,[[0,'rgba(4,10,24,.8)'],[.24,'rgba(4,10,24,0)'],[.54,'rgba(4,10,24,0)'],[.81,'rgba(4,10,24,.68)'],[1,'rgba(4,10,24,.97)']]));
      return;
    }
    // Keep the controls legible without an abrupt seam at the safe area.
    const at=v=>clamp((v*H-field.y)/field.h,0,1);
    backdrop(gradientY(field.y,field.h,[
      [0,'rgba(4,10,24,.74)'],[at(0),'rgba(4,10,24,.64)'],
      [at(.23),'rgba(4,10,24,0)'],[at(.54),'rgba(4,10,24,0)'],
      [at(.81),'rgba(4,10,24,.63)'],[at(1),'rgba(4,10,24,.78)'],[1,'rgba(4,10,24,.82)']
    ]));
    if(field.w>W){
      const sides=ctx.createLinearGradient(field.x,0,field.x+field.w,0);
      sides.addColorStop(0,'rgba(4,10,24,.34)');
      sides.addColorStop((W*.12-field.x)/field.w,'rgba(4,10,24,0)');
      sides.addColorStop((W*.88-field.x)/field.w,'rgba(4,10,24,0)');
      sides.addColorStop(1,'rgba(4,10,24,.44)');
      backdrop(sides);
    }
  }
  function transition(){
    if(!auto)return;
    const time=auto.first?10:auto.origin.scene===6?30:15;
    const fade=Math.max(auto.first?0:1-auto.elapsed/.46,1-(time-auto.elapsed)/.46,0);
    if(fade>0)backdrop('rgba(5,10,21,'+.52*clamp(fade,0,1)+')');
  }
  function previewComposite(){
    // On slow high-DPR devices rotate and shade the mathematical image on a
    // compact surface. Composite to the screen once and keep the UI native.
    const screen=ctx;
    if(maskDirty){
      const scale=Math.min(1,Math.sqrt(221000/(field.w*field.h)));
      maskLayer.width=motionLayer.width=Math.max(1,Math.round(field.w*scale));
      maskLayer.height=motionLayer.height=Math.max(1,Math.round(field.h*scale));
      ctx=maskLayer.getContext('2d');
      ctx.save();
      ctx.scale(maskLayer.width/field.w,maskLayer.height/field.h);
      ctx.translate(-field.x,-field.y);
      ctx.lineCap='round';ctx.lineJoin='round';
      stardust();shade();
      ctx.restore();maskDirty=false;
    }
    ctx=motionLayer.getContext('2d');
    ctx.save();
    ctx.scale(motionLayer.width/field.w,motionLayer.height/field.h);
    ctx.translate(-field.x,-field.y);
    backdrop('#050a15');drawField();transition();
    ctx.restore();
    ctx.drawImage(maskLayer,0,0);
    ctx=screen;
    ctx.drawImage(motionLayer,field.x,field.y,field.w,field.h);
  }
  function draw(t,dt){
    if(paused)return false;
    adapt(t);
    tick(t,dt);
    const busy=update(t);
    if(photo) processPhoto();
    ctx.lineCap='round';ctx.lineJoin='round';
    const cached=compact&&!focus&&!still&&frame&&render==='CPU 64'&&stage===0;
    if(cached)previewComposite();
    else{
      backdrop('#050a15');drawField();transition();
      if(lastPass)lastPass.elapsed=host.now()-lastPass.submitted;
      if(!focus){stardust();shade();}
    }
    controls=[];
    if(!focus){
      if(panel)section();
      else {header();hud(t);}
    }
    if(photo) {
      controls=[];
      const p=photo.row/photo.h;
      rect(W/2-120*S,H-92*S-pad,240*S,88*S,18*S,'rgba(5,18,33,.97)');
      txt('高清渲染  '+Math.round(p*100)+'%',W/2-97*S,H-59*S-pad,14,white,'left',true);
      ringButton('cancelPhoto',W/2+90*S,H-59*S-pad,'close',false);
      rect(W/2-98*S,H-30*S-pad,196*S,4*S,2*S,'#304557');
      rect(W/2-98*S,H-30*S-pad,196*S*p,4*S,2*S,mint);
    }
    if(hint&&t<hintEnd&&!host.feed) {
      const l=Math.min(W-2*pad,(hint.length*12.8+36)*S),cy=H*.21;
      rect((W-l)/2,cy-17*S,l,34*S,17*S,'rgba(3,16,31,.9)','rgba(193,255,240,.23)');
      txt(hint,W*.5,cy,12.5,white,'center',false,false,l-14*S);
    }
    if(!busy&&!photo&&!auto&&!tween&&t>=hintEnd)return false;
  }
  function act(id){
    if(id==='auto') {
      if(auto)stop();
      else {stop();auto={origin:{...scene},first:true,elapsed:0};}
      return;
    }
    stop();
    switch(id){
      case 'cancelPhoto':photo=null;break;
      case 'focus':focus=!focus;still=null;if(focus)say('轻点画面恢复控件');break;
      case 'photo':snap();break;
      case 'favorite':saveHere();break;
      case 'plus':animatedZoom(2);break;
      case 'minus':animatedZoom(.5);break;
      case 'home':load(preset(scene.scene));break;
      case 'close':panel='';break;
      case 'nextView':case 'previous':
        load(preset((scene.scene+atlas.length+(id==='previous'?-1:1))%atlas.length));break;
      default:panel=id;
    }
  }
  function pair(){
    const [a,b]=points.values();
    return b?{x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.max(3,Math.hypot(a.x-b.x,a.y-b.y))}:{x:a.x,y:a.y,d:1};
  }
  function begin(moved){
    const p=pair();
    grab={...p,from:{...scene},moved,stopOnly:!!auto};
    stop();
  }
  function down(x,y,id,t){
    if(press||points.size>=2)return;
    if(!points.size){
      for(let i=controls.length-1;i>=0;i--) {
        const b=controls[i];
        if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){
          press={b,id,x,y};if(b.drag)b.drag(x);return;
        }
      }
    }
    if(photo)return;
    points.set(id,{x,y});
    begin(points.size===2);
  }
  function move(x,y,id,t){
    if(press?.id===id){if(press.b.drag)press.b.drag(x);return}
    if(!points.has(id)||host.feed||still||!grab)return;
    points.set(id,{x,y});
    const p=pair(),g=grab;
    if(!g.moved&&Math.hypot(p.x-g.x,p.y-g.y)<4)return;
    grab.moved=true;
    const o=offset(g.x,g.y,g.from);
    scene.zoom=clamp(g.from.zoom*p.d/g.d,minZoom,maxZoom);
    const e=offset(p.x,p.y,scene);
    scene.x=g.from.x+o[0]-e[0];scene.y=g.from.y+o[1]-e[1];
    touch();
  }
  function up(x,y,id,t){
    if(press?.id===id){
      const {b}=press;press=null;
      if(!b.drag&&x>b.x-5&&x<b.x+b.w+5&&y>b.y-5&&y<b.y+b.h+5)b.fn();
      return;
    }
    if(!points.delete(id))return;
    if(points.size){begin(true);return}
    if(grab&&!grab.moved&&!grab.stopOnly){
      if(focus){act('focus');hintEnd=0;}
      else if(host.feed)act('nextView');
      else animatedZoom(2.45,x,y);
    }
    grab=null;
  }
  function cancel(){points.clear();press=null;grab=null;}
  function visibility(active){paused=!active;lastPass=null;cancel();}
  function wheel(x,y,d){
    if(photo||still||panel||host.feed||points.size)return;
    stop();
    const to=anchor(x,y,scene.zoom*Math.exp(-clamp(d,-520,520)*.0021));
    if(scene.zoom===to.zoom&&d<0)say('已到当前精度上限');
    Object.assign(scene,to);touch();
  }
  function key(k){
    if(host.feed)return;
    if(k==='Escape'){if(photo)photo=null;else if(panel)panel='';else if(focus)act('focus');else stop();return}
    if(panel||photo||still)return;
    const map={'+':'plus','=':'plus','-':'minus','0':'home',' ':'auto','f':'focus','s':'favorite','p':'photo',ArrowLeft:'previous',ArrowRight:'nextView'};
    if(map[k])act(map[k]);
  }
  function debug(){
    const buttons={};
    for(const b of controls)buttons[b.id]=[b.x+b.w/2,b.y+b.h/2];
    const entry=stars.find(matchesView);
    return {...scene,buttons,panel,render,stage,detail,rendered,shownZoom:displayPose?.zoom,shownScene:displayPose?.scene,ready:rendered===revision&&stage===2,auto:!!auto,palette:scene.pal,stars:stars.length,favorite:!!entry,sessionOnly:sessionOnly.has(entry),photo:photo?photo.row/photo.h:null,focus,gpuFault};
  }
  return {resize,draw,down,move,up,cancel,visibility,wheel,key,debug};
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
