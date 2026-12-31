const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {Run,Skills,beasts,dist}=Function(src+'\nreturn {Run,Skills,beasts,dist}')();
const bridge={skillSystem:true,save(){},view(){},sound(){},note(){},discover(){},evolved(){},autoSkill:false,trail:-1,finish(){},record(){}};
function newRun(w=0,d=1){let g=new Run(w,d,bridge);g.start();return g}
assert.equal(Skills.book.length,130);assert.equal(new Set(Skills.book.map(s=>s.name)).size,130);
let casts=0,pairs=0;
for(let who=0;who<13;who++){
 const g=newRun(who);assert.equal(g.org.length,2);
 assert.equal(Skills.eligible(g).length,4);
 for(let route=0;route<3;route++){
  g.route=route;g.phase=1;
  let pool=Skills.eligible(g);assert.equal(pool.length,6);assert.equal(pool.filter(s=>s.branch===route).length,2);
  assert(!pool.some(s=>s.branch>=0&&s.branch!==route));
  for(let d of pool){
   g.org=[Skills.create(d.key,4)];g.en=[];g.allies=[];g.shots=[];g.circles=[];g.fx=[];g.timer=100;g.p.ifr=200;
   for(let j=0;j<5;j++)g.spawn(5,false,g.p.x+80+j*14,g.p.y+j*7);
   let hp=g.en.reduce((a,e)=>a+e.hp,0);
   Skills.cast(g,g.org[0],.02,0);
   assert(g.org[0].cd>0,d.name);
   assert(g.shots.length||g.circles.length||g.allies.length||g.en.reduce((a,e)=>a+e.hp,0)<hp||g.fx.length,d.name);
   casts++;
  }
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
   g.org=[Skills.create(pool[i].key,4),Skills.create(pool[j].key,4)];assert(Skills.fuse(g,0,1));assert.equal(g.org.length,1);assert.deepEqual(g.org[0].combo,[pool[i].key,pool[j].key]);assert.equal(g.org[0].star,4);
   g.en=[];g.shots=[];g.circles=[];g.allies=[];g.fx=[];g.spawn(5,false,g.p.x+90,g.p.y);
   Skills.cast(g,g.org[0],.02,0);assert(g.org[0].cd>0);pairs++;
  }
 }
}
let g=newRun();g.route=0;g.phase=1;g.org=[0,1,2,3].map(k=>Skills.create(k));
assert(!Skills.learn(g,{skill:4}));assert.equal(g.org.length,4);assert(!Skills.learn(g,{skill:6},1));assert(Skills.learn(g,{skill:4},1));assert.equal(g.org[1].skill,4);
for(let i=0;i<3;i++)assert(Skills.learn(g,{skill:0,slot:0}));assert.equal(g.org[0].star,4);assert(!Skills.learn(g,{skill:0,slot:0}));
g.org[1].star=4;g.p.ifr=200;g.timer=30;g.lab=null;Skills.updateLab(g,.02);assert(g.lab);assert(dist(g.p,g.lab)>200);
g.p.x=g.lab.x;g.p.y=g.lab.y;g.p.walk=false;for(let i=0;i<25;i++)Skills.updateLab(g,.02);
assert.equal(g.view,'research');g.labPicks=[0,1];assert(Skills.completeLab(g));assert.equal(g.view,'play');assert.equal(g.org.length,3);assert.equal(g.org[0].combo.length,2);
let cp=JSON.parse(JSON.stringify(g.checkpoint(true)));let h=new Run(0,1,bridge);Object.assign(h,cp);Skills.restore(h,cp);assert.deepEqual(h.org.map(o=>[o.skill,o.star,o.combo]),g.org.map(o=>[o.skill,o.star,o.combo]));
// Full shields and extreme armor still take damage on confirmed non-dodged hits.
for(let d=1;d<=2;d++){let h=newRun(7,d);h.wave=8;h.start();h.p.arm=.99;h.p.ifr=0;h.shield(999);let hp=h.p.hp;h.hurt(20);assert(h.p.hp<hp);console.log('shielded, max armor',d,'HP loss',hp-h.p.hp);
 h.p.hp=1;h.healSpent=0;h.heal(9999);assert(h.p.hp<1+h.maxhp*.37);let first=h.p.hp;h.heal(999);assert.equal(h.p.hp,first)}
console.log('PASS',casts,'skill casts,',pairs,'eligible pair fusions, learning/replacement, lab, save reload, guaranteed chip damage, healing cap');
const fusionKinds=new Set();
for(let who=0;who<13;who++)for(let route=0;route<3;route++){const g=new Run(who,1,bridge);g.route=route;for(const x of Skills.eligible(g))for(const y of Skills.eligible(g))if(x.key<y.key)fusionKinds.add(Skills.fusionProfile([x.key,y.key]).style)}
assert.equal(fusionKinds.size,15);
let legacy=new Run(5,1,bridge);const old={org:[{id:8,star:4},{id:0,star:3},{id:6,star:2},{id:2,star:2},{id:7,star:1},{id:3,star:1}],stage:'shop'};legacy.route=1;legacy.phase=1;Skills.restore(legacy,old);assert.equal(legacy.org.length,4);assert(legacy.org.every(o=>Skills.eligible(legacy).some(d=>d.key===o.skill)));assert(legacy.bag.every(c=>c.skill===undefined||Skills.eligible(legacy).some(d=>d.key===c.skill)));console.log('PASS all 15 fusion effects, 2.x six-slot migration to four legal skills');
