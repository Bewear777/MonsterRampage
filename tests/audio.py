"""Chromium Web Audio regression. CHROMIUM_PATH may select a local Chromium.
Run without arguments for a loopback copy of the site, or pass the single-file HTML.
Only the page itself loads its original audio. No external audio or devices required.
"""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


@contextmanager
def local_game():
    if len(sys.argv) > 1:
        yield Path(sys.argv[1]).resolve().as_uri()
        return

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(root))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            thread.join()


def check_buffers(p):
    # Render the actual source/gain/limiter graph, not just the dry samples.
    report = p.evaluate("""async ()=>{
      async function render(keys, level) {
        const ctx=new OfflineAudioContext(1,16800,48000),mix=new EffectMixer(ctx);
        mix.setLevel(level);
        const accepted=keys.map(k=>mix.play(k));
        const out=(await ctx.startRendering()).getChannelData(0);
        let peak=0,energy=0,tail=0;
        for(let i=0;i<out.length;i++){
          peak=Math.max(peak,Math.abs(out[i]));
          energy+=out[i]**2;
          if(i>=16000)tail=Math.max(tail,Math.abs(out[i]))
        }
        return {accepted,peak,tail,rms:Math.sqrt(energy/out.length)}
      }
      const keys=Object.keys(hitSounds),out={};
      for(const k of keys)out[k]=await render([k],100);
      const burst=await render(['melee','ice','crit','boss','hurt','block',...Array(2000).fill('fire')],100);
      const quiet=await render(['melee'],20),louder=await render(['melee'],40);
      return {out,burst:{...burst,accepted:burst.accepted.flatMap((v,k)=>v?[k]:[])},
              ratio:louder.rms/quiet.rms,mute:await render(keys,0)}
    }""")
    assert set(report['out']) == set('melee ranged fire ice thunder poison crit boss hurt block'.split())
    peaks = []
    for key, value in report['out'].items():
        assert value['accepted'] == [True] and value['rms'] > .018 and value['tail'] == 0, (key, value)
        assert .18 < value['peak'] <= .601, (key, value)
        peaks.append(value['peak'])
    assert len({round(v['rms'], 6) for v in report['out'].values()}) == 10
    assert report['burst']['accepted'] == [0, 2, 4] and report['burst']['peak'] <= .601
    assert 1.95 < report['ratio'] < 2.05 and report['mute']['peak'] == 0
    print('PASS offline Web Audio: 10 distinct impacts, 20/40%% gain ratio %.2f, single peaks %.3f–%.3f,'
          ' 3 of 2006 simultaneous calls admitted (peak %.3f)' %
          (report['ratio'], min(peaks), max(peaks), report['burst']['peak']), flush=True)


def check_gesture(p):
    assert p.evaluate("!audioCtx && music.paused && !sound('melee')")
    p.tap('[data-do=start]')
    p.wait_for_function("game?.view==='play' && audioCtx?.state==='running' && effectMixer?.bank")
    p.wait_for_function("effectMixer.samples.size>0")
    assert p.evaluate("()=>{cancelAnimationFrame(anim);return effectMixer.samples.has('ice')}") is True
    p.wait_for_function("effectMixer.live.size===0")
    audible = p.evaluate("""async ()=>{
      const meter=audioCtx.createAnalyser();
      meter.fftSize=8192;effectMixer.bus.connect(meter);
      const samples=new Float32Array(meter.fftSize);
      const before=effectMixer.samples.get('ice');
      const started=sound('ice');
      let peak=0;
      for(let n=0;n<12;n++){
        await new Promise(resolve=>setTimeout(resolve,16));
        meter.getFloatTimeDomainData(samples);
        for(let i=0;i<samples.length;i++)peak=Math.max(peak,Math.abs(samples[i]))
      }
      effectMixer.bus.disconnect(meter);
      return {peak,started,cached:before===effectMixer.samples.get('ice')}
    }""")
    assert audible['started'] and audible['cached'] and audible['peak'] > .04, audible
    p.tap('#battle [data-do=audio]')
    assert p.evaluate("!profile.audio && !effectMixer.level && music.paused && !sound('crit')")
    p.tap('#battle [data-do=audio]')
    assert p.evaluate("profile.audio && effectMixer.level===.8")
    print('PASS gesture unlock, first automatic ice hit, cached waveform, live bus peak %.3f, mute and unmute'
          % audible['peak'], flush=True)


