"""3.2 weapon poses, shapes and live set procs. SHOTS writes a preview sheet.
Run with NO_WEBGL=1 for 2D or omit it for 3D. CHROMIUM_PATH selects Chromium.
"""
from pathlib import Path
import os, sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = sys.argv[1] if len(sys.argv)>1 else str(root/'index.html')
url = source if '://' in source else Path(source).resolve().as_uri()
fallback = bool(os.getenv('NO_WEBGL'))
opts = dict(executable_path=os.getenv('CHROMIUM_PATH'),
            args=['--no-sandbox','--disable-webgl' if fallback else '--enable-unsafe-swiftshader'])
if url.startswith('https') and os.getenv('HTTPS_PROXY'):
    opts['proxy']={'server':os.environ['HTTPS_PROXY']}

checks = """async()=>{
 cancelAnimationFrame(anim);
 const mode=paint.mode(), g=game, fail=[];
 const canvas=document.createElement('canvas');canvas.width=844;canvas.height=390;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const poses=[],upgrades=[],frames=[new Set(),new Set(),new Set()];
 const check=(pass,...msg)=>{if(!pass)fail.push(msg)};
 function frame(){
  paint.render(g);
  c.resetTransform();c.clearRect(0,0,844,390);
  c.drawImage(el(mode==='3D'?'models':'effects'),0,0,844,390);
  return new Uint32Array(c.getImageData(0,0,844,390).data.buffer)
 }
 function diff(a,b){
  let n=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i])n++;
  return n
 }
 function sample(quality){
  c.resetTransform();c.clearRect(0,0,844,390);
  c.translate(370-g.p.x,200-g.p.y);
  const m=c.getTransform().toString();
  WeaponFX.draw(c,g,quality);
  for(const q of g.shots)if(!q.bad)check(WeaponFX.shot(c,q,quality),'missing shot',q.armId);
  check(c.getTransform().toString()===m&&c.globalAlpha===1,'leak');
  const data=c.getImageData(0,0,844,390).data;
  let n=0,sum=0;
  for(let i=3;i<data.length;i+=4)if(data[i]>55){n++;sum+=i}
  check(n>30,'missing effect',quality,n);
  return n+'/'+sum
 }
 function reset(id){
  g.clear();g.t=1;g.p.ifr=10;g.pulses=[];g.org=[];g.spawnDelay=100;
  g.swing=g.cast=g.emerge=0;g.shake=0;g.weapons=[{id,star:1,cd:0}];
  Weapons.reset(g);
 }
 function target(offset){
  const e=g.spawn(5,false,g.p.x+offset,g.p.y);e.hp=e.max=10000;e.speed=0;
  return e
 }
 await Promise.all([sprite(beastId(g.who),g.route).decode(),sprite(5).decode()]);
 for(const d of Weapons.book){
  reset(d.id);
  const o=g.weapons[0];o.cd=0;
  Weapons.update(g,.02);
  check(!g.shots.length&&!g.fx.length&&o.cd===0,'miss',d.name);
  let idle=frame();
  for(let i=2;i<=4;i++){
   o.star=i;
   const next=frame(),delta=diff(next,idle);
   upgrades.push(delta);check(delta>12,'upgrade',d.name,i,delta);
   idle=next
  }
  // Fixed camera, clock and body. Isolate socket animation from attack FX.
  g.pulses[4]=g.t-.105;
  const change=diff(frame(),idle);poses.push(change);
  check(change>12,'static',d.name,change);
  g.pulses=[];
  const e=target(103);target(162);target(230);
  o.cd=.09;frame();
  sample(1);
  o.cd=0;Weapons.update(g,.02);
  check(g.pulses[4]===g.t&&o.cd>0&&g.fx.some(f=>f.armFX==='strike'&&f.id===d.id),'strike',d.id);
  if(d.id===7)check(g.fx.filter(f=>f.armFX==='arc').length===3,'chain');
  for(let i=0;i<4;i++)g.update(.02,{x:0,y:0});
  frame();
  for(let q=0;q<3;q++)frames[q].add(sample(q));
  for(let i=0;i<6;i++)g.update(.02,{x:0,y:0});
  check(e.hp<10000,'damage',d.name);
  if(![1,4,7].includes(d.id))check(g.fx.some(f=>f.armFX==='hit'&&f.id===d.id),'hit',d.id);
 }
 for(let set=0;set<3;set++)for(let count=2;count<=3;count++){
  reset(set*3);
  g.weapons=Array.from({length:count},(_,i)=>({id:3*set+i,star:4,cd:3}));
  const e=target(81);
  for(let k=0;k<4;k++){
   if(k===3&&set===1)for(let i=0;i<5;i++)g.fire(e,0,2,8,{bad:true});
   g.weapons[k%count].cd=0;Weapons.update(g,.02);
   check(g.weaponBeats[set]===(k+1)%4,'beat',set,count,k)
  }
  const events=k=>g.fx.filter(x=>x.armFX===k);
  if(!set){
   const f=events('forge'),zones=g.circles.filter(z=>z.k===12);
   check(f.length===(count===3?3:1)&&f.every((a,i)=>a.r===zones[i].r&&a.delay===zones[i].wait),'forge',count);
   for(let i=0;i<26;i++)g.update(.02,{x:0,y:0});
   check(g.circles.every(z=>z.k!==12),'fire delays')
  }
  if(set===1)check(events('tide').length===1&&events('break').length===(count===3?3:0)&&!!e.freeze===(count===3),'ice',count);
  if(set===2)check(events('gate').length===2&&g.shots.filter(q=>q.armId===9).length===2&&events('orbit').length===count-2,'orbit',count);
  frame();
  for(let q=0;q<3;q++)sample(q)
 }
 return {mode,fail,poses,minUpgrade:Math.min(...upgrades),masks:frames.map(x=>x.size)}
}"""

