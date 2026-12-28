(function(){
"use strict";
const edition={"id":"05-evolab","name":"EvoLab · 数字生命","en":"EvoLab","bg":"#021914","accent":"#aff18f","ink":"#092617","cta":"探索生态"};
function createApp(host) {
  let ctx = host.ctx;
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const W = 800, H = 760, hz = 30, animalLimit = 100, foodLimit = 128;
  const species = [
    { name: '芽羽虫', color: '#bafa82', genes: [70, 112, 14], ideal: 27 },
    { name: '蓝伞虫', color: '#76ddff', genes: [51, 146, 16], ideal: 20 },
    { name: '赤鳍兽', color: '#ff9672', genes: [92, 174, 20], ideal: 25 }
  ];
  const defaults = [40, 24, 28]; // tenths of a pellet per second, degrees, mutation chance per trait
  const settings = defaults.slice();
  function randomSource(seed) {
    let state = (seed + 0x9e3779b9) >>> 0;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  // All changes to a culture occur in fixed ticks or explicit inputs. Drawing never uses this RNG.
  function culture(seed, env) {
    const random = randomSource(seed);
    const animals = [], food = [], flashes = [], history = [];
    let tick = 0, nextId = 0, foodCredit = 0;
    const count = { born: 0, died: 0, hunted: 0, starved: 0, aged: 0, mutations: 0, eaten: 0, fed: 0, generation: 1 };
    const metric = (min, max) => min + (max - min) * random();
    function ripple(x, y, kind) {
      if (flashes.length >= 24) flashes.shift();
      flashes.push({ x, y, kind, tick });
    }
    function plant(x, y) {
      food.push({ x, y, born: tick, kind: random() < 0.5 ? 0 : 1, alive: true });
    }
    function addFood(x, y) {
      if (food.length >= foodLimit) return false;
      for (let i = 0; i < 5 && food.length < foodLimit; i++) {
        const a = i * TAU / 5;
        plant(clamp(x + Math.cos(a) * metric(6, 31), 5, W - 5), clamp(y + Math.sin(a) * metric(6, 31), 5, H - 5));
        count.fed++;
      }
      ripple(x,y,3);
      return true;
    }
    function spawn(k, x, y, parent) {
      const hunter = k === 2;
      const genes = parent ? parent.genes.slice() : species[k].genes.slice();
      let changed = 0;
      for (let i = 0; i < 3; i++) {
        if (parent && random() * 100 >= env[2]) continue;
        const lower = [32, 70, 10][i], upper = [124, 238, 27][i];
        const old = genes[i];
        const amount = (parent ? metric(.045,.165) : metric(0,.16)) * (random() > .5 ? 1 : -1);
        genes[i] = clamp(Math.round(old * (1 + amount)), lower, upper);
        if (parent && genes[i] !== old) changed++;
      }
      const angle = random() * TAU;
      const a = {
        id: ++nextId, k, x, y, genes, changed, parent: parent ? parent.id : 0,
        gen: parent ? parent.gen + 1 : 1,
        age: parent ? 0 : Math.floor(metric(5, 28) * hz),
        limit: Math.floor((hunter ? metric(61,86) : metric(44,70)) * hz),
        energy: parent ? (hunter ? 51 : 31) : metric(41, 74),
        ready: parent ? tick + (hunter ? 21 : 7) * hz : Math.floor(metric(1, 7) * hz),
        digest: 0, angle, roam: angle, target: null, flee: false, alive: true, children: 0, meals: 0
      };
      if (parent) {
        count.born++;
        if (changed) count.mutations++;
        parent.children++;
        count.generation = Math.max(count.generation, a.gen);
        ripple(x,y,k);
      }
      animals.push(a);
    }
    function die(a, reason) {
      a.alive = false;
      a.target = null;
      count.died++;
      count[reason]++;
      ripple(a.x, a.y, -1);
    }
    function forage(a) {
      const hunter = a.k === 2;
      const range = a.genes[1];
      let best = range * range, found = null;
      a.flee = false;
      if (!hunter) {
        best *= .44;
        for (const b of animals) {
          if (b.k !== 2 || !b.alive || b.digest > tick) continue;
          const dx = a.x - b.x, dy = a.y - b.y;
          const d = dx * dx + dy * dy;
          if (d < best) {
            best = d;
            found = b;
            a.flee = true;
          }
        }
      }
      if (!found && a.digest <= tick && a.energy < (hunter ? 105 : 91)) {
        const candidates = hunter ? animals : food;
        best = range * range;
        for (const b of candidates) {
          if (!b.alive || b.k === 2) continue;
          const dx = a.x - b.x, dy = a.y - b.y;
          const d = dx * dx + dy * dy;
          if (d >= range * range) continue;
          const score = !hunter && b.kind !== a.k ? d * 1.72 : d;
          if (score < best) { best = score; found = b; }
        }
      }
      a.target = found;
      a.roam = found ? a.angle : a.roam + metric(-.65,.65);
    }
    function moveAnimal(a, temperature) {
      const hunter = a.k === 2;
      if ((tick + a.id) % 5 === 0 || (a.target && !a.target.alive)) forage(a);
      const b = a.target;
      const [speed,sense,size] = a.genes;
      const juvenile = Math.min(1, a.age / (hz * 6));
      const radius = size * (.68 + .32 * juvenile);
      let dx = Math.cos(a.roam), dy = Math.sin(a.roam);
      if (b) {
        dx = b.x - a.x; dy = b.y - a.y;
        const reach = radius * .92 + (hunter ? b.genes[2] * .65 : 6);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (!a.flee && dist < reach) {
          if (hunter) {
            die(b,'hunted');
            a.energy += 33 + b.genes[2] * .85;
            a.digest = tick + 8 * hz;
          } else {
            b.alive = false;
            count.eaten++;
            a.energy += b.kind === a.k ? 29 : 17;
            a.digest = tick + 12;
          }
          a.target = null;
          a.meals++;
        }
        const dir = (a.flee ? -1 : 1) / Math.max(.1,dist);
        dx *= dir; dy *= dir;
      }
      // Reflect at the boundary, using soft steering while inside the margin.
      const avoid = b && !a.flee ? 0 : 1;
      dx += avoid * (Math.max(0,50-a.x) - Math.max(0,a.x-W+50)) / 25;
      dy += avoid * (Math.max(0,50-a.y) - Math.max(0,a.y-H+50)) / 25;
      const delta = Math.atan2(dy,dx) - a.angle;
      const turn = (b ? 5.9 : 3.1) / hz;
      a.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -turn, turn);
      const motion = a.flee ? 1.22 : b ? 1 : .64;
      const travel = speed * (.6 + .4 * juvenile) * motion * (.61 + temperature * .016) / hz;
      a.x += Math.cos(a.angle) * travel;
      a.y += Math.sin(a.angle) * travel;
      if (a.x < radius || a.x > W-radius) {
        a.x = clamp(a.x,radius,W-radius); a.angle = PI - a.angle; a.roam = a.angle;
      }
      if (a.y < radius || a.y > H-radius) {
        a.y = clamp(a.y,radius,H-radius); a.angle = -a.angle; a.roam = a.angle;
      }
      // Speed, sensing and larger bodies help foraging, but each consumes energy.
      const mismatch = temperature - species[a.k].ideal;
      const cost = .40 + speed * speed * motion * .000122 + sense * sense * .000021 + size * .035;
      a.energy -= (cost + mismatch * mismatch * .005 + (hunter ? 1.04 : 0)) / hz;
      a.age++;
      if (a.energy <= 0 || a.age >= a.limit) {
        die(a, a.energy <= 0 ? 'starved' : 'aged');
      } else if (a.energy >= (hunter ? 99 : 74) && a.ready <= tick && animals.length < animalLimit) {
        a.energy -= hunter ? 67 : 47;
        a.ready = tick + (hunter ? 25 : 8) * hz;
        spawn(a.k,clamp(a.x - Math.cos(a.angle) * size, 20,W-20),clamp(a.y - Math.sin(a.angle) * size,20,H-20),a);
      }
    }
    function snapshot() {
      const values = [[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
      for (const a of animals) {
        values[0][a.k]++;
        for (let i=0;i<3;i++) values[i+1][a.k] += a.genes[i];
      }
      for (let k=0;k<3;k++) {
        for (let i=1;i<=3;i++) values[i][k] = values[0][k] ? values[i][k] / values[0][k] : null;
      }
      return { tick, values };
    }
    function step() {
      tick++;
      foodCredit += env[0];
      if (foodCredit >= hz * 10) {
        foodCredit -= hz * 10;
        if (food.length < foodLimit) plant(metric(18,W-18),metric(18,H-18));
      }
      for (let i=food.length-1;i>=0;i--) {
        const f = food[i];
        if (!f.alive || tick-f.born > hz*36) {
          f.alive = false;
          food.splice(i,1);
        }
      }
      const n = animals.length;
      for (let i=0; i<n; i++) if (animals[i].alive) moveAnimal(animals[i],env[1]);
      for (let i=animals.length-1;i>=0;i--) if (!animals[i].alive) animals.splice(i,1);
      while (flashes.length && tick - flashes[0].tick > 20) flashes.shift();
      if (tick % hz === 0) {
        if (history.length > 90) history.shift();
        history.push(snapshot());
      }
    }
    for (let i=0;i<35;i++) plant(metric(20,W-20),metric(20,H-20));
    for (let i=0;i<29;i++) spawn(i>25 ? 2 : i%2, metric(45,W-45),metric(45,H-45));
    history.push(snapshot());
    return { animals, food, flashes, history, step, count, addFood, snapshot, get tick() { return tick; } };
  }



  // END MODEL

  const ink = '#eaf6ef', accent = '#aff18f', faded = '#9cbeb3', dark = '#082821';
  const stringSeed = n => String(n).padStart(5,'0');
  let seed = 50222, model, accumulator = 0, paused = false, speed = 1, resume = true;
  let selected = null, metric = 0, panel = 'stats', editing = false, pendingSeed = '';
  let width = 0, height = 0, viewW, viewH, unit, side, split, bar, field, deck;
  let controls = {}, contact = null, hover = '', note = '', noteUntil = 0;
  let backdrop, atlas, backdropRect, extended;
  let pellets, titleStrip, playerStrip, legendStrip, layoutKey;
  function restart(n) {
    seed = n;
    model = culture(n,settings);
    // Show a real history on entry, including the first 15 seconds of this seed.
    for (let i = 0; i < 15 * hz; i++) model.step();
    resume = true;
    paused = false;
    editing = false;
    selected = null;
    accumulator = 0;
    panel = 'stats';
    note = '';
  }
  restart(seed);

  function fillStroke(g,fill,stroke,line=1) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = line; g.stroke(); }
  }
  function path(g,fill,stroke,line,x,y,...parts) {
    g.beginPath();
    g.moveTo(x,y);
    for (const p of parts) {
      if (p.length===2) g.lineTo(p[0],p[1]);
      else if (p.length===4) g.quadraticCurveTo(...p);
      else g.bezierCurveTo(...p);
    }
    fillStroke(g,fill,stroke,line);
  }
  function dot(g,x,y,r,color,edge,lw=1) {
    g.beginPath();
    g.arc(x,y,r,0,TAU);
    fillStroke(g,color,edge,lw);
  }
  function oval(g,x,y,w,h,color,edge,lw) {
    g.save();
    g.translate(x,y); g.scale(w/h,1);
    dot(g,0,0,h,color,edge,lw);
    g.restore();
  }
  function blend(g,x1,y1,x2,y2,...colors) {
    // The native Canvas renderer can carry the preceding solid fill's alpha into a gradient.
    g.fillStyle = '#021914';
    const f = g.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((color,i) => f.addColorStop(i/(colors.length-1),color));
    return f;
  }
  function shine(g,x,y,r,c1,c2) {
    g.fillStyle = '#021914';
    const f = g.createRadialGradient(x,y,0,x,y,r);
    f.addColorStop(0,c1);
    f.addColorStop(1,c2);
    dot(g,x,y,r,f);
  }
  function roundBox(g,x,y,w,h,r,fill,stroke,lw=1) {
    r = Math.min(r,w*.5,h*.5);
    g.beginPath();
    g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.quadraticCurveTo(x+w,y,x+w,y+r);
    g.lineTo(x+w,y+h-r); g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    g.lineTo(x+r,y+h); g.quadraticCurveTo(x,y+h,x,y+h-r);
    g.lineTo(x,y+r); g.quadraticCurveTo(x,y,x+r,y);
    g.closePath();
    fillStroke(g,fill,stroke,lw);
  }
  function eyes(g,x,d,r) {
    for (const sign of [-1,1]) {
      const y = sign*d;
      dot(g,x,y,r+1.2,'#efffe6');
      dot(g,x+.5,y,r,'#102932');
      dot(g,x+.9,y-r*.36,r*.39,'#ffffff');
    }
  }
  function leafBug(g,s) {
    shine(g,-4,0,39,'rgba(131,249,98,.37)','rgba(86,232,69,0)');
    for (const sign of [-1,1]) {
      g.save(); g.scale(1,sign);
      const t = s*sign;
      path(g,null,'#bbff82',1.3,-13,1,[-32,1,-34,15+t*9,-56,6+t*9]);
      dot(g,-56,6+t*9,1.8,'#e6ff7b');
      path(g,blend(g,-27,22,0,0,'#5dc894','#eaff67'),'#e5ff9a',.7,
           4,11,[-8,20+s*4,-18,26+s*3,-31,20+s*4],[-19,14+s*3,-21,4,4,5]);
      path(g,null,'rgba(30,128,87,.8)',1,0,9,[-21,15,-26,20+s*4]);

      g.restore();
    }
    path(g,blend(g,-16,14,15,-16,'#24955d','#8eeb43','#f5ff9d'),'#ddff91',1.4,
      -27,0,[-12,-21,20,-22,20,0],[20,22,-12,21,-27,0]);
    path(g,null,'#f6ffa0',1,-24,0,[-9,-2,1,0]);
    for (let i=0;i<3;i++) {
      dot(g,-5-i*5,-5+i*1.5,2.8-i*.6,'#d6fc5c');
      dot(g,-7-i*5,5-i*1.5,1.8-i*.4,'#357d50');
    }
    oval(g,1,-10,6,2,'rgba(255,255,233,.67)');
    eyes(g,10,6.8,3.6);
  }
  function bellBug(g,s) {
    shine(g,-4,0,41,'rgba(78,221,255,.41)','rgba(86,132,255,0)');
    for (let i=-2;i<=2;i++) {
      const wave = 9 * Math.sin(i+s*1.4);
      const end = -55+Math.abs(i)*8;
      path(g,null,i%2 ? '#8cb3fe' : '#79f2ff',i===0 ? 2.5 : 1.65,0,6*i,
          [-27,i*12-wave,-31,i*4+wave,end,i*7+wave*.8]);
      dot(g,end,i*7+wave*.8,1.8,'#93ecff');
    }
    g.save();
    g.scale(1-.04*s,1+.13*s);
    path(g,blend(g,-12,14,19,-9,'#6752b3','#628fff','#62fcff'),'#aeffff',1.5,
      -14,-19,[2,-30,20,-19,20,0],[20,19,2,30,-14,19],[-23,13,-13,11,-15,7],
      [-22,0,-14,-3,-15,-7],[-12,-10,-24,-13,-14,-19]);
    for (const sign of [-1,1]) {
      path(g,null,'#8febff',1.3,-12,sign*16,[-9,sign*6,-10,sign*3,7,sign*3]);
      dot(g,-7,sign*10,2.3,'#dde4ff');
      dot(g,2,sign*17,2,'#e0ffff');
      dot(g,9,sign*14,1.3,'#e9ffff');
    }
    dot(g,-6,0,4.8,'#6372ff','#b3fdff',1.5);
    eyes(g,10,6.2,3.4);
    g.restore();
  }
  function finBug(g,s) {
    shine(g,-4,0,44,'rgba(255,118,37,.46)','rgba(255,106,80,0)');
    for (const sign of [-1,1]) {
      g.save();
      g.scale(1,sign);
      const wiggle = s*sign*8;
      path(g,blend(g,-50,12,-11,2,'#f83d61','#ffb15e'),'#ffa779',1,-19,5,
        [-38,6+wiggle,-38,23+wiggle,-57,18+wiggle],[-46,15+wiggle,-45,-5+wiggle,-18,-1]);
      path(g,blend(g,-22,23,10,8,'#ff3969','#ff884b'),'#ffc876',1,6,10,
        [-6,25,-18,22+s*5,-31,28+s*5],[-26,14,-16,6,6,10]);
      path(g,null,'#ffe585',1,-24,22+s*4,[-13,17,3,12]);
      g.restore();
    }
    path(g,blend(g,-29,9,15,-8,'#c72646','#fc4d4d','#ffad5c'),'#ffee97',1.4,
      -31,0,[-4,-30,18,-21,25,0],[18,21,-4,30,-31,0]);
    for (let i=0;i<3;i++) {
      const x = -1-i*7;
      path(g,null,'#ffd169',2.3,x,-12+2*i,[x-5,0],[x,12-2*i]);
    }
    for (const sign of [-1,1]) {
      path(g,'#5b2340','#fff0b6',1.4,5,sign*11,[16,sign*5],[8,sign*2,5,sign*11]);
      dot(g,10,sign*6,1.3,'#fff5c3');
    }
  }

  // A compact animation atlas keeps high populations inexpensive to paint on phones.
  const phases = 12, spriteW = 216, spriteH = 180;
  function makeAtlas() {
    atlas = host.canvas(spriteW*phases,spriteH*3);
    const g = atlas.getContext('2d');
    g.lineCap = g.lineJoin = 'round';
    for (let k=0;k<3;k++) {
      for (let j=0;j<phases;j++) {
        g.save();
        g.translate(j*spriteW+124,k*spriteH+90); g.scale(2,2);
        [leafBug,bellBug,finBug][k](g,Math.sin(j*TAU/phases));
        g.restore();
      }
    }
  }
  function sprite(k,x,y,angle,r,j) {
    const z = r/20;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.drawImage(atlas,j*spriteW,k*spriteH,spriteW,spriteH,-62*z,-45*z,108*z,90*z);
    ctx.restore();
  }
  // Both food types share the same halo. Only the pulse radius changes at runtime.
  const tile = 96;
  function cachePellets() {
    if (!pellets) pellets=host.canvas(tile*2,tile);
    const g=pellets.getContext('2d');
    const radius=tile/8;
    const edge=.7*radius/(Math.sqrt(field.w*field.h)*.0068);
    g.clearRect(0,0,tile*2,tile);
    for (let i=0;i<2;i++) {
      const x=(i+.5)*tile, y=tile*.5;
      shine(g,x,y,4*radius,'rgba(255,209,88,.55)','rgba(217,255,81,0)');
      dot(g,x,y,radius,i===0?'#ffe66a':'#acff89','#fffad0',edge);
      dot(g,x+radius*.97,y-radius*.91,radius*.42,'#fff5ad');
    }
  }

  function sizeLayer(canvas,w,h) {
    if (!canvas) return host.canvas(w,h);
    // On rotation shrink the smaller axis before growing the other.
    if (canvas.width>w) canvas.width=w;
    if (canvas.height!==h) canvas.height=h;
    if (canvas.width<w) canvas.width=w;
    return canvas;
  }
  // Fronds, translucent air sacs, silt and shafts of light at different depths.
  function background(dpr) {
    const rng = randomSource(101);
    const {left=0,top=0,right=0,bottom=0} = host.bleed || {};
    extended = left+top+right+bottom>0;
    const totalW = width+left+right;
    const totalH = height+top+bottom;
    backdropRect = {x:-left,y:-top,w:totalW,h:totalH};
    const scale = Math.min(dpr,2,Math.sqrt(2200000 / (totalW*totalH)));
    backdrop = sizeLayer(backdrop,Math.ceil(totalW*scale),Math.ceil(totalH*scale));
    const g = backdrop.getContext('2d');
    g.save();
    g.fillStyle='#021914';
    g.fillRect(0,0,backdrop.width,backdrop.height);
    const w = viewW+left+(side?0:right), h = viewH+top+(side?bottom:0), span = Math.min(w,h);
    g.scale(scale,scale);
    g.fillStyle = blend(g,0,0,w*.45,h,'#021914','#07423c','#031f22','#021914');
    g.fillRect(0,0,w,h);
    shine(g,w*.73,top+viewH*.22,span*.76,'rgba(4,151,142,.47)','rgba(19,132,119,0)');
    shine(g,w*.18,top+viewH*.61,span*.56,'rgba(70,139,80,.26)','rgba(23,156,63,0)');
    for (let i=0; i<16; i++) {
      const x = (rng() * .75+.35)*w;
      const d = span*(.03+rng()*.1);
      path(g,blend(g,x,0,x-h*.4,h*.69,'rgba(112,239,211,.05)','rgba(61,231,198,0)'),null,0,
        x,0,[x+d,0],[x+d-h*.48,h*.82],[x-h*.65,h*.82]);
    }
    for (let i=0; i<78; i++) {
      const x=rng()*w, y=rng()*h, r=span*(.005+rng()*.059);
      shine(g,x,y,r,'rgba(112,224,156,.065)','rgba(111,255,203,0)');
    }
    g.lineCap='round';
    function frond(x,y,len,angle,tone,opacity) {
      g.save();
      g.translate(x,y); g.rotate(angle); g.scale(len/100,len/100);
      g.globalAlpha = opacity;
      const tint = tone ? '#278661' : '#12615e';
      const light = tone ? '#93c96d' : '#47b89a';
      const bend = (rng()-.5)*32;
      path(g,null,tint,1.35,0,0,[bend*1.8,-34,-bend*.2,-75,bend,-100]);
      for (let j=0;j<16;j++) {
        const t=(j+1)/17;
        const k=1-t;
        const bx=bend*(5.4*k*k*t-.6*k*t*t+t*t*t);
        const r=11+12*(1-t)+rng()*5;
        g.save();
        g.translate(bx,-100*t);
        g.scale(j%2 ? 1 : -1,1);
        g.rotate(.1+rng()*.28-t*.73);
        path(g,blend(g,0,0,r,-16,tint,light),null,0,0,0,[3,-12,r*.88,-5,r,-19],
            [r+2,-5,7,1,0,0]);
        path(g,null,'rgba(198,255,172,.46)',.75,2,-1,[r*.65,-6,r-4,-10]);
        g.restore();
      }
      g.restore();
    }
    for (let i=0;i<22;i++) {
      const top=i%3===1;
      const right=i%2===0;
      const len=(.135+rng()*.29)*span;
      const y=(top ? -.06 : .76+rng()*.3)*h;
      const angle=(right ? -1 : 1)*(top ? PI-.34-rng()*.72 : .4+rng()*.81);
      frond(right ? w+len*.12 : -len*.12,y,len,angle,i%3===0,.12+rng()*.33);
    }
    for (let i=0; i<350; i++) {
      const x=rng()*w, y=rng()*h;
      const r=span*(.0005+rng()*.002);
      g.globalAlpha=.08+rng()*.26;
      dot(g,x,y,r,'#98f7bf');
    }
    g.globalAlpha=1;
    for (let i=0;i<14;i++) {
      const x = (i%2===0? .06 : .94)*w + span*(rng()-.5)*.23;
      const y=h*(.09+rng()*.82);
      for(let j=0;j<6;j++){
        const r=span*(.005+.018*rng()), bx=x+span*(rng()-.5)*.12, by=y+span*(rng()-.5)*.12;
        dot(g,bx,by,r,'rgba(155,246,184,.024)','rgba(144,248,208,.17)',.75);
        dot(g,bx-.38*r,by-.56*r,r*.15,'rgba(172,255,235,.4)');
      }
    }
    const shade = top+field.y+18*unit;
    g.fillStyle = blend(g,0,0,0,shade,'rgba(2,25,20,.99)','rgba(2,25,20,.56)','rgba(2,25,20,0)');
    g.fillRect(0,0,w,shade);
    const low = top+field.y+field.h-unit*12;
    g.fillStyle = blend(g,0,low,0,h,'rgba(2,25,20,0)','rgba(2,25,20,.78)','#021914');
    g.fillRect(0,low,w,h-low);
    const dx=side?w:0, dy=side?0:h;
    g.fillStyle = blend(g,dx,dy,totalW,totalH,'#10332b','#09261f');
    g.fillRect(dx,dy,totalW-dx,totalH-dy);
    if (extended) {
      const darkEdge='rgba(2,25,20,.84)', clearEdge='rgba(2,25,20,0)';
      if(left || right) {
        const ramp=blend(g,0,0,totalW,0,darkEdge,clearEdge,clearEdge,clearEdge,darkEdge);
        g.fillStyle=ramp;
        g.fillRect(0,0,totalW,totalH);
      }
      if(bottom) {
        g.fillStyle=blend(g,0,totalH-bottom,0,totalH,clearEdge,'#021914');
        g.fillRect(0,totalH-bottom,totalW,bottom);
      }
    }
    g.restore();
  }
  function label(str,x,y,size,color=ink,align='left',bold=false,maxWidth=0) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    if (maxWidth) ctx.fillText(String(str),x,y,maxWidth);
    else ctx.fillText(String(str),x,y);
  }
  function line(x,y,x2,y2,color,lw=1) {
    path(ctx,null,color,lw,x,y,[x2,y2]);
  }
  function glyph(name,x,y,r,color) {
    const g=ctx;
    g.save(); g.translate(x,y); g.scale(r/12,r/12);
    const draw = (...args) => path(g,null,color,2,...args);
    if (name==='clock') {
      dot(g,0,0,9,null,color,1.6); draw(0,-5,[0,0],[4,2]);
    } else if (name==='logo') {
      g.rotate(.54);
      for (const sign of [1,-1]) {
        path(g,null,sign === 1 ? accent : '#5adab6',3.4,sign*7,-11,[sign*7,0,-sign*7,-1,-sign*7,11]);
      }
      for (const sign of [-1,1]) {
        draw(-2,sign*10,[2,sign*10]);
        draw(-.8,sign*6,[.8,sign*6]);
      }
    } else if (name==='seed') {
      roundBox(g,-9,-9,18,18,4,null,color,1.8);
      for(const z of [-4,0,4]) dot(g,z,-z,1.6,color);
    } else if (name==='restart') {
      g.beginPath();g.arc(0,0,8.6,-2.43,PI*1.11);fillStroke(g,null,color,2.1);
      draw(-7,-10,[-7,-4],[-1,-4]);
    } else if (name==='pause') {
      for (const t of [-1,1]) roundBox(g,t*4-1.8,-7,3.6,14,1,'#092617');
    } else if (name==='play') {
      path(g,'#092617',null,0,-5,-8,[8,0],[-5,8]);
    } else if (name==='controls') {
      for (let i=-1;i<=1;i++) {
        const q = i===0 ? 4 : -3;
        draw(-10,i*7,[q-3,i*7]); draw(q+3,i*7,[10,i*7]);
        dot(g,q,i*7,2.4,null,color,1.8);
      }
    } else if (name==='chart') {
      draw(-10,-9,[-10,9],[10,9]); draw(-6,3,[-1,-3],[4,0],[10,-7]);
    } else if (name==='close') {
      draw(-6,-6,[6,6]); draw(-6,6,[6,-6]);
    } else if (name==='plus'||name==='minus') {
      draw(-6,0,[6,0]);
      if (name==='plus') draw(0,-6,[0,6]);
    }
    g.restore();
  }
  function action(id,x,y,w,h) {
    const b = { x,y,w,h };
    controls[id]=b;
    return contact ? contact.id === id : hover === id;
  }
  // Cache only the short UI strips. The clock, counts, trait averages and live traces stay dynamic.
  function strip(previous,x,y,w,h,dpr) {
    const left=Math.floor(x*dpr), top=Math.floor(y*dpr);
    const canvas=sizeLayer(previous && previous.canvas,Math.ceil((x+w)*dpr)-left,Math.ceil((y+h)*dpr)-top);
    const g=canvas.getContext('2d');
    return {canvas,g,dpr,x:left/dpr,y:top/dpr,w:canvas.width/dpr,h:canvas.height/dpr};
  }
  function drawStrip(s,key,paint,arg) {
    const focus=contact?contact.id:hover;
    if (s.key!==key || s.focus!==focus) {
      const buttons=controls;
      ctx=s.g;
      controls={};
      ctx.save();
      try {
        ctx.clearRect(0,0,s.canvas.width,s.canvas.height);
        ctx.scale(s.dpr,s.dpr);
        ctx.translate(-s.x,-s.y);
        ctx.lineCap=ctx.lineJoin='round';
        paint(arg);
        s.buttons=controls;
        s.key=key;
        s.focus=focus;
      } finally {
        ctx.restore();
        controls=buttons;
        ctx=host.ctx;
      }
    }
    Object.assign(controls,s.buttons);
    ctx.drawImage(s.canvas,s.x,s.y,s.w,s.h);
  }
  function resize(w,h,dpr) {
    if (host.feed) editing=false;
    contact=null;
    hover='';
    const {left=0,top=0,right=0,bottom=0}=host.bleed || {};
    const key=[w,h,dpr,left,top,right,bottom,host.font].join('|');
    if (key===layoutKey) return;
    width=w; height=h;
    side = w>=540 && w >= h*1.08;
    unit = side ? clamp(Math.min(w/1050,h/670),.8,1.29) : clamp(Math.min(w/365,h/680),.84,1.35);
    const u=unit;
    const rail = side ? clamp(.317*w,312*u,452*u) : 0;
    viewW = w-rail;
    viewH = side ? h : h-clamp(h*.302,171*u,258*u);
    split = side && h > 526*u;
    bar = viewH-35*u;
    const my = 83*u;
    field = { x:18*u,y:my,w:viewW-36*u,h:viewH-184*u };
    deck = side ? { x:viewW,y:0,w:rail,h } : { x:0,y:viewH,w,h:h-viewH };
    if (split && panel==='settings') panel='stats';
    if (!atlas) makeAtlas();
    cachePellets();
    titleStrip=strip(titleStrip,0,0,viewW,53*u,dpr);
    playerStrip=strip(playerStrip,0,bar-54*u,viewW,viewH-bar+54*u,dpr);
    legendStrip=strip(legendStrip,deck.x,deck.y,deck.w,101*u,dpr);
    background(dpr);
    layoutKey=key;
  }
  function radialSize(a) {
    const area = Math.sqrt(field.w*field.h);
    const dim = area/(635+Math.max(0,model.animals.length-34)*2.9);
    const growth = Math.min(1,a.age/(6*hz));
    return a.genes[2]*dim*(.71+.29*growth);
  }
  function screenX(value) {return field.x + value*field.w/W;}
  function screenY(value) {return field.y + value*field.h/H;}
  function drawPond() {
    const u=unit, time=model.tick/hz;
    ctx.drawImage(backdrop,backdropRect.x,backdropRect.y,backdropRect.w,backdropRect.h);
    ctx.save();

    const area = Math.sqrt(field.w*field.h);
    for(let pass=0;pass<2;pass++) {
      ctx.beginPath();
      for (let i=0;i<43;i++) {
        if((i%3===0)!==(pass===1)) continue;
        const bx = viewW*((i*.6221)%1) + Math.sin(time*.48+i*1.6)*7*u;
        const by = field.y+field.h*(1-((i*.417+time*(.018+.0029*(i%6)))%1));
        const r = area*(.001+i%6*.00083)*(pass+1);
        ctx.moveTo(bx+r,by);
        ctx.arc(bx,by,r,0,TAU);
      }
      if (pass) fillStroke(ctx,null,'rgba(160,236,205,.26)',.74);
      else fillStroke(ctx,'rgba(200,245,180,.36)');
    }
    for (const f of model.food) {
      if (!f.alive) continue;
      const x=screenX(f.x), y=screenY(f.y), r=area*.0068*(1+.11*Math.sin(time*4+f.x));
      ctx.drawImage(pellets,f.kind*tile,0,tile,tile,x-4*r,y-4*r,8*r,8*r);
    }
    for (const f of model.flashes) {
      const p = clamp((model.tick-f.tick)/20,0,1);
      ctx.globalAlpha = (1-p)*.8;
      const x=screenX(f.x), y=screenY(f.y);
      const r = (.024+p*.046)*area;
      const color=f.kind<0 ? '#c1e9df' : f.kind===3 ? '#fff0a1' : species[f.kind].color;
      if (f.kind>=0) dot(ctx,x,y,r,null,color,1.35*u);
      ctx.beginPath();
      for(let j=0;j<6;j++) {
        const angle = j*TAU/6+p*.5;
        const sx=x+Math.cos(angle)*r, sy=y+Math.sin(angle)*r, sr=(2-p)*u;
        ctx.moveTo(sx+sr,sy);
        ctx.arc(sx,sy,sr,0,TAU);
      }
      fillStroke(ctx,color);
    }
    ctx.globalAlpha=1;
    for (const a of model.animals) {
      const x=screenX(a.x), y=screenY(a.y);
      const r=radialSize(a);
      const angle = Math.atan2(Math.sin(a.angle)*field.h/H,Math.cos(a.angle)*field.w/W);
      const frame = Math.floor(time*phases*(a.k===1 ? .87 : 1.5)+a.id*7)%phases;
      if (a===selected) {
        dot(ctx,x,y,r*2.17,'rgba(221,255,211,.09)','#f3ffcf',1.5*u);
        for (let j=0;j<4;j++) {
          const b = j*PI*.5+time*.9;
          dot(ctx,x+Math.cos(b)*r*2.17,y+Math.sin(b)*r*2.17,2.3*u,'#f3ffcf');
        }
      }
      sprite(a.k,x,y,angle,r,frame);
    }
    ctx.restore();
  }

  function clockText() {
    const s=Math.floor(model.tick/hz);
    return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0');
  }
  function titleBar() {
    const u=unit, y=28*u, w=viewW, x=w-39*u;
    glyph('logo',29*u,y,15.5*u,accent);
    label('EvoLab',51*u,y,24*u,ink,'left',true);
    if (w>342*u) label('数字生命',147*u,y+2*u,12*u,'#b9d7cd');
    const active = action('seed',x-72*u,y,91*u,40*u);
    roundBox(ctx,x-118*u,y-16*u,92*u,32*u,18*u,active?'#235344':'rgba(5,42,33,.71)','rgba(209,255,234,.26)');
    glyph('seed',x-98*u,y,9.5*u,accent);
    label(stringSeed(seed),x-64*u,y+.5*u,14*u,ink,'center',true);
    const reset = action('restart',x+5*u,y,43*u,43*u);
    if (reset) dot(ctx,x+5*u,y,18*u,'#265447');
    glyph('restart',x+5*u,y,12*u,ink);
  }
  function header() {
    const u=unit,w=viewW;
    drawStrip(titleStrip,seed,titleBar);
    const sy = 61*u;
    dot(ctx,24*u,sy,3.4*u,paused?'#ffcf7e':accent);
    label((paused ? '已暂停  ·  ' : '')+model.animals.length+' 只    最高 '+model.count.generation+' 代',36*u,sy,13*u,ink);
    glyph('clock',w-78*u,sy,9.2*u,faded);
    label(clockText(),w-21*u,sy+.4*u,13*u,'#d5eee0','right');
  }
  function bottomBar(info) {
    const u=unit, y=bar, w=viewW;
    const btn = 44*u;
    const showEnv=!split;
    const gap = 13*u;
    const sw=Math.min((w-btn-37*u-(showEnv?92*u:0))/4,showEnv?50*u:63*u);
    const x=(w-(btn+gap+sw*4+(showEnv?89*u:0)))/2;
    label(info.hint,w*.5,y-42*u,12.6*u,info.highlight ? accent : '#c6e7da','center');
    const p = action('pause',x+btn/2,y,btn,btn);
    dot(ctx,x+btn/2,y,btn/2,p?'#d4ffc0':accent);
    glyph(paused?'play':'pause',x+btn/2,y,14*u,dark);
    const a=x+btn+gap;
    roundBox(ctx,a,y-21*u,sw*4,42*u,22*u,'rgba(22,62,52,.89)','rgba(157,215,194,.17)');
    [1,2,5,10].forEach((s,i)=>{
      const bx = a+sw*(i+.5);
      const focus = action('speed'+s,bx,y,sw,42*u);
      if(speed===s||focus) roundBox(ctx,bx-sw/2+3*u,y-17*u,sw-6*u,34*u,19*u,speed===s?'#355e4d':'#254b40');
      label(s+'×',bx,y+.6*u,14*u,speed===s?accent:'#bee0d0','center',true);
    });
    if(showEnv) {
      const ex=a+4*sw+gap+38*u;
      const focus=action('environment',ex,y,76*u,44*u);
      const env=panel==='settings';
      roundBox(ctx,ex-38*u,y-21*u,76*u,42*u,23*u,env?'#294f3b':focus?'#265948':'#10372c','#497564');
      glyph(env?'chart':'controls',ex-17*u,y,9*u,accent);
      label(env?'统计':'环境',ex+9*u,y+.4*u,13.8*u,ink,'center',true);
    }
  }
  function chartLegend(r) {
    const u=unit, gap=18*u;
    const left=r.x+gap, right=r.x+r.w-gap, y=r.y+25*u;
    const tabW=clamp((r.w-124*u)/4,42*u,54*u);
    const tall=r.h>=245*u;
    label(metric===0?'种群趋势':'平均性状',left,y,16*u,ink,'left',true);
    roundBox(ctx,right-tabW*4,y-15*u,tabW*4,30*u,16*u,'#0a211d');
    ['数量','速度','感知','体型'].forEach((title,i)=>{
      const x=right-tabW*(3.5-i);
      const focus=action('metric'+i,x,y,tabW,36*u);
      if (metric===i||focus) roundBox(ctx,x-tabW*.5+2*u,y-13*u,tabW-4*u,26*u,14*u,metric===i?'#2f5445':'#204339');
      label(title,x,y+.5*u,12.3*u,metric===i?accent:faded,'center',metric===i);
    });
    const ly=r.y+(tall?72:62)*u;
    for(let k=0;k<3;k++) {
      const x=left+(right-left+4*u)*k/3;
      const icon=tall ? 11.4 : 8.9;
      sprite(k,x+(icon+6)*u,ly,0,icon*u,0);
      if(tall) label(species[k].name,x+36*u,ly-9*u,12*u,faded);
      else label(species[k].name,x+28*u,ly,11.8*u,ink);
    }
  }
  function chart(r) {
    drawStrip(legendStrip,metric,chartLegend,r);
    const u=unit, left=r.x+18*u, right=r.x+r.w-18*u;
    const tall=r.h>=245*u, wide=r.w>=370*u;
    const live=model.snapshot();
    const ly=r.y+(tall?72:62)*u;
    for(let k=0;k<3;k++) {
      const x=left+(right-left+4*u)*k/3;
      const value=live.values[metric][k];
      const text=value===null?'—':metric===0?value:value.toFixed(metric===3?1:0);
      if(tall) {
        label(text,x+36*u,ly+10*u,18*u,species[k].color,'left',true);
      } else {
        label(text,x+67*u,ly,wide?15*u:13*u,species[k].color,'left',true);
      }
    }
    const data=model.history.slice();
    if (data[data.length-1].tick!==live.tick) data.push(live);
    let lo=metric===0?0:Infinity, hi=1;
    for(const item of data) for(const v of item.values[metric]) {
      if(v!==null) { lo=Math.min(lo,v); hi=Math.max(hi,v); }
    }
    if (!Number.isFinite(lo)) lo=0;
    const d=metric===1||metric===2 ? 10 : metric===3?2:5;
    lo=Math.max(0,Math.floor((lo-1)/d)*d);
    hi=Math.ceil((hi+1)/d)*d;
    const totals=r.h>217*u;
    const x1=left+(metric===2?29:23)*u, x2=right-4*u;
    const y1=ly+(tall?41:24)*u, y2=r.y+r.h-(totals?61:29)*u;
    for(let j=0;j<3;j++) {
      const by=y1+(y2-y1)*j/2;
      line(x1,by,x2,by,'rgba(151,197,178,.18)');
      label(hi-(hi-lo)*j/2,x1-6*u,by,10.5*u,'#96b8a9','right');
    }
    const px=tick=>x1+(x2-x1)*(tick-data[0].tick)/Math.max(1,live.tick-data[0].tick);
    const py=v=>y2-(y2-y1)*(v-lo)/(hi-lo);
    for(let k=0;k<3;k++) {
      ctx.beginPath();
      let start=true;
      for (const sample of data) {
        const v=sample.values[metric][k];
        if (v===null) break;
        const ax=px(sample.tick), ay=py(v);
        if (start) ctx.moveTo(ax,ay); else ctx.lineTo(ax,ay);
        start=false;
      }
      fillStroke(ctx,null,species[k].color,1.8*u);
      const value=live.values[metric][k];
      if(value!==null) dot(ctx,x2,py(value),3.2*u,species[k].color,'#0b2a23',1.2*u);
    }
    label(Math.floor((live.tick-data[0].tick)/hz)+' 秒前',x1,y2+16*u,11*u,faded);
    label('现在',x2,y2+16*u,11*u,faded,'right');
    if(totals) {
      const by=r.y+r.h-19*u;
      for (const [i,str] of ['出生 '+model.count.born,'死亡 '+model.count.died,'捕食 '+model.count.hunted,'变异 '+model.count.mutations].entries()) {
        label(str,left+(right-left)*[0,.365,.635,1][i],by,12.3*u,'#b0cdbf',['left','center','center','right'][i],false,(right-left)*.24);
      }
    }
  }

  const bounds = [[0,100],[8,40],[0,100]];
  const settingLabels = ['食物补给','水温','突变率'];
  function settingValue(i) {
    return i===0 ? (settings[0]/10).toFixed(1)+' 粒/秒' : settings[i]+(i===1?'°C':'%');
  }
  function environment(r) {
    const u=unit, left=r.x+18*u, right=r.x+r.w-18*u, y=r.y+24*u;
    const roomy = r.h>238*u;
    label('环境调节',left,y,16*u,ink,'left',true);
    const focus = action('defaults',right-32*u,y,76*u,35*u);
    label('恢复默认',right,y,13*u,focus?ink:accent,'right',true);
    const stride=(r.h-(roomy?61:47)*u)/3;
    const descriptions = ['补给为零时，只能靠手动投食','芽羽虫喜暖，蓝伞虫耐冷','后代的每项性状独立发生突变'];
    for (let i=0;i<3;i++) {
      const sy = y+21*u+stride*(i+.5)-(roomy?7*u:0);
      const a=left+72*u, b=right-74*u;
      const bx=a+(b-a)*(settings[i]-bounds[i][0])/(bounds[i][1]-bounds[i][0]);
      const focus=action('slider'+i,(a+b)/2,sy,b-a,Math.min(46*u,stride));
      label(settingLabels[i],left,sy,13.5*u,ink);
      label(settingValue(i),right,sy,13*u,accent,'right',true);
      line(a,sy,b,sy,'#335248',4*u);
      line(a,sy,bx,sy,'#94e67e',4*u);
      dot(ctx,bx,sy,(focus?8.4:7)*u,'#dcffc4','#34684f',1.6*u);
      if(roomy) label(descriptions[i],left,sy+23*u,11.8*u,'#8eb7a7');
    }
  }
  function describe(a) {
    if(!a.alive) return '已死亡';
    if(a.flee) return '躲避捕食';
    if(a.target) return a.k===2?'追捕猎物':'寻找食物';
    if(a.digest>model.tick) return '消化中';
    return '巡游中';
  }
  function observe(r) {
    const a=selected;
    const u=unit, left=r.x+18*u, right=r.x+r.w-18*u, y=r.y+25*u;
    const roomy=r.h>238*u;
    const close=action('close',right-8*u,y,40*u,40*u);
    glyph('close',right-8*u,y,13*u,close?accent:ink);
    sprite(a.k,left+22*u,y,0,12*u,Math.floor(model.tick/2)%phases);
    label(species[a.k].name+'  #'+a.id,left+43*u,y,16*u,species[a.k].color,'left',true);
    label(describe(a),right-38*u,y,13*u,faded,'right');
    const bh=roomy?32*u:25*u;
    const by=y+bh;
    label('第 '+a.gen+' 代   ·   '+(a.parent?'亲代 #'+a.parent:'初始个体')+(a.changed?'   ·   '+a.changed+' 项变异':''),left,by,12.5*u,faded);
    const sy=by+bh;
    label('能量 '+Math.max(0,Math.round(a.energy)),left,sy,13*u,ink);
    label('年龄 '+Math.floor(a.age/hz)+' / '+Math.floor(a.limit/hz)+' 秒',right,sy,13*u,ink,'right');
    const gx=left+69*u, gw=right-left-185*u;
    line(gx,sy,gx+gw,sy,'#355744',4*u);
    line(gx,sy,gx+gw*clamp(a.energy/(a.k===2?99:74),0,1),sy,species[a.k].color,4*u);
    if(roomy) {
      label((a.k===2?'捕食':'进食')+' '+a.meals+' 次    ·    繁殖 '+a.children+' 次',left,sy+bh,13*u,ink);
      if(r.h>305*u) {
        label(a.k===2?'捕猎两类小虫，消化期间停止追猎':'两类小虫竞争食物，遇到捕食者会逃跑',left,sy+bh*2,12*u,faded);
      }
    }
    const base=r.y+r.h-(roomy?56:42)*u;
    if(r.h>282*u) {
      const free=base-(sy+bh*(r.h>305*u?2:1));
      const rad=Math.min(48*u,free*.27);
      sprite(a.k,(left+right)/2+rad*.56,base-free/2,-.24,rad,Math.floor(model.tick/2)%phases);
    }
    for(let i=0;i<3;i++) {
      const x = left+(right-left)*(i+.5)/3;
      label(['速度','感知','体型'][i],x,base,12*u,faded,'center');
      label(a.genes[i],x,base+21*u,17*u,ink,'center',true);
    }
  }
  function dashboard() {
    const r=deck;
    const b=backdropRect;
    if (side) line(r.x,b.y,r.x,b.y+b.h,'#315045');
    else line(b.x,r.y,b.x+b.w,r.y,'#315045');
    const a={ x:r.x,y:r.y,w:r.w,h:split?r.h*.54:r.h };
    if(panel==='observe') observe(a);
    else if(panel==='settings'&&!split) environment(a);
    else chart(a);
    if(split) {
      line(r.x+18*unit,a.h,r.x+r.w-18*unit,a.h,'#305043');
      environment({ x:r.x,y:a.h,w:r.w,h:r.h-a.h });
    }
  }
  let cursor=0;
  function seedPanel() {
    const u=Math.min(unit,width/351,height/326);
    const cx=width*.5, cy=height*.5;
    const w=324*u,h=302*u;
    controls={};
    ctx.fillStyle='#010e0d';
    ctx.globalAlpha=.76;
    if (extended) ctx.fillRect(backdropRect.x,backdropRect.y,backdropRect.w,backdropRect.h);
    else ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=1;
    roundBox(ctx,cx-w/2,cy-h/2,w,h,24*u,'#10342d','#487563');
    label('实验种子',cx-w/2+20*u,cy-121*u,18*u,ink,'left',true);
    const close=action('cancelSeed',cx+134*u,cy-121*u,40*u,40*u);
    glyph('close',cx+134*u,cy-121*u,13*u,close?accent:ink);
    label('相同种子和环境可复现初始生态',cx,cy-87*u,13*u,faded,'center');
    for(let i=0;i<5;i++) {
      const x=cx+(i-2)*56*u;
      const active=action('digit'+i,x,cy+3*u,50*u,51*u);
      roundBox(ctx,x-24*u,cy-23*u,48*u,52*u,11*u,active?'#1d5144':'#08251f',cursor===i?accent:'#426855');
      label(pendingSeed[i],x,cy+5*u,29*u,ink,'center',true);
      for(const sign of [1,-1]) {
        const name=sign===1?'plus':'minus';
        const focus=action(name+i,x,cy+3*u-sign*48*u,51*u,40*u);
        glyph(name,x,cy+3*u-sign*48*u,14*u,focus?ink:accent);
      }
    }
    const shuffle=action('random',cx-78*u,cy+106*u,125*u,46*u);
    roundBox(ctx,cx-140*u,cy+84*u,124*u,44*u,23*u,shuffle?'#265748':'#163e32','#48745c');
    glyph('seed',cx-111*u,cy+106*u,10*u,accent);
    label('随机种子',cx-66*u,cy+106*u,14*u,ink,'center',true);
    const apply=action('apply',cx+68*u,cy+106*u,144*u,46*u);
    roundBox(ctx,cx-4*u,cy+84*u,144*u,44*u,23*u,apply?'#d1ffbc':accent);
    label('开始新生态',cx+68*u,cy+106*u,14.5*u,dark,'center',true);
  }
  function draw(t,dt) {
    controls={};
    if (!resume && !paused && !editing && model.animals.length) {
      accumulator += Math.min(.1,Math.max(0,dt))*speed*hz;
      const steps=Math.floor(accumulator+1e-8);
      accumulator -= steps;
      for (let i=0;i<steps && model.animals.length;i++) model.step();
    }
    resume=paused || editing;
    ctx.lineCap=ctx.lineJoin='round';
    drawPond();
    header();
    const highlight=!!note && t<noteUntil;
    const hint=!model.animals.length ? '生物已灭绝  ·  点右上角重开' : highlight ? note : selected && selected.alive ?
      '观察中  ·  点其他生物切换' : '点生物观察   ·   点空白处投食';
    drawStrip(playerStrip,[speed,paused,panel,hint,highlight].join('|'),bottomBar,{hint,highlight});
    dashboard();
    if (!model.animals.length && !host.feed) {
      const u=unit, x=viewW/2, y=field.y+field.h/2;
      roundBox(ctx,x-111*u,y-41*u,222*u,82*u,18*u,'rgba(0,21,18,.84)');
      label('所有生物已灭绝',x,y-15*u,17*u,ink,'center',true);
      const focus=action('newLife',x,y+14*u,195*u,37*u);
      label('换个种子重新开始',x,y+15*u,14*u,focus?ink:accent,'center',true);
    }
    if(editing) seedPanel();
    if((paused || editing || !model.animals.length) && t>=noteUntil) return false;
  }
  function hit(x,y) {
    for(const id in controls) {
      const b=controls[id], pad=id.startsWith('slider')?12*unit:0;
      if(Math.abs(x-b.x)<=b.w*.5+pad && Math.abs(y-b.y)<=b.h*.5) return id;
    }
    if(!editing && x>=0 && x<viewW && y>field.y-8*unit && y<field.y+field.h+11*unit) return 'pond';
    return '';
  }
  function nearest(x,y) {
    let best=null, dist=Infinity;
    for (const a of model.animals) {
      const dx=screenX(a.x)-x,dy=screenY(a.y)-y;
      const d=dx*dx+dy*dy;
      const radius=Math.max(13*unit,radialSize(a)*1.65);
      if(d<dist && d<radius*radius) {best=a;dist=d;}
    }
    return best;
  }
  function toast(text) {
    note=text;
    noteUntil=host.now()+1450;
  }
  function feed(x,y) {
    if (x<field.x-10||x>field.x+field.w+10||y<field.y-7||y>field.y+field.h+7) return;
    const ok = model.addFood(clamp((x-field.x)/field.w,0,1)*W,clamp((y-field.y)/field.h,0,1)*H);
    if(!ok) toast('食物已满');
  }
  function adjust(id,x) {
    const b=controls[id], i=Number(id.slice(-1));
    if(!b) return;
    const [low,high]=bounds[i];
    const ratio=clamp((x-b.x)/b.w+.5,0,1);
    settings[i]=Math.round(low+ratio*(high-low));
  }
  function digit(i,v) {
    cursor=i;
    pendingSeed=pendingSeed.slice(0,i)+String((v+10)%10)+pendingSeed.slice(i+1);
  }
  function activate(id) {
    if(id==='seed'||id==='newLife') {
      if (host.feed) { host.detail(); return; }
      editing=true;
      cursor=0;
      pendingSeed=stringSeed(seed);
    } else if(id==='cancelSeed') editing=false;
    else if(id.startsWith('plus')||id.startsWith('minus')||id.startsWith('digit')) {
      const i=Number(id.slice(-1));
      digit(i,Number(pendingSeed[i])+(id.startsWith('plus')?1:id.startsWith('minus')?-1:0));
    } else if(id==='random') {
      const next=(Math.floor(Math.random()*99999)+Number(pendingSeed)+1)%100000;
      pendingSeed=stringSeed(next);
      cursor=0;
    } else if(id==='apply'||id==='restart') {
      restart(id==='apply'?Number(pendingSeed):seed);
      toast('已用种子 '+stringSeed(seed)+' 重开');
    } else if(id==='pause') {
      if(!model.animals.length) { activate('newLife'); return; }
      paused=!paused;
    } else if(id.startsWith('speed')) speed=Number(id.slice(5));
    else if(id.startsWith('metric')) metric=Number(id.slice(-1));
    else if(id==='environment'||id==='close') {
      selected=null;
      panel=id==='close'||panel==='settings'?'stats':'settings';
    } else if(id==='defaults') {
      settings.splice(0,3,...defaults);
      toast('已恢复默认环境');
    }
  }
  function down(x,y,pointer) {
    if(contact) return;
    const id=hit(x,y);
    if(!id) return;
    contact={ id,pointer,x,y,drag:false,animal:id==='pond'?nearest(x,y):null };
    if (id.startsWith('slider')&&!host.feed) adjust(id,x);
  }
  function move(x,y,pointer) {
    if(host.feed) return;
    hover=hit(x,y);
    if(!contact || pointer!==contact.pointer) return;
    if(contact.id.startsWith('slider')) adjust(contact.id,x);
    if(contact.id==='pond' && Math.hypot(x-contact.x,y-contact.y)>17*unit) {
      contact.drag=true; contact.x=x; contact.y=y;
      if(model.animals.length) feed(x,y);
    }
  }
  function cancel(x,y,pointer) {
    if(!contact || contact.pointer===pointer) {contact=null;hover='';}
  }
  function up(x,y,pointer) {
    if(!contact || contact.pointer!==pointer) return;
    const c=contact;
    contact=null;hover='';
    if(host.feed && Math.hypot(x-c.x,y-c.y)>14*unit) return;
    if(c.id.startsWith('slider')) {
      if(!host.feed||hit(x,y)===c.id) adjust(c.id,x);
      return;
    }
    if(c.drag || c.id!==hit(x,y)) return;
    if(c.id==='pond') {
      if(c.animal) {
        panel='observe';
        selected=c.animal;
      } else if(model.animals.length) feed(x,y);
    } else activate(c.id);
  }
  function visibility(active) {
    resume=true;
    if (!active) {contact=null; hover='';}
  }
  function key(value) {
    if(editing) {
      if(value==='Escape') editing=false;
      else if(value==='Enter') activate('apply');
      else if(/^[0-9]$/.test(value)) { digit(cursor,Number(value)); cursor=(cursor+1)%5; }
      else if(value==='ArrowLeft') cursor=(cursor+4)%5;
      else if(value==='ArrowRight') cursor=(cursor+1)%5;
      else if(value==='ArrowUp'||value==='ArrowDown') digit(cursor,Number(pendingSeed[cursor])+(value==='ArrowUp'?1:-1));
    } else if(value===' ') activate('pause');
    else if(value==='Escape') activate('close');
  }
  function debug() {
    const stats=model.snapshot().values;
    const a=model.animals[0];
    let empty=null;
    for(let j=1;j<10 && !empty;j++) {
      for(let i=1;i<10;i++) {
        const x=screenX(W*i/10), y=screenY(H*j/10);
        if(!nearest(x,y)) {empty={x,y}; break;}
      }
    }
    return {
      seed, tick:model.tick, settings:settings.slice(), speed, paused, panel, editing, pendingSeed, metric,
      field, controls, sample:a?{x:screenX(a.x),y:screenY(a.y),id:a.id}:null, empty,
      selected:selected?{id:selected.id,alive:selected.alive,genes:selected.genes.slice(),gen:selected.gen,parent:selected.parent,energy:selected.energy}:null,
      stats:{population:stats[0],traits:stats.slice(1),food:model.food.filter(f=>f.alive).length,...model.count},
      series:model.history.length, limits:{animals:animalLimit,food:foodLimit}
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
