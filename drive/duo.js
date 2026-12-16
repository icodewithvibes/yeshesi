import {apply,solve,chassis} from './contact.js'
import {clamp,approach,lane} from './sim.js'
const clock=()=>performance.now(),prefix='yh-pacific-v3-',alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const roomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>alphabet[n%32]).join('')
const valid=(a,max)=>Array.isArray(a)&&a.length===max.length&&a.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=max[i])
const clean=a=>a.every(Number.isFinite)
const validImpulse=q=>Array.isArray(q)&&q.length===8&&clean(q)&&q.every((v,i)=>Math.abs(v)<=[3,4,120,120,180,1,1,1][i])&&q[7]>=0
const round=x=>Math.round(x*100)/100
export class Duo{
 constructor(d,handlers){
  this.d=d;this.cfg=d.cfg;this.ui=handlers;this.ping=0
 }
 open(code,host){
  this.close()
  this.code=code;this.host=host;this.seq=0;this.rx=-1;this.ping=0;this.waiting=clock()
  const p=this.peer=new Peer(host?prefix+code:undefined,{debug:0})
  const fail=msg=>{if(this.peer===p)this.fail(msg)}
  p.on('error',e=>fail(e.type==='peer-unavailable'?'Room not found. Check the code.':e.type==='unavailable-id'?'Code in use. Create a new room.':'Connection unavailable. Try another network or reconnect.'))
  p.on('open',()=>{
   if(p!==this.peer)return
   if(host){this.ui.status('Waiting for your second driver…');this.waiting=0}
   else this.bind(p.connect(prefix+code,{serialization:'json',reliable:false}))
  })
  p.on('connection',c=>{
   if(!host||this.channel||p!==this.peer){c.on('open',()=>{c.send({busy:1});setTimeout(()=>c.close(),200)});return}
   this.bind(c)
  })
  p.on('disconnected',()=>{if(p===this.peer&&!this.active&&!p.destroyed)fail('Room expired. Please reconnect.')})
  this.timer=setInterval(()=>{
   const t=clock()
   if(this.waiting&&t-this.waiting>14500)return fail('Room connection timed out. Check the code and network.')
   if(!this.channel?.open)return
   if(this.last&&t-this.last>6200)return fail('Driver disconnected. You can continue solo.')
   if(!this.probe||t-this.probe>750){this.probe=t;this.send({ping:t})}
  },240)
 }
 bind(c){
  this.channel=c;this.waiting=clock()
  c.on('open',()=>{
   if(this.channel!==c)return
   const a=this.cfg
   this.last=clock()
   this.send({profile:this.ui.profile?.(),hello:[a.car,a.bodyColor],setup:this.host?[a.start,a.wet,a.light,a.flow,a.density]:null})
  })
  c.on('data',m=>{if(c===this.channel&&m&&typeof m==='object')this.receive(m)})
  c.on('close',()=>{if(c===this.channel)this.fail('Driver left. You can continue solo.')})
  c.on('error',()=>{if(c===this.channel)this.fail('Connection lost. You can continue solo.')})
 }
 send(m){if(this.channel?.open)this.channel.send(m)}
 receive(m){
  this.last=clock()
  const d=this.d
  if(m.busy)return this.fail('This room already has two drivers.')
  if(Number.isFinite(m.ping))return this.send({pong:m.ping})
  if(Number.isFinite(m.pong)&&m.pong===this.probe){let ms=clamp(clock()-m.pong,0,2000);this.ping=this.ping?this.ping*.56+.44*ms:ms;return}
  if(!this.active){
   if(!valid(m.hello,[9,0xffffff])||(!this.host&&!valid(m.setup,[5,4,2,2,3])))return
   this.saved=Object.fromEntries(['mode','start','wet','light','flow','density'].map(k=>[k,this.cfg[k]]))
   if(!this.host)[this.cfg.start,this.cfg.wet,this.cfg.light,this.cfg.flow,this.cfg.density]=m.setup
   this.cfg.mode=0
   this.ping=0;this.probe=0;this.identity=m.hello
   this.profile=Array.isArray(m.profile)&&typeof m.profile[0]==='string'&&/^[a-z0-9]{8}$/.test(m.profile[0])&&Number.isInteger(m.profile[1])&&m.profile[1]>=0&&m.profile[1]<7?m.profile:null
   this.waiting=0;this.active=true;this.epoch=1
   this.ui.start();this.reset()
   return
  }
  if(this.host&&m.restart&&m.epoch===this.epoch){this.restart();return}
  if(!this.host&&Number.isSafeInteger(m.reset)&&m.reset>this.epoch){
   // Keep a pause pressed during the restart round trip, including the open Garage action.
   const paused=this.pendingPause
   this.epoch=m.reset;this.restarting=this.pendingPause=false
   this.ui.start();this.reset()
   if(paused){this.ui.hold(true);this.hold(true)}
   return
  }
  if(m.epoch!==this.epoch)return
  if(!this.host&&validImpulse(m.impact)&&Number.isSafeInteger(m.id)&&m.id>this.lastHit){
   this.lastHit=m.id
   d.impulse(m.impact)
   return
  }
  if(this.host&&validImpulse(m.tap)&&Number.isInteger(m.car)){
   const t=d.traffic[m.car]
   if(t&&t.generation===m.gen&&Math.abs(t.s-d.remote.s)<19&&Math.abs(t.x-d.remote.x)<5&&m.id>this.lastTap&&Number.isSafeInteger(m.id)){
    this.lastTap=m.id
    apply(t,m.tap);t.drift+=m.tap[0];t.hit=.47
   }
   return
  }
  if(m.beam&&this.host){d.beams(d.remote);return}
  if(typeof m.hold==='boolean'){this.ui.hold(m.hold);return}
  if(!Number.isSafeInteger(m.n)||m.n<=this.rx||!Array.isArray(m.p)||m.p.length!==9||!clean(m.p))return
  this.rx=m.n
  const [s,x,v,lat,y,r,b,points,kick]=m.p
  if(Math.abs(s-d.s)>5000||Math.abs(x)>8||v<0||v>96||Math.abs(lat)>22||Math.abs(y)>2||Math.abs(r)>1||Math.abs(kick)>2)return
  if(!Number.isSafeInteger(points)||points<0||points>999999999)return
  if(this.profile&&points>0&&points!==(this.packet?.points||0)){
   if(Number.isInteger(m.tier)&&m.tier>=0&&m.tier<7)this.profile[1]=m.tier
   this.ui.rival?.(this.profile[0],this.profile[1],this.identity[0],points)
  }
  const lag=clamp(this.ping*.0005,0,.115)
  this.packet={s,x,v,lat,y,r,b,points,kick,lag,time:clock()}
  if(Number.isInteger(m.damage)&&m.damage>=0&&m.damage<=4294967295)d.remote.damage=m.damage
  if(this.host||!Array.isArray(m.t)||m.t.length!==d.traffic.length*10||!clean(m.t))return
  const t=m.t
  for(let i=0;i<d.traffic.length;i++){
   const j=i*10,car=d.traffic[i],model=t[j+3],color=t[j+4]
   if(!valid([model,color],[9,8])||Math.abs(t[j])>2000||Math.abs(t[j+1])>8||t[j+2]<0||t[j+2]>105)continue
   const speed=t[j+2],pos=s+t[j]+speed*lag
   const snap=car.generation!==t[j+9]||Math.abs(car.s-pos)>4||model!==car.model||color!==car.color
   if(snap){
    Object.assign(car,chassis(model),{s:pos,x:t[j+1],color,passed:pos<d.s,whoosh:false,min:9,hit:0,drift:0,generation:t[j+9]})
   }
   car.damage=t[j+8]>>>0
   car.v=speed;car.error=pos-car.s;car.targetX=t[j+1];car.rot=clamp(t[j+5],-1,1);car.brake=+!!t[j+6];car.turn=Math.sign(t[j+7])
  }
 }
 reset(){
  const d=this.d
  d.follower=!this.host
  if(d.follower)d.x=lane(2)
  this.lastHit=this.hitSeq=this.tapSeq=this.lastTap=this.lock=this.nextHit=0
  d.remote={...chassis(this.identity[0]),color:this.identity[1],x:lane(this.host?2:1),s:d.s,v:29,yaw:0,roll:0,brake:0,points:0}
  this.packet=null;this.posted=this.trafficAt=-1000
 }
 trafficHit(car,gen,tap){
  this.send({epoch:this.epoch,car,gen,tap,id:++this.tapSeq})
 }
 hold(value){
  if(this.restarting)this.pendingPause=value
  else this.send({hold:value,epoch:this.epoch})
 }
 restart(){
  if(!this.host){
   if(!this.restarting){this.restarting=true;this.pendingPause=false;this.send({restart:true,epoch:this.epoch})}
   return
  }
  this.send({reset:++this.epoch});this.ui.start();this.reset()
 }
 tick(dt){
  const d=this.d,o=d.remote,p=this.packet,now=clock()
  if(!this.active||!o)return
  if(p){
   const age=clamp((now-p.time)*.001+p.lag,0,.21)
   const target=p.s+p.v*age,side=clamp(p.x+p.lat*age,-7.25,7.25)
   const delta=target-o.s
   o.s=Math.abs(delta)>5?target:approach(o.s+(age<.21?p.v*dt:0),target,31,dt)
   o.x=approach(o.x,side,34,dt);o.v=p.v;o.lat=p.lat;o.yaw=approach(o.yaw,p.y+p.kick,25,dt)
   // Only one peer computes the two complementary impulses. Allow time for
   // the corrected position to travel back before evaluating a second hit.
   if(this.host&&age<.21&&now>=this.lock){
    const hit=solve(d,o,now>=(this.nextHit||0))
    if(hit){
     d.impulse(hit.a)
     this.send({impact:hit.b,id:++this.hitSeq,epoch:this.epoch})
     this.lock=now+clamp(this.ping+50,85,320)
     if(hit.speed>.32)this.nextHit=now+460
    }
   }
   o.roll=p.r;o.brake=p.b;o.points=p.points
   if(!this.host&&(d.s<o.s-90||d.s>o.s+245)){
    d.s=o.s;d.x=lane(o.x>0?1:2);d.v=o.v;d.lat=0;d.clear()
    for(const t of d.traffic){t.passed=t.s<=d.s;t.min=9}
    this.ui.status('REGROUPED')
   }
  }
  if(now-this.posted<23||this.channel?.dataChannel?.bufferedAmount>16384)return
  this.posted=now
  const m={tier:this.ui.profile?.()[1],damage:d.damage,n:this.seq++,epoch:this.epoch,p:[round(d.s),round(d.x),round(d.v),round(d.lat),round(d.yaw),round(d.roll),round(d.brake),d.points,round(d.spin)]}
  if(this.host&&now-this.trafficAt>=72){
   this.trafficAt=now;m.t=[]
   for(const t of d.traffic)m.t.push(round(t.s-d.s),round(t.x),round(t.v),t.model,t.color,round(t.rot+t.spin),t.brake,t.turn,t.damage,t.generation)
  }
  this.send(m)
 }
 fail(msg){this.close();this.ui.lost(msg)}
 close(){
  clearInterval(this.timer)
  const p=this.peer
  this.peer=this.channel=this.packet=null
  this.d.remote=null;this.d.follower=false
  if(this.saved){
   // Keep the current road intact until the driver goes back to the garage.
   this.ui.restore(this.saved);this.saved=null
  }
  this.restarting=this.pendingPause=false
  this.active=false;this.waiting=0;this.probe=this.last=0
  p?.destroy()
 }
}
