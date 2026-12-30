const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['data','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {Run,genes,dist}=Function(src+'\nreturn {Run,genes,dist}')();
assert.equal(genes[63][0],'灵兽乐园');
const notes=[],bridge={save(){},view(){},sound(){},note(s){notes.push(s)},discover(){},evolved(){},autoSkill:false,trail:-1};
for(let who=0;who<13;who++){
 const g=new Run(who,1,bridge);g.start();g.gen=[63];g.skill();
 const a=g.allies.filter(a=>a.paradise);
 assert.equal(a.length,2);assert(a.every(a=>a.id===who&&a.t===8&&a.mul===2));
 assert(dist(a[0],a[1])>210);
 assert(notes.at(-1).includes('灵兽乐园'));
}
const g=new Run(5,1,bridge);g.wave=8;g.start();g.gen=[63];g.allies=[];
for(let i=0;i<22;i++)g.ally(3,999);
const normal=g.allies.slice();g.skill();assert.equal(g.allies.length,24);
const first=g.allies.filter(a=>a.paradise);g.p.scd=0;g.skill();assert.equal(g.allies.length,24);
assert(g.allies.every(a=>!first.includes(a)));assert(normal.every(a=>g.allies.includes(a)));
g.allies=g.allies.filter(a=>a.paradise);g.org=[];g.en=[];g.spawnDelay=100;g.p.ifr=100;g.p.scd=100;g.shots=[];g.spawn(5,false,g.p.x+360,g.p.y);
for(let i=0;i<7;i++)g.update(.02,{x:0,y:0});
assert(g.shots.some(s=>s.ally),'clones fire real shots');
for(let i=0;i<420;i++)g.update(.02,{x:0,y:0});assert(!g.allies.some(a=>a.paradise),'expires after 8 s');
const h=new Run(0,1,bridge);h.start();h.gen=[63];h.rage(100);assert.equal(h.allies.filter(a=>a.paradise).length,0);
h.p.scd=0;h.jam=63;h.skill();assert.equal(h.allies.filter(a=>a.paradise).length,0);
h.jam=-1;h.p.scd=0;h.en=[];h.spawn(5,false,h.p.x+80,h.p.y);bridge.autoSkill=true;h.tryAutoSkill();assert.equal(h.allies.filter(a=>a.paradise).length,2);
console.log('PASS 13 monsters, two 8s 2x clones, separated positions, full-cap guaranteed, auto skill, actual fire, expiry, no rage/jammed clone');
