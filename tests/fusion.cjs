// The 3.1 fusion catalogue is a set of independent attacks, not wrappers
// around ordinary casts. Trap entry to the ordinary executor in this test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const guarded=source.replace(/function execute\(g,d,lv,powerScale=1\)\{/,'$& throw Error("ordinary executor invoked");');
assert.notEqual(guarded,source);
const {Run,Skills}=Function(guarded+'\nreturn {Run,Skills}')();
const bridge={skillSystem:true,save(){},view(){},sound(){},note(){},discover(){},evolved(){},trail:-1,finish(){},record(){}};
function stage(who=0,route=0){
 const g=new Run(who,1,bridge);
 g.route=route;g.phase=1;g.start();
 // Isolate a skill. Keep the real damage, cooldowns, projectiles, AI and FX.
 g.weapons=[];g.en=[];g.spawnDelay=10;g.p.ifr=10;
 const e=g.spawn(5,false,g.p.x+96,g.p.y);
 e.hp=e.max=10000;e.speed=0;
 return g
}
const step=(g,ticks=1)=>{for(let j=0;j<ticks;j++)g.update(.02,{x:0,y:0})};
const loaded=(g,...keys)=>{
 g.org=keys.map(k=>Skills.create(k,4));
 assert(Skills.fuse(g,1,0));return g.org[0]
};
assert.equal(Skills.recipes.length,15);
assert.equal(new Set(Skills.recipes.map(r=>r.name)).size,15);
assert(Skills.book.every(d=>d.school&&d.school.length===1));
let casts=0;
const signatures=new Set(),examples=new Map(),pairs=new Set();
for(let who=0;who<13;who++)for(let route=0;route<3;route++){
 const pool=Skills.eligible({who,route}).map(d=>d.key);
 for(const x of pool)for(const y of pool)if(x<y){
  const g=stage(who,route),other=pool.find(k=>k!==x&&k!==y);
  const o=loaded(g,x,y,other),e=g.en[0],f=Skills.fusionProfile([x,y]);
  assert.equal(f,Skills.fusionProfile([y,x]));
  assert.equal(Skills.name(o),f.name);assert.equal(Skills.describe(o),f.desc);
  assert(![x,y].some(k=>f.name.includes(Skills.get(k).name)));
  assert.equal(o.id,f.visual);assert.deepEqual(Skills.ready(g),[1]);
  assert(Skills.available(g).some(d=>d.key===x));assert(Skills.available(g).some(d=>d.key===y));
  assert(!Skills.fuse(g,0,1));assert(!Skills.fuse(g,1,0));
  assert(!Skills.learn(g,{slot:0,skill:o.skill}));
  g.org.pop();g.timer=30;Skills.updateLab(g,.1);assert(!g.lab);
  const log=[];
  const fx=g.fxAt.bind(g);
  g.fxAt=(v,c,r,t,k='ring',to)=>{
   if(c===f.color)log.push([Math.round(g.t*100),k,r,Math.round(v.x),Math.round(v.y),to&&Math.round(to.x)]);
   fx(v,c,r,t,k,to)
  };
  step(g);assert.equal(o.cd,f.cd);
  step(g,48);assert(e.hp<e.max&&e.hp>0&&e.hp===e.hp,f.name);
  assert(o.cd>0);assert(log.length>0,f.name);
  assert(g.shots.every(q=>q.d>0));assert(g.fx.length<=220);
  if(!examples.has(f.style)){
   examples.set(f.style,{pair:[x,y],name:f.name,damage:Math.round(e.max-e.hp),fx:log.length});
   signatures.add(JSON.stringify(log))
  }
  casts++;pairs.add(x+':'+y)
 }
}
assert.equal(casts,585);assert.equal(pairs.size,429);
assert.equal(examples.size,15);assert.equal(signatures.size,15);
console.table([...examples.values()]);
// The original 3.0 four-to-six-input chains release their later ingredients.
// The oldest pair remains an independent result; its ingredients can be relearned.
for(let n=2;n<=6;n++){
 const g=stage(5),cp=JSON.parse(JSON.stringify(g.checkpoint(true)));
 cp.skillSchema=1;delete cp.weapons;delete cp.armory;
 cp.org=[{skill:51,id:8,star:4,combo:[51,50,53,52,54,55].slice(0,n)}];
 g.restore(cp);
 assert.equal(Skills.name(g.org[0]),'北辰霜印');assert.deepEqual(g.org[0].combo,[50,51]);
 assert.deepEqual(Skills.available(g).map(d=>d.key),[50,51,52,53,54,55]);
 assert(Skills.learn(g,{skill:53}));g.org[1].star=4;
 g.go('research');g.labPicks=[0,1];
 const before=JSON.stringify(g.org);assert(!Skills.completeLab(g));
 assert.equal(JSON.stringify(g.org),before);assert(!g.labUsed);
 g.restore(JSON.parse(JSON.stringify(g.checkpoint(true))));
 assert.deepEqual(Skills.ready(g),[1]);assert(!Skills.fuse(g,0,1));
 g.start();g.weapons=[];g.en=[];g.org[1].cd=9;
 const e=g.spawn(5,false,g.p.x+65,g.p.y);
 e.hp=e.max=1000;step(g,9);assert(e.freeze>0&&e.hp<e.max);
 step(g,8);assert(e.frost>0);assert(g.discovery.includes(1))
}
{
 const g=stage();
 for(const keys of [[0,0],[0,6],[0,10]]){
  g.org=keys.map(k=>Skills.create(k,4));assert(!Skills.fuse(g,0,1))
 }
 g.org=[Skills.create(0,3),Skills.create(1,4)];
 for(const pair of [[0,1],[1,1],[1,3],[-1,0]])assert(!Skills.fuse(g,...pair));
 const o=loaded(g,2,3);g.en=[];step(g,6);assert(o.cd<=0);assert.equal(g.fx.length,0);
 const e=g.spawn(5,false,g.p.x+86,g.p.y);e.hp=e.max=10000;
 step(g);const hp=e.hp,t=g.t,cd=o.cd;g.go('pause');step(g,25);
 assert.deepEqual([e.hp,g.t,o.cd],[hp,t,cd]);g.go('play');step(g,9);assert(e.hp<hp);
 // Start a new wave before the third cut can occur.
 g.start();g.weapons=[];g.en=[];g.spawnDelay=9;o.cd=8;
 const next=g.spawn(5,false,g.p.x+85,g.p.y);
 step(g,32);assert.equal(next.hp,next.max)
}
{
 // Two same-recipe slots must not overwrite each other's follow-up strikes.
 const g=stage(5),e=g.en[0];loaded(g,50,53,54,55);
 assert(Skills.fuse(g,1,2));assert.equal(Skills.name(g.org[0]),Skills.name(g.org[1]));
 step(g,44);assert.equal(g.hits,12);assert(e.hp<e.max-12*34);
 assert(!Skills.fuse(g,0,1))
}
console.log('PASS',casts,'route/pair cases,',pairs.size,'distinct pairs, 15 independent attacks, no base casts, terminal results, 3.0 migration, pause and wave reset');
