// One source for the parts counter and the 100 Hz simulation. A stage replaces
// the previous stage. Unlocked parts can always be refitted for free.
export const hp=[586,714,408,685,484,511,707,650,495,717,646,623,592,1479,1020,845,1600,1817,1750]
export const partsCatalog=[
 {key:'power',name:'Engine',electric:'Inverter',cost:[190,620,1550],effect:'More power throughout the rev range',evEffect:'Deliver more power to the motors',unit:'power',values:[0,6,12,19]},
 {key:'boost',name:'Nitrous',electric:'Overboost',cost:[140,465,1120],effect:'Hold Shift above 20 mph. Clean passes refill the bottle.',evEffect:'Hold Shift above 20 mph. Clean passes replenish the pack.',unit:'seconds',values:[0,2.6,4,5.5]},
 {key:'brake',name:'Brakes',cost:[90,280,740],effect:'Larger rotors and faster initial bite',unit:'braking',values:[0,5,10,16]},
 {key:'tire',name:'Tires',cost:[120,375,880],effect:'More cornering grip and less wheelspin in the rain',unit:'grip',values:[0,4,8,12]},
 {key:'susp',name:'Suspension',cost:[110,365,925],effect:'Tighter response with less body roll',unit:'less roll',values:[0,9,18,27]},
 {key:'gear',name:'Gearbox',electric:'Throttle',cost:[100,335,840],effect:'Shorter shifts under load',evEffect:'Faster pedal response from the motors',unit:'faster',values:[0,13,26,40]},
 {key:'light',name:'Weight reduction',cost:[220,685,1490],effect:'Less mass to accelerate and stop',unit:'lighter',values:[0,3,6,9]},
 {key:'cool',name:'Cooling',cost:[125,390,900],effect:'Faster recharge between boosts',unit:'recovery',values:[0,20,45,75]},
 {key:'turbo',name:'Twin turbos',electric:'Motor windings',cost:[250,750,1860],effect:'Boost builds with revs and holds between shifts',evEffect:'Increase output as road speed climbs',unit:'peak power',values:[0,5,10,15]},
 {key:'diff',name:'Differential',electric:'Vectoring',cost:[185,465,985],effect:'Keep driving out of a turn with less wheelspin',unit:'less slip',values:[0,12,23,35]},
 {key:'aero',name:'Active aero',cost:[220,540,1180],effect:'Add downforce as you accelerate beyond 70 mph',unit:'fast grip',values:[0,4,8,13]},
 {key:'clutch',name:'Flywheel',electric:'Controller',cost:[95,315,805],effect:'Pick up revs faster after a lift or shift',evEffect:'Faster torque delivery on throttle changes',unit:'response',values:[0,14,26,42]}
]
export const partKey=new Map(partsCatalog.map(p=>[p.key,p]))
export const stage=n=>Number.isInteger(n)&&n>=0&&n<=3?n:0
const pct=(key,i)=>partKey.get(key).values[stage(i)]*.01
export function price(part,owned,choice){
 return choice<=owned?0:part.cost.slice(owned,choice).reduce((sum,n)=>sum+n,0)
}
export function buildStats(parts={},car=0){
 const motor=1+pct('power',parts.power),induction=pct('turbo',parts.turbo),power=motor*(1+induction),weight=1-pct('light',parts.light)
 return {
  power,weight,horsepower:Math.round(hp[car]*power),
  speed:1+(power-1)*.39,
  torque:motor/weight,induction,diff:pct('diff',parts.diff),aero:pct('aero',parts.aero),response:1+pct('clutch',parts.clutch),
  shift:1-pct('gear',parts.gear),grip:1+pct('tire',parts.tire),
  brake:(1+pct('brake',parts.brake))/Math.sqrt(weight),
  roll:1-pct('susp',parts.susp),turn:1+.065*stage(parts.susp),
  tank:partKey.get('boost').values[stage(parts.boost)],
  jet:stage(parts.boost)?3.05+.85*stage(parts.boost):0,
  recovery:1+pct('cool',parts.cool)
 }
}
