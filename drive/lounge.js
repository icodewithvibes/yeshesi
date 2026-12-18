import {loadBank} from './flyby.js'

// UI sounds share the game's audio clock, without starting a motor in the
// garage. Stream the longer stereo bed, so it never occupies a decoded
// 72-second Web Audio buffer on low-memory machines.
const cues={tap:0,open:3,back:4,car:5,turn:6,release:7,latch:8,buy:9,earn:10,rank:11}
const levels=[.36,.36,.36,.39,.35,.45,.44,.43,.52,.69,.49,.68]
const stop=[.22,.22,.22,.4,.4,.65,.43,.62,.41,1.28,1.22,1.46]
const bedGain=[0,.126,.248,.423]
const cueGain=[0,.28,.51,.79]
const ramp=(node,x,at,k)=>node.gain.setTargetAtTime(x,at,k)
export class Lounge{
 constructor(motor,cfg,canPlay){
  this.motor=motor;this.cfg=cfg;this.canPlay=canPlay
  this.count=0;this.enabled=false;this.started=false
  addEventListener('visibilitychange',()=>this.refresh())
  addEventListener('pagehide',()=>this.sleep())
  addEventListener('pageshow',()=>this.refresh())
  addEventListener('musicchange',()=>this.refresh())
  addEventListener('click',e=>{
   const el=e.target.closest?.('button')
   if(!el||el.disabled||document.body.dataset.state==='run'||document.body.dataset.state==='load')return
   this.unlock()
   if(el.matches('#install,[data-item],[data-prize],#seeWinnings,#sound,#drive,#resume,#startGT,[data-for],#replayPart,#workshopBalance'))return
   const name=el.matches('#back,#dismiss,#trimDone,#return,#home,#cancel,#seatBack')?'back':
    el.closest('#cars')?'car':el.matches('[data-stage],[data-part],#partView,#wheelView')?'turn':
    el.matches('header nav button,#fleet,#balance,#profile,#enterGarage,#news,#replay')?'open':'tap'
   this.play(name)
  },true)
 }
 prepare(){
  if(!this.loading&&typeof OfflineAudioContext!=='undefined'&&this.cfg.menuFx){
   this.loading=loadBank(new OfflineAudioContext(2,1,32000),'drive/actions.ogg',18,2).then(bank=>this.bank=bank,()=>{this.loading=null})
  }
 }
 unlock(){
  if(!this.cfg.volume||(!this.cfg.lounge&&!this.cfg.menuFx))return
  if(!this.ctx){
   try{
    const ctx=this.ctx=this.motor.context()
    this.bus=ctx.createGain();this.bus.connect(ctx.destination)
    this.bed=ctx.createGain();this.bed.gain.value=0;this.bed.connect(ctx.destination)
   }catch{return}
   this.refresh()
  }
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
  if(this.blocked)this.refresh()
 }
 state(menu){
  this.enabled=menu;this.refresh()
 }
 sleep(){
  clearTimeout(this.offTimer)
  this.loop?.pause()
  this.started=false
 }
 refresh(){
  const a=this.ctx
  if(!a||!this.bus)return
  this.prepare()
  const allowed=this.cfg.volume&&!document.hidden
  ramp(this.bus,allowed?cueGain[this.cfg.menuFx]||0:0,a.currentTime,.018)
  const gain=allowed&&this.enabled&&this.canPlay()?bedGain[this.cfg.lounge]||0:0
  if(!gain){
   ramp(this.bed,0,a.currentTime,.075)
   if(this.started){
    this.started=false
    clearTimeout(this.offTimer)
    this.offTimer=setTimeout(()=>this.sleep(),440)
   }
   return
  }
  clearTimeout(this.offTimer)
  if(!this.loop){
   const loop=this.loop=new Audio()
   loop.preload='none';loop.loop=true
   loop.src=window.media?.['drive/lounge.ogg']||'drive/lounge.ogg'
   this.source=a.createMediaElementSource(loop);this.source.connect(this.bed)
  }
  if(!this.started){
   this.started=true;this.blocked=false
   this.loop.play().catch(()=>{if(this.loop.paused){this.blocked=true;this.started=false}})
  }
  ramp(this.bed,gain,a.currentTime,.242)
 }
 play(key,amount=1){
  if(!this.cfg.volume||!this.cfg.menuFx||document.hidden||!this.bank||!this.bus)return
  const a=this.ctx,now=a.currentTime
  const slot=key==='tap'?this.count++%3:cues[key]
  if(key==='tap'&&now<(this.nextTap||0))return
  if(key==='tap')this.nextTap=now+.057
  const n=a.createBufferSource(),g=a.createGain()
  n.buffer=this.bank
  n.playbackRate.value=slot<9?.96+.08*Math.random():1
  g.gain.value=levels[slot]*amount
  n.connect(g).connect(this.bus)
  n.start(now,slot*1.5,stop[slot])
 }
}