def check_misses(p):
    p.wait_for_function("effectMixer.live.size===0")
    report = p.evaluate("""async ()=>{
      const requested=[],idle={x:0,y:0};
      const g=new Run(8,1,{view(){},save(){},note(){},sound(k){
        if(hitSounds[k])requested.push(k);
        return bridge.sound(k)
      }});
      g.route=0;g.phase=1;g.start();
      g.en=[];g.org=[];g.spawnDelay=99;g.field.nextSite=g.field.nextItem=99;
      const before=effectMixer.serial;
      // This evolution bites on dash even without a target. The dash itself
      // has a legacy movement sound, so count only started impact sources.
      g.dash();
      const swung=g.fx.some(z=>z.r===171),afterSwing=effectMixer.serial-before;
      for(let i=0;i<12;i++)g.update(.02,idle);
      const e=g.spawn(6,false,g.p.x+325,g.p.y);
      e.hp=e.max=10000;e.speed=0;
      g.org=[{id:2,star:1,cd:0}];
      function launch(){
        g.org[0].cd=0;g.update(.02,idle);g.org[0].cd=99;
        return g.shots.find(q=>q.k===2)
      }
      const shot=launch(),start=shot.x;
      e.y+=280; // Dodge after the cannon has already fired.
      for(let i=0;i<85;i++)g.update(.02,idle);
      const missed={swung,afterSwing,expired:shot.t<=0&&!g.shots.includes(shot),
        travel:shot.x-start,seen:shot.seen.length,damage:e.max-e.hp,hits:g.hits,
        voices:effectMixer.serial-before,cues:requested.slice()};
      // Repeat both attacks with the same mixer and a hittable target.
      e.x=g.p.x+75;e.y=g.p.y;g.bite();
      const end=audioCtx.currentTime+.16;
      while(audioCtx.currentTime<end)await new Promise(r=>setTimeout(r,16));
      e.x=g.p.x+255;
      const second=launch();
      for(let i=0;i<40;i++)g.update(.02,idle);
      return {missed,seen:second.seen.includes(e.uid),hits:g.hits,
              voices:effectMixer.serial-before,cues:requested}
    }""")
    miss = report['missed']
    assert miss['swung'] and miss['expired'] and miss['travel'] > 600, report
    assert miss['afterSwing'] == miss['seen'] == miss['damage'] == miss['hits'] == miss['voices'] == 0, report
    assert miss['cues'] == [] and report['seen'] and report['hits'] == report['voices'] == 2, report
    assert report['cues'] == ['melee', 'ranged'], report
    print('PASS empty dash bite and evaded cannon shot started 0 impact voices, 2 on real contacts', flush=True)


