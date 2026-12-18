import * as T from './three.js'
import {random,clamp} from './sim.js'

// Bursts live in road coordinates. Each fragment inherits the speed of the
// contact patch, tumbles, loses energy on the asphalt and falls behind.
// Keep the cost at zero draws outside an incident.
const maxBursts=5
const dynamic=(n,d)=>new T.BufferAttribute(new Float32Array(n*d),d).setUsage(T.DynamicDrawUsage)
const cloudMaterial=noise=>new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{size:{value:1},cap:{value:170},noise:{value:noise}},
 vertexShader:`attribute vec3 drift;uniform float size,cap;varying mediump vec4 life;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  float a=drift.z;
  // Compute swirl once per particle. Softly lose density as a puff
  // passes the lens instead of splashing a full-screen square over it.
  life=vec4(cos(a),sin(a),drift.y*smoothstep(.28,1.82,-p.z),a*.08);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(size*drift.x/max(.32,-p.z),1.,cap);
 }`,
 fragmentShader:`varying mediump vec4 life;
 uniform sampler2D noise;
 void main(){
  mediump vec2 p=gl_PointCoord-.5;
  mediump vec2 uv=mat2(life.x,life.y,-life.y,life.x)*p;
  mediump float n=texture2D(noise,uv*.43+life.w).r;
  mediump float r=dot(p,p);
  mediump float density=(1.-smoothstep(.001,.173+.14*(n-.43),r))*(.47+1.08*n);
  mediump float lit=clamp(.17-p.y+.22*life.x+.63*n,0.,1.);
  mediump vec3 tint=mix(vec3(.28,.31,.36),vec3(.84,.88,.94),lit);
  gl_FragColor=vec4(tint,density*density*life.z);
 }`
})
export class Impact{
 constructor(scene,noise){
  const batch=(object,order)=>{
   object.frustumCulled=false;object.visible=false;object.renderOrder=order;scene.add(object);return object
  }
  const sparks=new T.BufferGeometry()
  const n=maxBursts*86*2
  sparks.setAttribute('position',this.streak=dynamic(n,3))
  sparks.setAttribute('color',this.tint=dynamic(n,3))
  this.trails=batch(new T.LineSegments(sparks,new T.LineBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false})),1105)
  const haze=new T.BufferGeometry()
  haze.setAttribute('position',this.pos=dynamic(maxBursts*23,3))
  haze.setAttribute('drift',this.info=dynamic(maxBursts*23,3))
  this.smoke=batch(new T.Points(haze,cloudMaterial(noise)),1104)
  const shards=new T.BufferGeometry()
  shards.setAttribute('position',this.piece=dynamic(maxBursts*19*3,3))
  shards.setAttribute('color',this.surface=dynamic(maxBursts*19*3,3))
  this.broken=batch(new T.Mesh(shards,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),1102)
  this.events=[];this.last=0;this.seen=new WeakMap()
  // Reuse the same burst storage through a pile-up. Never allocate a
  // particle cloud in the collision handler.
  this.bank=Array.from({length:maxBursts},()=>({particles:Array.from({length:86},()=>({}))}))
  this.next=0
 }
 hide(){this.trails.visible=this.broken.visible=this.smoke.visible=false}
 add(d,o,own=false){
  const pulse=o.pulse||0
  if(!pulse||own&&d.age-d.crashAt>=.68){this.seen.delete(o);return}
  if(this.seen.get(o)===pulse||o.stale||o.away||o.pending)return
  this.seen.set(o,pulse)
  if(!own&&(o.uncertain||Math.abs(o.s-d.s)>105||
    d.hitPeer===o.slot&&d.age-d.crashAt<.5))return
  const x=(pulse>>6&63)/31-1,z=(pulse>>12&63)/31-1,wall=!!(pulse>>23&1)
  const yaw=o.yaw+(o.spin||0),cs=Math.cos(yaw),sn=Math.sin(yaw)
  const pointX=(own?d.contactX:o.x)+cs*x*o.width+sn*z*o.half
  const pointS=(own?d.contactS:o.s)+cs*z*o.half-sn*x*o.width
  const force=(pulse&63)/63,turn=(pulse>>18&31)/15-1
  // The host reports the physical impulse and both drivers also repeat
  // a brief visual pulse. Match in moving coordinates across link latency.
  const shared=this.events.find(e=>{
   const age=d.age-e.at
   if(own&&d.hitPeer!=null&&e.car.slot===d.hitPeer&&age<.235)return true
   return e.car!==o&&age<.235&&Math.abs(pointS-e.s-e.v*age)<3.7+.11*e.v*age&&Math.abs(pointX-e.x)<2.35
  })
  if(shared){shared.force=Math.max(force,shared.force);return}
  if(!own)d.emit('nearbyHit',force*.46/(1+Math.abs(o.s-d.s)*.052),clamp((o.x-d.x)*.35,-1,1),wall?2:1)
  const rng=random(pulse+491),v=own?d.impactSpeed:o.v
  const event=this.bank[this.next]
  this.next=(this.next+1)%maxBursts
  const particles=event.particles
  const scale=clamp(.27+force*.9+v*.001,.3,1.2)
  const number=Math.round((wall?81:63)*Math.min(1,scale))
  const sides=wall?-Math.sign(x):.42*Math.sign(x)+turn*.34
  const side=Math.abs(x)>.64
  for(let i=0;i<number;i++){
   const speed=rng(),longV=v*(.24+speed*.67)+(side?1:Math.sign(z))*rng()*6.9
   const p=particles[i]
   p.offset=rng()*(wall?.38:.086)
   p.vx=scale*(sides*3.2+(rng()-.5)*13)
   p.vz=longV
   p.vy=(rng()-.11)*6.25*scale
   p.h=.17+rng()*(wall?.27:.53)
   p.r=rng();p.k=rng()*6.28
   p.duration=(.13+.41*rng())*(.6+scale*.62)
   p.first=(p.vy+Math.sqrt(p.vy*p.vy+19.62*p.h))/9.81
  }
  Object.assign(event,{at:d.age,x:pointX,s:pointS,force,turn,wall,v,number,car:o,
   paint:own?d.cfg.bodyColor:o.color})
  this.events.push(event)
  if(this.events.length>maxBursts)this.events.shift()
 }
 draw(d,menu,height,cheap=d.cfg.quality===1){
  this.hide()
  if(menu||d.age<this.last||Math.abs(this.distance-d.s)>23){
   if(this.events.length)this.events.length=0
   if(!menu&&d.age<this.last)this.seen=new WeakMap()
  }
  this.last=d.age;this.distance=d.s
  if(menu)return
  if(d.hits)this.add(d,d,true)
  for(const o of d.remotes)this.add(d,o)
  while(this.events.length&&d.age-this.events[0].at>1.86)this.events.shift()
  if(!this.events.length)return
  let n=0,m=0,j=0
  for(const e of this.events){
   const {force,v,wall}=e,elapsed=d.age-e.at
   const bits=force<.16?0:Math.ceil((wall?6:19)*force)
   const mist=d.cfg.wet>=1&&d.cfg.wet!==3
   const smoke=Math.ceil((cheap?9:19)*(.35+.65*force)),number=cheap?Math.ceil(e.number*.68):e.number
   if(elapsed>1.43+(wall?.38:.086))continue
   for(let i=0;i<number;i++){
    const p=e.particles[i],t=elapsed-p.offset
    if(t<0)continue
    const px=e.x+(wall?p.offset*.56*e.turn:0),s=e.s+p.offset*v
    if(t<p.duration){
     const hot=clamp(1-t/p.duration)*(.45+force*.92)
     for(let k=0;k<2;k++){
      const a=Math.max(0,t-(k?.012+p.r*.019:0))
      const drift=a*(1-.39*a)
      this.streak.setXYZ(n,px+p.vx*drift,.048+Math.abs(p.h+p.vy*a-8.8*a*a)*(a>.39?.56:1),d.s-s-p.vz*drift)
      const light=k?hot*.27:hot
      this.tint.setXYZ(n++,light,light*(k?.17:.62+p.r*.27),light*(k?.019:.21+p.r*.28))
     }
    }
    if(i<bits&&t<1.26){
     const first=p.first
     const flight=Math.min(t,first),roll=Math.max(0,t-first)
     const size=(.026+.081*p.r)*Math.min(1,(1.26-t)*3.8)
     const drift=flight+roll*(.66-.24*roll),theta=p.k+(8+16*p.r)*drift
     const bounce=Math.sin(Math.min(Math.PI,roll*10))*Math.max(0,.12-roll*.35)
     const x=px+p.vx*drift*.66,y=.055+Math.max(0,p.h+flight*(p.vy-4.905*flight))+bounce
     const z=d.s-s-p.vz*drift
     const a=Math.sin(theta)*size,b=Math.cos(theta)*size,c=Math.cos(theta*.53)*size
     this.piece.setXYZ(j,x-a,y-b,z)
     this.piece.setXYZ(j+1,x+b,y+a,z+c)
     this.piece.setXYZ(j+2,x+a*.47,y+b,z-c)
     const r=i%3===0?(e.paint>>16&255)/255:.45,g=i%3===0?(e.paint>>8&255)/255:.53,blue=i%3===0?(e.paint&255)/255:.61
     const light=.22+.76*Math.abs(Math.sin(theta))
     for(let k=0;k<3;k++)this.surface.setXYZ(j++,r*light,g*light,blue*light)
    }
    if(i<smoke&&t<1.43&&m<(cheap?20:62)){
     const w=clamp((1.43-t)*.86)*force,flight=t*(1-.26*t),spin=p.k+t*(3+p.r*1.9)
     this.pos.setXYZ(m,px+(.43*p.vx+.36*Math.sin(spin))*flight,.14+p.h*.56+t*(.52+p.r*.95),d.s-s-(v*.34+p.vz*.55)*flight)
     this.info.setXYZ(m++,(.36+p.r*.47+t*(mist?1.24:1.66)),w*(mist?.213:.284)*(cheap?1.48:1),spin)
    }
   }
  }
  for(const [obj,count] of [[this.trails,n],[this.smoke,m],[this.broken,j]]){
   if(!count)continue
   obj.visible=true;obj.geometry.setDrawRange(0,count)
   for(const a of Object.values(obj.geometry.attributes)){
    a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true
   }
  }
  const u=this.smoke.material.uniforms
  u.size.value=height;u.cap.value=cheap?Math.min(112,height*.24):Math.min(240,height*.285)
 }
}
