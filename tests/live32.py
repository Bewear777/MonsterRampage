"""Check actual browser responses on Pages against the release checkout, and play by touch."""
import os,sys,hashlib
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
url=sys.argv[1] if len(sys.argv)>1 else 'https://bewear777.github.io/MonsterRampage/'
opts={'executable_path':os.getenv('CHROMIUM_PATH'),'args':['--disable-webgl']}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,ignore_https_errors=True)
    errors=[];responses={}
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:responses.update({r.url:r}))
    entry=p.goto(url,timeout=85000)
    print(entry.status,p.url,p.title(),flush=True)
    assert entry.ok and '3.2' in p.title()
    urls=p.evaluate("Array.from(document.querySelectorAll('script[src],link[rel=stylesheet]'),el=>el.src||el.href)")
    for key in [entry.url]+urls:
        r=responses[key]
        path=Path(urlparse(key).path).name if key!=entry.url else 'index.html'
        assert r.ok and hashlib.sha256(r.body()).digest()==hashlib.sha256((root/path).read_bytes()).digest(),(key,r.status)
    print('PASS exact entry and',len(urls),'linked JS/CSS responses',flush=True)
    assert p.evaluate("gameScreen.rotated&&!!WeaponFX&&!!HeroFX&&!!FusionFX&&!!Threats")
    p.tap('[data-do=start]')
    p.wait_for_function("game?.view==='play'&&game.t>0&&audioCtx?.state==='running'")
    p.tap('#controls [data-do=dash]')
    assert p.evaluate('game.p.dcd>0')
    p.set_viewport_size({'width':844,'height':390})
    p.wait_for_function('!gameScreen.rotated')
    p.tap('#controls [data-do=skill]')
    assert p.evaluate('game.p.scd>0')
    p.wait_for_function('game.hits>0')
    p.tap('[data-do=pause]')
    assert p.evaluate("game.view==='pause'&&profile.quality===1")
    assert not errors,errors
    print('PASS portrait tap start, audio, dash, landscape, ultimate, hits, pause',flush=True)
    b.close()
