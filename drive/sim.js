import {mass,chassis,crush,apply,solve,settle,unseat,edge} from './contact.js'
import {buildStats} from './upgrades.js'
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export const approach=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-dt*k))
import {lane,driver,clear,signal,advance,flash,coverRoad} from './traffic.js'
export {lane}
export const duration=[0,90,180,600,0]
export const mod=(s,m)=>(s%m+m)%m
export const zone=s=>Math.floor(mod(s,3456)/576)
export const districts=['BAYRIDGE EXPRESSWAY','THE NARROWS','BAY CROSSING','MIDTOWN','EAST TUBE','NORTH RIDGE']
export const underground=s=>zone(s)===1||zone(s)===4
export const specs=[
  {name:'Tupra',label:'Twin turbo six',limit:86,drive:8.7,steer:1,voice:3},
  {name:'458 Italis',label:'Naturally aspirated V8',limit:91,drive:9.4,steer:.9,voice:4},
  {name:'Lancor Evo',label:'Turbo four',limit:78,drive:7.7,steer:1.12,voice:2},
  {name:'Range Rovor',label:'Supercharged V8',limit:73,drive:8.1,steer:.81,voice:4},
  {name:'Boxstar S',label:'Flat six roadster',limit:82,drive:8.9,steer:1.16,voice:3},
  {name:'Musteng ’69',label:'Big block V8',limit:76,drive:8.6,steer:.87,voice:4},
  {name:'Trackhauk',label:'6.2 L supercharged V8 · AWD',limit:80,drive:9.48,steer:.84,voice:4},
  {name:'Camero',label:'6.2 L supercharged V8 · RWD',limit:88,drive:9.15,steer:.97,voice:4},
  {name:'Korvette',label:'6.2 L mid-engine V8 · RWD',limit:87,drive:9.71,steer:1.095,voice:4},
  {name:'Hellcat',label:'6.2 L supercharged V8 · RWD',limit:87.5,drive:9.76,steer:.936,voice:4},
  {name:'911 Turvo S',label:'3.8 L twin turbo flat six · AWD',limit:91.6,drive:10.14,steer:1.12,voice:3},
  {name:'RS 6 Avont',label:'4.0 L twin turbo V8 · AWD',limit:84.8,drive:8.97,steer:.932,voice:4},
  {name:'GT-X R35',label:'3.8 L twin turbo V6 · AWD',limit:88.5,drive:9.93,steer:1.042,voice:3},
  {name:'Chyron',label:'8.0 L quad turbo W16 · AWD',limit:116.67,drive:11.78,steer:.94,voice:8},
  {name:'Modul S',label:'Tri-motor electric · AWD',limit:72.42,drive:13.35,steer:.976,voice:0,ev:true},
  {name:'Kybertruck',label:'Tri-motor electric pickup · AWD',limit:58.56,drive:10.83,steer:.69,voice:0,ev:true},
  {name:'Jesco Absolut',label:'5.0 L twin turbo V8 · RWD',limit:136.4,drive:12.63,steer:1.08,voice:4,box:[0,13.9,22,30.7,39,48.1,58,68,78,89]},
  {name:'Venon F5',label:'6.6 L twin turbo V8 · RWD',limit:132.3,drive:12.54,steer:1.014,voice:4,box:[0,16.6,26.1,36,48,62,76,89]},
  {name:'Tuatera',label:'5.9 L twin turbo V8 · RWD',limit:126.9,drive:12.34,steer:1.043,voice:4,box:[0,16.1,25.3,35.8,47.4,60.9,74,89]}
]
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
// Dry reference splits in seconds, 70 mph stopping feet, lateral g, shift time.
export const tune=[
 [3.3,7.8,149,1.01,.115],[2.9,6.4,141,1.07,.088],[4.1,10.1,153,.96,.135],
 [4,10.4,169,.87,.167],[3.7,9,144,1.06,.112],[5.5,13.7,189,.79,.245],
 [3.5,8.8,168,.89,.142],[3.4,7.4,143,1.04,.129],[2.8,7.2,149,1.03,.093],
 [3.8,7.9,162,.94,.137],[2.2,5.3,139,1.10,.076],[3.2,7.8,140,1,.118],
 [2.9,6.9,148,1.04,.113],[2.4,4.4,160,1.06,.084],[2.1,4.3,150,1.08,0],[2.6,6.9,176,.75,0],
 [2.58,4.26,134,1.15,.039],[2.65,4.21,139,1.095,.078],[2.62,4.34,142,1.11,.086]
]
const losses=[[.19,.16],[.17,.01],[.31,.08],[.39,.01],[.21,.16],[.58,.06],
 [.21,.20],[.20,.15],[.16,.13],[.22,.16],[.135,-.02],[.18,.16],[.18,.14],[.16,-.01],[.03,0],[.04,-.02],
 [.133,-.032],[.123,-.046],[.149,-.051]]
