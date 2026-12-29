// Deterministic mechanics and endurance tests. Run with node tests/expedition.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['data','game','encounters','terrain'].map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n');
const math=Object.create(Math);
let seed=21;math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,W,H,X,Y,dist,endurance}=Function('Math',src+'\nreturn {Run,W,H,X,Y,dist,endurance}')(math);
const bridge={view(){},sound(){},note(){},save(){},discover(){},evolved(){},unlock(){},finish(){},trail:-1};
const idle={x:0,y:0};
function game(w=1){
 const g=new Run(5,1,bridge);g.wave=w;g.endless=w>20;g.start();g.en=[];g.spawnDelay=20;
 return g
}
assert.deepEqual([W,H],[2840,1768]);
let checks=0;
for(let w of [1,6,11,16]){
 let g=game(w);
 for(let x of [X,W/2,W-X])for(let y of [Y,H/2,H-Y]){
  Object.assign(g.p,{x,y});
  for(let i=0;i<128;i++){
   const z=g.spawnPoint(),d=dist(g.p,z);
   assert(z.x>=X&&z.x<=W-X&&z.y>=Y&&z.y<=H-Y);
   assert(d>=325.99&&d<=600.01);checks++
  }
 }
 for(let water of [true,false]){
  let z=g.terrain.patches.find(a=>a.water===water);
  g.en=[];
  let e=g.spawn(5,false,z.x,z.y),outer=g.spawn(5,false,z.x+z.r+10,z.y);
  e.hp=e.max=outer.hp=outer.max=1000;
  g.hit(e,1,water?0:7);assert.equal(z.time,0);
  g.hit(e,1,water?7:0);assert.equal(z.time,water?2:3);
  const base=e.hp,health=g.p.hp;
  for(let j=0;j<170;j++)g.terrain.update(g,.02);
  assert(e.hp<base);assert.equal(outer.hp,1000);assert.equal(g.p.hp,health);
  assert.equal(z.time,0);assert.equal(g.terrain.trigger(g,e,water),false);
  for(let j=0;j<250;j++)g.terrain.update(g,.02);
  assert(g.terrain.trigger(g,e,water))
 }
}
{
 const g=game();g.p.x=X;g.p.y=Y;
 let e=g.spawn(5,false,W-X,H-Y),elite=g.spawn(6,true,W-X,H-Y-80);
 let hp=e.hp,prior=dist(g.p,elite);
 for(let j=0;j<100;j++)g.update(.02,{x:-1,y:-1});
 assert.equal(g.p.x,X);assert.equal(g.p.y,Y);
 assert(dist(g.p,e)<760&&dist(g.p,e)>500);assert.equal(hp,e.hp);
 assert(dist(g.p,elite)>1600&&dist(g.p,elite)<prior-350);
 g.beam(g.p,Math.PI/4,40,27,1.24);assert(g.traps.at(-1).len>=2*Math.hypot(W,H))
}
{
 let g=game(),x=g.p.x,y=g.p.y;
 const targets=Array.from({length:5},(_,j)=>g.spawn(6,false,x+140*j,y));
 for(const e of targets)e.hp=e.max=1500;
 g.hit(targets[0],2,8);g.hit(targets[0],2,7);
 assert(targets.slice(1,4).every(e=>e.freeze>0&&e.hp<1500));
 assert.equal(targets[4].hp,1500);assert(g.discovery.includes(1));
 g.hit(targets[0],1,1);g.hit(targets[0],1,0);
 assert(g.circles.some(z=>z.k===1));assert(g.discovery.includes(0));
 g.en=[];g.p.ifr=0;g.hurt(9);assert(g.p.hit>0);
 g.dash();g.spawn(5,false,x+15,y);g.update(.02,idle);assert(g.evading>0&&g.dodged);
 g.skill();assert(g.cast>0);
 g.view='evolve';g.opts=[0,1,2];g.choose(0);assert(g.emerge>0&&g.phase===1);
 g.spawn(6,false,x+160,y);g.org[0].cd=0;g.update(.02,idle);assert(g.swing>0)
}
// Each organ must drive its own slot, including persistent summons.
for(let k=0;k<15;k++){
 const g=game();g.org=[0,1].map(()=>({id:k,star:4,cd:0}));g.start();g.en=[];
 const target=g.spawn(6,false,g.p.x+65,g.p.y);
 target.hp=target.max=1e6;
 for(let i=0;i<10;i++)g.update(.02,idle);
 assert(g.pulses[0]>0&&g.pulses[1]>0&&g.swing>0,'inactive slots '+k)
}
for(const boss of [true,false]){
 assert.equal(endurance(0,boss),1);
 for(let i=1;i<1000;i++)assert(endurance(i,boss)>endurance(i-1,boss));
 assert(endurance(80,boss)<1+.064*80+.0011*80*80)
}
for(let wave of [25,40,60,80,100]){
 const g=game(wave);g.p.hp=g.p.base=5000;g.en=[g.boss];
 g.p.x=X;g.p.y=Y;let d=dist(g.p,g.boss);
 for(let i=0;i<100;i++)g.update(.02,idle);
 assert(dist(g.p,g.boss)<d-410&&dist(g.p,g.boss)>d-700);
 assert.equal(g.boss.hp,g.boss.max)
}
console.log('PASS',checks,'spawns, 4 biomes, terrain, cooldowns, chain and mist, boundaries, animations, long-range pursuit, heat 1–999.');
