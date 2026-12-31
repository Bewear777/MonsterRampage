// Skill choreography. Every effect is driven by a simulation object or its
// remaining lifetime. No wall-clock animation, randomness, or extra gameplay ticks.
const HeroFX=(()=>{
 const {PI,cos,sin,min,max,abs}=Math, TAU=2*PI;
 const white='#ffffed',ice='#e6ffff';
 const palettes=[
  ['#ff7333','#ffe45e','#8b2e24'],['#de84ff','#d8ff72','#592f86'],
  ['#48d8ee','#ffc261','#1b4471'],['#b391ff','#ffbbea','#493077'],
  ['#57eea5','#caff91','#1e726b'],['#77d7ff','#cfffff','#3059aa'],
  ['#ffbb30','#ffff84','#97511d'],['#4de897','#efff82','#125e57'],
  ['#26dce7','#9effff','#15478a'],['#a586ff','#ffe185','#40297c'],
  ['#ffb02c','#fff18a','#854621'],['#ff97c6','#7ffffe','#744d92'],
  ['#8ada46','#ffdc88','#236643']
 ];
 // Each miniature has its own silhouette, faceted inset and enamel rim.
 // Outlines are cached once; the same crests recur on summons and terrain.
 const designs=[
  ['M12 0Q7 -11 -5 -8L-1 -5L-14 -6L-8 -2L-18 1Q-8 3 -9 9Q5 12 12 0Z','M8 -1Q2 -4 -7 2Q1 8 8 -1Z'], // fire mane
  ['M-4 -7Q-10 -10 -9 -3Q-15 1 -8 4Q-8 11 -3 7Q4 11 11 0Q5 -11 -4 -7Z','M-2 -4Q3 -8 7 0Q1 -3 -2 3ZM-7 -1L-4 -3L-5 2Z'],
  ['M13 0L5 -6H-4L-11 -10L-9 -3L-14 0L-9 3L-11 10L-4 6H5Z','M11 0L2 -4V4ZM-2 -4H-5V4H-2Z'],
  ['M-12 -9L-4 -6Q10 -11 10 0Q10 11 -4 6L-13 10L-8 2L-16 -1L-7 -3Z','M5 -2L0 -6L1 -2ZM5 2L0 6L1 2Z'],
  ['M11 0C10 -10 -1 -12 -8 -6Q-15 0 -8 6C-1 12 10 10 11 0Z','M7 -1Q5 -9 -4 -6Q2 -1 7 -1ZM-7 3L-3 6L-3 3Z'],
  ['M17 0L-3 -8L0 -4L-11 -7L-7 -2L-15 0L-7 2L-11 7L0 4L-3 8Z','M14 0L-1 -3L-9 0L1 1Z'],
  ['M17 -5L-1 -4L2 -10L-17 4L-2 3L-5 10Z','M8 -3L-4 -1L-1 -5L-10 2L1 0L-1 4Z'],
  ['M15 -5Q-6 -10 -13 8Q-8 5 -6 6Q8 8 15 -5Z','M11 -4Q-6 -4 -10 6Q-1 0 11 -4Z'],
  ['M14 2Q10 -9 -4 -11L0 -5Q-8 -5 -15 5L-7 3Q-2 12 14 2Z','M11 2Q1 -5 -9 2Q2 -1 2 6Z'],
  ['M14 0L5 -4L3 -12L-3 -6L-13 -8L-9 0L-13 8L-3 6L3 12L5 4Z','M8 0L1 -2L0 -7L-2 -2L-8 0L-2 2L0 7L1 2Z'],
  ['M18 0L-3 -5L-11 -9L-8 -3L-13 0L-8 3L-11 9L-3 5Z','M13 0L-4 -3L-1 0L-4 3ZM-5 -3H-7V3H-5Z'],
  ['M9 0C9 -11 -9 -12 -9 0S9 11 9 0M-7 -5Q-14 -5 -15 -11Q-6 -13 -4 -8ZM-7 5Q-14 5 -15 11Q-6 13 -4 8Z','M6 -1Q5 -8 -3 -5Q2 -4 6 -1ZM-5 2L-2 6L-6 5Z'],
  ['M15 -1Q11 -9 0 -9L3 -6L-11 -9L-7 -3L-13 7Q5 12 15 -1Z','M12 -1Q1 -4 -10 6L1 2L6 4L5 1Z']
 ];
 const special={
  coin:['M10 0A10 10 0 1 0 -10 0A10 10 0 1 0 10 0','M0 -7L5 0L0 7L-5 0Z'],
  fang:['M-11 -7Q10 -10 15 6Q-2 0 -9 7Z','M11 3L-8 -5L-7 0Z'],
  bat:['M12 0L8 -5L6 -3Q5 -13 -12 -11Q-4 -5 -10 -4L-6 0L-10 4Q-4 5 -12 11Q5 13 6 3L8 5Z','M5 -1L-6 -9L2 -2L-3 0L2 2L-6 9L5 1Z'],
  bud:['M12 0Q4 -10 -5 -8L0 -4Q-14 -6 -11 0Q-14 6 0 4L-5 8Q4 10 12 0Z','M7 0Q-2 -5 -6 0Q-2 5 7 0Z'],
  gem:['M11 0L5 -9H-5L-11 0L-5 9H5Z','M8 0L3 -6H-4L0 0L-4 6H3Z'],
  snow:['M10 0L4 -3L6 -9L0 -5L-6 -9L-4 -3L-10 0L-4 3L-6 9L0 5L6 9L4 3Z','M0 5L4 0L0 -5L-4 0Z']
 };
 const emblems={34:'bat',44:'snow',45:'snow',46:'coin',47:'coin',53:'snow',78:'bud',79:'bud',84:'fang',101:'gem',108:'gem',109:'gem',124:'bud',125:'bud'};
 const paths=new Map();
 function mark(c,h,x,y,s=1,a=0){
  let p=paths.get(h.shape);
  if(!p){
   const pair=special[h.shape]||designs[h.who];
   paths.set(h.shape,p=pair.map(def=>new Path2D(def)))
  }
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  c.lineWidth=3.6;c.strokeStyle=h.edge;c.stroke(p[0]);
  c.fillStyle=h.tint;c.fill(p[0]);c.strokeStyle=white;c.lineWidth=1.5;c.stroke(p[0]);
  c.fillStyle=h.light;c.fill(p[1]);c.restore()
 }
 const clamp01=v=>min(1,max(0,v)),ease=v=>1-(1-clamp01(v))**3;
 function stroke(c,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function fill(c,col){c.fillStyle=col;c.fill()}
 function poly(c,col,...points){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();fill(c,col)
 }
 function spark(c,x,y,w,h,color){
  poly(c,color,x-w,y,x-w*.18,y-h*.19,x,y-h,x+w*.18,y-h*.19,x+w,y,x+w*.18,y+h*.19,x,y+h,x-w*.18,y+h*.19)
 }
 function arc(c,r,a,b,color,w){c.beginPath();c.arc(0,0,r,a,b);stroke(c,color,w)}
 function disc(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);fill(c,col)}
 function glaze(c,h,w,q){
  if(q)stroke(c,h.tint+'49',w*2.15);
  stroke(c,h.edge+'ac',w+2);stroke(c,h.tint,w);stroke(c,white,max(1,w*.34))
 }
 // Tapered arcs with a raised cutting edge, angular length <= PI.
 function blade(c,h,r,a,b,w,q){
  c.beginPath();c.arc(0,0,r,a,b);
  const m=max(1,r-w),k=4/3*Math.tan((b-a)/4);
  c.lineTo(m*cos(b),m*sin(b));
  c.bezierCurveTo(m*(cos(b)+k*sin(b)),m*(sin(b)-k*cos(b)),
                  r*(cos(a)-k*sin(a)),r*(sin(a)+k*cos(a)),r*cos(a),r*sin(a));
  fill(c,h.tint+'ce');
  if(q)arc(c,r+4,a+.1,b,h.edge+'91',2.5);
  arc(c,r,a,b,h.light,3.3);arc(c,r,b-(b-a)*.36,b,white,2.1)
 }
 const shotTypes=new Set(['lance','fan','volley','bounce','bomb','seek','blade','swarm','trail','幻影']);
 function event(g,h,z,r,d,action,extra){
  if(g.fx.length<212)g.fx.push({heroFX:h,x:z.x,y:z.y,r,d,t:d,k:'hero',action,...extra})
 }
 function begin(g,d,lv,a,range){
  const [tint,light,edge]=palettes[d.key===46||d.key===47?10:d.key===44||d.key===45?5:d.who];
  const h={key:d.key,shape:emblems[d.key]??d.who,who:d.who,type:d.type,lv,a,tint,light,edge};
  if(shotTypes.has(d.type))event(g,h,g.p,94,.21,'launch');
  if(d.type==='line'||d.type==='cone'||d.type==='orbit')event(g,h,g.p,d.type==='orbit'?75:range,.37,d.type);
  return h
 }
 function burst(g,h,first,pos,r){
  // Reuse only the primary blast ring. On-hit effects may add their own rings.
  const ring=g.fx[first],d=h.type==='healshot'?.54:.42;
  if(ring?.k==='ring'&&ring.r===r)Object.assign(ring,{heroFX:h,k:'hero',action:h.type,d,t:d});
  else event(g,h,pos,r,d,h.type)
 }
 function link(g,h,u,v,index){
  event(g,h,u,Math.hypot(v.x-u.x,v.y-u.y),.31+.012*index,'chain',{dir:Math.atan2(v.y-u.y,v.x-u.x),index})
 }
 function counter(g,h,q){event(g,h,q,29,.29,'parry')}
 function impact(g,q,e){event(g,q.heroFX,e,q.blast,.32,'bomb')}
 function zone(g,h,z){
  z.heroFX=h;z.duration=z.t;z.delay=z.wait;
  if(z.wait>0)event(g,h,z,z.r,z.wait+.43,'delay',{zone:z})
 }
 function call(g,h,ally){
  ally.heroFX=h;
  event(g,h,ally,69,.52,'call',{ally})
 }
 function shot(c,p,q=1){
  const h=p.heroFX;if(!h||p.bad)return false;
  const scale=.84+h.lv*.055,t=h.type,l=t==='lance'?54:t==='volley'?36:27;
  c.save();c.translate(p.x,p.y);c.rotate(p.theta);
  if(q){
   poly(c,h.tint+'8b',-l,0,-4,-5,3,0,-4,5);
   if(q>1)poly(c,h.light+'bc',-l*.75,-1,-6,-2,-5,2)
  }
  if(t==='blade'){
   c.rotate(q?p.t*(p.returning?-14:11):-.35);
   const n=h.key===21?8:h.key===33?1:h.key===52?3:2;
   for(let i=0;i<n;i++){
    c.rotate(TAU/n);
    if(h.key===21)poly(c,h.light,6,-8,19,-5,13,1,6,5);
    else if(h.key===63){
     poly(c,h.light,0,-6,13,-9,8,0,21,-2,5,16,10,6,2,8);stroke(c,h.edge,1.2)
    }else if(h.key===128){
     blade(c,h,18,-.79,1.5,7,q);spark(c,16,12,4,7,h.light)
    }else{
     c.beginPath();c.moveTo(-2,-4);c.quadraticCurveTo(25,-13,9,18);c.quadraticCurveTo(9,1,-2,2);
     fill(c,h.tint);stroke(c,white,1.6)
    }
   }
   disc(c,0,0,9,h.edge);mark(c,h,0,0,.61)
  }else if(t==='bomb'||t==='bounce'){
   const v=t==='bomb'?13:10;
   disc(c,0,0,v,h.edge);arc(c,v,-1.8,1.9,h.light,2.5);
   if(q){
    c.rotate(p.t*7);
    arc(c,v+4,.3,2.6,h.tint,2);arc(c,v+4,3.45,5.75,white,1.6);
    c.rotate(-p.t*7)
   }
   if(t==='bounce'){
    if(h.key===40){
     disc(c,-15,-6,4.5,h.tint);disc(c,-20,4,3.5,h.light)
    }else if(h.key===101){
     poly(c,h.tint+'66',16,0,8,14,-8,14,-16,0,-8,-14,8,-14);stroke(c,h.light,2.1)
    }else if(h.key===22){
     poly(c,h.light,-12,-9,2,-8,-2,-16,15,-6,5,-6,8,-3)
    }else if(h.key===94)spark(c,-13,9,8,9,h.light);
    c.scale(1.05,q?1+.14*sin(p.t*23):1);
    if(p.seen.length)spark(c,-16,0,7,10,h.light)
   }
   mark(c,h,0,0,v*.082)
  }else{
   if(t==='lance'){
    poly(c,h.tint,-26,-3,22,0,-26,3,-17,0);poly(c,white,-19,-1.6,23,0,-19,1.6)
   }
   if(t==='orbit'||t==='wave')blade(c,h,14,-1.25,1.25,6,0);
   if(q&&t==='seek'){
    c.beginPath();c.moveTo(-7,0);c.quadraticCurveTo(-18,sin(p.t*27)*12,-34,0);
    stroke(c,h.light,2.1)
   }
   if(q&&t==='fan'&&h.key===46)c.rotate(p.t*10);
   mark(c,h,0,0,scale,t==='orbit'&&q?p.t*9:0)
  }
  c.restore();return true
 }

 // The footprint stays at the original collision centre even when its caster
 // or target moves. The ground pass belongs underneath red danger telegraphs.
 function ground(c,g,q=1){
  for(const z of g.circles){
   const h=z.heroFX;
   if(!h||z.t<=0)continue;
   const r=z.r,t=q?g.t:0,waiting=z.delay>0&&z.t===z.duration;
   c.save();c.translate(z.x,z.y);c.lineCap='round';c.lineJoin='round';
   if(!z.delay)c.globalAlpha=min(1,z.t*5);
   disc(c,0,0,r,h.edge+(waiting?'30':'50'));
   arc(c,r,0,TAU,h.tint+'9c',2);
   if(waiting){
    const f=clamp01(1-z.wait/z.delay),n=h.type==='trap'?4:h.type==='meteor'?6:3;
    c.rotate(q?f*.32-.32:0);
    if(h.type==='volcano'){
     c.save();
     const spikes=h.key===6?3:h.key===17?4:h.key===59?6:5;
     for(let i=0;i<spikes;i++){
      c.rotate(TAU/spikes);
      if(h.key===17){disc(c,r,0,6,h.light);disc(c,r+6,10,3,h.tint)}
      else if(h.key===99)spark(c,r,0,12,7,h.light);
      else poly(c,h.light,r-5,-5,r+12,0,r-5,5)
     }
     c.restore()
    }
    for(let i=0;i<n;i++){
     c.rotate(TAU/n);
     arc(c,r-4,-PI/n+.07,-PI/n+.08+f*(TAU/n-.16),h.light,3);
     poly(c,h.tint,r-21,0,r-7,-6,r-10,0,r-7,6);
     if(h.type==='trap')mark(c,h,r*(1-.7*f),0,.68,PI)
    }
    if(h.type==='trap'){
     disc(c,0,0,16,h.edge);mark(c,h,0,0,1.25,-PI/2)
    }else if(h.type==='volcano'){
     c.beginPath();c.moveTo(-18,6);c.lineTo(-6,-8);c.lineTo(3,5);c.lineTo(17,-6);glaze(c,h,4+f*4,q)
    }else{
     arc(c,12+21*(1-f),0,TAU,h.light,2.2);spark(c,0,0,17,17,white)
    }
   }else if(h.type==='vortex'){
    const dark=h.key===98||h.key===88,arms=dark?2:h.key===16||h.key===93?4:3;
    const spin=dark?-1:1;
    c.rotate(t*1.9*spin);
    for(let i=0;i<arms;i++){
     c.rotate(TAU/arms);
     c.beginPath();c.moveTo(r,0);c.bezierCurveTo(.45*r,-.62*r,-.58*r,-.32*r,0,0);
     stroke(c,h.tint+'85',13);stroke(c,h.light,2.35);
     // Perimeter crests: fungal vents, swallowing jaws, fins, dust or a lure.
     switch(h.key){
      case 16:disc(c,r,0,7,h.light);disc(c,r+4,-10,4,h.tint);break;
      case 42:poly(c,h.light,r+8,-11,r-24,0,r+8,11);break;
      case 83:case 88:
       poly(c,h.tint,r-5,-22,r+17,12,r-3,1,r-12,4);
       stroke(c,h.light,1.5);break;
      case 93:case 98:spark(c,r,0,15,11,h.light);break;
      case 118:
       c.beginPath();c.moveTo(r-9,0);c.quadraticCurveTo(r+25,17,r+8,29);
       stroke(c,h.tint,3);disc(c,r+8,29,7,h.light);break
     }
     const d=r*(.93-(t*.88+i*.31)%1*.76);
     mark(c,h,d*cos((r-d)*.014),-d*sin((r-d)*.014),.81,PI)
    }
    disc(c,0,0,r*.19,dark?'#191230':h.edge);
    c.scale(1.55,.7);arc(c,r*.21,0,TAU,h.light,3);
    if(h.key===118)spark(c,0,0,13,39,white);
    if(h.key===42)for(let i=0;i<5;i++){c.rotate(TAU/5);poly(c,white,14,0,26,-4,26,4)}
   }else if(h.type==='trail'){
    c.rotate(h.a);
    for(let s of [-1,1]){
     c.beginPath();c.moveTo(-r*.72,s*r*.49);c.lineTo(0,s*r*.25);c.lineTo(r*.74,s*r*.48);glaze(c,h,4,q)
    }
    mark(c,h,0,0,1.12,PI)
   }else if(h.type==='cloud'||h.type==='field'){
    const n=h.key===32?6:h.key===13?7:h.key===112?4:5;
    c.rotate(h.type==='cloud'?t*.51:0);
    for(let i=0;i<n;i++){
     c.rotate(TAU/n);
     const d=r*(.71+.11*sin(t*3+i));
     if(h.key===123){
      c.beginPath();c.moveTo(r*.87,0);c.quadraticCurveTo(r*.44,r*.39,r*.87*cos(TAU/n),r*.87*sin(TAU/n));
      stroke(c,h.edge,7);stroke(c,h.tint,3.4)
     }else{
      if(h.key===112){
       c.beginPath();c.moveTo(r-23,0);c.lineTo(r+10,0);c.moveTo(r-9,0);c.lineTo(r+2,-11);
       c.moveTo(r-16,0);c.lineTo(r+5,11);glaze(c,h,4,q)
      }else if(h.key===32){
       mark(c,h,r-3,0,.78,PI/2)
      }else if(h.key===13){
       poly(c,h.tint,r-11,-9,r+8,0,r-11,9);stroke(c,h.light,1.5)
      }
      disc(c,d,0,r*.25,h.tint+'46');
      c.save();c.translate(d,0);arc(c,r*.25,-1.48,.49,h.light+'ce',2);c.restore()
     }
     mark(c,h,d,0,.9,i*1.1)
    }
    if(q)arc(c,r*(.12+.82*clamp01(1-z.gap/.53)),0,TAU,h.light+'6a',2)
   }
   c.restore()
  }
 }
 // Falling strike uses dense(), not the closest enemy. Delayed zones whose
 // activation frame was rounded by dt must not flash until they actually fire.
 function delay(c,f,h,q){
  const z=f.zone,r=f.r;
  if(z.t===z.duration){
   const progress=clamp01(1-z.wait/z.delay);
   if(h.type==='meteor'){
    const n=q&&(h.key===124||h.key===74||h.key===91)?3:1;
    for(let i=0;i<n;i++){
     const s=n===1?0:i-1,y=q?158*(1-progress**2)+s*s*9:34;
     c.save();c.translate(s*38+y*.23,-y);c.rotate(PI*.57);
     if(q){
      poly(c,h.tint+'99',-83,0,-3,-12,8,0,-3,12);
      poly(c,h.light,-62,-.4,-3,-4,5,0,-3,4)
     }
     mark(c,h,0,0,s?1.15:1.9);c.restore()
    }
   }
   return
  }
  const u=clamp01(1-f.t/.43),v=q?ease(u):.88;
  if(h.type==='volcano'||h.key===89){
   const lift=h.key===89?145:90,dist=lift*(.37+.63*v);
   for(let i=-1;i<=1;i++){
    const x=i*23,d=dist*(i?.67:1);
    poly(c,h.tint+'86',x-17,4,x-9,-d*.63,x,-d,x+11,-d*.46,x+15,3);
    poly(c,h.light+'cb',x-4,0,x-3,-d*.75,x+5,-12,x+13,0);
    mark(c,h,x,-d,.96,-PI*.5)
   }
  }
  rupture(c,h,r,v,h.type==='trap'?5:7,q);
  c.globalAlpha*=1-u;
  spark(c,0,0,38,29,white)
 }
 function rupture(c,h,r,v,n,q){
  for(let i=0;i<n;i++){
   c.rotate(TAU/n);
   const x=r*(.38+.57*v),w=5+6*(1-v);
   poly(c,h.tint+'bc',x*.34,0,x*.8,-w,x,0,x*.8,w);
   poly(c,h.light,x*.65,0,x*.86,-3,x,0,x*.86,3);
   if(q||i%2===0)mark(c,h,x,0,.75,0);
   if(q===2)spark(c,x*.66,-19,5,9,white)
  }
 }
 function launch(c,h,v,q){
  c.rotate(h.a);
  const n=h.type==='fan'?5:h.type==='volley'||h.type==='swarm'?3:h.type==='blade'?2:1;
  const delta=h.type==='fan'?.235:h.type==='blade'?.32:h.type==='swarm'?.28:.22;
  for(let i=0;i<n;i++){
   c.save();c.rotate((i-(n-1)/2)*delta);
   const x=29+v*20;
   poly(c,h.tint+'bc',20,0,x,-6,x+21,0,x,6);
   poly(c,white,x-8,0,x,-3,x+15,0,x,3);
   if(q&&n===1)spark(c,x,0,11,19,h.light);
   c.restore()
  }
  if(h.type==='bomb'||h.type==='lance'){
   c.translate(38+v*12,0);c.scale(.37,1);
   arc(c,12+10*v,0,TAU,h.light,3)
  }
 }
 function breath(c,h,r,v,q){
  c.rotate(h.a);
  const x=r*(.46+.54*v),n=q===2?9:7;
  c.beginPath();c.moveTo(0,0);c.arc(0,0,x,-1.245,1.245);c.closePath();
  fill(c,h.tint+'37');
  for(let i=0;i<n;i++){
   c.save();c.rotate(-1.1+i*2.2/(n-1));
   const d=x*(.92+.08*cos(5*i+5*v)),w=d*.12;
   c.beginPath();c.moveTo(26,0);c.quadraticCurveTo(d*.76,-w,d*.61,0);
   c.quadraticCurveTo(d*.83,-w,d,0);c.quadraticCurveTo(d*.72,w,26,0);fill(c,h.tint+'bd');
   c.beginPath();c.moveTo(43,-1);c.quadraticCurveTo(d*.89,-3,d-5,-1);
   stroke(c,h.light,3.5);
   if(i%2===0||q)mark(c,h,d-10,0,1.06);
   c.restore()
  }
 }
 function chain(c,f,h,u,q){
  const r=f.r,bolt=h.who===2||h.who===6;
  c.rotate(f.dir);
  c.beginPath();c.moveTo(0,0);
  if(bolt){
   const n=max(4,Math.round(r/29));
   for(let i=1;i<n;i++)c.lineTo(i*r/n,(i%2?-1:1)*(h.who===2?5:10)*(1+.21*sin(i*23+f.index)));
   c.lineTo(r,0)
  }else{
   const wave=h.key===49?15:9;
   c.bezierCurveTo(r*.25,-wave*2.7,r*.73,wave*2.7,r,0)
  }
  glaze(c,h,h.key===49?8:5,q);
  const t=clamp01(u*2.8-.14*f.index);
  if(q&&t<1)spark(c,t*r,0,11,17,white);
  mark(c,h,r,0,.94,-f.dir)
 }
 function beam(c,h,r,v,q){
  c.rotate(h.a);
  const w=25+h.lv*3;
  poly(c,h.tint+'36',0,-w,r,-w,r,w,0,w);
  if(h.key===55){ // A jagged glacial fissure
   c.beginPath();c.moveTo(0,0);
   for(let i=1;i<10;i++)c.lineTo(i*r/10,(i%2?1:-1)*11);
   c.lineTo(r,0);glaze(c,h,9,q)
  }else{
   const rails=h.key===68,coil=h.key===106,water=h.key===87||h.key===117;
   for(let s of [-1,1]){
    c.beginPath();c.moveTo(0,0);
    if(coil||water){
     for(let i=1;i<=36;i++)c.lineTo(r*i/36,s*(water?11:19)*sin(i*(coil?.7:.31)-v*3))
    }else{
     c.lineTo(42,s*w*.57);c.lineTo(r-38,s*w*.57);c.lineTo(r,0)
    }
    glaze(c,h,rails?6:4.3,q)
   }
   if(rails||coil){
    poly(c,h.light,0,-2,r*.91,-5,r,0,r*.91,5,0,2);
    if(q)poly(c,white,10,-1,r*.97,-2,r,0,r*.97,2,10,1)
   }
  }
  const n=q?5:3;
  for(let i=0;i<n;i++){
   const x=(i+v)*r/n;
   if(h.key===126){
    for(const s of [-1,1])poly(c,h.light,x-29,s*26,x,s*12,x+21,s*25,x+2,0)
   }else mark(c,h,x,0,1.04,h.key===55?(i%2?-1.3:1.3):0)
  }
  spark(c,r,0,14,24,white)
 }

 function sweep(c,h,r,v,q){
  c.rotate(h.a);
  if(h.key===84){ // Paired jaws snap shut around the player
   for(let i=0;i<2;i++){
    c.rotate(PI);c.save();c.translate(r*.31*(1-v),0);
    blade(c,h,r*.79,-1.35,1.35,20,q);
    for(let j=-2;j<=2;j++){
     c.save();c.rotate(j*.51);
     const x=r*.76;
     poly(c,h.light,x,-11,x-23,0,x,11);
     poly(c,ice,x,-7,x-23,0,x,1);c.restore()
    }
    c.restore()
   }
   return
  }
  c.rotate((v-1)*2.42);
  const n=h.key===35?2:h.key===127?4:3;
  for(let i=0;i<n;i++){
   c.rotate(TAU/n);
   const end=-.104,L=TAU/n-.12;
   blade(c,h,r*.94,-L,end,h.key===76?24:17,q);
   if(q)arc(c,r*.82,-L*.74,end-.21,h.light+'9c',1.8);
   mark(c,h,r*.91,-r*.102,1.2,1.2);
   if(h.key===127||h.key===2){
    for(let j=1;j<=3;j++){
     c.rotate(-.27);poly(c,h.light,r*.87,0,r,-11,r*.94,12)
    }
    c.rotate(.81)
   }
  }
 }
 function slam(c,h,r,v,q){
  const n=h.key===26?4:6;
  c.rotate(h.a);
  const d=r*(.6+.4*v);
  for(let i=0;i<n;i++){
   c.rotate(TAU/n);
   const dir=i%2?1:-1;
   c.beginPath();c.moveTo(27,0);c.lineTo(d*.48,dir*13);c.lineTo(d*.61,-dir*9);c.lineTo(d*.83,dir*7);c.lineTo(d,0);
   glaze(c,h,5.6,q);
   if(q){
    c.beginPath();c.moveTo(d*.61,-dir*9);c.lineTo(d*.63,-dir*24);c.lineTo(d*.78,-dir*31);
    stroke(c,h.light,2)
   }
   mark(c,h,d*.94,0,h.key===26?1.55:.94);
   if(h.key===26)blade(c,h,d,-.57,.61,14,q)
  }
 }
 function frost(c,h,r,v,q){
  c.rotate(h.a);
  const n=h.key===44?4:6;
  for(let i=0;i<n;i++){
   c.rotate(TAU/n);
   const d=r*(.51+.47*v);
   if(h.key===44){
    poly(c,h.tint+'72',d*.34,0,d*.61,-33,d,0,d*.61,33);
    stroke(c,h.light,2)
   }
   c.beginPath();c.moveTo(31,0);c.lineTo(d,0);
   for(let s of [-1,1]){
    c.moveTo(d*.46,0);c.lineTo(d*.58,s*d*.11);
    c.moveTo(d*.68,0);c.lineTo(d*.85,s*d*.13)
   }
   glaze(c,h,5,q);
   poly(c,h.tint,d-28,0,d-11,-7,d,0,d-11,7);
   poly(c,ice,d-28,0,d-11,-7,d,0);
   if(q)mark(c,h,d*.68,0,.69)
  }
 }
 function pulse(c,h,r,u,q){
  // Echoes travel within a single instantaneous AoE footprint.
  const n=h.key===79?7:h.key===115?3:5,step=TAU/n;
  c.rotate(h.a+(q?u*.38:0));
  for(let i=0;i<n;i++){
   c.rotate(step);
   const m=q?3:1;
   for(let j=0;j<m;j++){
    const v=q?ease(.29+u*.9-j*.18):1;
    if(v<=.06)continue;
    const d=(r-6*j)*v;
    arc(c,d,-step*.44,step*.44,j===0?h.tint:h.light+'a8',j===0?4.3:2.2);
    if(j===0){
     if(h.key===27)poly(c,h.light,d-7,-16,d+5,0,d-7,16,d-2,0);
     if(h.key===66)blade(c,h,d,-.41,.39,14,q);
     mark(c,h,d,0,1.1,h.key===79?0:PI*.5)
    }
   }
  }
 }
 function wave(c,h,r,v,q){
  const n=5+h.lv;
  c.rotate(h.a);
  const d=r*(.43+.56*v);
  for(let i=0;i<n;i++){
   c.rotate(TAU/n);
   c.beginPath();c.moveTo(d-31,-29);c.bezierCurveTo(d-2,-42,d+6,9,d-5,27);
   c.quadraticCurveTo(d-13,10,d-23,17);c.quadraticCurveTo(d-7,-14,d-31,-29);
   fill(c,h.tint+'b0');stroke(c,h.light,2.3);
   if(q){
    c.beginPath();c.moveTo(d-43,-13);c.quadraticCurveTo(d-21,-7,d-31,16);
    stroke(c,h.light+'93',2)
   }
   if(i%2===0)mark(c,h,d-10,-5,.87,.74)
  }
 }
 function reflect(c,h,r,v,q){
  c.rotate(h.a+(q?v*.32:0));
  const n=h.key===108?6:h.key===69?8:h.key===73?4:5;
  for(let i=0;i<n;i++){
   c.rotate(TAU/n);
   const d=r*(.76+.2*v),w=d*Math.tan(PI/n)*.58;
   poly(c,h.edge+'8f',d-3,-w,d+8,0,d-3,w,d-25,w*.55,d-25,-w*.55);
   c.beginPath();c.moveTo(d-3,-w);c.lineTo(d+8,0);c.lineTo(d-3,w);
   glaze(c,h,4,q);mark(c,h,d-10,0,1.04)
  }
 }
 function restore(c,h,f,p,u,q){
  if(u<.6)rupture(c,h,f.r,.4+.53*ease(u*2),5,q);
  const x=p.x-f.x,y=p.y-f.y-25;
  const t=q?ease(u):1;
  if(q){
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*.5,y*.5-53,x,y);
   stroke(c,'#a2ffce9d',3);
   mark(c,h,x*t,y*t-106*t*(1-t),1.1,-.9)
  }
  if(t>.65){
   c.fillStyle='#b6ffad';c.fillRect(x+14,y-20,19,7);c.fillRect(x+20,y-26,7,19);
   spark(c,x+10,y-35,5,8,white)
  }
 }
 function companion(c,h,ally,t,q){
  c.save();c.translate(ally.x,ally.y);
  c.globalAlpha=min(1,ally.t*4);
  if(h.type==='turret'){
   const kick=q?clamp01((ally.cd-.2)*6):0;
   c.save();c.scale(1,.6);arc(c,24,-.7,PI-.9,h.tint,3);arc(c,24,PI-.7,TAU-.9,h.light,3);c.restore();
   for(let s of [-1,1]){
    const x=s*17;
    c.fillStyle=h.edge;c.fillRect(x-4,-26+kick*4,8,24);c.fillStyle=h.light;c.fillRect(x-4,-24+kick*4,8,5);
    if(kick>.6)spark(c,x,-29,5,8,h.light)
   }
  }else if(h.type==='幻影'){
   for(let i=0;i<3;i++){
    c.rotate(TAU/3);
    blade(c,h,25,-1.2,-.15,6,0)
   }
  }else{
   const d=h.type==='swarm'?9:6;
   for(let s of [-1,1]){
    const x=s*13,y=-11+(q?sin(t*7)*1.8:0);
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+s*(d+12),y-d*1.8,x+s*d,y+d);
    c.closePath();fill(c,h.tint+'b6');stroke(c,white,1.5)
   }
  }
  mark(c,h,0,-35,.71,-PI/2);c.restore()
 }
 function draw(c,g,q=1){
  c.save();c.lineJoin='round';c.lineCap='round';
  for(const f of g.fx){
   const h=f.heroFX;if(!h||f.t<=0)continue;
   const u=clamp01(1-f.t/f.d),v=q?ease(u):.9;
   c.save();c.translate(f.x,f.y);
   c.globalAlpha*=min(.96,(1-u)*2.4);
   switch(f.action){
    case 'launch':launch(c,h,v,q);break;
    case 'line':beam(c,h,f.r,v,q);break;
    case 'cone':breath(c,h,f.r,v,q);break;
    case 'chain':chain(c,f,h,u,q);break;
    case 'sweep':sweep(c,h,f.r,v,q);break;
    case 'slam':slam(c,h,f.r,v,q);break;
    case 'pulse':pulse(c,h,f.r,u,q);break;
    case 'wave':wave(c,h,f.r,v,q);break;
    case 'frost':frost(c,h,f.r,v,q);break;
    case 'reflect':reflect(c,h,f.r,v,q);break;
    case 'healshot':restore(c,h,f,g.p,u,q);break;
    case 'delay':delay(c,f,h,q);break;
    case 'parry':
     spark(c,0,0,18,29,white);
     for(let i=0;i<3;i++){c.rotate(TAU/3);poly(c,h.light,8,0,25*v,-5,15,5)}
     break;
    case 'bomb':rupture(c,h,f.r,v,6,q);break;
    case 'orbit':
     c.rotate(v*.62);for(let i=0;i<4+h.lv;i++){c.rotate(TAU/(4+h.lv));blade(c,h,70,-.68,-.02,12,q)}
     break;
    case 'call':{
     const a=f.ally;
     c.translate(a.x-f.x,a.y-f.y);
     for(let i=0;i<4;i++){
      c.rotate(PI*.5);spark(c,23+23*v,0,6,13,h.light);
      if(q)arc(c,18+24*v,-.92,-.13,h.tint,2)
     }
     break
    }
   }
   c.restore()
  }
  for(const a of g.allies)if(a.heroFX)companion(c,a.heroFX,a,g.t,q);
  c.restore()
 }
 return {begin,burst,link,counter,impact,zone,call,ground,draw,shot}
})();
