import * as T from './three.js'
import {fitted} from './fitment.js'
import {palette} from './mesh.js'
import {profile} from './garage.js'

// These are the same silhouettes the road normally draws one at a time.
// Beyond the reflection range, group them into one draw. Stable slots let
// the GPU keep the body geometry when cars change order or leave the view.
// Only pose, paint, indicators and brake lights change every frame.
const capacity=22
const order=(a,b)=>a.z-b.z
export class Distant{
 constructor(simple,material){
  this.source=simple.map(m=>m.geometry)
  this.count=0;this.serial=0
  this.entries=[];this.sorted=[];this.lastOrder=[]
  this.transforms=new Float32Array(capacity*16)
  this.block=Math.max(...this.source.map(g=>g.attributes.position.count))
  const maxIndex=Math.max(...this.source.map(g=>g.index.count))
  const size=this.block*capacity
  const geo=this.geometry=new T.BufferGeometry()
  const list=size<65536?new Uint16Array(maxIndex*capacity):new Uint32Array(maxIndex*capacity)
  geo.setIndex(new T.BufferAttribute(list,1).setUsage(T.DynamicDrawUsage))
  this.names=['position','normal','uv','shade']
  for(const k of this.names){
   const n=this.source[0].attributes[k].itemSize
   geo.setAttribute(k,new T.BufferAttribute(new Float32Array(size*n),n).setUsage(T.DynamicDrawUsage))
  }
  const row=new Uint8Array(size)
  for(let i=0;i<capacity;i++){
   row.fill(i,this.block*i,this.block*(i+1))
   this.entries.push({id:-1,slot:i,z:0,used:-1})
  }
  geo.setAttribute('vehicleId',new T.BufferAttribute(row,1))
  material.defines.FLEET_SIZE=capacity
  material.uniforms={...material.uniforms,fleet:{value:this.transforms}}
  const mesh=this.mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=521
 }
 begin(){
  this.count=0
  this.serial++
  this.sorted.length=0
 }
 add(t,z,turn){
  if(this.count>=capacity||t.damage)return false
  const id=t.model
  // Keep each model in a slot between frames. Prefer vacant entries
  // before evicting any recently visible geometry.
  let entry
  for(const slot of this.entries){
   if(slot.used===this.serial)continue
   if(slot.id===id){entry=slot;break}
   if(!entry||slot.used<entry.used)entry=slot
  }
  const i=entry.slot
  if(entry.id!==id){
   const source=this.source[id]
   for(const k of this.names){
    const target=this.geometry.attributes[k],data=source.attributes[k].array
    const start=i*this.block*target.itemSize
    target.array.set(data,start);target.addUpdateRange(start,data.length);target.needsUpdate=true
   }
   entry.id=id;this.dirty=true
  }
  entry.used=this.serial;entry.z=z
  this.sorted.push(entry);this.count++
  const m=this.transforms,n=i*16,color=palette[t.color],yaw=t.rot+t.spin,fit=fitted[id]
  m[n]=t.x;m[n+1]=z;m[n+2]=Math.cos(yaw);m[n+3]=Math.sin(yaw)
  m[n+4]=(color>>16)/255;m[n+5]=(color>>8&255)/255;m[n+6]=(color&255)/255;m[n+7]=id
  m[n+8]=fit?.tail[0]??.593;m[n+9]=fit?.tail[1]??profile[id][4];m[n+10]=fit?.L??profile[id][0];m[n+11]=turn
  m[n+12]=t.brake
  return true
 }
 show(){
  this.mesh.visible=this.count>0
  if(!this.count)return
  this.sorted.sort(order)
  for(let i=0;i<this.count;i++)if(this.lastOrder[i]!==this.sorted[i])this.dirty=true
  if(!this.dirty&&this.previous===this.count)return
  // Transparent glass and lamp spill need the same far-to-near order
  // as individual cars. Only the index range moves on an overtake.
  const target=this.geometry.index
  let k=0
  for(let i=0;i<this.count;i++){
   const part=this.sorted[i],index=this.source[part.id].index.array
   this.lastOrder[i]=part
   const start=part.slot*this.block
   for(let j=0;j<index.length;j++)target.array[k++]=start+index[j]
  }
  target.addUpdateRange(0,k);target.needsUpdate=true
  this.geometry.setDrawRange(0,k)
  this.previous=this.count;this.dirty=false
 }
}
