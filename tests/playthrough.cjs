// A repeatable, unassisted run through real waves. No injected damage, levels,
// health, instant clear or skips. Decisions occur through the same Run methods.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2]||path.join(__dirname,'..');
const src=['data','game','encounters','terrain'].map(n=>path.join(dir,n+'.js')).filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n');
const math=Object.create(Math);
let seed;
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,dist}=Function('Math',src+'\nreturn {Run,dist}')(math);
const bridge={autoSkill:false,view(){},sound(){},note(){},save(){},discover(){},evolved(){},unlock(){},finish(){},trail:-1};
function pick(pool,order){
 return order.find(i=>pool.includes(i))??pool[0]
}
function shop(g){
 const score=o=>o.sold||g.gold<o.cost?-1:g.mergeIndex(o.id,o.star)>=0?100:
   o.id===15?g.p.hp<g.maxhp-20?70:0:o.id===16||o.id===18?45:o.id===17?37:
   g.org.length<6?([4,7,8,3,11,2,9,13].includes(o.id)?80:15):0;
 for(let j=0;j<7;j++){
   let best=Math.max(...g.bag.map(score));
   if(best>0){g.buy(g.bag.findIndex(o=>score(o)===best));continue}
   if(g.gold<g.fee+10)break;
   g.gold-=g.fee;g.rollShop();g.shopUpdate()
 }
 g.next()
}
const choices={
 grow:[2,0,4,1,5,3],gene:[29,25,27,68,67,61,60,69,19,11,28,31,36,9,35,44,7,57,52,32,0],
 legacy:[0,2,1],evolve:[0],gate:[0,1,2,3],pet:[6,2,5],boss:[2,0,1],
 road:[5,8,0,4,7],anomaly:[2,3,0,5]
};
function play(mode,diff,who,goal){
 let g=new Run(who,diff,bridge);
 seed=7331;g.endless=mode===2;
 if(mode===1)g.beginRush();else g.start();
 const times=[];
 for(let i=0;i<160000;i++){
  if(['lost','won'].includes(g.view)||g.cleared>=goal)break;
  if(g.view==='shop'){shop(g);continue}
  if(g.view==='gene'&&g.gen.length>=6){g.gold+=5;g.advance();continue}
  if(g.view!=='play'){assert(g.opts.length,g.view);g.choose(pick(g.opts,choices[g.view]||[]));continue}
  const t=g.t,p=g.p,b=g.boss;
  if(t<.01)times.push(g.wave);
  let x=g.wave%2?Math.cos(t*1.34):Math.cos(-t*1.17),y=Math.sin(t*1.34);
  if(b){
   let a=Math.atan2(b.y-p.y,b.x-p.x),d=dist(p,b);
   a+=Math.max(.26,Math.min(2.82,Math.PI*.5+(164-d)*.014));x=Math.cos(a);y=Math.sin(a)
  }
  if(!bridge.autoSkill&&!p.scd)g.skill();
  if(!p.dcd&&(!b||dist(p,b)<135||g.traps.some(z=>z.t<.21)))g.dash();
  g.update(.04,{x,y})
 }
 const result={mode,diff,who,view:g.view,cleared:g.cleared,level:g.level,kills:g.kills,sec:Math.round(g.sec),waves:times.length};
 console.log(JSON.stringify(result));
 assert(!['play','shop','replace'].includes(g.view),'stuck');
 return result
}
for(const mode of [0,1,2]){
 const r=play(mode,0,5,mode===2?35:100);
 if(!process.argv[2])assert.equal(r.cleared,[20,8,35][mode])
}
if(process.env.STANDARD)for(const mode of [0,1,2])play(mode,1,5,mode===2?50:100);

// The same basic movement/shop strategy, now relying on the automatic ultimate.
if(process.env.MEADOW){
 bridge.autoSkill=true;
 for(let who=10;who<=12;who++)for(let mode of [0,1,2])play(mode,0,who,mode===2?25:100)
}