const gears=[0,19,31,45,59,73,89]
export class Drive {
 constructor(cfg,emit=()=>{}){
  this.cfg=cfg;this.emit=emit;this.remotes=[]
  this.reset()
 }
 reset(){
  const c=this.cfg
  this.car=specs[c.car];this.box=this.car.box||gears;this.tune=tune[c.car];this.duration=duration[c.mode]||0;this.prevPass=null;this.splits=0;this.cuts=0
  // Timed leaderboards stay on stock power. Never mutate the shared car specs.
  const kit=this.kit=buildStats(this.duration?{}:c.upgrades,c.car)
  if(kit.speed!==1)this.car={...this.car,limit:this.car.limit*kit.speed}
  this.tank=kit.tank;this.jet=0;this.spool=0;this.firing=false;this.refillAt=0;this.depleted=false
  Object.assign(this,chassis(c.car),{wallTime:0,impactX:0,impactZ:0,impactTurn:0,bounce:0,bounceRate:0,hitX:0,lateralG:0,assist:0})
  const tall=c.car===6||c.car===15||c.car===3
  // The same contact on a tall, heavy body takes longer to settle than
  // on a low track car. Actual momentum transfer is handled by contact.js.
  this.frequency=clamp((tall?.91:1.035)*Math.pow(1610/(mass[c.car]*kit.weight),.17),.826,1.18)
  this.lever=tall?1.19:this.half<2.22?.89:1
  this.releaseMount()
  this.start=c.start*576+64
  Object.assign(this,{s:this.start,x:lane(1),v:29,lat:0,steer:0,roll:0,yaw:0,rpm:4600,gear:3,cut:0,
   combo:1,chain:0,ttl:0,points:0,passes:0,hits:0,bestChain:0,peak:29,close:0,
   flare:0,boostReady:true,age:0,spin:0,spinRate:0,pitch:0,pitchRate:0,kick:0,kickRate:0,hitSide:0,force:0,crashAt:-10,pulse:0,hitZ:0,wall:false,look:0,impact:0,flash:0,cool:0,load:0,brake:0,shake:0,slip:0,done:false,shift:0})
  this.rng=random(c.mode===1?74023+Math.floor(Date.now()/86400000):93271+this.start)
  this.traffic=[];this.coverage=false;this.planAt=0;this.population=0;this.serial=0
  this.spacing=[43,25,14,Infinity][c.density]
  if(c.density===3)return
  for(let i=0;i<Math.floor(600/this.spacing);i++)this.spawn(null,this.s+42+i*this.spacing+(this.rng()-.31)*this.spacing*.96,true)
  for(let i=0;i<4;i++)this.spawn(null,this.s-30-i*23,true)
  this.population=this.traffic.length
 }
 spawn(t,s,fresh=false){
  // Keep a predictable set of properties on traffic bodies. Building a
  // blank object one field at a time pushes the hot path into dictionary
  // lookups. On respawn keep the original instance for contact tracking.
  const profile=driver(this,t,s)
  // The wire carries the low 16 bits. A car parked for a long time may
  // still occupy a number when a busy room wraps around the counter.
  let generation=++this.serial
  if(generation>65535)while(this.traffic.some(o=>(o.generation&65535)===(generation&65535)))generation=++this.serial
  const next={...profile,...chassis(profile.model),drift:0,generation,
   passed:profile.s<this.s,hit:0,brake:0,min:9,asking:0,whoosh:false}
  const body=t?Object.assign(t,next):next
  if(fresh)this.traffic.push(body)
 }
 takeTraffic(){
  // If the host leaves, continue this drive using the nearby cars that
  // were actually on screen. A network body has no local AI controller.
  if(!this.follower||!this.population)return
  this.traffic=this.traffic.filter(t=>t.synced&&t.s>this.s-192&&t.s<this.s+592)
  for(const t of this.traffic){
   const l=clamp(Math.round(t.x/3.98+1.5),0,3)
   const {s,x,v,color,model,rot}=t
   Object.assign(t,driver(this,t,s),{s,x,v,color,model,l,to:l,drift:x-lane(l),spin:rot,
    generation:++this.serial,side:undefined,synced:undefined})
  }
  this.planAt=0;this.coverage=true
 }
 safe(t,l){return clear(this,t,l)}
 signal(t,dir,urgent=false){return signal(this,t,dir,urgent)}
 beams(driver=this){flash(this,driver)}
 shiftGear(d){
  if(this.car.ev)return
  let g=clamp(this.gear+d,1,this.box.length-1)
  if(g===this.gear||this.cut>0||this.v>this.box[g]*this.car.limit/89*1.07)return
  if(d>0&&this.rpm>4700&&this.load>.5)this.flare=1
  this.gear=g;this.cut=this.tune[4]*this.kit.shift;this.emit('shift',d)
 }
 clear(){
  this.ttl=0;this.chain=0;this.combo=1;this.prevPass=null
 }
 repair(){
  this.damage=0
  this.emit('repair')
 }
 releaseMount(){
  this.pushX=this.pushZ=this.pushRoll=this.rateX=this.rateZ=this.rateRoll=0
 }
 hit(d,side,z=0,wall=false,x=-side,q=null){
  this.clear();this.hits++;this.impact=1.45;this.shake=clamp(d/21,.12,1)
  this.lateralG=0;this.assist=0
  this.crashAt=this.age;this.hitSide=side;this.force=this.shake;this.hitZ=z;this.hitX=x;this.wall=wall;this.hitPeer=null
  // Contact impulse separates a glancing scrape from a bumper load.
  const dx=q?q[2]:side*d,dz=q?q[3]:-d*.19
  const scale=this.force/Math.max(.2,Math.hypot(dx,dz))
  this.impactX=dx*scale;this.impactZ=dz*scale
  this.impactTurn=clamp(q?q[4]*.24:this.impactX*z*.53,-1,1)
  this.impactSpeed=this.v
  this.contactS=this.s;this.contactX=this.x
  this.pulse=((this.hits%128)<<24)|Math.round(this.force*63)|(Math.round((x+1)*31)<<6)|(Math.round((clamp(z/this.half,-1,1)+1)*31)<<12)|(Math.round((this.impactTurn+1)*15)<<18)|(+wall<<23)
  // Apply at the actual corner of contact. The three camera mount
  // springs retain momentum from successive hits during a pile-up.
  const axle=clamp(z/this.half,-1,1),corner=Math.abs(x*axle)
  const body=this.lever,weight=clamp(.83+.21*Math.abs(this.impactZ)+.13*corner,.8,1.15)
  this.kickRate=clamp(this.kickRate+body*(this.impactX*1.84+this.impactTurn*.4-x*this.impactZ*.38),-3.55,3.55)
  this.pitchRate=clamp(this.pitchRate+body*(this.impactZ*(1.31+.27*Math.abs(axle))-Math.abs(this.impactX)*axle*.39),-2.4,2.4)
  this.bounceRate=clamp(this.bounceRate+this.force*(.3+.41*Math.abs(axle)+corner*.35+Math.abs(this.impactTurn)*.33),-.65,1.72)
  this.rateX=clamp(this.rateX+this.impactX*(wall?17.4:12.7)+this.impactTurn*2.21,-19,19)
  this.rateZ=clamp(this.rateZ+this.impactZ*weight*(10.65+this.v*.036),-17,17)
  this.rateRoll=clamp(this.rateRoll+this.impactTurn*14.1+this.impactX*axle*2.24,-17,17)
  this.emit('hit',this.shake,clamp(.82*x-.18*side,-1,1),wall?2:Math.abs(this.impactX)>Math.abs(this.impactZ)?1:0)
 }
 impulse(q,peer=null){
  apply(this,q);unseat(this,q,this.cfg.wet)
  if(q[7]>0){
   this.hit(q[7]*21,Math.sign(q[2])||-Math.sign(q[5]),q[6]*this.half,false,q[5],q)
   this.hitPeer=peer
  }
  this.confine()
 }
 confine(){
  const max=edge(this),sign=Math.sign(this.x)
  if(Math.abs(this.x)<=max)return
  const approach=Math.max(0,this.lat*sign)
  this.x=sign*max
  if(approach>0){
   this.lat=-sign*approach*.22
   this.v=Math.max(0,this.v-approach*.36)
   if(!this.wallTime&&(approach>.45||this.v>2)){
    const side=sign*Math.sign(this.yaw+this.spin||sign)
    const force=clamp((approach+this.v*.061)/14,.13,1)
    this.hit(force*21,-sign,side*this.half*.52,true,sign)
    this.spinRate-=sign*side*force*2.35
    crush(this,sign,side*.51,force)
    if(this.v>8)crush(this,sign,-side*.51,force*.72)
    this.wallTime=.4
   }
  }
 }
 suspension(dt){
  settle(this,dt)
  const f=this.frequency,step=dt*f,spring=step*f
  if(this.pushX||this.pushZ||this.pushRoll||this.rateX||this.rateZ||this.rateRoll){
   this.rateX-=this.pushX*212*spring+this.rateX*13.8*step
   this.rateZ-=this.pushZ*165*spring+this.rateZ*10.8*step
   this.rateRoll-=this.pushRoll*121*spring+this.rateRoll*9.9*step
   this.pushX+=this.rateX*dt;this.pushZ+=this.rateZ*dt;this.pushRoll+=this.rateRoll*dt
   if(this.age-this.crashAt>2.1)this.releaseMount()
  }
  this.bounceRate-=211*this.bounce*spring+12.2*this.bounceRate*step
  this.bounce+=this.bounceRate*dt
  this.kickRate-=165*this.kick*spring+12*this.kickRate*step
  this.kick+=this.kickRate*dt
  const target=.011*this.load-.025*this.brake-.009*+(this.cut>.09)
  this.pitchRate+=156*(target-this.pitch)*spring-14*this.pitchRate*step
  this.pitch+=this.pitchRate*dt
 }
 driver(dt,k){
  const c=this.car,street=this.cfg.grip,speed=this.v,kit=this.kit
  this.cut=Math.max(0,this.cut-dt)
  let ratio=speed/(this.box[this.gear]*c.limit/89)
  if(c.ev){this.gear=1;this.cut=0}
  else if(!this.cfg.manual){
   if(ratio>.966)this.shiftGear(1)
   else if(this.gear>1&&speed<this.box[this.gear-1]*c.limit/89*.8)this.shiftGear(-1)
  }
  ratio=c.ev?speed/c.limit:speed/(this.box[this.gear]*c.limit/89)
  this.rpm=approach(this.rpm,c.ev?speed*208:clamp(840+ratio*6750,970,7800),19*kit.response,dt)
  this.flare=Math.max(0,this.flare-dt*4.5)
  if(k.gas>.85&&this.load>.89)this.boostReady=true
  if(!c.ev&&this.boostReady&&!this.cut&&k.gas<.18&&this.load>.66&&this.rpm>4200){
   this.boostReady=false;this.flare=.71
   if(this.cfg.flames)this.emit('overrun')
  }
  if(this.depleted&&(!k.boost||this.tank>.85))this.depleted=false
  const fire=!!(kit.tank&&k.boost&&!this.depleted&&this.tank>0&&speed>8.94&&k.brake<.1&&this.impact<.85)
  if(fire){
   if(!this.firing)this.emit('boost',c.ev)
   this.tank=Math.max(0,this.tank-dt)
   if(!this.tank)this.depleted=true
   this.refillAt=this.age+1.8
   if(!c.ev)this.flare=Math.max(this.flare,.82)
  }else if(kit.tank&&this.age>this.refillAt&&speed>9&&this.impact<=0)
   this.tank=Math.min(kit.tank,this.tank+.142*dt*kit.recovery)
  this.firing=fire;this.jet=approach(this.jet,+fire,fire?19:9,dt)
  const pedal=fire?1:k.gas
  this.load=approach(this.load,this.cut||ratio>1.01?0:pedal,pedal?9*kit.response/(c.ev?kit.shift:1):15*kit.response,dt)
  const boostRequest=c.ev?clamp(speed/27):this.cut?this.spool:pedal*clamp((this.rpm-1980)/2620)
  this.spool=approach(this.spool,boostRequest,boostRequest>this.spool?5.2*kit.response:7.2,dt)
  this.brake=approach(this.brake,k.brake,19*kit.brake,dt)
  const counter=this.lat*k.steer<-.055
  const released=Math.abs(k.steer)<.015
  const rate=street?(counter?28:released?26:13.7):(counter?48:released?39:22)
  this.steer=approach(this.steer,k.steer,rate*kit.turn,dt)
  // Limit combined braking and turning by the available grip.
  // Short taps set up a gap. Countersteering settles lateral velocity before accelerating the other way.
  const authority=clamp(1.11-speed*.002, .89,1.08)
  let target=this.steer*clamp(speed*.46,0,13.1)*c.steer*authority
  // On release, take up the last few centimetres only when two real cars
  // define a usable opening. Never pull toward a lane marking or a lone car.
  let guide=0
  if(!street&&Math.abs(k.steer)<.04&&speed>18&&Math.abs(this.lat)<3.5&&this.impact<=0){
   const end=this.x+this.lat*.103
   let left=-Infinity,right=Infinity
   for(const t of this.traffic){
    const gap=t.s-this.s
    if(gap< -4||gap>Math.max(12,(speed-t.v)*.82))continue
    const x=t.x+clamp(t.rot*t.v*.19,-.42,.42)
    if(x<end)left=Math.max(left,x+t.width)
    else right=Math.min(right,x-t.width)
   }
   const size=right-left,miss=(right+left)*.5-end
   if(size>=2*this.width-.015&&size<2*this.width+.97&&Math.abs(miss)<.38)
    guide=clamp(miss*5,-.94,.94)
  }
  this.assist=approach(this.assist,guide,14,dt)
  if(!k.steer)target+=this.assist
  const grip=(street?9.81*this.tune[3]:18.9*(.8+.2*this.tune[3]))*([1,.97,.93,1,.88][this.cfg.wet]||1)*(.58+.42*c.steer)*Math.sqrt(1-.74*this.brake*this.brake)*kit.grip*(1+kit.aero*clamp((speed-31.2928)/52)**2)
  let demand=(target-this.lat)*(released?(street?7.7:12.7):street?5.8:8.4)*kit.turn
  if(counter)demand*=1.18
  this.slip=approach(this.slip,clamp(Math.abs(demand)/grip-1)*clamp(speed/25),7,dt)
  // Slew lateral acceleration, not position. Countersteering unwinds the
  // loaded suspension sooner while the tyres still obey the grip limit.
  this.lateralG=approach(this.lateralG,clamp(demand,-grip,grip),kit.turn*(counter?124:released?97:street?52:92),dt)
  this.lat+=this.lateralG*dt
  if(speed<4)this.lat*=Math.exp(-dt*8)
  this.x+=this.lat*dt
  this.yaw=approach(this.yaw,Math.atan2(this.lat,Math.max(17,speed))*.74+this.steer*.039,17*kit.turn,dt)
  this.roll=approach(this.roll,clamp(this.lateralG/grip,-1,1)*kit.roll*([.041,.027,.044,.063,.032,.053,.058,.037,.028,.048,.03,.047,.036,.026,.032,.094,.018,.022,.021][this.cfg.car]),7*kit.turn,dt)
  // Torque falls off in too tall a gear. Wet starts and heavy cornering share tyre grip.
  const traction=Math.min(1,([1,.95,.88,.96,.81][this.cfg.wet]??1)+.67*(kit.grip-1))
  const [sixty,hundred,feet,,delay]=this.tune
  const v60=26.8224,v100=44.704
  // Compensate for clutch engagement, shifts and throttle response at 100 Hz.
  const [launch,runup]=losses[this.cfg.car]
  const low=v60/(sixty-.095-delay*.66-launch)
  const mid=(v100-v60)/(hundred-sixty-delay*1.42-runup)
  const progress=clamp((speed-v100)/(c.limit-v100))
  const thrust=speed<v60?low:speed<v100?mid:mid*(1-.965*progress**1.25)
  const ratioLoss=c.ev?1:.8+.2*clamp(ratio/.51)
  const gripLimit=traction*(1-.29*this.slip*(1-kit.diff))
  const tireDrive=1-.92*clamp(Math.abs(this.spin)*.77)
  const drive=tireDrive*(thrust*this.load*kit.torque*(1+this.spool*kit.induction)+this.jet*kit.jet*clamp((c.limit-speed)/5))*gripLimit*ratioLoss
  const decel=31.2928**2/(2*(feet*.3048-1.35))*kit.brake
  const coast=(1-this.load)*(c.ev?2.05:.65+clamp(ratio)*.48+speed*speed*.00029)
  const acc=drive*(1-this.brake)-this.brake*decel*traction-(1-this.brake)*coast-this.slip*.72
  this.v=clamp(speed+acc*dt,0,c.limit)
  this.peak=Math.max(this.peak,this.v)
  this.wallTime=Math.max(0,this.wallTime-dt)
  this.confine()
  this.s+=this.v*dt
 }
 step(dt,k){
  if(this.done)return
  this.age+=dt
  this.impact=Math.max(0,this.impact-dt);this.shake*=Math.exp(-6*dt)
  this.cool-=dt;this.flash=Math.max(0,this.flash-dt)
  if(this.ttl>0&&(this.ttl-=dt)<=0)this.clear()
  this.suspension(dt);this.driver(dt,k)
  if(!this.follower&&this.population&&(this.coverage||this.remotes.length&&this.traffic.length))coverRoad(this)
  let far=this.s+450
  if(!this.follower&&!this.coverage)for(const t of this.traffic)far=Math.max(far,t.s)
  for(const t of this.traffic){
   if(this.follower){
    if(t.synced===false)continue
    t.s+=t.v*dt
    if(t.since<.21){t.targetX=clamp(t.targetX+t.side*dt,-7.42,7.42);t.since+=dt}
    const ds=(t.error||0)*(1-Math.exp(-21*dt))
    t.s+=ds;t.error=(t.error||0)-ds
    t.x=approach(t.x+(t.since<.21?t.side*dt:0),t.targetX??t.x,22,dt)
   }else{
   t.x-=t.drift
   if(!this.coverage&&t.s>this.s+760){
    const rear=Math.min(this.s-136,...this.traffic.map(o=>o.s))
    this.spawn(t,rear-this.spacing)
   }else if(!this.coverage&&t.s<this.s-115&&this.v>t.v){
    let next=Math.min(this.s+732,far+this.spacing*(.74+this.rng()*.52))
    if(next>=this.s+730){
     next=this.s+510+this.rng()*165
     for(let n=0;n<25&&this.traffic.filter(o=>Math.abs(o.s-next)<19).length>2;n++)next=this.s+480+this.rng()*242
    }
    this.spawn(t,next);far=Math.max(far,next)
   }
   advance(this,t,dt)
   // Disturbed traffic countersteers toward its original lane over time.
   if(t.lat||t.drift){
    t.lat-=dt*(8.5*t.drift+3.65*t.lat)
    t.drift+=dt*t.lat;t.x+=t.drift
   }
   settle(t,dt)
   const bound=edge(t),x=clamp(t.x,-bound,bound)
   if(t.x!==x){t.drift+=x-t.x;t.x=x;t.lat*=-.22}
   t.s+=t.v*dt
   }
   const z=t.s-this.s,dx=this.x-t.x,gapX=Math.abs(dx)-(this.width+t.width),over=t.half+this.half
   t.hit=Math.max(0,t.hit-dt)
   if(Math.abs(z)<over){
    t.min=Math.min(t.min,gapX)
    if(!t.whoosh&&z<1.6&&this.v-t.v>2&&gapX>=0){
     this.emit('pass',dx,this.v-t.v);t.whoosh=true
    }
   }
   if(Math.abs(z)<6.2&&Math.abs(dx)<6.2){
    const hit=solve(this,t,!t.hit)
    if(hit){
     const old=t.x
     this.impulse(hit.a)
     apply(t,hit.b);unseat(t,hit.b,this.cfg.wet)
     t.drift+=t.x-old
     t.passed=true
     if(hit.b[7]>0){
      t.hit=.49+.46*hit.b[7]
      if(this.follower)this.emit('trafficHit',this.traffic.indexOf(t),t.generation,hit.b)
     }
    }
   }
   if(z< -over&&!t.passed){
    t.passed=true
    const rel=this.v-t.v
    if(this.cfg.mode!==4&&this.impact<=0&&rel>3&&t.min<3.7&&t.min>=-.035){
     const prev=this.prevPass
     const tight=clamp(1-Math.max(0,t.min)/1.15),fast=clamp((this.v-25)/49)
     const opposite=prev&&prev.dx*dx<0&&prev.min<.95&&t.min<.95
     const split=opposite&&Math.abs(prev.s-t.s)<5.35&&this.age-prev.time<.42
     const cut=!split&&opposite&&this.age-prev.time<clamp(42/rel,1.32,1.85)&&Math.abs(prev.x-this.x)>.83
     const near=t.min<.65
     if(this.kit.tank&&!this.firing)this.tank=Math.min(this.kit.tank,this.tank+(split?.82:cut?.65:near?.43:.19)*this.kit.recovery)
     this.ttl=6.5;this.chain++;this.passes++;if(near)this.close++
     if(split)this.splits++;if(cut)this.cuts++
     this.combo=Math.min(12,1+Math.min(5,(this.chain-1)*.23)+tight*(.7+fast*3.1)+fast*.84)
     this.bestChain=Math.max(this.bestChain,this.chain)
     const pts=Math.round((29+rel*1.72+fast*44)*(split?3.35:cut?2.6:near?1.78:t.min<1.5?1.28:1)*this.combo)
     this.points+=pts
     this.prevPass=split?null:{dx,x:this.x,time:this.age,s:t.s,min:t.min}
     this.emit('score',split?'SPLIT':cut?'CUT':near?'THREAD':'PASS',pts,t.min)
    }
   }
  }
  // Only damaged, stranded or displaced vehicles need a second traffic
  // contact pass. Propagate a pile-up on the host, including the new dents.
  if(!this.follower)for(const t of this.traffic){
   if(t.collision>0)t.collision-=dt
   if(t.hit<=0&&t.v>16&&Math.abs(t.drift)<.21&&t.collision<=0)continue
   for(const o of this.traffic){
    if(o===t||Math.abs(t.s-o.s)>6.1||Math.abs(t.x-o.x)>4.2)continue
    const impact=solve(t,o,!(t.collision>0&&o.collision>0))
    if(!impact)continue
    apply(t,impact.a);apply(o,impact.b);unseat(t,impact.a,this.cfg.wet);unseat(o,impact.b,this.cfg.wet)
    t.drift+=impact.a[0];o.drift+=impact.b[0]
    t.collision=o.collision=.28
    if(impact.speed>2)o.hit=Math.max(o.hit,.32)
   }
  }
  if(this.duration&&this.age>=this.duration){this.done=true;this.emit('finish')}
 }
}