def check_sustained(p):
    report = p.evaluate("""async ()=>{
      // Pause the native render every eight 128-sample blocks. Both mixer
      // cooldowns and onended callbacks run on the real Web Audio timeline.
      const frames=120,rate=48000,step=1024,dt=step/rate;
      const ctx=new OfflineAudioContext(1,frames*step+rate/2,rate),mix=new EffectMixer(ctx);
      mix.setLevel(100);
      let submitted=0,maxLive=0;
      const started=[],g=new Run(5,1,{view(){},save(){},note(){},sound(k){
        if(!hitSounds[k])return;
        submitted++;
        if(mix.play(k))started.push(k)
      }});
      g.start();g.en=[];g.org=[];g.spawnDelay=99;g.p.ifr=0;
      g.field.nextSite=g.field.nextItem=99;
      const targets=Array.from({length:30},(_,j)=>{
        const a=j*Math.PI*2/30,e=g.spawn(6,false,g.p.x+245*Math.cos(a),g.p.y+245*Math.sin(a));
        e.hp=e.max=1e6;e.speed=0;return e
      });
      const hp=g.p.hp,stops=Array.from({length:frames},(_,i)=>ctx.suspend((i+1)*dt));
      const done=ctx.startRendering();
      for(let frame=0;frame<frames;frame++){
        await stops[frame];
        g.update(dt,{x:0,y:0});
        targets.forEach((e,j)=>g.hit(e,1,[6,2,7,1,0,8][j%6]));
        if(frame%9===0){g.p.rage=.1;g.hit(targets[0],1,2);g.p.rage=0}
        if(frame%45===0)g.hurt(1,targets[0]);
        maxLive=Math.max(maxLive,mix.live.size);
        await ctx.resume()
      }
      const out=(await done).getChannelData(0);
      let peak=0,tail=0;
      for(let i=0;i<out.length;i++){
        peak=Math.max(peak,Math.abs(out[i]));
        if(i>=out.length-1024)tail=Math.max(tail,Math.abs(out[i]))
      }
      return {hits:g.hits,damage:hp-g.p.hp,submitted,started,voices:mix.serial,maxLive,peak,tail}
    }""")
    cues = report['started']
    assert report['hits'] == 3614 and report['damage'] == 6, report
    assert cues[:3] == ['melee', 'crit', 'hurt'], report
    assert cues.count('crit') == 14 and cues.count('hurt') == 3, report
    assert 21 <= report['voices'] == len(cues) <= 65 < report['submitted'], report
    assert 3 <= report['maxLive'] <= 8 and .4 < report['peak'] <= .601 and report['tail'] == 0, report
    print('PASS 120 frames, 3614 hits, all 14 critical and 3 hurt sounds admitted,'
          ' %d/%d voices started, %d concurrent, peak %.3f, silent tail' %
          (report['voices'], report['submitted'], report['maxLive'], report['peak']), flush=True)


def check_contacts(p):
    played = p.evaluate("""async ()=>{
      // Real Run combat, with fixed targets and enough separation for the mixer.
      const g=game, calls=[],original=bridge.sound;
      bridge.sound=k=>{if(original(k))calls.push(k)};
      for(let k of [6,2,0,8,7,1,9,10,11,12]){
        const end=audioCtx.currentTime+.21;
        while(audioCtx.currentTime<end)await new Promise(r=>setTimeout(r,16));
        g.t+=.3;g.p.rage=k===9||k===10?1:0;
        const target=g.spawn(k===10?10:6,false,g.p.x+100,g.p.y);
        if(k<11)g.hit(target,1,k===9||k===10?2:k);
        else{g.diff=k===11?0:1;g.p.ifr=0;g.p.shield=k===11?50:0;g.hurt(5,target)}
      }
      bridge.sound=original;
      return {calls,cache:effectMixer.samples.size}
    }""")
    assert played['calls'] == 'melee ranged fire ice thunder poison crit boss block hurt'.split(), played
    assert played['cache'] == 10
    # Headless pages share foreground state. Dispatch a controlled visibility
    # event, then let input.js perform its own pause, mute and resume logic.
    assert p.evaluate("""()=>{
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      return game.view==='pause' && music.paused && effectMixer.level===0 && !sound('melee')
    }""")
    p.wait_for_function("effectMixer.live.size===0")
    assert p.evaluate("""()=>{
      delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
      return effectMixer.level===.8 && game.view==='pause'
    }""")
    print('PASS 10 damage/shield event routes, muted while hidden, restored volume on visibility', flush=True)


def check_settings(p):
    p.evaluate("showCamp()")
    p.tap('#nav [data-do=settings]')
    slider = p.locator('#effectsVolume')
    slider.press('Home')
    assert p.evaluate("profile.audio && profile.effects===0 && effectMixer.level===0 && !sound('hurt')")
    slider.press('End')
    assert p.evaluate("profile.effects===100 && effectMixer.level===1")
    slider.press('ArrowLeft')
    assert p.evaluate("JSON.parse(localStorage.getItem(storage)).effects===95")
    p.reload()
    assert p.evaluate("profile.effects===95 && !audioCtx && music.paused")
    print('PASS volume slider, zero SFX with music enabled, reload and no unsolicited playback', flush=True)


with local_game() as url, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                           args=['--disable-webgl', '--autoplay-policy=user-gesture-required'])
    page = b.new_page(viewport={'width': 844, 'height': 390}, is_mobile=True, has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(url)
    check_buffers(page)
    check_gesture(page)
    check_misses(page)
    check_sustained(page)
    check_contacts(page)
    check_settings(page)
    assert not errors, errors[:3]
    b.close()
