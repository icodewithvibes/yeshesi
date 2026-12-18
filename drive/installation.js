import {rearDeck} from './aero.js'
import * as T from './three.js'
import {fitted} from './fitment.js'
import {pickup} from './pickup.js'
import {profile} from './garage.js'
import {componentFinish} from './machining.js'
import {cradle,component} from './components.js'
import {specs,clamp} from './sim.js'
const V=T.Vector3
const fade=x=>{x=clamp(x);return x*x*(3-2*x)}

// All anchors are chassis coordinates in metres. A small inspection
// volume opens only in the main workshop view, never in the road shader.
export function mount(i,key){
 const d=fitted[i],truck=i===15
 const [L,axle,W,belt]=profile[i]
 const front=d?.front??(truck?pickup.front:-axle),rear=d?.rear??(truck?pickup.rear:axle)
 const radius=d?.radius[0]??(truck?pickup.radius:.35),tire=d?.tire[0]??(truck?.29:.25)
 const track=d?.track[0]??(truck?pickup.track:W-.135)
 const ev=!!specs[i].ev,mid=[1,4,8,10,13,16,17,18].includes(i)
 const engineZ=mid?rear+(i===10?.202:-.311):front-.078
 const bay=engineZ>0?1:-1
 const height=z=>{
  if(!d)return truck?1.027:belt*.886
  const pt=d.outline.reduce((a,b)=>Math.abs(a[9]*.001-z)<Math.abs(b[9]*.001-z)?a:b)
  return pt[8]*.001
 }
 let z=engineZ,x=0,y=height(z)-.261,ext=[.498,.834,.426],from=[.621,1.22,bay*1.102],rise=[0,.43,0]
 if(['brake','susp','tire'].includes(key)){
  x=track;y=radius;z=front
  ext=[.409,radius+.018,radius+.021]
  if(key==='susp')ext[1]=Math.max(radius+.026,.506)
  from=key==='brake'?[1.16,.269,.313]:key==='susp'?[1.39,.59,-.261]:[1.494,.374,-.527]
  rise=[.451,.031,0]
 }else if(key==='boost'||key==='light'){
  z=mid?front-.284:rear+.39
  y=height(z)-(key==='boost'?.21:.163)
  ext=[.516,.91,.37]
  from=[.51,1.28,Math.sign(z)*.913]
 }else if(key==='turbo'||key==='cool'){
  z=key==='cool'?-L+.315:engineZ
  y=height(z)-.218
  from=[.503,1.123,key==='cool'?-.942:.856]
  if(key==='cool')ext=[.51,.904,.281]
 }else if(key==='gear'||key==='diff'||key==='clutch'){
  z=key==='diff'?rear:engineZ-.36*bay
  y=height(z)-.291
  from=[.961,1.183,bay*.561]
 }else if(key==='aero'){
  ;[z,y]=rearDeck(i,L,belt);ext=[.8,.49,.25]
  from=[.59,.85,1.716];rise=[0,.387,.113]
 }
 return {id:i,key,ev,radius,tire,anchor:new V(x,y,z),extent:new V(...ext),from:new V(...from),rise:new V(...rise)}
}
export class Installation{
 constructor(road){
  this.road=road;this.group=new T.Group()
  road.scene.add(this.group);this.group.visible=false
  this.pos=new V();this.at=new V()
  this.mix=0;this.time=0;this.orbit=0;this.pitch=0;this.dolly=1.22
  this.stages=new Map()
  road.U.inspection={value:new T.Vector4(0,0,0,0)}
  road.U.bounds={value:new V()}
 }
 primer(){
  // One triangle with the real workshop vertex layout. This warms both
  // the shader and the pressure / engraving atlases at the loading screen.
  this.mat??=componentFinish(this.road.U)
  const g=new T.PlaneGeometry(.1,.1)
  for(const k of ['finish','moving'])g.setAttribute(k,new T.BufferAttribute(new Float32Array(16),4))
  const mesh=new T.Mesh(g,this.mat)
  mesh.position.z=-2;mesh.frustumCulled=false
  return mesh
 }
 release(){
  clearTimeout(this.stageTimer)
  this.base?.geometry.dispose()
  for(const mesh of this.stages.values())mesh?.geometry.dispose()
  this.stages.clear()
  this.group.clear()
  this.base=this.old=this.part=null
 }
 show(key,choice,current,removed){
  const {cfg,U}=this.road
  const m=mount(cfg.car,key)
  const move=this.mount?.key!==key||this.mount.id!==cfg.car||this.paint!==cfg.caliper
  clearTimeout(this.stageTimer)
  if(move)this.release()
  else this.group.clear()
  this.paint=cfg.caliper
  if(!this.mat)this.mat=componentFinish(U)
  this.mount=m;this.active=true;this.time=0
  if(move){this.orbit=0;this.pitch=0;this.dolly=1.22}
  this.paid=removed!=null
  this.releasePlayed=this.latchPlayed=false
  this.preview=!this.paid&&choice!==current
  this.changed=move
  this.base??=cradle(key,m.extent.toArray(),cfg.caliper,m.radius,m.ev).mesh(this.mat)
  // Retain just the inspected family, its cradle, and the previous
  // stage. A purchased part reuses the indexed buffers from its preview.
  const build=(n,role=1)=>{
   const id=role===1?n:-1-n
   if(!this.stages.has(id)){
    const item=component(cfg.car,key,n,m.ev,cfg.caliper,m.radius,m.tire).mesh(this.mat,role)
    this.stages.set(id,item)
   }
   return this.stages.get(id)
  }
  for(const [id,item] of this.stages)if(id<0&&id!==-1-(removed??current)){
   item?.geometry.dispose();this.stages.delete(id)
  }
  this.old=this.paid?build(removed,-1):null
  this.part=build(choice)
  if(this.preview&&!this.stages.has(-1-current)){
   this.stageTimer=setTimeout(()=>{if(this.active)build(current,-1)},350)
  }
  for(const o of [this.base,this.part,this.old])if(o)this.group.add(o)
 }
 clear(immediate=false){
  this.active=false
  if(immediate){this.mix=0;this.mount=null;this.release();this.orbit=this.pitch=0;this.dolly=1.22}
 }
 camera(camera,x,dt){
  if(!this.mount)return
  const m=this.mount,reduced=this.road.motion.matches
  const factor=1-Math.exp(-dt*8.75)
  this.time+=dt
  const begin=this.mix<.001
  this.mix=reduced?+this.active:this.mix+(+this.active-this.mix)*factor
  if(this.mix<.002&&!this.active){this.clear(true);return}
  const blend=reduced?1:begin?1:factor
  const arm=m.from.clone().applyAxisAngle(new V(0,1,0),this.orbit).multiplyScalar(this.dolly)
  arm.y+=this.pitch
  const point=m.anchor.clone()
  point.x+=x
  point.y+=m.key==='susp'?.134:m.key==='brake'||m.key==='tire'?0:.096
  if(this.preview)point.addScaledVector(m.rise,.15)
  const eye=m.anchor.clone().add(arm);eye.x+=x
  if(!reduced)eye.x+=.068*Math.sin(this.time*1.123)
  this.pos.lerp(eye,blend);this.at.lerp(point,blend)
  const f=this.mix
  const q=camera.quaternion.clone()
  camera.position.lerp(this.pos,f)
  camera.lookAt(this.at)
  camera.quaternion.copy(q.slerp(camera.quaternion,f))
  this.group.position.copy(m.anchor);this.group.position.x+=x
 }
 beforeDraw(){
  if(!this.mount)return
  const {U}=this.road,m=this.mount
  const t=this.road.motion.matches?4:this.time
  this.mat.uniforms.torque.value=this.active&&!this.road.motion.matches?(this.paid?fade((t-.87)/.77):fade((t-.18)/.78)):1
  const delay=this.old?.49:this.paid?.19:this.changed?.166:0
  const seating=delay+.364
  const test=clamp((t-seating-.173)/1.71)
  this.mat.uniforms.action.value.set(1-fade((t-seating)/.238),fade((t-.012)/.141),
   this.road.motion.matches?0:(1-Math.pow(1-test,2))*8.8)
  const open=this.mix*fade((t-(this.changed?.098:0))/.24)
  if(open<.06)return
  this.group.visible=true
  if(m.key!=='aero'){
   U.inspection.value.set(m.anchor.x,m.anchor.y,m.anchor.z,open)
   U.bounds.value.copy(m.extent)
   if(m.key==='tire'||m.key==='susp'||m.key==='brake')U.bounds.value.x*=-1
  }
  if(this.part&&this.paid&&this.active&&!this.latchPlayed&&t>=seating+.107){
   this.latchPlayed=true;this.sound?.('latch')
  }
  if(this.old){
   if(this.active&&!this.road.motion.matches&&!this.releasePlayed&&t>=.07){
    this.releasePlayed=true;this.sound?.('release')
   }
   const f=fade((t-.07)/.515)
   this.old.visible=f<.995
   this.old.position.copy(m.rise).multiplyScalar(f)
   this.old.position.z+=f*f*.54
   this.old.rotation.y=.28*f
   this.old.scale.setScalar(1-.98*fade((f-.67)/.33))
  }
  if(this.part){
   const slide=1-fade((t-delay)/.538)
   const reveal=fade((t-delay)/.172)
   this.part.visible=reveal>.015
   const hover=this.preview?.061:0
   this.part.position.copy(m.rise).multiplyScalar(slide*(m.key==='aero'?.77:.86)+hover)
   this.part.rotation.y=-.137*slide
   this.part.scale.setScalar(.71+.29*reveal)
  }
 }
 afterDraw(){this.group.visible=false;this.road.U.inspection.value.w=0}
}
