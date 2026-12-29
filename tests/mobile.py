"""Run with Python Playwright and Chromium. Set CHROMIUM_PATH for a system browser.
Pass index.html, a built offline HTML path or a local HTTP URL as the first argument.
Each run uses fresh contexts, separate from existing saves.
"""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright

target = sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'index.html'
url = str(target) if str(target).startswith(('http://', 'https://')) else Path(target).resolve().as_uri()


def open_page(browser, errors, mobile):
    page = browser.new_page(
        viewport={'width': 390, 'height': 844} if mobile else {'width': 1280, 'height': 720},
        is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
    page.set_default_timeout(7000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.evaluate("profile.audio=false")
    return page


def bounds(page, selector, left, right, bottom):
    r = page.locator(selector).first.bounding_box()
    assert r and min(r['height'], r['width']) > 0, selector
    assert r['x'] >= left and r['x'] + r['width'] <= page.viewport_size['width'] - right, (selector, r)
    assert r['y'] >= 0 and r['y'] + r['height'] <= page.viewport_size['height'] - bottom, (selector, r)
    return (round(r['x'] + r['width']/2), round(r['y'] + r['height']/2))


def landscape(page):
    assert page.locator('#rotate').is_visible() and page.evaluate("el('stage').inert")
    page.keyboard.press('Enter')
    assert page.evaluate("game===null")
    # Simulate cutouts separately from the browser's orientation media queries.
    for w, h, side, bottom in [(568, 320, 0, 0), (667, 375, 0, 0), (932, 430, 59, 21), (844, 390, 47, 21)]:
        page.set_viewport_size({'width': w, 'height': h})
        page.wait_for_selector('#rotate', state='hidden')
        page.evaluate("""([s,b])=>{
          let css=document.documentElement.style;
          for(const k of ['l','r'])css.setProperty('--safe-'+k,s+'px');
          css.setProperty('--safe-b',b+'px')
        }""", [side, bottom])
        for selector in ['#nav', '#roster', '#squad', '#panel', '[data-do=start]']:
            bounds(page, selector, side, side, bottom)
    page.tap('[data-do=start]')
    page.wait_for_function("game?.view==='play' && game.t>0")
    for selector in ['.life', '.tools', '.clock', '#stick']:
        bounds(page, selector, side, side, bottom)
    dash, skill = [bounds(page, '[data-do='+s+']', side, side, bottom) for s in ('dash', 'skill')]
    session = page.context.new_cdp_session(page)

    def touch(event, *points):
        fingers = [{'id': i+1, 'x': x, 'y': y} for i, (x,y) in enumerate(points)]
        session.send('Input.dispatchTouchEvent', {'type': 'touch'+event, 'touchPoints': fingers})

    touch('Start', (612, 200))
    assert page.evaluate("joy.id===null")
    touch('End')
    touch('Start', (135, 275))
    touch('Move', (137, 275))
    assert page.evaluate("joy.id!==null && joy.x===0")
    touch('Move', (191, 275))
    page.wait_for_function("joy.x>.9 && game.p.walk && game.p.x>W/2")
    touch('Start', (191, 275), dash)
    assert page.evaluate("game.p.dcd>0 && joy.x>.9")
    touch('Start', (191, 275), dash, skill)
    assert page.evaluate("game.p.scd>0 && joy.x>.9")
    touch('Cancel')
    assert page.evaluate("joy.id===null && joy.x===0")
    touch('Start', (137, 275))
    page.set_viewport_size({'width':390, 'height':844})
    page.wait_for_function("game.view==='pause' && !el('rotate').hidden && joy.id===null")
    paused = page.evaluate('game.t')
    page.keyboard.press('Escape')
    touch('End')
    page.set_viewport_size({'width':844, 'height':390})
    page.wait_for_selector('#rotate', state='hidden')
    assert page.evaluate("game.view==='pause'") and page.evaluate('game.t') == paused
    page.tap('.look')
    assert page.locator('.outfitDetail').is_visible()
    page.tap('.actions [data-do=close]')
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
    page.tap('[data-do=resumeRun]')
    assert merged == preview()
    page.tap('[data-do=status]')
    assert page.evaluate("game.view==='status'")
    page.tap('.actions [data-do=back]')
    page.tap('[data-do=next]')
    page.wait_for_function("game.wave===2 && game.view==='play'")
    print('PASS phone rotation, four landscape sizes, simulated insets, multi-touch, pause, preview, shop, restore')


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
    assert not page.locator('#rotate').is_visible()
    print('PASS desktop movement, dash, skill, pause, resume, narrow window')


with sync_playwright() as pw:
    args = ['--disable-webgl'] if os.getenv('NO_WEBGL') else ['--enable-unsafe-swiftshader']
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=args)
    errors = []
    for test in [landscape, desktop]:
        page = open_page(browser, errors, test == landscape)
        try:
            test(page)
        finally:
            page.context.close()
            assert not errors, errors[:3]
    browser.close()
