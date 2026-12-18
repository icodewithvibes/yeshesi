import {fitted} from './fitment.js'
import {pickup} from './pickup.js'
// Planar rigid bodies. Lateral x and distance along the road s are in metres.
// Heading and angular velocity are positive when turning right.
export const mass=[1560,1490,1320,2190,1145,1670,2433,1761,1530,2080,1565,2110,1755,1995,2162,3130,1390,1385,1247]
const widths=[.946,.985,.906,.99,.918,.977,.956,.945,.955,.999,.941,.966,.956,1.025,.975,pickup.width]
const lengths=[2.31,2.29,2.15,2.48,2.04,2.46,2.42,2.434,2.34,2.577,2.302,2.512,2.375,2.286,2.528,pickup.half]
for(const [i,body] of Object.entries(fitted)){widths[i]=body.W;lengths[i]=body.L}
const limit=(x,a,b)=>Math.min(b,Math.max(a,x))
export function chassis(i){
 return {model:i,width:widths[i],half:lengths[i],damage:0,spin:0,spinRate:0,sliding:0,lat:0,contact:0}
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
export function body(car){
 const angle=(car.yaw??car.rot??0)+(car.spin||0),c=Math.cos(angle),s=Math.sin(angle)
 const inv=1/(mass[car.model]*(car.kit?.weight||1)),w=car.width-.021,h=car.half-.055
 return {car,c,s,w,h,inv,inertia:3*inv/(w*w+h*h)}
}
// Local contact rectangle in road coordinates, ordered clockwise from front left.
export function footprint(car){
 const {c,s,w,h}=body(car)
 const corner=(dx,dz)=>[car.x+dx*c+dz*s,car.s+dz*c-dx*s]
 return [corner(-w,h),corner(w,h),corner(w,-h),corner(-w,-h)]
}
function radius(o,x,z){
 return o.w*Math.abs(o.c*x-o.s*z)+o.h*Math.abs(o.s*x+o.c*z)
}
export function edge(car){
 const h=(car.yaw??car.rot??0)+car.spin
 if(h===0)return 8.205-car.width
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
 if(Math.abs(dz)>6.2||Math.abs(dx)>6.2)return null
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
 return {a:delta(A,ax,az,-1),b:delta(B,bx,bz,1),speed,slide,nx,nz}
}
// Remote cars update at display cadence, unlike local traffic at 100 Hz.
// Check the path through a long frame so a fast rear-end collision cannot
// first appear as a side overlap, or miss a car entirely. Skip respawns.
export function saveHull(car){
 if(car.pending||car.stale||car.away){car.lastHull=null;return}
 const prev=car.lastHull??={}
 prev.s=car.s;prev.x=car.x;prev.yaw=car.yaw+car.spin
}
function crossing(car){
 const o=Object.create(car)
 const last=car.lastHull,theta=car.yaw+car.spin-last.yaw
 o.spin=0
 const angle=Math.atan2(Math.sin(theta),Math.cos(theta))
 return t=>{
  o.x=last.x+(car.x-last.x)*t;o.s=last.s+(car.s-last.s)*t
  o.yaw=last.yaw+angle*t
  return o
 }
}
export function betweenFrames(a,b,dt,fresh=true){
 const A=a.lastHull,B=b.lastHull
 if(!fresh||!A||!B||a.discontinuous||b.discontinuous||!dt||
    Math.abs(a.s-A.s)>19||Math.abs(b.s-B.s)>19)return solve(a,b,fresh)
 const x=b.x-a.x,z=b.s-a.s,l=B.x-A.x,h=B.s-A.s
 if(z>6.2&&h>6.2||z< -6.2&&h< -6.2||x>6.2&&l>6.2||x< -6.2&&l< -6.2)return null
 const distance=Math.max(Math.abs(x-l),Math.abs(z-h))
 if(distance<.25)return solve(a,b)
 const steps=Math.min(72,Math.ceil(distance/.24)),left=crossing(a),right=crossing(b)
 for(let j=1;j<steps;j++){
  const t=j/steps
  const hit=solve(left(t),right(t))
  if(!hit)continue
  // The velocities should already have changed for the remaining fraction
  // of the frame. Correct positions once, using the same bounded packet.
  const after=(1-t)*Math.min(.1,dt)
  for(const q of [hit.a,hit.b]){
   q[0]=limit(q[0]+q[2]*after,-4,4)
   q[1]=limit(q[1]+q[3]*after,-5,5)
  }
  return hit
 }
 return solve(a,b)
}
// Temporary visual constraint only. A guest may draw one or two more
// frames with the old velocity before receiving the host impulse. Limit
// overlap at the struck faces without changing either car's simulation,
// transmitted pose, steering, scoring or damage.
export function holdContact(d,o,nx,nz,confirmed=false){
 if(!o||!Number.isFinite(nx)||!Number.isFinite(nz)||Math.abs(nx*nx+nz*nz-1)>.001)return
 const old=o.guard
 if(old&&d.age>=old.at&&d.age<old.until&&!confirmed)return
 const same=old&&old.x*nx+old.z*nz>.9&&d.age>=old.at&&d.age-old.at<.34
 o.guard={x:nx,z:nz,at:d.age,until:d.age+(confirmed?.29:.107),amount:same?old.amount:0,confirmed}
}
export function showContact(d,o,dt){
 const g=o.guard
 if(!g)return
 if(o.uncertain||o.pending||o.stale||o.away||o.discontinuous||d.away||d.age<g.at||
    d.age>g.until+.4||Math.abs(o.s-d.s)>14){o.guard=null;return}
 const {x:nx,z:nz}=g,dx=o.x-d.x,dz=o.s-d.s
 let amount=0
 if(d.age<=g.until){
  const A=body(d),B=body(o)
  const along=dx*nx+dz*nz,across=dx*nz-dz*nx
  const width=radius(A,nz,-nx)+radius(B,nz,-nx)
  // Slide free over the last few cm instead of snagging at a corner.
  const side=limit((width+.085-Math.abs(across))/.19,0,1)
  amount=limit(radius(A,nx,nz)+radius(B,nx,nz)-along-.015,0,1.57+4.63*Math.abs(nz))*side
 }
 // Release gradually if the server saw a clean pass or the cars separate.
 g.amount=Math.max(amount,g.amount-Math.max(.001,dt)*(5+17*Math.abs(nz)))
 if(g.amount<=0){if(d.age>g.until)o.guard=null;return}
 o.s+=nz*g.amount
 o.x=limit(o.x+nx*g.amount,-7.44,7.44)
}
// A corner impact can exceed the tyres' restoring torque. Let angular
// momentum carry the chassis until it can regain grip. A centered impact
// has no lever arm, so it can never trigger a canned spin.
export function unseat(car,q,wet=0){
 const rate=Math.abs(car.spinRate),speed=car.v
 if(rate<2.7||speed<13||q[7]<.098||Math.abs(q[4])<1.7)return
 const water=[0,.12,.24,0,.32][wet]||0
 const rear=limit(-q[6]*.76+Math.abs(q[5])*.4,0,1)
 const free=limit((rate-2.55)*.15+water+.14*rear,.08,.75)
 const k=limit((speed-10)/32,.25,1)
 car.sliding=Math.max(car.sliding,free*k/(car.kit?.grip||1))
}
export function settle(car,dt){
 if(car.spin===0&&car.spinRate===0&&car.sliding===0)return
 if(car.sliding>0){
  const steer=car.steer||0
  const correction=Math.max(0,-Math.sign(car.spinRate)*steer)
  car.sliding=Math.max(0,car.sliding-dt*(1+correction*.76))
  car.spinRate*=Math.exp(-dt*(.86+1.48*correction))
  car.spin+=car.spinRate*dt
  // Lose speed through the contact patches while travelling broadside.
  car.v=Math.max(0,car.v-dt*(2+Math.abs(Math.sin(car.spin))*10.6))
  return
 }
 const base=Math.round(car.spin/(Math.PI*2))*Math.PI*2
 if(base)car.spin-=base
 if(Math.abs(car.spin)>1.28){
  // Pass the point of no return under the car's own angular momentum.
  const advance=car.spin*car.spinRate>0&&Math.abs(car.spin)+Math.abs(car.spinRate)*.45>Math.PI
  if(advance){car.spin+=car.spinRate*dt;car.spinRate*=Math.exp(-dt*.6);return}
  car.spinRate-=dt*(13.5*car.spin+4.6*car.spinRate)
  car.spinRate=limit(car.spinRate,-5.9,5.9);car.spin+=car.spinRate*dt
  return
 }
 car.spinRate-=dt*(32*car.spin+6.6*car.spinRate)
 car.spin+=car.spinRate*dt
}
