import assert from 'node:assert/strict'
import {Steering} from '../drive/input.js'
function frame(s,t,n,left=0){
 const count=s.steps(n*.01+left)
 assert.equal(count,n)
 const ticks=[]
 for(let i=count-1;i>=0;i--)ticks.push(s.sample(t-10*i))
 return ticks
}
for(let i=1;i<=10;i++)for(const residual of [0,1e-12,-1e-12,.0099999]){
 const s=new Steering()
 s.key("ArrowRight",true,100)
 assert.equal(frame(s,100,i,residual).at(-1),1)
}
let samples=0,previouslyMissed=0
for(const hz of [22,23,24,25,30,41,60,90]){
 const elapsed=1000/hz,n=Math.floor(elapsed/10)
 for(const delay of [0,3,8,12,16,22,30]){
  for(let age=0;age<elapsed;age+=.5){
   const axis=new Steering()
   const at=500-age,excess=elapsed-n*10
   axis.key('KeyD',true,at)
   const values=frame(axis,500,n,excess*.001)
   assert.equal(values[n-1],1)
   if(at>500-delay-excess)previouslyMissed++
   axis.key('ArrowLeft',true,501)
   assert.equal(frame(axis,500+elapsed,n).at(-1),-1)
   axis.key('ArrowLeft',false,500+elapsed+.1)
   assert.equal(frame(axis,500+elapsed*2,n).at(-1),1)
   axis.key('KeyD',false,500+elapsed*3)
   assert.equal(frame(axis,500+elapsed*3,n).at(-1),0)
   samples++
  }
 }
}
const s=new Steering()
s.key('KeyA',true,4);s.key('KeyA',false,6)
assert.deepEqual(frame(s,80,4),[-1,0,0,0])
s.key('KeyD',true,89);s.key('KeyD',true,95)
assert.deepEqual(frame(s,120,4),[1,1,1,1])
s.key('KeyD',false,124);s.key('KeyA',true,128)
assert.deepEqual(frame(s,164,4),[-1,-1,-1,-1])
s.clear();assert.deepEqual(frame(s,211,4),[0,0,0,0])
console.log('Steering reached the next simulated frame for',samples,'held-key timings including',previouslyMissed,'after the old sample deadline. Pulses, chords, release and focus reset passed.')
