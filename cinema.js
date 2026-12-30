// The engine has already applied the evolution exactly once. Its choice
// queue stays untouched until this independent presentation clock finishes.
const Evolution=(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let state=null;
 const stages=['原生','初阶','二阶','终极'];
 const portrait=(id,title)=>'<canvas id="'+id+'" width="360" height="300" aria-label="'+title+'"></canvas>';
 function finish(){
  const film=state;
  if(!film)return;
  state=null;cancelAnimationFrame(film.frame);
  film.camera?.release();
  el('modal').classList.remove('showFilm');hideSheet();resetInput();
  if(game!==film.g||game.view!=='cinema')return;
  game.advance();
  if(film.interrupted&&game.view==='play')openPause()
 }
 function interrupt(){
  if(!state)return;
  state.previous=null;state.interrupted=true
 }
 window.addEventListener('blur',interrupt);
 window.addEventListener('pagehide',interrupt);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 function tick(time){
  const f=state;if(!f)return;
  if(document.hidden){f.previous=null;f.frame=requestAnimationFrame(tick);return}
  // A cold GPU may compile shaders on the very first frame. Give players
  // time to see the result, and retire a stalled renderer for this shot.
  const gap=f.previous===null?0:Math.max(0,time-f.previous);
  f.ms+=Math.min(160,gap);
  f.previous=time;
  if(f.ms>=f.duration){finish();return}
  const u=f.ms/f.duration;
  if(!f.quiet){
   f.root.style.setProperty('--progress',u);
   if(f.camera&&time-f.renderAt>=33){
    if(gap>250||!f.camera.draw(u)){
     f.camera.release();f.camera=null;
     el('afterModel').hidden=false
    }
    f.renderAt=time
   }
  }
  f.frame=requestAnimationFrame(tick)
 }
 function show(g){
  const quiet=reduced.matches||!profile.filmMotion;
  const was=Object.assign(Object.create(g),{phase:g.phase-1,route:g.phase>1?g.route:-1});
  const title=beasts[g.who][11][g.route],modal=el('modal');
  el('battle').inert=true;el('home').inert=true;
  el('banner').className='';modal.hidden=false;modal.classList.add('showFilm');
  const gear=g.org.map(o=>'<span title="'+parts[o.id][0]+'"><img src="'+organArt(o.id)+'" alt="'+parts[o.id][0]+'">'+star(o.star)+'</span>').join('');
  const stars=ids(19).map(i=>'<i style="left:'+(7+i*37%87)+'%;top:'+(10+i*53%79)+'%;animation-delay:-'+(i*.21)+'s"></i>').join('');
  html('modal','<div id="cinema" role="dialog" aria-label="进化特写" class="'+(quiet?'still':'motion')+'" style="--tint:'+beasts[g.who][10]+'">'+
   '<div class="aurora"></div><div class="gleams">'+stars+'</div>'+
   '<div class="reveal"><div class="seal"></div><div class="dais"></div><div id="filmFigure">'+portrait('afterModel',g.name)+'</div></div>'+
   '<div class="filmTitle">'+ico('dna')+' '+['','初阶进化','二阶蜕变','终极进化'][g.phase]+' '+ico('dna')+'</div>'+
   '<div class="filmBefore"><span>进化前 · '+stages[was.phase]+'</span>'+portrait('beforeModel',was.name)+'<b>'+was.name+'</b></div>'+
   '<div class="filmInfo"><span>保留器官 · '+g.org.length+' / 6</span><div class="filmGear">'+gear+'</div><p>'+title[1]+'</p></div>'+
   '<div class="filmName"><small>'+ids(3).map(i=>'<i class="'+(i<g.phase?'lit':'')+'"></i>').join('')+'</small><h2>'+g.name+'</h2></div>'+
   btn('skipFilm','跳过  ›','filmSkip')+'<div class="filmProgress"></div></div>');
  const host=el('filmFigure');
  Models.preview(el('beforeModel'),was);
  Models.preview(el('afterModel'),g);
  const camera=quiet?null:paint.closeup(g,host);
  if(camera)el('afterModel').hidden=true;
  state={g,root:el('cinema'),quiet,camera,duration:quiet?1250:2350,ms:0,previous:null,
   frame:0,renderAt:-Infinity,interrupted:false};
  state.frame=requestAnimationFrame(tick)
 }
 return {show,finish}
})();
