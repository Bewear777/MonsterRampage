// Foreground combat cues. All world coordinates and countdowns come from
// live collisions. This pass never adds damage or advances a timer.
const Threats=(()=>{
 const telegraphs=[
  ['召群弹幕','重压'],['封印弹幕','咒弹'],['三连轰击','增援轰击'],['孵化冲击','孵化冲击'],
  ['追踪落雷','落雷弹幕'],['空心冰环','直线冲撞'],['交叉光束','十字弹幕'],['黑洞引力','空心星环']
 ];
 const setInk=['#ff924e','#72ecff','#e8a6ff'];
 function outline(c,color,width=2){
  c.strokeStyle='#53182cda';c.lineWidth=width+2.7;c.stroke();
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function arc(c,x,y,r,lo=0,hi=tau){
  c.beginPath();c.arc(x,y,r,lo,hi)
 }
 function diamond(c,x,y,r,fill){
  c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.87,y);c.lineTo(x,y+r);
  c.lineTo(x-r*.87,y);c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=1.5;
  c.strokeStyle='#422039';c.stroke()
 }
 function caption(c,text,x,y,scale,ink='#fff7c0'){
  c.save();c.translate(x,y);c.scale(scale,scale);
  c.font='900 14px system-ui,"Noto Sans CJK SC",sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;
  c.strokeStyle='#47172e';c.strokeText(text,0,0);c.fillStyle=ink;c.fillText(text,0,0);c.restore()
 }
 function chevron(c,x,y,dir,r,color){
  c.save();c.translate(x,y);c.rotate(dir);c.beginPath();
  c.moveTo(-r,-r);c.lineTo(0,0);c.lineTo(-r,r);outline(c,color,2.4);c.restore()
 }
 function zone(c,z,scale){
  const a=clamp(1-z.t/(z.max||1.12),0,1),urgent=z.t<.33,ink=urgent?'#fff4bd':'#ff5264';
  c.save();c.translate(z.x,z.y);
  // The filled areas remain on the ground. Repeat only a thin, high
  // contrast collision boundary above the models and friendly magic.
  if(z.end){
   c.rotate(z.phi);c.beginPath();
   for(const s of [-1,1]){
    c.moveTo(0,s*z.r);c.lineTo(z.len,s*z.r)
   }
   c.globalAlpha=urgent?.98:.78;
   outline(c,ink,2.1*scale);
   c.setLineDash([11,9]);c.beginPath();c.moveTo(0,0);c.lineTo(z.len,0);
   c.lineWidth=2.3*scale;c.strokeStyle='#ffe5a0';c.stroke()
  }else{
   arc(c,0,0,z.r);outline(c,ink,2.4*scale);
   if(z.inner){
    arc(c,0,0,z.inner);outline(c,'#98ffcc',2.6*scale);
    caption(c,'安全区',0,32,scale,'#bcffde')
   }
   // Angle and remaining negative space convey time without colour alone.
   arc(c,0,0,z.r-5*scale,-pi/2,tau*a-pi/2);c.lineWidth=3.2*scale;
   c.strokeStyle='#fff5b8';c.stroke();
   for(let i=0;i<4;i++){
    const dir=i*pi/2;
    chevron(c,cos(dir)*(z.r+1),sin(dir)*(z.r+1),pi+dir,6*scale,ink)
   }
   if(!z.inner)caption(c,urgent?'!!':'!',0,0,scale*1.45)
  }
  c.restore()
 }
 function volley(c,e,scale){
  const a=1-e.wind/.92;
  c.save();c.translate(e.x,e.y);c.rotate(e.aim);
  for(let dir of [-.28,0,.28]){
   c.save();c.rotate(dir);
   c.globalAlpha=.78;c.beginPath();c.moveTo(25,0);c.lineTo(238*2.1,0);
   c.setLineDash([11,10]);outline(c,'#ff535e',1.9*scale);c.setLineDash([]);
   c.globalAlpha=1;chevron(c,38+min(1,a)*154,0,0,8,e.wind<.31?'#fff4be':'#ff6f52');c.restore()
  }
  c.restore();arc(c,e.x,e.y-18,39,-pi/2,tau*a-pi/2);outline(c,'#ffd678',3.1);
  caption(c,'冲刺打断',e.x,e.y-76,scale)
 }
 function boss(c,g,e,scale){
  if(e.guard>0){
   c.save();c.translate(e.x,e.y-42);
   for(let i=0;i<6;i++){
    const a=i*tau/6;
    c.beginPath();c.arc(0,0,69,a+.045,a+tau/6-.045);outline(c,'#ffca4f',5);
    diamond(c,69*cos(a),69*sin(a),5,'#fff5b6')
   }
   c.restore();caption(c,'冲刺破甲',e.x,e.y+44,scale,'#ffeb76')
  }
  if(e.act>0&&e.act<.86){
   const y=e.y-126,progress=1-e.act/.86;
   const next=telegraphs[g.foe][e.step%2];
   c.save();c.translate(e.x,y);c.scale(scale,scale);
   c.beginPath();c.moveTo(-48,-11);c.lineTo(48,-11);c.lineTo(55,0);
   c.lineTo(48,11);c.lineTo(-48,11);c.lineTo(-55,0);c.closePath();
   c.fillStyle='#551c35e8';c.fill();c.strokeStyle='#ff9665';c.lineWidth=1.6;c.stroke();
   c.fillStyle='#ff6446';c.fillRect(-44,9,88*progress,3.5);
   caption(c,next,0,-1,1);
   c.restore()
  }
 }
 function burst(c,g,b,quality){
  const dt=(g.t-b.at)/.44;
  if(dt>=1)return;
  c.save();c.translate(b.x,b.y);c.globalAlpha=(1-dt)*.98;
  const n=b.boss?8:5;
  for(let i=0;i<n;i++){
   c.rotate(tau/n);const r=(b.boss?58:27)+(quality?74:14)*(1-(1-dt)**3);
   c.beginPath();c.moveTo(r-13,-7);c.lineTo(r+7,-14);c.lineTo(r+16,1);c.lineTo(r,8);c.closePath();
   c.fillStyle=b.boss?'#ffc236':'#42edce';c.fill();c.lineWidth=2;c.strokeStyle='#fff7db';c.stroke()
  }
  c.restore()
 }
 function draw(c,g,quality,zoom,visible){
  c.save();const scale=clamp(1/zoom,.78,1.49),p=g.p;
  for(const b of g.breaks)burst(c,g,b,quality);
  if(g.weapons?.length>=2){
   const set=Weapons.book[g.weapons[0].id].set;
   const active=Weapons.count(g,set)>=2?set:Weapons.book[g.weapons[1].id].set;
   if(Weapons.count(g,active)>=2){
    const n=g.weaponBeats[active],flash=quality&&g.t<g.primedUntil;
    for(let j=0;j<3;j++)diamond(c,p.x+12*(j-1)*scale,p.y+16*scale,(flash?7:5)*scale,j<n?setInk[active]:'#291936bb')
   }
  }
  for(const e of g.en){
   if(!visible(e,cueRange(e)))continue;
   if(e.boss)boss(c,g,e,scale);
   if(e.stun>0){
    for(let i=0;i<3;i++){let a=i*tau/3+(quality?8*g.t:0);diamond(c,e.x+22*cos(a),e.y-59+6*sin(a),6,'#ffed75')}
   }else if(e.wind>0)volley(c,e,scale);
   else if(e.prep>0){
    // A pounce travels at 554 units/s for .56s, starting at its
    // current position, including any knockback while winding up.
    const len=554*.56,cx=cos(e.dir),cy=sin(e.dir);
    c.beginPath();c.moveTo(e.x,e.y);c.lineTo(e.x+cx*len,e.y+cy*len);
    c.setLineDash([8,8]);c.globalAlpha=.75;outline(c,'#ff623f',2*scale);
    c.globalAlpha=1;c.setLineDash([]);
    chevron(c,e.x+cx*len,e.y+cy*len,e.dir,11,e.prep<.2?'#fff3a3':'#ff7351')
   }
  }
  for(const z of g.traps)if(z.end||visible(z,z.r+25))zone(c,z,scale);
  c.restore()
 }
 function cueRange(e){return e.wind>0?520:e.prep>0?332:148}
 return {draw}
})();
