const el=id=>document.getElementById(id);
const originalArt=(id,v=-1)=>'art/m'+id+(v>=0?'_'+v:'')+'.webp',sprites={};
const art=(id,v=-1)=>id>=27?newArt['m'+id+(v>=0?'_'+v:'')]:originalArt(id,v);
const sprite=(id,v=-1)=>{let k=id+'/'+v;if(!sprites[k]){let img=new Image;img.src=art(id,v);sprites[k]=img}return sprites[k]};
// Pre-scale ordinary enemy sprites for dense mobile crowds, with both facings.
const swarmSprites={};
// Keep the shadow and short status tints in the small sprite cache too.
// In a crowd one image replaces up to four extra per-monster vector passes.
// 9 ordinary types × 2 facings × 4 states × 2 blink phases, lazily allocated.
function crowdSprite(id,flip,a){
 const status=a.freeze>0?1:a.burn>0?2:a.slow>0?3:0,blink=a.blink>0;
 const key=id+100*(+flip+status*2+8*blink);
 if(swarmSprites[key])return swarmSprites[key];
 const source=sprite(id);
 if(!source.naturalWidth)return null;
 const c=document.createElement('canvas');c.width=72;c.height=94;
 const x=c.getContext('2d'),r=72/2.53,y=72*.937,foot=y+3-(id===5?.35*r:0);
 x.beginPath();x.ellipse(36,foot,r,.42*r,0,0,tau);x.fillStyle='#19271860';x.fill();
 if(flip){x.translate(72,0);x.scale(-1,1)}
 x.drawImage(source,0,0,72,72);
 const tint=(cy,radius,color,edge)=>{
  x.beginPath();x.arc(36,cy,radius,0,tau);
  if(color){x.fillStyle=color;x.fill()}
  if(edge){x.lineWidth=2.5;x.strokeStyle=edge;x.stroke()}
 };
 if(blink)tint(y-r*.68,r*.66,'#fffada55');
 if(status===1)tint(y-r*.82,r,'#a4edff40','#d7ffff');
 if(status===2)tint(y-r*1.6,6,'#ffb32a');
 if(status===3)tint(foot-3,r,null,'#c6ffff');
 return swarmSprites[key]=c
}
const organArt=i=>'art/o'+i+'.webp';
const fields=['art/field.webp','art/ice.webp','art/maple.webp','art/astral.webp'].map(url=>{let m=new Image();m.src=url;return m});
const paint=(()=>{
const ground=el('ground'),top=el('effects'),canvas=el('models'),ctx=ground.getContext('2d',{alpha:false}),fx=top.getContext('2d');
const T=window.THREE,sy=.72,cy=Math.sqrt(1-sy*sy);
let w=0,h=0,zoom=1,dpr=1,left=0,up=0,gl,scene,cam,unit,glassUnit,geos=[],pools={},counts={},self=null,signature='',failed=false,fieldMap=null,resized=false;
let cachedBiome=-1,baseZoom=1,focusRun=null,focusWave=null,focusT=0,cx=0,cyTop=0;
let safeL=0,safeR=0,safeT=0,safeB=0;
let slow=0,light=false,heavyFrames=0,recoveryFrames=0,busy=false;
// Evaluate consecutive *presented* frames, outside simulation substeps.
// Ignore tab changes and occasional stalls. The fallback lasts until reload,
// so a busy wave cannot cause repeated swaps between two renderers.
function frameBudget(ms){
 if(document.hidden||ms<=0)return;
 // Decouple effects from renderer selection. Brief spikes do not trigger
 // a change, and only sustained recovery lifts the temporary budget.
 if(busy){
  recoveryFrames=ms<=34?recoveryFrames+1:0;
  if(recoveryFrames>=48){busy=false;heavyFrames=0}
 }else{
  heavyFrames=clamp(heavyFrames+(ms>=44?1:-2),0,14);
  if(heavyFrames===14){busy=true;recoveryFrames=0}
 }
 if(!gl||failed)return;
 slow=clamp(slow+(ms>210?6:ms>55?1:-2),0,18);
 if(slow<18)return;
 slow=0;
 if(!light&&ms<=210){light=true;resized=true;return}
 failed=true;canvas.style.visibility='hidden';
 scene.traverse(o=>o.geometry?.dispose());unit.dispose();glassUnit.dispose();
 gl.dispose();canvas.width=canvas.height=1;gl=null;
 scene=null;self=null;pools={};geos=[];unit=null;cam=null
}
let quality=1,reduced=false;
const prefersQuiet=matchMedia('(prefers-reduced-motion: reduce)');
function compile(g){
 let attrs={position:[],normal:[],color:[],trans:[]},idx=[],shift=0,pt=new T.Vector3,iv=new T.Matrix3;
 g.updateMatrixWorld(true);
 g.traverse(o=>{if(!o.isMesh)return;let geo=o.geometry,c=o.material.color,ps=geo.attributes.position,ns=geo.attributes.normal,n=ps.count,ix=geo.index?.array;iv.getNormalMatrix(o.matrixWorld);
 for(let i=0;i<n;i++){
 pt.fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld);attrs.position.push(pt.x,pt.y,pt.z);
 pt.fromBufferAttribute(ns,i).applyMatrix3(iv).normalize();attrs.normal.push(pt.x,pt.y,pt.z);attrs.color.push(c.r,c.g,c.b);attrs.trans.push(o.material.opacity??1)}
 for(let i=0;i<(ix?ix.length:n);i++)idx.push(shift+(ix?ix[i]:i));shift+=n});
 let geo=new T.BufferGeometry;for(let k in attrs)geo.setAttribute(k,new T.Float32BufferAttribute(attrs[k],k==="trans"?1:3));geo.setIndex(idx);geo.userData.glass=attrs.trans.some(v=>v<1);return geo
}
function rig(root){
 let out=new T.Group;root.updateMatrixWorld(true);
 let joints=[];root.traverse(o=>{if(o.isGroup&&(['wing','arm','leg','tail'].includes(o.name)||o.name.startsWith('organ:')||o.name.startsWith('weapon:')))joints.push(o)});
 for(let bone of joints){
 let part=new T.Mesh;let q=bone.quaternion.clone(),pos=bone.position.clone(),sc=bone.scale.clone();
 bone.removeFromParent();bone.position.set(0,0,0);bone.quaternion.identity();bone.scale.setScalar(1);
 part.geometry=compile(bone);part.material=part.geometry.userData.glass?glassUnit:unit;part.position.copy(pos);part.quaternion.copy(q);part.scale.copy(sc);part.name=bone.name;
 const weapon=bone.name.startsWith('weapon:');
 const slot=weapon||bone.name.startsWith('organ:')?Number(bone.name.split(':')[1])+(weapon?4:0):-1;
 part.userData={slot,weapon,base:pos,x:part.rotation.x,y:part.rotation.y,z:part.rotation.z,s:pos.x<0?-1:1};out.add(part)
 }
 const body=compile(root);out.add(new T.Mesh(body,body.userData.glass?glassUnit:unit));return out
}
function init(){
 if(gl||failed)return;
 try{
 let config={alpha:true,antialias:true,powerPreference:'high-performance',premultipliedAlpha:true};
 let c=canvas.getContext('webgl2',config)||canvas.getContext('webgl',config);
 if(!c||!T){failed=true;return}
 gl=new T.WebGLRenderer({canvas,context:c,...config});gl.setClearColor(0,0);
 unit=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,vertexShader:`
 varying vec3 base; varying vec3 n; varying float alpha;
 attribute float trans;
 void main(){alpha=trans;base=color;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec3 base; varying vec3 n; varying float alpha;
 void main(){
 vec3 N=normalize(n);float d=dot(N,normalize(vec3(-.5,.76,.44)));
 vec3 light=mix(vec3(.35,.235,.38),vec3(1.16,1.1,.99),smoothstep(-.55,.91,d));
 vec3 rgb=base*light;
 float gloss=pow(max(0.,dot(N,normalize(vec3(-.37,.52,.79)))),36.);
 float rim=pow(1.-clamp(N.z,0.,1.),2.)*max(0.,N.y*.85+.25);
 rgb+=vec3(.85,.63,.36)*rim+gloss*.215+vec3(.012,.006,.02);
 if(N.z<.06)rgb*=.68;gl_FragColor=vec4(rgb,alpha);
 #include <colorspace_fragment>
 }`});
 glassUnit=unit.clone();glassUnit.transparent=true;glassUnit.forceSinglePass=true;
 scene=new T.Scene;cam=new T.OrthographicCamera(-1,1,1,-1,.1,6000);
 canvas.addEventListener('webglcontextlost',()=>{failed=true;canvas.style.visibility='hidden'});
 resized=true
 }catch(err){failed=true;gl=null;canvas.style.visibility='hidden'}
}
// Borrow the battle renderer during the interlude. No second WebGL
// context, readback, or simulation step. Release only the compiled copy.
function closeup(g,host){
 if(!gl||failed)return null;
 const film=new T.Scene(),body=rig(Models.build(beastId(g.who),g.route,g.phase,g.org,false,g));
 const lens=new T.PerspectiveCamera(27,1.2,.1,45);
 film.add(body);
 body.rotation.x=.15;
 const bounds=new T.Box3().setFromObject(body),size=bounds.getSize(new T.Vector3());
 const centre=bounds.getCenter(new T.Vector3());
 const distance=max(3.01,size.y+.22,size.x/1.2+.28)/(.45)+.72;
 gl.setPixelRatio(1);gl.setSize(540,450,false);host.append(canvas);
 return {
  draw(u){
   if(failed)return false;
   const rise=1-Math.pow(1-min(1,u*2.4),3),yaw=.83*(1-rise)-.10+.18*sin(u*pi);
   const radius=distance*(1.19-.19*rise);
   lens.position.set(sin(yaw)*radius,centre.y+.09+.61*(1-rise),cos(yaw)*radius);
   lens.lookAt(0,centre.y,0);
   body.position.y=.054*sin(u*pi*3);
   for(const joint of body.children){
    const b=joint.userData;
    if(joint.name==='wing')joint.rotation.y=b.y+b.s*.26*sin(17*u);
    if(joint.name==='arm')joint.rotation.z=b.z+b.s*.26*sin(pi*u);
    if(joint.name==='tail')joint.rotation.y=b.y+.26*sin(8*u);
    if(b.slot>=0)joint.position.y=b.base.y+.10*sin(pi*u)*sin(10*u+b.slot)
   }
   gl.render(film,lens);return true
  },
  release(){
   body.traverse(o=>o.geometry?.dispose());
   ground.after(canvas);resized=true;
   if(!failed)gl.clear()
  }
 }
}
function change(){
 w=gameScreen.width;h=gameScreen.height;dpr=min(devicePixelRatio||1,1.85,Math.sqrt(2600000/(w*h)));
 const style=getComputedStyle(document.documentElement);
 [safeL,safeR,safeT,safeB]=['l','r','t','b'].map(edge=>parseFloat(style.getPropertyValue('--safe-'+edge))||0);
 for(let c of [ground,top]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 baseZoom=max(w/(W-80),h/(H-80),min(w/915,h/531));
 if(w<h)baseZoom=max(h/(H-80),w/640);
 focusRun=null;zoom=baseZoom;
 resized=true
}
function biome(k){if(cachedBiome===k&&fieldMap)return;
 let field=fields[k];if(!field.naturalWidth){fieldMap=null;return}fieldMap=document.createElement('canvas');fieldMap.width=field.naturalWidth;fieldMap.height=field.naturalHeight;
 let q=fieldMap.getContext('2d');q.filter=['brightness(.97) saturate(.94)','brightness(.87) saturate(.9)','brightness(.95)','brightness(1.06)'][k];q.drawImage(field,0,0);q.filter='none';
 q.fillStyle=['#1533080a','#07528938','#822d101a','#36265715'][k];q.fillRect(0,0,fieldMap.width,fieldMap.height);cachedBiome=k}
function start(){init();change();for(let i=0;i<30;i++)sprite(i)}
function circle(c,x,y,r,b,stroke='',line=2){
 if(r<=0)return;c.beginPath();c.arc(x,y,r,0,tau);if(b){c.fillStyle=b;c.fill()}if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}}
