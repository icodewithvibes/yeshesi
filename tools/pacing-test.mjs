import assert from 'node:assert/strict'
import {Batch,palette} from '../drive/mesh.js'
import {Budget,reflectionPass,present,sustainedRate,measuredWindow} from '../drive/pacing.js'
import {Distant} from '../drive/distant.js'

const approx=(actual,expected)=>assert(Math.abs(actual-expected)<1e-5,`${actual} vs ${expected}`)

// A single compile hitch in an otherwise 60 Hz window must not make a
// sharp screen blurry. Persistently late frames still lower the workload.
assert(!measuredWindow(4,1263,1171))
assert(!measuredWindow(102,1099,34))
assert(measuredWindow(87,2051,1171))
assert(measuredWindow(8,1280,160))
assert(measuredWindow(66,1100,17))
approx(sustainedRate(31,1100,600),60)
approx(sustainedRate(60,1000,50),60)
approx(sustainedRate(3,1200,500),2/0.7)
approx(sustainedRate(1,400,400),2.5)
for(const [mode,min] of [[1,.6875],[0,.625]]){
 const budget=new Budget(),road={scale:1,economy:false}
 budget.observe(road,mode,49)
 assert.deepEqual(road,{scale:1,economy:true})
 budget.observe(road,mode,49)
 approx(road.scale,.9375)
 for(let i=0;i<25;i++)budget.observe(road,mode,30)
 approx(road.scale,min)
 for(let i=0;i<250;i++)budget.observe(road,mode,60)
 assert.deepEqual(road,{scale:1,economy:false})
 budget.observe(road,mode,20)
 budget.observe(road,2,20)
 assert.deepEqual(road,{scale:1,economy:false})
}

// An occasional long frame, a shader compile and jitter must not activate
// the quick start. Only repeated misses in Chromebook mode can save a hint.
{
 const b=new Budget(),road=()=>({canvasWidth:1366,canvasHeight:768,scale:1,economy:false})
 let data=null,writes=0,record
 const store={getItem:()=>data,setItem:(k,v)=>{data=v;writes++},removeItem:()=>{data=null}}
 for(const [mode,times] of [[1,[1800,105,90,85,34,...Array(15).fill(17)]],[1,Array(9).fill(45)],[1,Array(8).fill(120)],[1,Array.from({length:45},(_,i)=>i%3?33:16)],[2,Array(22).fill(44)],[0,Array(22).fill(44)]]){
  const r=road()
  b.start(r,mode,store)
  for(const t of times)b.opening(r,mode,t)
  assert.deepEqual(r,road())
 }
 for(const hz of [18,23,25,30]){
  const r=road()
  b.start(r,1,store)
  for(let i=0;i<10;i++)b.opening(r,1,1000/hz)
  approx(r.scale,.75);assert(r.economy)
  for(let k=0;k<3;k++)b.observe(r,1,hz)
  assert.equal(data,null)
  b.observe(r,1,60) // break the streak
  for(let k=0;k<8;k++)b.observe(r,1,hz)
  approx(r.scale,.6875)
  assert.equal(writes,1)
  record=JSON.parse(data)
  assert.equal(record.pixels,1366*768)
  const next=road()
  b.start(next,1,store);approx(next.scale,.75)
  for(let n=0;n<8;n++)b.observe(next,1,60)
  approx(next.scale,1)
  assert.equal(data,null);writes=0
 }
 for(const [mode,hint] of [[2,record],[0,record],[1,{...record,pixels:700000}],[1,{...record,time:Date.now()-8*86400000}],[1,{time:'broken'}],[1,null]]){
  data=JSON.stringify(hint)
  const r=road()
  b.start(r,mode,store);assert.deepEqual(r,road())
 }
 const r=road()
 b.start(r,1,{getItem:()=>{throw Error('disabled')},setItem:()=>{throw Error('full')}})
 for(let n=0;n<20;n++)b.observe(r,1,25)
 approx(r.scale,.6875)
 for(let n=0;n<250;n++)b.observe(r,1,60)
 assert.deepEqual(r,road())
}

