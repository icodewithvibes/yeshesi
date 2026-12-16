import assert from 'node:assert/strict'
import {project,fitCircuit} from '../drive/radar.js'
import {lane} from '../drive/sim.js'
import {monza} from '../drive/monza.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
for(let z=-16;z<=84;z++){
 const centre=project(0,z)
 near(centre.x,320)
 assert.ok(centre.y>0&&centre.y<132&&centre.y>project(0,z+1).y)
 for(let i=0;i<4;i++){
  const a=project(lane(i-.5),z),b=project(lane(i+.5),z),p=project(lane(i),z)
  near(p.x,(a.x+b.x)*.5)
  near(a.y,p.y);near(b.y,p.y)
  near(b.x-a.x,3.98*p.scale)
  assert.ok(a.x>0&&b.x<640)
 }
}
const fit=fitCircuit(monza.map(([x,z])=>({x,z})))
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
const scale=distance(fit(0,0),fit(1,0))
for(const [i,point] of monza.entries()){
 const next=monza[(i+1)%monza.length],p=fit(...point)
 near(distance(p,fit(...next)),distance(point,next)*scale)
 assert.ok(p[0]>=17&&p[0]<=623&&p[1]>=15&&p[1]<=177)
}
console.log('404 lane centres aligned. Circuit distances proportional on every segment.')
