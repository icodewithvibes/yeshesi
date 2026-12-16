import * as T from './three.js'
import {monza} from './monza.js'
import {Batch} from './mesh.js'
import {buildHero} from './garage.js'
import {mod,random,clamp} from './sim.js'

export const length=5793
export const gt=[
 {name:'Alpen GT3 R',model:10,speed:81,acc:9.32,grip:15.8,color:0xe4e8e8},
 {name:'Kaizen GT3',model:12,speed:83,acc:9.02,grip:15.1,color:0xc3372c},
 {name:'Vivet GT3',model:8,speed:82,acc:9.16,grip:15.5,color:0xe1bc3d}
]
const N=1600,step=length/N
let path
export function survey(){
 if(path)return path
 const line=new T.CatmullRomCurve3(monza.map(([x,z])=>new T.Vector3(x,0,z)),true)
 line.arcLengthDivisions=4800;line.updateArcLengths()
 const samples=line.getSpacedPoints(N),scale=length/line.getLength()
 path=samples.slice(0,N).map((p,i)=>{
  const a=samples[mod(i-1,N)],b=samples[(i+1)%N],ang=Math.atan2(b.x-a.x,a.z-b.z)
  return {x:p.x*scale,z:p.z*scale,h:ang,c:Math.cos(ang),s:Math.sin(ang)}
 })
 for(let i=0;i<N;i++){
  const p=path[i],turn=path[(i+2)%N].h-path[mod(i-2,N)].h
  p.bend=Math.atan2(Math.sin(turn),Math.cos(turn))/(step*4)
  p.limit=Math.min(84,Math.sqrt(15.4/Math.max(.001,Math.abs(p.bend))))
  p.safe=p.limit
 }
 for(let i=N*2-1;i>=0;i--){
  const p=path[i%N];p.safe=Math.min(p.safe,Math.sqrt(path[(i+1)%N].safe**2+step*22))
 }
 return path
}
export function sample(s){
 const n=mod(s,length)/step,i=Math.floor(n),t=n-i,a=path[i],b=path[(i+1)%N]
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h:a.h+Math.atan2(Math.sin(b.h-a.h),Math.cos(b.h-a.h))*t,
  bend:a.bend,limit:a.limit,safe:a.safe}
}
const point=(p,x,y,z=0)=>[p.x+p.c*x+p.s*z,y,p.z+p.s*x-p.c*z]
function course(road,scene){
 const rng=random(9343)
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{asphalt:road.U.road,grove:road.U.forest,stone:road.U.wall},
  vertexShader:`attribute vec4 shade;varying vec4 ink;varying vec2 t;varying vec3 world;varying vec3 n;
  void main(){n=normal;world=position;t=uv;ink=shade;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D asphalt,grove,stone;varying vec4 ink;varying vec2 t;varying vec3 world;varying vec3 n;
  void main(){
   vec3 col=ink.rgb;float r=distance(cameraPosition,world);
   if(ink.a==1.){
    float m=texture2D(asphalt,world.xz*.176).g;
    float tyre=smoothstep(.012,.12,abs(abs(t.x-.5)-.083));
    col=vec3(.248,.264,.291)*(.59+.92*m)*(.88+.12*tyre);
    col+=.09*smoothstep(0.,132.,r);
   }else if(ink.a==2.)col*=.47+texture2D(stone,world.xz*.123).r;
   else if(ink.a>=4.){
    vec4 tree=texture2D(grove,vec2((t.x+ink.a-4.)/3.,t.y));
    if(tree.a<.53)discard;
    col=tree.rgb*(.61+.46*t.y)*ink.rgb;
   }else col*=.74+.26*abs(dot(n,vec3(.41,.75,-.51)));
   float shade=sin(world.x*.68+world.z*.12)+sin(world.z*.49);
   if(world.y<.18)col*=.88+.12*smoothstep(-1.2,-.74,shade);
   gl_FragColor=vec4(mix(col,vec3(.68,.758,.845),smoothstep(55.,415.,r)),1.);
  }`})
 for(let start=0;start<N;start+=32){
  const b=new Batch()
  for(let i=start;i<start+32;i++){
   const p=path[i],q=path[(i+1)%N]
   const strip=(x,y,u,v,c,k=0)=>b.quad(point(p,x,y),point(p,u,v),point(q,u,v),point(q,x,y),c,k)
   strip(-6.55,0,6.55,0,0xffffff,1)
   for(const side of [-1,1]){
    const x=v=>v*side
    strip(x(6.25),.016,x(6.45),.016,0xfaf7ef)
    strip(x(6.48),0,x(7.34),.079,i%2?0xd6443d:0xe9e8de)
    strip(x(7.34),.07,x(8.3),.0,0x268870)
    strip(x(8.3),0,x(16),-.12,i%8<4?0x76904a:0x79964f,2)
    strip(x(16),-.12,x(36),-.51,0x4b672f,2)
    strip(x(14),0,x(14),1.1,i%12<4?0xf9f8ed:0x365c4b)
    for(let h of [1.1,1.87,2.65])strip(x(14),h,x(14),h+.035,0x666b71)
    b.bar(point(p,x(14),0),point(p,x(14),2.76),.046,0x58636a)
    const straight=i<65||i>1550
    if(straight){
     const tall=side===1?7.2:5.8
     strip(x(16),0,x(16),tall,0xd3d4d5)
     strip(x(15.95),1.1,x(15.95),3.7,side===1?0x343c41:0x932f2c)
     strip(x(15.95),4.17,x(15.95),tall-.4,0x465566)
     strip(x(13.8),tall,x(22),tall+1.15,0x8e969c)
     b.bar(point(p,x(15.85),0),point(p,x(15.85),tall+.15),.11,0xa7acb1)
     if(i%4===0)for(let k=0;k<3;k++)b.bar(point(p,x(15.9),4.4+k*.36),point(q,x(15.9),4.4+k*.36),.08,0x99a7b2)
    }else if(i%2===0){
     const X=x(20+rng()*9),h=10+rng()*15
     for(let dir of [0,1]){
      const pt=(u,y)=>point(p,X+dir*u,y,(1-dir)*u)
      b.quad(pt(-h*.34,-.6),pt(h*.34,-.6),pt(h*.34,h),pt(-h*.34,h),i%4?0xcce3d2:0xf2f2ed,4+i%3)
     }
    }
   }
   if(i===0||i===450||i===1000){
    for(let s of [-1,1])b.bar(point(p,s*12,0),point(p,s*12,6.7),.21,0x4b5058)
    b.quad(point(p,-12,5.63),point(p,12,5.63),point(p,12,7.25),point(p,-12,7.25),0x181e29)
    for(let j=-12;j<12;j++)for(let k=0;k<2;k++)if((j+k)%2){
     b.quad(point(p,j,5.71+k*.7,-.04),point(p,j+1,5.71+k*.7,-.04),point(p,j+1,6.41+k*.7,-.04),point(p,j,6.41+k*.7,-.04),0xefefef)
    }
   }
   if(i===0)for(let k=-13;k<13;k++)for(let j=0;j<2;j++)b.quad(point(p,k*.48,.03,j*.48),point(p,(k+1)*.48,.03,j*.48),point(p,(k+1)*.48,.03,(j+1)*.48),point(p,k*.48,.03,(j+1)*.48),(j+k)%2?0xffffff:0x17191c)
  }
  const mesh=b.mesh(material);mesh.frustumCulled=true;mesh.geometry.computeBoundingSphere();scene.add(mesh)
 }
}
function machine(road,index,tone){
 const model=gt[index].model
 const g=buildHero(road.mat,road.lowShells[model],model,{rims:4,wing:2,rolling:true})
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{paint:{value:new T.Color().setRGB((tone>>16)/255,((tone>>8)&255)/255,(tone&255)/255)},day: {value:road.skies[1]},wheel:{value:0},braking:{value:0}},
 vertexShader:`uniform float wheel;attribute vec4 shade;varying vec4 ink;varying vec3 dir,n,l;
 void main(){vec3 p=position;ink=shade;l=p;
 if(uv.x>3.){vec2 a=vec2(.35,uv.x-5.);p.yz=a+mat2(cos(wheel),sin(wheel),-sin(wheel),cos(wheel))*(p.yz-a);}
 n=mat3(modelMatrix)*normal;
 vec4 w=modelMatrix*vec4(p,1.);dir=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform vec3 paint;uniform sampler2D day;uniform float braking;varying vec4 ink;varying vec3 dir,n,l;
 void main(){vec3 N=normalize(n),v=normalize(dir);if(dot(N,v)>0.)N=-N;
 vec3 col=ink.rgb;float k=ink.a;
 if(k==19.||k==20.||k==47.||k==48.||k==49.)discard;
 vec3 r=reflect(v,N);vec3 env=texture2D(day,vec2(.5+.43*r.x,.18+.6*r.y)).rgb;
 float f=pow(max(0.,1.+dot(v,N)),3.);
 if(k==10.){
   col=paint;if(abs(abs(l.x)-.24)<.078||abs(l.x)>.71&&abs(l.y-.44-l.z*.085)<.086)col=vec3(.07,.082,.11);
   col=col*(.46+.52*max(0.,N.y)+.2*abs(N.x))+env*(.18+f*.51);
 }else if(k==11.||k==27.)col=vec3(.036,.063,.085)+env*(.32+f*.38);
 else if(k==16.)col=vec3(.81+.19*braking,.05+.24*braking,.047);
 else if(k==25.||k==28.)col=vec3(.19)+env*.62;
 else if(k==14.||k==63.)col=vec3(.04,.045,.056);
 else if(k>55.)col=vec3(.1);
 gl_FragColor=vec4(mix(col,vec3(.72,.78,.83),smoothstep(56.,376.,length(dir))),1.);}`})
 const mesh=new T.Mesh(g,mat)
 const shade=new T.Mesh(new T.PlaneGeometry(2.88,5.85),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q;void main(){vec2 a=abs(q);float f=(1.-smoothstep(.54,1.,a.x))*(1.-smoothstep(.65,1.,a.y));gl_FragColor=vec4(.018,.022,.031,f*.84);}'
 }))
 shade.rotation.x=-Math.PI/2;shade.position.y=.04;mesh.add(shade)
 return mesh
}
export class TrackView{
 constructor(road){
  survey();this.road=road;this.scene=new T.Scene()
  const bg=this.scene.background=road.skies[1]
  this.camera=new T.PerspectiveCamera(57,1.7,.13,398)
  course(road,this.scene);this.cars=[]
 }
 grid(rows){
  for(const old of this.cars){this.scene.remove(old);old.traverse(m=>{m.geometry.dispose();m.material.dispose()})}
  this.cars=rows.map((r,i)=>{
   const m=machine(this.road,r.type,i<3?gt[r.type].color:[0x255196,0x52555d,0x2a797b,0x999999][i%4])
   this.scene.add(m);return m
  })
 }
 draw(rows,me,hood){
  const road=this.road,c=this.camera
  c.aspect=innerWidth/innerHeight;c.fov=(hood?61:52)+me.v*.13;c.updateProjectionMatrix()
  for(let [i,m] of this.cars.entries()){
   const row=rows[i],p=sample(row.s)
   m.visible=!(row===me&&hood)&&!row.left
   m.position.set(p.x+row.x*Math.cos(p.h),.023,p.z+row.x*Math.sin(p.h))
   m.rotation.set(-row.brake*.017,-p.h-row.yaw,-row.yaw*.22,'YXZ')
   m.material.uniforms.wheel.value=-row.s/.35;m.material.uniforms.braking.value=row.brake
  }
  const p=sample(me.s-(hood?-.56:6.8)),q=sample(me.s+(hood?9:10))
  c.position.set(p.x+Math.cos(p.h)*me.x,hood?1.24:2.68,p.z+Math.sin(p.h)*me.x)
  c.lookAt(q.x+Math.cos(q.h)*(me.x+me.lat*.17),hood?.91:1.08,q.z+Math.sin(q.h)*(me.x+me.lat*.17))
  road.lens.draw(road.r,this.scene,c,me,false,road.cfg.quality===1)
 }
}
