import * as T from './three.js'
import {Batch} from './mesh.js'
import {bend} from './shaders.js'

// All nearby cars share one instanced draw for their road contact, spray,
// tail streaks and headlight pools. Never submit the full paint shader for a
// puddle. Lighting remains per vehicle, including friends' chosen lamp tints.
const capacity=64
const vertex=`
 attribute vec4 pose,fit,lamps,shade;
 uniform float travel,inStudio;
 varying vec3 local,wp,albedo;
 varying vec2 tc;
 varying vec4 vehicle,light;
 varying float type;
 void main(){
  vec3 p=vec3(pose.x+pose.z*position.x-pose.w*position.z,position.y,
              pose.y+pose.w*position.x+pose.z*position.z);
  ${bend}
  local=position;wp=p;tc=uv;vehicle=fit;light=lamps;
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
   if(inStudio>.5)discard;
   float jitter=texture2D(road,vec2(wp.x*.7,z*.79)).r;
   if(own)col+=flameTone*backfire*1.8;
   float offset=max(0.,local.z-vehicle.z);
   float pool=abs(local.x)-vehicle.x+(jitter-.47)*.074;
   float spread=.085+.052*offset+.065*wet;
   float streak=1./(1.+sq(pool/spread));
   float tailFade=1.-smoothstep(.03,1.,offset/(2.04+wet*(3.12+vehicle.y)));
   float wetLine=texture2D(road,vec2(local.x*1.44,z*.93)).g;
   float edgeFade=1.-smoothstep(.71,1.,abs(tc.x-.5)*2.);
   float glints=texture2D(grainRoad,vec2(wp.x*.63,z*.81)).r;
   float textureLight=clamp((.58*jitter+.95*wetLine+.59*glints-.63)*2.38,.136,1.24);
   alpha=streak*tailFade*edgeFade*(.12+wet*.772+brake*.29)*textureLight*smoothstep(.0,.28,offset+.083)*(1.-direct*.68);
  }else if(k==65){
   if(own||inStudio>.5||direct>.91)discard;
   float x=abs(tc.x-.5)*6.8;
   float field=1./(1.+sq((x-.63)/(.34+.84*tc.y)));
   alpha=(.17+.034*wet)*field*smoothstep(0.,.12,tc.y)*(1.-smoothstep(.12,1.,tc.y))*(1.-direct)*(1.-smoothstep(2.5,3.4,x));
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
  b.floor(0,.045,5.36,3.46,7.91,0xff2715,22)
  for(const side of [-1,1])for(let j=0;j<2;j++){
   const x=side*.845,z=2.64+j*.34
   b.quad([x-.24,.05,z],[x+.24,.05,z],[x+.66,.72,z+.85],[x-.66,.72,z+.85],0xbbc8d3,56)
  }
  b.floor(0,.026,-7.41,6.8,10.6,0xffffff,65)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(b.idx)
  for(const [key,data,n] of [['position',b.p,3],['shade',b.c,4],['uv',b.uv,2]])geometry.setAttribute(key,new T.Float32BufferAttribute(data,n))
  for(const key of ['pose','fit','lamps']){
   const attr=this[key]=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
   attr.setUsage(T.DynamicDrawUsage);geometry.setAttribute(key,attr)
  }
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
  this.fit.setXYZW(i,fit?.tail[0]??.593,fit?.tail[1]??profile[4],fit?.L??profile[0],brake)
  this.lamps.setXYZW(i,(led>>16)/255,((led>>8)&255)/255,(led&255)/255,own?-Math.max(.001,spray):spray)
 }
 show(){
  if(!this.count)return
  this.mesh.visible=true;this.mesh.geometry.instanceCount=this.count
  this.pose.needsUpdate=this.fit.needsUpdate=this.lamps.needsUpdate=true
 }
}
