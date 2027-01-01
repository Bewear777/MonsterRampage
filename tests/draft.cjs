const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
let seed=174;
const math=Object.create(Math);
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,Skills,genes,basicStart,rar}=Function('Math',src+'\nreturn {Run,Skills,genes,basicStart,rar}')(math);
const bridge={skillSystem:true,view(){},sound(){},save(){},note(){},evolved(){},discover(){},finish(){},record(){}};
let drafts=0;
const seen=new Set(),options=new Set();
function check(g,prism=false){
 const cards=g.learnCards;
 assert.equal(cards.length,4);
 assert.equal(new Set(cards.map(c=>c.gene!=null?'g'+c.gene:'s'+c.skill)).size,4);
 let n=0;
 for(const c of cards){
  if(c.skill!=null){
   n++;
   if(c.slot!=null)assert(g.org[c.slot].star<4&&g.org[c.slot].skill===c.skill);
   else assert(Skills.available(g).some(s=>s.key===c.skill))
  }else{
   seen.add(c.gene);
   assert(c.gene>=basicStart?g.stack(c.gene)<genes[c.gene][2]:!g.gen.includes(c.gene))
  }
 }
 if(prism)assert(cards.some(c=>c.gene!=null&&rar(c.gene)===2));
 assert(n<4);
 if(Skills.options(g,3).length)assert(n>0);
 options.add(n);drafts++
}
for(let h=0;h<13;h++)for(const route of [-1,0,1,2]){
 const g=new Run(h,1,bridge);g.start();g.route=route;g.phase=route<0?0:1;
 for(let turn=0;turn<140;turn++){
  if(turn===40)g.org=Skills.eligible(g).slice(0,4).map(d=>Skills.create(d.key,4));
  if(turn===70){
   // All available skills appear as fusion ingredients; bases can be relearned.
   const done=[],pool=Skills.eligible(g);
   for(let j=0;j<pool.length;j+=2){g.org=[Skills.create(pool[j].key,4),Skills.create(pool[j+1].key,4)];assert(Skills.fuse(g,0,1));done.push(g.org[0])}
   g.org=done
  }
  if(turn===90)for(let j=basicStart;j<genes.length;j++)g.mutations[j]=genes[j][2];
  if(turn===110)g.gen=[7,10,20,35,46,69];
  g.queue=[turn%4===0?'prism':'grow'];g.advance();assert.equal(g.view,'skillLearn');
  check(g,turn%4===0);g.gold=5;g.refreshDraft();check(g,turn%4===0);
  assert.equal(g.gold,3);g.refreshDraft();assert.equal(g.gold,3)
 }
}
assert.equal(seen.size,82);assert.deepEqual([...options].sort(),[0,1,2,3]);
for(const wave of [2,4,6,8,16,18]){
 const g=new Run(5,1,bridge);g.wave=wave;g.start();g.endWave();assert.equal(g.view,'shop');
 assert(!g.queue.length)
}
const g=new Run(5,1,bridge);g.wave=5;g.start();g.endWave();assert.equal(g.view,'boss');
g.choose(0);assert.equal(g.view,'shop');assert.equal(g.prismCredits,1);
const h=new Run(2,1,bridge);h.restore(g.checkpoint(true));h.go('shop');h.next();
h.xp=h.need;h.levels();check(h,true);assert.equal(h.prismCredits,0);
const r=new Run(5,1,bridge);r.beginRush();assert.equal(r.view,'evolve');r.choose(1);
check(r);r.pickSkill(r.learnCards.findIndex(c=>c.skill!=null));assert.equal(r.view,'play');
r.endWave();check(r,true);assert(!r.queue.includes('gene')&&!r.queue.includes('prism'));
console.log('PASS',drafts,'four-choice drafts, all 82 genes, gated skills, saturation, max stacks, reroll fee, no even-wave gene step, saved boss credit and rush opening')
