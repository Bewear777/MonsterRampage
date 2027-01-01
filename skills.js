// Each monster owns four common skills and two skills per evolution path.
// IDs are immutable: hero*10+local. The four equipped slots contain a base
// skill or a single, terminal fusion. Elemental status is now a property of a skill,
// not a universal equipment pool.
const Skills=(()=>{
 const defs=[
 [['龙焰吐息','cone',0],['熔火弹','bomb',0],['焰尾横扫','sweep',6],['火翼回旋','orbit',9],['翼龙火径','trail',0],['赤翼穿空','lance',0],['熔岩地狱','volcano',12],['龙甲震荡','slam',10],['三首炎弹','volley',0],['灾龙裂天','meteor',12]],
 [['孢子飞弹','field',1],['弹跳菌球','bounce',1],['菌菇地雷','trap',12],['毒雾花伞','cloud',1],['花粉飘舞','fan',9],['花冠种子','healshot',1],['瘴气沼泽','vortex',1],['毒菌爆发','volcano',1],['双生猎孢','summon',11],['孢子蜂群','seek',1]],
 [['装甲炮','bomb',2],['旋转锯片','blade',6],['磁力雷球','bounce',7],['哨戒机塔','turret',13],['堡垒火炮','meteor',2],['重型榴弹阵','volley',2],['金甲巨钳','slam',6],['磁暴反击','pulse',7],['电弧脉冲','chain',7],['飞甲导弹群','seek',2]],
 [['魂光飞弹','seek',3],['幽灵幻身','summon',3],['冥火圈','cloud',3],['灵魂勾镰','blade',6],['夜翼蝠群','swarm',3],['梦魇收割','sweep',5],['星魂环','orbit',9],['星灵镜','reflect',8],['九尾幻阵','幻影',3],['狐焰穿魂','lance',3]],
 [['弹跳果冻','bounce',4],['史莱姆冲击','slam',10],['粘团吞噬','vortex',14],['分裂黏弹','volley',4],['冰川晶爆','frost',8],['寒潮果冻','wave',8],['黄金弹雨','fan',4],['金币轰击','meteor',12],['分裂军团','summon',11],['黏液绞索','chain',4]],
 [['冰锥飞羽','lance',8],['雪狐冰环','frost',8],['冰晶回旋','blade',8],['追踪雪团','seek',8],['霜羽连刺','volley',8],['冰川裂痕','line',8],['踏雪霜径','trail',8],['月霜大浪','wave',8],['幻狐雪影','幻影',3],['冰焰狐火','volcano',8]],
 [['电弧耳尖','chain',7],['雷团蹦击','bomb',7],['闪电扇','fan',7],['雷尾回旋','blade',7],['风雷穿梭','trail',7],['迅雷追踪','seek',7],['雷钩震荡','pulse',7],['震耳雷环','slam',7],['超导轨炮','line',7],['电磁反击','reflect',7]],
 [['翠竹重击','slam',6],['竹叶飞镖','fan',9],['滚滚震波','wave',10],['护竹反弹','reflect',6],['竹林落雨','meteor',9],['万竹根缚','trap',12],['铁掌环扫','sweep',6],['竹甲护卫','summon',11],['莲花回旋','orbit',9],['净莲爆轰','pulse',12]],
 [['水刃喷射','lance',10],['鲨尾风暴','sweep',10],['吞浪水球','bomb',10],['猎食漩涡','vortex',14],['深海獠牙','sweep',5],['掠食水影','幻影',3],['潮汐巨浪','wave',10],['破浪水枪','line',10],['海眼漩涡','vortex',14],['深渊水柱','meteor',10]],
 [['星羽飞弹','seek',9],['星尘落雨','meteor',12],['星环飞刃','orbit',9],['引星黑洞','vortex',14],['流星弹链','bounce',9],['星羽齐射','volley',9],['梦灵伙伴','summon',3],['月夜幻影','幻影',3],['黑日引力','vortex',14],['终夜星瀑','volcano',12]],
 [['蜂针连射','lance',9],['蜂蜜黏球','bounce',4],['工蜂巡游','swarm',11],['花粉雷阵','trap',12],['蜂巢卫队','summon',11],['女王金针','volley',9],['螺旋蜂枪','line',9],['突刺蜂潮','fan',9],['琥珀护环','reflect',2],['蜜晶巨爆','bomb',2]],
 [['泡泡水弹','bounce',4],['粉鳃潮汐','wave',10],['珊瑚泡阵','field',8],['泡泡追踪','seek',4],['珊瑚回声','healshot',8],['珊瑚声波','pulse',10],['潮刃双旋','blade',8],['水浪切割','line',8],['深海诱灯','vortex',14],['深海闪光','chain',8]],
 [['叶片飞刃','fan',4],['芽角冲击','slam',6],['种子陷阱','trap',12],['藤蔓牢笼','field',1],['繁花花雨','meteor',9],['自然花灵','summon',11],['重角突阵','line',6],['荆棘横扫','sweep',6],['星月叶刃','blade',4],['月光鹿灵','幻影',3]]
 ];
 // type: [cooldown, base power, usable distance, visible mount, description]
 const kinds={
 cone:[.92,23,200,0,'朝敌人扇形喷射，命中正面的群怪'],bomb:[1.18,30,465,2,'追踪爆弹在目标处爆炸'],sweep:[1.12,35,163,6,'环扫近身敌人，造成高额群伤'],orbit:[1.85,23,190,9,'放出环绕飞刃，向四周穿刺'],trail:[2.15,18,340,0,'留下沿移动方向排列的持续伤害区'],lance:[.77,29,475,8,'高速贯穿射击，多只敌人可同时受伤'],volcano:[2.65,33,425,12,'在密集敌群下连续爆发三次'],slam:[1.55,43,175,10,'重击地面，震退附近敌人'],volley:[1.36,20,415,2,'多发扇射穿透并追踪目标'],meteor:[2.35,47,520,12,'锁定密集区域降下延时重击'],field:[1.7,14,430,1,'向敌群投下持续伤害区域'],bounce:[.70,18,440,4,'弹丸会在多个敌人间弹跳'],trap:[2.2,51,400,12,'目标脚下布设延时爆破陷阱'],cloud:[1.86,13,215,1,'身边环状持续伤害，近身清怪'],fan:[1.10,19,400,9,'五枚扇面弹片覆盖宽阔范围'],healshot:[2.1,24,380,1,'冲击敌群并少量恢复生命'],vortex:[2.8,16,450,14,'制造引力场，牵引并持续打击敌人'],summon:[5.6,20,480,3,'召唤临时伙伴，持续自动射击'],seek:[.93,19,500,3,'多枚追踪弹自动寻找目标'],blade:[1.48,30,420,6,'回旋飞刃穿透敌人后折返'],turret:[6.5,23,480,13,'部署机塔，在原地向敌群持续开火'],pulse:[1.65,37,240,7,'脉冲震荡并短暂减速附近敌人'],chain:[1.28,24,480,7,'闪击目标并连锁多名敌人'],swarm:[3.8,19,450,11,'召唤短时先锋并射出多枚追踪弹'],reflect:[2.7,28,330,2,'击碎身边敌方飞弹，反击附近敌人并少量加盾'],frost:[1.75,26,220,8,'寒环减速并短暂冻结小怪'],wave:[1.55,35,220,10,'向周围放出强力震荡波'],line:[1.95,39,495,8,'狭长直线穿刺，击中沿线的敌人'],幻影:[4.5,23,470,3,'召唤幻影并发射追踪灵光']
 };
 const colors0=['#ff9953','#c779ec','#71e6ef','#d0b4ff','#6be7a7','#b8efff','#ffe477','#85eaa5','#6ef5ee','#c1a8ff','#ffd978','#ffacd3','#b7ed76'];
 const typeIcons={cone:'fire',bomb:'bomb',sweep:'claw',orbit:'burst',trail:'dash',lance:'wing',volcano:'fire',slam:'wave',volley:'gun',meteor:'star',field:'mush',bounce:'drop',trap:'bomb',cloud:'mush',fan:'wing',healshot:'heart',vortex:'orb',summon:'egg',seek:'ghost',blade:'claw',turret:'gear',pulse:'bolt',chain:'bolt',swarm:'egg',reflect:'shield',frost:'ice',wave:'wave',line:'bolt',幻影:'ghost'};
 const book=defs.flatMap((entries,who)=>entries.map(([name,type,visual],i)=>{
  let [cd,power,range,icon,desc]=kinds[type];
  // Same attack pattern can represent a genuinely different lineage,
  // with the hero's unique projectiles, visual socket, color and tuning.
  return {key:who*10+i,who,branch:i<4?-1:Math.floor((i-4)/2),name,type,visual:icon,kind:visual,icon:typeIcons[type]||parts[icon][4],cd:cd*(i>=4?1.12:1),power:power*(i>=4?1.16:1),range,desc,color:colors0[who]}
 }));
 for(let who=0;who<defs.length;who++)for(let route=0;route<3;route++){const skills=book.filter(d=>d.who===who&&d.branch===route);beasts[who][11][route][1]='解锁「'+skills[0].name+'」与「'+skills[1].name+'」。'+skills[0].desc+'；'+skills[1].desc+'。'}
 const get=k=>book[k],keys=o=>o.combo||[o.skill];
 // Each unordered pair of schools has one finished skill. The table is
 // shared by the codex, station, outfit, HUD and battle simulation.
 const schools={
  刃:['sweep','orbit','slam','wave','blade'],
  矢:['lance','bounce','fan','volley','line','seek','cone','bomb'],
  阵:['trail','meteor','volcano','field','cloud','trap'],
  律:['vortex','pulse','frost','reflect','chain'],
  灵:['summon','turret','swarm','幻影','healshot']
 };
 for(const d of book)d.school=Object.keys(schools).find(s=>schools[s].includes(d.type));
 const recipes=[],pairMap=new Map();
 function recipe(pair,style,name,desc,icon,color,visual,cd,range,run){
  const [a,b]=pair,r={pair:a+' × '+b,style,name,desc,icon,color,visual,cd,range,run};
  recipes.push(r);pairMap.set(a+b,r);pairMap.set(b+a,r)
 }
 const fusionProfile=kk=>pairMap.get(get(kk[0]).school+get(kk[1]).school);
 const name=o=>o.combo?fusionProfile(o.combo).name:get(o.skill)?.name||parts[o.id][0];
 const describe=o=>o.combo?fusionProfile(o.combo).desc:get(o.skill)?.desc||parts[o.id][1];
 const cooldown=(g,o)=>(o.combo?fusionProfile(o.combo):get(o.skill)).cd*(g.has(5)&&o.star===4?.85:1);
 const fusionSlot=kk=>{
  const combo=kk.slice(0,2).sort((a,b)=>a-b);
  return {combo,skill:combo[0],star:4,cd:0,id:fusionProfile(combo).visual}
 };
 const eligible=g=>book.filter(d=>d.who===g.who&&(d.branch===-1||d.branch===g.route));
 const create=(k,star=1)=>({skill:k,id:get(k).visual,star,cd:0});
 const label=o=>o.combo?'高级 Lv.'+o.star:'Lv.'+o.star;
 // A fusion is an independent finished skill, not ownership of its ingredients.
 // Consumed base skills can be learned again from Lv.1; only equipped bases block duplicates.
 const available=g=>eligible(g).filter(d=>!g.org.some(o=>!o.combo&&o.skill===d.key));
 const pairKey=kk=>kk.slice().sort((a,b)=>a-b).join(':');
 function init(g){g.org=[create(g.who*10),create(g.who*10+1)]}
 function restore(g,cp){
  const valid=new Set(eligible(g).map(d=>d.key)),used=new Set(),fusions=new Set(),out=[];
  const saved=Array.isArray(cp.org)?cp.org:[];
  for(const o of (cp.skillSchema?saved:saved.slice().sort((a,b)=>b.star-a.star))){
   if(out.length>=4)break;
   // A 3.0 chain stores the first fusion first. Consume that pair exactly
   // once; any further ingredients can be learned again from level one.
   const fused=Array.isArray(o.combo);
   let kk=[...new Set(fused?o.combo:[o.skill])].filter(k=>valid.has(k)&&(fused||!used.has(k))).slice(0,2);
   if(fused&&(kk.length!==2||fusions.has(pairKey(kk))))continue;
   if(!kk.length){
    if(cp.skillSchema)continue;
    const match=eligible(g).find(d=>d.visual===o.id&&!used.has(d.key))||eligible(g).find(d=>!used.has(d.key));
    if(!match)continue;
    kk=[match.key]
   }
   out.push(fused?fusionSlot(kk):create(kk[0],clamp(Math.floor(Number(o.star))||1,1,4)));
   if(fused)fusions.add(pairKey(kk));else used.add(kk[0])
  }
  g.org=out.length?out:[create(g.who*10)];
  if(cp.stage==='shop'&&!cp.skillSchema)g.rollShop();
  // Old exhausted-pool shops had only a consumable. Refill missing skill offers
  // without charging a reroll, removing purchases, or restocking sold cards.
  else if(cp.stage==='shop'&&g.org.length<4&&available(g).length&&Array.isArray(g.bag)&&!g.bag.some(c=>c.skill!==undefined)){
   g.bag=[...rollShop(g).filter(c=>c.skill!==undefined),...g.bag];
  }
 }
 function options(g,n=3){
  let upgrades=g.org.flatMap((o,i)=>o.star<4?[{slot:i,skill:o.skill}]:[]),news=available(g).map(d=>({skill:d.key}));
  let result=[];
  const unique=news.filter(c=>get(c.skill).branch===g.route&&g.route>=0);
  if(unique.length)result.push(choice(unique));
  else if(g.org.length<4&&news.length)result.push(choice(news));
  if(upgrades.length)result.push(choice(upgrades));
  const remaining=news.filter(c=>!result.includes(c));
  if(remaining.length&&result.length<2)result.push(choice(remaining));
  let pool=[...upgrades,...news].filter(o=>!result.includes(o));
  return result.concat(drawN(pool,n-result.length))
 }
 function card(g,c){return c.slot!==undefined?g.org[c.slot]:create(c.skill)}
 function learn(g,c,replace=-1){
  if(c.slot!==undefined){const o=g.org[c.slot];if(!o||o.combo||o.skill!==c.skill||o.star>=4)return false;o.star++;o.cd=0;return true}
  if(!available(g).some(d=>d.key===c.skill))return false;
  if(g.org.length<4)g.org.push(create(c.skill));
  else if(replace>=0&&replace<g.org.length){g.org.splice(replace,1,create(c.skill));if(g.who===4){g.p.base+=2;g.heal(2)}}
  else return false;
  return true
 }
 function rollShop(g){
  let cards=options(g,3).map(c=>({...c,id:get(c.skill).visual,star:c.slot!==undefined?g.org[c.slot].star+1:1,cost:Math.ceil((c.slot!==undefined?7+g.org[c.slot].star*3:10)*(g.has(53)?.8:1))}));
  const id=15+roll(4);cards.push({id,star:1,cost:Math.ceil([6,11,12,10][id-15]*(g.has(53)?.8:1))});return cards
 }
 function ready(g){
  return g.org.flatMap((o,i)=>{
   const d=get(o.skill);
   return o.star===4&&!o.combo&&d?.who===g.who&&(d.branch===-1||d.branch===g.route)?[i]:[]
  })
 }
 function canFuse(g,a,b){
  const slots=ready(g);
  if(a===b||!slots.includes(a)||!slots.includes(b))return false;
  const kk=[g.org[a].skill,g.org[b].skill];
  return kk[0]!==kk[1]&&!g.org.some(o=>o.combo&&pairKey(o.combo)===pairKey(kk))
 }
 function fuse(g,a,b){
  if(!canFuse(g,a,b))return false;
  const kk=[g.org[a].skill,g.org[b].skill];
  const lo=Math.min(a,b),hi=Math.max(a,b);
  g.org.splice(hi,1);g.org.splice(lo,1,fusionSlot(kk));
  return true
 }
 function updateLab(g,dt){
  const slots=ready(g);
  if(!slots.some((a,i)=>slots.slice(i+1).some(b=>canFuse(g,a,b)))){g.lab=null;return}
  if(!g.lab&&!g.labUsed&&(g.grade||g.timer>6)){
   const a=rand()*tau;let q=null;
   for(let i=0;i<24;i++){let p=offset(g.p,a+i*2.4,235+(i>12?80:0));if(p.x>X+40&&p.x<W-X-40&&p.y>Y+40&&p.y<H-Y-40&&(!g.field.site||dist(p,g.field.site)>125)){q=p;break}}
   if(q){g.lab={...q,progress:0};g.notice('研究站已刷新 · 走近停步融合两项满级技能');g.fxAt(q,'#d7adff',95,.7)}
  }
  const lab=g.lab;if(!lab)return;
  if((lab.exitUntil||0)>g.t)return;
  if(dist(g.p,lab)<55&&!g.p.walk&&g.p.dash<=0){lab.progress+=dt;if(lab.progress>=.38){lab.progress=0;g.labPicks=[];g.go('research')}}
  else lab.progress=0
 }
 function completeLab(g){
  if(g.view!=='research'||g.labPicks?.length!==2||!fuse(g,...g.labPicks))return false;
  const fusedName=name(g.org[Math.min(...g.labPicks)]),lab=g.lab;g.lab=null;g.labUsed=true;g.labPicks=[];g.go('play');g.fxAt(lab||g.p,'#ffe7a0',140,.8);g.notice('获得「'+fusedName+'」· 空槽可重新学习原始技能');g.sound('power');g.bridge.save();return true
 }
 function leaveLab(g){if(g.lab){g.lab.progress=0;g.lab.exitUntil=g.t+1.3}g.labPicks=[];g.go('play')}
 const scale=[0,1,1.30,1.64,2.0];
 function execute(g,d,lv,powerScale=1){
  const p=g.p,e=g.closest(p,d.range*(1+.07*(lv-1))*(g.has(1)?1.17:1)+20);if(!e)return false;
  let a=angle(p,e),v=d.kind,c=d.color,pow=d.power*scale[lv]*powerScale,
    range=d.range*(1+.07*(lv-1))*(g.has(1)?1.17:1)*([0,5,6,10].includes(v)&&g.has(20)?1.25:1);
  if([0,5,6,10].includes(v)&&g.has(20))pow*=1.45;
  if(g.has(0))pow*=1.13;if(g.has(3))pow*=1.18;
  // Visual metadata is local to a cast. The renderer never advances simulation.
  const art=typeof HeroFX==='undefined'?null:HeroFX.begin(g,d,lv,a,range);
  const fire=(pos,theta,n=pow,opt={})=>{
   const opts={...opt,skillTint:c,heroFX:art};
   if(g.has(47))for(let j of [-1,1])g.fire(pos,theta+j*.075,n*.8,v,opts);
   else g.fire(pos,theta,n,v,opts)
  };
  const burst=(pos,r,n=pow,knock=0)=>{
   const first=g.fx.length;
   g.blast(pos,r,n,c,v,knock);
   if(art)HeroFX.burst(g,art,first,pos,r)
  };
  const zone=(...args)=>{
   g.aura(...args);
   if(art)HeroFX.zone(g,art,g.circles[g.circles.length-1])
  };
  const allyStart=g.allies.length;
  let group=()=>g.en.slice().filter(x=>x.hp>0);
  switch(d.type){
   case 'cone':if(!art)g.fxAt(p,c,range,.31,'fan',e);for(const q of group())if(dist(p,q)<range+q.r&&cos(a-angle(p,q))>.32)g.hit(q,pow,v);fire(p,a,pow*.55,{pierce:2,t:.55,r:9});break;
   case 'bomb':fire(p,a,pow,{seek:true,blast:75+lv*8,r:10});break;
   case 'sweep':burst(p,range,pow,100);break;
   case 'orbit':for(let i=0;i<4+lv;i++){const q=offset(p,tau*i/(4+lv),70);fire(q,angle(p,q),pow*.83,{pierce:2,v:340,r:9})}if(!art)g.fxAt(p,c,110,.43);break;
   case 'trail':for(let i=0;i<3;i++){let q=offset(p,a+pi,45+i*60);zone(q,55+lv*5,pow*.49,v,2.15)}fire(p,a,pow,{pierce:2});break;
   case 'lance':fire(p,a,pow,{pierce:2+lv,r:7,v:640,sting:d.who===10});break;
   case 'volcano':for(let i=0;i<3;i++)zone(offset(e,i*tau/3,40+lv*8),75+lv*7,pow,v===12?12:v,.12,.25+i*.26);break;
   case 'slam':burst(p,range,pow,220);break;
   case 'volley':for(let i=-1;i<=1;i++)fire(p,a+i*.22,pow*.82,{pierce:1+lv,seek:lv===4,r:8});break;
   case 'meteor':zone(g.dense(),100+lv*10,pow,12,.1,.48);if(!art)g.fxAt(e,c,105,.4);break;
   case 'field':zone(e,95+lv*8,pow,v,2.05);break;
   case 'bounce':fire(p,a,pow,{bounce:2+lv,seek:true,v:465,r:8});break;
   case 'trap':zone(e,100+lv*6,pow,12,.1,.58);break;
   case 'cloud':zone(p,100+lv*12,pow,v,2.1);break;
   case 'fan':for(let i=-2;i<=2;i++)fire(p,a+i*.235,pow*.72,{pierce:1+(lv>=3),leaf:d.who===12});break;
   case 'healshot':burst(e,80+lv*7,pow);g.heal(1.3+lv*.8);break;
   case 'vortex':zone(e,105+lv*15,pow,14,2.4);break;
   case 'summon':for(let j=0;j<1+Number(g.has(16));j++)g.ally(d.who,4.7,3,pow/16);if(!art)g.fxAt(p,c,79,.42);break;
   case 'seek':for(let i=0;i<1+Number(lv>=2)+Number(lv===4);i++)fire(p,a+(i-1)*.19,pow*.78,{seek:true,v:440});break;
   case 'blade':for(let j of [-1,1])fire(p,a+j*.16,pow*.79,{blade:true,turn:g.t+.5,pierce:7,r:11,v:500,t:1.55});break;
   case 'turret':g.turret(offset(p,a+pi/2,36),5.4,pow/17);break;
   case 'pulse':burst(p,range,pow,155);for(const q of group())if(dist(p,q)<range)q.slow=max(q.slow,1.25);break;
   case 'chain':{let x=p,seen=[];for(let i=0;i<3+lv;i++){let q=g.closest(x,i?190:range,seen);if(!q)break;seen.push(q.uid);if(art)HeroFX.link(g,art,x,q,i);else g.fxAt(x,c,3,.26,'bolt',q);g.hit(q,pow*(1-i*.065),v);x=q}break}
   case 'swarm':g.ally(d.who,3.8,3,pow/16);for(let i=-1;i<=1;i++)fire(p,a+i*.28,pow*.66,{seek:true,v:470});break;
   case 'reflect':{let n=0;for(const q of g.shots)if(q.bad&&q.t>0&&dist(q,p)<138&&n<2+lv){if(art)HeroFX.counter(g,art,q);q.t=0;n++;fire(p,angle(p,e),pow*.75,{seek:true})}burst(p,145,pow*.84,75);g.shield(min(6,2+n));break}
   case 'frost':burst(p,range,pow);for(const q of group())if(dist(p,q)<range&&!q.boss)q.freeze=max(q.freeze||0,.25+lv*.14);break;
   case 'wave':burst(p,range,pow,260);g.radial(p,5+lv,pow*.36,v,{pierce:1,v:390,heroFX:art});break;
   case 'line':{const end=offset(p,a,range);if(!art)g.fxAt(p,c,18,.28,'slash',end);for(const q of group()){let dx=q.x-p.x,dy=q.y-p.y,z=dx*cos(a)+dy*sin(a),h=abs(-dx*sin(a)+dy*cos(a));if(z>=0&&z<=range&&h<25+q.r+lv*3)g.hit(q,pow,v)}break}
   case '幻影':g.ally(d.who,4,3,pow/16);fire(p,a,pow,{seek:true,pierce:2});if(!art)g.fxAt(p,c,85,.38);break;
  }

  if(art&&['summon','turret','swarm','幻影'].includes(d.type)){
   for(let i=allyStart;i<g.allies.length;i++)HeroFX.call(g,art,g.allies[i])
  }
  return true
 }
 // Echoes belong to one physical slot and one wave. They are never saved.
 // The simulation clock stops for menus, cinematics and background tabs.
 const echoes=new WeakMap();
 function advanceEchoes(g,o){
  const state=echoes.get(o);
  if(!state)return;
  if(state.wave!==g.clock){echoes.delete(o);return}
  for(let i=0;i<state.queue.length;){
   const q=state.queue[i];
   if(q.at>g.t){i++;continue}
   state.queue.splice(i,1);q.action()
  }
  if(!state.queue.length)echoes.delete(o)
 }
 function castFusion(g,o,f,target,mul,range){
  const p=g.p,c=f.color,start={x:p.x,y:p.y},pos={x:target.x,y:target.y},a=angle(p,target);
  const after=(delay,action)=>{
   let state=echoes.get(o);
   if(!state){state={wave:g.clock,queue:[]};echoes.set(o,state)}
   if(state.queue.length<24)state.queue.push({at:g.t+delay,action})
  };
  // FX are clocked and capped by Run like all other effects. Positions
  // are snapshots unless a marker is explicitly attached to a host.
  const cue=(q,phase,r,life,extra,to)=>{
   const i=g.fx.length;
   g.fxAt(q,c,r,life,phase,to);
   if(g.fx[i])Object.assign(g.fx[i],{fusionFX:f.style},extra)
  };
  const hit=(e,n,k,ally=false)=>g.hit(e,n*mul,k,ally);
  const burst=(q,r,n,k,push=0,extra)=>{
   // Replace only this blast's default ring, never a secondary proc.
   const i=g.fx.length;
   g.blast(q,r,n*mul,c,k,push);
   if(g.fx[i]?.k==='ring'&&g.fx[i].c===c)Object.assign(g.fx[i],{fusionFX:f.style,k:'impact'},extra)
  };
  const each=(q,r,fn)=>{for(const e of g.en)if(e.hp>0&&dist(q,e)<=r+e.r)fn(e)};
  // The same endpoints describe the visible ray and its collision segment.
  const cut=(u,v,width,n,k,ally=false)=>{
   const dx=v.x-u.x,dy=v.y-u.y,len2=dx*dx+dy*dy||1;
   for(const e of g.en){
    if(e.hp<=0)continue;
    const x=e.x-u.x,y=e.y-u.y,t=clamp((x*dx+y*dy)/len2,0,1);
    if((x-t*dx)**2+(y-t*dy)**2<=(width+e.r)**2)hit(e,n,k,ally)
   }
  };
  const shoot=(q,dir,n,k,opts={})=>{
   const twin=g.has(47);
   for(const j of twin?[-.062,.062]:[0])g.fire(q,dir+j,n*mul*(twin?.8:1),k,{v:540,skillTint:c,fusionShot:f.style,...opts,seen:[...(opts.seen||[])]})
  };
  f.run({g,p,target,start,pos,a,range,after,cue,hit,burst,each,cut,shoot})
 }
 recipe('刃刃','moon','霁月三斩','随自身移动连续横斩三次，每次转向最近的敌人。','claw','#ffc26d',6,1.52,256,
 ({g,p,a,range,after,cut,cue})=>{
  function slash(i){
   const e=g.closest(p,range+45),dir=e?angle(p,e):a;
   const root=offset(p,dir,-55),tip=offset(p,dir,range);
   cue(root,'slash'+i,36,i===2?.34:.25,{i},tip);
   cut(root,tip,36,69,6)
  }
  slash(0);after(.16,()=>slash(1));after(.32,()=>slash(2))
 });
 recipe('刃矢','quill','隼羽贯星','瞬间贯穿目标，穿出后向后排散射五支穿甲羽箭。','wing','#fae584',9,1.24,545,
 ({start,target,pos,a,cut,cue,shoot})=>{
  const end=offset(pos,a,34);
  cue(start,'pierce',23,.32,{a},end);cut(start,end,23,156,9);
  for(let i=-2;i<=2;i++){
   const dir=a+i*.44;
   shoot(offset(pos,dir,22),dir,32,9,{sting:true,pierce:2,seen:[target.uid]})
  }
 });
 recipe('刃阵','forge','熔炉十字','在目标脚下先后撕开交叉火痕，交点随后爆裂。','fire','#ff9d55',0,1.72,440,
 ({pos,a,after,cut,burst,cue})=>{
  const seam=dir=>{
   const u=offset(pos,dir,-175),v=offset(pos,dir,175);
   cue(u,'rift',31,.52,null,v);cut(u,v,31,70,0)
  };
  seam(a);after(.15,()=>seam(a+pi/2));after(.31,()=>burst(pos,108,78,0,116))
 });
 recipe('刃律','string','断弦天网','拉起两条雷弦将敌人拖向中线，合弦时沿线斩击。','bolt','#72ecff',7,1.55,390,
 ({start,pos,a,after,each,cut,hit,cue})=>{
  const v=offset(pos,a,98);
  cue(start,'tension',96,.31,null,v);
  each(pos,180,e=>{
   hit(e,61,7);
   if(!e.boss){e.vx=(pos.x-e.x)*6;e.vy=(pos.y-e.y)*6}
  });
  after(.3,()=>{cue(start,'snap',59,.27,null,v);cut(start,v,59,138,6)})
 });
 recipe('刃灵','pack','双狼逐夜','两头灵狼从两侧先后穿袭。第二击对半血以下的敌人增伤。','ghost','#e8afff',3,1.55,412,
 ({target,pos,a,after,each,cue,hit})=>{
  function pounce(side){
   const q=target.hp>0?target:pos,dir=a+side*pi/3;
   cue(q,'pounce',88,.36,{dir:dir+pi,side});
   each(q,88,e=>hit(e,side>0&&e.hp<e.max*.5?146:88,6,true))
  }
  pounce(-1);after(.24,()=>pounce(1))
 });
 recipe('矢矢','shuttle','陨星织梭','三次转动射轴，从目标两侧对射星梭。每支星梭能穿过三名敌人。','star','#f4ceff',2,1.82,550,
 ({target,pos,a,after,cue,shoot})=>{
  function weave(i){
   const dir=a+i*pi/3,q=target.hp>0?target:pos;
   for(const side of [0,pi]){
    const u=offset(q,dir+side,104);
    cue(u,'gate',26,.29,{i},q);
    shoot(u,angle(u,q),43,9,{pierce:2,seek:true,v:628,r:9,t:.63})
   }
  }
  weave(0);after(.18,()=>weave(1));after(.36,()=>weave(2))
 });
 recipe('矢阵','firework','烟花游园','焰火升空，在落点炸开五瓣火花。花瓣散尽时再引爆中心。','bomb','#ffae67',12,1.67,505,
 ({pos,a,after,cue,burst})=>{
  cue(pos,'willow',126,.48,{a});
  burst(pos,97,93,0);
  for(let i=0;i<5;i++){
   const q=offset(pos,a+i*tau/5,126);
   after(.12+.05*i,()=>burst(q,64,48,0,0,{i}))
  }
  after(.42,()=>burst(pos,115,110,0))
 });
 recipe('矢律','polaris','北辰霜印','冰封目标附近的小怪，随后三道雷矛依次落下并触发碎冰。','ice','#8cdeff',8,1.87,482,
 ({pos,after,each,hit,cue,burst})=>{
  const frozen=[];
  cue(pos,'seal',109,.46,{frozen});
  each(pos,109,e=>{
   if(!e.boss){e.freeze=max(e.freeze||0,.46);if(frozen.length<10)frozen.push(e)}
   hit(e,51,8)
  });
  for(let i=0;i<3;i++){
   const delay=.14+.11*i;
   cue(pos,'spear',171,delay+.14,{i,delay});
   after(delay,()=>burst(pos,75,40,7,0,{i}))
  }
 });
 recipe('矢灵','kite','白鸢巡航','两只白鸢随你盘旋三次，每轮各发一枚灵羽追击射程内生命最低的敌人。','wing','#afffe2',11,2.05,514,
 ({g,p,a,range,after,cue,shoot})=>{
  function hunt(i){
   let prey=null;
   for(const e of g.en)if(e.hp>0&&dist(e,p)<=range&&(!prey||e.hp<prey.hp))prey=e;
   if(!prey)return;
   for(const dir of [a+.9+i*1.17,a+.9+i*1.17+pi]){
    const q=offset(p,dir,82);
    cue(q,'flight',82,i===2?.41:.36,{host:p,dir,i});
    shoot(q,angle(q,prey),46,9,{seek:true,focus:prey,ally:true,pierce:1,v:605,leaf:true})
   }
  }
  hunt(0);after(.36,()=>hunt(1));after(.72,()=>hunt(2))
 });
 recipe('阵阵','hourglass','残响沙漏','记录命中位置。短暂延迟后原地再爆，逃出沙漏的敌人也会被回声追击。','orb','#eeb5ff',14,1.75,480,
 ({pos,after,each,hit,cue,burst})=>{
  const marked=[];
  cue(pos,'sand',140,.51);
  each(pos,140,e=>{marked.push(e);hit(e,76,14)});
  after(.5,()=>{
   burst(pos,140,139,14);
   for(const e of marked)if(e.hp>0&&dist(pos,e)>140+e.r){cue(pos,'echo',9,.31,null,e);hit(e,113,14)}
  })
 });
 recipe('阵律','well','极夜潮井','潮井连收三次，把小怪拖向中心。井口闭合时冰爆击退。','wave','#71dffd',10,2.14,455,
 ({pos,after,each,hit,cue,burst})=>{
  function sink(r){
   cue(pos,'sink',r,.34);
   each(pos,r,e=>{
    if(!e.boss){e.vx=(pos.x-e.x)*5.3;e.vy=(pos.y-e.y)*5.3}
    hit(e,42,14)
   })
  }
  sink(195);after(.23,()=>sink(156));after(.46,()=>sink(120));
  after(.7,()=>burst(pos,113,117,8,230))
 });
 recipe('阵灵','lotus','彼岸花','给最多三个目标种花。开花时毒袭周围，若宿主已倒下则返还 2 点生命。','heart','#f0a6de',1,2.06,460,
 ({g,p,pos,after,cue,hit,each})=>{
  const marked=[];
  for(let i=0;i<3;i++){
   const e=g.closest(pos,168,marked.map(q=>q.uid));if(!e)break;
   marked.push(e);cue(e,'sprout',33,.56,{host:e,i});hit(e,83,1,true)
  }
  after(.55,()=>{
   const seen=new Set();
   for(const q of marked){
    if(q.hp<=0){cue(q,'nectar',12,.38,null,p);g.heal(2)}
    cue(q,'bloom',96,.51,{i:marked.indexOf(q)});
    each(q,96,e=>{if(!seen.has(e.uid)){seen.add(e.uid);hit(e,145,1,true)}})
   }
  })
 });
 recipe('律律','aegis','星幕结界','星幕随身抵消至多四枚敌弹。结界收束时，每抵消一枚就增强一层反击。','shield','#71fcff',7,1.83,307,
 ({g,p,range,after,cue,burst})=>{
  const screenState={blocked:0},r=144,expires=g.t+.55;
  cue(p,'shield',r,.55,{host:p,screenState});
  function screen(){
   if(g.t>=expires)return;
   for(const q of g.shots)if(q.bad&&q.t>0&&screenState.blocked<4&&dist(q,p)<=r){
    q.t=0;screenState.blocked++;cue(q,'block',27,.25,{i:screenState.blocked},p)
   }
   // Keep the barrier attached until its visible collapse, including late shots.
   if(screenState.blocked<4)after(.025,screen)
  }
  screen();burst(p,range,89,7);
  after(.55,()=>burst(p,range,99+screenState.blocked*24,7,172,{blocked:screenState.blocked}))
 });
 recipe('律灵','butterfly','逐梦蝶','梦蝶锁住两名敌人。短暂延迟后，引爆期间受到的部分伤害，至多追加 84 点基础威力。','ghost','#d89fff',3,1.67,510,
 ({g,target,pos,after,cue,hit})=>{
  const other=g.closest(target,248,[target.uid]);
  for(const e of [target,other])if(e){
   const hp=e.hp;
   cue(e,'dream',39,.62,{host:e,partner:e===target?other:null,hp});
   hit(e,75,3,true);
   after(.61,()=>{
    if(e.hp<=0)return;
    cue(e,'wake',57,.39,{bonus:min(84,(hp-e.hp)*.42)});
    hit(e,93+min(84,(hp-e.hp)*.42),3,true)
   })
  }
 });
 recipe('灵灵','parade','百鬼夜行','召来三列灵兽穿行。中列连冲三次，每轮交替突袭左右两翼。','egg','#a4e9fd',11,2.12,468,
 ({pos,a,after,cut,cue})=>{
  function charge(i){
   for(const lane of [0,i%2?-1:1]){
    const q=offset(pos,a+pi/2,104*lane);
    const u=offset(q,a,-205),v=offset(q,a,172);
    cue(u,'charge',37,.39,{i,lane},v);
    cut(u,v,37,86,3,true)
   }
  }
  charge(0);after(.23,()=>charge(1));after(.46,()=>charge(2))
 });
 function cast(g,o,dt,slot){
  if(g.view!=='play')return;
  if(o.combo)advanceEchoes(g,o);
  o.cd-=dt*g.rate()*(g.has(2)?1.18:1);
  if(o.cd>0)return;
  const f=o.combo?fusionProfile(o.combo):null,d=f||get(o.skill);
  if(!d)return;
  const melee=f&&f.pair.startsWith('刃')&&g.has(20);
  const range=d.range*(f?1:1+.07*(o.star-1))*(g.has(1)?1.17:1)*(melee?1.25:1);
  const target=g.closest(g.p,range+(f?0:20));
  if(!target)return;
  const mul=g.has(4)?1.18:1;
  if(f){
   castFusion(g,o,f,target,mul*(g.has(0)?1.13:1)*(g.has(3)?1.18:1)*(melee?1.45:1),range)
  }else if(!execute(g,d,o.star,mul))return;
  g.attackPose(slot,o.id,angle(g.p,target));o.cd=cooldown(g,o);
  if(g.has(6)&&(++g.skillCasts%5===0))g.blast(target,95,24,'#ffc29a');
  if(g.has(7)&&o.star===4)g.fire(g.p,angle(g.p,target),21,o.id,{seek:true,pierce:1});
  if(g.has(8)&&(++g.skillStorm%4===0))g.blast(target,150,38,'#f8e196');
  if(g.has(9)&&f)g.blast(target,125,34,'#c9acff')
 }
 return {book,recipes,cooldown,get,keys,name,describe,fusionProfile,eligible,create,label,available,init,restore,options,card,learn,rollShop,ready,canFuse,fuse,updateLab,completeLab,leaveLab,cast};
})();
