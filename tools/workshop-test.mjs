import assert from 'node:assert/strict'
import {Career} from '../drive/career.js'
import {mount} from '../drive/installation.js'
import {component} from '../drive/components.js'
import {partsCatalog,price,hp,buildStats} from '../drive/upgrades.js'
import {specs} from '../drive/sim.js'
import {fromHSV,toHSV} from '../drive/workshop.js'
const db={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const wallet=new Career(db)
assert.equal(wallet.fit(0,'power',3),false)
assert.equal(wallet.fit(0,'spoof',3),false)
assert.equal(wallet.fit(0,'turbo',-1),false)
wallet.credits=1000000
let total=0,models=0
for(let i=0;i<specs.length;i++){
 for(const p of partsCatalog){
  const m=mount(i,p.key)
  assert.ok(m.anchor.toArray().every(Number.isFinite)&&m.anchor.y>0)
  assert.equal(m.ev,!!specs[i].ev)
  for(let n=0;n<=3;n++){
   const body=component(i,p.key,n,m.ev,0xfa3344,m.radius,m.tire)
   assert.ok(body.vertices.every(Number.isFinite)&&body.finish.every(Number.isFinite))
   assert.ok(body.idx.every(v=>v>=0&&v<body.vertices.length/3))
   if(n)assert.ok(body.idx.length>=6)
   models++
  }
  for(const level of [1,3,0,2,1,3]){
   const prev=wallet.build(i).owned[p.key]||0
   total+=price(p,prev,level)
   assert.equal(wallet.fit(i,p.key,level),true)
   assert.equal(wallet.credits,1000000-total)
  }
  assert.equal(wallet.build(i).owned[p.key],3)
 }
 const stats=buildStats(wallet.build(i).fitted,i)
 assert.equal(stats.horsepower,Math.round(hp[i]*1.19*1.15))
 assert.equal(stats.tank,5.5)
 assert.ok(stats.grip>1&&stats.brake>1&&stats.turn>1&&stats.roll<1)
}
const restore=new Career(db)
assert.deepEqual(restore.garage,wallet.garage)
assert.equal(restore.credits,wallet.credits)
for(let color=0;color<=0xffffff;color+=673)assert.equal(fromHSV(...toHSV(color)),color)
console.log(models+' component meshes, 19 persistent garages, wallet and paint tests passed')
