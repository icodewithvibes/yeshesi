import assert from 'node:assert/strict'
import {Drive,lane} from '../drive/sim.js'
import {chassis,solve} from '../drive/contact.js'
import {advance,signal} from '../drive/traffic.js'
const setup={car:6,mode:0,start:0,density:1,flow:1,wet:1,grip:0}
const d=new Drive(setup)
const car=d.traffic[0]
d.traffic=[car]
Object.assign(car,{x:lane(1),l:1,to:1,s:d.s+47,v:27,cruise:27})
d.v=30
d.beams()
assert.equal(car.turn,1)
assert(car.signal>0)
const step=()=>{d.age+=.01;d.s+=d.v*.01;advance(d,car,.01);car.s+=car.v*.01}
for(let j=0;j<13;j++)step()
assert(Math.abs(car.x-lane(1))<.01,'vehicle moved before the indicator')
for(let j=0;j<170;j++)step()
assert.equal(car.l,2)
const guest={...chassis(11),x:lane(1),s:car.s-19,v:46,yaw:0}
d.remotes=[guest]
assert(!signal(d,car,-1),'cut off a faster closing driver')
guest.away=true
d.x=lane(0)
assert(signal(d,car,-1))
for(let i=0;i<500&&car.move<.07;i++)step()
assert(car.move>=.07)
guest.away=false
for(let i=0;i<250;i++){
 const x=car.x
 guest.s=car.s;guest.v=car.v
 step();assert(Math.abs(car.x-x)<.091,'snapped sideways during abort')
}
assert.equal(car.l,2)
for(const density of [1,2]){
 let passes=0,samples=0,incursions=0
 for(let start=0;start<6;start++){
  const run=new Drive({...setup,density,start})
  const prior=new Map(),ref=run.s
  // Isolate traffic from the pace car, sample six fixed 60-second routes.
  run.driver=()=>{}
  for(let j=0;j<6000;j++){
   run.x=-60;run.s=ref+j*.58;run.v=58;run.step(.01,{})
   for(let i=0;i<run.traffic.length;i++){
    const t=run.traffic[i],a=prior.get(t)
    if(a?.generation===t.generation&&a.l!==t.l&&t.s>run.s&&t.s<run.s+143)passes++
    if(!a||a.generation!==t.generation||a.l!==t.l)prior.set(t,{generation:t.generation,l:t.l})
    if(j%20||t.s<run.s||t.hit||Math.abs(t.drift)>.1)continue
    assert(Number.isFinite(t.s)&&Math.abs(t.x)<7.61&&t.v>=0&&t.v<72)
    samples++
    for(let k=i+1;k<run.traffic.length;k++){
     const b=run.traffic[k]
     if(Math.abs(t.s-b.s)<6.2&&solve(t,b))incursions++
    }
   }
  }
 }
 assert(passes>43)
 assert.equal(incursions,0)
 console.log('Density',density,passes,'visible lane changes in six minutes,',samples,'traffic samples, no overlaps')
}
console.log('Indicator timing, beam request, closing lane, paused guest and smooth lane return passed')
