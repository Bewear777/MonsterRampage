"""Run with Python Playwright and Chromium. Set CHROMIUM_PATH for a system browser.
Pass index.html, a built offline HTML path or a local HTTP URL as the first argument.
Each run uses fresh contexts, separate from existing saves.
"""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright
from entry import camp, new_squad

target = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'index.html'
url = str(target) if str(target).startswith(('http://', 'https://')) else Path(target).resolve().as_uri()


def open_page(browser, errors, mobile):
    page = browser.new_page(
        viewport={'width': 390, 'height': 844} if mobile else {'width': 1280, 'height': 720},
        is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
    page.set_default_timeout(12000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.evaluate("profile.audio=false")
    return page


def bounds(page, selector, left, right, bottom, top=0):
    r = page.locator(selector).first.bounding_box()
    assert r and min(r['height'], r['width']) > 0, selector
    assert r['x'] >= left and r['x'] + r['width'] <= page.viewport_size['width'] - right, (selector, r)
    assert r['y'] >= top and r['y'] + r['height'] <= page.viewport_size['height'] - bottom, (selector, r)
    return (round(r['x'] + r['width']/2), round(r['y'] + r['height']/2))


def resize(page, w, h, side=0, bottom=0, top=0):
    page.set_viewport_size({'width': w, 'height': h})
    page.wait_for_function("""([w,h])=>gameScreen.width===Math.max(w,h) &&
        gameScreen.height===Math.min(w,h) && gameScreen.rotated===(h>w)""", arg=[w,h])
    # Physical insets should end up on the matching logical edges.
    page.evaluate("""([s,b,t])=>{
        const css=document.documentElement.style;
        for(const [k,v] of Object.entries({l:s,r:s,t,b}))css.setProperty('--edge-'+k,v+'px')
    }""", [side, bottom, top])
    assert page.evaluate("""['l','r','t','b'].map(k=>parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--safe-'+k)))""") == (
        [top, bottom, side, side] if h>w else [side,side,top,bottom])
    box = page.locator('#stage').bounding_box()
    assert box == dict(x=0, y=0, width=w, height=h), box


def interrupt(page, kind, restore=False):
    # Real CDP touches remain down while these synthetic lifecycle notifications
    # reproduce a phone losing focus or becoming hidden in headless Chromium.
    page.evaluate("""([kind,restore])=>{
        if(kind==='blur'){
            window.dispatchEvent(new Event(restore?'focus':'blur'));
            return
        }
        if(restore)delete document.hidden;
        else Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'))
    }""", [kind,restore])


def fullscreen(page, touch):
    # Use actual Chromium fullscreen and force a denied orientation lock.
    page.evaluate("""()=>{
        window.locks=[];
        Object.defineProperty(screen.orientation,'lock',{configurable:true,value:k=>{
            locks.push(k);return Promise.reject(new Error('lock denied'))
        }})
    }""")
    page.tap('#nav [data-do=full]')
    page.wait_for_function("gameScreen.full && locks[0]==='landscape'")
    assert page.locator('#nav .expand').inner_text() == '退出'
    assert page.evaluate("gameScreen.rotated && !el('stage').inert")
    page.tap('#nav [data-do=full]')
    page.wait_for_function("!gameScreen.full")
    assert page.locator('#nav .expand').inner_text() == '全屏'
    # The same denial must not block entry from either Settings or Start.
    page.evaluate("""()=>{
        window.requests=0;
        document.documentElement.requestFullscreen=()=>{
            requests++;return Promise.reject(new Error('fullscreen denied'))
        }
    }""")
    page.tap('#nav [data-do=settings]')
    # Drag in both directions without releasing. Range values are stepped by five.
    rect = page.locator('#effectsVolume').bounding_box()
    assert rect['height'] > rect['width']
    x = round(rect['x']+rect['width']/2)

    def slider(level):
        return x,round(rect['y']+8+(rect['height']-16)*level/100)

    levels=[5,25,50,75,95,80,60,35,10]
    observed=[]
    for i,level in enumerate(levels):
        touch('Start' if not i else 'Move', slider(level))
        observed.append(page.evaluate("""()=>{
            if (!volumeDrag || el('effectsValue').textContent!==profile.effects+'%')return null;
            return profile.effects
        }"""))
    assert observed==levels, observed
    touch('End')
    page.wait_for_function("volumeDrag===null")
    assert page.evaluate("JSON.parse(localStorage.getItem(storage)).effects===10")

    # Even when audio is enabled, interrupted drags must not wake the player
    # or preview a hit. Chromium headless does not background hidden tabs.
    page.evaluate("""()=>{
        profile.audio=true;
        window.volumePreviews=0;
        el('effectsVolume').addEventListener('change',()=>volumePreviews++)
    }""")
    for kind,level in [('blur',70), ('hidden',35)]:
        touch('Start',slider(10))
        touch('Move',slider(level))
        assert page.evaluate("!!volumeDrag && profile.effects") == level
        interrupt(page,kind)
        assert page.evaluate("volumeDrag===null && JSON.parse(localStorage.getItem(storage)).effects") == level
        touch('Cancel')
        interrupt(page,kind,restore=True)
        assert page.evaluate("!volumePreviews && !audioCtx && music.paused && profile.audio")
    page.evaluate("profile.audio=false;save()")
    print('PASS rotated volume drag',observed,'and silent save on blur/background')
    page.tap('[data-do="shake:2"]')
    page.wait_for_function("profile.shake===2")
    page.tap('#modal [data-do=full]')
    assert page.evaluate("requests===1 && !gameScreen.full && activeModal==='settings'")
    page.tap('.actions [data-do=close]')
    page.tap('[data-do=start]')
    page.wait_for_function("game?.view==='play' && game.t>0")
    assert page.evaluate("requests===2 && !gameScreen.full")
    print('PASS native fullscreen, denied orientation lock, rotated audio slider, screen shake, fullscreen denial in settings and on Start')


def landscape(page):
    assert page.evaluate("gameScreen.rotated && !el('stage').inert && !el('rotate')")
    # Mobile browser bars can resize the visual viewport without window.resize.
    page.evaluate("""()=>{
        Object.defineProperty(visualViewport,'height',{value:748,configurable:true});
        visualViewport.dispatchEvent(new Event('resize'))
    }""")
    page.wait_for_function("gameScreen.width===748 && gameScreen.height===390")
    assert page.locator('#stage').bounding_box()['height'] == 748
    page.evaluate("delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize'))")
    for w,h,side,bottom,top in [
        (568,320,0,0,0), (667,250,0,0,0), (932,430,59,21,0), (844,390,47,21,0),
        (320,568,0,0,0), (390,844,0,34,47)
    ]:
        resize(page,w,h,side,bottom,top)
        for selector in ['#nav', '#roster', '#squad', '#panel', '[data-do=start]']:
            bounds(page, selector, side, side, bottom, top)
        assert page.evaluate("""()=>{
            const a=el('nav').getBoundingClientRect(), b=el('panel').getBoundingClientRect();
            return (gameScreen.rotated?a.bottom<=b.top:a.right<=b.left) &&
               el('panel').scrollHeight<=el('panel').clientHeight+1
        }"""), (w,h)
    session=page.context.new_cdp_session(page)

    def touch(event, *points):
        fingers=[{'id':i+1,'x':x,'y':y} for i,(x,y) in enumerate(points)]
        session.send('Input.dispatchTouchEvent', {'type':'touch'+event, 'touchPoints':fingers})

    fullscreen(page, touch)
    # Slow software rendering can stretch this four-step gesture sequence past
    # wave end or a level-up. Keep the opening enemies and postpone reinforcements
    # and the shop so an unrelated modal cannot consume the next finger.
    page.evaluate("game.spawnDelay=game.timer=180")
    for action in ['rotate','blur','hidden','cancel']:
        rotated=action=='rotate'
        # Supply raw physical coordinates. Do not use the game's own mapping.
        def physical(x,y):
            return (390-y,x) if rotated else (x,y)
        for selector in ['.life', '.tools', '.clock', '#stick']:
            bounds(page, selector, side, side, bottom, top)
        dash, skill = [bounds(page, '[data-do='+s+']',side,side,bottom,top) for s in ('dash','skill')]
        touch('Start',physical(612,200))
        assert page.evaluate("joy.id===null")
        touch('End')
        touch('Start',physical(135,275))
        touch('Move',physical(137,275))
        assert page.evaluate("joy.id!==null && joy.x===0")
        touch('Move',physical(135,220))
        assert page.evaluate("joy.y<-.9 && Math.abs(joy.x)<.1")
        touch('Move',physical(191,275))
        page.wait_for_function("joy.x>.9 && game.p.walk && game.p.x>W/2")
        touch('Start',physical(191,275),dash)
        assert page.evaluate("game.p.dcd>0 && joy.x>.9"), (action, page.evaluate(
            "({t:game.t,view:game.view,cd:game.p.dcd,joy:joy.x})"))
        touch('Start',physical(191,275),dash,skill)
        assert page.evaluate("game.p.scd>0 && joy.x>.9"), (action, page.evaluate(
            "({t:game.t,view:game.view,cd:game.p.scd,joy:joy.x})"))
        # Keep all three fingers down until the transition clears the joystick.
        if action=='rotate':
            side,bottom,top=47,21,0
            resize(page,844,390,side,bottom)
            page.wait_for_function("game.view==='play' && joy.id===null && !gameScreen.rotated")
            touch('End')
        elif action in ['blur','hidden']:
            page.keyboard.down('KeyD')
            interrupt(page,action)
            stopped=page.evaluate('game.t')
            assert page.evaluate("game.view==='pause' && joy.id===null && moveVec().x===0")
            touch('End')
            interrupt(page,action,restore=True)
            assert page.evaluate("game.view==='pause' && !profile.audio && music.paused")
            assert page.evaluate('game.t') == stopped
            page.tap('.actions [data-do=back]')
            assert page.evaluate("moveVec().x===0 && moveVec().y===0")
            page.keyboard.up('KeyD')
        else:
            touch('Cancel')
        page.wait_for_function("""game.view==='play' && !game.p.walk &&
            joy.id===null && joy.x===0 && joy.y===0 && !Object.keys(sticky).length""")
        # Clear only the cooldowns, then prove fresh physical inputs fire both actions.
        page.evaluate('game.p.dcd=game.p.scd=0')
    print('PASS three simultaneous touches through rotation, blur, visibility change and cancel')
    page.tap('#hud [data-do=pause]')
    paused=page.evaluate('game.t')
    resize(page,390,844,0,34,47)
    assert page.evaluate("game.view==='pause'") and page.evaluate('game.t')==paused
    page.tap('.look')
    assert page.locator('.outfitDetail').is_visible()
    page.tap('.actions [data-do=close]')
    resize(page,844,390,side,bottom)
    page.tap('.actions [data-do=back]')
    page.wait_for_function("game.view==='play' && game.t>" + str(paused))
    # Fixture with a guaranteed merge followed by a different organ, sale and save restoration.
    page.evaluate("""game.gold=80;game.rollShop();game.bag[1].id=(game.org[0].id+1)%15;game.shopUpdate()""")
    for selector in ['.shop', '.store', '[data-do=next]', '.outfit']:
        bounds(page, selector, side, side, bottom)
    def preview():
        return page.evaluate("document.querySelector('.outfit').toDataURL()")

    base = preview()
    page.tap('[data-do="buy:0"]')
    merged = preview()
    assert page.evaluate("game.org[0].star===2") and base != merged
    page.tap('[data-do="buy:1"]')
    assert merged != preview()
    page.tap('[data-do="sell:1"]')
    page.tap('[data-do="sellOk:1"]')
    assert merged == preview()
    page.reload()
    # No fullscreen or lock API on this resume.
    page.evaluate("""()=>{
        document.documentElement.requestFullscreen=undefined;
        document.documentElement.webkitRequestFullscreen=undefined;
        Object.defineProperty(screen.orientation,'lock',{value:undefined})
    }""")
    page.tap('[data-do=resumeRun]')
    assert merged == preview() and page.evaluate('!gameScreen.full')
    page.tap('[data-do=status]')
    assert page.evaluate("game.view==='status'")
    page.tap('.actions [data-do=back]')
    page.tap('[data-do=next]')
    page.wait_for_function("game.wave===2 && game.view==='play'")
    print('PASS portrait and landscape input, viewport resize, safe insets, three touches, rotation, pause, preview, shop and window-only resume')


def new_hero_runs(page):
    # Keep each run in its own mode. Emulate a phone with no system fullscreen.
    page.add_init_script("""(()=>{
        Element.prototype.requestFullscreen=undefined;
        Element.prototype.webkitRequestFullscreen=undefined;
        Object.defineProperty(screen.orientation,'lock',{value:undefined})
    })()""")
    page.reload()
    page.tap('#nav [data-do=audio]')
    for mode, (w, h) in enumerate([(320, 568), (667, 375), (390, 844)]):
        resize(page, w, h)
        who = 10 + mode
        new_squad(page, page.tap, who)
        page.tap(f'[data-do="mode:{mode}"]')
        page.tap('[data-do=start]')
        if mode == 1:
            page.wait_for_function("game?.view==='evolve'")
            page.locator('[data-do^="select:"]').first.tap()
            # No skip tap. Wait for the close-up to return control to the gene picker.
            page.wait_for_function("game.view==='gene'")
            page.locator('#cinema').wait_for(state='hidden')
            page.locator('[data-do^="select:"]').first.tap()
        page.wait_for_function("game?.view==='play' && game.t>0")
        assert page.evaluate("[game.who,game.mode,gameScreen.full]") == [who, mode, False]
        page.tap('[data-do=skill]')
        assert page.evaluate('game.p.scd>0')
        camp(page)
        page.reload()
        page.tap('[data-do=resumeRun]')
        page.wait_for_function("game?.view==='play' && game.t>0")
        assert page.evaluate("[game.who,game.mode]") == [who, mode]
        camp(page)
        page.tap('[data-do="squad:5"]')
    print('PASS three new heroes, 3 modes, automatic evolution return, skill and reload')


def desktop(page):
    page.keyboard.press('Enter')
    page.wait_for_function("game?.view==='play'")
    page.keyboard.down('KeyD')
    page.wait_for_function("game.p.x>W/2")
    page.keyboard.press('Space')
    page.keyboard.press('KeyE')
    assert page.evaluate("game.p.dcd>0 && game.p.scd>0")
    page.keyboard.press('Escape')
    assert page.evaluate("game.view==='pause' && moveVec().x===0")
    page.keyboard.up('KeyD')
    page.keyboard.press('KeyP')
    page.wait_for_function("game.view==='play'")
    page.set_viewport_size({'width':640, 'height':800})
    page.wait_for_function('gameScreen.width===640 && gameScreen.height===800 && !gameScreen.rotated && !gameScreen.full')
    print('PASS desktop movement, dash, skill, pause, resume, narrow window')


with sync_playwright() as pw:
    args = ['--disable-webgl'] if os.getenv('NO_WEBGL') else ['--enable-unsafe-swiftshader']
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=args)
    errors = []
    for test in [landscape, desktop, new_hero_runs]:
        page = open_page(browser, errors, test != desktop)
        try:
            test(page)
        finally:
            page.context.close()
            assert not errors, errors[:3]
    browser.close()