function bar(c,x,y,s,r,fg){c.fillStyle='#2d1f24';c.fillRect(x-s/2,y,s,6);c.fillStyle=fg;c.fillRect(x-s/2+1,y+1,(s-2)*clamp(r,0,1),4)}
function sh(c,x,y,r){
 c.beginPath();c.ellipse(x,y+3,r*1.08,r*.46,0,0,tau);c.fillStyle='#19271860';c.fill();
 c.beginPath();c.ellipse(x,y,r*.79,r*.336,0,0,tau);c.fillStyle='#251a1445';c.fill()
}
function label(c,s,x,y,color,size){c.font='900 '+size+'px system-ui,"Noto Sans CJK SC",sans-serif';c.fillStyle=color;c.strokeStyle='#38201bd4';c.lineWidth=3.4;c.textAlign='center';c.lineJoin='round';c.strokeText(s,x,y);c.fillText(s,x,y)}
function setCamera(g){
 if(!w||w!==gameScreen.width||h!==gameScreen.height)change();
 const p=g.p,b=g.boss,distBoss=b?dist(b,p):0;
 const snap=focusRun!==g||focusWave!==g.wave||focusT>g.t||reduced;
 const dt=clamp(g.t-focusT,0,.18),ease=snap?1:1-Math.exp(-dt*10.4);
 focusRun=g;focusWave=g.wave;focusT=g.t;
 // Give bosses a little extra space. Bound the pull so a dash cannot
 // carry the hero under the top HUD or touch controls at a corner.
 const targetZoom=max(w/(W-80),h/(H-80),baseZoom*(1-.12*clamp((distBoss-180)/310,0,1)));
 zoom+=(targetZoom-zoom)*(snap?1:1-Math.exp(-dt*4));
 const vx=w/zoom,vy=h/zoom,sh=reduced?0:
  min(6,g.shake)*[0,.26,.50][profile.shake]/zoom;
 const ahead=p.walk?min(54,vy*.088):0;
 let dx=b?clamp((b.x-p.x)*.39,-vx*.17,vx*.17):p.dx*ahead;
 let dy=b?clamp((b.y-p.y)*.33,-vy*.11,vy*.11):p.dy*ahead*.66;
 const sideL=min(vx*.29,max(122,(safeL+126)/zoom));
 const sideR=min(vx*.32,max(140,(safeR+151)/zoom));
 const head=min(vy*.46,max(132,(safeT+(b?87:61))/zoom+94));
 const foot=min(vy*.31,max(85,(safeB+94)/zoom));
 const tx=p.x+dx-vx*.5+(safeR-safeL)/zoom*.5;
 const ty=p.y+dy-vy*(b?.59:.56)+(safeB-safeT)/zoom*.5;
 cx=clamp(cx+(tx-cx)*ease,p.x-vx+sideR,p.x-sideL);
 cyTop=clamp(cyTop+(ty-cyTop)*ease,p.y-vy+foot,p.y-head);
 cx=clamp(cx,X-sideL,W-X-vx+sideR);
 cyTop=clamp(cyTop,Y-head,H-Y-vy+foot);
 const phase=(g.t-g.kickTime)*79;
 left=cx+sh*(cos(g.kickAngle)*cos(phase)-.32*sin(phase));
 up=cyTop+sh*(sin(g.kickAngle)*cos(phase)+.25*sin(phase));
 for(let c of [ctx,fx]){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.setTransform(dpr*zoom,0,0,dpr*zoom,-left*dpr*zoom,-up*dpr*zoom);c.lineCap='round';c.lineJoin='round'}
 if(gl&&!failed){
 if(resized){gl.setPixelRatio(light?1:min(1.58,dpr));gl.setSize(w,h,false);resized=false}
 cam.left=-vx/2;cam.right=vx/2;cam.bottom=-vy/2;cam.top=vy/2;cam.updateProjectionMatrix();cam.position.set(left+vx/2,sy*2400,(up+vy/2)/sy+cy*2400);
 cam.lookAt(left+vx/2,0,(up+vy/2)/sy);
 for(let k in pools)for(let it of pools[k])it.visible=false;counts={}
 }
}
function drawEntity(g,a,id,r,role=0){
 if(a.x<left-132||a.x>left+w/zoom+132||a.y<up-82||a.y>up+h/zoom+162)return;
 // A crowded compatibility-mode wave keeps every actual monster visible,
 // but avoids per-mob transform stacks, multiple shadows and redundant glows.
 if(g.en.length>=45&&role===0&&!a.boss&&!a.elite&&(!gl||failed)){
  const pic=crowdSprite(id,g.p.x<a.x-.1,a),s=r*2.53,y=a.y+((id===5)?r*.35:0)-abs(sin(g.t*8.46+a.uid))*2;
  if(pic)ctx.drawImage(pic,a.x-s/2,y-s*.937,s,s*94/72);
  if(a.hp<a.max&&a.blink>0)bar(fx,a.x,a.y-r*2.16,r*1.5,a.hp/a.max,'#ff7165');
  return
 }
 const held=g.t<a.poseUntil&&!reduced;
 let hero=role===1,ally=role===2,t=held?a.struckAt:g.t,p=g.p,j=hero?(p.walk?sin(t*16):sin(t*4.1)*.44):sin(t*8.46+(a.uid||a.a)),bob=hero?(p.walk?abs(j)*4:j*1.48):ally?4+j*2.7:abs(j)*2;
 // Fast contact, then a small opposite follow-through. Only move
 // the visual rig; even a heavy hit never steals player input.
 const phase=hero?clamp(1-g.swing/.24,0,1):0;
 const attack=!hero||g.swing<=0?0:held||g.holdUntil>t&&p.dash<=0&&!reduced?1:
  phase<.34?sin(phase/.34*pi/2):cos((phase-.34)/.66*pi*.61)*(1-(phase-.34)*.65);
 const flinch=(hero?sin(p.hit/.26*pi):held?1:a.blink>0?sin(a.blink/.106*pi):0)*(reduced?.33:1);
 const recoil=!reduced&&a.blink>0&&a.stagger?a.stagger*flinch:0;
 const rx=recoil?cos(a.strikeDir)*recoil:0,ry=recoil?sin(a.strikeDir)*recoil:0;
 const kick=attack*([0,5,6,10].includes(g.weaponKind)?1.24:-.85)*(reduced?.28:1);
 const push=hero&&!reduced&&p.hit>0?flinch*1.06:0;
 const lunge=(kick?cos(g.strike)*kick:0)+(push?cos(g.incoming)*push:0);
 const leap=hero&&!reduced?sin(g.cast/.56*pi)*10+(g.emerge>0?sin(g.emerge/1.28*pi)*11:0):0;
 const brace=!hero&&!ally&&!reduced?max(a.wind>0?1-a.wind/.92:0,a.prep>0?1-a.prep:0,a.boss?clamp(1-a.act/.86,0,1):0):0;
 bob+=leap+attack*(reduced?1:4)+flinch*3-(kick?sin(g.strike)*kick*5:0)-(push?sin(g.incoming)*push*6:0);
 sh(ctx,a.x,a.y,r*.92);
 // Paradise clones are real attacking allies, not just a burst effect.
 if(a.paradise){
  circle(ctx,a.x,a.y,r*1.15,'#58f3d54a','#63fff0',2.6);
  circle(fx,a.x,a.y-r*.48,r*.98,null,'#8effecaa',1.8);
  label(fx,'灵兽 '+Math.ceil(a.t)+'s',a.x,a.y-r*2.15-bob,'#a4fff2',15)
 }
 if(a.elite){circle(ctx,a.x,a.y,r,'#ffd74934','#ffbd2c',3);if(!(a.wind>0||a.stun>0))label(fx,['盾','疾','裂','噬'][a.mark],a.x,a.y-r*2.27,'#ffe664',14)}
 if(hero){
 let color=p.rage>0?'#ffbf2f':'#dcff9f';circle(ctx,p.x,p.y,r*.922,'#64ff9439',color,2.1);
 if(p.rage>0){for(let i=0;i<8;i++){let b=offset(p,t*3+i*pi/4,r*1.1);circle(ctx,b.x,b.y,6,'#ffd633aa','#fff480')}}
 if(p.shield>0)circle(fx,p.x,p.y-r*.94,r*1.18,'#8de6ff14','#b8f1ffbb',2.4);
 if(p.hit>0){fx.globalAlpha=p.hit*2;circle(fx,p.x,p.y-r*.7,r*1.15,'#ff453d54','#ffcbc0',5);fx.globalAlpha=1}
 fx.fillStyle='#fff5a2';fx.strokeStyle='#644215';fx.lineWidth=2;fx.beginPath();let y=p.y-r*2.66+sin(t*4)*2;fx.moveTo(p.x,y);fx.lineTo(p.x-8,y-10);fx.lineTo(p.x+8,y-10);fx.closePath();fx.fill();fx.stroke();
 }else if(!ally&&!a.boss&&(a.hp<a.max||a.elite))bar(fx,a.x,a.y-r*2.16,r*1.5,a.hp/a.max,a.elite?'#ffc547':'#ff7165');
 if(a.blink>0){fx.globalAlpha=a.blink*(reduced?1.8:3.7);circle(fx,a.x,a.y-r*.68,r*.84,'#fffada');fx.globalAlpha=1}
 if(a.burn>0)for(let j=0;j<3;j++)circle(fx,a.x-10+10*j,a.y-r*(1.4+(t*3+j*.246)%1),3+2*sin(t*16+j),'#ffb32a','#ff6f1a',1.8);
 if(a.freeze>0)circle(fx,a.x,a.y-r*.82,r*1.12,'#a4edff68','#d7ffff',3);
 if(a.slow>0)circle(ctx,a.x,a.y,r,'#5debff66','#c6ffff',2.1);
 if(a.boss&&a.guard>0)circle(fx,a.x,a.y-r*.89,r*1.22,'#ffb11a24','#ffe080',3.3);
 if(!gl||failed){
 let v=hero?g.route:-1,img=sprite(id,v),s=r*(hero?2.74:2.53),f=hero?p.dx:p.x-a.x;
 if(img.naturalWidth){ctx.save();ctx.translate(a.x+lunge*6+rx,a.y+ry-bob+(!hero&&a.id===5?r*.35:0));ctx.rotate(j*.044+flinch*.12+lunge*.12);ctx.scale((f<-.1?-1:1)*(1+brace*.11),1-flinch*.09-brace*.14);if(hero)Models.harness(ctx,g,r);ctx.drawImage(img,-s/2,-s*(a.boss?.838:.937),s,s);ctx.restore()}
 if(hero)Models.overlay(fx,g,r,bob,j,flinch,lunge,quality);
 return
 }
 let mesh;
 if(hero){
 let sig=Models.signature(g);
 if(self===null||sig!==signature){
 if(self){scene.remove(self);self.traverse(o=>o.geometry?.dispose())}
 self=rig(Models.build(id,g.route,g.phase,g.org,false,g));signature=sig;scene.add(self)}
 mesh=self;for(let b of mesh.children){let b0=b.userData;if(b.name==='wing')b.rotation.y=b0.y+b0.s*sin(t*7.7)*.38;
 if(b0.weapon&&typeof WeaponFX!=='undefined')WeaponFX.pose(b,b0,g,quality);
 else if(b0.slot>=0){
  let age=t-(g.pulses[b0.slot]??-1),kick=age<.24?sin(pi*age/.24):0;
  const id=b0.weapon?g.weapons[b0.slot-4].id:g.org[b0.slot].id;
  const close=b0.weapon?Weapons.melee(id):id===5||id===6||id===10;
  b.rotation.x=b0.x+kick*(close?-.64:.32);
  b.rotation.z=b0.z+kick*b0.s*(close?.45:-.13);
  b.position.z=b0.base.z+kick*(close?.24:-.12);
  b.position.y=b0.base.y+kick*.12
 }
 if(b.name==='leg')b.rotation.x=b0.x+j*b0.s*.586;
 if(b.name==='arm'){
  b.rotation.x=b0.x-j*b0.s*.56-attack*(reduced?.33:1.08)+flinch*.49;
  b.rotation.z=b0.z+b0.s*(flinch*.48-attack*.14)
 }
 if(b.name==='tail')b.rotation.y=b0.y+sin(t*6)*.24}
 }else{
 let pool=pools[id]??=[];let index=counts[id]||0;counts[id]=index+1;
 if(!pool[index]){let geo=geos[id]??=compile(Models.build(id));mesh=new T.Mesh(geo,geo.userData.glass?glassUnit:unit);pool.push(mesh);scene.add(mesh)}
 mesh=pool[index];mesh.visible=true}
 let flip=hero?p.dx:p.x-a.x,look=hero?clamp(flip*.36,-.28,.28):clamp(flip*.01,-1.13,1.13);
 let scale=r*(hero?.834:ally?.752:.95);
 mesh.position.set(a.x+lunge*6+rx,bob,(a.y+ry)/sy);
 mesh.scale.set(scale*(1+flinch*.09+brace*.1),scale*(1+.04*j-flinch*.14+attack*.05-brace*.14),scale);
 mesh.rotation.set((hero?(p.dash>0?-.28:-.48):-.17)+kick*.13-flinch*.13,look,(hero&&p.walk?-.09*p.dx:-j*.056)-lunge*.13+flinch*.13,'YXZ')
}
function shot(q,c){
 if(q.armId!=null&&typeof WeaponFX!=='undefined'&&WeaponFX.shot(c,q,quality))return;
 if(q.heroFX&&typeof HeroFX!=='undefined'&&HeroFX.shot(c,q,quality))return;
 if(q.fusionShot&&typeof FusionFX!=='undefined')return FusionFX.shot(c,q,quality);
 let x=q.x,y=q.y,b=q.bad,r=q.r,k=b?'#ff394b':q.skillTint||inkFx[q.k]||'#fff';
 c.save();c.translate(x,y);c.rotate(q.theta);
 if(q.volley){
  c.beginPath();c.moveTo(12,0);c.lineTo(-7,-9);c.lineTo(-15,0);c.lineTo(-7,9);c.closePath();
  c.fillStyle='#ff333c';c.fill();c.strokeStyle='#711633';c.lineWidth=3;c.stroke();
  c.beginPath();c.moveTo(-7,-4);c.lineTo(4,0);c.lineTo(-7,4);
  c.strokeStyle='#fff7bc';c.lineWidth=2.7;c.stroke();c.restore();return
 }
 if(!b&&(q.leaf||q.sting||q.blade)){
  c.fillStyle=q.sting?'#ffad1f':q.blade?'#4bd4f6':q.moon?'#dbaaff':'#95ed50';
  c.strokeStyle='#ffffcf';c.lineWidth=1.7;c.beginPath();
  if(q.sting){c.moveTo(14,0);c.lineTo(-8,-5);c.lineTo(-5,0);c.lineTo(-8,5)}
  else if(q.blade){c.moveTo(-5,-21);c.quadraticCurveTo(24,0,-5,21);c.quadraticCurveTo(6,0,-5,-21)}
  else{c.moveTo(13,0);c.quadraticCurveTo(-3,-14,-12,0);c.quadraticCurveTo(1,14,13,0)}
  c.closePath();c.fill();c.stroke();c.restore();return
 }
 if(!b&&(q.k===0||q.k===8)){
 let glow=c.createRadialGradient(0,0,r*.3,0,0,r*2.7);glow.addColorStop(0,q.k===0?'#ffff9a88':'#eeffffcc');glow.addColorStop(.4,k+'67');glow.addColorStop(1,k+'00');circle(c,0,0,r*2.7,glow);
 for(let j=1;j<=3;j++)circle(c,-r*(j+.78),sin(q.t*32+j*2)*r*.69,r*(.58-j*.11),k+'cb')
 }
 c.fillStyle=k+'ad';c.beginPath();c.moveTo(-r*(b?2.63:4.7),0);c.lineTo(0,-r*.95);c.lineTo(r,0);c.lineTo(0,r*.95);c.fill();
 circle(c,0,0,r+1,k,b?'#7d1422':'#fff3ba',b?2.6:1);circle(c,1,-1,r*.59,b?'#ffefa1':'#fffbea');c.restore()
}
function visible(a,r){return a.x+r>=left&&a.x-r<=left+w/zoom&&a.y+r>=up&&a.y-r<=up+h/zoom}
function landscape(g){
 const vx=w/zoom,vy=h/zoom;
 ctx.fillStyle=['#36582d','#245542','#5b3820','#192339'][g.bossId];ctx.fillRect(left,up,vx,vy);
 if(fieldMap){
  // Mirror only the edge beneath the HUD and darken the non-playable rim.
  // All four source paintings, including their central landmarks, stay intact.
  for(let i of [0,-1,1])for(let j of [0,-1,1]){
   if(i<0&&left>=0||i>0&&left+vx<=W||j<0&&up>=0||j>0&&up+vy<=H)continue;
   ctx.save();ctx.translate(i>0?2*W:0,j>0?2*H:0);ctx.scale(i?-1:1,j?-1:1);
   ctx.drawImage(fieldMap,0,0,W,H);
   if(i||j){ctx.fillStyle='#161e30a6';ctx.fillRect(0,0,W,H)}
   ctx.restore()
  }
 }
 if(left<X||up<Y||left+vx>W-X||up+vy>H-Y){
  ctx.save();ctx.strokeStyle='#fff4b09c';ctx.setLineDash([15,10]);ctx.lineWidth=2;
  ctx.strokeRect(X-16,Y-14,W-2*X+32,H-2*Y+28);ctx.restore()
 }
}
// A short cast signature on the ground, with the centre kept clear of
// opaque particles. The existing attack hitboxes and timings are unchanged.
function characterFx(g){
 const p=g.p;
 if(g.evading>0){
  let q=1-g.evading/.42;
  fx.save();fx.globalAlpha=1-q;fx.translate(p.x,p.y-20);
  for(let i=0;i<3;i++){
   fx.rotate(tau/3);fx.beginPath();fx.arc(0,0,43+48*q,q,q+1.32);
   fx.strokeStyle='#d1ffff';fx.lineWidth=5-3*q;fx.stroke()
  }
  fx.restore()
 }
 if(g.cast>0){
  const u=1-g.cast/.56,k=g.who,r=49+u*(k===4?36:83);
  const color=['#ff9231','#fb7ede','#55ffeb','#cdacff','#74ffbd','#c4f5ff','#ffe84d','#9fff70','#76ebff','#ffc6ff','#ffce42','#ffb0cf','#98ff7b'][k];
  ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=sin(u*pi)*.94;ctx.scale(1,.73);
  ctx.rotate(u*(k===4?-2:.82));ctx.lineWidth=3;ctx.strokeStyle=color;ctx.fillStyle=color;
  const n=[8,5,4,3,5,6,7,8,4,7,6,8,7][k];
  for(let i=0;i<n;i++){
   ctx.rotate(tau/n);
   ctx.beginPath();
   if(k===0||k===5){
    ctx.moveTo(r-21,0);ctx.lineTo(r,-6);ctx.lineTo(r+21,0);ctx.lineTo(r,6);ctx.closePath();ctx.fill();
    if(k===5){ctx.moveTo(r-4,0);ctx.lineTo(r+7,12);ctx.moveTo(r-4,0);ctx.lineTo(r+7,-12);ctx.stroke()}
   }else if(k===1||k===7){
    ctx.ellipse(r,0,21,k===1?11:6,k===1?0:.62,0,tau);ctx.fill();
    ctx.strokeStyle='#ffffcf';ctx.lineWidth=1.8;ctx.stroke()
   }else if(k===2){
    ctx.moveTo(r-19,-16);ctx.lineTo(r,-16);ctx.lineTo(r,16);ctx.lineTo(r-19,16);ctx.stroke();
    circle(ctx,r,0,6,'#fffada')
   }else if(k===6){
    ctx.moveTo(r-26,5);ctx.lineTo(r,-7);ctx.lineTo(r,3);ctx.lineTo(r+24,-6);ctx.stroke()
   }else if(k===10){
    for(let j=0;j<6;j++)ctx.lineTo(r+cos(j*pi/3)*15,sin(j*pi/3)*15);
    ctx.closePath();ctx.stroke();circle(ctx,r,0,5,'#fff3ab')
   }else if(k===11){
    circle(ctx,r,0,8+u*8,'#ffb7ea50','#b5ffff',3);circle(ctx,r-5,-5,3,'white')
   }else if(k===12){
    ctx.ellipse(r,0,23,8,.55,0,tau);ctx.fill();circle(ctx,r-8,-4,4,'#ffeb86')
   }else if(k===9){
    for(let j=0;j<8;j++){let a=j*pi/4,b=j%2?4:15;ctx.lineTo(r+cos(a)*b,sin(a)*b)}
    ctx.fill()
   }else{
    ctx.arc(k===4?22:0,0,r,0,tau/n*.78);ctx.lineWidth=k===8?7:4;ctx.stroke();
    circle(ctx,r,0,k===3?10:5,color,'#fff')
   }
  }
  ctx.restore()
 }
 if(g.emerge>0){
  let f=1-g.emerge/1.28,r=50+f*70;
  fx.save();fx.globalAlpha=min(1,sin(f*pi)*1.8);fx.translate(p.x,p.y);
  for(let i=0;i<12;i++){
   let a=i*tau/12+f*1.7,x=cos(a)*r,y=sin(a)*r*.57-32-f*18;
   fx.beginPath();fx.moveTo(x,y-8);fx.lineTo(x+3,y);fx.lineTo(x,y+8);fx.lineTo(x-3,y);fx.closePath();
   fx.fillStyle=i%2?'#ffda44':'#fff9c6';fx.fill()
  }
  label(fx,g.name+' · '+['','初生','蜕变','终极'][g.phase],0,48,'#ffef98',18);
  fx.restore()
 }
}

