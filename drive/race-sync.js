import {project,wrapAngle} from './autodromo.js'
import {approach,clamp} from './sim.js'
const quant=n=>Math.round(n*1000)*.001
export const pack=r=>[r.s,r.px,r.pz,r.heading,r.v,r.lat,r.steer,r.rate,r.brake,r.lap,r.reset,r.finish||0,r.penalty,r.shake].map(quant)
export function receive(r,a,stamp,total){
 if(!Array.isArray(a)||a.length!==14||!a.every(Number.isFinite)||!Number.isFinite(stamp)||stamp<=(r.target?.time??-1))return
 const [s,x,z,h,v,side,steer,rate,brake,lap,reset,finish,penalty,shake]=a
 if(s< -17500||s>total+3||Math.abs(x)>2000||Math.abs(z)>2000||Math.abs(h)>3.143||v< -10||v>101||Math.abs(side)>24||Math.abs(steer)>1||
  Math.abs(rate)>5||brake<0||brake>1||!Number.isInteger(lap)||lap<1||lap>4||reset<0||reset>2||
  finish<0||finish>7200||penalty<0||penalty>1000||shake<0||shake>2)return
 const p=project(x,z,s,8)
 if(p.offset>p.right+2||p.offset< -p.left-2||Math.abs(p.u-s)>8||Math.hypot(x-p.x,z-p.z)>32)return
 const last=r.target
 const delta=last?stamp-last.time:0
 const loss=delta>880||!last||reset>1.8||Math.abs(r.s-s)>72
 const accel=loss?0:clamp(1000*(v-last.v)/delta,-47,18)
 const spin=loss?0:clamp(1000*wrapAngle(h-last.h)/delta,-2.42,2.42)
 r.target={x,z,h,s,v,side,steer,rate,brake,lap,reset,penalty,shake,spin,accel,time:stamp,loss}
 r.left=false
 if(finish>0&&s>=total-.01)r.finish=finish
}
export function resolve(r,now,dt){
 const pose=r.target
 if(!pose||r.left)return
 const age=clamp((now-pose.time)*.001,0,.305)
 const t=r.finish?0:age
 const angle=pose.h+pose.spin*t*.5
 const v=pose.v+pose.accel*Math.min(.15,t)
 const d=(pose.v+v)*.5*t
 const x=pose.x+d*Math.sin(angle)+pose.side*t*Math.cos(angle)
 const z=pose.z-d*Math.cos(angle)+pose.side*t*Math.sin(angle)
 if(pose.loss||Math.hypot(x-r.px,z-r.pz)>29){
  r.px=x;r.pz=z;r.heading=angle;pose.loss=false
 }else{
  // Predict through sparse packets, ease the difference only. Applying
  // a low-pass filter to raw positions causes a car-length of lag.
  const h=r.heading+r.rate*dt*.5
  r.px=approach(r.px+dt*(r.v*Math.sin(h)+r.lat*Math.cos(h)),x,23,dt)
  r.pz=approach(r.pz+dt*(-r.v*Math.cos(h)+r.lat*Math.sin(h)),z,23,dt)
  const predicted=r.heading+r.rate*dt
  r.heading=wrapAngle(predicted+wrapAngle(pose.h+pose.spin*t-predicted)*(1-Math.exp(-dt*22)))
 }
 r.v=age>=.3?0:v;r.rotation+=r.v*dt/.354
 r.lat=pose.side;r.steer=pose.steer;r.rate=pose.rate;r.brake=pose.brake
 r.lap=pose.lap;r.reset=pose.reset;r.penalty=pose.penalty;r.shake=pose.shake
 r.pt=project(r.px,r.pz,pose.s+pose.v*t,12)
 r.s=r.pt.u;r.x=r.pt.offset;r.yaw=wrapAngle(r.heading-r.pt.h)
 r.stale=now-pose.time>450
}
