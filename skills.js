// Each monster owns four common skills and two skills per evolution path.
// IDs are immutable: hero*10+local. The four equipped slots contain a base
// skill or a fused composition. Elemental status is now a property of a skill,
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
 const fusionProfile=kk=>{
  const kinds=kk.map(k=>get(k).type),has=(...types)=>kinds.some(t=>types.includes(t));
  if(has('summon','swarm','幻影','turret'))return {name:'灵群协奏',desc:'额外召来灵光弹，从目标侧翼夹击',style:'swarm'};
  if(has('reflect'))return {name:'镜盾逆流',desc:'击碎身旁少量敌弹并反射，还会获得少量护盾',style:'guard'};
  if(has('vortex','frost','pulse'))return {name:'聚能连锁',desc:'引爆目标区域，减速附近敌人并连锁打击',style:'control'};
  if(has('field','cloud','trail','trap','meteor','volcano'))return {name:'领域共振',desc:'目标处产生延时双环共振，连续伤害群怪',style:'area'};
  if(has('sweep','slam','wave','orbit','blade')&&has('lance','seek','volley','bounce','fan','line','cone','bomb','chain'))return {name:'刃弹回旋',desc:'散射穿透回旋刃，斩击被包围的敌群',style:'blade'};
  if(has('lance','seek','volley','bounce','fan','line','cone','bomb','chain'))return {name:'交叉弹幕',desc:'四枚交叉追击弹从侧面汇向目标',style:'cross'};
  return {name:'双环裂击',desc:'产生两次相隔的环形重击',style:'ring'}
 };
 const name=o=>o.combo?get(o.combo[0]).name+'·'+get(o.combo[1]).name+(o.combo.length>2?'+'+(o.combo.length-2):'')+'·'+fusionProfile(o.combo).name:get(o.skill)?.name||parts[o.id][0];
 const describe=o=>o.combo?'融合技：'+keys(o).map(k=>get(k).name+'（'+get(k).desc+'）').join('；')+'。额外「'+fusionProfile(o.combo).name+'」：'+fusionProfile(o.combo).desc+'。':get(o.skill)?.desc||parts[o.id][1];
 const eligible=g=>book.filter(d=>d.who===g.who&&(d.branch===-1||d.branch===g.route));
 const create=(k,star=1)=>({skill:k,id:get(k).visual,star,cd:0});
 const label=o=>o.combo?'高级 Lv.'+o.star:'Lv.'+o.star;
 const available=g=>eligible(g).filter(d=>!g.org.some(o=>keys(o).includes(d.key)));
 function init(g){g.org=[create(g.who*10),create(g.who*10+1)]}
 function restore(g,cp){
  const valid=new Set(eligible(g).map(d=>d.key));let used=new Set(),out=[];
  for(const o of (cp.skillSchema?(cp.org||[]):(cp.org||[]).slice().sort((a,b)=>b.star-a.star))){
   if(out.length>=4)break;
   let kk=(o.combo||[o.skill]).filter(k=>valid.has(k)&&!used.has(k));
   if(!kk.length){const match=eligible(g).find(d=>d.visual===o.id&&!used.has(d.key))||eligible(g).find(d=>!used.has(d.key));if(!match)continue;kk=[match.key]}
   const next=create(kk[0],clamp(Number(o.star)||1,1,4));kk.forEach(k=>used.add(k));
   if(kk.length>1){next.combo=kk;next.star=4}
   out.push(next)
  }
  g.org=out.length?out:[create(g.who*10)];
  if(cp.stage==='shop'&&!cp.skillSchema)g.rollShop();
 }
 function options(g,n=3){
  let upgrades=g.org.flatMap((o,i)=>o.star<4?[{slot:i,skill:o.skill}]:[]),news=available(g).map(d=>({skill:d.key}));
  let result=[];
  const unique=news.filter(c=>get(c.skill).branch===g.route&&g.route>=0);
  if(unique.length)result.push(choice(unique));
  if(upgrades.length)result.push(choice(upgrades));
  if(news.length&&result.length<2)result.push(choice(news));
  let pool=[...upgrades,...news].filter(o=>!result.includes(o));
  return result.concat(drawN(pool,n-result.length))
 }
 function card(g,c){return c.slot!==undefined?g.org[c.slot]:create(c.skill)}
 function learn(g,c,replace=-1){
  if(c.slot!==undefined){const o=g.org[c.slot];if(!o||o.skill!==c.skill||o.star>=4)return false;o.star++;o.cd=0;return true}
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
 function ready(g){return g.org.flatMap((o,i)=>o.star===4?[i]:[])}
 function fuse(g,a,b){
  if(a===b||!ready(g).includes(a)||!ready(g).includes(b))return false;
  const kk=[...new Set([...keys(g.org[a]),...keys(g.org[b])])];
  if(kk.length<2)return false;
  const out={...create(kk[0],4),combo:kk};
  const lo=Math.min(a,b),hi=Math.max(a,b);g.org.splice(hi,1);g.org.splice(lo,1,out);
  return true
 }
 function updateLab(g,dt){
  if(ready(g).length<2){g.lab=null;return}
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
  const lab=g.lab;g.lab=null;g.labUsed=true;g.labPicks=[];g.go('play');g.fxAt(lab||g.p,'#ffe7a0',140,.8);g.notice('高级技能融合完成 · 腾出 1 个技能槽');g.sound('power');g.bridge.save();return true
 }
 function leaveLab(g){if(g.lab){g.lab.progress=0;g.lab.exitUntil=g.t+1.3}g.labPicks=[];g.go('play')}
 const scale=[0,1,1.30,1.64,2.0];
 function execute(g,d,lv,powerScale=1){
  const p=g.p,e=g.closest(p,d.range*(1+.07*(lv-1))*(g.has(1)?1.17:1)+20);if(!e)return false;
  let a=angle(p,e),v=d.kind,c=d.color,pow=d.power*scale[lv]*powerScale,
    range=d.range*(1+.07*(lv-1))*(g.has(1)?1.17:1)*([0,5,6,10].includes(v)&&g.has(20)?1.25:1);
  if([0,5,6,10].includes(v)&&g.has(20))pow*=1.45;
  if(g.has(0))pow*=1.13;if(g.has(3))pow*=1.18;
  let fire=(pos,theta,n=pow,opt={})=>{if(g.has(47))for(let j of [-1,1])g.fire(pos,theta+j*.075,n*.8,v,{...opt,skillTint:c});else g.fire(pos,theta,n,v,{...opt,skillTint:c})};
  let burst=(pos,r,n=pow,knock=0)=>g.blast(pos,r,n,c,v,knock);
  let group=()=>g.en.slice().filter(x=>x.hp>0);
  switch(d.type){
   case 'cone':g.fxAt(p,c,range,.31,'fan',e);for(const q of group())if(dist(p,q)<range+q.r&&cos(a-angle(p,q))>.32)g.hit(q,pow,v);fire(p,a,pow*.55,{pierce:2,t:.55,r:9});break;
   case 'bomb':fire(p,a,pow,{seek:true,blast:75+lv*8,r:10});break;
   case 'sweep':burst(p,range,pow,100);break;
   case 'orbit':for(let i=0;i<4+lv;i++){const q=offset(p,tau*i/(4+lv),70);fire(q,angle(p,q),pow*.83,{pierce:2,v:340,r:9})}g.fxAt(p,c,110,.43);break;
   case 'trail':for(let i=0;i<3;i++){let q=offset(p,a+pi,45+i*60);g.aura(q,55+lv*5,pow*.49,v,2.15)}fire(p,a,pow,{pierce:2});break;
   case 'lance':fire(p,a,pow,{pierce:2+lv,r:7,v:640,sting:d.who===10});break;
   case 'volcano':for(let i=0;i<3;i++)g.aura(offset(e,i*tau/3,40+lv*8),75+lv*7,pow,v===12?12:v,.12,.25+i*.26);break;
   case 'slam':burst(p,range,pow,220);break;
   case 'volley':for(let i=-1;i<=1;i++)fire(p,a+i*.22,pow*.82,{pierce:1+lv,seek:lv===4,r:8});break;
   case 'meteor':g.aura(g.dense(),100+lv*10,pow,12,.1,.48);g.fxAt(e,c,105,.4);break;
   case 'field':g.aura(e,95+lv*8,pow,v,2.05);break;
   case 'bounce':fire(p,a,pow,{bounce:2+lv,seek:true,v:465,r:8});break;
   case 'trap':g.aura(e,100+lv*6,pow,12,.1,.58);break;
   case 'cloud':g.aura(p,100+lv*12,pow,v,2.1);break;
   case 'fan':for(let i=-2;i<=2;i++)fire(p,a+i*.235,pow*.72,{pierce:1+(lv>=3),leaf:d.who===12});break;
   case 'healshot':burst(e,80+lv*7,pow);g.heal(1.3+lv*.8);break;
   case 'vortex':g.aura(e,105+lv*15,pow,14,2.4);break;
   case 'summon':for(let j=0;j<1+Number(g.has(16));j++)g.ally(d.who,4.7,3,pow/16);g.fxAt(p,c,79,.42);break;
   case 'seek':for(let i=0;i<1+Number(lv>=2)+Number(lv===4);i++)fire(p,a+(i-1)*.19,pow*.78,{seek:true,v:440});break;
   case 'blade':for(let j of [-1,1])fire(p,a+j*.16,pow*.79,{blade:true,turn:g.t+.5,pierce:7,r:11,v:500,t:1.55});break;
   case 'turret':g.turret(offset(p,a+pi/2,36),5.4,pow/17);break;
   case 'pulse':burst(p,range,pow,155);for(const q of group())if(dist(p,q)<range)q.slow=max(q.slow,1.25);break;
   case 'chain':{let x=p,seen=[];for(let i=0;i<3+lv;i++){let q=g.closest(x,i?190:range,seen);if(!q)break;seen.push(q.uid);g.fxAt(x,c,3,.26,'bolt',q);g.hit(q,pow*(1-i*.065),v);x=q}break}
   case 'swarm':g.ally(d.who,3.8,3,pow/16);for(let i=-1;i<=1;i++)fire(p,a+i*.28,pow*.66,{seek:true,v:470});break;
   case 'reflect':{let n=0;for(const q of g.shots)if(q.bad&&q.t>0&&dist(q,p)<138&&n<2+lv){q.t=0;n++;fire(p,angle(p,e),pow*.75,{seek:true})}burst(p,145,pow*.84,75);g.shield(min(6,2+n));break}
   case 'frost':burst(p,range,pow);for(const q of group())if(dist(p,q)<range&&!q.boss)q.freeze=max(q.freeze||0,.25+lv*.14);break;
   case 'wave':burst(p,range,pow,260);g.radial(p,5+lv,pow*.36,v,{pierce:1,v:390});break;
   case 'line':{const end=offset(p,a,range);g.fxAt(p,c,18,.28,'slash',end);for(const q of group()){let dx=q.x-p.x,dy=q.y-p.y,z=dx*cos(a)+dy*sin(a),h=abs(-dx*sin(a)+dy*cos(a));if(z>=0&&z<=range&&h<25+q.r+lv*3)g.hit(q,pow,v)}break}
   case '幻影':g.ally(d.who,4,3,pow/16);fire(p,a,pow,{seek:true,pierce:2});g.fxAt(p,c,85,.38);break;
  }
  return true
 }
 function fusionEffect(g,ds,o,target){
  const f=fusionProfile(keys(o)),p=g.p,a=angle(p,target),d=14+3*o.star,mark='#e9c4ff';
  switch(f.style){
   case 'swarm':for(const j of [-1,1]){const q=offset(target,a+j*pi/2,80);g.fire(q,angle(q,target),d*.68,3,{seek:true,v:425,skillTint:mark,ally:true})}break;
   case 'guard':{let n=0;for(const q of g.shots)if(q.bad&&q.t>0&&dist(q,p)<138&&n<3){q.t=0;g.fire(p,a,d*.69,7,{seek:true,skillTint:mark});n++}g.shield(2+n);g.blast(target,89,d*.72,mark);break}
   case 'control':g.blast(target,92,d*.6,mark);for(const q of g.en)if(dist(q,target)<110&&!q.boss)q.slow=max(q.slow,1.1);g.chain(target,3,d*.48);break;
   case 'area':g.aura(target,79,d*.55,12,.1,.32);g.aura(target,116,d*.45,12,.1,.69);break;
   case 'blade':for(let i=-1;i<=1;i++)g.fire(p,a+i*.62,d*.6,9,{pierce:3,blade:true,turn:g.t+.4,t:1.3,skillTint:mark});break;
   case 'cross':for(let i=0;i<4;i++){const q=offset(target,a+pi/2+i*pi/2,82);g.fire(q,angle(q,target),d*.43,9,{seek:true,pierce:1,v:480,skillTint:mark})}break;
   case 'ring':g.blast(target,82,d*.65,mark,-1,50);g.aura(target,121,d*.55,12,.1,.42);break;
  }
  g.fxAt(target,mark,112,.38);g.pop(target,f.name,'#f0c4ff',16)
 }
 function cast(g,o,dt,slot){
  o.cd-=dt*g.rate()*(g.has(2)?1.18:1)*(g.family(0)>=2?1.12:1);if(o.cd>0)return;
  const ds=keys(o).map(get).filter(Boolean);if(!ds.length)return;
  const target=g.closest(g.p,Math.max(...ds.map(d=>d.range))*(1+.07*(o.star-1))*(g.has(1)?1.17:1)+20);if(!target)return;
  let any=false,mul=(ds.length>1?Math.min(.91,2.25/ds.length):1)*(g.has(4)?1.18:1)*(g.family(0)>=4?1.2:1);
  for(const d of ds)any=execute(g,d,o.star,mul)||any;
  if(!any)return;
  g.attackPose(slot,o.id,angle(g.p,target));o.cd=(ds.length>1?Math.max(...ds.map(d=>d.cd))*.88:ds[0].cd)*(g.has(5)&&o.star===4?.85:1);
  if(ds.length>1)fusionEffect(g,ds,o,target);
  if(g.has(6)&&(++g.skillCasts%5===0))g.blast(target,95,24,'#ffc29a');
  if(g.has(7)&&o.star===4)g.fire(g.p,angle(g.p,target),21,o.id,{seek:true,pierce:1});
  if(g.has(8)&&(++g.skillStorm%4===0))g.blast(target,150,38,'#f8e196');
  if(g.has(9)&&ds.length>1)g.blast(target,125,34,'#c9acff');
  if(g.family(0)>=6&&(++g.skillRes%3===0))g.blast(target,160,50,'#c7ffff')
 }
 return {book,get,keys,name,describe,fusionProfile,eligible,create,label,available,init,restore,options,card,learn,rollShop,ready,fuse,updateLab,completeLab,leaveLab,cast};
})();