// Small screen-space accents stay centred on the contact point. One path
// batches all the shards for a hit. Enemy bullets and warnings stay visible.
function contactFx(g){
 const quiet=quality===0;
 for(const hit of g.impacts){
  if(!visible(hit,82))continue;
  const age=g.t-hit.at,life=clamp(age/hit.life,0,1);
  if(life>=1)continue;
  const freeze=quiet?0:hit.stop*.68;
  const progress=clamp((age-freeze)/(hit.life-freeze),0,1);
  const ease=1-(1-progress)*(1-progress);
  const size=(hit.big?1.25:1)*clamp(1/zoom,.83,1.32);
  fx.save();fx.translate(hit.x,hit.y);fx.rotate(hit.dir);fx.scale(size,size);
  const opacity=quiet?.43:1;
  if(!quiet&&hit.close&&life<.83){
   // The blade travels through the point of contact, never across the HUD.
   fx.globalAlpha=.86*(1-progress);fx.beginPath();
   fx.moveTo(-19,-23);fx.quadraticCurveTo(17,-6,15,28);
   fx.quadraticCurveTo(11,-4,-19,-23);fx.fillStyle=hit.color;fx.fill();
   fx.beginPath();fx.moveTo(-19,-23);fx.quadraticCurveTo(15,-6,15,28);
   fx.strokeStyle='#fffce4';fx.lineWidth=2;fx.stroke()
  }
  if(!quiet&&hit.hero){
   // A coloured crescent sits on the side the blow came from.
   fx.globalAlpha=.88*(1-progress);
   fx.beginPath();fx.arc(0,0,34+ease*16,pi-.95,pi+.95);
   fx.lineWidth=9*(1-progress)+1;fx.strokeStyle=hit.block?'#28c6e8':'#e53b28';fx.stroke();
   fx.lineWidth=2;fx.strokeStyle='#fff5cd';fx.stroke()
  }else if(!quiet&&hit.crit&&age<.16){
   fx.save();fx.scale(1,.54);fx.globalAlpha=1-progress;
   fx.beginPath();fx.moveTo(-35-ease*26,0);fx.lineTo(-5,-4);fx.lineTo(38+ease*24,0);fx.lineTo(-5,4);fx.closePath();
   fx.fillStyle='#fff3a4';fx.fill();fx.strokeStyle='#f48221';fx.lineWidth=1.4;fx.stroke();fx.restore()
  }
  if(hit.big){
   fx.globalAlpha=opacity*(1-ease)*.88;
   circle(fx,0,0,10+ease*25,null,hit.color,2.6*(1-progress)+.1)
  }
  if(!quiet){
   const count=hit.big?9:5,spread=hit.hero||hit.crit?tau:4.2;
   fx.globalAlpha=1-progress;fx.beginPath();
   for(let i=0;i<count;i++){
    const angle=spread*((i+.5)/count-.5)+.18*sin(hit.seed+i*4.7);
    const dx=cos(angle),dy=sin(angle),r=6+ease*(16+10*sin(i*8.1+hit.seed));
    const len=(hit.big?13:9)*(1-progress),width=(i%2?1.4:2.5)*(1-progress);
    fx.moveTo(dx*r-dy*width,dy*r+dx*width);
    fx.lineTo(dx*(r+len),dy*(r+len));
    fx.lineTo(dx*r+dy*width,dy*r-dx*width);
    fx.lineTo(dx*(r-3),dy*(r-3));fx.closePath()
   }
   fx.fillStyle=hit.color;fx.fill()
  }
  // Keep a white core on just the first few frames. Fire, ice and
  // lightning take their colours from the damage source, even on a kill.
  if(age<.115){
   fx.globalAlpha=opacity*min(1,(.115-age)*21);
   fx.rotate(hit.seed*.3);fx.beginPath();
   for(let k=0;k<8;k++){
    const a=k*pi/4,r=(k%2?3.4:k%4?9:13)*(1-progress*.75);
    fx.lineTo(r*cos(a),r*sin(a))
   }
   fx.closePath();fx.lineWidth=2.4;fx.strokeStyle=hit.color;fx.stroke();
   fx.fillStyle='#fffee7';fx.fill()
  }
  fx.restore()
 }
}

