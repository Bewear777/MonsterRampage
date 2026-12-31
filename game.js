const min=Math.min,max=Math.max,abs=Math.abs,rand=Math.random,pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin,hyp=Math.hypot,clamp=(n,a,b)=>max(a,min(b,n)),roll=n=>Math.floor(rand()*n),choice=a=>a[roll(a.length)],ids=n=>Array.from({length:n},(_,i)=>i),dist=(a,b)=>hyp(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),offset=(p,a,r)=>({x:p.x+r*cos(a),y:p.y+r*sin(a)});
function drawN(arr,n=3){let pool=arr.slice(),out=[];while(pool.length&&out.length<n){let v=choice(pool);out.push(v);pool=pool.filter(x=>x!==v)}return out}
const W=2840,H=1768,X=72,Y=57;
const inkFx=['#ff883d','#c881ff','#ffdf55','#b9acff','#48f8bc','#fff2c0','#ffbe65','#72fbff','#88dfff','#fff6bd','#8affdc','#ffdf71','#ff9260','#8cc8ff','#b56eff'];
// Select sound by the actual damage source, not by the equipped starter.
const contactTypes=['fire','poison','ranged','ranged','ranged','melee','melee','thunder',
 'ice','ranged','melee','ranged','fire','ranged','ranged'];
