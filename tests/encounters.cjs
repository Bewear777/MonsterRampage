// node tests/encounters.cjs
const { readFileSync }=require('node:fs');
const { join }=require('node:path');
const vm=require('node:vm');
const source=['data.js','game.js','encounters.js','terrain.js']
 .map(file=>readFileSync(join(__dirname,'..',file),'utf8')).join('\n');
const tests=String.raw`
const assert=require('node:assert/strict');
const bridge={save(){},note(){},view(){},sound(){},finish(){},trail:-1};
const still={x:0,y:0};
function play(w=2,mode=0){
 const g=new Run(0,1,bridge);g.wave=w;g.endless=mode===2;
 if(mode===1){g.rush=true;g.order=[0,4,1,5,2,6,3,7]}
 g.start();g.p.ifr=200;return g
}
function frames(g,n,input=still){for(let i=0;i<n;i++)g.update(.02,input)}
function stage(g,kind){
 const s={x:g.p.x,y:g.p.y,t:13,kind,progress:0,entered:false};
 g.field.site=s;g.field.nextItem=g.field.nextSite=Infinity;
 return s
}
function item(g,kind,t=9){g.field.items.push({x:g.p.x,y:g.p.y,t,kind});frames(g,1)}

// Run the real loop, including pauses and the old even-wave golden fruit.
for(const [w,mode] of [[2,0],[5,1],[37,2]]){
 const g=play(w,mode);frames(g,350);
 assert.equal(g.view,'play');assert(g.field.site);assert.equal(g.field.items.length,1);
 const before=JSON.stringify(g.field);g.go('pause');frames(g,60);
 assert.equal(JSON.stringify(g.field),before);g.go('play');
 if(w===2){
  frames(g,55);assert(g.cache);assert(dist(g.p,g.cache)>160);
  assert(dist(g.cache,g.field.site)>100);assert(dist(g.cache,g.field.items[0])>90);
  const gold=g.gold;g.p.x=g.cache.x;g.p.y=g.cache.y;frames(g,1);
  assert.equal(g.gold,gold+9);assert.equal(g.finds,1);assert.equal(g.cache,null)
 }
}

// Sample all corners and the middle in every biome with a reproducible seed.
const seen=new Set(),loot=new Set();
let count=0;
for(let w of [2,6,11,16])for(let [x,y] of [[X,Y],[X,H-Y],[W-X,Y],[W-X,H-Y],[W/2,H/2]]){
 const g=play(w);Object.assign(g.p,{x,y});
 for(let i=0;i<60;i++){
  const f=g.field=new Encounters();f.addSite(g);f.addItem(g);
  assert(f.site);seen.add(f.site.kind);
  assert(f.items.length);loot.add(f.items[0].kind);
  const fruit=f.fruitPoint(g);
  for(const z of [f.site,...f.items,fruit]){
   assert(z.x>=X&&z.x<=W-X&&z.y>=Y&&z.y<=H-Y);
   assert(dist(g.p,z)>100&&dist(g.p,z)<451);count++
  }
  assert(dist(f.site,f.items[0])>=122);
  assert(dist(f.site,fruit)>=122);assert(dist(f.items[0],fruit)>=96)
 }
}
assert.deepEqual([...seen].sort(),['chest','duel','nest','spring']);
assert.deepEqual([...loot].sort(),['coin','heart','spark']);

// Timers and per-wave spawn limits, including a stalled 150-second boss.
for(let w of [1,5]){
 const g=play(w);const f=g.field,span=g.grade?150:g.limit;
 for(let i=0;i<span*20;i++){
  g.t+=.05;g.timer-=.05;f.update(g,.05);
  assert(f.items.length<=2);if(w===1)assert.notEqual(f.site?.kind,'duel')
 }
 assert.equal(f.siteCount,g.grade?3:2);assert.equal(f.itemCount,g.grade?5:3);
 assert.equal(f.items.length,0);assert.equal(f.site,null)
}
{
 const g=play(),gold=g.gold;
 stage(g,'chest').t=.01;item(g,'coin',.01);
 assert.equal(g.gold,gold);assert.equal(g.field.site,null);assert.equal(g.field.items.length,0);
 stage(g,'chest');frames(g,1);const paid=g.gold;
 assert(paid>=gold+4&&paid<=gold+6);frames(g,2);assert.equal(g.gold,paid);
 item(g,'coin');assert.equal(g.gold,paid+2);
 g.p.hp=g.maxhp-30;item(g,'heart');assert.equal(g.p.hp,g.maxhp-16);
 stage(g,'spring');frames(g,18);assert.equal(g.p.hp,g.maxhp-16);
 frames(g,18);assert.equal(g.p.hp,g.maxhp);const shield=g.p.shield;
 item(g,'heart');assert.equal(g.p.shield,shield+8);
 stage(g,'nest');frames(g,35);const pet=g.field.hatch;
 assert(pet&&g.allies.includes(pet));assert.equal(g.pet,-1);
 frames(g,610);assert(!g.allies.includes(pet));assert.equal(g.field.hatch,null)
}
{
 const g=play(3),base=g.damage();g.field.nextItem=g.field.nextSite=Infinity;
 item(g,'spark');assert.equal(g.damage(),base*1.24);
 frames(g,120);item(g,'spark');assert.equal(g.damage(),base*1.24);
 assert.equal(g.field.power,8);frames(g,401);assert.equal(g.damage(),base);
 item(g,'spark');assert(!('field' in g.checkpoint(false)));
 g.start();assert.equal(g.field.power,0);assert.equal(g.field.items.length,0);
 assert.equal(g.damage(),base)
}

// Challenge requires deliberate movement into range followed by a full stop.
for(const success of [true,false]){
 const g=play(3),s=stage(g,'duel'),gold=g.gold;
 frames(g,60);assert.equal(g.field.hunt,null);
 frames(g,2,{x:1,y:0});frames(g,30);assert(s.progress>0);
 frames(g,1,{x:-1,y:0});assert.equal(s.progress,0);
 frames(g,51);const e=g.field.hunt.target;assert(e.elite&&!e.boss);
 assert.equal(e.id,23+g.bossId);assert(dist(g.p,e)>200);
 assert.equal(g.field.site,null);
 if(success){
  g.hit(e,e.hp*4);frames(g,2);assert.equal(g.gold,gold+10)
 }else{
  e.hp=e.max=10000;frames(g,510); // Isolate expiry even if auto-fire hits it.
  assert(e.hp>0);assert.equal(g.gold,gold)
 }
 assert.equal(g.field.hunt,null);assert(!g.en.includes(e))
}
{
 const g=play(3),s=stage(g,'duel');
 for(let i=0;i<100;i++)g.spawn();
 g.field.activate(g,s);assert.equal(g.field.hunt,null);assert.equal(g.field.site,s);
 assert.equal(g.en.length,99);
 for(let i=0;i<22;i++)g.ally(2,7);
 g.field.activate(g,stage(g,'nest'));assert.equal(g.allies.length,22);assert.equal(g.field.power,8)
}
console.log('PASS',count,'bounded spawn points, 4 biomes, 3 modes, 4 sites, 3 pickups, cache, pauses, challenge, caps, expiry and reset');
`;
const math=Object.create(Math);
let seed=2107;
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
vm.runInNewContext(source+'\n'+tests,{require,console,Math:math});
