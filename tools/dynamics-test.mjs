import {Drive,specs} from '../drive/sim.js'
import assert from 'node:assert/strict'
let off=[]
for(let car=0;car<specs.length;car++){
 const d=new Drive({car,grip:0,start:3,mode:0,wet:0,density:3,flow:1,manual:0})
 Object.assign(d,{v:0,gear:1,rpm:940,load:0,cut:0})
 let a,b
 for(let i=1;i<=10000;i++){
  d.step(.01,{gas:1,steer:0,brake:0})
  if(d.car.ev)assert(d.gear===1&&!d.flare)
  if(d.v>=26.8224&&!a)a=i/100
  if(d.v>=44.704&&!b)b=i/100
  if(d.v===d.car.limit)break
 }
 const top=d.v
 d.v=31.2928;d.load=0;d.cut=0
 const s=d.s
 for(let i=0;i<600&&d.v>0;i++)d.step(.01,{gas:0,steer:0,brake:1})
 let stop=(d.s-s)/.3048
 console.log(specs[car].name,a,b,stop.toFixed(1),top.toFixed(1),d.tune.slice(0,3))
 if(!(Math.abs(d.tune[0]-a)<=.08&&Math.abs(d.tune[1]-b)<=.12&&Math.abs(d.tune[2]-stop)<=2&&Math.abs(top-d.car.limit)<.1))off.push(car)
}
assert.deepEqual(off,[])
