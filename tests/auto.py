"""Auto-skill browser regression. Run python3 tests/auto.py [offline.html].
CHROMIUM_PATH selects a Chromium build. SHOTS optionally saves CSS-size captures.
"""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PANEL = '#panel [data-do=autoSkill]'
SETTINGS = '#modal [data-do=autoSkill]'
SKILL = '#controls [data-do=skill]'
CLOSE = '#modal .actions [data-do=close]'


@contextmanager
def local_game():
    if len(sys.argv) > 1:
        yield Path(sys.argv[1]).resolve().as_uri()
        return

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            thread.join()


def switch(page, selector, enabled, saved=True):
    control = page.locator(selector)
    assert control.count() == 1 and control.is_visible(), selector
    assert control.get_attribute('role') == 'switch'
    assert control.get_attribute('aria-checked') == str(enabled).lower()
    assert page.evaluate('bridge.autoSkill') is enabled
    if saved:
        assert page.evaluate('JSON.parse(localStorage.getItem(storage)).autoSkill') is enabled


def roster(page):
    # A sticky start button can conceal the difficulty row. Check the original
    # hit areas before Playwright has a chance to scroll a hidden control into view.
    assert page.evaluate('beasts.length') == 13
    for i in range(13):
        if i % 5 == 0:
            page.tap(f'#squad [data-do="squad:{i}"]')
        page.tap(f'#roster [data-do="beast:{i}"]')
        page.wait_for_function("""i=>profile.who===i && el('big').alt===beasts[i][0] &&
          el('big').naturalWidth>0 && document.querySelectorAll('.evgrid img').length===3 &&
          [...document.querySelectorAll('.evgrid img')].every(img=>img.complete && img.naturalWidth)""", arg=i)
        assert page.locator('#roster [aria-pressed=true]').get_attribute('data-do') == f'beast:{i}'
        switch(page, PANEL, True)
        blocked = page.evaluate("""()=>{
          const buttons=document.querySelectorAll('#panel button,#squad button,#roster button,#nav button');
          return Array.from(buttons).filter(b=>{
            const r=b.getBoundingClientRect();
            return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')!==b;
          }).map(b=>b.dataset.do)
        }""")
        if os.getenv('SHOTS'):
            page.screenshot(path=Path(os.environ['SHOTS'])/f'auto-{i:02d}.png', scale='css')
        assert not blocked, (i, blocked)
        page.tap(f'#panel [data-do="diff:{i % 3}"]')
        assert page.evaluate('profile.diff') == i % 3
    print('PASS 667×250 touch: 13 characters, 39 evolution images, difficulty and action hit areas')


def freeze(page, auto):
    page.wait_for_function("game?.view==='play'")
    assert page.locator(SKILL+' b').text_content() == ('自动大招' if auto else '专属技')
    assert page.evaluate('game.bridge.autoSkill') is auto
    # Keep real input handlers and Run.update(), stepping time explicitly so that
    # slow software rendering cannot change the cooldown boundary under test.
    page.evaluate("""()=>{
      cancelAnimationFrame(anim);
      game.en=[]; game.shots=[]; game.spawnDelay=99; game.p.scd=0; game.p.shield=0; game.cast=0;
      game.org.forEach(o=>o.cd=99);
    }""")
    assert page.evaluate('game.who') == 5


def tick(page):
    page.evaluate('game.update(.02,{x:0,y:0})')


def target(page, x=100, hp=10000):
    page.evaluate("""([x,hp])=>{
      game.en=[];
      const e=game.spawn(5,false,game.p.x+x,game.p.y);
      Object.assign(e,{speed:0,act:30,hp,max:10000});
    }""", [x, hp])


def casts(page, count):
    # Ice Fox grants 18 base shield, scaled by 56% in Standard, per cast, including manual casts in an empty arena.
    assert page.evaluate('game.p.shield') == 18 * .56 * count
    assert page.evaluate('game.cast>0') is bool(count)
    if count:
        assert page.evaluate('game.p.scd>0')


def combat(page):
    page.tap('#panel [data-do=start]')
    freeze(page, True)
    tick(page)
    casts(page, 0)
    target(page, hp=0)
    tick(page)
    casts(page, 0)
    target(page, x=800)
    tick(page)
    casts(page, 0)
    assert page.evaluate('game.p.scd===0')
    target(page)
    page.evaluate('game.p.scd=.05')
    for _ in range(2):
        tick(page)
        casts(page, 0)
    tick(page)
    casts(page, 1)
    assert page.evaluate('game.p.scd===game.sc && game.en[0].freeze>0')
    tick(page)
    page.tap(SKILL)
    casts(page, 1)
    assert page.evaluate('game.p.scd<game.sc')
    page.evaluate('game.en=[]; game.p.scd=0; game.cast=0')
    page.tap(SKILL)
    casts(page, 2)
    print('PASS no target, dead target, out of range, cooldown expiry, freeze and manual override')

    checkpoint = page.evaluate('currentSave()')
    page.tap('#hud [data-do=pause]')
    page.tap('#modal .actions [data-do=settings]')
    switch(page, SETTINGS, True)
    page.tap(SETTINGS)
    switch(page, SETTINGS, False)
    assert page.evaluate("game.view==='pause'")
    assert page.evaluate('JSON.parse(localStorage.getItem(storage)).run') == checkpoint
    page.tap(CLOSE)
    page.tap('#modal .actions [data-do=back]')
    freeze(page, False)
    target(page)
    tick(page)
    casts(page, 0)
    page.tap(SKILL)
    casts(page, 1)
    page.reload()
    switch(page, PANEL, False)
    # A saved adventure puts two buttons side by side on this short screen.
    page.tap('#panel [data-do=start]')
    assert page.evaluate("activeModal==='overwrite'")
    page.tap(CLOSE)
    page.tap('#panel [data-do=resumeRun]')
    freeze(page, False)
    assert page.evaluate('currentSave()') == checkpoint
    target(page)
    tick(page)
    casts(page, 0)
    page.keyboard.press('e')
    casts(page, 1)
    print('PASS pause settings, checkpoint, reload, cancelled overwrite, resume, manual touch and keyboard')


def run(browser, url):
    errors = []
    ctx = browser.new_context(viewport={'width':667,'height':250}, has_touch=True,
                              is_mobile=True, reduced_motion='reduce')
    page = ctx.new_page()
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.set_default_timeout(30000)
    page.goto(url)
    switch(page, PANEL, False, saved=False)
    page.tap('#nav [data-do=audio]')
    page.tap(PANEL)
    switch(page, PANEL, True)
    page.reload()
    switch(page, PANEL, True)
    page.tap('#nav [data-do=settings]')
    switch(page, SETTINGS, True)
    page.tap(SETTINGS)
    switch(page, SETTINGS, False)
    page.tap(CLOSE)
    switch(page, PANEL, False)
    page.click(PANEL)
    switch(page, PANEL, True)
    print('PASS default off, touch and mouse switches, same-origin reload, shared settings')
    roster(page)
    page.tap('#squad [data-do="squad:5"]')
    page.tap('#roster [data-do="beast:5"]')
    page.tap('#panel [data-do="diff:1"]')
    combat(page)
    assert not errors, errors
    ctx.close()


with local_game() as url, sync_playwright() as pw:
    exe = os.getenv('CHROMIUM_PATH') or ('/tmp/chromium' if Path('/tmp/chromium').is_file() else None)
    browser = pw.chromium.launch(executable_path=exe, args=['--disable-webgl'])
    try:
        run(browser, url)
    finally:
        browser.close()
