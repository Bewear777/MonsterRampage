// Run from the repository with node tests/weapons.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../three.min.js');
const source=['models','data','skills','weapons','game','encounters','terrain'].map(file=>fs.readFileSync(path.resolve(__dirname,'..',file+'.js'),'utf8')).join('\n');
const document={createElement(){
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:img=>ctx.rgba=img.data};
 return {getContext:()=>ctx}
}};
const {Run,Skills,Weapons,Models}=Function('THREE','document','module',source+'\nreturn {Run,Skills,Weapons,Models}')(THREE,document);
const bridge={skillSystem:true,save(){},view(){},sound(){},note(){},discover(){},evolved(){},autoSkill:false,trail:-1,finish(){},record(){}};
const run=(who=2)=>new Run(who,1,bridge);
const item=(id,star=1)=>({id,star,cd:0});
const saved=g=>JSON.parse(JSON.stringify(g.checkpoint(true)));
function arena(){
 const g=run();
 g.start();g.org=[];g.en=[];g.spawnDelay=100;
 const target=g.spawn(5,false,g.p.x+89,g.p.y);
 target.hp=target.max=5000;target.speed=0;
 return [g,target]
}
// Only weapon slots are changed. Measure damage through real simulation,
// including delayed collisions, at each level of every weapon.
assert.equal(Weapons.book.length,9);assert.equal(Weapons.sets.length,3);
for(const w of Weapons.book){
 let last=0;
 for(let star=1;star<=4;star++){
  const [g,target]=arena();
  g.weapons=[item(w.id,star)];
  const shields=g.p.shield;
  g.view='pause';Weapons.update(g,.1);
  assert.equal(g.weapons[0].cd,0);assert.equal(g.shots.length,0);
  g.view='play';target.x+=920;Weapons.update(g,.1);
  assert.equal(g.weapons[0].cd,0);target.x-=920;
  for(let frame=0;frame<46;frame++)g.update(.02,{x:0,y:0});
  const actual=5000-target.hp;
  assert(actual>last,[w.name,star,actual,last]);
  assert(g.weapons[0].cd>0);assert(g.pulses[4]>0);
  assert.equal(g.org.length,0);assert.equal(g.p.shield,shields);last=actual
 }
}
// Counter is shared only by the equipped members of a set. Exercise its
// fourth shot at all three thresholds, including the extra third-piece action.
for(let set=0;set<3;set++)for(let n=1;n<=3;n++){
 const [g,e]=arena();
 g.weapons=Array.from({length:n},(_,i)=>item(3*set+i));
 const missiles=[];
 for(let i=0;i<5;i++){g.fire(e,0,5,9,{bad:true});missiles.push(g.shots.at(-1))}
 for(let i=0;i<4;i++){
  g.weapons.forEach((w,k)=>w.cd=k===i%n?0:3);Weapons.update(g,.02);
  if(i<3)assert.equal(g.weaponBeats[set],n>=2?i+1:0)
 }
 assert.equal(g.weaponBeats[set],0);
 assert.equal(g.texts.filter(q=>q.s===Weapons.sets[set].name).length,n>1?1:0);
 if(set===0)assert.equal(g.circles.filter(q=>q.k===12).length,[0,0,1,3][n]);
 if(set===1){
  assert.equal(missiles.filter(q=>q.t===0).length,n===3?3:0);
  assert.equal(!!e.freeze,n===3);assert.equal(n>=2&&e.slow>0,n>=2)
 }
 if(set===2){
  assert.equal(g.shots.filter(q=>q.sting).length,n>1?2:0);
  assert.equal(g.circles.filter(q=>q.k===14).length,n===3?1:0)
 }
 Weapons.reset(g);assert.deepEqual(g.weaponBeats,[0,0,0]);
 assert(g.weapons.every(o=>o.cd>0))
}
{
 const [g]=arena();g.gen=[42,44,47];
 g.weapons=[item(2),item(8)];Weapons.update(g,.01);
 assert.equal(g.shots.length,4);
 assert.deepEqual(g.shots.map(q=>[q.pierce,q.bounce]),[[3,2],[3,2],[1,4],[1,4]])
}
// Real purchases, discounts, level caps, exclusions, empty save and old data.
for(let who=0;who<13;who++){
 const g=run(who),prior=structuredClone(g.org);
 assert.equal(g.weapons.length,1);
 g.gold=200;g.gen=[53];g.rollShop();
 assert.equal(Weapons.buy(g,0),false);
 g.go('shop');g.gold=0;
 assert(!Weapons.buy(g,0)&&!Weapons.upgrade(g,0));g.gold=200;
 const set=Weapons.book[g.weapons[0].id].set;
 for(let i=1;i<=2;i++){
  g.rollShop();
  assert.equal(new Set(g.armory.map(o=>o.id)).size,3);
  assert(g.armory.every(o=>o.cost===8&&!g.weapons.some(w=>o.id===w.id)));
  assert(Weapons.buy(g,0));assert(!Weapons.buy(g,0));
  assert.equal(Weapons.count(g,set),i+1)
 }
 assert(!Weapons.buy(g,1));assert.equal(g.gold,184);
 for(const cost of [7,11,16]){
  assert.equal(Weapons.price(g,2),cost);assert(Weapons.upgrade(g,2))
 }
 assert(!Weapons.upgrade(g,2));assert.equal(Weapons.price(g,2),0);
 assert.equal(g.gold,150);assert.deepEqual(g.org,prior);
 const cp=saved(g),other=run(who);other.restore(cp);
 assert.deepEqual(other.weapons.map(o=>[o.id,o.star]),g.weapons.map(o=>[o.id,o.star]));
 assert.deepEqual(other.armory,g.armory);assert.equal(other.gold,g.gold);
 assert.equal(Weapons.value(g,2),24);assert(Weapons.sell(g,2));
 assert.equal(g.gold,174);assert.equal(Weapons.count(g,set),2);
 assert(Weapons.sell(g,1));assert(Weapons.sell(g,0));assert(!Weapons.sell(g,0));
 other.restore(saved(g));assert.deepEqual(other.weapons,[]);
 delete cp.weapons;delete cp.armory;cp.skillSchema=1;
 other.restore(cp);assert.equal(other.weapons.length,1);assert.equal(other.armory.length,3);
 delete cp.skillSchema;cp.org=[item(2,1),item(8,4),item(7,3),item(6,2),item(5,1)];
 other.restore(cp);assert.deepEqual(other.weapons.map(o=>[o.id,o.star]),[[3,4],[7,3],[1,2]]);
 assert.equal(other.armory.length,3)
}
console.log('PASS 9 weapons × 4 levels of live damage, 3 sets × 1/2/3 pieces, shop, 13 starters, 2.x/3.0 migration and 3.1 restore.');
const ctx={drawImage:c=>ctx.pixels=new Uint32Array(c.getContext().rgba.buffer),clearRect(){}};
const canvas={width:360,height:300,getContext:()=>ctx};
function preview(g){Models.preview(canvas,g);return ctx.pixels}
function changed(a,b,x=180,y=150,r=149){
 let n=0;
 for(let i=x-r;i<=x+r;i++)for(let j=y-r;j<=y+r;j++)n+=a[360*j+i]!==b[360*j+i];
 return n
}
let minimum=Infinity,samples=0;
for(let who=0;who<13;who++)for(let route=-1;route<3;route++){
 const g=run(who);g.route=route;g.phase=route<0?0:3;g.grafts=[1,4,7,11];
 g.gen=[0,1,2,3,4,5];g.org=[0,1,2,3].map(i=>Skills.create(who*10+i,4));
 g.weapons=[];const empty=preview(g);
 g.weapons=[0,1,2].map(i=>item((who+route+i+1)%9,4));
 const full=preview(g);
 for(const [x,y] of [[55,95],[305,95],[323,226]]){
  const n=changed(full,empty,x,y,26);assert(n>300,[who,route,x,y,n]);
  samples++;minimum=Math.min(n,minimum)
 }
 const sig=Models.signature(g);
 g.weapons[0].cd=888;assert.equal(Models.signature(g),sig);
 g.org=[];const noSkills=preview(g);
 for(const [x,y] of [[81,169],[279,169],[103,238],[257,238]]){
  assert(changed(full,noSkills,x,y,22)>260,'Hidden skill '+[who,route,x,y])
 }
}
const g=run();let images=[];
for(const {id} of Weapons.book){
 g.weapons=[item(id)];let last=preview(g);
 for(const b of images)assert(changed(b,last,55,95,28)>270,'similar weapons '+id);
 images.push(last);
 for(let star=2;star<=4;star++){
  g.weapons[0].star=star;const image=preview(g);
  assert(changed(image,last,55,95,28)>120,'no upgrade visual '+[id,star]);last=image
 }
}
for(let k=72;k<=81;k++){
 const last=preview(g);g.mutations[k]=2;
 assert(changed(last,preview(g))>0,'hidden mutation '+k)
}
console.log('PASS',samples,'visible weapon mounts across 13 heroes and 39 evolved forms, minimum',minimum,'changed portrait pixels, plus all skill slots, 9 weapon designs, upgrades and mutation jewelry.');
