import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readShell,buildHero,chaseOrder,profile} from '../drive/garage.js'

// Count every oriented triangle including duplicates. Sorting is allowed
// to reject work on the GPU, never to remove a real part or reverse winding.
const original=globalThis.fetch
const glass=new Set([11,19,20,27,47,48,49,62,64,90])
let count=0
function inspect(geo){
 const index=geo.index.array,n=geo.attributes.position.count,materials=geo.attributes.shade
 const faces=new Float64Array(index.length/3),layers=[]
 assert(n*n*n<Number.MAX_SAFE_INTEGER)
 for(let i=0;i<index.length;i+=3){
  const a=index[i],b=index[i+1],c=index[i+2]
  const key=faces[i/3]=(a*n+b)*n+c
  if(glass.has(materials.getW(a)))layers.push(key)
 }
 return {faces:faces.sort(),layers}
}
try{
 globalThis.fetch=async path=>new Response(readFileSync(new URL('../'+path,import.meta.url)))
 for(let id=0;id<profile.length;id++){
  const shell=await readShell(id,true)
  for(const aero of [0,3]){
   const geo=buildHero(null,shell,id,{rolling:true,wing:2,rims:id%7,upgrades:{aero}})
   const before=inspect(geo)
   assert.equal(geo,chaseOrder(geo))
   assert.deepEqual(inspect(geo),before)
   const after=geo.index.array.slice()
   chaseOrder(geo);assert.deepEqual(geo.index.array,after)
   count+=before.faces.length
   geo.dispose()
  }
 }
}finally{globalThis.fetch=original}
console.log('PASS',profile.length,'driving bodies, stock and active wings,',count,'triangles, glass and lamp order unchanged')
