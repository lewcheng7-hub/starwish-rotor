const fs=require('fs'),vm=require('vm'),T=require('../vendor/three.min.js'),assert=require('assert/strict');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const w=vm.runInNewContext(read('terrain')+';buildHighland')(T,new T.Scene());
const D=vm.runInNewContext(read('siege')+';PassDefense');
let seed=223;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const g=new D.Match(w,['a','h1','h3'].map(id=>({id})),rng);
for(let i=0;i<15;i++){
 const a=g.altars.find(a=>a.open===i+1);
 if(a){
  g.order([g.heroes[0]],a);for(let j=0;j<165;j++)g.step();
  assert.equal(a.time,40);g.order([g.heroes[0]],{x:0,z:4});for(let j=0;j<115;j++)g.step()
 }
 assert(g.start());assert.equal(g.mobs.length,D.waves[i]);assert(!g.start());
 for(let n=0;g.phase==='fight'&&n<3000;n++){
  if(g.mobs.length>10||g.boss)g.ultimate();g.step();assert(g.energy>=0&&g.energy<=100);g.effects.length=0
 }
 console.log(i+1,g.phase,Math.round(g.elapsed/20*10)/10,g.peak,g.kills,g.mobs.length,g.heroes.map(h=>h.hp));
 assert.equal(g.phase,i===14?'win':'prep');
 if(i<3){g.draw(0);assert.equal(g.offer.opts[0].k,i);g.take(0)}
 g.salvage();
 for(let k of [1,0,2])g.refine(k,'upgrade')
}
assert.equal(g.kills,1+D.waves.reduce((a,b)=>a+b));
console.log('OK',g.time)
const check=new D.Match(w,['h4','h2','h13'].map(id=>({id,count:6,xp:4900})),rng);
assert(check.heroes.every(h=>h.rank===6&&h.lv===50));
check.wave=14;assert(!check.start());
for(const i of [0,5,9])check.set(i,{k:0,r:1});
check.refine(0,'fuse');assert.equal(check.slotList[0].r,2);
assert(!check.slotList[5]&&!check.slotList[9]);
check.swap(0,6);check.refine(6,'sell');assert.equal(check.essence,9);
check.set(8,{k:4,r:1});check.refine(8,'upgrade');
assert.equal(check.slotList[8].r,2);assert.equal(check.essence,0);
check.altars.forEach(a=>a.time=40);assert(check.start());
check.energy=100;assert(check.ultimate());assert.equal(check.energy,0);assert(!check.ultimate());
const loss=new D.Match(w,['h12','h2','h3'].map(id=>({id})),rng);
loss.start();loss.heroes.forEach(h=>h.hp=0);loss.step();assert.equal(loss.phase,'loss');
console.log('Gate, leveling, duplicate rank, gear, energy, defeat OK')
