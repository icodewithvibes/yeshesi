import {chassis} from '../drive/contact.js'
import {pickup} from '../drive/pickup.js'
import {buildHero,readShell} from '../drive/garage.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const stockFetch=globalThis.fetch
globalThis.fetch=async path=>new Response(readFileSync(new URL('../'+path,import.meta.url)))
const {half,width}=chassis(15)
const {radius,track,front,rear}=pickup
assert(Math.abs(rear-front-3.635)<1e-6)
for(const lite of [false,true]){
 const shell=await readShell(15,lite)
 const heights=shell.p.filter((_,i)=>i%3===1)
 const lengths=shell.p.filter((_,i)=>i%3===2)
 const widths=shell.p.filter((_,i)=>i%3===0)
 assert(Math.abs(Math.max(...heights)-1.7938)<.002)
 assert(Math.abs(Math.max(...widths)-1.207)<.002)
 assert(Math.abs(Math.min(...widths)+1.207)<.002)
 assert(Math.abs(Math.max(...lengths)-half)<.0003)
 assert(Math.abs(Math.min(...lengths)+half)<.0003)
 assert.equal(width,1.0158)
 for(let rims=0;rims<6;rims++){
  const geo=buildHero(null,shell,15,{rims,wing:rims%3,rolling:false,logoScale:100},lite)
  const {uv,position,normal,shade}=geo.attributes
  for(const buf of [position,normal,shade,uv])assert(buf.array.every(Number.isFinite))
  assert(geo.index.array.every(i=>i<position.count))
  assert(position.count<(lite?8500:50000))
  const wheels=[[],[],[],[]]
  for(let i=0;i<position.count;i++){
   if(uv.getX(i)<3)continue
   const axle=uv.getX(i)-5,sign=Math.sign(uv.getY(i))
   assert(Math.abs(Math.abs(uv.getY(i))-track)<1e-6)
   assert(Math.abs(axle-(axle<0?front:rear))<1e-6)
   const y=position.getY(i)
   assert(Math.hypot(y-radius,position.getZ(i)-axle)<radius+.007)
   wheels[(sign>0?2:0)+(axle>0?1:0)].push(y)
  }
  for(const tire of wheels){
   assert(tire.length>100)
   assert(Math.abs(Math.min(...tire))<.006)
   assert(Math.abs(Math.max(...tire)-radius*2)<.006)
  }
  geo.dispose()
 }
}
globalThis.fetch=stockFetch
console.log('Cyphertruck body bounds, four contact patches, six wheel styles, both meshes and accessories passed')
