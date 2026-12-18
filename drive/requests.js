import {roomsDB} from './relay.js'
import {validName} from './live.js'
import {driverPic,pictureId} from './portraits.js'
import {seats} from './replication.js'
import {specs} from './sim.js'

// A listing is only an opaque return address and the number of free seats.
// No private room code in the queue, player list, notifications or URLs.
// Only the requesting tab holds the private key for an approved answer.
const base=()=> 'g/nse/r/r-yh8_'+(globalThis.bench?'test_':'')
const path=(key='')=>base()+(key?'in_'+key:'offers')
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
const address=s=>typeof s==='string'&&/^[a-f0-9]{24}$/.test(s)
const driver=s=>typeof s==='string'&&/^[a-z0-9]{8}$/.test(s)
const to64=v=>btoa(String.fromCharCode(...new Uint8Array(v)))
const from64=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0))
const algo={name:'RSA-OAEP',hash:'SHA-256'}
const now=()=>firebase.database.ServerValue.TIMESTAMP
const valid=s=>!!s&&validName(s.name)&&driver(s.driver)&&address(s.id)&&Number.isInteger(s.model)&&specs[s.model]
const remove=ref=>ref?.remove().then(()=>ref.onDisconnect().cancel()).catch(()=>{})
async function encrypt(code,publicKey){
 const key=await crypto.subtle.importKey('spki',from64(publicKey),algo,false,['encrypt'])
 return to64(await crypto.subtle.encrypt(algo,key,new TextEncoder().encode(code)))
}
function invite(db,key,info,keys,signal,status){
 return new Promise(resolve=>{
  const id=random(),ref=db.ref(path(key)).child(id)
  let complete=false,timeout
  function finish(value){
   if(complete)return
   complete=true
   clearTimeout(timeout);ref.off('value',read);signal.removeEventListener('abort',cancel)
   remove(ref);resolve(value)
  }
  function cancel(){finish(null)}
  async function read(s){
   if(complete)return
   const r=s.val()
   if(!r||r.declined){cancel();return}
   if(typeof r.sealed==='string'&&r.sealed.length<560){
    try{
     const raw=await crypto.subtle.decrypt(algo,keys.privateKey,from64(r.sealed))
     const code=new TextDecoder().decode(raw)
     if(/^\d{5}$/.test(code))finish(code)
     else cancel()
    }catch{cancel()}
   }
  }
  signal.addEventListener('abort',cancel,{once:true})
  timeout=setTimeout(cancel,20000)
  ref.onDisconnect().remove().then(async()=>{
   if(complete||signal.aborted)return cancel()
   const pub=to64(await crypto.subtle.exportKey('spki',keys.publicKey))
   if(complete)return
   await ref.set({driver:info.driver,name:info.name,model:info.model,picture:pictureId(info.picture,info.driver),pub,_t:now()})
   if(complete){remove(ref);return}
   status('Request sent · Waiting for a driver to accept…')
   ref.on('value',read,cancel)
  }).catch(cancel)
 })
}
export async function askDriver(db,info,offset,signal,status,visited){
 if(!info||!validName(info.name)||!driver(info.driver)||!crypto.subtle||signal.aborted)return null
 const snap=await db.ref(path()).once('value')
 if(signal.aborted)return null
 const available=[]
 snap.forEach(s=>{
  const row=s.val()
  if(!address(s.key)||visited.has(s.key)||row?.driver===info.driver||!Number.isInteger(row?.free)||row.free<1||row.free>=seats||
     !Number.isFinite(row._t)||Math.abs(Date.now()+offset-row._t)>13000)return
  available.push({key:s.key,free:row.free,sort:Math.random()})
 })
 if(!available.length)return null
 const keys=await crypto.subtle.generateKey({...algo,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},false,['encrypt','decrypt'])
 for(const row of available.sort((a,b)=>a.free-b.free||a.sort-b.sort).slice(0,3)){
  if(signal.aborted)return null
  visited.add(row.key)
  const code=await invite(db,row.key,info,keys,signal,status)
  if(code)return code
  if(!signal.aborted)status('No reply yet · Checking for another drive…')
 }
 return null
}

