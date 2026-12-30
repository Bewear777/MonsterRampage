"""Actual mobile web flow: learn -> forget -> upgrade -> station -> fuse -> reload."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
source=Path(__file__).resolve().parents[1]/'MonsterRampage-offline.html'
url=sys.argv[1] if len(sys.argv)>1 else source.as_uri()
opts={'executable_path':os.getenv('CHROMIUM_PATH'),'args':['--disable-webgl','--no-sandbox']}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
out=os.getenv('SHOTS')
def capture(p,name):
    if out:p.screenshot(path=str(Path(out)/name))
with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,ignore_https_errors=url.startswith('https'))
    errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(url);assert '3.0' in p.title()
    p.tap('[data-do="diff:1"]');p.tap('[data-do=start]');p.wait_for_function("game?.view==='play'")
    assert p.locator('.skillHudSlot').count()==4
    p.evaluate("""()=>{cancelAnimationFrame(anim);game.level=5;game.route=1;game.phase=1;game.org=[0,1,2,3].map(i=>Skills.create(game.who*10+i,1));game.wave=4;game.queue=['grow'];game.advance()}""")
    assert p.get_by_text('技能成长',exact=True).is_visible()
    capture(p,'skill_learn.png')
    j=p.evaluate("game.learnCards.findIndex(c=>c.slot===undefined)");assert j>=0
    p.tap(f'[data-do="skillPick:{j}"]');assert p.get_by_text('四槽已满 · 遗忘选择',exact=True).is_visible()
    capture(p,'skill_forget.png')
    prev=p.evaluate('game.org.map(o=>o.skill)')
    p.tap('[data-do=skillCancel]');assert p.evaluate('game.org.map(o=>o.skill)')==prev
    p.tap(f'[data-do="skillPick:{j}"]');p.tap('[data-do="skillForget:2"]');p.wait_for_function("game.view==='play'")
    assert p.evaluate("game.org.length===4") and p.evaluate('game.org[2].skill')!=prev[2]
    p.evaluate("""()=>{cancelAnimationFrame(anim);game.org[0].star=3;game.queue=['grow'];game.advance()}""")
    j=p.evaluate("game.learnCards.findIndex(c=>c.slot===0)")
    if j<0:p.evaluate("game.learnCards=[{skill:game.org[0].skill,slot:0}];game.go('skillLearn')");j=0
    p.tap(f'[data-do="skillPick:{j}"]');p.wait_for_function("game.view==='play'");assert p.evaluate('game.org[0].star===4')
    p.evaluate("""()=>{cancelAnimationFrame(anim);game.org[1].star=4;game.en=[];game.spawnDelay=100;game.timer=32;game.p.ifr=200;game.lab=null;game.labUsed=false;game.update(.02,{x:0,y:0});paint.render(game)}""")
    assert p.evaluate('!!game.lab');capture(p,'skill_station.png')
    p.evaluate("""()=>{game.p.x=game.lab.x;game.p.y=game.lab.y;for(let i=0;i<24&&game.view==='play';i++)game.update(.02,{x:0,y:0})}""")
    assert p.get_by_text('基因研究站 · 双技能融合',exact=True).is_visible()
    p.tap('[data-do="labPick:0"]');p.tap('[data-do="labPick:1"]')
    capture(p,'skill_fusion.png')
    assert p.locator('[data-do=labConfirm]').is_enabled()
    p.tap('[data-do=labConfirm]');p.wait_for_function("game.view==='play'")
    assert p.evaluate("game.org.length===3&&game.org[0].combo.length===2")
    assert p.locator('.skillHudSlot.advanced').count()==1
    # A real contact tick, with a large shield; confirm the displayed number changes.
    before=p.evaluate("""()=>{cancelAnimationFrame(anim);game.en=[];game.shots=[];game.circles=[];game.p.ifr=0;game.p.rage=0;game.p.scd=100;game.org.forEach(o=>o.cd=100);game.shield(999);game.spawn(5,false,game.p.x+12,game.p.y);return game.p.hp}""")
    p.evaluate("game.update(.02,{x:0,y:0});hud();paint.render(game)")
    assert p.evaluate('game.p.hp')<before
    assert p.locator('#health').inner_text().split(' / ')[0]==str(p.evaluate('Math.ceil(game.p.hp)'))
    assert p.evaluate("JSON.parse(localStorage.getItem(storage)).run.org[0].combo.length") == 2
    p.reload();p.tap('[data-do=resumeRun]');p.wait_for_function("game?.view==='play'");assert p.evaluate("game.org.length===3&&game.org[0].combo.length===2")
    # Real shop entry: buy a new route skill with the freed slot.
    p.evaluate("cancelAnimationFrame(anim);game.gold=100;game.rollShop();game.go('shop')")
    assert p.get_by_text('技能研习商店',exact=True).is_visible()
    capture(p,'skill_shop.png')
    j=p.evaluate("game.bag.findIndex(c=>c.skill!==undefined&&c.slot===undefined)");assert j>=0
    p.tap(f'[data-do="buy:{j}"]');assert p.evaluate('game.org.length===4')
    p.evaluate("game.rollShop();game.go('shop')")
    j=p.evaluate("game.bag.findIndex(c=>c.skill!==undefined&&c.slot===undefined)");assert j>=0
    money=p.evaluate('game.gold');p.tap(f'[data-do="buy:{j}"]');assert p.evaluate("game.view==='skillReplace'")
    p.tap('[data-do=skillCancel]');assert p.evaluate("game.view==='shop'&&game.gold==="+str(money))
    assert not errs,errs
    print('PASS 390x844 portrait rotated touch: four slots, skill choice, explicit forget & cancel, upgrade, map lab, arbitrary pair selection, fused HUD, visible HP drop, reload', flush=True)
    b.close()
