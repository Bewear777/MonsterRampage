// Run with node tests/meadow.cjs. No DOM, network, real timers or storage required.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const read=name=>readFileSync(join(__dirname,'..',name+'.js'),'utf8');
const source=['data','game','encounters','terrain'].map(read).join('\n');
const math=Object.create(Math);
let seed=2301;
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,beasts,skillReach,W,X,dist}=Function('Math',source+'\nreturn {Run,beasts,skillReach,W,X,dist}')(math);
const idle={x:0,y:0};
const frames=(g,n,input=idle)=>{for(let i=0;i<n;i++)g.update(.02,input)};
function near(a,b){assert(Math.abs(a-b)<1e-7,a+' vs '+b)}
function arena(who,pet=-1,petLv=0){
 const bridge={view(){},save(){},sound(){},note(){},evolved(){},trail:-1};
 const g=new Run(who,1,bridge);
 // Strip ordinary waves and starter weapons so only the effect under test deals damage.
 g.org=[];g.pet=pet;g.petLv=petLv;g.start();
 g.en=[];g.spawnDelay=100;g.p.ifr=100;g.terrain.patches=[];
 g.field.nextItem=g.field.nextSite=Infinity;
 return g
}
function enemy(g,x=105,y=0){
 const e=g.spawn(6,false,g.p.x+x,g.p.y+y);
 e.speed=0;e.hp=e.max=10000;return e
}
function evolve(who,route,stage){
 const g=arena(who);
 for(let u=1;u<=stage;u++){
  g.level=5*u;g.queue=['evolve'];g.advance();
  assert.deepEqual(g.opts,u===1?[0,1,2]:[route]);
  if(u>1){g.choose((route+1)%3);assert.equal(g.view,'evolve')}
  g.choose(route);assert.equal(g.phase,u);assert.equal(g.view,'play');
  assert.equal(g.name,beasts[who][11][route][0]);
  assert.equal(g.cfg,who*3+route)
 }
 return g
}

// Exercise the actual UI defaults, old profiles, normalization and switch persistence.
{
 const state={};
 const storage={getItem:k=>state[k],setItem:(k,v)=>{state[k]=v}};
 const doc={body:{classList:{toggle(){}}},addEventListener(){},querySelectorAll(){return []}};
 const load=Function('localStorage','document','matchMedia','sound','navigator',
  source+'\n'+read('ui')+'\nreturn {bridge,toggleOption}');
 const ui=()=>load(storage,doc,()=>({matches:false}),()=>({}),{maxTouchPoints:0});
 assert.equal(ui().bridge.autoSkill,false);
 state['chompevo-v1']=JSON.stringify({who:1,run:{who:1,wave:7},autoSkill:'false'});
 assert.equal(ui().bridge.autoSkill,false);
 state['chompevo-v1']=JSON.stringify({who:1,run:{who:1,wave:7}});
 const old=ui();assert.equal(old.bridge.autoSkill,false);
 old.toggleOption('autoSkill');assert.equal(old.bridge.autoSkill,true);
 assert.equal(ui().bridge.autoSkill,true);
 assert.equal(JSON.parse(state['chompevo-v1']).run.wave,7);
 old.toggleOption('autoSkill');assert.equal(ui().bridge.autoSkill,false)
}

