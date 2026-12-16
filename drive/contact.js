import {fitted} from './fitment.js'
import {pickup} from './pickup.js'
// Planar rigid bodies. Lateral x and distance along the road s are in metres.
// Heading and angular velocity are positive when turning right.
export const mass=[1560,1490,1320,2190,1145,1670,2433,1761,1530,2080,1565,2110,1755,1995,2162,3130]
const widths=[.946,.985,.906,.99,.918,.977,.956,.945,.955,.999,.941,.966,.956,1.025,.975,pickup.width]
const lengths=[2.31,2.29,2.15,2.48,2.04,2.46,2.42,2.434,2.34,2.577,2.302,2.512,2.375,2.286,2.528,pickup.half]
for(const [i,body] of Object.entries(fitted)){widths[i]=body.W;lengths[i]=body.L}
const limit=(x,a,b)=>Math.min(b,Math.max(a,x))
export function chassis(i){
 return {model:i,width:widths[i],half:lengths[i],damage:0,spin:0,spinRate:0,lat:0,contact:0}
}
// Two nibbles per panel (left/right bumper halves and front/rear door sections).
export const dent=(bits,i)=>((bits>>>(4*i))&15)/15
export function crush(car,x,s,force){
 const amount=limit(force,0,1)
 if(amount<.036)return
 const end=Math.abs(s)>.78,first=end?(s>0?0:2):(x<0?4:6)
 const across=end?x:-s*1.65
 for(let i=0;i<2;i++){
  const shift=(first+i)*4,old=car.damage>>>shift&15
  const weight=limit(1+(i?across:-across)*1.22,.03,1)
  const depth=Math.min(15,old+Math.round(amount*15*weight))
  car.damage=((car.damage&~(15<<shift))|(depth<<shift))>>>0
 }
}
function body(car){
 const angle=(car.yaw??car.rot??0)+car.spin,c=Math.cos(angle),s=Math.sin(angle)
 const inv=1/mass[car.model],w=car.width-.021,h=car.half-.055
 return {car,c,s,w,h,inv,inertia:3*inv/(w*w+h*h)}
}
function radius(o,x,z){
 return o.w*Math.abs(o.c*x-o.s*z)+o.h*Math.abs(o.s*x+o.c*z)
}
export function edge(car){
 const h=(car.yaw??car.rot??0)+car.spin
 return 8.205-Math.abs(Math.cos(h))*car.width-Math.abs(Math.sin(h))*(car.half-.28)
}
// Apply a delta once. The guest receives the same, bounded, host-computed impulse.
export function apply(car,q){
 const [dx,ds,dlat,dv,omega,x,s,severity]=q
 car.x+=dx;car.s+=ds
 car.lat=limit(car.lat+dlat,-19,19)
 car.v=limit(car.v+dv,0,car.car?.limit??96)
 car.spinRate=limit(car.spinRate+omega,-5.4,5.4)
 if(severity>0)crush(car,x,s,severity)
}
// Find the shallowest separating axis of both oriented hulls. The midpoint of the
// shared tangent interval gives the moment arm for a bumper or door impact.
export function solve(a,b,fresh=true){
 const dx=b.x-a.x,dz=b.s-a.s
 if(Math.abs(dz)>5.7||Math.abs(dx)>5.4)return null
 const A=body(a),B=body(b)
 let depth=Infinity,nx=0,nz=0
 for(const o of [A,B])for(let j=0;j<2;j++){
  const x=j?o.s:o.c,z=j?o.c:-o.s,d=dx*x+dz*z
  const overlap=radius(A,x,z)+radius(B,x,z)-Math.abs(d)
  if(overlap<=0)return null
  if(overlap<depth){depth=overlap;nx=d<0?-x:x;nz=d<0?-z:z}
 }
 const tx=nz,tz=-nx,offset=dx*tx+dz*tz
 const at=radius(A,tx,tz),bt=radius(B,tx,tz)
 const side=.5*(Math.max(-at,offset-bt)+Math.min(at,offset+bt))
 const along=radius(A,nx,nz)-depth*.5
 const ax=nx*along+tx*side,az=nz*along+tz*side,bx=ax-dx,bz=az-dz
 const armA=az*nx-ax*nz,armB=bz*nx-bx*nz
 const vx=a.lat-b.lat+a.spinRate*az-b.spinRate*bz
 const vz=a.v-b.v-a.spinRate*ax+b.spinRate*bx
 const speed=Math.max(0,vx*nx+vz*nz),slide=vx*tx+vz*tz
 const inv=A.inv+B.inv,k=inv+armA*armA*A.inertia+armB*armB*B.inertia
 const normal=speed*(fresh?1.13:1)/k
 const ta=az*tx-ax*tz,tb=bz*tx-bx*tz
 const friction=limit(slide/(inv+ta*ta*A.inertia+tb*tb*B.inertia),-.32*normal,.32*normal)
 const fx=normal*nx+friction*tx,fz=normal*nz+friction*tz
 const push=Math.max(0,depth-.002)*.96/inv
 function delta(o,x,z,sign){
  const severity=fresh&&speed>.32?limit((speed+.14*Math.min(Math.abs(slide),22))*Math.sqrt(2*o.inv/k)/21,.09,1):0
  return [sign*push*nx*o.inv,sign*push*nz*o.inv,sign*fx*o.inv,sign*fz*o.inv,
    sign*(z*fx-x*fz)*o.inertia,limit((x*o.c-z*o.s)/o.w,-1,1),limit((x*o.s+z*o.c)/o.h,-1,1),severity]
 }
 return {a:delta(A,ax,az,-1),b:delta(B,bx,bz,1),speed,slide}
}
export function settle(car,dt){
 car.spinRate-=dt*(32*car.spin+6.6*car.spinRate)
 car.spin+=car.spinRate*dt
}
