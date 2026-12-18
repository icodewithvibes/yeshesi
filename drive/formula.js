import {sample,project,survey,at,halfWidth,length,wrapAngle,distance} from './autodromo.js'
import {clamp,approach} from './sim.js'

// Distinct circuit-only cars, in game balance units. No leaderboard carry-over
// or highway upgrades. Chassis geometry and liveries live in single-seater.js.
export const gt=[
 {name:'Ferraro SF-26',badge:'SF-26',speed:97.4,acc:16.32,grip:17.55,aero:.00427,voice:3,
  paint:0xe00923,trim:0xfaf8ed,accent:0xffd044,wing:0xd9071d,helmet:0xf6e0de,number:'26',trait:'Quick off the line'},
 {name:'McLarin MCL40',badge:'MCL40',speed:96.3,acc:16.08,grip:17.77,aero:.00469,voice:3,
  paint:0xff8011,trim:0x1b1d23,accent:0x53d3e2,wing:0x272934,helmet:0xc2f639,number:'40',trait:'High downforce'},
 {name:'Mercedez W17',badge:'W17',speed:97.9,acc:15.96,grip:17.98,aero:.00438,voice:3,
  paint:0xc6cace,trim:0x161820,accent:0x0cdac5,wing:0x121821,helmet:0x63adff,number:'17',trait:'Stable under braking'},
 {name:'Red Hull RB22',badge:'RB22',speed:98.6,acc:16.22,grip:17.15,aero:.00415,voice:3,
  paint:0x182f86,trim:0xd91137,accent:0xfcbc1a,wing:0x111d45,helmet:0xf0e4d2,number:'22',trait:'Fastest on straights'}
]
export const turns=[
 [621,'Rettifilo',1],[656,'Rettifilo',-1],[1195,'Curva Grande',1],[1843,'Roggia',-1],[1878,'Roggia',1],
 [2256,'Lesmo 1',1],[2578,'Lesmo 2',1],[3645,'Ascari',-1],[3724,'Ascari',1],[3833,'Ascari',-1],[4842,'Parabolica',1]
]
export function place(r,s,x=0,v=0,yaw=0){
 const p=r.pt=sample(s),[px,,pz]=at(p,x)
 Object.assign(r,{x,s,px,pz,v,heading:p.h+yaw,yaw,lat:0,slip:0,steer:0,rate:0,spin:0,drift:0,reverse:0,roll:0,brake:0,cut:0,off:0,sector:0,bounce:0,lock:0})
 return r
}
export function slot(r,i){
 survey()
 return place({...r,car:gt[r.type],cfg:{car:20+r.type,wet:0,formula:true},index:i,
  gear:1,rpm:4150,load:0,shake:0,lap:1,rotation:0,stuck:0,warning:0,penalty:0,meters:0,high:0,lastClean:-8-i*8,reset:0},-8-i*8,i%2?2.74:-2.74)
}
export function recover(r){
 if(r.finish||r.reset>.9)return
 place(r,r.lastClean,r.index%2?3.72:-3.72,0)
 r.shake=0;r.reset=1.9;r.stuck=0;r.gear=1
}
// The axle has a limited lock angle. Maximum lateral force rises with air
// speed. Only the CPU calls pilot. There is no road-heading term in the
// human steering calculation.
function maxCurve(r,speed){
 return Math.min(.128,(r.car.grip+.0048*speed*speed)*1.23/Math.max(1,speed*speed))
}
export function pilot(r,rows){
 const speed=Math.max(0,r.v),h=r.heading
 const look=clamp(5.05+.352*speed,8.9,39.5)
 const p=sample(r.s+look),aim=at(p,p.lane*.65)
 let side=0
 let target=Math.min((sample(r.s+3+speed*.125).safe*r.pace),r.car.speed*(.943+.064*r.pace))
 let near=60
 const queue=p.limit<61||r.pt.limit<66||r.pt.safe<speed+4&&r.pt.safe<77
 for(const o of rows){
  if(o===r||o.left||o.finish||o.reset>0)continue
  const ds=distance(o.s,r.s),dx=o.x-r.x
  if(ds< -5.4||ds>65)continue
  if(ds>0){
   const gap=6.7+speed*(queue?.21:.106)
   const room=ds-gap
   const matching=Math.abs(dx)<(queue?5.7:2.09)
   const across=Math.abs(dx)>=2.05&&ds<5.3
   if(matching&&!across){
    const allowed=Math.sqrt(Math.max(0,o.v*o.v+2*Math.max(0,room)*(12+.002*speed*speed)))
    if(room<0)target=Math.min(target,Math.max(1,o.v+room*1.84))
    else if(speed>allowed-.5)target=Math.min(target,allowed)
   }
  }
  if(ds>near||Math.abs(dx)>3.5||ds>25)continue
  if(queue&&ds>7.5)continue
  near=ds
  const sign=Math.abs(dx)<.25?(o.x>0?-1:1):Math.sign(-dx)
  const wide=Math.abs(o.x)>3.43&&Math.sign(o.x)===sign&&ds>6
  side=clamp(o.x+(wide?-sign:sign)*2.92,-4.91,4.91)-p.lane*.65
  side*=clamp((25-ds)/13)
 }
 if(r.off>0)target=Math.min(29,target)
 if(side){aim[0]+=p.c*side;aim[2]+=p.s*side}
 const dx=aim[0]-r.px,dz=aim[2]-r.pz,across=dx*Math.cos(h)+dz*Math.sin(h)
 const curve=2*across/Math.max(4,dx*dx+dz*dz)
 const opposite=dx*Math.sin(h)-dz*Math.cos(h)<0
 const steer=opposite?Math.sign(across):clamp(curve/maxCurve(r,speed),-1,1)
 if(opposite)target=8
 return {steer,gas:clamp((target-speed)*.59+.45),brake:clamp((speed-target)*.34)}
}
const revs=[0,28,40,52,63,74,84,91,98]
export function motor(r,step,gas,brake){
 const speed=Math.abs(r.v),last=r.gear
 r.load=approach(r.load,gas,18,step)
 r.brake=approach(r.brake,brake,27,step)
 r.cut=Math.max(0,r.cut-step)
 if(speed>revs[r.gear]&&r.gear<8)r.gear++
 else if(r.gear>1&&speed<revs[r.gear-1]*.906)r.gear--
 if(last!==r.gear)r.cut=r.gear>last?.062:.034
 const rpm=clamp(13750*speed/revs[r.gear],3910+4830*r.load,14150)
 r.rpm=approach(r.rpm,rpm,25,step)
}
// Fixed steps in world metres. The car follows its velocity vector under
// braking, can reverse and travel against the course, and must cross the
// timing line in the right direction after covering the lap.
export function roll(r,k,dt){
 if(r.finish||r.left)return
 const car=r.car,q=r.pt,was=r.v,speed=Math.abs(was),v2=speed*speed
 const sign=was<0?-1:1
 const shoulder=Math.abs(r.x)-halfWidth
 const curb=shoulder>-.13&&shoulder<1.14&&q.paint===Math.sign(r.x)
 const gravel=shoulder>2.8&&q.run>.4
 const loose=shoulder>(curb?1.21:.63)
 const grip=(car.grip+car.aero*v2)*(loose?(gravel?.38:.49):curb?.9:1)
 r.reset=Math.max(0,r.reset-dt)
 r.lock=Math.max(0,r.lock-dt)
 r.shake*=Math.exp(-6.6*dt)
 r.warning=Math.max(0,r.warning-dt)
 r.off=loose?r.off+dt:0
 r.bounce=approach(r.bounce,curb?.043:loose?.017:0,23,dt)
 r.reverse=k.brake>.45&&was<.38&&k.gas<.1?r.reverse+dt:0
 const reversing=r.reverse>.42
 motor(r,dt,reversing?k.brake:k.gas,reversing?0:k.brake)
 r.steer=approach(r.steer,k.steer,(Math.abs(k.steer)<.01?24:16)+(k.steer*r.steer<0?11:0),dt)
 const lock=maxCurve(r,speed)
 const request=was*lock*r.steer
 const budget=grip*(1-.37*r.brake*r.brake)
 const rate=clamp(request,-budget/Math.max(1,speed),budget/Math.max(1,speed))
 const g=rate*was/grip
 r.rate=approach(r.rate,rate,loose?8.2:26,dt)
 r.roll=approach(r.roll,-g*.032,13,dt)
 r.spin*=Math.exp(-dt*3.3)
 r.lat*=Math.exp(-dt*(loose?2.4:5.4))
 r.heading=wrapAngle(r.heading+dt*(r.rate+r.spin))
 const slide=clamp((Math.abs(request)*speed-budget)/grip)
 r.slip=approach(r.slip,slide+(loose?.19:0),13,dt)
 r.drift=approach(r.drift,-g*(.018+.058*r.slip+(loose?.068:0)),13,dt)
 const output=car.acc*(1-.989*(speed/car.speed)**2.3)
 const accel=r.cut?0:Math.min(output,grip*(1-.33*Math.abs(g)))
 const drag=.28+1.89*(1-r.load)+.0012*v2*(1-r.load)+Math.abs(g)*1.76+(loose?(gravel?18:8)+speed*.104:0)
 const stop=(grip*(r.type===2?1.315:1.257)+.002*v2)*r.brake*Math.sqrt(1-.56*g*g)
 const forward=r.load*accel*(1-r.brake)
 const dv=reversing?-6.84*r.load:forward
 const coast=Math.max(0,speed-dt*(stop+drag))
 r.v=clamp(sign*coast+dv*dt,-9.2,car.speed)
 if(!reversing&&was<0&&!k.gas)r.v=Math.min(0,r.v)
 const axis=r.heading+r.drift
 const sx=Math.sin(axis),cz=Math.cos(axis)
 const dx=r.v*sx+r.lat*cz,dz=-r.v*cz+r.lat*sx
 r.px+=dx*dt;r.pz+=dz*dt;r.rotation+=dt*r.v/.354
 const p=project(r.px,r.pz,r.s)
 let x=p.offset
 const side=Math.sign(x),yaw=wrapAngle(r.heading-p.h)
 const edge=(side>0?p.right:p.left)-(.948*Math.abs(Math.cos(yaw))+2.43*Math.abs(Math.sin(yaw)))
 if(Math.abs(x)>edge){
  x=side*edge
  r.px=p.x+p.c*x;r.pz=p.z+p.s*x
  const normal=side*(dx*p.c+dz*p.s)
  if(normal>0){
   const glance=clamp(normal/Math.max(3,speed))
   const impulse=Math.min(1,normal/24)
   if(!r.lock&&normal>1.65){
    r.shake=Math.max(r.shake,.085+.68*impulse)
    r.hit={force:clamp(.12+impulse),side};r.lock=.28
    r.spin=-side*sign*(.64+impulse*2.97)
    r.v*=.9-glance*.88
   }else r.v*=Math.exp(-dt*(.81+5*glance))
   r.lat=-side*Math.min(5,normal*.47)*Math.cos(yaw)
  }
 }
 if(r.off>.42&&Math.abs(x)>8.55&&speed>18&&r.warning<=0){
  r.penalty+=2;r.warning=3
 }
 const progress=p.u-r.s
 r.s=p.u;r.x=x;r.pt=p;r.yaw=yaw
 if(Math.abs(x)<5.3&&Math.abs(yaw)<.57&&r.v>4&&r.reset<=0&&r.s>r.lastClean)r.lastClean=r.s
 if(r.index>=0)r.high=Math.max(r.high,r.s)
 r.meters+=Math.min(Math.abs(progress),speed*dt*1.12)
 r.stuck=(speed<1.5||Math.abs(yaw)>2.29||r.off>2)?r.stuck+dt:0
 if(r.bot&&r.stuck>1.8)recover(r)
 if(r.s>=r.lap*length&&progress>0&&r.meters>=length*.91){
  r.lap++;r.meters=0
 }
}
// Oriented separating axes keep contact consistent through a
// hairpin even when the cars point in different directions.
export function contact(a,b,localA=true,localB=true){
 if(a.reset>0||b.reset>0||a.left||b.left||a.finish||b.finish)return
 const ax=a.px-b.px,az=a.pz-b.pz
 if(ax*ax+az*az>30.25)return
 const ca=Math.cos(a.heading),sa=Math.sin(a.heading),cb=Math.cos(b.heading),sb=Math.sin(b.heading)
 let depth=10,nx,nz
 for(const [x,z] of [[ca,sa],[cb,sb],[sa,-ca],[sb,-cb]]){
  const rad=(s,c)=>.934*Math.abs(c*x+s*z)+2.49*Math.abs(s*x-c*z)
  const dot=ax*x+az*z
  const overlap=rad(sa,ca)+rad(sb,cb)-Math.abs(dot)
  if(overlap<=0)return
  if(overlap<depth){depth=overlap;nx=x*(dot<0?-1:1);nz=z*(dot<0?-1:1)}
 }
 const vx=sa*a.v+ca*a.lat-(sb*b.v+cb*b.lat)
 const vz=-ca*a.v+sa*a.lat-(-cb*b.v+sb*b.lat)
 const closing=clamp(-vx*nx-vz*nz,0,48)
 const shove=(r,s,c,dir)=>{
  const transverse=(c*nx+s*nz)*dir,head=(s*nx-c*nz)*dir
  r.px+=nx*dir*depth*.504;r.pz+=nz*dir*depth*.504
  r.v=clamp(r.v+head*closing*.56,-4,r.car.speed)
  r.lat=clamp(r.lat+transverse*closing*.62,-10,10)
  if(closing>2.4&&r.lock<=0){
   r.spin=clamp(r.spin+(transverse*dir*(ax*s-az*c)-head*dir*(ax*c+az*s))*closing*.051,-2.85,2.85)
   r.hit={force:clamp(closing*.047),side:-Math.sign(transverse)}
   r.shake=Math.max(r.shake,clamp(closing*.023,0,.69));r.lock=.28
  }
 }
 if(localA)shove(a,sa,ca,1)
 if(localB)shove(b,sb,cb,-1)
}

// Keep classification at the timing line. The camera and wheels follow a
// separate lift-off trajectory, without parking another car across the line.
export function coast(r,elapsed,total){
 if(!r.finish)return r
 const dt=Math.max(0,elapsed-(r.cross??r.finish-r.penalty))
 const speed=Math.max(0,r.v)
 const distance=speed*(1-Math.exp(-dt*.216))/.216
 const v=speed*Math.exp(-dt*.216),x=r.x*Math.exp(-.19*dt)
 const pt=sample(total+distance),[px,,pz]=at(pt,x)
 return {...r,pt,px,pz,x,v,left:r.left||dt>4.6,heading:pt.h+r.yaw*Math.exp(-dt*6),rate:0,
  rpm:Math.max(3520,r.rpm*Math.exp(-dt*.216)),rotation:r.rotation+distance/.354,
  lap:Math.round(total/length),load:0,steer:r.steer*Math.exp(-dt*5)}
}