function meadowFx(g){
 const p=g.p,t=g.t,drop=g.waterDrop;
 if(drop&&visible(drop,42)){
  const y=drop.y-14+sin(5*t)*3;
  circle(ctx,drop.x,drop.y,30,'#8ce5ff40','#c4faff',1.6);
  circle(fx,drop.x,y,15,'#28a4cfda','#befdff',2.6);
  fx.fillStyle='#fffed0';fx.fillRect(drop.x-8,y-2,16,5);fx.fillRect(drop.x-2,y-8,5,16);
  circle(fx,drop.x-7,y-8,2.3,'#fff')
 }
 if(g.honeyGlow>t){
  fx.save();fx.globalAlpha=(g.honeyGlow-t)/.38;
  fx.beginPath();for(let j=0;j<6;j++)fx.lineTo(p.x+37*sin(j*pi/3),p.y-20+37*cos(j*pi/3));
  fx.closePath();fx.strokeStyle='#ffdc5d';fx.lineWidth=3;fx.stroke();fx.restore()
 }
 for(const z of g.sprouts){
  if(!visible(z,z.r+20))continue;
  const u=clamp((t-z.born)/(z.at-z.born),0,1),x=z.x,y=z.y;
  if(z.type==='lamp'||z.type==='tide'){
   circle(ctx,x,y,z.r*(1-.28*u),'#8cf4fe1c','#b6fcffac',2);
   circle(ctx,x,y-8,13,'#6ddff3','#fbffff',2);circle(ctx,x-3,y-12,5,'#eaffff')
  }else{
   const n=z.type==='bud'?5:z.type==='thorn'?3:12;
   for(let i=0;i<n;i++){
    const a=i*tau/n,r=z.r*(z.type==='bud'?.22:.76);
    ctx.beginPath();ctx.ellipse(x+r*cos(a),y+r*sin(a),6+u*8,4+u*2,a+.44,0,tau);
    ctx.fillStyle=z.type==='bud'?'#ffb2d4':'#a8ec82c2';ctx.fill();
    ctx.strokeStyle='#437656';ctx.lineWidth=1.3;ctx.stroke()
   }
   if(z.type==='bud')circle(ctx,x,y,7,'#ffe28b')
  }
 }
}
function render(g){
 reduced=prefersQuiet.matches||profile.calmFx;
 const dense=g.en.length>=45||g.shots.length>=100||g.fx.length>=65;
 quality=reduced||busy&&dense?0:min(profile.quality,light||g.en.length>=70||g.shots.length>=155?1:2);
 let p=g.p,t=g.t;setCamera(g);biome(g.bossId);
 landscape(g);
 g.terrain.draw(ctx,g,left,up,w/zoom,h/zoom,zoom);
 if(g.mod>=0){
 let tint=['#ff942c','#ffc41d','#26ffc7','#ff566c','#b973ff','#55edb7'][g.mod],u=min(w/zoom,h/zoom);
 let f=ctx.createRadialGradient(p.x,p.y,u*.16,p.x,p.y,u*.86);
 f.addColorStop(0,tint+'00');f.addColorStop(1,tint+'36');ctx.fillStyle=f;ctx.fillRect(left,up,w/zoom,h/zoom)
 }
 if(quality&&g.bossId>0)for(let i=0;i<(quality===1?48:108);i++){
 let u=g.bossId===1?(t*28+i*110.2)%H:g.bossId===2?(t*45+i*110.2)%H:(i*49.3)%H;
 let x=(65+527*i+22*sin(i+t*1.3)+(g.bossId===2?21*t:0))%W,n=1+.65*sin(i*3+t*2);
 if(g.bossId===2){ctx.save();ctx.translate(x,u);ctx.rotate(i+t*1.8);ctx.fillStyle='#c5372298';ctx.fillRect(-4,-2,8*n,4);ctx.restore()}
 else{circle(ctx,x,u,1.48*n,g.bossId===3?'#fedba5bb':'#ffffffa9');if(g.bossId===3&&n>1.45)circle(ctx,x,u,6,'#c9a2ff29')}
 }
 if(g.who>=10)meadowFx(g);
 g.field.draw(g,ctx,fx,left,up,w/zoom,h/zoom,zoom);
 if(g.lab){
  const z=g.lab,scale=clamp(1/zoom,.85,1.4);
  if(visible(z,20)){
   sh(ctx,z.x,z.y,35*scale);
   circle(ctx,z.x,z.y,51*scale,'#8553ba39','#dcafff',2.4);
   circle(ctx,z.x,z.y,38*scale,'#8052b866','#ffe6ab',3);
   ctx.save();ctx.translate(z.x,z.y-36*scale);ctx.scale(scale,scale);
   ctx.fillStyle='#37264c';ctx.strokeStyle='#e3bcff';ctx.lineWidth=3;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-26,-8,52,43,9);else ctx.rect(-26,-8,52,43);ctx.fill();ctx.stroke();
   circle(ctx,0,0,19,'#9b69e6','#ffe9b0',3);circle(ctx,0,0,10,'#eef5ff','#b98aff',2);
   for(let j=0;j<4;j++){let a=t*1.1+j*pi/2;circle(ctx,cos(a)*15,sin(a)*15,4,'#e1fff8')}
   ctx.restore();
   label(fx,'研究站 · 双技能融合',z.x,z.y-76*scale,'#f3d9ff',15*scale);
   if(dist(g.p,z)<77)label(fx,'停步进入',z.x,z.y+47*scale,'#fff0ab',14*scale)
  }else{
   const a=angle(g.p,z),x=clamp(g.p.x+cos(a)*min(w,h)/zoom*.37,left+95*scale,left+w/zoom-95*scale),y=clamp(g.p.y+sin(a)*min(w,h)/zoom*.33,up+88*scale,up+h/zoom-68*scale);
   circle(fx,x,y,22*scale,'#583978','#d9afff',2);
   label(fx,'◆ 研究站',x,y+5*scale,'#fce2ff',15*scale)
  }
 }
 if(g.cache){let c=g.cache,x=c.x,y=c.y-5*sin(t*4);sh(ctx,x,c.y+9,19);
 circle(ctx,x,c.y,40+sin(t*4)*5,'#ffff992a','#fff7a4',3);
 circle(ctx,x,y-5,18,'#ffb612','#7a4116',3.5);circle(ctx,x-5,y-11,7,'#fff18a');
 circle(ctx,x-7,y-15,4,'#fffdd3');ctx.fillStyle='#6dd138';ctx.beginPath();ctx.ellipse(x+7,y-25,11,5,-.55,0,tau);ctx.fill();ctx.strokeStyle='#3c671a';ctx.lineWidth=2;ctx.stroke();
 label(fx,'金果 '+Math.ceil(c.t)+'s',x,y-42,'#fff586',18);
 if(x<left+38||x>left+w/zoom-38||y<up+72||y>up+h/zoom-55){
 let pos=offset(p,angle(p,c),min(w/zoom,h/zoom)*.32),dx=clamp(pos.x,left+33,left+w/zoom-33),dy=clamp(pos.y,up+128,up+h/zoom-67);label(fx,'金果',dx,dy,'#fff08a',17);
 pos=offset({x:dx,y:dy},angle(p,c),29);circle(fx,pos.x,pos.y,7,'#fff58d','#b25714',2)}}
 if(g.overdrive>0){for(let j=0;j<6;j++){let f=offset(p,t*5+j*1.047,44);circle(fx,f.x,f.y-24,4,'#fffbc3','#ffb416')}}
 if(g.sink?.t>0){let z=g.sink;circle(ctx,z.x,z.y,154,'#3512567a','#a469ff',3);for(let j=0;j<24;j++){let b=offset(z,t*2+j*tau/12,32+((4*z.t+j*.211)%1)*230);circle(ctx,b.x,b.y,7,'#db9bff87','#fff3',2)}}
 if(typeof HeroFX!=='undefined')HeroFX.ground(ctx,g,quality);
 for(let z of g.circles){
 if(z.heroFX)continue;
 let c=inkFx[z.k],r=z.r;circle(ctx,z.x,z.y,r,c+'37',c+'a9',2.6);
 for(let j=0;j<7;j++){let b=offset(z,z.k===14?t*3+j*.9:-t*1.5+j*.9,r*.73);circle(ctx,b.x,b.y,4+2*sin(t*5+j),c+'88')}
 if(z.k===12)circle(ctx,z.x,z.y,14,'#5c3154','#ffa530',4)
 }
 for(let z of g.traps){
 let a=1-z.t/(z.max||1.12);
 if(z.end){
 ctx.save();ctx.translate(z.x,z.y);ctx.rotate(z.phi);ctx.fillStyle='#ba142562';ctx.fillRect(0,-z.r,z.len,2*z.r);ctx.fillStyle='#fc595496';ctx.fillRect(0,-z.r*a,z.len,2*z.r*a);ctx.strokeStyle='#ffed8c';ctx.lineWidth=2;ctx.strokeRect(0,-z.r,z.len,2*z.r);
 ctx.setLineDash([14,7]);ctx.strokeStyle='#a40e09';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(z.len,0);ctx.stroke();ctx.restore();continue
 }
 if(z.inner){let r=(z.inner+z.r)/2;circle(ctx,z.x,z.y,r,null,'#f1113a65',z.r-z.inner);circle(ctx,z.x,z.y,z.r,null,'#ff3326',4);circle(ctx,z.x,z.y,z.r-a*(z.r-z.inner),null,'#fff7bc',3);circle(ctx,z.x,z.y,z.inner,'#39b99f52','#a8ffac',4);
 continue}
 circle(ctx,z.x,z.y,z.r,'#fe362d46','#e33123',4);circle(ctx,z.x,z.y,z.r*a,'#fb504756','#ffc7a6',2)
 }
 for(let q of g.drops){if(!visible(q,14))continue;let r=q.amt>1?9:5;ctx.save();ctx.translate(q.x,q.y+sin(t*5+q.x)*2.2);ctx.rotate(pi/4);ctx.fillStyle='#168667';ctx.fillRect(-r-1,-r-1,2*r+2,2*r+2);ctx.fillStyle=q.amt>1?'#ffe445':'#71ffcb';ctx.fillRect(-r,-r,r*2,r*2);ctx.fillStyle='#efffff';ctx.fillRect(-r+1,-r+1,r*.9,r*.9);ctx.restore()}
 const heroR=(29+g.phase*2.28)*(g.has(34)?1.21:1)*(p.rage>0?1.19:1);
 let entities=g.en.map(a=>[a,a.id,a.boss?54:a.elite?26:19,0]);entities.push([p,beastId(g.who),heroR,1]);
 for(let a of g.allies)entities.push([a,a.id===23?23:beastId(a.id),a.paradise?24:a.k>=20?19+g.petLv*1.4:14,2]);entities.sort((a,b)=>a[0].y-b[0].y);
 for(let args of entities)drawEntity(g,...args);
 if(gl&&!failed)gl.render(scene,cam);
 if(typeof HeroFX!=='undefined')HeroFX.draw(fx,g,quality);
 if(typeof WeaponFX!=='undefined')WeaponFX.draw(fx,g,quality);
 for(let q of g.shots)if(!q.bad&&visible(q,56))shot(q,fx);
 characterFx(g);
 if(!g.skillSystem&&(g.evo(10)||g.has(9)))for(let k of [3,0]){let n=k===3?g.evo(10)?1+g.phase:0:g.has(9)?3:0;for(let i=0;i<n;i++){let b=offset(p,t*3.1+i*tau/n,k===3?99:129);circle(fx,b.x,b.y,12,inkFx[k],'#fff4c1',3);circle(fx,b.x,b.y,5,'#fff')}}
 for(let e of g.fx){
 if(e.armFX||e.fusionFX||e.heroFX)continue;
 if(e.k==='line'&&e.c==='#f64a3b')continue; // live pounce aim is in Threats
 if(!quality&&(e.k==='dust'||e.k==='trail'))continue;
 if(!e.to&&!visible(e,e.r+6))continue;
 let life=e.t/e.d,a=1-life,r=e.r*(1-life*life),x=e.x,y=e.y;fx.globalAlpha=min(1,life*1.82);
 if(e.k==='slash'){fx.beginPath();fx.moveTo(x,y);fx.lineTo(e.to.x,e.to.y);fx.lineWidth=e.r*2*life;fx.strokeStyle='#ea363788';fx.stroke();fx.lineWidth=9*life;fx.strokeStyle='#fff594';fx.stroke()}
 if(e.k==='wave'){circle(fx,x,y,(e.inner+e.r)/2,null,'#ff442c97',(e.r-e.inner)*life);circle(fx,x,y,e.r,null,'#fff5cb',4)}
 if(e.k==='ring'){circle(fx,x,y,r,e.c+(quality?'18':'0b'),e.c,2+5*life);circle(fx,x,y,r*.95,null,'#fffad4',1.73)}
 if(e.k==='dust'||e.k==='trail')for(let j=0;j<7;j++){let pt=offset(e,j*.898,r*(1+.28*cos(j*2.11)));circle(fx,pt.x,pt.y,life*(3+2*sin(j*4)),e.c)}
 if(e.k==='fan'){let b=angle(e,e.to);fx.save();fx.translate(x,y);fx.rotate(b);let grad=fx.createRadialGradient(0,0,1,0,0,e.r);grad.addColorStop(0,'#fffced');grad.addColorStop(.58,'#ffbb19c9');grad.addColorStop(1,'#ff451e26');fx.fillStyle=grad;fx.beginPath();fx.moveTo(0,0);fx.arc(0,0,e.r*min(1,a*3.6),-1.19,1.19);fx.fill();fx.restore();
 for(let i=-5;i<=5;i++){let b2=offset(e,b+.214*i,r*(.83+cos(i*13.97)*.15));circle(fx,b2.x,b2.y,8*life+2,'#ff8331aa','#fff4a74a',3)}}
 if(e.k==='bolt'||e.k==='line'){fx.beginPath();fx.moveTo(x,y);for(let i=1;i<=9;i++){let jitter=e.k==='line'||i===9||!quality?0:18;fx.lineTo(x+(e.to.x-x)*i/9+sin(i*17+e.x)*jitter,y+(e.to.y-y)*i/9+cos(i*13+e.y)*jitter)}fx.lineWidth=7;fx.strokeStyle=e.c;fx.stroke();fx.strokeStyle='white';fx.lineWidth=2;fx.stroke()}
 fx.globalAlpha=1}
 if(typeof FusionFX!=='undefined')FusionFX.draw(fx,g,quality);
 // Preserve the face under friendly magic. The impact and danger layers
 // below stay at full opacity. Never sample or copy a WebGL framebuffer.
 if(g.fx.length||g.shots.length||g.circles.length){
  const x=p.x,y=p.y-heroR*1.26;
  const fade=fx.createRadialGradient(x,y,heroR*.28,x,y,heroR*1.07);
  fade.addColorStop(0,'#000000cb');fade.addColorStop(1,'#00000000');
  fx.save();fx.globalCompositeOperation='destination-out';
  circle(fx,x,y,heroR*1.07,fade);fx.restore()
 }
 contactFx(g);
 let crowdLabels=0;
 const labels=[],reactions=[];
 for(let f of g.texts){if(!visible(f,100))continue;
 if(dense&&(f.s==='碎冰'||f.s==='爆燃')){
  if(reactions.some(l=>f.s===l.s&&abs(f.x-l.x)<68&&abs(f.y-l.y)<47))continue;
  reactions.push(f)
 }
 if(dense&&typeof f.s==='number'&&!f.critical&&crowdLabels++>=(quality?22:12))continue;
 fx.globalAlpha=min(1,f.t*3);const punch=f.critical&&!reduced?1+.23*max(0,(f.t-.54)/.17):1;
 const text=f.critical?'暴击 '+f.s:String(f.s),size=f.size*punch;
 const half=size*text.length*(typeof f.s==='number'&&!f.critical?.31:.51);
 let y=f.y;
 if(abs(f.x-p.x)<half+heroR*.83 && y>p.y-heroR*2.06 && y<p.y+size)
  y=p.y-heroR*2.06;
 // Two local nudges keep clustered numbers legible without sending them
 // to a different enemy. Related hits are combined by Run.pop.
 for(let j=0;j<2;j++){
  let prev=y;
  for(const l of labels)if(abs(f.x-l.x)<half+l.half && abs(y-l.y)<.88*max(l.size,size))
   y=min(y,l.y-l.size);
  if(prev===y||y<f.y-56)break
 }
 if(labels.length<28)labels.push({x:f.x,y,half,size});
 label(fx,text,f.x,y,f.c,size);fx.globalAlpha=1}
 if(p.rage>0){let aura=fx.createRadialGradient(p.x,p.y,110,p.x,p.y,max(w,h)/zoom*.65);aura.addColorStop(0,'#ff853000');aura.addColorStop(1,'#ff834538');fx.fillStyle=aura;fx.fillRect(left,up,w/zoom,h/zoom)}
 // Hostile projectiles and collision guides always win the last paint pass.
 if(typeof Threats!=='undefined')Threats.draw(fx,g,quality,zoom,visible);
 for(let q of g.shots)if(q.bad&&q.t>0&&visible(q,36))shot(q,fx);
 if(g.boss){let b=g.boss;if(b.x<left+20||b.x>left+w/zoom-20||b.y<up||b.y>up+h/zoom){let a=angle(p,b),r=min(w/zoom,h/zoom)*.38,x=clamp(p.x+cos(a)*r,left+19,left+w/zoom-19),y=clamp(p.y+sin(a)*r,up+72,up+h/zoom-40);circle(fx,x,y,18,'#602527','#ffce46',2);label(fx,'王',x,y+5,'#fff8cd',14)}}
}
return {render,start,change,closeup,frameBudget,quality:()=>quality,view:()=>({left,up,zoom,width:w/zoom,height:h/zoom}),mode:()=>failed?'兼容':'3D'}
})();
