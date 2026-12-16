import * as T from './three.js'
// Indexed surfaces share one material. The fourth color channel selects shading.
export class Batch {
 constructor(){this.p=[];this.uv=[];this.c=[];this.idx=[]}
 quad(a,b,c,d,col=0xffffff,kind=0,u=1,v=1){
  const i=this.p.length/3
  this.p.push(...a,...b,...c,...d)
  this.uv.push(0,0,u,0,u,v,0,v)
  for(let j=0;j<4;j++)this.c.push((col>>16)/255,((col>>8)&255)/255,(col&255)/255,kind)
  this.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 face(x,y,z,w,h,c,k=0){this.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],c,k)}
 floor(x,y,z,w,l,c,k=0){
  this.quad([x-w/2,y,z+l/2],[x+w/2,y,z+l/2],[x+w/2,y,z-l/2],[x-w/2,y,z-l/2],c,k)
 }
 box(x,y,z,w,h,d,col,k=0){
  const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2
  this.face(x,y,z1,w,h,col,k);this.face(x,y,z0,-w,h,col,k)
  this.floor(x,y1,z,w,d,col,k);this.floor(x,y0,z,-w,d,col,k)
  for(const s of [-1,1]){
   const a=x+s*w/2
   this.quad([a,y0,z+s*d/2],[a,y0,z-s*d/2],[a,y1,z-s*d/2],[a,y1,z+s*d/2],col,k)
  }
 }
 bar(a,b,r,col,k=0,n=5){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const x=new T.Vector3(0,1,0)
  if(Math.abs(axis.y)>.95)x.set(1,0,0)
  x.cross(axis).normalize().multiplyScalar(r)
  const y=new T.Vector3().crossVectors(axis,x)
  let p=(pt,i)=>new T.Vector3(...pt).addScaledVector(x,Math.cos(6.283185*i/n)).addScaledVector(y,Math.sin(6.283185*i/n)).toArray()
  for(let j=0;j<n;j++)this.quad(p(a,j),p(a,j+1),p(b,j+1),p(b,j),col,k)
 }
 mesh(material){
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',this.p,3],['uv',this.uv,2],['shade',this.c,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(this.idx);g.computeVertexNormals()
  const m=new T.Mesh(g,material);m.frustumCulled=false;return m
 }
}
export const palette=[0xb6c4d4,0x303744,0xf3f1ec,0x6b8395,0x952831,0x354269,0x958779,0x182127,0x668687]
export const finishes=[0xc1ceda,0x26303e,0xc32b34,0x2c69be,0xeeeae3]
