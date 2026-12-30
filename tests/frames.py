"""Repeatable mobile emulation. Run after offline.py. No actual phone measurements."""
import os
from pathlib import Path
from statistics import median
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
frames = int(os.getenv('FRAMES','24'))
mobs = int(os.getenv('MOBS','12'))
sound = bool(os.getenv('SOUND'))
with sync_playwright() as pw:
    flags = ['--disable-webgl'] if os.getenv('NO_WEBGL') else [
        '--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']
    if os.getenv('DEFAULT_ANGLE') and not os.getenv('NO_WEBGL'):
        flags=['--enable-unsafe-swiftshader']
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=flags)
    page = browser.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,
                            device_scale_factor=float(os.getenv('DPR','1')))
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto((root / 'MonsterRampage-offline.html').as_uri())
    if sound:
        page.tap('[data-do=start]')
        page.wait_for_function("audioCtx?.state==='running' && game?.view==='play'")
    page.evaluate("""([enabled,mobs]) => {
      if(!enabled){profile.audio=false;start()}
      cancelAnimationFrame(anim);
      window.measure=async (who,same,n,auto)=>{
        let g=game=new Run(who,1,bridge);
        g.wave=12;g.phase=3;g.route=who%3;g.level=15;g.gen=[2,4,17,34,40,63];g.grafts=[1,6];
        g.org=ids(6).map(i=>({id:same?who:(who+i)%15,star:4,cd:0}));
        g.start();cancelAnimationFrame(anim);
        g.en=[];g.spawnDelay=5;g.p.ifr=20;
        for(let i=0;i<mobs;i++)g.spawn(5+i%5,false,g.p.x+224*cos(i*tau/mobs),g.p.y+141*sin(i*tau/mobs));
        let stamps=[],last=0;
        for(let i=-4;i<=n;i++){
          let now=await new Promise(resolve=>requestAnimationFrame(resolve));
          if(i>=0)stamps.push(now);
          if(auto&&last)paint.frameBudget(now-last);last=now;
          g.update(.02,{x:.2,y:.1});paint.render(g);
          if(i%3===0)hud()
        }
        if(g.view!=='play')throw Error(g.view);
        return +(n*1000/(stamps[n]-stamps[0])).toFixed(1)
      };
    }""", [sound, mobs])
    print('browser',browser.version,'mode',page.evaluate('paint.mode()'),'frames/sample',frames,'mobs',mobs,'audio',sound,flush=True)
    for same in (False,True):
        fps = []
        for who in range(10):
            fps.append(page.evaluate('args=>measure(...args)',[who,same,frames,not bool(os.getenv('RAW_GL'))]))
            print(who, fps[-1],end=' | ',flush=True)
        print('duplicate' if same else 'mixed','median',round(median(fps),1),'range',min(fps),max(fps),'end mode',page.evaluate('paint.mode()'),flush=True)
    if sound:
        print('Rendered impact types', page.evaluate('Array.from(effectMixer.samples.keys())'))
        assert page.evaluate('effectMixer.samples.size>=3')
    assert not errors, errors[:3]
    browser.close()
