import assert from 'node:assert/strict'
import {Duo} from '../drive/duo.js'
import {Drive} from '../drive/sim.js'
const d=new Drive({car:9,mode:0,start:3,density:1,flow:1})
let paused=false
const sent=[]
const room=new Duo(d,{start(){paused=false;d.reset()},hold(value){paused=value}})
Object.assign(room,{host:false,identity:[6,0x464646],active:true,epoch:1,rx:-1})
room.send=m=>sent.push(m)
room.reset()
room.restart()
room.hold(true)
assert.deepEqual(sent,[{restart:true,epoch:1}])
room.receive({reset:2})
assert(paused)
assert.deepEqual(sent.at(-1),{hold:true,epoch:2})
room.receive({epoch:1,hold:false})
assert(paused)
const packet={epoch:2,n:18,p:[d.s+3,1,44,0,0,0,0,0,0]}
room.receive(packet)
room.receive({...packet,n:17,p:[d.s+55,...packet.p.slice(1)]})
assert.equal(room.packet.s,d.s+3)
console.log('Restart, pause during round trip, stale control and out-of-order poses passed')
