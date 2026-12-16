// Use the original game's room service only for Online. Each participant
// owns one short-lived entry and removes it when its connection closes.
let client
function script(name){
 return new Promise((resolve,reject)=>{
  const el=document.createElement('script')
  el.src='https://www.gstatic.com/firebasejs/10.14.1/firebase-'+name+'-compat.js'
  el.onload=resolve;el.onerror=reject;document.head.append(el)
 })
}
async function database(){
 if(!globalThis.firebase?.initializeApp)await script('app')
 if(!globalThis.firebase.database)await script('database')
 return firebase.initializeApp({databaseURL:'https://hoopcity17-ceb48-default-rtdb.firebaseio.com',projectId:'hoopcity17-ceb48'},'yh-rooms').database()
}
export const roomsDB=()=>client??=database().catch(e=>{client=null;throw e})
export class Relay{
 constructor(room,host,ready,accept){
  this.host=host;this.accept=accept
  this.connect(room,ready).catch(()=>this.close())
 }
 async connect(room,ready){
  const db=await roomsDB()
  if(this.closed)return
  // Match the classic game's room protocol. A participant publishes JSON
  // presence fields and a server timestamp on its own node.
  const root=this.root=db.ref('g/nse/r/r-yh4_'+room)
  const me=this.id='p'+Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>n.toString(16).padStart(2,'0')).join('')
  const ref=this.ref=root.child(me)
  this.online=db.ref('.info/connected')
  this.time=db.ref('.info/serverTimeOffset')
  this.offset=s=>this.skew=s.val()||0
  this.time.on('value',this.offset)
  this.sync=async s=>{
   if(this.closed||!s.val())return
   try{
    await ref.onDisconnect().remove()
    if(this.closed)return
    const intro={role:this.host?'J1':'J0',_t:firebase.database.ServerValue.TIMESTAMP}
    await ref.update(intro)
    if(this.closed)return
    if(!this.started){
     this.started=true
     this.heartbeat=setInterval(()=>{if(!this.closed&&!this.channel?.open)ref.update(intro).catch(()=>{})},5000)
     root.on('child_added',this.input)
     root.on('child_changed',this.input)
     root.on('child_removed',this.remove)
    }
    if(this.host)ready()
   }catch{this.close()}
  }
  this.remove=s=>{if(s.key===this.other)this.channel?.close()}
  this.input=s=>{
   const value=s.val()
   if(this.closed||s.key===me||value?.role!==(this.host?'J0':'J1')||!Number.isFinite(value._t)||Math.abs(Date.now()+(this.skew||0)-value._t)>15000)return
   if(!this.channel?.open){
    this.other=s.key
    this.seen={}
    this.channel=this.transport(ref,s.key)
    this.accept(this.channel)
   }
   if(this.other!==s.key||!this.channel.open)return
   for(const field of ['control','ping','pose']){
    const raw=value[field]
    if(typeof raw!=='string'||raw.length>12000||this.seen[field]===raw)continue
    this.seen[field]=raw
    let msg
    try{msg=JSON.parse(raw.slice(1))}catch{continue}
    if(msg?.to===me&&msg.packet&&typeof msg.packet==='object')this.channel.deliver(msg.packet)
   }
  }
  this.online.on('value',this.sync)
 }
 transport(ref,to){
  const events={}
  let serial=0
  const channel={
   open:true,relay:true,on(k,fn){events[k]=fn},
   deliver(packet){events.data?.(packet)},
   send(m){
    if(!channel.open)return
    const target=m.p?'pose':m.ping||m.pong?'ping':'control'
    const data='J'+JSON.stringify({to,serial:++serial,packet:m})
    ref.update({[target]:data,_t:firebase.database.ServerValue.TIMESTAMP}).catch(()=>channel.close())
   },
   close(){
    if(!channel.open)return
    channel.open=false;events.close?.()
   }
  }
  return channel
 }
 close(){
  if(this.closed)return
  this.closed=true;clearInterval(this.heartbeat)
  if(this.sync)this.online.off('value',this.sync)
  if(this.root){
   this.root.off('child_added',this.input);this.root.off('child_changed',this.input)
   this.root.off('child_removed',this.remove)
  }
  if(this.offset)this.time.off('value',this.offset)
  if(this.ref)this.ref.remove().then(()=>this.ref.onDisconnect().cancel()).catch(()=>{})
 }
}