// Each hero has a separate trigger radius. A switch must never start a second cast.
assert.equal(beasts.length,13);assert.equal(skillReach.length,13);
for(let who=0;who<beasts.length;who++){
 const g=arena(who),p=g.p,r=skillReach[who];
 assert(Number.isFinite(r)&&r>0&&Number.isFinite(g.sc));
 const e=enemy(g,100);
 frames(g,2);assert.equal(p.scd,0);
 g.bridge.autoSkill=true;
 for(const view of ['pause','cinema','shop']){
  g.go(view);g.tryAutoSkill();g.skill();frames(g,2);assert.equal(p.scd,0)
 }
 g.go('play');e.hp=0;g.tryAutoSkill();assert.equal(p.scd,0);
 g.en=[];frames(g,1);assert.equal(p.scd,0);
 const target=enemy(g,r+1);frames(g,1);assert.equal(p.scd,0);
 target.x=p.x+r-1;frames(g,1);near(p.scd,g.sc);assert(g.cast>0);
 frames(g,2);const remaining=p.scd;g.skill();g.tryAutoSkill();near(p.scd,remaining);
 g.go('pause');frames(g,20);near(p.scd,remaining);
 g.go('play');p.scd=.025;target.x=p.x+90;
 frames(g,1);near(p.scd,.005);frames(g,1);near(p.scd,g.sc);
 g.bridge.autoSkill=false;g.en=[];p.scd=0;g.skill();near(p.scd,g.sc);
 g.bridge.autoSkill=true;p.scd=0;enemy(g);g.timer=0;
 g.tryAutoSkill();assert.equal(p.scd,0);
 g.wave=5;g.boss={hp:0};g.tryAutoSkill();assert.equal(p.scd,0);

 const h=arena(who);if(who===11)h.p.hp-=20;h.rage(42);h.skill();assert.equal(h.p.fury,42);
 h.rage(58);assert(h.p.rage>0);assert.equal(h.p.fury,0);near(h.p.scd,h.sc);
 if(who===10)assert(h.allies.some(a=>a.k===30));
 if(who===11)near(h.p.hp,h.maxhp-20+17*h.difficulty.heal);
 if(who===12)assert.equal(h.shots.filter(q=>q.leaf).length,8);
 h.p.scd=0;h.bridge.autoSkill=true;enemy(h);
 const rage=h.p.rage;h.tryAutoSkill();near(h.p.scd,h.sc);near(h.p.rage,rage)
}

// Independent hero passives and delayed active effects.
{
 const g=arena(10),e=enemy(g);
 for(let i=0;i<4;i++)g.hit(e,1,9);
 g.hit(e,1);assert.equal(g.p.shield,0);assert.equal(g.hits,4);
 g.hit(e,1,9);near(g.p.shield,3*g.difficulty.shield);assert(e.slow>1&&g.honeyGlow>g.t);
 g.skill();assert.equal(g.shots.length,8);
 assert(g.shots.every(q=>q.sting&&q.seek&&q.pierce===2&&Math.abs(dist(q,e)-127)<1e-6));
 frames(g,18);assert(g.hits>=13&&g.p.shield>=6*g.difficulty.shield-1e-8)
}
{
 const g=arena(11),p=g.p,e=enemy(g,-96);
 p.hp-=15;g.dash();frames(g,16);assert(g.waterDrop);assert.equal(p.hp,g.maxhp-15);
 frames(g,30,{x:-1,y:0});assert.equal(g.waterDrop,null);near(p.hp,g.maxhp-15+6*g.difficulty.heal);
 assert(e.slow>0&&e.hp<e.max);
 const h=arena(11);h.p.hp-=10;h.dash();frames(h,205);
 assert.equal(h.waterDrop,null);assert.equal(h.p.hp,h.maxhp-10);
 const k=arena(11),z=enemy(k);
 k.skill();assert(z.freeze>0);near(z.max-z.hp,68);assert.equal(k.sprouts[0].type,'tide');
 k.go('pause');frames(k,70);near(z.max-z.hp,68);
 k.go('play');frames(k,32);near(z.max-z.hp,134);assert(z.vx>0);assert.equal(k.sprouts.length,0)
}
{
 const g=arena(12);g.p.x=W-X;enemy(g,-240);
 frames(g,70,{x:1,y:0});near(g.leafSteps,0);
 g.p.dx=-1;g.dash();frames(g,10);assert(g.leafSteps>130&&g.leafSteps<170);
 frames(g,39,{x:-1,y:0});assert(g.leafSteps<25);assert(g.shots.some(q=>q.leaf));
 const h=arena(12),foes=[91,170,240].map(x=>enemy(h,x));
 h.skill();assert.deepEqual(h.sprouts.map(z=>z.r),[115,185,255]);
 frames(h,4);assert(foes[0].freeze>0);assert.equal(foes[1].hp,foes[1].max);
 frames(h,16);assert(foes[1].slow>0);assert.equal(foes[2].hp,foes[2].max);
 frames(h,16);assert(foes[2].freeze>0);near(foes[0].max-foes[0].hp,132)
}

