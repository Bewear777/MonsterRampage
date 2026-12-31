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
    assert '3.3' in p.title(),p.title()
    # All renderer measurements use manual frames, including on slow software
    # GL. Stop the loop synchronously after the real touch click handler.
    stop_loop="""document.addEventListener('click',()=>cancelAnimationFrame(anim))"""
    p.evaluate(stop_loop)
    tap('start')
    p.wait_for_function("game?.view==='play'")
    mode=p.evaluate("""()=>{cancelAnimationFrame(anim);return paint.mode()}""")
    assert mode==('兼容' if os.getenv('NO_WEBGL') else '3D'),mode
    # Real touch decisions. Only shorten fixture boss fights, never fake the
    # reward: damage passes through actual hit/update and wave settlement.
    assert p.evaluate('game.weapons.length===1&&game.weapons[0].star===1')
    starter=p.evaluate('game.weapons.map(o=>[o.id,o.star])')
    skill_ids=p.evaluate('game.org.map(o=>o.skill)')
    def defeat(wave):
        p.evaluate(f"""()=>{{cancelAnimationFrame(anim);game.wave={wave};game.xp=0;game.start();cancelAnimationFrame(anim);game.en=[game.boss];game.spawnDelay=100;game.t=20;game.boss.hp=1;game.boss.guard=0;game.p.ifr=9;game.hit(game.boss,200,7);game.update(.02,{{x:0,y:0}})}}""")
        assert p.evaluate("game.view==='weaponLoot'")
        assert p.get_by_text('首领掉落武器！',exact=True).is_visible()
        assert p.locator('.lootReveal .lootQuality').is_visible()
    def settle():
        p.wait_for_function("game?.view==='boss'")
        tap('select:0')
        p.wait_for_function("game?.view==='shop'")
    defeat(5)
    loot=p.evaluate('[game.weaponLoot.id,game.weaponLoot.star,game.gold]')
    capture('loot')
    p.set_viewport_size({'width':390,'height':844})
    p.reload();p.evaluate(stop_loop);tap('resumeRun')
    assert p.evaluate('[game.weaponLoot.id,game.weaponLoot.star,game.gold]')==loot
    tap('lootEquip');settle()
    assert p.evaluate('game.weapons.map(o=>[o.id,o.star])')==starter+[loot[:2]]
    assert p.evaluate('game.gold')==loot[2]
    assert p.locator('[data-do^=weaponUp], [data-do^=weaponBuy]').count()==0
    defeat(10)
    capture('loot-rotated')
    tap('lootEquip');settle()
    assert p.evaluate('game.weapons.length===3')
    defeat(15)
    new_loot=p.evaluate('[game.weaponLoot.id,game.weaponLoot.star]')
    gold=p.evaluate('game.gold');sale=p.evaluate('Weapons.value(game,1)')
    assert p.locator('[data-do^=lootReplace]').count()==3
    capture('replace')
    tap('lootReplace:1');settle()
    assert p.evaluate('game.gold')==gold+sale
    assert p.evaluate('[game.weapons[1].id,game.weapons[1].star]')==new_loot
    before=p.evaluate('[game.weapons.map(o=>[o.id,o.star]),game.gold]')
    p.reload();p.evaluate(stop_loop);tap('resumeRun')
    assert p.evaluate('[game.weapons.map(o=>[o.id,o.star]),game.gold]')==before
    assert p.evaluate('game.weaponLoot===null')
    capture('shop')
    price=p.evaluate('Weapons.value(game,1)')
    tap('weaponInfo:1');tap('weaponSell:1')
    assert p.evaluate('game.weapons.length===2')
    assert p.evaluate('game.gold')==before[1]+price
    assert p.evaluate('game.org.map(o=>o.skill)')==skill_ids
    assert p.locator('[data-do^=weaponUp], [data-do^=weaponBuy]').count()==0
    tap('shopTab:1');assert p.locator('.skillChoices .card').count()>0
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
      for(let i=0;i<Weapons.book.length;i++){
        if(i%3===0)g.weapons=[];
        const bare=frame();
        g.weapons.push({id:i,star:4,cd:0});
        const full=frame();changes.push(diff(full,bare));
      }
      for(const d of Weapons.book){
        g.weapons=[{id:d.id,star:4,cd:0}];g.en=[];g.shots=[];g.fx=[];g.circles=[];
        g.spawn(5,false,g.p.x+80,g.p.y);
        Weapons.update(g,.02);g.t+=.12;frame(); for(let j=0;j<15;j++)g.update(.02,{x:0,y:0});frame()
      }
      return {mode:paint.mode(),changes}
    }""")
    assert result['mode']==mode,result
    assert min(result['changes'])>48,result
    assert not errors,errors[:4]
    print('PASS 844×390 + rotated 390×844 shop touch, boss loot, pending save, equip, full replacement, sale, checkpoint, skill shop and 18 weapon models',result)
    browser.close()
