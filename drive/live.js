// Only publish the public driver card and best scores. Saves never come from the board.
import {pictureId,validPicture} from './portraits.js'
import {specs} from './sim.js'
import {roomsDB} from './relay.js'
export const validName=s=>typeof s==='string'&&/^[a-zA-Z0-9_]{3,16}$/.test(s)
export function named(profile){
 return validName(profile?.[2])?profile[2]:'Pilot '+profile[0].slice(-4).toUpperCase()
}
const number=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
const valid=r=>validName(r?.name)&&/^[a-z0-9]{8}$/.test(r.driver)&&number(r.rank,6)&&number(r.car,specs.length-1)&&number(r.points,999999999)&&r.points>0&&number(r.day,1e6)
export class Live {
 constructor(career,count){
  this.c=career;this.count=count;this.active=false
  this.pictures=new Map();this.names=new Map();this.rows=[];this.known=new Map()
  let stored
  try{
   this.name=localStorage.getItem('yeshesi.name')
   const raw=localStorage.getItem('yeshesi.picture')
   if(/^\d{1,2}$/.test(raw))stored=Number(raw)
  }catch{}
  this.picture=pictureId(stored,this.name?career.driver:'')
  if(!validName(this.name))this.name=''
  this.count.textContent='Offline'
 }
 setPicture(id){
  if(!validPicture(id))return
  this.picture=id
  try{localStorage.setItem('yeshesi.picture',String(id))}catch{}
  if(this.connected){this.beat().catch(()=>{});this.sync()}
 }
 enter(name){
  if(!validName(name))return
  this.name=name
  try{localStorage.setItem('yeshesi.name',name)}catch{}
  this.c.save()
  this.count.title=name+' · leaderboard'
  if(location.protocol==='file:'||this.active)return
  this.active=true
  this.connect().catch(()=>{this.count.textContent='Offline';this.active=false;setTimeout(()=>this.enter(this.name),30000)})
 }
 async connect(){
  const db=await roomsDB()
  const root=globalThis.bench?'g/nse/r/r-yh8_test_':'g/nse/r/r-yh5_'
  const room=db.ref(root+'lobby'),ref=room.push()
  this.board=db.ref(root+'scores')
  if(this.waiting){this.watch(this.waiting);this.waiting=null}
  const stamp=firebase.database.ServerValue.TIMESTAMP
  let latest=[],skew=0,timer
  const display=()=>{
   if(!this.connected||!latest.length)return
   const ids=new Set()
   for(const row of latest){
    if(!validName(row.name)||!/^[a-z0-9]{8}$/.test(row.driver)||!Number.isFinite(row._t)||Math.abs(Date.now()+skew-row._t)>70000)continue
    ids.add(row.driver);this.names.set(row.driver,row.name)
    this.pictures.set(row.driver,pictureId(row.picture,row.driver))
   }
   this.count.textContent=ids.size+' online'
  }
  const beat=this.beat=()=>ref.set({driver:this.c.driver,name:this.name,picture:this.picture,_t:stamp})
  db.ref('.info/serverTimeOffset').on('value',s=>{skew=s.val()||0})
  room.on('value',s=>{latest=[];s.forEach(child=>{if(child.val())latest.push(child.val())});display()},()=>this.count.textContent='Offline')
  db.ref('.info/connected').on('value',async snap=>{
   this.connected=false;clearInterval(timer)
   if(!snap.val()){this.count.textContent='Offline';this.refresh?.();return}
   try{
    await ref.onDisconnect().remove()
    await beat()
    this.connected=true;display()
    timer=setInterval(()=>beat().catch(()=>{}),24000)
    this.sync();this.refresh?.()
   }catch{this.count.textContent='Offline'}
  })
  addEventListener('pagehide',()=>{clearInterval(timer);ref.remove().catch(()=>{})})
  addEventListener('pageshow',e=>{if(e.persisted){beat();timer=setInterval(()=>beat().catch(()=>{}),24000)}})
 }
 sync(){
  if(!this.connected)return
  if(this.pending)return
  this.pending=setTimeout(()=>{
   this.pending=0
   this.c.boards.forEach((items,i)=>{
    const top=items.find(r=>r.driver===this.c.driver)
    if(!top||i===1&&top.day!==Math.floor(Date.now()/86400000))return
    const row={driver:top.driver,name:this.name,picture:this.picture,car:top.car,points:top.points,rank:this.c.rank,day:top.day}
    if(!valid(row))return
    const key=i+'_'+row.driver,version=JSON.stringify(row)
    if(this.known.get(key)===version)return
    this.known.set(key,version)
    this.board.child(key).set({...row,_t:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{
     this.known.delete(key);this.error=true;this.refresh?.()
    })
   })
  },650)
 }
 watch(refresh){
  this.stop?.()
  this.refresh=refresh
  if(!this.board){
   this.waiting=refresh
   this.stop=()=>{this.waiting=null;this.refresh=null;this.stop=null}
   return
  }
  const feed=this.board
  const input=s=>{
   this.rows=[];this.error=false
   s.forEach(child=>{
    const row=child.val()
    if(!valid(row)||!/^[0-4]_/.test(child.key)||child.key.slice(2)!==row.driver)return
    this.rows.push({...row,picture:pictureId(row.picture,row.driver),mode:+child.key[0]})
    this.names.set(row.driver,row.name)
   })
   refresh()
  }
  feed.on('value',input,()=>{this.error=true;refresh()})
  this.stop=()=>{feed.off('value',input);this.refresh=null;this.stop=null}
 }
 top(mode){
  return this.rows.filter(r=>r.mode===mode&&(mode!==1||r.day===Math.floor(Date.now()/86400000)))
   .sort((a,b)=>b.points-a.points||a.driver.localeCompare(b.driver)).slice(0,10)
 }
}
