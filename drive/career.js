import {grant,offer,restorePrizes,prints,exclusive} from './prizes.js'
import {specs} from './sim.js'
import {partKey,stage,price} from './upgrades.js'
// Credits and progression live on this device. Peers can never write to the wallet.
export const ranks=['Rookie','Street','Sport','Pro','Elite','Apex','Legend']
const floors=[0,250,1000,3000,8000,18000,40000]
const rankFor=xp=>floors.reduce((i,x,j)=>xp>=x?j:i,0)
export const editions=[
 ['Moonstone',150,0,0xc3cbd8,0x1a2431,0x434f60,0xb33126,0,3,2],
 ['Afterglow',400,0,0x841c28,0x181719,0xc2c7d1,0xcb302e,0,1,1],
 ['Tidal',750,1,0x123869,0xe5edf6,0xb8c4cf,0xecab30,1,5,3],
 ['Black ice',1350,1,0x16171b,0x798699,0x939ca7,0xb4cce1,2,4,4],
 ['Porcelain',1900,2,0xedebe2,0x881b23,0x2b292a,0xb81516,0,0,1],
 ['Quicksilver',3000,3,0x838c9d,0x252631,0x25262a,0xd84b2d,2,2,3]
]
const limit=999999999
const whole=(x,max=limit)=>Number.isSafeInteger(x)&&x>=0&&x<=max
const id=()=>Math.random().toString(36).slice(2,10).padEnd(8,'0')
const key='yeshesi.career.v1'
// All three goals are evaluated on local, scored actions only. Store the
// paid flags with the wallet in the same write. A rejoin, a different car
// or a second run must not be able to claim a completed goal again.
export const utcDay=()=>Math.floor(Date.now()/86400000)
const tally=['passes','precise','cuts','chain','races']
function readProgress(row,day){
 const valid=whole(row?.day)&&row.day>=day
 const values={day:valid?row.day:day,paid:valid&&whole(row.paid,7)?row.paid:0}
 for(const key of tally)values[key]=valid&&whole(row[key],1e6)?row[key]:0
 return values
}
function targets(day){
 const passes=[5,6,7][day%3],chain=[6,8,7][day%3]
 return [
  ['passes',passes,140,'On the move','Pass '+passes+' cars across scored drives'],
  day%2?['precise',3,220,'Precision','Earn three threads, cuts or splits']:['cuts',2,220,'Lane change','Link two cuts or splits across drives'],
  ['chain',chain,320,'Full stride','Build a '+chain+'-pass chain or finish a Formula race']
 ]
}
export class Career{
 constructor(storage){
  this.storage=storage
  let data={}
  try{data=JSON.parse(storage.getItem(key))||{}}catch{this.temporary=true}
  this.driver=/^[a-z0-9]{8}$/.test(data.driver)?data.driver:id()
  this.xp=whole(data.xp)?data.xp:0
  this.credits=whole(data.credits)?data.credits:0
  this.goals=readProgress(data.goals,utcDay())
  this.owned=editions.map((_,i)=>data.owned?.[i]===true)
  this.garage={}
  for(let car=0;car<specs.length;car++){
   const row=data.garage?.[car]
   if(!row)continue
   const build=this.build(car)
   for(const key of partKey.keys()){
    const max=stage(row.owned?.[key])
    if(!max)continue
    build.owned[key]=max;build.fitted[key]=Math.min(max,stage(row.fitted?.[key]))
   }
  }
  this.prizes=restorePrizes(this,data.prizes)
  this.unseen=whole(data.unseen,this.prizes.length)?data.unseen:0
  this.boards=Array.from({length:5},(_,i)=>Array.isArray(data.boards?.[i])?data.boards[i].filter(r=>r&&whole(r.car,specs.length-1)&&whole(r.points)&&whole(r.rank,6)&&whole(r.time,9e15)&&/^[a-z0-9]{8}$/.test(r.driver)).slice(0,10):[])
  this.start(0)
 }
 get rank(){return rankFor(this.xp)}
 get remaining(){return (floors[this.rank+1]||this.xp)-this.xp}
 get fraction(){return this.remaining?(this.xp-floors[this.rank])/(floors[this.rank+1]-floors[this.rank]):1}
 save(){
  const {driver,xp,credits,owned,boards,garage,goals,prizes,unseen}=this
  try{this.storage.setItem(key,JSON.stringify({driver,xp,credits,owned,boards,garage,goals,prizes,unseen}));this.temporary=false}catch{this.temporary=true}
 }
 hasPrint(id){
  return Number.isInteger(id)&&id>0&&id<=prints.length&&(!exclusive(id)||this.prizes.some(p=>p.print===id))
 }
 seen(){
  if(!this.unseen)return
  this.unseen=0;this.save()
 }
 // Keep today's paid goals from the previous release. Add each missed
 // item once, without replaying any XP, credits or leaderboard events.
 catchUp(car){
  const {paid,day}=this.goals
  if(!paid)return
  let changed=false
  for(let i=0;i<3;i++)if((paid&(1<<i))&&!this.prizes.some(p=>p.day===day&&p.goal===i)){
   const p=grant(this,i,car)
   if(p.extra)this.credits=Math.min(limit,this.credits+p.extra)
   else this.unseen++
   changed=true
  }
  if(changed)this.save()
 }
 rollDay(){
  const day=utcDay()
  if(day>this.goals.day){
   this.goals=readProgress(null,day)
   this.prizes=this.prizes.filter(p=>!p.extra)
  }
  return this.goals
 }
 // UI can preview a new prize without changing ownership.
 daily(car=10){
  const g=this.rollDay(),reserved=[]
  return targets(g.day).map(([key,total,bonus,title,detail],i)=>{
   const done=Boolean(g.paid&(1<<i))
   const prize=done?this.prizes.find(p=>p.day===g.day&&p.goal===i):offer(this,i,car,reserved)
   if(!done)reserved.push(prize)
   return {key,total,bonus,title,detail,done,prize,count:done?total:Math.min(total,g[key])}
  })
 }
 advance(tag,chain=0,car){
  const g=this.rollDay()
  if(tag==='race')g.races=1
  else{
   g.passes=Math.min(99,g.passes+1)
   if(tag==='THREAD'||tag==='CUT'||tag==='SPLIT')g.precise=Math.min(99,g.precise+1)
   if(tag==='CUT'||tag==='SPLIT')g.cuts=Math.min(99,g.cuts+1)
   if(whole(chain))g.chain=Math.max(g.chain,Math.min(chain,99))
  }
  this.bonus=0;this.goalName='';this.won=[]
  for(const [i,[key,total,bonus,title]] of targets(g.day).entries()){
   if((g.paid&(1<<i))||g[key]<total&&!(key==='chain'&&g.races))continue
   g.paid|=1<<i
   this.goalName=this.bonus?'Multiple goals':title
   const item=grant(this,i,car)
   if(!item.extra){this.unseen++;this.won.push(item);this.runPrizes.push(item)}
   this.bonus+=bonus+(item.extra||0)
  }
  this.bonus=Math.min(this.bonus,limit-this.credits)
  this.credits+=this.bonus
  return this.bonus
 }
 build(car){
  if(whole(car,specs.length-1))return this.garage[car]??={owned:{},fitted:{}}
 }
 fit(car,key,n){
  const part=partKey.get(key)
  if(!part||!whole(car,specs.length-1)||!whole(n,3))return false
  const {owned,fitted}=this.build(car)
  const current=owned[key]||0
  if(n>current){
   const charge=price(part,current,n)
   if(this.credits<charge)return false
   this.credits-=charge;owned[key]=n
  }
  fitted[key]=n
  this.save();return true
 }
 racePay(laps,position,count,penalty,car=10){
  this.bonus=0;this.won=[];this.goalName=''
  if(!whole(laps,3)||laps<1||!whole(position,6)||!position||!whole(count,6)||position>count||!whole(penalty))return 0
  const pay=Math.min(limit-this.credits,laps*140+(count-position)*32+(penalty===0?70:0))
  this.credits+=pay;this.xp=Math.min(limit,this.xp+Math.ceil(pay*.61))
  this.advance('race',0,car)
  this.save()
  return pay+this.bonus
 }
 start(mode,room=false){
  this.mode=room?4:mode===4?-1:mode
  this.run=id();this.day=Math.floor(Date.now()/86400000)
  this.earned=0;this.gained=0;this.lastPoints=0;this.bonus=0;this.bonuses=0;this.goalName='';this.won=[];this.runPrizes=[]
 }
 post(driver,rank,car,points,picture,name){
  const rows=this.boards[this.mode],time=Date.now()
  if(!rows||!whole(points)||!points||!whole(car,specs.length-1)||!whole(rank,6)||!/^[a-z0-9]{8}$/.test(driver))return false
  const i=rows.findIndex(r=>this.mode===4?r.driver===driver:r.run===this.run)
  if(i>=0){
   if(rows[i].points>=points)return false
   rows.splice(i,1)
  }
  rows.push({driver,rank,car,points,time,run:this.run,day:this.day,picture,name})
  rows.sort((a,b)=>b.points-a.points||a.time-b.time)
  if(this.mode===1)for(let i=rows.length-1;i>=0;i--)if(rows[i].day!==this.day)rows.splice(i,1)
  rows.length=Math.min(rows.length,10)
  return true
 }
 score(tag,points,car,chain=0){
  this.bonus=0;this.goalName='';this.won=[]
  if(this.mode<0||!whole(points)||points<=this.lastPoints)return 0
  const delta=points-this.lastPoints
  this.lastPoints=points
  const pay=Math.min(limit-this.credits,Math.ceil(delta/6)+({SPLIT:35,CUT:25,THREAD:12}[tag]||0))
  const xp=Math.min(limit-this.xp,Math.ceil(delta/10))
  this.credits+=pay;this.xp+=xp
  this.advance(tag,chain,car)
  this.gained+=xp;this.earned+=pay+this.bonus;this.bonuses+=this.bonus
  if(this.mode===0||this.mode===4)this.post(this.driver,this.rank,car,points)
  this.save()
  return pay
 }
 finish(car){
  if(this.mode>0&&this.mode<4&&this.post(this.driver,this.rank,car,this.lastPoints))this.save()
 }
 rival(driver,rank,car,points,picture,name){
  if(this.mode!==4||driver===this.driver||!whole(points))return
  if(this.post(driver,rank,car,points,picture,name))this.save()
 }
 buy(i){
  const pack=editions[i]
  if(!pack||this.owned[i]||this.rank<pack[2]||this.credits<pack[1])return false
  this.credits-=pack[1];this.owned[i]=true;this.save();return true
 }
}
