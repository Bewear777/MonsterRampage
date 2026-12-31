"""Pages entry regression, in isolated browser profiles with all requests intercepted.

Run with CHROMIUM_PATH=/path/to/chromium python3 tests/entry.py.
For a ZIP checkout without Git, set BASE_22 to a local 2.2 source directory
to exercise the optional in-place upgrade. SHOTS can name an existing temp
directory for manual review of the entry, battle and address bar layouts.
"""
from mimetypes import guess_type
import os
from pathlib import Path
import shutil
import subprocess
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://bewear777.github.io/MonsterRampage/'
BASE = '9ac4133d6b096b8b39291760f91e6574698a197d'
PORTRAIT = {'width': 390, 'height': 844}
KEY = 'chompevo-v1'


def release_22():
    if 'BASE_22' in os.environ:
        return Path(os.environ['BASE_22']).resolve()
    if shutil.which('git') and not subprocess.call(
        ['git', 'cat-file', '-e', BASE + '^{tree}'], cwd=ROOT, stderr=subprocess.DEVNULL
    ):
        return BASE
    return None


class Pages:
    """No request reaches GitHub, including those for original assets."""

    def __init__(self, browser, mobile=True, previous=None):
        self.source = previous or ROOT
        self.errors = []
        self.page = browser.new_page(
            viewport=PORTRAIT if mobile else {'width': 1280, 'height': 720},
            is_mobile=mobile, has_touch=mobile, service_workers='block',
            device_scale_factor=2 if mobile else 1)
        self.page.set_default_timeout(10000)
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.route('**/*', self.respond)

    def respond(self, route):
        request = route.request
        path = unquote(urlsplit(request.url).path)
        if (request.method != 'GET' or not request.url.startswith(SITE)
                or '..' in path.split('/') or '//' in path):
            self.errors.append(request.url)
            return route.abort()
        name = path[len('/MonsterRampage/'):] or 'index.html'
        if self.source == BASE:
            body = subprocess.check_output(['git', 'show', BASE + ':' + name], cwd=ROOT)
            return route.fulfill(body=body, content_type=guess_type(name)[0])
        file = self.source / name
        if not file.is_file():
            self.errors.append(request.url)
            return route.abort()
        return route.fulfill(path=file)

    def open(self, version='3.1'):
        response = self.page.goto(SITE)
        assert response.status == 200 and self.page.url == SITE
        assert version in self.page.title(), self.page.title()
        self.page.wait_for_selector('[data-do=start]')
        assert not self.errors, self.errors
        return self.page

    def close(self):
        self.page.context.close()
        assert not self.errors, self.errors


def shot(p, name):
    if os.getenv('SHOTS'):
        p.screenshot(path=Path(os.environ['SHOTS']) / ('entry-' + name + '.png'), scale='css')


def cover(p, target, canvas=False):
    # Verify the box actually covers the visible screen, including after CSS
    # rotation. A portrait-sized drawing buffer stretched to fit must fail.
    p.wait_for_function("""([id,canvas])=>{
      const stage=document.querySelector(id),r=stage.getBoundingClientRect(),v=visualViewport;
      return Math.abs(r.left-v.offsetLeft)<1.1 && Math.abs(r.top-v.offsetTop)<1.1 &&
        Math.abs(r.width-v.width)<1.1 && Math.abs(r.height-v.height)<1.1 &&
        stage.clientWidth>stage.clientHeight &&
        (!canvas || Math.abs(stage.width/stage.height-stage.clientWidth/stage.clientHeight)<.01);
    }""", arg=[target, canvas])


def target(p, selector):
    # Wait for CSS transitions from the previous orientation to settle.
    p.wait_for_function("""sel=>{
      const button=document.querySelector(sel),r=button.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&
        r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
        button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }""", arg=selector, timeout=5000)