gallery = """()=>{
 const g=game;g.org=[];g.route=-1;g.phase=0;g.gen=[];g.grafts=[];
 const sheet=document.createElement('canvas');sheet.width=840;sheet.height=1200;
 const c=sheet.getContext('2d');
 const source=document.createElement('canvas');source.width=360;source.height=300;
 const palette=['#ffa67b','#74e1f5','#d2b0ff'];
 function label(s,x,y,size,color,align='left'){
  c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.textAlign=align;c.fillText(s,x,y)
 }
 c.fillStyle='#102432';c.fillRect(0,0,840,1200);
 label('怪兽大暴走   /   武器图鉴',32,52,29,'#ffda7a');
 label('3.2     ·     装备预览',810,49,18,'#d5e7ee','right');
 for(let level=1;level<=4;level++)label('Lv. '+level,137+level*151,101,20,'#e6fcff','center');
 for(const d of Weapons.book){
  const y=116+d.id*119,color=palette[d.set];
  c.fillStyle=['#422f36','#163c50','#353052'][d.set];c.beginPath();c.roundRect(24,y,792,113,12);c.fill();
  label(Weapons.sets[d.set].name,49,y+45,17,color);
  label(d.name,48,y+81,24,'#f4fcff');
  for(let star=1;star<=4;star++){
   g.weapons=[{id:d.id,star}];
   Models.preview(source,g);
   c.drawImage(source,0,9,104,126,137+star*151-47,y,93,113)
  }
 }
 const dst=document.createElement('div');dst.id='weaponSheet';
 dst.style='display:block;position:fixed;inset:0;z-index:99999;background:#102432';
 dst.append(sheet);document.body.append(dst)
}"""

with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,
                 device_scale_factor=1,ignore_https_errors=url.startswith('https'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.evaluate("document.addEventListener('click',()=>cancelAnimationFrame(anim))")
    p.tap('[data-do="start"]')
    p.wait_for_function("game?.view==='play'")
    result=p.evaluate(checks)
    print(result)
    assert result['mode']==('兼容' if fallback else '3D')
    assert not result['fail'] and result['masks']==[9,9,9]
    if os.getenv('SHOTS'):
        p.set_viewport_size({'width':840,'height':1200})
        p.evaluate(gallery)
        p.screenshot(path=str(Path(os.environ['SHOTS'])/'arms32.png'))
    assert not errors,errors
    print('PASS 36 live weapon models, 9 poses, 3 FX tiers, real impacts and all 2/3 piece set procs')
    b.close()