export class Requests{
 constructor(duo,eligible){
  this.duo=duo;this.eligible=eligible;this.key=random();this.cooldown=new Map()
  this.box=document.createElement('aside')
  this.box.id='joinRequest';this.box.setAttribute('role','status');this.box.hidden=true
  this.box.innerHTML='<div class="askBody"><div class="avatar"></div><div><b></b><small></small></div></div><div class="askChoices"><button id="approve">Accept <kbd>Y</kbd></button><button id="refuse">Decline <kbd>U</kbd></button></div><i></i>'
  this.box.querySelector('#approve').onclick=()=>this.answer(true)
  this.box.querySelector('#refuse').onclick=()=>this.answer(false)
  document.body.append(this.box)
  this.schedule=setInterval(()=>this.tick(),460)
  addEventListener('pagehide',()=>this.unlist())
 }
 tick(){
  const {duo:d}=this
  if(this.current){
   if(performance.now()>this.expires)this.answer(false)
   else if(!this.eligible(true))this.clear()
   else this.attach()
  }
  if(!this.eligible(false)||!crypto.subtle){
   if(this.listing)this.unlist()
  }else if(!this.listing&&!(this.retry>performance.now()))this.list()
  if(!this.listing||!this.ref)return
  const t=performance.now()
  if(this.count!==d.count||t>this.beat){
   this.beat=t+4400;this.count=d.count
   this.ref.set({driver:d.ui.profile()[0],free:seats-d.count,_t:now()}).catch(()=>this.unlist())
  }
 }
 async list(){
  const token=this.listing={}
  try{
   const db=await roomsDB()
   if(this.listing!==token)return
   const ref=db.ref(path()).child(this.key)
   await ref.onDisconnect().remove()
   if(this.listing!==token)return
   this.ref=ref;this.count=-1;this.beat=0
   this.skew=0
   this.offset=db.ref('.info/serverTimeOffset')
   this.time=s=>this.skew=s.val()||0
   this.offset.on('value',this.time)
   this.inbox=db.ref(path(this.key))
   this.added=s=>this.request(s.key,s.val(),s.ref)
   this.cancelled=s=>{if(this.current?.id===s.key)this.clear()}
   this.inbox.on('child_added',this.added,()=>this.unlist())
   this.inbox.on('child_removed',this.cancelled)
   this.tick()
  }catch{if(this.listing===token){this.retry=performance.now()+12000;this.unlist()}}
 }
 unlist(){
  this.listing=null
  if(this.inbox){
   this.inbox.off('child_added',this.added);this.inbox.off('child_removed',this.cancelled)
   this.offset.off('value',this.time)
   this.inbox=this.offset=null
  }
  if(this.current?.ref)this.clear()
  remove(this.ref);this.ref=null
 }
 request(id,data,ref){
  if(!data||data.declined||data.sealed||!valid({...data,id})||typeof data.pub!=='string'||data.pub.length!==392||
     !Number.isFinite(data._t)||Math.abs(Date.now()+this.skew-data._t)>16000)return
  const d=this.duo
  if(this.current||!this.eligible(false)||this.cooldown.get(data.driver)>Date.now()||
     data.driver===d.ui.profile()[0]||d.d.remotes.some(o=>o.driver===data.driver)){
   ref.update({declined:true}).catch(()=>{});return
  }
  this.cooldown.set(data.driver,Date.now()+17000)
  for(const [id,t] of this.cooldown)if(t<Date.now())this.cooldown.delete(id)
  const view={id,name:data.name,driver:data.driver,model:data.model,picture:pictureId(data.picture,data.driver)}
  this.show({...view,ref,pub:data.pub})
  if(d.active)d.send({ask:view,epoch:d.epoch})
 }
 packet(m,link){
  const d=this.duo
  if(!d.active||link.slot<0||m.epoch!==d.epoch)return
  if(d.host){
   if(this.current?.id===m.reply&&typeof m.allow==='boolean')this.answer(m.allow)
  }else if(m.done&&this.current?.id===m.done)this.clear()
  else if(valid(m.ask)&&this.eligible(true)&&!this.current)this.show({id:m.ask.id,name:m.ask.name,driver:m.ask.driver,model:m.ask.model,picture:pictureId(m.ask.picture,m.ask.driver)})
 }
 attach(){
  const panel=document.getElementById('panel')
  const parent=panel.open?panel:document.body
  if(this.box.parentNode!==parent)parent.append(this.box)
 }
 show(entry){
  this.current=entry;this.expires=performance.now()+16000
  const box=this.box
  this.attach()
  box.querySelector('b').textContent=entry.name
  box.querySelector('small').textContent='Wants to join · '+specs[entry.model].name
  box.querySelector('.avatar').innerHTML=driverPic(entry.picture,entry.driver)
  box.hidden=false
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   box.animate([{opacity:0,transform:'translate(16px,-5px)',filter:'blur(4px)'},{opacity:1,transform:'none',filter:'none'}],{duration:310,easing:'cubic-bezier(.22,1,.36,1)'})
 }
 clear(){
  const d=this.duo
  if(d.host&&d.active&&this.current)d.send({done:this.current.id,epoch:d.epoch})
  this.box.hidden=true;this.current=null
 }
 async answer(allow){
  const request=this.current,d=this.duo
  if(!request)return
  this.clear()
  if(!request.ref){d.send({reply:request.id,allow,epoch:d.epoch});return}
  try{
   if(!allow||d.count>=seats||!this.eligible(false)){
    if((await request.ref.once('value')).exists())await request.ref.update({declined:true})
    return
   }
   const room=await d.receiveSolo()
   if(!room||!this.eligible(false)||room!==d.code)throw Error()
   const sealed=await encrypt(room,request.pub)
   const q=(await request.ref.once('value')).val()
   if(q?.pub===request.pub&&!q.sealed&&!q.declined&&this.eligible(false))await request.ref.update({sealed})
  }catch{d.ui.status('Could not accept. Try a room code.')}
 }
}