// Only use a skill when a living enemy can be affected. Melee, area and
// ranged ultimates differ in reach. Manual casts still work without targets.
const skillReach=[214,198,440,412,229,276,428,176,223,434,421,375,245];
// Difficulty is a simulation policy, not a save-schema change. Keep the
// original relaxed mode; standard/nightmare make swarms and mistakes matter.
const difficultyTuning=[
 {damage:.64,ifr:.78,heal:1,shield:1,shieldCap:1.5,mobHP:1,speed:.81,spawnGap:1,bonus:0,near:326,far:600,xp:1,bossGap:1,waveHeal:.34,bossHeal:.42},
 {damage:1.32,ifr:.56,heal:.68,shield:.75,shieldCap:.90,mobHP:1.12,speed:1.12,spawnGap:.80,bonus:4,near:265,far:505,xp:.72,bossGap:.82,waveHeal:.17,bossHeal:.32},
 {damage:1.85,ifr:.42,heal:.45,shield:.50,shieldCap:.65,mobHP:1.24,speed:1.38,spawnGap:.63,bonus:7,near:245,far:490,xp:.46,bossGap:.67,waveHeal:.12,bossHeal:.25}
];
// 3.0 combat: after a non-dodged hit, armor and shield cannot erase all
// pressure. Healing budgets reset each wave; calm retains the former rules.
const skillPressure=[
 difficultyTuning[0],
 {...difficultyTuning[1],damage:1.75,ifr:.44,heal:.43,shield:.56,shieldCap:.40,mobHP:1.65,speed:1.29,waveHeal:.12,bossHeal:.24},
 {...difficultyTuning[2],damage:2.33,ifr:.32,heal:.29,shield:.35,shieldCap:.27,mobHP:2.03,speed:1.62,waveHeal:.08,bossHeal:.16}
];
const skillStandardOpening={...skillPressure[1],damage:1.45,ifr:.56,mobHP:1.95,speed:1.22,heal:.55,bonus:3,xp:.82};
const skillNightmareOpening={...skillPressure[2],damage:1.86,ifr:.43,mobHP:2.35,speed:1.42,heal:.39,bonus:5,spawnGap:.72,near:270,far:530,xp:.70};
const standardOpening={...difficultyTuning[1],damage:1.18,ifr:.64,heal:.78,shield:.82,bonus:3,xp:.82};
const nightmareOpening={...difficultyTuning[2],damage:1.55,ifr:.51,heal:.55,shield:.58,spawnGap:.72,bonus:5,near:270,far:530,xp:.70};
// Continue from the wave 20 endpoint across biome rotations.
function endurance(heat,boss){
 const h=min(heat,40),tail=max(0,heat-40);
 return boss?1+.058*h+.00055*h*h+tail*(.102+.00028*tail)
            :1+.051*h+.0004*h*h+tail*(.083+.00015*tail)
}
class Run{
 constructor(who,diff,bridge){
 this.bridge=bridge;this.skillSystem=!!bridge.skillSystem;this.who=who;this.diff=diff;this.wave=1;this.endless=false;this.mod=-1;this.cleared=0;this.foes=[0,1,2,3];this.round=0;this.rush=false;this.order=[];this.finds=0;this.level=1;this.xp=0;this.gold=8;this.kills=0;this.sec=0;this.points=0;
 let b=beasts[who];this.p={x:W/2,y:H/2,hp:b[7],base:b[7],shield:0,speed:b[8],r:19,dx:1,dy:0,walk:false,ifr:0,dash:0,dcd:0,scd:0,fury:0,rage:0,hit:0};
 this.p.atk=0;this.p.rate=0;this.p.arm=0;this.p.mag=0;this.p.haste=1;this.mutations={};
 this.org=[{id:b[9],star:1,cd:0}];this.gen=[];this.grafts=[];this.route=-1;this.phase=0;this.pet=-1;this.petLv=0;this.extra=0;this.trial=false;this.quest=-1;this.queue=[];this.pays=0;this.bag=[];this.discovery=[];this.uid=0;this.view='new';this.prismCredits=0;this.shopTab=0;
 if(this.skillSystem){Skills.init(this);Weapons.init(this)}
 this.clear()
 }
 clear(){this.en=[];this.shots=[];this.drops=[];this.circles=[];this.allies=[];this.fx=[];this.texts=[];this.traps=[];this.clock={};this.boss=null;this.jam=-1;this.jt=0;this.dashHit=new Set();
 this.primedUntil=0;this.nextVolley=0;this.breaks=[];this.shake=0;this.kickTime=0;this.kickAngle=0;this.nextKick=0;this.impacts=[];
 this.lab=null;this.labUsed=false;this.labPicks=[];this.skillCasts=0;this.skillStorm=0;this.healSpent=0;this.sprouts=[];this.waterDrop=null;this.leafSteps=0;this.nextConduit=0;this.honeyGlow=0;
 this.healLabel=null;this.nextCue=Object.create(null);this.holdUntil=0;this.nextPose=0;this.nextMark=0
 }
 get difficulty(){if(this.skillSystem)return this.diff===1&&this.wave<=2?skillStandardOpening:this.diff===2&&this.wave<=3?skillNightmareOpening:skillPressure[this.diff];return this.diff===1&&this.wave<=2?standardOpening:this.diff===2&&this.wave<=3?nightmareOpening:(difficultyTuning[this.diff]||difficultyTuning[1])}
 get need(){return 23+this.level*8}
 get maxhp(){return this.p.base+10*this.stack(77)+(this.has(31)?32:0)+(this.has(34)?55:0)}
 get speed(){return min(465,this.p.speed*(1+.04*this.stack(75)+(this.mod===2?.18:0)+(this.has(41)?.1:0)+(this.has(52)?.12:0)+(this.p.rage>0?.16:0)+(this.has(64)&&this.p.hp<=this.maxhp*.7?.15:0)))}
 get grade(){return this.wave%5===0}
 get bossId(){return Math.floor((this.wave-1)/5)%4}
 get mode(){return this.endless?2:this.rush?1:0}
 get tier(){return this.endless?max(0,Math.floor((this.wave-1)/5)-3):0}
 get heat(){return max(0,this.wave-20)}
 get scene(){return this.endless?'无尽 '+this.wave+' 波':this.rush?'连战 '+(this.round+1)+'/8':'第 '+this.wave+' 波'}
 get foe(){return this.rush?this.order[this.round]:this.foes[this.bossId]}
 get last(){return this.rush?this.round===7:!this.endless&&this.wave===20}
 get head(){return this.endless?this.scene:this.rush?'第 '+(this.round+1)+' / 8 战':'第 '+this.wave+' / 20 波'}
 extend(){
 if(this.view!=='won'||this.rush||this.endless)return;
 this.endless=true;this.cleared=20;this.xp=min(this.xp,this.need-1);this.bridge.record?.(20,this.diff);
 if(this.skillSystem)this.prismCredits++;
 this.queue=this.skillSystem?['boss','anomaly','shop']:['boss','prism','anomaly','shop'];this.advance()
 }
 beginRush(){
 this.rush=true;this.wave=5;this.level=5;this.p.base+=12;this.p.hp=this.maxhp;this.gold=20;
 this.order=ids(4).flatMap(i=>rand()<.5?[i,i+4]:[i+4,i]);
 if(this.skillSystem){this.org.forEach(o=>o.star=2);this.org.push(Skills.create(this.who*10+2,2))}else{this.org[0].star=2;for(let id of drawN([2,4,6,7,8,9,11,13].filter(i=>!this.own(i)),2))this.org.push({id,star:2,cd:0})}
 this.queue=this.skillSystem?['evolve','launch']:['evolve','gene','launch'];this.advance()
 }
 get name(){return this.route===-1?beasts[this.who][0]:beasts[this.who][11][this.route][0]}
 get cfg(){return this.who*3+this.route}
 get dc(){return max(.42,2.45*(this.mod===0?.6:1)*(this.who===3?.75:this.who===6?.8:1)*(this.graft(20)?.5:1)*(this.evo(18)?1-.1*this.phase:1)*(this.graft(0)?.7:1)*(this.has(49)?.5:1)*(this.evo(0)?1-.12*this.phase:1))}
 get sc(){return max(1.05,[7.6,10,12,10,8,8,7,10,7.5,10,8.2,8.5,9][this.who]*(this.graft(22)?.5:1)*this.p.haste*(this.has(40)?.75:1)*(this.has(49)?.5:1))}
 // Rare traits use six replaceable slots. Basic stacks are separate and
 // derived stats are recalculated on read, never reapplied on restore.
 stack(i){return this.mutations[i]||0}
 mutate(i){
  if(!Number.isInteger(i)||i<basicStart||i>=genes.length||this.stack(i)>=genes[i][2])return false;
  this.mutations[i]=this.stack(i)+1;
  if(i===77)this.p.hp=min(this.maxhp,this.p.hp+10);
  return true
 }
 restoreMutations(saved){
  this.mutations={};
  for(let i=basicStart;i<genes.length;i++){
   const amount=saved?.[i];
   if(Number.isInteger(amount)&&amount>0)this.mutations[i]=min(amount,genes[i][2])
  }
  this.p.hp=min(this.maxhp,this.p.hp)
 }
 has(n){return n>=basicStart?this.stack(n)>0:this.gen.includes(n)&&this.jam!==n}
 own(n){return this.org.some(o=>o.id===n)}
 graft(n){return this.grafts.includes(n)}
 evo(n){return this.route>=0&&this.cfg===n}
 damage(){let p=this.p;return (this.field?.power>0?1.24:1)*(this.mod===3?1.5:1)*(1+p.atk+this.phase*.14+(this.has(22)?.18:0)+(this.has(25)?.65:0)+(this.has(27)?.75:0)+(this.has(56)?min(.6,Math.floor(this.gold/5)*.04):0)+.07*this.stack(79)+(this.graft(5)?.45:0)+(this.has(64)&&p.hp>this.maxhp*.7?.35:0)+(this.has(67)&&p.shield>0?.45:0))*(p.rage>0?1.55:1)*[1.23,1,.95][this.diff]}
 rate(){let p=this.p;return (this.mod===2?1.45:1)*(1+p.rate+(this.has(21)?.2:0)+.07*this.stack(80)+(this.graft(8)?.35:0)+(this.has(69)?.3:0)+(this.overdrive>0?.72:0)+(p.hp<this.maxhp/2&&this.has(24)?.55:0)+(p.rage>0?.67:0))*(this.has(25)?.82:1)}
 go(view){this.view=view;this.bridge.view(view)}
 sound(key){this.bridge.sound(key)}
 notice(s){this.bridge.note(s)}
 fxAt(e,color,r=42,life=.35,k='ring',to=null){if(this.fx.length<220)this.fx.push({x:e.x,y:e.y,c:color,r,k,d:life,t:life,to:to?{x:to.x,y:to.y}:null})}
 kickScreen(strength,direction){
 // Coalesce simultaneous hits. Damage to the hero can override a light kick.
 if(this.t<this.nextKick&&strength<5&&!(strength>=2.7&&this.lastKick<2.7))return;
 this.lastKick=strength;
 this.kickTime=this.t;this.kickAngle=direction;this.shake=strength;
 this.nextKick=this.t+(strength<2.7?.28:strength>=5?.24:.17)
 }
 contact(e,kind,crit,hero=false,block=false){
 const p=this.p,dx=e.x-p.x,dy=e.y-p.y;
 if(!hero&&dx*dx+dy*dy>760*760)return;
 const source=contactTypes[kind]||'ranged';
 const cue=hero?(block?'block':'hurt'):e.boss?'boss':crit?'crit':source;
 // Voice limits also exist at the mixer, in audio time. This first gate
 // prevents a single area attack from submitting dozens of identical hits.
 if(this.t>=(this.nextCue[cue]??0)){
 this.nextCue[cue]=this.t+(cue==='boss'?.115:cue==='crit'?.09:.056);
 this.sound(cue)
 }
 const close=source==='melee',big=hero||e.boss||crit||e.elite&&e.hp<=0;
 const dir=hero?this.incoming:Math.atan2(dy,dx);
 const stop=big?.066:close?.049:.032;
 // Only hold the contact pose. Movement, cooldowns, AI, attack windows
 // and the simulation clock remain live throughout these 32–66 ms.
 if(!hero&&this.t>=(e.nextPose??0)){
 e.struckAt=this.t;e.poseUntil=this.t+stop;e.nextPose=this.t+.135;
 e.strikeDir=dir;e.stagger=e.boss?1.6:big?4.5:close?3.4:2.4;
 if(close&&this.t>=this.nextPose){this.holdUntil=this.t+stop;this.nextPose=this.t+.14}
 }
 if(hero)this.kickScreen(block?3:6,dir);
 else this.kickScreen(e.boss&&e.hp<=0?5:big?3.8:close?2.7:1.95,dir);
 // Reserve headroom for player damage and boss impacts. The cap also
 // limits the number of sparks drawn when several nearby enemies die.
 if(!hero&&(this.impacts.length>=(e.boss?13:10)||this.t<(e.nextSpark??0)))return;
 if(hero&&this.impacts.length>=14)this.impacts.shift();
 if(!hero)e.nextSpark=this.t+.072;
 const r=hero?23:e.boss?48:e.elite?26:18;
 const color=hero?(block?'#92efff':'#ff6351'):crit?'#ffcb36':e.boss?'#ff974d':inkFx[kind]||'#ffe69f';
 this.impacts.push({x:e.x-(hero?0:Math.cos(dir)*r*.37),y:e.y-r*.84,
  at:this.t,life:big?.235:.17,dir,stop,color,big,close,hero,block,crit,
  seed:hero?this.t*7:e.uid*2.4,kind})
 }
 pop(e,s,c='#fff6da',size=17,critical=false){
 if(typeof s==='number'&&e.uid){
 let prev=e.label;
 if(prev&&prev.t>.48){
 prev.s+=s;prev.size=min(24,prev.size+1);
 if(critical){prev.critical=true;prev.c='#ffdd50';prev.size=24}
 return
 }
 }
 let text={x:e.x-14+rand()*28,y:e.y-(e===this.p?86:e.boss?103:36),s,c,size,t:.71,critical};
 if(this.texts.length<70){this.texts.push(text);if(typeof s==='number')e.label=text}
 }
 heal(n){
  const p=this.p;
  n=min(this.maxhp-p.hp,n*this.difficulty.heal);
  if(this.skillSystem&&this.diff>0&&this.view==='play')
   n=min(n,max(0,this.maxhp*(this.diff===1?.36:.23)-this.healSpent));
  if(n<=0)return;
  if(this.skillSystem&&this.diff>0&&this.view==='play')this.healSpent+=n;
  p.hp+=n;
  // A single piercing shot can drain dozens of enemies in one frame.
  const label=this.healLabel;
  if(label&&label.t>.45){
   label.total+=n;label.s='+'+Math.ceil(label.total)
  }else if(this.texts.length<70){
   this.pop(p,'+'+Math.ceil(n),'#8aff80');
   this.healLabel=this.texts[this.texts.length-1];this.healLabel.total=n
  }
 }
 shield(n){this.p.shield=min(this.maxhp*this.difficulty.shieldCap,this.p.shield+n*this.difficulty.shield)}
 tick(key,dt,gap,fn){let n=(this.clock[key]??.36)-dt;if(n<=0){n=gap;fn()}this.clock[key]=n}
 start(){
 this.bridge.save();this.clear();if(this.weapons)Weapons.reset(this);
 this.field=new Encounters();this.terrain=new Terrain(this.bossId);
 this.pulses=[];this.swing=0;this.nextArc=0;this.nextBloom=0;this.evading=0;this.cast=0;
 this.overdrive=0;this.sink=null;this.garden=null;this.shower=0;this.dodged=false;this.cache=null;this.found=false;this.t=0;this.limit=(30+(this.wave%5)*2)*(this.has(58)?.8:1);
 this.timer=this.grade?60:this.limit;this.wkills=0;this.combo=0;this.hits=0;this.bites=0;this.mateHits=0;this.split=0;this.lastHunt=0;this.spawnDelay=.18;this.revived=false;
 Object.assign(this.p,{x:this.grade?W/2-132:W/2,y:this.grade?H/2+68:H/2,ifr:1.55,dash:0,dcd:0,scd:0,rage:this.has(43)?5:0,walk:false,hit:0,r:this.has(34)?23:19});
 this.p.shield=min(this.p.shield,this.skillSystem&&this.diff>0?this.maxhp*this.difficulty.shieldCap:40);this.shield((this.has(30)?22:0)+(this.graft(1)?35:0)+(this.who===7?22:0)+(this.graft(17)?30:0)+(this.graft(10)?55:0)+(this.has(67)?40:0));this.org.forEach(o=>o.cd=.12);
 if(this.grade){this.boss=this.spawn(bossModel(this.foe),false,W/2+166,H/2-32);this.timer=60}
 for(let i=0;i<5+min(18,Math.floor(this.wave/3))+this.difficulty.bonus+min(5,Math.floor(this.wave/5))*Number(this.diff>0);i++)this.spawn();
 if(!this.grade){for(let j of [-1,1])this.spawn(5,false,this.p.x+231*j,this.p.y+116*j);if(this.skillSystem&&this.diff>0){for(let j of [-1,1])this.spawn(7,false,this.p.x+300*j,this.p.y+90*j)}}
 this.hazard=6.7;this.meteor=3;this.spiral=4.2;
 if(this.mod===5)for(let i=0;i<2;i++)this.ally(this.who,999,3,2.26);
 for(let i=0;i<this.extra+(this.mod===1?3:0)+min(5,Math.floor(this.tier/2))+(this.has(55)?1:0)+(this.wave%3===0?1:0);i++)this.spawn(null,true);this.extra=0;
 if(!this.skillSystem)this.org.forEach((o,slot)=>{
 if([3,11].includes(o.id))for(let k=0;k<1+Number(this.has(16));k++)
 this.ally(o.id===3?3:4,999,o.id,Math.pow(1.64,o.star-1),null,slot)
 });
 if(this.graft(14))for(let j=0;j<2;j++)this.ally(23,999,11,1.23);
 if(this.pet>=0)this.ally(this.pet,999,20+this.pet,1+(this.petLv-1)*.52);
 for(let i=0;i<Number(this.has(10))+Number(this.has(15))+Number(this.has(16))+(this.graft(2)?2:0);i++)this.ally(this.graft(2)?4:this.who,999,3,.83);
 if(this.has(12)){this.ally(this.who,12);this.ally(this.who,12)}
 this.queue=[];this.go('play');this.sound('begin');this.notice((this.grade?bossNames[this.foe]+' 来袭！':(this.mod>=0?anomalies[this.mod][0]:worlds[this.bossId])+'  ·  '+this.scene)+(this.skillSystem&&this.weapons.length&&(this.rush?this.round===0:this.wave===1)?' · 起始武器 '+Weapons.book[this.weapons[0].id].name:''))
 }
 // Sample the playable annulus even from a corner. Avoid the old
 // opposite-edge fallback and its multi-second empty pursuit.
 spawnPoint(near=326,far=600){
 for(let i=0;i<12;i++){
 let pos=offset(this.p,rand()*tau,near+rand()*(far-near));
 if(pos.x>=X&&pos.x<=W-X&&pos.y>=Y&&pos.y<=H-Y)return pos
 }
 return offset(this.p,angle(this.p,{x:W/2,y:H/2}),near)
 }
 spawn(id=null,elite=false,x,y){
 if(this.en.length>98)return;
 if(id==null){let list=[5,5,6,6];if(this.wave>=2||this.skillSystem&&this.diff>0)list.push(7, ...(this.skillSystem&&this.diff===2?[7]:[]));if(this.wave>=4)list.push(8);if(this.wave>=7)list.push(9,9);id=rand()<.245?23+this.bossId:choice(list)}
 if(x==null)({x,y}=this.spawnPoint(this.difficulty.near,this.difficulty.far));
 x=clamp(x,X,W-X);y=clamp(y,Y,H-Y);
 let boss=id>=10&&id<23,k=boss?this.bossId:id>=23?id-18:id-5,n=min(20,this.wave),mode=[.76,1+n*.027,1.48+n*.055][this.diff],hp=mode*(boss?[1960,5650,11900,21500][k]:(14+n*2.7+n*n*.23)*[.79,1.22,.92,1.4,1.11,.83,1.03,1.32,.85][k]*(elite?2.45:1));
 if(!boss)hp*=this.difficulty.mobHP;
 if(this.heat>0){
 // New chapters revisit the same arenas, while threat always increases.
 let h=this.heat;
 hp*= (boss?21500/[1960,5650,11900,21500][k]:1)*endurance(h,boss);
 }
 if(this.mod===5)hp*=1.3;
 if(boss&&!this.rush)hp*=[1,1.37,1.74][this.diff];
 if(boss&&this.rush)hp*=[1.04,1.56,1.12,1.58,1.18,1.57,1.27,1.62][this.round];
 let e={id,x,y,uid:++this.uid,r:boss?46:elite?24:15,hp,max:hp,boss,elite,speed:(boss?50+k*7:[74,52,48,42,93,79,57,77,81][k]+n*2.65)*this.difficulty.speed*(.9+rand()*.21),act:boss?2.2:1+rand()*3,blink:0,slow:0,burn:0,venom:0,charge:0,vx:0,vy:0,mark:elite?roll(4):-1,step:0};
 if(this.heat>0)e.speed*=1+min(.42,this.heat*.009);
 if(!boss&&this.mod===2)e.speed*=1.3;
 if(e.mark===0)e.hp=e.max*=1.33;if(e.mark===1)e.speed*=1.31;this.en.push(e);return e
 }
 closest(a,range=1e4,exclude=null){let best=null;for(let e of this.en){if(e.hp<=0||exclude?.includes(e.uid))continue;let d=(a.x-e.x)**2+(a.y-e.y)**2;if(d<range*range){range=Math.sqrt(d);best=e}}return best}
 dense(){let center=this.closest(this.p),count=0;for(let e of this.en.slice(0,20)){let n=this.en.reduce((a,j)=>a+((e.x-j.x)**2+(e.y-j.y)**2<10900),0);if(n>count){count=n;center=e}}return center||this.p}
 rage(n){let p=this.p;if(p.rage>0)return;p.fury+=n*(this.has(23)?1.55:1);if(p.fury>=100){p.fury=0;p.rage=this.has(28)?9:5;this.fxAt(p,'#ffb424',192,.65);this.sound('power');this.notice('奶凶暴走！');if(!this.who)this.radial(p,15,34,0);if(this.who===1)this.heal(26);if(this.who===2)this.shield(35);if(this.who===3)for(let i=0;i<3;i++)this.ally(3,6);if(this.who===4)this.blast(p,226,70,'#49fda5');
 if(this.who===5)this.radial(p,19,46,8,{pierce:3});if(this.who===6){this.chain(p,10,66);p.dcd=0}if(this.who===7)this.shield(46);
 if(this.who===8){this.heal(24);this.blast(p,188,96,'#69fefe',10)}if(this.who===9)this.seekers(9,46,3);
 if(this.who===10){this.ally(10,5,30,1.35);this.shield(11)}
 if(this.who===11){this.heal(17);this.blast(p,152,37,'#8befff',8,141)}
 if(this.who===12)this.radial(p,8,29,4,{leaf:true,seek:true,v:413});
 if(this.has(65))this.blast(p,hyp(W,H),96,'#ffa525')}}
 hit(e,n,kind=-1,fromAlly=false){
 if(!e||e.hp<=0||this.view!=='play')return;
 let p=this.p,d=n*this.damage()*(this.has(29)&&e.boss?1.65:1);let primary=kind!==-1;
 if(fromAlly){d*=(this.has(11)?1.4:1)*(this.has(19)?2:1);if(this.has(14)){e.slow=1.6;e.burn=2}this.mateHits++;if((this.has(15)||this.own(5)&&(this.own(3)||this.own(11)))&&this.mateHits%6===0)this.heal(2)}
 if(this.who===5&&e.slow>0)d*=1.3;
 if(this.who===8&&e.hp<e.max*.4)d*=1.6;
 if(this.graft(15)&&e.slow>0)d*=1.35;
 if(this.graft(18)&&dist(p,e)<180)d*=1.55;
 if(this.graft(23)&&e.boss)d*=1.45;
 if(this.graft(15)&&primary)e.slow=1.8;
 // Rage already includes 1.55× in damage(). Never compound it with a roll.
 const chance=primary?this.stack(76)*.06:0;
 const crit=primary&&(p.rage>0||chance>0&&rand()<chance);
 if(crit&&p.rage<=0)d*=1.55;
 if(primary){
 if(kind===7)this.terrain.trigger(this,e,true);
 if(kind===0||this.who===0)this.terrain.trigger(this,e,false)
 }
 if(kind===1)e.venom=2.1;
 if(kind===8)e.slow=2;
 if(kind===0||primary&&this.who===0){e.burn=2;e.fire=max(e.fire||0,n*.14)}
 if(kind===5&&++this.bites%2===0)this.heal(2);
 if(primary&&this.has(24)&&p.hp<this.maxhp*.5&&this.hits%5===4)this.heal(1.4);
 if(e.boss){
 let r=.35+min(.65,this.t*.048);
 d*=r;
 if(e.guard>0)d*=.16;
 else if(e.hp>e.max*.5&&e.hp-d<=e.max*.5){e.guard=2.7;e.act=min(e.act,.64);this.fxAt(e,'#ff4e3a',153,.67);this.radial(e,14,18,14,{bad:true,v:192});this.notice(this.skillSystem?'首领金甲 · 冲刺穿过首领可破甲':'首领暴怒 · 留意弹幕')}
 }
 // Only direct, non-companion attacks drain. Ignore excess overkill,
 // execute bonuses and secondary effects, then apply normal healing limits.
 const drain=primary&&!fromAlly?this.stack(73):0;
 if(drain&&p.hp>0&&d>0)this.heal(min(e.hp,d)*drain*.01);
 e.hp-=d;e.blink=.106;
 if(this.has(29)&&!e.boss&&e.hp<e.max*.35)e.hp=0;
 if(d>0&&(primary||n>18||e.boss&&e.hp<=0))this.contact(e,kind,crit);
 if(primary||n>18){
 const mark=crit&&this.t>=this.nextMark;
 if(mark)this.nextMark=this.t+.24;
 this.pop(e,Math.round(d),crit?'#ffdd50':d>66?'#ffe25f':'#fff9e9',mark?24:d>66?21:15,mark)
 }
 if(e.hp<=0){this.kills++;this.wkills++;this.rage(e.elite?(this.has(65)?33:9):1.6);
 if(e.elite&&this.mod===1){this.heal(12);this.gold+=8;this.pop(p,'+8 金','#ffea77')}
 if(this.has(71)&&this.wkills%20===0){this.gold+=5;this.heal(5);this.pop(p,'+5 金','#ffdf61')}
 if(this.has(54)&&this.quest>=0&&this.kills-this.quest>=80){this.quest=-2;this.p.atk+=.3;this.gold+=45;this.notice('悬赏完成！ +45 金 · 伤害提升 30%')}
 if(!this.rush)this.drops.push({x:e.x,y:e.y,amt:e.boss?20:e.elite?7:this.difficulty.xp,age:0});this.fxAt(e,inkFx[kind]||'#fff3a4',e.boss?105:28,.36,'dust');if(this.who===1&&this.wkills%12===0)this.heal(3);
 if(e.mark===2)for(let j of [-1,1])this.spawn(5,false,e.x+22*j,e.y);
 if(!this.skillSystem&&e.burn>0&&this.has(6))this.blast(e,82,24,'#ff8b38');
 }
 if(primary){
 this.hits++;
 if(this.who===10&&this.hits%5===0){
  e.slow=max(e.slow,1.6);this.shield(3);this.honeyGlow=this.t+.38;
  this.fxAt(e,'#ffbf30',36,.29)
 }
 if(this.who===9&&this.hits%7===0)this.aura(e,88,42,12,.1,.32);
 if(this.has(60)&&this.hits%8===0){this.blast(e,93,37,'#ff9a42');for(let v of this.en)if(dist(v,e)<93)v.slow=1.8}
 if(this.has(61)&&!e.zapped){e.zapped=true;this.fxAt({x:e.x-18,y:e.y-164},'#5bf3ff',3,.21,'bolt',e);this.hit(e,26)}
 if(this.has(68)&&this.hits%10===0)this.seekers(2,21,2);
 if(e.venom>0&&e.burn>0&&!(e.react>0)){e.react=.9;this.react(e,0)}
 if(kind===7&&(e.slow>0||e.freeze>0)&&!(e.frost>0)){e.frost=.8;this.react(e,1)}
 if(!this.skillSystem&&this.has(0)&&this.hits%5===0)this.blast(e,79,18,'#ff9827');
 }
 }
 react(e,k){
 // Secondary hits are neutral. Bound the cascades in a dense pack.
 if(k&&this.t>=this.nextArc){
 this.nextArc=this.t+.72;
 let start=e,seen=[e.uid];
 for(let i=0;i<3;i++){
 let v=this.closest(start,172,seen);if(!v)break;
 seen.push(v.uid);v.slow=max(v.slow,1.25);
 if(!v.boss)v.freeze=max(v.freeze||0,.38);
 this.fxAt(start,'#92f9ff',3,.25,'bolt',v);
 this.hit(v,24-4*i);start=v
 }
 }else if(!k&&this.t>=this.nextBloom){
 this.nextBloom=this.t+1.8;
 this.aura(e,112,7,1,1.42,.16)
 }
 this.blast(e,105,k?37:30,k?'#74f8ff':'#ffb645');this.pop(e,k?'碎冰':'爆燃',k?'#b9ffff':'#ffd468',19);if(!this.discovery.includes(k)){this.discovery.push(k);this.notice('发现联动 · '+lore[k][0])}}
 blast(a,r,d,c,k=-1,knock=0){this.fxAt(a,c,r,.38);for(let e of this.en){if(e.hp<=0||dist(a,e)>r+e.r)continue;this.hit(e,d,k);if(knock&&!e.boss){let t=angle(a,e);e.vx=cos(t)*knock;e.vy=sin(t)*knock}}}
 hurt(n,enemy){
 let p=this.p;if(p.ifr>0||p.dash>0||p.rage>0&&this.has(28)&&(!this.skillSystem||this.diff===0)||this.view!=='play')return;
 // Passive evasion never triggers the rewards reserved for dash timing.
 const avoid=this.stack(72)*.03;
 if(avoid>0&&rand()<avoid){
  p.ifr=this.difficulty.ifr;this.pop(p,'闪避','#abfcff',20);this.fxAt(p,'#abfcff',48,.24);return
 }
 let arm=p.arm+.03*this.stack(78)+(this.evo(22)?.08*this.phase:0)+(this.graft(19)?.18:0)+(this.has(33)?.14:0)+(this.has(19)?.18:0)+(this.evo(1)?this.phase*.095:0)+(this.evo(7)?min(this.phase*.12,this.gold*.005):0);
 n*=(1+.018*min(this.heat,40)+.009*max(0,this.heat-40))*(this.mod===3?1.35:1)*this.difficulty.damage*(1-min(this.skillSystem&&this.diff>0?(this.diff===1?.46:.34):.73,arm))*(this.has(27)?1.3:1)*(this.graft(5)?1.15:1)*(this.skillSystem&&this.diff>0&&p.rage>0&&this.has(28)? .72:1);
 let s=min(p.shield,n*(this.skillSystem&&this.diff>0?(this.diff===1?.67:.48):1));p.shield-=s;n=Math.ceil(n-s);p.hp-=n;p.hit=.26;p.ifr=this.difficulty.ifr;
 this.incoming=enemy?angle(enemy,p):Math.atan2(-p.dy,-p.dx);
 this.contact(p,-1,false,true,n===0);this.pop(p,n?('−'+n):'格挡',n?'#ff8c8a':'#abfcff',23);this.rage(8);
 if(enemy?.mark===3)enemy.hp=min(enemy.max,enemy.hp+n*2);
 if(this.who===7)this.blast(p,149,33,'#7aff9a',6,314);
 if(this.graft(17)){this.blast(p,155,41,'#abecff',8);for(let e of this.en)if(!e.boss&&dist(e,p)<156)e.freeze=1.1}
 if(this.evo(22))this.radial(p,8+this.phase*3,36,6,{pierce:1});
 if(this.has(35))for(let i=0;i<(this.has(34)?3:1);i++)this.ally(this.who,6);
 if(this.has(37)){this.radial(p,14,32,9);this.blast(p,123,40,'#ffda67')}
 if(this.has(17))this.seekers(4,38,1);if(this.evo(14))this.seekers(this.phase+2,29,4);
 if(p.hp<=0){if(this.has(38)&&!this.revived){this.revived=true;p.ifr=2.8;p.hp=this.maxhp*.65;this.notice('破茧重生！');this.blast(p,189,72,'#90ffb2',-1,300)}else{p.hp=0;this.finish(false)}}
 }
 fire(a,theta,d,k=4,opts={}){if(this.shots.length>380)return;let bad=!!opts.bad;
 const q={x:a.x,y:a.y,theta,d,k,v:bad?185:465,r:bad?8:k==2?10:6,t:bad?5.8:1.54,pierce:0,bounce:0,seek:!bad&&this.has(44),seen:[],...opts};
 // Add to the projectile's own counts. Explicit skill values used to erase
 // these traits (even the bounce skill lost the extra bounces).
 if(!bad&&!q.blast){if(this.has(44))q.pierce++;if(this.has(42))q.bounce+=2}
 this.shots.push(q)
 }
 radial(a,n,d,k=9,opts={}){let t=rand()*tau;for(let j=0;j<n;j++)this.fire(a,t+j*tau/n,d,k,opts)}
 seekers(n,d,k){this.radial(this.p,n,d,k,{seek:true,v:373,ally:true,t:2.1})}
 aura(pos,r,d,k=1,time=3,wait=0,ally=false){this.circles.push({x:pos.x,y:pos.y,r,d,k,t:time,wait,gap:0,ally})}
 chain(pos,n,d,ally=false){let seen=[],a=pos;for(let j=0;j<n;j++){let e=this.closest(a,j?250:448,seen);if(!e)break;this.fxAt(a,'#91fbff',3,.24,'bolt',e);seen.push(e.uid);this.hit(e,d,7,ally);a=e}}
 ally(id,t,k=3,mul=1,pos=null,slot=-1){if(this.allies.length>=22)return;let a=rand()*tau;this.allies.push({id,t,k,mul,a,slot,...(pos||offset(this.p,a,65)),cd:.1,still:!!pos})}
 // Keep two slots reserved for the rainbow gene even in a full summon build.
 summonParadise(){
  this.allies=this.allies.filter(a=>a.t>0);
  while(this.allies.length>22){
   const old=this.allies.findIndex(a=>a.paradise);
   if(old<0)break;
   this.allies.splice(old,1)
  }
  const theta=rand()*tau,p=this.p;
  for(let i=0;i<2;i++){
   const a=theta+i*pi,loc=offset(p,a,112);
   const clone={id:this.who,t:8,k:3,mul:2,a,slot:-1,x:clamp(loc.x,X,W-X),y:clamp(loc.y,Y,H-Y),cd:.1,still:false,paradise:true};
   this.allies.push(clone);this.fxAt(clone,'#77fce8',64,.6)
  }
  this.notice('灵兽乐园 · 分身 ×2')
 }
 turret(pos,t=6,mul=1){this.ally(2,t,13,mul,{x:pos.x,y:pos.y})}
 reloadAttacks(){
  this.org.forEach(o=>o.cd=0);
  this.weapons?.forEach(o=>o.cd=0)
 }
 dash(){
 let p=this.p;if(this.view!=='play'||p.dcd>0)return;
 p.dcd=this.dc;p.dash=.197;p.ifr=max(p.ifr,.32);p.ax=p.dx;p.ay=p.dy;this.dashHit.clear();this.perfect=false;
 this.sound('dash');this.fxAt(p,'#b4fcff',54,.31);
 if(this.who===11)this.waterDrop={x:p.x,y:p.y,ready:this.t+.28,expires:this.t+4};
 if(this.has(66))this.shield(6);
 if(this.graft(13))this.radial(p,12,22,1,{pierce:1});
 if(this.graft(20))this.blast(p,157,51,'#ffae5a',6);
 if(this.who===6)this.chain(p,6,38);
 if(this.evo(16))this.shield(3+this.phase*2);
 if(this.evo(18))this.seekers(2+this.phase,27,7);
 if(this.evo(24))this.bite();
 if(this.has(46))this.reloadAttacks();
 if(this.evo(11))for(let j=0;j<this.phase;j++)this.ally(3,5,3,1,offset(p,tau*j/this.phase,24))
 }
 dodge(){if(this.perfect)return;this.perfect=true;this.dodged=true;this.evading=.42;
 // A perfect dash fills the three set pips. No free attack or repeat proc
 // while the dash is still touching projectiles.
 if(this.weapons)for(let i=0;i<3;i++)if(Weapons.count(this,i)>=2){
  this.weaponBeats[i]=3;this.primedUntil=this.t+.6;break
 }
 if(this.has(66))this.heal(6);if(this.mod===4){this.heal(10);this.shield(12)}this.rage(30);this.p.ifr=.67;this.pop(this.p,this.primedUntil>this.t?'完美闪避 · 蓄能':'完美闪避','#ffe869',22);this.blast(this.p,137,32,'#d7fafd',-1,185);if(this.has(26)){this.p.scd=0;this.purge()}}
 purge(){this.shots=this.shots.filter(q=>!q.bad);this.fxAt(this.p,'#c7ffff',382,.48)}
 bite(){let p=this.p;this.blast(p,171,43+18*this.phase,'#fc8072',5);if(this.closest(p,192))this.heal(2+this.phase)}
 tryAutoSkill(){
  if(this.view!=='play'||!this.bridge.autoSkill||this.p.scd>0)return;
  if(this.grade?this.boss?.hp<=0:this.timer<=0)return;
  if(this.closest(this.p,skillReach[this.who]))this.skill()
 }
 skill(){
 let p=this.p;if(this.view!=='play'||p.scd>0)return;this.cast=.56;p.scd=this.sc;p.ifr=max(p.ifr,.34);
 this.pop(p,beasts[this.who][5],'#ffe679',21);this.sound('power');this.kickScreen(4,Math.atan2(p.dy,p.dx));
 switch(this.who){
 case 0:this.blast(p,214,78,'#ff8635',0,404);this.radial(p,18,36,0,{pierce:2,r:10});break;
 case 1:for(let i=0;i<5;i++)this.aura(offset(p,i*tau/5,121),104,19,1,4.6);this.heal(20);this.blast(p,158,38,'#ca87ec',1);break;
 case 2:for(let s of [-1,1])this.turret(offset(p,s==1?0:pi,48),8,1.8);this.blast(p,124,39,'#9ccfff',7,194);break;
 case 3:for(let i=0;i<3;i++)this.ally(3,7,3,1.68);p.ifr=1.25;break;
 case 4:this.aura(p,233,17,14,3);this.blast(p,229,51,'#65ffe8',4);for(let e of this.en)if(!e.boss&&e.hp>0&&dist(e,p)<231&&e.hp/e.max<.55){this.hit(e,1000);this.heal(4)}if(this.evo(14))this.seekers(this.phase+3,28,4);break;
 case 5:this.shield(18);this.blast(p,276,45,'#acfcff',8);this.radial(p,16,35,8,{pierce:3,v:408,r:9});
 for(let e of this.en)if(dist(e,p)<280)e.freeze=e.boss?.6:2.6;break;
 case 6:p.dcd=0;this.overdrive=4;this.chain(p,11,76);this.blast(p,169,39,'#fffa8c',7,205);break;
 case 7:this.shield(32);p.ifr=1.39;for(let j=0;j<8;j++)this.aura(offset(p,j*pi/4,130),58,32,12,.1,.23);
 this.blast(p,163,64,'#70ffba',6,252);break;
 case 8:{let count=this.en.filter(e=>dist(e,p)<223&&e.hp>0).length;
 this.aura(p,226,24,14,2.46);this.blast(p,223,78,'#60f8ff',10);this.heal(min(27,count*3));if(this.evo(24))this.bite();break}
 case 9:{this.purge();let a=this.dense();for(let j=0;j<7;j++)this.aura(j?offset(a,j*pi/3,118):a,99,55,12,.1,.21+j*.143);break}
 case 10:{
  const target=this.closest(p,520)||offset(p,Math.atan2(p.dy,p.dx),145);
  for(let j=0;j<8;j++){
   const start=offset(target,tau*j/8,127);
   start.x=clamp(start.x,X,W-X);start.y=clamp(start.y,Y,H-Y);
   this.fire(start,angle(start,target),27,9,{seek:true,pierce:2,r:8,v:452,sting:true})
  }
  this.fxAt(target,'#ffcb4f',127,.36);break
 }
 case 11:{
  const target=this.closest(p,460)||p;
  this.blast(target,171,68,'#87f8ff',8);
  for(const e of this.en)if(dist(e,target)<172)e.freeze=max(e.freeze||0,e.boss?.44:1.3);
  this.plant('tide',target,.62,195);break
 }
 case 12:
  for(let j=0;j<3;j++)this.plant('vine',p,.06+.32*j,115+j*70);
  break
 }
 if(this.mod===5)this.heal(10);if(this.graft(16))this.radial(p,19,56,8,{pierce:2});
 if(this.has(63))this.summonParadise();
 if(this.has(69))this.reloadAttacks();
 if(this.has(13))this.ally(3,7);if(this.has(36))this.shield(22);if(this.graft(3))this.purge()
 }
 // A shared pose may play at most once per beat. Each actual socket
 // animates independently, including attacks from the two hatchling types.
 attackPose(slot,k,theta){
 this.pulses[slot]=this.t;
 if(this.swing<.08){this.swing=.24;this.strike=theta;this.weaponKind=k}
 }
 weapon(o,dt,slot){
 if(this.skillSystem&&o.skill!==undefined){Skills.cast(this,o,dt,slot);return}
 let k=o.id,p=this.p,close=[0,5,6,10].includes(k),m=this.has(20)&&close?1.25:1,
 range=([174,404,492,0,490,123,137,460,469,345,169,0,337,540,435][k]||0)*m;
 o.cd-=dt*this.rate();if(o.cd>0||!range)return;
 let e=this.closest(p,range+12);if(!e)return;let a=angle(p,e),power=Math.pow(1.64,o.star-1)*(this.has(48)&&parts[k][5]===4?1.35:1),d=parts[k][3]*power*(this.has(20)&&close?1.45:1);
 this.attackPose(slot,k,a)
 if(k===0)this.terrain.trigger(this,offset(p,a,min(90,dist(e,p))),false);
 o.cd=parts[k][2];let shoot=(t,opts={})=>{if(this.has(47))for(let j of [-1,1])this.fire(p,t+.081*j,d*.8,k,opts);else this.fire(p,t,d,k,opts)};
 if(k===0){this.fxAt(p,inkFx[0],range,.29,'fan',{x:e.x,y:e.y});for(let j of this.en)if(dist(j,p)<=range+j.r&&cos(a-angle(p,j))>.37)this.hit(j,d*1.25,k);
 for(let i of this.has(7)?[-.29,0,.29]:[0])this.fire(p,a+i,d*.69,k,{t:.53,pierce:2,r:9,v:403})}
 if(k===1)this.aura(e,91,d,1,2.77);
 if(k===2)shoot(a,{blast:72});if(k===4)shoot(a,{bounce:2});
 if(k===5||k===6||k===10){this.blast(p,range,d,inkFx[k],k,k===10?262:0)}
 if(k===6&&this.own(9)){
  for(const step of [-.33,0,.33])this.fire(p,a+step,d*.47,9,{pierce:2,v:580});
  this.discoverLink(5,'旋刃飞棘')
 }
 if(k===7)this.chain(p,4,d);
 if(k===8){shoot(a,{pierce:2});}
 if(k===9)this.radial(p,12,d,9,{pierce:1});
 if(k===12)this.aura(e,127,d,k,.15,.65);
 if(k===13)this.turret(p,6.1,power);
 if(k===14)this.aura(e,139,d,14,2)
 }
 discoverLink(id,name){
  if(this.discovery.includes(id))return;
  this.discovery.push(id);this.notice('发现联动 · '+name)
 }
 plant(type,point,delay,r,dir=0){
  if(this.sprouts.length>=14)return;
  this.sprouts.push({type,x:clamp(point.x,X,W-X),y:clamp(point.y,Y,H-Y),
   born:this.t,at:this.t+delay,r,dir})
 }
 // Delayed effects live on simulation time. No timers run in menus or films.
 meadow(dt,moved){
  const p=this.p,u=this.phase,nearest=this.closest(p,505);
  if(this.who===11&&this.waterDrop){
   const z=this.waterDrop;
   if(this.t>=z.expires)this.waterDrop=null;
   else if(this.t>=z.ready&&p.dash<=0&&dist(z,p)<42){
    this.waterDrop=null;this.heal(6);this.blast(z,136,29,'#6de6fc',8,164);this.sound('collect')
   }
  }
  if(this.who===12){
   const gap=this.evo(38)?310-37*u:310;
   this.leafSteps=min(gap+25,this.leafSteps+moved);
   if(nearest&&this.leafSteps>=gap){
    this.leafSteps-=gap;
    const toward=angle(p,nearest);
    for(const side of [-1,1])this.fire(p,toward+side*.42,22,4,
      {leaf:true,moon:this.evo(38),seek:true,v:422,pierce:1});
    if(this.evo(36))this.plant('bud',p,.51,46)
   }
  }
  for(let i=this.sprouts.length-1;i>=0;i--){
   const z=this.sprouts[i];if(this.t<z.at)continue;
   this.sprouts.splice(i,1);
   switch(z.type){
    case 'bud':this.radial(z,2+u,23,4,{leaf:true,seek:true,v:345});this.fxAt(z,'#ffafbf',65);break;
    case 'vine':
     this.blast(z,z.r,44,'#99ff92',6);
     for(const e of this.en)if(e.hp>0&&dist(e,z)<z.r+e.r){
      e.slow=max(e.slow,1.7);if(!e.boss)e.freeze=max(e.freeze||0,.72)
     }break;
    case 'thorn':this.blast(z,z.r,24+u*9,'#8cdc61',6,164);break;
    case 'tide':this.blast(z,z.r,66,'#83efff',8,371);break;
    case 'lamp':this.chain(z,2+u,26+u*5);this.fxAt(z,'#9ccaff',z.r);break
   }
  }
 }
 spec(dt){
 let p=this.p,u=this.phase,r=this.cfg,a=this.closest(p),t=a?angle(p,a):0;
 let every=(key,n,fn)=>this.tick(key,dt,n,fn);
 if(!this.skillSystem&&this.route>=0)switch(r){
 case 0:if(p.dash>0)every('path',.055,()=>this.aura(p,59+12*u,18,0,2.4));else this.clock.path=0;break;
 case 1:every('armor',.59,()=>this.blast(p,101+u*13,12+u*6,'#ed782d',0));break;
 case 2:every('tri',1.33-.184*u,()=>{for(let j=-1;j<2;j++)this.fire(p,t+j*.45,18+u*7,0,{pierce:u===3?2:0,r:9})});break;
 case 3:every('flowers',3.4,()=>{this.radial(p,6+3*u,26,1);this.heal(u*2)});break;
 case 4:every('veil',1.01,()=>this.aura(p,87+30*u,13+u*3,1,2.04));break;
 case 5:every('spores',1.85,()=>this.radial(p,u+2,29,1,{seek:true,blast:58,ally:true}));break;
 case 6:every('siege',2.45,()=>{let e=this.dense();for(let j=0;j<u;j++)this.fire(p,angle(p,e)+.155*(j-1),45,2,{blast:118,r:13,seek:true})});break;
 case 7:every('fists',1,()=>this.blast(p,150,28+14*u,'#ffee83',6,104));break;
 case 8:every('arc',1.3,()=>this.chain(p,2+2*u,22+5*u));break;
 case 9:every('hunt',1.39,()=>{this.seekers(2+u,20,3);if(this.wkills>this.lastHunt)this.heal(u);this.lastHunt=this.wkills});break;
 case 10:this.orbs(1+u,dt,3);break;
 case 12:every('frost',2.48,()=>{this.radial(p,6+2*u,30,8);this.blast(p,135+u*16,24,'#c2fffa',8);for(let e of this.en)if(dist(p,e)<135+u*16)e.freeze=.74});break;
 case 13:every('rain',2.4,()=>this.radial(p,4+u*3,29,9,{pierce:1}));break;
 }
 if(!this.skillSystem&&this.route>=0)switch(r){
 case 15:every('icefan',1.27,()=>{for(let i=-u;i<=u;i++)this.fire(p,t+i*.172,23+u*4,8,{pierce:3,r:8})});break;
 case 16:if(p.dash>0)every('iceslide',.051,()=>this.aura(p,67+u*12,13+u*3,8,3));else this.clock.iceslide=0;break;
 case 17:every('flamefox',1.46,()=>{this.seekers(u+1,25,8);if(++this.shower%4===0)this.heal(u*3)});break;
 case 19:every('hook',1.73-u*.176,()=>{if(this.closest(p,166))this.rage(4);this.blast(p,154+14*u,43+17*u,'#ffe55b',7,215)});break;
 case 20:every('rail',1.42,()=>{for(let s of [-1,1])this.fire(offset(p,t+pi/2,23*s),t,36+12*u,7,{blast:88,v:600,r:11,seek:true})});break;
 case 21:every('bamboo',2.54,()=>this.aura(this.dense(),109+u*24,14+6*u,8,2.76));break;
 case 23:every('lotus',1.17,()=>{if(++this.shower%2===0){this.heal(u*2);this.fxAt(p,'#7effaf',110)}else this.radial(p,10+u*4,41,9,{pierce:1})});break;
 case 25:every('surf',1.63-u*.17,()=>this.blast(p,198+u*8,36+19*u,'#8efffd',8,224));break;
 case 26:every('vortex',2.37,()=>this.aura(this.dense(),126+u*29,18+6*u,14,2.62));break;
 case 27:every('starlight',1.35,()=>this.radial(p,2+u,22,3,{seek:true,bounce:1+u}));break;
 case 28:every('spirit',5,()=>this.ally(9,7+u,3,1.4+.61*u));break;
 case 30:every('workers',4.1,()=>this.ally(10,4.5+u*1.35,30,1+u*.28));break;
 case 31:if(a)every('lance',1.68,()=>{
  for(let i=0;i<=u;i++)this.fire(offset(p,t+pi/2,(i-u/2)*17),t,28+u*4,9,
   {pierce:2+u,r:9,v:628,sting:true})
 });break;
 case 32:every('amber',1.94,()=>{
  let stored=0;
  for(const q of this.shots)if(q.bad&&q.t>0&&dist(q,p)<151&&stored<2+u){q.t=0;stored++;this.shield(3)}
  this.fxAt(p,'#ffce49',151);
  this.radial(p,3+u+stored,22+3*u,9,{seek:true,v:454,sting:true})
 });break;
 case 33:every('song',2.35,()=>{
  const r=155+u*28;if(this.closest(p,r))this.heal(u+1);
  this.blast(p,r,32+u*11,'#ffabce',8)
 });break;
 case 34:if(a)every('boomerang',1.8-.15*u,()=>{
  for(let j=-1;j<=1;j+=2)this.fire(p,t+j*.125,24+9*u,8,
    {blade:true,turn:this.t+.48,pierce:12,r:14,v:514,t:1.7})
 });break;
 case 35:if(a)every('lure',2.56,()=>{
  const r=105+u*23;this.aura(a,r,11+u*4,14,1.28);this.plant('lamp',a,1.16,r)
 });break;
 case 37:if(a)every('antlers',1.75-.1*u,()=>{
  for(let j=0;j<3;j++)this.plant('thorn',offset(p,t,67+104*j),.1+.13*j,71+u*8,t)
 });break;
 case 29:every('dream',3.8,()=>{this.aura(p,163+15*u,16+u*6,1,3.6);this.garden={x:p.x,y:p.y,end:this.t+3.6};});if(this.garden?.end>this.t&&dist(p,this.garden)<163+15*u)every('dreamHeal',.8,()=>this.heal(1+u));break
 }
 if(this.graft(9))every('comet',3,()=>this.seekers(7,41,3));
 if(this.graft(11))every('regen',4,()=>this.heal(8));
 if(this.graft(19))every('buff',6,()=>this.shield(12));
 if(this.graft(21))every('suck',2.4,()=>this.aura(this.dense(),201,36,14,2.52));
 if(!this.skillSystem&&this.has(1))every(1,4,()=>this.radial(p,8,19,8));
 if(!this.skillSystem&&this.has(2))every(2,1.1,()=>this.blast(p,123,12,'#ffc471',0));
 if(!this.skillSystem&&this.has(3))every(3,3,()=>this.chain(p,4,21));
 if(!this.skillSystem&&this.has(4)&&a)every(4,1.95,()=>this.aura(a,117,11,1,3));
 if(!this.skillSystem&&this.has(5))every(5,1.48,()=>{if(a)this.hit(a,19,8);this.chain(p,3,21)});
 if(!this.skillSystem&&this.has(7)&&!this.own(0))every(7,1.42,()=>{for(let j=-1;j<=1;j++)this.fire(p,t+j*.26,25,0)});
 if(!this.skillSystem&&this.has(8))every(8,2,()=>{this.blast(p,222,21,'#89eaff',8);this.chain(p,8,36);this.radial(p,11,29,0)});
 if(!this.skillSystem&&this.has(9))this.orbs(3,dt,0);
 if(this.has(18))every(18,6,()=>{if(this.split++<6)this.ally(this.who,999)});
 if(this.has(32))every(32,3,()=>this.heal(3));
 const recovery=this.stack(74);
 if(recovery){
  this.clock.mending??=3;
  every('mending',3,()=>this.heal(2*recovery))
 }
 if(this.has(39))every(39,3,()=>{this.heal(8);this.aura(p,205,20,1,3)});
 if(this.has(45))every(45,5,()=>this.turret(p,5.5));
 if(this.has(59))every(59,3,()=>this.radial(p,17,24+min(57,this.gold*.65),9));
 if(this.graft(4))every('fade',7,()=>p.ifr=1.5);
 if(this.graft(6))every('bomb',3,()=>{let e=this.dense();this.aura(e,156,118,12,.1,.48)});
 }
 orbs(n,dt,k){this.tick('orbs'+k,dt,.16,()=>{for(let i=0;i<n;i++){let b=offset(this.p,this.t*3.1+i*tau/n,k===3?99:129);this.blast(b,39,19,inkFx[k],k);if(k===3)for(let q of this.shots)if(q.bad&&dist(q,b)<51)q.t=0}})}

