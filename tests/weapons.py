"""Playwright touch shop, saved inventory and actual battle weapon pixels.
Run with a page URL (or local index.html), with NO_WEBGL=1 for 2D fallback."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, sys

root = Path(__file__).resolve().parents[1]
source = sys.argv[1] if len(sys.argv)>1 else str(root/'index.html')
url = source if '://' in source else Path(source).resolve().as_uri()
opts = {'args':['--disable-webgl' if os.getenv('NO_WEBGL') else '--enable-unsafe-swiftshader','--no-sandbox'],
        'executable_path':os.getenv('CHROMIUM_PATH')}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):
    opts['proxy']={'server':os.environ['HTTPS_PROXY']}
out=os.getenv('SHOTS')

with sync_playwright() as pw:
    browser=pw.chromium.launch(**opts)
    p=browser.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,
                       device_scale_factor=1,ignore_https_errors=url.startswith('https'))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def tap(key):
        p.tap('[data-do="'+key+'"]',timeout=12000)
    def capture(key):
        if out:
            p.screenshot(path=str(Path(out)/('weapons-'+key+'.png')))
    p.goto(url)
    assert '3.1' in p.title(),p.title()
    # All renderer measurements use manual frames, including on slow software
    # GL. Stop the loop synchronously after the real touch click handler.
    stop_loop="""document.addEventListener('click',()=>cancelAnimationFrame(anim))"""
    p.evaluate(stop_loop)
    tap('start')
    p.wait_for_function("game?.view==='play'")
    mode=p.evaluate("""()=>{cancelAnimationFrame(anim);return paint.mode()}""")
    assert mode==('兼容' if os.getenv('NO_WEBGL') else '3D'),mode
    # Freeze only the fixture setup. Every purchase uses an actual touch.
    p.evaluate("""()=>{game.gold=120;game.rollShop();game.go('shop')}""")
    assert p.locator('.weaponStock .weaponCard').count()==3
    skill_ids=p.evaluate('game.org.map(o=>o.skill)')
    tap('weaponBuy:0')
    assert p.evaluate('game.weapons.length===2&&game.gold===110')
    assert '2/3' in p.locator('.setLine.active').inner_text()
    tap('roll')
    tap('weaponBuy:0')
    assert '3/3' in p.locator('.setLine.active').inner_text()
    assert p.locator('.weaponCard:disabled').count()==3
    tap('weaponUp:1')
    tap('weaponInfo:1')
    tap('weaponUp:1')
    tap('weaponUp:1')
    assert p.locator('[data-do="weaponUp:1"]').is_disabled()
    assert p.evaluate('game.weapons[1].star===4&&game.gold===58')
    capture('shop')
    tap('shopTab:1')
    assert p.evaluate('game.org.map(o=>o.skill)')==skill_ids
    tap('shopTab:0')
    before=p.evaluate('[game.weapons,game.gold,game.armory]')
    p.set_viewport_size({'width':390,'height':844})
    p.reload()
    p.evaluate(stop_loop)
    tap('resumeRun')
    p.wait_for_function("game?.view==='shop'")
    assert p.evaluate('[game.weapons.map(o=>[o.id,o.star]),game.gold,game.armory]')==[
        [[o['id'],o['star']] for o in before[0]],before[1],before[2]]
    capture('rotated')
    tap('weaponInfo:1')
    tap('weaponSell:1')
    assert p.evaluate('game.weapons.length===2&&game.gold===82')
    assert '2/3' in p.locator('.setLine.active').inner_text()
    tap('next')
    p.wait_for_function("game.view==='play'")
    p.evaluate("cancelAnimationFrame(anim)")
    p.set_viewport_size({'width':844,'height':390})
    p.wait_for_function('innerWidth===844&&innerHeight===390')
    # All nine meshes tested in the production renderer, with four skill
    # slots still occupied. The camera, targets and animation time are fixed.
    result=p.evaluate("""async()=>{
      const g=game;g.en=[];g.shots=[];g.allies=[];g.fx=[];g.t=.15;
      g.org=[0,1,2,3].map(i=>Skills.create(g.who*10+i,4));
      await sprite(beastId(g.who),g.route).decode();
      const c=document.createElement('canvas');c.width=844;c.height=390;
      const q=c.getContext('2d',{willReadFrequently:true});
      function frame(){
        paint.render(g);
        q.clearRect(0,0,844,390);
        for(const id of ['models','effects']){
          if(id==='models'&&paint.mode()!=='3D')continue;
          q.drawImage(el(id),0,0,844,390)
        }
        return new Uint32Array(q.getImageData(0,0,844,390).data.buffer)
      }
      function diff(a,b){
        let n=0;for(let j=0;j<a.length;j++)if(a[j]!==b[j])n++;
        return n
      }
      const changes=[];
      for(let i=0;i<9;i++){
        if(i%3===0)g.weapons=[];
        const bare=frame();
        g.weapons.push({id:i,star:4,cd:0});
        const full=frame();changes.push(diff(full,bare));
      }
      for(const d of Weapons.book){
        g.weapons=[{id:d.id,star:4,cd:0}];g.en=[];
        g.spawn(5,false,g.p.x+80,g.p.y);
        Weapons.update(g,.02);g.t+=.12;frame()
      }
      return {mode:paint.mode(),changes}
    }""")
    assert result['mode']==mode,result
    assert min(result['changes'])>48,result
    assert not errors,errors[:4]
    print('PASS 844×390 + rotated 390×844 shop touch, buy/roll/upgrade/slot limit, 2/3 & 3/3 sets, save reload, sale, next wave and all weapon models',result)
    browser.close()
