import assert from 'node:assert/strict'
import {chassis,betweenFrames,saveHull} from '../drive/contact.js'
import {Duo} from '../drive/duo.js'
import {Drive} from '../drive/sim.js'
import {pose,card,actor,validPose,validCard,Motion,packTraffic,unpackTraffic,seats} from '../drive/replication.js'
import {readWrap} from '../drive/vinyl.js'

// Exercise the same hello, roster, control, and pose path as a real channel,
// retaining explicit delivery order so delayed and duplicate messages are safe.
function client(i){
 const graphics=readWrap()
 graphics[0]=[i%2?9:2,119,12,-8,22,86,0xc2a784,1]
 graphics[1][0]=16
 const d=new Drive({car:i?16+i%3:9,mode:0,start:i?1:3,density:1,flow:1,wet:1,light:0,bodyColor:0x202731+i,graphics})
 const ui={
  paused:()=>!!ui.wait,
  start(){ui.wait=false;d.reset()},
  hold(on){ui.wait=on},status(msg){ui.message=msg},
  profile:()=>['driver0'+i,1,'Guest_'+i],
  restore(settings){Object.assign(d.cfg,settings)},
  lost(msg){ui.message=msg}
 }
 return Object.assign(new Duo(d,ui),{code:'74241',host:i===0,ready:true,slot:i===0?0:-1,active:false,epoch:1,rx:-1,seq:0,rosterId:0})
}
const hub=client(0),peer=client(1),pending=[]
function wire(duo){
 const out=[],handlers={}
 const c={
  open:true,out,
  on(type,fn){handlers[type]=fn},
  send(m){out.push(m);pending.push(()=>{if(c.other.open)c.other.receive(structuredClone(m))})},
  receive(msg){handlers.data(msg)},
  close(){this.open=false}
 }
 duo.bind(c)
 return c
}
function flush(){
 let n=0
 while(pending.length){pending.shift()();assert(++n<600)}
}
function connect(p){
 const a=wire(hub),b=wire(p)
 a.other=b;b.other=a
 flush()
 return [a,b]
}
const [hostLink,guestLink]=connect(peer)
assert(hub.active&&peer.active)
assert.equal(peer.d.cfg.start,3)
assert.equal(peer.d.remotes[0].model,9)
assert.deepEqual(hub.d.remote.graphics,peer.cfg.graphics)
assert.deepEqual(peer.d.remote.graphics,hub.cfg.graphics)
assert(hostLink.out.find(p=>p.welcome).roster.every(row=>row[11].every(layer=>layer[0]<=8)))
assert.notEqual(hub.d.x,peer.d.x)
guestLink.out.length=0
// A guest cannot restart the other driver, even with a legacy request.
const hostStart=hub.d.s
hub.d.points=740
hostLink.receive({restart:true,epoch:1})
assert.equal(hub.epoch,1)
assert.equal(hub.d.points,740)
Object.assign(peer.d,{s:hostStart+830,points:822,chain:4})
const travelled=peer.d.s-peer.d.start
peer.restart()
assert.equal(peer.d.s,hostStart+830,'no safe host pose yet')
hub.tick(.01);flush()
peer.tick(.01);flush()
peer.ui.wait=true;peer.hold(true);flush()
assert(hub.ui.wait)
peer.restart();flush()
assert(!hub.ui.wait&&!peer.ui.wait)
assert.equal(peer.epoch,1)
assert.equal(hub.d.points,740)
assert.equal(hub.d.s,hostStart)
assert(Math.abs(peer.d.s-hostStart)<10)
assert.equal(peer.d.s-peer.d.start,travelled)
assert.equal(peer.d.points,822)
assert.equal(peer.d.chain,0)
assert(!guestLink.out.some(m=>m.restart))
hub.restart();flush()
peer.ui.wait=true;peer.hold(true)
flush()
assert(peer.ui.wait&&hub.ui.wait)
assert.equal(peer.epoch,2)
assert.deepEqual(guestLink.out.at(-1),{hold:true,epoch:2})
guestLink.receive({epoch:1,hold:false})
assert(peer.ui.wait)
const packet={epoch:2,n:18,stamp:90,p:pose({...hub.d,s:hub.d.s+3,v:44},1)}
guestLink.receive(packet)
guestLink.receive({...packet,n:17,stamp:94,p:[peer.d.s+55,...packet.p.slice(1)]})
assert.equal(peer.packet.s,hub.d.s+3)
guestLink.receive({...packet,n:19,stamp:88})
assert.equal(peer.rx,18)
assert(!validPose([...packet.p.slice(0,14),Infinity]))
assert(!validPose([1e9,...packet.p.slice(1)]))
guestLink.receive({epoch:2,hold:false})
hub.ui.wait=false
hub.restart();flush()
assert(!peer.ui.wait)
assert.equal(peer.d.remote.stream.samples.length,0)
assert.equal(peer.epoch,3)
guestLink.receive({...packet,n:310})
assert.equal(peer.rx,-1)
const members=[hub,peer]
for(let i=2;i<seats;i++){
 const p=client(i)
 connect(p)
 members.push(p)
}
assert.equal(seats,7)
assert.equal(new Set(members.map(p=>p.d.x+','+p.d.s)).size,7)
for(const c of members){
 assert.equal(c.count,seats)
 assert.equal(c.d.remotes.length,seats-1)
 assert.equal(new Set(c.d.remotes.map(o=>o.driver)).size,6)
}
peer.hold(true);flush()
assert(hub.cars.get(1).away&&!hub.ui.wait)
peer.hold(false);flush()
assert(!hub.cars.get(1).away)
for(const c of members.slice(1))c.post(200)
flush()
hub.tick(.01);hub.post(400);flush()
for(const c of members.slice(1)){
 assert(c.d.traffic.every(t=>t.synced))
 assert(c.d.remotes.every(o=>o.stream.rx>=0))
}
const intruder=client(7)
connect(intruder)
assert.match(intruder.ui.message,/full/i)
assert.equal(hub.count,seats)
// Long gaps in either direction, out-of-order welcomes and a guest-only
// pause used to clear the chain and move the local car back to slot zero.
const parked=members[3],channel=parked.channel,original=parked.d.s
const driverState=()=>['s','x','v','start','chain','combo','points','damage','spin','tank'].map(k=>parked.d[k])
Object.assign(parked.d,{chain:12,combo:7,points:1836,damage:68,spin:.16,tank:.72})
for(const gap of [-102.1,235.1,-7600,16400]){
 parked.d.s=original+gap
 const expected=driverState()
 const lead=parked.cars.get(0)
 const start=performance.now()
 for(let n=1;n<=160;n++){
  const ms=n*20
  lead.stream.add(pose({...hub.d,s:original,v:0},1),lead.stream.rx+1,(lead.stream.current?.stamp??0)+20,start+ms,0)
  parked.tick(.02,start+ms)
  assert.deepEqual(driverState(),expected)
 }
 parked.hold(true);parked.hold(false)
 channel.receive(hostLink.out.find(m=>m.welcome))
 assert.deepEqual(driverState(),expected)
}
parked.d.s=original
flush()
const styled=card(1,{...peer.cfg,wing:2,rims:5,rimColor:0x7c80aa,tips:0x82869c,tint:2,lamps:1,caliper:0xe5aaa5,logo:0x76bed8,logoScale:115,fiber:6,upgrades:{aero:2}},peer.ui.profile())
assert(validCard(styled))
for(const [k,v] of Object.entries({wing:2,rims:5,rimColor:0x7c80aa,tips:0x82869c,tint:2,lamps:1,caliper:0xe5aaa5,logo:0x76bed8,logoScale:115,fiber:6,aero:2}))assert.equal(actor(styled)[k],v)
assert(!validCard([...styled.slice(0,13),[]]))
const earlier=styled.slice(0,13)
assert(validCard(earlier));assert.equal(actor(earlier).rims,6)
styled[13][1]=NaN
assert(!validCard(styled))
const malformed=card(1,peer.cfg,peer.ui.profile())
assert(validCard(malformed))
const corrupt=structuredClone(malformed)
corrupt[11][0][4]=9999
assert(!validCard(corrupt))
hub.drop(hostLink);flush()
assert.equal(hub.count,seats-1)
const replacement=client(1)
connect(replacement)
assert.equal(replacement.slot,1)
assert.equal(hub.count,seats)
for(let i=0;i<3;i++){
 const t=hub.d.traffic[i]
 t.model=16+i;t.turn=i-1;t.rot=.18;t.spin=4.6+i;t.brake=i>0?1:0;t.damage=(0xefef12f1+i)>>>0
}
const traffic=packTraffic(hub.d)
assert(unpackTraffic(replacement.d,traffic,hub.d.s,0))
assert(!unpackTraffic(replacement.d,traffic.slice(4),hub.d.s,0))
assert(atob(traffic).length===17*hub.d.traffic.length)
for(let j=0;j<hub.d.traffic.length;j++){
 const a=hub.d.traffic[j],b=replacement.d.traffic[j]
 assert.equal(a.model,b.model);assert.equal(a.color,b.color)
 assert.equal(a.turn,b.turn);assert.equal(a.damage,b.damage)
 assert(Math.abs(Math.sin(a.rot+a.spin)-Math.sin(b.rot))<.001)
 assert(Math.abs(b.s+b.error-a.s)<=.02001)
}
// Even if a guest pauses long enough to be left far behind, reserve a
// lane with enough closing distance and keep the actual trip meter.
const recovery=client(1),leader=actor(card(0,hub.cfg,hub.ui.profile()))
Object.assign(leader,{pending:false,s:6010,x:-1.99,v:48})
recovery.d.remotes=[leader]
const approaching=recovery.d.traffic[0]
Object.assign(approaching,{s:6031,x:1.99,v:18,rot:0,lat:0})
recovery.slot=1;recovery.d.s+=210.15
recovery.regroup(leader)
assert(Math.abs((recovery.d.s-recovery.d.start)-210.15)<.0001)
assert(Math.abs(recovery.d.x)>4&&recovery.d.s===leader.s)
// Resolve a 100 ms stall at a 120 m/s closing speed. The cars clear
// each other between samples, but the contact still lands on both bumpers.
const fast={...chassis(16),s:0,x:.21,v:138,yaw:0},slow={...chassis(9),s:6,x:0,v:18,yaw:0}
saveHull(fast);saveHull(slow);fast.s+=13.8;slow.s+=1.8
const strike=betweenFrames(fast,slow,.1)
assert(strike?.speed>115&&strike.a[3]<0&&strike.b[3]>0)
assert(strike.a[6]>.9&&strike.b[6]<-.9)
assert(strike.a[7]>0&&strike.b[7]>0)
slow.discontinuous=true
assert.equal(betweenFrames(fast,slow,.1),null)
slow.discontinuous=false;slow.lastHull.x=slow.x=2.65
assert.equal(betweenFrames(fast,slow,.1),null)
const motion=new Motion(),o=actor(malformed)
let error=0,lateral=0,prior
// 60 Hz display, 30 Hz sender, 30-65 ms delay, a drop every 13 packets.
const frames=[]
for(let i=0;i<180;i++){
 const t=i/30
 if(i%13===0)continue
 const p=pose({...peer.d,v:51,s:t*51,x:2*Math.sin(t*2),lat:4*Math.cos(t*2)},1)
 frames.push([p,i,t*1000,t*1000+30+35*Math.sin(i*.91)**2])
}
for(let i=0;i<360;i++){
 const now=i*1000/60
 while(frames.length&&frames[0][3]<=now){
  const [p,n,t]=frames.shift()
  motion.add(p,n,t,now,76,0)
 }
 motion.sample(o,now,1/60)
 if(o.pending)continue
 if(prior!=null)assert(o.s>prior&&o.s-prior<1.45)
 prior=o.s
 error=Math.max(error,Math.abs(o.s-now*.051))
 lateral=Math.max(lateral,Math.abs(o.x-2*Math.sin(now*.002)))
}
assert(error<1.9);assert(lateral<.16)
// A driver regrouped in the next pack must not sweep through or bump
// intervening traffic, even when the new packet falls in the jitter buffer.
const regrouped=pose({...peer.d,v:38,s:490,x:-5.97,lat:0},1)
assert(motion.add(regrouped,200,6000,6002,4,0))
motion.sample(o,6002,.016)
assert(o.discontinuous&&o.s>=490&&o.s<492&&Math.abs(o.x+5.97)<.01)
assert.equal(motion.samples.length,1)
motion.sample(o,6018,.016)
assert(!o.discontinuous)
motion.sample(o,7099,1/60)
assert(o.stale)
console.log('Seven seats, reconnect, safe regroup, restart, pause, epoch ordering, customized cars and packed traffic passed. Simulated peak lateral error',lateral.toFixed(3),'m')
