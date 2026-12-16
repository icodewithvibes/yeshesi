import assert from 'node:assert/strict'
import {solve,apply,chassis,mass,settle} from '../drive/contact.js'
import {Drive} from '../drive/sim.js'
const vehicle=(model,x,s,v,lat=0)=>({...chassis(model),x,s,v,lat})
function crash(a,b){
 const momentum=key=>mass[a.model]*a[key]+mass[b.model]*b[key]
 const energy=()=>[a,b].reduce((sum,c)=>sum+mass[c.model]*(c.lat**2+c.v**2+c.spinRate**2*((c.width-.021)**2+(c.half-.055)**2)/3),0)
 const px=momentum('lat'),ps=momentum('v'),e=energy()
 const pair=solve(a,b)
 assert(pair);apply(a,pair.a);apply(b,pair.b)
 assert(Math.abs(momentum('lat')-px)<.0001&&Math.abs(momentum('v')-ps)<.0001)
 assert(energy()<=e+.001)
 assert(a.damage&&b.damage)
 return pair
}
for(let id=0;id<10;id++){
 const a=vehicle(id,0,0,51),b=vehicle(2,0,a.half+2.03,26)
 crash(a,b)
 assert.equal(a.spinRate,0)
 assert.equal(b.spinRate,0)
 assert.equal(a.damage&255,a.damage);assert.equal(b.damage&65280,b.damage)
 assert(a.v<b.v)
}
const heavy=vehicle(6,0,0,45),light=vehicle(4,.74,4.29,24)
crash(heavy,light)
assert(45-heavy.v<light.v-24)
assert(Math.abs(heavy.spinRate)>.1&&Math.abs(light.spinRate)>.1)
for(let i=0;i<200;i++){settle(heavy,.01);settle(light,.01)}
assert(Math.abs(heavy.spin)<.003&&Math.abs(light.spin)<.003)
const left=vehicle(6,0,0,44,5),right=vehicle(9,1.89,.09,40)
crash(left,right)
assert(left.lat<right.lat&&left.damage>>>24&&right.damage&0xff0000)
assert(!solve(vehicle(6,0,0,44),vehicle(9,2,0,48)))
const cfg={car:6,grip:0,mode:0,start:3,density:1,wet:1,flow:1}
const d=new Drive(cfg)
const before={s:d.s,age:d.age,hits:d.hits,points:d.points,v:d.v}
d.damage=left.damage;d.repair()
assert(!d.damage);for(const k of Object.keys(before))assert.equal(d[k],before[k])
const t=d.traffic[0];t.damage=right.damage;d.spawn(t,800)
assert(!t.damage)
assert.deepEqual([0,1,2,3].map(density=>new Drive({...cfg,density}).traffic.length),[17,28,46,0])
console.log('10 bumper impacts, momentum, energy, mass, angular recovery, sideswipe, clearance, repair, traffic recycling and four densities passed')