def start_mobile(browser, policy):
    site = Pages(browser)
    p = site.page
    # Exercise native Chromium, then cover unavailable/rejected APIs
    # with the same trusted taps in an emulated mobile viewport.
    p.add_init_script("""(()=>{
      const mode='POLICY',native=Element.prototype.requestFullscreen;
      const nativeLock=screen.orientation?.lock?.bind(screen.orientation);
      window.entered=[];window.locks=[];window.lockResult='none';
      window.taps=0;window.openedAudio=[];window.musicStarts=[];
      document.addEventListener('click',e=>{
        if(e.isTrusted&&e.target.closest('[data-do=start]'))taps++;
      },true);
      const record=()=>({tap:taps,active:navigator.userActivation.isActive});
      window.AudioContext=new Proxy(window.AudioContext,{
        construct(target,args){
          openedAudio.push(record());
          return Reflect.construct(target,args);
        }
      });
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(...args){
        musicStarts.push(record());
        return play.apply(this,args);
      };
      if(mode==='missing'){
        Element.prototype.requestFullscreen=undefined;
        Element.prototype.webkitRequestFullscreen=undefined;
      }else{
        Element.prototype.requestFullscreen=function(opts){
          entered.push({...record(),root:this===document.documentElement});
          if(mode==='denied')return Promise.reject(new DOMException('denied','NotAllowedError'));
          return native.call(this,opts);
        }
      }
      if(screen.orientation)screen.orientation.lock=async orientation=>{
        locks.push(orientation);
        window.lockResult='pending';
        try{
          if(mode!=='native'||!nativeLock)throw new DOMException('lock unavailable','NotSupportedError');
          await nativeLock(orientation);
          window.lockResult='locked';
        }catch(e){
          window.lockResult=e.name;
          throw e;
        }
      }
    })()""".replace('POLICY', policy))
    site.open()
    assert p.evaluate("!document.querySelector('#stage').inert&&!entered.length&&!locks.length")
    assert p.evaluate("!audioCtx && music.paused && !openedAudio.length && !musicStarts.length && !taps")
    cover(p, '#stage')
    for selector in ['[data-do=start]', '#nav [data-do=full]', '#nav [data-do=settings]']:
        target(p, selector)
    shot(p, 'home-' + policy)
    if policy == 'missing':
        # Smaller browser windows and nearly square tablets without fullscreen.
        for w, h in [(320, 515), (360, 610), (500, 680), (750, 790), (820, 1180), (390, 844)]:
            p.set_viewport_size({'width': w, 'height': h})
            cover(p, '#stage')
            for selector in ['#nav [data-do=settings]', '#nav [data-do=full]', '[data-do=start]',
                             '#squad button:last-child', '#roster button:last-child', '[data-do="mode:2"]']:
                target(p, selector)
    p.tap('[data-do=start]')
    p.wait_for_function("game?.view==='play' && game.t>0")
    # The opening gesture must unlock both audio paths, even when native
    # fullscreen consumes transient user activation. No follow-up tap here.
    p.wait_for_function("audioCtx?.state==='running' && effectMixer?.bank && effectMixer.samples.size>0")
    gesture = p.evaluate("({taps,openedAudio,musicStarts})")
    expected = [{'tap': 1, 'active': True}]
    assert gesture == {'taps': 1, 'openedAudio': expected, 'musicStarts': expected}, gesture
    cover(p, '#ground', True)
    if policy != 'missing':
        assert p.evaluate('entered.length===1 && entered[0].tap===1 && entered[0].active && entered[0].root'), p.evaluate('entered')
    if policy in ('native', 'lock-denied') and p.evaluate('document.fullscreenEnabled'):
        p.wait_for_function("!!document.fullscreenElement && locks.includes('landscape')")
    if policy in ('missing', 'denied'):
        assert p.evaluate('!document.fullscreenElement')
        assert p.evaluate('!entered.length') == (policy == 'missing')
    # Simulate browser chrome opening/closing followed by two rotations.
    for w, h in [(390, 730), (390, 844), (844, 390), (390, 844)]:
        p.set_viewport_size({'width': w, 'height': h})
        cover(p, '#ground', True)
        for selector in ['[data-do=dash]', '[data-do=skill]', '[data-do=pause]']:
            target(p, selector)
        assert p.evaluate("game.view==='play'")
        shot(p, f'{policy}-{w}x{h}')
    p.tap('[data-do=skill]')
    assert p.evaluate('game.p.scd>0')
    print('PASS', policy, p.evaluate("({full:!!document.fullscreenElement,entered,locks,lockResult,audio:audioCtx.state})"), flush=True)
    site.close()


def stored(p):
    return p.evaluate("k=>JSON.parse(localStorage.getItem(k))", KEY)


def camp(p):
    p.tap('#hud [data-do=pause]')
    p.tap('#modal [data-do=home]')
    p.wait_for_selector('[data-do=resumeRun]')


