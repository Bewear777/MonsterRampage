// Seeded, input-only 3.1 route. No forced encounters, invulnerability, award
// injection or wave skipping. A loss is a valid result for a pressure sample.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
let seed;
const math=Object.create(Math);
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,Skills,Weapons,dist,basicStart}=Function('Math',src+'\nreturn {Run,Skills,Weapons,dist,basicStart}')(math);
const bridge={skillSystem:true,autoSkill:true,trail:-1,save(){},view(){},sound(){},note(){},discover(){},evolved(){},unlock(){},finish(){},record(){}};
const choices={legacy:[0,2,1],evolve:[0],gate:[0,5,2,3],pet:[6,2,5],boss:[2,0,1],road:[0,4,5,8,7],anomaly:[2,3,0,5]};
const value=i=>[29,47,61,67,69,38,54,34,56,44,48,25,31,52,40,28,33,7,2,9,36,21,0,4,22].includes(i)?100:i>=basicStart?75:48;
const best=(arr,score)=>arr.map((v,i)=>[i,score(v,i)]).sort((a,b)=>b[1]-a[1])[0][0];
function shop(g,report){
 // Fill the starter's set first. Only pay for still-legal cards, just like
 // the UI, and use permanent weapon upgrades when the skill budget allows.
 for(const [i,c] of g.armory.entries()){
  if(Weapons.book[c.id].set!==Weapons.book[g.weapons[0].id].set)continue;
  if(Weapons.buy(g,i)){report.bought++;g.shopUpdate()}
 }
 const available=c=>c.skill!==undefined&&(
  c.slot===undefined?g.org.length<4&&Skills.available(g).some(d=>d.key===c.skill)
  :g.org[c.slot]?.skill===c.skill&&g.org[c.slot].star<4
 );
 for(let k=0;k<g.bag.length;k++){
  const i=best(g.bag,c=>c.sold||c.cost>g.gold?-1:available(c)?c.slot===undefined?110:90:
   c.id===15?g.p.hp<g.maxhp-20?130:-1:c.skill===undefined?100:-1);
  const c=g.bag[i];
  if(c.sold||c.cost>g.gold||c.skill!==undefined&&!available(c)||c.id===15&&g.p.hp>=g.maxhp-20)break;
  g.buy(i);assert(c.sold)
 }
 for(let n=0;n<9;n++){
  const i=best(g.weapons,w=>-w.star);
  if(!Weapons.upgrade(g,i))break;
  report.upgraded++;g.shopUpdate()
 }
 g.next()
}
function select(g,report){
 if(g.view==='shop')return shop(g,report);
 if(g.view==='skillLearn'){
  assert.equal(g.learnCards.length,4);report.drafts++;
  const i=best(g.learnCards,c=>{
   if(c.gene!==undefined)return value(c.gene);
   if(c.slot!==undefined)return 79;
   return g.org.length<4?109:0
  });
  if(g.learnCards[i].gene!==undefined){report.genes++;g.pickMutation(i)}
  else{report.skillPicks++;g.pickSkill(i)}
  return
 }
 if(g.view==='replace')return g.gainGene(g.pending,best(g.gen,k=>-value(k)));
 if(g.view==='research'){
  g.labPicks=Skills.ready(g).slice(0,2);
  assert(Skills.completeLab(g));report.fusions++;return
 }
 assert(g.opts.length,g.view);
 const pref=choices[g.view]||[];
 g.choose(pref.find(i=>g.opts.includes(i))??g.opts[0])
}
const dirs=Array.from({length:16},(_,i)=>({x:Math.cos(i*Math.PI/8),y:Math.sin(i*Math.PI/8)}));
function steer(g){
 const {p,lab,boss}=g;
 if(lab&&dist(lab,p)<46)return {x:0,y:0};
 const enemies=g.en.filter(e=>dist(e,p)<450);
 const missiles=g.shots.filter(s=>s.bad&&dist(s,p)<260);
 let score=-Infinity,move=dirs[0];
 for(const dir of dirs){
  const q={x:p.x+dir.x*96,y:p.y+dir.y*96};
  if(q.x<110||q.y<95||q.x>2730||q.y>1673)continue;
  let cost=-15*(dir.x*p.dx+dir.y*p.dy),nearest=600;
  if(lab)cost+=dist(q,lab)*1.5;
  if(boss)cost+=Math.abs(dist(q,boss)-187)*.6;
  for(const e of enemies){
   const d=dist(q,e)-e.r;
   nearest=Math.min(d,nearest);
   if(d<122)cost+=Math.max(0,122-d)**2*.022;
  }
  if(!boss)cost+=Math.abs(nearest-165)*.28;
  for(const s of missiles){
   const d=Math.hypot(q.x-s.x-.31*s.v*Math.cos(s.theta),q.y-s.y-.31*s.v*Math.sin(s.theta));
   if(d<105)cost+=2*(105-d)
  }
  for(const z of g.traps)if(z.t<.55&&dist(q,z)<z.r+23)cost+=185;
  if(-cost>score){score=-cost;move=dir}
 }
 return move
}
function run(mode,diff,who,goal){
 seed=Number(process.env.SEED||7331);
 const g=new Run(who,diff,bridge);g.endless=mode===2;
 const report={who,mode,diff,drafts:0,skillPicks:0,genes:0,bought:0,upgraded:0,fusions:0,hitsTaken:0};
 if(mode===1)g.beginRush();else g.start();
 let move=dirs[0],frames=0;
 for(let k=0;k<160000;k++){
  if(g.view==='won'||g.view==='lost'||mode===2&&g.cleared>=goal)break;
  if(g.view!=='play'){select(g,report);continue}
  if(frames++%6===0||g.t===0)move=steer(g);
  if(g.p.dcd<=0&&g.p.ifr<=0&&(g.closest(g.p,62)||g.shots.some(s=>s.bad&&dist(s,g.p)<52)||g.traps.some(z=>z.t<.2&&dist(g.p,z)<z.r+14)))g.dash();
  const before=g.p.hp;
  g.update(.02,move);
  if(g.p.hp<before)report.hitsTaken++;
  assert(Number.isFinite(g.p.hp)&&g.gold>=0&&g.weapons.length<=3&&g.org.length<=4)
 }
 assert(g.view==='won'||g.view==='lost'||mode===2&&g.cleared===goal,'run stalled: '+g.view);
 Object.assign(report,{outcome:g.view==='lost'?'lost':mode===2?'goal':g.view,cleared:g.cleared,level:g.level,phase:g.phase,hp:Math.round(g.p.hp),kills:g.kills,seconds:Math.round(g.sec),skills:g.org.map(Skills.name),basic:Object.values(g.mutations).reduce((a,b)=>a+b,0)});
 console.log(JSON.stringify(report));
 return report
}
for(const diff of process.env.STANDARD?[0,1]:[0]){
 const results=[0,1,2].map(mode=>run(mode,diff,Number(process.env.HERO||5),Number(process.env.GOAL||25)));
 if(!diff&&!process.env.SEED&&!process.env.HERO&&!process.env.GOAL){
  for(const key of ['bought','upgraded','genes','skillPicks','fusions','basic'])assert(results.some(r=>r[key]>0),key)
 }
}
