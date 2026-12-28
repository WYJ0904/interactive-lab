export function makeFactory(window,withTypeface){
// Cosmic Frontier • original procedural illustration, navigation and field journal.
// Logical pixels are supplied by the host. No DOM controls or external assets.
function createCosmic(canvas, width, height, dpr = 1) {

  const ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b, x));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = t => (t=clamp(t), t*t*(3-2*t));
  const pad = (n,k=2) => String(n).padStart(k,'0');
  const warm = '#ffdea0', white = '#f8f9ff', subtle = '#b3c3d4';
  function rng(seed) {
    let n = seed|0;
    return () => {
      let t = n = (n + 0x6d2b79f5)|0;
      t = Math.imul(t ^ t>>>15, t | 1);
      t ^= t + Math.imul(t ^ t>>>7,t|61);
      return ((t ^ t>>>14)>>>0)/4294967296;
    };
  }
  const pick = (r,a) => a[Math.floor(r()*a.length)];
  const hex = h => [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
  let skyLayer,ringLayer,moonPage,airLayer;
  function layer(w,h=w,previous) {
    const c = previous || document.createElement('canvas');
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    return c;
  }
  function radial(c,x,y,r,stops) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    for (let i=0; i<stops.length; i+=2) g.addColorStop(stops[i], stops[i+1]);
    c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
  }
  function circle(c,x,y,r,fill,stroke,lw=1) {
    c.beginPath(); c.arc(x,y,Math.max(0,r),0,TAU);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=lw; c.stroke(); }
  }
  function line(c,x,y,X,Y,color,lw=1) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.lineWidth=lw; c.strokeStyle=color; c.stroke();
  }

  // Celestial catalog. Separate random streams keep IDs stable at every visual quality.
  const start='雾寒晴烬银梦月光青霜流夜澄星暮雪云蓝金风映朝初深远静赤雨天明长玄海翠紫沉露浮秋夏白苍丹微玉碧松虹浅野春水';
  const end='岚海明屿落沙云湾烟河汐阳歌林虹弦潮川羽原星舟原桥环昼风珊灵雪石梦辰澜灯竹影泉岸晶岛尘月谷流溪城花芒湖';
  const kinds=[
    ['云带巨行星','氢与氦','0c2447 176a8e 67c4df f8f2d2 c6824e 723927 e5a85d ffeaca',-155,-39,37000,80500,['高空急流把云层拉成绸带','极地风暴沿着云带向东漂移','深处的闪电照亮了厚厚的云层']],
    ['海洋行星','氮与水汽','02152d 084575 11b8bb 7ad6b0 ccc892 617f56 344c51 91a7a4',-9,49,4300,10400,['浅海在群岛之间泛着微光','大洋上空盘旋着巨大的气旋','狭长的陆桥横跨两片大洋']],
    ['熔岩行星','硫化气体','100b15 22171f 482331 713b31 331d24 7f3227 ff601b ffde70',730,1220,2200,8100,['熔岩顺着断层流向低地','黑色岩壳下翻涌着岩浆潮','大地裂开一道道发光的伤口']],
    ['冰封行星','稀薄甲烷','061633 1a396b 456ca7 a9c7ee cdecfa 7ab5cb 364060 ffffff',-228,-97,1800,9500,['冰原的裂缝里结满了新霜','冻结的海洋深处传来低鸣','极寒凝成的冰层覆盖了山谷']],
    ['沙漠行星','二氧化碳','2e1940 682f35 984d36 db804d fcba78 ffe0b0 b06347 f8bd87',-27,140,2950,12250,['长风把沙海推成一道道浪峰','干涸的河床直通远处的盆地','暮色里扬起一场铜色沙暴']],
    ['冰巨行星','氢与甲烷','100e34 4c4299 8f7ac9 d2cbff 707de2 2958aa 35b9dc c5f5ff',-217,-124,17300,36250,['云层深处传来沉闷的雷声','冰晶随风汇入明亮的云带','巨大的旋涡在高纬度缓慢漂移']],
    ['岩质行星','极稀薄','141629 312a41 684942 978480 b7afa4 675653 493846 d2c3ac',-162,193,1200,6300,['细碎的岩屑填平了古老的海盆','陨石留下的疤痕横穿高原','黑色山脉在晨光里投下长影']]
  ];
  const stars = [
    ['金黄主序星','ffca89'],['橙矮星','ff9d5a'],['红矮星','ff714e'],['蓝白巨星','9ecfff'],['白色恒星','ffede0']
  ];
  const home = '728416';
  function build(seed) {
    const root = Number(seed), r = rng(root+8429), names = new Set();
    function name(suggested) {
      let n=suggested;
      while (!n || names.has(n)) n=pick(r,start)+pick(r,end);
      names.add(n); return n;
    }
    const galaxies = [];
    let total=0;
    for (let a=0;a<6;a++) {
      const g = {name:name(), key:root*37+a, color:pick(r,['ffe1ac','a4caff','f3a7ac','9be1ee','c4afff']), stars:[]};
      const count = 4+Math.floor(r()*3);
      for (let b=0;b<count;b++) {
        const s={name:name(), light:a+b===0?0:Math.floor(r()*stars.length), planets:[]};
        const np=4+Math.floor(r()*3);
        for(let p=0;p<np;p++) {
          const id = 100*a+10*b+p, key = (root*997+id*7717+127)|0;
          const v=rng(key), first=id===0 && seed===home;
          const k=first?0:Math.floor(v()*kinds.length), info=kinds[k], gas=k===0||k===5;
          const moons=Array.from({length:first?2:Math.floor(v()*(gas?4:3))},(_,i)=>({
            name:pick(r,start)+pick(r,end)+'卫',radius:Math.round(390+v()*1960),shade:pick(v,['9db5cf','b1ac99','b5a2ae','9e8f80']),key:key+112*i
          }));
          const ring=first||v()<(gas?.78:.19);
          const desc = pick(v,info[7])+(ring?pick(v,['，冰环在日出时变成金色。','，碎冰沿轨道织成光环。','，星环的影子扫过赤道。']):moons.length?'，'+moons[0].name+'正从地平线上升起。':'，夜空中没有一颗卫星。');
          s.planets.push({id,key,name:name(first?'云澜':null),k,type:info[0],air:info[1],gas,moons,ring,desc,
            temp:Math.round(mix(info[3],info[4],v())),radius:Math.round(mix(info[5],info[6],v())),
            tilt:first?-.35:mix(-.56,.46,v()), hue:v()*.24-.12, light:s.light});
          total++;
        }
        g.stars.push(s);
      }
      galaxies.push(g);
    }
    return {galaxies,total};
  }
  let seed=home, catalog=build(seed), gIndex=0, sIndex=0, pIndex=0;
  const galaxy=()=>catalog.galaxies[gIndex], star=()=>galaxy().stars[sIndex], planet=()=>star().planets[pIndex];
  let visits={}, revision=0, page=0, dialog='', draft='', slot=0;
  const ids=()=>visits[seed]||[];
  const byId=id=>{
    const g=catalog.galaxies[Math.floor(id/100)], s=g && g.stars[Math.floor(id/10)%10];
    return s && s.planets[id%10];
  };
  function discover() {
    const id=planet().id;
    if (!visits[seed]) visits[seed]=[];
    if (!ids().includes(id)) { ids().push(id); revision++; }
  }

  // Seamless value noise. Periodic coordinates wrap around the meridian.
  function noise(seed) {
    const random=rng(seed), lattice=new Float32Array(256*256);
    for(let i=0;i<lattice.length;i++) lattice[i]=random();
    return (x,y)=>{
      const a=Math.floor(x), b=Math.floor(y);
      x-=a; y-=b;
      x*=x*(3-2*x); y*=y*(3-2*y);
      const n=a&255,m=(a+1)&255,k=(b&255)<<8,l=((b+1)&255)<<8;
      return mix(mix(lattice[k+n],lattice[k+m],x),mix(lattice[l+n],lattice[l+m],x),y);
    };
  }
  function field(seed, n, rough=.53) {
    const out=new Float32Array(n*n), r=rng(seed);
    let scale=4, amplitude=.95;
    while(scale<=n) {
      const d=new Float32Array(scale*scale);
      for(let i=0;i<d.length;i++) d[i]=(r()-.5)*amplitude;
      for(let y=0;y<n;y++) {
        const b=y*scale/n,j=Math.floor(b),k=j*scale,l=((j+1)%scale)*scale,fy=smooth(b-j);
        for(let x=0;x<n;x++) {
          const a=x*scale/n,i=Math.floor(a),m=(i+1)%scale;
          out[y*n+x]+=mix(mix(d[k+i],d[l+i],fy),mix(d[k+m],d[l+m],fy),smooth(a-i));
        }
      }
      scale*=2; amplitude*=rough;
    }
    const mask=n-1;
    return (x,y)=>{
      x*=n; y*=n;
      const i=Math.floor(x),j=Math.floor(y),a=i&mask,b=(i+1)&mask,c=(j&mask)*n,d=((j+1)&mask)*n;
      return mix(mix(out[c+a],out[c+b],x-i),mix(out[d+a],out[d+b],x-i),y-j);
    };
  }
  function makeSky(key, w, h) {
    const c=skyLayer=layer(w,h,skyLayer), q=c.getContext('2d'), img=q.createImageData(w,h), data=img.data;
    const r=rng(key), f=field(key^1737,256,.62);
    const palette = key===Number(home)*37 ? [[36,88,148],[186,92,84],[238,201,170]] : pick(r,[
      [[49,85,144],[181,83,76],[240,181,143]],[[50,56,124],[112,73,154],[172,222,238]],
      [[48,55,136],[36,140,168],[244,202,147]],[[24,92,125],[150,73,116],[255,202,169]]
    ]);
    const base=[3,7,17];
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++) {
      const u=x/w,v=y/h,t=v+(u-.5)*.55-.39;
      const d=f(u*.76+.3,v*.8+.32), s=f(u*.74+1.8*d*.16,v*.86+.17*d);
      const fog=f(u*.95+.12*s+.6,v*.92+.16*s+.65);
      const detail=f(2*u+.33*fog+1.3,2*v+.3*d);
      const z=t+.38*d+.16*s+.09*detail;
      const haze=(.55+.7*detail+1.15*fog)*(1.02-clamp(Math.abs(z)*2.1));
      const ph=clamp(.12+fog-.8*s+detail*.3);
      const cloud=clamp(.44+s+d*.4+detail*.56+fog*.6);
      const ridge=1/(1+z*z*72),core=clamp((.55+detail+fog*.58-.5*ph)*ridge*1.5);
      const grain=r()*3, brightness=(1-ph)*(.2+.8*sin(Math.PI*v));
      for(let j=0;j<3;j++) {
        const c1=palette[0][j]*haze*(.3+cloud*.87);
        const c2=palette[1][j]*cloud*ridge;
        const c3=palette[2][j]*core*core*.72;
        data[i++]=base[j]+grain+Math.max(0,c1+c2+c3)*brightness;
      }
      data[i++]=255;
    }
    q.putImageData(img,0,0);
    q.globalCompositeOperation='lighter';
    const lights=['#fff5ea','#ffce9f','#afdcff','#def0ff'];
    for(let i=0;i<w*h/86;i++) {
      const u=r(), v=i%2?r():.44-(u-.5)*.52+(r()+r()+r()-1.5)*.42;
      const x=u*w,y=v*h,s=r()**6*1.25+.43, color=pick(r,lights);
      q.globalAlpha=r()*.75+.23;
      q.fillStyle=color; q.fillRect(x,y,s,s);
      if (s>1.6 && r()<.35) {
        radial(q,x,y,s*6,[0,color,.2,color+'55',1,color+'00']);
        if (r()<.35) {
          line(q,x-s*3,y,x+s*3,y,color+'cc',.7);
          line(q,x,y-s*4,x,y+s*4,color+'cc',.7);
        }
      }
    }
    return c;
  }
  function makeGalaxy(g) {
    const c=layer(392), q=c.getContext('2d'), r=rng(g.key);
    const tone='#'+g.color, arms=2+Math.floor(r()*3);
    q.translate(196,196); q.globalCompositeOperation='lighter';
    radial(q,0,0,195,[0,'#ffdfbdf0',.19,tone+'55',.7,tone+'18',1,tone+'00']);
    for(let i=0;i<14500;i++) {
      const a=r()**.88, t=a*6.2+TAU*Math.floor(arms*r())/arms+(r()+r()-1)*.57;
      const x=cos(t)*a*168+(r()+r()-1)*28, y=sin(t)*a*168+(r()+r()-1)*28;
      q.globalAlpha=(1-a*.89)*r()*.59;
      q.fillStyle=pick(r,[tone,tone,'#f2ffff','#a3d5ff']);
      if(i%7===0) { q.globalAlpha*=.16; circle(q,x,y,3+r()*6,q.fillStyle); }
      else q.fillRect(x,y,r()*2+.7,r()*2+.7);
    }
    q.globalAlpha=.89;
    radial(q,0,0,69,[0,'#fffffd',.54,'#ffdba679',1,tone+'00']);
    return c;
  }
  function makeFlare(color) {
    const c=layer(512),q=c.getContext('2d'),r=rng(73);
    const tone='#'+color;
    q.globalCompositeOperation='lighter';
    radial(q,256,256,256,[0,'#ffffea',.045,'#fff3be',.1,tone+'c0',.23,tone+'65',.47,tone+'22',1,tone+'00']);
    for(let n=0;n<48;n++) {
      const x=256+mix(0,70,r())*cos(n),y=256+mix(0,70,r())*sin(n);
      line(q,256,256,x,y,tone+'21',.95);
    }
    q.translate(256,256);
    q.scale(1,.015);
    radial(q,0,0,255,[0,'#ffffff',.3,tone+'70',1,tone+'00']);
    q.scale(.3,2.9);
    radial(q,0,0,255,[0,'#ffffff',1,tone+'00']);
    return c;
  }

  // Bake a 2:1 cylindrical surface texture. Vortices deform the gas belts before
  // sampling so rotation moves the actual cloud pattern around the sphere.
  function makeTexture(p,tw,progressive=false) {
    const th=tw>>1, f=field(p.key^9982,256,p.gas?.6:.55);
    const r=rng(p.key), cols=kinds[p.k][2].split(' ').map(hex);
    const palette=new Uint8ClampedArray(256*3), rgb=new Uint8ClampedArray(tw*th*4);
    const storms=Array.from({length:7},(_,i)=>({
      x:(i<2?.254+.226*i:r()), y:i<2?.391+.198*i:.12+.76*r(),
      ra:i===0?.105:mix(.03,.1,r()),spin:pick(r,[-1,1])*(3+r()*3)
    }));
    const first=p.key===Number(home)*997+127;
    const shift=first?0:Math.floor(r()*3), freq=first?1:mix(.55,1.45,r());
    for (let i=0;i<256;i++) {
      const a=i*6.999/255, k=a|0;
      for(let j=0;j<3;j++) {
        const C=mix(cols[k][j],cols[k+1][j],a-k);
        const B=mix(cols[k][(j+shift)%3],cols[k+1][(j+shift)%3],a-k);
        palette[3*i+j]=mix(C,B,Math.abs(p.hue)*4);
      }
    }
    let row=0;
    function bake(rows){
    const stop=Math.min(th,row+rows);
    for(let y=row,i=row*tw*4;y<stop;y++) for(let x=0;x<tw;x++) {
      let u=x/tw,v=y/th;
      let col, shade=1, cloud=0,light=0;
      const a=f(u,v), b=f(2*u+.16*a,v+.81), rough=f(4*u+.23*b,4*v+.21*a);
      if(p.gas) {
        for(let j=0;j<storms.length;j++) {
          const s=storms[j],dy=v-s.y;
          if(Math.abs(dy)>s.ra) continue;
          let dx=u-s.x;
          dx-=Math.round(dx);
          const t=1-(dx*dx+dy*dy)/(s.ra*s.ra);
          if(t>0) {
            const rad=s.spin*t*t,c=cos(rad),z=sin(rad);
            u+=dx*(c-1)-dy*z;
            v+=dx*z+dy*(c-1);
          }
        }
        const belt=v+f(u*3+rough*.1,v*4)*.056+a*.041;
        const eddy=f(2*u+.26*b,belt*10.7+a*.55);
        const t=(belt+.012*eddy+.009*rough)*freq;
        const flake=f(u*7+eddy*.45,t*81);
        col=.45+.22*sin(t*34+2.3+.96*sin(t*16))+.13*sin(t*79+3.8)+.075*sin(t*178)
          +.06*sin(t*391)+.03*sin(t*720)+.26*eddy+.14*flake+.12*rough;
        shade=1+.37*flake+.22*rough+.14*b;
        cloud=clamp(eddy*1.7+.7*flake-.12+rough*.62)*.71;
      } else {
        const land=f(u+.046*b,v+.065*rough)+.22*b+.1*rough;
        const fine=f(6*u+.24*rough,4*v-.22*b);
        col=.52+land*.92+.08*fine;
        shade=.97+.31*fine+.21*rough;
        if (p.k===1) {
          col=land<.06?.19+.43*land:.54+.86*land;
          if(Math.abs(land-.06)<.014) col=.39;
          cloud=clamp(1.1*rough+2.05*f(2*u-.38*b,1.3*v+.24*a)-.15+.33*fine);
          cloud=Math.max(cloud,smooth((Math.abs(v-.5)-.32)*10+b));
        }
        if(p.k===2) {
          light=smooth(1-Math.abs(land+.04)*20)*.95;
          col=.23+Math.abs(land)*1.05+light*.88;
        }
        if(p.k===3) col=.26+Math.abs(land)*2.2+fine*.21;
        if(p.k===4) shade+=.085*sin(258*land+fine*6);
        shade+=clamp((f(u-1/tw,v-1/th)-a)*6,-.34,.33);
      }
      const k=3*Math.floor(clamp(col)*255);
      const texture=r()*9-4;
      rgb[i++]=mix(palette[k]*shade,250,cloud)+texture;
      rgb[i++]=mix(palette[k+1]*shade,249,cloud)+texture;
      rgb[i++]=mix(palette[k+2]*shade,245,cloud)+texture;
      rgb[i++]=255*light;
    }
    row=stop;
    return row===th;
    }
    if(!progressive)bake(th);
    return {rgb,tw,bake};
  }
  const projections=[null,null];
  function makeSphere(n,tilt,p,tex) {
    const slot=n>=384?1:0;
    const c=projections[slot]=layer(n,n,projections[slot]),q=c.getContext('2d',{willReadFrequently:true}),img=q.createImageData(n,n), data=img.data;
    const u0=new Int16Array(n*n), strength=new Uint16Array(n*n);
    const haze=new Uint8ClampedArray(3*n*n), half=n*.5;
    const tw=1024, th=tw>>1;
    let rgb=tex.rgb, shift=tex.tw===tw?0:1;
    const sky=hex(['8cdfff','5ac5ff','ff9357','8bd7ff','ffc389','a0c5ff','aaa3b1'][p.k]);
    const sun=hex(stars[p.light][1]), lx=-.64*cos(tilt)-.65*sin(tilt),ly=.64*sin(tilt)-.65*cos(tilt);
    const rows=[];
    for(let y=0;y<n;y++){
      const ny=(y+.5-half)/half;
      const span=Math.sqrt(1-ny*ny), start=Math.ceil(half*(1-span)-.5), stop=n-start;
      const lat=Math.floor((.5+Math.asin(ny)/Math.PI)*th*32);
      rows.push([start+y*n,stop+y*n,lat]);
      for(let x=start;x<stop;x++) {
        const i=y*n+x,nx=(x+.5-half)/half,nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
        const dot=lx*nx+ly*ny+.42*nz,lit=clamp(dot),edge=(1-nz)**3, rim=(1-nz)**10;
        const shadow=p.ring && ny>.2*nz+.13 && ny<.23*nz+.22 ? .67:.99;
        const sunlit=clamp(dot*2.35+.35);
        const day=lit**.74;
        const gloss=Math.max(0,(nx*lx*.60+ny*ly*.60+nz*.85))**32;
        u0[i]=Math.floor(32*tw*(.35+Math.atan2(nx,nz)/TAU));
        strength[i]=256*(.043+day*1.18)*shadow;
        for(let k=0;k<3;k++){
          haze[3*i+k]=(sky[k]*(.45*edge+.83*rim+.026)*(.19+.81*sunlit))+
            sun[k]*(rim*.74*sunlit+gloss*(p.k===1?.39:.067))+[1,3,9][k];
        }
        data[4*i+3]=255*clamp(nz*nz*half*.7);
      }
    }
    let last=null;
    function render(angle) {
      const offset=Math.floor(angle*tw*32)&(tw*32-1);
      if(last===offset) return c;
      last=offset;
      const size=tw>>shift, mask=size-1;
      for(let y=0;y<n;y++) {
        const row=rows[y], v=row[2]>>shift, fy=v&31;
        const base=(v>>5)*size*4, next=Math.min(base+size*4,rgb.length-size*4);
        for(let i=row[0];i<row[1];i++) {
          const u=(u0[i]+offset)>>shift, fx=u&31;
          const left=((u>>5)&mask)*4, right=(((u>>5)+1)&mask)*4;
          const idx=base+left, ri=base+right, bi=next+left, br=next+right;
          const k=i*4,j=i*3, a=Math.max(strength[i],rgb[idx+3]);
          const w0=(32-fx)*(32-fy),w1=fx*(32-fy),w2=(32-fx)*fy,w3=fx*fy;
          const red=rgb[idx]*w0+rgb[ri]*w1+rgb[bi]*w2+rgb[br]*w3;
          const green=rgb[idx+1]*w0+rgb[ri+1]*w1+rgb[bi+1]*w2+rgb[br+1]*w3;
          const blue=rgb[idx+2]*w0+rgb[ri+2]*w1+rgb[bi+2]*w2+rgb[br+2]*w3;
          data[k]=((red*a)>>18)+haze[j];
          data[k+1]=((green*a)>>18)+haze[j+1];
          data[k+2]=((blue*a)>>18)+haze[j+2];
        }
      }
      q.putImageData(img,0,0);
      return c;
    }
    return {render,n,c,refine(t){rgb=t.rgb;shift=0;last=null;}};
  }

  // Ring halves are painted on opposite sides of the sphere, with narrow
  // translucent gaps, dusty strands and the planet's cast shadow.
  function makeRing(p,n) {
    const w=Math.min(860,Math.round(n*2.08)), h=Math.ceil(w*.117)*2;
    const c=ringLayer=layer(w,h,ringLayer),q=c.getContext('2d'),r=rng(p.key+32),im=q.createImageData(w,h);
    const data=im.data, stripes=new Float32Array(1050);
    const color=hex(['ffd394','afc9f3','ffa66d','c2d8ff','f2aa74','c8b7f1','dfc6be'][p.k]);
    for(let i=0;i<1050;i++) {
      const v=i/1000;
      const fade=clamp(v*13)*clamp((1-v)*17);
      const bonds=.43+.2*sin(17*v+3)+.1*sin(v*63)+.08*sin(v*223)+r()*.21;
      const gap=(v>.57&&v<.64)||(v>.88&&v<.91)||(v>.27&&v<.277);
      stripes[i]=fade*(gap?.08:bonds);
    }
    for(let y=0,k=0;y<h;y++) for(let x=0;x<w;x++,k+=4) {
      const u=2*x/w-1,v=2*y/h-1,d=Math.sqrt(u*u+v*v);
      const ix=Math.round((d-.593)*2500);
      if(ix<0||ix>=1000) continue;
      const density=stripes[ix];
      const shadow=clamp((u-.39)*8)*clamp((-.14-v)*7);
      const shine=(.83+.25*density-.23*u+.24*r())*(1-.72*shadow);
      const ice=clamp((ix-559)/107)*.67+.09*sin(ix*.04);
      for(let j=0;j<3;j++) data[k+j]=mix(color[j],[208,224,254][j],ice)*shine;
      data[k+3]=255*clamp(density*1.05+.15*(1-Math.abs(v)));
    }
    q.putImageData(im,0,0);
    return c;
  }
  // Satellites occupy [0,366) × [0,122). The first sixteen thumbnails start at y=128.
  function atlasPage(){return moonPage||(moonPage=layer(384,400))}
  function moonSprite(m,i) {
    atlasPage();
    const c=moonPage,q=c.getContext('2d'),color=hex(m.shade),f=noise(m.key),im=q.createImageData(122,122),pixels=im.data;
    for(let y=0,k=0;y<122;y++)for(let x=0;x<122;x++,k+=4){
      const u=(x-61)/60,v=(y-61)/60,z=1-u*u-v*v;
      if(z<0) continue;
      const l=clamp(-u*.7-v*.67+.04*Math.sqrt(z)),a=l*(.44+f(x*.06,y*.06)+f(x*.23,y*.22)*.42)+.048;
      for(let j=0;j<3;j++) pixels[k+j]=a*color[j]+[1,3,9][j]+31*(1-z)**12;
      pixels[k+3]=255*clamp(z*50);
    }
    q.putImageData(im,i*122,0);
    return i;
  }
  function atmosphere(p) {
    const c=airLayer=layer(480,480,airLayer),q=c.getContext('2d');
    const tone='#'+['62bfff','62acff','ff8353','92deff','ffa353','969bff','8d96be'][p.k];
    radial(q,240,240,240,[0,tone+'00',.72,tone+'00',.768,tone+'ad',.786,tone+'66',.84,tone+'24',1,tone+'00']);
    return c;
  }
  let tileCanvas;
  function thumbnail(p,n=60) {
    const c=tileCanvas=layer(n,n,tileCanvas),q=c.getContext('2d'),r=rng(p.key);
    q.globalCompositeOperation='source-over';q.clearRect(0,0,n,n);
    const cols=kinds[p.k][2].split(' ');
    circle(q,n/2,n/2,n/2,'#'+cols[3]); q.globalCompositeOperation='source-atop';
    for(let i=0;i<128;i++) {
      q.globalAlpha=.1+r()*.43;
      q.fillStyle='#'+pick(r,cols);
      if(p.gas) q.fillRect(0,n*r(),n,1+r()*4);
      else circle(q,n*r(),n*r(),r()*9,q.fillStyle);
    }
    q.globalAlpha=1;
    radial(q,n*.23,n*.22,n*.82,[0,'#fff9d35c',.35,'#f8ffff00',.72,'#0918318c',.97,'#020719f2',1,'#020817fd']);
    return c;
  }

  let w=width,h=height,scale=dpr,wide=false,ui=1,margin=20;
  let now=0, depth=3, target=3, flight=null, rotation=0,roll=0,spin=0,zoom=1,zoomTo=1;
  let backdrop=null,backKey,body=null,galSprites=[],flares=[],thumbs=new Map(),twinkle=[];
  let feed=false,buttons=[],pointers=new Map(),pinch=null,quality=1,lag=0,measured=0,frameCost=0;
  let retain=false, retained=null, sampleTime=0;
  const sysScale=()=>Math.min(w,h);
  function resize(W,H,D=scale) {
    if(w!==W || h!==H)backdrop=null;
    w=W; h=H; scale=D;
    wide=w>h*1.24;
    ui=wide?clamp(Math.min(h/540,w/888),.76,1.28):clamp(Math.min(w/390,h/744),.78,1.3);
    margin=wide?Math.max(19,w*.045):clamp(.057*w,15,42);
    retained=null; cancelDrag();
  }
  // A page groups 16 thumbnails. Start a new page only when the previous one is full.
  const pages=[];
  function drawThumb(p,x,y,w,h){
    let tile=thumbs.get(p.id);
    if(!tile){
      const j=thumbs.size,index=j>>4;
      const sheet=index===0?atlasPage():(pages[index]||(pages[index]=layer(256)));
      const px=(j%4)*64+2,py=((j>>2)%4)*64+2+(index===0?128:0);
      const q=sheet.getContext('2d');q.clearRect(px,py,60,60);
      q.drawImage(thumbnail(p),px,py);tile={sheet,px,py};thumbs.set(p.id,tile);
    }
    ctx.drawImage(tile.sheet,tile.px,tile.py,60,60,x,y,w,h);
  }
  function loadSky() {
    if(backdrop && backKey===galaxy().key) return;
    const s=Math.min(1.27,Math.sqrt(171000/(w*h)),1050/Math.max(w,h))*Math.max(.86,quality);
    const W=Math.max(128,Math.floor(w*s)), H=Math.max(128,Math.floor(h*s));
    backKey=galaxy().key;
    backdrop=makeSky(backKey,W,H);
    const r=rng(backKey+177);
    twinkle=Array.from({length:Math.floor(103*quality)},()=>[r(),r(),r()*5,.7+r()]);
  }
  function makeBody() {
    const p=planet();
    if(body && body.key===p.key) return;
    const n=clamp(Math.round(sysScale()*scale*.73*quality),296,quality<1?306:368);
    const tex=makeTexture(p,512);
    body={key:p.key, ring:p.ring?makeRing(p,n):null, moons:p.moons.map(moonSprite), atmosphere:atmosphere(p),
      sphere:makeSphere(n,p.tilt,p,tex),tex,updated:-1,created:now,bakeRows:6};
  }
  function refineBody(){
    if(!body || flight || dialog || pointers.size || depth!==3 || now-body.created<.3)return;
    if(zoom===1 && zoomTo===1 && body.baseSphere) {
      body.sphere=body.baseSphere;body.baseSphere=null;
      body.updated=-1;
    }
    if(quality<1 && zoomTo<1.25)return;
    if(body.tex.tw===512) {
      if(!body.detail){body.detail=makeTexture(planet(),1024,true);return;}
      const stamp=typeof performance!=='undefined'?performance.now():0;
      if(body.detail.bake(body.bakeRows)) {
        body.tex=body.detail;body.detail=null;
        body.sphere.refine(body.tex);
        body.updated=-1;
      } else if(stamp) {
        const cost=performance.now()-stamp;
        body.bakeRows=clamp(Math.round(body.bakeRows*clamp(4/Math.max(.1,cost),.5,1.35)),2,12);
      }
    } else if(zoomTo>1.25 && body.sphere.n<(quality<1?384:550)){
      body.baseSphere=body.sphere;
      body.sphere=makeSphere(quality<1?384:576,planet().tilt,planet(),body.tex);
      body.updated=-1;
    }
  }
  function space() {
    loadSky();
    const grow=1+.053*depth+.014*zoom, fade=1-.62*clamp(3-depth);
    const f=window.frame,sw=f.w*grow,sh=f.h*grow;
    const dx=(f.w-sw)*.5+.013*w*sin(now*.061)-f.x,dy=(f.h-sh)*.5+.011*h*cos(now*.062)-f.y;
    if(fade<1) {
      ctx.fillStyle='#030618'; ctx.fillRect(-f.x,-f.y,f.w,f.h);
    }
    ctx.globalAlpha=fade;
    ctx.drawImage(backdrop,dx,dy,sw,sh);
    for(let i=0;i<twinkle.length;i+=quality<1?2:1) {
      const t=twinkle[i], x=dx+sw*t[0],y=dy+sh*t[1],s=t[3];
      ctx.globalAlpha=(.62+.34*sin(now*(.6+t[2])+.77*i))*fade;
      ctx.fillStyle=i%3===0?'#ffddb4':'#d9efff';
      ctx.fillRect(x-.5,y-.5,s,s);
      if(i%8===0){
        line(ctx,x-.5,y-s*2.3,x-.5,y+s*2.3,'#bbe2ff9c',.55);
        line(ctx,x-s*2.6,y-.5,x+s*2.6,y-.5,'#f6f6ff9c',.55);
      }
    }
    ctx.globalAlpha=1;
  }
  function sun(x,y,r,light) {
    const a=flares[light]||(flares[light]=makeFlare(stars[light][1]));
    ctx.save(); ctx.globalCompositeOperation='lighter';
    ctx.drawImage(a,x-r,y-r,r*2,r*2);
    ctx.restore();
  }
  function galaxyDisc(i,x,y,r) {
    const g=galSprites[i]||(galSprites[i]=makeGalaxy(catalog.galaxies[i]));
    ctx.save(); ctx.translate(x,y); ctx.rotate(-.55+sin(i*37)*.44);
    ctx.scale(1,.5+.1*sin(i*7));
    ctx.rotate(.018*now);
    ctx.drawImage(g,-r,-r,r*2,r*2); ctx.restore();
  }
  function focus() {
    const expanded=clamp((zoom-1)*1.7);
    const y=(wide? .503 : .394);
    const r=wide?Math.min(h*.325,w*.207):Math.min(w*.351,h*.211);
    return { x:w*mix(wide?.682:.5,.5,expanded), y:h*mix(y,.5,expanded), r:r*zoom };
  }
  function surfaceDue(){
    const hz=!pointers.size && quality<1?18:30;
    return body.updated<0 || now-body.updated>=1/hz-.001 || Math.abs(spin)>.1;
  }
  function drawBody(x,y,r,t,patch=false) {
    const p=planet();
    makeBody();
    const sunX=x-r*1.035,sunY=y-r*.82;
    ctx.save();
    ctx.globalAlpha=t;
    if(!patch) {
      sun(sunX,sunY,r*1.3,p.light);
      const air=body.atmosphere;
      ctx.drawImage(air,x-r*1.296,y-r*1.296,2.592*r,2.592*r);
    }
    const angle=p.tilt+roll;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    const ring=body.ring;
    const radius=r*2.08,rr=ring?radius*ring.height/ring.width:0;
    if(ring&&!patch)ctx.drawImage(ring,0,0,ring.width,ring.height*.5,-radius,-rr,radius*2,rr);
    if(surfaceDue()) {
      const start=typeof performance!=='undefined'? performance.now() : 0;
      body.sphere.render(rotation);
      if(start) frameCost=mix(frameCost,performance.now()-start,.18);
      body.updated=now;
    }
    ctx.drawImage(body.sphere.c,-r,-r,2*r,2*r);
    if(ring)ctx.drawImage(ring,0,ring.height*.5,ring.width,ring.height*.5,-radius,0,radius*2,rr);
    ctx.restore();
    if(patch){ctx.restore();return;}
    const moons=body.moons, poses=[[.87,-1.025,.131],[-.99,.86,.066],[.73,1.02,.043]];
    for(let i=0;i<moons.length;i++) {
      const m=poses[i];
      const mx=x+(m[0]+.05*sin(.21*now+i))*r,my=y+(m[1]+.041*cos(.13*now+i))*r,mr=r*m[2];
      ctx.drawImage(moonPage,122*moons[i],0,122,122,mx-mr,my-mr,2*mr,2*mr);
      if(!feed && !dialog && depth===3 && zoom<1.3) {
        const s=Math.max(22,mr+6);
        hit('moon',mx-s,my-s,2*s,2*s,i);
      }
    }
    ctx.restore();
  }
  function mapArea() {
    const top=wide?67*ui:109*ui, bottom=wide?68*ui:124*ui;
    return {x:w*.5,y:top+(h-top-bottom)*.49,rx:Math.min(w*.372,(h-top-bottom)*.95),ry:(h-top-bottom)*.393};
  }
  function nodes(level) {
    const {x,y,rx,ry}=mapArea();
    const things=[catalog.galaxies,galaxy().stars,star().planets][level];
    const r=rng([+seed,galaxy().key+200,galaxy().key+sIndex*97][level]);
    return things.map((it,i)=>{
      const a=TAU*(i/things.length)-Math.PI*.5, m=level===2? .57+.45*i/(things.length-1):.87+.11*r();
      const dx=level===0?(i%2?1:-1)*rx*.72:cos(a)*m*rx;
      const dy=level===0?ry*(Math.floor(i*.5)-1)*.83+ry*(i%2?.084:-.084):sin(a)*m*ry;
      return {x:x+dx,y:y+dy,it,m};
    });
  }
  function selectedAt(level) { return [gIndex,sIndex,pIndex][level]; }
  function drawMap(level,alpha,zoomLevel,x,y,skip=-1) {
    const points=nodes(level),selected=selectedAt(level);
    const {x:cx,y:cy,rx,ry}=mapArea();
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(zoomLevel,zoomLevel);
    const span=Math.min(rx,ry*1.2);
    if(level===1) galaxyDisc(gIndex,cx,cy,span*1.92);
    if(level===2) {
      ctx.save(); ctx.translate(cx,cy);ctx.scale(rx,ry);
      for(let i=0;i<points.length;i++) circle(ctx,0,0,points[i].m,null,'#cedfff30',.81/span);
      ctx.restore();
      sun(cx,cy,span*.56,star().light);
      circle(ctx,cx,cy,12*ui,'#fff6c7');
    }
    if(level===1) {
      ctx.fillStyle='#08122b57';ctx.fillRect(-w,-h,w*3,h*3);
      points.forEach(({x,y},i)=>{
        const q=points[(i+1)%points.length];
        line(ctx,x,y,q.x,q.y,'#d8e8ff3e',1);
      });
    }
    points.forEach(({x,y,it},i)=>{
      if(i===skip)return;
      const active=i===selected;
      const rad=level===0?Math.min(66*ui,span*.52):level===1?32*ui:ui*(it.gas?18:14);
      const ty=level===0?rad*.57+10*ui:level===1?24*ui:rad+16*ui;
      if(level===0) galaxyDisc(i,x,y,rad);
      else if(level===1) {
        sun(x,y,rad,it.light);circle(ctx,x,y,5.2*ui,'#fff5cf');
      } else {
        ctx.save();ctx.translate(x,y);ctx.rotate(it.tilt);
        drawThumb(it,-rad,-rad,rad*2,rad*2);
        if(it.ring) {
          ctx.save();ctx.scale(1,.27);
          circle(ctx,0,0,rad*1.45,null,'#ffe2aecc',rad*.156);
          ctx.restore();
        }
        ctx.restore();
      }
      if(active) {
        ctx.save();ctx.translate(x,y);ctx.rotate(now*.25);
        const size=level===0?rad*.59:level===1?18*ui:rad+7*ui;
        for(let j=0;j<4;j++) {
          ctx.beginPath();ctx.arc(0,0,size,j*TAU/4,j*TAU/4+.79);
          ctx.strokeStyle=warm;ctx.lineWidth=1.3*ui;ctx.stroke();
        }
        ctx.restore();
      }
      if(!feed && Math.abs(depth-level)<.18) {
        const discovered=level===2 && ids().includes(it.id);
        const title=it.name+(level===0?'星系':'');
        label(title,x,y+ty,15,active?warm:white,'center',600);
        if (discovered) circle(ctx,x-23*ui,y+ty,2.5*ui,'#85e6d5');
        if(!feed&&!dialog) {
          const b=Math.max(27,rad*.57);
          hit('select',x-b-9,y-b,2*b+18,b+ty+14*ui,i);
        }
      }
    });
    ctx.restore();
  }
  // Transform the lower map about its selected node, then expand the next
  // view out of that same screen position. The final body keeps its center.
  function world() {
    space();
    const f=focus();
    if(depth>=3) {drawBody(f.x,f.y,f.r,1); return;}
    const level=Math.floor(depth), t=depth-level, anchor=nodes(level)[selectedAt(level)];
    const cx=mix(anchor.x,level===2?f.x:w*.5,t),cy=mix(anchor.y,level===2?f.y:h*.5,t);
    const z=1+3*t*t;
    drawMap(level,1-smooth(t),z,cx-anchor.x*z,cy-anchor.y*z,(t>.001&&level===2)?pIndex:-1);
    if (t<=.001) return;
    if(level===2) drawBody(cx,cy,mix(16*ui,f.r,t),.84+.16*t);
    else {
      const s=.16+.84*t;
      drawMap(level+1,smooth(t),s,cx-w*.5*s,cy-h*.5*s);
    }
  }
  // Flight instruments and icons, all in logical canvas pixels.
  function label(value,x,y,size,color=white,align='center',weight=400,family='sans-serif') {
    ctx.font=withTypeface(weight+' '+(size*ui).toFixed(2)+'px '+family);
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(value,x,y);
  }
  function spaced(value,x,y,size,track,color,weight=400,family='sans-serif') {
    ctx.font=withTypeface(weight+' '+(size*ui).toFixed(2)+'px '+family);
    const widths=[];
    let total=-track*ui;
    for (let i=0;i<value.length;i++){
      const d=ctx.measureText(value[i]).width+track*ui;
      total+=d; widths.push(d);
    }
    let left=x-total/2;
    ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle=color;
    for(let i=0;i<value.length;i++) { ctx.fillText(value[i],left,y);left+=widths[i]; }
  }
  function box(x,y,W,H,r,fill,edge) {
    r=Math.min(r,W*.5,H*.5);
    ctx.beginPath();ctx.moveTo(x+r,y);
    ctx.arcTo(x+W,y,x+W,y+H,r);ctx.arcTo(x+W,y+H,x,y+H,r);
    ctx.arcTo(x,y+H,x,y,r);ctx.arcTo(x,y,x+W,y,r);ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke();}
  }
  function hit(name,x,y,W,H,value) { buttons.push({name,x,y,w:W,h:H,value}); }
  function icon(name,x,y,size,color) {
    ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.fillStyle=color;
    const path=(pts,lw=1.7)=>{
      ctx.beginPath();ctx.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);
      ctx.lineWidth=lw;ctx.stroke();
    };
    if(name==='next'||name==='prev'||name==='up'||name==='down') {
      ctx.rotate({next:0,prev:Math.PI,up:-1.57,down:1.57}[name]);
      path([-3,-6,3,0,-3,6],1.78);
    } else if (name==='cross') {
      path([-6,-6,6,6]);path([6,-6,-6,6]);
    } else if (name==='logo') {
      ctx.rotate(-.31);
      circle(ctx,0,0,8.6,null,color,.78);
      ctx.save();ctx.scale(1,.34);circle(ctx,0,0,12,null,color,1.2);ctx.restore();
      ctx.rotate(.31);
      ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(2.05,-2.1);ctx.lineTo(7,0);ctx.lineTo(2.05,2.1);
      ctx.lineTo(0,11);ctx.lineTo(-2.05,2.1);ctx.lineTo(-7,0);ctx.lineTo(-2.05,-2.1);ctx.closePath();ctx.fill();
    } else if(name==='seed') {
      ctx.rotate(.16);
      path([-8,-3,8,-3]);path([-8,3,8,3]);path([-3,-8,-3,8]);path([3,-8,3,8]);
    } else if(name==='map') {
      path([-8,7,-4,-6,6,-8,9,4,1,8,-8,7,-1,-1,6,-8],1.45);
      [[-8,7],[-4,-6],[6,-8],[9,4]].forEach(([a,b])=>circle(ctx,a,b,2.4,color));
    } else if(name==='journal') {
      path([0,8,-5,6,-10,6,-10,-8,-5,-8,0,-6,5,-8,10,-8,10,6,5,6,0,8,0,-6]);
    } else if(name==='report') {
      circle(ctx,0,0,8.5,null,color,1.65);
      path([0,-.8,0,4],2); circle(ctx,0,-4,1.26,color);
    } else if(name==='dice') {
      box(-9,-9,18,18,3,null,color);[[-4,-4],[4,4],[0,0],[4,-4],[-4,4]].forEach(([a,b])=>circle(ctx,a,b,1.35,color));
    }
    ctx.restore();
  }
  function arrow(name,x,y,s=42,art=name,v) {
    const d=s*ui;
    circle(ctx,x,y,d*.5,'#0914248c','#ced8ec55');
    icon(art,x,y,24*ui,white);
    const hitSize=Math.max(d,42);
    hit(name,x-hitSize/2,y-hitSize/2,hitSize,hitSize,v);
  }
  function pill(name,x,y,W,title,art,primary=false,H=48,v) {
    const d=H*ui, fg=primary?'#181921':white;
    box(x-W/2,y-d/2,W,d,d/2,primary?'#ffe1a7':'#0d192cba',primary?'#fff0c8':'#bfd0f65c');
    if(art)icon(art,x-(title.length*8+5)*ui,y,21*ui,fg);
    label(title,x+(art?14:0)*ui,y+.7*ui,16,fg,'center',600);
    hit(name,x-W/2,y-d/2,W,d,v);
  }
  function mast() {
    const t=wide?42*ui:44*ui;
    const x=margin;
    if (target===3) {
      icon('logo',x+16*ui,t,32*ui,warm);
      spaced('宇宙边境',x+83*ui,t-7*ui,18,3.7,white,600);
      spaced('COSMIC FRONTIER',x+83*ui,t+11*ui,8.3,1.1,warm,500);
    } else {
      arrow('back',x+20*ui,t,39,'prev');
      label(target===0?'返回近景':'上一级',x+49*ui,t,15,white,'left',500);
    }
    const j=w-margin-19*ui,s=j-80*ui;
    box(s-50*ui,t-17*ui,100*ui,34*ui,20*ui,'#030b1d78','#bedaff44');
    icon('seed',s-31*ui,t,19*ui,warm);
    label(seed,s+9*ui,t+.4*ui,15,white,'center',500,'monospace');
    hit('seed',s-50*ui,t-21*ui,100*ui,42*ui);
    circle(ctx,j,t,18*ui,'#030b1d78','#bedaff44');
    icon('journal',j,t,20*ui,white);
    if(ids().length>1) circle(ctx,j+12*ui,t-12*ui,3*ui,warm);
    hit('journal',j-21*ui,t-21*ui,42*ui,42*ui);
  }
  function caption() {
    const p=planet();
    const mid=wide?w*.235:w*.5;
    const bw=wide?Math.min(w*.393,364*ui):Math.min(w-2*margin,380*ui);
    const y=wide?h*.464:h-194*ui;
    const crumb=galaxy().name+'星系   /   '+star().name+'系   /   '+pad(pIndex+1);
    spaced(crumb,mid,y-44*ui,12.3,.9,warm,500);
    spaced(p.name,mid,y+1.6*ui,43,7.4,white,600,'serif');
    arrow('prev',mid-bw*.5+22*ui,y,41);
    arrow('next',mid+bw*.5-22*ui,y,41);
    const stats=p.type+'    ·    '+p.temp+' °C    ·    '+p.moons.length+' 颗卫星';
    label(stats,mid,y+43*ui,15,subtle);
    const by=wide?Math.min(h-57*ui,y+109*ui):h-84*ui;
    const gap=13*ui,b=(bw-gap)/2;
    pill('map',mid-(b+gap)/2,by,b,'探索星图','map',true,50);
    pill('report',mid+(b+gap)/2,by,b,'观测报告','report',false,50);
    label('拖动旋转  ·  点按近观  ·  虚构宇宙',mid,by+47*ui,12,'#99aabb');
  }
  function mapUI() {
    const heading=target===0?'星系群':target===1?galaxy().name+'星系':star().name+'恒星系';
    const info=target===0?'选择星系':target===1?'选择恒星':'选择行星';
    const top=(wide?42:96)*ui;
    label(heading,w*.5,top,wide?21:24,white,'center',600);
    const parts=['星系群','恒星','行星','近景'],bw=Math.min(357*ui,w-margin*2),step=bw*.25;
    const y=h-(wide?36:62)*ui;
    if(!wide) label('轻点'+info.slice(2)+'进入  ·  发现 '+ids().length+' / '+catalog.total+' 颗行星',w*.5,y-49*ui,14,subtle);
    box((w-bw)*.5,y-22*ui,bw,44*ui,24*ui,'#0c162dd9','#9ab3cd44');
    parts.forEach((name,i)=>{
      const left=(w-bw)*.5+i*step;
      if(target===i) box(left+3*ui,y-19*ui,step-6*ui,38*ui,19*ui,'#ffe1a7');
      label(name,left+step*.5,y,15,target===i?'#181921':white,'center',550);
      hit('level',left,y-23*ui,step,46*ui,i);
    });
  }
  let shadeCache;
  function shading(){
    const k=wide?'wide':'tall';
    if (!shadeCache || shadeCache.k!==k) {
      const c=atlasPage(),q=c.getContext('2d');
      const x=wide?0:300,y=wide?388:128,sw=wide?256:8,sh=wide?8:256;
      q.clearRect(x,y,sw,sh);
      const g=q.createLinearGradient(x,y,x+(wide?256:0),y+(wide?0:256));
      const stops=wide?[[0,.92],[.2,.75],[.46,.25],[.63,0],[1,.06]]:
        [[0,.55],[.17,.05],[.43,0],[.54,.12],[.7,.65],[.84,.78],[1,.84]];
      for(const [p,a] of stops)g.addColorStop(p,'rgba(2,6,17,'+a+')');
      q.fillStyle=g;q.fillRect(x,y,sw,sh);
      shadeCache={c,k,x:x+(wide?0:3),y:y+(wide?3:0),sw:wide?256:2,sh:wide?2:256};
    }
    ctx.drawImage(shadeCache.c,shadeCache.x,shadeCache.y,shadeCache.sw,shadeCache.sh,-window.frame.x,-window.frame.y,window.frame.w,window.frame.h);
  }
  function paragraph(s,x,y,limit) {
    let part='',row=0;
    for(let i=0;i<s.length;i++) {
      part+=s[i];
      if((part.length>=limit && s[i+1]!=='。' && s[i+1]!=='，') || s[i]==='，'||i===s.length-1) {
        label(part,x,y+row*23*ui,15,subtle);row++;part='';
      }
    }
  }
  function panel() {
    buttons=[];
    ctx.fillStyle='#010613bc';ctx.fillRect(-window.frame.x,-window.frame.y,window.frame.w,window.frame.h);
    const x=w/2,y=h/2,bw=Math.min(w-36*ui,380*ui);
    const rows=wide?3:5;
    const totalPages=Math.max(1,Math.ceil(ids().length/rows));
    const ph=dialog==='seed'?332:dialog==='journal'?182+rows*59:dialog==='moon'?306:wide?391:453;
    const hh=ph*ui,top=y-hh*.5,left=x-bw*.5;
    box(left,top,bw,hh,24*ui,'#0b1426fa','#a8c9eb66');
    const title={journal:'发现图鉴',seed:'宇宙种子',report:'观测报告',moon:'卫星档案'}[dialog];
    label(title,x,top+34*ui,20,white,'center',600);
    arrow('close',left+bw-31*ui,top+32*ui,30,'cross');
    const p=planet();
    if(dialog==='seed') {
      label('把这六位数字告诉朋友，探索同一片星空',x,top+72*ui,14,subtle);
      const step=(bw-50*ui)/6;
      for(let i=0;i<6;i++){
        const dx=x+(i-2.5)*step,dy=top+151*ui;
        const cur=i===slot;
        box(dx-step/2+2*ui,dy-25*ui,step-4*ui,50*ui,9*ui,cur?'#ffe1a7':'#192840');
        label(draft[i],dx,dy,27,cur?'#172442':white,'center',600,'monospace');
        icon('up',dx,dy-43*ui,22*ui,warm);
        icon('down',dx,dy+43*ui,22*ui,warm);
        hit('inc',dx-step/2,dy-64*ui,step,43*ui,i);
        hit('dec',dx-step/2,dy+21*ui,step,43*ui,i);
        hit('slot',dx-step/2,dy-21*ui,step,42*ui,i);
      }
      label('点箭头调节数字，或换一组种子',x,top+231*ui,13,subtle);
      const b=(bw-54*ui)*.5;
      pill('random',x-b*.5-6*ui,top+282*ui,b,'换一组','dice',false);
      pill('apply',x+b*.5+6*ui,top+282*ui,b,'启程',null,true);
    } else if(dialog==='journal') {
      label('种子 '+seed+'   ·   已发现 '+ids().length+' / '+catalog.total,x,top+69*ui,15,warm);
      const arr=ids().slice().reverse().slice(page*rows,(page+1)*rows);
      arr.forEach((id,i)=>{
        const a=byId(id);
        const dx=left+47*ui,dy=top+(114+i*59)*ui;
        drawThumb(a,dx-17*ui,dy-17*ui,34*ui,34*ui);
        label(a.name,dx+35*ui,dy,17,white,'left',600);
        label(a.type,left+bw-58*ui,dy,14,subtle,'right');
        icon('next',left+bw-36*ui,dy,20*ui,warm);
        line(ctx,left+24*ui,dy+29*ui,left+bw-24*ui,dy+29*ui,'#aabbdd24');
        hit('visit',left+10*ui,dy-28*ui,bw-20*ui,56*ui,id);
      });
      const bottom=top+hh-48*ui;
      if(page>0)arrow('page',x-74*ui,bottom,35,'prev',-1);
      if(page<totalPages-1)arrow('page',x+74*ui,bottom,35,'next',1);
      label((page+1)+'  /  '+totalPages,x,bottom,16,subtle);
    } else if(dialog==='report') {
      const ty=top+(wide?74:90)*ui;
      label(p.name+'  ·  '+p.type,x,ty,21,warm,'center',600);
      paragraph(p.desc,x,ty+36*ui,19);
      const stats=[['半径',p.radius+' km'],['温度',p.temp+' °C'],['大气',p.air],['主星',star().name+' · '+stars[p.light][0]],['星环',p.ring?'有':'无'],['卫星',p.moons.length?p.moons.map(m=>m.name).join('  '):'无']];
      const space=wide?29:34;
      stats.forEach(([key,val],i)=>{
        const sy=ty+(96+i*space)*ui;
        line(ctx,left+26*ui,sy-16*ui,left+bw-26*ui,sy-16*ui,'#93b2c72b');
        label(key,left+29*ui,sy,15,subtle,'left');
        label(val,left+bw-29*ui,sy,15,white,'right',500);
      });
      label('程序生成的虚构数据',x,top+hh-29*ui,13,subtle);
    } else if(dialog==='moon') {
      const m=p.moons[slot],r=47*ui;
      ctx.drawImage(moonPage,122*body.moons[slot],0,122,122,x-r,top+68*ui,r*2,r*2);
      label(m.name,x,top+192*ui,23,warm,'center',600);
      label('环绕 '+p.name+'   ·   半径 '+m.radius+' km',x,top+231*ui,16,white);
      label('程序生成的虚构数据',x,top+267*ui,13,subtle);
    }
  }
  function beginFrame(){
    ctx.save();ctx.setTransform(scale,0,0,scale,window.frame.x*scale,window.frame.y*scale);
  }
  function draw(feedOnly=false) {
    if(feed!==feedOnly)cancelDrag();
    feed=feedOnly;
    buttons=[];
    beginFrame();
    world();
    if(!feed && Number.isInteger(target) && Math.abs(depth-target)<.08) {
      if(target===3) {
        if(zoom>1.16 || zoomTo>1.16) {
          arrow('out',margin+21*ui,42*ui,42,'prev');
          label(planet().name+'  /  '+zoom.toFixed(1)+' 倍',margin+54*ui,42*ui,16,white,'left',600);
          pill('out',w*.5,h-46*ui,138*ui,'退出近观',null,false,42);
        } else {
          shading();mast();caption();
        }
      } else {mast();mapUI();}
      if(dialog) panel();
    }
    ctx.restore();
    retained=null;
  }
  function approach(level,finish) {
    target=level;dialog='';zoomTo=1;
    flight={from:depth,to:target,elapsed:0,duration:Math.max(.38,Math.abs(target-depth)*.62),finish};
  }
  function resetView(){
    zoomTo=zoom=1;spin=rotation=roll=0;body=null;
  }
  function switchSeed(next) {
    if(!/^[0-9]{6}$/.test(next)) return;
    if(next!==seed) {
      seed=next;catalog=build(next);galSprites=[];thumbs.clear();revision++;
    }
    gIndex=0;sIndex=0;pIndex=0;page=0;dialog='';
    resetView(); depth=target=3;flight=null;discover();
  }
  function jump(id) {
    if(!byId(id)) return;
    gIndex=Math.floor(id/100);sIndex=Math.floor(id/10)%10;pIndex=id%10;
    resetView(); depth=2;dialog='';approach(3);
  }
  function adjust(i,step) {
    slot=i;
    draft=draft.slice(0,i)+(+draft[i]+step+10)%10+draft.slice(i+1);
  }
  function action(name,value) {
    if(name==='retainFrame'){retain=value===true;retained=null;return;}
    if(name==='restore') {
      if (!value || !/^[0-9]{6}$/.test(value.seed) || !value.visits || typeof value.visits!=='object') return;
      visits={};
      for(const code of Object.keys(value.visits)){
        const a=value.visits[code];
        if(!/^[0-9]{6}$/.test(code)||!Array.isArray(a))continue;
        visits[code]=Array.from(new Set(a.filter(i=>Number.isInteger(i)&&i>=0&&i<556)));
      }
      switchSeed(String(value.seed));
      visits[seed]=ids().filter(byId);
      return;
    }
    if(name==='loadSeed') {switchSeed(pad(value,6));return;}
    if(name==='seed') {dialog='seed';draft=seed;slot=0;return;}
    if(name==='journal'){dialog='journal';page=0;return;}
    if(name==='report'||name==='moon'){dialog=name;slot=value||0;return;}
    if(name==='close'){dialog='';return;}
    if(name==='out'){zoomTo=1;return;}
    if(name==='back') {
      if(dialog)dialog='';
      else if(zoomTo>1.05)zoomTo=1;
      else approach(target===0?3:target-1);
      return;
    }
    if(name==='inc'||name==='dec'){adjust(value,name==='inc'?1:-1);return;}
    if(name==='slot'){slot=value;return;}
    if(name==='random'){draft=pad(Math.floor(Math.random()*1000000),6);slot=0;return;}
    if(name==='apply'){switchSeed(draft);return;}
    if(name==='page'){page+=value;return;}
    if(name==='visit'){jump(value);return;}
    if(name==='map') {approach(2);return;}
    if(name==='level') {approach(clamp(value|0,0,3));return;}
    if(name==='select'&&target<3) {
      if(target===0) {if(value!==gIndex) {gIndex=value;sIndex=0;pIndex=0;}}
      else if(target===1) {if(value!==sIndex){sIndex=value;pIndex=0;}}
      else pIndex=value;
      resetView();
      approach(target+1);
      return;
    }
    if(name==='next'||name==='prev') {
      const ps=star().planets,i=(pIndex+(name==='next'?1:-1)+ps.length)%ps.length;
      if(target!==3 && !feed && !flight)return;
      dialog='';
      if(feed) {
        pIndex=i;resetView();flight=null;target=depth=3;discover();
      } else {
        approach(2.16,()=>{pIndex=i;resetView();approach(3);});
      }
      return;
    }
    if(name==='zoom' && target===3)zoomTo=clamp(value,1,3.7);
  }
  function update(dt) {
    if(!Number.isFinite(dt)||dt<0)return;
    if(dt>0 && dt<.5 && depth===3 && !flight && !dialog && !pointers.size) {
      if(dt>.044)lag++;
      measured++;sampleTime+=dt;
    }
    if(quality===1 && measured>=5 && sampleTime>=.38) {
      if(lag>=measured*.56 || frameCost>11) {
        quality=.75;
        if(body && body.sphere.n>320 && zoomTo===1) {
          body.sphere=makeSphere(306,planet().tilt,planet(),body.tex);
          body.updated=-1;
        }
      }
      sampleTime=lag=measured=0;
    }
    dt=Math.min(dt,.09);now+=dt;
    if(flight) {
      flight.elapsed+=dt;
      depth=mix(flight.from,flight.to,smooth(flight.elapsed/flight.duration));
      if(flight.elapsed>=flight.duration) {
        depth=flight.to;
        const finish=flight.finish;
        flight=null;
        if(finish)finish();
        else if(target===3)discover();
      }
    }
    if (!pointers.size && !dialog) {
      rotation+=dt*(.011+spin);
      spin*=Math.exp(-dt*3.7);
    }
    zoom=mix(zoom,zoomTo,1-Math.exp(-dt*13));
    if(Math.abs(zoom-zoomTo)<.002)zoom=zoomTo;
    refineBody();
  }
  function button(x,y) {
    for(let i=buttons.length-1;i>=0;i--) {
      const b=buttons[i];
      if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h)return b;
    }
    return null;
  }
  function cancelDrag(){pointers.clear();pinch=null;spin=0;}
  function dist(){
    const pair=Array.from(pointers.values());
    return Math.hypot(pair[1].x-pair[0].x,pair[1].y-pair[0].y);
  }
  function down(e) {
    if(feed || flight || (e.button!=null && e.button>0))return;
    const x=e.clientX,y=e.clientY;
    const key=e.pointerId||0;
    pointers.set(key,{x,y,ox:x,oy:y,b:button(x,y),moved:false});
    if(pointers.size===2 && !dialog && target===3) {
      pinch={distance:Math.max(1,dist()),start:zoomTo};
      for(const p of pointers.values())p.moved=true;
    }
    if(canvas.setPointerCapture && e.isTrusted && e.pointerId!=null)canvas.setPointerCapture(e.pointerId);
    spin=0;
  }
  function move(e) {
    const p=pointers.get(e.pointerId||0);
    if(feed || !p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(Math.hypot(p.ox-p.x,p.oy-p.y)>6)p.moved=true;
    if(pinch && pointers.size===2){action('zoom',pinch.start*dist()/pinch.distance);return;}
    if(p.moved && target===3 && !dialog && !p.b && pointers.size===1) {
      const delta=-dx/(focus().r*4.2);
      rotation+=delta;
      roll=clamp(roll+dy*.0023,-.37,.34);
      spin=clamp(delta*17,-.37,.37);
    }
  }
  function up(e) {
    const key=e.pointerId||0,p=pointers.get(key);
    if(!p)return;
    pointers.delete(key);pinch=null;
    if(feed || p.moved||Math.hypot(e.clientX-p.ox,e.clientY-p.oy)>7)return;
    if(p.b) {action(p.b.name,p.b.value);return;}
    if(dialog||flight)return;
    if(target===3) action('zoom',zoomTo>1.12?1:2.18);
  }
  function wheel(e) {
    if(feed || flight)return;
    if(e.preventDefault)e.preventDefault();
    const sign=e.deltaY>0?-1:1;
    if(dialog==='seed') {
      const b=button(e.clientX,e.clientY);adjust(b&&Number.isInteger(b.value)?b.value:slot,sign);
    } else if(!dialog) {
      if(target<3) approach(clamp(target+sign,0,3));
      else if(zoomTo<=1&&sign<0)approach(2);
      else action('zoom',zoomTo*Math.exp(-.0016*e.deltaY));
    }
  }
  function key(e) {
    if(feed||flight||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key;
    if(k==='Escape')action('back');
    else if(dialog==='seed') {
      if(k==='ArrowLeft'||k==='Backspace')slot=(slot+5)%6;
      else if(k==='ArrowRight')slot=(slot+1)%6;
      else if(k==='ArrowUp'||k==='ArrowDown')adjust(slot,k==='ArrowUp'?1:-1);
      else if(k==='Enter')action('apply');
    } else if(dialog) {if(k==='Enter')action('close');}
    else if(k==='s'||k==='S')action('seed');
    else if(k==='j'||k==='J')action('journal');
    else if(k==='m'||k==='M')action('level',target===3?2:3);
    else if(k==='+'||k==='='||k==='ArrowUp') {
      if(target===3)action('zoom',zoomTo*1.26); else approach(target+1);
    }else if(k==='-'||k==='ArrowDown') {
      if(zoomTo>1.04)action('zoom',zoomTo/1.26); else if(target>0)approach(target-1);
    }else if(k==='ArrowLeft'||k==='ArrowRight'){
      const step=k==='ArrowRight'?1:-1;
      if(target===3)action(step>0?'next':'prev');
      else {
        const n=nodes(target).length, v=(selectedAt(target)+step+n)%n;
        if(target===0){gIndex=v;sIndex=pIndex=0;}
        if(target===1){sIndex=v;pIndex=0;}
        if(target===2)pIndex=v;
        resetView();
      }
    }else if(k==='Enter') {
      if(target===3)action('report');else action('select',selectedAt(target));
    }else return;
    if(e.preventDefault)e.preventDefault();
  }
  canvas.addEventListener('pointerdown',down);
  canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',cancelDrag);
  canvas.addEventListener('wheel',wheel,{passive:false});
  window.addEventListener('keydown',key);
  window.addEventListener('blur',cancelDrag);
  function state() {
    return {
      seed,galaxy:galaxy().name,star:star().name,planet:planet(),selection:[gIndex,sIndex,pIndex],
      level:target,depth,zoom,rotation,roll,dialog,draft,slot,page,feed,quality,revision,
      total:catalog.total,discovered:ids().length,archive:{seed,visits},
      sphereSize:body?body.sphere.n:0,controls:buttons.map(b=>({...b}))
    };
  }
  resize(width,height,dpr); discover();
  return {draw,update,resize,action,state};
}


return createCosmic;
}
