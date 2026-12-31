/* Modular creature rigs. Local coordinates in metres, +Z faces the viewer. */
const Models=(()=>{
const T=THREE,Pi=Math.PI, cream=0xffedb5,gold=0xffbd30, dark=0x311932, ink=0x21172c,rose=0xff7c76,bone=0xfff8d7,teal=0x2ad5c2,coal=0x31304a;
const skins=[0xff672d,0xffe6a3,0x269ea0,0xaba0ff,0x55dca4,0xa8548a,0xe47041,0x8359a1,0x5d739c,0x903d61,0xfc75af,0x705dbd,0x546787,0xbb3f87];
let high=false, cache={}, mat={};
function obj(p,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 let g=new T.Group;g.position.set(x,y,z);g.rotation.set(rx,ry,rz);p.add(g);return g
}
function m(p,geo,c,x,y,z,a=1,b=1,d=1,rx=0,ry=0,rz=0){
 let h=new T.Mesh(geo,mat[c]??=new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
 h.position.set(x,y,z);h.scale.set(a,b,d);h.rotation.set(rx,ry,rz);p.add(h);return h
}
function oval(p,c,x,y,z,a,b=a,d=a,rz=0,rx=0,ry=0){
 return m(p,cache['o'+high]??=new T.SphereGeometry(1,high?42:14,high?28:10),c,x,y,z,a,b,d,rx,ry,rz)
}
function cone(p,c,x,y,z,a,b,r=0,rx=0,t=.06){
 let k='c'+high+t;
 return m(p,cache[k]??=new T.CylinderGeometry(t,1,1,high?32:12),c,x,y,z,a,b,a,rx,0,r)
}
function cube(p,c,x,y,z,w,h,d,r=0,ax=0){return m(p,cache.box??=new T.BoxGeometry(1,1,1),c,x,y,z,w,h,d,ax,0,r)}
function gem(p,c,x,y,z,a,b,d,r=0){return m(p,cache.gem??=new T.OctahedronGeometry(),c,x,y,z,a,b,d,0,0,r)}
function tor(p,c,x,y,z,a,b,rx=0,ry=0,rz=0){
 let k='t'+b/a+high;return m(p,cache[k]??=new T.TorusGeometry(1,b/a,high?14:7,high?48:20),c,x,y,z,a,a,a,rx,ry,rz)
}
function sweep(p,c,points){
 let curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),seg=(points.length-1)*(high?9:4),n=high?24:9;
 let g=new T.TubeGeometry(curve,seg,1,n,false), pos=g.attributes.position;
 for(let i=0;i<=seg;i++){let t=i/seg*(points.length-1),k=Math.min(points.length-2,Math.floor(t)),r=points[k][3]+(points[k+1][3]-points[k][3])*(t-k),o=curve.getPointAt(i/seg);
 for(let j=0;j<=n;j++){let v=i*(n+1)+j;pos.setXYZ(v,o.x+(pos.getX(v)-o.x)*r,o.y+(pos.getY(v)-o.y)*r,o.z+(pos.getZ(v)-o.z)*r)}}
 g.computeVertexNormals();return m(p,g,c,0,0,0)
}
function face(p,c,pts,depth=.055){let s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
 return m(p,new T.ExtrudeGeometry(s,{depth,bevelSize:.022,bevelThickness:.018,bevelSegments:2}),c,0,0,0)}
const each=cb=>[-1,1].forEach(cb);
function eye(p,s,x,y,z,r,iris=0xff912e,slant=.24){
 let e=obj(p,x*s,y,z,0,.32*s,.02*-s);e.scale.setScalar(r);
 oval(e,dark,0,0,0,.83,1,.41);oval(e,iris,0,-.17,.071,.735,.81,.39);
 oval(e,0x241126,0,.1,.132,.694,.82,.39);oval(e,0xffffff,-.225,.38,.49,.213,.25,.079,-.34);
 oval(e,0xfff6b6,.327,-.36,.41,.09,.108,.045);
 if(slant)oval(e,dark,-s*.104,.89,.26,1.04,.173,.155,s*slant)
}
function smile(p,y,z,r,f=1){
 let g=obj(p,0,y,z);g.scale.setScalar(r);
 oval(g,0x53152d,0,-.014,0,.30,.191,.078);
 oval(g,0xff6780,0,-.099,.044,.188,.095,.044);
 if(f)each(s=>cone(g,bone,.179*s,.026,.076,.061,.14,Pi+s*.21));
}
function flower(p,x,y,z,r=1,c=bone){
 let g=obj(p,x,y,z,-.11,.25,.15);g.scale.setScalar(r);
 for(let i=0;i<5;i++){let a=Pi*2*i/5;oval(g,c,Math.sin(a)*.11,Math.cos(a)*.11,0,.079,.12,.065,-a)}
 oval(g,gold,0,0,.052,.1,.103,.057)
}
function wing(p,s,c=0xff9621,k=0x9d2934,a=1){
 let g=obj(p,.41*s,1.01,-.33,0,s*.22,s*.06);g.scale.set(s*a,a,a);g.name='wing';
 face(g,c,[[0,0],[.22,.57],[.52,.98],[1.14,1.08],[1.01,.82],[1,.54],[.74,.51],[.57,.23],[.33,.25],[.16,.06]]);
 for(let [x,y] of [[1.14,1.08],[1,.54],[.57,.23]])sweep(g,k,[[0,0,.025,.092],[.45,.87,.032,.069],[x,y,.04,.019]]);
 cone(g,bone,1.147,1.11,0,.064,.186,-1.03)
}
function flame(p,x,y,z,a=1,c=0xff4a15){
 let g=obj(p,x,y,z);g.scale.setScalar(a);
 oval(g,c,0,.12,0,.23,.26,.18);sweep(g,c,[[0,.13,0,.216],[.055,.34,0,.151],[-.045,.64,0,.001]]);
 each(s=>sweep(g,0xff8024,[[0,.1,.04,.13],[.15*s,.22,.038,.08],[s*.21,.4,.05,.002]]));
 oval(g,0xffdc27,0,.101,.121,.146,.19,.107);sweep(g,0xffd21d,[[0,.1,.134,.139],[-.015,.22,.14,.08],[.05,.406,.12,.001]]);
 oval(g,0xfffb91,0,.078,.199,.071,.11,.041)
}
function horn(p,s,a=1,c=cream){let g=obj(p,.515*s,.49,-.05);g.scale.set(s*a,a,a);
 sweep(g,c,[[0,0,0,.207],[.1,.24,0,.157],[.18,.43,-.06,.107],[.194,.64,-.17,.002]]);
 tor(g,gold,.075,.212,0,.158,.028,1.42,0,-.3)}
function dragonHead(p,c,v,l){
 let h=obj(p,0,1.69,.105,-.054);
 oval(h,c,0,0,0,.928,.812,.799);oval(h,c,0,-.221,.097,.94,.548,.745);
 each(s=>{
 horn(h,s,1+l*.06,v===1?gold:cream);
 oval(h,c,s*.855,.085,-.15,.42,.202,.24,s*.56);
 oval(h,0xb53739,s*.976,.165,-.004,.244,.092,.146,s*.56);
 cone(h,0xf4441a,s*.87,-.197,-.072,.163,.43,-s*1.35);
 for(let i=0;i<3;i++)oval(h,0xffad43,s*(.694+.081*i),.31-.105*i,.44-.049*i,.055,.079,.046,-.46*s);
 eye(h,s,.456,-.033,.686,.255,0xffb120,.37);
 oval(h,0xff5348,.673*s,-.287,.63,.123,.064,.047,0,-.3,.51*s);
 });
 oval(h,0xffdaa1,0,-.412,.564,.633,.331,.369);
 smile(h,-.439,.929,.984);
 each(s=>{
 oval(h,0xffbd65,.164*s,-.247,.83,.261,.142,.159);
 oval(h,0x772d24,.139*s,-.222,.984,.039,.043,.018,-s*.44);
 });
 for(let i=0;i<3;i++)sweep(h,i?0xf64216:0xff9a22,[[0,.55,-i*.22+.22,.187],[0,.828-i*.035,-i*.24+.175,.144],[0,1.032-i*.078,-i*.24-.076,.006]]);
 return h
}
function build(id,v=-1,l=0,org=[],detail=false,run=null){
 high=detail;let p=new T.Group(),c=skins[id],d=0x6a2840;
 if(id>=14&&id<=18)return critter(p,id,v,l,org,run);
 if(id>=27&&id<=29)return meadow(p,id,v,l,org,run);
 if(id>=19)return king(p,id);
 if(id>4)return mob(id,p);
 if(l>=2)c=[[0xff4821,0xa33732,0xd9475b],[0xffefb8,0xe788fb,0xffb97e],[0x388cca,0xd48c28,0x6967b9],[0xf17cdf,0x959bff,0x55cbed],[0x36b6fb,0xd8bc50,0x3ec78c]][id][v];
 let b=obj(p);b.name='body';
 if(id!==3&&id!==4){
 oval(b,c,0,.742,0,.715,.717,.642);
 oval(b,id==2?coal:id?0xfff1d0:0xffcb71,0,.674,.334,.57,.566,.365);
 if(!id)for(let i=0;i<3;i++)oval(b,0xffe592,0,.395+i*.18,.552+i*.036,.375+i*.021,.093,.092);
 each(s=>{let foot=obj(b,s*.448,.188,.212,0,s*.26);foot.name='leg';
 oval(foot,id===2?coal:c,0,.041,0,.296,.233,.405);
 if(id!==1)for(let j=-1;j<2;j++)oval(foot,id?gold:bone,j*.14,-.034,.32-.037*Math.abs(j),.073,.087,.127);
 let hand=obj(b,s*.647,.85,.25,.26,s*.15,s*.35);hand.name='arm';
 oval(hand,c,0,-.053,0,.216,.33,.238);
 if(id===2)tor(hand,gold,0,-.168,0,.239,.045,Pi/2);
 if(!id)for(let j=-1;j<2;j++)cone(hand,cream,j*.096,-.315,.096,.058,.203,Pi,-.44);
 });
 }
 if(!id){
 let mult=v===0?1+.27*l:.86;each(s=>wing(b,s,v===0?0xffc326:0xff8133,v===1?coal:0xab3346,mult));
 let t=obj(b,0,0,0);t.name='tail';sweep(t,c,[[0,.716,-.2,.39],[-.35,.485,-.685,.29],[-.94,.39,-.898,.17],[-1.302,.768,-.831,.085]]);
 flame(t,-1.306,.826,-.827,1.01+.12*l);
 dragonHead(b,c,v,l);
 if(v===2)each(s=>{let g=obj(b,s*(.702+.147*l),.23,-.025,0,s*.78,-s*.158);g.scale.setScalar(.32+.099*l);dragonHead(g,c,v,0)});
 if(v===1){each(s=>{oval(b,coal,s*.784,.944,.22,.35,.317,.41);cone(b,gold,.922*s,1.16,.273,.136,.477,-.56*s)});
 gem(b,coal,0,2.14,.774,.317,.391,.185);gem(b,gold,0,2.2,.903,.139,.203,.107);
 if(l===3)cone(b,bone,0,2.569,.9,.16,.79,0,.44)}
 if(v===0&&l>1)each(s=>flame(b,s*(.41+1.05*mult),.98+mult,-.65,.58+l*.05));
 }else if(id===1){
 let h=obj(b,0,1.458,0);oval(h,c,0,0,0,.863,.673,.767);
 let cap=v===1?0x923fc7:v===2?0x248966:0xe83246;
 oval(h,0xf6a566,0,.465,0,1.18,.21,1.062);
 oval(h,cap,0,.576,0,1.213,.26,1.09);oval(h,cap,0,.651,0,1.08,.746,1.022);
 oval(h,cream,-.361,1.084,.698,.29,.145,.284,-.15,-.757);
 each(s=>{oval(h,cream,s*.84,.937,.505,.228,.136,.252,-s*.62,-.3);
 eye(h,s,.35,.044,.684,.199,0x68bb5a,.255);
 oval(h,rose,s*.537,-.125,.586,.133,.066,.071,0,0,s*.563);
 oval(h,0x32bc68,s*.176,1.417,.12,.254,.103,.128,s*.62);
 oval(b,0x38985a,s*.22,.947,.608,.305,.154,.094,-s*.66)});
 flower(h,.628,.746,.898,1.223);smile(h,-.112,.753,.626);
 if(v===0)each(s=>{for(let j=0;j<l;j++)flower(h,s*(.243+j*.28),.807+j*.089,.987-.082*j,.931,j%2?rose:bone)});
 if(v===1)each(s=>{horn(h,s,.79+.21*l,0xc17cf6);for(let i=0;i<=l;i++)gem(h,0xe682fa,s*(.851+.06*i),1.2-i*.23,.37,.11,.355,.11,-s*.622)});
 if(v===2)each(s=>{let g=obj(b,s*1.03,.86,.084,0,0,-s*.355);oval(g,bone,0,0,0,.324,.391,.295);oval(g,cap,0,.243,0,.44,.293,.426);each(j=>oval(g,dark,j*.114,0,.277,.047,.075,.04));g.scale.setScalar(.69+l*.18)});
 }else if(id===2){
 let h=obj(b,0,1.596,0);oval(h,c,0,0,0,1,.823,.852);oval(h,coal,0,-.076,.37,.92,.598,.545);
 oval(h,0x121929,0,-.065,.436,.877,.53,.515);
 each(s=>{oval(h,0x25ffed,s*.361,-.033,.908,.184,.236,.065,-s*.129,.012,s*.274);
 oval(h,0xebffff,s*.337,.034,.961,.061,.089,.024);
 oval(h,coal,.93*s,0,0,.25,.373,.361);oval(h,gold,s*.976,.009,.083,.237,.28,.291);
 oval(h,c,s*.845,.126,.42,.232,.375,.235,-s*.85);
 let g=obj(b,s*.727,1.128,-.485,0,.24*s,-.33*s);oval(g,c,0,0,0,.492,.797,.461);tor(g,gold,0,.181,0,.471,.055,Pi/2);
 if(v===0)cannon(g,s*.211,.641,.127,1+.28*l);
 });
 smile(h,-.263,.951,.452);tor(b,gold,0,.709,.697,.19,.054);oval(b,teal,0,.709,.697,.143,.143,.084);
 sweep(h,gold,[[0,.379,.559,.2],[0,.854,.476,.135],[0,1.127,.334,.09],[0,1.273,.518,.008]]);
 each(s=>sweep(h,gold,[[0,.96,.438,.116],[s*.185,1.093,.393,.07],[s*.254,1.232,.451,.002]]));
 if(v===1)each(s=>{for(let i=0;i<=l;i++)gem(h,gold,s*(.32+.127*i),.728-.045*i,.294,.211,.441,.197,-s*.59)});
 if(v===2)each(s=>{wing(b,s,0xa1eeff,0x459def,1+.14*l);gem(h,0x7effff,.62*s,.759,-.05,.148,.508,.192,-.407*s)});
 }else if(id===3){
 let h=obj(b,0,1.538,0);oval(h,c,0,0,0,1.003,.914,.88);
 sweep(b,c,[[0,1.581,0,.945],[0,.948,.018,.803],[-.132,.54,-.055,.571],[-.62,.292,0,.293],[-1.092,.571,.116,.004]]);
 each(s=>{cone(h,c,s*.606,.666,-.044,.335,.878,-s*.397);oval(h,0xffb3f4,s*.634,.736,.173,.118,.263,.071,-s*.395);
 eye(h,s,.391,.036,.763,.234,0xe361fe,.22);
 oval(h,0xfc88cd,.566*s,-.198,.703,.136,.06,.044,0,0,s*.52);
 oval(b,c,s*.96,.94,.16,.182,.34,.19,-s*.889)});
 smile(h,-.135,.866,.773);gem(h,bone,0,.498,.743,.144,.192,.094);
 tor(b,0x87379b,0,.859,0,.641,.131,1.54);gem(b,gold,0,.798,.818,.148,.193,.109);
 if(v===0)each(s=>wing(b,s,0xfba2e3,0x71354d,1+.157*l));
 if(v===1)for(let i=0;i<=l;i++)tor(h,i%2?gold:bone,0,1.15+.134*i,0,.64-.077*i,.048,1.451);
 if(v===2)each(s=>{for(let j=0;j<l;j++)sweep(b,c,[[0,.8,-.4,.37],[s*.811,.487,-.653,.28],[s*(1+.212*j),.633+j*.174,-.606,.171],[s*(1.125+.201*j),1.24+j*.162,-.564,.002]])});
 }else{
 let h=obj(b,0,1.05,0);
 oval(h,c,0,0,0,1.062,1.033,.971);oval(h,c,0,-.35,0,1.211,.676,1.045);
 each(s=>{oval(h,c,.93*s,-.643,.367,.479,.351,.473);eye(h,s,.447,-.019,.872,.252,0x2dd3ad,.314);
 oval(h,rose,s*.702,-.224,.766,.134,.077,.068,0,0,s*.458)});
 smile(h,-.26,1.048,.934);oval(h,0xd1ffdf,-.428,.539,.647,.175,.094,.035,.43,-.39,-.352);
 let cr=obj(h,0,.835,0,-.063,0,.087);cone(cr,gold,0,.197,0,.489,.432,0,0,1.164);tor(cr,0xffe37e,0,.019,0,.484,.063,Pi/2);
 for(let i=0;i<6;i++){let a=i*Pi/3;cone(cr,gold,.42*Math.sin(a),.45,.42*Math.cos(a),.261,.477);oval(cr,0xffde55,.42*Math.sin(a),.691,.42*Math.cos(a),.068)}
 gem(cr,0xf7445d,0,.259,.591,.132,.194,.087);
 if(v===0)each(s=>{for(let j=0;j<=l;j++)gem(h,0x96edff,s*(.693+j*.152),.581-.18*j,0,.253,.697,.347,-s*(.34+.281*j))});
 if(v===1){cr.scale.setScalar(1+.19*l);each(s=>wing(b,s,gold,0xab591b,.722+.12*l))}
 if(v===2)each(s=>{for(let i=0;i<l;i++){let g=obj(h,s*(1.12-.13*i),.164+.38*i,.22);oval(g,c,0,0,0,.356);each(j=>oval(g,dark,j*.122,0,.327,.039,.077,.039));smile(g,-.081,.343,.193,0)}})
 }
 equip(b,id,org,run);
 return p
}
function cannon(p,x,y,z,a=1){
 let g=obj(p,x,y,z,1.076);g.scale.setScalar(a);
 cone(g,coal,0,0,0,.259,.75,0,0,.85);cone(g,0x596884,0,.284,0,.284,.221,0,0,1);
 tor(g,gold,0,.381,0,.238,.052,Pi/2);oval(g,0x171731,0,.41,0,.185,.021,.185);oval(g,teal,0,.424,0,.101,.017,.101)
}
// Each socket has a distinct anchor. Each assembly bakes into one joint,
// independent of its ornament count. Spark count and rim colour show star level.
function mount(p,k,i,level=1){
 const s=i%2?1:-1,row=i>>1;
 const [x,y,z]=[[1.48,1.48,.88],[1.14,.43,.91],[1.35,2.57,.52]][row];
 const g=obj(p,s*x,y,z,-.35,-s*.13,-s*(row===2?.12:.045));
 g.name='organ:'+i+':'+k+':'+level;
 const rim=[0,0xffac5b,0x82e6ff,0xffd12f,0xeb87ff][level],a=.87+.064*level;
 g.scale.set(s*a,a,a);
 // Curved harness to the shoulder, wrist or ear.
 sweep(g,coal,[[-.973,row===2?-.55:row?0:-.32,-.66,.079],[-.461,row===2?-.18:-.124,-.325,.082],[0,-.111,-.18,.124]]).name='harness';
 oval(g,rim,-.298,-.122,-.207,.102);
 switch(k){
 case 0: // Fire bellows
  oval(g,coal,0,-.14,0,.285,.18,.238);
  tor(g,gold,0,-.096,0,.245,.042,1.53);
  flame(g,.014,-.022,0,.846);break;
 case 1: // Spore parasol
  oval(g,cream,0,-.13,0,.175,.203,.166);
  oval(g,0xffc7fa,0,.042,0,.392,.098,.287);
  oval(g,0x9c3cf0,0,.13,0,.401,.241,.296);
  for(let n=-1;n<=1;n++)oval(g,bone,.22*n,.233-.098*Math.abs(n),.252-.043*Math.abs(n),.068,.058,.032);
  break;
 case 2: { // Heavy brass muzzle
  const tube=obj(g,.072,.054,.03,.975,0,-.538);
  cone(tube,0x42466b,0,0,0,.282,.672,0,0,.85);
  tor(tube,0x7d8aa4,0,.148,0,.262,.044,Pi/2);
  tor(tube,gold,0,.326,0,.254,.067,Pi/2);
  oval(tube,ink,0,.336,0,.197,.025,.197);
  oval(tube,0x50faff,0,.35,0,.121,.023,.121);break
 }
 case 3: // Spirit hatchling
  sweep(g,0xb284ed,[[-.262,-.20,0,.01],[.05,-.156,0,.201],[0,.09,0,.228]]);
  oval(g,0xc1a3ff,0,.143,0,.307,.264,.228);
  each(u=>{oval(g,ink,u*.115,.14,.212,.048,.077,.022);oval(g,bone,u*.206,-.02,.04,.189,.078,.073,.48*u)});
  gem(g,0xfffbba,0,.344,.165,.058,.098,.043);break;
 case 4: // Elastic slime droplet
  oval(g,0x24d39c,0,-.043,0,.321,.281,.284);
  sweep(g,0x24d39c,[[0,.03,0,.258],[.06,.22,0,.142],[.21,.437,0,.004]]);
  tor(g,0xa9fff4,0,-.108,0,.322,.036,1.13,.14,.213);
  oval(g,bone,-.12,.071,.213,.063,.078,.051);
  oval(g,teal,.318,.24,0,.078);break;
 case 5: // Paired fangs
  oval(g,0xc63554,0,.162,0,.36,.19,.176);
  each(u=>sweep(g,bone,[[.207*u,.139,.118,.116],[.201*u,-.095,.148,.086],[.105*u,-.269,.196,.004]]));
  gem(g,0xffbe38,0,.19,.184,.078,.106,.062);break;
 case 6: // Swept claws
  oval(g,0x364365,-.076,-.084,0,.322,.224,.183,.22);
  for(let n=-1;n<=1;n++){
   let x=n*.195;
   sweep(g,bone,[[x-.077,-.047,.063,.086],[x+.013,.214-.055*n,.102,.069],[x+.196,.409-.07*n,.17,.002]]);
   oval(g,0xff9348,x-.093,-.061,.158,.073,.056,.055)
  }break;
 case 7: // Electric feelers
  oval(g,coal,0,-.17,0,.226,.139,.145);
  each(u=>{let y=u===1?.4:.213;
   sweep(g,gold,[[.05*u,-.185,0,.07],[.242*u,.047,0,.048],[.197*u,y,0,.031]]);
   oval(g,0x29edff,.197*u,y,0,.144);oval(g,bone,.153*u,y+.054,.107,.041)});break;
 case 8: // Crystal fan
  for(let n=-1;n<=1;n++)gem(g,n?0x4bbcff:0xb6fcff,n*.192,n?.013:.131,.046,n?.127:.162,n?.302:.414,.152,-.601*n);
  oval(g,0x2075bb,0,-.163,0,.312,.127,.215);tor(g,bone,0,-.128,0,.269,.038,1.37);break;
 case 9: // Dorsal horn
  oval(g,coal,-.046,-.158,0,.31,.154,.197);
  sweep(g,0xffc235,[[-.063,-.131,0,.221],[.135,.038,0,.163],[.223,.277,0,.09],[.145,.492,0,.003]]);
  cone(g,bone,-.197,.06,0,.106,.379,.261);tor(g,0xe06d23,.117,.045,0,.163,.044,1.58,0,-.52);break;
 case 10: // Curled tail with forked fluke
  sweep(g,0x147ccb,[[-.31,-.011,0,.139],[-.021,-.15,0,.148],[.174,-.046,0,.088],[.156,.128,0,.073]]);
  each(u=>{oval(g,0x29dcca,.166+u*.124,.215,0,.114,.261,.079,-u*.773);oval(g,0xbfffea,.166+u*.119,.228,.057,.044,.192,.032,-u*.773)});
  tor(g,gold,.155,.058,0,.1,.041,1.6);break;
 case 11: // Wild hatchling
  each(u=>cone(g,0x3e9152,.178*u,.226,0,.114,.359,-u*.35));
  oval(g,0x8bef62,0,.045,0,.283,.284,.232);
  each(u=>oval(g,coal,.109*u,.067,.219,.044,.073,.025));
  oval(g,cream,0,-.156,.014,.305,.154,.252);
  for(let n=-1;n<=1;n++)cone(g,bone,n*.184,-.052,.209,.09,.16,-n*.3);break;
 case 12: // Bomb fungus
  oval(g,coal,0,-.089,0,.255,.229,.221);
  oval(g,0xfc3747,0,.085,0,.355,.193,.276);
  each(u=>oval(g,0xffec94,.138*u,.133,.244,.069));
  sweep(g,coal,[[.041,.239,0,.044],[.1,.37,0,.04],[.236,.368,0,.033]]);
  star(g,0xffc226,.236,.368,.06,.139);break;
 case 13: // Mechanical nest, twin turret
  oval(g,0x34799b,0,-.09,0,.341,.216,.217);
  each(u=>{let t=obj(g,.173*u,.139,.061,.9,0,-u*.13);
   cone(t,coal,0,0,0,.124,.508,0,0,.97);
   tor(t,0x91f1ff,0,.233,0,.113,.034,1.57)});
  cube(g,gold,0,-.08,.213,.29,.084,.031);
  cone(g,0xff8624,0,.24,-.1,.062,.28);oval(g,0xff4739,0,.4,-.1,.066);break;
 case 14: // Gravity lens
  oval(g,0x392859,0,.038,0,.303);
  tor(g,0xffbb33,0,.038,0,.371,.038,1.318,0,.45);
  tor(g,0xc083ff,0,.038,0,.379,.024,1.33,0,-.658);
  gem(g,0xff4bdf,0,.038,.305,.127,.187,.063);break
 }
 oval(g,ink,0,-.30,.235,.074*level+.052,.088,.045);
 for(let j=0;j<level;j++)gem(g,rim,.14*(j-(level-1)/2),-.30,.283,.067,.076,.044);
 return g
}
// The yoke and the rank plate are fixed to the saddle. Only the working
// head pivots. As with the limbs, all pieces are batched into one joint.
function weaponMount(b,o,slot,links){
 const side=slot===0?-1:1,low=slot===2,lv=o.star,kind=o.id;
 const x=(low?2.018:1.84)*side,y=low?.74:2.68,z=low?1.04:.94;
 const size=(low?.827:.90)+.052*(lv-1);
 const set=Math.floor((kind%9)/3),tint=[0xff542a,0x28d9f4,0xa665fa][set];
 const trim=[0x912437,0x1766b6,0x5b38ba][set],glow=[0xffec73,0xc6ffff,0xffb9f6][set];
 const rim=[0,0xc8d1df,0x65cbff,0xd995ff,0xffda68][lv];
 const saddle=obj(b,x,y,z,-.23,-side*.075);
 saddle.scale.set(side*size,size,size);
 // A coloured articulated brace with a gold rivet. Everything behind the
 // sprite uses the harness layer, including the inlay, in fallback mode.
 const hy=low?.042:-.673;
 sweep(saddle,coal,[[-1.25,low?.38:-1.11,-1.14,.073],[-.647,hy,-.758,.086],[-.33,low?-.19:-.421,-.65,.097],[0,-.29,-.13,.134]]).name='harness';
 sweep(saddle,tint,[[-1.19,low?.36:-1.07,-1.063,.023],[-.647,hy+.015,-.677,.04],[-.33,low?-.165:-.413,-.554,.032],[0,-.276,-.046,.026]]).name='harness';
 oval(saddle,gold,-.647,hy,-.713,.132,.129,.098).name='harness';
 gem(saddle,trim,-.647,hy,-.615,.085,.087,.057).name='harness';
 oval(saddle,ink,0,-.29,-.125,.217,.186,.16);
 tor(saddle,links>1?gold:trim,0,-.29,-.046,.161,.053);
 // Lacquered level band and the pair of set pennants.
 oval(saddle,ink,0,-.426,.274,.104+.061*lv,.108,.053);
 for(let i=0;i<lv;i++)gem(saddle,rim,(i-(lv-1)/2)*.142,-.417,.337,.073,.088,.045);
 if(links>1)each(a=>{
  gem(saddle,tint,.355*a,-.362,.088,.086,.194,.073,-a*.83);
  if(links===3)gem(saddle,glow,.409*a,-.467,.117,.064,.155,.061,-a*1.29)
 });
 const w=obj(b,x,y,z,-.23,-side*.075,-side*(low?.07:.15));
 w.name='weapon:'+slot+':'+kind+':'+lv;
 w.scale.set(side*size,size,size);
 const plate=(parent,c,depth,pts,h=.052)=>face(obj(parent,0,0,depth),c,pts,h);
 const pair=cb=>each(a=>{const half=obj(w);half.scale.x=a;cb(half)});
 const rod=(height=.81)=>{
  cone(w,coal,0,-.063,0,.09,height,0,0,.9);
  tor(w,gold,0,-.223,0,.089,.031,Pi/2);
  tor(w,gold,0,.071,0,.089,.03,Pi/2)
 };
 switch(kind){
 case 0:{ // Acorn bombard. Bell mouth, sight, vented jacket, twin exhausts.
  const barrel=obj(w,0,.048,0,.82,0,-.39);
  oval(barrel,trim,0,-.198,0,.371,.362,.354);
  cone(barrel,coal,0,.045,0,.37,.78,0,0,.84);
  cone(barrel,tint,0,.063,0,.379,.419,0,0,.945);
  for(const a of [-.132,.222,.395])tor(barrel,a===.222?coal:gold,0,a,0,.337,.049,Pi/2);
  tor(barrel,lv>=2?glow:gold,0,.467,0,.315,.071,Pi/2);
  oval(barrel,ink,0,.483,0,.274,.022,.274);
  oval(barrel,0xe64124,0,.507,0,.176,.019,.177);
  oval(barrel,glow,0,.528,0,.096,.013,.097);
  for(let j=-1;j<=1;j++)cube(barrel,ink,.131*j,.047,.36-.031*Math.abs(j),.058,.208,.032,-.13);
  if(lv>=2){
   cone(w,coal,-.317,.292,-.117,.099,.383,.216,0,.95);
   tor(w,gold,-.359,.476,-.121,.109,.037,1.56,0,.21)
  }
  if(lv>=3)each(a=>{
   const vent=obj(w,.343*a,-.09,-.012,.62,0,-a*.45);
   cone(vent,trim,0,.014,0,.14,.41,0,0,.91);
   tor(vent,gold,0,.21,0,.118,.031,Pi/2);
   oval(vent,glow,0,.23,0,.094,.028,.088)
  });
  if(lv===4){
   flame(w,-.391,.533,-.127,.473);
   for(let j=-1;j<=1;j++)gem(w,gold,.11*j,.498,.026,.079,.212-.055*Math.abs(j),.066,-j*.25)
  }
  break
 }
 case 1: // Fanged bearded axe, molten channels and a crest of flame
  rod(1.021);
  pair(h=>{
   plate(h,trim,-.13,[[.03,.336],[.46,.633],[.562,.335],[.537,.03],[.368,-.239],[.294,-.043],[.047,.087]],.173);
   plate(h,glow,.053,[[.442,.554],[.533,.33],[.511,.052],[.377,-.174],[.331,-.018],[.326,.228]]);
   plate(h,tint,.112,[[.03,.331],[.414,.563],[.423,.228],[.332,-.023],[.217,.094],[.04,.125]]);
   if(lv>=2)plate(h,0xffb32c,.172,[[.044,.235],[.34,.434],[.269,.246],[.325,.198],[.288,.096]]);
   if(lv>=3)gem(h,glow,.269,.552,.008,.089,.259,.081,-.61)
  });
  gem(w,coal,0,.256,.207,.189,.332,.112);
  gem(w,gold,0,.259,.272,.129,.235,.093);
  if(lv===4)flame(w,0,.461,.164,.628);
  break;
 case 2: // Recurve ballista, trigger stock, split rails, feathered limbs
  cube(w,trim,0,-.006,0,.185,.86,.158);
  cube(w,gold,0,.04,.079,.118,.804,.085);
  pair(h=>{
   sweep(h,coal,[[0,.12,0,.105],[.258,.306,0,.097],[.506,.24,0,.075],[.556,.131,.031,.03]]);
   sweep(h,glow,[[.541,.152,-.014,.027],[.025,-.25,-.044,.018]]);
   gem(h,tint,.34,.3,.069,.11,.27,.094,-1.22);
   if(lv>=2)gem(h,gold,.414,.406,-.018,.099,.241,.088,-.75);
   if(lv>=3)gem(h,tint,.25,.588,-.06,.087,.242,.064,-.346);
   if(lv===4){
    cube(h,bone,.236,.059,.132,.042,.478,.04,-.03);
    gem(h,glow,.24,.426,.13,.101,.185,.079)
   }
  });
  cube(w,bone,0,.091,.187,.057,.621,.053);
  gem(w,tint,0,.491,.171,.157,.336,.109);
  gem(w,glow,0,.525,.249,.078,.213,.071);break;
 case 3: // Crystal harpoon. A split diamond blade grows into a trident.
  rod(1.069);
  pair(h=>{
   sweep(h,trim,[[0,.09,0,.085],[.25,.057,0,.092],[.382,.239,0,.026]]);
   gem(h,tint,.346,.239,0,.114,.189,.092,-.506);
   if(lv>=2)gem(h,glow,.374,.393,0,.087,.241,.085,-.274);
   if(lv>=3)gem(h,trim,.234,.414,-.069,.109,.333,.085,-.224);
   if(lv===4)gem(h,0x96ffff,.482,.591,.051,.084,.167,.084,-.107)
  });
  gem(w,trim,0,.445,0,.21,.482,.166);
  gem(w,tint,0,.452,.091,.158,.43,.121);
  gem(w,bone,0,.481,.197,.057,.296,.049);
  gem(w,gold,0,.036,.101,.162,.176,.089);break;
 case 4: // Wave drum. Capped impact faces and a foaming wave in relief.
  rod();
  cube(w,trim,0,.218,0,.859,.501,.448);
  pair(h=>{
   cone(h,coal,.409,.218,0,.343,.214,Pi/2,0,.91);
   tor(h,tint,.457,.218,0,.313,.042,0,Pi/2);
   tor(h,glow,.335,.218,0,.311,.038,0,Pi/2);
   if(lv>=2)cube(h,gold,.235,.22,.036,.067,.561,.455);
   if(lv>=3)gem(h,tint,.296,.532,0,.162,.22,.146,-.624);
   if(lv===4)gem(h,glow,.149,.603,0,.109,.259,.129,-.22)
  });
  oval(w,0x174482,0,.222,.231,.26,.214,.058);
  sweep(w,glow,[[-.248,.133,.292,.011],[-.11,.22,.31,.065],[.046,.354,.31,.056],[.133,.3,.311,.038],[.115,.241,.313,.009]]);
  sweep(w,tint,[[-.212,.116,.319,.014],[.034,.155,.317,.05],[.207,.21,.314,.011]]);
  break;
 case 5:{ // Fold-out turbine. The hooks and their ice tips spin as one.
  tor(w,trim,0,0,0,.319,.084);
  const n=lv+3;
  for(let i=0;i<n;i++){
   const fin=obj(w,0,0,0,0,0,i*2*Pi/n);
   plate(fin,tint,.028,[[-.17,.256],[-.063,.444],[.22,.537],[.145,.406],[.121,.256],[0,.16]]);
   plate(fin,glow,.095,[[-.109,.342],[-.049,.427],[.182,.502],[.026,.399]]);
   if(lv===4)gem(fin,gold,0,.218,.13,.056,.121,.064,-.33)
  }
  oval(w,coal,0,0,.067,.207);
  tor(w,gold,0,0,.198,.145,.036);
  gem(w,glow,0,0,.223,.107,.15,.087);break
 }
 case 6: // Moon bow. Twin nocked arrows and inlaid crescent limbs
  pair(h=>{
   sweep(h,trim,[[0,.207,.009,.078],[.288,.313,0,.093],[.504,.156,0,.073],[.522,-.084,0,.018]]);
   sweep(h,glow,[[.047,.277,.05,.036],[.31,.334,.049,.052],[.497,.155,.041,.018]]);
   sweep(h,gold,[[.52,-.078,0,.024],[0,-.323,0,.019]]);
   const arrow=obj(h,.114,.133,.107,0,0,-.18);
   cone(arrow,bone,0,0,0,.039,.742,0,0,.96);
   gem(arrow,tint,0,.408,0,.11,.203,.086);
   if(lv>=2)gem(h,gold,.421,.349,-.014,.082,.182,.064,-.705);
   if(lv>=3)gem(arrow,glow,0,.459,.061,.054,.17,.038);
   if(lv===4)star(h,glow,.455,.594,.065,.134)
  });
  gem(w,trim,0,.188,.183,.17,.208,.096);
  star(w,gold,0,.188,.274,.127);break;
 case 7: // Orrery wand. Tilting brass orbit, electric rune, satellite
  rod();
  oval(w,trim,0,.345,0,.272);
  oval(w,tint,0,.369,.072,.226);
  tor(w,gold,0,.344,0,.401,.059,1.246,0,.56);
  plate(w,bone,.301,[[.043,.54],[-.124,.305],[.006,.299],[-.048,.153],[.12,.384],[.008,.39]]);
  if(lv>=2)tor(w,glow,0,.344,.016,.373,.036,1.11,0,-.728);
  if(lv>=3)each(a=>star(w,gold,.36*a,.35+.18*a,.108,.13));
  if(lv===4){
   star(w,glow,0,.784,.057,.176);
   tor(w,gold,0,.136,.034,.173,.039,1.34)
  }
  break;
 case 8: // Shuriken with five swept knife blades around a hollow boss
  for(let i=0;i<5;i++){
   const h=obj(w,0,0,0,0,0,i*.4*Pi);
   plate(h,trim,-.045,[[-.183,.139],[.017,.583],[.132,.316],[.221,.177],[.037,.072]],.094);
   plate(h,lv>=2?gold:tint,.069,[[-.13,.173],[.017,.531],[.033,.266],[.079,.179]]);
   if(lv>=3)gem(h,glow,.146,.313,.089,.066,.174,.041,.57);
   if(lv===4)gem(h,bone,0,.457,.133,.048,.13,.052,-.274)
  }
  tor(w,gold,0,0,.107,.163,.048);
  oval(w,ink,0,0,.07,.144);
  star(w,glow,0,0,.206,.104);break
 case 9: // Long sword with lava veins and an angular guard
  rod(.72);plate(w,trim,-.06,[[-.20,-.12],[.20,-.12],[.17,.57],[0,.99],[-.16,.58]],.14);
  plate(w,tint,.087,[[-.15,-.02],[.15,-.02],[.10,.58],[0,.94],[-.09,.56]]);
  plate(w,glow,.16,[[0,.89],[-.035,.53],[-.035,.05],[.038,.07],[.035,.53]]);
  cube(w,gold,0,-.12,.04,.54,.105,.2);each(a=>gem(w,tint,.28*a,-.13,.06,.087,.182,.077,a*.42));
  if(lv>=3)each(a=>gem(w,glow,a*.11,.45,.14,.05,.18,.04));break;
 case 10: // Twin-pistol assembly, two hot cylinders and grip
  cube(w,coal,0,-.18,0,.30,.41,.24,-.13);
  pair(h=>{
   const tube=obj(h,.234,.08,.005,0,0,-.14);
   cube(tube,trim,0,-.062,0,.27,.60,.292);
   cone(tube,tint,0,.292,.01,.137,.32,0,0,.88);
   tor(tube,gold,0,.44,.015,.125,.04,Pi/2);
   oval(tube,ink,0,.468,.015,.09,.017,.09);
   for(let j=0;j<3;j++)cube(tube,glow,0,-.07+j*.091,.16,.11,.029,.025);
   if(lv>=3)gem(tube,glow,0,.09,-.16,.10,.25,.08)
  });break;
 case 11: // Golden fire lotus staff, five dimensional petals
  rod(1);oval(w,trim,0,.39,0,.23,.20,.23);
  for(let j=0;j<5;j++){
   const h=obj(w,0,.40,0,0,j*2*Pi/5,-.45);
   gem(h,tint,0,.20,.16,.14,.30,.08,-.13);
   gem(h,glow,0,.21,.235,.053,.19,.035,-.13);
  }oval(w,gold,0,.58,.02,.14);if(lv>=3)flame(w,0,.79,0,.38);break;
 case 12: // Hooked frost scythe
  rod(1.08);
  plate(w,trim,.02,[[0,.53],[.22,.69],[.53,.63],[.71,.42],[.62,.13],[.42,-.02],[.47,.23],[.31,.39],[0,.38]],.12);
  plate(w,glow,.12,[[.07,.51],[.28,.61],[.50,.55],[.65,.41],[.56,.17],[.45,.09],[.49,.29],[.28,.45]]);
  gem(w,tint,0,.42,.17,.11,.25,.07);if(lv>=2)each(a=>gem(w,glow,a*.13,.3,.15,.065,.19,.06,a*.4));break;
 case 13: // Triple ice bow, icy triple nocks on a rail
  cube(w,trim,0,.02,.02,.24,.78,.20);
  pair(h=>{
   sweep(h,tint,[[0,.15,0,.09],[.32,.44,0,.08],[.56,.19,0,.04]]);
   sweep(h,glow,[[.56,.19,0,.018],[0,-.29,0,.018]]);
   gem(h,glow,.34,.43,.05,.09,.23,.06,-.8)
  });
  for(let j=-1;j<=1;j++){cube(w,gold,.12*j,.11,.15,.043,.66,.045);gem(w,glow,.12*j,.53,.17,.076,.22,.07)}
  if(lv>=3)tor(w,glow,0,-.15,.15,.207,.031);break;
 case 14: // A snow crystal levitating inside three cage rings
  oval(w,trim,0,.04,0,.28,.30,.28);oval(w,tint,0,.04,0,.22,.23,.24);
  for(let j=0;j<3;j++)tor(w,j===0?glow:gold,0,.05,0,.40,.033,1.22,j*Pi/3,j*Pi/3);
  for(let j=0;j<6;j++){const h=obj(w,0,.05,.28,0,0,j*Pi/3);gem(h,glow,0,.34,0,.069,.175,.06)}
  gem(w,bone,0,.04,.29,.12,.20,.07);if(lv>=3)star(w,glow,0,.57,.06,.137);break;
 case 15: // Broad star greatsword, fractured core and wing guard
  rod(.71);
  plate(w,trim,-.07,[[-.36,.05],[-.32,.58],[-.12,.91],[0,.99],[.13,.91],[.32,.58],[.36,.05]],.20);
  plate(w,tint,.09,[[-.29,.09],[-.25,.59],[0,.92],[.25,.59],[.29,.09]]);
  plate(w,glow,.16,[[-.05,.12],[.04,.48],[-.03,.69],[0,.89],[.13,.62],[.06,.44],[.11,.17]]);
  pair(h=>gem(h,gold,.30,-.05,.067,.11,.24,.10,-1.1));if(lv>=3)star(w,glow,0,.36,.23,.144);break;
 case 16: // Star bell: hollow flared bell and a star-shaped clapper
  cone(w,trim,0,.16,0,.38,.57,0,0,.49);
  tor(w,gold,0,-.13,0,.35,.05,Pi/2);
  oval(w,ink,0,-.14,0,.31,.041,.31);
  gem(w,glow,0,-.26,.02,.115,.21,.11);
  tor(w,tint,0,.31,0,.19,.034,Pi/2);
  each(a=>star(w,glow,.22*a,.10,.23,.11));if(lv>=3)star(w,gold,0,.52,.08,.16);break;
 case 17: // Long lance with comet core and twin streamers
  rod(1.12);
  gem(w,trim,0,.39,0,.21,.48,.18);gem(w,tint,0,.43,.085,.16,.43,.12);
  gem(w,glow,0,.53,.186,.055,.30,.045);
  pair(h=>{sweep(h,gold,[[0,.2,0,.05],[.26,.13,0,.058],[.39,.3,0,.02]]);gem(h,tint,.33,.27,.04,.07,.21,.062,-.43)});
  if(lv>=3)tor(w,glow,0,.32,.03,.24,.029,1.12,0,.48);break
 }
 w.traverse(node=>{if(node.isMesh)node.userData.armSlot=slot})
}
// Ignore HP, gold, cooldowns and other per-frame changes. Old save fields
// contain everything needed to reconstruct the complete outfit.
function signature(g){
 let p=g.p,key=[g.who,g.route,g.phase,g.mod,g.pet,g.petLv,g.level,p.base,p.atk,p.rate,p.arm,p.haste,p.speed].join('/');
 for(const o of g.org)key+=':'+o.id+'-'+o.star+'-'+(o.combo?.join('.')||o.skill||'');
 if(g.weapons)for(const o of g.weapons)key+='w'+o.id+'.'+o.star;
 if(g.mutations)for(const k in g.mutations)key+='m'+k+'.'+g.mutations[k];
 return key+'|'+g.gen.join(',')+'|'+g.grafts.join(',')
}
function equip(b,id,org,g){
 org.forEach((o,i)=>{
  const {id:k,star}=o;mount(b,k,i,star);
  if(o.combo){const side=i%2?1:-1,row=i>>1;
   const a=obj(b,side*(row?1.12:1.43),row?.78:1.86,1.03,-.12,0,side*.16);
   tor(a,0xffd379,0,0,.03,.19,.035,0,0);
   gem(a,0xe5a8ff,0,0,.09,.13,.24,.1);oval(a,0xfff0a3,0,.17,.08,.063,.078,.048)
  }
 });
 if(!g)return;
 const p=g.p,belt=id===4?.398:.733,front=id===4?1.113:.903;
 if(g.weapons)g.weapons.forEach((o,i)=>{
  const count=g.weapons.filter(v=>Math.floor((v.id%9)/3)===Math.floor((o.id%9)/3)).length;
  weaponMount(b,o,i,count)
 });
 // One small bead per distinct basic mutation. Repeated picks increase
 // gem height rather than adding additional equipment joints.
 if(g.mutations){
  const ranks=Object.keys(g.mutations).filter(k=>g.mutations[k]>0);
  const tones=[0xd981fa,0xe42653,0x4ce18a,0x83f2ff,0xff8539,0xff7897,0xaebaff,0xeb3925,0xffdc38,0x83ef9f];
  ranks.forEach((k,i)=>{
   const x=(i-(ranks.length-1)/2)*.129,h=.062+.015*g.mutations[k];
   const point=obj(b,x,id===4?.055+x*x*.27:belt-.419+x*x*.47,front+.014-.128*x*x,-.28,.18*x,.39*x);
   gem(point,coal,0,0,0,.086,h+.028,.047);
   gem(point,tones[k-72],0,0,.035,.061,h,.05)
  })
 }
 // Choker. Hue denotes the family, metal the rarity and cut the gene.
 const n=g.gen.length;
 if(n)oval(b,coal,0,belt,front-.071,.133*n,.102,.11);
 g.gen.forEach((v,i)=>{
  let c=[0xff6329,0xc283ff,0xfd385a,0x24e797,0x4abcfd,0xffcb22][fam(v)];
  let x=(i-(n-1)/2)*.24;
  let m=obj(b,x,belt+.162*x*x,front-.15*x*x,-.29,x*.417);
  m.name='gene:'+v;
  oval(m,[0xe0f3ff,gold,0xf092ff][rar(v)],0,0,0,.135,.137,.075);
  if(v>=60){star(m,c,0,0,.07,.111);return}
  switch(v%10%4){
   case 0:gem(m,c,0,0,.078,.099,.151,.078);break;
   case 1:oval(m,c,0,0,.078,.094);break;
   case 2:cube(m,c,0,0,.075,.137,.137,.111,.784);break;
   case 3:cone(m,c,0,0,.087,.104,.206,Pi)
  }
 });
 // Permanent upgrades set coloured scales on the breastplate.
 const base=beasts[g.who];
 const upgrades=[p.atk*10,(p.base-base[7]-3*(g.level-1))/13,p.rate*10,(p.speed-base[8])/14,p.arm*20,10*(1-p.haste)];
 upgrades.forEach((rank,i)=>{
  if(rank<=0)return;
  let x=(i-2.5)*.16,y=belt-.215+x*x*.48;
  let c=[0xff6935,0xf53385,0xffc248,0x64ffb9,0x699eff,0xd990ff][i];
  let m=obj(b,x,y,front-.177*x*x,-.27,.44*x,.6*x);m.name='scale:'+i;
  let h=.092+.027*Math.log2(1+rank);
  gem(m,coal,0,0,0,.115,h+.038,.075);
  gem(m,c,0,0,.046,.09,h,.078);
  if(rank>=1.4)gem(m,rank>=3?gold:bone,0,.02,.113,.048,.062,.032)
 });
 // Crescent of boss transplants, companion and anomaly above the ears.
 const crests=g.grafts.slice();
 if(g.pet>=0)crests.push(24+g.pet);
 if(g.mod>=0)crests.push(40+g.mod);
 if(!crests.length)return;
 const tones=[0x4dffba,0xae6bf5,0xff7f39,0xda50fb,0xffbc22,0x7ae4ff,0xfd4f36,0x5029a7];
 const len=crests.length,step=Math.min(.383,2.19/Math.max(1,len-1));
 function arc(x){return [x,3.349-.197*x*x,.49-.127*x*x]}
 if(len>1){let edge=(len-1)*step/2;sweep(b,gold,[-edge,0,edge].map(x=>[...arc(x),.029]))}
 crests.forEach((v,i)=>{
  const x=(i-(len-1)/2)*step,crest=obj(b,...arc(x),-.394,0,-.418*x);
  crest.name='crest:'+v;
  crest.scale.setScalar(Math.min(1,step/.359));
  if(v>=40){
   const c=[0xff6026,0xffc728,0x45ffbe,0xff4d50,0x9c4afb,0x23ed8e][g.mod];
   tor(crest,coal,0,0,0,.139,.043);star(crest,c,0,0,.061,.17);return
  }
  if(v>=24){
   const c=beasts[v-24][10];
   oval(crest,c,0,0,0,.147,.117,.091);
   each(s=>cone(crest,c,.092*s,.103,0,.058,.137,-s*.302));
   for(let j=0;j<g.petLv;j++)oval(crest,ink,(j-(g.petLv-1)/2)*.071,.016,.096,.026,.042,.027);
   return
  }
  const c=tones[Math.floor(v/3)];
  if(v%3===0){
   sweep(crest,c,[[-.073,-.147,0,.014],[.044,-.056,0,.094],[.04,.074,0,.121],[.005,.161,0,.101]]);
   tor(crest,gold,.024,.095,0,.119,.024,1.58)
  }else if(v%3===1){
   face(crest,gold,[[-.151,.126],[0,.163],[.151,.126],[.125,-.069],[0,-.187],[-.125,-.069]]);
   gem(crest,c,0,.01,.091,.124,.147,.054)
  }else{tor(crest,bone,0,0,0,.141,.029);oval(crest,c,0,0,.028,.107)}
 })
}
function mob(id,p){
 let c=skins[id],boss=id>=10;oval(p,c,0,.898,0,.942,.863,.833);
 each(s=>{
 oval(p,id===5?dark:c,s*.425,.225,.078,.33,.222,.353);
 eye(p,s,.38,.959,.73,.208,gold,.46);
 if(id==5||id==9||id==11||id==13)wing(p,s,id===5?0xff98a7:0xcc53bb,coal,id===5?.696:.92);
 if(id!==6&&id!==10)cone(p,boss?gold:bone,.597*s,1.644,0,.204,.756,-.532*s);
 if(id===6||id===12||id==8){oval(p,coal,.91*s,.821,0,.317,.377,.335);cone(p,gold,s*1.14,.93,0,.172,.637,-1.21*s)}
 if(id===8||id===12)cannon(p,s*.795,1.278,.401);
 if(id===7||id===11||id===13)gem(p,0xf556cd,s*.802,.817,.417,.17,.394,.156,-s*.627);
 if(id===13){for(let j=0;j<4;j++)sweep(p,j%2?coal:c,[[s*.61,.588,-.21,.161],[s*(1.1+j*.172),.466+j*.153,0,.121],[s*(1.168+j*.182),.236+j*.581,.02,.018]])}
 });
 smile(p,.733,.82,.962);
 if(id===10){tor(p,gold,0,1.619,0,.563,.118,1.54);for(let i=0;i<6;i++)cone(p,gold,.47*Math.sin(i*1.047),1.871,.47*Math.cos(i*1.047),.261,.602);each(s=>oval(p,c,s*.864,.421,0,.401))}
 if(id===11||id===7)gem(p,teal,0,1.625,.525,.32,.54,.231);
 if(id===6||id===9)cone(p,bone,0,1.566,.581,.208,.685,0,.432);
 if(id===12){oval(p,coal,0,1.5,0,.96,.548,.794);gem(p,rose,0,1.542,.769,.246,.301,.175)}
 if(id===13){tor(p,gold,0,1.83,0,1.103,.064,1.886);gem(p,0xfea6e2,0,1.677,.614,.226,.491,.211)}
 return p
}
function star(p,c,x,y,z,a){
 let h=obj(p,x,y,z);h.scale.setScalar(a);
 face(h,c,Array.from({length:10},(_,i)=>[Math.sin(i*Pi/5)*(i%2?.47:1),Math.cos(i*Pi/5)*(i%2?.47:1)]),.21);
}
function critter(p,id,v,l,org,run){
 let k=id-14,b=obj(p),frost=0xb3eafa,mint=0x41d399,amber=0xffc23b,navy=0x423268,pink=0xff719e,milk=0xfffbea;
 b.name='body';
 let c=[0xf2faff,amber,0xfff5cf,0x419aff,0x9b75ea][k],a=[0x49d3ee,0xff7d26,0x37ba87,0x2465cd,0x563eab][k],z=[0xc2efff,0xffec7f,coal,0x4188ed,0x9b75ea][k];
 let tone=[[0x278dfd,0x20d4b4,0xf08aba],[0x26bdf8,0xfb5147,0xa45af0],[0x0c986e,0xf29b2d,0x5765cb],[0xeb3657,0x20d5c4,0x8050da],[0x392e80,0x489df1,0xea5597]][k][v];
 if(l>=2){a=tone;if(k!==2)z=tone;c=[[0xa3dcff,0xacfff4,0xffdcec],[0xffed79,0xff9652,0xe4b4ff],[milk,cream,0xd9f0f9],[0xff6366,0x59e5ed,0xb192ff],[0x7955dc,0x82d4ff,0xf088ae]][k][v]}
 let scarf=[0x1192ab,0xec4640,0x1c9475,0xf84242,0x403180][k];
 if(l)scarf=tone;
 let h=obj(b,0,1.617,.088,-.056);
 oval(b,c,0,.746,0,.658,.649,.595);
 oval(b,milk,0,.717,.24,.521,.52,.418);
 oval(h,c,0,0,0,.927,.814,.831);
 oval(h,k===3?milk:c,0,-.242,.092,.953,.537,.762);
 if(k===3){sweep(h,a,[[0,.497,-.236,.324],[0,.942,-.472,.219],[0,1.126,-.909,.002]]);
 oval(h,c,0,.013,.122,.942,.712,.809);oval(h,milk,0,-.365,.331,.876,.443,.629);
 smile(h,-.396,.96,1.28);for(let j=-1;j<2;j++)cone(h,bone,j*.168,-.479,.999,.068,.14);
 each(s=>oval(h,navy,s*.12,-.112,.929,.034,.04,.029));
 let tail=obj(b,0,.53,-.23);tail.name='tail';
 sweep(tail,a,[[0,0,0,.32],[-.41,.13,-.52,.24],[-.95,.4,-.72,.137]]);
 each(s=>oval(tail,a,-1.1,.4+s*.205,-.72,.19,.389,.133,s*.665));
 }
 if(k===4){
 tor(h,gold,0,.967,-.046,.594,.047,1.295,0,.161);
 star(h,0xffdf52,.415,.91,.411,.165);
 gem(h,gold,0,-.263,.876,.129,.17,.135);
 for(let j=-1;j<2;j++)gem(b,0xffb253,.178*j,.581+Math.abs(j)*.067,.65-Math.abs(j)*.024,.084,.11,.047)
 }
 if(k===2){
 oval(h,milk,0,-.357,.697,.448,.273,.201);
 smile(h,-.443,.887,.55,0);oval(h,coal,0,-.326,.894,.12,.077,.068);
 let bamboo=obj(b,.806,.832,.596,0,0,-.344);
 for(let i=-1;i<=1;i++){cone(bamboo,mint,0,.334*i,0,.125,.326,0,0,.97);tor(bamboo,0x166945,0,.334*i+.143,0,.121,.024,1.57)}
 oval(bamboo,0x7adc56,.103,.56,0,.075,.22,.076,-.907);oval(bamboo,0x45c374,-.064,.615,0,.07,.184,.065,.47)
 }
 if(k<2){smile(h,-.351,.86,.576,k===0);oval(h,dark,0,-.213,.861,.075,.049,.05)}
 if(k!==3){
 tor(b,scarf,0,.996,0,.525,.11,1.57);
 oval(b,scarf,-.446,.853,.469,.135,.314,.093,-.57);
 if(k===1)star(b,gold,0,.891,.666,.17);
 else{oval(b,gold,0,.916,.657,.136);tor(b,0xbd572a,0,.916,.657,.133,.015,1.58);oval(b,dark,0,.863,.779,.034)}
 }
 each(s=>{
 let foot=obj(b,.391*s,.207,.153,0,s*.17);foot.name='leg';
 oval(foot,k===4?gold:z,0,.036,0,.274,.229,.368);
 if(k!==2)oval(foot,k===4?cream:milk,0,-.02,.152,.245,.154,.264);
 let arm=obj(b,.633*s,.846,.206,.302,s*.244,.48*s);arm.name=k===4?'wing':'arm';
 oval(arm,z,.03*s,-.036,0,.232,k===3||k===4?.437:.322,.236);
 if(k<2)oval(arm,milk,.03*s,-.169,.021,.215,.206,.228);
 if(k===4)for(let j=0;j<3;j++)oval(arm,j===0?frost:navy,.112*s*j,-.213+.11*j,.067,.091,.262,.092,-s*j*.168);
 if(k===0){
 let ear=obj(h,.596*s,.495,0,-.154,0,-.396*s);
 cone(ear,z,0,.212,0,.384,.867,0,0,.158);oval(ear,z,0,.629,0,.061);
 cone(ear,pink,0,.253,.124,.222,.581);oval(ear,milk,0,.039,.259,.19,.129,.096);
 for(let j=0;j<2;j++)sweep(h,c,[[s*.582,-.18,.201,.278],[s*.92,-.117-j*.194,.159,.161],[s*(1.165-j*.127),-.011-j*.318,.065,.002]]);
 let tail=obj(b,s*.336,.533,-.306);tail.name='tail';
 sweep(tail,z,[[0,0,0,.222],[s*.521,.136,-.291,.287],[s*.787,.32,-.492,.243],[s*.868,.5,-.568,.176]]);
 sweep(tail,c,[[s*.8,.378,-.512,.234],[s*.931,.6,-.599,.183],[s*1.086,.888,-.714,.003]]);
 if(s===-1)flower(h,-.746,.468,.469,.918,0x67ddef);
 }
 if(k===1){
 let ear=obj(h,s*.448,.532,0,-.218,0,-s*(s===1?.296:.611));
 oval(ear,coal,0,.622,0,.231,.548,.161);
 oval(ear,c,0,.392,.05,.26,.52,.183);oval(ear,0xff8452,0,.436,.157,.127,.409,.095);
 tor(ear,gold,0,.743,.026,.187,.038,1.59);
 let j=obj(h,s*.85,-.104,.044,0,0,s*.087);j.scale.x=s;
 face(j,amber,[[0,.15],[.481,.334],[.265,.068],[.448,-.009],[.072,-.28],[.174,-.069],[0,-.112]]);
 star(h,0xff672e,s*.631,-.259,.668,.104)
 }
 if(k===2){
 oval(h,coal,s*.686,.558,-.031,.334,.353,.268);
 oval(h,0x875666,s*.712,.603,.111,.204,.205,.153);
 oval(h,coal,s*.428,-.054,.692,.296,.375,.144,s*.447,0,s*.399);
 if(s===-1){oval(h,mint,-.249,.783,.275,.087,.285,.08,.979);oval(h,0x78d54c,-.074,.81,.261,.087,.253,.076,-.323)}
 }
 if(k===3)for(let j=0;j<3;j++)oval(h,a,s*(.742+j*.057),-.197+j*.049,.599-.082*j,.028,.117,.043,-s*.319,0,s*.698);
 if(k===4){
 oval(h,milk,s*.371,-.116,.608,.452,.501,.249,-.06,0,s*.41);
 sweep(h,a,[[s*.498,.303,.214,.211],[s*.777,.562,.092,.196],[s*.98,.934,-.017,.005]]);
 oval(h,0xffc444,s*.594,.296,.604,.345,.079,.071,s*.468,0,.59*s)
 }
 eye(h,s,k===4?.385:.416,k===3?.029:-.036,[.744,.747,.817,.83,.844][k],[.236,.232,.21,.214,.267][k],[0x0cd5f0,0xe47924,mint,0xff4144,gold][k],[.199,.316,.184,.351,.184][k]);
 if(k!==1&&k!==3)oval(h,0xff8887,.622*s,-.264,k===4?.741:k===2?.735:.681,.117,.051,.038,0,-.255,s*.43)
 });
 if(l>0){
 let q=.7+.128*l;
 each(s=>{
 let j=obj(b,.521*s,1.065,-.435);j.scale.set(q*s,q,q);
 switch(k*3+v){
 case 0:for(let i=0;i<=l;i++)gem(j,i%2?frost:a,.364+i*.193,1.37-i*.203,0,.193,.783,.166,-.23-.18*i);break;
 case 1:wing(b,s,milk,a,q);break;
 case 2:for(let i=0;i<=l;i++)sweep(j,i%2?c:z,[[0,-.41,0,.233],[.6,.07+i*.238,-.19,.211],[1.04,.29+i*.369,-.121,.196],[1.183,.701+i*.376,-.272,.004]]);break;
 case 3:for(let i=0;i<3;i++)oval(j,i?frost:a,.75-i*.154,.428-.251*i,-.098,.19,.71-i*.095,.168,-.72-i*.164);break;
 case 4:oval(j,scarf,.385,-.39,.934,.409,.43,.408);tor(j,gold,.385,-.251,.945,.39,.053,1.56);star(j,cream,.385,-.371,1.342,.213);break;
 case 5:cannon(j,.64,.283,.249,q*1.34);gem(j,0x5affff,.658,.694,.214,.172,.455,.138);break;
 case 6:for(let i=0;i<=l;i++){let t=obj(j,.28+i*.175,.33-i*.137,0,0,0,-.206-i*.148);cone(t,mint,0,0,0,.157,1.991,0,0,.96);for(let y of [-.5,0,.5,.97])tor(t,gold,0,y,0,.164,.032,1.57);oval(t,mint,.147,1.059,.034,.079,.292,.099,-.841)}break;
 case 7:oval(j,coal,.325,-.205,.179,.434,.468,.452);for(let i=-1;i<=1;i++)cone(j,gold,.294+i*.207,.124,.361,.114,.547,-.241-i*.289);horn(h,s,.974,gold);break;
 case 8:tor(j,gold,.519,.291,.107,.431,.076);oval(j,0x3b3561,.519,.291,0,.429,.428,.153);gem(j,teal,.519,.291,.131,.212,.398,.21);break;
 case 9:for(let i=0;i<=l;i++)cone(j,bone,.41+i*.181,.398-i*.203,.261,.226,1.055,-.456-i*.172);break;
 case 10:wing(b,s,teal,0x1764aa,q);horn(h,s,q,teal);break;
 case 11:for(let i=0;i<l;i++){tor(j,gold,.765,.356+i*.411,.065,.187,.044);oval(j,a,.765,.356+i*.411,.065,.182)}break;
 case 12:for(let i=0;i<l;i++)star(j,i%2?bone:gold,.587+.37*Math.sin(i*1.31),1.295-i*.446,.167,.291);break;
 case 13:wing(b,s,0x8eeaff,a,q);for(let i=0;i<l;i++)gem(j,gold,.735,.855-i*.341,.406,.147,.27,.097);break;
 case 14:for(let i=0;i<=l;i++)flower(j,.656+.211*Math.sin(i*1.4),.856-i*.29,.253,1.32,i%2?pink:cream);break
 }
 });
 if(l>=2){gem(h,gold,0,.445,.707,.159,.246,.114);gem(h,tone,0,.445,.772,.107,.166,.083)}
 if(l===3){let crown=obj(b,0,2.978,-.026);tor(crown,gold,0,-.162,0,.353,.032,1.54);star(crown,gold,0,-.107,.344,.19)}
 }
 equip(b,id,org,run);return p
}


// Expedition companions use the same face proportions, animation joints and
// accessory sockets as the original squad. Local +Z points towards the player.
function meadow(p,id,v,l,org,run){
 const b=obj(p);b.name='body';
 const k=id-27,body=[0xffbc18,0xffa8bd,0x35cb94][k],boots=[0x442435,0xff80ad,0x184c4b][k];
 const milk=0xfff2cf,choco=0x48263a;
 // Short bouncing legs and mitten paws. All joints are direct children of
 // the body so rig() can split their geometry without losing a transform.
 oval(b,body,0,.738,0,.662,.68,.594);
 if(!k){
  oval(b,choco,0,.762,.01,.678,.323,.61);
  oval(b,choco,0,.388,.013,.562,.219,.497);
  let t=obj(b,0,.59,-.325);t.name='tail';
  oval(t,body,-.262,.04,-.454,.438,.39,.501);
  cone(t,choco,-.68,.05,-.665,.19,.679,1.387,-.26);
 }else{
  oval(b,milk,0,.658,.293,.52,.54,.369);
  if(k===1){
   let t=obj(b,0,.514,-.35);t.name='tail';
   sweep(t,body,[[0,0,0,.304],[-.51,-.112,-.37,.247],[-.94,.09,-.462,.166],[-1.199,.391,-.372,.007]]);
   oval(t,0xf45591,-.91,.13,-.441,.489,.232,.086,.47)
  }else{
   let t=obj(b,0,.602,-.43);t.name='tail';
   oval(t,milk,-.53,.092,-.222,.406,.233,.196,-.51)
  }
 }
 each(s=>{
  let leg=obj(b,s*.385,.235,.155,0,s*.163);leg.name='leg';
  oval(leg,k===2?body:boots,0,.045,0,.266,.266,.318);
  oval(leg,k===2?boots:k?0xffc6d7:choco,0,-.072,.108,.272,.171,.302);
  if(k===1)for(let j=-1;j<=1;j++)oval(leg,milk,.121*j,-.053,.329-.024*Math.abs(j),.077,.078,.103);
  let arm=obj(b,.636*s,.83,.193,.218,.215*s,.446*s);arm.name='arm';
  oval(arm,body,0,.014,0,.229,.356,.237);
  oval(arm,k===1?0xffc5d5:boots,0,-.183,.046,.221,.214,.225);
  if(!k||k===2)tor(arm,k?gold:milk,0,-.082,.021,.215,.035,1.44)
 });
 const h=obj(b,0,1.62,.062,-.061);
 if(!k)honey(b,h,v,l);
 if(k===1)axolotl(b,h,v,l);
 if(k===2)fawn(b,h,v,l);
 equip(b,id,org,run);return p
}
function glass(p,c,x,y,z,w,h,d,a){
 let mesh=oval(p,c,x,y,z,w,h,d,a);
 // Keep shared solid materials intact, including horns of this same colour.
 mesh.material=mat['glass'+c]??=new T.MeshBasicMaterial({color:c,transparent:true,opacity:.57,depthWrite:false});
 return mesh
}
function comb(p,x,y,z,a,c){
 let cell=obj(p,x,y,z,-.12);cell.scale.setScalar(a);
 let corners=Array.from({length:6},(_,j)=>[Math.sin(j*Pi/3),Math.cos(j*Pi/3)]);
 face(cell,0xffbd29,corners,.146);
 let inset=obj(cell,0,0,.176);inset.scale.setScalar(.775);
 face(inset,c,corners,.07);
 oval(inset,bone,-.36,.411,.096,.124,.203,.045,-.53)
}
function honey(b,h,v,l){
 const goldfur=0xffbd1e,black=0x402338,orange=0xff8320,milk=0xfff8ce;
 const accent=l>1?[0xff4267,0x36e7fa,0x81ffb2][v]:gold;
 // A dark flight hood, bright face and a tapering stripe over the forehead.
 oval(h,black,0,.074,-.068,.987,.866,.862);
 oval(h,goldfur,0,-.032,.073,.953,.805,.834);
 oval(h,0xffd74b,0,-.239,.194,.941,.509,.751);
 sweep(h,black,[[0,.769,.16,.19],[0,.713,.423,.167],[0,.556,.627,.108],[0,.402,.794,.005]]);
 each(s=>{
  let wing=obj(b,s*.432,1.105,-.433,.062,.206*s,-.093*s);wing.name='wing';wing.scale.x=s;
  const wingSize=v===0?1+.094*l:1;
  wing.scale.multiplyScalar(wingSize);
  for(let j=0;j<2;j++){
   const panel=obj(wing,.204,.037,-.046*j,0,0,j?-1.634:-.87);
   const size=j?.546:.783;
   glass(panel,j?0x9ae7ff:0xcdfeff,0,size,0,.261,size,.082,0);
   const arc=[];
   for(let i=0;i<=10;i++){const a=i*Pi/5;arc.push([.261*Math.sin(a),size*(1-Math.cos(a)),0,.026])}
   sweep(panel,0x68cfe8,arc);
   sweep(panel,0xe7faff,[[0,.036,.071,.022],[-.022,size,.079,.025],[-.115,1.801*size,.054,.009]])
  }
  // Flexible antennae, a tiny pollen pouch and bright reflected light.
  sweep(h,black,[[.406*s,.577,-.112,.075],[.55*s,.955,-.081,.056],[.751*s,1.069,.118,.04]]);
  oval(h,black,.77*s,1.072,.118,.133);oval(h,goldfur,.767*s,1.086,.173,.119);
  oval(h,bone,.736*s,1.129,.264,.032);
  eye(h,s,.409,-.031,.836,.263,0xf6871a,.157);
  oval(h,0xff7765,s*.635,-.254,.768,.131,.07,.047,0,0,.489*s);
  if(v===0){
   for(let j=0;j<l;j++)comb(b,s*(1.131+.243*j),1.728+j*.327,-.364,.231,j%2?orange:accent);
   if(l===3)star(b,accent,s*1.779,2.666,-.275,.136)
  }
  if(v===1){
   let lance=obj(b,s*.811,.711,.363,.225,0,-s*.649);
   lance.scale.setScalar(.72+.133*l);
   oval(lance,black,0,0,0,.314,.344,.305);
   cone(lance,gold,0,.473,0,.239,.839);
   for(let i=0;i<l;i++)tor(lance,i%2?accent:black,0,.176+.138*i,0,.211-.037*i,.045,1.414,0,-.26);
   if(l>=2)gem(lance,accent,0,.935,0,.084,.204,.086);
   if(l===3){gem(b,orange,s*1.43,1.548,-.336,.225,.993,.144,-.648*s);gem(b,black,s*1.53,1.016,-.318,.134,.618,.114,-1.139*s)}
  }
  if(v===2){
   for(let j=0;j<l;j++)comb(b,s*(.852+.105*j),.627+.392*j,.42-.171*j,.357,j%2?accent:orange);
   if(l>=2)comb(b,s*1.413,1.052,-.164,.366,orange);
   if(l===3)comb(b,s*1.622,1.64,-.243,.346,accent)
  }
 });
 smile(h,-.336,.926,.612,0);
 tor(b,orange,0,.994,0,.532,.107,1.51);
 comb(b,0,.89,.689,.168,accent);
 if(v===0){
  let tiara=obj(h,0,.801,.258,-.105);tiara.scale.setScalar(.574+.165*l);
  tor(tiara,gold,0,0,0,.354,.059,1.51);
  for(let j=-1;j<=1;j++)cone(tiara,gold,.251*j,.16,0,.138,.551-.163*Math.abs(j),-.322*j);
  gem(tiara,accent,0,.174,.244,.131,.189,.106)
 }
 if(v===1)gem(h,accent,0,.526,.81,.112,.197,.086);
 if(v===2)each(s=>{for(let j=0;j<l;j++)comb(h,s*(.178+.217*j),.509-.069*j,.745-.066*j,.123,accent)})
}

function axolotl(b,h,v,l){
 const milk=0xfff5dc,petal=l>1?[0xff8ba6,0x6ad8e7,0x9d82f4][v]:0xffa8be;
 const plume=l>1?[0xea3566,0x298de3,0x5537a7][v]:0xeb3a70;
 const tip=l>1?[0xffbd4d,0xa1fff3,0x44fff8][v]:0xff7899;
 oval(h,petal,0,0,0,1.013,.802,.846);
 oval(h,petal,0,-.215,.082,1.042,.571,.802);
 oval(h,milk,0,-.462,.279,.727,.325,.57);
 oval(h,0xfff0dc,-.38,.451,.638,.122,.052,.032,.338,-.42,-.303);
 oval(h,0xffffff,-.199,.498,.641,.043,.032,.028);
 each(s=>{
  // Three feathery gills per cheek, rooted behind the face.
  for(let j=0;j<3;j++){
   const gill=obj(h,.803*s,.237-j*.199,-.121,0,.087*s,-s*(.733+j*.673));
   let u=[.781,.694,.55][j]*(1+.048*l);
   sweep(gill,plume,[[0,0,0,.113],[s*.051,u*.47,0,.145],[s*.025,u*.836,0,.101],[-.048*s,u,0,.012]]);
   for(let n=0;n<3;n++)each(side=>{
    oval(gill,n===2?tip:plume,side*(.15-.021*n),u*(.364+.19*n),.012,.057,.161-.015*n,.067,-side*.781)
   });
   sweep(gill,tip,[[0,.124,.078,.054],[s*.058,u*.515,.121,.056],[-s*.016,u*.91,.081,.003]])
  }
  eye(h,s,.439,-.051,.794,.258,v===2?0x44ffeb:0x417acd,.09);
  oval(h,0xff678a,.684*s,-.26,.682,.145,.079,.045,.021,0,.552*s);
  for(let j=0;j<2;j++)oval(h,milk,(.682+.064*j)*s,-.238,.72-.045*j,.021);
  oval(h,0xc96471,.089*s,-.181,.878,.023,.039,.024,.292*s);
  if(v===0){
   // Branching, pearl-tipped coral and a fluted shell collar.
   const coral=obj(h,.505*s,.445,-.169);coral.scale.setScalar(.706+.121*l);
   sweep(coral,plume,[[0,0,0,.112],[.146*s,.347,0,.09],[.106*s,.681,.057,.061]]);
   oval(coral,tip,.106*s,.681,.057,.094);
   for(let j=0;j<l;j++){
    let x=s*(j%2?-.116:.348),y=.319+.157*j;
    sweep(coral,plume,[[.093*s,y-.204,0,.066],[x,y-.109,0,.059],[x,y,.03,.052]]);
    oval(coral,milk,x,y,.03,.08);
    oval(b,tip,(.262+.154*j)*s,.941+.042*j,.574-j*.049,.112,.273,.089,-s*(.529+j*.246))
   }
   if(l===3)flower(h,s*.805,.342,.374,1.077,milk)
  }
  if(v===1){
   let blades=obj(b,.777*s,.614,.313,0,.091*s,-s*.298);blades.scale.x=s;
   for(let j=0;j<l;j++){
    const fin=obj(blades,.059*j,.024*j,-.075*j,0,0,-.427*j);
    let a=.7+.14*l-.099*j;fin.scale.setScalar(a);
    face(fin,j%2?tip:plume,[[0,0],[.172,-.087],[.547,.229],[.72,.824],[.557,.611],[.188,.308]]);
    sweep(fin,bone,[[.064,-.014,.073,.031],[.454,.226,.061,.054],[.7,.801,.036,.002]])
   }
   if(l>=2)gem(h,tip,.264*s,.592,.558,.125,.44,.139,-s*.572);
   if(l===3)gem(h,plume,.463*s,.591,.425,.124,.381,.153,-s*.916)
  }
  if(v===2){
   let tentacle=obj(b,.451*s,.768,-.323);tentacle.scale.x=s;
   for(let j=0;j<l;j++){
    let x=.753+.228*j,y=.035+.267*j;
    sweep(tentacle,j%2?petal:plume,[[0,0,0,.113],[.532,-.383+j*.116,0,.091],[x,-.249+j*.222,.016,.064],[x,y,.035,.032]]);
    oval(tentacle,tip,x,y,.035,.132-j*.017);
    oval(tentacle,bone,x-.031,y+.044,.128-j*.017,.032)
   }
  }
 });
 smile(h,-.315,.873,.704,0);
 tor(b,plume,0,.956,0,.531,.077,1.506);
 oval(b,milk,0,.92,.628,.157);oval(b,tip,0,.933,.688,.119);
 if(v===0)star(h,tip,0,.449,.743,.171);
 if(v===1)gem(h,plume,0,.439,.716,.148,.242,.103);
 if(v===2){
  let antenna=obj(h,0,.628,-.091);antenna.scale.setScalar(.627+.154*l);
  sweep(antenna,plume,[[0,0,0,.114],[.092,.487,.057,.085],[.047,.72,.454,.057],[-.134,.59,.728,.041]]);
  oval(antenna,tip,-.134,.531,.73,.198,.223,.196);
  tor(antenna,gold,-.134,.652,.738,.147,.033,1.58);
  oval(antenna,bone,-.204,.601,.892,.057)
 }
}

function fawn(b,h,v,l){
 const milk=0xfff4cd,berry=0xff75a4,wood=0x985327;
 const fur=l>1?[0x5cd8a9,0x308974,0x7ad5e7][v]:0x44d8a1;
 const hue=l>1?[berry,0xfc9952,0xffcf42][v]:0x91ed5c;
 oval(h,fur,0,.013,0,.928,.844,.829);
 oval(h,milk,0,-.254,.118,.928,.526,.708);
 oval(h,milk,0,-.373,.602,.432,.276,.324);
 each(s=>{
  let ear=obj(h,.691*s,.384,-.029,-.127,.119*s,-s*.968);
  oval(ear,fur,0,.284,0,.209,.413,.159);
  oval(ear,milk,0,.309,.089,.137,.297,.104);
  oval(ear,0xff9e84,0,.288,.145,.076,.232,.055);
  // Buds turn into flowering branches, plated thorns or star-tipped antlers.
  let horn=obj(h,s*.406,.591,-.139,.015,.098*s,-.253*s);horn.scale.x=s;
  const bark=v===2?gold:v===1?0x633333:wood;
  const tall=.524+.102*l;
  const width=v===1?.105+.025*l:.098;
  sweep(horn,bark,[[0,0,0,width+.014],[.061,tall*.48,0,width],[.024,tall*.849,.047,width*.72],[.052,tall,.092,.029]]);
  oval(horn,bark,.05,tall,.091,.044);
  sweep(horn,bark,[[.048,.208,0,width*.76],[.231,.297,0,width*.597],[.233,.43,.013,.022]]);
  if(l===0){
   oval(horn,hue,-.064,.501,.108,.095,.208,.078,.986);
   oval(horn,0x3da546,.102,.519,.091,.071,.156,.069,-.57)
  }
  for(let j=0;j<l;j++){
   const x=.243+.191*j,y=.391+.168*j;
   sweep(horn,bark,[[.059,.141+j*.093,0,width*.639],[x,.274+j*.156,.026,width*.456],[x,y,.029,.018]]);
   if(v===0){
    flower(horn,x,y,.091,1.022,j%2?milk:berry);
    oval(horn,0x56cc60,x+.111,y-.114,.039,.057,.143,.062,-1.173)
   }
   if(v===1){
    cone(horn,hue,x+.049,y+.044,.027,.109,.352,-.481);
    cone(horn,gold,-.109,.281+j*.174,.021,.078,.312,1.232)
   }
   if(v===2){
    star(horn,j%2?milk:gold,x,y,.074,.158);
    gem(horn,0x7c6dff,x,.172*j+.203,.139,.072,.139,.041)
   }
  }
  if(v===0){
   flower(horn,.024,tall,.142,1.139,milk);
   for(let j=0;j<l;j++){
    const r=obj(b,.463*s,.939,-.366,-.146,.133*s,-s*(.825+.431*j));
    oval(r,0x238b6e,0,.66,0,.228,.829,.115);
    oval(r,j%2?milk:berry,0,1.086,.065,.205,.462,.103);
    flower(r,0,1.438,.17,.693,milk)
   }
  }
  if(v===1){
   cone(horn,gold,.041,tall,.085,.123,.351);
   const pad=obj(b,.813*s,.964,.12);pad.scale.setScalar(.615+.198*l);
   oval(pad,0x452f41,0,0,0,.324,.349,.341);
   for(let j=0;j<l;j++)cone(pad,j%2?milk:hue,s*(.078+.129*j),.306-.168*j,.092,.117,.556,-s*(.301+.504*j));
   if(l===3){gem(pad,gold,0,0,.331,.116,.167,.074);tor(pad,gold,0,-.117,0,.313,.043,1.578)}
  }
  if(v===2){
   const w=obj(b,s*.459,.998,-.414,0,.181*s,-.106*s);w.name='wing';w.scale.x=s;
   for(let j=0;j<=l;j++){
    const f=obj(w,.083,.048,0,0,0,-.619-.291*j);
    const r=.521+.153*l-.075*j;
    oval(f,j%2?0x786ad8:0x4662ae,0,r,-.069*j,.205,r,.114);
    oval(f,milk,0,r*.777,.081-.069*j,.107,r*.698,.063);
    star(f,gold,0,r*1.581,.099-.069*j,.087)
   }
  }
  eye(h,s,.407,-.061,.755,.231,0x3dbc8d,.186);
  oval(h,0xff8f83,s*.592,-.266,.67,.118,.062,.049,0,0,s*.464);
  for(let j=0;j<3;j++)oval(h,milk,s*(.561+.092*j),.37-.083*j,.598-.071*j,.043,.061,.041,-s*.388)
 });
 oval(h,0x452036,0,-.279,.903,.112,.076,.053);
 smile(h,-.444,.912,.504,0);
 gem(h,v===1?hue:milk,0,.416,.738,.115,.184,.063);
 tor(b,0x17675c,0,.976,0,.523,.097,1.556);
 if(v===0)flower(b,0,.873,.684,1.16,berry);
 else {oval(b,gold,0,.867,.712,.137);oval(b,dark,0,.823,.832,.028)}
 if(v===2){
  let moon=obj(h,0,1.115,.083,-.28,.09,.271);moon.scale.setScalar(.616+.162*l);
  sweep(moon,gold,[[-.117,.338,.022,.002],[-.33,.103,0,.067],[-.297,-.177,0,.109],[-.041,-.309,0,.083],[.247,-.218,0,.036],[.345,-.052,0,.001]]);
  star(moon,milk,.047,.047,.059,.169)
 }
}

function king(p,id){
 let k=id-19,small=k>=4,frost=0xa4f5ff,shade=0x28264f,c=[0xffad1e,0x42bce8,0xf14632,0x532876,0xe6a318,0x78bef7,0xe57436,0x59428b][k];
 oval(p,c,0,.97,0,.97,.953,.824);
 each(s=>{
 oval(p,k===1?frost:coal,.458*s,.212,.173,.32,.229,.393);
 eye(p,s,.379,1.003,.742,.247,[gold,teal,0xffad17,0xff4499][k]||gold,.42);
 switch(k){
 case 0:case 4:
 oval(p,coal,.663*s,1.66,0,.294,.322,.217);
 oval(p,0xea6b27,.67*s,1.68,.116,.177,.166,.157);
 for(let i=0;i<2;i++)oval(p,i?frost:bone,(1.045-.048*i)*s,1.399-.628*i,-.414,.334,.764-i*.247,.131,-s*(i?1.821:.681));
 oval(p,coal,.846*s,.606,.398,.329,.328,.32);cone(p,gold,1.084*s,.609,.439,.168,.636,-s*1.164,.406);
 sweep(p,coal,[[.372*s,1.593,.081,.072],[.42*s,2.067,.126,.057],[.647*s,2.213,.214,.053]]);
 oval(p,gold,.647*s,2.213,.214,.112);
 break;
 case 1:case 5:
 for(let i=0;i<(small?2:4);i++)gem(p,i%2?0x2999fd:frost,s*(.439+i*.193),1.798-.257*i,-.167,.327,.819-.041*i,.319,-s*(.28+.372*i));
 sweep(p,bone,[[s*.412,.733,.639,.129],[s*.595,.471,.809,.138],[s*.833,.432,.887,.122],[s*1.091,.891,.919,.007]]);
 oval(p,frost,.841*s,.389,.287,.267,.301,.323);
 break;
 case 2:case 6:
 for(let j=0;j<3;j++)sweep(p,j%2?c:0xc83230,[[s*.494,.574,.328-j*.19,.144],[s*(.956+j*.137),.449+j*.064,.334-j*.245,.124],[s*(1.127+j*.234),.054,.31-j*.212,.034]]);
 let u=obj(p,1.15*s,1.021,.257,-.289,0,-s*.321);u.scale.x=s;
 oval(u,c,0,-.014,0,.412,.378,.349);
 sweep(u,c,[[.122,.081,0,.238],[.198,.395,0,.176],[.041,.681,0,.012]]);
 sweep(u,c,[[-.142,.067,.013,.177],[-.179,.275,.016,.142],[-.109,.469,.012,.008]]);
 if(!small)sweep(p,gold,[[0,1.506,.542,.128],[s*.491,1.696,.625,.14],[s*1.021,2.205,.479,.002]]);
 break;
 case 3:case 7:
 wing(p,s,0xd541ae,shade,small?.893:1.231);
 horn(obj(p,0,1.028,0),s,small?.674:1.179,gold);
 for(let i=0;i<(small?1:3);i++)sweep(p,i%2?0xba53ef:c,[[s*.517,.546,.114,.157],[s*(.915+i*.204),.36+.171*i,.257,.116],[s*(1.233+i*.229),.517+.293*i,.532,.048],[s*(1.226+i*.259),.812+.262*i,.546,.001]]);
 break
 }
 });
 smile(p,.68,.82,.928);
 if(k===0||k===4){
 tor(p,coal,0,.46,0,.754,.121,1.52);
 if(!small){tor(p,gold,0,1.866,0,.348,.086,1.54);for(let i=0;i<6;i++)cone(p,gold,.301*Math.sin(i*1.047),2.07,.301*Math.cos(i*1.047),.166,.522)}
 gem(p,0xff4a65,0,1.71,.544,.157,.258,.157)
 }
 if(k===1||k===5)gem(p,frost,0,1.661,.59,.256,.564,.173);
 if(k===2||k===6){oval(p,shade,0,1.572,-.151,1.015,.572,.898);tor(p,gold,0,1.472,-.057,.918,.062,1.611);gem(p,c,0,1.665,.758,.179,.305,.148)}
 if(k===3||k===7){gem(p,0xff408f,0,1.689,.563,.216,.419,.162);if(!small){tor(p,0xda4fac,0,1.153,-.882,1.579,.104);tor(p,gold,0,1.153,-.882,1.721,.033);star(p,gold,0,2.684,-.692,.26)}}
 return p
}

// Menus need only a still. Cache a depth-tested projection of these same
// meshes per outfit. Works offline without a second WebGL context. In 2D
// battle, cache only the ornaments and composite them over the original art.
const portraitWidth=5.34,portraitTop=3.74;
let portrait,layer;
function bake(g,key,gearOnly){
 const canvas=document.createElement('canvas'),width=canvas.width=gearOnly?216:360,height=canvas.height=width*5/6;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);
 const back=gearOnly?document.createElement('canvas'):null;
 if(back){back.width=width;back.height=height}
 const straps=back&&ctx.createImageData(width,height);
 // In sprite mode each pivot has its own depth map and cached image.
 // Moving an axe must not leave a cut-out in the creature's saddle.
 const plane=()=>new Float32Array(width*height).fill(-Infinity);
 const baseDepth=plane(),s=width/portraitWidth;
 const arms=gearOnly?(g.weapons||[]).map(()=>({image:ctx.createImageData(width,height),depth:plane()})):[];
 const id=beastId(g.who),model=gearOnly?new T.Group():build(id,g.route,g.phase,g.org,false,g);
 if(gearOnly){high=false;equip(model,id,g.org,g)}
 model.rotation.x=.248;model.updateMatrixWorld(true);
 const normal=new T.Matrix3(),v=new T.Vector3(),light=new T.Vector3(-.5,.76,.44).normalize();
 let verts=new Float32Array(0);
 model.traverse(o=>{
  if(!o.isMesh)return;
  const arm=arms[o.userData.armSlot],depth=arm?arm.depth:baseDepth;
  const pixels=arm?arm.image.data:straps&&o.name==='harness'?straps.data:image.data;
  const geo=o.geometry,c=o.material.color,idx=geo.index?.array,{position,normal:ns}=geo.attributes;
  normal.getNormalMatrix(o.matrixWorld);
  const count=position.count;
  if(verts.length<count*6)verts=new Float32Array(count*6);
  for(let i=0;i<count;i++){
   let k=i*6;
   v.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
   verts[k]=width/2+v.x*s;verts[k+1]=(portraitTop-v.y)*s;verts[k+2]=v.z;
   v.fromBufferAttribute(ns,i).applyMatrix3(normal).normalize();
   let d=v.dot(light),lum=.358+.793*Math.min(1,Math.max(0,(d+.424)/1.293));
   let gleam=.01+.29*Math.pow(Math.max(0,v.z*.79+v.y*.52-v.x*.322),32);
   verts[k+3]=255*Math.sqrt(c.r*lum+gleam);
   verts[k+4]=255*Math.sqrt(c.g*lum*.938+gleam);
   verts[k+5]=255*Math.sqrt(c.b*(lum*.87+.089)+gleam);
  }
  for(let j=0,n=idx?idx.length:count;j<n;j+=3){
   const a=(idx?idx[j]:j)*6,b=(idx?idx[j+1]:j+1)*6,c=(idx?idx[j+2]:j+2)*6;
   const ax=verts[a],ay=verts[a+1],bx=verts[b],by=verts[b+1],cx=verts[c],cy=verts[c+1];
   const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
   if(Math.abs(det)<.001)continue;
   const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)));
   const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let u=((x-ax)*(cy-ay)-(cx-ax)*(y-ay))/det;if(u<0)continue;
    let v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/det,w=1-u-v;if(v<0||w<0)continue;
    let pt=y*width+x,z=w*verts[a+2]+u*verts[b+2]+v*verts[c+2];
    if(z<=depth[pt])continue;
    depth[pt]=z;
    for(let i=0;i<3;i++)pixels[pt*4+i]=w*verts[a+3+i]+u*verts[b+3+i]+v*verts[c+3+i];
    pixels[pt*4+3]=255
   }
  }
 });
 ctx.putImageData(image,0,0);
 if(back)back.getContext('2d').putImageData(straps,0,0);
 const joints=arms.map(a=>{
  const part=document.createElement('canvas');part.width=width;part.height=height;
  part.getContext('2d').putImageData(a.image,0,0);
  return part
 });
 return {canvas,key,back,joints}
}
function preview(canvas,g){
 if(!canvas)return;
 let key=signature(g);
 if(portrait?.key!==key)portrait=bake(g,key,false);
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(portrait.canvas,0,0,canvas.width,canvas.height)
}
function attachments(ctx,g,r,back,quality,bob,j,flinch,lunge){
 const key=signature(g);
 if(layer?.key!==key)layer=bake(g,key,true);
 let s=.789*r,w=portraitWidth*s;
 const top=-portraitTop*s-r*.1;
 ctx.drawImage(back?layer.back:layer.canvas,-w/2,top,w,w*5/6);
 if(!back)layer.joints.forEach((canvas,i)=>{
  const low=i===2,x=(low?2.018:i?1.84:-1.84)*s;
  const y=((low?1.04:.94)*Math.sin(.248)-(low?.74:2.68)*Math.cos(.248))*s-r*.1;
  ctx.save();ctx.translate(x,y);
  if(typeof WeaponFX!=='undefined')WeaponFX.sprite(ctx,g,i,quality,x,y,s,bob,j,flinch,lunge);
  ctx.drawImage(canvas,-w/2-x,top-y,w,w*5/6);ctx.restore()
 })
}
// Place only the supports behind the original sprite, never across its face.
function harness(ctx,g,r){attachments(ctx,g,r,true)}
function overlay(ctx,g,r,bob,j,flinch=0,lunge=0,quality=1){
 ctx.save();ctx.translate(g.p.x+lunge*6,g.p.y-bob);
 ctx.rotate(j*.044+flinch*.12+lunge*.12);
 ctx.scale(g.p.dx<-.1?-1:1,1-flinch*.09);
 attachments(ctx,g,r,false,quality,bob,j,flinch,lunge);
 ctx.restore()
}

return {build,mount,signature,preview,harness,overlay}
})();
if(typeof module!=='undefined')module.exports=Models;
