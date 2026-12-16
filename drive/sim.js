import {chassis,crush,apply,solve,settle,edge} from './contact.js'
export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export const approach=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-dt*k))
export const lane=i=>(i-1.5)*3.98
export const duration=[0,90,180,600,0]
export const mod=(s,m)=>(s%m+m)%m
export const zone=s=>Math.floor(mod(s,3456)/576)
export const districts=['BAYRIDGE EXPRESSWAY','THE NARROWS','BAY CROSSING','MIDTOWN','EAST TUBE','NORTH RIDGE']
export const underground=s=>zone(s)===1||zone(s)===4
export const specs=[
  {name:'Kairo RS',label:'Twin turbo six',limit:86,drive:8.7,steer:1,voice:3},
  {name:'Vesper V8',label:'Naturally aspirated V8',limit:91,drive:9.4,steer:.9,voice:4},
  {name:'Strada 4',label:'Turbo four',limit:78,drive:7.7,steer:1.12,voice:2},
  {name:'Atlas 8',label:'Supercharged V8',limit:73,drive:8.1,steer:.81,voice:4},
  {name:'Cielo S',label:'Flat six roadster',limit:82,drive:8.9,steer:1.16,voice:3},
  {name:'Falcon 69',label:'Big block V8',limit:76,drive:8.6,steer:.87,voice:4},
  {name:'Wackhawk',label:'6.2 L supercharged V8 · AWD',limit:80,drive:9.48,steer:.84,voice:4},
  {name:'Dinero',label:'6.2 L supercharged V8 · RWD',limit:88,drive:9.15,steer:.97,voice:4},
  {name:'Vivet',label:'6.2 L mid-engine V8 · RWD',limit:87,drive:9.71,steer:1.095,voice:4},
  {name:'Hellcat',label:'6.2 L supercharged V8 · RWD',limit:87.5,drive:9.76,steer:.936,voice:4},
  {name:'Alpen R',label:'3.8 L twin turbo flat six · AWD',limit:91.6,drive:10.14,steer:1.12,voice:3},
  {name:'Avantor 6',label:'4.0 L twin turbo V8 · AWD',limit:84.8,drive:8.97,steer:.932,voice:4},
  {name:'Kaizen 35',label:'3.8 L twin turbo V6 · AWD',limit:88.5,drive:9.93,steer:1.042,voice:3},
  {name:'Chicane 16',label:'8.0 L quad turbo W16 · AWD',limit:116.67,drive:11.78,steer:.94,voice:8},
  {name:'Volt S',label:'Tri-motor electric · AWD',limit:72.42,drive:13.35,steer:.976,voice:0,ev:true},
  {name:'Cyphertruck',label:'Tri-motor electric pickup · AWD',limit:58.56,drive:10.83,steer:.69,voice:0,ev:true}
]
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
// Dry reference splits in seconds, 70 mph stopping feet, lateral g, shift time.
export const tune=[
 [3.3,7.8,149,1.01,.115],[2.9,6.4,141,1.07,.088],[4.1,10.1,153,.96,.135],
 [4,10.4,169,.87,.167],[3.7,9,144,1.06,.112],[5.5,13.7,189,.79,.245],
 [3.5,8.8,168,.89,.142],[3.4,7.4,143,1.04,.129],[2.8,7.2,149,1.03,.093],
 [3.8,7.9,162,.94,.137],[2.2,5.3,139,1.10,.076],[3.2,7.8,140,1,.118],
 [2.9,6.9,148,1.04,.113],[2.4,4.4,160,1.06,.084],[2.1,4.3,150,1.08,0],[2.6,6.9,176,.75,0]
]
const losses=[[.19,.16],[.17,.01],[.31,.08],[.39,.01],[.21,.16],[.58,.06],
 [.21,.20],[.20,.15],[.16,.13],[.22,.16],[.135,-.02],[.18,.16],[.18,.14],[.16,-.01],[.03,0],[.04,-.02]]
