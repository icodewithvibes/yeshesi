import * as T from './three.js'
import {Batch} from './mesh.js'
import {bend} from './shaders.js'

// All nearby cars share one instanced draw for their road contact, spray,
// tail streaks and headlight pools. Never submit the full paint shader for a
// puddle. Lighting remains per vehicle, including friends' chosen lamp tints.
const capacity=64
const vertex=`
 attribute vec4 pose,fit,lamps,shade;
 attribute vec3 head;
 uniform float travel,inStudio,sun,wet;
 varying vec3 local,wp,albedo;
 varying vec2 tc;
 varying mediump vec2 viewer;
 varying vec4 vehicle,light;
 varying float type;
 void main(){
  bool own=lamps.w<0.;
  if((shade.w==65.&&(own||inStudio>.5))||(shade.w==57.&&sun<.01)||
    (shade.w==56.&&(wet<.55||abs(lamps.w)<.14||inStudio>.5))||(shade.w==22.&&inStudio>.5)){
   gl_Position=vec4(0.,0.,2.,1.);return;
  }
  vec2 eye=cameraPosition.xz-pose.xy;
  viewer=vec2(dot(eye,pose.zw),dot(eye,vec2(-pose.w,pose.z)));
  vec3 p=vec3(pose.x+pose.z*position.x-pose.w*position.z,position.y,
              pose.y+pose.w*position.x+pose.z*position.z);
  ${bend}
  local=position;wp=p;tc=uv;vehicle=shade.w==65.?vec4(head,0.):fit;light=lamps;
  albedo=shade.rgb;type=shade.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`
