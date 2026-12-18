import assert from 'node:assert/strict'
import {gt,slot,pilot,roll,contact,place,recover} from '../drive/formula.js'
import {length,wrapAngle,sample,at,project} from '../drive/autodromo.js'
import {pack,receive,resolve} from '../drive/race-sync.js'
assert.equal(gt.length,4)
assert.equal(length,5793)
const straight={steer:0,gas:1,brake:0}
for(const type of gt.keys()){
 const r=slot({type},0),a=r.heading
 for(let i=0;i<990;i++)roll(r,straight,.01)
 assert(Math.abs(wrapAngle(r.heading-a))<1e-6,'automatic steering detected')
 for(let i=0;i<510&&!r.hit;i++)roll(r,straight,.01)
 assert(r.hit&&r.off>0&&r.lastClean<r.s,'missing the turn should reach the run-off')
 const mark=r.lastClean
 recover(r)
 assert(r.reset>1&&r.s===mark&&r.v===0)
 for(let i=0;i<150;i++)roll(r,{steer:0,brake:1,gas:0},.01)
 assert(r.s<mark&&r.v< -1,'reverse after stopping')
}
const base=slot({type:0},0)
let maxGrade=0,maxBank=0
for(let s=0;s<length;s+=9){
 const p=sample(s),[x,,z]=at(p,3.75),back=project(x,z,s)
 maxGrade=Math.max(maxGrade,Math.abs(p.grade));maxBank=Math.max(maxBank,Math.abs(p.bank))
 assert(Math.abs(back.u-s)<.35&&Math.abs(back.offset-3.75)<.055)
 assert(p.left>5.1&&p.right>5.1)
}
assert(maxGrade>.001&&maxBank>.005)
const remote=slot({type:1},1)
place(base,52,1,55)
const msg=pack(base)
receive(remote,msg,1000,length)
assert(remote.target)
resolve(remote,1050,.01)
assert(Math.abs(remote.s-54.75)<.15)
const old=remote.target
for(const [a,time] of [[msg,997],[[...msg.slice(0,6),NaN,...msg.slice(7)],1060],[[555,...msg.slice(1)],1800]]){
 receive(remote,a,time,length)
 assert.equal(remote.target,old)
}
resolve(remote,1680,.01)
assert(remote.stale)
const rows=Array.from({length:6},(_,i)=>slot({type:i%4,bot:true,pace:.84+.019*i,hits:0},i))
for(let step=0;step<18000&&rows.some(r=>!r.finish);step++){
 for(const r of rows)if(!r.finish){
  roll(r,pilot(r,rows),.01)
  if(r.hit){r.hits++;r.hit=null}
  if(r.lap===2)r.finish=step*.01
 }
 for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++)contact(rows[i],rows[j])
}
for(const row of rows)assert(row.finish&&row.s>=length&&row.hits===0&&row.penalty===0,JSON.stringify([row.s,row.hits,row.penalty]))
console.log('Four manual steering, run-off, reverse and recovery tests plus track geometry, network checks and six CPU laps passed.',rows.map(r=>r.finish.toFixed(2)))
