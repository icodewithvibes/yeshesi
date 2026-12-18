// Keep a slot predictable once the turn signal has turned into visible motion.
import assert from 'node:assert/strict'
import {Drive,lane} from '../drive/sim.js'
import {signal,advance} from '../drive/traffic.js'
import {chassis} from '../drive/contact.js'

const base={car:10,mode:0,start:0,density:1,flow:1,wet:1,grip:0}
let cases=0,correction=0
function setup(dir){
 const d=new Drive(base),t=d.traffic[0]
 d.traffic=[t]
 const l=dir>0?1:2
 Object.assign(t,{x:lane(l),l,to:l,rot:0,v:28,cruise:28,next:99,s:d.s+140})
 d.v=28;d.x=lane(l-dir)
 const guest={...chassis(11),x:lane(l+dir),s:t.s-21,v:64,lat:0,yaw:0,stale:true}
 d.remotes=[guest]
 function step(){d.age+=.01;d.s+=d.v*.01;advance(d,t,.01);t.s+=t.v*.01}
 return {d,t,l,guest,step}
}
for(const dir of [-1,1])for(const quick of [false,true]){
 for(const speed of [37,61,102,135])for(const useGuest of [true,false]){
  const {d,t,l,guest}=setup(dir)
  const player=useGuest?guest:d
  Object.assign(player,{x:lane(l),s:t.s-8-(speed-t.v)*.72,v:speed,stale:false})
  assert(!signal(d,t,dir,quick),'late move in front of a pass')
  player.x=lane(l+dir)+dir*3.65;player.lat=-dir*6.8
  assert(!signal(d,t,dir,quick),'failed to reserve lateral entry')
  cases+=2
 }
 for(const entry of [0,.05,.12,.18,.22,.28,.38,.46,.51,.57,.62,.74,.92]){
  const {d,t,l,guest,step}=setup(dir)
  assert(signal(d,t,dir,quick))
  while(t.move<entry)step()
  const at=t.x
  guest.stale=false
  for(let j=0;j<540;j++){
   const was=t.x;guest.s=t.s;guest.v=t.v
   step()
   if(t.to===t.l&&!t.turn)break
   if(entry>=.18)assert(dir*(t.x-was)>=-1e-6,'changed direction in the gap')
   else correction=Math.max(correction,Math.abs(t.x-lane(l)))
  }
  assert.equal(t.l,entry>=.18?l+dir:l)
  assert.equal(t.turn,0)
  if(entry>=.18)assert(dir*(t.x-at)>0)
  cases++
 }
}
assert(correction<.18)
console.log(cases,'merges, both sides, solo and guests. Largest withdrawn move',correction.toFixed(3),'m. No reversals once committed.')