 // An elite commits to three trajectories. The aim is fixed when
 // telegraphed and the very same directions are used on release.
 eliteVolley(e,d,t,dt){
  if(e.stun>0){e.stun-=dt;return true}
  if(e.wind>0){
   if(this.p.dash>0&&d<e.r+this.p.r+7){
    this.dashHit.add(e.uid);this.dodge();
    e.wind=0;e.stun=1.15;e.act=max(e.act,.4);
    this.shatter(e,'打断');return true
   }
   e.wind-=dt;
   if(e.wind<=0)for(const delta of [-.28,0,.28])
    this.fire(e,e.aim+delta,10+min(24,this.wave)*.48,9,{bad:true,v:238,t:2.1,r:8,volley:true});
   return true
  }
  if(this.wave>=3&&this.t>=this.nextVolley&&this.t>=(e.volleyAt??2.2)&&
    d>92&&d<385&&!(e.prep>0||e.charge>0||e.freeze>0)){
   e.wind=.92;e.aim=t;e.volleyAt=this.t+6;this.nextVolley=this.t+2.7;
   return true
  }
  return false
 }
 shatter(e,text){
  this.pop(e,text,'#9bfff6',22);this.sound('block');
  this.breaks.push({x:e.x,y:e.y-(e.boss?43:19),at:this.t,boss:e.boss});
  if(this.breaks.length>3)this.breaks.shift()
 }
 enemy(e,dt){
 let p=this.p,t=angle(e,p),d=dist(e,p),k=e.id,n=min(this.wave,24);
 e.blink-=dt;e.guard=(e.guard||0)-dt;e.react=(e.react||0)-dt;e.frost=(e.frost||0)-dt;e.freeze=(e.freeze||0)-dt;e.slow-=dt;e.burn-=dt;e.venom-=dt;
 if(e.burn>0){e.tick=(e.tick||0)-dt;if(e.tick<=0){e.tick=.47;this.hit(e,((e.fire||0)+2.3)*(!this.skillSystem&&this.has(2)?2:1));if(!e.hp||e.hp<=0)return}}
 if(e.elite&&!e.boss&&this.skillSystem&&this.eliteVolley(e,d,t,dt))return;
 let speed=e.speed*(e.slow>0?.47:1)*(e.freeze>0?.02:1),bad={bad:true};e.act-=dt;
 // Only recycle ordinary stragglers after sustained separation. Keep HP
 // and status effects, and never relocate bosses, elites or charges.
 if(d>1120&&!e.boss&&!e.elite&&e!==this.field?.hunt?.target&&!(e.prep>0||e.charge>0)){
 e.away=(e.away||0)+dt;
 if(e.away>1.8){
 Object.assign(e,this.spawnPoint(655,744),{away:0,act:max(.9,e.act),vx:0,vy:0});
 return
 }
 }else e.away=0;
 if(this.skillSystem&&this.diff>0&&!e.boss&&e.slow<=0&&e.freeze<=0&&d>220&&k!==7&&k!==8){const reach=this.speed*(this.diff===2?1.09:.94);speed+=max(0,reach-speed)*clamp((d-220)/270,0,1)}
 if(d>460&&!(e.freeze>0)&&e.slow<=0){
 const accel=clamp((d-460)/375,0,1);
 speed+=max(0,(e.boss||e.elite?max(305,this.speed*1.14):210)-speed)*accel
 }
 if(e.boss){
 let j=this.foe;
 if(this.t>60)speed*=1.83;
 if(e.act<=0){
 e.step++;e.act=(e.hp<e.max*.43?2.16:3.26)*(this.t>60?.73:1);
 if(this.tier>0){
 e.act*=max(.72,1-this.tier*.037);
 if(e.step%2===0)this.radial(e,7+min(14,this.tier),18,14,{bad:true,v:187});
 else this.beam(p,e.step*.73+this.tier,28,21,1.29);
 }
 if(j===0){if(e.step%2){for(let i=0;i<4;i++){let b=offset(e,i*pi/2,67);this.spawn(5,false,b.x,b.y)}this.radial(e,10,14,1,bad)}
 else this.warn(e,p,113,22)}
 if(j===1){this.radial(e,13,16,3,bad);
 if(e.step%2&&this.gen.length){this.jam=choice(this.gen.filter(i=>![31,34].includes(i)))??-1;this.jt=5;if(this.jam>=0)this.notice('暂时封印 · '+genes[this.jam][0]+'  5 秒')}
 this.warn(e,p,102,19)}
 if(j===2){this.radial(e,15,16,2,{bad:true,v:202});if(e.step%2===0)this.spawn(8,true,e.x,e.y-50);
 for(let i=-1;i<=1;i++)this.warn(e,{x:p.x+119*i,y:p.y},73,21)}
 if(j===3){for(let i=0;i<3;i++)this.spawn();this.radial(e,21,19,14,{bad:true,v:167});this.warn(e,p,123,27);
 if(e.hp<e.max*.5)for(let i=0;i<4;i++)this.warn(e,offset(p,i*pi/2,208),84,18)}
 // Chapter challengers use telegraphs with distinct safe zones.
 if(j===4){
 let flip=e.step%2?1:-1;
 for(let z=-1;z<=1;z++){let h={x:clamp(p.x+115*p.dx+z*112,X,W-X),y:clamp(p.y+110*p.dy+z*flip*72,Y,H-Y)};
 this.warn(e,h,78,18)}
 if(e.step%2){for(let j of [-1,1])this.spawn(23,false,clamp(e.x+81*j,X,W-X),e.y)}
 else this.radial(e,12,14,1,bad)
 }
 if(j===5){
 if(e.step%2===1){this.ring(p,88,252,25);this.radial(e,10,14,8,{bad:true,v:155})}
 else{e.prep=.91;e.dir=t;this.beam(e,t,43,24,.91,340);if(e.hp<e.max*.5)for(let s of [-1,1])this.beam(offset(e,t+pi/2,s*162),t,31,22,1.2,465)}
 }
 if(j===6){
 for(let i=0;i<2;i++)this.beam(p,(e.step%2?0:pi/4)+i*pi/2,40,27,1.24);
 if(e.step%2===0)this.radial(e,13,16,9,bad);else if(e.hp<e.max*.5)this.spawn(25,true)
 }
 if(j===7){
 this.radial(e,13,19,14,{bad:true,v:168});
 if(e.step%2){this.sink={x:p.x,y:p.y,t:1.45};this.traps.push({x:p.x,y:p.y,r:131,n:32,t:1.55,max:1.55});
 if(e.hp<e.max*.5)for(let i=0;i<6;i++)this.warn(e,offset(p,i*pi/3,239),57,21)}
 else{this.ring(p,105,283,28);this.spawn(26)}
 }
 }
 }else if(k===7||k===8){
 if(d<255)speed=d<147?-speed*.46:0;
 if(e.act<=0&&d<546){e.act=(k===8?3.15:2.52)*(this.skillSystem&&this.diff>0?(this.diff===2?.66:.80):1);
 for(let j of k===8?[-.187,0,.187]:[0])this.fire(e,t+j,(this.skillSystem&&this.diff>0?11+n*.75:8+n*.57),k,{bad:true,v:(this.skillSystem&&this.diff>0?203:154)+n*2.7})}
 }else if(k===23){t+=sin(e.uid+this.t*3)*.84;if(d<212)speed*=1.27}
 else if(k===24){if(e.act<=0&&d<432){e.act=4.6;this.warn(e,p,72,13);speed=0}}
 else if(k===25){if(d<351&&e.act<=0){e.dir=t;e.prep=.68;e.act=4.5;this.beam(e,t,21,18,.68,296)}}
 else if(k===26){if(d<510&&e.act<=0){e.act=3.6;this.radial(e,6,14,3,{bad:true,v:145})}}
 else if(k===9&&d<330&&e.act<=0){
 e.act=3.56;e.prep=.55;e.dir=t;this.fxAt(e,'#f64a3b',4,.55,'line',offset(e,t,301))
 }
 // Ordinary melee monsters can telegraph a short pounce; a moving player
 // can evade it, whereas standing still is no longer safe behind shields.
 if(this.skillSystem&&this.diff>0&&!e.boss&&(k===5||k===6||k===23)&&this.wave>=1&&d>90&&d<245&&e.act<=0&&!(e.prep>0||e.charge>0)&&this.t>2){
  e.dir=angle(e,{x:p.x+p.dx*(p.walk?37:0),y:p.y+p.dy*(p.walk?37:0)});e.prep=.58;e.act=3.8+rand()*2.2;
  this.fxAt(e,'#f64a3b',10,.52,'line',offset(e,e.dir,220))
 }
 if(e.prep>0){speed=0;e.prep-=dt;if(e.prep<=0)e.charge=.56}
 if(e.charge>0){speed=554;e.charge-=dt;t=e.dir}
 e.x=clamp(e.x+(cos(t)*speed+e.vx)*dt,X-13,W-X+13);
 e.y=clamp(e.y+(sin(t)*speed+e.vy)*dt,Y-17,H-Y+17);e.vx*=max(0,1-7*dt);e.vy*=max(0,1-7*dt);
 if(d<e.r+p.r+7&&p.dash>0){
 if(!this.dashHit.has(e.uid)){this.dashHit.add(e.uid);this.dodge();
 if(this.skillSystem&&e.boss&&e.guard>0){e.guard=0;this.shatter(e,'破甲')}
 if(this.who===3||this.evo(1)||this.has(34))this.hit(e,42+this.phase*17,6)}
 }else if(d<p.r+e.r-3)this.hurt((e.boss?20+n*.45:this.skillSystem&&this.diff>0?12+n*.83:9+n*.51)*(e.elite?1.31:1),e)
 }
 ring(a,inner,r,n){this.traps.push({x:a.x,y:a.y,r,inner,n,t:1.42,max:1.42})}
 beam(a,phi,r,n,t,len=0){
 let span=hyp(W,H),start=len?{x:a.x,y:a.y}:offset(a,phi,-span),end=offset(a,phi,len||span);
 this.traps.push({...start,end,phi,r,n,t,max:t,len:len||2*span})
 }
 warn(e,a,r,n){this.traps.push({x:a.x,y:a.y,r,n,t:1.12})}
 update(dt,input){
 if(this.view!=='play')return;
 let p=this.p;this.sec+=dt;this.t+=dt;this.timer-=dt;this.overdrive-=dt;
 if(this.sink?.t>0){let z=this.sink;z.t-=dt;if(dist(p,z)<355&&p.dash<=0){let a=angle(p,z),pull=min(84,dist(p,z)*4);p.x+=dt*pull*cos(a);p.y+=dt*pull*sin(a)}}
 if(!this.grade){
 if(!this.cache&&!this.found&&this.t>=8&&this.wave%2===0){
 this.cache={...this.field.fruitPoint(this),t:11};this.notice('金果出现 · 靠近拾取')
 }
 if(this.cache){let z=this.cache;z.t-=dt;
 if(dist(p,z)<47){this.found=true;this.finds++;this.gold+=9;this.shield(15);this.fxAt(z,'#ffeb78',115,.46);this.sound('power');this.notice('金果到手 · +9 金  +15 护盾');this.cache=null}
 else if(z.t<=0){this.found=true;this.cache=null}}
 }
 this.shake=max(0,this.shake-34*dt);
 while(this.breaks.length&&this.t-this.breaks[0].at>.44)this.breaks.shift();
 for(let i=this.impacts.length-1;i>=0;i--){
 const mark=this.impacts[i];if(this.t-mark.at>=mark.life)this.impacts.splice(i,1)
 }
 this.swing=max(0,this.swing-dt);this.cast=max(0,this.cast-dt);this.evading=max(0,this.evading-dt);
 if(this.emerge>0)this.emerge=max(0,this.emerge-dt);
 if(this.jt>0){this.jt-=dt;if(this.jt<=0)this.jam=-1}
 for(let k of ['ifr','dash','dcd','scd','rage','hit'])p[k]=max(0,p[k]-dt);
 let norm=hyp(input.x,input.y);p.walk=norm>.06;
 if(p.walk){p.dx=input.x/norm;p.dy=input.y/norm}
 const prevX=p.x,prevY=p.y;
 let v=this.speed*min(norm,1)*dt;
 p.x=clamp(p.x+(p.dash>0?p.ax*818*dt:p.walk?p.dx*v:0),X,W-X);p.y=clamp(p.y+(p.dash>0?p.ay*818*dt:p.walk?p.dy*v:0),Y,H-Y);
 this.rage(dt*(this.grade?3.52:1.32));
 if(p.dash>0||this.bridge.trail>=0&&p.walk)this.tick('track',dt,.032,()=>this.fxAt(p,p.dash>0?'#abffff':['#ffcb48','#d392ff','#5dffc6'][this.bridge.trail],12,.23,'trail'));
 this.spawnDelay-=dt;if(this.spawnDelay<=0){
 const density=this.difficulty;
 this.spawnDelay=this.grade?1.61*density.bossGap:max(.19,.62-this.wave*.018-this.t*.0035)*density.spawnGap;
 let more=this.grade?1:1+Number(this.wave>=5&&rand()<.52)+Number(this.wave>=12&&rand()<.54);
 if(this.diff===1){if(this.grade?this.wave>=10:rand()<(this.wave>=3?.78:.52))more++}
 if(this.diff===2){if(this.wave>3||rand()<.72)more++;if(!this.grade&&this.wave>=6&&rand()<.60)more++}
 for(let j=0;j<more;j++)this.spawn()
 }
 if(this.mod===0&&(this.meteor-=dt)<=0){this.meteor=3.1;this.warn(null,p,105,24)}
 if(this.mod===4&&(this.spiral-=dt)<=0){this.spiral=4.7;let e=this.boss||this.dense();if(e!==p)this.radial(e,12,17,14,{bad:true,v:172})}
 if(!this.grade&&this.wave>=6&&this.diff>0){
 this.hazard-=dt;
 if(this.hazard<=0){
 this.hazard=max(2.05,(this.diff===2?3.9:6.1)-this.wave*.081);
 this.warn(null,p,93+min(35,this.wave),15+min(25,this.wave)*.59);
 if(this.wave>=11)this.warn(null,offset(p,Math.atan2(p.dy,p.dx),148),84,18+min(25,this.wave)*.42)
 }}
 this.tryAutoSkill();
 if(this.who>=10)this.meadow(dt,hyp(p.x-prevX,p.y-prevY));
 this.org.forEach((o,slot)=>this.weapon(o,dt,slot));if(this.weapons)Weapons.update(this,dt);this.spec(dt);this.terrain.update(this,dt);
 for(let a of this.allies){
 a.t-=dt;a.cd-=dt;a.a+=dt*1.72;
 if(!a.still){let loc=offset(p,a.a,a.paradise?112:64+9*(a.k%4));if(a.paradise){loc.x=clamp(loc.x,X,W-X);loc.y=clamp(loc.y,Y,H-Y)}a.x+=(loc.x-a.x)*dt*6.2;a.y+=(loc.y-a.y)*dt*6.2}
 let e=this.closest(a,505);if(a.cd<=0&&e){
 if(a.slot>=0)this.attackPose(a.slot,a.k,angle(p,e));
 a.cd=a.k===13?.376:a.k===11?.8:.59;let k=a.k>=20?[0,1,7,3,8,8,7,6,10,3,9,4,4][a.id]:a.k,d=(a.k===11?27:a.k===13?17:16)*a.mul;
 if(a.k===30)this.fire(a,angle(a,e),d*1.24,9,{ally:true,sting:true,pierce:3,v:525});
 else if(a.k===31)this.fire(a,angle(a,e),d,4,{ally:true,bounce:3,v:431});
 else if(a.k===32)this.fire(a,angle(a,e),d*1.22,4,{ally:true,seek:true,leaf:true});
 else if(a.k===21)this.aura(e,76,8*a.mul,1,1.58,0,true);
 else if(a.k===22)this.chain(a,3,d*.7,true);
 else if(a.k===27){for(let j of this.en)if(dist(j,a)<169)this.hit(j,d*1.24,6,true);this.fxAt(a,'#92ffa9',169)}
 else if(a.k===28)this.fire(a,angle(a,e),d,10,{ally:true,blast:81});
 else if(a.k===26)this.fire(a,angle(a,e),d,7,{ally:true,bounce:3,seek:true});
 else if(a.k===25)this.fire(a,angle(a,e),d,8,{ally:true,pierce:3});
 else if(a.k===29)this.radial(a,2,d*.85,3,{ally:true,seek:true,t:1.87});
 else{let t=angle(a,e);this.fire(a,t,d,k,{ally:true,seek:true,v:432});if(a.k===23)this.fire(a,t+.233,d*.73,k,{ally:true})}
 }}
 this.allies=this.allies.filter(a=>a.t>0);
 for(let z of this.circles){
 if(z.wait>0){z.wait-=dt;continue}
 if(z.k===14)for(let e of this.en)if(!e.boss&&dist(e,z)<z.r){e.x+=(z.x-e.x)*dt*1.95;e.y+=(z.y-e.y)*dt*1.95}
 if(z.k===12){this.blast(z,z.r,z.d,'#ffb42c',0,262);z.t=0;continue}
 z.t-=dt;z.gap-=dt;
 if(z.gap<=0){z.gap=.53;for(let e of this.en)if(dist(e,z)<e.r+z.r)this.hit(e,z.d,z.k,z.ally)}
 }
 this.circles=this.circles.filter(z=>z.t>0);
 for(let q of this.shots){
 q.t-=dt;if(q.t<=0)continue;
 if(q.blade&&this.t>=q.turn){
  if(!q.returning){q.seen=[];q.returning=true}
  if(dist(q,p)<18){q.t=0;continue}
  q.theta=angle(q,p);q.v=628
 }
 if(q.seek){let e=q.focus?.hp>0&&!q.seen.includes(q.focus.uid)?q.focus:this.closest(q,590,q.seen);if(e){let a=angle(q,e)-q.theta;q.theta+=Math.atan2(sin(a),cos(a))*min(1,dt*10)}}
 q.x+=cos(q.theta)*q.v*dt;q.y+=sin(q.theta)*q.v*dt;
 if(q.x<6||q.x>W-6||q.y<6||q.y>H-6)q.t=0;
 if(q.bad){if(dist(p,q)<p.r+q.r){q.t=0;if(p.dash>0)this.dodge();else this.hurt(q.d,{x:q.x-cos(q.theta)*24,y:q.y-sin(q.theta)*24})}continue}
 for(let e of this.en){
 if(e.hp<=0||q.seen.includes(e.uid)||dist(q,e)>e.r+q.r)continue;
 q.seen.push(e.uid);
 if(q.armId!=null&&typeof WeaponFX!=='undefined')WeaponFX.hit(this,q,e);
 if(q.blast){if(q.heroFX&&typeof HeroFX!=='undefined')HeroFX.impact(this,q,e);if(q.ally){this.fxAt(e,inkFx[q.k],q.blast);for(let j of this.en)if(dist(j,e)<=q.blast+j.r)this.hit(j,q.d,q.k,true)}else this.blast(e,q.blast,q.d,inkFx[q.k],q.k);q.t=0;break}
 this.hit(e,q.d,q.k,q.ally);if(q.armBurst)this.blast(e,q.armBurst,q.d*.36,'#dfbcff',q.k);this.fxAt(q,inkFx[q.k],14,.17,'dust');
 if(q.moon){q.moon=false;this.chain(e,1+this.phase,17)}
 if(q.k===4&&!q.ally&&!q.leaf&&q.bounce>0&&this.own(4)&&this.own(7)&&this.t>=this.nextConduit){
  const target=this.closest(e,227,[e.uid]);
  if(target){
   this.nextConduit=this.t+.68;
   this.fxAt(e,'#7effed',3,.22,'bolt',target);this.hit(target,18,7);
   this.discoverLink(4,'导电黏液')
  }
 }
 if(q.pierce-->0)continue;
 if(q.bounce>0){q.bounce--;let target=this.closest(q,333,q.seen);if(target){q.theta=angle(q,target);q.t=max(q.t,.66);break}}
 q.t=0;break}
 }
 this.shots=this.shots.filter(q=>q.t>0);
 for(let tr of this.traps){tr.t-=dt;if(tr.t<=0){let d=dist(p,tr);
 if(tr.end){let along=clamp((p.x-tr.x)*cos(tr.phi)+(p.y-tr.y)*sin(tr.phi),0,tr.len);d=dist(p,offset(tr,tr.phi,along))}
 if(d<tr.r+10&&(!tr.inner||d>tr.inner-10)){if(p.dash>0)this.dodge();else this.hurt(tr.n,tr)}
 if(tr.end)this.fxAt(tr,'#ff5955',tr.r,.41,'slash',tr.end);
 else if(tr.inner)this.fx.push({...tr,t:.3,d:.3,k:'wave'});
 else this.fxAt(tr,'#ff5955',tr.r,.34)}}
 this.traps=this.traps.filter(o=>o.t>0);
 this.en=this.en.filter(e=>e.hp>0);
 for(let i=0;i<this.en.length;i++){let e=this.en[i];this.enemy(e,dt);
 if(this.view!=='play')return;
 for(let j=0;j<i;j++){let a=this.en[j],m=e.r+a.r-2,x=e.x-a.x,y=e.y-a.y,l=x*x+y*y;if(l>=m*m)continue;let r=Math.sqrt(l)||1,f=(m-r)/r*.41;if(!e.boss){e.x+=x*f;e.y+=y*f}if(!a.boss){a.x-=x*f;a.y-=y*f}}}
 // Separation can push a crowded group past the wall after enemy() ran.
 for(let e of this.en){e.x=clamp(e.x,X-13,W-X+13);e.y=clamp(e.y,Y-17,H-Y+17)}
 for(let o of this.drops){
 o.age+=dt;let d=dist(o,p);
 if(d<137+p.mag+32*this.stack(81)+(this.has(41)?140:0)||o.age>6.5||o.magnet){o.magnet=true;let f=min(1,dt*(9+260/(d+15)));o.x+=(p.x-o.x)*f;o.y+=(p.y-o.y)*f;if(d<24){if(!this.rush)this.xp+=o.amt;o.used=true;this.sound('collect')}}
 }
 this.drops=this.drops.filter(o=>!o.used);
 for(let a of this.fx)a.t-=dt;this.fx=this.fx.filter(o=>o.t>0);
 for(let a of this.texts){a.t-=dt;a.y-=dt*37}this.texts=this.texts.filter(o=>o.t>0);
 if(this.view!=='play')return;
 this.field.update(this,dt);
 if(this.skillSystem){Skills.updateLab(this,dt);if(this.view!=='play')return}
 if(this.grade?this.boss.hp<=0:this.timer<=0){this.endWave();return}
 if(!this.rush&&this.xp>=this.need)this.levels()
 }
 levels(){
 while(this.xp>=this.need){this.xp-=this.need;this.level++;this.p.base+=this.skillSystem&&this.diff>0?1:3;this.heal(this.skillSystem&&this.diff>0?2:5);
 if([5,10,15].includes(this.level))this.queue.push('evolve');
 else this.queue.push('grow')}
 this.advance()
 }
 endWave(){
 this.jam=-1;if(!this.rush)this.xp+=this.drops.reduce((sum,o)=>sum+o.amt,0)+8;
 
 let interest=min(this.has(57)?12:5,Math.floor(this.gold/(this.has(57)?5:10)));
 let n=(12+(this.rush?28:0)+(this.graft(12)?9:0)+(this.has(70)&&this.dodged?8:0)+Math.floor(this.wave*.52)+Math.floor(this.wkills*.115*this.difficulty.xp)+(this.who===2?5:0)+(this.has(51)?4:0)+interest);
 this.pays=Math.ceil(n*(1+Number(this.has(50))*.2+(this.has(55)?.55:0)+(this.has(58)?.6:0)+(this.evo(13)?.14*this.phase:0)));
 if(this.mod===0)this.pays+=16;
 this.cleared=this.rush?this.round+1:this.wave;
 if(this.endless)this.bridge.record?.(this.cleared,this.diff);
 this.gold+=this.pays;if(this.skillSystem)this.healSpent=0;this.heal(this.maxhp*(this.grade?this.difficulty.bossHeal:this.difficulty.waveHeal));
 this.sound('win');if(this.grade)this.bridge.defeat?.(this.foe);let last=this.last;
 if(this.rush&&!last){let prev=this.level;this.level=[7,10,12,15,17,19,21][this.round];this.p.base+=3*(this.level-prev);this.heal(12);
 this.queue.push(this.level===10||this.level===15?'evolve':'grow')}
 if(!last){while(this.xp>=this.need){this.xp-=this.need;this.level++;this.p.base+=this.skillSystem&&this.diff>0?1:3;this.heal(this.skillSystem&&this.diff>0?2:5);this.queue.push([5,10,15].includes(this.level)?'evolve':'grow')}}
 if(this.grade)this.queue.push(this.tier>0?'legacy':'boss');
 if(this.trial&&!last){this.queue.push('prism');this.trial=false}
 // A boss improves the next mixed draft, even if this wave earned no level.
 if(this.skillSystem){if(this.grade&&!last)this.prismCredits++}
 else if(this.grade&&!last)this.queue.push(this.rush&&this.round%2===0?'gene':'prism');else if(this.wave%2===0&&!last)this.queue.push('gene');
 if(this.endless&&this.grade&&this.wave>=20)this.queue.push('anomaly');
 if(this.rush?[0,3,5].includes(this.round):[3,7,12,17].includes(this.wave)||this.heat>0&&this.wave%5===2)this.queue.push('road');
 this.queue.push(last?'win':'shop');
 // Only a defeated boss drops an actual weapon, including final bosses.
 if(this.skillSystem&&this.grade&&this.boss?.hp<=0){Weapons.drop(this);this.queue.unshift('weaponLoot')}
 this.advance()
 }
 advance(){
 let next=this.queue.shift()||'play';
 if(next==='launch'){this.start();return}
 if(next==='win'){this.finish(true);return}
 if(next==='weaponLoot'){
  if(!this.weaponLoot){this.advance();return}
  this.bridge.save('loot');this.go('weaponLoot');return
 }
 this.opts=[];this.pending=-1;
 if(this.skillSystem&&['grow','gene','prism'].includes(next)){
  this.learnContext='level';this.draftSource=next;this.free=1;
  this.prismatic=next==='prism'||next==='grow'&&this.prismCredits>0;
  if(next==='grow'&&this.prismatic)this.prismCredits--;
  this.draft();this.go('skillLearn');return
 }
 if(next==='grow')this.opts=drawN(ids(6));
 if(next==='evolve')this.opts=this.route<0?[0,1,2]:[this.route];
 if(next==='prism'||next==='gene'){this.free=1;this.prismatic=next==='prism';this.deal();next='gene'}
 if(next==='road')this.opts=this.wave===3||this.rush&&this.round===0?[0,choice([1,3])]:drawN(ids(roads.length),2);
 if(next==='pet')this.opts=this.pet<0?drawN(ids(mates.length).filter(i=>i!==this.who)):[this.pet,...drawN(ids(mates.length).filter(i=>i!==this.pet),2)];
 if(next==='anomaly')this.opts=drawN(ids(anomalies.length).filter(i=>i!==this.mod));
 if(next==='boss'||next==='legacy')this.opts=[0,1,2];
 if(next==='shop'){this.shopTab=0;this.rollShop();this.bridge.save('shop')}
 this.go(next)
 }
 // One draft per level. Keep at least one skill whenever there is a legal
 // upgrade or a learnable skill. A full or capped pool spills into mutations.
 draft(previous=[]){
  const base=ids(genes.length-basicStart).map(i=>basicStart+i).filter(i=>this.stack(i)<genes[i][2]);
  const rare=ids(basicStart).filter(i=>!this.gen.includes(i));
  const n=this.draftSource!=='grow'||this.prismatic?2:choice([1,2,2,2,3]);
  const cards=Skills.options(this,3).slice(0,n);
  const add=(pool)=>{
   const candidates=pool.filter(i=>!cards.some(c=>c.gene===i));
   if(!candidates.length)return false;
   const fresh=candidates.filter(i=>!previous.some(c=>c.gene===i));
   cards.push({gene:choice(fresh.length?fresh:candidates)});return true
  };
  if(this.prismatic)add(rare.filter(i=>rar(i)===2));
  if(cards.length<4&&(!this.prismatic||rand()<.68))add(base);
  while(cards.length<4){
   const chance=rand(),tier=chance<min(.15,.035+this.wave*.006)?2:chance<min(.68,.28+this.wave*.018)?1:0;
   if(rand()<.24&&add(base))continue;
   if(!add(rare.filter(i=>rar(i)===tier)))add(rare)
  }
  this.learnCards=drawN(cards,4)
 }
 refreshDraft(){
  const cost=this.has(58)?0:2;
  if(this.view!=='skillLearn'||!this.free||this.gold<cost)return;
  this.free=0;this.gold-=cost;this.draft(this.learnCards);this.go('skillLearn')
 }
 pickMutation(j){
  if(this.view!=='skillLearn')return;
  const i=this.learnCards[j]?.gene;
  if(!Number.isInteger(i)||!genes[i])return;
  if(i>=basicStart){
   if(!this.mutate(i))return;
   this.bridge.discover(i);this.sound('power');this.advance();return
  }
  if(this.gen.length>=6){this.pending=i;this.go('replace');return}
  this.gainGene(i)
 }
 // Pre-skill simulation harness only. Browser saves always use the draft above.
 deal(){
  this.opts=drawN(ids(basicStart).filter(i=>!this.gen.includes(i)&&(this.prismatic?rar(i)===2:rar(i)<2)))
 }
 gainGene(i,replace=-1){
 if(!Number.isInteger(i)||i<0||i>=basicStart||this.gen.includes(i)||replace>=this.gen.length||replace<0&&this.gen.length>=6)return;
 if(replace>=0)this.gen.splice(replace,1,i);
 else this.gen.push(i);
 if(i===14&&this.pet<0){this.pet=0;this.petLv=1}
 if(i===31||i===34)this.heal(i===31?32:55);
 if(i===48){this.org.forEach(o=>o.star=min(4,o.star+1));this.fuse()}
 if(i===62){if(this.pet<0){this.pet=roll(mates.length);this.petLv=1}else{this.petLv=min(3,this.petLv+1);this.gold+=15}}
 if(i===67)this.shield(40);
 if(i===52)this.gold+=22;if(i===54)this.quest=this.kills;
 this.p.r=this.has(34)?23:19;this.p.hp=min(this.maxhp,this.p.hp);this.bridge.discover(i);this.sound('power');this.advance()
 }
 choose(i){
 let p=this.p,view=this.view;if(!this.opts?.includes(i))return;
 if(view==='gene'){if(this.gen.length>=6){this.pending=i;this.go('replace');return}this.gainGene(i);return}
 if(view==='grow'){if(i===0)p.atk+=.12;if(i===1){p.base+=15;this.heal(20)}if(i===2)p.rate+=.12;if(i===3){p.speed+=14;p.mag+=22}if(i===4){p.arm+=.05;this.shield(10)}if(i===5)p.haste*=.9}
 if(view==='evolve'){
  this.route=i;this.phase++;this.emerge=1.28;this.heal(26);if(this.skillSystem)this.queue.unshift('grow');
  this.fxAt(p,'#ffea65',196,.68);this.sound('win');this.bridge.evolved();
  if(this.bridge.cinema){this.opts=[];this.emerge=0;this.go('cinema');return}
 }
 if(view==='gate'){this.foes[this.bossId]=i;this.wave++;this.start();return}
 if(view==='boss'){
 if(this.last){this.reward=i;this.bridge.unlock(i)}
 else{let n=this.foe*3+i;this.grafts.push(n);if(n===7){p.base+=70;this.heal(70)}if(n===12)this.gold+=9}
 }
 if(view==='anomaly')this.mod=i;
 if(view==='legacy'){if(i===0)p.atk+=.18;if(i===1){p.base+=26;this.heal(52)}if(i===2){p.rate+=.15;p.haste*=.95}}
 if(view==='road'){
 if(i===0)this.queue.unshift('pet');
 if(i===1){this.gold+=22;this.extra+=2}
 if(i===2){p.base+=12;this.heal(this.maxhp*.45)}
 if(i===3){this.extra+=3;this.trial=true}
 if(i===4)this.queue.unshift('gene');
 if(i===6){p.hp=max(1,Math.ceil(p.hp*.7));this.queue.unshift('prism')}
 if(i===7){p.speed*=1.08;this.shield(20);this.gold+=10}
 if(i===8){let o=choice(this.org.filter(v=>v.star<4));if(o){o.star=min(4,o.star+2);this.fuse()}else this.gold+=35;this.extra+=2}
 if(i===5){let o=choice(this.org.filter(v=>v.star<4));if(o){o.star++;this.fuse();}else this.gold+=30}
 }
 if(view==='pet'){this.petLv=this.pet===i?min(3,this.petLv+1):1;this.pet=i}
 this.advance()
 }
 get fee(){return this.has(50)?1:2}
 rollShop(){if(this.skillSystem){this.bag=Skills.rollShop(this);return}let pool=ids(15),a=this.org.filter(v=>v.star===1);if(a.length&&rand()<.61)pool.push(...a.map(v=>v.id),...a.map(v=>v.id));
 let opt=drawN(pool,3).map((id,i)=>({id,star:i===2&&this.wave>5&&rand()<.47?2:1}));
 if(this.heat>0){
 let target=choice(this.org.filter(o=>o.star<4));if(target&&rand()<.7)opt[0]={id:target.id,star:target.star};
 if(rand()<.55)opt[2].star=2+roll(2)
 }
 if(a.length&&this.wave===1)opt[0]={id:a[0].id,star:1};
 opt.push({id:15+roll(4),star:1});
 this.bag=opt.map(o=>({...o,cost:Math.ceil((o.id>=15?[6,11,12,10][o.id-15]:o.star===3?34:o.star===2?19:10)*(this.has(53)?.8:1))}))}
 fuse(){
 if(this.skillSystem)return;let again=true;while(again){again=false;for(let i=0;i<this.org.length;i++){let o=this.org[i],j=this.mergeIndex(o.id,o.star);if(j>=0&&j!==i){this.org[j].star++;this.org.splice(i,1);again=true;break}}}
 }
 mergeIndex(id,star){if(this.skillSystem)return -1;return this.org.findIndex(v=>v.id===id&&v.star===star&&v.star<4)}
 buy(j){
 let o=this.bag[j];if(!o||o.sold)return;
 if(this.gold<o.cost){this.notice('金币不足');return}
 if(this.skillSystem&&o.skill!==undefined){this.learnContext='shop';this.pickSkill(j);return}
 if(o.id<15){
 if(this.org.length>=6&&this.mergeIndex(o.id,o.star)<0){this.notice('器官已满，点已装备的器官出售');return}
 let t={id:o.id,star:o.star,cd:0},idx=this.mergeIndex(t.id,t.star);
 while(idx>=0){this.org.splice(idx,1);t.star++;idx=this.mergeIndex(t.id,t.star)}
 this.org.push(t);this.notice(parts[t.id][0]+(t.star>o.star?' 合成 '+t.star+' 星':' 已装配'))
 }else{if(o.id===15){if(this.p.hp===this.maxhp){this.notice('生命已满');return}this.heal(46)}if(o.id===16)this.p.atk+=.082;if(o.id===17){this.p.base+=13;this.heal(13)}if(o.id===18)this.p.rate+=.079}
 o.sold=true;this.gold-=o.cost;this.sound('collect');this.shopUpdate()
 }
 sell(i){if(this.skillSystem)return;if(this.org.length<=1||!this.org[i])return;let [o]=this.org.splice(i,1);this.gold+=4*2**(o.star-1);
 if(this.who===4){this.p.base+=5;this.heal(5)}this.shopUpdate()}
 shopUpdate(){this.bridge.save('shop');this.go('shop')}
 next(){if(this.view!=='shop')return;
 if(this.rush){this.round++;this.wave=5*(1+Math.floor(this.round/2));this.start();return}
 if((this.wave+1)%5===0){let j=this.bossId;this.opts=[j,j+4];this.go('gate');return}
 this.wave++;this.start()
 }
 finish(win){this.bridge.finish(win);this.go(win?'won':'lost');if(win)this.sound('win')}
 pickSkill(j){
  const context=this.learnContext,card=context==='shop'?this.bag[j]:this.learnCards?.[j];
  if(!card||card.skill===undefined||card.sold||context==='shop'&&this.gold<card.cost){this.notice('金币不足或卡片不可用');return}
  if(card.slot===undefined&&this.org.length>=4){this.pendingSkill=j;this.go('skillReplace');return}
  this.finishSkill(j)
 }
 finishSkill(j,replace=-1){
  const context=this.learnContext,card=context==='shop'?this.bag[j]:this.learnCards?.[j];
  if(!card||card.skill===undefined||card.sold||context==='shop'&&this.gold<card.cost||!Skills.learn(this,card,replace))return false;
  this.sound('power');if(context==='shop'){card.sold=true;this.gold-=card.cost;this.shopUpdate()}else this.advance();return true
 }
 restore(cp){
  Object.assign(this,JSON.parse(JSON.stringify(cp)));
  this.restoreMutations(cp.mutations);
  Skills.restore(this,cp);
  Weapons.restore(this,cp);
  this.prismCredits=Number.isSafeInteger(cp.prismCredits)?max(0,cp.prismCredits):0;
  this.shopTab=cp.shopTab===1?1:0;
  this.p.r=this.has(34)?23:19
 }
 checkpoint(shop){
 let out={};for(let k of ['who','diff','wave','endless','mod','cleared','rush','round','order','foes','finds','level','xp','gold','kills','sec','p','org','gen','grafts','weapons','armory','weaponLoot','shopTab','mutations','prismCredits','route','phase','pet','petLv','extra','trial','quest','pays','bag','discovery','wkills'])out[k]=this[k];
 return {...out,...(this.skillSystem?{skillSchema:2}:{}),stage:typeof shop==='string'&&['loot','rewards'].includes(shop)?shop:shop?'shop':'entry',...(shop==='loot'||shop==='rewards'?{queue:this.queue.slice()}:{})}
 }
}
if(typeof module!=='undefined')module.exports=Run
