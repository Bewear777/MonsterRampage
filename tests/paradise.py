"""Mobile touch and canvas test for the rainbow gene."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
source=Path(__file__).resolve().parents[1]/'MonsterRampage-offline.html'
url=sys.argv[1] if len(sys.argv)>1 else source.as_uri()
opts={'executable_path':os.getenv('CHROMIUM_PATH'),'args':['--disable-webgl','--no-sandbox']}
if url.startswith('https') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
with sync_playwright() as pw:
    b=pw.chromium.launch(**opts)
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,ignore_https_errors=url.startswith('https'))
    errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(url);assert '2.4.1' in p.title()
    p.tap('[data-do="diff:2"]');p.tap('[data-do=start]');p.wait_for_function("game?.view==='play'")
    p.evaluate("""()=>{cancelAnimationFrame(anim); game.gen=[63];game.en=[];game.allies=[];game.spawnDelay=100;game.p.scd=0;game.p.ifr=200;for(let i=0;i<60;i++)game.spawn(5+i%5,false,game.p.x+230*cos(i*tau/60),game.p.y+180*sin(i*tau/60));}""")
    p.tap('#controls [data-do=skill]')
    p.wait_for_function("game.allies.filter(a=>a.paradise).length===2")
    result=p.evaluate("""async()=>{await Promise.all([beastId(game.who),5,6,7,8,9].map(i=>sprite(i).decode()));let labels=[],models=0;const proto=CanvasRenderingContext2D.prototype,old=proto.strokeText,draw=proto.drawImage,hero=sprite(beastId(game.who));proto.strokeText=function(s,...args){if(typeof s==='string'&&s.startsWith('灵兽 '))labels.push(s);return old.call(this,s,...args)};proto.drawImage=function(img,...args){if(img===hero)models++;return draw.call(this,img,...args)};try{paint.render(game)}finally{proto.strokeText=old;proto.drawImage=draw}return {labels,models,count:game.allies.filter(a=>a.paradise).length,mode:paint.mode(),rotated:gameScreen.rotated}}""")
    print(result,flush=True)
    assert result['labels']==['灵兽 8s','灵兽 8s'] and result['models']>=3 and result['rotated'] and result['count']==2
    assert not errs,errs
    if os.getenv('SHOTS'):p.screenshot(path=os.environ['SHOTS'])
    b.close()
