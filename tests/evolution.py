"""Evolution queue, actual equipped models, skip, reduced motion and resume."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (root/'MonsterRampage-offline.html').as_uri()


def shot(p, name):
    if os.getenv('SHOTS'):
        p.screenshot(path=Path(os.environ['SHOTS'])/('evo-'+name+'.png'), scale='css')


def check(p, dynamic, expected):
    p.wait_for_function("game?.view==='cinema' && !!el('cinema')",polling=30,timeout=5000)
    status = p.evaluate("""()=>{
      const g=game, saved=[g.t,g.timer,g.sec,g.p.hp,g.p.scd,g.p.x,g.p.y,g.p.dcd];
      // Neither a keyboard shortcut nor a stale pointer may unfreeze simulation time.
      g.update(.18,{x:1,y:0});g.skill();g.dash();
      const same=JSON.stringify(saved)===JSON.stringify([g.t,g.timer,g.sec,g.p.hp,g.p.scd,g.p.x,g.p.y,g.p.dcd]);
      function pixels(id){
        const c=el(id),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        return new Uint32Array(data.buffer)
      }
      const before=pixels('beforeModel'),after=pixels('afterModel');
      let changes=0;
      for(let i=0;i<after.length;i++)if(after[i]!==before[i])changes++;
      const visible=Array.from(document.querySelectorAll('.filmInfo,.filmBefore,.filmName,.filmSkip')).every(el=>{
        let r=el.getBoundingClientRect();
        return r.left>=-1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1
      });
      return {changes,same,visible,gear:document.querySelectorAll('.filmGear img').length,
        slots:g.org.length,view:g.view,phase:g.phase,motion:el('cinema').classList.contains('motion'),
        gl:!!document.querySelector('#filmFigure #models'),draws:window.draws,mode:paint.mode(),quiet:!profile.filmMotion}
    }""")
    assert status['view']=='cinema' and status['same'] and status['visible'],status
    assert status['phase']==expected and status['gear']==status['slots'],status
    assert status['motion']==dynamic and status['changes']>75,status
    if not dynamic or status['mode']!='3D':
        assert not status['gl'],status
    else:
        assert status['gl'] or status['draws']>0,status
    print('PASS close-up',status, flush=True)


def advance(p, skip=False):
    if skip:
        rect=p.locator('[data-do=skipFilm]').bounding_box()
        p.touchscreen.tap(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
    p.wait_for_function("game?.view!=='cinema' && !el('cinema')",timeout=15000)
    assert p.evaluate("el('battle').contains(el('models')) && joy.id===null")


def choose(p, index):
    node=p.locator('[data-do="select:%s"]'%index)
    node.wait_for(state='visible')
    p.wait_for_function("()=>Array.from(document.querySelectorAll('.sheet')).every(node=>node.getAnimations().every(a=>a.playState!=='running'))")
    node.tap()
    print('Selected',index,p.evaluate("({view:game.view,phase:game.phase,mode:paint.mode(),active:activeModal})"),flush=True)


def level(p, n):
    p.evaluate("""n=>{
      cancelAnimationFrame(anim);game.level=n-1;game.xp=game.need;
      game.levels()
    }""",n)
    p.wait_for_function("game.view==='evolve'")


def first_choice(p):
    assert p.locator('.skillChoices .card').count()==4
    p.locator('[data-do^="mutation:"]').first.tap()


def run(browser):
    errors=[]
    p=browser.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,
                       device_scale_factor=1,reduced_motion='no-preference')
    p.set_default_timeout(17000)
    p.on('pageerror',lambda e:(print('browser error',str(e),flush=True),errors.append(str(e))))
    p.on('console',lambda e:errors.append(e.text[:400]) if 'Shader Error' in e.text else None)
    p.goto(url)
    p.evaluate('''()=>{
        window.draws=0;
        const open=paint.closeup;
        paint.closeup=(...args)=>{
          const c=open(...args);window.draws=0;
          if(c){
            const draw=c.draw;
            c.draw=t=>{const result=draw(t);if(result)window.draws++;return result}
          }
          return c
        }
    }''')
    p.tap('[data-do="squad:10"]')
    p.tap('[data-do="beast:10"]')
    p.tap('[data-do="mode:1"]')
    shot(p,'camp')
    p.tap('[data-do=start]')
    p.wait_for_function("game?.view==='evolve'")
    choose(p,0)
    check(p,True,1)
    if not os.getenv('NO_WEBGL'):
        p.wait_for_function('window.draws>0')
        assert p.evaluate('window.draws>0')
    shot(p,'rush')
    advance(p)
    assert p.evaluate("game.view==='skillLearn'&&game.phase===1&&game.route===0&&profile.ev.includes(30)")
    first_choice(p)
    p.wait_for_function("game.view==='play'&&game.t>0")
    assert p.evaluate("game.gen.length+Object.keys(game.mutations).length===1 && game.p.scd===0 && audioCtx?.state==='running'")
    p.tap('#hud [data-do=pause]')
    p.tap('#modal [data-do=home]')
    p.set_viewport_size({'width':390,'height':844})
    p.wait_for_function('gameScreen.rotated')
    p.tap('[data-do="mode:0"]')
    p.tap('[data-do="beast:11"]')
    p.tap('[data-do=start]')
    p.wait_for_function("game.view==='play'&&game.t>0")
    level(p,5)
    choose(p,1)
    check(p,True,1)
    advance(p,True)
    first_choice(p)
    assert p.evaluate("game.view==='play' && game.phase===1 && game.route===1")
    p.tap('#controls [data-do=skill]')
    assert p.evaluate('game.p.scd>0')
    p.set_viewport_size({'width':667,'height':250})
    p.wait_for_function("gameScreen.height===250")
    p.emulate_media(reduced_motion='reduce')
    level(p,10)
    choose(p,1)
    check(p,False,2)
    shot(p,'short')
    advance(p)
    first_choice(p)
    assert p.evaluate("game.view==='play' && game.phase===2 && game.route===1")
    p.emulate_media(reduced_motion='no-preference')
    p.set_viewport_size({'width':844,'height':390})
    p.wait_for_function("gameScreen.height===390")
    p.tap('#hud [data-do=pause]')
    p.tap('#modal [data-do=settings]')
    p.tap('#modal [data-do=filmMotion]')
    assert p.evaluate("!profile.filmMotion&&JSON.parse(localStorage.getItem(storage)).filmMotion===false")
    p.tap('.actions [data-do=close]')
    p.tap('.actions [data-do=back]')
    level(p,15)
    choose(p,1)
    check(p,False,3)
    p.evaluate("""()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'))
    }""")
    p.wait_for_timeout(1400)
    assert p.evaluate("game.view==='cinema'&&music.paused")
    p.evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
    advance(p)
    assert p.evaluate("game.view==='skillLearn'&&game.phase===3")
    first_choice(p)
    p.tap('#controls [data-do=dash]')
    assert p.evaluate("game.view==='play'&&game.p.dcd>0&&effectMixer.level>0")
    assert not errors,errors[:3]
    p.close()
    print('PASS automatic return to rush, direct skip, 5/10/15, small height, reduced motion, hidden pause and touch/audio resume', flush=True)


with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                         args=['--disable-webgl'] if os.getenv('NO_WEBGL') else ['--enable-unsafe-swiftshader'])
    run(b)
    b.close()
