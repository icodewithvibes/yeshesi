import * as T from './three.js'
import {trackLight,project} from './circuit-light.js'
import {Batch} from './mesh.js'
import {gt} from './formula.js'

const tau=Math.PI*2
const weave=0x20242b,black=0x101218,inner=0x08090c,edge=0x373b42,silver=0xb8c1c4,white=0xf5f4f0
const ink=1,carbon=2,alloy=3,rubber=4,glass=5,lamp=6,letter=7,driver=8
const signPow=(x,n)=>Math.sign(x)*Math.pow(Math.abs(x),n)
const solids=new Map(),labels=new Map()
class Tool extends Batch{
 // Interpolated normal strips, retained as a single indexed body.
 skin(nx,ny,pt,color,kind=ink){
  const base=this.p.length/3
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const pos=pt(i/nx,j/ny,i,j)
   this.p.push(...pos)
   this.c.push((color>>16)/255,((color>>8)&255)/255,(color&255)/255,kind)
   this.uv.push(i/nx,j/ny)
   if(i&&j){
    const end=base+j*(nx+1)+i,a=end-nx-2
    this.idx.push(a,a+1,end,a,end,end-1)
   }
  }
 }
 hull(rows,color,kind=ink,exp=.72,sub=16){
  this.skin(sub,rows.length-1,(u,v,i,j)=>{
   const [z,w,b,t,x=0,tilt=0]=rows[j]
   const y=signPow(Math.cos(tau*u),exp)
   return [x+w*signPow(Math.sin(tau*u),exp)*(1+tilt*y),b+(t-b)*(.5+y*.5),z]
  },color,kind)
 }
 dome(x,y,z,w,h,d,col,k=ink,n=18){
  this.skin(n,n>>1,(u,v)=>[x+w*Math.cos(u*tau)*Math.sin(v*Math.PI),y+h*Math.cos(v*Math.PI),z+d*Math.sin(u*tau)*Math.sin(v*Math.PI)],col,k)
 }
 plate(a,b,c,d,row=0){
  const start=this.uv.length
  this.quad(a,b,c,d,white,letter+row*.125)
  // Each row is a separate quarter of the marking texture.
  this.uv.splice(start,8,0,(3-row)*.25,1,(3-row)*.25,1,(4-row)*.25,0,(4-row)*.25)
 }
 ring(x,y,z,radius,sides,color,kind,n=20,axis='x'){
  this.skin(n,sides.length-1,(u,v,i,j)=>{
   const [d,dr]=sides[j],a=u*tau
   return axis==='x'?[x+d,y+Math.cos(a)*(radius+dr),z+Math.sin(a)*(radius+dr)]:[x+Math.cos(a)*(radius+dr),y+Math.sin(a)*(radius+dr),z+d]
  },color,kind)
 }
}
function axle(b,s,front,d,fine){
 const z=front?-1.7:1.7,y=.354,r=.354,t=front?.149:.178
 const x=(.947-t)*s,n=fine?44:18
 const k=20
 const wheel=(radius,profile,tone,surface=alloy)=>b.ring(x,y,z,radius,profile.map(([u,v])=>[u*s,v]),tone,k+surface,n)
 // Round shoulders, raised bead, sidewall, spoke covers and centre locks.
 wheel(r,fine?[[-t+.013,-.127],[-t,-.094],[-t,-.035],[-t+.006,-.014],[-t+.026,-.002],
  [-t+.064,0],[t-.064,0],[t-.026,-.002],[t-.006,-.014],[t,-.038],[t,-.089],[t-.011,-.126]]:
  [[-t,-.123],[-t,-.026],[-t+.034,0],[t-.034,0],[t,-.026],[t,-.123]],0x27292e,rubber)
 wheel(.311,[[t+.001,-.006],[t+.001,.006]],d.accent,ink)
 wheel(.236,[[-t,0],[-t,.01],[t-.008,.009],[t-.005,-.002],[t-.019,-.009],[t-.034,-.009]],0x73777a)
 wheel(.227,[[-t,-.226],[-t,0],[t-.038,0],[t-.033,-.02],[t-.034,-.225]],black,carbon)
 wheel(.178,[[t-.031,0],[t-.016,-.115],[t-.022,-.177]],0x353a42)
 wheel(.055,[[t-.026,0],[t-.003,0],[t-.002,-.054]],0x8e969a)
 if(fine){
  wheel(.033,[[t-.002,0],[t,.002],[t,-.032]],s<0?0xc42128:0x1350b0)
  wheel(.264,[[t-.0004,-.002],[t-.0004,.001]],0x71767d)
  for(let j=0;j<16;j++){
   const p=(a,r,u)=>[x+s*(t-u),y+r*Math.cos((j+a)*tau/16),z+r*Math.sin((j+a)*tau/16)]
   b.quad(p(.01,.076,.013),p(.43,.077,.014),p(.57,.213,.024),p(.39,.21,.021),0x59606b,alloy+k)
   b.quad(p(.1,.206,.031),p(.47,.206,.032),p(.59,.214,.026),p(.47,.217,.024),0x888c97,alloy+k)
   if(j%4<2)b.quad(p(.11,.274,-.001),p(.74,.274,-.001),p(.79,.293,-.001),p(.21,.293,-.001),d.accent,k+ink)
  }
 }
 // Unequal length double wishbones and diagonal pushrods.
 const u=s*(Math.abs(x)-t+.023)
 for(const j of [-1,1]){
  for(const y2 of [.24,.466]){
   const a=[s*(front?.069:.089),front?(j===-1?(y2>.3?.298:.253):(y2>.3?.419:.245)):y2-.028,z+j*(front?.412:.27)]
   const end=[u,y2,z+j*.064]
   b.bar(a,end,.019,black,carbon,5)
   if(fine)b.bar([a[0],a[1]+.008,a[2]+.034],[u,y2+.009,end[2]+.028],.012,edge,carbon)
  }
 }
 b.bar([.075*s,front?.314:.479,z-.24],[u,.199,z+.061],.024,weave,carbon)
 b.bar([.085*s,.319,z],[u,.363,z],.021,edge,carbon)
 if(!front)b.bar([.077*s,y,z],[u,y,z],.026,0x696c71,alloy,7)
}
function wings(b,d,type,fine){
 const tone=d.paint,tip=type===3?d.accent:d.trim
 for(const side of [-1,1]){
  // Each front element carries a progressive twist out to the wing tip.
  for(let i=0;i<3;i++){
   const p=(u,v)=>[side*(.035+u*.858),.089+.036*i+v*(.04+i*.005)+.051*u**4+.021*Math.sin(Math.PI*u),
    -2.731+.159*i+.19*v+.116*u*u+.033*Math.sin(Math.PI*u)]
   b.skin(10,3,p,i===1?tip:i===2?tone:weave,i===0?carbon:ink)
   b.skin(10,1,(u,v)=>{const pt=p(u,1);pt[1]-=.011*v;return pt},i===1?tone:black,carbon)
  }
  for(let j=0;j<2;j++){
   const pt=u=>[side*(.035+u*.858),.127+.036*j+.051*u**4+.021*Math.sin(Math.PI*u),-2.731+.159*j+.179+.116*u*u+.033*Math.sin(Math.PI*u)]
   b.skin(10,1,(u,v)=>{let p=pt(u);p[1]+=.014*v;return p},black,carbon)
  }
  const plate=(z,y,x=.899)=>[side*x,y,z]
  b.quad(plate(-2.63,.082),plate(-2.118,.065),plate(-2.128,.291),plate(-2.605,.235),d.wing,ink)
  b.quad(plate(-2.445,.033,.903),plate(-2.006,.056,.903),plate(-2.113,.157,.903),plate(-2.272,.124,.903),weave,carbon)
  b.bar(plate(-2.602,.093,.904),plate(-2.13,.145,.904),.0076,d.accent,ink)
  b.bar([side*.081,.117,-2.417],[side*.068,.218,-2.49],.019,black,carbon)
  // Rear pillars, diffuser strakes, rollover and rain lamps.
  b.bar([side*.091,.361,1.884],[side*.132,.698,2.13],.026,black,carbon,6)
  b.quad(plate(1.996,.56,.547),plate(2.375,.587,.547),plate(2.38,.957,.547),plate(2.07,.928,.547),d.wing,ink)
  b.bar(plate(2.369,.612,.548),plate(2.369,.845,.548),.012,0x9a1214,lamp,5)
  b.bar(plate(2.361,.911,.547),plate(2.067,.892,.547),.012,d.accent,ink)
  for(const v of [.11,.27,.42,.53]){
   b.quad(plate(1.36,.066,v),plate(2.12,.038,v),plate(2.12,.185,v),plate(1.87,.152,v),weave,carbon)
  }
  if(fine)b.bar(plate(2.053,.104,.527),plate(2.148,.573,.544),.014,edge,carbon)
 }
 for(let i=0;i<3;i++){
  b.skin(16,4,(u,v)=>[(u-.5)*1.096,.605+.099*i+.097*v-.033*Math.sin(v*2.79)+.048*(2*u-1)**2,1.958+i*.097+v*.146-.041*Math.cos(u*6.283)],
   i===2?d.wing:i===1?d.trim:black,i===0?carbon:ink)
 }
 b.quad([-.548,.748,2.355],[.548,.748,2.355],[.548,.953,2.39],[-.548,.953,2.39],d.wing,ink)
 b.plate([-.52,.758,2.362],[.52,.758,2.362],[.52,.94,2.396],[-.52,.94,2.396],0)
 b.bar([-.545,.952,2.388],[.545,.952,2.388],.008,d.accent,ink)
 b.box(0,.248,2.088,.092,.164,.058,inner,carbon)
 for(let i=0;i<4;i++)b.face(0,.199+i*.033,2.119,.066,.023,0xc01219,lamp)
 b.ring(0,.465,1.952,.062,[[-.121,0],[.123,0],[.124,-.007]],0x887466,alloy,20,'z')
 b.ring(0,.465,1.952,.056,[[.12,0],[.115,-.056]],inner,0,18,'z')
}
function cockpit(b,d,type,fine){
 // Open cockpit well and gunnel. The driver and headrest sit below the hoop.
 b.hull([[-.7,.101,.416,.49],[-.54,.235,.38,.561],[-.1,.277,.35,.412],[.331,.239,.411,.51],[.511,.074,.525,.673]],inner,carbon)
 for(const s of [-1,1]){
  b.hull([[-.735,.092,.32,.538,s*.152],[-.521,.069,.38,.592,s*.234],[-.181,.049,.34,.601,s*.266],
   [.287,.057,.427,.653,s*.254],[.5,.089,.423,.704,s*.161]],d.paint)
  b.bar([s*.251,.648,.38],[s*.175,.816,.354],.033,weave,carbon,8)
  const arm=new T.CatmullRomCurve3([[0,.844,-.523],[.174,.857,-.479],[.292,.861,-.253],[.298,.843,.048],[.255,.798,.233],[.205,.68,.417]].map(([x,y,z])=>new T.Vector3(s*x,y,z)))
  const pts=arm.getPoints(fine?22:9)
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],c=pts[i]
   b.bar(a.toArray(),c.toArray(),.026,type===3?d.paint:d.trim,ink,7)
   if(fine)b.bar([a.x,a.y+.023,a.z],[c.x,c.y+.023,c.z],.005,d.paint,ink,5)
  }
  // Mirror pod and two-point mount.
  b.bar([s*.289,.544,-.438],[s*.526,.608,-.381],.012,black,carbon)
  b.bar([s*.546,.47,-.291],[s*.58,.603,-.374],.011,black,carbon)
  b.dome(s*.571,.635,-.39,.131,.049,.055,d.paint,ink,fine?14:8)
  b.face(s*.572,.636,-.328,.188,.059,0x384550,carbon)
  b.face(s*.572,.636,-.325,.175,.05,silver,glass)
 }
 b.bar([0,.561,-.591],[0,.844,-.523],.0195,black,9,8)
 b.dome(0,.719,.124,.151,.172,.187,d.helmet,driver,fine?24:10)
 b.dome(0,.729,.11,.155,.086,.191,d.paint,driver,16)
 b.dome(0,.752,.077,.152,.056,.166,0x0b1c32,driver+.25,16)
 b.dome(0,.83,.124,.128,.064,.144,d.accent,driver,14)
 b.dome(0,.865,.124,.085,.036,.119,d.helmet,driver,12)
 b.box(0,.577,-.227,.241,.133,.069,black,10,[.161,0,0])
 for(const s of [-1,1]){
  b.bar([s*.113,.518,-.23],[s*.124,.654,-.219],.021,black,10)
  b.dome(s*.128,.592,-.218,.039,.058,.053,d.paint,10,14)
  b.hull([[-.225,.026,.55,.631,s*.128],[-.157,.041,.528,.617,s*.14],[-.011,.056,.413,.514,s*.18],[.122,.06,.352,.523,s*.187]],d.paint,10,.87,10)
  b.bar([s*.13,.548,-.151],[s*.159,.49,-.064],.012,d.accent,10)
  for(let i=0;i<4;i++){
   b.dome(s*.102,.629-i*.021,-.182,.027,.011,.017,i===3?d.accent:weave,10,8)
   b.dome(s*.087,.621-i*.019,-.184,.007,.007,.009,[white,d.accent,0xe33125,0x3a7caa][i],10,8)
  }
  b.dome(s*.135,.63,-.182,.021,.031,.017,d.paint,10,9)
 }
 b.face(0,.59,-.187,.137,.077,0x183336)
}
function chassis(b,d,type,fine){
 const body=d.paint,col=d.trim,cut=[.051,.094,.076,.117][type]
 const left=type===3?d.accent:body
 const n=fine?24:12
 b.hull([[-2.694,.039,.149,.195],[-2.66,.078,.121,.242],[-2.435,.113,.156,.291],
  [-2.155,.119,.203,.339],[-1.729,.145,.244,.427],[-1.224,.216,.223,.486],
  [-.946,.26,.178,.535],[-.714,.283,.134,.556],[-.554,.278,.163,.529],[-.428,.2,.29,.411]],
  body,ink,.777,n)
 b.hull([[-1.34,.112,.114,.276],[-.962,.23,.057,.387],[-.54,.318,.059,.476],
   [-.126,.335,.05,.391],[.44,.304,.046,.681],[.728,.26,.073,.65],[1.712,.156,.118,.485],[2.077,.097,.18,.343]],
  body,ink,.63,n)
 if(type===3)b.hull([[-2.701,.041,.159,.194],[-2.664,.081,.12,.246],[-2.428,.113,.153,.297],[-2.243,.121,.193,.328]],left)
 b.plate([.109,.357,-2.096],[-.109,.357,-2.096],[-.109,.422,-1.784],[.109,.422,-1.784],1)
 b.plate([.153,.479,-1.361],[-.153,.479,-1.361],[-.153,.516,-1.119],[.153,.516,-1.119],3)
 // Floor tunnels and the upswept diffuser.
 b.hull([[-1.323,.234,.067,.085],[-1.119,.653,.055,.098],[-.85,.783,.046,.098],
  [.286,.782,.041,.086],[1.26,.758,.048,.078],[1.376,.52,.066,.092],[1.985,.549,.172,.223],[2.117,.546,.182,.207]],weave,carbon,.16,12)
 for(const s of [-1,1]){
  b.bar([s*.108,.279,-2.325],[s*.178,.451,-1.136],.009,d.accent,ink)
  b.bar([s*.774,.094,-.836],[s*.752,.074,1.246],.012,edge,carbon)
  b.bar([s*.763,.086,-.846],[s*.748,.069,1.231],.006,d.accent,ink)
  // Broad arched intakes and an undercut lower shoulder taper around the gearbox.
  const intake=-.483+cut
  b.hull([[intake-.107,.08,.272,.422,s*.412],[intake,.192,.198,.498,s*.485,.13],
   [-.11,.238,.154,.534,s*.46,.212],[.226,.241,.149,.554,s*.438,.235],
   [.49,.208,.14,.518,s*.418,.172],[.89,.159,.134,.418,s*(.41-cut*.63),.116],
   [1.216,.103,.138,.325,s*.27],[1.54,.071,.149,.283,s*.169],[1.681,.008,.163,.231,s*.142]],type===2?col:body,ink,.64,n)
  b.hull([[intake-.091,.167,.303,.493,s*.488,.119],[intake-.013,.204,.276,.51,s*.487,.117],
   [intake+.127,.193,.268,.466,s*.486]],black,carbon,.592,n)
  b.dome(s*.48,.396,intake-.116,.163,.082,.019,inner,0,16)
  b.hull([[intake-.126,.165,.465,.476,s*.495],[intake-.093,.194,.453,.514,s*.493],
   [intake+.18,.197,.461,.529,s*.479]],d.paint,ink,.512,12)
  const sash=(z,y,x)=>[s*x,y,z]
  b.quad(sash(intake-.02,.238,.675),sash(.275,.24,.682),sash(.277,.267,.689),sash(intake-.018,.266,.692),type===1?d.trim:d.accent,ink)
  b.quad(sash(.272,.24,.682),sash(.946,.195,.523-cut*.55),sash(.946,.224,.527-cut*.55),sash(.275,.267,.689),type===1?d.trim:d.accent,ink)
  const map=(x,y,z)=>sash(z,y,x)
  if(fine){
   // Mirrored placement, readable letters on both flanks.
   const a=map(.726,.327,-.201),c=map(.681,.327,.491),f=map(.692,.465,.491),g=map(.738,.465,-.201)
   if(s===1)b.plate(c,a,g,f,2)
   else b.plate(a,c,f,g,2)
   for(let i=0;i<8;i++){
    const z=.224+i*.055
    b.bar(sash(z,.551-i*.006,.428),sash(z+.041,.524-i*.007,.554-i*.008),.011,black,carbon,4)
   }
   for(let j=0;j<3;j++){
    const w=.465+j*.105
    b.quad(sash(-1.17,.096,w-.09),sash(-.656,.084,w),sash(-.663,.162,w),sash(-1.058,.148,w-.081),weave,carbon)
   }
  }
  b.bar([s*.289,.495,-.596],[s*.578,.53,-.303],.015,body,ink)
 }
 // Airbox lip, shark fin, engine fairing and onboard camera.
 b.hull([[.352,.16,.611,.728],[.419,.189,.534,.899],[.485,.158,.489,.961],
   [.607,.22,.391,.946],[.809,.227,.311,.866],[1.31,.164,.246,.632],[1.62,.135,.22,.536],
   [1.94,.106,.263,.509],[2.014,.062,.298,.391]],type===0||type===1?col:body,ink,.85,n)
 b.dome(0,.846,.433,.139,.115,.065,type===3?col:body,ink,16)
 b.dome(0,.845,.383,.107,.086,.022,inner,carbon,14)
 b.quad([0,.922,.544],[0,.498,1.832],[0,.651,1.784],[0,.951,.659],type===3?col:body,ink)
 b.bar([0,.95,.641],[0,.655,1.78],.009,d.accent,ink)
 b.box(0,.968,.529,.046,.073,.07,black,carbon)
 b.box(0,.997,.527,.232,.034,.068,type===2?0xe0f226:black,ink)
 b.face(0,.997,.562,.098,.021,0x3f4752,glass)
 if(fine)for(const s of [-1,1]){
  b.bar([s*.136,.88,.561],[s*.144,.72,1.054],.014,d.accent,ink)
  b.bar([s*.104,.646,.431],[s*.13,.612,1.17],.027,body,ink)
 }
}
export function frame(type,fine=true){
 const id=type*2+(+fine)
 if(solids.has(id))return solids.get(id)
 const spec=gt[type],b=new Tool()
 for(const s of [-1,1]){
  axle(b,s,true,spec,fine);axle(b,s,false,spec,fine)
 }
 wings(b,spec,type,fine)
 chassis(b,spec,type,fine)
 cockpit(b,spec,type,fine)
 const geom=b.mesh(null).geometry
 geom.computeBoundingSphere()
 solids.set(id,geom)
 return geom
}
function marking(type){
 if(labels.has(type))return labels.get(type)
 const d=gt[type]
 const c=document.createElement('canvas');c.width=c.height=1024
 const ctx=c.getContext('2d')
 ctx.fillStyle=white;ctx.textAlign='center';ctx.textBaseline='middle'
 const write=(row,text,size,spacing,color='#fff')=>{
  ctx.save();ctx.translate(512,128+row*256)
  ctx.transform(row===1?.34:1,0,-.157,1,0,0)
  ctx.font='900 '+size+'px Arial, sans-serif';ctx.letterSpacing=spacing+'px'
  ctx.fillStyle=color;ctx.lineJoin='round';ctx.lineWidth=6
  ctx.strokeStyle='rgba(10,15,26,.51)';ctx.strokeText(text,0,3,971);ctx.fillText(text,0,0,971)
  ctx.restore()
 }
 write(0,(type===3?'Red Hull':d.name.split(' ')[0]).toUpperCase(),161,14)
 write(1,d.number,243,13,type===2?'#1b1d21':'#fafafd')
 write(2,'YesHesi',202,-5,type===1?'#17191c':'#f9f9fb')
 write(3,d.badge,148,0,type===2?'#15151b':'#fff')
 const t=new T.CanvasTexture(c);t.anisotropy=4;labels.set(type,t);return t
}
export function machine(road,type,near=true){
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{shadowField:{value:road.parkShade.texture},rear:{value:road.skies[1]},sunSky:{value:road.skies[1]},mark:{value:marking(type)},wheel:{value:0},steer:{value:0},brake:{value:0},cockpit:{value:0},power:{value:0},clock:{value:0}},
 vertexShader:`attribute vec4 shade;
 uniform float wheel,steer,brake,cockpit;
 varying vec4 ink;varying vec3 N,W,L;varying vec2 tc;
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 void main(){
  ink=shade;tc=uv;vec3 p=position,n=normal;
  if(shade.a>=20.){
   ink.a-=20.;
   bool front=p.z<0.;
   vec3 axis=vec3(sign(p.x)*(front?.798:.769),.354,front?-1.7:1.7);
   p-=axis;p.yz=turn(-wheel)*p.yz;n.yz=turn(-wheel)*n.yz;
   if(front){p.xz=turn(steer)*p.xz;n.xz=turn(steer)*n.xz;}
   p+=axis;
  }
  if(shade.a==9.&&cockpit>.5)p.x*=.472;
  if(shade.a==10.){p.xy=turn(-steer*.37)*(p.xy-vec2(0.,.593))+vec2(0.,.593);n.xy=turn(-steer*.37)*n.xy;}
  L=p;N=mat3(modelMatrix)*n;
  vec4 w=modelMatrix*vec4(p,1.);W=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:`${trackLight}
 uniform sampler2D sunSky,mark,rear;
 uniform float brake,cockpit,clock,power;
 varying vec4 ink;varying vec3 N,W,L;varying vec2 tc;
 void main(){
  vec3 v=normalize(W-cameraPosition),n=normalize(N);
  float k=ink.a;
  if(dot(n,v)>0.)n=-n;
  if(k>=8.&&k<9.&&cockpit>.5)discard;
  vec3 albedo=ink.rgb;
  if(k==5.&&cockpit>.5&&L.z<0.){
   float x=step(0.,L.x)*.465+tc.x*.535;
   vec3 back=texture2D(rear,vec2(x,tc.y)).rgb;
   gl_FragColor=vec4(back*.89+vec3(.043,.051,.06),1.);return;
  }
  if(k>=7.&&k<7.75){vec4 decal=texture2D(mark,tc);if(decal.a<.43)discard;albedo=decal.rgb;}
  vec3 r=reflect(v,n);
  vec3 sun=normalize(sunDirection);
  float cover=shelter(W);
  float l=max(0.,dot(n,sun));
  vec3 light=vec3(.247,.28,.316)+.19*max(n.y,0.)+vec3(.822,.781,.712)*l;
  float grazing=pow(clamp(1.+dot(v,n),0.,1.),3.);
  vec3 sky=texture2D(sunSky,vec2(r.x*.4+.5,.2+.52*r.y+.16*r.z)).rgb;
  vec3 env=mix(vec3(.194,.208,.224),sky,smoothstep(-.15,.26,r.y));
  light+=.34*max(0.,dot(n,normalize(vec3(.8,.49,-.51))));
  float shine=.164+.52*grazing;
  float gloss=.45;
  if(k==2.){
   vec2 p=(L.xy+L.zz*vec2(.64,1.4))*220.;
   float w=mod(floor(p.x)-floor(p.y),4.);
   albedo*=.846+.21*mix(.5,step(1.5,w),1.-smoothstep(.15,.75,length(fwidth(p))));
   shine*=.393;gloss=.098;
  }else if(k==3.){shine+=.33;gloss=.86;}
  else if(k==4.){
   float shoulder=abs(L.x);
   float scruff=fract(sin(dot(floor(L*1050.),vec3(3.,15.,32.)))*829.);
   albedo*=.74+.2*scruff+.2*smoothstep(.76,.99,shoulder);
   shine*=.269;gloss=.041;
  }else if(k==5.||k==8.25){shine=.73;gloss=.57;}
  else if(k==6.){gl_FragColor=vec4(1.,.023+.36*brake,.017+.251*brake,1.);return;}
  float sparkle=pow(max(0.,dot(r,sun)),95.);
  float penumbra=smoothstep(.04,.54,L.y);
  vec3 col=albedo*light+env*shine*.715+gloss*vec3(1.,.955,.89)*sparkle*(1.-cover);
  if(k>=7.&&k<7.75)col=albedo*(light*.4+.71);
  else col*=.63+.343*penumbra;
  if(k==8.25)col=mix(col,vec3(.06,.14,.27)+sky*.388,.7);
  col*=mix(vec3(1.056,1.035,1.),vec3(.53,.604,.711),cover);
  col=min(col,vec3(.859))+.139*(1.-exp(-max(col-.859,vec3(0.))*7.19));
  gl_FragColor=vec4(mix(col,vec3(.69,.77,.85),smoothstep(48.,421.,length(W-cameraPosition))),1.);
 }`})
 const m=new T.Mesh(frame(type,near),mat)
 // One transparent draw for contact and cast shade. The ground plane
 // follows the banking. Project the heights of the tires, fairing and
 // wings along the same sun vector as the grandstands.
 const shadow=new T.Mesh(new T.PlaneGeometry(6.6,9.6),new T.ShaderMaterial({
  uniforms:{shadowField:mat.uniforms.shadowField},transparent:true,depthWrite:false,
  vertexShader:project+`
   varying vec2 p,offset;varying vec3 W;
   void main(){
    vec3 normal=modelMatrix[2].xyz;
    vec2 light=vec2(dot(sunDirection,modelMatrix[0].xyz),dot(sunDirection,modelMatrix[1].xyz));
    offset=-light/max(.37,dot(normal,sunDirection));
    p=position.xy;
    W=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
   }`,
  fragmentShader:trackLight+`
   varying vec2 p,offset;varying vec3 W;
   float panel(vec2 v,vec2 size,float pen){
    vec2 r=abs(v)-size;
    return 1.-smoothstep(-pen,pen,max(r.x,r.y));
   }
   void main(){
    vec2 hub=abs(p)-vec2(.77,1.71);
    float tire=1.-smoothstep(.105,.46,length(hub*vec2(1.,.702)));
    float base=(1.-smoothstep(.36,.963,abs(p.x)))*(1.-smoothstep(1.66,2.72,abs(p.y)));
    float nose=panel(p-vec2(0.,2.38),vec2(.932,.28),.225);
    float contact=.797*max(max(.68*nose,tire),base);
    vec2 t=abs(p-offset*.331)-vec2(.77,1.71);
    float occlusion=panel(t,vec2(.48,.408),.083);
    occlusion=max(occlusion,panel(p-offset*.327+vec2(0.,.33),vec2(.894,1.302),.107));
    occlusion=max(occlusion,panel(p-offset*.65+vec2(0.,.238),vec2(.57,.867),.125));
    occlusion=max(occlusion,panel(p-offset*.13-vec2(0.,2.381),vec2(.933,.269),.071));
    occlusion=max(occlusion,panel(p-offset*.814+vec2(0.,2.196),vec2(.557,.223),.086));
    float shade=occlusion*.46*(1.-shelter(W));
    gl_FragColor=vec4(.028,.044,.078,max(contact,shade));
   }`
 }))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.021
 m.add(shadow)
 return m
}
