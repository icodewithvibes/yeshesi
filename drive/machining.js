// Combine a mechanical assembly into one indexed draw call. This module
// only constructs geometry while the corresponding upgrade is on screen.
import * as T from './three.js'
const V=T.Vector3,up=new V(0,1,0),tau=2*Math.PI
export const alloy=0xa4afbe,steel=0x626d7a,iron=0x353c47,ink=0x14191e,rubber=0x232730
export const white=0xdce2e8,red=0xc52425,copper=0xbc6837,brass=0xc49a62
function pressureLabel(){
 const c=document.createElement('canvas');c.width=768;c.height=320
 const g=c.getContext('2d')
 g.fillStyle='#e5ecf4';g.fillRect(0,279,768,6)
 g.fillStyle='#e82a24'
 g.beginPath();g.moveTo(65,225);g.lineTo(129,39);g.lineTo(231,39);g.lineTo(168,225);g.fill()
 g.fillStyle='#f8fcff'
 g.textAlign='center';g.font='italic 1000 247px Arial'
 g.fillText('N₂O',410,222,511)
 g.font='bold 26px Arial';g.letterSpacing='7px';g.fillText('NITROUS OXIDE',378,266,651)
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t
}
export function componentFinish(U){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{probe:U.probe,ready:U.probeReady,label:{value:pressureLabel()}},
 vertexShader:`
  attribute vec4 finish;
  varying vec4 tint;varying vec2 labelUv;
  varying vec3 axis,world,local;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    axis=mat3(modelMatrix)*normal;world=p.xyz;local=position;tint=finish;labelUv=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`,
 fragmentShader:`
  uniform samplerCube probe;uniform sampler2D label;uniform float ready;
  varying vec4 tint;varying vec2 labelUv;
  varying vec3 axis,world,local;
  void main(){
   vec3 N=normalize(axis),D=normalize(world-cameraPosition);
   if(dot(N,D)>0.)N=-N;
   vec3 R=reflect(D,N);
   float mu=clamp(dot(N,-D),0.,1.);
   vec3 light=normalize(vec3(.29,1.,.61));
   float k=clamp(tint.w,0.,1.);
   float a=.46+.40*max(0.,dot(light,N))+.19*abs(N.x)+.22*max(0.,N.y);
   float edge=pow(1.-mu,3.);
   float line=1./(1.+pow(32.*abs(R.y-.47+.12*R.x),2.));
   float top=1./(1.+pow(22.*abs(R.y-.83-.09*R.z),2.));
   float side=1./(1.+pow(16.*abs(R.x-.43+.18*R.y),2.));
   vec3 env=mix(vec3(.105),textureCube(probe,vec3(-R.x,R.y,R.z)).rgb,ready);
   float bands=.74*line+.58*top+.28*side;
   vec3 color=tint.rgb;
   if(tint.w>2.5){
    vec4 ink=texture2D(label,labelUv);if(ink.a<.32)discard;
    color=ink.rgb;k=.14;
   }else if(tint.w>1.5){
    // Woven carbon housing with a satin outer coat.
    vec2 grid=vec2(local.x+local.y,local.z-local.y)*208.;
    float strand=step(2.,mod(floor(grid.x)-floor(grid.y),4.));
    float phase=mix(grid.x,grid.y,strand);
    float visible=1.-smoothstep(.48,1.06,length(fwidth(grid)));
    color=vec3(.91,.98,1.)*(.091+visible*(.017-.071*strand+.028*cos(phase*6.2832)));
    k=.44;
   }
   vec3 lamp=vec3(1.,.975,.943);
   vec3 lit=color*a*(1.-.24*k)+env*(.06+.29*k+.13*edge)
       +lamp*(.025+.34*k)*bands+vec3(.126*edge);
   // Contact occlusion tightens the contrast inside the cradle.
   lit*=.74+.26*smoothstep(-.17,.094,local.y);
   gl_FragColor=vec4(lit,1.);
  }`})
}
export class Assembly {
 constructor(){this.vertices=[];this.normal=[];this.finish=[];this.idx=[];this.uv=[]}
 put(g,x,y,z,color=steel,k=.8,rotation=null){
  if(rotation){
   if(rotation.isQuaternion)g.applyQuaternion(rotation)
   else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rotation)))
  }
  const start=this.vertices.length/3,p=g.attributes.position.array,n=g.attributes.normal.array
  for(let j=0;j<p.length;j+=3){
   this.vertices.push(p[j]+x,p[j+1]+y,p[j+2]+z)
   this.normal.push(n[j],n[j+1],n[j+2])
   this.uv.push(g.attributes.uv?.getX(j/3)||0,g.attributes.uv?.getY(j/3)||0)
   this.finish.push((color>>16&255)/255,(color>>8&255)/255,(color&255)/255,k)
  }
  if(g.index)for(const idx of g.index.array)this.idx.push(start+idx)
  else for(let i=0;i<p.length/3;i++)this.idx.push(start+i)
  g.dispose()
 }
 box(x,y,z,w,h,d,c,k=.7,rot){
  this.put(new T.BoxGeometry(w,h,d),x,y,z,c,k,rot)
 }
 // Chamfered rectangular billet. The edge radius is part of the mesh.
 casing(x,y,z,w,h,d,c=iron,k=.6,r=.012,rot){
  r=Math.min(r,w*.46,h*.46,d*.46)
  const g=new T.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<p.count;i++){
   const dir=new V(Math.sign(p.getX(i))*Math.max(0,Math.abs(p.getX(i)*2/w)-.5),
    Math.sign(p.getY(i))*Math.max(0,Math.abs(p.getY(i)*2/h)-.5),
    Math.sign(p.getZ(i))*Math.max(0,Math.abs(p.getZ(i)*2/d)-.5)).normalize()
   const bevel=(v,size,nu)=>Math.sign(v)*Math.min(Math.abs(v)*2,size*.5-r)+nu*r
   p.setXYZ(i,bevel(p.getX(i),w,dir.x),bevel(p.getY(i),h,dir.y),bevel(p.getZ(i),d,dir.z))
   n.setXYZ(i,dir.x,dir.y,dir.z)
  }
  this.put(g,x,y,z,c,k,rot)
 }
 bar(a,b,r,c=steel,k=.77,n=12,r2=r){
  const u=new V(...a),v=new V(...b),q=new T.Quaternion().setFromUnitVectors(up,v.clone().sub(u).normalize())
  this.put(new T.CylinderGeometry(r2,r,u.distanceTo(v),n),...u.lerp(v,.5).toArray(),c,k,q)
 }
 disk(x,y,z,r,len,c=steel,k=.78,axis='y',n=32){
  const a=[x,y,z],b=a.slice(),i='xyz'.indexOf(axis)
  a[i]-=len/2;b[i]+=len/2;this.bar(a,b,r,c,k,n)
 }
 bolt(x,y,z,axis='y',size=.009){
  this.disk(x,y,z,size*1.27,size*.44,ink,.44,axis,10)
  this.disk(x,y,z,size,size*1.22,alloy,.96,axis,6)
  this.disk(x,y,z,size*.48,size*1.247,iron,.57,axis,6)
 }
 ring(x,y,z,r,t,c=alloy,k=.85,axis='y',n=36){
  this.put(new T.TorusGeometry(r,t,7,n),x,y,z,c,k,axis==='y'?[Math.PI/2,0,0]:axis==='x'?[0,Math.PI/2,0]:null)
 }
 hose(points,r,c=rubber,k=.24,n=20,sides=8){
  const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
  this.put(new T.TubeGeometry(curve,n,r,sides,false),0,0,0,c,k)
 }
 turn(x,y,z,profile,c,k=.75,axis='y',n=32){
  this.put(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),x,y,z,c,k,axis==='z'?[Math.PI/2,0,0]:axis==='x'?[0,0,-Math.PI/2]:null)
 }
 label(x,y,z,r,side){
  const g=new T.PlaneGeometry(.243,.114,1,18)
  const p=g.attributes.position,v=g.attributes.normal
  for(let j=0;j<p.count;j++){
   const theta=.369-p.getY(j)/r
   p.setXYZ(j,p.getX(j)*side,(r+.001)*Math.cos(theta),(r+.001)*side*Math.sin(theta))
   v.setXYZ(j,0,Math.cos(theta),side*Math.sin(theta))
  }
  this.put(g,x,y,z,white,3)
 }
 mesh(mat){
  if(!this.vertices.length)return null
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('finish',new T.Float32BufferAttribute(this.finish,4));g.setIndex(this.idx)
  return new T.Mesh(g,mat)
 }
}
export function bearing(m,x,y,z,r,axis='x',teeth=0){
 m.disk(x,y,z,r,.039,steel,.92,axis)
 m.ring(x,y,z,r*.82,.024,alloy,.94,axis)
 m.disk(x,y,z,r*.643,.052,iron,.61,axis)
 m.disk(x,y,z,r*.382,.059,brass,.78,axis)
 for(let j=0;j<teeth;j++){
  const a=tau*j/teeth
  m.box(x,y+r*Math.cos(a),z+r*Math.sin(a),.032,.014,r*4.23/teeth,alloy,.8,[a,0,0])
 }
}
export function loom(m,x,y,z,n,step,shade=blackWire){
 for(let j=0;j<n;j++){
  const d=j*step
  m.hose([[x,y,z+d],[x-.045,y+.006,z+d],[x-.084,y+.052,z+d*.53],[x-.16,y+.047,z+d*.42]],.005,shade,.43,12,6)
  m.disk(x,y,z+d,.011,.035,ink,.3,'x',8)
 }
}
const blackWire=0x171a21
