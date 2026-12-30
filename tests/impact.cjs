// Verify impact timing independently of browser frame pacing and mixing.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['data','game','encounters','terrain'].map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n');
let seed=22;
const math=Object.create(Math);
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run}=Function('Math',src+'\nreturn {Run}')(math);
const cues=[];
const bridge={view(){},sound(k){cues.push(k)},note(){},save(){},discover(){},evolved(){},unlock(){},finish(){},trail:-1};
function start(){
 const g=new Run(2,1,bridge);g.start();g.en=[];g.spawnDelay=20;
 g.org[0].cd=10;g.p.ifr=0;cues.length=0;return g
}
function target(g,id=6,d=110){
 const e=g.spawn(id,false,g.p.x+d,g.p.y);
 e.hp=e.max=1000;return e
}
function near(a,b){assert(Math.abs(a-b)<1e-8,a+' vs '+b)}
{
 const g=start(),p=g.p,e=target(g),x=p.x,time=g.timer;
 g.hit(e,10,6);near(e.hp,990);near(e.poseUntil,.049);near(g.holdUntil,.049);
 assert.deepEqual(cues,['melee']);
 g.update(.02,{x:1,y:0});
 assert(p.x>x&&g.t<e.poseUntil);near(g.timer,time-.02);
 const next=p.x;
 g.dash();g.update(.02,{x:1,y:0});
 assert(p.x>next&&p.dash>0&&g.t<e.poseUntil);
 g.hurt(10,e);
 assert(!cues.includes('hurt'));
 for(let i=0;i<15;i++)g.update(.02,{x:1,y:0});
 assert.equal(g.impacts.length,0);assert.equal(g.shake,0)
}
{
 const g=start(),e=target(g);g.hit(e,1,2);
 near(e.poseUntil,.032);assert.equal(g.holdUntil,0);
 g.t=.25;g.p.rage=2;
 const hp=e.hp;
 g.hit(e,10,2);near(hp-e.hp,15.5);
 near(e.poseUntil,.316);assert(e.label.critical);assert.equal(cues.at(-1),'crit');
 const b=target(g,10);b.guard=1;
 g.hit(b,50,2);
 near(1000-b.hp,50*1.55*.16*(.35+g.t*.048));
 assert.equal(cues.at(-1),'boss');
 g.p.shield=99;g.hurt(10,e);assert.equal(cues.at(-1),'block');assert.equal(g.p.hp,g.maxhp);
 g.hurt(20,e);assert.equal(cues.at(-1),'block');
 g.p.ifr=0;g.p.shield=0;g.hurt(10,e);
 assert.equal(cues.at(-1),'hurt');assert.equal(g.shake,6);
 g.t++;g.p.ifr=0;g.hurt(1e6);
 assert.equal(g.view,'lost');assert.equal(cues.filter(k=>k==='hurt').length,2)
}
{
 const g=start();
 const dead=target(g);dead.hp=0;g.hit(dead,5,8);
 g.hit(target(g),1);g.hit(target(g,5,830),15,0);
 assert.equal(cues.length,0);assert.equal(g.impacts.length,0);
 const e=target(g);g.fire(g.p,0,5,8);assert.equal(cues.length,0);
 g.hit(e,20,11,true);assert.equal(cues.at(-1),'ranged')
}
{
 const g=start();
 for(let i=0;i<98;i++)target(g);
 const b=target(g,10);
 g.blast(g.p,160,2,'#fff',6);
 assert.deepEqual(cues,['melee','boss']);assert.equal(g.impacts.length,11);
 assert.equal(g.texts.length,70);
 for(let i=0;i<25;i++){g.t+=.005;g.p.ifr=0;g.hurt(.1,b)}
 assert.equal(g.impacts.length,14);
 for(const fx of g.impacts)for(const key of ['dir','x','y','stop','at','seed'])assert(Number.isFinite(fx[key]));
 g.clear();assert.equal(g.impacts.length,0);assert.equal(g.shake,0)
}
console.log('PASS movement, dash and simulation clock during pose holds, rage/guard damage, shield, i-frames, lethal hit, distant/missed hits, 99-target feedback caps')
