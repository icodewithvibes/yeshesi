import assert from 'node:assert/strict'
import {Duo} from '../drive/duo.js'
import {actor} from '../drive/replication.js'
import {present} from '../drive/pacing.js'
// Deterministic asynchronous display clocks. The road driver runs on a
// fixed 10 ms integrator. Its frame callback can be delivered late even
// when two display timestamps are exactly 16.667 ms apart.
let wall=0
Object.defineProperty(performance,'now',{configurable:true,value:()=>wall})
function bench(tx,rx,relay,curve,clocks=1){
 const samples=[],side=[],report=[]
 const lead=13,base=78,origin=3250
 const lane=t=>curve?3*Math.sin(t*.0022):0,lat=t=>curve?6.6*Math.cos(t*.0022):0
 const place=(t,s)=>({s:t*.001*base+s,v:base,x:lane(t),lat:lat(t),yaw:.009*lat(t),spin:0,roll:.008*lat(t),points:0,damage:0,brake:0,traffic:[],remotes:[]})
 const car=place(0,lead)
 const player=new Duo(car,{profile:()=>['00000000',0,'Test']})
 const packets=[]
 let i=0
 const channel={open:true,relay,send(msg){
  if(!msg.p)return
  const transit=(relay?40:10)+Math.sin(1.37*i)**2*(relay?55:22)+(i%49===44?66:0)
  if(++i%19)packets.push([wall+transit,msg])
 }}
 player.links.set(channel,{c:channel,slot:1})
 Object.assign(player,{epoch:1,host:false,active:true,posted:-3000,sentRelay:-3000,seq:0})
 for(let n=1;n<tx*20;n++){
  const t=n*1000/tx+Math.sin(.73*n)*1.1,step=Math.floor(t/10)*10
  wall=t+origin+(tx<30?4:1)+Math.sin(.71*n)**2*(tx<30?8:3)+(n%46===7?11:0)
  Object.assign(car,place(step,lead))
  player.tick(1/tx,t+origin,(t-step)*.001)
 }
 packets.sort((a,b)=>a[0]-b[0])
 const viewer=place(0,0),remote=actor([1,10,0,'00000000',0,'Test'])
 const duo=new Duo(viewer,{profile:()=>['11111111',0,'Second']})
 remote.channel=channel
 viewer.remotes=[remote];duo.cars.set(1,remote)
 const link={c:channel,slot:1,ping:relay?103:34}
 duo.links.set(channel,link)
 Object.assign(duo,{epoch:1,host:true,active:true,posted:Infinity,sentRelay:Infinity})
 let prior=0,last
 for(let n=1;n<rx*20;n++){
  const t=n*1000/rx+.75*Math.sin(.624*n),step=10*Math.floor(t/10)
  const dt=(t-prior)*.001,acc=(t-step)*.001
  viewer.s=step*.001*base
  const current=t+origin+402+(rx<30?3:1)+Math.sin(.39*n)**2*(rx<30?10:3)+(n%52===16?8:0)
  while(packets.length&&packets[0][0]+402<=current){
   const [at,m]=packets.shift()
   wall=at+402
   if(clocks||t>1200)link.offset=402+(clocks===1?0:Math.cos(Math.floor(t/1810)*.84)*6)
   duo.receive(m,link)
  }
  wall=current
  duo.tick(dt,t+origin+402,acc)
  present({render(){
   const gap=remote.s-viewer.s
   if(t>2900&&!remote.pending&&!remote.stale){
    if(last!=null)samples.push(Math.abs(gap-last))
    report.push(Math.abs(gap-lead));side.push(Math.abs(remote.x-lane(t)))
   }
   last=gap
  }},viewer,0,t*.001,dt,acc)
  prior=t
 }
 const q=(a,n=.95)=>+a.sort((a,b)=>a-b)[Math.floor(a.length*n)].toFixed(4)
 assert(samples.length>rx*16)
 return {tx,rx,relay:!!relay,curve:!!curve,clocks,pps:+(i/20).toFixed(1),steps:samples.length,delta95:q(samples),delta99:q(samples,.99),gap95:q(report),lat95:q(side),lat99:q(side,.99)}
}
const data=[]
for(const [tx,rx] of [[60,23],[23,60],[120,24],[19,119],[24,24],[144,60],[60,60]])
 for(const relay of [false,true])for(const clocks of [1,0])data.push(bench(tx,rx,relay,true,clocks))
const field=(key)=>Math.max(...data.map(d=>d[key]))
// One-frame jitter is distinct from the absolute error caused by a biased
// ping estimate. At 78 m/s the 6 ms bias alone can account for 47 cm.
assert(field('delta95')<.024&&field('delta99')<.038)
assert(field('gap95')<.55&&field('lat95')<.15&&field('lat99')<.21)
assert(Math.max(...data.filter(v=>v.clocks).map(v=>v.gap95))<.03)
console.log('mixed displays',data.length,'frames',data.reduce((s,d)=>s+d.steps,0),'step P95',field('delta95'),'P99',field('delta99'),'gap P95',field('gap95'),'side P95',field('lat95'),'P99',field('lat99'))
