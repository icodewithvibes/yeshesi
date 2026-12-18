import assert from 'node:assert/strict'
import {chassis,holdContact,showContact,solve,saveHull,betweenFrames} from '../drive/contact.js'
import {present} from '../drive/pacing.js'
import {Impact} from '../drive/impact.js'
import {Drive} from '../drive/sim.js'
import * as T from '../drive/three.js'

const config={car:10,mode:0,start:0,density:3,flow:1,quality:1,wet:1}
const car=(i,x,s,v=35)=>({...chassis(i),age:1,x,s,yaw:0,roll:0,v,traffic:[],remotes:[]})
let cases=0
for(const model of Array.from({length:19},(_,i)=>i))for(const face of [-1,1])for(const angle of [-.24,0,.24]){
 const a=car(10,0,100,face===1?64:26)
 const b=car(model,0,100+face*6.1,face===1?26:64)
 a.yaw=b.yaw=angle;a.remotes.push(b)
 const c=Math.cos(angle),s=Math.sin(angle)
 saveHull(a);saveHull(b)
 b.s=a.s+face*c*1.56;b.x=face*s*1.56
 const hit=betweenFrames(a,b,.1)
 assert(hit&&hit.speed>15)
 holdContact(a,b,s*face,c*face,true)
 const saved={x:b.x,s:b.s,v:b.v}
 for(const fraction of [0,.007,.0099]){
  let count=0
  const check=()=>{
   const along=face*((b.s-a.s)*c+(b.x-a.x)*s)
   assert(along>=a.half+b.half-.126)
   count++
  }
  present({render:check},a,1,0,1/23,fraction,check,check)
  assert.equal(count,3)
  assert.deepEqual({x:b.x,s:b.s,v:b.v},saved)
  assert.equal(b.damage,0);cases++
 }
 a.age+=.8;showContact(a,b,.04);assert.equal(b.guard,null)
}
const left=car(9,0,0),right=car(0,1.4,0)
holdContact(left,right,1,0)
showContact(left,right,.04)
assert(right.x>1.85&&right.s===0)
right.stale=true;showContact(left,right,.04);assert.equal(right.guard,null)
holdContact(left,right,NaN,1);assert.equal(right.guard,null)
const scene=new T.Scene(),fx=new Impact(scene,null)
const messages=[],d=new Drive(config,(...args)=>messages.push(args))
d.x=0;d.s=10;d.age=10;d.v=55
const other=Object.assign(car(9,.21,14,20),{slot:0})
d.remotes=[other]
const pair=solve(d,other);assert(pair)
d.impulse(pair.a,0)
other.pulse=d.pulse
fx.draw(d,false,460);d.age+=.12;fx.draw(d,false,460)
assert.equal(fx.events.length,1);assert(fx.smoke.geometry.drawRange.count<=9)
assert.equal(messages.filter(([e])=>e==='hit').length,1)
assert.equal(messages.filter(([e])=>e==='nearbyHit').length,0)
d.s+=75;d.age+=.81;other.pulse=0;fx.draw(d,false,460)
assert.equal(fx.events.length,0)
other.pulse=d.pulse+2;other.s=d.s+9;fx.draw(d,false,460)
assert.equal(messages.at(-1)[0],'nearbyHit')
let min=1,max=0
for(let i=0;i<19;i++){
 const v=new Drive({...config,car:i})
 v.hit(18,1,-1.2,false,-1)
 let best=0
 for(let j=0;j<321;j++){
  v.age+=.01;v.suspension(.01)
  best=Math.max(best,v.pushX)
  assert(Math.abs(v.pitch)<.15&&Math.abs(v.kick)<.2&&Math.abs(v.bounce)<.15)
 }
 assert(best>.27&&best<.5)
 min=Math.min(min,best);max=Math.max(max,best)
 assert(Math.abs(v.pushX)+Math.abs(v.pushZ)+Math.abs(v.pushRoll)<.0001)
}
assert(max-min>.06)
console.log('PASS',cases,'contact projections, crossing, separation, expiry, no double plume, bystander audio, 19 suspensions')
