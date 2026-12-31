"""Compare 3.1 and 3.2 through real entry buttons in fresh isolated contexts.
BASE_31 is optional, points at a pristine 3.1 checkout; SHOTS is the output directory.
Only target placement, equipment, clocks and initial health are controlled.
"""
from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get('SHOTS','/tmp/mr32-frames'))
OUT.mkdir(exist_ok=True,parents=True)
scenes = [('weapon',.16),('hammer',.16),('star',.24),('moon',.39),('polaris',.23),
          ('lotus',.63),('hourglass',.29),('aegis',.44),('kite',.12),('hero',.13),('boss',.22)]
fixture = """async ([scene,seconds])=>{
 const spec={weapon:[0,0],hammer:[5,1],star:[9,2],boss:[5,1],hero:[0,0]};
 let who=spec[scene]?.[0]??5,set=spec[scene]?.[1]??1,route=0,pair=null;
 if(!spec[scene]){
  search:for(let h=0;h<13;h++)for(let r=0;r<3;r++){
   const avail=Skills.eligible({who:h,route:r});
   for(const a of avail)for(const b of avail)if(a.key<b.key&&Skills.fusionProfile([a.key,b.key]).style===scene){
     who=h;route=r;pair=[a.key,b.key];break search
   }
  }
  if(!pair)throw Error(scene)
 }
 const boss=scene==='boss';
 cancelAnimationFrame(anim);
 let g=game=new Run(who,1,bridge);g.route=route;g.phase=2;g.level=12;
 g.wave=boss?10:8;g.foes[1]=5;g.start();cancelAnimationFrame(anim);
 const p=g.p;g.en=[];g.allies=[];g.timer=boss?42:21;g.spawnDelay=30;g.t=3.1;p.ifr=10;
 g.shots=[];g.hazard=10;g.fx=[];g.texts=[];g.impacts=[];g.pulses=[];g.field.nextSite=g.field.nextItem=90;
 g.org=pair?pair.map(i=>Skills.create(i,4)):[0,1,2,3].map(i=>Skills.create(who*10+i,3));
 if(pair&&!Skills.fuse(g,0,1))throw Error('fusion');
 const casting=scene==='hero';
 if(!casting&&!pair)g.org.forEach(o=>o.cd=50);
 g.weapons=[0,1,2].map(i=>({id:set*3+i,star:4,cd:pair||casting?40:0}));
 g.weaponBeats[set]=3;
 if(boss){
   const e=g.boss;e.act=.65;e.x=p.x+229;e.y=p.y-12;g.en.push(e);g.t=6;
   g.beam({x:p.x-350,y:p.y+135},-.21,28,15,1.1,695);
   g.warn(e,{x:p.x-112,y:p.y-98},89,20)
 }
 const range=pair?157:scene==='hammer'?101:133;
 for(let i=0;i<(boss?52:7);i++){
   const a=i*2.4,rx=i?boss?180+i*5:77+i*6:0;
   const m=g.spawn([5,6,8,23][i%4],boss&&i===0,p.x+(boss?0:range)+rx*cos(a),p.y+rx*.59*sin(a));
   m.hp=m.max=20000;m.act=8;m.speed=0;
   if(boss&&i===0){m.x=p.x-176;m.y=p.y+57}
 }
 if(scene==='aegis')for(let i=0;i<3;i++)g.fire({x:p.x-158,y:p.y+i*24-25},0,1,3,{bad:true});
 if(boss)g.radial(g.boss,12,9,9,{bad:true,v:180});
 await Promise.all([fields[g.bossId],sprite(beastId(who),route),...g.en.map(m=>sprite(m.id))].map(i=>i.decode()));
 el('banner').className='';setupHUD();paint.change();
 for(let f=0;f<Math.round(seconds*100);f++)g.update(.01,{x:0,y:0});
 hud();paint.render(g);el('banner').className='';
 return {scene,who,route,skills:g.org.map(Skills.name),hits:g.hits,effects:g.fx.length,n:g.en.length,mode:paint.mode(),quality:paint.quality?.()}
}"""
def run(browser,url,version):
    out=OUT/version
    out.mkdir(exist_ok=True)
    mobile={'width':844,'height':390}
    p=browser.new_page(viewport=mobile,has_touch=True,is_mobile=True,device_scale_factor=1)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("let rng32=3589;Math.random=()=>((rng32=(Math.imul(rng32,1664525)+1013904223)>>>0)/4294967296)")
    p.goto(url)
    assert version in p.title()
    p.tap('[data-do=start]')
    p.wait_for_function("game?.view==='play'")
    p.evaluate("cancelAnimationFrame(anim);profile.shake=0;profile.quality=2")
    report=[]
    for key,time in scenes:
        result=p.evaluate(fixture,[key,time])
        report.append(result)
        assert result['n'] and (result['effects'] or result['hits']),result
        p.screenshot(path=out/(key+'.png'))
    for w,h,key,time in [(390,844,'moon',.41),(667,250,'hammer',.14),(932,430,'boss',.22)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_function('w=>gameScreen.width===w',arg=max(w,h))
        p.evaluate(fixture,[key,time])
        assert p.evaluate("gameScreen.rotated")==(w<h)
        p.screenshot(path=out/(str(w)+'-'+key+'.png'))
    p.context.close()
    assert not errors,errors[:5]
    (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(version,len(report),'combat scenes, 4 viewport sizes, no browser errors',flush=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--disable-webgl'])
    if os.getenv('BASE_31'):
        run(browser,(Path(os.environ['BASE_31']).resolve()/'index.html').as_uri(),'3.1')
    if not os.getenv('ONLY_BASE'):
        run(browser,os.getenv('GAME_URL',(ROOT/'index.html').as_uri()),'3.2')
    browser.close()
