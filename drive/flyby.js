import {clamp,specs} from './sim.js'

// 1.5 seconds of seamless source per sound, with 250 ms of matching
// material on each side. One decode, shared by every moving source.
export const baseRate=id=>id>=20?8640:2880
export const electric=id=>id===14||id===15
const bulk=[.86,.79,.71,1.23,.72,.99,1.27,1.02,.86,1.11,.86,1.12,1,1.07,.95,1.44,.83,.91,.81,1,.73,.76,.75,.77]
export async function loadBank(ctx,asset='drive/acoustics.ogg',seconds=56,channels=1){
 const embedded=window.media?.[asset]
 for(let attempt=0;attempt<(embedded?1:2);attempt++){
  try{
   const response=await fetch(embedded||asset+(attempt?'?recover=1':''))
   if(!response.ok||response.status===204)continue
   const bytes=await response.arrayBuffer()
   if(!bytes.byteLength)continue
   const bank=await ctx.decodeAudioData(bytes)
   if(bank.duration>=seconds-.06&&bank.numberOfChannels===channels)return bank
  }catch{/* A cache miss or partial transfer can leave an empty buffer. */}
 }
 throw Error('Missing sound samples in '+asset)
}
export function loop(ctx,bank,id,to,offset=0){
 const source=ctx.createBufferSource()
 source.buffer=bank;source.loop=true
 source.loopStart=id*2+.25;source.loopEnd=source.loopStart+1.5
 source.connect(to);source.start(ctx.currentTime,source.loopStart+offset%1.5)
 return source
}

// The listener sits on the car. Work in its local frame so a passing
// rival stays on the correct side through a hairpin or the start line.
export function ear(out,d,target){
 let dx,dz,side,closing
 if(d.cfg.formula){
  const s=Math.sin(d.heading),c=Math.cos(d.heading)
  const x=target.px-d.px,z=target.pz-d.pz,angle=target.heading-d.heading
  dx=c*x+s*z;dz=s*x-c*z
  closing=d.v-target.v*Math.cos(angle)
  side=target.v*Math.sin(angle)
 }else{
  dx=target.x-d.x;dz=target.s-d.s
  closing=d.v-target.v
  side=(target.side??((target.lat||0)+(target.rot||0)*target.v))-(d.lat||0)
 }
 const dist2=dx*dx+dz*dz
 if(!(dist2<46*46))return false
 const dist=Math.sqrt(dist2+1.2),radial=(dz*closing-dx*side)/dist
 out.dx=dx;out.dz=dz;out.range=dist;out.closing=closing
 out.pitch=clamp(343/(343-radial),.71,1.39)
 out.pan=clamp(dx/Math.sqrt(dx*dx+dz*dz*.083+1.24),-.945,.945)
 out.speed=clamp(Math.abs(closing)/49)
 return true
}

