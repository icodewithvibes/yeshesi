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
function plateMap(){
 // Four levels share one atlas. The geometry is raised above the billet,
 // with engraved type and a brushed lip, rather than a screen overlay.
 const c=document.createElement('canvas');c.width=768;c.height=576
 const g=c.getContext('2d')
 const steel=g.createLinearGradient(0,0,746,0)
 steel.addColorStop(0,'#222831');steel.addColorStop(.29,'#596069')
 steel.addColorStop(.44,'#313c44');steel.addColorStop(1,'#14171f')
 for(let i=0;i<4;i++){
  const y=144*i
  g.fillStyle=steel;g.fillRect(0,y,768,144)
  g.fillStyle='#f3f7fd';g.font='italic 950 88px Arial'
  g.fillText('YH',29,y+104)
  g.save();g.translate(211,y+32);g.transform(1,0,-.29,1,0,0)
  for(let j=0;j<3;j++){
   g.fillStyle=j<i?'#f2f5ff':'#808c97'
   g.fillRect(j*32,0,21,81)
  }
  g.restore()
  g.fillStyle='#f2f4f8';g.font='bold 71px Arial';g.letterSpacing='5px'
  g.fillText(['SERIES','STAGE I','STAGE II','STAGE III'][i],340,y+97,411)
 }
 const map=new T.CanvasTexture(c);map.anisotropy=4;return map
}
export function componentFinish(U){
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{probe:U.probe,ready:U.probeReady,label:{value:pressureLabel()},tag:{value:plateMap()},torque:{value:0},action:{value:new V()}},
 vertexShader:`
  attribute vec4 finish,moving;
  uniform vec3 action;
  varying vec4 tint;varying vec2 labelUv;
  varying vec3 axis,world,local;
  void main(){
    vec3 point=position,face=normal;
    if(moving.w!=0.){
     // Opposite signs mark the old and incoming hardware. Back out the
     // fasteners before lifting the part. Only rotate belts and fans on
     // a brief bench check as the incoming assembly settles into place.
     float code=abs(moving.w);
     if(code<1.5){
      float turn=moving.w>0.?moving.z*action.z:0.;
      float c=cos(turn),s=sin(turn);
      mat2 m=mat2(c,s,-s,c);
      point.xy=m*(point.xy-moving.xy)+moving.xy;face.xy=m*face.xy;
     }else{
      vec3 direction=code<2.5?vec3(1.,0.,0.):code<3.5?vec3(0.,1.,0.):vec3(0.,0.,1.);
      float gap=moving.w>0.?action.x:action.y;
      gap=clamp(gap*1.29-.26*fract(dot(moving.xyz,vec3(5.,2.,7.))),0.,1.);
      float c=cos(-gap*7.4),s=sin(-gap*7.4);
      vec3 p=position-moving.xyz;
      point=moving.xyz+p*c+cross(direction,p)*s+direction*(dot(direction,p)*(1.-c)+gap*.033);
      face=normal*c+cross(direction,normal)*s+direction*dot(direction,normal)*(1.-c);
     }
    }
    vec4 p=modelMatrix*vec4(point,1.);
    axis=mat3(modelMatrix)*face;world=p.xyz;local=position;tint=finish;labelUv=uv;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`,
 fragmentShader:`
  uniform samplerCube probe;uniform sampler2D label,tag;uniform float ready,torque;
  varying vec4 tint;varying vec2 labelUv;
  varying vec3 axis,world,local;
  void main(){
   vec3 N=normalize(axis),D=normalize(world-cameraPosition);
   if(dot(N,D)>0.)N=-N;
   vec3 R=reflect(D,N);
   float mu=clamp(dot(N,-D),0.,1.);
   vec3 light=normalize(vec3(.29,1.,.61));
   float k=clamp(tint.w,0.,1.);
   float a=.33+.47*max(0.,dot(light,N))+.18*abs(N.x)+.27*max(0.,N.y);
   float edge=pow(1.-mu,3.);
   float line=1./(1.+pow(32.*abs(R.y-.47+.12*R.x),2.));
   float top=1./(1.+pow(22.*abs(R.y-.83-.09*R.z),2.));
   float side=1./(1.+pow(16.*abs(R.x-.43+.18*R.y),2.));
   vec3 env=mix(vec3(.105),textureCube(probe,vec3(-R.x,R.y,R.z)).rgb,ready);
   float bands=.74*line+.58*top+.28*side;
   vec3 color=tint.rgb;
   if(tint.w>3.5){
    vec2 pt=vec2(labelUv.x,(7.-floor(tint.w+.01)+labelUv.y)*.25);
    color=texture2D(tag,pt).rgb;k=.31;
   }else if(tint.w>2.5){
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
   // Overhead strip boxes and crossed side lights. Keep the uncoated
   // face darker, leaving a bright edge even on black crinkle finish.
   float box=1.-smoothstep(.075,.164,abs(R.x-.52*R.y+.32*R.z));
   float ceiling=1.-smoothstep(.14,.29,abs(R.y-.61+.24*R.z));
   float rake=1.-smoothstep(0.,.12,abs(R.x-.33*R.z+.52));
   float polish=clamp(k*1.34-.41,0.,1.);
   float band=.65*ceiling*box+.26*rake+.27*line*side;
   float sweep=1.-smoothstep(.0,.18,abs(local.x+local.z*.46+1.-2.*torque));
   float brush=dot(local,vec3(38.,1580.,2790.));
   float grain=sin(brush)*(1.-smoothstep(.5,3.,fwidth(brush)));
   color*=1.+.061*polish*grain;
   vec3 lamp=vec3(1.,.975,.943);
   vec3 lit=color*a*(1.-.31*k)+env*(.034+.361*k+.223*edge)
       +lamp*(.017+.25*k)*bands+vec3(.084+.06*polish)*edge;
   lit+=vec3(.76,.861,1.)*(band*(.111+.666*polish)+sweep*(.032+.183*polish));
   lit+=color*max(0.,.52-R.y)*k*.169;
   if(tint.w>3.5)lit=mix(lit,color,.62);
   // Contact occlusion tightens the contrast inside the cradle.
   lit*=.74+.26*smoothstep(-.17,.094,local.y);
   gl_FragColor=vec4(lit,1.);
  }`})
}
export class Assembly {
 constructor(){this.movement=[];this.vertices=[];this.normal=[];this.finish=[];this.idx=[];this.uv=[]}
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
  const start=this.vertices.length/3
  this.disk(x,y,z,size*1.27,size*.44,ink,.44,axis,10)
  this.disk(x,y,z,size,size*1.22,alloy,.96,axis,6)
  this.disk(x,y,z,size*.48,size*1.247,iron,.57,axis,6)
  this.movement.push([start,this.vertices.length/3,x,y,z,2+'xyz'.indexOf(axis)])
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
 plaque(x,y,z,width,n,angle=0){
  const height=width*.1875
  this.casing(x,y,z,width+.009,.009,height+.009,alloy,.93,.004,[0,angle,0])
  const g=new T.PlaneGeometry(width,height)
  g.rotateX(-Math.PI/2);g.rotateY(angle)
  this.put(g,x,y+.00491,z,white,4+n)
 }
 rotor(x,y,rate,build){
  const start=this.vertices.length/3
  build()
  this.movement.push([start,this.vertices.length/3,x,y,rate,1])
 }
 // Ruled impeller surface. Twist changes along both the chord and radius.
 // Full blades alternate with shorter splitter vanes in the turbo.
 vane(x,y,z,r0,r1,angle,sweep,width,twist,rise,color,k=.93){
  const vertices=[],idx=[],steps=9
  for(let i=0;i<=steps;i++){
   const t=i/steps,r=r0+(r1-r0)*t
   for(let j=0;j<3;j++){
    const side=(j-1)*.5,theta=angle+sweep*(t*t*.63+.37*t)+side*width*(1.36-.49*t)
    const depth=z+rise*(1-t)**2+twist*side*(.63+.37*t)-.149*twist*side*side
    vertices.push(x+Math.cos(theta)*r,y+Math.sin(theta)*r,depth)
    if(i&&j){
     const a=i*3+j
     idx.push(a-4,a-1,a,a-4,a,a-3)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals()
  this.put(g,0,0,0,color,k)
 }
 mesh(mat,role=0){
  if(!this.vertices.length)return null
  const g=new T.BufferGeometry()
  const moving=new Float32Array(this.vertices.length/3*4)
  if(role)for(const [first,last,x,y,z,mode] of this.movement){
   for(let i=4*first;i<last*4;i+=4){
    moving[i]=x;moving[i+1]=y;moving[i+2]=z;moving[i+3]=mode*role
   }
  }
  g.setAttribute('moving',new T.BufferAttribute(moving,4))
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
