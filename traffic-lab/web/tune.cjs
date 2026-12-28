const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=fs.readFileSync('game.js','utf8');
const {createTrafficLab}=vm.runInNewContext(source+'; ({createTrafficLab})', {Math,Array,Set,Object,Map});
const game=createTrafficLab(null,390,844,2);
function light(n,ew,ns){game.action('light',{n,ew,ns});}
function road(a,b){game.action('tool',1);game.action('tap',a);game.action('tap',b);}
const solutions=[
 ()=>light(17,18,3),
 ()=>{road(16,18);road(26,28);},
 ()=>{light(12,3,21);light(22,3,21);},
 ()=>{road(32,30);road(32,34);road(30,15);road(34,19);},
 ()=>{road(15,0);road(0,4);road(4,34);road(30,34);road(30,15);}
];
function run(ix,edit){
 game.scenario(ix);const start=game.state();
 if(edit)solutions[ix]();
 let wonAt=null,tot=0,travel=0,late=0;
 for(let t=1;t<=240;t++) {
   for(let j=0;j<4;j++)game.update(.25);
   const s=game.state();
   if(s.won&&wonAt===null)wonAt=t;
   assert.equal(s.blocked,0);assert.equal(s.dropped,0);
   assert.equal(s.created,s.completed+s.queue+s.vehicles.length+s.moving);
   const lanes=new Map();
   for(const car of s.vehicles){
     const k=car.a*40+car.b;
     assert.ok(car.v>=0&&car.v<=.60001&&car.p>=0&&car.p<=.681);
     if(lanes.has(k))assert.ok(lanes.get(k)-car.p>.23099);
     lanes.set(k,car.p);
   }
   tot+=s.metrics.jam;travel+=s.metrics.mean;
   if(t>180)late+=s.metrics.jam;
 }
 const z=game.state();
 return {title:z.title,edit,initial:start.metrics.jam,goal:z.goal,wonAt,meanJam:+(tot/240).toFixed(2),last60:+(late/60).toFixed(2),
   rollingMeanTrip:+(travel/240).toFixed(2),newCompletions:z.completed-start.completed,backlog:z.queue,lost:z.dropped,created:z.created};
}
const tests=[];
for(let i=0;i<5;i++){tests.push(run(i,false),run(i,true));}
console.table(tests);
for(let i=0;i<10;i+=2){
 assert.equal(tests[i].wonAt,null);
 assert.notEqual(tests[i+1].wonAt,null);
 assert.ok(tests[i+1].meanJam<tests[i].meanJam);
}
game.scenario(0);game.action('flow',40);for(let i=0;i<160;i++)game.update(.25);assert.equal(game.state().won,false);
game.scenario(5);road(0,4);for(let i=0;i<120;i++)game.update(.25);assert.ok(game.state().completed>0);
fs.writeFileSync('simulation.json',JSON.stringify(tests,null,2));

// Behavioral checks in addition to the challenge matrix.
const advance=(seconds)=>{for(let k=0;k<4*seconds;k++)game.update(.25);};
game.scenario(0);
game.action('pause',true);const t0=game.state().time;advance(5);assert.equal(game.state().time,t0);
game.action('speed',4);game.action('pause',false);advance(1);assert.ok(Math.abs(game.state().time-t0-4)<1e-6);
game.action('reset');const stopped=()=>game.state().vehicles.filter(c=>c.b===17&&[16,18].includes(c.a)&&c.v===0).map(c=>c.id);
const q=stopped();assert.equal(q.length,4);advance(6);assert.deepEqual(stopped(),q);
advance(2);assert.ok(stopped().length<4);
game.scenario(0);game.action('tool',5);game.action('tap',15);assert.ok(game.state().blocked>0);
game.action('undo');assert.equal(game.state().blocked,0);
game.scenario(1);const before=game.state().vehicles.map(v=>v.id);
road(16,18);road(26,28);
let redirected=0,newDeckTraffic=0;
for(let i=0;i<100;i++){
  advance(.25);
  for(const c of game.state().vehicles)if([17,27].includes(c.b)){newDeckTraffic++;if(before.includes(c.id))redirected++;}
}
assert.ok(newDeckTraffic>0);assert.ok(redirected>0);
console.log('PASS pause, speed, restore, red holding and green release, disconnect/undo, existing vehicles rerouted.');

