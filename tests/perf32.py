"""Presented frame intervals and main-thread submission times, not phone GPU timings.
Use BASE_31=path/to/checkout for a same-scene historical reference.
"""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
measure="""async ([n,level])=>{
 cancelAnimationFrame(anim);
 window.sceneSeed=7321;
 const g=game=new Run(5,2,bridge);g.phase=2;g.route=0;g.level=12;g.wave=8;g.start();
 cancelAnimationFrame(anim);
 g.en=[];g.spawnDelay=30;g.hazard=9;g.p.ifr=200;g.t=2.8;g.timer=25;
 g.org=[50,51,52,53].map(i=>Skills.create(i,4));
 if(!Skills.fuse(g,0,1)||!Skills.fuse(g,1,2))throw Error('fixture');
 g.org.push(...[54,55].map(i=>Skills.create(i,3)));
 g.org.forEach((o,i)=>o.cd=.21+i*.14);
 g.weapons=[3,4,5].map((id,i)=>({id,star:4,cd:.16+i*.17}));g.weaponBeats[1]=3;
 for(let i=0;i<n;i++){
  let a=i*2.4,r=119+i%13*18,m=g.spawn([5,6,7,8,9][i%5],i===2,g.p.x+cos(a)*r,g.p.y+sin(a)*r*.73);
  m.hp=m.max=20000
 }
 profile.quality=level;profile.shake=0;
 await Promise.all([fields[1],sprite(beastId(5),0),...[5,6,7,8,9].map(i=>sprite(i))].map(i=>i.decode()));
 el('banner').className='';setupHUD();paint.change();
 const cost=[],deltas=[];let previous,peak=0;
 for(let i=-6;i<60;i++){
  let now=await new Promise(requestAnimationFrame),start=performance.now();
  g.update(.02,{x:.2,y:.23});paint.render(g);if(i%3===0)hud();
  let elapsed=performance.now()-start;
  if(i>=0){cost.push(elapsed);deltas.push(now-previous)}
  previous=now;peak=Math.max(peak,g.shots.length)
 }
 const percentiles=a=>{a.sort((x,y)=>x-y);return [a[29],a[56]].map(v=>+v.toFixed(2))};
 return {mode:paint.mode(),rotated:gameScreen.rotated,enemies:g.en.length,hits:g.hits,shots:peak,quality:paint.quality?.(),
    fps:+(60000/deltas.reduce((a,b)=>a+b,0)).toFixed(2),interval_ms:percentiles(deltas),submit_ms:percentiles(cost)}
}"""

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-webgl'])
    bases=[(root,'3.2')]
    if os.getenv('BASE_31'): bases.insert(0,(Path(os.environ['BASE_31']).resolve(),'3.1'))
    if os.getenv("REVERSE"):bases.reverse()
    for folder,version in bases:
        p=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=1)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.add_init_script('window.sceneSeed=7321;Math.random=()=>((window.sceneSeed=(Math.imul(window.sceneSeed,1664525)+1013904223)>>>0)/4294967296)')
        p.goto((folder/'index.html').as_uri())
        assert version in p.title()
        p.tap('[data-do=start]')
        p.wait_for_function("game?.view==='play'")
        p.evaluate('cancelAnimationFrame(anim)')
        for w,h,n,level in [(844,390,36,1),(390,844,99,2),(390,844,99,0)]:
            if level==0 and version=='3.1':continue
            p.set_viewport_size({'width':w,'height':h})
            p.wait_for_function('rotated=>gameScreen.rotated===rotated',arg=w<h)
            data=p.evaluate(measure,[n,level])
            print(version,w,h,json.dumps(data,ensure_ascii=False),flush=True)
            assert data['hits'] and data['enemies']==n and not errors,(data,errors)
            if version=='3.2':assert data['quality']==min(1,level),data
        if version=='3.2':
            budget=p.evaluate("""()=>{
               profile.quality=2;
               const check=(n,ms)=>{for(let i=0;i<n;i++)paint.frameBudget(ms);paint.render(game);return paint.quality()};
               return [check(50,16),check(8,60),check(6,60),check(47,16),check(1,16),profile.quality]
            }""")
            assert budget==[1,1,0,0,1,2],budget
            print('PASS dense-wave budget, recovery and saved quality unchanged',budget)
        p.context.close()
    b.close()
