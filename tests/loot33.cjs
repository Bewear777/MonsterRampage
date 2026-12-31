// Real boss death -> reward -> save/claim and no second grant on reload.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
let seed=7733;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,Weapons}=Function('Math',src+'\nreturn {Run,Weapons}')(math);
const cp=(g,stage)=>JSON.parse(JSON.stringify(g.checkpoint(stage)));
const idle={x:0,y:0};
function fixture(wave,mode=0,full=false){
 let g,saved;
 const bridge={skillSystem:true,view(){},sound(){},save(stage){saved=cp(g,stage)},note(){},discover(){},evolved(){},record(){},defeat(){},unlock(){},finish(){}};
 g=new Run(5,0,bridge);g.wave=wave;
 if(mode===1){g.rush=true;g.round=wave===20?7:2;g.order=[0,4,1,5,2,6,3,7]}else if(mode===2)g.endless=true;
 if(full)g.weapons=[{id:0,star:1,cd:0},{id:1,star:2,cd:0},{id:2,star:3,cd:0}];
 g.start();g.en=[g.boss];g.spawnDelay=100;g.t=20;g.p.ifr=9;
 return {g,bridge,get saved(){return saved}}
}
for(const [wave,mode,full] of [[5,0,false],[10,0,true],[20,0,true],[10,1,false],[20,1,true],[25,2,true]]){
 const f=fixture(wave,mode,full),g=f.g;
 assert(g.boss.hp>0&&!g.weaponLoot);
 g.update(.02,idle);assert(!g.weaponLoot&&g.view==='play');
 g.boss.hp=1;g.boss.guard=0;
 g.hit(g.boss,200,7);assert(g.boss.hp<=0);
 g.update(.02,idle);assert.equal(g.view,'weaponLoot');assert.equal(f.saved.stage,'loot');
 const saved=f.saved,loot=structuredClone(g.weaponLoot),gold=g.gold;
 assert(!g.weapons.some(o=>o.id===loot.id));assert(loot.star>=1&&loot.star<=4);
 assert.deepEqual(Weapons.drop(g),loot);
 const h=new Run(5,0,f.bridge);h.restore(saved);h.go('weaponLoot');
 assert.deepEqual(h.weaponLoot,loot);assert.deepEqual(h.queue,saved.queue);
 if(full){
  assert(!Weapons.claim(g));assert.equal(g.gold,gold);
  const sell=Weapons.value(g,1);assert(Weapons.claim(g,1));
  assert.equal(g.gold,gold+sell);assert.equal(g.weapons[1].id,loot.id);assert.equal(g.weapons[1].star,loot.star)
 }else{
  assert(Weapons.claim(g));assert.equal(g.gold,gold);assert.equal(g.weapons.length,2)
 }
 assert.equal(g.weaponLoot,null);assert(!Weapons.claim(g));assert.equal(f.saved.stage,'rewards');
 const restored=new Run(5,0,f.bridge);restored.restore(f.saved);assert.equal(restored.weaponLoot,null);
 assert.deepEqual(restored.weapons.map(o=>[o.id,o.star]),g.weapons.map(o=>[o.id,o.star]));
 assert.equal(restored.gold,g.gold);
 assert(!restored.queue.includes('weaponLoot'));
}
const f=fixture(5),g=f.g;g.boss.hp=1;g.hit(g.boss,200,7);g.update(.02,idle);
const n=g.weapons.length,price=Weapons.quality(g.weaponLoot).value,gold=g.gold;
assert(Weapons.claim(g,-1,true));assert.equal(g.gold,gold+price);assert.equal(g.weapons.length,n);
assert(!Weapons.claim(g,-1,true));assert.equal(g.gold,gold+price);
for(const wave of [5,10,15,20]){
 const f=fixture(wave),g=f.g,hist=[0,0,0,0],seen=new Set();
 for(let i=0;i<3000;i++){g.weaponLoot=null;const o=Weapons.drop(g);hist[o.star-1]++;seen.add(o.id)}
 assert.equal(seen.size,17);assert(hist.every(n=>n>0));if(wave===5)assert(hist[3]<300);if(wave===20)assert(hist[3]>650);
 console.log('wave',wave,'quality histogram',hist)
}
console.log('PASS real boss death, classic/rush/endless including final boss, single immutable reward, full replacement/sale, exact saved pending and claimed stages, quality distributions')
