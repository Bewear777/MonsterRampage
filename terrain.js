// Traversable ground. Cache the detailed base once per patch. Ripples, arcs
// and flames are only drawn for patches intersecting the viewport.
class Terrain{
 constructor(map){
  this.map=map;this.patches=[];
  const samples=[
   [-263,91],[258,-91],[-653,-403],[728,319],[55,-521],[-71,542],
   [-1065,124],[1088,-184],[-945,609],[1044,546],[952,-633],[-1130,-551],
   [512,625],[-489,-640],[690,-242],[-641,208]
  ];
  samples.forEach(([x,y],i)=>{
   const water=(i+map)%2===1,r=98+(i*19+map*7)%29;
   this.patches.push({x:W/2+x*(map>1?-1:1),y:H/2+y*(map%2?-1:1)+sin(i*7+map)*49,
    r,water,seed:i*17+map,time:0,cd:0,tick:0})
  })
 }
 inside(z,a){
  const u=(a.x-z.x)/z.r,v=(a.y-z.y)/(z.r*.68);
  return u*u+v*v<=1
 }
 trigger(g,a,water){
  for(const z of this.patches){
   if(z.water!==water||z.cd>0||abs(z.x-a.x)>z.r||!this.inside(z,a))continue;
   z.time=water?2:3;z.cd=z.time+5;z.tick=0;
   g.pop(z,water?'水洼导电':'草丛燃烧',water?'#acffff':'#ffd170',20);
   return true
  }
  return false
 }
 update(g,dt){
  for(const z of this.patches){
   if(z.cd<=0)continue;
   z.cd=max(0,z.cd-dt);
   if(z.time<=0)continue;
   z.time=max(0,z.time-dt);z.tick-=dt;
   if(z.tick>0||z.time<1e-6)continue;
   z.tick+=.5;
   let prev=z,links=0;
   for(const e of g.en){
    if(e.hp<=0||abs(z.x-e.x)>z.r||!this.inside(z,e))continue;
    if(z.water){
     if(links++<4)g.fxAt(prev,'#7bfaff',2,.16,'bolt',e);
     if(!e.boss)e.slow=max(e.slow,.46);
     prev=e
    }
    g.hit(e,z.water?15:11)
   }
  }
 }
 texture(z){
  const water=z.water,img=document.createElement('canvas');
  img.width=324;img.height=230;
  const c=img.getContext('2d');c.translate(162,115);c.scale(1.34,1.34);
  const oval=(x,y,w,h,color,angle=0)=>{
   c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fillStyle=color;c.fill()
  };
  function contour(radius,color,line){
   c.beginPath();
   for(let i=0;i<=80;i++){
    const a=i/80*tau,r=radius*(1+.042*sin(a*5+z.seed)+.033*cos(a*8));
    c.lineTo(cos(a)*r,sin(a)*r*.68)
   }
   c.closePath();
   if(line){c.lineWidth=line;c.strokeStyle=color;c.stroke()}
   else{c.fillStyle=color;c.fill()}
  }
  const tone=water?['#328c92','#70d4df','#adfff8']:[
   ['#487925','#87b831','#d1ed70'],['#278574','#55b891','#c6f398'],
   ['#9a5526','#dd842e','#fee278'],['#514580','#8767bc','#f9b9ff']
  ][this.map];
  const grad=c.createLinearGradient(0,-68,0,68);
  grad.addColorStop(0,tone[0]+'dd');grad.addColorStop(1,tone[1]+'85');
  contour(100,grad);
  contour(100,water?'#17455384':tone[0]+'7a',4);
  contour(96,tone[2]+'78',2);
  for(let i=0;i<60;i++){
   const a=i*2.39+z.seed,d=31+(i*29%70),x=cos(a)*d,y=sin(a)*d*.68;
   if(water){
    if(i%4===0)oval(x,y,3+i%6,1,tone[2]+'a2');
    if(i%9===1){
     const u=cos(a)*95,v=sin(a)*65;
     oval(u,v+1,7,5,'#183b43a2');oval(u,v,6.6,4.2,'#83a699');
     oval(u-1,v-1.6,4,1.5,'#e1e7bf')
    }
   }else{
    oval(x,y+2,7,2,tone[0]+'66');
    for(let n=-1;n<=1;n++){
     const l=7+(i*7%8);
     c.beginPath();c.moveTo(x-3,y+1);c.quadraticCurveTo(x-2,y-l*.5,x+8*n,y-l+(n?3:0));c.lineTo(x+2,y+2);
     c.fillStyle=tone[n===0?2:i%2]+'ca';c.fill()
    }
    if(i%13===1){oval(x,y-8,3,2.4,'#fffae0');oval(x+3,y-9,2,2,'#ffe647')}
   }
  }
  if(water)for(let i=0;i<3;i++){
   const x=-55+13*i,y=21+5*(i%2);
   oval(x,y+1,10,6,'#236767');oval(x,y,10,5.6,'#88bd53');oval(x-3,y-2,5,1.5,'#d7f297')
  }
  return img
 }
 draw(c,g,left,top,w,h,zoom){
  const t=g.t;
  for(const z of this.patches){
   let {x,y,r,water}=z;
   if(x+r*1.3<left||x-r*1.3>left+w||y+r<top||y-r>top+h)continue;
   z.image??=this.texture(z);
   c.save();c.translate(x,y);
   if(z.cd>0&&!z.time)c.globalAlpha=.54;
   c.drawImage(z.image,-1.21*r,-.86*r,2.42*r,1.72*r);
   if(water){
    for(let i=0;i<3;i++){
     let f=(t*.43+i*.33)%1;
     c.beginPath();c.ellipse(20,-9,6+f*35,2+f*15,0,0,tau);
     c.strokeStyle='rgba(236,255,255,'+(.68*(1-f))+')';c.lineWidth=2;c.stroke()
    }
   }
   c.globalAlpha=1;
   if(z.time>0){
    c.beginPath();c.ellipse(0,0,r,r*.68,0,0,tau);
    c.fillStyle=water?'#49edff54':'#ffb53866';c.fill();
    c.strokeStyle=water?'#c5ffff':'#ffdf67';c.lineWidth=3;c.stroke();
    for(let i=0;i<12;i++){
     const a=i*tau/12+z.seed,d=.63+.28*sin(i*7.1+t*2);
     let x=cos(a)*r*d,y=sin(a)*r*.68*d,b=sin(i*9+t*14);
     if(water){
      c.strokeStyle='#edffff';c.lineWidth=2.6;c.beginPath();c.moveTo(x-12,y+5);
      c.lineTo(x-4,y-6*b);c.lineTo(x+4,y+4*b);c.lineTo(x+10,y-6);c.stroke()
     }else{
      c.beginPath();c.moveTo(x-7,y);c.quadraticCurveTo(x-9,y-12,x+3*b,y-21+b*6);
      c.quadraticCurveTo(x+16,y+7,x-7,y);c.fillStyle='#ff7522';c.fill();
      c.fillStyle='#ffe76b';c.beginPath();c.ellipse(x,y-5,3.8,7,b*.25,0,tau);c.fill()
     }
    }
   }
   const near=dist(g.p,z)<385;
   if(near||z.time>0){
    const text=z.time>0?(water?'导电 ':'燃烧 ')+Math.ceil(z.time)+'s':z.cd>0?'恢复 '+Math.ceil(z.cd)+'s':water?'水洼 · 引雷':'草丛 · 引燃';
    c.translate(0,r*.59);c.scale(max(.94,1/zoom),max(.94,1/zoom));
    c.font='bold 12px system-ui';c.textAlign='center';c.textBaseline='middle';
    let width=c.measureText(text).width+16;
    c.lineWidth=17;c.lineCap='round';c.strokeStyle='#192e29ad';c.beginPath();c.moveTo(-width/2+8,0);c.lineTo(width/2-8,0);c.stroke();
    c.fillStyle=water?'#c1ffff':'#fff6bb';c.fillText(text,0,0)
   }
   c.restore()
  }
 }
}
