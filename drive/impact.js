import * as T from './three.js'
import {random,clamp} from './sim.js'
// Short, depth-tested trails originate on the contact side and fall back along the road.
export class Impact{
 constructor(scene){
  const geo=new T.BufferGeometry(),n=96,rng=random(1908)
  this.data=new T.Float32BufferAttribute(new Float32Array(n*6),3)
  this.speed=Array.from({length:n},()=>[rng(),rng(),rng(),rng()])
  const colors=[]
  for(let i=0;i<n;i++)colors.push(1,.32,.028,1,.91,.54)
  geo.setAttribute('position',this.data);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  this.trails=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  this.trails.frustumCulled=false;this.trails.renderOrder=1101;this.trails.visible=false;scene.add(this.trails)
  const dust=new T.BufferGeometry()
  this.pos=new T.Float32BufferAttribute(new Float32Array(40*3),3)
  dust.setAttribute('position',this.pos)
  this.smoke=new T.Points(dust,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{size:{value:1},fade:{value:0}},
   vertexShader:'uniform float size; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size/max(.1,-p.z),1.,160.);}',
   fragmentShader:'uniform float fade; void main(){float m=1.-smoothstep(.01,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(.77,.79,.82,m*m*fade);}'
  }))
  this.smoke.renderOrder=1102;this.smoke.frustumCulled=false;this.smoke.visible=false;scene.add(this.smoke)
 }
 draw(d,menu,height){
  const t=d.age-d.crashAt,side=d.hitSide,hard=d.force
  this.smoke.visible=this.trails.visible=!menu&&t>=0&&t<.99
  if(!this.trails.visible)return
  if(this.when!==d.crashAt||this.hitCount!==d.hits){
   this.hitCount=d.hits;this.when=d.crashAt;this.origin=d.x+d.hitX*d.width
   this.seed=Math.floor(1000*d.crashAt+31*d.hitX+d.s)%96
  }
  const src=this.origin,z=clamp(-d.hitZ,-d.half,d.half)
  for(let i=0;i<this.speed.length;i++){
   const [a,b,c,e]=this.speed[(i+this.seed)%96]
   const time=t-e*(d.wall?.36:.095)
   if(i<40){
    const f=clamp(t-e*.21)
    this.pos.setXYZ(i,src+(d.impactX+a*2-1)*(.32+f),.18+b*(.22+f*1.24),z+f*(3+c*10))
   }
   for(let j=0;j<2;j++){
    const f=clamp(time-.019*j,0,.13+.36*b)
    this.data.setXYZ(i*2+j,src+(d.impactX*4+(a-.5)*7+d.impactTurn)*f,.31+Math.abs(f*(b*4.3-5.9*f)),z+(d.v*(.13+c*.34)+d.impactZ*5)*f)
   }
  }
  this.trails.geometry.setDrawRange(0,Math.ceil(96*hard)*2)
  this.trails.material.opacity=clamp(1-t*.96)*hard
  this.smoke.material.uniforms.size.value=height*(.17+t*(.52+hard))
  this.smoke.material.uniforms.fade.value=.28*hard*(1-t)
  this.pos.needsUpdate=this.data.needsUpdate=true
 }
}
