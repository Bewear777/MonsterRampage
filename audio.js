// Short, non-musical transients. Shape independent layers in a mono buffer
// once per material. No oscillators, envelopes or random draws in game.update.
const hitSounds={
 // seconds, gain, minimum gap, priority
 melee:  [.185,.65,.072,1], ranged:[.125,.54,.064,1],
 fire:   [.267,.57,.099,1], ice:   [.221,.54,.094,1],
 thunder:[.209,.56,.095,1], poison:[.205,.55,.104,1],
 crit:   [.243,.73,.112,2], boss:  [.298,.75,.128,2],
 hurt:   [.277,.78,.185,3], block: [.233,.64,.166,3]
};
const oldSounds={
 // 2.0 effect bank: start, length, rate, gain, minimum gap
 dash:[1.49,.38,1.14,.28,.10],begin:[2.52,.62,1.15,.42,.3],
 power:[1.46,.63,.74,.36,.18],win:[.765,.72,1.12,.52,.35],
 collect:[1.08,.22,1.19,.25,.42],tap:[1.24,.148,1.42,.24,.045]
};
function synthHit(ctx,key){
 const rate=32000,size=Math.ceil(hitSounds[key][0]*rate);
 const clip=ctx.createBuffer(1,size,rate),data=clip.getChannelData(0);
 let seed=173+key.charCodeAt(0)*79+key.length;
 // Drum pressure pulse with exponentially falling pitch.
 function pulse(at,gain,from,to,decay,drop=.014){
  const damp=Math.exp(-1/(rate*decay)),fall=Math.exp(-1/(rate*drop)),step=2*Math.PI/rate;
  let phase=0,f=from-to;
  for(let i=Math.round(at*rate);i<size&&gain>.0004;i++){
   phase+=(to+f)*step;data[i]+=gain*Math.sin(phase);gain*=damp;f*=fall
  }
 }
 // Difference of two filtered noise bands. Private seed keeps game RNG intact.
 function grit(at,gain,decay,lo=.12,hi=.81){
  const damp=Math.exp(-1/(rate*decay));
  let l=0,h=0;
  for(let i=Math.round(at*rate);i<size&&gain>.0004;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const s=seed/2147483648-1;
   l+=lo*(s-l);h+=hi*(s-h);data[i]+=(h-l)*gain;gain*=damp
  }
 }
 switch(key){
 case 'melee':
  grit(0,.98,.014);pulse(.001,.83,375,89,.042);pulse(.006,.29,813,361,.018);
  grit(.018,.44,.016,.021,.31);break;
 case 'ranged':
  grit(0,.78,.009,.21,.96);pulse(.001,.64,971,193,.024,.007);
  pulse(.009,.39,301,145,.019);grit(.017,.41,.012);break;
 case 'fire':
  pulse(0,.72,296,66,.058);grit(0,1.4,.075,.022,.29);
  grit(.006,.5,.032);grit(.053,.53,.007);grit(.093,.31,.012);break;
 case 'ice':
  grit(0,.95,.009);pulse(0,.56,552,131,.027);
  pulse(.004,.26,2419,2127,.044);pulse(.019,.22,3330,3186,.028);
  grit(.035,.59,.011,.27,.97);pulse(.047,.14,1724,1651,.038);break;
 case 'thunder':
  pulse(.001,.68,699,81,.038,.009);grit(0,1,.013,.045,.94);
  grit(.023,.75,.009);grit(.042,.58,.012);grit(.081,.39,.018);
  pulse(.042,.31,329,73,.03);break;
 case 'poison':
  grit(0,.72,.039,.04,.51);pulse(.002,.69,215,598,.023,.011);
  pulse(.034,.4,487,128,.024);pulse(.048,.23,351,948,.012);break;
 case 'crit':
  grit(0,1.15,.014);pulse(0,.76,613,119,.046,.011);
  grit(.026,.9,.017,.035,.6);pulse(.027,.65,318,67,.045);
  pulse(.028,.24,1517,1283,.042);pulse(.034,.17,2874,2588,.024);break;
 case 'boss':
  pulse(0,.79,407,65,.074);grit(0,1.3,.025,.018,.55);
  pulse(.002,.34,988,476,.046);pulse(.005,.22,1552,1290,.037);
  grit(.04,.72,.047,.016,.31);pulse(.041,.53,211,55,.05);break;
 case 'hurt':
  grit(0,1.22,.046,.031,.49);pulse(.001,.79,732,87,.064,.036);
  pulse(.018,.38,406,77,.045,.029);grit(.043,.45,.022);break;
 case 'block':
  pulse(.001,.48,479,153,.035);grit(0,.83,.013);
  pulse(0,.43,1248,1095,.059);pulse(.002,.28,1973,1840,.037);
  pulse(.005,.22,2940,2830,.026);break
 }
 for(let i=0;i<size;i++){
  const fade=Math.min(1,i/17,(size-1-i)/320);
  data[i]=fade*Math.tanh(1.43*data[i])
 }
 return clip
}