// The route adds its own effect while retaining the hero's passive and manual skill.
for(let who=10;who<13;who++)for(let r=0;r<3;r++)for(let u=1;u<=3;u++){
 const g=evolve(who,r,u),e=enemy(g,160);
 if(who===10){
  for(let i=0;i<5;i++)g.hit(e,2,9);
  near(g.p.shield,3*g.difficulty.shield);assert(e.slow>0);
  g.skill();assert.equal(g.shots.filter(q=>q.sting).length,8)
 }else if(who===11){
  g.dash();assert(g.waterDrop);g.skill();
  assert(e.freeze>0);assert(g.sprouts.some(z=>z.type==='tide'))
 }else{
  g.meadow(.02,310);assert.equal(g.shots.filter(q=>q.leaf).length,2);
  g.skill();assert.equal(g.sprouts.filter(z=>z.type==='vine').length,3)
 }
 near(g.p.scd,g.sc);
 const saved=JSON.parse(JSON.stringify(g.checkpoint(false)));
 const restored=arena(who);Object.assign(restored,saved);restored.start();
 assert.equal(restored.cfg,g.cfg);assert.equal(restored.phase,u);
 assert.equal(restored.sprouts.length,0);assert.equal(restored.waterDrop,null);
 assert.equal(restored.honeyGlow,0);assert.equal(restored.leafSteps,0)
}

// Compare what each evolution actually emits, hits or absorbs at levels 5, 10 and 15.
for(let u=1;u<=3;u++){
 {
  const g=evolve(10,0,u);enemy(g,183);g.spec(.37);
  assert.equal(g.allies.length,1);const a=g.allies[0];
  assert.equal(a.k,30);near(a.mul,1+u*.28);near(a.t,4.5+1.35*u);
  frames(g,6);assert(g.shots.some(q=>q.ally&&q.sting&&q.pierce===3))
 }
 {
  const g=evolve(10,1,u);const e=enemy(g);g.spec(.37);
  assert.equal(g.shots.length,u+1);
  assert(g.shots.every(q=>q.sting&&q.pierce===2+u&&q.d===28+4*u));
  frames(g,10);assert(e.hp<e.max)
 }
 {
  const g=evolve(10,2,u);
  for(let i=0;i<7;i++)g.fire({x:g.p.x+90,y:g.p.y},0,2,0,{bad:true});
  g.fire({x:g.p.x+207,y:g.p.y},0,2,0,{bad:true});
  g.spec(.37);near(g.p.shield,(2+u)*3*g.difficulty.shield);
  assert.equal(g.shots.filter(q=>q.bad&&q.t===0).length,2+u);
  assert.equal(g.shots.filter(q=>q.sting&&q.seek&&q.d===22+3*u).length,5+2*u)
 }
 {
  const g=evolve(11,0,u),r=155+28*u;
  const a=enemy(g,r-2),b=enemy(g,-r-25);g.p.hp-=10;g.spec(.37);
  near(g.maxhp-g.p.hp,10-(u+1)*g.difficulty.heal);near(a.max-a.hp,(32+u*11)*g.damage());
  assert(a.slow>0);assert.equal(b.hp,b.max);
  g.en=[];g.spec(2.36);near(g.maxhp-g.p.hp,10-(u+1)*g.difficulty.heal)
 }
 {
  const g=evolve(11,1,u),e=enemy(g,95);g.spec(.37);
  near(g.clock.boomerang,1.8-.15*u);
  assert.equal(g.shots.length,2);assert(g.shots.every(q=>q.blade&&q.d===24+9*u));
  frames(g,20);near(e.max-e.hp,(24+u*9)*g.damage()*2);
  frames(g,24);near(e.max-e.hp,(24+u*9)*g.damage()*4);
  assert.equal(g.shots.length,0)
 }
 {
  const g=evolve(11,2,u);
  const pack=Array.from({length:7},(_,i)=>enemy(g,90+i*41));
  g.spec(.37);
  const a=g.circles[0];assert.equal(a.k,14);assert.equal(a.r,105+23*u);
  assert.equal(a.d,11+u*4);assert.equal(g.sprouts[0].type,'lamp');
  const last=pack[1].x;frames(g,2);assert(pack[1].x<last);
  const before=g.hits;g.t=1.17;g.meadow(.02,0);
  assert.equal(g.hits-before,2+u);assert.equal(g.sprouts.length,0)
 }
 {
  const g=evolve(12,0,u);enemy(g);
  g.meadow(.02,309);assert.equal(g.shots.length,0);
  g.meadow(.02,1);assert.equal(g.shots.length,2);assert.equal(g.sprouts[0].type,'bud');
  g.t=.5;g.meadow(.02,0);assert.equal(g.shots.length,2);
  g.t=.52;g.meadow(.02,0);assert.equal(g.shots.length,4+u);
  assert(g.shots.every(q=>q.leaf&&q.seek))
 }
 {
  const g=evolve(12,1,u),e=enemy(g,67);g.spec(.37);
  near(g.clock.antlers,1.75-.1*u);
  assert.deepEqual(g.sprouts.map(z=>z.x-g.p.x),[67,171,275]);
  assert(g.sprouts.every(z=>z.type==='thorn'&&z.r===71+u*8));
  g.t=.11;g.meadow(.02,0);assert.equal(g.sprouts.length,2);
  near(e.max-e.hp,(24+9*u)*g.damage());assert(e.vx>0);
  g.t=.25;g.meadow(.02,0);assert.equal(g.sprouts.length,1);
  g.t=.38;g.meadow(.02,0);assert.equal(g.sprouts.length,0)
 }
 {
  const g=evolve(12,2,u);
  for(let i=0;i<6;i++)enemy(g,90+i*54);
  g.meadow(.02,309-37*u);assert.equal(g.shots.length,0);
  g.meadow(.02,1);assert.equal(g.shots.length,2);
  assert(g.shots.every(q=>q.leaf&&q.moon&&q.seek));
  // Isolate one leaf, because each has its own once-only lightning proc.
  g.shots.length=1;
  for(let i=0;i<24&&!g.hits;i++)frames(g,1);
  assert.equal(g.hits,2+u);assert.equal(g.shots[0].moon,false);
  frames(g,10);assert.equal(g.hits,3+u)
 }
}

