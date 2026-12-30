// The stage uses one coordinate system for layout, drawing and input. Even
// when the OS keeps a portrait viewport, a phone can play in landscape.
const gameScreen=(()=>{
 const root=document.documentElement,stage=document.getElementById('stage');
 const coarse=matchMedia('(pointer:coarse)'),noHover=matchMedia('(hover:none)');
 let width=0,height=0,rotated=false,left=0,top=0,frame=0;
 let pending=false,locked=false,wasFull=false;
 const handheld=()=>coarse.matches||(navigator.maxTouchPoints>0&&noHover.matches);
 const fullscreen=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 function measure(force=false){
  const vv=window.visualViewport;
  const w=Math.round(vv?.width||innerWidth),h=Math.round(vv?.height||innerHeight);
  if(w<1||h<1)return;
  const x=vv?.offsetLeft||0,y=vv?.offsetTop||0,turn=handheld()&&h>w;
  const logicalW=turn?h:w,logicalH=turn?w:h;
  if(!force&&logicalW===width&&logicalH===height&&turn===rotated&&x===left&&y===top)return;
  const changed=turn!==rotated||logicalW!==width||logicalH!==height;
  width=logicalW;height=logicalH;rotated=turn;left=x;top=y;
  root.classList.toggle('turned',rotated);
  stage.style.width=width+'px';stage.style.height=height+'px';
  stage.style.transform='translate('+(x+(turn?w:0))+'px,'+y+'px)'+(turn?' rotate(90deg)':'');
  api.onResize?.(changed)
 }
 function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;measure()})
 }
 function point(e){
  const x=e.clientX-left,y=e.clientY-top;
  return rotated?{x:y,y:height-x}:{x,y}
 }
 function lock(){
  if(!handheld()||locked||!screen.orientation?.lock)return;
  locked=true;
  try{Promise.resolve(screen.orientation.lock('landscape')).catch(()=>{locked=false})}
  catch{locked=false}
 }
 function fullscreenChanged(){
  const full=fullscreen();
  if(full!==wasFull){
   wasFull=full;
   if(full)lock();
   else{
    if(locked)try{screen.orientation?.unlock?.()}catch{}
    locked=false
   }
   api.onFullscreen?.()
  }
  measure(true);schedule()
 }
 // Keep the first await after requestFullscreen so transient activation
 // from a real tap reaches the browser. Gameplay never waits on this promise.
 async function enter(){
  if(fullscreen()){lock();return true}
  if(pending)return true;
  pending=true;
  try{
   if(root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
   else if(root.webkitRequestFullscreen)await root.webkitRequestFullscreen();
   else{lock();return false}
   fullscreenChanged();return true
  }catch{return false}
  finally{pending=false}
 }
 async function toggle(){
  if(!fullscreen())return enter();
  try{
   if(document.exitFullscreen)await document.exitFullscreen();
   else await document.webkitExitFullscreen();
   fullscreenChanged();return true
  }catch{return false}
 }
 const api={get width(){return width},get height(){return height},
  get rotated(){return rotated},get full(){return fullscreen()},get handheld(){return handheld()},
  point,enter,toggle};
 for(const name of ['resize','pageshow','orientationchange'])window.addEventListener(name,schedule);
 for(const name of ['resize','scroll'])window.visualViewport?.addEventListener(name,schedule);
 for(const media of [coarse,noHover])media.addEventListener?.('change',schedule);
 screen.orientation?.addEventListener?.('change',schedule);
 for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,fullscreenChanged);
 measure(true);
 return api
})();
