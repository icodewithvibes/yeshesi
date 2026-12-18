import {strict as assert} from 'node:assert'
import {ear,engineRate,TrafficAudio,baseRate,electric} from '../drive/flyby.js'
import {readFileSync} from 'node:fs'
import {specs} from '../drive/sim.js'

const bytes=readFileSync(new URL('../drive/acoustics.ogg',import.meta.url))
assert.equal(bytes.subarray(0,4).toString(),'OggS')
assert(bytes.length>50000&&bytes.length<440000)
const d={x:0,s:42,v:57,lat:0,cfg:{}}
const car={x:2.54,s:52,v:29,rot:0}
const out={}
assert(ear(out,d,car))
assert(out.pitch>1&&out.pan>0)
const pitch=out.pitch
car.x=-car.x
ear(out,d,car)
assert(out.pan<0&&out.pitch===pitch)
car.s=32;ear(out,d,car)
assert(out.pitch<1)
car.v=82;ear(out,d,car)
assert(out.pitch>1)
car.s=200
assert(!ear(out,d,car))
const f1={cfg:{formula:true},px:0,pz:0,v:76,heading:Math.PI/2}
const f2={px:12,pz:-3,v:44,heading:Math.PI/2}
ear(out,f1,f2)
assert(out.pitch>1&&out.pan<0&&Math.abs(out.dz-12)<.01)
for(let id=0;id<specs.length;id++){
 assert.equal(!!specs[id].ev,electric(id))
 for(let i=0;i<139;i++){
  const high=engineRate(i,id,1,1)
  const cruise=engineRate(i,id,1,.1)
  assert(cruise>=high&&high>=1&&cruise<=7)
 }
}
assert.equal(baseRate(20),8640)
assert.equal(baseRate(9),2880)
const param=()=>({setTargetAtTime(v){assert(Number.isFinite(v));this.value=v}})
let stopped=0,started=0
const node=()=>({connect(n){return n},start(){started++},stop(){stopped++},
 gain:param(),frequency:param(),pan:param(),Q:param(),playbackRate:param()})
const motor={ctx:{createBufferSource:node,createBiquadFilter:node,createGain:node,createStereoPanner:node,currentTime:12},bank:{},wet:0,bus:node()}
const mix=new TrafficAudio()
d.traffic=Array.from({length:14},(_,i)=>({...car,model:i,s:d.s+i*3,x:2.51,brake:0}))
d.remotes=[{...car,s:d.s-1,model:9,brake:0},{...car,s:d.s,model:11,pending:true}]
for(let i=0;i<500;i++)mix.tick(motor,d,false,i*.02)
assert.equal(mix.tracks.length,3)
assert(mix.tracks.some(a=>a.ref===d.remotes[0]))
assert.equal(started,9)
d.remotes[0].stale=true
mix.tick(motor,d,false,10)
assert.equal(stopped,3)
d.traffic[0].generation=2
mix.tick(motor,d,false,11)
assert.equal(stopped,6)
motor.wet=1
mix.tick(motor,d,true,12)
assert.equal(stopped,15)
mix.silence(13)
assert.equal(stopped,started)
console.log('PASS passing pitch, left/right, Formula, EVs, voice budget, reuse, stale drivers, respawn and wet tires')
