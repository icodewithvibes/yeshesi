import {driverPic} from './portraits.js'
import {Vector3} from './three.js'
import {fitted} from './fitment.js'
import {clamp} from './sim.js'
const point=new Vector3()
const heights=[1.47,1.29,1.57,1.87,1.26,1.38]
const labels=new Map()
const used=[]
// Apply the same tangent-frame highway bend as the vertex shader, then the
// real view and projection matrices (including speed FOV and head movement).
export function driverNames(root,road,d){
 if(!d.remotes.length&&!labels.size)return
 const w=innerWidth,h=innerHeight
 const travel=road.U.travel.value,a=travel*.0072722052,b=travel*.01272636
 used.length=0
 for(const [actor,el] of labels)if(!d.remotes.includes(actor)){el.remove();labels.delete(actor)}
 for(const o of d.remotes){
  let tag=labels.get(o)
  if(!tag){
   tag=document.createElement('span');tag.innerHTML=driverPic(o.picture,o.driver);tag.append(o.name)
   root.append(tag);labels.set(o,tag)
  }
  const z=o.s-d.s,f=z*.0072722052,g=z*.01272636
  if(o.pending||o.away||o.stale||z>112||z< -4){tag.hidden=true;continue}
  point.set(o.x+26*(Math.sin(a+f)-Math.sin(a)-f*Math.cos(a))+6*(Math.cos(b+g)-Math.cos(b)+g*Math.sin(b)),
   (fitted[o.model]?.H??heights[o.model]??1.42)+.14+2.65*(Math.sin(b+g)-Math.sin(b)-g*Math.cos(b)),-z).project(road.cam)
  // Keep a direction marker as the side of a car leaves the view.
  const edge=Math.abs(point.x)
  if(point.z< -1||point.z>1||edge>1.45||Math.abs(point.y)>.85){tag.hidden=true;continue}
  const scale=clamp(1.04-z*.0045,.75,1)*clamp(w/1050,.79,1.19)
  const half=(o.name.length*4.56+28)*scale
  const direction=edge>1-2*half/w?(point.x<0?'left':'right'):''
  if(tag.dataset.side!==direction)tag.dataset.side=direction
  const x=clamp((.5+.5*point.x)*w,half,w-half)
  let y=(.5-.5*point.y)*h-12
  for(let step=0;step<6&&used.some(t=>Math.abs(t.x-x)<t.half+half+5&&Math.abs(t.y-y)<26*scale);step++)y-=28*scale
  used.push({x,y,half})
  tag.hidden=false
  tag.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-100%) scale('+scale.toFixed(2)+')'
  tag.style.opacity=clamp((112-z)*.04,0,1)*clamp((1.45-edge)*4,0,1)*(o.uncertain?.46:1)
 }
}
