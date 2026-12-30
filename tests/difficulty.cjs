// Run node tests/difficulty.cjs [path to 2.3 baseline]. No UI mutations.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
function load(dir){let seed=197;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const source=['data','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(dir,n+'.js'),'utf8')).join('\n');
 const api=Function('Math',source+'\nreturn {Run,dist}')(math);return {...api,reset(n){seed=n}}}
const bridge={autoSkill:false,view(){},sound(){},note(){},save(){},discover(){},evolved(){},unlock(){},finish(){},trail:-1};
function profile(api,d,w,n=197){api.reset(n);const g=new api.Run(2,d,bridge);g.wave=w;g.start();return g}
function pressure(api,d,w){let sums={created:0,peak:0,near:0,samples:0};for(const seed of [197,311,628]){
 const g=profile(api,d,w,seed);g.p.ifr=200;g.org=[];g.field.nextSite=g.field.nextItem=Infinity;g.terrain.patches=[];let created=g.en.length;const orig=g.spawn;g.spawn=function(...args){const e=orig.apply(this,args);if(e)created++;return e};
 for(let t=0;t<500;t++){g.update(.02,{x:Math.cos(t*.022),y:Math.sin(t*.022)});if(t%10===0){sums.near+=g.en.filter(e=>!e.boss&&api.dist(e,g.p)<355).length;sums.samples++;sums.peak=Math.max(sums.peak,g.en.length)}assert(g.en.length<=99)}sums.created+=created;
 }return {created:Math.round(sums.created/3),peak:sums.peak,near:+(sums.near/sums.samples).toFixed(2)}}
const current=load(path.join(__dirname,'..')),baseline=process.argv[2]?load(process.argv[2]):null;
for(const w of [1,8,16]){const results=[0,1,2].map(d=>pressure(current,d,w));console.log('wave',w,'2.4',results);assert(results[0].created<results[1].created&&results[1].created<=results[2].created);assert(results[0].near<results[1].near&&results[1].near<results[2].near);
 if(baseline){const old=[0,1,2].map(d=>pressure(baseline,d,w));console.log('wave',w,'2.3',old);assert.deepEqual(results[0],old[0]);assert(results[1].created>=old[1].created*1.25&&results[2].created>=old[2].created*1.25||results[1].peak>=99&&results[2].peak>=99);assert(results[1].near>old[1].near&&results[2].near>old[2].near)}}
const health=[];for(let d=0;d<3;d++){const g=profile(current,d,1);g.p.ifr=0;g.p.shield=0;g.en=[];let h=g.p.hp;g.hurt(20);const loss=h-g.p.hp,ifr=g.p.ifr;g.p.hp=10;g.heal(20);const heal=g.p.hp-10;g.shield(20);const shield=g.p.shield;g.shield(10000);const cap=g.p.shield;health.push({loss,ifr,heal,shield,cap});}
console.log('health',health);assert(health[0].loss<health[1].loss&&health[1].loss<health[2].loss);assert(health[0].ifr>health[1].ifr&&health[1].ifr>health[2].ifr);assert(health[0].heal>health[1].heal&&health[1].heal>health[2].heal);assert(health[0].shield>health[1].shield&&health[1].shield>health[2].shield);assert(health[0].cap>health[1].cap&&health[1].cap>health[2].cap);
console.log('PASS density, contact damage, recovery, shield cap, invulnerability and 99-enemy cap');
// A real first wave at nightmare difficulty: fixed-seed stationary vs
// reactive path selection, using ordinary controls and the automatic skill.
function firstWave(move){const api=current;api.reset(197);const g=new api.Run(5,2,{...bridge,autoSkill:true});g.start();let x=1,y=0;
 for(let i=0;i<2000&&g.view!=='lost'&&g.cleared<1;i++){
  if(g.view!=='play'){if(!g.opts?.length)break;g.choose(g.opts[0]);continue}
  if(move&&i%6===0){let best=-Infinity;for(let j=0;j<20;j++){
   let a=j*Math.PI/10,dx=Math.cos(a),dy=Math.sin(a),q={x:g.p.x+dx*115,y:g.p.y+dy*115};
   if(q.x<107||q.x>2733||q.y<92||q.y>1676)continue;
   let nearest=1e5,sum=0;for(let e of g.en){const d=api.dist(e,q);nearest=Math.min(nearest,d);sum+=Math.exp(-d/65)}
   const score=Math.min(nearest,220)-sum*15;if(score>best){best=score;x=dx;y=dy}
  }}
  if(move&&g.closest(g.p,65)&&g.p.dcd<=0){g.p.dx=x;g.p.dy=y;g.dash()}
  g.update(.02,move?{x,y}:{x:0,y:0})
 }return {view:g.view,cleared:g.cleared,hp:+g.p.hp.toFixed(2),kills:g.kills,sec:+g.sec.toFixed(1)}}
const still=firstWave(false),moving=firstWave(true);console.log('nightmare first wave',still,moving);assert.equal(still.view,'lost');assert.equal(moving.cleared,1);