// Companion-specific shots inherit pet level and still count as ally hits.
for(let pet=10;pet<13;pet++){
 let base;
 for(let level of [1,3]){
  const g=arena(2,pet,level),e=enemy(g,225);
  assert.equal(g.allies.length,1);assert.equal(g.allies[0].k,pet+20);
  frames(g,6);const q=g.shots[0];
  assert(q.ally&&Number.isFinite(q.d));
  if(pet===10)assert(q.sting&&q.k===9&&q.pierce===3);
  if(pet===11)assert(q.k===4&&q.bounce===3);
  if(pet===12)assert(q.leaf&&q.seek&&q.k===4);
  if(level===1)base=q.d;else assert(q.d>base);
  frames(g,36);assert(g.mateHits>0&&e.hp<e.max)
 }
}

const organ=(id,cd=50)=>({id,star:1,cd});
// A real bouncing slime projectile must touch a target before electricity can jump.
for(const paired of [false,true]){
 const g=arena(2),a=enemy(g,103),b=enemy(g,222);
 g.org=[organ(4,0)];if(paired)g.org.push(organ(7));
 frames(g,1);assert.equal(g.shots.length,1);assert.equal(g.discovery.length,0);
 frames(g,10);assert(a.hp<a.max);
 near(b.max-b.hp,paired?18:0);
 assert.equal(g.discovery.includes(4),paired);
 if(!paired)continue;
 const bounce=props=>{g.shots=[];g.fire(a,0,10,4,{bounce:1,v:0,...props});frames(g,1)};
 bounce({});near(b.max-b.hp,18);
 g.nextConduit=0;bounce({ally:true});bounce({leaf:true});near(b.max-b.hp,18);
 bounce({});near(b.max-b.hp,36);
 assert.deepEqual(g.discovery,[4]);
 assert.deepEqual(g.checkpoint(false).discovery,[4])
}
for(const paired of [false,true]){
 const g=arena(2);g.org=[organ(6,0)];
 if(paired)g.org.push(organ(9));
 frames(g,1);assert.equal(g.shots.length,0);assert.equal(g.discovery.length,0);
 const a=enemy(g),b=enemy(g,247);frames(g,1);
 assert(a.hp<a.max);assert.equal(g.shots.length,paired?3:0);
 assert.equal(g.discovery.includes(5),paired);
 if(!paired)continue;
 assert(g.shots.every(q=>q.k===9&&q.pierce===2));
 assert.deepEqual(g.shots.map(q=>q.theta),[-.33,0,.33]);
 frames(g,23);assert(b.hp<b.max);
 g.org[0].cd=0;frames(g,1);assert.deepEqual(g.discovery,[5])
}
console.log('PASS 13 auto-skill ranges, UI defaults and restore, pause, no target, cooldown, manual cast, rage independence, 3 hero kits, 9 routes × 3 stages, 3 companions, 2 organ links');
