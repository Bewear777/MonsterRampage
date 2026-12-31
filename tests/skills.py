"""Touch regression at a normal URL or the offline HTML. Seed combat fixtures only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
source=Path(__file__).resolve().parents[1]/'MonsterRampage-offline.html'
url=sys.argv[1] if len(sys.argv)>1 else source.as_uri()
opts={'executable_path':os.getenv('CHROMIUM_PATH'),'args':['--disable-webgl','--no-sandbox']}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
out=os.getenv('SHOTS')
def capture(p,name):
    if out:
        p.wait_for_timeout(300)
        p.screenshot(path=str(Path(out)/name))
def tap(cmd):
    p.tap(f'[data-do="{cmd}"]:visible')
def draft(start):
    p.evaluate('''()=>{cancelAnimationFrame(anim);'''+start+''';game.xp=game.need;game.levels()}''')
    assert p.get_by_text('成长 · 四选一',exact=True).is_visible()
    assert p.locator('.skillChoices .card').count()==4
    assert p.locator('[data-do^="mutation:"]').count()>0 and p.locator('[data-do^="skillPick:"]').count()>0

with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,ignore_https_errors=url.startswith('https'))
    p.set_default_timeout(9500)
    errs=[];p.on('pageerror',lambda e:(errs.append(str(e)),print(e,flush=True)))
    p.goto(url);assert '3.1' in p.title(),p.title()
    tap('diff:1');tap('start');p.wait_for_function("game?.view==='play'")
    assert p.locator('.skillHudSlot').count()==4
    draft('game.level=5;game.route=1;game.phase=1;game.org=[0,1,2,3].map(i=>Skills.create(game.who*10+i,1));game.wave=4')
    capture(p,'skill_learn.png')
    j=p.evaluate("game.learnCards.findIndex(c=>c.skill!==undefined&&c.slot===undefined)");assert j>=0
    tap(f'skillPick:{j}');assert p.get_by_text('四槽已满 · 遗忘选择',exact=True).is_visible()
    capture(p,'skill_forget.png')
    prev=p.evaluate('[game.org.map(o=>o.skill),game.learnCards,game.gold]')
    tap('skillCancel');assert p.evaluate('[game.org.map(o=>o.skill),game.learnCards,game.gold]')==prev
    tap(f'skillPick:{j}');tap('skillForget:2');p.wait_for_function("game.view==='play'")
    assert p.evaluate("game.org.length===4") and p.evaluate('game.org[2].skill')!=prev[0][2]
    draft('game.org.forEach(o=>o.star=4);game.org[0].star=3;game.prismCredits=1')
    j=p.evaluate("game.learnCards.findIndex(c=>c.slot===0)");assert j>=0
    tap(f'skillPick:{j}');p.wait_for_function("game.view==='play'");assert p.evaluate('game.org[0].star===4')
    p.evaluate("""()=>{cancelAnimationFrame(anim);game.en=[];game.spawnDelay=100;game.timer=32;game.p.ifr=200;game.lab=null;game.labUsed=false;game.update(.02,{x:0,y:0});paint.render(game)}""")
    assert p.evaluate('!!game.lab');capture(p,'skill_station.png')
    p.evaluate("""()=>{game.p.x=game.lab.x;game.p.y=game.lab.y;for(let i=0;i<24&&game.view==='play';i++)game.update(.02,{x:0,y:0})}""")
    assert p.get_by_text('研究站 · 技能融合',exact=True).is_visible()
    tap('labPick:0');tap('labPick:1')
    capture(p,'skill_fusion.png')
    assert '北辰霜印' in p.locator('.researchInfo').inner_text()
    tap('labConfirm');p.wait_for_function("game.view==='play'")
    assert p.evaluate("game.org.length===3&&Skills.name(game.org[0])==='北辰霜印'&&game.org[0].combo.length===2")
    assert p.locator('.skillHudSlot.advanced').count()==1
    before=p.evaluate("""()=>{cancelAnimationFrame(anim);game.en=[];game.shots=[];game.circles=[];game.p.ifr=0;game.p.rage=0;game.p.scd=100;game.org.forEach(o=>o.cd=100);game.weapons.forEach(o=>o.cd=100);game.shield(999);game.spawn(5,false,game.p.x+12,game.p.y);return game.p.hp}""")
    p.evaluate("game.update(.02,{x:0,y:0});hud();paint.render(game)")
    assert p.evaluate('game.p.hp')<before
    assert p.locator('#health').inner_text().split(' / ')[0]==str(p.evaluate('Math.ceil(game.p.hp)'))
    assert p.evaluate("JSON.parse(localStorage.getItem(storage)).run.org[0].combo.length") == 2
    p.reload();tap('resumeRun');p.wait_for_function("game?.view==='play'")
    assert p.evaluate("game.org.length===3&&Skills.name(game.org[0])==='北辰霜印'")
    p.evaluate("cancelAnimationFrame(anim);game.labPicks=[];game.go('research')")
    assert p.locator('[data-do="labPick:0"]').is_disabled()
    p.evaluate("handle('labPick:0')");assert p.evaluate("!game.labPicks.length&&!Skills.fuse(game,0,1)")
    tap('labLeave')
    print('PASS portrait, level-up, replacement and cancel, station, named result, damage through shield, reload, secondary fusion blocked',flush=True)
    p.set_viewport_size({'width':844,'height':390});p.wait_for_function('gameScreen.width===844&&!gameScreen.rotated')
    draft('game.level=6;game.gen=[1,2,3,4,5,6];game.prismCredits=1')
    old=p.evaluate("game.gold");tap('draftRoll')
    assert p.evaluate('game.gold')==old-2 and p.locator('[data-do=draftRoll]').is_disabled()
    j=p.evaluate('game.learnCards.findIndex(c=>c.gene!==undefined&&rar(c.gene)===2)');assert j>=0
    tap('mutation:'+str(j));tap('cancelSwap')
    assert p.evaluate('game.gen.join()')=='1,2,3,4,5,6'
    tap('mutation:'+str(j));tap('swap:3')
    assert p.evaluate('game.gen.length===6&&rar(game.gen[3])===2')
    draft('game.level=7')
    j=p.evaluate('game.learnCards.findIndex(c=>c.gene>=basicStart)');assert j>=0
    key=p.evaluate('game.learnCards['+str(j)+'].gene')
    tap('mutation:'+str(j));assert p.evaluate(f'game.stack({key})===1&&game.gen.length===6')
    p.evaluate("cancelAnimationFrame(anim);game.gold=160;game.queue=['shop'];game.advance()")
    capture(p,'weapons.png')
    assert p.get_by_text('波间商店',exact=True).is_visible()
    tap('weaponBuy:0');tap('weaponUp:0')
    assert p.evaluate("game.weapons[0].star===2 && Weapons.count(game,1)===2 && game.org.length===3")
    tap('roll');tap('weaponBuy:0')
    assert p.evaluate('Weapons.count(game,1)===3') and p.locator('.setLine.active').count()==1
    capture(p,'set.png')
    state=p.evaluate('[game.weapons.map(o=>[o.id,o.star]),game.gold,game.mutations,game.gen,game.armory]')
    p.reload();tap('resumeRun')
    assert p.evaluate('[game.weapons.map(o=>[o.id,o.star]),game.gold,game.mutations,game.gen,game.armory]')==state
    tap('weaponInfo:2');capture(p,'sell.png');tap('weaponSell:2')
    assert p.evaluate("Weapons.count(game,1)===2&&game.gold>0")
    tap('weaponInfo:1');tap('weaponSell:1')
    assert not p.locator('.setLine.active').count()
    tap('shopTab:1')
    capture(p,'skill_shop.png')
    j=p.evaluate("game.bag.findIndex(c=>c.skill!==undefined&&c.slot===undefined)");assert j>=0
    tap(f'buy:{j}');assert p.evaluate('game.org.length===4')
    p.evaluate("game.rollShop();game.go('shop')")
    j=p.evaluate("game.bag.findIndex(c=>c.skill!==undefined&&c.slot===undefined)");assert j>=0
    money=p.evaluate('game.gold');tap(f'buy:{j}');assert p.evaluate("game.view==='skillReplace'")
    tap('skillCancel');assert p.evaluate("game.view==='shop'&&game.gold==="+str(money))
    tap('status');capture(p,'status.png');tap('book');tap('book:2')
    assert '共鸣' not in p.locator('.sheet').inner_text()
    tap('book:3');assert p.locator('.read').count()==16
    tap('book:6');assert p.locator('.read').count()==12
    tap('close');tap('back');tap('next')
    assert p.evaluate("game.view==='gate'");p.locator('[data-do^="select:"]').first.tap()
    p.wait_for_function("game?.view==='play'&&game.boss&&game.t>0")
    assert not errs,errs
    print('PASS 844x390 landscape: free choice, reroll, capped gene slots & swap/cancel, buy/upgrade/sell, 2/3 piece sets, saved shop, paid replacement cancel, all guides, boss entry', flush=True)
    b.close()
