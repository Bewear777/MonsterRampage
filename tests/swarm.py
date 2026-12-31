"""Dense-wave smoke test, including real portrait touch input. Cloud FPS is not handset FPS."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'MonsterRampage-offline.html'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--disable-webgl'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
    errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(source.resolve().as_uri() if source.exists() else str(sys.argv[1]));assert '3.1' in p.title()
    p.tap('[data-do="diff:2"]');p.tap('[data-do=start]');p.wait_for_function("game?.view==='play'&&audioCtx?.state==='running'")
    p.evaluate('''()=>{cancelAnimationFrame(anim);game.wave=8;game.start();cancelAnimationFrame(anim);game.en=[];game.spawnDelay=10;game.p.ifr=200;for(let i=0;i<99;i++) game.spawn(5+i%5,false,game.p.x+240*cos(i*tau/99),game.p.y+158*sin(i*tau/99));}''')
    result=p.evaluate('''async()=>{await Promise.all([5,6,7,8,9].map(i=>sprite(i).decode()));let stamps=[];for(let i=-5;i<25;i++){let t=await new Promise(r=>requestAnimationFrame(r));if(i>=0)stamps.push(t);game.update(.02,{x:.3,y:.1});paint.render(game);if(i%3===0)hud()}return {n:game.en.length,mode:paint.mode(),fps:24*1000/(stamps[24]-stamps[0]),ifr:game.difficulty.ifr,heal:game.difficulty.heal,rotated:gameScreen.rotated,swarmSprites:Object.keys(swarmSprites).length}}''')
    print(result,flush=True);assert result['n']>50 and result['rotated'] and result['heal']==.29 and result['ifr']==.32 and result['swarmSprites']>=5
    assert not errors,errors;p.tap('[data-do=pause]');assert p.evaluate("game.view==='pause'");print('PASS dense wave in portrait fallback, audio start, touch pause',flush=True);b.close()
