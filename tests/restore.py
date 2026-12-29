"""Restore synthetic output of e9f9c87's Run.checkpoint in a fresh browser.
Verifies actual localStorage slots and the four view bounds in offline HTML."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os

here=Path(__file__).resolve().parent
fixture=json.loads((here/'profile-2.0.json').read_text())
url=(here.parent/'MonsterRampage-offline.html').as_uri()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-webgl'])
    p=b.new_page(is_mobile=True,has_touch=True,viewport={'width':844,'height':390})
    errors=[]
    external=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('request',lambda req: external.append(req.url) if req.url.startswith(('http:','https:')) else None)
    p.goto(url)
    p.evaluate("obj=>localStorage.setItem('chompevo-v1',JSON.stringify(obj))",fixture)
    p.reload()
    for mode,key in enumerate(['run','runRaid','runLoop']):
        expect=fixture[key]
        p.tap('[data-do="mode:'+str(mode)+'"]')
        p.tap('[data-do=resumeRun]')
        p.wait_for_function('game?.view==="'+('shop' if mode==0 else 'play')+'"')
        current=p.evaluate("""()=>{cancelAnimationFrame(anim);return {
          mode:game.mode,who:game.who,route:game.route,phase:game.phase,
          gen:game.gen,grafts:game.grafts,pet:game.pet,petLv:game.petLv,wave:game.wave,
          order:game.order,mod:game.mod,org:game.org.map(o=>[o.id,o.star])
        }}""")
        assert current['mode']==mode
        for k in ['who','route','phase','gen','grafts','pet','petLv','wave','order','mod']:
            assert current[k]==expect[k],(k,current[k],expect[k])
        assert current['org']==[[o['id'],o['star']] for o in expect['org']]
        if mode==0:
            assert p.evaluate('game.bag')==expect['bag']
            p.tap('[data-do=next]')
        p.wait_for_function("game.view==='play'")
        p.evaluate('cancelAnimationFrame(anim)')
        assert p.evaluate("""()=>{
          let g=game;
          for(let [x,y] of [[X,Y],[W-X,Y],[W-X,H-Y],[X,H-Y],[W/2,H/2]]){
           g.p.x=x;g.p.y=y;g.t+=.08;paint.render(g);
           let v=paint.view(),sx=(x-v.left)*v.zoom,sy=(y-v.up)*v.zoom;
           if(!(sx>=95&&sx<=innerWidth-120&&sy>=105&&sy<=innerHeight-68))return false
          }
          return true
        }""")
        p.evaluate('openPause()')
        p.tap('[data-do=home]')
        p.reload()
        stored=p.evaluate("JSON.parse(localStorage.getItem('chompevo-v1'))")
        for k in ['book','ev','hunted','best','wins','raidBest','loopBest','unlocked','trail']:
            assert stored[k]==fixture[k]
        for k in ['run','runRaid','runLoop'][mode+1:]:
            assert stored[k]==fixture[k]
    assert not errors and not external,(errors,external)
    print('PASS 2.0 shop + boss rush + endless slots, collection and records, 15 camera positions, no HTTP requests')
    b.close()
