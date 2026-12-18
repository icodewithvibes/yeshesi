import {underground,clamp} from './sim.js'
import {loadBank,TrafficAudio,loop,baseRate} from './flyby.js'
const change=(p,v,t,k=.04)=>p.setTargetAtTime(v,t,k)
export class Motor{
 cylinders(order,car){
  if(this.order===car)return
  this.order=car
  const a=this.ctx
  if(this.fire){this.fire.stop();this.fire.disconnect()}
  // Individual exhaust impulses share a firing interval but vary slightly by cylinder.
  const rate=a.sampleRate,buffer=a.createBuffer(1,rate*2,rate),data=buffer.getChannelData(0)
  const count=80*order
  let seed=514+car*239
  const noise=()=>{
   // Fold the product at bit 31 for the Park–Miller modulus (2^31 - 1).
   const product=seed*16807
   seed=(product&0x7fffffff)+Math.floor(product/2147483648)
   if(seed>=2147483647)seed-=2147483647
   return seed/1073741823.5-1
  }
  // The waveform is identical at every ignition. Compute its harmonics
  // once, preserving the per-event timing, level and seeded air noise.
  const samples=Math.ceil(rate*.049),body=new Float64Array(samples),air=new Float64Array(samples)
  const pitch=[87,91,109,72,106,65,70,83,97,68,113,79,102,64,78,67,103,74,89,98,154,148,163,142][car]
  for(let i=0;i<samples;i++){
   const t=i/rate
   const pulse=Math.sin(6.283*t*(pitch+166*Math.exp(-t*290)))*Math.exp(-t*86)
   const bark=.47*Math.sin(6.283*t*354)*Math.exp(-t*285)+.31*Math.sin(6.283*t*609)*Math.exp(-t*338)
   body[i]=pulse+bark;air[i]=Math.exp(-t*241)
  }
  for(let event=0;event<count;event++){
   const pair=event%(order*2)
   const jitter=order===4?[0,.17,0,-.08,.09,0,-.13,-.11][pair]:.044*Math.cos(pair*2.47)
   const pos=Math.floor((event+.25+jitter+.036*noise())*data.length/count)
   let level=.81+.18*Math.cos(pair*2.53)+noise()*.119
   let target=pos
   for(let i=0;i<samples;i++){
    data[target]+=level*(body[i]+noise()*.128*air[i])
    if(++target===data.length)target=0
   }
  }
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i]*1.6)
  let n=this.fire=a.createBufferSource()
  n.buffer=buffer;n.loop=true;n.connect(this.exhaust);n.start()
 }
 // Decoding the mono bank in the garage avoids both an initial drive
 // hitch and a new allocation on every vehicle change. Keep it at 24 kHz.
 prepare(context){
  if(this.ready)return this.ready
  if(!context&&typeof OfflineAudioContext==='undefined')return
  this.ready=loadBank(context||new OfflineAudioContext(1,1,24000)).then(bank=>{
   this.bank=bank;return true
  },()=>{this.fallback=true;return false})
  return this.ready
 }
 start(){
  this.quiet=false
  if(this.ctx){this.ctx.resume();return}
  const a=this.ctx=new AudioContext({latencyHint:'interactive'})
  this.nearby=new TrafficAudio()
  this.prepare(a)
  const bus=this.bus=a.createGain(), master=this.master=a.createGain()
  const comp=a.createDynamicsCompressor()
  comp.threshold.value=-13;comp.knee.value=12;comp.ratio.value=5
  master.gain.value=0;bus.connect(comp).connect(master).connect(a.destination)
  this.engine=a.createGain()
  this.bass=a.createBiquadFilter();this.bass.type='lowshelf';this.bass.frequency.value=280
  this.engine.connect(this.bass).connect(bus)
  this.exhaust=a.createGain();this.exhaust.gain.value=0
  this.tone=a.createBiquadFilter();this.tone.frequency.value=1700
  this.exhaust.connect(this.tone).connect(this.engine)
  const echo=this.echo=a.createGain();echo.gain.value=0
  bus.connect(echo)
  for(const [delay,pan] of [[.067,-.65],[.101,.62]]){
   let d=a.createDelay(),g=a.createGain(),f=a.createBiquadFilter(),p=a.createStereoPanner()
   d.delayTime.value=delay;p.pan.value=pan;g.gain.value=.39;f.frequency.value=2900
   echo.connect(d).connect(f).connect(p).connect(comp)
   f.connect(g).connect(d)
  }
  this.noise=a.createBuffer(1,a.sampleRate*3,a.sampleRate)
  let data=this.noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  this.rain=this.hiss('highpass',3150,.64)
  this.wind=this.hiss('lowpass',410,.64)
  this.road=this.hiss('bandpass',890,.49)
  this.slip=this.hiss('bandpass',1280,3.5)
  this.air=this.hiss('bandpass',2200,1.5)
  this.rumble=this.hiss('lowpass',150,.6)
  // Uneven combustion harmonics plus intake resonance, driveline and compressor.
  this.voices=[]
  for(const h of [[.5,.11,.09,.28,.03,.44,.08,.22,.12,.04,.09,.045,.04,.02],[.74,.27,.18,.16,.08,.06,.09,.08,.03],[1,.25,.08],[1,.21,.09],[1]]){
   const o=a.createOscillator(),g=a.createGain(),filter=a.createBiquadFilter()
   const sine=Float32Array.from([0,...h]),cos=new Float32Array(sine.length)
   for(let i=1;i<cos.length;i++)cos[i]=h[i-1]*Math.sin(i*4.13)*.45
   o.setPeriodicWave(a.createPeriodicWave(cos,sine))
   filter.frequency.value=2600;g.gain.value=0
   o.connect(filter).connect(g).connect(this.engine);o.start()
   this.voices.push({o,g,filter})
  }
 }
 hiss(type,hz,q){
  const a=this.ctx,n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain()
  n.buffer=this.noise;n.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=0
  n.connect(f).connect(g).connect(this.bus);n.start(0,Math.random()*2)
  return {f,g}
 }
 burst(hz,end,level,duration,pan=0,delay=0){
  if(!this.ctx)return
  const a=this.ctx,t=a.currentTime+delay,n=a.createBufferSource(),f=a.createBiquadFilter(),p=a.createStereoPanner(),v=a.createGain()
  n.buffer=this.noise;f.type='bandpass';f.Q.value=.64
  f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+duration)
  p.pan.value=pan;v.gain.setValueAtTime(.001,t);v.gain.linearRampToValueAtTime(level,t+.026)
  v.gain.exponentialRampToValueAtTime(.0001,t+duration)
  n.connect(f).connect(p).connect(v).connect(this.bus)
  n.start(t,Math.random());n.stop(t+duration+.02)
 }
 // A very short mechanical transient uses the same bank as the cars.
 accent(slot,pitch,end,gain,duration,pan=0,delay=0){
  if(!this.bank)return
  const a=this.ctx,t=a.currentTime+delay,n=a.createBufferSource(),p=a.createStereoPanner(),v=a.createGain()
  n.buffer=this.bank
  const start=slot*2+.26+Math.random()*.33
  n.playbackRate.setValueAtTime(pitch,t);n.playbackRate.exponentialRampToValueAtTime(end,t+duration)
  p.pan.value=clamp(pan,-1,1)
  v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(gain,t+.005)
  v.gain.exponentialRampToValueAtTime(.0001,t+duration)
  n.connect(v).connect(p).connect(this.bus)
  n.start(t,start);n.stop(t+duration+.009)
 }
 event(name,a,b,kind=0){
  if(!this.ctx||this.quiet)return
  const id=this.model??10
  const load=this.last??1
  const variety=.93+Math.random()*.16
  if(name==='boost'){
   this.burst(a?3300:2100,710,.234,.59);this.burst(125,74,.42,.32)
   this.accent(19,1.82,1.05,.38,.63)
  }
  if(name==='overrun'){
   this.burst(455*variety,74,.37,.16);this.burst(2750,384,.143,.094)
   this.accent(26,1.18*variety,.74,.61,.113)
   if((id===6||id===9||id>=16)&&Math.random()>.38)this.accent(26,1.51,.89,.37,.086,.21,.092)
  }
  if(name==='shift'){
   const fast=id>=20
   this.burst(177*variety,69,.36,.155);this.accent(26,fast?2.21:1.33,.85,.47,fast?.063:.105)
   if(a<0)this.accent(id,fast?1.37:2.01,fast?1.02:1.54,.27,.148)
   else if(load>.45){
    this.burst(fast?3600:2370,612,.081,.31)
    if(id===0||id===2||id===10||id===12||id===13||id===16)this.burst(3820*variety,1100,.092,.41,-.32,.058)
    else if(id===6||id===7||id===9)this.accent(26,1.75,.9,.32,.081,.17,.068)
   }
  }
  // Keep a fail-soft pass if the bank could not decode on this device.
  if(name==='pass'&&!this.bank&&Math.abs(a)<7)this.burst((920+9*b)*variety,147,clamp(b/64,.08,.6)*(1-Math.abs(a)/8),clamp(19/b,.28,.79),-Math.sign(a)*.82)
  if(name==='hit'){
   const metal=kind===2?1.61:kind===1?1.29:.88
   this.accent(26,metal*variety,.47,1.46*a,.305,b*.86)
   this.accent(26,.67,.34,.82*a,.47,b*-.32,.078)
   if(kind&&a>.16)this.accent(27,1.61,.61,.32*a,.71,b*.69,.033)
   this.burst(240*variety,43,1.56*a,.53,b*.32);this.burst(2250,146,.73*a,.32,b*.76)
   this.burst(6200,810,.28*a,.82,b*.9);this.burst(118,52,1.6*a,.69)
   if(kind===2||kind===1)this.burst(kind===2?3600:1950,364,.48*a,.47+.76*a,b*.84,.022)
   if(a>.38)for(let i=0;i<3+Math.round(a*3);i++)this.burst(1200+Math.random()*6600,210+Math.random()*1900,(.07+Math.random()*.21)*a,.047+Math.random()*.121,b*(.3+Math.random()*.6),.073+.071*i+Math.random()*.06)
  }
 }
 mute(){
  if(!this.ctx)return
  this.quiet=true;this.last=0;this.nearby.silence(this.ctx.currentTime)
  change(this.master.gain,0,this.ctx.currentTime,.02)
 }
 bankMotor(id,t){
  if(this.sampleId===id)return
  if(this.sample){
   change(this.sample.v.gain,0,t,.012)
   this.sample.src.stop(t+.11)
  }
  this.sampleId=id
  const v=this.ctx.createGain()
  v.gain.value=0;v.connect(this.tone)
  this.sample={src:loop(this.ctx,this.bank,id,v),v}
  if(this.fire){
   change(this.exhaust.gain,0,t,.025);this.fire.stop(t+.183)
   this.fire=null;this.order=-1
  }
  if(!this.bed){
   const layer=(key,gain)=>{
    const v=this.ctx.createGain();v.gain.value=0;v.connect(this.bus)
    return {src:loop(this.ctx,this.bank,key,v,gain),gain:v.gain}
   }
   this.bed=[layer(24,.27),layer(25,.58),layer(27,1.12)]
  }
 }
 tick(d,volume,cockpit,grid){
  if(!this.ctx)return
  this.quiet=false
  const t=this.ctx.currentTime,v=Math.abs(d.v)/86,l=d.load,r=d.rpm/60,order=d.car.voice
  const id=this.model=d.cfg.car,inside=!d.cfg.formula&&underground(d.s)
  this.wet=d.cfg.formula||inside?0:[0,.65,.89,.06,1][d.cfg.wet]||0
  const mechanical=d.car.ev?0:(id===9||id===6||id===7?1:0)
  const cabin=cockpit?.68:1,jet=d.jet||0
  change(this.master.gain,volume*.86,t)
  if(this.bank){
   this.bankMotor(id,t)
   const power=d.car.ev?clamp(d.v/16)*(.52+.45*l+.31*d.brake):(.145+.173*l+.046*jet)
   const rate=d.car.ev?.28+d.v/52:clamp(d.rpm/baseRate(id),.30,2.92)
   const bark=(d.kit?.torque||1)-1
   change(this.sample.src.playbackRate,rate,t,.018)
   change(this.sample.v.gain,power*(d.car.ev?.064:.969+.46*bark)*(d.cut>0?.31:1),t,.017)
   change(this.bass.gain,(d.car.ev?-2:order===4?2.8:order===8?1.8:1.1)+(cockpit?1.8:0),t,.12)
   const [dry,spray,scrub]=this.bed
   change(dry.src.playbackRate,.55+.69*v,t)
   change(dry.gain,cabin*v*.087*(1-.16*this.wet),t)
   change(spray.src.playbackRate,.75+.48*v,t)
   change(spray.gain,cabin*this.wet*clamp(v*1.43)*.042,t,.12)
   change(scrub.src.playbackRate,clamp(.72+v*.43+.11*Math.sin(t*24)*d.slip,.47,1.44),t)
   change(scrub.gain,cabin*d.slip*clamp(v*3.6)*(.252-.108*this.wet),t,.029)
   if(volume>0)this.nearby.tick(this,d,cockpit,t,grid)
   else if(this.nearby.tracks.length)this.nearby.silence(t)
  }
  change(this.rain.g.gain,!d.cfg.formula&&!inside?[0,.004,.018,0,.033][d.cfg.wet]:0,t,.18)
  change(this.echo.gain,d.cfg.formula?(d.pt?.pit>.45?.169:.014):inside?.431:.038,t,.13)
  change(this.engine.gain,(cockpit?.75:1)*(this.mix?.()??1),t,.069)
  const tones=[r*.5*order,r*order,r*(order===4?1:1.003),18+d.v*5,d.cfg.car===9?156+r*11.84:(d.cfg.car===6?404:611)+r*(d.cfg.car===7?11.8:8.4)]
  const electric=d.car.ev,formula=d.cfg.formula
  if(formula)tones.splice(0,5,r*1.498,r*3,r*6.018,178+Math.abs(d.v)*8.4,412+r*10.64)
  if(electric){
   const hz=d.v*(d.cfg.car===14?1:.82)
   tones.splice(0,5,53+hz*3.2,91+hz*8,148+hz*13,32+hz*2.2,335+hz*16)
  }
  if(!electric&&this.fallback){
   this.cylinders(order,d.cfg.car)
   change(this.fire.playbackRate,Math.min(formula?6:3.3,r/40),t,.023)
  }
  if(!this.bank)change(this.exhaust.gain,electric?0:(.109+.163*l)*(d.cut>0?.29:1),t,.019)
  change(this.tone.frequency,(cockpit?.61:1)*(984+2100*l+r*4+jet*473+mechanical*204),t)
  const gains=[.016+.025*l,.011+.017*l,.021+.014*l,v*.016,d.cfg.car===9?.052*l*(.3+v):d.cfg.car===6?.052*l*v:d.cfg.car===7?.035*l*v:order===4?0:.014*l*v]
  if(formula){
   gains.splice(0,5,.021+.016*l,.023+.051*l,.017+.029*l,.026*v,.017*l*v)
  }else if(electric){
   const power=Math.min(1,d.v*.23)*(.26+l+.36*d.brake)
   gains.splice(0,5,.005*power,.012*power,.017*power,.007*power,.018*power)
  }else if(order===8){
   gains[0]*=1.32;gains[1]*=.58;gains[2]*=1.55
  }
  this.voices.forEach(({o,g,filter},i)=>{
   change(o.frequency,tones[i]*(1+.0018*Math.sin(t*37+i)),t,.022)
   change(g.gain,gains[i]*(d.cut>0?.24:1)*(this.bank?(i===4&&mechanical?.75:electric?.73:.54):1),t,.016)
   change(filter.frequency,(cockpit?.69:1)*(520+r*7+1150*l),t)
  })
  for(let [noise,level,freq] of [[this.wind,v*v*(this.bank?.267:.53),380+v*580],[this.road,v*(this.bank?.054:.136)+(d.bounce||0)*(formula?5:0),720+v*260],[this.rumble,electric?v*.122:(.08+.31*l)*(this.bank?.67:1),90+r],[this.air,l*(electric?.014:.061)+(d.jet||0)*.113,1200+r*9+(d.jet||0)*850],[this.slip,d.slip*(this.bank?.061:.18)+d.brake*.09*v,900+v*520]]){
   change(noise.g.gain,level*(cockpit?.66:1),t)
   change(noise.f.frequency,freq,t)
  }
  if(!electric&&this.last>.52&&l<.52&&!d.cut&&order!==4&&v>.34)this.burst(3200,650,.127,.55)
  this.last=l
 }
}
