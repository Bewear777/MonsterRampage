"""Check real rendered impact pixels, preferences and camera motion offline."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root/'MonsterRampage-offline.html').as_uri())
    page.tap('[data-do=start]')
    page.wait_for_function("game?.view==='play' && game.t>0")
    page.tap('#hud [data-do=pause]')
    page.tap('#modal [data-do=settings]')
    for i in [2, 1, 0]:
        page.tap('[data-do="shake:%s"]' % i)
        assert page.evaluate("i=>profile.shake===i && JSON.parse(localStorage.getItem(storage)).shake===i", i)
    page.tap('.actions [data-do=close]')
    assert page.evaluate("game.view==='pause' && activeModal==='pause'")
    page.tap('[data-do=back]')
    page.reload()
    assert page.evaluate('profile.shake===0')
    page.tap('[data-do=resumeRun]')
    page.wait_for_function("game?.view==='play' && game.t>0")
    report = page.evaluate("""async () => {
      cancelAnimationFrame(anim);
      const g=game,p=g.p;
      g.en=[];g.shots=[];g.fx=[];g.texts=[];g.impacts=[];g.t=4;
      g.p.walk=false;g.p.rage=3;
      const e=g.spawn(6,false,p.x+157,p.y);
      e.hp=e.max=1000;
      g.attackPose(0,6,0);g.hit(e,22,6);
      await Promise.all([sprite(6).decode(),sprite(beastId(g.who)).decode()]);
      el('banner').className='';
      const c=el('effects').getContext('2d',{willReadFrequently:true});
      const mark=g.impacts[0];
      function sample(){
        paint.render(g);
        let v=paint.view();
        return c.getImageData((mark.x-v.left)*v.zoom-50,(mark.y-v.up)*v.zoom-50,100,100).data;
      }
      const a=sample(),store=g.impacts;g.impacts=[];
      const b=sample();g.impacts=store;
      const changed=a.reduce((n,v,i)=>n+Number(i%4===3 && v!==b[i]),0);
      window.motion=()=>{
        g.shake=6;g.kickTime=g.t;g.kickAngle=0;
        const samples=[0,1,2].map(k=>{
          profile.shake=k;paint.change();paint.render(g);return paint.view()
        });
        return samples.map(v=>+((v.left-samples[0].left)*v.zoom).toFixed(2))
      };
      return {changed,shake:motion(),crit:e.label.critical,rotated:gameScreen.rotated}
    }""")
    assert report['crit'] and report['rotated'] and report['changed'] > 80, report
    assert report['shake'] == [0, 1.56, 3], report
    if os.getenv('SHOTS'):
        page.screenshot(path=Path(os.environ['SHOTS']) / 'feedback.png', scale='css')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
    assert page.evaluate('motion()') == [0, 0, 0]
    assert not errors, errors
    print('PASS pause settings and reload, critical pixels, camera offset in CSS pixels', report,
          'reduced motion [0, 0, 0]')
    browser.close()