def upgrade(browser, previous):
    site = Pages(browser, previous=previous)
    p = site.open('2.2')
    assert p.evaluate("gameScreen.rotated && !el('stage').inert")
    cover(p, '#stage')
    p.set_viewport_size({'width': 844, 'height': 390})
    p.wait_for_function("!gameScreen.rotated")
    cover(p, '#stage')
    # All three slots are written through the original client. Pick different
    # heroes and difficulties so a new game or a crossed slot cannot pass.
    p.tap('#nav [data-do=audio]')
    p.tap('#nav [data-do=settings]')
    for _ in range(2):
        p.press('#effectsVolume', 'ArrowLeft')
    p.tap('[data-do="shake:0"]')
    p.tap('.actions [data-do=close]')
    slots = ['run', 'runRaid', 'runLoop']
    for mode in (0, 2, 1):
        p.tap(f'[data-do="mode:{mode}"]')
        p.tap(f'[data-do="beast:{5 + mode}"]')
        p.tap(f'[data-do="diff:{mode}"]')
        p.tap('[data-do=start]')
        if mode == 1:
            for view in ('evolve', 'gene'):
                p.wait_for_function("view=>game.view===view", arg=view)
                p.locator('[data-do^="select:"]').first.tap()
        p.wait_for_function("game.view==='play' && game.t>0")
        camp(p)
    old = stored(p)
    assert not old['audio'] and all(old[key] for key in slots)
    assert old['effects'] == 70 and old['shake'] == 0
    raid = old['runRaid']
    assert raid['phase'] == 1 and len(raid['gen']) == 1
    assert len(raid['org']) == 3 and all(o['star'] >= 2 for o in raid['org'])

    # Same page, origin, URL and profile, new local response bodies only.
    site.source = ROOT
    p.set_viewport_size(PORTRAIT)
    site.open()
    assert stored(p) == old
    assert p.evaluate("profile.autoSkill===false && profile.filmMotion===true")
    for mode in (1, 0, 2):
        if mode != old['mode']:
            p.tap(f'[data-do="mode:{mode}"]')
        target(p, '[data-do=resumeRun]')
        p.tap('[data-do=resumeRun]')
        p.wait_for_function("game?.view==='play' && game.t>0")
        cover(p, '#ground', True)
        assert p.evaluate("!profile.audio && !audioCtx && music.paused && profile.effects===70 && profile.shake===0")
        runtime = p.evaluate("""()=>({
          mode:game.mode,who:game.who,diff:game.diff,wave:game.wave,phase:game.phase,
          route:game.route,gen:game.gen,order:game.order,org:game.org.map(o=>[o.id,o.star])
        })""")
        cp = old[slots[mode]]
        assert runtime['mode'] == mode and runtime['who'] == 5 + mode and runtime['diff'] == mode
        for key in ('who', 'diff', 'wave', 'phase', 'route', 'gen', 'order'):
            assert runtime[key] == cp[key], (mode, key)
        assert sorted(x[1] for x in runtime['org']) == sorted(o['star'] for o in cp['org'])
        assert p.evaluate('game.weapons.length>0&&game.org.every(o=>Skills.eligible(game).some(d=>d.key===o.skill))')
        shot(p, 'upgrade-' + slots[mode])
        camp(p)
        now = stored(p)
        for key, value in old.items():
            if key in slots and now[key].get('skillSchema')==2:
                assert all(now[key][k]==value[k] for k in ('who','wave','diff','gen','gold','phase','order'))
            else:
                assert now[key] == (mode if key == 'mode' else value), (mode, key)
    site.close()
    print('PASS 2.2 to 3.1, all three real slots, equipment, gene, evolution, mute, volume and shake', flush=True)


def new_squad(p, click, last=12):
    """Check actual button centers and artwork after each roster replacement."""
    squad = '[data-do="squad:10"]'
    target(p, squad)
    click(squad)
    assert p.locator('#roster [data-do^="beast:"]').count() == 3
    for who in [i for i in range(10, 13) if i != last] + [last]:
        button = f'[data-do="beast:{who}"]'
        target(p, button)
        click(button)
        p.wait_for_function("""i=>{
          const image=el('big'), tiles=[...document.querySelectorAll('#panel .evgrid img')];
          return profile.who===i && image.complete && image.naturalWidth>0 &&
            image.getAttribute('src')===art(beastId(i)) &&
            document.querySelector('#panel h1').textContent===beasts[i][0] &&
            tiles.length===3 && tiles.every((img,r)=>img.complete && img.naturalWidth>0 &&
              img.getAttribute('src')===art(beastId(i),r));
        }""", arg=who)
        assert p.locator(button).get_attribute('aria-pressed') == 'true'
        assert stored(p)['who'] == who
        target(p, '#panel [data-do=autoSkill]')
        target(p, '[data-do=start]')


def desktop(browser):
    site = Pages(browser, mobile=False)
    p = site.open()
    cover(p, '#stage')
    p.set_viewport_size({'width': 640, 'height': 360})
    cover(p, '#stage')
    new_squad(p, p.click)
    p.click('[data-do=start]')
    p.wait_for_function("game?.view==='play' && game.who===12")
    p.keyboard.down('ArrowRight')
    p.wait_for_function("game?.p.x>W/2")
    p.keyboard.up('ArrowRight')
    assert p.evaluate('!document.fullscreenElement')
    cover(p, '#ground', True)
    shot(p, 'desktop')
    site.close()
    print('PASS small desktop subpath, all new heroes, keyboard movement, no forced fullscreen', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--disable-webgl'])
        previous = release_22()
        if previous:
            upgrade(browser, previous)
        else:
            print('SKIP 2.2 upgrade (supply BASE_22 or clone the Git history)')
        for policy in ['native', 'denied', 'missing', 'lock-denied']:
            start_mobile(browser, policy)
        desktop(browser)
        browser.close()