// Real camera time drives both reflection clocks. A missed deadline may
// delay one view, never force two more scene renders on the same frame.
for(const pair of [[31,30],[31,57],[23,17],[23,32],[57,58],[57,57]]){
 for(const fps of [16,24,30,36,40,47,60,90,120,144,240]){
  const step=1000/fps,last=[0,0],counts=[0,0]
  let now=0
  for(let n=0;n<fps*6;n++){
   now+=step*(n%7===0?1.35:n%7===1?.65:1)
   const pass=reflectionPass(now-last[0],pair[0],now-last[1],pair[1])
   assert(pass>=0&&pass<=2)
   if(pass){
    const j=pass-1
    assert(now-last[j]>pair[j])
    last[j]=now;counts[j]++
   }
   for(let j=0;j<2;j++)assert(now-last[j]<=pair[j]+step*1.36)
  }
  for(let j=0;j<2;j++)assert(counts[j]>.74*6000/(pair[j]+step*2))
 }
}
assert.equal(reflectionPass(-1,31,55,30),2)
assert.equal(reflectionPass(55,31,-1,30),1)
assert.equal(reflectionPass(-1,31,-1,30),0)

// Only temporary render positions may change between ticks. The radar must
// see those same positions and the simulation must survive a thrown render.
const d={s:70,x:1,v:60,lat:-5,traffic:[{s:84,x:2,v:40,rot:0,lat:2}]}
let radar
assert.throws(()=>present({render(){
 assert.deepEqual(radar,[d.s,d.x,d.traffic[0].s,d.traffic[0].x])
 throw new Error('intentional render failure')
}},d,0,0,.016,.005,()=>{radar=[d.s,d.x,d.traffic[0].s,d.traffic[0].x]}),/intentional render/)
assert.deepEqual(radar,[70.3,.975,84.2,2.01])
assert.deepEqual([d.s,d.x,d.traffic[0].s,d.traffic[0].x],[70,1,84,2])

// Two dummy silhouettes with different vertex and index counts. A reuse
// of the larger slot must never leak old triangles into the smaller one.
const simple=[1,2].map(count=>{
 const b=new Batch()
 for(let i=0;i<count;i++)b.face(i,count,0,1,1,0xaabbcc)
 return b.mesh({})
})
const batch=new Distant(simple,{defines:{},uniforms:{}})
const sample=(model,x=1)=>({model,x,color:1,rot:.15,spin:-.05,brake:.37})
let g=batch.geometry,attr=g.attributes
batch.begin()
assert.equal(batch.add({...sample(1),damage:1},-80,0),false)
assert(batch.add(sample(1),-75,-1))
assert(batch.add(sample(0),-110,0))
batch.show()
assert.equal(g.drawRange.count,18)
assert.equal(g.index.array[0],batch.block)
assert.equal(g.index.array[6],0)
assert.equal(attr.vehicleId.array[g.index.array[0]],1)
const matrix=batch.transforms
approx(matrix[2],Math.cos(.1));approx(matrix[3],Math.sin(.1))
approx(matrix[4],(palette[1]>>16)/255)
approx(matrix[5],(palette[1]>>8&255)/255)
approx(matrix[6],(palette[1]&255)/255)
assert.equal(matrix[7],1)
assert.equal(matrix[11],-1);approx(matrix[12],.37)
const positions=attr.position.version,indices=g.index.version
batch.begin();batch.add(sample(0),-111,0);batch.add(sample(1,2),-74,1);batch.show()
assert.equal(g.index.version,indices)
assert.equal(attr.position.version,positions)
assert.equal(matrix[0],2)
assert.equal(matrix[11],1)
batch.begin();batch.add(sample(0),-80,0);batch.add(sample(1),-85,0);batch.show()
assert(g.index.version>indices)
assert.equal(attr.position.version,positions)
assert.equal(g.index.array[0],0)
for(let model of [1,0]){
 batch.begin()
 for(let i=0;i<22;i++)assert(batch.add(sample(model),-80-i,0))
 assert.equal(batch.add(sample(model),-128,0),false)
 batch.show()
 assert.equal(g.drawRange.count,22*(model+1)*6)
 const counts=Array(22).fill(0)
 for(const ref of g.index.array.subarray(0,g.drawRange.count)){
  assert(ref%batch.block<(model+1)*4)
  counts[attr.vehicleId.array[ref]]++
  assert.equal(attr.position.getY(ref),model+.5+(ref%4>1?1:0))
 }
 assert(counts.every(n=>n===(model+1)*6))
}
batch.begin();batch.show()
assert(!batch.mesh.visible)
batch.begin();batch.add(sample(1),-89,1);batch.show()
assert(batch.mesh.visible);assert.equal(g.drawRange.count,12)
console.log('PASS adaptive frame budget, radar / render agreement, traffic batching, order and slot reuse')
