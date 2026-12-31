// 3.3 • Weapons have immutable dropped quality, not levels.
// The shop, model and battle all read the same three actual equipment slots.
const Weapons=(()=>{
 const sets=[
  {name:'赤炉',icon:'fire',color:'#d55532',two:'同系每攻击 4 次，在敌脚下延时爆破',three:'爆点两侧追加两道火柱'},
  {name:'霜潮',icon:'ice',color:'#1682b5',two:'同系每攻击 4 次，在目标处释放减速冰环',three:'冰环冻结小怪 0.7 秒，震碎圈内最多 3 枚敌弹'},
  {name:'星轨',icon:'star',color:'#8850bb',two:'同系每攻击 4 次，从两翼射出追踪星弹',three:'追加引力场，牵引小怪并持续伤害'}
 ];
 const book=[
  ['爆栗炮','gun','追踪炮弹命中后小范围爆炸',1.66,14,443,2],
  ['焰牙斧','claw','近距离挥斧，点燃前方扇区',1.54,19,159,0],
  ['流火弩','fire','火矢贯穿一列，最多命中 3 只',1.36,11,504,0],
  ['霜晶枪','ice','发射追踪冰锥，命中减速',1.28,11,475,8],
  ['浪纹锤','wave','近身震地，击退周围小怪',1.94,19,132,10],
  ['冰轮刃','burst','飞轮穿透折返，来回各可命中',1.85,9,326,8],
  ['月环弓','wing','射出一对向目标合拢的月牙箭',1.62,7,446,9],
  ['引星杖','bolt','瞬发电弧，最多串联 3 个目标',1.76,12,440,7],
  ['逐光镖','star','飞星在敌人之间弹射两次',1.41,11,409,9],
  ['赤焰长剑','claw','斩出穿透三名敌人的火刃',1.4,22,325,0],
  ['熔芯双铳','gun','两路高速火弹，交叉射向敌群',1.32,16,450,0],
  ['火莲法杖','fire','目标脚下绽放爆破火莲，随后裂出第二圈',1.92,29,425,0],
  ['霜牙镰','claw','大扇面横扫，命中减速，近身小怪短暂冻结',1.5,24,196,8],
  ['冰羽连弩','ice','三枚冰矢扇射，穿透并减速',1.5,15,510,8],
  ['雪崩法球','orb','投放持续寒雾，周期伤害及减速',2.15,17,465,8],
  ['星陨巨剑','claw','重斩近敌并震退，前方再现一段星爆',1.88,25,180,9],
  ['星尘铃','star','向五个方向释放追踪星尘',1.74,14,425,9],
  ['彗星长矛','bolt','贯穿星矛，命中后触发小范围闪电爆破',1.66,21,505,7]
 ].map(([name,icon,desc,cd,power,range,kind],id)=>({id,name,icon,desc,cd,power,range,kind,set:Math.floor((id%9)/3)}));
 const oldToNew=[2,7,0,6,8,1,1,7,3,6,4,5,0,2,7];
 const qualities=[
  {name:'普通',color:'#a5b0bd',power:1,rate:1,value:6},
  {name:'精良',color:'#4a9cde',power:1.43,rate:.94,value:14},
  {name:'史诗',color:'#a45cda',power:1.89,rate:.88,value:25},
  {name:'传说',color:'#eab34a',power:2.42,rate:.81,value:40}
 ];
 // The historic 'star' field is the fixed quality index so old save
 // models stay compatible. No purchase, level-up or mutation can change it.
 const item=(id,star=1)=>({id,star,cd:0});
 const quality=o=>qualities[o.star-1];
 const starter=()=>item(roll(book.length),1);
 const melee=id=>[1,4,12,15].includes(id);
 function init(g){g.weapons=[starter()];g.armory=[];g.weaponLoot=null;reset(g)}
 function reset(g){
  g.weaponBeats=[0,0,0];
  g.weapons.forEach((o,i)=>o.cd=.28+i*.22)
 }
 const count=(g,set)=>g.weapons.reduce((n,o)=>n+Number(book[o.id].set===set),0);
 function stats(o){
  const d=book[o.id],q=quality(o);
  return {power:Math.round(d.power*q.power*1.14),cd:+(d.cd*q.rate).toFixed(2)}
 }
 const value=(g,i)=>g.weapons[i]?quality(g.weapons[i]).value:0;
 // Later bosses shift the quality odds, but every draw independently chooses
 // its weapon type. All heroes use the very same weapon pool.
 function drop(g){
  if(g.weaponLoot)return g.weaponLoot;
  const pool=book.filter(d=>!g.weapons.some(o=>o.id===d.id));
  const progress=g.rush?Math.min(3,Math.floor(g.round/2)):Math.min(3,Math.max(0,Math.floor(g.wave/5)-1));
  const odds=[[20,65,94],[13,54,90],[6,39,82],[2,25,72]][progress],r=rand()*100;
  const rank=r<odds[0]?1:r<odds[1]?2:r<odds[2]?3:4;
  return g.weaponLoot=item(choice(pool).id,rank)
 }
 function restore(g,cp){
  const modern=Array.isArray(cp.weapons);
  const source=modern?cp.weapons:cp.skillSchema?[]:[...(cp.org||[])].sort((a,b)=>b.star-a.star);
  g.weapons=[];
  for(const o of source){
   const id=modern?o?.id:oldToNew[o?.id];
   if(!Number.isInteger(id)||!book[id]||g.weapons.some(m=>m.id===id))continue;
   g.weapons.push(item(id,clamp(Math.floor(o.star)||1,1,4)));
   if(g.weapons.length===3)break
  }
  // An intentionally empty loadout remains empty on reload.
  if(!modern&&!g.weapons.length)g.weapons.push(starter());
  reset(g);g.armory=[];
  const loot=cp.weaponLoot;
  g.weaponLoot=cp.stage==='loot'&&loot&&Number.isInteger(loot.id)&&book[loot.id]&&Number.isInteger(loot.star)&&loot.star>=1&&loot.star<=4&&!g.weapons.some(o=>o.id===loot.id)?item(loot.id,loot.star):null
 }
 function sell(g,i){
  if(g.view!=='shop'||!g.weapons[i])return false;
  g.gold+=value(g,i);g.weapons.splice(i,1);return true
 }
 function claim(g,slot=-1,liquidate=false){
  if(g.view!=='weaponLoot'||!g.weaponLoot)return false;
  const o=g.weaponLoot;
  if(liquidate)g.gold+=quality(o).value;
  else if(g.weapons.length<3&&slot===-1)g.weapons.push(item(o.id,o.star));
  else if(g.weapons.length===3&&Number.isInteger(slot)&&g.weapons[slot]){
   g.gold+=value(g,slot);g.weapons.splice(slot,1,item(o.id,o.star))
  }else return false;
  g.weaponLoot=null;g.sound('collect');
  // Commit the claim before revealing any other rewards so reload never
  // repeats a drop or payout and does not return to the defeated boss.
  g.bridge.save('rewards');g.advance();return true
 }
 // Only the renderer consumes these records. Kernel tests, saves and the
 // legacy ruleset work without the optional effects module.
 const emit=(g,...args)=>{if(typeof WeaponFX!=='undefined')WeaponFX.emit(g,...args)};
 function discharge(g,set,n,p,e,a){
  // These extras do not advance the counter or recurse into other sets.
  const gear=g.weapons.filter(o=>book[o.id].set===set);
  const power=10+gear.reduce((sum,o)=>sum+o.star,0)*4/n;
  const color=['#ff955a','#81ecff','#d6a9ff'][set];
  g.pop(e,sets[set].name,color,14);
  if(set===0){
   g.aura(e,78,power,12,.1,.22);
   emit(g,'forge',e,.68,{r:78,delay:.22});
   if(n===3)for(const side of [-1,1]){
    const point=offset(e,a+side*pi/2,96);
    g.aura(point,79,power*.68,12,.1,.45);
    emit(g,'forge',point,.91,{r:79,delay:.45})
   }
  }else if(set===1){
   emit(g,'tide',e,n===3?.73:.46,{r:112,full:n===3});
   g.blast(e,112,power,color,8);
   if(n!==3)return;
   for(const q of g.en)if(!q.boss&&q.hp>0&&dist(e,q)<112+q.r)q.freeze=max(q.freeze||0,.7);
   let left=3;
   for(const q of g.shots)if(q.bad&&q.t>0&&dist(e,q)<112){
    q.t=0;emit(g,'break',q,.28,{r:22});if(!--left)break
   }
  }else{
   for(const side of [-1,1]){
    const origin=offset(p,a+side*pi/2,73);
    origin.x=clamp(origin.x,X,W-X);origin.y=clamp(origin.y,Y,H-Y);
    const dir=angle(origin,e);
    emit(g,'gate',origin,.38,{r:34,a:dir});
    g.fire(origin,dir,power*.68,9,{armId:18,armLv:n,seek:true,skillTint:color,sting:true,v:520})
   }
   if(n===3){
    g.aura(e,104,power*.35,14,1.28);
    emit(g,'orbit',e,1.28,{r:104})
   }
  }
 }
 function update(g,dt){
  if(g.view!=='play'||dt<=0)return;
  const p=g.p,step=dt*g.rate();
  for(let i=0;i<g.weapons.length;i++){
   const o=g.weapons[i];o.cd=max(0,o.cd-step);if(o.cd>0)continue;
   const d=book[o.id],close=melee(d.id);
   const reach=d.range*(close&&g.has(20)?1.25:1),e=g.closest(p,reach);if(!e)continue;
   const a=angle(p,e),s=stats(o),power=s.power*(close&&g.has(20)?1.45:1);
   o.cd=s.cd;g.attackPose(4+i,d.kind,a);
   emit(g,'strike',p,[.27,.31,.23,.32,.44,.27,.33,.29,.25,.37,.24,.44,.39,.28,.42,.45,.33,.32][o.id],{id:o.id,lv:o.star,i,a,r:close?reach:78});
   const shoot=(from,dir,opt,mul=1)=>{
    opt.armId=o.id;opt.armLv=o.star;
    if(g.has(47))for(const sign of [-1,1])g.fire(from,dir+sign*.065,power*.8*mul,d.kind,opt);
    else g.fire(from,dir,power*mul,d.kind,opt)
   };
   switch(o.id){
    case 0:shoot(p,a,{seek:true,blast:62,v:430,skillTint:'#ffb36b'});break;
    case 1:
     if(typeof WeaponFX==='undefined')g.fxAt(p,'#ff9642',reach,.26,'fan',e);
     for(const q of g.en)if(q.hp>0&&dist(q,p)<=reach+q.r&&cos(angle(p,q)-a)>.32)g.hit(q,power,0);
     break;
    case 2:shoot(p,a,{pierce:2,sting:true,v:620,skillTint:'#ff8a35'});break;
    case 3:shoot(p,a,{seek:true,v:525,r:8,skillTint:'#9deeff'});break;
    case 4:g.blast(p,reach,power,'#83f5e8',10,184);break;
    case 5:shoot(p,a,{blade:true,turn:g.t+.6,t:1.85,seek:false,pierce:9,r:10,v:568,skillTint:'#89d6ff'});break;
    case 6:
     for(const sign of [-1,1]){
      const start=offset(p,a+sign*pi/2,21);
      shoot(start,angle(start,e),{v:535,leaf:true,skillTint:'#dbb2ff'})
     }
     break;
    case 7:{
     // Re-skin exactly the visited segments. No additional targeting rolls.
     const first=g.fx.length;
     g.chain(p,3,power);
     let start=p;
     for(let j=first;j<g.fx.length;j++){
      const f=g.fx[j];
      if(f.k==='bolt'&&f.c==='#91fbff'&&f.x===start.x&&f.y===start.y){
       f.armFX='arc';f.lv=o.star;f.first=start===p;f.i=i;
       start=f.to
      }
     }
     break
    }
    case 8:shoot(p,a,{bounce:2,v:475,skillTint:'#ffc56d'});break;
    case 9:shoot(p,a,{pierce:2,v:690,r:11,skillTint:'#ffb15e'});break;
    case 10:for(const side of [-1,1]){const origin=offset(p,a+side*pi/2,18);shoot(origin,angle(origin,e)+side*.065,{v:700,r:6,skillTint:'#ff955a'},.72)}break;
    case 11:
     g.aura(e,70,power*.82,0,.1,.14);emit(g,'forge',e,.60,{r:70,delay:.14});
     g.aura(e,113,power*.56,0,.1,.52);emit(g,'forge',e,.91,{r:113,delay:.52});break;
    case 12:
     if(typeof WeaponFX==='undefined')g.fxAt(p,'#9deeff',reach,.32,'fan',e);
     for(const q of g.en)if(q.hp>0&&dist(p,q)<reach+q.r&&cos(angle(p,q)-a)>-.08){
      g.hit(q,power,8);if(!q.boss&&dist(p,q)<112)q.freeze=max(q.freeze||0,.35)
     }break;
    case 13:for(const dlt of [-.17,0,.17])shoot(p,a+dlt,{pierce:1,v:610,r:7,skillTint:'#cdfaff'},.69);break;
    case 14:
     g.aura(e,92,power*.40,8,1.25);emit(g,'tide',e,1.25,{r:92,full:false});break;
    case 15:{
     g.blast(p,reach,power,'#bfc3ff',9,205);
     const pos=offset(p,a,reach*.81);g.aura(pos,78,power*.63,9,.1,.2);emit(g,'orbit',pos,.45,{r:78});break
    }
    case 16:
     for(let j=-2;j<=2;j++)shoot(p,a+j*.235,{seek:true,v:420,bounce:1,skillTint:'#e5bdff'},.42);break;
    case 17:shoot(p,a,{pierce:2,armBurst:37,v:660,r:8,skillTint:'#e7c7ff'});break
   }
   const n=count(g,d.set);
   if(n>=2&&++g.weaponBeats[d.set]===4){
    g.weaponBeats[d.set]=0;discharge(g,d.set,n,p,e,a)
   }
  }
 }
 return {book,sets,qualities,quality,melee,init,restore,drop,claim,reset,count,stats,value,sell,update}
})();
