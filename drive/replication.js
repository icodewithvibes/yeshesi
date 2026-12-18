import {extended} from './prizes.js'
import {pictureId,validPicture} from './portraits.js'
import {readWrap,validWrap} from './vinyl.js'
import {chassis} from './contact.js'
import {clamp,approach,specs} from './sim.js'

export const seats=7
const integer=(n,hi)=>Number.isSafeInteger(n)&&n>=0&&n<=hi
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const dec=x=>Math.round(x*100)/100
const fine=x=>Math.round(x*1000)/1000
// A build is sent once at admission and with the infrequent roster.
// Per-frame motion packets stay the same size regardless of customization.
const palette=['rims','rimColor','polish','caliper','lamps','fiber','tint','wing','tipFinish','tips','insignia','logo','logoScale','aero']
const defaults=[6,0x999fa8,1,0x90969d,0,0,1,0,1,0x8b959f,1,-1,100,0]
const ceiling=[6,0xffffff,2,0xffffff,3,6,2,2,2,0xffffff,3,0xffffff,122,3]
const inRange=(v,i)=>Number.isInteger(v)&&v>=(i===11?-1:i===12?45:0)&&v<=ceiling[i]
const custom=cfg=>palette.map((key,i)=>{
 const value=key==='aero'?cfg.upgrades?.aero:cfg[key]
 return inRange(value,i)?value:defaults[i]
})
function appearance(payload){
 const a=payload||defaults
 return Object.fromEntries(palette.map((key,i)=>[key,a[i]]))
}
export function card(slot,cfg,profile){
 const [driver,rank,name,picture]=profile
 return [slot,cfg.car,cfg.bodyColor,driver,rank,name,cfg.upgrades?.light||0,cfg.finish||0,cfg.accent??0xffffff,cfg.design||0,cfg.flip??0x5bcade,readWrap(cfg.graphics),cfg.wrapScale??100,custom(cfg),pictureId(picture,driver)]
}
export function validCard(a){
 return Array.isArray(a)&&(a.length===13||(a.length===14||a.length===15&&validPicture(a[14]))&&Array.isArray(a[13])&&a[13].length===palette.length&&a[13].every(inRange))&&validWrap(a[11])&&integer(a[12],160)&&a[12]>=50&&integer(a[0],seats-1)&&integer(a[1],specs.length-1)&&integer(a[2],0xffffff)&&
  typeof a[3]==='string'&&/^[a-z0-9]{8}$/.test(a[3])&&integer(a[4],6)&&typeof a[5]==='string'&&/^[a-zA-Z0-9_]{3,16}$/.test(a[5])&&
  integer(a[6],3)&&integer(a[7],5)&&integer(a[8],0xffffff)&&integer(a[9],9)&&integer(a[10],0xffffff)
}
// Older clients reject a whole room if a graphic id is unknown. Keep
// their original array valid and send newer ids and wrap coverage alongside it
// on admission / roster changes. Motion packets remain unchanged.
export function sendCard(a){
 const art=a[11].map(p=>p[8]?[p[0],p[8]]:extended(p[0])?p[0]:0)
 if(!art[0]&&!art[1])return {row:a}
 const row=a.slice()
 row[11]=a[11].map((p,i)=>art[i]?[0,...p.slice(1,8)]:p)
 return {row,art}
}
export function receiveCard(row,art){
 if(!Array.isArray(art)||art.length!==2||!validCard(row))return row
 const full=row.slice()
 full[11]=row[11].map((p,i)=>{
  if(p[0]||p.length!==8)return p
  const entry=art[i]
  if(extended(entry))return [entry,...p.slice(1)]
  if(!i&&Array.isArray(entry)&&entry.length===2)return [entry[0],...p.slice(1),entry[1]]
  return p
 })
 return validWrap(full[11])?full:row
}
export function actor(a){
 const [slot,id,color,driver,rank,name,light,finish,accent,design,flip,graphics,wrapScale]=a
 return {...chassis(id),...appearance(a[13]),picture:pictureId(a[14],driver),slot,color,driver,rank,name,finish,accent,design,flip,graphics,wrapScale,kit:{weight:1-light*.03},
  x:0,s:0,yaw:0,roll:0,brake:0,v:0,points:0,stream:new Motion(),pending:true}
}
export function pose(o,rank){
 return [dec(o.s),fine(o.x),dec(o.v),dec(o.lat),fine(wrap(o.yaw+o.spin)),fine(o.roll+(o.kick||0)*.61),dec(o.brake),o.points,o.damage>>>0,rank,+(o.jet>.25),+!!o.away,o.age!=null?(o.age-o.crashAt<.68?o.pulse:0):o.pulse||0,fine(o.pitch||0),fine(o.bounce||0)]
}
export function validPose(a){
 return Array.isArray(a)&&a.length===15&&a.every(Number.isFinite)&&integer(a[12],2147483647)&&Math.abs(a[13])<1&&Math.abs(a[14])<1&&Math.abs(a[0])<=1e8&&Math.abs(a[1])<8.5&&
  a[2]>=0&&a[2]<=170&&Math.abs(a[3])<22&&Math.abs(a[4])<4&&Math.abs(a[5])<1&&a[6]>=0&&a[6]<=1&&
  integer(a[7],999999999)&&integer(a[8],4294967295)&&integer(a[9],6)&&integer(a[10],1)&&integer(a[11],1)
}
// A small, timestamped history replaces chasing the latest network position.
// Sender clocks have different origins. Estimate their offset from inter-packet
// spacing and RTT. A late packet must never make the target run backwards.
export class Motion{
 constructor(){
  this.samples=[];this.rx=-1;this.jitter=0;this.lastAt=-1;this.time=-1
 }
 add(p,n,stamp,now,ping,clockOffset){
  if(!Number.isSafeInteger(n)||n<=this.rx||!Number.isFinite(stamp)||stamp<0||stamp>1e12)return false
  const queue=this.samples,last=queue.at(-1)
  if(last&&last.stamp>=stamp)return false
  const measured=Number.isFinite(clockOffset)&&Math.abs(now-stamp-clockOffset)<950
  const offset=measured?clockOffset:now-stamp-clamp(ping*.5,0,145)
  // Never interpolate a regroup through cars between the old and new spot.
  // A correction larger than a car length beyond the integrated motion is
  // a new trajectory. Keep the sequence check and clock estimate intact.
  const span=last?(stamp-last.stamp)*.001:0
  const jump=last&&(Math.abs(p[0]-last.s-span*(p[2]+last.v)*.5)>5.8+span*16||
                     Math.abs(p[1]-last.x-span*(p[3]+last.lat)*.5)>2.5+span*8)
  if(!last||now-this.lastAt>1200||Math.abs(offset-this.offset)>550||jump){
   this.cut=true
   this.offset=offset;this.time=-1;this.jitter=0;this.joined=now;queue.length=0
  }else{
   const err=(now-this.lastAt)-(stamp-last.stamp)
   this.jitter+=.135*(Math.min(140,Math.abs(err))-this.jitter)
   const skew=offset-this.offset
   if(measured)this.offset+=Math.abs(skew)>16?skew:skew*.36
   else this.offset+=clamp(skew*(skew<0?.26:.026),-16,4)
  }
  this.rx=n;this.lastAt=now
  const [s,x,v,lat,yaw,roll,brake,points,damage,rank,jet,away,pulse,pitch,bounce]=p
  this.current={s,x,v,lat,yaw,roll,brake,points,damage,rank,jet,away,pulse,pitch,bounce,stamp}
  queue.push(this.current)
  if(queue.length>10)queue.shift()
  return true
 }
 sample(o,now,dt,relay=false){
  const q=this.samples,b=this.current
  if(!b)return
  // Keep the render clock stable while ping samples converge. An offset
  // update is clock drift, not an instantaneous change to the car's speed.
  if(this.cut||o.stale||o.pending||dt>=.1)this.phase=this.offset
  else{
   const error=this.offset-this.phase
   const rate=(now-this.joined<660&&Math.abs(error)>19?clamp(Math.abs(error)*13,169,630):Math.abs(error)>12?clamp(Math.abs(error)*6,60,320):clamp(Math.abs(error)*1.45,3,17))*dt
   this.phase+=clamp(error,-rate,rate)
  }
  const cursor=now-this.phase
  const wait=clamp((relay?29:12)+this.jitter*.58,12,62)
  const target=Math.max(this.time,cursor-wait)
  this.time=target
  let s,x,v,lat,yaw,roll,pitch,bounce
  if(cursor<b.stamp&&q.length>1){
   let i=q.length-1
   while(i>1&&cursor<q[i-1].stamp)i--
   const a=q[i-1],c=q[i],span=c.stamp-a.stamp,t=clamp((cursor-a.stamp)/span)
   const blend=t*t*(3-2*t),left=span*.001*t*(1-t)*(1-t),right=span*.001*t*t*(1-t)
   s=a.s+(c.s-a.s)*blend+left*a.v-right*c.v
   x=a.x+(c.x-a.x)*blend+left*a.lat-right*c.lat
   v=a.v+(c.v-a.v)*t;lat=a.lat+(c.lat-a.lat)*t
   yaw=a.yaw+wrap(c.yaw-a.yaw)*t;roll=a.roll+(c.roll-a.roll)*t
   pitch=a.pitch+(c.pitch-a.pitch)*t;bounce=a.bounce+(c.bounce-a.bounce)*t
  }else{
   // Advance to the same instant as the camera even during a short gap.
   const age=clamp((cursor-b.stamp)*.001,0,.78),prev=q.at(-2)
   const hz=prev?1000/(b.stamp-prev.stamp):0
   const hit=prev&&b.pulse&&b.pulse!==prev.pulse
   const acc=prev&&!hit?clamp((b.v-prev.v)*hz,-15,13):0
   const turn=prev&&!hit?clamp((b.lat-prev.lat)*hz,-24,24):0
   const ahead=Math.min(.135,age)
   v=Math.max(0,b.v+acc*ahead)
   s=b.s+b.v*age+(v-b.v)*(age-.5*ahead)
   const travel=Math.min(.32,age)
   lat=b.lat+turn*ahead
   x=b.x+b.lat*travel+turn*ahead*(travel-.5*ahead)
   if(age>.22)lat*=clamp((.32-age)*10)
   const arc=clamp((target-b.stamp)*.001,0,.095)
   yaw=b.yaw+(prev&&!hit?clamp(wrap(b.yaw-prev.yaw)*hz,-4,4)*arc:0)
   roll=b.roll+(prev&&!hit?clamp((b.roll-prev.roll)*hz,-.52,.52)*arc:0)
   pitch=b.pitch;bounce=b.bounce
  }
  const first=this.cut||o.pending||o.stale||o.away&&!b.away||dt>.19
  this.cut=false
  o.discontinuous=first
  if(first||Math.abs(s-o.s)>32){
   o.s=s;o.x=x;o.yaw=yaw;o.roll=roll
   o.pitch=pitch;o.bounce=bounce
  }else{
   const predicted=o.s+(v+o.v)*.5*dt,side=o.x+(lat+o.lat)*.5*dt
   const err=s-predicted,dx=x-side
   const k=1-Math.exp(-(relay?10:14)*dt)
   const ky=1-Math.exp(-(relay?16:22)*dt)
   o.s=predicted+clamp(err*k,-dt*23,dt*23)
   o.x=side+clamp(dx*ky,-dt*9,dt*9)
   o.yaw=wrap(o.yaw+wrap(yaw-o.yaw)*(1-Math.exp(-25*dt)))
   o.roll=approach(o.roll,roll,22,dt)
   o.pitch=approach(o.pitch,pitch,26,dt);o.bounce=approach(o.bounce,bounce,26,dt)
  }
  o.x=clamp(o.x,-7.44,7.44);o.v=v;o.lat=lat
  // Brief losses coast with the pack. Once contact would rest on a
  // guess, stop resolving collisions and wait for a fresh position.
  const silence=cursor-b.stamp
  o.uncertain=silence>335
  o.stale=silence>765||now-this.lastAt>760;o.pending=false;o.away=!!b.away
  o.pulse=b.pulse
  o.brake=b.brake;o.damage=b.damage;o.rank=b.rank;o.points=b.points;o.jet=b.jet
 }
}
// Nearby groups keep the compact 17-byte packet. When the group splits,
// use two more bytes for absolute road position, so distant cars cannot
// pile up at the old signed-short limit (1,310.68 m from the host).
export function packTraffic(d,wide=false){
 const stride=wide?19:17
 const a=new Uint8Array(d.traffic.length*stride),v=new DataView(a.buffer)
 let j=wide?2:0
 for(const t of d.traffic){
  if(wide)v.setInt32(j-2,Math.round(t.s*20))
  else v.setInt16(j,clamp(Math.round((t.s-d.s)*25),-32767,32767))
  v.setInt16(j+2,Math.round(t.x*1000));v.setUint16(j+4,Math.round(t.v*100))
  a[j+6]=(t.model&15)<<4|t.color
  v.setInt16(j+7,Math.round(wrap(t.rot+t.spin)*1000))
  a[j+9]=(t.turn+1)|(+!!t.brake<<2)|(t.model&16);v.setUint32(j+10,t.damage)
  v.setUint16(j+14,t.generation&65535)
  v.setInt8(j+16,clamp(Math.round(((t.lat||0)+Math.sin(t.rot)*t.v)*10),-127,127))
  j+=stride
 }
 return btoa(String.fromCharCode(...a))
}
export function unpackTraffic(d,payload,origin,lag,wide=false){
 const stride=wide?19:17,base=d.population??d.traffic.length
 const cap=wide?base+(seats-1)*Math.min(30,base):base
 if(typeof payload!=='string'||payload.length>4*Math.ceil(cap*stride/3))return false
 let s
 try{s=atob(payload)}catch{return false}
 const count=s.length/stride
 if(!Number.isInteger(count)||count>cap||(!count&&base)||(!wide&&count!==base))return false
 const a=new Uint8Array(s.length),v=new DataView(a.buffer)
 for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i)
 // The host may compact its list as stretches meet. Match by car id
 // to retain a pass in progress, its damage, sound and interpolation.
 const prior=wide||d.coverage?new Map():null
 if(prior)for(const t of d.traffic)if(t.synced)prior.set(t.generation,t)
 const next=prior?[]:d.traffic
 for(let i=0;i<count;i++){
  const j=i*stride+(wide?2:0),model=(a[j+6]>>4)|(a[j+9]&16),color=a[j+6]&15,speed=v.getUint16(j+4)/100
  const x=v.getInt16(j+2)/1000,gen=v.getUint16(j+14),side=v.getInt8(j+16)/10
  if(model>=specs.length||color>8||Math.abs(x)>8||speed>105||Math.abs(v.getInt16(j+7))>4000)continue
  const pos=(wide?v.getInt32(j-2)/20:origin+v.getInt16(j)/25)+speed*lag
  const t=prior?prior.get(gen)||{}:next[i]
  if(prior)next.push(t)
  if(!t.synced||t.generation!==gen||model!==t.model||Math.abs(t.s-pos)>22){
   Object.assign(t,chassis(model),{s:pos,x,color,passed:pos<d.s,whoosh:false,min:9,hit:0,drift:0,generation:gen,synced:true})
  }
  t.damage=v.getUint32(j+10);t.v=speed;t.error=pos-t.s
  t.side=side;t.targetX=clamp(x+side*lag,-7.4,7.4);t.since=0
  t.rot=v.getInt16(j+7)/1000;t.brake=+!!(a[j+9]&4)
  const indicator=(a[j+9]&3)-1
  if(t.turn!==indicator)t.blink=d.age
  t.turn=indicator
 }
 if(prior){
  // A corrupt row must not shorten the pool when returning to indexed packets.
  if(next.length!==count)return false
  d.traffic=next;d.coverage=wide
 }
 return true
}
