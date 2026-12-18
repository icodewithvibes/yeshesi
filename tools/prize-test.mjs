import assert from 'node:assert/strict'
import {Career} from '../drive/career.js'
import {specs} from '../drive/sim.js'
import {partKey,partsCatalog,price} from '../drive/upgrades.js'
import {capacity,prizeKey,prizeName,prizeDetail,openPrints,earnedPrints,prints} from '../drive/prizes.js'
import {card,sendCard,receiveCard,validCard} from '../drive/replication.js'
import {readWrap,validWrap} from '../drive/vinyl.js'
import {existsSync} from 'node:fs'

const oldNow=Date.now
let day=21195
Date.now=()=>day*86400000+12340
function driver(seed={}){
 let file=JSON.stringify(seed)
 return ()=>new Career({getItem:()=>file,setItem:(_,str)=>{file=str}})
}
const won=(c,id)=>{for(let n=1;n<=10;n++)c.score('CUT',n*60,id,n)}
try{
 // Grants that a returning driver just missed on the old build.
 for(let mask=0;mask<8;mask++){
  const load=driver({xp:191,credits:135,goals:{day,paid:mask},owned:[false,true],garage:{9:{owned:{boost:2,susp:2},fitted:{boost:2}}}})
  const old=load()
  old.catchUp(9)
  const count=mask.toString(2).split('1').length-1
  assert.equal(old.prizes.length,count)
  const next=load();next.catchUp(9);next.catchUp(4)
  assert.deepEqual(next.prizes,old.prizes)
  assert.equal(next.unseen,count);assert.equal(next.xp,191)
  assert.equal(next.credits,135);assert(next.owned[1])
  assert.equal(next.build(9).fitted.boost,2)
  next.seen();assert.equal(load().unseen,0)
 }
 // Buying the previewed part before finishing a goal changes the grant.
 for(let id=0;id<specs.length;id++){
  const load=driver({credits:40000})
  let c=load()
  c.catchUp(id)
  const offers=c.daily(id)
  assert.equal(c.prizes.length,0)
  assert(!c.hasPrint(9))
  c.start(4);won(c,id);assert.equal(c.prizes.length,0)
  c.start(0,true)
  c.rival('rival001',5,9,159371)
  assert.equal(c.prizes.length,0)
  const item=offers[1].prize
  assert(c.fit(id,item.key,3))
  const expected=c.daily(id)
  assert.notEqual(expected[1].prize.key,item.key)
  const setup=JSON.stringify(c.build(id).fitted),money=c.credits
  won(c,id)
  assert.equal(c.credits,money+680+10*(25+10))
  assert.equal(c.unseen,3)
  assert.equal(c.hasPrint(9),true)
  for(const p of c.prizes){
   assert.deepEqual(expected[p.goal].prize,p)
   assert(prizeName(p)&&prizeDetail(p))
   if(p.key){
    assert.equal(p.car,id)
    assert.equal(c.build(id).owned[p.key],p.level)
    assert.equal(price(partKey.get(p.key),p.level,p.level),0)
   }
  }
  assert.equal(JSON.stringify(c.build(id).fitted),setup)
  const fresh=load()
  assert.equal(fresh.unseen,3)
  assert.deepEqual(fresh.prizes,c.prizes)
  fresh.start(0)
  won(fresh,id)
  fresh.racePay(1,1,3,0,id)
  assert.deepEqual(fresh.prizes,c.prizes)
  const credits=fresh.credits
  for(const p of fresh.prizes)if(p.key)assert(fresh.fit(p.car,p.key,p.level))
  assert.equal(fresh.credits,credits)
  for(const p of load().prizes)if(p.key)assert.equal(load().build(id).fitted[p.key],p.level)
 }
 // Winning a part from a race first must not steal a different
 // goal's advertised item when several daily rewards use the same pool.
 {
  const prizes=earnedPrints.map((_,j)=>({day:day-10+j,goal:0,print:j+openPrints.length+1}))
  const c=driver({prizes})()
  const build=c.build(9)
  for(const p of partsCatalog)build.owned[p.key]=3
  for(const k of ['susp','power','brake'])build.owned[k]=2
  const list=c.daily(9).map(goal=>prizeKey(goal.prize))
  c.racePay(1,1,2,0,9)
  assert.deepEqual(c.won.map(prizeKey),[list[2]])
  won(c,9)
  assert.deepEqual(c.daily(9).map(goal=>prizeKey(goal.prize)),list)
 }
 const last=driver({goals:{day:day-1,paid:7}})()
 last.catchUp(0);assert.equal(last.prizes.length,0)
 last.racePay(1,1,2,0,14)
 assert.equal(last.won.length,1);assert.equal(last.won[0].car,14)
 assert.equal(last.won[0].goal,2)
 last.racePay(2,2,2,0,10);assert.equal(last.won.length,0)
 const load=driver()
 const all=new Set(),vinyls=earnedPrints.length
 let carried=0
 for(let i=0;i<Math.ceil(capacity()/3)+1;i++,day++){
  const c=load()
  assert.equal(c.credits,carried)
  c.catchUp(9)
  const previous=c.prizes.length
  if(i<vinyls)assert.equal(c.daily(9)[0].prize.print,openPrints.length+1+i)
  const garage=JSON.parse(JSON.stringify(c.garage))
  won(c,9)
  for(const p of c.prizes.slice(previous)){
   if(p.extra){assert.equal(all.size,capacity());continue}
   assert(!all.has(prizeKey(p)))
   all.add(prizeKey(p))
   if(p.key)assert(p.level>(garage[p.car]?.owned[p.key]||0))
  }
  carried=c.credits
 }
 assert.equal(all.size,capacity())
 const full=load()
 for(let i=0;i<specs.length;i++)for(const p of partsCatalog)assert.equal(full.build(i).owned[p.key],3)
 assert.equal(full.prizes.filter(p=>!p.extra).length,capacity())
 assert.equal(full.daily(9)[0].prize.extra,400)
 // Unknown ids never break a legacy admission, and malformed metadata
 // can't create new prints or smuggle markup into saved rows.
 const newPlayer=driver()()
 assert.equal(capacity(),692)
 assert.deepEqual(prints.slice(16),['Leopard','Tiger','Razorthorn','Koi','Zebra','Viper','Ripple','Breaker','Prism','Diamond'])
 for(let id=1;id<=prints.length;id++){
  assert.equal(newPlayer.hasPrint(id),id<=8||id>=17)
  const graphics=readWrap()
  graphics[0][0]=id;graphics[1][0]=prints.length
  assert(existsSync(new URL('../drive/print'+id+'.webp',import.meta.url)))
  const source=card(0,{car:10,bodyColor:0,graphics},['driver01',1,'Driver01',2])
  const {row,art}=sendCard(source)
  assert(validCard(row));assert(row[11].every(p=>p[0]<=8))
  assert.deepEqual(receiveCard(row,art),source)
  assert.deepEqual(receiveCard(row,[999,'x']),row)
  for(const mode of [1,2]){
   graphics[0]=[id,95,17,-22,45,81,0xa4b6c7,1,mode]
   const a=card(0,{car:10,bodyColor:0,graphics},['driver01',1,'Driver01',2])
   const packet=sendCard(a)
   assert.deepEqual(a[11],graphics)
   assert(validCard(packet.row)&&packet.row[11].every(p=>p.length===8&&p[0]<=8))
   assert.deepEqual(receiveCard(packet.row,packet.art),a)
   for(const bad of [[id,3],[id,'1'],[id,0],[id,1,1],[0,2],[200,1],[-1,1],null]){
    assert.deepEqual(receiveCard(packet.row,[bad,[17,1]]),packet.row)
   }
  }
  assert(!validWrap([graphics[1],graphics[0]]))
 }
 const corrupt=driver({prizes:[null,{day,goal:1,key:'<script>',level:1,car:1},{day,goal:0,print:99},{day,goal:0,print:2},{day,goal:0,print:9},{day,goal:1,print:9},{day,goal:0,print:10}]})()
 assert.deepEqual(corrupt.prizes,[{day,goal:0,print:9}])
 console.log('All eight migration states, '+specs.length+' garages, race, paid parts, '+all.size+' unique unlocks to exhaustion, credit fallback, inventory and previous protocol passed')
}finally{Date.now=oldNow}
