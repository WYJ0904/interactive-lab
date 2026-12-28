// Pure catalog invariants, independent of the frame renderer or storage.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=fs.readFileSync(__dirname+'/game.js','utf8');
const sandbox={canvas:{getContext(){return null;}}};
const code=file.replace('let seed=home, catalog=build(seed)', 'return build; let seed=home, catalog=build(seed)');
const build=vm.runInNewContext(code+';createCosmic(canvas,390,844,1)',sandbox);
const report={seeds:0,galaxies:0,stars:0,planets:0,moons:0,rings:0,minimum:Infinity,maximum:0,types:{}};
for(let i=0;i<128;i++){
  const seed=String([728416,0,1,999999,828415][i]??((i*7973)%1000000)).padStart(6,'0');
  const catalog=build(seed);
  assert.deepEqual(catalog,build(seed));
  const names=new Set(),ids=new Set();
  assert.equal(catalog.galaxies.length,6);
  report.seeds++;
  report.minimum=Math.min(report.minimum,catalog.total);
  report.maximum=Math.max(report.maximum,catalog.total);
  catalog.galaxies.forEach((g,gi)=>{
    report.galaxies++;
    assert.ok(g.stars.length>=4&&g.stars.length<=6);
    g.stars.forEach((s,si)=>{
      report.stars++;
      assert.ok(s.planets.length>=4&&s.planets.length<=6);
      s.planets.forEach((p,pi)=>{
        report.planets++;
        report.moons+=p.moons.length;
        report.rings+=Number(p.ring);
        report.types[p.type]=(report.types[p.type]||0)+1;
        assert.equal(p.id,gi*100+si*10+pi);
        assert.ok(p.name&&p.air&&p.desc&&p.type);
        assert.ok(p.temp>-273.15&&p.radius>0);
        assert.ok(p.moons.length<=3);
        ids.add(p.id);names.add(p.name);
      });
    });
  });
  assert.equal(names.size,catalog.total);
  assert.equal(ids.size,catalog.total);
}
assert.equal(Object.keys(report.types).length,7);
console.log(report);
fs.mkdirSync(__dirname+'/qa',{recursive:true});
fs.writeFileSync(__dirname+'/qa/catalog.json',JSON.stringify(report,null,2));
