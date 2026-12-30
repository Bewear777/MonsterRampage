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
function play(w=2,mode=0,who=0){
 const g=new Run(who,1,bridge);g.wave=w;g.endless=mode===2;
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
assert.deepEqual([...seen].sort(),['chest','duel','mirror','nest','relay','spring']);
assert.deepEqual([...loot].sort(),['coin','heart','spark']);

// Timers and per-wave spawn limits, including a stalled 150-second boss.
for(let w of [1,5]){
 const g=play(w);const f=g.field,span=g.grade?150:g.limit;
 for(let i=0;i<span*20;i++){
  g.t+=.05;g.timer-=.05;f.update(g,.05);
  assert(f.items.length<=2);if(w===1)assert(!['duel','relay','mirror'].includes(f.site?.kind))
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
 g.p.hp=g.maxhp-30;item(g,'heart');const recovered=g.maxhp-30+14*g.difficulty.heal;
 assert(abs(g.p.hp-recovered)<1e-8);
 stage(g,'spring');frames(g,18);assert(abs(g.p.hp-recovered)<1e-8);
 frames(g,18);assert(abs(g.p.hp-min(g.maxhp,recovered+Math.ceil(g.maxhp*.18)*g.difficulty.heal))<1e-8);
 const shield=g.p.shield;g.p.hp=g.maxhp;
 item(g,'heart');assert(abs(g.p.shield-(shield+8*g.difficulty.shield))<1e-8);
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
  e.hp=e.max=10000;g.org=[];g.en=[e];g.spawnDelay=100;
  frames(g,510); // Isolate expiry from level choices during a dense wave.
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
// A late event must leave time to complete the second stage.
for(let w of [2,3,4]){
 const g=play(w);
 for(let i=0;i<100;i++){
  const f=g.field=new Encounters();
  g.timer=i%2?11:26;f.addSite(g);
  if(w<4)assert.notEqual(f.site.kind,'mirror');
  if(g.timer===11)assert(!['relay','mirror','duel'].includes(f.site.kind));
  if(f.site.kind==='relay')assert(f.site.t+6<=g.timer);
  if(f.site.kind==='mirror')assert(f.site.t+7<=g.timer)
 }
}

function arena(who=0){
 const g=play(4,0,who);
 g.en=[];g.org=[];g.spawnDelay=50;g.terrain.patches=[];
 g.field.nextItem=g.field.nextSite=Infinity;
 return g
}
for(const kind of ['relay','mirror']){
 // Ignored, expired before contact, then triggered but abandoned. No gold or lingering effect.
 const g=arena(),f=g.field,gold=g.gold;
 const s=stage(g,kind);s.x+=150;s.t=.25;frames(g,14);
 assert.equal(f.site,null);assert.equal(f[kind],null);assert.equal(g.p.shield,0);
 stage(g,kind);frames(g,32);assert(f[kind]);
 const left=f[kind].t;
 g.go('pause');frames(g,60);assert.equal(f[kind].t,left);g.go('play');
 frames(g,360);assert.equal(f[kind],null);assert.equal(g.gold,gold);assert.equal(f.power,0);
 assert(abs(g.p.shield-(kind==='mirror'?8*g.difficulty.shield:0))<1e-8);
 stage(g,kind);frames(g,32);assert(f[kind]);assert(!('field' in g.checkpoint(false)));
 g.start();assert.equal(g.field[kind],null);assert.equal(g.field.flash,null)
}

// Cross a real relay with a movement vector on every hero. No enemies still earns the base reward.
assert.equal(beasts.length,13);assert.equal(mates.length,13);
const helpers=new Set();
for(let who=0;who<beasts.length;who++){
 const g=arena(who),f=g.field;
 const s=stage(g,'relay');s.x+=58;frames(g,4,{x:1,y:0});
 const z=f.relay;assert(z&&z.length>=200);assert.equal(f.site,null);
 const toward=angle(g.p,z);
 for(let i=0;f.relay&&i<150;i++)frames(g,1,{x:cos(toward),y:sin(toward)});
 assert.equal(f.relay,null);assert(f.flash);assert.equal(g.gold,12);assert.equal(f.power,0);
 const shield=g.p.shield;
 stage(g,'mirror');frames(g,19);frames(g,1,{x:1,y:0});frames(g,24);
 assert.equal(f.mirror,null);frames(g,8);
 assert(f.mirror);assert(abs(g.p.shield-(shield+8*g.difficulty.shield))<1e-8);
 for(let i=0;i<10;i++){
  const nest=stage(g,'nest');f.activate(g,nest);
  assert(f.hatch);assert.equal(f.hatch.k,20+f.hatch.id);helpers.add(f.hatch.id)
 }
}
assert.equal(helpers.size,13);

// Only enemies in the corridor count. Two victims grant starfire after the strike.
for(const boosted of [true,false]){
 const g=arena(),f=g.field;
 if(boosted)f.boost(g);
 stage(g,'relay');frames(g,1);
 const z=f.relay;
 const place=(s,d)=>{
  const e=g.spawn(6,false,z.from.x+z.ux*s-z.uy*d,z.from.y+z.uy*s+z.ux*d);
  e.max=e.hp=1000;return e
 };
 const a=place(60,0),b=place(120,40),out=place(100,70);
 const damage=g.damage()*72;f.update(g,.02);
 assert.equal(z.count,2);assert.equal(a.hp,1000);
 g.p.x=z.x;g.p.y=z.y;f.update(g,.02);
 for(const e of [a,b])assert(abs(e.hp-(1000-damage))<.0001);
 assert.equal(out.hp,1000);assert.equal(f.power,8);
 assert.equal(g.gold,boosted?14:12);
 f.update(g,.02);assert.equal(g.gold,boosted?14:12);
 f.update(g,.4);assert.equal(f.flash,null)
}

// The tower converts only live hostile shots in range, caps at eight, and pays once.
for(const boosted of [true,false]){
 const g=arena(),f=g.field;
 stage(g,'mirror');frames(g,32);
 if(boosted)f.boost(g);
 function fire(x,bad=true){g.fire({x:g.p.x+x,y:g.p.y},pi,17,0,{bad})}
 fire(75,false);fire(172);fire(90);g.shots[2].t=0;
 fire(110);fire(135);f.update(g,.02);
 assert.equal(f.mirror.count,2);assert.equal(g.gold,8);
 assert(!g.shots[0].bad&&g.shots[0].k===0&&g.shots[1].bad&&g.shots[2].bad);
 fire(80);f.update(g,.02);assert.equal(g.gold,boosted?14:12);
 for(let i=0;i<8;i++)fire(100);f.update(g,.02);
 assert.equal(f.mirror,null);assert.equal(g.shots.length,14);
 assert.equal(g.shots.filter(q=>q.bad).length,5);
 const ice=g.shots.filter(q=>q.k===8);
 assert.equal(ice.length,8);assert(ice.every(q=>q.seek&&!q.bad&&q.d===28));
 assert.equal(g.gold,boosted?14:12);
 g.shots=[ice[0]];const e=g.spawn(6,false,g.p.x+165,g.p.y);e.max=e.hp=1000;
 frames(g,8);assert(e.slow>0&&e.hp<1000)
}
console.log('PASS',count,'bounded spawn points, 4 biomes, 3 modes, 6 sites, 3 pickups, 13 heroes and companions, relay, reflection, starfire, cache, pauses, challenge, caps, expiry and reset');
`;
const math=Object.create(Math);
let seed=2107;
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
vm.runInNewContext(source+'\n'+tests,{require,console,Math:math});
