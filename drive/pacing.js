import {showContact} from './contact.js'
const hintKey='yeshesi.frameBudget.1'
const week=7*24*60*60*1000
// Shed auxiliary views first. Keep the HUD independent of the scene scale.
export class Budget{
 constructor(){this.reset()}
 reset(){
  this.slow=0;this.fast=0;this.penalty=0;this.window=0
  this.samples=0;this.late=0;this.settled=0;this.recovering=false
  this.hint=false;this.store=null;this.area=0
 }
 start(target,quality,storage){
  this.reset()
  if(quality!==1||!storage)return
  // Remember only a proven performance constraint on a similar sized
  // display, never a player's identity, hardware or individual frame data.
  this.area=target.canvasWidth*target.canvasHeight
  if(!(this.area>0))return
  this.store=storage
  try{
   const h=JSON.parse(storage.getItem(hintKey))
   if(!h||!Number.isFinite(h.pixels)||!Number.isFinite(h.time))return
   const age=Date.now()-h.time,ratio=this.area/h.pixels
   if(age<0||age>=week||ratio<.88||ratio>1.17)return
   this.hint=this.recovering=target.economy=true
   target.scale=Math.min(.75,target.scale??1)
  }catch{}
 }
 opening(target,quality,ms){
  // Never respond to a slow program link or a single dropped frame. Count
  // late intervals separately, without letting a long stall skew the mean.
  if(quality!==1||this.window||target.scale<=.75||ms<=0||ms>100)return
  this.samples++
  if(ms>=30)this.late++
  if(this.samples>=10&&this.late*5>=this.samples*4){
   target.economy=this.recovering=true
   target.scale=.75
  }
 }
 remember(target,hz){
  if(!this.store)return
  if(hz<42&&target.scale<=.75){
   if(++this.settled>=4&&!this.hint){
    try{this.store.setItem(hintKey,JSON.stringify({pixels:this.area,time:Date.now()}))}catch{}
    this.hint=true
   }
  }else{
   this.settled=0
   if(this.hint&&hz>=58&&target.scale>=.9375){
    try{this.store.removeItem(hintKey)}catch{}
    this.hint=false
   }
  }
 }
 observe(target,quality,hz){
  if(quality===2){target.scale=1;target.economy=false;return}
  const low=quality===1
  this.window++
  if(low)this.remember(target,hz)
  if(hz<(low?54:51)){
   if(target.scale>.75)this.recovering=false
   this.slow++;this.fast=0
   if(!target.economy){target.economy=true;if(hz>=41)return}
   if(this.slow<2&&hz>=42)return
   target.scale=Math.max(low?.6875:.625,(target.scale??1)-(hz<40?.125:.0625))
   this.slow=0
   this.penalty=Math.min(8,this.penalty+1)
  }else if(hz>=58){
   this.slow=0
   if(++this.fast>=(this.recovering?2:6+this.penalty)){
    if(target.scale>=1)target.economy=false
    else target.scale=Math.min(1,target.scale+.0625)
    if(target.scale>=1)this.recovering=false
    this.fast=0;this.penalty=Math.max(0,this.penalty-1)
   }
  }else this.slow=this.fast=0
 }
}

// Initial WebGL compilation or a window move can stall a single frame.
// One outlier must not keep the scene blurry for the next seven seconds.
// The visible FPS readout and benchmark always retain the actual interval.
export function measuredWindow(frames,span,peak){
 // A slow first shader link can outlast the entire first window. Wait
 // for part of a second of real driving before reducing scene detail.
 return frames>=4&&span>=1100&&(peak<=100||span-peak>=720)
}
export function sustainedRate(frames,span,peak){
 const normal=span-peak
 if(frames>1&&peak>100&&normal>0)return (frames-1)*1000/normal
 return frames*1000/Math.max(1,span)
}

// A lower preset can afford one extra scene render in a driving frame.
// On a slow display, both timers often become overdue together. Service
// the earlier deadline and keep the other timer intact for the next frame.
// Bits 1 and 2 select the road and the car paint or rear mirror, respectively.
export function reflectionPass(roadAge,roadInterval,otherAge,otherInterval){
 const road=roadAge-roadInterval,other=otherAge-otherInterval
 return road>0&&road>=other?1:other>0?2:0
}

// Draw at the display clock between 10 ms physics ticks. Keep the next
// integral tick and every transmitted pose exact, including during replays.
export function present(road,d,view,t,dt,remainder,map,labels){
 if(remainder<.00001||remainder>=.01){
  if(!d.remotes?.length){map?.();road.render(d,view,false,t,dt);labels?.();return}
  remainder=0
 }
 const s=d.s,x=d.x
 d.s+=d.v*remainder;d.x+=d.lat*remainder
 for(const o of d.traffic){
  o.renderS=o.s;o.renderX=o.x
  o.s+=o.v*remainder
  o.x+=((o.lat||0)+Math.sin(o.rot)*o.v)*remainder
 }
 // The radar, usernames and car meshes share one position at display time.
 const friends=d.remotes
 if(friends)for(const o of friends){
  o.renderS=o.s;o.renderX=o.x
  o.s+=o.v*remainder;o.x+=o.lat*remainder
  if(o.guard)showContact(d,o,dt)
 }
 try{map?.();road.render(d,view,false,t,dt);labels?.()}
 finally{
  d.s=s;d.x=x
  if(friends)for(const o of friends){o.s=o.renderS;o.x=o.renderX}
  for(const o of d.traffic){o.s=o.renderS;o.x=o.renderX}
 }
}
