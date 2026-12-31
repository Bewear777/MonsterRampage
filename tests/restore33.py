"""Exercise 3.2 -> 3.3 via one mobile Pages URL, with no external requests.

Run python3 tests/restore32.py in the Git checkout, or set BASE_32 to an
extracted 3.2 directory. The previous client writes all three checkpoints.
We accelerate the build, then use actual station, shop and resume buttons.
"""
from contextlib import contextmanager
from io import BytesIO
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

from entry import Pages, ROOT, PORTRAIT
from migrate31 import SLOTS, station, stored, tap, wait

V32 = '6a25a5825e190289f75ffafd192cceda3d2863c6'
LANDSCAPE = {'width': 844, 'height': 390}


@contextmanager
def release():
    if os.getenv('BASE_32'):
        yield Path(os.environ['BASE_32']).resolve()
        return
    archive = subprocess.check_output(['git', 'archive', '--format=zip', V32], cwd=ROOT)
    with TemporaryDirectory() as temp, ZipFile(BytesIO(archive)) as source:
        source.extractall(temp)
        yield Path(temp)


def setup(p, mode):
    tap(p, f'mode:{mode}')
    tap(p, f'beast:{5 + mode}')
    tap(p, f'diff:{mode}')
    tap(p, 'start')
    if mode == 1:
        wait(p, 'evolve')
        tap(p, 'select:1')
        wait(p, 'skillLearn')
        tap(p, 'skillSkip')
    wait(p, 'play')
    p.evaluate("""m=>{
      cancelAnimationFrame(anim);
      const g=game;
      g.wave=[7,5,23][m];g.route=m;g.phase=m===2?3:1;g.level=[9,6,21][m];
      g.gold=86+m;g.kills=84+m;g.sec=170+m;g.gen=[63,42+m];
      if(m===2){g.mod=2;g.cleared=23;g.grafts=[1,4,6];g.pet=10;g.petLv=2}
      for(const id of [72,72,73+m,77,81])if(!g.mutate(id))throw Error('mutation');
      g.org=Skills.eligible(g).slice(0,4).map(s=>Skills.create(s.key,4));
      g.en=[];g.timer=25;g.spawnDelay=100;g.p.ifr=3
    }""", mode)
    station(p)
    tap(p, 'labPick:0')
    tap(p, 'labPick:1')
    tap(p, 'labConfirm')
    wait(p, 'play')
    # Select known offers so every mode buys a different full weapon set.
    p.evaluate("""m=>{
      cancelAnimationFrame(anim);
      const g=game;
      g.org.push(Skills.create(Skills.eligible(g).at(-1).key,3));
      g.queue=['shop'];g.advance();
      g.armory=[1,2,0].map(k=>({id:3*m+k,cost:10,sold:false}));
      g.weapons=[{id:3*m,star:3,cd:0}];g.armory[2]={id:(3*m+3)%9,cost:10,sold:false};
      g.shopUpdate()
    }""", mode)
    wait(p, 'shop')
    for action in ('weaponBuy:0', 'weaponBuy:1', 'weaponUp:0', 'weaponUp:1'):
        tap(p, action)
    if mode == 2:
        tap(p, 'status')
    else:
        tap(p, 'next')
        wait(p, 'play')
        tap(p, 'pause')
    tap(p, 'home')
    p.wait_for_selector('[data-do=resumeRun]')
    cp = stored(p)[SLOTS[mode]]
    assert cp['stage'] == ('shop' if mode == 2 else 'entry')
    assert cp['skillSchema'] == 2 and len(cp['org']) == 4 and cp['org'][0]['combo']
    assert [w['star'] for w in cp['weapons']] == [4, 2, 1]
    assert cp['mutations']['72'] == 2 and len(cp['gen']) == 2


def options(p, quality, calm):
    p.tap('#nav [data-do=settings]')
    tap(p, f'quality:{quality}')
    if p.locator('[data-do=calmFx]').get_attribute('aria-checked') != str(calm).lower():
        tap(p, 'calmFx')
    p.tap('.actions [data-do=close]')
    prefs = stored(p)
    assert (prefs['quality'], prefs['calmFx']) == (quality, calm)
    p.reload()
    p.tap('#nav [data-do=settings]')
    assert p.locator('.qualityChoice .on').get_attribute('data-do') == f'quality:{quality}'
    assert p.locator('[data-do=calmFx]').get_attribute('aria-checked') == str(calm).lower()
    p.tap('.actions [data-do=close]')


