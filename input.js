function setupHUD(){
 let g=game;html('hud','<div class="life"><div class="avatar">'+heroPic(g.who,g.route)+'<b>Lv.'+g.level+'</b></div><div class="meters"><div class="meter hp"><i id="hp"></i><span id="health"></span></div><div class="meter xp"><i id="xp"></i></div><div class="meter fury"><i id="fury"></i></div></div></div>'+
 '<div class="clock"><div>'+g.head+'</div><b id="timer">0:00</b></div><div class="tools">'+coin('<span id="coinsNow">'+g.gold+'</span>')+round('audio',profile.audio?'sound':'mute','声音')+round('pause','pause','暂停')+'</div>'+
 '<div class="gear skillHud">'+ids(4).map(i=>{
   const o=g.org[i];if(!o)return '<span class="skillHudSlot empty"><b>空</b></span>';
   const d=o.combo?Skills.fusionProfile(o.combo):Skills.get(o.skill);
   return '<span class="skillHudSlot '+(o.combo?'advanced':'')+'" title="'+d.name+'" style="--ink:'+d.color+'">'+ico(d.icon)+
    '<i id="skillCharge'+i+'"></i><b>'+(o.combo?'◆':o.star)+'</b><small>'+d.name+'</small></span>'
 }).join('')+'</div>'+
 (g.grade?'<div class="bossbar"><div class="meter"><i id="bossHp"></i><span id="bossName">'+bossNames[g.foe]+'</span></div></div>':'')+
 '<div class="helpbar">WASD 移动　空格 冲刺　E 技能　Esc 暂停</div>');
 html('controls',btn('dash',ico('dash')+'<b>冲刺</b><i id="dc"></i>','action')+btn('skill',ico(parts[beasts[g.who][9]][4])+'<b>'+(profile.autoSkill?'自动大招':'专属技')+'</b><i id="sc"></i>','action big'));
 hud()
}
function hud(){
 let g=game,p=g.p,pct=(i,r)=>{if(el(i))el(i).style.width=clamp(r*100,0,100)+'%'};
 pct('hp',p.hp/g.maxhp);pct('xp',g.rush?(g.round+1)/8:g.xp/g.need);pct('fury',p.rage>0?p.rage/(g.has(28)?9:5):p.fury/100);
 el('health').textContent=Math.ceil(p.hp)+' / '+g.maxhp+(p.shield>0?'  +'+Math.ceil(p.shield):'');
 for(let i=0;i<g.org.length;i++){const o=g.org[i],n=el('skillCharge'+i);if(n){const cd=Skills.cooldown(g,o);n.style.height=clamp(o.cd/cd,0,1)*100+'%'}}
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
function resetInput(){sticky={};resetStick();endVolume()}
function doJoy(e){
 let pt=gameScreen.point(e),x=pt.x-joy.ox,y=pt.y-joy.oy,d=hyp(x,y),r=joy.range;
 // Ignore thumb jitter while standing on a map interaction.
 let f=d<r*.15?0:1/max(d,r);
 joy.x=x*f;joy.y=y*f;
 el('stick').firstElementChild.style.transform='translate('+joy.x*r+'px,'+joy.y*r+'px)'
}
function startJoystick(e){
 if(game?.view!=='play'||e.target.closest('button')||joy.id!==null||e.button!==0)return;
 const {x,y}=gameScreen.point(e);
 if(e.pointerType==='touch'||e.pointerType==='pen'){
   document.body.classList.add('touch');
   const life=el('hud').querySelector('.life');
   if(x>gameScreen.width/2||y<life.offsetTop+life.offsetHeight)return
 }
 let node=el('stick');
 node.style.display='block';
 let r=node.offsetWidth*.5,bounds=getComputedStyle(node);
 let inset=side=>parseFloat(bounds.getPropertyValue('--safe-'+side))||0;
 // Clamp the drawn ring, but measure movement from the real touch point.
 joy.id=e.pointerId;joy.ox=x;joy.oy=y;joy.range=r*.72;
 node.style.left=clamp(x-r,inset('l')+6,gameScreen.width-inset('r')-2*r-6)+'px';
 node.style.top=clamp(y-r,inset('t')+6,gameScreen.height-inset('b')-2*r-6)+'px';
 el('battle').setPointerCapture(joy.id);doJoy(e)
}
function trigger(key){
 if(!game||game.view!=='play')return;let v=moveVec(),n=hyp(v.x,v.y);if(n>.1){game.p.dx=v.x/n;game.p.dy=v.y/n}
 if(key==='dash')game.dash();else if(key==='skill')game.skill()
}
function handle(cmd){
 let [a,b]=cmd.split(':'),i=Number(b),g=game;
 if(a==='skipFilm'){Evolution.finish();return}
 if(a==='autoSkill'||a==='filmMotion'||a==='calmFx'){toggleOption(a);return}
 if(a==='squad'){
  if(Math.floor(profile.who/5)*5!==i){profile.who=i+profile.who%min(5,beasts.length-i);save();roster()}
  return
 }
 if(a==='mode'){profile.mode=i;save();roster();return}
 if(a==='beast'){profile.who=i;save();roster();return}
 if(a==='diff'){profile.diff=i;save();roster();return}
 if(a==='inspect'){peek();return}
 if(a==='outfit'&&g){inspectOutfit(g);return}
 if(a==='detail'){peek(i);return}
 if(a==='close'){if(g)display(g.view);else hideSheet();return}
 if(a==='settings'){settings();return}
 if(a==='trail'){profile.trail=i;save();settings();return}
 if(a==='full'){
 gameScreen.toggle().then(ok=>{if(!ok)note(gameScreen.full?'浏览器未能退出全屏':'当前使用窗口模式，仍可正常操作')});return
 }
 if(a==='book'){guide(i||0);return}
 if(a==='audio'){profile.audio=!profile.audio;save();if(profile.audio)awake();syncAudio();nav();if(activeModal==='settings')settings();else if(g?.view==='play')setupHUD();else if(g)display(g.view);return}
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
 if(a==='cancelSwap'&&g.view==='replace'){g.go('skillLearn');return}
 if(a==='mutation'){g.pickMutation(i);return}
 if(a==='draftRoll'){g.refreshDraft();return}
 if(a==='next'){g.next();return}
 if(g?.view==='shop'){
  if(a==='shopTab'){g.shopTab=i;g.go('shop');return}
  if(a==='roll'){if(g.gold>=g.fee){g.gold-=g.fee;g.rollShop();g.shopUpdate()}return}
  if(a==='buy'){g.buy(i);return}
  if(a==='weaponInfo'&&g.weapons[i]){weaponDetail(g,i);return}
  if(a==='weaponSell'&&activeModal==='weaponInfo'){
   if(!Weapons.sell(g,i))return;
   g.sound('collect');g.shopUpdate();return
  }
 }
 if(g?.view==='weaponLoot'){
  if(a==='lootEquip')Weapons.claim(g);
  else if(a==='lootSell')Weapons.claim(g,-1,true);
  else if(a==='lootReplace')Weapons.claim(g,i);
  return
 }
 if(a==='skillPick'&&g.view==='skillLearn'){g.pickSkill(i);return}
 if(a==='skillForget'&&g.view==='skillReplace'){g.finishSkill(g.pendingSkill,i);return}
 if(a==='skillCancel'&&g.view==='skillReplace'){g.go(g.learnContext==='shop'?'shop':'skillLearn');return}
 if(a==='skillSkip'&&g.view==='skillLearn'){g.gold+=3;g.advance();return}
 if(a==='labPick'&&g.view==='research'){
  if(!Skills.ready(g).includes(i))return;let ps=g.labPicks;if(ps.includes(i))ps.splice(ps.indexOf(i),1);else{if(ps.length>=2)ps.shift();ps.push(i)}g.go('research');return
 }
 if(a==='labConfirm'&&g.view==='research'){Skills.completeLab(g);return}
 if(a==='labLeave'&&g.view==='research'){Skills.leaveLab(g);return}
 if(a==='skillInfo'&&g.view==='shop'){
  const o=g.org[i];if(!o)return;activeModal='skillInfo';sheet(Skills.name(o),Skills.label(o),lineIcon(organBadge(o.id),o.combo?'高级融合技':'角色技能',Skills.describe(o)),actions(btn('close','返回','btn jade')),'narrow','close');return
 }

}
document.addEventListener('click',e=>{
 let button=e.target.closest('button');if(!button||button.disabled)return;
 let cmd=button.dataset.do;if(!cmd)return;
 if(cmd==='skill'||cmd==='dash'){if(e.detail===0)trigger(cmd);return}
 if(cmd!=='audio'){awake();sound()}
 const launch=['resumeRun','new','again'].includes(cmd)||(cmd==='start'&&!currentSave());
 if(launch&&gameScreen.handheld&&e.isTrusted&&e.detail>0&&e.pointerType!=='mouse')gameScreen.enter();
 handle(cmd)
});
// Some mobile browsers tap a transformed range correctly but ignore a drag
// along its rotated axis. Preserve keyboard input and native landscape behavior.
let volumeDrag=null;
function slideVolume(e){
 const {node,top,height}=volumeDrag;
 const t=clamp((e.clientY-top-8)/(height-16),0,1),old=node.value;
 node.value=Number(node.min)+t*(node.max-node.min);
 if(node.value!==old)node.dispatchEvent(new Event('input',{bubbles:true}))
}
function endVolume(released=false){
 if(!volumeDrag)return;
 const {id,node}=volumeDrag;volumeDrag=null;
 if(node.hasPointerCapture(id))node.releasePointerCapture(id);
 // A normal release previews the selected level. Interruptions only persist it:
 // the settings change handler would otherwise resume audio on focus loss.
 if(released&&node.isConnected&&!document.hidden&&document.hasFocus())
  node.dispatchEvent(new Event('change',{bubbles:true}));
 else save()
}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 if(gameScreen.rotated&&e.target.id==='effectsVolume'&&!volumeDrag){
   e.preventDefault();
   const node=e.target,{top,height}=node.getBoundingClientRect();
   node.setPointerCapture(e.pointerId);volumeDrag={id:e.pointerId,node,top,height};
   slideVolume(e);return
 }
 if(e.target.closest('#controls button')){e.preventDefault();trigger(e.target.closest('button').dataset.do)}
 else if(e.target.closest('#battle'))startJoystick(e)
});
window.addEventListener('pointermove',e=>{
 if(joy.id===e.pointerId)doJoy(e);
 if(volumeDrag?.id===e.pointerId)slideVolume(e)
});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(ev,e=>{
 if(joy.id===e.pointerId)resetStick();
 if(volumeDrag?.id===e.pointerId)endVolume(ev==='pointerup')
});
window.addEventListener('keydown',e=>{
 let k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&game?.view==='play')e.preventDefault();
 if(e.repeat)return;
 if(game?.view==='cinema'){
  if(['Escape','Enter','Space'].includes(k)){e.preventDefault();Evolution.finish()}
  return
 }
 if(k==='Escape'||k==='KeyP'){if(game?.view==='play')openPause();else if(['book','settings','peek','outfit','weaponInfo','skillInfo','overwrite'].includes(activeModal))handle('close');else if(game?.view==='research')handle('labLeave');else if(game?.view==='replace')handle('cancelSwap');else if(game?.view==='skillReplace')handle('skillCancel');else if(game&&['pause','status','gate'].includes(game.view))handle('back');return}
 if(!game&&el('modal').hidden&&k==='Enter'&&document.activeElement?.tagName!=='BUTTON'){awake();handle('start');return}
 if(game?.view==='play'){sticky[k]=true;
 if(['Space','ShiftLeft','ShiftRight'].includes(k))trigger('dash');
 if(k==='KeyE'||k==='KeyJ')trigger('skill')}
});
window.addEventListener('keyup',e=>delete sticky[e.code]);
for(const ev of ['blur','pagehide'])window.addEventListener(ev,()=>{resetInput();openPause()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){resetInput();openPause();syncAudio()}
 else if(game&&profile.audio)awake()
});
gameScreen.onResize=changed=>{
 if(changed)resetInput()
 if(game)paint.change()
};
gameScreen.onFullscreen=()=>{
 endVolume();nav();
 if(activeModal==='settings')settings()
};
document.addEventListener('contextmenu',e=>e.preventDefault());
showCamp();
