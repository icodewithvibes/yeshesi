import {roomsDB} from './relay.js'
// Each driver only writes their own ticket. Both must select one another
// before either starts a transport. Bound reservations expire automatically.
export function search(id,match,status){
 let closed=false,ref,room,beat,locked=false,waiting='',until=0,update
 function stop(){
  closed=true;clearInterval(beat)
  if(update)room.off('value',update)
  ref?.remove().catch(()=>{})
 }
 function error(){
  if(!closed)status('Match search unavailable. Cancel and try again.')
  stop()
 }
 async function start(){
  const db=await roomsDB()
  if(closed)return
  room=db.ref('g/nse/r/r-yh5_queue')
  const offset=(await db.ref('.info/serverTimeOffset').once('value')).val()||0
  if(closed)return
  ref=room.push()
  const code='m'+crypto.getRandomValues(new Uint32Array(2)).join('')
  const stamp=firebase.database.ServerValue.TIMESTAMP
  const send=()=>ref.set({driver:id,code,seat:waiting,_t:stamp}).catch(error)
  await ref.onDisconnect().remove()
  if(closed)return
  await send()
  if(closed)return
  update=s=>{
   if(closed||locked||!s.hasChild(ref.key))return
   const now=Date.now()+offset,tickets=[]
   s.forEach(child=>{
    const row=child.val()
    if(row&&/^m[0-9]{2,20}$/.test(row.code)&&Math.abs(now-row._t)<13000&&
       (row.driver!==id||child.key===ref.key))tickets.push({...row,key:child.key})
   })
   const other=tickets.find(t=>t.key===waiting)
   if(other?.seat===ref.key){
    locked=true
    const host=ref.key<waiting
    match(host?code:other.code,host)
    return
   }
   if(waiting){
    if(other&&now<until)return
    waiting='';send();return
   }
   const open=tickets.filter(t=>!t.seat)
   const target=tickets.find(t=>t.seat===ref.key)||open[open.findIndex(t=>t.key===ref.key)^1]
   if(!target||target.key===ref.key)return
   waiting=target.key;until=now+6500
   send()
  }
  room.on('value',update,error)
  beat=setInterval(()=>{if(!closed&&!locked)send()},3800)
 }
 start().catch(error)
 return stop
}
