"""Run 3.0 and 3.2 at the same Pages URL, in an isolated mobile Chromium profile.

No network or live data. Requires the 3.0 Git commit and Python Playwright.
Only setup is accelerated (progress, Lv.4 skills, station position). The old
client creates every save and every old fusion through the game's own actions.
"""
from functools import lru_cache
import mimetypes
import os
from pathlib import Path
import subprocess
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
V30 = 'c3ba1bbd8bb6747e4fb0ed1a39217aeb5fd7f796'
SITE = 'https://bewear777.github.io/MonsterRampage/'
SLOTS = ['run', 'runRaid', 'runLoop']


@lru_cache(maxsize=None)
def read(v30, name):
    if v30:
        return subprocess.check_output(['git', 'show', V30 + ':' + name], cwd=ROOT)
    return (ROOT / name).read_bytes()


def stored(p):
    return p.evaluate("JSON.parse(localStorage.getItem('chompevo-v1'))")


def wait(p, name):
    p.wait_for_function('v=>game?.view===v', arg=name)


def tap(p, action):
    p.tap(f'[data-do="{action}"]')


def station(p):
    # Move to the actual station and let its normal stop timer expire.
    p.evaluate("""()=>{
      cancelAnimationFrame(anim);
      const g=game;
      Skills.updateLab(g,.02);
      if(!g.lab)throw Error('missing research station');
      g.p.x=g.lab.x;g.p.y=g.lab.y;g.p.walk=false;g.p.dash=0;
      for(let j=0;j<24&&g.view==='play';j++)Skills.updateLab(g,.02)
    }""")
    wait(p, 'research')


def old_slot(p, mode):
    tap(p, f'mode:{mode}')
    tap(p, f'beast:{5 + mode}')
    tap(p, f'diff:{mode}')
    tap(p, 'start')
    if mode == 1:
        wait(p, 'evolve')
        tap(p, 'select:1')
        wait(p, 'skillLearn')
        tap(p, 'skillSkip')
        wait(p, 'gene')
        p.locator('[data-do^="select:"]').first.tap()
    wait(p, 'play')
    p.evaluate("""m=>{
      cancelAnimationFrame(anim);
      const g=game;
      g.wave=[8,5,23][m];g.route=m;g.phase=m===2?3:1;g.level=[9,6,21][m];
      g.gold=71+m;g.kills=193+m;g.sec=120+m;g.p.hp=g.maxhp-25;
      if(m===2){g.mod=2;g.cleared=23;g.grafts=[1,4,6];g.pet=10;g.petLv=2}
      g.org=Skills.eligible(g).slice(0,4).map(s=>Skills.create(s.key,4));
      g.en=[];g.spawnDelay=100;g.p.ifr=3;g.timer=25;
      g.queue=['gene'];g.advance();
      g.opts=[53,63,42,49].filter(i=>!g.has(i)).slice(0,3);g.go('gene')
    }""", mode)
    p.locator('[data-do^="select:"]').first.tap()
    wait(p, 'play')
    for i in range(1 + mode):
        if i:
            p.evaluate("""()=>{
              cancelAnimationFrame(anim);
              const g=game;
              const next=Skills.available(g)[0];
              if(!Skills.learn(g,{skill:next.key}))throw Error('old learning');
              g.org.at(-1).star=4;g.labUsed=false;g.lab=null
            }""")
        station(p)
        for slot in ([1, 0] if not i else [0, 1]):
            tap(p, f'labPick:{slot}')
        tap(p, 'labConfirm')
        wait(p, 'play')
    size = 2 + mode
    assert p.evaluate('game.org[0].combo.length') == size
    if mode == 2:
        p.evaluate("cancelAnimationFrame(anim);game.queue=['shop'];game.advance()")
        wait(p, 'shop')
        tap(p, 'buy:' + str(p.evaluate('game.bag.length-1')))
        assert p.evaluate('game.bag.at(-1).sold')
        tap(p, 'status')
    else:
        tap(p, 'pause')
    tap(p, 'home')
    p.wait_for_selector('[data-do=resumeRun]')
    cp = stored(p)[SLOTS[mode]]
    assert cp['skillSchema'] == 1 and 'weapons' not in cp and cp['gen']
    assert len(cp['org']) == 3 and len(cp['org'][0]['combo']) == size
    assert cp['who'] == 5 + mode and cp['diff'] == mode
    assert cp['stage'] == ('shop' if mode == 2 else 'entry')


