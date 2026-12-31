"""3.2 hero skill art on a real game URL or file. CHROMIUM_PATH selects Chromium.
Set SHOTS to an existing directory to capture full game frames. NO_WEBGL=1 for 2D.
"""
from pathlib import Path
import os
import sys
from playwright.sync_api import sync_playwright

source = sys.argv[1] if len(sys.argv)>1 else str(Path(__file__).resolve().parents[1]/'index.html')
url = source if '://' in source else Path(source).resolve().as_uri()
out = os.getenv('SHOTS')
opts = {'executable_path':os.getenv('CHROMIUM_PATH'),
        'args':['--no-sandbox','--disable-webgl' if os.getenv('NO_WEBGL') else '--enable-unsafe-swiftshader']}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):
    opts['proxy'] = {'server':os.environ['HTTPS_PROXY']}

# Real Run, cast and update paths. Remove unrelated passives, waves and weapon fire.
setup = """()=>{
 cancelAnimationFrame(anim);
 window.heroFixture=(keys,lv=4,targets=null)=>{
  const def=Skills.get(keys[0]),route=keys.map(k=>Skills.get(k).branch).find(b=>b!==-1)??-1;
  const g=new Run(def.who,1,{skillSystem:true,view(){},save(){},sound(){},note(){},trail:-1,discover(){}});
  g.start();g.en=[];g.weapons=[];g.spawnDelay=12;g.p.hp-=8;g.p.ifr=10;
  g.route=route;g.phase=route<0?0:2;
  g.org=keys.map(k=>Skills.create(k,lv));
  for(const [x,y] of targets||[[131,-14],[225,-32],[277,18],[187,45],[170,-79]]){
   const e=g.spawn(5,false,g.p.x+x,g.p.y+y);
   e.max=e.hp=2000;e.speed=0
  }
  if(def.type==='reflect')g.fire({x:g.p.x,y:g.p.y-78},1,2,7,{bad:true});
  g.org.forEach((o,i)=>Skills.cast(g,o,.02,i));
  return g
 };
 window.heroSteps=(g,n)=>{
  for(let j=0;j<n;j++)g.update(.02,{x:0,y:0})
 }
}"""
checks = """()=>{
 const canvas=document.createElement('canvas'),w=canvas.width=438,h=canvas.height=284;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 const signatures=[new Map(),new Map(),new Map()],types=new Set(),errors=[];
 let rendered=0,least=Infinity,bombs=0,later=0;
 function sample(g,q){
  c.resetTransform();c.clearRect(0,0,w,h);
  c.translate(148,h*.5);c.scale(.445,.445);c.translate(-g.p.x,-g.p.y);
  c.lineCap='round';c.lineJoin='round';const m=c.getTransform().toString();
  HeroFX.ground(c,g,q);HeroFX.draw(c,g,q);
  for(const shot of g.shots)if(shot.heroFX&&!HeroFX.shot(c,shot,q))errors.push('shot fell through');
  if(c.getTransform().toString()!==m||c.globalAlpha!==1)errors.push('canvas state leaked');
  // Compare occupied pixels only. Recolouring identical geometry cannot pass.
  const data=c.getImageData(0,0,w,h).data;
  let total=0,sum=0;
  for(let i=3;i<data.length;i+=4)if(data[i]>61){total++;sum+=i}
  rendered++;
  return [total,sum]
 }
 for(const d of Skills.book){
  types.add(d.type);
  const g=heroFixture([d.key]);
  if(!(g.org[0].cd>0))errors.push(d.name+' failed to cast');
  if(![...g.shots,...g.fx,...g.circles,...g.allies].some(e=>e.heroFX?.key===d.key))errors.push(d.name+' missing art');
  if(d.type==='reflect'&&(!g.fx.some(e=>e.action==='parry')||!g.shots.some(e=>e.heroFX)))errors.push(d.name+' counter');
  if(d.type==='meteor'){
   const target=g.dense(),z=g.circles[0];
   if(target.x!==z.x||target.y!==z.y)errors.push(d.name+' strike location')
  }
  heroSteps(g,6);
  const state=()=>JSON.stringify([g.p,g.en,g.circles,g.shots,g.fx,g.allies,g.t]);
  const before=state();
  for(let q=0;q<=2;q++){
   const [total,sum]=sample(g,q),id=total+'/'+sum;
   least=Math.min(least,total);
   if(total<20)errors.push(d.name+' too faint '+q);
   if(signatures[q].has(id))errors.push([d.name,signatures[q].get(id),'same mask',q]);
   signatures[q].set(id,d.name)
  }
  if(before!==state())errors.push(d.name+' draw modified combat');
  if(d.type==='bomb'){
   if(g.fx.some(e=>e.action==='bomb'))errors.push(d.name+' premature impact');
   heroSteps(g,10);
   if(!g.fx.some(e=>e.action==='bomb'))errors.push(d.name+' missing impact');
   sample(g,2);bombs++
  }
  if(['meteor','trap','volcano'].includes(d.type)){
   heroSteps(g,25);
   if(!g.fx.some(e=>e.action==='delay'&&e.zone.t<e.zone.duration))errors.push(d.name+' strike missing');
   for(let q=0;q<=2;q++)if(sample(g,q)[0]<20)errors.push(d.name+' strike too faint');
   later++
  }
 }
 if(HeroFX.shot(c,{bad:true},1)||HeroFX.shot(c,{},1))errors.push('foreign projectile replaced');
 return {errors,rendered,least,bombs,later,types:types.size,masks:signatures.map(x=>x.size)}
}"""
capture="""async({keys,ticks,quality,targets})=>{
 const g=game=heroFixture(keys,4,targets);
 profile.calmFx=false;profile.quality=quality;
 heroSteps(g,ticks);setupHUD();
 await Promise.all([sprite(beastId(g.who),g.route).decode(),sprite(5).decode()]);
 paint.render(g);
 return [paint.mode(),paint.quality(),g.org.map(Skills.name)]
}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':844,'height':390},device_scale_factor=1,is_mobile=True,
                 has_touch=True,ignore_https_errors=url.startswith('https'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(15000)
    p.goto(url)
    assert '3.3' in p.title()
    p.evaluate("document.addEventListener('click',()=>cancelAnimationFrame(anim))")
    p.tap('[data-do="start"]')
    p.wait_for_function("game?.view==='play'")
    p.evaluate(setup)
    result=p.evaluate(checks)
    print(result,flush=True)
    assert result['types']==29 and result['bombs']==5 and result['later']==15
    assert not result['errors'],result['errors']
    targets=[[138,-15],[204,-55],[265,11],[181,73],[265,105],[-184,59],[-139,-98],[89,-128]]
    for name,keys,ticks,q in [
        ('breath',[0],6,2),('saber',[84],6,1),('frost',[51,50],7,2),
        ('meteor',[91],17,2),('eruption',[6],19,2),('beam',[68],7,1),
        ('spiral',[106,102],7,2),('trap',[122,123],16,2),('summon',[125,120],7,1),
        ('swirl',[88,80],7,1),('reduced',[51,50],7,0)]:
        result=p.evaluate(capture,{'keys':keys,'ticks':ticks,'quality':q,'targets':targets})
        assert result[1]==q,result
        if out:
            p.screenshot(path=str(Path(out)/('hero-'+name+'.png')))
    assert not errors,errors[:5]
    print('PASS',result[0], '844x390 touch start, 130 skills, 29 behaviours, 3 quality tiers, combat state intact')
    b.close()