const gears=[0,19,31,45,59,73,89]
export class Drive {
 constructor(cfg,emit=()=>{}){
  this.cfg=cfg;this.emit=emit
  this.reset()
 }
 reset(){
  const c=this.cfg
  this.car=specs[c.car];this.tune=tune[c.car];this.duration=duration[c.mode]||0;this.prevPass=null;this.splits=0;this.cuts=0
  Object.assign(this,chassis(c.car),{wallTime:0,impactX:0,impactZ:0,impactTurn:0,bounce:0,bounceRate:0,hitX:0,lateralG:0,assist:0})
  this.start=c.start*576+64
  Object.assign(this,{s:this.start,x:lane(1),v:29,lat:0,steer:0,roll:0,yaw:0,rpm:4600,gear:3,cut:0,
   combo:1,chain:0,ttl:0,points:0,passes:0,hits:0,bestChain:0,peak:29,close:0,
   flare:0,boostReady:true,age:0,spin:0,spinRate:0,pitch:0,pitchRate:0,kick:0,kickRate:0,hitSide:0,force:0,crashAt:-10,hitZ:0,wall:false,look:0,impact:0,flash:0,cool:0,load:0,brake:0,shake:0,slip:0,done:false,shift:0})
  this.rng=random(c.mode===1?74023+Math.floor(Date.now()/86400000):93271+this.start)
  this.traffic=[]
  this.spacing=[43,25,14,Infinity][c.density]
  if(c.density===3)return
  for(let i=0;i<Math.floor(600/this.spacing);i++)this.spawn({},this.s+41+i*this.spacing+this.rng()*this.spacing*.44,true)
  for(let i=0;i<4;i++)this.spawn({},this.s-30-i*23,true)
 }
 spawn(t,s,fresh=false){
  let rand=this.rng,l=Math.floor(rand()*4)
  for(let i=0;i<4;i++){
   let li=(l+i)%4
   if(!this.traffic.some(o=>o!==t&&o.l===li&&Math.abs(o.s-s)<34)){l=li;break}
  }
  const fleet=[0,2,3,6,2,0,2,3,7,5,2,6,9,2,8,1,4,0,11,10,12]
  const model=fleet[Math.floor(rand()*fleet.length)]
  const cruise=(23+(3-l)*3.25+rand()*4.8-(model===6?1.2:0))*[.8,1,1.23][this.cfg.flow]
  Object.assign(t,{s,l,x:lane(l),v:cruise,cruise,...chassis(model),color:Math.floor(rand()*9),drift:0,generation:(t.generation||0)+1,
   passed:s<this.s,hit:0,brake:0,next:this.age+2+rand()*12,signal:0,move:0,to:l,turn:0,rot:0,min:9,asking:0,urgent:false,returning:false,whoosh:false})
  if(fresh)this.traffic.push(t)
 }
 safe(t,l){
  if(l<0||l>3)return false
  const r=this.remote
  if(r&&Math.abs(r.x-lane(l))<2.85&&t.s-r.s>-12&&t.s-r.s<18+Math.max(0,r.v-t.v)*1.75)return false
  if(Math.abs(this.x-lane(l))<2.85&&t.s-this.s>-12&&t.s-this.s<18+Math.max(0,this.v-t.v)*1.75)return false
  return !this.traffic.some(o=>o!==t&&(o.l===l||o.to===l)&&Math.abs(t.s-o.s)<15+Math.max(0,(o.v-t.v)*Math.sign(t.s-o.s))*1.7)
 }
 signal(t,dir,urgent=false){
  if(t.to!==t.l||!this.safe(t,t.l+dir))return false
  t.to=t.l+dir;t.urgent=urgent;t.signal=urgent?.18:.89;t.turn=dir;return true
 }
 beams(driver=this){
  if(this.cool>0)return
  if(driver===this)this.flash=.5
  this.cool=1.4
  let t=this.traffic.filter(o=>o.s>driver.s+12&&o.s<driver.s+105&&Math.abs(o.x-driver.x)<2).sort((a,b)=>a.s-b.s)[0]
  if(t&&(this.signal(t,1,true)||this.signal(t,-1,true)))this.emit('yield',t.turn)
  else if(t&&t.to===t.l){t.asking=1.75;this.emit('flash')}
  else this.emit('flash')
 }
 shiftGear(d){
  if(this.car.ev)return
  let g=clamp(this.gear+d,1,6)
  if(g===this.gear||this.cut>0||this.v>gears[g]*this.car.limit/89*1.07)return
  if(d>0&&this.rpm>4700&&this.load>.5)this.flare=1
  this.gear=g;this.cut=this.tune[4];this.emit('shift',d)
 }
 clear(){
  this.ttl=0;this.chain=0;this.combo=1;this.prevPass=null
 }
 repair(){
  this.damage=0
  this.emit('repair')
 }
 hit(d,side,z=0,wall=false,x=-side,q=null){
  this.clear();this.hits++;this.impact=1.45;this.shake=clamp(d/21,.12,1)
  this.lateralG=0;this.assist=0
  this.crashAt=this.age;this.hitSide=side;this.force=this.shake;this.hitZ=z;this.hitX=x;this.wall=wall
  // Contact impulse separates a glancing scrape from a bumper load.
  const dx=q?q[2]:side*d,dz=q?q[3]:-d*.19
  const scale=this.force/Math.max(.2,Math.hypot(dx,dz))
  this.impactX=dx*scale;this.impactZ=dz*scale
  this.impactTurn=clamp(q?q[4]*.24:this.impactX*z*.53,-1,1)
  this.kickRate+=this.impactX*(1.47+.59*this.car.steer)+this.impactTurn*.38
  this.pitchRate+=this.impactZ*1.48-Math.abs(this.impactX)*z*.18
  this.bounceRate+=this.force*(.43+Math.abs(this.impactTurn)*.53+Math.abs(z)*.19)
  this.emit('hit',this.shake,-side)
 }
 impulse(q){
  apply(this,q)
  if(q[7]>0)this.hit(q[7]*21,Math.sign(q[2])||-Math.sign(q[5]),q[6]*this.half,false,q[5],q)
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
  this.bounceRate-=dt*(211*this.bounce+12.2*this.bounceRate)
  this.bounce+=this.bounceRate*dt
  this.kickRate-=dt*(165*this.kick+12*this.kickRate)
  this.kick+=this.kickRate*dt
  const target=.011*this.load-.025*this.brake-.009*+(this.cut>.09)
  this.pitchRate+=dt*(156*(target-this.pitch)-14*this.pitchRate)
  this.pitch+=this.pitchRate*dt
 }
 driver(dt,k){
  const c=this.car,street=this.cfg.grip,speed=this.v
  this.cut=Math.max(0,this.cut-dt)
  let ratio=speed/(gears[this.gear]*c.limit/89)
  if(c.ev){this.gear=1;this.cut=0}
  else if(!this.cfg.manual){
   if(ratio>.966)this.shiftGear(1)
   else if(this.gear>1&&speed<gears[this.gear-1]*c.limit/89*.8)this.shiftGear(-1)
  }
  ratio=c.ev?speed/c.limit:speed/(gears[this.gear]*c.limit/89)
  this.rpm=approach(this.rpm,c.ev?speed*208:clamp(840+ratio*6750,970,7800),19,dt)
  this.flare=Math.max(0,this.flare-dt*4.5)
  if(k.gas>.85&&this.load>.89)this.boostReady=true
  if(!c.ev&&this.boostReady&&!this.cut&&k.gas<.18&&this.load>.66&&this.rpm>4200){
   this.boostReady=false;this.flare=.71
   if(this.cfg.flames)this.emit('overrun')
  }
  this.load=approach(this.load,this.cut||ratio>1.01?0:k.gas,k.gas?9:15,dt)
  this.brake=approach(this.brake,k.brake,19,dt)
  const counter=this.lat*k.steer<-.18
  const rate=street?(counter?9.7:!k.steer?11:6.8):(counter?16:!k.steer?14:9.8)
  this.steer=approach(this.steer,k.steer,rate,dt)
  // Limit combined braking and turning by the available grip.
  // Short taps set up a gap. Countersteering settles lateral velocity before accelerating the other way.
  const authority=clamp(1.11-speed*.002, .89,1.08)
  let target=this.steer*clamp(speed*.46,0,13.1)*c.steer*authority
  // On release, take up the last few centimetres only when two real cars
  // define a usable opening. Never pull toward a lane marking or a lone car.
  let guide=0
  if(!street&&Math.abs(k.steer)<.04&&speed>18&&Math.abs(this.lat)<3.5&&this.impact<=0){
   const end=this.x+this.lat*.153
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
  const grip=(street?9.81*this.tune[3]:18.9*(.8+.2*this.tune[3]))*([1,.97,.93,1,.88][this.cfg.wet]||1)*(.58+.42*c.steer)*Math.sqrt(1-.74*this.brake*this.brake)
  let demand=(target-this.lat)*(street?4.15:6.25)
  if(counter)demand*=1.18
  this.slip=approach(this.slip,clamp(Math.abs(demand)/grip-1)*clamp(speed/25),7,dt)
  // Slew lateral acceleration, not position. Countersteering unwinds the
  // loaded suspension sooner while the tyres still obey the grip limit.
  this.lateralG=approach(this.lateralG,clamp(demand,-grip,grip),counter?68:street?28:47,dt)
  this.lat+=this.lateralG*dt
  if(speed<4)this.lat*=Math.exp(-dt*8)
  this.x+=this.lat*dt
  this.yaw=approach(this.yaw,Math.atan2(this.lat,Math.max(17,speed))*.74+this.steer*.039,10,dt)
  this.roll=approach(this.roll,clamp(this.lateralG/grip,-1,1)*([.041,.027,.044,.063,.032,.053,.058,.037,.028,.048,.03,.047,.036,.026,.032,.094][this.cfg.car]),6,dt)
  // Torque falls off in too tall a gear. Wet starts and heavy cornering share tyre grip.
  const traction=[1,.95,.88,.96,.81][this.cfg.wet]
  const [sixty,hundred,feet,,delay]=this.tune
  const v60=26.8224,v100=44.704
  // Compensate for clutch engagement, shifts and throttle response at 100 Hz.
  const [launch,runup]=losses[this.cfg.car]
  const low=v60/(sixty-.095-delay*.66-launch)
  const mid=(v100-v60)/(hundred-sixty-delay*1.42-runup)
  const progress=clamp((speed-v100)/(c.limit-v100))
  const thrust=speed<v60?low:speed<v100?mid:mid*(1-.965*progress**1.25)
  const ratioLoss=c.ev?1:.8+.2*clamp(ratio/.51)
  const gripLimit=traction*(1-.29*this.slip)
  const drive=thrust*this.load*gripLimit*ratioLoss
  const decel=31.2928**2/(2*(feet*.3048-1.35))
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
  let far=this.s+450
  for(const t of this.traffic)far=Math.max(far,t.s)
  for(const t of this.traffic){
   if(this.follower){
    t.s+=t.v*dt
    const ds=(t.error||0)*(1-Math.exp(-21*dt))
    t.s+=ds;t.error=(t.error||0)-ds
    t.x=approach(t.x,t.targetX??t.x,26,dt)
   }else{
   t.x-=t.drift
   if(t.s>this.s+760){
    const rear=Math.min(this.s-136,...this.traffic.map(o=>o.s))
    this.spawn(t,rear-this.spacing)
   }else if(t.s<this.s-115&&this.v>t.v){
    let next=Math.min(this.s+732,far+this.spacing*(.74+this.rng()*.52))
    if(next>=this.s+730){
     next=this.s+510+this.rng()*165
     for(let n=0;n<25&&this.traffic.filter(o=>Math.abs(o.s-next)<19).length>2;n++)next=this.s+480+this.rng()*242
    }
    this.spawn(t,next);far=Math.max(far,next)
   }
   let gap=120,front=t.cruise
   for(const o of this.traffic){
    if(o.s>t.s&&o.s-t.s<gap&&(Math.abs(t.x-o.x)<2.05||t.to===o.l)){
     gap=o.s-t.s;front=o.v
    }
   }
   const behind=this.s-t.s
   if(behind>0&&behind<gap&&Math.abs(t.x-this.x)<1.92){gap=behind;front=this.v}
   if(this.remote){
    const r=this.remote,delta=r.s-t.s
    if(delta>0&&delta<gap&&Math.abs(t.x-r.x)<1.92){gap=delta;front=r.v}
   }
   const want=Math.min(t.cruise,Math.max(0,front+(gap-7-t.v*.79)*.64))
   // Brake progressively rather than flickering lamps on each speed correction.
   const acc=clamp((want-t.v)*1.44,-9,2.36)
   t.brake=acc< -1.65?1:acc>-.52?0:t.brake
   t.v=Math.max(0,t.v+acc*dt)
   if(t.asking>0&&t.l===t.to){
    t.asking-=dt
    if(t.s-this.s<8)t.asking=0
    else if(this.signal(t,1,true)||this.signal(t,-1,true)){t.asking=0;this.emit('yield',t.turn)}
   }
   if(this.age>t.next&&t.l===t.to&&t.asking<=0){
    t.next=this.age+4+this.rng()*11
    if(gap<43&&front<t.cruise-1.35&&t.l>0)this.signal(t,-1)
    else if(gap>67&&t.l<3&&t.v<34-t.l*2.85&&this.rng()<.34)this.signal(t,1)
   }
   if(t.l!==t.to){
    if(t.signal>0){
     t.signal-=dt
     if(t.signal<=0&&!this.safe(t,t.to)){t.to=t.l;t.turn=0}
    }else{
     // Recheck the landing lane as the player changes direction during an overtake.
     const forecast=this.x+this.lat*.32
     const blocked=(driver,x)=>Math.abs(x-lane(t.to))<2.26&&t.s-driver.s> -6&&t.s-driver.s<10+Math.max(0,driver.v-t.v)*1.08&&Math.abs(driver.x-lane(t.l))>2.15
     if(!t.returning&&t.move<.55&&(blocked(this,forecast)||this.remote&&blocked(this.remote,this.remote.x+this.remote.lat*.32)))t.returning=true
     const rate=t.returning?-.79:t.urgent?.84:.47
     t.move=clamp(t.move+dt*rate)
     t.x=lane(t.l)+3.98*t.turn*t.move*t.move*(3-2*t.move)
     t.rot=approach(t.rot,Math.atan2(23.88*t.turn*rate*t.move*(1-t.move),Math.max(12,t.v)),16,dt)
     if(t.move===1||t.returning&&t.move===0){
      if(t.returning)t.to=t.l
      t.l=t.to;t.move=t.turn=t.rot=0;t.returning=t.urgent=false;t.next=this.age+3+this.rng()*6
     }
    }
   }
   // Disturbed traffic countersteers toward its original lane over time.
   t.lat-=dt*(8.5*t.drift+3.65*t.lat)
   t.drift+=dt*t.lat;t.x+=t.drift
   settle(t,dt)
   const bound=edge(t),x=clamp(t.x,-bound,bound)
   if(t.x!==x){t.drift+=x-t.x;t.x=x;t.lat*=-.22}
   t.s+=t.v*dt
   if(gap<6.8&&front<t.v)t.v=front
   }
   const z=t.s-this.s,dx=this.x-t.x,gapX=Math.abs(dx)-(this.width+t.width),over=t.half+this.half
   t.hit=Math.max(0,t.hit-dt)
   if(Math.abs(z)<over){
    t.min=Math.min(t.min,gapX)
    if(!t.whoosh&&z<1.6&&this.v-t.v>2&&gapX>=0){
     this.emit('pass',dx,this.v-t.v);t.whoosh=true
    }
   }
   if(Math.abs(z)<5.7&&Math.abs(dx)<4.9){
    const hit=solve(this,t,!t.hit)
    if(hit){
     const old=t.x
     this.impulse(hit.a)
     apply(t,hit.b)
     t.drift+=t.x-old
     t.passed=true
     if(hit.b[7]>0){
      t.hit=.52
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
  if(this.duration&&this.age>=this.duration){this.done=true;this.emit('finish')}
 }
}
