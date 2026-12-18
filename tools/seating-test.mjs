import assert from 'node:assert/strict'
import * as T from '../drive/three.js'
import {Installation} from '../drive/installation.js'

const car=9
for(const [key,from,to,expected] of [
 ['turbo',1,2,['release','latch']],['boost',0,2,['latch']],['boost',2,0,['release']],
 ['brake',1,2,['release','latch']],['cool',1,2,['release','latch']],['aero',3,0,['release']]
]){
 for(const reduced of [false,true])for(const rate of [18,23,60,165]){
  const road={cfg:{car,caliper:0xdf3523},motion:{matches:reduced},scene:new T.Scene(),U:{}}
  const test=new Installation(road)
  test.mat={uniforms:{torque:{},action:{value:new T.Vector3()}}}
  const events=[]
  test.sound=k=>events.push(k)
  test.show(key,to,from,from)
  for(const [side,part] of [[-1,test.old],[1,test.part]]){
   if(!part)continue
   const a=part.geometry.attributes
   assert.equal(a.moving.count,a.position.count)
   assert(a.moving.array.every(Number.isFinite))
   assert(a.normal.array.every(Number.isFinite))
   const modes=new Set()
   for(let i=0;i<a.moving.count;i++)modes.add(a.moving.getW(i))
   if(key==='cool'||key==='turbo')assert(modes.has(side))
   if(key!=='cool')assert([...modes].some(mode=>side*mode>=2))
  }
  const c=new T.PerspectiveCamera()
  for(let i=0;i<2*rate;i++){
   test.camera(c,0,1/rate);test.beforeDraw()
   assert(test.mat.uniforms.action.value.toArray().every(Number.isFinite))
   if(i>1.55*rate){
    if(test.part){
     assert(test.part.visible);assert(test.part.position.length()<1e-6)
     assert.equal(test.mat.uniforms.action.value.x,0)
    }
    if(test.old)assert(!test.old.visible)
   }
   test.afterDraw()
   assert.equal(road.U.inspection.value.w,0)
  }
  assert.deepEqual(events,reduced?expected.filter(x=>x!=='release'):expected)
  test.clear(true)
  assert.equal(test.group.children.length,0)
 }
}
console.log('48 first fits, swaps and removals from 18 to 165 Hz including reduced motion and audio passed')