const fragment=`
 uniform sampler2D road,grainRoad;
 uniform float travel,wet,sun,night,mist,storm,backfire,rainTime,inStudio;
 uniform vec3 flameTone;
 varying vec3 local,wp,albedo;
 varying vec2 tc;
 varying mediump vec2 viewer;
 varying vec4 vehicle,light;
 varying float type;
 float sq(float a){return a*a;}
 void main(){
  int k=int(type+.5);
  float z=travel-wp.z;
  float inside=(1.-inStudio)*(1.-smoothstep(279.,297.,abs(mod(z,1728.)-864.)));
  float direct=sun*(1.-inside);
  float brake=vehicle.w,spray=abs(light.w);
  bool own=light.w<0.;
  vec3 col=albedo;
  float alpha;
  if(k==21){
   vec2 p=abs(tc-.5)*2.;
   float edge=max(max(p.x,p.y),length(p)*.766);
   alpha=(1.-smoothstep(.42,1.,edge))*.78;
  }else if(k==22){
   float rear=max(0.,viewer.y-vehicle.z),offset=local.z-vehicle.z;
   if(offset<-.03||rear<.02)discard;
   // The specular point lies between the lamp footprint and the eye.
   // Its distance and angle change with lamp height and camera position.
   float centre=vehicle.y/(max(.35,cameraPosition.y)+vehicle.y);
   float along=clamp(offset/max(.16,rear),.0,.91);
   float peak=rear*centre;
   float damp=wet*(1.-inside*.59);
   vec2 surface=vec2(wp.x,z);
   vec2 grain=texture2D(road,surface*vec2(.91,.67)).rg;
   float ripple=texture2D(grainRoad,surface*vec2(.57,.836)).r-.49;
   float breakUp=(grain.x-.39)*.243+ripple*.234;
   float beamX=local.x-along*viewer.x;
   float dx=abs(beamX+breakUp)-(1.-along)*vehicle.x;
   float wetFilm=smoothstep(.157,.606,grain.y+.4*ripple);
   float width=.072+.063*damp+.034*min(4.,offset)+.082*wetFilm;
   float reach=.68+2.74*damp+min(2.4,.15*rear);
   float metal=1./(1.+sq(dx/width)+sq((offset-peak)/reach));
   float halo=1./(1.+sq(dx/(width*2.71))+sq(offset/(1.13+2.46*damp)));
   // Ramp off the near and far edges of the patch. A red glint remains
   // on wet paint, while dry concrete only catches short diffuse spill.
   float envelope=(1.-smoothstep(.42,.94,along))*smoothstep(-.024,.19,offset);
   envelope*=1.-smoothstep(.63,1.,abs(tc.x-.5)*2.);
   envelope*=smoothstep(0.,.35,tc.y);
   float fleck=clamp(.19+.43*wetFilm+1.63*grain.x+.8*ripple,.091,1.48);
   float lobe=(.12+brake*.085)*halo+metal*damp*(.45+brake*.22);
   alpha=clamp(envelope*lobe*fleck*(1.-direct*.7)*(own?.79:1.13),.0,.87);
   col=vec3(1.,.097+.094*brake,.033);
   if(own)col+=flameTone*backfire*1.8;
  }else if(k==65){
   float ahead=-local.z-vehicle.z;
   if(ahead<.0||direct>.95)discard;
   float dx=local.x;
   float span=.292+.148*ahead;
   float left=(dx+vehicle.x+.019*ahead)/span;
   float right=(dx-vehicle.x-.035*ahead)/span;
   float pair=.72/(1.+left*left)+.82/(1.+right*right);
   float spill=.24/(1.+sq(dx/(1.33+ahead*.32)));
   float reach=(1.-smoothstep(.39,1.,ahead/(12.37+vehicle.y*6.79)))*smoothstep(.03,1.39,ahead);
   float rough=texture2D(road,vec2(wp.x*.62,z*.37)).r;
   float edge=1.-smoothstep(.57,1.,abs(tc.x-.5)*2.);
   float strength=(pair+spill)*reach*edge*(1.-.96*direct);
   alpha=strength*(.184+.022*wet+.059*inside)*(.51+1.29*rough);
   col=light.rgb;
  }else if(k==56){
   if(wet<.55||inside>.93||inStudio>.5||spray<.14)discard;
   float grain=texture2D(road,tc*vec2(.72,.19)+vec2(wp.x,rainTime*1.8)).r;
   alpha=max(0.,1.-abs(tc.x-.5)*2.)*pow(1.-tc.y,1.74)*(.08+.47*grain)*spray*wet*(1.-inside);
   col=mix(vec3(.62,.67,.74),vec3(.89,.33,.36),brake*.58);
  }else{
   if(direct<.02)discard;
   vec2 q=abs(tc-.5)*2.;
   alpha=.67*direct*(1.-smoothstep(.52,.995,q.x))*(1.-smoothstep(.64,.994,q.y));
  }
  if(alpha<.012)discard;
  float dist=length(wp-cameraPosition);
  vec3 fog=mix(vec3(.32,.39,.515)*night,vec3(.27,.205,.172),inside);
  fog=mix(fog,vec3(.68,.788,.896),direct);
  fog=mix(fog,vec3(.45,.535,.608),mist);
  float haze=1.-exp(-dist*(.0021+.0127*mist+.002*storm));
  gl_FragColor=vec4(mix(col,fog,haze),alpha);
 }
`
export class Footprints{
 constructor(uniforms){
  const b=new Batch()
  b.floor(.424,.038,.77,2.88,6.48,0x121517,57)
  b.floor(0,.048,0,2.7,5.82,0x040614,21)
  b.floor(0,.045,5.71,4.12,8.56,0xff2715,22)
  for(const side of [-1,1])for(let j=0;j<2;j++){
   const x=side*.845,z=2.64+j*.34
   b.quad([x-.24,.05,z],[x+.24,.05,z],[x+.66,.72,z+.85],[x-.66,.72,z+.85],0xbbc8d3,56)
  }
  b.floor(0,.026,-11.02,8.54,18.73,0xffffff,65)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(b.idx)
  for(const [key,data,n] of [['position',b.p,3],['shade',b.c,4],['uv',b.uv,2]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,n))
  for(const key of ['pose','fit','lamps']){
   const attr=this[key]=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
   attr.setUsage(T.DynamicDrawUsage);geometry.setAttribute(key,attr)
  }
  this.head=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  this.head.setUsage(T.DynamicDrawUsage);geometry.setAttribute('head',this.head)
  const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,forceSinglePass:true,depthWrite:false,side:T.DoubleSide})
  const mesh=this.mesh=new T.Mesh(geometry,mat)
  mesh.renderOrder=1002;mesh.frustumCulled=false
  this.reset()
 }
 reset(){this.mesh.visible=false;this.count=0}
 add(x,z,yaw,fit,profile,brake,led,spray,own){
  if(this.count>=capacity)return
  const i=this.count++
  this.pose.setXYZW(i,x,z,Math.cos(yaw),Math.sin(yaw))
  this.fit.setXYZW(i,fit?.tail[0]??.593,fit?.tail[1]??profile[4],fit?.lampZ[1]??profile[0],brake)
  this.head.setXYZ(i,fit?.head[0]??profile[2]*.65,fit?.head[1]??profile[4]*.89,fit?-fit.lampZ[0]:profile[0]-.09)
  this.lamps.setXYZW(i,(led>>16)/255,((led>>8)&255)/255,(led&255)/255,own?-Math.max(.001,spray):spray)
 }
 show(){
  if(!this.count)return
  this.mesh.visible=true;this.mesh.geometry.instanceCount=this.count
  this.pose.needsUpdate=this.fit.needsUpdate=this.lamps.needsUpdate=this.head.needsUpdate=true
 }
}
