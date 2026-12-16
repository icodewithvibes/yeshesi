import assert from 'node:assert/strict'
import {Career} from '../drive/career.js'
let data
const storage={getItem:()=>data,setItem:(_,s)=>data=s}
const c=new Career(storage)
assert(!c.buy(0))
c.score('CUT',2700,4)
assert.equal(c.rank,1)
assert.equal(c.credits,475)
assert(!c.score('CUT',2700,4))
assert(c.buy(0)&&!c.buy(0))
const saved=new Career(storage)
assert.equal(saved.credits,325)
assert(saved.owned[0]&&saved.driver===c.driver)
c.start(4);assert(!c.score('PASS',120,0))
c.start(1);c.score('THREAD',30,0)
assert.equal(c.boards[1].length,0)
c.finish(0);c.finish(0)
assert.equal(c.boards[1].length,1)
c.start(0,true);c.score('PASS',65,6)
const balance=c.credits
c.rival('rivalxyz',3,9,230)
c.rival('rivalxyz',3,9,110)
assert.equal(c.credits,balance)
assert.deepEqual(c.boards[4].map(r=>r.points),[230,65])
for(let i=0;i<13;i++){c.start(0);c.score('PASS',i+1,0)}
assert.deepEqual(c.boards[0].map(r=>r.points),[2700,13,12,11,10,9,8,7,6,5])
console.log('Career ranks, per-run boards, rival isolation, purchase, persistence and cruise passed')
