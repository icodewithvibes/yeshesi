import {partsCatalog,partKey} from './upgrades.js'
import {specs} from './sim.js'

// Permanent inventory ids. Add new vinyls at the end, never renumber a print.
export const openPrints=['Silver ryū','Undertow','Sakura','Wildfire','Club 07','Ridgeline','Quicksilver','Blue hour']
export const earnedPrints=['Snowblind','Sunfall','Circuitry','Slipstream','Sidewinder','Redline','High tide','Night run']
export const prints=[...openPrints,...earnedPrints,'Leopard','Tiger','Razorthorn','Koi','Zebra','Viper','Ripple','Breaker','Prism','Diamond']
const handling=['tire','brake','susp','diff','aero','light']
const power=['turbo','boost','power','gear','cool','clutch']
const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max
const carIndex=n=>whole(n,specs.length-1)
const levels=['Stock','I','II','III']
export const extended=id=>Number.isInteger(id)&&id>openPrints.length&&id<=prints.length
export const exclusive=id=>extended(id)&&id<=openPrints.length+earnedPrints.length
export const prizeKey=p=>p.print?'v'+p.print:p.key?p.car+'-'+p.key+'-'+p.level:'credits'
export const prizeName=p=>{
 if(p.print)return prints[p.print-1]
 if(p.extra)return '+'+p.extra+' CR'
 const part=partKey.get(p.key)
 return (specs[p.car].ev&&part.electric||part.name)+' '+levels[p.level]
}
export const prizeDetail=p=>p.print?'Vinyl · All cars':p.extra?'Collection complete':specs[p.car].name
export const capacity=()=>earnedPrints.length+specs.length*partsCatalog.length*3

// Restore the album only from real inventory. A forged or obsolete history
// entry can't upgrade a car, spend credits or supply HTML for a reward.
export function restorePrizes(c,stored){
 const log=[],seen=new Set(),days=new Set()
 if(!Array.isArray(stored))return log
 for(const row of stored.slice(-capacity()-3)){
  if(!whole(row?.day,c.goals.day)||!whole(row.goal,2))continue
  const {day,goal,print,car,key,level,extra}=row
  const stamp=day*3+goal
  if(days.has(stamp))continue
  const p={day,goal}
  if(exclusive(print))p.print=print
  else if(carIndex(car)&&partKey.has(key)&&whole(level,3)&&level&&(c.garage[car]?.owned[key]||0)>=level)Object.assign(p,{car,key,level})
  else if(day===c.goals.day&&extra===400)p.extra=extra
  else continue
  const id=prizeKey(p)
  if(!p.extra&&seen.has(id))continue
  seen.add(id);days.add(stamp);log.push(p)
 }
 return log
}

// A preview and a grant use the same selection. Inspect the actual chassis
// AGAIN on completion, in case a player bought a stage or switched cars.
export function offer(c,goal,car,reserved=[]){
 const day=c.goals.day
 const base={day,goal}
 const avoid=new Set(reserved.map(prizeKey))
 const print=()=>{
  for(let id=openPrints.length+1;exclusive(id);id++)
   if(!avoid.has('v'+id)&&!c.hasPrint(id))return {...base,print:id}
 }
 if(!goal){
  const art=print()
  if(art)return art
 }
 const primary=goal===2||goal===0&&day%2?power:handling
 const groups=[primary,primary===power?handling:power]
 for(let step=0;step<specs.length;step++){
  const slot=((carIndex(car)?car:10)+step)%specs.length
  const owned=c.garage[slot]?.owned
  // Prefer another part for the selected car to switching a driver
  // to a different build. Only use a different car if this one is maxed.
  for(let fresh=1;fresh>=0;fresh--)for(const keys of groups)for(let i=0;i<keys.length;i++){
   const key=keys[(day+goal*5+i)%keys.length]
   if(fresh&&reserved.some(r=>r.car===slot&&r.key===key))continue
   let level=(owned?.[key]||0)+1
   while(level<=3&&avoid.has(prizeKey({car:slot,key,level})))level++
   if(level<=3)return {...base,car:slot,key,level}
  }
 }
 return print()||{...base,extra:400}
}
export function grant(c,goal,car){
 // Finish goals in any order. Protect prizes shown against earlier
 // unfinished goals even if the driver runs a Formula race first.
 const reserved=[]
 for(let i=0;i<goal;i++)if(!(c.goals.paid&(1<<i)))reserved.push(offer(c,i,car,reserved))
 let p=offer(c,goal,car,reserved)
 // At the end of the collection the only options may be stages of a
 // single part. Give the next real stage before any overflow credits.
 if(p.extra||p.key&&p.level>(c.garage[p.car]?.owned[p.key]||0)+1)p=offer(c,goal,car)
 if(p.key)c.build(p.car).owned[p.key]=p.level
 // Don't change fitted stages, the live physics or an existing paint job.
 c.prizes.push(p)
 return p
}
