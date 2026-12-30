// Run with node tests/gear.cjs. The portrait renderer needs only a pixel
// buffer, so these assertions exercise actual visible pixels without WebGL.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const THREE=require('../three.min.js');
const code=['models','data','game','encounters','terrain'].map(f=>readFileSync(join(__dirname,'..',f+'.js'),'utf8')).join('\n');
const doc={createElement(){
 const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:image=>ctx.rgba=image.data
 };
 return {getContext:()=>ctx}
}};
const {Models,Run,beastId}=Function('THREE','document','module',code+'\nreturn {Models,Run,beastId}')(THREE,doc);
const bridge={view(){},save(){},sound(){},note(){},discover(){}};
const ctx={
 drawImage:source=>ctx.pixels=new Uint32Array(source.getContext().rgba.buffer),
 clearRect(){},save(){},restore(){},translate(){},rotate(){},scale(){}
};
const canvas={width:360,height:300,getContext:()=>ctx};
function render(g){
 Models.preview(canvas,g);
 return ctx.pixels
}
function patchDiff(a,b,x,y,r){
 let count=0;
 for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){
  const pt=j*360+i;
  if(a[pt]!==b[pt])count++
 }
 return count
}
const sockets=[[81,169],[279,169],[103,238],[257,238],[89,92],[271,92]];
let seen=0,least=Infinity;
for(let who=0;who<13;who++)for(let route=-1;route<3;route++){
 const g=new Run(who,1,bridge);
 g.phase=route<0?0:3;g.route=route;g.org=[];
 const bare=render(g);
 for(const duplicates of [false,true]){
  g.org=sockets.map((_,i)=>({id:duplicates?(who*4+route+1)%15:(who*6+i)%15,star:duplicates?4:1+(i%4),cd:0}));
  const full=render(g);
  sockets.forEach(([x,y],i)=>{
   const visible=patchDiff(bare,full,x,y,22);
   least=Math.min(least,visible);seen++;
   assert.ok(visible>260,'occluded slot '+[who,route,i,visible])
  });
  Models.overlay(ctx,g,32,0,0);
  assert(ctx.pixels.some(p=>p!==0));
  const cached=ctx.pixels.buffer;
  g.p.hp--;g.org[0].cd=.93;g.gold++;
  Models.overlay(ctx,g,32,0,0);
  assert.equal(cached,ctx.pixels.buffer,'cooldowns rebuilt outfit');
  const saved=JSON.parse(JSON.stringify(g.checkpoint(true)));
  const restored=Object.assign(new Run(0,1,bridge),saved);
  assert.equal(Models.signature(restored),Models.signature(g));
  assert.deepEqual(render(restored),full)
 }
}
// New routes must add actual geometry at each level, not just recolour it.
for(let who=10;who<13;who++){
 const g=new Run(who,1,bridge);
 assert.equal(beastId(who),who+17);
 g.org=[];
 const bare=render(g),forms=[bare];
 for(let route=0;route<3;route++){
  let count=0;
  for(let phase=1;phase<=3;phase++){
   Object.assign(g,{phase,route});
   const pixels=render(g);
   for(const old of forms)assert(patchDiff(old,pixels,180,150,149)>240,'indistinct stage '+[who,route,phase]);
   forms.push(pixels);
   const model=Models.build(beastId(who),route,phase);
   let meshes=0;
   model.traverse(o=>{if(o.isMesh)meshes++});
   assert(meshes>count,'missing structural growth '+[who,route,phase]);
   count=meshes
  }
 }
 // Pet indices 10-12 used to collide with the anomaly range.
 g.pet=who;g.petLv=2;g.mod=who-10;
 const model=Models.build(beastId(who),2,3,[],false,g);
 assert(model.getObjectByName('crest:'+(24+who)));
 assert(model.getObjectByName('crest:'+(40+g.mod)))
}
const g=new Run(0,1,bridge);
for(let id=0;id<15;id++){
 g.org=[{id,star:1,cd:0}];
 let a=render(g);
 for(let star=2;star<=4;star++){
  g.org[0].star=star;let b=render(g);
  assert(patchDiff(a,b,81,169,28)>100,'star '+[id,star]);a=b
 }
}
function variants(key,n,x,y,r){
 const samples=[];
 for(let i=0;i<n;i++){
  g[key]=[i];
  const a=render(g);
  for(let j=0;j<i;j++)assert(patchDiff(a,samples[j],x,y,r)>12,key+' '+[i,j]);
  samples.push(a)
 }
 g[key]=[]
}
variants('gen',72,180,218,17);
variants('grafts',24,180,40,19);
g.org=[{id:1,star:1,cd:0}];
const before=render(g);
g.bag=[{id:1,star:1,cost:0},{id:3,star:1,cost:0}];
g.buy(0);const fused=render(g);
assert.equal(g.org[0].star,2);
assert(patchDiff(before,fused,81,169,28)>100);
g.buy(1);assert(patchDiff(fused,render(g),279,169,28)>260);
g.sell(1);assert.deepEqual(fused,render(g));
g.gainGene(48);assert.equal(g.org[0].star,3);
assert(patchDiff(fused,render(g),81,169,28)>100);
for(const [field,value] of Object.entries({atk:.082,base:129,rate:.079,speed:230,arm:.05,haste:.9})){
 let a=render(g);g.p[field]=value;
 assert(patchDiff(a,render(g),180,231,34)>15,'permanent scale '+field)
}
console.log('PASS 13 heroes, 39 final forms, 27 growth stages, '+seen+' visible socket checks (minimum '+least+' changed pixels), 15 organs, tiers 1–4, 72 genes, 24 grafts, upgrades, fusion, sale, restore & fallback cache.');
