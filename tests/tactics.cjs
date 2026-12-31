// Real timers, hit tests and player inputs. One deterministic arena per test.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {Run,Weapons}=Function(src+'\nreturn {Run,Weapons}')();
const bridge={skillSystem:true,save(){},view(){},sound(){},note(){},discover(){},evolved(){},finish(){},autoSkill:false,trail:-1};
function arena(wave=4){
 const g=new Run(5,1,bridge);g.wave=wave;g.start();g.org=[];g.weapons=[];g.spawnDelay=20;g.p.ifr=0;
 g.en=[];g.shots=[];g.t=3;return g
}
function form(g,set,n){g.weapons=Array.from({length:n},(_,i)=>({id:3*set+i,star:1,cd:10}));g.weaponBeats=[0,0,0]}
const idle={x:0,y:0};
for(let s=0;s<3;s++)for(let n=1;n<=3;n++){
 const g=arena();form(g,s,n);
 const e=g.spawn(6,false,g.p.x+85,g.p.y);e.hp=e.max=1000;
 g.dash();assert.equal(g.weaponBeats[s],0);
 g.fire(g.p,0,10,1,{bad:true});g.update(.01,idle);
 assert.equal(g.weaponBeats[s],n>=2?3:0);
 g.weapons[0].cd=0;g.update(.01,idle);
 assert.equal(g.weaponBeats[s],0);
 if(n>=2)assert(g.texts.some(o=>o.s===Weapons.sets[s].name));
 g.fire(g.p,0,10,1,{bad:true});g.update(.01,idle);assert.equal(g.weaponBeats[s],0);
 g.start();assert.deepEqual(g.weaponBeats,[0,0,0])
}
{
 const g=arena(),p=g.p,a=g.spawn(5,true,p.x+176,p.y),b=g.spawn(6,true,p.x+230,p.y+43);
 g.update(.02,idle);assert.equal(a.wind,.92);assert(!b.wind);
 const angle=a.aim;
 g.go('pause');g.update(.6,idle);assert.equal(a.wind,.92);g.go('play');
 for(let i=0;i<47;i++)g.update(.02,{x:0,y:1});
 const rays=g.shots.filter(q=>q.volley);
 assert.equal(rays.length,3);assert.deepEqual(rays.map(q=>q.theta),[-.28,0,.28].map(d=>angle+d));
 assert(g.p.y>a.y+120);assert(!b.wind)
}
{
 const g=arena(),p=g.p,a=g.spawn(5,true,p.x+140,p.y);
 g.update(.02,idle);g.dash();
 for(let i=0;i<12;i++)g.update(.02,idle);
 assert(a.stun>0&&g.dodged);assert.equal(g.breaks.length,1);
 for(let i=0;i<40;i++)g.update(.02,idle);
 assert(!g.shots.some(q=>q.volley));assert(a.stun>0)
}
{
 const g=arena(5),e=g.boss,p=g.p;
 g.en.push(e);e.x=p.x+115;e.y=p.y;e.hp=e.max*.51;
 g.hit(e,e.max*.05,2);assert(e.guard>0);
 const hp=e.hp;g.hit(e,20,2);const shielded=hp-e.hp;
 g.dash();for(let i=0;i<5;i++)g.update(.02,idle);
 assert(e.guard<=0&&g.dodged);assert(g.breaks.some(b=>b.boss));
 const then=e.hp;g.hit(e,20,2);assert(then-e.hp>5*shielded);
 g.start();assert.equal(g.breaks.length,0)
}
console.log('PASS 9 set-charge cases, aimed three-shot elite volley, pause, dash stun, real boss phase break and wave reset')
