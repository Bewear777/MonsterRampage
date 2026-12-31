const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let seed=197;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const src=['data','skills','weapons','game','encounters','terrain'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n');
const {Run,Skills,dist}=Function('Math',src+'\nreturn {Run,Skills,dist}')(math);
const bridge={skillSystem:true,save(){},view(){},sound(){},note(){},discover(){},evolved(){},autoSkill:true,trail:-1,finish(){},record(){},defeat(){}};
function choose(g){
 if(g.view==='skillLearn'){
  let i=g.learnCards.findIndex(c=>c.slot!==undefined);if(i<0)i=0;if(g.learnCards[i].gene!==undefined)g.pickMutation(i);else g.pickSkill(i);if(g.view==='skillReplace')g.finishSkill(g.pendingSkill, g.org.findIndex(o=>o.star===1)>=0?g.org.findIndex(o=>o.star===1):0);
 }else if(g.view==='replace'){g.gainGene(g.pending,0)}else if(g.view==='research'){g.labPicks=Skills.ready(g).slice(0,2);Skills.completeLab(g)}
 else if(g.view==='shop'){
  for(let i=0;i<g.bag.length;i++){let c=g.bag[i];if(c.sold||g.gold<c.cost||c.skill===undefined||c.slot===undefined&&g.org.length>=4)continue;g.buy(i)}
  g.next()
 }else if(g.opts?.length)g.choose(g.opts[0]);
}
function trial(who,d,moving,wave=1,maxW=wave){seed=197;let g=new Run(who,d,bridge);g.wave=wave;if(wave===8){g.route=0;g.phase=1;g.level=12;g.org=[0,1,2,4].map((k,i)=>Skills.create(who*10+k,i<2?4:3));g.p.base+=18;g.p.hp=g.maxhp;g.gen=[30,33,36,32,28];}g.start();let minHP=g.p.hp,hit=0,x=1,y=0;
 for(let i=0;i<18000&&g.view!=='lost'&&g.cleared<maxW;i++){
  if(g.view!=='play'){choose(g);continue}
  if(moving&&i%6===0){let best=-Infinity;
   for(let j=0;j<20;j++){let a=j*Math.PI/10,dx=Math.cos(a),dy=Math.sin(a),q={x:g.p.x+dx*115,y:g.p.y+dy*115};if(q.x<115||q.x>2725||q.y<105||q.y>1663)continue;
    let near=1e5,sum=0;for(let e of g.en){const d=dist(e,q);near=Math.min(near,d);sum+=Math.exp(-d/70)}
    let shots=g.shots.filter(z=>z.bad).reduce((a,z)=>a+Math.exp(-dist(z,q)/36),0),warn=g.traps.reduce((a,z)=>a+(dist(z,q)<z.r+15?50:0),0);
    const score=Math.min(near,240)-sum*18-shots*65-warn;if(score>best){best=score;x=dx;y=dy}
   }
  }
  if(moving&&g.closest(g.p,85)&&g.p.dcd<=0){g.p.dx=x;g.p.dy=y;g.dash()}
  let before=g.p.hp;g.update(.02,moving?{x,y}:{x:0,y:0});if(g.p.hp<before-.1)hit++;minHP=Math.min(minHP,g.p.hp);
 }
 return {who,mode:d,moving,wave,cleared:g.cleared,secs:+g.sec.toFixed(1),hp:+g.p.hp.toFixed(1),minHP:+minHP.toFixed(1),hits:hit,kills:g.kills,view:g.view};
}
for(const d of [1,2]){for(const who of [0,5,7,10]){let still=trial(who,d,false),moving=trial(who,d,true);console.log(still,moving);assert(still.view==='lost'&&still.hits>0);if(d===1)assert.equal(moving.cleared,1);}}
for(const d of [1,2]){let still=trial(7,d,false,8),moving=trial(7,d,true,8);console.log('BUILT TANK',still,moving);assert(still.hits>0);assert(still.minHP<110)}
console.log('3.1 real combat pressure tests complete')
