"""Exercise three fusions and the fourth slot via actual touch UI.
Controlled fixtures set up the late-game state; no real player saves are read."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
url=sys.argv[1] if len(sys.argv)>1 else (Path(__file__).resolve().parents[1]/'MonsterRampage-offline.html').as_uri()
opts={'executable_path':os.getenv('CHROMIUM_PATH'),'args':['--disable-webgl','--no-sandbox']}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    for w,h in [(390,844),(844,390)]:
        p=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1,ignore_https_errors=url.startswith('https'))
        p.set_default_timeout(12000);errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
        def tap(cmd):p.tap(f'[data-do="{cmd}"]:visible')
        p.goto(url);assert '3.3.1' in p.title(),p.title()
        tap('start');p.wait_for_function("game?.view==='play'")
        p.evaluate("""()=>{cancelAnimationFrame(anim);const g=game;g.route=0;g.phase=3;g.level=15;g.gold=100;
          g.org=Skills.eligible(g).slice(0,4).map(d=>Skills.create(d.key,4));}""")
        for a,c in [(0,1),(1,2),(2,3)]:
            p.evaluate("cancelAnimationFrame(anim);game.labPicks=[];game.go('research')")
            tap('labPick:'+str(a));tap('labPick:'+str(c));tap('labConfirm');p.wait_for_function("game.view==='play'")
            if a<2:p.evaluate("""()=>{cancelAnimationFrame(anim);const index=game.who*10+%d;game.org.push(Skills.create(index,4));}"""%(4+a))
        assert p.evaluate("game.org.length===3&&game.org.every(o=>o.combo)")
        assert p.locator('.skillHudSlot.advanced').count()==3 and p.locator('.skillHudSlot.empty').count()==1
        before=p.evaluate("game.org.map(o=>o.combo)")
        p.evaluate("cancelAnimationFrame(anim);game.queue=['grow'];game.advance()")
        assert p.locator('.skillChoices .card').count()==4
        j=p.evaluate("game.learnCards.findIndex(c=>c.skill!==undefined&&c.slot===undefined)");assert j>=0
        tap('skillPick:'+str(j));p.wait_for_function("game.view==='play'")
        assert p.evaluate("game.org.length===4&&game.org[3].star===1")
        assert p.evaluate("game.org.slice(0,3).map(o=>o.combo)")==before
        assert p.locator('.skillHudSlot.empty').count()==0
        key=p.evaluate('game.org[3].skill')
        p.evaluate("""()=>{cancelAnimationFrame(anim);game.en=[];game.spawnDelay=100;game.timer=30;game.p.ifr=100;game.org.slice(0,3).forEach(o=>o.cd=100);game.weapons.forEach(o=>o.cd=100);let e=game.spawn(5,false,game.p.x+70,game.p.y);e.hp=e.max=10000;game.org[3].cd=0;game.update(.02,{x:0,y:0});}""")
        assert p.evaluate("game.org[3].cd>0"),'fourth base skill failed to cast'
        p.evaluate("cancelAnimationFrame(anim);bridge.save()")
        p.reload();tap('resumeRun');p.wait_for_function("game.view==='play'")
        assert p.evaluate("game.org.slice(0,3).map(o=>o.combo)")==before
        assert p.evaluate("game.org.length===4&&game.org[3].skill==="+str(key))
        # A legacy exhausted-pool shop, with the old consumable already sold.
        p.evaluate("cancelAnimationFrame(anim);game.org.pop();game.bag=[{id:15,star:1,cost:6,sold:true}];bridge.save('shop')")
        p.reload();tap('resumeRun');p.wait_for_function("game.view==='shop'")
        tap('shopTab:1')
        j=p.evaluate("game.bag.findIndex(c=>c.skill!==undefined)");assert j>=0
        assert p.evaluate("game.bag.at(-1).sold")
        tap('buy:'+str(j))
        assert p.evaluate("game.org.length===4&&game.org[3].star===1")
        assert p.evaluate("game.org.slice(0,3).map(o=>o.combo)")==before
        assert not errs,errs
        print('PASS',w,h,'3 real research UI fusions, fourth slot via draft, actual cast, saved reload, legacy shop restore and purchase',flush=True)
        p.close()
    b.close()
