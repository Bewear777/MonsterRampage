// Run directly with Node, no browser or npm dependency required.
const { readFileSync }=require('node:fs');
const { join }=require('node:path');
const vm=require('node:vm');
const source=['data.js','game.js','encounters.js','terrain.js'].map(name=>readFileSync(join(__dirname,'..',name),'utf8')).join('\n');
const tests=String.raw`const assert=require("node:assert/strict");
let count=0;
const b={view(){},sound(){},note(){},save(){},discover(){},evolved(){},unlock(){},finish(){},trail:-1};
assert.deepEqual([beasts.length,genes.length,parts.length,roads.length,mates.length,grafts.length,anomalies.length],[13,72,15,9,13,8,6]);
for(let i=0;i<72;i++){
 let g=new Run(i%beasts.length,1,b);g.wave=3+i%17;g.route=i%3;g.phase=i%3+1;
 let pool=ids(72).filter(k=>fam(k)===fam(i)&&k!==i);g.gen=[i,...drawN(pool,5)];g.org=ids(6).map(j=>({id:(i+j)%15,star:2,cd:0}));g.pet=(i+1)%mates.length;g.petLv=2;
 g.start();g.skill();g.dash();
 for(let j=0;j<320;j++){g.update(.04,{x:cos(j/20),y:sin(j/20)});if(g.view!=='play')break;for(let e of [g.p,...g.shots,...g.en,...g.allies,...g.drops]){assert(Number.isFinite(e.x+e.y));count++}}
 assert(Number.isFinite(g.p.hp));assert(g.gen.length<=6);
}
let g=new Run(0,1,b);
g.bag=[{id:0,star:1,cost:0},{id:0,star:1,cost:0},{id:0,star:1,cost:0}];g.buy(0);g.buy(1);g.buy(2);assert.equal(g.org.length,1);assert.equal(g.org[0].star,3);
g.gen=[1,2,3,4,5,6];g.queue=['gene','shop'];g.advance();g.choose(g.opts[0]);assert.equal(g.view,'replace');g.gainGene(g.pending,3);assert.equal(g.view,'shop');assert.equal(g.gen.length,6);
g.start();let e=g.spawn(9,false,680,440);e.hp=1000;g.hit(e,20,1);assert(g.discovery.includes(0));g.hit(e,20,8);g.hit(e,20,7);assert(g.discovery.includes(1));
function perform(g,steps=80){
 for(let i=0;i<steps;i++){
 if(['play','shop','won','lost'].includes(g.view))return;
 if(g.view==='replace'){g.gainGene(g.pending,1);continue}
 assert(g.opts.length>0,g.view);
 if(g.view==='gene'){assert(new Set(g.opts).size===3);assert(g.opts.every(Number.isInteger))}
 g.choose(g.opts[0])
 }throw Error(g.view)
}
const hp=[];
for(let w=5;w<=100;w+=5)for(let add of [0,4]){
 let g=new Run(w%9,1,b);g.wave=w-1;g.endless=true;g.mod=w>20?(w/5)%6:-1;
 g.view='shop';g.next();assert.equal(g.view,'gate');
 let foe=(w/5-1)%4+add;assert(g.opts.includes(foe));g.choose(foe);
 assert.equal(g.wave,w);assert.equal(g.foe,foe);assert.equal(g.boss.id,bossModel(foe));assert(Number.isFinite(g.boss.hp));
 if(!add)hp.push(Math.round(g.boss.hp));
 g.p.base=g.p.hp=100000;
 for(let j=0;j<220;j++){g.update(.04,{x:0,y:0});if(g.view!=='play')break}
 assert(g.boss.step>=2);assert(Number.isFinite(g.p.hp));
 g.queue=[];g.endWave();perform(g);assert.equal(g.view,'shop');assert.equal(g.cleared,w);
 if(w>=20)assert(g.mod>=0&&g.mod<6);
 let saved=JSON.parse(JSON.stringify(g.checkpoint(true)));let h=new Run(3,2,b);Object.assign(h,saved);h.go('shop');h.next();
 assert.equal(h.wave,w+1);assert.equal(h.endless,true);assert.equal(h.mod,g.mod);assert.equal(h.bossId,w/5%4);
}
let k=new Run(8,1,b);k.wave=20;k.start();k.endWave();perform(k);assert.equal(k.view,'won');k.extend();perform(k);assert.equal(k.view,'shop');k.next();assert.equal(k.wave,21);assert(k.mod>=0);
for(let z=0;z<20;z++){let h=new Run(3,1,b);h.beginRush();assert.equal(new Set(h.order).size,8);perform(h);for(let n=0;n<8;n++){assert.equal(h.foe,h.order[n]);h.endWave();perform(h);if(n!==7){assert.equal(h.view,'shop');h.next()}}assert.equal(h.view,'won')}
console.log('PASS',count,'finite positions, 72 genes, crafting, 40 boss matches through wave 100, restore, endless transfer, 20 boss rushes. Boss HP:',hp.join(','));
`;
vm.runInNewContext(source+'\n'+tests,{require,console});
