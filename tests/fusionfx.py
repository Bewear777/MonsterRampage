"""3.2 battle entry, live fusion choreography and real renderer pixel checks.

CHROMIUM_PATH=/path/to/chromium SHOTS=/tmp/shots python3 tests/fusionfx.py
Use DESKTOP=1 for 1280x720, WEBGL=1 for 3D, or BASELINE=1 plus a local
3.1 entry URL to capture matching pre-change frames.
"""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

source = sys.argv[1] if len(sys.argv)>1 else str(Path(__file__).resolve().parents[1]/'index.html')
url = source if '://' in source else Path(source).resolve().as_uri()
mobile = not os.getenv('DESKTOP')
baseline = bool(os.getenv('BASELINE'))
gl = bool(os.getenv('WEBGL'))
out = os.getenv('SHOTS')
if out:
    Path(out).mkdir(parents=True,exist_ok=True)

# Each case uses two legal, unmodified Lv4 inputs. The shot list indicates
# which simulation ticks to capture (50Hz), not when to trigger an attack.
cases = {
    'moon': ([2,3],[4,12,20]), 'quill': ([0,2],[5]), 'forge': ([2,4],[13,21]),
    'string': ([21,27],[8,19]), 'pack': ([21,23],[5,17]), 'shuttle': ([0,1],[12]),
    'firework': ([0,4],[14,25]), 'polaris': ([50,51],[4,11,17,24]),
    'kite': ([11,15],[5,23]), 'hourglass': ([10,12],[11,30]), 'well': ([10,16],[6,39]),
    'lotus': ([10,15],[18,34]), 'aegis': ([42,44],[9,33]),
    'butterfly': ([23,27],[12,35]), 'parade': ([31,34],[6,18])
}
fixture = """async ([keys,style])=>{
 cancelAnimationFrame(anim);
 const g=new Run(Math.floor(keys[0]/10),1,{...game.bridge,view(){},save(){},note(){},sound(){}});
 g.route=Math.max(0,...keys.map(k=>Skills.get(k).branch));g.phase=1;
 g.org=keys.map(k=>Skills.create(k,4));
 if(!Skills.fuse(g,0,1)||Skills.fusionProfile(keys).style!==style)throw Error(style);
 g.start();g.spawnDelay=8;g.weapons=[];g.org[0].cd=0;g.en=[];g.p.ifr=9;
 for(let [x,y] of [[147,9],[223,-57],[249,63],[332,14],[300,-153],[-203,-51],[-135,82]]){
    const e=g.spawn(5,false,g.p.x+x,g.p.y+y);
    e.hp=e.max=20000;e.speed=0;e.act=8
 }
 if(style==='aegis')for(let j=0;j<5;j++){
    const a=j*tau/5;
    g.fire(offset(g.p,a,119),a+pi,9,7,{bad:true,v:90})
 }
 game=g;profile.quality=2;setupHUD();
 await sprite(beastId(g.who),g.route).decode()
}"""
tick = """([t,style,baseline])=>{
 const g=game;
 while(g.t+1e-5<t/50){
   if(style==='hourglass'&&g.t>.35)g.en[1].x=g.p.x+392;
   g.update(.02,{x:0,y:0})
 }
 hud();paint.render(g);
 if(baseline)return;
 const cues=g.fx.filter(e=>e.fusionFX===style), stages=cues.map(e=>e.k);
 const shots=g.shots.filter(q=>q.fusionShot===style);
 const canvas=document.createElement('canvas');canvas.width=532;canvas.height=310;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const measurements=[];
 for(let quality of [0,1,2]){
   ctx.clearRect(0,0,532,310);
   ctx.save();ctx.translate(200-g.p.x*.67,160-g.p.y*.67);ctx.scale(.67,.67);
   const matrix=ctx.getTransform().toString();
   FusionFX.draw(ctx,g,quality);
   for(const q of shots)FusionFX.shot(ctx,q,quality);
   if(matrix!==ctx.getTransform().toString()||ctx.globalAlpha!==1)throw Error('canvas state leaked');
   ctx.restore();
   const data=new Uint32Array(ctx.getImageData(0,0,532,310).data.buffer);
   let pixels=0,hash=1;
   for(let j=0;j<data.length;j++)if(data[j]){
      pixels++;hash=(Math.imul(31,hash)^j^data[j])>>>0
   }
   measurements.push([pixels,hash])
 }
 return {stages,measurements,shots:shots.length,blocked:cues.find(e=>e.k==='impact'&&e.blocked!=null)?.blocked,
         absorbed:cues.find(e=>e.k==='shield')?.screenState.blocked,remaining:g.shots.filter(q=>q.bad).length}
}"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                         args=['--enable-unsafe-swiftshader' if gl else '--disable-webgl','--no-sandbox'])
    p=b.new_page(viewport={'width':844,'height':390} if mobile else {'width':1280,'height':720},
                 has_touch=mobile,is_mobile=mobile,device_scale_factor=1)
    p.set_default_timeout(10000)
    errs=[]
    p.on('pageerror',lambda e:errs.append(str(e)))
    p.goto(url)
    p.evaluate("document.addEventListener('click',()=>cancelAnimationFrame(anim))")
    (p.tap if mobile else p.click)('[data-do="start"]')
    p.wait_for_function("game?.view==='play'")
    mode=p.evaluate("()=>{cancelAnimationFrame(anim);return paint.mode()}")
    assert mode==('3D' if gl else '兼容'),mode
    sigs=set()
    for style,(keys,times) in cases.items():
        p.evaluate(fixture,[keys,style])
        for t in times:
            result=p.evaluate(tick,[t,style,baseline])
            if out:
                p.screenshot(path=str(Path(out)/f'{style}-{t:02d}.png'))
            if baseline:
                continue
            stages=result['stages']
            assert stages,(style,t,result)
            for count,digest in result['measurements']:
                assert count>80,(style,t,result)
            signature=result['measurements'][1][1]
            assert signature not in sigs,(style,t,result)
            sigs.add(signature)
            if style=='moon':
                assert 'slash'+str(times.index(t)) in stages,stages
            if style in ('quill','kite','shuttle'):
                assert result['shots']>0,result
            if style=='polaris':
                assert ('seal' if t<20 else 'impact') in stages,stages
                if t==11:
                    assert 'spear' in stages and 'impact' in stages,stages
            if style=='hourglass':
                assert ('sand' if t==11 else 'echo') in stages,stages
            if style=='aegis':
                assert result['remaining']==1 and result['absorbed' if t==9 else 'blocked']==4,result
            if style=='lotus':
                assert ('sprout' if t==18 else 'bloom') in stages,stages
        assert not errs,errs
    if not baseline:
        # A nearer distraction must not steal either feather from a wounded
        # target. Resolve a real hit before the second pair can reach the mark.
        p.evaluate(fixture,[cases['kite'][0],'kite'])
        lock=p.evaluate("""()=>{
            const g=game;g.en=[];
            const near=g.spawn(5,false,g.p.x-110,g.p.y);
            const low=g.spawn(5,false,g.p.x+339,g.p.y+38);
            for(const e of g.en){e.hp=e.max=10000;e.speed=0;e.act=8}
            low.hp=500;
            g.update(.02,{x:0,y:0});
            const first=g.shots.filter(q=>q.fusionShot==='kite');
            if(first.length!==2||first.some(q=>q.focus!==low))return false;
            for(let i=0;i<38;i++)g.update(.02,{x:0,y:0});
            return first.every(q=>q.seen[0]===low.uid)&&low.hp<500
        }""")
        assert lock,'kite lost its designated prey'
        # A projectile entering just before the shield fades must also
        # contribute to retaliation. A post-collapse projectile must survive.
        p.evaluate(fixture,[cases['aegis'][0],'aegis'])
        barrier=p.evaluate("""()=>{
            const g=game;g.shots=[];
            const step=n=>{for(let i=0;i<n;i++)g.update(.02,{x:0,y:0})};
            const shot=()=>g.fire(offset(g.p,0,128),pi,9,7,{bad:true,v:100});
            step(23);shot();step(8);shot();step(4);
            const counter=g.fx.find(e=>e.fusionFX==='aegis'&&e.k==='impact'&&e.blocked!=null);
            return [counter?.blocked,g.shots.filter(q=>q.bad).length]
        }""")
        assert barrier==[1,1],barrier
        assert not errs,errs
        print('PASS kite focuses wounded prey and shield blocks late arrivals until collapse')
        print(f'PASS {mode} {p.viewport_size}, {len(cases)} fusions, {len(sigs)} distinct keyframes, 3 quality levels, working projectile counters, unchanged Canvas state.')
    b.close()