def verify(p, old, mode):
    key = SLOTS[mode]
    cp = old[key]
    before = stored(p)
    tap(p, f'mode:{mode}')
    tap(p, 'resumeRun')
    wait(p, 'shop' if mode == 2 else 'play')
    latest = stored(p)
    for other in SLOTS:
        if other != key:
            assert latest[other] == before[other], other
    for field in ('audio', 'autoSkill', 'filmMotion', 'shake', 'effects', 'ev', 'book'):
        assert latest[field] == old[field], field
    saved = latest[key]
    for field in ('skillSchema', 'stage', 'who', 'diff', 'wave', 'grafts', 'pet', 'petLv',
                  'level', 'xp', 'kills', 'gold', 'gen', 'route', 'phase', 'mutations',
                  'rush', 'endless', 'order', 'round', 'foes', 'prismCredits'):
        assert saved[field] == cp[field], (key, field)
    # Start-of-wave cooldowns deliberately reset.
    for field in ('weapons', 'org'):
        def build(rows):
            return [{k: v for k, v in row.items() if k != 'cd'} for row in rows]
        assert build(saved[field]) == build(cp[field]), (key, field)
    if mode == 2:
        assert saved['armory'] == [] and saved['bag'] == cp['bag']
        assert p.locator('[data-do^=weaponUp], [data-do^=weaponBuy]').count()==0
        tap(p, 'next')
        wait(p, 'play')
    p.wait_for_function('game.t>0')
    p.evaluate('cancelAnimationFrame(anim);paint.render(game)')
    assert p.evaluate('paint.quality()') == [0, 2, 1][mode]
    assert p.evaluate("""m=>game.mode===m && Weapons.count(game,m)===3 &&
      game.stack(72)===2 && !Skills.fuse(game,0,1) &&
      Skills.ready(game).join(',')==='1,2'""", mode)
    name = p.evaluate('Skills.name(game.org[0])')
    assert p.locator('.skillHudSlot.advanced').get_attribute('title') == name
    if mode == 1:
        p.emulate_media(reduced_motion='reduce')
        assert p.evaluate('paint.render(game);paint.quality()') == 0
        p.emulate_media(reduced_motion='no-preference')
        assert p.evaluate('paint.render(game);paint.quality()') == 2
    tap(p, 'pause')
    tap(p, 'home')
    print('PASS', key, cp['stage'], name, 'locked, 3 weapons, 4 skills, genes and settings', flush=True)


def main():
    with release() as source, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--disable-webgl'])
        site = Pages(browser, previous=source)
        p = site.page
        p.set_viewport_size(LANDSCAPE)
        p.add_init_script('Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined')
        site.open('3.2')
        p.tap('#nav [data-do=audio]')
        p.tap('#panel [data-do=autoSkill]')
        p.tap('#nav [data-do=settings]')
        tap(p, 'filmMotion')
        tap(p, 'shake:0')
        p.tap('.actions [data-do=close]')
        for mode in range(3):
            setup(p, mode)
        old = stored(p)
        assert old['quality']==1 and not old['calmFx']
        print('PASS original 3.2 wrote all three slots', flush=True)
        site.source = ROOT
        p.set_viewport_size(PORTRAIT)
        site.open('3.3')
        assert stored(p) == old and p.evaluate('gameScreen.rotated && profile.quality===1 && !profile.calmFx')
        options(p, 0, False)
        for mode, (quality, calm) in enumerate([(2, True), (2, False), (1, False)]):
            if mode == 1:
                p.set_viewport_size(LANDSCAPE)
            options(p, quality, calm)
            verify(p, old, mode)
        site.close()
        browser.close()
    print('PASS 3.2 -> 3.3 same origin, isolated slots, quality persisted, reduced motion and system override')


if __name__ == '__main__':
    main()
