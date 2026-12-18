import * as T from './three.js'
import {random,clamp} from './sim.js'

// Bursts live in road coordinates. Each fragment inherits the speed of the
// contact patch, tumbles, loses energy on the asphalt and falls behind.
// Keep the cost at zero draws outside an incident.
const maxBursts=5
const dynamic=(n,d)=>new T.BufferAttribute(new Float32Array(n*d),d).setUsage(T.DynamicDrawUsage)
const cloudMaterial=()=>new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{size:{value:1}},
 vertexShader:`attribute vec3 drift;uniform float size;varying vec3 v;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);v=drift;
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(size*drift.x/max(.32,-p.z),1.,197.);
 }`,
 fragmentShader:`varying vec3 v;
 void main(){
  vec2 p=gl_PointCoord-.5;
  p.y*=1.08;
  float r=length(p),a=atan(p.y,p.x);
  float edge=.41+.063*sin(5.*a+v.z)+.039*cos(7.*a-1.7*v.z);
  float cloud=1.-smoothstep(.035,edge,r);
  vec3 tint=mix(vec3(.29,.33,.38),vec3(.86,.89,.94),clamp(.49-p.y+.22*cos(v.z),0.,1.));
  gl_FragColor=vec4(tint,cloud*cloud*v.y);
 }`
})
export class Impact{
 constructor(scene){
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
  this.smoke=batch(new T.Points(haze,cloudMaterial()),1104)
  const shards=new T.BufferGeometry()
  shards.setAttribute('position',this.piece=dynamic(maxBursts*19*3,3))
  shards.setAttribute('color',this.surface=dynamic(maxBursts*19*3,3))
  this.broken=batch(new T.Mesh(shards,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),1102)
  this.events=[];this.last=0;this.seen=new WeakMap()
 }
 hide(){this.trails.visible=this.broken.visible=this.smoke.visible=false}
 add(d,o,own=false){
  const pulse=o.pulse||0
  if(!pulse){this.seen.delete(o);return}
  if(this.seen.get(o)===pulse||o.stale||o.away||o.pending)return
  this.seen.set(o,pulse)
  if(!own&&Math.abs(o.s-d.s)>105)return
  const x=(pulse>>6&63)/31-1,z=(pulse>>12&63)/31-1,wall=!!(pulse>>23&1)
  const yaw=o.yaw+o.spin,cs=Math.cos(yaw),sn=Math.sin(yaw)
  const pointX=(own?d.contactX:o.x)+cs*x*o.width+sn*z*o.half
  const pointS=(own?d.contactS:o.s)+cs*z*o.half-sn*x*o.width
  const force=(pulse&63)/63,turn=(pulse>>18&31)/15-1
  if(!own&&this.events.some(e=>d.age-e.at<.17&&Math.abs(pointS-e.s)<5&&Math.abs(pointX-e.x)<2.4))return
  if(!own)d.emit('hit',force*.46/(1+Math.abs(o.s-d.s)*.052),clamp((o.x-d.x)*.35,-1,1),wall?2:1)
  const rng=random(pulse+491),v=own?d.impactSpeed:o.v
  const particles=[]
  const scale=clamp(.27+force*.9+v*.001,.3,1.2)
  const number=Math.round((wall?81:63)*Math.min(1,scale))
  const sides=wall?-Math.sign(x):.42*Math.sign(x)+turn*.34
  const side=Math.abs(x)>.64
  for(let i=0;i<number;i++){
   const speed=rng(),longV=v*(.24+speed*.67)+(side?1:Math.sign(z))*rng()*6.9
   particles.push({offset:rng()*(wall?.38:.086),vx:scale*(sides*3.2+(rng()-.5)*13),vz:longV,
    vy:(rng()-.11)*6.25*scale,h:.17+rng()*(wall?.27:.53),r:rng(),k:rng()*6.28,
    duration:(.13+.41*rng())*(.6+scale*.62)})
  }
  this.events.push({at:d.age,x:pointX,s:pointS,force,turn,wall,v,particles,
   paint:own?d.cfg.bodyColor:o.color})
  if(this.events.length>maxBursts)this.events.shift()
 }
 draw(d,menu,height){
  this.hide()
  if(menu||d.age<this.last||Math.abs(this.distance-d.s)>23){
   this.events.length=0;this.seen=new WeakMap()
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
   for(let i=0;i<e.particles.length;i++){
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
     const first=(p.vy+Math.sqrt(p.vy*p.vy+19.62*p.h))/9.81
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
    if(i<23&&t<1.43){
     const w=clamp((1.43-t)*.86)*force,flight=t*(1-.26*t),spin=p.k+t*(3+p.r*1.9)
     this.pos.setXYZ(m,px+(.43*p.vx+.36*Math.sin(spin))*flight,.14+p.h*.56+t*(.52+p.r*.95),d.s-s-(v*.34+p.vz*.55)*flight)
     this.info.setXYZ(m++,(.34+p.r*.42+t*(mist?1.22:1.67)),w*(mist?.29:.31),spin)
    }
   }
  }
  for(const [obj,count] of [[this.trails,n],[this.smoke,m],[this.broken,j]]){
   if(!count)continue
   obj.visible=true;obj.geometry.setDrawRange(0,count)
   for(const a of Object.values(obj.geometry.attributes))a.needsUpdate=true
  }
  this.smoke.material.uniforms.size.value=height
 }
}
