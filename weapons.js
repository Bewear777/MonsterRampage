// 3.1 • Permanent IDs are independent of hero skills and of 2.x organs.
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
  ['逐光镖','star','飞星在敌人之间弹射两次',1.41,11,409,9]
 ].map(([name,icon,desc,cd,power,range,kind],id)=>({id,name,icon,desc,cd,power,range,kind,set:Math.floor(id/3)}));
 const oldToNew=[2,7,0,6,8,1,1,7,3,6,4,5,0,2,7];
 const item=(id,star=1)=>({id,star,cd:0});
 const starter=g=>item([2,8,0,6,4,3,7,1,5,7,6,5,8][g.who]);
 function init(g){
  g.weapons=[starter(g)];g.armory=[];reset(g)
 }
 function reset(g){
  g.weaponBeats=[0,0,0];
  g.weapons.forEach((o,i)=>o.cd=.28+i*.22)
 }
 const count=(g,set)=>g.weapons.reduce((n,o)=>n+Number(book[o.id].set===set),0);
 function stats(o){
  const d=book[o.id];
  return {power:Math.round(d.power*[0,1,1.32,1.69,2.12][o.star]),cd:+(d.cd*(1-.04*(o.star-1))).toFixed(2)}
 }
 const priceFor=(g,n)=>Math.ceil(n*(g.has(53)?.8:1));
 const price=(g,i)=>priceFor(g,[0,8,13,19,0][g.weapons[i]?.star]||0);
 const value=(g,i)=>[0,4,8,15,24][g.weapons[i]?.star]||0;
 function roll(g){
  // Keep progress toward a set possible in every shop, without duplicates.
  const pool=book.filter(d=>!g.weapons.some(o=>o.id===d.id));
  const matching=pool.filter(d=>count(g,d.set));
  const next=matching.length?choice(matching):choice(pool);
  g.armory=[next,...drawN(pool.filter(d=>d!==next),2)].map(d=>({
   id:d.id,cost:priceFor(g,10),sold:false
  }))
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
  // Selling every weapon is valid. Never mint another starter on reload.
  if(!modern&&!g.weapons.length)g.weapons.push(starter(g));
  reset(g);g.armory=[];
  if(cp.stage!=='shop')return;
  const a=cp.armory;
  if(!modern||!Array.isArray(a)||a.length!==3||!a.every(c=>Number.isInteger(c?.id)&&book[c.id])||new Set(a.map(c=>c.id)).size!==3){roll(g);return}
  g.armory=a.map(c=>({id:c.id,cost:priceFor(g,10),sold:!!c.sold||g.weapons.some(o=>o.id===c.id)}))
 }
 function buy(g,j){
  const c=g.armory[j];
  if(g.view!=='shop'||!c||c.sold||g.gold<c.cost||g.weapons.length>=3||g.weapons.some(o=>o.id===c.id))return false;
  g.gold-=c.cost;c.sold=true;g.weapons.push(item(c.id));return true
 }
 function upgrade(g,i){
  const cost=price(g,i);
  if(g.view!=='shop'||!cost||g.gold<cost)return false;
  g.gold-=cost;g.weapons[i].star++;return true
 }
 function sell(g,i){
  if(g.view!=='shop'||!g.weapons[i])return false;
  g.gold+=value(g,i);g.weapons.splice(i,1);return true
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
    g.fire(origin,dir,power*.68,9,{armId:9,armLv:n,seek:true,skillTint:color,sting:true,v:520})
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
   const d=book[o.id],melee=d.id===1||d.id===4;
   const reach=d.range*(melee&&g.has(20)?1.25:1),e=g.closest(p,reach);if(!e)continue;
   const a=angle(p,e),s=stats(o),power=s.power*(melee&&g.has(20)?1.45:1);
   o.cd=s.cd;g.attackPose(4+i,d.kind,a);
   emit(g,'strike',p,[.27,.31,.23,.32,.44,.27,.33,.29,.25][o.id],{id:o.id,lv:o.star,i,a,r:melee?reach:78});
   const shoot=(from,dir,opt)=>{
    opt.armId=o.id;opt.armLv=o.star;
    if(g.has(47))for(const sign of [-1,1])g.fire(from,dir+sign*.065,power*.8,d.kind,opt);
    else g.fire(from,dir,power,d.kind,opt)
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
    case 8:shoot(p,a,{bounce:2,v:475,skillTint:'#ffc56d'});break
   }
   const n=count(g,d.set);
   if(n>=2&&++g.weaponBeats[d.set]===4){
    g.weaponBeats[d.set]=0;discharge(g,d.set,n,p,e,a)
   }
  }
 }
 return {book,sets,init,restore,roll,reset,count,stats,price,value,buy,upgrade,sell,update}
})();
