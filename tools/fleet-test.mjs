import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readShell,buildHero,profile,outlets} from '../drive/garage.js'
import {fitted} from '../drive/fitment.js'
import {roadSilhouette} from '../drive/road-cars.js'
import {chassis} from '../drive/contact.js'

// Independent check against the four package measurements in DESIGN.md.
const inches=[
 [189.8,76.5,67.9,114.7],[188.3,74.7,52.4,110.7],[182.3,76.1,48.6,107.2],
 [201,78.3,57.6,120],[178.5,74.8,50.9,96.5],[196.7,76.8,58.6,115.3],
 [185.4,74.6,53.9,109.4],[178.9,80.2,47.7,106.7],[197.7,78.2,56.3,116.5],null,
 [190.75,79.92,47.64,106.3],[183.7,77.17,44.53,110.24],[187.25,80.75,42,105.2]
]
function near(a,b,epsilon=1e-5){
 assert(Math.abs(a-b)<epsilon,'Expected '+a+' to match '+b+' within '+epsilon)
}
const original=globalThis.fetch
globalThis.fetch=async path=>new Response(readFileSync(new URL('../'+path,import.meta.url)))
let checks=0
try{
 for(let id=6;id<inches.length+6;id++){
  if(!inches[id-6])continue
  const d=fitted[id],{width,half}=chassis(id)
  const measures=[2*half,2*width,d.H,d.rear-d.front]
  inches[id-6].forEach((v,i)=>near(measures[i],v*.0254))
  assert.deepEqual(profile[id],[d.L,d.rear,d.W,d.deck,d.tail[1]])
  near(outlets[id],d.tip[0])
  assert(d.plateZ>d.plateBase)
  assert(d.lampZ[0]<d.front&&d.lampZ[1]>d.rear)
  const distant=roadSilhouette(null,id).geometry
  distant.computeBoundingBox()
  assert(distant.index.count/3<1180)
  for(const buf of Object.values(distant.attributes))assert(buf.array.every(Number.isFinite))
  near(distant.boundingBox.max.y,d.H,.002)
  near(distant.boundingBox.min.y,0,.002)
  assert(distant.boundingBox.max.z<=half+.106&&distant.boundingBox.min.z>=-half-.06)
  distant.dispose()
  for(const lite of [true,false]){
   const shell=await readShell(id,lite),kinds=new Set()
   const lo=[Infinity,Infinity,Infinity],hi=lo.map(v=>-v)
   for(let j=0;j<shell.p.length/3;j++){
    const kind=shell.c[4*j+3]
    kinds.add(kind)
    if(kind!==10&&kind!==11)continue
    for(let k=0;k<3;k++){
     const x=shell.p[3*j+k]
     lo[k]=Math.min(x,lo[k]);hi[k]=Math.max(x,hi[k])
    }
   }
   assert(hi[2]>half-.17&&lo[2]<-half+.18)
   near(hi[1],d.H,.086)
   assert(hi[0]>width-.055&&lo[0]<-width+.055)
   for(const k of [10,11,12,13,16])assert(kinds.has(k),'Missing finish '+k+' on '+id)
   if(!lite){
    for(const k of [27,86,87,88])assert(kinds.has(k),'Missing detail '+k+' on '+id)
    assert(shell.uv.some(v=>v===-4),'Interior cutaway missing on '+id)
   }
   for(const rims of lite?[6]:[0,1,2,3,4,5,6]){
    for(const traffic of lite?[true,false]:[false]){
     const rolling=lite
     const wing=rims%3
     const geo=buildHero(null,shell,id,{wing,rims,rolling,logoScale:rims%2?45:122},traffic)
     const {position,normal,shade,uv}=geo.attributes
     assert(position.count<(rolling?15500:91000),'Unexpected vertex count on '+id+' / '+rims+' / '+position.count)
     for(const buf of [position,normal,shade,uv]){
      assert.equal(buf.count,position.count)
      assert(buf.array.every(Number.isFinite))
     }
     assert(geo.index.array.every(v=>v<position.count))
     if(position.count>65535)assert(geo.index.array instanceof Uint32Array)
     const patches=Array.from({length:4},()=>[0,Infinity,-Infinity])
     let lamps=0,badges=0,exhaust=0
     for(let j=shell.p.length/3;j<position.count;j++){
      const mat=shade.getW(j)
      if(mat===19||mat===20){
       const a=mat-19
       near(position.getZ(j),d.lampZ[a])
       near(Math.abs(position.getX(j)),(a?d.tail:d.head)[0],.002)
       lamps++
      }
      if(mat===47||mat===48)badges++
      if(uv.getX(j)<3){
       if(mat===25&&Math.abs(position.getY(j)-(d.outletY??.237))<.107&&position.getZ(j)>d.rear)exhaust++
       continue
      }
      const z=uv.getX(j)-5,hub=uv.getY(j),a=+(z>0)
      near(z,a?d.rear:d.front)
      near(Math.abs(hub),d.track[a])
      const y=position.getY(j),radius=d.radius[a]
      assert(Math.hypot(y-radius,position.getZ(j)-z)<radius+.008)
      const patch=patches[(hub>0?2:0)+a]
      patch[0]++
      patch[1]=Math.min(patch[1],y)
      patch[2]=Math.max(patch[2],y)
     }
     assert.equal(lamps,16)
     assert.equal(badges,traffic?0:id===10?8:12)
     assert.equal(exhaust>0,id!==14)
     patches.forEach(([n,y,top],k)=>{
      assert(n>100);near(y,0,.006);near(top,2*d.radius[k%2],.006)
     })
     geo.dispose();checks++
    }
   }
  }
 }
}finally{globalThis.fetch=original}
console.log('Twelve wheelbases, identity, seat materials, lights, badges, exhausts and four tire contacts passed on '+checks+' builds')
