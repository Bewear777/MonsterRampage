// Terminal skills have their own choreography. All geometry uses world units.
// Render only simulation cues. No timers, random calls or changes to combat.
const FusionFX=(()=>{
 const {PI:pi,sin,cos,min,max,abs,hypot,atan2,sqrt}=Math, tau=2*pi;
 const sat=x=>min(1,max(0,x)), ease=x=>1-(1-sat(x))**3;
 const white='#fffef2', ice='#bffffe', gold='#ffe077', ink='#302451';
 const paths=new Map();
 let c,quality;
 function paint(fill,edge,w=2,path){
  if(fill){c.fillStyle=fill;path?c.fill(path):c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;path?c.stroke(path):c.stroke()}
 }
 // Reuse only constant silhouettes. Dynamic paths live for a single frame.
 function icon(d,fill,edge,w){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  paint(fill,edge,w,paths.get(d))
 }
 function poly(points,fill,edge,w){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(fill)c.closePath();paint(fill,edge,w)
 }
 function line(x,y,u,v,tint,w){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);paint(null,tint,w)}
 function dot(x,y,r,fill,edge,w){c.beginPath();c.arc(x,y,r,0,tau);paint(fill,edge,w)}
 function jewel(x,y,r,fill=white,border){
  poly([x-r,y,x-r*.26,y-r*.23,x,y-r*1.38,x+r*.26,y-r*.23,x+r,y,x+r*.25,y+r*.23,x,y+r*1.38,x-r*.25,y+r*.23],fill,border,1.5)
 }
 function tint(x,y,u,v,a,b,d){
  const g=c.createLinearGradient(x,y,u,v);
  g.addColorStop(0,a);if(d)g.addColorStop(.55,b);g.addColorStop(1,d||b);return g
 }
 function glow(x,y,r,color){
  if(!quality)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'a9');g.addColorStop(.5,color+'55');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function ray(e){
  const dx=e.to.x-e.x,dy=e.to.y-e.y;
  c.rotate(atan2(dy,dx));return hypot(dx,dy)
 }
 function move(x,y,a=0,s=1,sy=s){
  c.save();c.translate(x,y);if(a)c.rotate(a);if(s!==1||sy!==1)c.scale(s,sy)
 }
 function flecks(r,n,p,color,angle=0){
  const k=n+quality*2;
  for(let j=0;j<k;j++){
   const a=angle+j*tau/k,d=(.66+.29*cos(j*5))*(.3+.8*ease(p))*r;
   move(cos(a)*d,sin(a)*d,a+p*.9);
   const w=(1-p)*(4+2*cos(j*4))+1;
   poly([w*2.5,0,-w,w,-w*2.1,-w*.75],j%2?color:white,'#fffeffba',1);
   c.restore()
  }
 }
 function saber(e,p){
  // Alternate the cutting edge. The third stroke is a two-sided finisher.
  const l=ray(e),i=e.i,full=i===2;
  const h=full?34:31,b=full?1.45:1;
  c.scale(1,i===1?-1:1);
  const front=(.5-ease(p*1.36))*h;
  const tip=tint(0,0,l,0,'#ff644d35','#ff8b23','#ffd95c');
  for(let j=0;j<=(full?1:0);j++){
   if(j)c.scale(1,-1);
   const y=full?front*.66:front;
   c.beginPath();c.moveTo(0,y-2);c.bezierCurveTo(l*.34,y-66*b,l*.87,y-34*b,l,y+4);
   c.quadraticCurveTo(l*.72,y-32*b,0,y-2);
   paint(tip,'#ffc04d',2);
   c.beginPath();c.moveTo(1,y-4);c.bezierCurveTo(l*.34,y-65*b,l*.89,y-32*b,l,y+4);
   paint(null,white,full?5:3.5);
   if(quality){
    c.beginPath();c.moveTo(l*.19,y-32*b);c.quadraticCurveTo(l*.57,y-74*b,l*.92,y-16*b);paint(null,'#ffeebac9',1.7);
   }
  }
  if(full){poly([0,0,l*.82,-7,l+20,0,l*.65,7],white);glow(l,0,54,gold)}
  jewel(l,front,full?22:13,white,'#f9901c')
 }
 function quill(e,p){
  const l=ray(e);
  poly([0,0,l-55,-13,l+9,0,l-55,13],tint(0,0,l,0,'#ffc03310','#ffbd25'),gold,2);
  line(9,0,l,0,white,4);
  for(const s of [-1,1]){
   move(l-29,0,0,1,s*(1-.42*p));
   icon('M0 0Q-21 -32 -77 -56L-52 -29L-65 -31L-43 -13L-59 -14Q-35 -2 0 0Z','#ffe992',white);
   line(-5,-1,-56,-39,'#ee933d',2);c.restore()
  }
  jewel(l-30,0,21,white,'#ffb626')
 }
 function forge(e,p){
  if(e.k==='rift'){
   const l=ray(e);
   const width=1-.63*p;
   c.scale(l/350,width);
   icon('M0 0L52 -21L83 -10L133 -23L162 -14L186 -31L202 -13L238 -23L256 -8L300 -17L350 0L302 9L273 5L228 22L210 11L159 17L145 7L102 25L83 10L43 14Z','#76253eda','#fa7926',3);
   icon('M0 0L56 -10L72 1L128 -14L147 -5L190 -16L179 -6L215 3L248 -12L247 -3L291 -6L350 0L300 3L249 2L223 14L185 2L130 -1L102 13L78 6Z',tint(0,-11,0,11,'#fe8421','#fff6a8','#ff6442'));
   if(quality)for(let j=0;j<9;j++){
    const x=35+j*34,y=sin(j*4.72)*24;
    poly([x,0,x+8,y,x+12,y*1.38,x+13,y],gold)
   }
  }else{
   glow(0,0,114,'#ff741b');
   for(let i=0;i<8;i++){
    move(0,0,i*pi/4);
    const x=e.r*ease(p)*(i%2?.77:1);
    poly([8,-2,x*.55,-21,x*.46,-9,x,0,x*.56,16,x*.57,6,8,3],i%2?'#ff9a39c2':'#ff612dc9',gold);
    line(x*.2,0,x*.77,0,white,3);c.restore()
   }
   flecks(140,5,p,'#a93532')
  }
 }
 function strings(e,p){
  const l=ray(e),pull=e.k==='tension',d=pull?e.r*(1-p*p):e.r*ease(p)*.48;
  if(pull&&quality)for(let j=0;j<4;j++){
   const x=l*j/4;
   line(x,-d,x+l/4,d,'#80fffa69',2);line(x,d,x+l/4,-d,'#80fffa69',2)
  }
  for(let s of [-1,1]){
   const y=d*s;
   line(0,y,l,y,'#386cf1ae',10);line(0,y,l,y,ice,3);
   jewel(0,y,10,white,'#54e0fc');jewel(l,y,11,white,'#54e0fc');
   c.beginPath();c.moveTo(0,y);
   for(let j=1;j<=14;j++)c.lineTo(l*j/14,y+sin(j*2.4+p*18)*(j===14?0:pull?8:17));
   paint(null,'#a38bffc9',6);paint(null,white,2)
  }
  if(!pull){poly([0,0,l*.72,-17,l,0,l*.5,17],'#c7fff9c5');line(0,0,l,0,white,7)}
 }
 function wolf(e,p){
  // The head stays upright in both directions. Its feet open as it lands.
  const a=e.dir,x=-115+ease(p*.86)*225,mirror=cos(a)<0?-1:1;
  const y=quality?sin(p*pi)*19:0,coat=e.side>0?'#ae74fc':'#57b6ec',edge='#462d75';
  move(x*cos(a),x*sin(a)-y-12,mirror*clampTilt(a),mirror*1.2,1.2);
  glow(0,0,78,coat);
  icon('M-19 2Q-78 22 -100 -32Q-81 -13 -62 -20L-76 -33Q-31 -22 -19 2Z',tint(-94,-20,-20,0,'#ffeefe33',white,coat),white,1.5);
  icon('M-17 -6Q-38 -3 -50 15L-66 20Q-70 29 -48 26L-21 20L31 14L47 24Q62 24 56 16L22 -6Z',coat,edge);
  icon('M-36 -1Q-28 -23 -1 -16L-15 -26L9 -22L6 -35L23 -26L39 -41L38 -16L46 -6L60 -3Q56 11 41 12L32 23L16 19L5 27L6 13Q-19 19 -36 -1Z',tint(0,-33,0,21,white,coat,'#6551ba'),edge,2.7);
  icon('M18 -12L41 -2L54 -1Q52 8 37 9L31 17L10 8L19 5L-2 -5L19 1Z',white);
  icon('M26 -22L35 -32L33 -16Z M25 -10L39 -6Q32 6 25 -10Z',edge);
  dot(33,-6,2.8,gold);dot(56,-3,4,edge);
  move(5,8,quality?.33*sin(8*p):0);
  icon('M0 2Q11 19 33 15Q44 16 42 22Q41 26 27 24L-7 18Z',white,edge);
  c.restore();jewel(5,3,7,gold,edge);
  if(quality)for(let j=0;j<3;j++)line(-83,j*7-8,-45,j*7-3,'#f4efffcc',2);
  c.restore()
 }
 function clampTilt(a){return sin(a)*.36}
 function gate(e,p){
  const l=ray(e);line(0,0,l,0,'#ffd7ff77',2);
  move(0,0,0,.72,1);
  c.rotate(quality?p*1.6:0);
  poly([41,0,12,10,0,46,-12,10,-41,0,-12,-10,0,-46,12,-10],'#945cceae','#ffefc5',2.8);
  jewel(0,0,20,white,'#ff9dff');c.restore()
 }
 function firework(e,p){
  if(e.k==='willow'){
   for(let i=0;i<5;i++){
    const v=sat((p*e.d)/(.12+.05*i));
    move(0,0,e.a+i*tau/5);
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(v*63,-42*v,126*v,-84*v*(1-v));paint(null,'#ff98258c',7);paint(null,'#fff6b6',2);
    jewel(126*v,-84*v*(1-v),9);c.restore()
   }
   return
  }
  const n=e.r>100?14:6+quality,spin=e.i||0;
  const color=['#ffc340','#fc85a0','#76edeb','#eb96ff','#ffd86d'][spin];
  const size=e.r*ease(p*1.3);
  glow(0,0,e.r*.78,color);
  for(let j=0;j<n;j++){
   const a=tau*j/n+spin,x=cos(a)*size,y=sin(a)*size;
   c.beginPath();c.moveTo(x*p*.72,y*p*.72);c.quadraticCurveTo(x*.78,y*.78-15,x,y+p*p*25);
   paint(null,color,5);paint(null,white,1.6);
   if(quality||!(j%2))jewel(x,y+p*p*25,6,color,white)
  }
 }
 function icicle(scale,opacity=1){
  move(0,0,0,scale);c.globalAlpha*=opacity;
  icon('M-24 6L-31 -34L-11 -69L12 -64L29 -35L22 4L0 13Z','#58b0f35e','#c3fcff',2.6);
  icon('M-31 -34L-11 -69L-3 -44L-11 3L-24 6Z M12 -64L29 -35L18 -8L5 -40Z','#9cf8ff73');
  icon('M-11 -69L-3 -44L-31 -34M-3 -44L29 -35L12 -64M-11 3L-3 -44',null,'#f5ffffa9',1.5);
  icon('M-24 6L-39 -21L-21 -8L-16 -2L-7 -20L1 2L13 -10L31 -1L20 9L0 13Z','#75d7f9ae',ice,1.6);
  c.restore()
 }
 function polaris(e,p,t){
  if(e.k==='seal'){
   const z=e.r*(.67+.33*ease(p*4));
   for(let i=0;i<6;i++){
    move(0,0,i*tau/6);
    poly([0,0,z*.6,-6,z,0,z*.6,6],'#5ecaff8f',ice,1.4);
    poly([z*.81,-22,z*.65,0,z*.81,22],null,white,3);
    if(quality)poly([z,0,z*.75,z*.43,z*.5,z*.866],null,'#84f7facf',2);
    c.restore()
   }
   for(let i=0;i<min(e.frozen.length,4+3*quality);i++){
    const q=e.frozen[i];
    move(q.x-e.x,q.y-e.y);icicle((q.elite?1.18:.95)*(.48+.52*ease(p*3)),q.hp>0?1:1-p);c.restore()
   }
  }else if(e.k==='spear'){
   const lag=e.delay-t;
   if(lag>.14)return;
   const y=-e.r*(sat(lag/.14)**1.45);
   move(0,0,(e.i-1)*.66);
   if(quality){
    c.beginPath();c.moveTo(0,y-134);
    for(let j=1;j<9;j++)c.lineTo(sin(8*j+t*41)*15,y-134+j*15);
    paint(null,'#5997ff',8);paint(null,'#fffdc7',3)
   }
   c.translate(0,y);
   poly([-4,-54,0,-175,4,-54],white,'#7db5fb');
   icon('M0 4L-14 -35L-9 -48L-24 -60L-5 -57L0 -82L5 -57L24 -60L9 -48L14 -35Z','#4ca6fc',white,2.5);
   icon('M0 1L-8 -37L0 -55L8 -37Z','#fff4bc');jewel(0,-52,8,white,'#ffc03e');
   c.restore()
  }else{
   if(e.i===2){glow(0,-11,83,'#d0ffff');flecks(130,10,p,'#66c2ff',.41)}
   else flecks(e.r,4,p,'#83e6ff',e.i*1.6)
  }
 }
 function kite(e,p,t){
  // The same 1.17 rad / .36 s as each successive firing socket.
  const a=e.dir+t*1.17/.36,tilt=sin(t*17+e.i*6.12);
  const x=cos(a)*e.r,y=sin(a)*e.r;
  if(quality){
   c.beginPath();c.arc(0,0,e.r,a-.83,a);paint(null,'#80f2e695',4)
  }
  move(x,y,a+pi/2);
  glow(0,0,43,'#80f2e6');
  icon('M-8 0L-38 -13L-28 0L-38 13Z','#9ff1ff',white);
  for(const s of [-1,1]){
   move(0,0,0,1,s*(.79+(quality?.24*tilt:0)));
   icon('M13 0 C10 -17 -1 -20 -13 -50Q-23 -39 -17 -28L-24 -34Q-26 -21 -17 -18L-26 -21Q-21 -9 -12 -8L-20 -10L-11 0Z',tint(4,0,-16,-46,'#a8ebe6',white,'#ede8be'),'#2a778e',2);
   icon('M4 -11L-13 -39L-8 -15L-13 -17L-8 -8Z','#9dcfe9');
   line(-9,-35,-5,-27,'#fffbe8',3);c.restore()
  }
  icon('M-20 0Q-3 -11 12 -7Q24 -8 25 0Q22 9 12 7Q-3 11 -20 0Z',white,'#306095',1.8);
  icon('M20 -3L30 0L23 5Z',gold,ink,1.2);
  dot(16,-3,2.5,ink);dot(16,3,2.5,ink);jewel(-4,0,6,'#63dfcb','#268f97');
  c.restore()
 }
 function hourglass(e,p){
  if(e.k==='echo'){
   const l=ray(e);line(0,0,l,0,'#cc69ff94',9);
   line(0,0,l,0,white,2);jewel(l*ease(p*1.7),0,17,white,'#d997ff');return
  }
  const sand=e.k==='sand';
  const r=e.r*(sand?1:ease(p*1.33));
  for(let i=0;i<12;i++){
   move(0,0,i*tau/12);line(r-8,0,r+1,0,i%3?ice:gold,i%3?2:4);
   c.beginPath();c.arc(0,0,r,.05,.47);paint(null,'#dfb7ffb8',sand?2.5:5);
   if(!sand&&quality){c.beginPath();c.arc(0,0,r*.72,.05,.47);paint(null,'#ffe0ffc7',2)}
   c.restore()
  }
  // Turn the emptied vessel over as the recorded hit echoes back.
  move(0,-27,sand||!quality?0:ease(p*1.56)*pi,sand?1:1+p*.4);
  const rim=tint(-37,0,37,0,'#ffae4c',white,'#ffa545');
  glow(0,0,68,'#af4fff');
  icon('M-32 -50Q-32 -14 -4 0Q-32 14 -32 50H32Q32 14 4 0Q32 -14 32 -50Z','#5d2e957e','#fae3ff',3);
  for(const s of [-1,1]){
   const v=sand?(s===-1?1-p:p):s===-1?0:1;
   move(0,0,0,1,s);
   line(-35,52,35,52,'#74356b',11);line(-35,52,35,52,rim,7);
   icon('M-26 47Q-25 13 0 5Q25 13 26 47Z',null,'#edb8ff',1.7);
   c.beginPath();c.moveTo(-26,47);c.quadraticCurveTo(-25,13,0,5);c.quadraticCurveTo(25,13,26,47);c.closePath();c.clip();
   const y=49-sqrt(v)*41;
   poly([-30,52,-30,y+4,0,y-2,30,y+4,30,52],s<0?'#ffd966':'#ffb75a');
   c.restore()
  }
  if(sand){
   line(0,-20,0,46,white,1.5);
   for(let i=0;i<3;i++)dot(0,((i+8*p)%3)*13,2,gold)
  }
  jewel(0,0,9,white,'#d477fc');c.restore()
 }
 function well(e,p){
  if(e.k==='impact'){
   for(let j=0;j<10;j++){
    move(0,0,j*tau/10);
    const x=e.r*ease(p*1.5),y=x*.5;
    poly([0,0,y,-12,x,0,y,12],j%2?'#affffcba':'#7396ffda',ice);
    line(y,6,x,0,white,2);c.restore()
   }
   return
  }
  const r=e.r*(1-.68*p*p);
  move(0,0,quality?p*1.6:.4,r/180);
  for(let i=0;i<3;i++){
   c.rotate(tau/3);
   icon('M-158 -87C-95 -193 90 -157 130 -36Q144 22 89 53Q124 -12 67 -19Q110 -18 98 -52Q69 -114 -13 -113Q-109 -109 -158 -87Z',tint(-140,-100,100,0,'#5363f841','#264cc49e','#93f9ffdb'),'#7bedff',3);
   if(quality)icon('M-120 -100Q21 -170 101 -66Q125 -31 114 -10M-84 -92Q2 -129 55 -92',null,'#dbfdffbe',2);
   jewel(112,6,8)
  }
  dot(0,0,50,'#3215608f','#8cc3ff',4);dot(0,0,27,'#1c164ba1',ice,2);
  c.restore()
 }
 function lotus(e,p){
  if(e.k==='nectar'){
   const l=ray(e);
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l/2,-55,l,0);paint(null,'#7cffc494',4);
   jewel(l*p,-110*p*(1-p),12,'#66ffbf',white);return
  }
  const blooming=e.k==='bloom',h=65*(blooming?1:ease(p)),tilt=(e.i-1)*.25;
  move(0,0,tilt);
  for(const s of [-1,1]){
   move(0,0,0,s*h/65,h/65);
   icon('M0 6Q-33 7 -45 -25Q-15 -23 0 6Z','#46b779','#dbffc0',2);
   line(-1,3,-34,-19,'#bfffaa',2);c.restore()
  }
  c.beginPath();c.moveTo(0,9);c.quadraticCurveTo(-7,-h*.57,0,-h);paint(null,'#306460',7);paint(null,'#b2f688',3);
  c.translate(0,-h);
  if(!blooming){
   const z=.5+.72*p;c.scale(z,z);
   icon('M0 9C-16 5 -17 -13 2 -29Q0 -21 10 -17C23 -1 12 9 0 9Z','#ee527f','#fff2dd',2);
   icon('M-16 -9Q-4 -3 0 8Q6 -6 16 -5L4 12L-6 12Z','#7fc654','#447e51');
   line(-7,-6,-3,-15,white,2)
  }else{
   const open=.24+.85*ease(p*2.4);
   c.scale(open,open);
   glow(0,0,71,'#ff699d');
   const petals=quality?8:6;
   const fill=tint(0,-52,0,0,'#ffa8c1','#f83179','#951458');
   for(let i=0;i<petals;i++){
    move(0,0,i*tau/petals+(quality?.27*p:0));
    icon('M0 0Q-22 -23 -8 -41Q6 -59 17 -43Q3 -48 8 -31Q16 -15 0 0Z',fill,'#ffe2e9',1.8);
    if(quality)icon('M1 -8Q-8 -34 5 -44',null,'#ffa9c8',2);
    c.restore()
   }
   for(let i=0;i<petals;i++){
    move(0,0,i*tau/petals);
    c.beginPath();c.moveTo(0,1);c.quadraticCurveTo(10,-37,36,-39);paint(null,gold,1.75);dot(36,-39,3.2,gold,white,1);c.restore()
   }
   dot(0,0,10,'#ffa53a',gold);jewel(0,0,11)
  }
  c.restore();
  if(blooming)for(let j=0;j<6;j++){
   const a=j*tau/6+.3*p;
   move(cos(a)*e.r*ease(p*1.61),sin(a)*e.r*ease(p*1.61),a+.54);
   icon('M0 0Q-20 11 -24 -3Q-13 -12 0 0Z','#f36b9a','#ffe7da',1.4);
   c.restore()
  }
 }
 function aegis(e,p){
  if(e.k==='block'){
   const l=ray(e);
   flecks(36,4,p,'#62fcf8');line(0,0,l,0,'#e6ffaf99',4);
   jewel(l*ease(p),0,14,gold,white);return
  }
  if(e.k==='shield'){
   const n=e.screenState.blocked,r=e.r;
   move(0,0,-pi/2+(quality?.7*p:0));
   for(let j=0;j<5;j++){
    c.rotate(tau/5);
    const a=tau/5,x=r*cos(a),y=r*sin(a);
    poly([r,0,x,y,x*.78,y*.78,r*.78,0],'#3bdff42d');
    line(r,0,x,y,'#4266bb91',9);line(r,0,x,y,ice,3);
    if(quality)line(r,0,r*cos(2*a),r*sin(2*a),'#afffff69',2);
    jewel(r,0,13,white,'#1295bc')
   }
   c.restore();
   // Four visible facets represent the actual number of absorbed bullets.
   for(let j=0;j<4;j++){
    const x=(j-1.5)*20;
    poly([x-8,32,x,20,x+8,32,x,44],j<n?gold:'#225990a8',j<n?white:ice,2.2);
    if(j<n)jewel(x,32,5)
   }
   return
  }
  const rebound=e.blocked!=null;
  const r=e.r*ease(p*1.29),n=rebound?e.blocked:0;
  for(let i=0;i<8;i++){
   move(0,0,tau*i/8);
   c.beginPath();c.arc(0,0,r,-.31,.31);paint(null,rebound?'#83fbffcf':'#cfffff94',rebound?4+n:2);
   if(rebound){
    const inner=r*(.69-.07*n);
    poly([inner,-4,r-12,-9,r+10,0,r-12,9,inner,4],i%2?ice:gold,white,1.8);
    if(n&&i%2===0)jewel(r,0,8+n*3,white,'#ffd356')
   }
   c.restore()
  }
 }
 function butterfly(e,p,t){
  if(e.k==='dream'&&e.host.hp<=0)return;
  const awake=e.k==='wake',bonus=awake?e.bonus:min(84,(e.hp-e.host.hp)*.42);
  if(e.partner?.hp>0){
   const x=e.partner.x-e.host.x,y=e.partner.y-e.host.y;
   for(const s of [-1,1]){
    c.beginPath();c.moveTo(0,-42);c.quadraticCurveTo(x/2,y/2-42+s*24,x,y-42);
    paint(null,'#d0aff1b7',3);jewel(x/2,y/2-42+s*12,5)
   }
  }
  if(awake)flecks(e.r+bonus*.46,6,p,'#fba3ff');
  const flap=awake?1:(quality?.65+.33*cos(t*26):.9),z=.78+bonus*.0025;
  move(0,-42-(awake?p*29:0),.13,z,z);
  glow(0,0,54,'#eab0ff');
  for(let s of [-1,1]){
   move(awake?s*ease(p)*40:0,0,0,s*flap,1);
   icon('M2 0Q35 -7 34 17Q27 32 19 26Q22 35 12 40Q17 31 9 26Q3 19 2 0Z','#ae69e4',ink,3);
   icon('M1 3Q9 -30 42 -40Q52 -36 44 -20Q47 -9 32 -2Q39 5 22 6Q12 7 1 3Z',tint(0,-42,0,5,'#fff4ca','#d095ff','#563cc6'),ink,3);
   icon('M6 1L41 -32M8 1L39 -13M5 3L21 20M0 -10Q8 -35 18 -25',null,'#5b418e',1.9);
   dot(22,15,8,ink,'#bdfbff',2);dot(22,15,4,gold);jewel(31,-23,7,white);
   if(quality)for(let j=0;j<3;j++)dot(39-j*4,-13+j*4,2,ice);
   c.restore()
  }
  icon('M0 19Q-7 1 0 -15Q7 1 0 19Z',ink,'#f4afff',1.5);
  dot(0,-12,5,ink);jewel(0,-10,3);c.restore()
 }
 function parade(e,p){
  const l=ray(e),a=atan2(e.to.y-e.y,e.to.x-e.x),n=quality?3:2;
  const col=['#76eaff','#ffa76e','#ca9dff'][e.i];
  move(0,0,0,l/377,1);
  icon('M0 -6L297 -27L377 0L297 27L0 6Z',tint(0,0,377,0,col+'00',col+'6e',col+'17'));
  for(const s of [-1,1])line(15,s*20,354,s*20,col+'bb',2);
  c.restore();
  for(let j=n-1;j>=0;j--){
   const x=l*sat(p*1.4-j*.14),y=quality?sin(13*p-j)*12:0;
   const z=j?.77:1;
   move(x,y,-a,z,z);
   icon('M-20 8Q-38 26 -16 30L-20 21Q-11 29 4 29Q24 27 21 10Z',col,ink);
   icon('M-20 -5L-23 -24L-8 -16Q0 -20 8 -16L23 -24L20 -5Q31 20 0 19Q-31 20 -20 -5Z',white,ink,2.5);
   icon('M-20 -13L-13 -7L-18 -6Z M20 -13L13 -7L18 -6Z M-18 4L-12 8L-19 10Z M18 4L12 8L19 10Z',col);
   icon('M-14 -4L-5 1Q-12 10 -14 -4Z M14 -4L5 1Q12 10 14 -4Z M-3 8L3 8L0 11Z',ink);
   if(e.i===1)icon('M-5 -15L0 -31L5 -15Z',gold,ink,1.5);
   else if(e.i===2)icon('M-8 -14Q-15 -33 7 -36L4 -27Q21 -17 8 -14Z',col,white,1.5);
   jewel(0,-8,6,col);c.restore()
  }
 }
 function shot(ctx,q,level=1){
  c=ctx;quality=level;
  move(q.x,q.y,q.theta);
  c.lineJoin='round';
  if(q.fusionShot==='shuttle'){
   poly([-56,0,-10,-8,21,0,-10,8],'#d977efac','#ffe7fa',1.8);
   jewel(0,0,10,white,'#ffe26b');
   if(quality)line(-49,0,-12,0,white,2)
  }else if(q.fusionShot==='quill'){
   icon('M20 0L-1 -9L3 -3L-18 -3L-30 -10L-27 -3L-36 0L-27 3L-30 10L-18 3L3 3L-1 9Z','#ffb522',white,1.8);
   line(-24,0,13,0,'#fff4bd',2.8)
  }else{
   icon('M18 0Q-5 -17 -25 -5L-13 -2L-31 2Q-6 14 18 0Z',white,'#32b5b7',2);
   line(9,0,-35,0,'#80efc8',2.7)
  }
  c.restore()
 }
 const painters={moon:saber,quill,forge,string:strings,pack:wolf,shuttle:gate,firework,polaris,kite,hourglass,well,lotus,aegis,butterfly,parade};
 function draw(ctx,g,level=1){
  c=ctx;quality=level;
  // Never let a cosmetic cue update the simulation or hide a warning.
  // Thin decorative detail in crowded waves without dropping attack stages.
  if(g.fx.length>100)quality=0;
  for(const e of g.fx){
   if(!e.fusionFX||e.t<=0)continue;
   const anchor=e.host||e,p=sat(1-e.t/e.d);
   move(anchor.x,anchor.y);
   c.lineJoin='round';c.lineCap='round';
   const linked=e.k==='flight'&&e.i<2||e.k==='sprout'||e.k==='sand'||e.k==='shield';
   c.globalAlpha*=(linked?1:sat(e.t/min(e.d*.48,.16)))*(level?.95:.84);
   painters[e.fusionFX](e,p,e.d-e.t);
   c.restore()
  }
 }
 return {draw,shot}
})();
