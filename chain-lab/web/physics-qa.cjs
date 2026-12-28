const fs=require('fs'),assert=require('node:assert/strict');
const planck=require('./package/dist/planck.js');
const {physics,presets}=new Function('planck',fs.readFileSync('physics.js','utf8')+';return {physics,presets}')(planck);
const data=[];
for(const [index,design] of presets().entries()){
  const log=[];
  const sim=physics(design,(x,y,v,news,a,b)=>{
    if(!news.length)return;
    log.push({tick:sim.tick,pair:[a?.p.id??0,b?.p.id??0],speed:Math.round(v),newParts:news});
  });
  let maxPulley=0,maxRopeError=0,maxLinkError=0,minUpSpeed=0,maxAngle=0;
  const springs=new Set();
  for(let i=0;i<120*14;i++){
    sim.advance();
    for(const it of sim.list){
      const pos=it.body.getPosition();
      assert(Number.isFinite(pos.x+pos.y+it.body.getAngle()));
      if(it.second){
        const p=it.p,q=it.second.getPosition();
        const move=loc=>-(loc.x*40-p.x)*Math.sin(p.a)+(loc.y*40-p.y)*Math.cos(p.a)-p.h;
        maxPulley=Math.max(maxPulley,Math.abs(move(pos)));
        maxRopeError=Math.max(maxRopeError,Math.abs(move(pos)+move(q)));
      }
      if(it.slide&&it.last>0)springs.add(it.p.id);
      if(it.p.type==='lever'||it.p.type==='wheel')maxAngle=Math.max(maxAngle,Math.abs(it.body.getAngle()-it.p.a));
      if(it.p.type==='ball')minUpSpeed=Math.min(minUpSpeed,it.body.getLinearVelocity().y*40);
    }
    for(const [x,y] of design.links){
      const a=sim.byId.get(x),b=sim.byId.get(y);
      const length=(m,n)=>Math.hypot(m.x-n.x,m.y-n.y);
      const drift=Math.abs(length(a.p,b.p)-40*length(a.body.getPosition(),b.body.getPosition()));
      maxLinkError=Math.max(maxLinkError,drift);
    }
  }
  const tick=log.find(e=>e.newParts.includes('goal'))?.tick;
  assert(tick>240&&tick<120*12);
  assert.equal(sim.wins.size,1);assert(sim.hits.size>=design.parts.length-1);
  const result={name:design.title,tick,partCount:design.parts.length,triggered:sim.hits.size,contacts:sim.bump,log};
  if(index===0){
    assert.equal(sim.hits.size,28);
    assert.equal(sim.list.filter(it=>it.p.type==='tile'&&Math.abs(it.body.getAngle())>.35).length,14);
    const changed={...design,parts:design.parts.filter(p=>p.id!==3)},test=physics(changed);
    for(let k=0;k<120*14;k++)test.advance();
    result.withoutStartingBall={hits:test.hits.size,wins:test.wins.size};
    assert.equal(test.wins.size,0);assert.equal(test.hits.size,0);
  }
  if(index===1){result.maxLinkError=maxLinkError;assert(maxLinkError<1.5);}
  if(index===2){result.maxPulley=maxPulley;result.maxRopeError=maxRopeError;assert(maxPulley>47);assert(maxRopeError<1);}
  if(index===3){result.springs=springs.size;result.minUpSpeed=minUpSpeed;assert.equal(springs.size,2);assert(minUpSpeed<-300);}
  if(index===4||index===5){result.maxAngle=maxAngle;assert(maxAngle>.4);}
  data.push(result);
  console.log({...result,log:undefined});
}
fs.writeFileSync('physics-results.json',JSON.stringify(data,null,2));