def continue_slot(p, mode, old):
    key = SLOTS[mode]
    cp = old[key]
    others = stored(p)
    tap(p, f'mode:{mode}')
    tap(p, 'resumeRun')
    wait(p, 'shop' if mode == 2 else 'play')
    p.evaluate('cancelAnimationFrame(anim)')
    now = stored(p)
    for other in SLOTS:
        if other != key:
            assert now[other] == others[other], (key, other, 'cross-slot overwrite')
    for field in ('audio', 'effects', 'shake', 'autoSkill', 'filmMotion', 'book', 'ev', 'marks'):
        assert now[field] == old[field], field
    saved = now[key]
    assert saved['skillSchema'] == 2 and saved['mutations'] == {}
    for field in cp.keys() - {'skillSchema', 'org'}:
        assert saved[field] == cp[field], (key, field, saved[field], cp[field])
    assert len(saved['weapons']) == 1 and saved['weapons'][0]['star'] == 1
    assert saved['weapons'][0]['id'] == [3, 7, 1][mode]
    assert p.evaluate('game.mode') == mode
    assert p.evaluate('Skills.ready(game)') == [1, 2]
    assert saved['org'][0]['combo'] == sorted(cp['org'][0]['combo'][:2])
    assert saved['org'][0]['star'] == 4
    assert [(o['skill'], o['star']) for o in saved['org'][1:]] == [
        (o['skill'], o['star']) for o in cp['org'][1:]]
    name = p.evaluate("""()=>{
      const g=game,o=g.org[0],r=Skills.fusionProfile(o.combo);
      if(Skills.name(o)!==r.name||Skills.describe(o)!==r.desc||o.id!==r.visual)
        throw Error('migrated fusion does not match its recipe');
      if(o.combo.some(k=>r.name.includes(Skills.get(k).name)))throw Error('compound title');
      return r.name
    }""")
    if mode == 2:
        assert len(saved['armory']) == 3
        tap(p, 'shopTab:1')
        assert name in p.locator('[data-do="skillInfo:0"]').inner_text()
        assert p.locator('[data-do^="buy:"]').last.is_disabled()
        tap(p, 'shopTab:0')
        spend = p.evaluate('Weapons.price(game,0)+game.armory[0].cost')
        tap(p, 'weaponUp:0')
        tap(p, 'weaponBuy:0')
        saved = stored(p)[key]
        assert saved['gold'] == cp['gold'] - spend
        assert [o['star'] for o in saved['weapons']] == [2, 1]
        assert saved['armory'][0]['sold'] and saved['bag'] == cp['bag']
    # Second reload of the converted save must not grant more equipment or
    # change the result of the original pairing.
    p.reload()
    tap(p, 'resumeRun')
    wait(p, 'shop' if mode == 2 else 'play')
    repeated = stored(p)[key]
    # The newly purchased weapon's temporary attack cooldown is reset
    # to its wave-start delay. Equipment, stars and purchases must persist.
    assert [(o['id'], o['star']) for o in repeated['weapons']] == [
        (o['id'], o['star']) for o in saved['weapons']]
    for field in saved.keys() - {'weapons'}:
        assert repeated[field] == saved[field], (key, 'repeat migration', field, repeated[field], saved[field])
    if mode == 2:
        tap(p, 'next')
        wait(p, 'play')
        assert p.evaluate('game.wave') == cp['wave'] + 1
    p.wait_for_function('game.t>0')
    p.evaluate('cancelAnimationFrame(anim)')
    assert p.locator('.skillHudSlot.advanced').get_attribute('title') == name
    assert p.evaluate("""()=>{
      const snapshot=JSON.stringify(game.org);
      return !Skills.fuse(game,0,1)&&!Skills.fuse(game,2,0)&&snapshot===JSON.stringify(game.org)
    }""")
    station(p)
    locked = p.locator('[data-do="labPick:0"]')
    assert locked.is_disabled() and name in locked.inner_text()
    assert not p.locator('[data-do="labPick:1"]').is_disabled()
    tap(p, 'labPick:1')
    assert p.locator('[data-do=labConfirm]').is_disabled()
    tap(p, 'labPick:2')
    assert p.locator('[data-do=labConfirm]').is_enabled()
    tap(p, 'labLeave')
    wait(p, 'play')
    tap(p, 'pause')
    tap(p, 'home')
    print('PASS', key, cp['stage'], cp['org'][0]['combo'], '→', name,
          'locked against re-fusion, persisted after reload', flush=True)


def main():
    v30 = True
    errors = []
    def local(route):
        request = route.request
        path = unquote(urlsplit(request.url).path)
        if request.method != 'GET' or not request.url.startswith(SITE) or '..' in path.split('/') or '//' in path:
            errors.append(request.url)
            return route.abort()
        name = path[len('/MonsterRampage/'):] or 'index.html'
        route.fulfill(body=read(v30, name), content_type=mimetypes.guess_type(name)[0])

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--disable-webgl'])
        p = browser.new_page(viewport={'width':844,'height':390}, device_scale_factor=1,
                             is_mobile=True, has_touch=True, service_workers='block')
        p.set_default_timeout(8000)
        p.on('pageerror', lambda ex: errors.append(str(ex)))
        p.route('**/*', local)
        p.add_init_script('Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined')
        p.goto(SITE)
        assert p.url == SITE and '3.0' in p.title()
        p.tap('#nav [data-do=audio]')
        p.tap('#panel [data-do=autoSkill]')
        p.tap('#nav [data-do=settings]')
        for _ in range(2):
            p.press('#effectsVolume', 'ArrowLeft')
        tap(p, 'shake:0')
        tap(p, 'filmMotion')
        p.tap('.actions [data-do=close]')
        for mode in (0, 1, 2):
            old_slot(p, mode)
        old = stored(p)
        assert old['autoSkill'] and not old['audio'] and not old['filmMotion']
        assert old['effects'] == 70 and old['shake'] == 0
        assert not errors, errors
        print('PASS original 3.0 wrote all 3 saves by trusted taps', flush=True)
        v30 = False
        p.set_viewport_size({'width':390,'height':844})
        p.reload()
        assert p.url == SITE and '3.2' in p.title() and p.evaluate('gameScreen.rotated')
        assert stored(p) == old
        for mode in (0, 1, 2):
            if mode == 1:
                p.set_viewport_size({'width':844,'height':390})
                p.wait_for_function('!gameScreen.rotated')
            continue_slot(p, mode, old)
            assert not errors, errors
        browser.close()
    print('PASS 3.0 → 3.2 same-origin migration, controls, purchase, progress, settings, no cross-slot writes')


if __name__ == '__main__':
    main()
