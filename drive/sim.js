export const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export const approach=(x,y,k,dt)=>x+(y-x)*(1-Math.exp(-dt*k))
export const lane=i=>(i-1.5)*3.98
export const duration=[0,90,180,600,0]
export const mod=(s,m)=>(s%m+m)%m
export const zone=s=>Math.floor(mod(s,3456)/576)
export const districts=['PORT AZURE','THE NARROWS','BAY CROSSING','MIDTOWN','EAST TUBE','NORTH RIDGE']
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
  {name:'Hellcat',label:'6.2 L supercharged V8 · RWD',limit:87.5,drive:9.76,steer:.936,voice:4}
]
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const gears=[0,19,31,45,59,73,89]
export class Drive {
 constructor(cfg,emit=()=>{}){
  this.cfg=cfg;this.emit=emit
  this.reset()
 }
 reset(){
  const c=this.cfg
  this.car=specs[c.car];this.duration=duration[c.mode]||0;this.prevPass=null;this.splits=0;this.cuts=0
  this.width=[.946,.985,.906,.99,.918,.977,.956,.945,.955,.999][c.car];this.half=[2.31,2.29,2.15,2.48,2.04,2.46,2.42,2.434,2.34,2.577][c.car]
  this.start=c.start*576+64
  Object.assign(this,{s:this.start,x:lane(1),v:29,lat:0,steer:0,roll:0,yaw:0,rpm:4600,gear:3,cut:0,
   combo:1,chain:0,ttl:0,points:0,passes:0,hits:0,bestChain:0,peak:29,close:0,
   age:0,spin:0,spinRate:0,pitch:0,pitchRate:0,kick:0,kickRate:0,hitSide:0,force:0,crashAt:-10,hitZ:0,wall:false,look:0,impact:0,flash:0,cool:0,load:0,brake:0,shake:0,slip:0,done:false,shift:0})
  this.rng=random(c.mode===1?74023+Math.floor(Date.now()/86400000):93271+this.start)
  this.traffic=[]
  this.spacing=[24,14,8.8][c.density]
  for(let i=0;i<Math.floor(600/this.spacing);i++)this.spawn({},this.s+24+i*this.spacing,true)
  for(let i=0;i<4;i++)this.spawn({},this.s-30-i*23,true)
 }
 spawn(t,s,fresh=false){
  let rand=this.rng,l=Math.floor(rand()*4)
  for(let i=0;i<4;i++){
   let li=(l+i)%4
   if(!this.traffic.some(o=>o!==t&&o.l===li&&Math.abs(o.s-s)<21)){l=li;break}
  }
  let model=Math.floor(rand()*10),cruise=(23+(3-l)*3.4+rand()*6-(model===6?3:0))*[.8,1,1.23][this.cfg.flow]
  Object.assign(t,{s,l,x:lane(l),v:cruise,cruise,model,color:Math.floor(rand()*9),width:[.95,.99,.91,1,.92,.98,.96,.945,.955,.999][model],
   half:[2.31,2.29,2.15,2.48,2.04,2.46,2.42,2.434,2.34,2.577][model],passed:s<this.s,hit:0,brake:0,next:this.age+2+rand()*12,signal:0,move:0,to:l,turn:0,rot:0,min:9,asking:0,urgent:false,returning:false,whoosh:false})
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
  let g=clamp(this.gear+d,1,6)
  if(g===this.gear||this.cut>0||this.v>gears[g]*this.car.limit/89*1.07)return
  this.gear=g;this.cut=.16;this.emit('shift',d)
 }
 clear(){
  this.ttl=0;this.chain=0;this.combo=1;this.prevPass=null
 }
 hit(d,side,z=0,wall=false){
  if(this.impact>0)return
  this.clear();this.hits++;this.impact=1.45;this.shake=clamp(d/28,.18,1)
  this.crashAt=this.age;this.hitSide=side;this.force=this.shake;this.hitZ=z;this.wall=wall
  this.spinRate+=side*(wall?1.6:4.75)*this.force*(z<0?-1:1)
  this.kickRate=side*(wall?1.6:2.5)*this.force
  this.pitchRate+=(z<0?1:-1)*this.force*(wall?.38:1.02)
  this.lat=side*(1.5+this.shake*3);this.steer=0;this.emit('hit',this.shake,-side)
 }
 suspension(dt){
  // Damped yaw, pitch and lateral suspension travel integrate at the physics rate.
  this.spinRate-=dt*(62*this.spin+9.5*this.spinRate)
  this.spin+=this.spinRate*dt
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
  if(!this.cfg.manual){
   if(ratio>.966)this.shiftGear(1)
   else if(this.gear>1&&speed<gears[this.gear-1]*c.limit/89*.8)this.shiftGear(-1)
  }
  ratio=speed/(gears[this.gear]*c.limit/89)
  this.rpm=approach(this.rpm,clamp(840+ratio*6750,970,7800),19,dt)
  this.load=approach(this.load,this.cut||ratio>1.01?0:k.gas,k.gas?9:15,dt)
  this.brake=approach(this.brake,k.brake,19,dt)
  this.steer=approach(this.steer,k.steer,k.steer===0?13:street?6.8:9.3,dt)
  // Limit combined braking and turning by the available grip.
  // Short taps set up a gap. Countersteering settles lateral velocity before accelerating the other way.
  const authority=clamp(1.11-speed*.002, .89,1.08)
  let target=this.steer*clamp(speed*.46,0,13.1)*c.steer*authority
  if(!street&&Math.abs(k.steer)<.04&&speed>18&&Math.abs(this.lat)<3.35){
   const mid=clamp(Math.round(this.x/3.98),-1,1)*3.98
   const miss=mid-this.x-this.lat*.134
   if(Math.abs(miss)<.46&&this.traffic.some(t=>t.s>this.s-3&&t.s<this.s+37&&Math.abs(t.x-mid)<2.28)){
    target+=clamp(miss*5.6,-1.45,1.45)
   }
  }
  const grip=(street?11.9:18.9)*([1,.97,.93,1,.88][this.cfg.wet]||1)*(.58+.42*c.steer)*Math.sqrt(1-.74*this.brake*this.brake)
  let demand=(target-this.lat)*(street?4.15:6.25)
  if(this.lat*k.steer<-.26)demand*=1.3
  this.slip=approach(this.slip,clamp(Math.abs(demand)/grip-1)*clamp(speed/25),7,dt)
  this.lat+=clamp(demand,-grip,grip)*dt
  if(speed<4)this.lat*=Math.exp(-dt*8)
  this.x+=this.lat*dt
  this.yaw=approach(this.yaw,Math.atan2(this.lat,Math.max(17,speed))*.74+this.steer*.039,10,dt)
  this.roll=approach(this.roll,clamp(demand/grip,-1,1)*([.041,.027,.044,.063,.032,.053,.058,.037,.028,.048][this.cfg.car]),6,dt)
  // Torque falls off in too tall a gear. Wet starts and heavy cornering share tyre grip.
  const traction=[1,.95,.88,.96,.81][this.cfg.wet]
  const launch=clamp(speed/22)
  const torque=(.35+.65*clamp(ratio/.55))*(.84+.16*Math.sin(ratio*2.7))
  const pull=c.drive*torque*(1-.52*speed/c.limit)
  const gripLimit=(street?8.4:10.3)*traction*(1-.26*this.slip)
  const tractive=Math.min(this.load*pull,gripLimit+launch*1.4)
  const coast=(1-this.load)*clamp(ratio)*.76
  const acc=tractive-this.brake*(street?11:15)*traction-.48-coast-(c.drive*.415-.50)*(speed/c.limit)**2-this.slip*.75
  this.v=clamp(speed+acc*dt,0,c.limit)
  this.peak=Math.max(this.peak,this.v)
  if(Math.abs(this.x)>8.205-this.width){
   if(this.impact<=0){this.hit(Math.abs(this.lat)*1.5+speed*.055,-Math.sign(this.x),.4,true);this.v*=1-.21*this.force}
   this.x=clamp(this.x,-8.205+this.width,8.205-this.width)
  }
  this.s+=this.v*dt
 }
 step(dt,k){
  if(this.done)return
  this.age+=dt
  this.impact=Math.max(0,this.impact-dt);this.shake*=Math.exp(-6*dt)
  this.cool-=dt;this.flash=Math.max(0,this.flash-dt)
  if(this.ttl>0&&(this.ttl-=dt)<=0)this.clear()
  this.driver(dt,k);this.suspension(dt)
  let far=this.s+450
  for(const t of this.traffic)far=Math.max(far,t.s)
  for(const t of this.traffic){
   if(this.follower){
    t.s+=t.v*dt
    const ds=(t.error||0)*(1-Math.exp(-21*dt))
    t.s+=ds;t.error=(t.error||0)-ds
    t.x=approach(t.x,t.targetX??t.x,26,dt)
   }else{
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
   const want=Math.min(t.cruise,Math.max(0,front+(gap-8-t.v*.48)*.85))
   t.brake=want<t.v-1?1:0;t.v+=clamp(want-t.v,-8,2.7)*dt
   if(t.asking>0&&t.l===t.to){
    t.asking-=dt
    if(t.s-this.s<8)t.asking=0
    else if(this.signal(t,1,true)||this.signal(t,-1,true)){t.asking=0;this.emit('yield',t.turn)}
   }
   if(this.age>t.next&&t.l===t.to&&t.asking<=0){
    t.next=this.age+4+this.rng()*11
    if(gap<34||this.rng()<.38)this.signal(t,gap<34||this.rng()<.5?-1:1)
   }
   if(t.l!==t.to){
    if(t.signal>0){
     t.signal-=dt
     if(t.signal<=0&&!this.safe(t,t.to)){t.to=t.l;t.turn=0}
    }else{
     // Recheck the landing lane as the player changes direction during an overtake.
     const forecast=this.x+this.lat*.32
     if(!t.returning&&t.move<.55&&Math.abs(forecast-lane(t.to))<2.26&&t.s-this.s> -6&&t.s-this.s<10+Math.max(0,this.v-t.v)*1.08&&Math.abs(this.x-lane(t.l))>2.15)t.returning=true
     const rate=t.returning?-.99:t.urgent?.89:.55
     t.move=clamp(t.move+dt*rate)
     t.x=lane(t.l)+3.98*t.turn*t.move*t.move*(3-2*t.move)
     t.rot=approach(t.rot,t.turn*rate*.174*Math.sin(t.move*Math.PI),16,dt)
     if(t.move===1||t.returning&&t.move===0){
      if(t.returning)t.to=t.l
      t.l=t.to;t.move=t.turn=t.rot=0;t.returning=t.urgent=false;t.next=this.age+3+this.rng()*6
     }
    }
   }
   t.s+=t.v*dt
   if(gap<6.8&&front<t.v)t.v=front
   }
   const z=t.s-this.s,dx=this.x-t.x,gapX=Math.abs(dx)-(this.width+t.width),over=t.half+this.half
   t.hit=Math.max(0,t.hit-dt);t.bump=(t.bump||0)*Math.exp(-3*dt)
   if(Math.abs(z)<over){
    t.min=Math.min(t.min,gapX)
    if(!t.whoosh&&z<1.6&&this.v-t.v>2&&gapX>=0){
     this.emit('pass',dx,this.v-t.v);t.whoosh=true
    }
    if(gapX<-.035&&!t.hit&&this.impact<=0){
     let diff=this.v-t.v
     this.hit(Math.abs(diff)+Math.abs(this.lat),dx>0?1:-1,z)
     t.bump=-this.hitSide*this.force
     if(z>0&&diff>0){
      this.v=Math.max(0,t.v+diff*.12);t.v+=diff*.2
      if(Math.abs(dx)<1.35)this.s=t.s-over
     }else if(z<0&&diff<0)t.v=this.v*.8
     t.hit=2;t.passed=true
    }
    // Resolve overlap throughout the cooldown. Impacts cannot grant a pass through traffic.
    if(gapX<-.035){
     const dir=dx>0?1:-1,side=t.x+dir*(this.width+t.width)
     if((over-Math.abs(z)<-gapX||Math.abs(side)>8.2-this.width)&&z>0){
      this.s=t.s-over;this.v=Math.min(this.v,t.v)
     }else if(z<0&&over+z< -gapX){
      t.s=this.s-over;t.v=Math.min(this.v,t.v)
     }else if(Math.abs(side)<=8.2-this.width){
      this.x=side
      if(this.lat*dir<0)this.lat*=.26
     }
     t.passed=true;t.hit=Math.max(.35,t.hit)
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
     const cut=!split&&opposite&&this.age-prev.time<1.42&&Math.abs(prev.x-this.x)>.83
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