class EffectMixer{
 constructor(ctx){
  this.ctx=ctx;this.bank=null;this.samples=new Map();this.live=new Set();this.last=new Map();
  this.serial=0;this.level=0;this.nextHit=-Infinity;this.priority=0;
  this.bus=ctx.createGain();this.bus.gain.value=0;
  // A soft ceiling leaves headroom for the existing music at 0.32.
  const limiter=ctx.createWaveShaper();
  limiter.curve=Float32Array.from({length:2049},(_,i)=>{
   const x=(i-1024)/1024,a=Math.abs(x);
   return a<.38?x:Math.sign(x)*(.38+.22*Math.tanh((a-.38)/.22))
  });
  this.bus.connect(limiter);limiter.connect(ctx.destination)
 }
 setLevel(percent){
  const level=Math.min(100,Math.max(0,Number(percent)||0))/100;
  if(level===this.level)return;
  const t=this.ctx.currentTime,gain=this.bus.gain;
  gain.cancelScheduledValues(t);gain.setValueAtTime(gain.value,t);
  gain.linearRampToValueAtTime(level,t+.006);this.level=level;
  if(!level){
   for(const source of this.live)source.stop(t+.006);
   this.last.clear();this.nextHit=-Infinity;this.priority=0
  }
 }
 play(key){
  const ctx=this.ctx,hit=hitSounds[key],old=oldSounds[key];
  if(!this.level||(!hit&&(!old||!this.bank)))return false;
  const t=ctx.currentTime,priority=hit?hit[3]:2;
  if(t<(this.last.get(key)??-Infinity)+(hit?hit[2]:old[4]))return false;
  // One regular hit per 55 ms. A critical hit may break in, and the player
  // always has reserved headroom for a hurt or shield cue.
  if(hit&&t<this.nextHit&&priority<=this.priority)return false;
  if(this.live.size>=(priority===3?8:priority===2?6:4))return false;
  this.last.set(key,t);
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  let offset=0,length;
  if(hit){
   this.priority=priority;this.nextHit=t+(priority===3?.10:priority===2?.074:.055);
   if(!this.samples.has(key))this.samples.set(key,synthHit(ctx,key));
   src.buffer=this.samples.get(key);length=src.buffer.duration;
   src.playbackRate.value=[1,.966,1.039,.982,1.021][this.serial++%5];
   gain.gain.value=hit[1]
  }else{
   src.buffer=this.bank;offset=old[0];length=old[1];src.playbackRate.value=old[2];
   gain.gain.setValueAtTime(old[3],t);gain.gain.exponentialRampToValueAtTime(.0001,t+length/old[2])
  }
  src.connect(gain);gain.connect(this.bus);this.live.add(src);
  src.onended=()=>{src.disconnect();gain.disconnect();this.live.delete(src)};
  src.start(t,offset,length);return true
 }
}
let music=new Audio('art/music.mp3'),audioCtx,effectMixer;
music.volume=.32;music.loop=true;music.preload='none';
async function loadEffects(mixer){
 // The impact bank is independent of this optional legacy decode.
 const src='art/fx.wav';
 const bytes=src.startsWith('data:')?Uint8Array.from(atob(src.split(',')[1]),x=>x.charCodeAt(0)).buffer:
  await (await fetch(src)).arrayBuffer();
 mixer.bank=await mixer.ctx.decodeAudioData(bytes)
}
function syncAudio(){
 const enabled=profile.audio&&!document.hidden;
 if(!enabled)music.pause();
 effectMixer?.setLevel(enabled?(profile.effects??80):0)
}
function awake(){
 if(!profile.audio||document.hidden)return;
 // Do not let a visibility change create the context before the first input.
 if(!audioCtx&&navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
 if(music.paused)music.play()?.catch(()=>{});
 try{
  if(!audioCtx||audioCtx.state==='closed'){
   audioCtx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
   effectMixer=new EffectMixer(audioCtx);
   loadEffects(effectMixer).catch(()=>{})
  }
  if(audioCtx.state!=='running')audioCtx.resume()?.catch(()=>{});
  syncAudio()
 }catch{}
}
function sound(key='tap'){
 if(!profile.audio||document.hidden||audioCtx?.state!=='running')return false;
 return effectMixer?.play(key)??false
}
