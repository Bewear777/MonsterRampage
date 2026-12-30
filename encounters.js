// New instance per wave. Only simulation time advances encounters and effects.
const Encounters=(()=>{
 const sites={
  chest:{name:'蜜蜡宝箱',color:'#ffe27a',hold:0,hint:'靠近打开'},
  spring:{name:'薄荷泉眼',color:'#89ffcc',hold:.65,hint:'停步回复'},
  nest:{name:'彩壳孵化巢',color:'#f5caff',hold:.65,hint:'停步孵化'},
  duel:{name:'挑战旗',color:'#ffad89',hold:1,hint:'停 1 秒召精英',reserve:10,from:2},
  relay:{name:'双星引线',color:'#ffe78c',hold:0,hint:'触星连线',reserve:6,from:2},
  mirror:{name:'霜光镜塔',color:'#bfe5ff',hold:.6,hint:'停步启镜',reserve:7,from:4}
 };
 const gifts={
  heart:{name:'糖心',color:'#ffa9ba'},
  coin:{name:'金币',color:'#ffe16b'},
  spark:{name:'星火',color:'#ffcb7a'}
 };
 const affinity=['nest','spring','duel','chest'];
 const beamRadius=32,mirrorRadius=146,mirrorLimit=8;
 // Same rounded hit corridor for the live count and final strike.
 function onThread(z,e){
  if(e.hp<=0)return false;
  const dx=e.x-z.from.x,dy=e.y-z.from.y,d=clamp(dx*z.ux+dy*z.uy,0,z.length);
  return (dx-d*z.ux)**2+(dy-d*z.uy)**2<=(beamRadius+e.r)**2
 }
 function point(g,field,kind){
  // Sample a ring, widening it near a crowded corner. Do not clamp a spawn underfoot.
  const near=kind==='item',fruit=kind==='fruit',enemy=kind==='enemy';
  const a=rand()*tau;
  let best,score=-Infinity;
  for(let i=0;i<36;i++){
   let t=a+i*2.4,r=fruit?244:near?153+rand()*83:260+rand()*105;
   if(i>=16)r=fruit?391:near?340:450;
   let q={x:g.p.x+cos(t)*r,y:g.p.y+sin(t)*r*(fruit||i>=16?1:enemy?.9:.69)};
   if(q.x<X+35||q.x>W-X-35||q.y<Y+35||q.y>H-Y-35)continue;
   if(g.cache&&dist(g.cache,q)<113||field.items.some(it=>dist(it,q)<96))continue;
   if(field.site&&dist(field.site,q)<(kind==='relay'?200:122))continue;
   if(field.relay&&(dist(field.relay,q)<102||dist(field.relay.from,q)<102)||field.mirror&&dist(field.mirror,q)<98)continue;
   let clear=g.closest(q,165),s=clear?dist(clear,q):165;
   if(g.traps.some(z=>!z.end&&dist(z,q)<z.r+30))s-=95;
   if(g.terrain?.patches?.some(z=>dist(z,q)<95))s-=60;
   if(s>score){best=q;score=s}
   if(s>=115||i>=15)break
  }
  return best
 }
 class Encounters{
  constructor(){
   this.site=this.hunt=this.hatch=this.relay=this.mirror=this.flash=null;
   this.items=[];this.power=0;
   this.nextSite=3.1+rand()*1.5;this.nextItem=5.8+rand();
   this.siteCount=this.itemCount=0;this.last=''
  }
  fruitPoint(g){
   return point(g,this,'fruit')||offset(g.p,angle(g.p,{x:W/2,y:H/2}),244)
  }
  addSite(g){
   const q=point(g,this,'site');
   if(!q){this.nextSite=g.t+.8;return}
   // Local events have one extra ticket. Reserve time for the whole second stage.
   const pool=[...Object.keys(sites),affinity[g.bossId]].filter(k=>
    k!==this.last&&g.wave>=(sites[k].from||1)&&(g.grade||!sites[k].reserve||g.timer>6+sites[k].reserve));
   const kind=choice(pool);
   let t=g.grade?13:min(13,g.timer-(sites[kind].reserve||0));
   this.site={...q,kind,t,progress:0,entered:false};
   this.last=kind;this.siteCount++;
   this.nextSite=g.t+15+rand()*3;
   const def=sites[kind];
   g.fxAt(q,def.color,73,.53);
   if(kind==='duel')g.notice('挑战旗 · 停步 1 秒召唤精英，限时击杀得 10 金');
   else if(kind==='relay')g.notice('双星引线 · 依次触碰金星、蓝星，电击沿途敌人');
   else if(kind==='mirror')g.notice('霜光镜塔 · 停步开镜，在塔边引敌弹反击');
   else if(g.wave===1&&!g.endless&&this.siteCount===1)g.notice(def.name+' · '+def.hint)
  }
  addItem(g){
   const q=point(g,this,'item');
   if(!q){this.nextItem=g.t+.8;return}
   const draw=rand(),low=g.p.hp<g.maxhp*.5;
   const kind=draw<(low?.56:.29)?'heart':draw<(low?.76:.68)?'coin':'spark';
   this.items.push({...q,kind,t:g.grade?9:min(9,g.timer)});
   this.itemCount++;this.nextItem=g.t+8+rand()*2.5
  }
  boost(g){
   this.power=8;
   g.notice('星火 · 伤害 +24%　持续 8 秒')
  }
  pick(g,item){
   const color=gifts[item.kind].color;
   if(item.kind==='heart'){
    if(g.p.hp<g.maxhp)g.heal(14);
    else{g.shield(8);g.pop(g.p,'糖心护盾','#93efff')}
   }else if(item.kind==='coin'){
    g.gold+=2;g.pop(g.p,'+2 金',color)
   }else this.boost(g);
   g.sound('collect');g.fxAt(item,color,53,.34,'dust')
  }
  reward(g){
   const n=this.power>0?6:4;
   g.gold+=n;g.pop(g.p,'+'+n+' 金','#ffe478');g.sound('collect');
   return this.power>0?'星火加成 +6 金':'+4 金'
  }
  link(g,z,dt){
   if((z.t-=dt)<=0){this.relay=null;g.notice('引线消散 · 未能接通双星');return}
   const finish=dist(g.p,z)<=48;
   if(!finish&&g.t<z.next)return;
   z.next=g.t+.12;z.count=0;
   // Freeze the candidate count before damage can split enemies or spawn adds.
   const victims=finish?[]:null;
   for(const e of g.en)if(onThread(z,e)){z.count++;if(finish)victims.push(e)}
   if(!finish)return;
   this.relay=null;this.flash={line:z,t:.34};
   for(const e of victims)g.hit(e,72,7);
   const paid=this.reward(g),charged=z.count>=2;
   if(charged)this.power=8;
   g.fxAt(z.from,'#ffec81',76,.4);g.fxAt(z,'#9ffbff',86,.44);
   g.notice('双星命中 '+z.count+' 敌 · '+paid+(charged?' · 星火 8 秒':''))
  }
  reflect(g,z,dt){
   if((z.t-=dt)<=0){
    if(z.count<3)g.notice('镜光散去 · 反射不足 3 枚');
    this.mirror=null;return
   }
   // Convert in place to stay within the shared projectile budget.
   for(let i=0;i<g.shots.length;i++){
    const q=g.shots[i];
    if(!q.bad||q.t<=0||(q.x-z.x)**2+(q.y-z.y)**2>mirrorRadius**2)continue;
    const e=g.closest(q,590);
    g.shots[i]={x:q.x,y:q.y,theta:e?angle(q,e):q.theta+pi,d:28,k:8,bad:false,
     v:432,r:7,t:1.65,pierce:0,bounce:0,seek:true,seen:[]};
    g.fxAt(q,'#a6f8ff',27,.31,'dust');
    if(++z.count===3)g.notice('镜塔反击 · '+this.reward(g));
    if(z.count===mirrorLimit){g.fxAt(z,'#bffaff',mirrorRadius,.36);this.mirror=null;break}
   }
  }
  activate(g,s){
   const kind=s.kind;
   if(kind==='relay'){
    const q=point(g,this,'relay');
    if(!q)return;
    const length=dist(s,q);
    this.relay={...q,from:s,length,ux:(q.x-s.x)/length,uy:(q.y-s.y)/length,
     t:sites.relay.reserve,count:0,next:0};
    g.fxAt(q,'#b0f5ff',78,.4);g.notice('6 秒内触蓝星得 4 金 · 连线击中 2 敌得星火')
   }else if(kind==='mirror'){
    this.mirror={x:s.x,y:s.y,t:sites.mirror.reserve,count:0};
    g.shield(8);g.notice('护盾 +8 · 7 秒内反射 3 枚敌弹得 4 金')
   }else if(kind==='duel'){
    let q=point(g,this,'enemy');
    const e=q&&g.spawn(23+g.bossId,true,q.x,q.y);
    if(!e){s.progress=0;g.notice('兽潮拥挤 · 清掉小怪再来');return}
    e.max*=1.35;e.hp=e.max;
    this.hunt={target:e,t:10};
    g.fxAt(e,sites.duel.color,83,.51);
    g.notice('限时 10 秒 · 击败悬赏精英得 10 金')
   }else if(kind==='chest'){
    const n=4+roll(3);g.gold+=n;g.pop(g.p,'+'+n+' 金',sites.chest.color);
    if(rand()<.35)this.boost(g);
    else{g.shield(9);g.notice('蜜蜡宝箱 · +'+n+' 金，获得护盾')}
   }else if(kind==='spring'){
    g.heal(Math.ceil(g.maxhp*.18));g.shield(10);
    g.notice('薄荷泉眼 · 回复生命并获得护盾')
   }else if(kind==='nest'){
    const id=choice(ids(mates.length).filter(i=>i!==g.pet));
    const count=g.allies.length;
    g.ally(id,12,20+id,1.15);
    if(g.allies.length>count){
     this.hatch=g.allies[count];
     g.notice(mates[id][0]+' 破壳 · 助战 12 秒')
    }else this.boost(g)
   }
   g.fxAt(s,sites[kind].color,98,.51);g.sound('power');this.site=null
  }
  update(g,dt){
   this.power=max(0,this.power-dt);
   if(this.flash&&(this.flash.t-=dt)<=0)this.flash=null;
   if(this.relay)this.link(g,this.relay,dt);
   if(this.mirror)this.reflect(g,this.mirror,dt);
   if(this.hatch&&this.hatch.t<=0)this.hatch=null;
   const hunt=this.hunt;
   if(hunt){
    if(hunt.target.hp<=0){
     g.gold+=10;g.pop(g.p,'+10 金','#ffe478');g.sound('power');
     g.notice('悬赏完成 · +10 金');this.hunt=null
    }else if((hunt.t-=dt)<=0){
     // A fleeing target grants neither kill credit nor drops.
     g.en=g.en.filter(e=>e!==hunt.target);g.fxAt(hunt.target,'#ffe9b3',65,.4,'dust');
     g.notice('悬赏结束 · 精英逃走了');this.hunt=null
    }
   }
   const s=this.site;
   if(s){
    const hold=sites[s.kind].hold;
    if((s.t-=dt)<=0)this.site=null;
    else if(dist(g.p,s)>48){s.progress=0;s.entered=false}
    else if(!hold)this.activate(g,s);
    else if(g.p.walk||g.p.dash>0){s.progress=0;s.entered=true}
    else if((s.kind!=='duel'||s.entered)&&(s.progress+=dt)>=hold)this.activate(g,s)
   }
   for(let i=this.items.length-1;i>=0;i--){
    const it=this.items[i];
    if((it.t-=dt)<=0)this.items.splice(i,1);
    else if(dist(g.p,it)<37){this.items.splice(i,1);this.pick(g,it)}
   }
   // Hard per-wave caps prevent farming by stalling a boss fight.
   if(!this.site&&!this.hunt&&!this.relay&&!this.mirror&&g.t>=this.nextSite&&this.siteCount<(g.grade?3:2)&&(g.grade||g.timer>5))this.addSite(g);
   if(this.items.length<2&&g.t>=this.nextItem&&this.itemCount<(g.grade?5:3)&&(g.grade||g.timer>3))this.addItem(g)
  }
  draw(g,c,fx,left,up,w,h,zoom){
   drawField(this,g,c,fx,left,up,w,h,zoom)
  }
 }

 // Hand-drawn pickups use the game's dark outline and warm highlights.
 const ink='#553023',gold='#ffd94c',light='#fff9ce';
 function finish(c,fill,edge=ink,width=2.4){
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
 }
 function oval(c,x,y,rx,ry,fill,edge='',width=2.4,tilt=0){
  c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau);finish(c,fill,edge,width)
 }
 function poly(c,points,fill,edge=ink,width=2.4){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();finish(c,fill,edge,width)
 }
 function box(c,x,y,w,h,r,fill,edge=ink,width=2.4){
  c.beginPath();
  if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
  finish(c,fill,edge,width)
 }
 function glint(c,x,y,r){
  poly(c,[x,y-r,x+.24*r,y-.25*r,x+.8*r,y,x+.24*r,y+.25*r,x,y+r,x-.24*r,y+.25*r,x-.8*r,y,x-.24*r,y-.25*r],light,'')
 }
 function coin(c,x,y){
  oval(c,x,y+2,11,11,'#cc7215',ink,2.4);
  oval(c,x,y,11,11,gold,ink,2);
  oval(c,x,y,7.8,7.8,'#ffb32a','#fff2a1',1.8);
  poly(c,[x,y-6,x+4,y,x,y+6,x-4,y],light,'#d68124',1.4)
 }
 function icon(c,k){
  if(k==='chest'){
   box(c,-20,-6,40,18,4,'#a94e31',ink,3);
   box(c,-21,-17,42,16,6,'#ed8041',ink,3);
   box(c,-17,-14,34,4,2,'#ffb567','');
   for(let x of [-17,11]){
    box(c,x,-16,6,27,2,gold,'#84441c',1.6);
    oval(c,x+3,7,1.4,1.4,'#94531f')
   }
   box(c,-21,-5,42,5,1,gold,'#703720',1.7);
   poly(c,[-8,0,0,-9,8,0,0,8],gold,ink,2);
   poly(c,[-4,0,0,-5,4,0,0,4],'#20ceb6','#85612b',1.1);glint(c,-10,-14,5)
  }else if(k==='spring'){
   oval(c,0,6,23,10,'#548c93','#214250',3);
   oval(c,0,2,23,9,'#41daca','#264853',2);
   oval(c,0,1,16,5.4,'#18a5c6','#c7fff2',2);
   for(let side of [-1,1]){
    oval(c,side*17,6,4,9,'#8fe972','#355c33',2,side*.88);
    oval(c,side*9,-11,2.7,4.6,'#bbfff9','#197591',1.6,side*.55)
   }
   c.beginPath();c.moveTo(0,-24);c.bezierCurveTo(-31,11,31,11,0,-24);
   finish(c,'#56f6e1','#21506a',2.5);
   box(c,-2,-15,4,12,1,light,'');box(c,-6,-11,12,4,1,light,'');
   glint(c,13,-21,5)
  }else if(k==='nest'){
   oval(c,0,4,22,10,'#ac593c',ink,3);
   for(const side of [-1,1])oval(c,side*16,-3,6,13,'#c7e77e','#455334',2,side*.7);
   c.beginPath();c.moveTo(0,-25);c.bezierCurveTo(-15,-25,-23,10,0,8);
   c.bezierCurveTo(23,10,15,-25,0,-25);finish(c,'#fff1c7','#563458',2.8);
   oval(c,5,-12,4,5,'#ef89bb');oval(c,-5,-5,5,4,'#bb85e5');
   oval(c,-4,-17,2,4,'white','',0,.6);
   for(let side of [-1,1])oval(c,side*8,6,14,4.2,'#f3ad50',ink,2,-side*.28);
   glint(c,-15,-19,5)
  }else if(k==='relay'||k==='blueStar'){
   const blue=k==='blueStar',rim=blue?'#193661':'#753820',face=blue?'#65e6ff':'#ffcb50';
   oval(c,0,0,21,7,'',rim,5,-.38);
   oval(c,0,0,21,7,'',face,2,-.38);
   const star=[];
   for(let i=0;i<10;i++){
    const a=-pi/2+i*pi/5,r=i%2?9:20;
    star.push(cos(a)*r,sin(a)*r-3)
   }
   poly(c,star,face,rim,3);
   poly(c,[-18,-9,0,-3,0,-22,-5,-10],'#fff6cd','');
   poly(c,[0,-3,18,-9,9,0,12,13],blue?'#2189eb':'#ea751f','');
   glint(c,0,-3,8);
   oval(c,20,-8,4,4,blue?'#b0fbff':light,rim,1.6);
   glint(c,-19,9,4)
  }else if(k==='mirror'){
   oval(c,0,12,19,6,'#6371b2','#372c53',3);
   oval(c,0,9,16,4,'#dadcff','#372c53',2);
   for(let side of [-1,1]){
    c.save();c.scale(side,1);
    poly(c,[0,9,12,6,21,-6,17,8,12,12,0,13],gold,'#633d49',2);
    oval(c,19,-5,3,3,'#faf8c1','#75443b',1.5);
    c.restore()
   }
   poly(c,[0,-26,15,-8,0,11,-15,-8],'#c7faff','#372c53',3);
   poly(c,[0,-22,12,-8,0,7,-12,-8],'#6cb4fb','#36539f',1.7);
   poly(c,[0,-22,12,-8,0,7],'#4451be','');
   poly(c,[-10,-6,3,-19,7,-14,-6,-1],'#eeffff','');
   poly(c,[-5,1,8,-12,9,-10,-4,3],'#c7faff','');
   glint(c,1,9,5)
  }else if(k==='duel'){
   box(c,-16,-23,4,42,2,gold);
   poly(c,[-13,-21,20,-21,12,-9,20,3,-13,3],'#dc4556',ink,2.8);
   poly(c,[-12,-20,17,-20,14,-16,-12,-16],'#ff9271','');
   for(let a of [-.77,.77]){
    c.save();c.translate(0,-8);c.rotate(a);
    poly(c,[0,-10,2,-7,2,4,-2,4,-2,-7],light,'#783027',1.3);
    box(c,-4,3,8,2,1,gold,'#642f25',1);c.restore()
   }
   oval(c,-14,-24,4,4,gold,ink,2)
  }else if(k==='heart'){
   c.beginPath();c.moveTo(0,13);c.bezierCurveTo(-30,-4,-7,-19,0,-8);
   c.bezierCurveTo(7,-19,30,-4,0,13);finish(c,'#ff5472','#762040',2.6);
   oval(c,-7,-6,3,2,'#ffd3c3','',0,-.52);
   box(c,-1.7,-6,3.4,11,1,'#fff','');box(c,-5.5,-2,11,3.4,1,'#fff','')
  }else if(k==='coin'){
   coin(c,-4,1);coin(c,4,-3);glint(c,9,-12,5)
  }else{
   poly(c,[-17,10,-10,-11,-6,-7,-3,-19,7,-4,12,-8,14,9],'#ff7b32','#863718',2);
   const p=[];
   for(let i=0;i<10;i++){let a=i*pi/5-pi/2,r=i%2?7:15;p.push(cos(a)*r,sin(a)*r)}
   poly(c,p,gold,ink,2.5);glint(c,0,0,8)
  }
 }
 function chip(c,x,y,scale,text,color,size=15,progress=0){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+size+'px system-ui,"Noto Sans CJK SC",sans-serif';
  let half=c.measureText(text).width*.5+9;
  box(c,-half,-size*.5-5,half*2,size+10,10,'#202229ed',color,1.8);
  c.fillStyle=color;c.fillText(text,0,.7);
  if(progress>0)box(c,-half+6,size*.5+1,(half*2-12)*progress,4,2,'#ffeb83','');
  c.restore()
 }
 function gauge(c,x,y,r,f,color,width){
  c.beginPath();c.arc(x,y,r,-pi/2,-pi/2+tau*clamp(f,0,1));
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function starPath(c,z,t,scale,flash){
  const ready=z.count>=2,color=ready?'#ffe471':'#92fbff';
  c.save();c.translate(z.from.x,z.from.y);c.rotate(Math.atan2(z.uy,z.ux));
  c.beginPath();c.moveTo(0,0);c.lineTo(z.length,0);
  c.strokeStyle=flash?'#eefdff7a':color+'36';c.lineWidth=beamRadius*2;c.stroke();
  c.strokeStyle='#133450a1';c.lineWidth=7;c.stroke();
  c.strokeStyle=flash?'#ffffff':color;c.lineWidth=flash?11:3;c.stroke();
  for(let x=27+t*93%48;x<z.length-24;x+=48)
   poly(c,[x-5,-8,x+5,0,x-5,8,x-1,0],color,'#264060',1.7);
  c.restore();
  for(let end of [false,true]){
   const node=end?z:z.from;
   c.save();c.translate(node.x,node.y);
   oval(c,0,0,end?48:29,end?48:29,end?'#67c5ff40':'#ffb65d42',end?'#b5faff':'#ffdf74',3);
   if(end)gauge(c,0,0,43,z.t/sites.relay.reserve,color,4);
   const m=(end?1:.75)*scale;
   c.translate(0,-7+sin(t*5)*3);c.scale(m,m);
   icon(c,end?'blueStar':'relay');c.restore()
  }
 }
 function mirrorZone(c,z,t,scale){
  c.save();c.translate(z.x,z.y);
  oval(c,0,0,mirrorRadius,mirrorRadius,'#88dcff22','#26416e9c',6);
  gauge(c,0,0,mirrorRadius,1,'#a3faff',2);
  // Each glowing facet is one reflection left. Empty sockets stay visible.
  for(let i=0;i<mirrorLimit;i++){
   c.save();c.rotate(t*.53+i*tau/mirrorLimit);c.translate(mirrorRadius,0);
   const lit=i>=z.count;
   poly(c,[0,-14,6,0,0,14,-6,0],lit?'#9ff8ff':'#3f6387','#294174',2);
   if(lit)glint(c,0,0,6);
   c.restore()
  }
  gauge(c,0,0,43,z.t/sites.mirror.reserve,'#b2ffff',4);
  c.translate(0,-7+sin(t*4)*2);c.scale(scale,scale);icon(c,'mirror');c.restore()
 }
 function drawField(field,g,c,fx,left,up,w,h,zoom){
  const t=g.t,p=g.p,s=field.site,hunt=field.hunt;
  const scale=clamp(1/zoom,.84,1.75);
  const xPad=80*scale,top=up+min(.31*h,(g.grade?101:78)*scale);
  const show=z=>z.x>=left+25&&z.x<=left+w-25&&z.y>=up+30&&z.y<=up+h-25;
  function tag(z,text,secs,color,y,near=false){
   const x=clamp(z.x,left+xPad,left+w-xPad),edge=min(x-left,w+left-x);
   const bottom=up+h-(edge*zoom<212?min(h*.35,141*scale):54*scale);
   const dir=angle(p,z),outside=!show(z);
   if(outside){
    const a=offset(p,dir,min(w,h)*.42),ax=clamp(a.x,left+xPad,left+w-xPad),ay=clamp(a.y,top+14,bottom-22);
    chip(fx,ax,ay,scale,text+' '+Math.ceil(secs)+'s',color,14);
    fx.save();fx.translate(ax,ay);fx.scale(scale,scale);fx.rotate(dir);
    fx.translate(18+abs(cos(dir))*44,0);
    poly(fx,[12,0,-3,-9,0,0,-3,9],color,ink,2.1);fx.restore()
   }else{
    if(near&&y>bottom)y=min(z.y,p.y)-110*scale;
    if(!near&&y<top&&z.y<top+51*scale)y=z.y+48*scale;
    chip(fx,x,clamp(y,top,bottom),scale,text+(near?' · 余':' ')+Math.ceil(secs)+'s',
     secs<3?'#ffc2a3':color,15,near&&z.progress>0?z.progress/sites[z.kind].hold:0)
   }
  }
  c.save();fx.save();
  c.lineCap=c.lineJoin=fx.lineCap=fx.lineJoin='round';
  for(let it of field.items){
   if(!show(it))continue;
   const d=gifts[it.kind],a=sin(t*4+it.x);
   c.save();c.translate(it.x,it.y);c.scale(scale,scale);
   oval(c,0,3,17,7,'#23172766');
   c.translate(0,-12+a*2);
   oval(c,0,0,21,21,'#221b2590','#532827',2);
   gauge(c,0,0,21,it.t/9,d.color,2.8);
   icon(c,it.kind);glint(c,16,-14,3+a*2);c.restore();
   if(it.t<3||dist(it,p)<142){
    let text=d.name+(it.t<3?' '+Math.ceil(it.t)+'s':'');
    chip(fx,it.x,it.y-49*scale,scale,text,d.color,13)
   }
  }
  if(field.relay||field.flash){
   const z=field.relay||field.flash.line;
   c.save();if(field.flash)c.globalAlpha=field.flash.t/.34;
   starPath(c,z,t,scale,!!field.flash);c.restore();
   if(field.relay)tag(z,'触蓝星 '+min(2,z.count)+'/2',z.t,z.count>=2?'#ffec81':'#a7f9ff',z.y-59*scale)
  }
  if(field.mirror){
   const z=field.mirror,near=dist(p,z)<112,paid=z.count>=3;
   mirrorZone(c,z,t,scale);
   tag(z,paid?'余 '+(mirrorLimit-z.count)+' 次':'反射 '+z.count+'/3',z.t,
    paid?'#ffec81':'#b4f7ff',near?max(z.y+64,p.y+(field.power>0?70:47)*scale):z.y-62*scale,near)
  }
  if(s){
   const def=sites[s.kind],color=def.color,d=dist(p,s);
   if(show(s)){
    const rise=sin(t*4)*2;
    oval(c,s.x,s.y,48,48,color+'32','#563722a6',5);
    gauge(c,s.x,s.y,48,s.t/13,color,3);
    oval(c,s.x,s.y+3,28,12,'#201e2369');
    c.save();c.translate(s.x,s.y-10+rise);c.scale(scale,scale);
    icon(c,s.kind);glint(c,22,-18,5+rise);glint(c,-24,0,3-rise);c.restore();
    if(s.progress>0){
     gauge(c,s.x,s.y,43,1,'#41231da8',7);
     gauge(c,s.x,s.y,43,s.progress/def.hold,'#fff6ab',5)
    }
   }
   const near=d<156;
   tag(s,near?def.hint:def.name,s.t,color,near?max(s.y+56,p.y+(field.power>0?57:31)*scale)+12*scale:s.y-47*scale-12,near)
  }
  if(hunt){
   const e=hunt.target,color=sites.duel.color;
   oval(c,e.x,e.y,36,22,'#ffb23536',color,3);
   gauge(fx,e.x,e.y,34,hunt.t/10,'#ffcd68',3);
   tag(e,'悬赏',hunt.t,color,e.y-86*scale)
  }
  if(field.hatch){
   const a=field.hatch;
   gauge(c,a.x,a.y,22,a.t/12,'#ffc0fc',3);glint(fx,a.x+10,a.y-40,5+sin(t*4))
  }
  if(field.power>0){
   const phase=t*3;
   oval(c,p.x,p.y,51,30,'#ffd34229','#ffd570bc',2.4);
   for(let i=0;i<3;i++){
    const a=phase+tau*i/3,x=p.x+cos(a)*52,y=p.y+sin(a)*31-12;
    const layer=sin(a)>0?fx:c;
    oval(layer,x,y,8,8,'#ff8b23c9','#ffde68',1.8);
    glint(layer,x,y,7)
   }
   chip(fx,p.x,p.y+34*scale,scale,'星火 '+Math.ceil(field.power)+'s','#ffe26f',13)
  }
  fx.restore();c.restore()
 }
 return Encounters
})();
