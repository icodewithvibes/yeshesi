import assert from 'node:assert/strict'
import {pictureId,validPicture,driverPic} from '../drive/portraits.js'
import {actor,card,validCard} from '../drive/replication.js'
import {Live} from '../drive/live.js'

const id='peach001'
const cfg={car:0,bodyColor:0x7f93b5}
const old=card(0,cfg,[id,3,'Pacer']).slice(0,14)
assert(validCard(old))
assert(validCard(old.slice(0,13)))
const legacy=pictureId(undefined,id)
assert.equal(legacy,parseInt(id,36)%16)
assert.equal(actor(old).picture,legacy)
const art=new Set()
for(let n=0;n<16;n++){
 const packet=card(0,cfg,[id,3,'Pacer',n])
 assert(validPicture(n))
 assert(validCard(packet))
 assert.deepEqual(packet.slice(0,14),old)
 assert.equal(actor(packet).picture,n)
 const html=driverPic(n)
 assert(html.includes('data-portrait="'+n+'"'))
 art.add(html.match(/background-position:[^"]+/)[0])
}
assert.equal(art.size,16)
for(const n of [-1,16,.4,null,NaN,true,{},[],Infinity,undefined,'0','"><script>']){
 assert(!validPicture(n))
 assert(!validCard([...old,n]))
 assert.equal(driverPic(n,id),driverPic(legacy))
}
assert(!validCard([...old,0,1]))
const previous=new Map([['yeshesi.name','Pacer']])
globalThis.localStorage={getItem:k=>previous.get(k)??null,setItem:(k,v)=>previous.set(k,v)}
const live=()=>new Live({driver:id},{})
const profile=live()
assert.equal(profile.picture,legacy)
assert.equal(profile.name,'Pacer')
profile.setPicture(0)
assert.equal(live().picture,0)
profile.setPicture(13)
profile.setPicture(NaN)
assert.equal(live().picture,13)
previous.set('yeshesi.picture','')
assert.equal(live().picture,legacy)
profile.watch(()=>assert.fail('Closed board refreshed'))
profile.stop()
assert.equal(profile.waiting,null)
delete globalThis.localStorage
console.log('16 unique tiles, roster compatibility, input validation, legacy and saved picture identifiers')
