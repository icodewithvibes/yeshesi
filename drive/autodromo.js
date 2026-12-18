import * as T from './three.js'
import {monza} from './monza.js'
import {clamp,mod} from './sim.js'

export const length=5793,segments=2400,step=length/segments
export const halfWidth=6.52
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const distance=(a,b)=>mod(a-b+length*.5,length)-length*.5
const smooth=t=>t*t*(3-2*t)
const ramp=(s,a,b,w)=>smooth(clamp(Math.min((s-a)/w,(b-s)/w)))
// The centre line is geographic. Height, banking, grip and run-off are
// gameplay approximations. Render and collision consume the same survey.
export const at=(p,x,y=0,d=0)=>[p.x+p.c*x+p.s*d,p.y-p.bank*x+y+p.grade*d,p.z+p.s*x-p.c*d]
const hills=s=>{
 const u=s/length*6.283185307
 return 3.6*Math.sin(u-.96)-1.73*Math.sin(2*u-.61)+.73*Math.sin(4*u+.24)+.45*Math.sin(7*u)
}
let path
const get=i=>path[mod(i,segments)]
export function survey(){
 if(path)return path
 const values=monza.map(([x,z])=>new T.Vector3(x,0,z))
 for(const p of values)if(p.x<55&&p.z<378.28&&p.z> -608.67)p.x=53.04-(p.z+608.68)*93.02/986.97
 const course=new T.CatmullRomCurve3(values,true)
 course.arcLengthDivisions=segments*4;course.updateArcLengths()
 const samples=course.getSpacedPoints(segments),scale=length/course.getLength()
 // Constant-distance resampling avoids joint kinks between sparse GPS knots.
 path=samples.slice(0,segments).map((p,i)=>{
  const a=samples[mod(i-1,segments)],b=samples[(i+1)%segments]
  const h=Math.atan2(b.x-a.x,a.z-b.z),u=i*step
  return {u,x:p.x*scale,z:p.z*scale,h,c:Math.cos(h),s:Math.sin(h),y:hills(u),grade:(hills(u+1)-hills(u-1))*.5}
 })
 for(let i=0;i<segments;i++){
  const p=path[i]
  const bend=n=>wrapAngle(get(i+n).h-get(i-n).h)/(step*2*n)
  p.bend=bend(2)
  p.bank=clamp(bend(9)*1.74,-.048,.048)
  const turn=Math.abs(.5*p.bend+.5*bend(5))
  p.radius=1/Math.max(.0001,Math.abs(p.bend))
  p.safe=p.limit=Math.min(99,Math.sqrt(15.7/Math.max(.001,turn-.0038)))
  p.lane=clamp(bend(5)*231,-3.32,3.32)
 }
 for(let i=segments*2-1;i>=0;i--){
  const p=get(i),v=get(i+1).safe
  p.safe=Math.min(p.safe,Math.sqrt(v*v+step*2*(16.7+.0029*v*v)))
 }
 for(let i=0;i<segments;i++){
  const p=path[i]
  const u=p.u,dist=distance(u,0)
  const curves=[
   [593,638,1],[642,696,-1],[778,856,1],[932,1460,1],
   [1810,1856,-1],[1858,1914,1],[2162,2325,1],[2522,2629,1],
   [3595,3676,-1],[3680,3795,1],[3809,3886,-1],[4799,5224,1]
  ]
  const inside=curves.find(([a,b])=>u>a&&u<b)
  p.kerb=inside?.[2]||0
  const before=get(i+20).bend,after=get(i-20).bend
  p.line=clamp(p.lane-(before+after)*112,-3.71,3.71)
  p.run=Math.max(ramp(u,504,813,65),ramp(u,1680,1980,82),ramp(u,2050,2420,110),ramp(u,2430,2710,71),ramp(u,3500,4000,103),ramp(u,4630,5260,137))
  p.pit=ramp(dist,-397,400,95)
  for(const side of [-1,1]){
   let width=14+p.run*12+1.17*Math.sin(.015*u+side*.24)
   if(side===1)width+=(8.45-width)*p.pit
   else width+=(11.8-width)*p.pit
   for(let n=-19;n<=19;n++){
    const q=get(i+n)
    if(q.bend*side>0)width=Math.min(width,Math.max(9.45,q.radius*.81)+.41*Math.abs(n)*step)
   }
   p[side===1?'right':'left']=width
  }
  p.paint=p.kerb||((Math.abs(before)>.007||Math.abs(after)>.007)?Math.sign(-before-after):0)
 }
 return path
}
export function sample(s){
 if(!path)survey()
 const j=mod(s,length)/step,i=Math.floor(j),t=j-i,a=get(i),b=get(i+1)
 const h=a.h+wrapAngle(b.h-a.h)*t
 return {u:s,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,h,c:Math.cos(h),s:Math.sin(h),
  y:a.y+(b.y-a.y)*t,grade:a.grade+(b.grade-a.grade)*t,bank:a.bank+(b.bank-a.bank)*t,
  bend:a.bend+(b.bend-a.bend)*t,limit:a.limit+(b.limit-a.limit)*t,safe:a.safe+(b.safe-a.safe)*t,
  lane:a.line+(b.line-a.line)*t,run:a.run,kerb:a.kerb,paint:a.paint,pit:a.pit,
  left:a.left+(b.left-a.left)*t,right:a.right+(b.right-a.right)*t}
}
// Estimate track coordinates after the car has actually moved in world
// space. s and x inform lap timing and surface grip, never steering.
export function project(x,z,prior,reach=6){
 const seed=Math.round(prior/step)
 let score=Infinity,where=prior
 for(let k=seed-reach;k<=seed+reach;k++){
  const a=get(k),b=get(k+1),dx=b.x-a.x,dz=b.z-a.z,rx=x-a.x,rz=z-a.z
  const t=clamp((rx*dx+rz*dz)/(dx*dx+dz*dz))
  const d=(rx-dx*t)**2+(rz-dz*t)**2
  if(d<score){score=d;where=(k+t)*step}
 }
 // A chord's perpendicular and the smoothed road normal differ under
 // high curvature. Refine against that same normal so kerbs, track limits
 // and the starting grid agree even in the two tight chicanes.
 let p=sample(where)
 for(let n=0;n<3;n++){
  const error=(x-p.x)*p.s-(z-p.z)*p.c
  if(Math.abs(error)<.006)break
  const i=Math.floor(where/step),a=get(i),b=get(i+1)
  const across=(x-p.x)*p.c+(z-p.z)*p.s
  const derivative=((b.x-a.x)*p.s-(b.z-a.z)*p.c-across*wrapAngle(b.h-a.h))/step
  // Keep nearest-chord projection on the far side of a bend's centre.
  if(derivative<.26||Math.abs(error)>1.34)break
  where+=clamp(error/derivative,-1,1)
  p=sample(where)
 }
 p.offset=(x-p.x)*p.c+(z-p.z)*p.s
 return p
}
