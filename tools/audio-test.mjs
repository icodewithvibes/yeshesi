// Exercise the original impulse train without needing a browser audio device.
import assert from 'node:assert/strict'
import {Motor} from '../drive/audio.js'
import {specs} from '../drive/sim.js'

let checks=0
for(const sampleRate of [44100,48000]){
 const motor=new Motor(),buffers=[]
 motor.ctx={
  sampleRate,
  createBuffer(channels,n,hz){
   assert.equal(channels,1);assert.equal(hz,sampleRate);assert.equal(n,2*sampleRate)
   const data=new Float32Array(n);buffers.push(data)
   return {getChannelData:()=>data}
  },
  createBufferSource(){return {connect(){},disconnect(){},start(){},stop(){}}}
 }
 for(const [i,car] of specs.entries()){
  if(car.ev)continue
  motor.cylinders(car.voice,i)
  const current=buffers.at(-1),amount=buffers.length
  let square=0
  for(const x of current){
   assert(Number.isFinite(x)&&Math.abs(x)<=1)
   square+=x*x
  }
  assert(square/current.length>.0001)
  motor.cylinders(car.voice,i)
  assert.equal(buffers.length,amount)
  if(amount>1)assert.notDeepEqual(current,buffers.at(-2))
  checks++
 }
 const old=buffers[0]
 motor.cylinders(specs[0].voice,0)
 assert.deepEqual(buffers.at(-1),old)
}
console.log(checks,'engine impulse buffers verified, including sample rates, levels, repeatability and reuse')
