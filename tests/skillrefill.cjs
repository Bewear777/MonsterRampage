const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {Run,Skills}=Function(src+'\nreturn {Run,Skills}')();
const bridge={skillSystem:true,save(){},view(){},sound(){},note(){},discover(){},evolved(){},autoSkill:false,trail:-1,finish(){},record(){}};
let n=0;
for(let who=0;who<13;who++)for(let route=0;route<3;route++){
 const g=new Run(who,1,bridge);g.route=route;g.phase=3;g.start();
 const pool=Skills.eligible(g).map(d=>d.key);g.org=pool.slice(0,4).map(k=>Skills.create(k,4));
 assert(Skills.fuse(g,0,1));
 assert(Skills.learn(g,{skill:pool[4]}));
 assert(Skills.fuse(g,1,2));
 assert(Skills.learn(g,{skill:pool[5]}));
 // Existing level-one base skills still require their own three upgrades.
 for(let i=2;i<4;i++)for(let j=0;j<3;j++)assert(Skills.learn(g,{slot:i,skill:g.org[i].skill}));
 assert(Skills.fuse(g,2,3));assert.equal(g.org.length,3);assert(g.org.every(o=>o.combo));
 const initial=g.org.map(o=>o.combo.slice());
 assert.equal(Skills.available(g).length,6);
 for(let j=0;j<30;j++){
  g.draftSource='grow';g.draft();assert.equal(g.learnCards.length,4);
  assert(g.learnCards.some(c=>c.skill!==undefined&&c.slot===undefined));assert(g.learnCards.some(c=>c.gene!==undefined));
 }
 const cp=JSON.parse(JSON.stringify(g.checkpoint(true)));cp.bag=[{id:15,star:1,cost:6,sold:true}];cp.gold=100;
 const h=new Run(who,1,bridge);h.restore(cp);
 assert.deepEqual(h.org.map(o=>o.combo),initial);assert.equal(h.bag.length,4);assert(h.bag.at(-1).sold);
 assert.equal(h.gold,100);h.go('shop');
 const j=h.bag.findIndex(c=>c.skill!==undefined);
 const key=h.bag[j].skill,price=h.bag[j].cost;h.buy(j);
 assert.equal(h.org.length,4);assert.deepEqual(h.org.slice(0,3).map(o=>o.combo),initial);
 assert.equal(h.org[3].skill,key);assert.equal(h.org[3].star,1);assert.equal(h.gold,100-price);
 const cp2=JSON.parse(JSON.stringify(h.checkpoint(true)));const k=new Run(who,1,bridge);k.restore(cp2);
 assert.deepEqual(k.org,h.org);assert.deepEqual(k.bag,h.bag);
 assert.equal(k.org.filter(o=>o.combo).length,3);assert(!Skills.available(k).some(d=>d.key===key));
 assert(!Skills.learn(k,{skill:key},3));assert(!Skills.fuse(k,0,3));
 for(let i=0;i<3;i++)assert(Skills.learn(k,{slot:3,skill:key}));assert.equal(k.org[3].star,4);
 assert(!Skills.fuse(k,1,3));
 // An already-owned exact pair can't occupy a second slot, but a different
 // pair reusing an ingredient is still legal and survives loading.
 k.org=[g.org[0],Skills.create(pool[0],4),Skills.create(pool[1],4)];assert(!Skills.canFuse(k,1,2));
 assert(!Skills.fuse(k,1,2));k.org[2]=Skills.create(pool[2],4);
 assert(Skills.fuse(k,1,2));assert.equal(k.org.length,2);
 const cp3=JSON.parse(JSON.stringify(k.checkpoint(false)));k.restore(cp3);assert.equal(k.org.length,2);
 assert.deepEqual(k.org.map(o=>o.combo),[initial[0],[pool[0],pool[2]]]);n++;
}
console.log('PASS',n,'character/route configurations: 3 terminal fusions, four-choice refill, old shop recovery, purchase, save+reload, fourth skill upgrades, no repeated pair');
