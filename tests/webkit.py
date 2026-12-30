"""Touch smoke test on Playwright WebKit, not a physical iPhone."""
from playwright.sync_api import sync_playwright
from entry import Pages, cover, target, shot, new_squad


with sync_playwright() as pw:
    browser = pw.webkit.launch()
    site = Pages(browser)
    p = site.open()
    p.set_default_timeout(30000)

    def tap(selector):
        node = p.locator(selector)
        node.wait_for(state='visible')
        rect = node.bounding_box()
        p.touchscreen.tap(rect['x'] + rect['width']/2, rect['y'] + rect['height']/2)

    print('WebKit', browser.version, p.evaluate("""({
      touch:navigator.maxTouchPoints,turned:gameScreen.rotated,
      width:gameScreen.width,height:gameScreen.height,fullscreen:!!document.fullscreenEnabled
    })"""), flush=True)
    assert p.evaluate("!audioCtx && gameScreen.rotated && !el('stage').inert")
    cover(p,'#stage')
    target(p,'[data-do=start]')
    p.wait_for_function("el('big').naturalWidth>0")
    p.wait_for_timeout(700)
    shot(p,'webkit')
    tap('[data-do=start]')
    p.wait_for_function("game?.view==='play' && game.t>0")
    print('Playing', p.evaluate("({ctx:audioCtx?.state,t:game.t,mode:paint.mode()})"), flush=True)
    p.wait_for_function("audioCtx?.state==='running' && effectMixer.samples.size>0")
    print('First touch',p.evaluate("""({
      full:gameScreen.full,turned:gameScreen.rotated,
      audio:audioCtx.state,impacts:Array.from(effectMixer.samples.keys())
    })"""),flush=True)
    cover(p,'#ground',True)
    tap('[data-do=dash]')
    assert p.evaluate('game.p.dcd>0')
    p.set_viewport_size({'width':844,'height':390})
    p.wait_for_function("!gameScreen.rotated")
    cover(p,'#ground',True)
    tap('[data-do=skill]')
    assert p.evaluate('game.p.scd>0')
    tap('#hud [data-do=audio]')
    assert p.evaluate('!profile.audio && !effectMixer.level')
    p.set_viewport_size({'width':390,'height':844})
    p.wait_for_function('gameScreen.rotated')
    tap('#hud [data-do=pause]')
    tap('#modal [data-do=home]')
    tap('[data-do=resumeRun]')
    p.wait_for_function("game?.view==='play' && game.t>0")
    assert p.evaluate('!profile.audio')
    tap('#hud [data-do=pause]')
    tap('#modal [data-do=home]')
    for w, h in [(390, 844), (667, 375)]:
        p.set_viewport_size({'width': w, 'height': h})
        cover(p, '#stage')
        tap('[data-do="squad:5"]')
        new_squad(p, tap)
    tap('[data-do="mode:2"]')
    tap('[data-do=start]')
    p.wait_for_function("game?.view==='play' && game.t>0 && game.who===12 && game.endless")
    site.close()
    browser.close()
    print('PASS WebKit mobile emulation, first hit, portrait and landscape actions, mute, resume and all new hero cards')