// Network and traffic poses have speed and brake state but no crank
// sensor. Estimate the gear from road speed with hysteresis at each shift.
const ratios=[0,13.1,22.4,32.7,44.8,57.2,72.4,89]
export function engineRate(v,id,g=1,press=0){
 const range=specs[id]?.limit||89
 const road=Math.abs(v)*89/range
 while(g<7&&road>ratios[g]*(.78+.21*press))g++
 while(g>1&&road<ratios[g-1]*(.65+.18*press))g--
 return g
}
const ramp=(p,v,t,k=.026)=>p.setTargetAtTime(v,t,k)
class Source{
 constructor(m,ref,id,token){
  this.ref=ref;this.id=id;this.token=token;this.gear=1;this.start=m.ctx.currentTime
  const a=m.ctx
  this.pan=a.createStereoPanner()
  this.filter=a.createBiquadFilter();this.filter.Q.value=-1.1
  this.filter.connect(this.pan).connect(m.bus)
  const path=(kind,phase)=>{
   const gain=a.createGain();gain.gain.value=0;gain.connect(this.filter)
   const src=loop(a,m.bank,kind,gain,phase)
   return {src,gain:gain.gain}
  }
  const phase=Math.random()*1.5
  this.motor=path(id,phase)
  this.air=path(19,phase*.711)
  this.road=path(m.wet>.3?25:24,phase*1.328)
  this.wet=m.wet>.3;this.phase=phase
 }
 fade(t){
  for(const part of [this.motor,this.air,this.road]){
   ramp(part.gain,0,t,.017)
   part.src.stop(t+.115)
  }
 }
 play(m,d,r,p,cabin,t){
  const {dx,dz,range,closing,pitch,pan,speed}=p,id=this.id
  const v=Math.abs(r.v),big=bulk[id],ev=electric(id)
  const power=clamp(r.load??(.27+(r.acc||0)*.135-.22*(r.brake||0)+.61*clamp((v-30)/31)))
  const near=clamp(1-range/46),open=near*near/(1+.012*range*range)
  const length=big*2.08
  const wheel=1/(1+Math.pow((Math.abs(dz)-length*.69)/1.09,2))
  const speedRoad=clamp(v/38),spray=m.wet
  const fall=clamp((dz/Math.max(range,1)+1)*.5)
  const space=Math.max(.02,Math.abs(dx)-(.9+.95*big))
  const slip=1/(1+space*.34)
  // Bow wave peaks just ahead of overlap. The lower-pitched, wider
  // wake lingers behind. Faster traffic reverses that sequence.
  const front=(closing<0?-dz:dz)-Math.abs(closing)*.023
  const bow=1/(1+Math.pow((front-length*.91)/1.86,2))
  const wake=1/(1+Math.pow((front+length*.74)/3.71,2))
  const fast=speed*speed
  const wash=(.51*bow+.63*wake+.48*open)*slip*speed*(1.01+.29*fast)
  const wall=clamp((Math.abs(d.x+dx)-4.6)/2.4)
  const level=(cabin?.73:1)*(.98+wall*.11)
  const width=level*(.91+.39*speed)
  // Forecast about one render tick so a tight pass still peaks alongside
  // at 30 Hz. The angular roll-off softens the far side of the car.
  ramp(this.pan.pan,pan*(cabin?.86:1),t,.014)
  ramp(this.filter.frequency,(cabin?.52:1)*clamp(1280+fall*1680+open*4530+wash*1740+spray*860,760,10200),t,.022)
  let rate
  if(ev)rate=.28+v/52
  else if(id>=20)rate=clamp((r.rpm||4140)/8640,.46,1.68)
  else{
   const limit=specs[id]?.limit||89
   this.gear=engineRate(v,id,this.gear,power)
   const rpm=clamp(910+6230*v*89/(limit*ratios[this.gear]),910,7750)
   rate=rpm/2880
  }
  const spread=.977+.031*this.phase
  ramp(this.motor.src.playbackRate,rate*pitch*spread,t,.022)
  ramp(this.motor.gain,(ev?.087:.369)*open*(.46+.93*power)*(.64+.41*fall)*width,t,.021)
  ramp(this.road.src.playbackRate,(.55+.62*speedRoad)*pitch*spread,t,.021)
  ramp(this.road.gain,(.062+.143*speed+.052*spray)*speedRoad*(open+.43*wheel*slip)*big*level,t,.016)
  ramp(this.air.src.playbackRate,(.67+.52*speed+.18*fall)*pitch*spread/Math.sqrt(big),t,.02)
  ramp(this.air.gain,wash*big*(.56+spray*.063)*level,t,.018)
 }
}

export class TrafficAudio{
 constructor(){
  this.tracks=[];this.best=[];this.space={};this.keys=[];this.ranges=[]
 }
 silence(t){
  for(const voice of this.tracks)voice.fade(t)
  this.tracks.length=0
 }
 tick(m,d,cabin,t,grid){
  if(!m.bank)return
  const selected=this.best,keys=this.keys,ranges=this.ranges,tracks=this.tracks
  selected.length=keys.length=ranges.length=0
  const circuit=!!d.cfg.formula
  for(let group=0;group<(circuit?1:2);group++){
   const list=circuit?grid:group?d.remotes:d.traffic
   if(!list)continue
   for(const r of list){
    if(r===d||r.away||r.stale||r.left||r.pending||r.synced===false&&d.follower)continue
    if(!circuit&&Math.abs(r.s-d.s)>=46)continue
    if(!ear(this.space,d,r))continue
    const key=circuit?r.index:r
    const id=circuit?20+r.type:r.model
    if(!Number.isInteger(id)||id<0||id>=24||id===19)continue
    let rank=this.space.range/(.88+this.space.speed*.24)
    for(const a of tracks)if(a.ref===key)rank*=.79
    let i=selected.length
    while(i>0&&ranges[i-1]>rank)i--
    if(i>=3)continue
    for(let n=Math.min(2,selected.length);n>i;n--){
     selected[n]=selected[n-1];keys[n]=keys[n-1];ranges[n]=ranges[n-1]
    }
    selected[i]=r;keys[i]=key;ranges[i]=rank
   }
  }
  for(let i=tracks.length-1;i>=0;i--){
   const a=tracks[i],r=selected[keys.indexOf(a.ref)]
   if(!r||a.token!==r.generation||a.id!==(circuit?20+r.type:r.model)||a.wet!==(m.wet>.3)){
    a.fade(t);tracks.splice(i,1)
   }
  }
  for(let i=0;i<selected.length;i++){
   const r=selected[i],key=keys[i],id=circuit?20+r.type:r.model
   let a
   for(const voice of tracks)if(voice.ref===key){a=voice;break}
   if(!a){a=new Source(m,key,id,r.generation);tracks.push(a)}
   ear(this.space,d,r)
   a.play(m,d,r,this.space,cabin,t)
  }
 }
}
