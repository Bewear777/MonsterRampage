const ico=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[k]||paths.paw)+'</svg>';
const pic=(i,v=-1,alt='')=>'<img alt="'+alt+'" src="'+art(i,v)+'">';
const heroPic=(i,v=-1,alt='')=>pic(beastId(i),v,alt);
const progressText=cp=>cp.endless?'无尽 '+cp.wave+' 波':cp.rush?'连战 '+(cp.round+1)+'/8':'第 '+cp.wave+' 波';
const html=(i,s)=>el(i).innerHTML=s;
const btn=(a,s,k='btn',off=false)=>'<button data-do="'+a+'" class="'+k+'" '+(off?'disabled':'')+'>'+s+'</button>';
const round=(a,k,title)=>'<button data-do="'+a+'" class="round '+(k==='close'?'close':'')+'" aria-label="'+title+'" title="'+title+'">'+ico(k)+'</button>';
const organBadge=i=>'<i class="emblem organ"><img src="'+organArt(i)+'" alt=""></i>';
const coin=n=>'<span class="money">'+ico('coin')+n+'</span>',badge=(k,c='#ec8d26')=>'<i class="emblem" style="background:linear-gradient(145deg,'+c+',color-mix(in srgb,'+c+' 78%,#341935))">'+ico(k)+'</i>',chip=(s,c='')=>'<span class="chip '+c+'">'+s+'</span>';
const star=n=>'<span class="stars">'+'★'.repeat(n)+'</span>',actions=(...s)=>'<div class="actions">'+s.join('')+'</div>';
const storage='chompevo-v1';
let profile={who:5,mode:0,runRaid:null,runLoop:null,loopBest:[0,0,0],raidBest:0,raidWins:0,hunted:[],marks:[],rushRecord:0,diff:1,audio:true,autoSkill:false,filmMotion:true,effects:80,shake:1,trail:-1,book:[],ev:[],unlocked:[],best:0,wins:0,run:null},disk=true;
try{Object.assign(profile,JSON.parse(localStorage.getItem(storage)||'{}'))}catch{disk=false}
profile.autoSkill=profile.autoSkill===true;
profile.filmMotion=profile.filmMotion!==false;
if(!Number.isInteger(profile.who)||!beasts[profile.who])profile.who=5;
if(!Number.isFinite(profile.effects))profile.effects=80;
profile.effects=clamp(Math.round(profile.effects),0,100);
if(![0,1,2].includes(profile.shake))profile.shake=1;
const saveKey=m=>['run','runRaid','runLoop'][m];
const currentSave=()=>profile[saveKey(profile.mode)];
if(![0,1,2].includes(profile.mode))profile.mode=0;
if(profile.run?.rush){profile.runRaid=profile.run;profile.run=null;profile.mode=1}
if(profile.run?.endless){profile.runLoop=profile.run;profile.run=null;profile.mode=2}
function save(){try{localStorage.setItem(storage,JSON.stringify(profile))}catch{disk=false}}
let game=null,toastID,bannerID,anim=0,last=0,sticky={},joy={x:0,y:0,id:null},activeModal='',lastView='',tabIndex=0,seq=0;
const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',mobile);
function note(s,banner=false){let n=el(banner?'banner':'toast');n.innerText=s;n.className='on';let timer=()=>n.className='';if(banner){clearTimeout(bannerID);bannerID=setTimeout(timer,1850)}else{clearTimeout(toastID);toastID=setTimeout(timer,1770)}}
const outfitCanvas='<canvas class="outfit" width="360" height="300" aria-label="装备外观"></canvas>';
const outfit=()=>'<button class="look" aria-label="放大装备外观" data-do="outfit">'+outfitCanvas+'<span aria-hidden="true">＋</span></button>';
function sheet(title,sub,body,foot='',cls='',close='',head=''){
 el('home').inert=true;el('battle').inert=true;el('modal').hidden=false;
 let heading='<div class="heading"><h2>'+title+'</h2>'+(sub?'<div class="sub">'+sub+'</div>':'')+'</div>';
 // Show current attachments as soon as each reward is accepted.
 if(game&&['evolve','gene','grow','legacy','boss','road','pet','gate','anomaly','replace','skillLearn','skillReplace','research'].includes(activeModal))
   heading='<div class="lootHead">'+outfit()+heading+'</div>';
 html('modal','<div class="paper sheet '+cls+'">'+(close?round(close,'close','关闭'):'')+heading+head+'<div class="scroll">'+body+'</div>'+foot+'</div>');
 let canvas=el('modal').querySelector('.outfit');
 if(canvas&&game)Models.preview(canvas,game)
}
function inspectOutfit(g){
 activeModal='outfit';
 sheet(g.name,'技能槽 '+g.org.length+' / 4　·　基因 '+g.gen.length+' / 6',outfitCanvas+slots(g,false),actions(btn('close','返回','btn jade')),'outfitDetail','close')
}
function hideSheet(){el('home').inert=false;el('battle').inert=false;el('modal').hidden=true;html('modal','');activeModal=''}
function lineIcon(g,title,desc){return '<div class="read">'+g+'<div><b>'+title+'</b><p>'+desc+'</p></div></div>'}
function tile(act,asset,title,desc='',tail='',cls='',off=false){return btn(act,asset+'<span class="desc"><strong>'+title+'</strong>'+(desc?'<p>'+desc+'</p>':'')+'</span>'+tail,'card '+cls,off)}
function list(s){return '<div class="list">'+s+'</div>'}
function nav(){
 const full=gameScreen.full;
 const expand='<button class="round expand" data-do="full" aria-label="'+(full?'退出全屏':'横屏全屏')+'" title="'+(full?'退出全屏':'横屏全屏')+'">'+ico('fullscreen')+'<span>'+(full?'退出':'全屏')+'</span></button>';
 html('nav',expand+round('book','book','冒险图鉴')+round('audio',profile.audio?'sound':'mute',profile.audio?'关闭声音':'开启声音')+round('settings','gear','游戏设置'))}
