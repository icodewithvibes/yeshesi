import * as T from './three.js'
import {at,sample,survey,wrapAngle} from './autodromo.js'
import {parco} from './parco.js'
import {frame,machine} from './single-seater.js'
import {horizon} from './horizon.js'
import {approach,clamp} from './sim.js'
export {gt} from './formula.js'
export {sample,survey,length} from './autodromo.js'

function controls(){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 const mesh=new T.Mesh(new T.PlaneGeometry(.152,.076),new T.ShaderMaterial({
  uniforms:{screen:{value:texture}},side:T.DoubleSide,
  vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 t;uniform sampler2D screen;void main(){gl_FragColor=texture2D(screen,t);}'}))
 mesh.position.set(0,.593,-.181)
 mesh.rotation.x=-.06
 let prev=''
 function update(r,units){
  const speed=Math.round(Math.abs(r.v)*(units?3.6:2.23694))
  const mark=Math.floor(r.rpm/1280),key=[r.gear,mark,speed,r.lap,units,r.v<-.3].join()
  if(key===prev)return
  prev=key
  g.fillStyle='#10141c';g.fillRect(0,0,384,192)
  g.fillStyle='#15377a';g.fillRect(9,49,127,136)
  g.textAlign='center';g.fillStyle='#fff';g.font='bold 131px Arial';g.fillText(r.v<-.3?'R':r.gear,74,159)
  g.font='bold 85px Arial';g.fillText(speed,259,131)
  g.fillStyle='#a5b4c5';g.font='bold 23px Arial';g.fillText(units?'KM/H':'MPH',194,169);g.fillText('LAP '+r.lap,302,169)
  for(let i=0;i<11;i++){
   g.fillStyle=i<mark?(i>8?'#ff4b3c':i>6?'#96ceff':'#deebfa'):'#303540'
   g.fillRect(9+i*33.8,12,26,21)
  }
  texture.needsUpdate=true
 }
 return {mesh,update}
}
export class TrackView{
 constructor(road){
  survey()
  this.road=road;this.scene=new T.Scene()
  this.camera=new T.PerspectiveCamera(58,1.7,.067,480)
  const one={value:1},off={value:0}
  this.clock={value:0}
  this.sky=horizon({rainTime:this.clock,sky:{value:road.skies[1]},grainWall:road.U.grainWall,
   mist:off,storm:off,night:one,sun:one,reflection:off,inStudio:off})
  this.scene.add(this.sky)
  this.update=parco(road,this.scene)
  this.cars=[];this.controls=controls()
  this.mirror=new T.WebGLRenderTarget(356,84,{depthBuffer:true})
  this.rear=new T.PerspectiveCamera(31,356/84,.35,162)
  this.mirrorAt=-10
 }
 grid(rows,me){
  this.controls.mesh.removeFromParent()
  for(const old of this.cars){
   this.scene.remove(old);old.material.dispose()
   for(const item of old.children){item.geometry.dispose();item.material.dispose()}
  }
  this.cars=rows.map(r=>{
   const m=machine(this.road,r.type,r===me)
   m.frustumCulled=true
   this.scene.add(m)
   if(r===me){m.add(this.controls.mesh);m.material.uniforms.rear.value=this.mirror.texture}
   return m
  })
  this.lastHeading=me.heading;this.mirrorAt=-12
 }
 draw(rows,me,hood,elapsed,dt){
  const road=this.road,c=this.camera,cfg=road.cfg
  // The garage uses 2x/4x MSAA. Never keep its extra renderbuffers for
  // a whole race. The lens resolves the moving view.
  const target=road.lens.target
  if(target.samples){target.dispose();target.samples=0}
  target.scissorTest=false
  const cheap=cfg.quality===1||road.economy||road.scale<.8
  this.clock.value=elapsed
  this.update(me,elapsed,cheap)
  this.sky.material.uniforms.distanceRun.value=me.s*.5
  road.r.info.reset()
  const reduce=road.motion.matches
  const tip=clamp(me.v/85)
  const aspect=innerWidth/innerHeight
  const fov=(hood?74:51)+(reduce?0:tip*(hood?6.3:9.21))+(aspect<1.39?(1.39-aspect)*21:0)
  if(c.aspect!==aspect||c.fov!==fov){c.aspect=aspect;c.fov=fov;c.updateProjectionMatrix()}
  for(let i=0;i<this.cars.length;i++){
   const row=rows[i],m=this.cars[i],p=row.pt
   const range=(row.px-me.px)**2+(row.pz-me.pz)**2
   m.visible=!row.left&&range<(cheap?235:365)**2
   if(!m.visible)continue
   m.geometry=frame(row.type,row===me||range<(cheap?7:19)**2)
   const steer=clamp(row.steer,-1,1)
   const shake=reduce?0:row.shake
   m.position.set(row.px,p.y-row.x*p.bank+.018+(row.bounce||0)*(.657+.38*Math.sin(row.rotation*2.64)),row.pz)
   m.rotation.set(p.grade-row.brake*.012+shake*.027*Math.cos(elapsed*29),-row.heading,
    -p.bank+row.roll+shake*.024*Math.sin(elapsed*33),'YXZ')
   const mat=m.material.uniforms
   mat.wheel.value=row.rotation;mat.steer.value=steer*clamp(4.21/(7.5+Math.abs(row.v)),.068,.363)
   mat.brake.value=row.brake;mat.cockpit.value=+(row===me&&hood)
  }
  this.controls.mesh.visible=hood
  if(hood){this.controls.update(me,cfg.units);this.controls.mesh.rotation.z=-me.steer*.37}
  const p=me.pt
  const adjust=wrapAngle(me.heading-this.lastHeading)
  if(hood||reduce||me.reset>1.85)this.lastHeading=me.heading
  else this.lastHeading=wrapAngle(this.lastHeading+adjust*(1-Math.exp(-dt*10.45)))
  const head=this.lastHeading,s=Math.sin(head),h=Math.cos(head)
  const trail=hood?.137:6.1+tip*.416
  const shake=reduce?0:me.shake,t=elapsed
  const shunt=shake*Math.sin(t*52)*(hood?.032:.168)
  const y=p.y-p.bank*me.x
  c.position.set(me.px-s*trail+h*shunt,y+(hood?.758:2.08)+.089*shake*Math.sin(t*61)-p.grade*trail,me.pz+h*trail+s*shunt)
  const aim=hood?head:head+.47*wrapAngle(me.heading-head)
  const look=hood?8:16.32
  c.lookAt(c.position.x+Math.sin(aim)*look,y+(hood?.194:.474)+p.grade*(look-trail),c.position.z-Math.cos(aim)*look)
  c.rotateZ((hood?-p.bank+me.roll*.431:-p.bank*.443)+shunt*.119)
  if(hood&&(elapsed-this.mirrorAt>(cheap?.14:.081)||elapsed<this.mirrorAt)){
   const rc=this.rear,r=road.r,player=this.cars[me.index]
   rc.position.set(me.px-.66*s,y+.817,me.pz+.66*h)
   rc.lookAt(me.px-s*23,y+.9-p.grade*23,me.pz+h*23)
   rc.rotateZ(p.bank)
   player.visible=false
   r.setRenderTarget(this.mirror);r.render(this.scene,rc);r.setRenderTarget(null)
   player.visible=true;this.mirrorAt=elapsed
  }
  // Follow the eye direction through a miss. Looking around a bend is not
  // steering: projection is only used for elevation, scenery and lighting.
  road.lens.draw(road.r,this.scene,c,{v:me.v,shake,yaw:me.rate*.185},false,cheap,cfg.quality===2?1:road.scale)
 }
}
