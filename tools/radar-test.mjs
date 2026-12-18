import assert from 'node:assert/strict'
import {body,chassis,solve} from '../drive/contact.js'
import {present} from '../drive/pacing.js'
import {projectedHull,project,fitCircuit,conflict} from '../drive/radar.js'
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
// Independent polygon test on the rendered HUD corners. It must return
// the same contact decision as the world-space solver for every car pair.
function intersects(a,b){
 for(const poly of [a,b])for(let i=0;i<4;i++){
  const at=poly[i],next=poly[(i+1)%4]
  const proj=p=>p.x*(next.y-at.y)-p.y*(next.x-at.x)
  const left=a.map(proj),right=b.map(proj)
  if(Math.max(...left)<=Math.min(...right)||Math.max(...right)<=Math.min(...left))return false
 }
 return true
}
let total=0
for(let i=0;i<19;i++)for(let j=0;j<19;j++)for(let k=0;k<66;k++){
 const a={...chassis(i),x:1,s:100,v:50,yaw:Math.sin(i+k*.154)*.52}
 const b={...chassis(j),x:a.x+4.1*Math.sin(k+j*.062),s:100+5.68*Math.cos(k*.09+i),v:34,rot:Math.cos(j+k*.2)*2.93}
 const onMap=intersects(projectedHull(a,100),projectedHull(b,100))
 assert.equal(onMap,!!solve(a,b),'radar disagreement '+[i,j,k].join('/'))
 total++
}
const state={...chassis(7),v:85,lat:3,s:100,x:-.3,traffic:[{...chassis(16),s:104.8,x:0,v:23,rot:0}]}
let rendered
present({render(d){assert.deepEqual(rendered,projectedHull(d.traffic[0],d.s))}},state,0,80,.016,.009,
 ()=>{rendered=projectedHull(state.traffic[0],state.s)})
assert.equal(state.s,100);near(state.traffic[0].s,104.8);near(state.x,-.3)
assert(body(state).w>0)
console.log(total,'angled contact checks agreed. Same sub-tick radar and road positions. State restored.')

// Time-to-contact is symmetric for a car closing from the rear and
// changes if a neighbour merges before the front bumper clears.
let checks=0
for(let i=0;i<19;i++)for(let j=0;j<19;j++){
 const a={...chassis(i),x:0,s:120,v:63,yaw:0}
 const b={...chassis(j),x:0,s:150,v:26,rot:0}
 const width=body(a).w+body(b).w,length=body(a).h+body(b).h
 near(conflict(a,b),(30-length)/37)
 near(conflict(a,b),conflict(b,a))
 b.x=width+.002;assert.equal(conflict(a,b),Infinity)
 b.lat=-2;near(conflict(a,b),(30-length)/37)
 b.lat=2;assert.equal(conflict(a,b),Infinity)
 b.lat=-14;assert.equal(conflict(a,b),Infinity)
 b.s=121;b.x=width+1;b.v=63;b.lat=-3;near(conflict(a,b),1/3)
 b.s=168;b.x=0;b.lat=0;b.v=65;assert.equal(conflict(a,b),Infinity)
 b.v=45;assert.equal(conflict(a,b),Infinity)
 b.rot=.3;b.x=1.93;b.s=120;near(conflict(a,b),0)
 checks+=10
}
console.log(checks,'closure, opening, side traffic, lane change and horizon checks passed')
