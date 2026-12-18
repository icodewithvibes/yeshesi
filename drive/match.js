import {askDriver} from './requests.js'
import {roomsDB} from './relay.js'
import {seats} from './replication.js'
// Performance checks use a completely separate offer list and queue.
const route=leaf=>'g/nse/r/r-yh7_'+(globalThis.bench?'test_':'')+leaf
const validCode=code=>typeof code==='string'&&/^m[0-9]{2,20}$/.test(code)
// Only automatic matches are visible to the queue. A private code never
// goes in the public list, even after its last guest leaves.
export function advertise(code,count){
 let ref,beat,closed=false,refresh
 async function list(){
  const db=await roomsDB()
  if(closed||!validCode(code))return
  ref=db.ref(route('public')).push()
  await ref.onDisconnect().remove()
  if(closed)return
  refresh=()=>{if(!closed)ref.set({code,count:count(),_t:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{})}
  refresh();beat=setInterval(refresh,3200)
 }
 list().catch(()=>{})
 const stop=()=>{closed=true;clearInterval(beat);ref?.remove().then(()=>ref.onDisconnect().cancel()).catch(()=>{})}
 stop.refresh=()=>refresh?.()
 return stop
}
// Each driver only writes their own ticket. Both must select one another
// before either starts a transport. Bound reservations expire automatically.
export function search(id,match,status,profile=null,unavailable=new Map()){
 const visited=new Set()
 let request,lastAsk=-Infinity
 let closed=false,ref,room,publicRooms,available,beat,locked=false,waiting='',until=0,update
 function stop(){
  if(closed)return
  closed=true;clearInterval(beat);request?.abort()
  if(available)publicRooms.off('value',available)
  if(update)room.off('value',update)
  ref?.remove().then(()=>ref.onDisconnect().cancel()).catch(()=>{})
 }
 function connect(code,host){
  if(closed||locked)return
  locked=true
  clearInterval(beat)
  request?.abort()
  match(code,host)
 }
 // Keep looking for an open match while a named request is pending.
 // A solo driver who comes online after this search can still be found.
 async function offer(db,offset){
  if(!profile||closed||locked||waiting||request||performance.now()-lastAsk<3400)return
  lastAsk=performance.now()
  const active=request=new AbortController()
  const notify=message=>{if(!closed&&!locked&&!waiting&&!active.signal.aborted)status(message)}
  const code=await askDriver(db,{driver:id,...profile},offset,active.signal,notify,visited).catch(()=>null)
  if(request===active)request=null
  if(closed||locked||waiting||active.signal.aborted)return
  if(code)connect(code,false)
  else notify('Looking for drivers · You can keep searching')
 }
 function error(){
  if(!closed)status('Match search unavailable. Cancel and try again.')
  stop()
 }
 async function start(){
  const db=await roomsDB()
  if(closed)return
  room=db.ref(route('queue'))
  const offset=(await db.ref('.info/serverTimeOffset').once('value')).val()||0
  if(closed)return
  publicRooms=db.ref(route('public'))
  available=s=>{
   if(closed||locked||waiting)return
   const now=Date.now()+offset,candidates=[]
   for(const [code,until] of unavailable)if(until<=performance.now())unavailable.delete(code)
   s.forEach(child=>{
    const r=child.val()
    if(validCode(r?.code)&&!unavailable.has(r.code)&&Number.isFinite(r._t)&&Number.isInteger(r.count)&&r.count>0&&r.count<seats&&Math.abs(now-r._t)<9500)candidates.push(r)
   })
   if(!candidates.length)return
   connect(candidates.sort((a,b)=>b.count-a.count)[0].code,false)
  }
  available(await publicRooms.once('value'))
  if(closed||locked)return
  publicRooms.on('value',available,error)
  if(closed||locked)return
  ref=room.push()
  const code='m'+crypto.getRandomValues(new Uint32Array(2)).join('')
  const stamp=firebase.database.ServerValue.TIMESTAMP
  const send=()=>{if(!closed&&!locked)return ref.set({driver:id,code,seat:waiting,_t:stamp}).catch(error)}
  await ref.onDisconnect().remove()
  if(closed||locked){ref.onDisconnect().cancel().catch(()=>{});return}
  await send()
  if(closed||locked)return
  update=s=>{
   if(closed||locked||!s.hasChild(ref.key))return
   const now=Date.now()+offset,tickets=[]
   s.forEach(child=>{
    const row=child.val()
    if(validCode(row?.code)&&Number.isFinite(row._t)&&typeof row.seat==='string'&&Math.abs(now-row._t)<13000&&
       (row.driver!==id||child.key===ref.key))tickets.push({...row,key:child.key})
   })
   const other=tickets.find(t=>t.key===waiting)
   if(other?.seat===ref.key){
    const host=ref.key<waiting
    connect(host?code:other.code,host)
    return
   }
   if(waiting){
    if(other&&!other.seat&&now<until)return
    waiting='';send();return
   }
   const open=tickets.filter(t=>!t.seat)
   const target=tickets.find(t=>t.seat===ref.key)||open[open.findIndex(t=>t.key===ref.key)^1]
   if(!target||target.key===ref.key){offer(db,offset);return}
   request?.abort()
   waiting=target.key;until=now+6500
   send()
  }
  if(!closed&&!locked)room.on('value',update,error)
  if(!locked&&!closed)beat=setInterval(()=>{if(!closed&&!locked){send();offer(db,offset)}},3800)
 }
 start().catch(error)
 return stop
}
