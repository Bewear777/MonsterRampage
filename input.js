function setupHUD(){
 let g=game;html('hud','<div class="life"><div class="avatar">'+heroPic(g.who,g.route)+'<b>Lv.'+g.level+'</b></div><div class="meters"><div class="meter hp"><i id="hp"></i><span id="health"></span></div><div class="meter xp"><i id="xp"></i></div><div class="meter fury"><i id="fury"></i></div></div></div>'+
 '<div class="clock"><div>'+g.head+'</div><b id="timer">0:00</b></div><div class="tools">'+coin('<span id="coinsNow">'+g.gold+'</span>')+round('audio',profile.audio?'sound':'mute','声音')+round('pause','pause','暂停')+'</div>'+
 '<div class="gear">'+g.org.map(o=>'<span style="color:'+inkFx[o.id]+'">'+'<img src="'+organArt(o.id)+'" alt="'+parts[o.id][0]+'">'+'<small>'+'★'.repeat(o.star)+'</small></span>').join('')+'</div>'+
 (g.grade?'<div class="bossbar"><div class="meter"><i id="bossHp"></i><span id="bossName">'+bossNames[g.foe]+'</span></div></div>':'')+
 '<div class="helpbar">WASD 移动　空格 冲刺　E 技能　Esc 暂停</div>');
 html('controls',btn('dash',ico('dash')+'<b>冲刺</b><i id="dc"></i>','action')+btn('skill',ico(parts[beasts[g.who][9]][4])+'<b>专属技</b><i id="sc"></i>','action big'));
 hud()
}
function hud(){
 let g=game,p=g.p,pct=(i,r)=>{if(el(i))el(i).style.width=clamp(r*100,0,100)+'%'};
 pct('hp',p.hp/g.maxhp);pct('xp',g.rush?(g.round+1)/8:g.xp/g.need);pct('fury',p.rage>0?p.rage/(g.has(28)?9:5):p.fury/100);
 el('health').textContent=Math.ceil(p.hp)+' / '+g.maxhp+(p.shield>0?'  +'+Math.ceil(p.shield):'');
 if(el('coinsNow'))el('coinsNow').textContent=g.gold;
 el('timer').textContent=g.timer<0?'狂暴':time(Math.ceil(g.timer));
 if(g.boss){pct('bossHp',g.boss.hp/g.boss.max);el('bossName').textContent=bossNames[g.foe]+'  '+max(0,Math.ceil(g.boss.hp/g.boss.max*100))+'%'}
 for(let [k,d] of [['sc',p.scd],['dc',p.dcd]]){let o=el(k);o.hidden=d<=0;if(d>0)o.textContent=d.toFixed(1)}
}
let hudTime=0;
function moveVec(){
 let x=joy.x+Number(!!(sticky.KeyD||sticky.ArrowRight))-Number(!!(sticky.KeyA||sticky.ArrowLeft)),y=joy.y+Number(!!(sticky.KeyS||sticky.ArrowDown))-Number(!!(sticky.KeyW||sticky.ArrowUp));
 return {x,y}
}
function loop(t){
 let g=game;if(!g||g.view!=='play')return;
 paint.frameBudget(t-last);let delta=min(.18,(t-last)/1000);last=t;
 let v=moveVec();while(delta>.000001&&g.view==='play'){let dt=min(1/50,delta);g.update(dt,v);delta-=dt}
 if(g.view!=='play')return;paint.render(g);if(t-hudTime>52){hudTime=t;hud()}anim=requestAnimationFrame(loop)
}
function resetStick(){
 const node=el('stick'),id=joy.id,battle=el('battle');
 joy={x:0,y:0,id:null};
 if(id!==null&&battle.hasPointerCapture(id))battle.releasePointerCapture(id);
 node.removeAttribute('style');node.firstElementChild.style.transform=''
}
function resetInput(){sticky={};resetStick()}
function doJoy(e){
 let x=e.clientX-joy.ox,y=e.clientY-joy.oy,d=hyp(x,y),r=joy.range;
 // Ignore thumb jitter while standing on a map interaction.
 let f=d<r*.15?0:1/max(d,r);
 joy.x=x*f;joy.y=y*f;
 el('stick').firstElementChild.style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)'
}
function startJoystick(e){
 if(game?.view!=='play'||e.target.closest('button')||joy.id!==null||e.button!==0)return;
 if(e.pointerType==='touch'||e.pointerType==='pen'){
   document.body.classList.add('touch');
   if(e.clientX>innerWidth/2||e.clientY<el('hud').querySelector('.life').getBoundingClientRect().bottom)return
 }
 let node=el('stick');
 node.style.display='block';
 let r=node.offsetWidth*.5,bounds=getComputedStyle(node);
 let inset=side=>parseFloat(bounds.getPropertyValue('--safe-'+side))||0;
 // Clamp the drawn ring, but measure movement from the real touch point.
 joy.id=e.pointerId;joy.ox=e.clientX;joy.oy=e.clientY;joy.range=r*.72;
 node.style.left=clamp(e.clientX-r,inset('l')+6,innerWidth-inset('r')-2*r-6)+'px';
 node.style.top=clamp(e.clientY-r,inset('t')+6,innerHeight-inset('b')-2*r-6)+'px';
 el('battle').setPointerCapture(joy.id);doJoy(e)
}
function trigger(key){
 if(!game||game.view!=='play')return;let v=moveVec(),n=hyp(v.x,v.y);if(n>.1){game.p.dx=v.x/n;game.p.dy=v.y/n}
 if(key==='dash')game.dash();else if(key==='skill')game.skill()
}
function handle(cmd){
 let [a,b]=cmd.split(':'),i=Number(b),g=game;
 if(a==='squad'){if((profile.who<5)!==(i===0)){profile.who=profile.who%5+i;save();roster()}return}
 if(a==='mode'){profile.mode=i;save();roster();return}
 if(a==='beast'){profile.who=i;save();roster();return}
 if(a==='diff'){profile.diff=i;save();roster();return}
 if(a==='inspect'){peek();return}
 if(a==='outfit'&&g){inspectOutfit(g);return}
 if(a==='detail'){peek(i);return}
 if(a==='close'){if(g)display(g.view);else hideSheet();return}
 if(a==='settings'){settings();return}
 if(a==='trail'){profile.trail=i;save();settings();return}
 if(a==='full'){try{let prom=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();prom?.then(settings).catch(()=>note('当前浏览器不允许全屏'))}catch{note('当前浏览器不允许全屏')}return}
 if(a==='book'){guide(i||0);return}
 if(a==='audio'){profile.audio=!profile.audio;save();if(!profile.audio)music.pause();else awake();nav();if(activeModal==='settings')settings();else if(g?.view==='play')setupHUD();else if(g)display(g.view);return}
 if(a==='start'){
 if(currentSave()){confirmReplace(currentSave());return}
 start();return}
 if(a==='new'){start();return}
 if((a==='extend'||a==='extendOk')&&g?.view==='won'&&!g.rush&&!g.endless){
 if(profile.runLoop&&a==='extend'){confirmReplace(profile.runLoop,true);return}
 profile.mode=2;profile.who=g.who;profile.diff=g.diff;g.extend();return
 }
 if(a==='resumeRun'){start(true);return}
 if(a==='home'){showCamp();return}
 if(a==='again'){profile.who=g.who;profile.diff=g.diff;profile.mode=g.mode;save();start();return}
 if(a==='pause'){openPause();return}
 if(a==='back'){if(g.view==='pause')g.go('play');else g.go('shop');return}
 if(a==='status'){g.go('status');return}
 if(a==='select'){g.choose(i);return}
 if(a==='swap'&&g.view==='replace'){g.gainGene(g.pending,i);return}
 if(a==='cancelSwap'){g.go('gene');return}
 if(a==='geneRoll'){g.refreshGene();return}
 if(a==='skip'){g.gold+=5;g.advance();return}
 if(a==='next'){g.next();return}
 if(a==='roll'){if(g.gold>=g.fee){g.gold-=g.fee;g.rollShop();g.shopUpdate()}return}
 if(a==='buy'){g.buy(i);return}
 if(a==='sell'){
 let o=g.org[i],c=parts[o.id];activeModal='sell';sheet('器官详情','',lineIcon(organBadge(o.id),c[0]+' '+star(o.star),c[1]+'<br>基础威力 '+Math.round(c[3]*Math.pow(1.64,o.star-1))+' · '+c[2]+' 秒'),actions(btn('close','保留','btn alt'),btn('sellOk:'+i,g.org.length===1?'至少保留一个':'出售 '+coin(4*2**(o.star-1)),'btn',g.org.length===1)),'narrow','close');return
 }
 if(a==='sellOk'){g.sell(i);return}
}
document.addEventListener('click',e=>{
 if(turnNeeded())return;
 let button=e.target.closest('button');if(!button||button.disabled)return;
 let cmd=button.dataset.do;if(!cmd)return;
 if(cmd==='skill'||cmd==='dash'){if(e.detail===0)trigger(cmd);return}
 if(cmd!=='audio'){awake();sound()}handle(cmd)
});
document.addEventListener('pointerdown',e=>{
 if(turnNeeded()||e.button!==0)return;
 if(e.target.closest('#controls button')){e.preventDefault();trigger(e.target.closest('button').dataset.do)}
 else if(e.target.closest('#battle'))startJoystick(e)
});
window.addEventListener('pointermove',e=>{if(joy.id===e.pointerId)doJoy(e)});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(ev,e=>{if(joy.id===e.pointerId)resetStick()});
window.addEventListener('keydown',e=>{
 if(turnNeeded())return;
 let k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&game?.view==='play')e.preventDefault();
 if(e.repeat)return;
 if(k==='Escape'||k==='KeyP'){if(game?.view==='play')openPause();else if(['book','settings','peek','outfit','sell','overwrite'].includes(activeModal))handle('close');else if(game&&['pause','status','gate'].includes(game.view))handle('back');return}
 if(!game&&el('modal').hidden&&k==='Enter'&&document.activeElement?.tagName!=='BUTTON'){awake();handle('start');return}
 if(game?.view==='play'){sticky[k]=true;
 if(['Space','ShiftLeft','ShiftRight'].includes(k))trigger('dash');
 if(k==='KeyE'||k==='KeyJ')trigger('skill')}
});
window.addEventListener('keyup',e=>delete sticky[e.code]);
window.addEventListener('blur',()=>{resetInput();openPause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();openPause();music.pause()}else if(game&&profile.audio)awake()});
// Rotation works without an orientation-lock or fullscreen API.
const portrait=matchMedia('(orientation: portrait)');
const touchScreen=matchMedia('(pointer:coarse), (hover:none)');
const turnNeeded=()=>mobile&&portrait.matches&&touchScreen.matches;
function syncViewport(){
 let rotate=turnNeeded();
 if(rotate){
   resetInput();openPause();
   el('turnHint').textContent=game?.view==='pause'?'战斗已暂停，横屏后点「继续战斗」。':'左手移动，右手冲刺和释放专属技。'
 }
 el('stage').inert=rotate;el('rotate').hidden=!rotate;
 if(game&&!rotate)paint.change()
}
window.addEventListener('resize',syncViewport);
window.addEventListener('pageshow',syncViewport);
portrait.addEventListener?.('change',syncViewport);
touchScreen.addEventListener?.('change',syncViewport);
document.addEventListener('contextmenu',e=>e.preventDefault());
showCamp();syncViewport();
