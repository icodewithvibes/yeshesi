import assert from 'node:assert/strict'
import {Drive} from '../drive/sim.js'
import {Duo} from '../drive/duo.js'
import {packTraffic,unpackTraffic,seats} from '../drive/replication.js'

// Hold the pace cars outside the collision envelope to measure traffic
// entering and leaving view at repeatable speeds, in metres per second.
function split(speeds,density=1){
 const cfg={car:10,mode:0,start:0,density,flow:1,wet:1,light:0,bodyColor:0x345678}
 const d=new Drive(cfg)
 d.v=speeds[0];d.x=-30
 for(const v of speeds.slice(1))d.remotes.push({s:d.s,x:25,v,half:2.6,lat:0,yaw:0})
 d.driver=dt=>{d.s+=d.v*dt;for(const o of d.remotes)o.s+=o.v*dt}
 return d
}
let samples=0
for(const rates of [[32,78],[78,32],[95,0],[0,95],[58,27],[24,42],[62,95],[120,50],[50,130]]){
 const d=split(rates)
 const cars=[d,...d.remotes]
 let prior=new Set(d.traffic)
 for(let i=1;i<=9000;i++){
  d.step(.01,{})
  if(i%10)continue
  if(d.coverage){
   for(const t of prior)if(!d.traffic.includes(t))
    for(const r of cars)assert(t.s-r.s>475||t.s-r.s< -116,'traffic vanished in view')
   for(const t of d.traffic)if(!prior.has(t))
    for(const r of cars)assert(t.s-r.s>465||t.s-r.s< -116,'traffic appeared in view')
  }
  prior=new Set(d.traffic)
  if(i>1500)for(const r of cars){
   assert(d.traffic.some(t=>t.s>r.s&&t.s-r.s<350),'empty highway at '+(r.s-d.s))
   samples++
  }
 }
}
const empty=split([40,128],3)
for(let j=0;j<1200;j++)empty.step(.01,{})
assert.equal(empty.traffic.length,0)
const h=split([78,36,64,28,58,56,103],2)
const d=new Drive({...h.cfg});d.follower=true
const room=new Duo(h,{})
for(let i=0;i<seats-1;i++)h.remotes.push({s:(i+1)*5800,x:28,v:32+i*5,half:2.6,lat:0,yaw:0})
h.serial=65525
for(let j=0;j<2800;j++){
 h.step(.01,{})
 if(j%9)continue
 const packet=room.snapshot()
 assert(packet.road.length<6000)
 assert(unpackTraffic(d,packet.road,h.s,0,true))
 assert.equal(d.traffic.length,h.traffic.length)
 for(let i=0;i<h.traffic.length;i++){
  const a=h.traffic[i],b=d.traffic[i]
  assert.equal(a.model,b.model)
  assert.equal(a.generation&65535,b.generation)
  assert(Math.abs(a.s-b.s-b.error)<.0251)
 }
}
// A changed list index must not lose a pass, or direct a delayed hit to
// a different body. Bad packets cannot clear a populated road.
const tracked=d.traffic.at(-1)
tracked.min=.26;tracked.whoosh=true
h.traffic.unshift(h.traffic.pop())
const snapshot=room.snapshot()
assert(unpackTraffic(d,snapshot.road,h.s,0,true))
assert.equal(d.traffic[0],tracked)
assert.equal(tracked.min,.26);assert.equal(tracked.whoosh,true)
assert(!unpackTraffic(d,snapshot.road.slice(8),h.s,0,true))
assert(!unpackTraffic(d,'a'.repeat(12000),h.s,0,true))
assert(!unpackTraffic(d,'',h.s,0,true))
const compact=atob(packTraffic({s:h.s,traffic:h.traffic.slice(0,h.population)}))
assert(!unpackTraffic(d,btoa(compact.slice(0,6)+'\xff'+compact.slice(7)),h.s,0))
assert.equal(d.coverage,true)
assert.equal(d.traffic[0],tracked)
const t=h.traffic[0],link={c:{open:true},slot:1,lastTap:0}
Object.assign(room,{active:true,host:true,epoch:4})
room.cars.set(1,{s:t.s,x:t.x})
const x=t.x
room.receive({epoch:4,car:h.traffic.length-1,id:88,gen:t.generation&65535,tap:[.09,0,0,0,0,0,0,0]},link)
assert.equal(t.x,x+.09)
room.links.set(link.c,link)
assert.equal(atob(room.snapshot().t).length,h.population*17)
// Leave the group and transfer the nearby fleet to this driver's AI.
d.s=h.remotes.at(-1).s
d.takeTraffic();d.follower=false
for(let i=0;i<400;i++)d.step(.01,{gas:1,brake:0,steer:0})
assert(d.traffic.length>0&&d.traffic.every(t=>Number.isFinite(t.x+t.s+t.v+t.acc)&&Math.abs(t.s-d.s)<850))
console.log('PASS',samples,'occupied stretches, 7 drivers, long-range traffic, compacting, delayed hit, old client and solo continuation')
