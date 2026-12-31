// 3.2 • weapon choreography. All coordinates are in battlefield units.
// Combat owns targeting, timers, collision and damage. This module only
// projects mounts and paints short-lived records attached to those events.
const WeaponFX=(()=>{
 const {PI,cos,sin,min,max,abs,hypot,atan2}=Math,TAU=PI*2;
 const ranks=['','#c8d1df','#65cbff','#d995ff','#ffda68'];
 const ink='#321e40',ivory='#fff9d2',hot='#ff672a',sun='#ffda50',ice='#6bfaff',blue='#207cc8',mist='#eaffff',plum='#9555ee',rose='#ffafff';
 const families=[[hot,sun,ivory],[blue,ice,mist],[plum,rose,ivory]];
 const muzzle=[[.135,.38,.35],[0,.31,.19],[0,.56,.17],[0,.62,.15],[0,.22,.21],[0,0,.14],[0,.44,.12],[0,.35,.19],[0,0,.1],[0,.75,.17],[0,.47,.18],[0,.56,.15],[.38,.52,.13],[0,.53,.17],[0,.29,.28],[0,.78,.19],[0,.1,.24],[0,.70,.18]];
 const archetypes=[0,1,2,3,4,5,6,7,8,2,0,7,1,2,3,4,8,3];
 const family=id=>families[id===18?2:Math.floor((id%9)/3)];
 const mounts=new WeakMap();
 function mount(g,i){
  let row=mounts.get(g);
  if(!row)mounts.set(g,row=[]);
  return row[i]??={x:0,y:0,part:null}
 }
 // Keep a short, bounded list in the same clock as all the other FX.
 function emit(g,armFX,p,d,extra){
  if(g.fx.length>=(armFX==='hit'?158:205))return;
  g.fx.push({armFX,x:p.x,y:p.y,d,t:d,...extra})
 }
 function hit(g,q,e){
  if(q.bad||q.armId==null)return;
  const id=q.armId;
  emit(g,'hit',e,id===0?.343:.217,{id,r:q.blast||26,a:q.theta,lv:q.armLv})
 }
 function poseData(g,i,quality){
  const o=g.weapons[i],id=archetypes[o.id],age=g.t-(g.pulses?.[4+i]??-1);
  const u=max(0,min(1,age/[.31,.35,.22,.34,.4,.37,.27,.33,.32][id]));
  const kick=sin(PI*(1-(1-u)**2)),follow=sin(PI*u);
  const pull=o.cd>0&&o.cd<.23&&g.en.length?1-o.cd/.23:0;
  let spin=0,dx=0,dy=0,tilt=0,dz=0;
  switch(id){
   case 0:dx=-.135*kick;dy=-.218*kick;tilt=.22*kick;dz=-.234*kick;spin=.13*follow;break;
   case 1:spin=.48*pull-1.26*kick;dx=.166*kick;dy=.132*pull-.242*follow;tilt=-.43*follow;break;
   case 2:dy=-.144*pull+.182*kick;tilt=.37*follow;spin=-.23*kick;break;
   case 3:dy=.296*kick-.151*pull;dx=.12*kick;tilt=.48*kick;dz=.226*kick;break;
   case 4:dy=.33*pull-.366*kick;dx=.091*kick;tilt=-.68*kick;spin=-.43*kick;break;
   case 5:spin=TAU*(1-(1-u)**2);dy=.176*follow;dx=.092*follow;break;
   case 6:tilt=.58*pull-.174*follow;dy=.158*kick-.156*pull;spin=.32*follow;break;
   case 7:spin=.47*sin(u*TAU)*follow;dy=.179*follow;dz=.176*follow;break;
   case 8:spin=-TAU*(1-(1-u)**3);dx=.24*kick;tilt=.32*follow;dy=.09*kick;break
  }
  const a=quality?1:.33;
  if(!quality&&(id===5||id===8))spin=.9*kick;
  return {dx:dx*a,dy:dy*a,dz:dz*a,spin:spin*a,tilt:tilt*a,pull}
 }
 function pose(part,base,g,quality=1){
  const i=base.slot-4,m=mount(g,i),k=poseData(g,i,quality);
  part.rotation.set(base.x+k.tilt,base.y,base.z+base.s*k.spin);
  part.position.set(base.base.x+base.s*k.dx,base.base.y+k.dy,base.base.z+k.dz);
  m.part=part;m.pull=k.pull
 }
 function sprite(c,g,i,quality,x,y,s,bob,j,flinch,lunge){
  const m=mount(g,i),k=poseData(g,i,quality),sign=i?1:-1;
  const [mx,my]=muzzle[g.weapons[i].id],rot=-sign*k.spin;
  const scaleY=1-k.tilt*.29;
  c.translate(sign*k.dx*s,-k.dy*s);c.rotate(rot);c.scale(1,scaleY);
  const tx=(g.p.dx<-.1?-1:1)*(x+s*(sign*k.dx+sign*mx*cos(rot)+my*scaleY*sin(rot)));
  const ty=(1-flinch*.09)*(y+s*(-k.dy+sign*mx*sin(rot)-my*scaleY*cos(rot)));
  const t=j*.044+flinch*.12+lunge*.12;
  m.part=null;m.pull=k.pull;
  m.x=g.p.x+lunge*6+tx*cos(t)-ty*sin(t);
  m.y=g.p.y-bob+tx*sin(t)+ty*cos(t)
 }
 // Project the actual muzzle through the orthographic battle camera, after
 // Three has applied the hero's turn, lean, walk, recoil and size changes.
 function locate(g,i){
  const m=mounts.get(g)?.[i];if(!m)return g.p;
  if(m.part){
   const b=m.part.matrixWorld.elements,[x,y,z]=muzzle[g.weapons[i].id];
   m.x=b[0]*x+b[4]*y+b[8]*z+b[12];
   m.y=.72*(b[2]*x+b[6]*y+b[10]*z+b[14])-Math.sqrt(1-.72*.72)*(b[1]*x+b[5]*y+b[9]*z+b[13])
  }
  return m
 }
 // Small primitives use explicit colours and a shared canvas transform.
 function fill(c,col,edge,w=1.5){
  if(col){c.fillStyle=col;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function poly(c,pts,col,edge,w){
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let j=2;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
  c.closePath();fill(c,col,edge,w)
 }
 function oval(c,x,y,r,h,col,edge,w){
  c.beginPath();c.ellipse(x,y,r,h,0,0,TAU);fill(c,col,edge,w)
 }
 function ring(c,r,a,b,col,w){
  c.beginPath();c.arc(0,0,r,a,b);fill(c,null,col,w)
 }
 function shard(c,x,w,l,col,edge){
  poly(c,[x-l*.36,0,x,-w,x+l,0,x,w],col,edge,1.37)
 }
 function star(c,x,y,r,n,col,edge,width){
  c.beginPath();
  for(let i=0;i<2*n;i++){
   const a=i*PI/n,R=i%2?r*.41:r;
   c.lineTo(x+R*cos(a),y+R*sin(a))
  }
  c.closePath();fill(c,col,edge,width)
 }
 function arcBlade(c,r,start,end,width,col,edge){
  // Vary thickness continuously over the stroke, tapering to both tips.
  c.beginPath();c.arc(0,0,r,start,end);
  for(let j=11;j>=0;j--){
   const a=start+(end-start)*j/12,s=r-width*sin(j*PI/12);
   c.lineTo(s*cos(a),s*sin(a))
  }
  c.closePath();fill(c,col,edge,1.2)
 }
 function trail(c,size,h,col,end){
  const fade=c.createLinearGradient(-size,0,0,0);
  fade.addColorStop(0,col+'00');fade.addColorStop(.76,col+'ac');fade.addColorStop(1,end);
  c.beginPath();c.moveTo(-size,0);c.quadraticCurveTo(-size*.42,h*.2,0,h);
  c.lineTo(0,-h);c.quadraticCurveTo(-size*.42,-h*.2,-size,0);c.closePath();fill(c,fade)
 }
 function wheel(c,n,cold){
  for(let j=0;j<n;j++){
   c.rotate(TAU/n);
   if(cold)poly(c,[4,-3,10,-6,16,1,10,0,7,5],ice,blue,1.7);
   else poly(c,[2,-5,15,0,6,2,2,6],sun,plum,1.7);
   poly(c,[5,-2,cold?10:12,-.5,6,1],mist)
  }
  oval(c,0,0,5.6,5.6,ink,ivory,1.65);
  star(c,0,0,4.1,cold?4:5,cold?ice:rose)
 }
 function shot(c,q,quality=1){
  const id=q.armId;
  if(q.bad||id==null||[1,4,7,11,12,14,15].includes(id)||id<0||id>18)return false;
  const lv=q.armLv||1,k=.84+.066*lv,speed=quality?1:.16;
  c.save();c.translate(q.x,q.y);c.rotate(q.theta);c.scale(k,k);c.lineJoin='round';
  const [base,line,tip]=family(id);
  if(quality)trail(c,(id===2?72:31)+lv*4+quality*6,id===0?10:6,base,line);
  switch(id){
   case 0:
    poly(c,[-35,0,-17,-6,-20,-10,-1,-6,0,6,-20,10,-16,4],hot);
    poly(c,[-25,1,-6,-5,-5,5],sun);
    oval(c,1,0,11,10,'#4c2b44',sun,2.4);
    oval(c,4,0,7,8,'#d3471f',hot,1.7);
    oval(c,6,-2,4,5,ivory);
    if(lv>=3)oval(c,-4,0,2,8,sun);break;
   case 2:
    poly(c,[-29,-1,1,-3,0,-7,16,0,0,7,1,3,-29,1],sun,hot,2.3);
    poly(c,[-20,0,2,-1.7,12,0,2,1.7],ivory);
    if(lv>=2)for(const z of [-1,1])poly(c,[-10,0,-21,z*7,-15,0],hot,ivory,1);break;
   case 3:
    poly(c,[17,0,-2,-8,-15,0,-2,8],ice,blue,2);
    poly(c,[14,0,-2,-6,-9,-1,-2,1],mist);
    poly(c,[14,0,-1,6,-2,1],blue);
    if(lv>=2)for(const z of [-1,1])poly(c,[-6,0,-19,z*8,-13,0],mist,ice,1);break;
   case 5:
    c.rotate(q.t*speed*(q.returning?15:-15));
    if(quality&&q.returning)ring(c,17,-1.8,1.8,ivory,2);
    wheel(c,lv+3,true);break;
   case 6:
    c.beginPath();c.moveTo(-6,-18);c.quadraticCurveTo(20,0,-6,18);
    c.quadraticCurveTo(7,0,-6,-18);c.closePath();fill(c,rose,plum,2.6);
    c.beginPath();c.moveTo(-5,-16);c.quadraticCurveTo(17,0,-5,16);fill(c,null,ivory,2.2);
    shard(c,6,3.1,9,ivory,plum);break;
   case 8:c.rotate(q.t*speed*17);wheel(c,5,false);break;
   case 9: // flaming sword wave
    arcBlade(c,22,-1.2,1.2,8,hot,sun);
    arcBlade(c,20,-1.05,1.05,3,ivory,sun);break;
   case 10: // twin tracer
    poly(c,[-24,-2,2,-5,13,0,2,5,-24,2],sun,hot,1.8);
    oval(c,5,0,4.5,2.9,ivory);break;
   case 13: // ice feather
    shard(c,3,5.7,17,mist,blue);
    for(const side of [-1,1])poly(c,[-7,0,-17,side*7,-18,0],ice,mist,1);break;
   case 16: // star dust
    star(c,0,0,9,5,rose,plum,2);star(c,0,0,5,5,ivory);break;
   case 17: // comet spear
    poly(c,[-34,-2,-11,-7,10,-6,22,0,10,6,-11,7,-34,2],plum,rose,1.8);
    shard(c,9,4,11,ivory,rose);break;
   case 18:
    star(c,0,0,14,4,sun,plum,2.3);
    star(c,0,0,8,4,tip);
    if(quality)star(c,-19,0,4,4,rose);break
  }
  if(quality===2&&lv===4)star(c,-23,-5,3.8,4,ranks[4],tip,1);
  c.restore();return true
 }
 // The wind-up ends as soon as the cooldown is ready. No charging cue
 // without an enemy in range, and no extra input or artificial delay.
 function charge(c,g,i,m,o,quality){
  if(!quality||!m.pull)return;
  const id=archetypes[o.id],melee=Weapons.melee(o.id);
  if(!g.closest(g.p,Weapons.book[o.id].range*(melee&&g.has(20)?1.25:1)))return;
  const u=m.pull,[base,line,tip]=family(o.id);
  c.save();c.translate(m.x,m.y);c.globalAlpha=.24+u*.57;
  c.rotate(i===0?-.41:.41);
  if(id===0)oval(c,0,0,4+4*u,4+4*u,sun,ivory,1.9);
  else if(id===1||id===4){
   for(const s of [-1,1]){
    c.scale(s,1);arcBlade(c,14+u*3,-.96,1.11,4,line,tip);c.scale(s,1)
   }
  }else if(id===2||id===6){
   c.beginPath();c.moveTo(-14,-4);c.lineTo(0,8+u*12);c.lineTo(14,-4);
   fill(c,null,base,3.9);fill(c,null,tip,1.8);
   poly(c,[-4,3,0,-9*u,4,3,0,9],line,base)
  }else if(id===3||id===7){
   c.rotate(g.t*4);star(c,0,0,7+u*6,id===3?6:4,line,tip);
   star(c,0,0,4+u*4,4,tip)
  }else{
   c.rotate(u*PI);for(let j=0;j<3;j++){
    c.rotate(TAU/3);arcBlade(c,21-6*u,-.45,1.04,3,line,tip)
   }
  }
  if(quality===2)for(let j=0;j<4;j++){
   c.rotate(PI*.5);shard(c,26-u*13,1.96,4,ranks[o.star],tip)
  }
  c.restore()
 }
 function cleave(c,e,u,quality){
  const t=quality?min(1,u*2.35):1,h=1-(1-t)**2,edge=1.245,end=-edge+.21+(2*edge-.21)*h;
  c.translate(e.x,e.y);c.rotate(e.a);
  const R=e.r*(quality?.8+.2*h:1);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,R,-edge,end);c.closePath();fill(c,'#ff920415');
  arcBlade(c,R,-edge,end,quality?23:10,'#fc532bbc','#ee6924');
  arcBlade(c,R-2,-edge,end,quality?10:5,sun,ivory);
  if(quality){
   arcBlade(c,R*.76,-edge+.04,end,10,'#ffae3966',sun);
   c.save();c.rotate(end);
   // Two notched fangs point along the leading edge of the cut.
   for(const sign of [-1,1]){
    c.scale(1,sign);
    poly(c,[R-64,0,R-33,-8,R-13,-21,R-9,-8,R-14,-3,R-32,0],sun,hot,2);
    c.scale(1,sign)
   }
   shard(c,R-31,5,18,ivory);c.restore();
   if(quality===2)for(let i=0;i<6;i++){
    c.save();c.rotate(-edge+(end+edge)*(i+.5)/6);
    poly(c,[R-8,0,R-22,-6,R-42-i%2*13,-2,R-25,1],ivory);
    c.restore()
   }
  }
 }
 function breakers(c,e,u,quality){
  const R=e.r*(quality?1-.8*(1-u)**4:1);
  c.translate(e.x,e.y);
  if(quality){
   // The face of the drum meets the ground in the direction of the blow.
   c.save();c.rotate(e.a);c.translate(47-13*u,0);
   c.scale(1-u*.69,1-u*.69);
   poly(c,[-30,-5,4,-5,4,5,-30,5],blue,ivory);
   poly(c,[0,-18,10,-25,28,-25,33,0,28,25,10,25,0,18],blue,mist,2.2);
   poly(c,[0,-14,30,-14,30,14,0,14],ice,blue,2.1);
   shard(c,14,9,11,mist,blue);c.restore()
  }
  for(let i=0;i<6;i++){
   c.rotate(TAU/6);
   arcBlade(c,R,-.52,.45,quality?16:8,'#359fe4c4',ice);
   arcBlade(c,R-1,-.41,.42,5,mist);
   if(quality){
    c.save();c.rotate(.36);c.translate(R-3,0);
    c.beginPath();c.moveTo(-19,-10);c.quadraticCurveTo(8,-15,12,-4);
    c.bezierCurveTo(18,11,1,13,3,4);c.quadraticCurveTo(8,-3,-19,-10);fill(c,ice,mist);
    c.restore()
   }
  }
 }
 function strike(c,g,e,u,quality){
  if(e.id===1)return cleave(c,e,u,quality);
  if(e.id===4)return breakers(c,e,u,quality);
  if(e.id===12||e.id===15){
   const cold=e.id===12,h=1-(1-min(1,u*2.6))**2,R=e.r;
   c.translate(e.x,e.y);c.rotate(e.a);
   const start=cold?-1.65:-PI,end=cold?-1.65+3.3*h:PI;
   arcBlade(c,R,start,end,quality?21:12,cold?'#37c6f3cb':'#a57affcb',cold?ice:rose);
   arcBlade(c,R-3,start,end,5,ivory);
   if(quality)for(let j=0;j<5;j++){c.save();c.rotate(start+(end-start)*(j+.5)/5);shard(c,R-18,4,15,cold?ice:rose,ivory);c.restore()}
   return
  }
  const m=locate(g,e.i),id=archetypes[e.id],[base,line,tip]=family(e.id);
  c.translate(m.x,m.y);
  // The combat projectile still starts at the collision centre. Connect
  // the moving muzzle to the start of the actual trajectory for 90 ms.
  const dx=e.x+cos(e.a)*36-m.x,dy=e.y+sin(e.a)*36-m.y;
  if(id!==7&&quality&&u<.38){
   c.save();c.rotate(atan2(dy,dx));
   const distance=hypot(dx,dy),opacity=(1-u/.38)*.56;
   c.globalAlpha*=opacity;
   poly(c,[0,-3,distance,0,0,3],line,tip);c.restore()
  }
  c.rotate(e.a);
  const k=(1.02+.062*e.lv)*(quality?1-.44*u:.72);c.scale(k,k);
  switch(id){
   case 0:
    poly(c,[-9,0,-4,-10,5,-6,24,-14,17,-6,42,0,17,6,24,14,5,6,-4,10],sun,hot,2);
    poly(c,[-6,0,5,-5,30,0,5,5],ivory);
    if(quality)oval(c,13+14*u,0,5,17,null,ivory,1.9);break;
   case 2:case 6:
    for(const s of [-1,1]){
     c.save();c.scale(1,s);
     if(id===2)poly(c,[-12,14,0,0,34,4,6,6],line,tip);
     else arcBlade(c,15+9*u,-.2,2.4,6,rose,ivory);
     c.restore()
    }
    break;
   case 3:
    for(let j=-1;j<=1;j++){
     c.save();c.rotate(.64*j);
     shard(c,11,4.6,j?12:22,line,tip);c.restore()
    }
    break;
   case 5:case 8:
    if(quality)c.rotate(4*u);
    for(let i=0;i<3;i++){
     c.rotate(TAU/3);
     arcBlade(c,18+u*8,-.62,1.05,5,id===5?ice:sun,tip)
    }
    break;
   case 7:
    star(c,0,0,21,4,plum,ivory);
    star(c,0,0,13,4,ivory);break
  }
 }
 function arc(c,g,e,u,quality){
  const m=e.first?locate(g,e.i):e;
  const dx=e.to.x-m.x,dy=e.to.y-m.y,R=hypot(dx,dy);
  c.translate(m.x,m.y);c.rotate(atan2(dy,dx));
  const n=min(14,max(3,Math.ceil(R/29))),phase=quality?Math.floor(u*4):0;
  c.beginPath();c.moveTo(0,0);
  for(let j=1;j<n;j++){
   const x=R*j/n,y=(j%2?-1:1)*(4+3*sin(j+phase*1.91));
   c.lineTo(x,y);
   if(quality===2&&j%3===2){c.lineTo(x-6,y*2.56);c.moveTo(x,y)}
  }
  c.lineTo(R,0);
  fill(c,null,'#6433afad',quality?9:5);fill(c,null,rose,4.9);fill(c,null,ivory,2.1);
  if(quality)shard(c,R*min(1,.19+u*1.65),5,14,sun,ivory);
  star(c,R,0,12,4,sun,plum);star(c,R,0,7,4,ivory)
 }
 function impact(c,e,u,quality){
  const id=e.id===18?8:archetypes[e.id],[base,line,tip]=family(e.id),h=1-(1-u)**3;
  c.translate(e.x,e.y);c.rotate(e.a);
  if(id===0){
   const r=e.r*(quality?.44+.56*h:1);
   for(let j=0;j<7;j++){
    c.rotate(TAU/7);
    poly(c,[r*.31,0,r*.56,-9,r,-2,r*.79,2,r*.8,7],hot,sun);
    if(quality)shard(c,r*.68,3.6,r*.22,ivory)
   }
   if(quality)star(c,0,0,26*(1-u),7,sun,ivory)
  }else if(id===2||id===3){
   for(let j=-1;j<=1;j++){
    c.save();c.rotate(j*(id===3?.89:.41));
    shard(c,(quality?13*h:5),2.9,j?11:17,line,base);
    c.restore()
   }
  }else if(id===6){
   arcBlade(c,11+h*13,-1.58,1.58,6,line,tip)
  }else{
   if(quality)c.rotate(u*1.1);
   star(c,0,0,11+9*h,id===5?6:id===8?5:4,id===5?ice:sun,base,2);
   star(c,0,0,7+6*h,4,tip)
  }
 }
 // Set procs share the exact positions, radii, counts and fuse lengths of
 // their hazards. Delayed fire columns show a vent before they erupt.
 function forge(c,e,u,quality){
  const stage=u*e.d-e.delay;
  const ready=stage>=0,R=e.r;
  c.save();c.scale(1,.65);
  for(let j=0;j<6;j++){
   c.rotate(TAU/6);
   const push=ready?1:1-stage/e.delay*.41;
   poly(c,[R*.8,-11,R-3,0,R*.8,11,R*.86,0],ready?sun:hot,ivory);
   if(quality)shard(c,R*.53*push,6,9,hot,sun)
  }
  if(!ready){
   const pulse=1+stage/e.delay;
   oval(c,0,0,32,32,'#9d3424af',hot,3);
   star(c,0,0,9+pulse*16,6,sun,ivory)
  }
  c.restore();
  if(!ready)return;
  const h=quality?64+51*sin(min(1,stage/.48)*PI):64;
  c.beginPath();c.moveTo(-28,4);
  c.bezierCurveTo(-58,-21,-21,-h*.43,-31,-h*.69);
  c.quadraticCurveTo(-14,-h*.61,-13,-h*.42);
  c.bezierCurveTo(-13,-h*.74,11,-h*.8,1,-h);
  c.quadraticCurveTo(31,-h*.65,20,-h*.36);
  c.quadraticCurveTo(28,-h*.46,34,-h*.59);
  c.bezierCurveTo(27,-h*.28,62,-3,15,9);
  c.quadraticCurveTo(-14,16,-28,4);
  fill(c,'#fb603aba',sun,2.6);
  c.beginPath();c.moveTo(-10,3);c.bezierCurveTo(-33,-9,-7,-h*.36,-10,-h*.46);
  c.lineTo(0,-h*.25);c.quadraticCurveTo(3,-h*.39,14,-h*.56);
  c.bezierCurveTo(6,-h*.31,37,-2,5,4);fill(c,ivory,sun,2);
  if(quality===2)for(let i=-1;i<=1;i+=2){
   c.save();c.translate(i*39,-h*.67);c.rotate(-1.57+i*.21);
   shard(c,0,5,13,sun,ivory);c.restore()
  }
 }
 function tide(c,e,u,quality){
  const h=quality?1-(1-u)**5:1,R=e.r*(.72+.28*h);
  const lift=e.full?11+22*(1-u):8;
  for(let j=0;j<6;j++){
   c.rotate(PI/3);
   const r=R*.86;
   poly(c,[r,-5,R,0,r,5,r*.54,0],'#84fff789',mist,1.6);
   for(const sign of [-1,1]){
    c.save();c.scale(1,sign);
    poly(c,[R*.65,0,r,-lift,r-9,-lift-1,R*.57,0],ice,blue,1.52);
    c.restore()
   }
   if(e.full){
    poly(c,[R-13,-8,R+4,0,R-13,8,R-38,0],blue,mist);
    shard(c,R-15,5,16,ice)
   }
   if(quality)arcBlade(c,R-1,.07,.96,6,'#65f1ff93',mist)
  }
 }
 function cosmic(c,e,u,quality){
  c.rotate(e.a||0);
  if(e.armFX==='gate'){
   c.scale(.48,1);
   if(quality)c.rotate(u*PI);
   star(c,0,0,31,4,'#8444cbb7',rose,2.3);
   star(c,0,0,22,4,sun,ivory);return
  }
  const t=quality?u*3.1:0;
  c.save();c.rotate(-.31);c.scale(1,.54);
  oval(c,0,0,51,44,'#53208cb3',rose,2.2);
  oval(c,0,0,29,25,'#38234aba',sun,1.7);
  c.restore();
  for(let j=0;j<3;j++){
   c.save();c.rotate(t+j*TAU/3);
   c.beginPath();c.moveTo(0,-23);
   c.bezierCurveTo(43,-14,88,1,e.r*.84,54);
   c.bezierCurveTo(88,31,42,-3,0,-23);fill(c,'#bf7dff83',rose,1.3);
   if(quality){
    const a=(u*3+j/3)%1;
    star(c,92-79*a,42-65*a,7,4,sun,ivory)
   }
   c.restore()
  }
 }
 function draw(c,g,quality=1){
  if(!g.weapons)return;
  c.save();c.lineJoin='round';c.lineCap='round';
  for(let i=0;i<g.weapons.length;i++){
   const m=locate(g,i);
   charge(c,g,i,m,g.weapons[i],quality)
  }
  const alpha=c.globalAlpha;
  let impacts=0;
  for(const e of g.fx){
   if(!e.armFX)continue;
   if(e.armFX==='hit'&&e.id!==0&&++impacts>4+quality*4)continue;
   const u=min(1,max(0,1-e.t/e.d));
   c.save();c.globalAlpha=alpha*(quality?.95:.71)*min(1,3.33*(1-u));
   switch(e.armFX){
    case 'strike':strike(c,g,e,u,quality);break;
    case 'hit':impact(c,e,u,quality);break;
    case 'arc':arc(c,g,e,u,quality);break;
    case 'forge':c.translate(e.x,e.y);forge(c,e,u,quality);break;
    case 'tide':c.translate(e.x,e.y);tide(c,e,u,quality);break;
    case 'break':
     c.translate(e.x,e.y);
     for(let j=0;j<4;j++){c.rotate(PI/2);shard(c,6+u*12,3.2,8,ice,mist)}
     break;
    case 'gate':case 'orbit':c.translate(e.x,e.y);cosmic(c,e,u,quality);break
   }
   c.restore()
  }
  c.restore()
 }
 return {emit,hit,pose,sprite,shot,draw}
})();