function optionSwitch(key,label){
 return '<button type="button" class="optionSwitch" role="switch" aria-checked="'+profile[key]+'" data-do="'+key+'">'+label+'<i aria-hidden="true"></i></button>'
}
function toggleOption(key){
 profile[key]=!profile[key];save();
 for(const button of document.querySelectorAll('[data-do="'+key+'"]'))
  button.setAttribute('aria-checked',profile[key])
}
function roster(){
 let i=profile.who,h=beasts[i],cp=currentSave();
 el('big').src=art(beastId(i));el('big').alt=h[0];
 let node=el('hero');node.dataset.do='inspect';node.style.animation='none';void node.offsetWidth;node.style.animation='';
 let batch=i>=10?10:i>=5?5:0;
 html('squad',btn('squad:5',ico('star')+'星光',batch===5?'on':'')+btn('squad:0',ico('paw')+'森林',batch===0?'on':'')+btn('squad:10',ico('dna')+'花谷',batch===10?'on':''));
 html('roster',ids(min(5,beasts.length-batch)).map(m=>{let j=batch+m,b=beasts[j];return '<button class="pick '+(j===i?'on':'')+'" style="--hue:'+b[10]+'" data-do="beast:'+j+'" aria-pressed="'+(j===i)+'">'+heroPic(j)+'<span>'+b[0]+'</span>'+(i===j?'<i>'+ico('check')+'</i>':'')+'</button>'}).join(''));
 let detail=(a,k,t,d,hot)=>'<div class="detail"><i class="'+(hot?'hot':'')+'">'+ico(k)+'</i><div class="copy"><b><small>'+a+'</small>'+t+'</b><p>'+d+'</p></div></div>';
 html('panel','<div class="bio">'+badge(parts[h[9]][4],['#ff7b32','#f55551','#249a9c','#9670eb','#29be91','#42b8de','#f29d1a','#43a87c','#318adc','#9864df','#d28b13','#ec6497','#31a878'][i])+'<h1>'+h[0]+'</h1>'+chip(h[2],'green')+optionSwitch('autoSkill','自动大招')+'</div>'+
 detail('天赋','dna',h[3],h[4],false)+detail('主动',parts[h[9]][4],h[5],h[6],true)+
 '<div class="divider">进化分支</div><div class="evgrid">'+h[11].map((e,j)=>btn('detail:'+j,'<i>'+heroPic(i,j)+'</i>'+e[0],'')).join('')+'</div>'+
 '<div class="line mode"><b>模式</b><div class="seg">'+modes.map((v,k)=>btn('mode:'+k,v,k===profile.mode?'on':'')).join('')+'</div></div>'+
 '<div class="line"><b>难度</b><div class="seg">'+diffs.map((d,j)=>btn('diff:'+j,d,j===profile.diff?'on':'')).join('')+'</div></div>'+
 actions(cp?btn('resumeRun','继续 · '+progressText(cp),'btn jade'):'',btn('start',ico(['paw','claw','burst'][profile.mode])+(cp?['新冒险','新连战','新无尽'][profile.mode]:['开始冒险','开始连战','开启无尽'][profile.mode]),'primary')))

}
function showCamp(){music.volume=.32;
 cancelAnimationFrame(anim);resetInput();hideSheet();game=null;el('battle').hidden=true;el('home').hidden=false;
 html('sparks',ids(24).map(i=>'<i style="left:'+rand()*100+'%;top:'+(rand()*77+16)+'%;animation-delay:-'+rand()*6+'s;scale:'+(rand()*.82+.39)+'"></i>').join(''));
 nav();roster()
}
function peek(j=-1){
 activeModal='peek';let i=profile.who,h=beasts[i],a=j<0?h:h[11][j];
 sheet(a[0],j<0?h[1]+' · '+h[2]:'等级 5 选择路线，等级 10、15 继续进化','<img class="heroPic" src="'+art(beastId(i),j)+'">'+(j<0?'<div class="stat"><span>生命<b>'+h[7]+'</b></span><span>移动<b>'+h[8]+'</b></span><span>技能<b>4 槽</b></span></div>':lineIcon(badge('dna'),h[0]+' · 终极形态',a[1]))+'<h3>'+(j<0?'全分支共有技能':'该分支专属技能')+'</h3>'+list(Skills.book.filter(d=>d.who===i&&d.branch===j).map(d=>lineIcon(skillBadge(d),d.name,d.desc)).join('')),actions(btn('close','知道了','btn jade')),'narrow','close')
}
function settings(){
 activeModal='settings';let options=['默认','金色','星光','翡翠'].map((s,i)=>btn('trail:'+(i-1),s,profile.trail===i-1?'on':'',i>0&&!profile.unlocked.includes(i-1))).join('');
 const sliders='<label for="effectsVolume">打击与音效 <output id="effectsValue">'+profile.effects+'%</output></label>'+
 '<input type="range" id="effectsVolume" min="0" max="100" step="5" value="'+profile.effects+'" aria-label="打击与音效音量">';
 const motion='<span class="seg kickChoice">'+['关闭','轻微','标准'].map((label,i)=>btn('shake:'+i,label,i===profile.shake?'on':'')).join('')+'</span>';
 sheet('游戏设置','',list(lineIcon(badge('sound','#269a8b'),'音乐与音效',btn('audio',profile.audio?'已开启':'已关闭','btn alt'))+
 lineIcon(badge('claw','#d97a32'),'音效音量',sliders)+
 lineIcon(badge('burst','#ca6156'),'震屏'+(matchMedia('(prefers-reduced-motion: reduce)').matches?' · 系统已减弱动态效果':''),motion)+
 lineIcon(badge('fullscreen','#3b9abb'),'显示模式',btn('full',gameScreen.full?'退出全屏':'横屏全屏','btn alt'))+
 lineIcon(badge('bolt','#d7922b'),'战斗辅助',optionSwitch('autoSkill','自动大招'))+
 lineIcon(badge('dna','#5885d4'),'进化镜头',optionSwitch('filmMotion','动态特写'))+
 '<h3>足迹 · 通关任意模式解锁</h3><div class="seg">'+options+'</div>'+
 '<div class="read"><div><b>存档</b><p>'+(disk?'三种模式各有一个存档位。每波开始和购物后自动保存在本机浏览器。':'浏览器限制了存储，本次进度仅在页面打开时有效。')+'线上和离线进度分别保存。</p></div></div>'),actions(btn('close','完成','btn jade')),'narrow','close')
}
// The slider is a preference, independent of the global mute switch.
document.addEventListener('input',event=>{
 if(event.target.id!=='effectsVolume')return;
 profile.effects=Number(event.target.value);
 el('effectsValue').textContent=profile.effects+'%';syncAudio()
});
document.addEventListener('change',event=>{
 if(event.target.id!=='effectsVolume')return;
 save();awake();sound('melee')
});
document.addEventListener('click',event=>{
 const chosen=event.target.closest('.kickChoice button');
 if(!chosen)return;
 profile.shake=Number(chosen.dataset.do.split(':')[1]);save();
 for(const node of chosen.parentNode.children)node.classList.toggle('on',node===chosen)
});
function guide(idx=0){
 activeModal='book';tabIndex=idx;let tabs=['玩法','技能','基因','融合','首领','收藏'],intro=['最佳波次 '+profile.best+' / 20　·　通关 '+profile.wins+' 次','每个角色 10 项可选技能；每局最多 4 槽、4 级。','已发现 '+profile.book.length+' / '+genes.length+'　·　同系 2、4、6 张激活共鸣','任意两个满级技能，在研究站自由融合。','击败首领 '+profile.hunted.length+' / 8　·　战斗超过 60 秒首领狂暴。','已进化 '+profile.ev.length+' / '+beasts.length*3+'　·　已通关 '+profile.marks.length+' / '+beasts.length+' 只怪兽'];
 let header='<div class="tabs">'+tabs.map((s,i)=>btn('book:'+i,s,idx===i?'on':'')).join('')+'</div>',body='';
 if(!idx)body=[
 ['paw','怪兽大暴走 3.0 · 技能进化','左半屏拖动摇杆移动，右手点冲刺或专属技，靠近敌人自动攻击。点全屏或开始游戏会尝试横屏。系统不支持时，横过手机就能操作旋转后的画面。电脑用 WASD 或方向键移动，空格或 Shift 冲刺，E 或 J 释放专属技，Esc 或 P 暂停。'],
 ['bolt','自动大招','在选角页或暂停设置中开启自动大招。专属技冷却完毕，有活着的敌人进入有效范围就会施放。随时可以手动抢先释放。橙色本能条满时的暴走仍会独立触发。'],
 ['star','野外奇遇','靠近宝箱、糖心、金币和星火即可拾取。星火让伤害提高 24%，持续 8 秒。站在泉眼、孵化巢或挑战旗旁，松开摇杆等待蓄力。限时击败标记精英可得赏金。'],
 ['bolt','双星引线 · 第 2 波起','靠近金星，6 秒内赶到蓝星。连线放电并获得 4 金，击中至少 2 个敌人另得星火。'],
 ['ice','霜光镜塔 · 第 4 波起','在塔边停步 0.6 秒得 8 护盾。7 秒内反射最多 8 枚敌弹，第 3 枚奖励 4 金。两项奇遇结算时已有星火可多拿 2 金。'],
 ['fire','借助地形','用火焰点燃草丛，灼烧 3 秒。用雷电让水洼导电 2 秒。两种效果都只伤敌人，冷却 5 秒。'],
 ['gear','技能外观','技能装备、等级与融合会改变角色挂件外观。基因和移植也会留下印记。每局最多四槽，学习新技能必须遗忘一项旧技能。'],
 ['claw','首领连战 · 最佳 '+profile.raidBest+' / 8　通关 '+profile.raidWins+' 次','5 级出发，自带三个 Lv.2 技能。每章的两只首领会随机决定出场顺序。打完第 2、4 战进化，第 2、4、6 战获得虹彩基因。'+(profile.rushRecord?'最快连战用时 '+time(profile.rushRecord)+'。':'' )],
 ['burst','无尽模式 · 最高通过 '+max(...profile.loopBest)+' 波','从第 1 波开始，也可在冒险通关后带着原构筑继续。每 5 波选一名首领。通过第 20 波后，每章选择一个持续 5 波的异变，打败强化首领取得永久成长。<br>'+diffs.map((d,i)=>d+' '+profile.loopBest[i]+' 波').join('　')],
 ['star','金果争夺','冒险和无尽模式的偶数普通波会出现一颗金果。在 11 秒内靠近它，立得 9 金和 15 护盾。'],
 ['dash','闪避与暴走','迎着敌人或飞弹冲刺能触发完美闪避。橙色本能条满后自动暴走，直接命中以金色暴击显示原有的 1.55 倍伤害，攻速提高并触发种族能力。花谷小队暴走时，蜜团蜂召出工蜂并加盾，泡泡螈回血并掀起冰环，芽角鹿发射八片叶刃。'],
 ['dna','长成新模样','收集绿色经验晶石，蓝条满后选择学习或升级技能。5 级选择进化路线，10、15 级沿这条路线蜕变。特写期间战斗暂停，可跳过。关闭动态特写或开启系统减弱动态效果时会展示静态对比。每两波抽取基因，最多装 6 个。'],
 ['egg','伙伴与冒险','第 3 波后可去孵化室，重选同一伙伴可进化。试炼巢穴能获得虹彩基因，精英有护盾、疾跑、分裂或吸血能力。'],
 ['coin','商店与利息','每波结算，每存 10 金得 1 金利息，最多 5 金。购买专属技能或升级当前技能。两项 Lv.4 之后战场刷新研究站。'],
 ['shield','挑战首领','冒险第 5、10、15、20 波，从两位首领中选择一位。前 3 次获胜可移植器官并抽取虹彩基因，最后一次解锁新足迹。红色预警圈和红色飞弹要及时躲开。']
 ].map(a=>lineIcon(badge(a[0],'#259380'),a[1],a[2])).join('');
 if(idx===1){const who=game?.who??profile.who;body='<h3>'+beasts[who][0]+' · 共同技能</h3>'+Skills.book.filter(d=>d.who===who&&d.branch<0).map(d=>lineIcon(skillBadge(d),d.name,d.desc+' · '+d.cd.toFixed(1)+' 秒')).join('')+beasts[who][11].map((r,j)=>'<h3>'+r[0]+' · 分支专属</h3>'+Skills.book.filter(d=>d.who===who&&d.branch===j).map(d=>lineIcon(skillBadge(d),d.name,d.desc+' · '+d.cd.toFixed(1)+' 秒')).join('')).join('')}
 if(idx===2)body=families.map((name,f)=>'<h3>'+name+'共鸣</h3>'+lineIcon(badge(symbols[f],colors[f]),name,bonds[f].map((s,i)=>(i+1)*2+' 张 · '+s).join('<br>'))+ids(genes.length).filter(k=>fam(k)===f).map(k=>{return lineIcon('',genes[k][0]+' '+chip(tiers[rar(k)])+(profile.book.includes(k)?' ✓':''),genes[k][1])}).join('')).join('');
 if(idx===3)body=lineIcon(badge('gear','#9365cc'),'研究站','任意两个技能升到 Lv.4 后，战场出现研究站。走进紫色研究站、停步即可打开面板。')+lineIcon(badge('burst','#a54fc3'),'技能合鸣','任意选择两个满级技能，融合成一个高级技能，保留两种攻击行为并增加合鸣爆发，释放一个技能槽。高级技能还可以与其它满级技能再融合。')+lineIcon(badge('dna','#389c74'),'构筑取舍','学习新技能时，四槽满了必须明确遗忘一项；未选择的分支不能学习。')+lineIcon(badge('fire','#d77c30'),'地形与基因','部分技能仍具有火、寒冰、雷电等主题；不再购买全角色通用的元素器官。技法基因增强四槽技能。')
 if(idx===4)body=ids(4).map(k=>'<h3>第 '+(k+1)*5+' 波 · '+worlds[k]+'</h3>'+[k,k+4].map(i=>lineIcon(pic(bossModel(i)),bossNames[i]+' '+chip(profile.hunted.includes(i)?'已击败':'未击败',profile.hunted.includes(i)?'green':''),tactics[i])).join('')).join('');
 if(idx===5)body=beasts.map((b,i)=>'<h3>'+b[0]+' '+chip(profile.marks.includes(i)?'已通关':'未通关',profile.marks.includes(i)?'green':'')+'</h3><div class="collection">'+b[11].map((v,j)=>'<div class="'+(profile.ev.includes(i*3+j)?'got':'')+'">'+heroPic(i,j)+'<b>'+v[0]+'</b><small>'+(profile.ev.includes(i*3+j)?'已发现':'未进化')+'</small></div>').join('')+'</div>').join('');
 sheet('冒险图鉴',intro[idx],list(body),'','','close',header)
}
const bridge={skillSystem:true,sound,get autoSkill(){return profile.autoSkill},cinema:true,note:s=>note(s,game?.view==='play'),get trail(){return profile.trail},
 view:display,save:shop=>{profile[saveKey(game.mode)]=JSON.parse(JSON.stringify(game.checkpoint(shop)));save()},
 discover:i=>{if(!profile.book.includes(i))profile.book.push(i);save()},
 evolved:()=>{let k=game.cfg;if(!profile.ev.includes(k))profile.ev.push(k);save()},
 defeat:i=>{if(!profile.hunted.includes(i))profile.hunted.push(i);save()},
 record:(n,d)=>{profile.loopBest[d]=max(profile.loopBest[d],n);save()},
 finish:win=>{profile[saveKey(game.mode)]=null;
 if(game.rush){profile.raidBest=max(profile.raidBest,win?8:game.round);profile.raidWins+=Number(win);if(win)profile.rushRecord=min(profile.rushRecord||Infinity,game.sec)}
 else if(!game.endless){profile.best=max(profile.best,game.wave);profile.wins+=Number(win)}
 if(win&&!profile.marks.includes(game.who))profile.marks.push(game.who);save()},
 unlock:i=>{if(!profile.unlocked.includes(i))profile.unlocked.push(i);save()}
};
function start(restore=false){
 el('hud').innerHTML='';el('controls').innerHTML='';
 hideSheet();game=new Run(profile.who,profile.diff,bridge);el('home').hidden=true;el('battle').hidden=false;paint.start();
 game.endless=profile.mode===2;let cp=currentSave();if(restore&&cp){Object.assign(game,JSON.parse(JSON.stringify(cp)));Skills.restore(game,cp);if(cp.stage==='shop'){game.go('shop');return}}
 if(!restore&&profile.mode===1){game.beginRush();return}
 game.start()
}
function openPause(){
 if(game?.view!=='play')return;game.go('pause');music.volume=.13
}
function stats(g){return '<div class="stat"><span>'+(g.endless?'无尽':g.rush?'连战':'波次')+'<b>'+(g.endless?'第 '+g.wave+' 波':g.rush?(g.round+1)+'/8':g.wave+'/20')+'</b></span><span>等级<b>'+g.level+'</b></span><span>击败<b>'+g.kills+'</b></span><span>用时<b>'+time(g.sec)+'</b></span></div>'}
const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function skillBadge(d){return badge(d.icon,d.color)}
function slotBadge(o){return o.combo?badge('burst','#9e67c8'):skillBadge(Skills.get(o.skill))}
function slots(g,shop){
 return '<div class="inventory skillSlots">'+ids(4).map(i=>{let o=g.org[i];if(!o)return '<div class="slot">空槽 · '+(i+1)+'</div>';
 let content=slotBadge(o)+'<b>'+Skills.name(o)+'</b><small>'+Skills.label(o)+'</small>';return shop?btn('skillInfo:'+i,content,'slot full '+(o.combo?'fused':'')):'<div class="slot full '+(o.combo?'fused':'')+'">'+content+'</div>'}).join('')+'</div>'
}
function skillCard(g,c,j,act='skillPick',shop=false){
 const d=Skills.get(c.skill),o=c.slot!==undefined?g.org[c.slot]:Skills.create(c.skill);
 const stale=!o||o.skill!==c.skill||c.slot!==undefined&&o.star>=4||c.slot===undefined&&!Skills.available(g).some(x=>x.key===c.skill);
 const title=stale?d.name:Skills.name(o),stage=c.slot!==undefined?('Lv.'+(o?.star||1)+' → '+min(4,(o?.star||1)+1)):'学习 Lv.1';
 const tag=d.branch<0?'共同技能':'分支专属';
 return tile(act+':'+j,skillBadge(d),title+' '+chip(tag,d.branch<0?'':'green'),d.desc+'<br>'+stage+(c.slot===undefined&&g.org.length>=4?' · 需遗忘一项':''),shop?(c.sold||stale?chip('不可用'):coin(c.cost)):chip(stage,'green'),'skillCard',!!(c.sold||stale||shop&&g.gold<c.cost))
}
function skillView(g,v){
 if(v==='skillLearn'){
  sheet('技能成长','Lv.'+g.level+' · 选一个技能学习或升级 · 四槽上限',slots(g,false)+'<div class="cards skillChoices">'+g.learnCards.map((c,j)=>skillCard(g,c,j)).join('')+'</div>',actions(btn('skillSkip','暂不学 · +3 金','btn alt')),'wide skillSheet');return
 }
 if(v==='skillReplace'){
  const c=g.learnContext==='shop'?g.bag[g.pendingSkill]:g.learnCards[g.pendingSkill],d=Skills.get(c.skill);
  sheet('四槽已满 · 遗忘选择','学习「'+d.name+'」前必须遗忘一个技能（原等级和融合效果不保留）。','<div class="cards skillChoices">'+g.org.map((o,i)=>tile('skillForget:'+i,slotBadge(o),Skills.name(o)+' '+chip(Skills.label(o)),Skills.describe(o),chip('遗忘','danger'),'skillCard')).join('')+'</div>',actions(btn('skillCancel','取消 · 不扣金','btn alt')),'wide skillSheet');return
 }
 if(v==='research'){
  const ps=g.labPicks||[],selected=ps.map(i=>Skills.name(g.org[i])).join(' + '),fusion=ps.length===2?Skills.fusionProfile(ps.flatMap(i=>Skills.keys(g.org[i]))):null;
  sheet('基因研究站 · 双技能融合','请选择任意两个 Lv.4 技能 · 融合后占一个槽位','<div class="researchInfo">'+(ps.length===2?'即将合鸣：'+selected+' → '+fusion.name+' · '+fusion.desc:'已选 '+ps.length+' / 2 · 保留原技能的两种攻击效果')+'</div><div class="cards skillChoices">'+g.org.map((o,i)=>tile('labPick:'+i,slotBadge(o),Skills.name(o)+' '+chip(Skills.label(o)),Skills.describe(o),chip(ps.includes(i)?'已选 ✓':o.star===4?'可融合':'未满级',ps.includes(i)?'green':''),'skillCard '+(ps.includes(i)?'selectedSkill':''),o.star!==4)).join('')+'</div>',actions(btn('labLeave','离开研究站','btn alt'),btn('labConfirm','融合为高级技能','primary',ps.length!==2)),'wide skillSheet');return
 }
}
function buildInfo(g){
 let p=g.p;return '<div class="fitting">'+outfit()+'<div><div class="infoRow"><span>生命 '+Math.ceil(p.hp)+' / '+g.maxhp+'</span><span>伤害 ×'+g.damage().toFixed(2)+'</span><span>攻速 ×'+g.rate().toFixed(2)+'</span><span>护盾 '+Math.ceil(p.shield)+'</span><span>金币 '+g.gold+'</span></div>'+slots(g,false)+'</div></div>'+
 '<div class="infoRow">'+families.map((s,i)=>g.family(i)?'<span style="color:'+colors[i]+'">'+s+' × '+g.family(i)+'</span>':'').join('')+'</div>'+
 list((g.endless?lineIcon(badge('burst','#8a59c2'),g.mod<0?'无尽模式 · '+diffs[g.diff]:'异变 · '+anomalies[g.mod][0],(g.mod>=0?anomalies[g.mod][1]+'<br>':'')+'本局通过 '+g.cleared+' 波　·　最高通过 '+profile.loopBest[g.diff]+' 波'):'')+(g.route>=0?lineIcon(heroPic(g.who,g.route),g.name+' · '+['','初生','成长','终极'][g.phase],beasts[g.who][11][g.route][1]):'')+
 (g.pet>=0?lineIcon(heroPic(g.pet),'伙伴 · '+mates[g.pet][0]+' '+star(g.petLv),mates[g.pet][1]):'')+
 g.gen.map(k=>lineIcon(badge(symbols[fam(k)],colors[fam(k)]),genes[k][0]+' '+chip(g.jam===k?'封印中':tiers[rar(k)]),genes[k][1]+(k===54?(g.quest===-2?' · 已完成':' · '+(g.kills-g.quest)+'/80'):''))).join('')+
 g.grafts.map(k=>{let e=grafts[Math.floor(k/3)][k%3];return lineIcon(pic(bossModel(Math.floor(k/3))),e[0],e[1])}).join(''))
}
function shop(g){
 let extra=[['蜜桃果','回复 46 点生命','heart'],['辣椒干','伤害 +8.2%','fire'],['厚蛋烧','生命上限 +13','egg'],['汽水','攻击速度 +7.9%','bolt']];
 let cards=g.bag.map((o,j)=>{
 if(o.skill!==undefined)return skillCard(g,o,j,'buy',true);
 let a=o.id<15?parts[o.id]:extra[o.id-15],k=o.id<15?a[4]:a[2],merge=!o.sold&&g.mergeIndex(o.id,o.star)>=0;
 return tile('buy:'+j,o.id<15?organBadge(o.id):badge(k,colors[3]),a[0]+(o.id<15?star(o.star):''),merge?'可合成 '+(o.star+1)+' 星':a[1],o.sold?chip('售罄'):coin(o.cost),'',o.sold)
 }).join('');
 let wallet='<div class="line"><b>'+coin(g.gold)+'　生命 '+Math.ceil(g.p.hp)+' / '+g.maxhp+'</b>'+btn('roll',ico('refresh')+' 换一批 '+coin(g.fee),'btn alt',g.gold<g.fee)+'</div>';
 let equipped='<div class="fitting">'+outfit()+'<div>'+wallet+'<h3>技能 '+g.org.length+' / 4　<small>学习、升级 · 满槽时遗忘旧技能</small></h3>'+slots(g,true)+'</div></div>';
 let mod=g.endless&&g.mod>=0?'<div class="modDesc"><b>'+anomalies[g.mod][0]+'</b> · '+anomalies[g.mod][1]+'</div>':'';
 sheet('技能研习商店',g.head+' 完成　·　收入 +'+g.pays+' 金',equipped+'<div class="cards store">'+cards+'</div>'+mod,actions(btn('status','查看构筑','btn alt'),btn('next',(g.rush?'迎战'+bossNames[g.order[g.round+1]]:(g.wave+1)%5===0?'选择首领':'进入第 '+(g.wave+1)+' 波'),'primary')),'wide shop')
}
function display(v){
 let g=game;cancelAnimationFrame(anim);resetInput();hideSheet();activeModal=v;seq++;lastView=v;
 if(v==='cinema'){Evolution.show(g);return}
 if(v==='play'){hideSheet();setupHUD();last=performance.now();music.volume=.32;anim=requestAnimationFrame(loop);return}
 clearTimeout(bannerID);el('banner').className='';
 if(v==='pause'||v==='status'){
 sheet(v==='pause'?'暂停'+['冒险','连战','无尽'][g.mode]:'当前构筑',g.name+'　·　'+diffs[g.diff]+'　·　'+(paint.mode())+'模式',stats(g)+(v==='pause'?'<p class="sub">返回营地后可从本波开头继续。</p>':'')+buildInfo(g),actions(btn('home',v==='pause'?'返回营地':'保存并退出','btn alt'),btn('book','图鉴','btn alt'),btn('settings',ico('gear')+'设置','btn alt'),btn('back',v==='pause'?'继续战斗':'回到商店','btn jade')),'','back');return
 }
 if(v==='shop'){shop(g);return}
 if(['skillLearn','skillReplace','research'].includes(v)){skillView(g,v);return}
 if(v==='lost'||v==='won'){
 let won=v==='won';sheet(g.endless?'无尽征途结束':won?(g.rush?'八战全胜！':'冒险通关！'):(g.rush?'连战结束':'冒险结束'),g.name+' · '+diffs[g.diff]+(won?'　已解锁 '+['金色','星光','翡翠'][g.reward]+'足迹':''),stats(g)+'<p class="sub">'+(g.endless?'本局通过 '+g.cleared+' 波　·　'+diffs[g.diff]+'最高 '+profile.loopBest[g.diff]+' 波':g.rush?'已击败 '+(won?8:g.round)+' 位首领':('收集金果 '+g.finds+' 颗　·　击败首领 '+(won?4:g.grafts.length)+' 位'))+'</p>'+buildInfo(g),actions(btn('home','回到营地','btn alt'),won&&!g.rush?btn('extend','转入无尽','btn jade'):'',btn('again',ico('paw')+'再来一局','primary')));return
 }
 let title='',sub='',body='',foot='',cls='';
 if(v==='replace'){
 let k=g.pending;
 sheet('选择替换的基因','装入「'+genes[k][0]+'」前，需要腾出 1 个槽位。',list(g.gen.map((id,j)=>btn('swap:'+j,badge(symbols[fam(id)],colors[fam(id)])+'<div><b>'+genes[id][0]+' · '+families[fam(id)]+'</b><p>'+genes[id][1]+'</p></div>'+chip('替换'),'read')).join('')),actions(btn('cancelSwap','重新选择','btn alt')));return
 }
 if(v==='grow'){title='成长升级';sub='Lv.'+g.level+'　·　选择一项本局加成'}
 if(v==='evolve'){title=['选择进化分支','二阶蜕变','终极进化'][g.phase];sub='Lv.'+g.level+'　·　'+(g.phase?'沿当前路线进化，强化天赋，可学习分支专属技能。':g.rush?'连战 8 场，起始 3 个 Lv.2 技能，下一战对手为'+bossNames[g.foe]+'。':'选择路线，解锁两项该分支专属技能；10、15 级继续进化。')}
 if(v==='gene'){
 title=g.prismatic?'虹彩突变':'基因突变';sub='选择 1 枚基因　·　已装 '+g.gen.length+' / 6　·　'+coin(g.gold);
 let price=g.has(58)?0:2;
 foot=actions(btn('skip','跳过 +5 金','btn alt'),btn('geneRoll',g.free?ico('refresh')+' 刷新 '+coin(price):'已刷新','btn jade',!g.free||g.gold<price))}
 if(v==='anomaly'){title='选择本章异变';sub='第 '+(g.wave+1)+'–'+(g.wave+5)+' 波　·　异变持续 5 波，下章重新选择。'}
 if(v==='legacy'){title='无尽蜕变';sub='击败'+bossNames[g.foe]+'　·　选择一项本局可叠加的提升。'}
 if(v==='gate'){title='选择首领';sub=worlds[g.bossId]+'　·　第 '+(g.wave+1)+' 波　·　'+(g.heat?'强化首领，警惕额外斩击和弹幕':'挑选一位对手');foot=actions(btn('back','返回商店','btn alt'))}
 if(v==='boss'){title=g.last?'胜利的馈赠':'首领器官移植';sub=bossNames[g.foe]+' 已击败　·　'+(g.last?'选择一种足迹奖励。':'移植不占技能和基因槽。')}
 if(v==='road'){title='岔路口';sub='挑选下一处目的地，然后前往商店。'}
 if(v==='pet'){title='伙伴孵化';sub='带上一只伙伴，选择同一只可以让它进化。'}
 body='<div class="cards '+(g.opts.length===2?'duo':g.opts.length===1?'solo':'')+'">'+g.opts.map((i,j)=>{
 let a='select:'+i,tag='';switch(v){
 case 'grow':return tile(a,badge(growth[i][2],colors[i]),growth[i][0],growth[i][1]);
 case 'evolve':return tile(a,heroPic(g.who,i),beasts[g.who][11][i][0],beasts[g.who][11][i][1]+'<br>专属技能：'+Skills.book.filter(d=>d.who===g.who&&d.branch===i).map(d=>d.name).join(' · '),chip(g.phase?'确认进化':'选择路线','green'));
 case 'gene':{let f=fam(i),n=min(6,g.family(f)+1);tag=chip(families[f]+' '+n+' · '+tiers[rar(i)]);return tile(a,badge(symbols[f],colors[f]),genes[i][0],genes[i][1]+(n%2?'':'<br>共鸣 · '+bonds[f][n/2-1]),tag,'rare'+rar(i))}
 case 'anomaly':return tile(a,badge(anomalies[i][2],colors[i]),anomalies[i][0],anomalies[i][1],chip('持续 5 波','green'));
 case 'legacy':return tile(a,badge(legacy[i][2],colors[i]),legacy[i][0],legacy[i][1],chip('可叠加','green'));
 case 'gate':return tile(a,pic(bossModel(i)),bossNames[i],tactics[i]+(g.heat>0?'<br><b>奖励 · 无尽蜕变</b>':g.wave===19&&!g.endless?'<br><b>奖励 · 新足迹</b>':'<br><b>移植 · '+grafts[i].map(o=>o[0]).join(' / ')+'</b>'),chip('挑战',j?'green':''),'foe');
 case 'boss':return tile(a,g.last?badge('star',['#e09010','#ac61e0','#29ad8b'][i]):pic(bossModel(g.foe)),...(g.last?trails:grafts[g.foe])[i],chip(g.last?(profile.unlocked.includes(i)?'已拥有':'解锁'):'移植'));
 case 'road':return tile(a,badge(roads[i][2],colors[i%6]),roads[i][0],roads[i][1]);
 case 'pet':return tile(a,heroPic(i),mates[i][0],mates[i][1],chip(g.pet===i?'进化':'选择'));
 }}).join('')+'</div>';
 if(v==='evolve'&&!g.phase&&g.rush)body+='<div class="kit">'+g.org.map(o=>'<span>'+organBadge(o.id)+Skills.name(o)+star(o.star)+'</span>').join('')+'</div>';
 sheet(title,sub,body,foot,cls)
}

function confirmReplace(cp,extend=false){
 let name=extend?'转入无尽':['新冒险','新连战','新无尽'][profile.mode];
 activeModal='overwrite';
 sheet(name,'',list(lineIcon(heroPic(cp.who,cp.route),beasts[cp.who][0]+' · '+progressText(cp),'继续将覆盖这份存档，其他模式的进度会保留。')),actions(btn('close','取消','btn alt'),btn(extend?'extendOk':'new',name,'btn')),'narrow','close')
}
