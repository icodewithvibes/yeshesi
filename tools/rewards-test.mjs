import assert from 'node:assert/strict'
import {Career} from '../drive/career.js'

const clock=Date.now
try{
 for(let day=20100;day<20106;day++){
  Date.now=()=>day*86400000+12125
  let save=JSON.stringify({credits:567,driver:'orig1nal',xp:300,
    garage:{10:{owned:{power:3},fitted:{power:2}}},owned:[true]})
  const storage={getItem:()=>save,setItem:(_,v)=>save=v}
  const load=()=>new Career(storage)
  let c=load()
  assert.equal(c.credits,567);assert.equal(c.build(10).fitted.power,2);assert(c.owned[0])
  const [passes,finesse,streak]=c.daily()
  assert.equal(c.daily().filter(x=>x.done).length,0)
  c.start(4);assert.equal(c.score('CUT',10,10,12),0);assert.equal(c.goals.passes,0)
  c.start(0,true);c.rival('another1',3,10,1778)
  assert.equal(c.goals.passes,0)
  let cash=567
  for(let i=1;i<=3;i++)cash+=c.score('PASS',i*60,10,i)
  const same=c.credits
  assert.equal(c.score('SPLIT',180,10,19),0);assert.equal(c.credits,same)
  c=load()
  assert.equal(c.daily()[0].count,3)
  for(let i=1;i<=passes.total-3;i++)cash+=c.score('PASS',i*60,4,i)
  assert.equal(c.credits,cash+140)
  assert(c.daily()[0].done)
  c=load()
  c.start(1)
  for(let i=1;i<=14;i++)cash+=c.score(i%2?'SPLIT':'CUT',i*60,2,i)
  assert(c.daily().every(x=>x.done));assert.equal(c.bonuses,540)
  assert.equal(c.credits,cash+680)
  c=load()
  assert.equal(c.racePay(1,1,3,0),274)
  assert.equal(c.credits,cash+680+274)
  assert(c.fit(10,'boost',1));assert.equal(c.credits,cash+680+274-140)
  assert(c.fit(10,'boost',0));assert(c.fit(10,'boost',1))
  assert.equal(c.credits,cash+680+274-140)
  const balance=c.credits
  Date.now=()=>(day+1)*86400000
  assert(c.daily().every(g=>!g.done&&g.count===0))
  assert.equal(c.racePay(2,7,3,0),0)
  assert.equal(c.racePay(1,1,3,0),274+streak.bonus)
  assert.equal(c.credits,balance+594)
  assert(c.daily()[2].done);assert.equal(c.daily()[0].count,0)
  const again=load()
  assert(again.daily()[2].done)
  for(let i=1;i<12;i++)again.score('PASS',i*30,10,i)
  assert.equal(again.bonuses,140)
  assert.equal(again.daily()[1].count,0)
  assert.equal(finesse.bonus,220)
  Date.now=()=>day*86400000
  assert(load().daily()[2].done)
 }
 const c=new Career({getItem:()=>JSON.stringify({credits:999999996})})
 c.score('THREAD',600,10,10)
 assert.equal(c.credits,999999999);assert.equal(c.earned,3)
 assert.equal(c.temporary,true)
}finally{Date.now=clock}
console.log('Daily payouts, UTC rotation, saved garage migration, paid-once race alternative, rank and balance checks passed')
