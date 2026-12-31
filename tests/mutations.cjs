// Combat and save regression for stackable mutations. Use the browser's rules.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
let seed=31,force=null;
const math=Object.create(Math);
math.random=()=>force??((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {Run,Skills,genes,basicStart,rar,fam}=Function('Math',src+'\nreturn {Run,Skills,genes,basicStart,rar,fam}')(math);
const sounds=[],book=[];
const bridge={skillSystem:true,autoSkill:false,view(){},sound(k){sounds.push(k)},note(){},save(){},discover(i){book.push(i)},evolved(){},unlock(){},finish(){},trail:-1};
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
function run(diff=1,original=[]){
 const g=new Run(2,diff,bridge);
 g.wave=4;g.gen=[...original];g.start();g.en=[];g.p.ifr=0;g.spawnDelay=100;sounds.length=0;
 return g
}
function enemy(g,hp=1000){const e=g.spawn(5,false,g.p.x+75,g.p.y);e.hp=e.max=hp;return e}
function add(g,id,n=1){while(n--)assert(g.mutate(id))}
const idle={x:0,y:0};
assert.equal(basicStart,72);assert.equal(genes.length,82);
{
 const original=[0,10,20,30,40,50],g=run(1,original);
 assert(!g.mutate(71));assert(!g.mutate(82));assert(!g.mutate(72.5));
 const before=g.maxhp;
 for(let i=basicStart;i<genes.length;i++){
  assert.equal(fam(i),6);assert.equal(rar(i),3);assert.equal(g.stack(i),0);
  for(let j=1;j<=genes[i][2];j++){
   g.go('skillLearn');g.learnCards=[{gene:i}];g.pickMutation(0);
   assert.equal(g.view,'play');assert.equal(g.stack(i),j);assert.equal(book.at(-1),i)
  }
  assert(!g.mutate(i));assert.equal(g.stack(i),genes[i][2])
 }
 assert.equal(g.maxhp,before+60);assert.equal(g.p.hp,g.maxhp);assert.deepEqual(g.gen,original);
 for(let i=0;i<60;i++){g.draft();assert.equal(g.learnCards.length,4);assert(g.learnCards.every(c=>!(c.gene>=basicStart)))}
 const cp=JSON.parse(JSON.stringify(g.checkpoint()));
 for(let i=0;i<3;i++){
  const h=run();h.restore(cp);assert.deepEqual(h.mutations,g.mutations);assert.deepEqual(h.gen,original);
  assert.equal(h.p.hp,g.p.hp);assert.equal(h.maxhp,g.maxhp);close(h.speed,g.speed);close(h.rate(),g.rate());close(h.damage(),g.damage())
 }
 delete cp.mutations;cp.skillSchema=1;cp.p.hp=before;
 const h=run();h.restore(cp);assert.deepEqual(h.mutations,{});assert.equal(h.maxhp,before);
 h.restoreMutations({71:5,72:99,73:-4,74:'6',75:1.5,999:1});assert.deepEqual(h.mutations,{72:5})
}
{
 const g=run(1,[26,66,70]),p=g.p,hp=p.hp;
 add(g,72);p.shield=10;p.scd=5;force=.0299;g.hurt(30);
 assert.equal(p.hp,hp);assert.equal(p.shield,10);assert.equal(p.scd,5);assert(!g.dodged);assert(!p.fury);assert(!sounds.includes('hurt'));
 p.ifr=0;force=.03;g.hurt(30);assert(p.hp<hp);assert(sounds.includes('hurt'));
 add(g,72,4);const h=p.hp;p.ifr=0;force=.1499;g.hurt(10);assert.equal(p.hp,h);
 p.ifr=0;force=.15;g.hurt(10);assert(p.hp<h);force=null
}
{
 const g=run(),e=enemy(g);g.p.hp=10;add(g,73,2);g.hit(e,100,6);close(g.p.hp,10+2*.43);
 g.hit(e,100,6,true);g.hit(e,100);close(g.p.hp,10+2*.43); // allies & secondary damage
 const tiny=enemy(g,5);g.hit(tiny,1000,6);g.hit(tiny,1000,6);close(g.p.hp,10+2.1*.43); // no excess overkill or dead hits
 const big=enemy(g,1e6);g.hit(big,50000,6);close(g.p.hp,10+.36*g.maxhp);
 g.heal(9999);close(g.p.hp,10+.36*g.maxhp);assert.equal(g.texts.filter(t=>t.total).length,1);
 const h=run(2);h.p.hp=1;add(h,73,4);h.hit(enemy(h,1e6),1e4,2);close(h.p.hp,1+.23*h.maxhp)
}
{
 const g=run();g.p.hp=12;add(g,74,3);
 g.go('pause');g.update(3.1,idle);close(g.p.hp,12);g.go('play');
 for(let i=0;i<74;i++)g.update(.04,idle);close(g.p.hp,12);
 g.update(.04,idle);close(g.p.hp,12+.43*6);
 for(let i=0;i<75;i++)g.update(.04,idle);close(g.p.hp,12+.43*12)
}
{
 const g=run(),p=g.p,x=p.x,s=g.speed;add(g,75,3);close(g.speed,s*1.12);
 g.update(.1,{x:1,y:0});close(p.x,x+s*.112);
 const d={x:p.x+177,y:p.y,amt:2,age:0};g.drops=[d];g.update(.01,idle);assert(!d.magnet);
 add(g,81);g.update(.01,idle);assert(!d.magnet);add(g,81);g.update(.01,idle);assert(d.magnet);
 for(let i=0;i<60;i++)g.update(.02,idle);assert.equal(g.xp,2)
}
{
 const g=run(),e=enemy(g);add(g,76,2);
 force=.1199;g.hit(e,100,6);close(e.hp,845);assert(sounds.includes('crit'));assert(e.label.critical);
 force=.12;g.hit(e,100,6);close(e.hp,745);
 force=.001;g.hit(e,100);close(e.hp,645);
 g.p.rage=1;g.hit(e,100,6);close(e.hp,490);force=null
}
{
 const g=run();g.p.hp=25;const hp=g.maxhp;add(g,77,2);
 assert.equal(g.maxhp,hp+20);assert.equal(g.p.hp,45);
 add(g,78,5);g.hurt(20);assert.equal(g.p.hp,45-Math.ceil(20*1.75*.85));
 g.p.ifr=0;g.p.hp=100;g.p.arm=.8;g.hurt(20);assert.equal(g.p.hp,100-Math.ceil(20*1.75*.54));
 add(g,79,3);const e=enemy(g);g.hit(e,100,2);close(e.hp,879);
 add(g,80,3);close(g.rate(),1.21);g.org[0].cd=g.weapons[0].cd=1;
 g.update(.1,idle);close(g.org[0].cd,.879);close(g.weapons[0].cd,.879)
}
{
 // Individual effects survive. A newly equipped second heart activates now,
 // but unequipping it never leaves an invisible extra life.
 const g=run();g.gen=[38];g.hurt(1e5);close(g.p.hp,g.maxhp*.65);assert.equal(g.view,'play');
 g.p.ifr=0;g.hurt(1e5);assert.equal(g.view,'lost');
 const h=run(1,[38]);h.gen=[];h.hurt(1e5);assert.equal(h.view,'lost');
 const a=run(1,[42,44,46,69]);a.fire(a.p,0,5,4,{bounce:2,pierce:2});a.fire(a.p,0,5,4,{bad:true});
 assert.equal(a.shots[0].bounce,4);assert.equal(a.shots[0].pierce,3);assert(a.shots[0].seek);
 assert.equal(a.shots[1].bounce,0);assert.equal(a.shots[1].pierce,0);assert(!a.shots[1].seek);
 for(const action of ['dash','skill']){
  a.org[0].cd=a.weapons[0].cd=3;a[action]();assert.equal(a.org[0].cd,0);assert.equal(a.weapons[0].cd,0)
 }
 const b=run(1,[58]);b.go('skillLearn');b.free=1;b.gold=0;b.draft();b.refreshDraft();
 assert.equal(b.gold,0);assert.equal(b.free,0);assert.equal(b.learnCards.length,4)
}
{
 // No hidden bonuses from filling any of the six original families.
 const a=run(1,[10,12,13,15,16,17]);assert.equal(a.allies.length,5);
 const e=enemy(a);a.hit(e,10,2,true);close(e.hp,990);assert.equal(a.fx.length,0);
 const b=run(1,[20,23,26,28,29,65]);b.wkills=100;b.p.hp=2;close(b.rate(),1);close(b.damage(),1);
 b.hurt(200);assert.equal(b.view,'lost');
 const c=run(1,[30,31,32,33,35,36]);c.p.hp=5;c.p.shield=0;c.heal(10);c.shield(10);close(c.p.hp,9.3);close(c.p.shield,5.6);assert.equal(c.fx.length,0);
 c.hurt(200);assert.equal(c.view,'lost');
 const d=run(1,[40,41,42,44,46,47]);close(d.rate(),1);d.spec(.5);assert.equal(d.allies.length,0);
 const f=run(1,[52,53,54,56,57,70]);assert.equal(f.fee,2);f.gold=20;f.endWave();assert.equal(f.pays,12+2+4+5);
 const k=run(1,[0,1,3,4,5,7]);const o=k.org[0];o.cd=1;Skills.cast(k,o,.2,0);close(o.cd,.8)
}
console.log('PASS 10 basic mutations, all 52 stack levels, six independent rare slots, reload, damage/armor/heal caps, no family bonuses, projectile & cooldown traits')
