"""Changes in actual battle pixels for all forms, using the offline file by default.
Pass index.html as the first argument to test the source before packaging.
Only manual renders are issued. Auto switching stays out of this renderer test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import sys

source = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "MonsterRampage-offline.html"

with sync_playwright() as pw:
    args=['--disable-webgl'] if os.getenv('NO_WEBGL') else ['--enable-unsafe-swiftshader']
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=args)
    p=b.new_page(viewport={'width':844,'height':390},is_mobile=True,has_touch=True)
    errors=[]
    p.on("pageerror",lambda err: errors.append(str(err)))
    p.goto(source.resolve().as_uri())
    assert p.evaluate("beasts.length===13 && beasts.every(b=>b[11].length===3)")
    p.evaluate("""async()=>{
      profile.audio=false;start();cancelAnimationFrame(anim);
      const heroes=beasts.flatMap((_,i)=>[-1,0,1,2].map(r=>sprite(beastId(i),r)));
      await Promise.all(heroes.map(img=>img.decode()));
      if(new Set(heroes.map(img=>img.src)).size!==52)throw Error('Reused hero sprite');
      if(heroes.some(img=>!img.naturalWidth||!img.naturalHeight))throw Error('Empty hero sprite');
      window.probe=(who,route)=>{
        const g=game=new Run(who,1,bridge);g.start();cancelAnimationFrame(anim);
        g.route=route;g.phase=route<0?0:3;g.en=[];g.allies=[];g.org=[];
        function frame(){
          paint.render(g);
          let c=document.createElement('canvas'),q=c.getContext('2d',{willReadFrequently:true});
          c.width=180;c.height=160;
          let v=paint.view(),x=(g.p.x-v.left)*v.zoom-90,y=(g.p.y-v.up)*v.zoom-118;
          for(let id of ['ground','models','effects']) {
            if(id==='models'&&paint.mode()!=='3D')continue;
            let src=el(id);
            q.drawImage(src,0,0,src.width,src.height,-x,-y,innerWidth,innerHeight)
          }
          return new Uint32Array(q.getImageData(0,0,180,160).data.buffer)
        }
        const bare=frame();
        return [false,true].map(same=>{
          g.org=ids(6).map(i=>({id:same?(who*4+route+1)%15:(i+who)%15,star:same?4:i%4+1,cd:0}));
          const full=frame();let count=0;
          for(let j=0;j<full.length;j++)if(bare[j]!==full[j])count++;
          return count
        })
      }
    }""")
    mode=p.evaluate("paint.mode()")
    assert mode==('兼容' if os.getenv('NO_WEBGL') else '3D'),mode
    samples=[]
    for i in range(13):
        for r in range(-1,3):
            changed=p.evaluate("a=>probe(...a)",[i,r])
            assert min(changed)>400,(i,r,mode,changed)
            samples.extend(changed)
        print(i,end=' ',flush=True)
    # Simulate a prolonged stall, then check that the complete 2D path renders.
    p.evaluate("()=>{for(let i=0;i<3;i++) paint.frameBudget(250);paint.render(game)}")
    assert p.evaluate('paint.mode()')=='兼容'
    assert not errors,errors[:3]
    print('PASS 13 heroes and 39 evolutions',mode,len(samples),'mixed and duplicate loadouts, minimum changed pixels',min(samples))
    b.close()
