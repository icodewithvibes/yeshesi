import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../drive/three.js'
import {roadBasis} from '../drive/headlights.js'
import {Footprints} from '../drive/footprints.js'
import {fitted} from '../drive/fitment.js'
import {profile} from '../drive/garage.js'

// A fixed piece of asphalt in both road-coordinate systems. Use the same
// two plan bends and crest as the mesh, independent of roadBasis().
function world(s,t,x){
 const a=t*.0072722052,b=t*.01272636,f=(s-t)*.0072722052,g=(s-t)*.01272636
 return new T.Vector3(x+26*(Math.sin(a+f)-Math.sin(a)-f*Math.cos(a))+
  6*(Math.cos(b+g)-Math.cos(b)+g*Math.sin(b)),2.65*(Math.sin(b+g)-Math.sin(b)-g*Math.cos(b)),t-s)
}
const matrix=new T.Matrix4()
let count=0,max=0
for(const start of [0,280,718,840,1266,1727,1960,2940,3451,34484,410920]){
 for(const step of [0,.49,1.86,3.2,5.49,8.67,11.6]){
  roadBasis(matrix,start,start+step)
  for(const gap of [-4,0,3,5,18,30,80,155])for(const x of [-8,-6,-1,0,4,8]){
   const target=start+gap+step
   const a=world(target,start,x),b=world(target,start+step,x).applyMatrix4(matrix)
   const e=b.distanceTo(a)
   max=Math.max(e,max);count++
   assert(e<1e-7)
  }
 }
}
console.log(count,'asphalt positions reprojected, maximum error in metres',max)
const f=new Footprints({})
for(let i=0;i<19;i++){
 const fit=fitted[i]
 f.add(1,0,.1,fit,profile[i],0,0xffddad,.26,false)
 assert(f.head.getX(i)>.4&&f.head.getX(i)<1)
 assert(f.head.getY(i)>.4&&f.head.getY(i)<1.5)
 assert(f.head.getZ(i)>1.6&&f.head.getZ(i)<3)
 if(fit){
  assert(Math.abs(f.fit.getZ(i)-fit.lampZ[1])<.00001)
  assert(Math.abs(f.head.getZ(i)+fit.lampZ[0])<.00001)
 }
}
f.show();assert.equal(f.mesh.geometry.instanceCount,19)
for(const id of [6,7,9,10,11,12,14]){
 const bytes=readFileSync(new URL('../drive/shell'+id+'.bin',import.meta.url))
 const n=bytes.readUInt32LE()
 const rows=new Set(),cols=new Set()
 for(let i=0;i<n;i++){
  const offset=4+i*13
  if(bytes[offset+12]===11&&bytes[offset+9]===255){
   rows.add(bytes[offset+10]);cols.add(bytes[offset+11])
  }
 }
 assert(rows.size>12&&cols.size>12)
}
console.log('19 optic centres, seven curved rear heating grids checked')
