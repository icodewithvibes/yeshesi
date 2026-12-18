import {chassis} from '../drive/contact.js'
import assert from 'node:assert/strict'
import {Drive, lane, specs} from '../drive/sim.js'
const base={start:3,mode:0,density:1,flow:1,grip:0,car:6,wet:0}
const k={gas:1,brake:0,steer:0}
function run(d,n,input=k){for(let i=0;i<n;i++)d.step(.01,input)}
for(let car=0;car<specs.length;car++){
 for(let grip of [0,1]){
  let d=new Drive({...base,car,grip,density:2,mode:1,wet:4})
  for(let i=0;i<9001;i++){
   d.step(.01,{gas:1,brake:i%1579<24?1:0,steer:Math.sin(i*.04)*.65})
   assert.ok(Number.isFinite(d.s)&&Number.isFinite(d.x)&&d.v>=0&&d.v<=specs[car].limit)
   assert.ok(Math.abs(d.x)<7.48)
   assert.ok(d.traffic.every(t=>Number.isFinite(t.x)&&Number.isFinite(t.s)&&t.l>=0&&t.l<4))
  }
  assert.ok(d.done&&d.s>d.start+1300)
 }
}
console.log(specs.length*2,'daily runs passed, both handling modes, all cars, 100 Hz steps')
let d=new Drive(base)
d.traffic=[];d.v=50
run(d,43,{...k,steer:1});run(d,80,{...k,gas:0})
console.log('0.43 s right input, lateral distance',d.x-lane(1),'m')
assert.ok(d.x>lane(1)+2&&d.x<lane(1)+6)
run(d,520,{gas:0,brake:1,steer:0});assert.equal(d.v,0)
function encounter(offset,split=false){
 let events=[],d=new Drive({...base,car:2},(...args)=>events.push(args))
 d.traffic=[];d.v=47;d.x=0
 for(let angle of split?[-1,1]:[1]){
  const t={}
  d.spawn(t,d.s+14,true);Object.assign(t,{l:angle<0?1:2,to:angle<0?1:2,x:angle*offset,v:26,cruise:26,width:.91,half:2.24})
 }
 run(d,115);return [d,events]
}
const [hit]=encounter(0);assert.ok(hit.hits===1&&hit.points===0)
const [near,ev]=encounter(1.94);assert.ok(near.close===1&&ev.some(x=>x[1]==='THREAD'))
const [split,events]=encounter(1.9,true);assert.ok(split.passes===2&&events.some(x=>x[1]==='SPLIT'))
assert.ok(split.combo>near.combo)
run(split,700);assert.equal(split.chain,0)
d=new Drive(base);d.traffic=[]
let t={};d.spawn(t,d.s+61,true);Object.assign(t,{x:lane(1),l:1,to:1});d.beams()
assert.ok(t.to!==t.l&&t.signal>0)
run(d,310,{gas:0,steer:0,brake:0});assert.ok(Math.abs(t.x-lane(1))>3.65)
console.log('Braking, impact, close pass, split, expiration and high-beam yield passed')

import {readFileSync} from 'node:fs'
for(let i=0;i<specs.length;i++)for(const mode of ['shell','traffic']){
 const data=readFileSync(new URL('../drive/'+mode+i+'.bin',import.meta.url)),count=data.readUInt32LE(0)
 assert.ok(count<65536 && count>(i===15&&mode==="traffic"?800:3000))
 const start=4+13*count
 assert.equal((data.length-start)%6,0)
 for(let off=4;off<start;off+=13){
  const height=data.readInt16LE(off+2)/9000
  // The pickup includes bumper trim beyond the 2.842 m body shell.
  assert.ok(height>-.06&&height<2&&Math.abs(data.readInt16LE(off))<11700&&Math.abs(data.readInt16LE(off+4))<(i===15?chassis(i).half*9000+1:25200))
 }
 for(let off=start;off<data.length;off+=2)assert.ok(data.readUInt16LE(off)<count)
}
console.log(specs.length*2,'car meshes passed size, position and triangle index checks')

assert.equal(split.splits,1)
for(let mode of [2,3]){
 const run=new Drive({...base,mode})
 run.age=run.duration-.015
 run.step(.01,k);assert.ok(!run.done)
 run.step(.01,k);assert.ok(run.done)
}
let cruise=new Drive({...base,mode:4})
cruise.age=910;cruise.step(.01,k);assert.ok(!cruise.done)
const cancel=new Drive(base);cancel.traffic=[]
let lead={};cancel.spawn(lead,cancel.s+42,true)
Object.assign(lead,{l:1,to:1,x:lane(1),v:25})
cancel.beams();run(cancel,46,k);assert.ok(lead.move>0)
cancel.x=lane(lead.to);cancel.v=51;lead.s=cancel.s+31
run(cancel,40,{...k,gas:0})
assert.equal(lead.x,lane(1));assert.equal(lead.to,1)
console.log('Split counted once, traffic abort, unscored cruise and both timers passed')
// Releasing the steering earlier stops the old 260 ms overrun. One more
// 10 ms step at the new edge of this gap still clips the second bumper.
for(const frames of [20,26,29,30,33]){
const weave=new Drive({...base,car:9}),scores=[]
weave.traffic=[];weave.x=0;weave.v=50
weave.emit=(type,tag)=>{if(type==='score')scores.push(tag)}
for(const [distance,x] of [[10,-2.2],[34,3.7]]){
 const car={}
 weave.spawn(car,weave.s+distance,true)
 Object.assign(car,{x,l:x<0?1:2,to:x<0?1:2,v:24,cruise:24,width:.92,half:2.2,next:99})
}
run(weave,61);run(weave,frames,{...k,steer:1});run(weave,80)
assert.equal(weave.hits,frames<30?0:1);assert.equal(weave.cuts,frames<30?1:0)
if(frames===26)assert(weave.traffic[1].min>.3&&weave.traffic[1].min<.4)
console.log('Hellcat controlled weave',frames,scores)
}

const impulse=new Drive(base)
impulse.traffic=[]
impulse.impulse([0,0,1,-4,3,-.6,1,1])
run(impulse,12)
assert(impulse.spin>.18&&impulse.kick>0&&impulse.pitch<0)
run(impulse,120)
assert(Math.abs(impulse.spin)<.005&&Math.abs(impulse.kick)<.001)
const dry=new Drive(base),storm=new Drive({...base,wet:4})
for(const d of [dry,storm]){d.traffic=[];d.v=58;run(d,190,{gas:0,steer:0,brake:1})}
assert(dry.v+3<storm.v)
console.log('Crash deflection, recovery and wet braking passed')

for(const grip of [0,1]){
 const d=new Drive({...base,grip,car:9,density:3})
 d.x=0;d.v=52
 let returning=false
 for(let i=0;i<190;i++){
  const prev=d.lat
  run(d,1,{gas:0,brake:0,steer:i<38?1:i<76?-1:0})
  assert(Math.abs(d.lat-prev)<.2)
  if(i===37)assert(d.lat>3)
  if(d.lat<-.3)returning=true
 }
 assert(returning&&Math.abs(d.lat)<.03&&!d.hits)
}
console.log('Late countersteer and key release settled smoothly in both handling modes')
