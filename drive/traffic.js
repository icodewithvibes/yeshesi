// Positions and speeds are in metres and m/s. Only the host decides where the
// surrounding drivers go. Perception runs on staggered clocks, dynamics at 100 Hz.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
export const lane=i=>(i-1.5)*3.98
const present=r=>!r.stale&&!r.away&&!r.pending
// Plan one shared stretch of traffic wherever drivers can see each other.
// Farther apart, simulate only the occupied stretches of highway. Never
// recycle a car at the host's rear bumper while a guest is overtaking it.
const back=192,front=592,span=back+front
export function coverRoad(d){
 if(d.age<d.planAt)return
 d.planAt=d.age+.12
 const drivers=[d.s]
 for(const o of d.remotes)if(!o.pending&&Number.isFinite(o.s))
  drivers.push((o.away||o.stale?o.stream?.current?.s:null)??o.s)
 drivers.sort((a,b)=>a-b)
 if(!d.coverage&&drivers[0]>=d.s-32&&drivers.at(-1)<=d.s+94)return
 d.coverage=true
 const ranges=[]
 for(const s of drivers){
  const last=ranges.at(-1)
  if(last&&s-back<=last.end)last.end=s+front
  else ranges.push({begin:s-back,end:s+front})
 }
 // Keep object identities across splits and merges. Cars enter from
 // beyond the windshield or the mirrors, even when a driver stops.
 const cars=d.traffic
 let n=0
 for(const t of cars)for(const r of ranges)if(t.s>=r.begin&&t.s<=r.end){
  cars[n++]=t;break
 }
 cars.length=n
 const limit=d.population+(drivers.length-1)*Math.min(30,d.population)
 const total=ranges.reduce((m,r)=>m+r.end-r.begin,0)
 const step=Math.max(span/d.population,total/limit)
 for(const {begin,end} of ranges){
  let low=end,high=begin,count=0
  for(const t of cars)if(t.s>=begin&&t.s<=end){
   count++;low=Math.min(low,t.s);high=Math.max(high,t.s)
  }
  const target=Math.round((end-begin)/step)
  // A new isolated area can appear when a paused guest resumes far away.
  // Fill the distant road first and leave a clean approach in front.
  const fresh=!count
  for(let i=count;i<target&&cars.length<limit;i++){
   const rear=low-begin>end-high
   const spread=step*(.8+.4*d.rng())
   if(!fresh&&Math.max(low-begin,end-high)<step*.72)break
   const s=fresh?begin+(i+.5)*step:rear?clamp(low-spread,begin+3,begin+38):clamp(high+spread,end-82,end-6)
   if(fresh&&drivers.some(p=>s>p-130&&s<p+184))continue
   d.spawn(null,s,true)
   const t=cars.at(-1)
   if(t.s>end||drivers.some(p=>t.s>p-130&&t.s<p+(fresh?184:486))){
    cars.pop();break
   }
   low=Math.min(low,t.s);high=Math.max(high,t.s)
  }
 }
 // Once together again the original compact packet and pool suffice.
 if(drivers.at(-1)-drivers[0]<24&&cars.length===d.population)d.coverage=false
}
const fleet=[0,2,3,6,2,0,2,3,7,5,2,6,9,2,8,1,4,0,11,10,12,14]
export function driver(d,t,s){
 const rand=d.rng
 let l=rand()*4|0
 // Find space in a different lane first. Avoid spawning an unbroken wall.
 for(let n=0;n<12;n++){
  let best=-1,dist=-1,beside=0
  for(const car of d.traffic)if(car!==t&&Math.abs(car.s-s)<10.5)beside++
  if(beside<2)for(let i=0;i<4;i++){
   const li=(l+i)%4
   let room=55
   for(const car of d.traffic)if(car!==t&&(car.l===li||car.to===li))room=Math.min(room,Math.abs(car.s-s))
   if(room>=31){best=li;dist=room;break}
   if(room>dist){best=li;dist=room}
  }
  if(dist>23){l=best;break}
  s+=9.3
 }
 const model=fleet[rand()*fleet.length|0]
 const pace=rand(),patience=rand(),alert=rand()
 const cruise=(21.6+(3-l)*2.66+pace*8.9-(model===6||model===3?1:0))*[.8,1,1.23][d.cfg.flow]
 return {model,s,l,x:lane(l),to:l,v:cruise,cruise,color:rand()*9|0,
  // A driver who likes to press on still leaves a margin at speed.
  headway:.83+.85*patience+.19*(1-pace),stop:2+rand()*1.8,reaction:.07+.15*alert,
  delay:.81+.84*patience,sweep:1.84+.72*patience+.33*alert,pace,patience,
  cadence:.071+alert*.053,readAt:-1,next:d.age+.32+rand()*3.75,
  wander:rand()*6.28,sway:0,acc:0,target:0,brakeTime:0,front:null,
  requester:null,offer:0,accommodate:0,askAt:0,pressure:0,grace:0,blink:0,after:0,passUntil:0,
  phase:0,moveRate:0,collision:0,returning:false,requested:false,urgent:false,turn:0,signal:0,move:0,rot:0}
}
function danger(t,r,x,seconds){
 if(!present(r))return false
 const dz=t.s-r.s,relative=r.v-t.v
 if(dz< -8-Math.max(0,-relative)*seconds||dz>10+Math.max(0,relative)*seconds)return false
 const forecast=r.x+clamp((r.lat||0)*.36,-2.8,2.8)
 return Math.abs(r.x-x)<2.1||Math.abs(forecast-x)<2.21
}
function busy(d,t,l,seconds){
 const x=lane(l)
 if(danger(t,d,x,seconds))return true
 for(const r of d.remotes)if(danger(t,r,x,seconds))return true
 return false
}
export function clear(d,t,l,quick=false){
 if(l<0||l>3||busy(d,t,l,quick?1.45:2.45))return false
 for(const o of d.traffic){
  if(o===t)continue
  const ds=o.s-t.s
  if(Math.abs(ds)>106||o.l!==l&&o.to!==l&&Math.abs(o.x-lane(l))>2.15)continue
  const relative=Math.sign(ds)*(t.v-o.v)
  const need=(quick?8.8:12.2)+(ds>0?Math.max(0,t.v-18)*.28:0)+Math.max(0,relative)*(quick?1.9:3.05)
  if(Math.abs(ds)<need)return false
 }
 return true
}
// A driver who is already lining up a pass needs the gap to stay put.
// Reserve both sides of a merge and the approaching driver's short-term
// path, including their open escape space between lanes. Headlight requests
// explicitly ask us to move aside and still require a clear destination.
function cutsOff(t,r,l,duration,request){
 if(!present(r))return false
 const gap=t.s-r.s,closing=r.v-t.v
 if(gap< -8||gap>16+Math.max(0,closing)*duration)return false
 const from=lane(t.l),to=lane(l)
 const forecast=r.x+clamp((r.lat||0)*.44,-3.75,3.75)
 const pad=closing>10?3.16:2.31
 if(request&&Math.abs(r.x-from)<1.97&&Math.abs(forecast-to)>2.35){
  // A last-instant flash must not cause a swerve alongside the requester.
  return gap<8+Math.max(0,closing)*.85
 }
 const low=Math.min(r.x,forecast)-pad,high=Math.max(r.x,forecast)+pad
 return Math.max(from,to)>low&&Math.min(from,to)<high
}
function opening(d,t,l,urgent,request,wait){
 if(!clear(d,t,l,urgent))return false
 const time=wait+(urgent?1.27:t.sweep)+.28
 if(cutsOff(t,d,l,time,request))return false
 for(const r of d.remotes)if(cutsOff(t,r,l,time,request))return false
 return true
}
export function signal(d,t,dir,urgent=false,request=false){
 const delay=urgent?(request?.32:.46):t.delay
 if(t.to!==t.l||t.hit>.11||!opening(d,t,t.l+dir,urgent,request,delay))return false
 t.to=t.l+dir;t.urgent=urgent;t.requested=request;t.signal=delay
 t.turn=dir;t.blink=d.age;t.move=t.phase=t.after=0;t.returning=false;t.asking=0
 t.moveRate=1/(urgent?1.24:t.sweep)
 return true
}
// Negotiate a slot. The two neighbours adjust their speeds a little, but
// may never override their own front clearance or braking controller.
function gapOffer(d,t){
 let best=0,score=Infinity,lead,trail
 for(const dir of [1,-1]){
  const l=t.l+dir
  if(l<0||l>3||busy(d,t,l,1.8))continue
  let a=null,b=null
  for(const o of d.traffic){
   if(o===t||(o.l!==l&&o.to!==l))continue
   if(o.s>=t.s&&(!a||o.s<a.s))a=o
   if(o.s<t.s&&(!b||o.s>b.s))b=o
  }
  const front=a?a.s-t.s+(a.v-t.v)*1.5:42,back=b?t.s-b.s+(t.v-b.v)*1.5:42
  const value=15-Math.min(15,front)+11-Math.min(11,back)+.4*(dir<0)
  if(value<score){score=value;best=clamp((front-back)*.22,-4.3,3.8);lead=a;trail=b}
 }
 if(lead){lead.offer=d.age+1.7;lead.accommodate=2.45}
 if(trail){trail.offer=d.age+1.7;trail.accommodate=-2.6}
 t.offer=d.age+.56;t.accommodate=best
}
export function flash(d,r){
 if(r===d){
  if(d.cool>0)return
  d.cool=1.05;d.flash=.51
 }else{
  if(r.beamAt>d.age&&r.beamAt<d.age+2)return
  r.beamAt=d.age+1.05
 }
 let t
 for(const o of d.traffic)if(o.s>r.s+11&&o.s<r.s+134&&Math.abs(o.x-r.x)<2&&(!t||o.s<t.s))t=o
 if(t&&(signal(d,t,1,true,true)||signal(d,t,-1,true,true))){d.emit('yield',t.turn);return}
 if(t&&t.to===t.l){t.asking=2.85;t.requester=r;t.askAt=0;gapOffer(d,t)}
 d.emit('flash')
}
function watch(d,t,r){
 if(!present(r))return
 const ds=r.s-t.s
 if(ds>0&&ds<t.gap&&Math.abs(t.x-r.x)<1.96){t.gap=ds;t.front=r}
 if(ds< -9&&ds> -89&&r.v>t.v+5&&Math.abs(r.x-t.x)<1.78)t.pressure=d.age+.6
}
function sense(d,t){
 t.readAt=d.age+t.cadence
 t.front=null;t.gap=138
 for(const o of d.traffic){
  const ds=o.s-t.s
  if(ds<=0||ds>=t.gap)continue
  if(Math.abs(t.x-o.x)<2.11||t.to===o.l||o.to===t.l&&o.move>.18){
   t.gap=ds;t.front=o
  }
 }
 watch(d,t,d)
 for(const o of d.remotes)watch(d,t,o)
 const f=t.front,dist=t.gap,closing=f?t.v-f.v:0
 const crisis=f&&(f.hit>.05||Math.abs(f.spin)>.24||f.v<11&&closing>9)
 const cruising=t.cruise+(t.offer>d.age?t.accommodate:0)+.71*Math.sin(t.wander+d.age*.31)
 const want=t.stop+4.8+t.v*t.headway
 // Time headway with a closing-speed term. Avoid the sudden speed snaps
 // caused by copying the lead car's velocity inside a fixed distance.
 let accel=clamp((cruising-t.v)*.81,-3.6,1.63+t.pace*1.44)
 if(f){
  const free=Math.max(.1,dist-t.half-f.half-t.stop)
  const brake=closing>0?closing*closing/(2*free):0
  const following=.32*(dist-want)-.94*closing
  accel=Math.min(accel,Math.max(following,-3.1-2.2*t.pace))
  if(brake>1.5||closing>4&&free<closing*(t.reaction+.64))accel=Math.min(accel,-brake*1.17)
  if(free<1.2&&closing>0)accel=-10
 }
 t.front=null
 t.target=clamp(accel,-11,3.2)
 if(t.l!==t.to||t.hit>0||t.asking>0||t.after>0||Math.abs(t.drift)>.37)return
 if(crisis&&dist<108&&dist>14&&d.age>=t.grace){
  t.grace=d.age+.49
  if(signal(d,t,-1,true)||signal(d,t,1,true))return
 }
 if(d.age<t.next)return
 t.next=d.age+.64+1.21*t.patience
 const tight=f&&dist<want+18+Math.max(0,closing)*2.86&&f.v<t.cruise-1
 if(tight&&(signal(d,t,-1)||t.l===0&&dist<29&&signal(d,t,1))){
  t.passUntil=d.age+5;return
 }
 // Move out after a pass, clear a faster car, or settle in a lane that
 // matches the driver's desired pace. Resist swapping lanes back and forth.
 const leaving=t.pressure>d.age&&t.l<3
 if((leaving||d.age>t.passUntil&&t.l<3&&dist>want&&t.cruise<34-t.l*2.65&&d.rng()<.29)&&signal(d,t,1))return
 if(!tight&&t.l>0&&t.cruise>33-t.l*2.1&&d.rng()<.19)signal(d,t,-1)
}
const ease=u=>u*u*u*(10+u*(-15+6*u))
function lateral(d,t,dt){
 if(t.signal>0){
  t.x+=clamp(lane(t.l)-t.x,-dt*.72,dt*.72)
  t.signal-=dt
  if(t.signal<=0&&!opening(d,t,t.to,t.urgent,t.requested,0)){
   t.to=t.l;t.turn=0;t.after=.25;t.next=d.age+2.7;t.urgent=t.requested=false
  }
  return
 }
 // Only withdraw during the initial centimetres. After commitment, finish
 // the advertised lane change at its original rate. A correction from
 // the middle of the gap would steer straight back at a passing driver.
 if(!t.returning&&t.move<.15&&busy(d,t,t.to,1.52)){
  t.returning=true;t.phase=0;t.startX=t.x;t.returnTime=.292+.56*t.move
  t.slope=clamp(Math.tan(t.rot)*t.v,-.67,.67)*t.returnTime
  t.turn=0
 }
 const old=t.x
 if(t.returning){
  t.phase=Math.min(1,t.phase+dt/t.returnTime)
  const u=t.phase
  t.x=t.startX+(lane(t.l)-t.startX)*u*u*(3-2*u)+u*(1-u)*(1-u)*t.slope
 }else{
  t.move=Math.min(1,t.move+dt*t.moveRate)
  t.x=lane(t.l)+t.turn*3.98*ease(t.move)
 }
 t.rot+=(Math.atan2((t.x-old)/dt,Math.max(14,t.v))-t.rot)*Math.min(1,dt*25)
 if(t.move===1||t.returning&&t.phase===1){
  if(t.returning)t.to=t.l
  t.l=t.to;t.x=lane(t.l);t.move=t.rot=0;t.after=.26;t.returning=t.urgent=t.requested=false;t.next=d.age+3.64+d.rng()*3.75
 }
}
export function advance(d,t,dt){
 if(d.age>=t.readAt)sense(d,t)
 if(!t.asking&&t.requester)t.requester=null
 if(t.asking>0&&t.l===t.to){
  t.asking-=dt
  if(t.asking<=0||!present(t.requester)||t.s-t.requester.s<7)t.asking=0
  else if(d.age>=t.askAt){
   t.askAt=d.age+.095
   if(signal(d,t,1,true,true)||signal(d,t,-1,true,true))d.emit('yield',t.turn)
   else gapOffer(d,t)
  }
 }
 const delta=t.target-t.acc,jerk=delta<0?(t.target< -5.6?73:10):6.7
 t.acc+=clamp(delta,-jerk*dt,jerk*dt)
 t.v=Math.max(0,t.v+t.acc*dt)
 if(t.acc< -1.46)t.brakeTime=d.age+.34
 t.brake=+(t.brakeTime>d.age||t.brake&&t.acc<-.48||t.v<.75)
 if(t.to!==t.l)lateral(d,t,dt)
 else if(t.after>0){t.after-=dt;if(t.after<=0)t.turn=0}
 // Very small within-lane drift, strongest for relaxed drivers. Independent
 // from the damped contact displacement which is applied after this step.
 const aim=t.l===t.to&&d.age>t.next-1.4?(.038+t.patience*.066)*Math.sin(t.wander+d.age*.75):0
 const prior=t.sway
 t.sway+=(aim-t.sway)*Math.min(1,dt*1.9)
 if(t.l===t.to)t.x+=t.sway-prior
 else t.sway=0
}
