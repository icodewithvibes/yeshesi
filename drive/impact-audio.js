import {clamp} from './sim.js'
import {mass} from './contact.js'

// The bank is cut from CC0 recordings (CONTACTS.txt). A light nudge is a
// panel moving on its mounts. A side strike adds metal sliding, and a
// fast square-on hit can release glass and pieces after the initial thump.
// One panner and optional low-pass per impact, independent of frame rate.
export function impactSound(motor,force,side,kind,nearby=false){
 const ctx=motor.ctx,now=ctx.currentTime
 const a=clamp(force),wall=kind===2,glance=kind===1
 if(a<.024)return
 // A scrape can be echoed by several drivers. Give the local one priority.
 if(nearby&&now-(motor.lastContact??-1)<.17)return
 if(!nearby&&now-(motor.lastOwn??-1)<.052&&a<=(motor.lastForce||0))return
 motor.lastContact=now
 if(!nearby){motor.lastOwn=now;motor.lastForce=a}
 const variety=.93+Math.random()*.135
 const weight=mass[motor.model]??1450
 const tone=clamp(Math.pow(1600/weight,.25),.84,1.14)*variety
 const pan=clamp(side*(nearby?.95:.71),-1,1)
 if(!motor.contacts){
  motor.accent(26,(wall?1.61:glance?1.29:.88)*tone,.47,1.38*a,.305,pan)
  motor.burst(188*tone,48,1.52*a,.49,pan*.43)
  motor.burst(wall?4100:2100,360,.73*a,wall?.75:.34,pan)
  return
 }
 const pos=ctx.createStereoPanner()
 pos.pan.value=pan
 if(nearby||motor.cabin){
  const filter=ctx.createBiquadFilter()
  filter.frequency.value=nearby?1850+5000*a:3680+1800*a
  filter.Q.value=.28
  pos.connect(filter).connect(motor.bus)
 }else pos.connect(motor.bus)
 const level=(nearby?1.45*a:.15+.79*Math.sqrt(a))*(motor.cabin&&!nearby?1.09:1)
 function layer(slot,volume,pitch,delay=0){
  const n=ctx.createBufferSource(),g=ctx.createGain()
  n.buffer=motor.contacts;n.playbackRate.value=pitch;g.gain.value=volume*level
  n.connect(g).connect(pos)
  n.start(now+delay,slot*1.5,1.487)
 }
 const index=motor.impactCount=(motor.impactCount||0)+1
 const f=(index+(side>0?1:0))%2
 if(a<.245){
  layer(f,.63,.89*tone)
  if(wall||glance)layer(wall?11+f:10,.205,tone*1.05,.02)
  return
 }
 layer(f?2:1,.91,.85*tone)
 layer(a<.47||(!wall&&!glance)?3:4+(index%4),glance||wall?.47:.72,tone*(glance?1.02:.83),.008)
 if(nearby)return
 if(wall||glance){
  layer(wall?11+f:10,.136+.187*a,tone*(wall?.96:.78),.018)
 }else if(a>.75){
  layer(f?14:4+(index%4),f?.78:.47,variety*(f?.93:.796),f?.018:.036)
  if(!f)layer(13,.39,.92*variety,.094)
 }else if(a>.45)layer(17,.42,tone,.044)
 if(a>.68&&(glance||wall||index%3===0))layer(8+f,.072+.161*a,.81*tone,.104+Math.random()*.128)
 if(motor.speed>12&&a>.39&&(!wall||a>.62))
  layer(15+(index%2),(.17+.095*a)*(1-.44*motor.wet),.89*variety,.075+Math.random()*.05)
}
