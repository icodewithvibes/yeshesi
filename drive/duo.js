import {Relay} from './relay.js'
import {apply,solve,chassis} from './contact.js'
import {clamp,approach,lane} from './sim.js'
const clock=()=>performance.now(),prefix='yh-pacific-v4-'
export const roomCode=()=>String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000)
export const parseRoom=s=>String(s).split('#room=').at(-1).trim().replace(/[ -]/g,'')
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
  this.code=code;this.host=host;this.seq=0;this.rx=-1;this.ping=0
  this.attempts=0;this.tries=0;this.expiry=clock()+32000
  this.relayAt=clock()+(host?1250:4200)
  try{this.dial()}catch{this.relayAt=clock();this.ui.status('Trying room relay…')}
  this.timer=setInterval(()=>this.watch(),350)
 }
 fallback(){
  this.relayAt=0
  const relay=this.relay=new Relay(this.code,this.host,()=>{
   if(this.relay!==relay)return
   this.relayReady=true
   if(!this.ready){
    this.ready=true;this.ui.code?.(this.code);this.ui.status('Waiting for your second driver…')
   }
  },c=>{
   if(this.relay!==relay||this.active||this.channel?.open&&this.host){
    if(this.host)c.send({busy:1})
    setTimeout(()=>c.close(true),450);return
   }
   const old=this.channel
   this.channel=null;old?.close()
   this.nextJoin=this.nextDial=0
   this.ui.status('Connecting through the room relay…')
   this.bind(c)
  })
 }
 dial(){
  this.nextDial=0
  const old=this.peer
  this.peer=null;old?.destroy()
  const p=this.peer=new Peer(this.host?prefix+this.code:undefined,{debug:0})
  this.openedAt=clock()
  p.on('error',e=>{
   if(p!==this.peer||this.active||this.channel?.relay)return
   if(e.type==='unavailable-id'&&!this.ready){
    if(++this.tries<4){this.relay?.close();this.relay=null;this.relayAt=clock()+1600;this.code=roomCode();this.ui.code?.(this.code);return this.retryPeer()}
    return this.fail('Could not reserve a room. Try again.')
   }
   if(e.type==='peer-unavailable'&&!this.host)return this.drop('Room still unavailable. Checking the code…')
   if(e.type==='webrtc'&&this.host)return
   if(!this.channel?.open)this.retryPeer()
  })
  p.on('open',()=>{
   if(p!==this.peer)return
   this.ready=true
   if(this.active)return
   if(this.host){this.ui.code?.(this.code);this.ui.status('Waiting for your second driver…')}
   else this.join()
  })
  p.on('connection',c=>{
   if(!this.host||p!==this.peer){c.close();return}
   // Reserve the seat only once a transport opens. A failed ICE negotiation
   // must not keep a later connection out of an otherwise empty room.
   const timeout=setTimeout(()=>c.close(),13500)
   c.on('error',()=>clearTimeout(timeout))
   c.on('open',()=>{
    clearTimeout(timeout)
    if(p!==this.peer){c.close();return}
    if(this.channel?.open){
     c.send({busy:1});setTimeout(()=>c.close(),450);return
    }
    this.bind(c)
   })
  })
  p.on('disconnected',()=>{
   if(p!==this.peer||p.destroyed)return
   if(!this.active&&!this.relayReady)this.ui.status('Restoring room connection…')
   this.reconnectAt=clock()+1100
  })
 }
 retryPeer(){
  if(this.active||this.channel?.relay)return
  const p=this.peer,c=this.channel
  this.peer=this.channel=null;c?.close();p?.destroy()
  this.nextDial=clock()+1250;this.reconnectAt=0
  if(!this.relayReady)this.ui.status('Reconnecting to the room service…')
 }
 join(){
  if(this.channel||!this.peer?.open)return
  this.nextJoin=0;this.attempts++
  this.ui.status(this.attempts===1?'Connecting to host…':'Retrying room '+this.code+'…')
  const c=this.peer.connect(prefix+this.code,{serialization:'json',reliable:false})
  if(c)this.bind(c)
  else this.retryPeer()
 }
 watch(){
  const t=clock()
  if(!this.active&&(!this.host||!this.ready)&&t>this.expiry)return this.fail('Could not reach the room. Confirm the host is online and both games are up to date.')
  if(this.relayAt&&t>=this.relayAt&&(this.host||!this.active))this.fallback()
  if(this.relay?.closed&&!this.active&&!this.relayAt)this.relayAt=t+10000
  if(this.nextDial&&!this.channel?.relay&&t>=this.nextDial){
   try{this.dial()}catch{this.nextDial=0}
   return
  }
  const p=this.peer
  if(!p&&!this.channel?.relay)return
  if(p&&!p.open&&!this.active&&!this.channel?.relay&&t-this.openedAt>10500)return this.retryPeer()
  if(p?.disconnected&&t>=this.reconnectAt){
   this.reconnectAt=t+3200
   try{p.reconnect()}catch{if(!this.active)this.retryPeer()}
  }
  if(!this.host&&this.nextJoin&&t>=this.nextJoin)return this.join()
  if(!this.channel)return
  if(!this.active&&t-this.waiting>11500)return this.drop('No response yet. Trying again…')
  if(!this.channel.open)return
  if(!this.active&&t-this.helloAt>850)this.hello()
  if(this.active&&t-this.last>9500)return this.drop('Driver disconnected.')
  if(!this.probe||t-this.probe>750){this.probe=t;this.send({ping:t})}
 }
 drop(message){
  const c=this.channel,wasLive=this.active
  this.channel=this.packet=null
  this.d.remote=null;this.d.follower=false
  this.restarting=this.pendingPause=this.active=false
  this.rx=-1;this.waiting=this.last=this.probe=0
  c?.close()
  if(this.host){
   this.ui.status(wasLive?'Room '+this.code+' open · Friend can rejoin':'Waiting for your second driver…')
   if(this.peer?.destroyed)this.retryPeer()
  }else if(wasLive)this.fail('Driver left. Continue solo or rejoin from Online.')
  else{
   this.ui.status(message)
   if(c?.relay){this.relay?.close();this.relay=null;this.relayAt=clock()+1100}
   this.nextJoin=clock()+Math.min(3500,750*this.attempts)
  }
 }
 hello(ack=false){
  const a=this.cfg
  this.helloAt=clock()
  this.send({ack,profile:this.ui.profile?.(),hello:[a.car,a.bodyColor],setup:this.host?[a.start,a.wet,a.light,a.flow,a.density]:null,position:this.host&&this.saved?[round(this.d.s),round(this.d.x),round(this.d.v)]:null})
 }
 bind(c){
  this.channel=c;this.waiting=clock()
  const start=()=>{
   if(this.channel!==c)return
   this.last=clock();this.hello()
  }
  c.on('data',m=>{if(c===this.channel&&m&&typeof m==='object')this.receive(m)})
  c.on('close',()=>{if(c===this.channel)this.drop('Driver left.')})
  c.on('error',()=>{if(c===this.channel)this.drop('Connection interrupted. Retrying…')})
  if(c.open)start()
  else c.on('open',start)
 }
 send(m){if(this.channel?.open)this.channel.send(m)}
 receive(m){
  this.last=clock()
  const d=this.d
  if(m.left){this.drop('Driver left.');return}
  if(m.busy)return this.fail('This room already has two drivers.')
  if(Number.isFinite(m.ping))return this.send({pong:m.ping})
  if(Number.isFinite(m.pong)&&m.pong===this.probe){let ms=clamp(clock()-m.pong,0,2000);this.ping=this.ping?this.ping*.56+.44*ms:ms;return}
  if(this.active&&m.hello){
   if(!m.ack)this.hello(true)
   return
  }
  if(!this.active){
   if(!valid(m.hello,[15,0xffffff])||(!this.host&&!valid(m.setup,[5,4,2,2,3])))return
   const returning=this.host&&!!this.saved
   this.saved??=Object.fromEntries(['mode','start','wet','light','flow','density'].map(k=>[k,this.cfg[k]]))
   if(!this.host)[this.cfg.start,this.cfg.wet,this.cfg.light,this.cfg.flow,this.cfg.density]=m.setup
   this.cfg.mode=0
   this.ping=0;this.probe=0;this.identity=m.hello
   this.profile=Array.isArray(m.profile)&&typeof m.profile[0]==='string'&&/^[a-z0-9]{8}$/.test(m.profile[0])&&Number.isInteger(m.profile[1])&&m.profile[1]>=0&&m.profile[1]<7?m.profile:null
   this.waiting=0;this.active=true;this.epoch=1
   if(!returning)this.ui.start()
   this.reset()
   if(returning){
    this.ui.status('Driver rejoined')
    if(this.ui.paused?.())this.hold(true)
   }else if(!this.host&&Array.isArray(m.position)&&m.position.length===3&&clean(m.position)&&Math.abs(m.position[0])<1e8){
    d.s=m.position[0];d.start=d.s;d.x=lane(m.position[1]>0?1:2);d.v=clamp(m.position[2],0,90)
    d.remote.s=d.s
   }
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
  if(Math.abs(s-d.s)>5000||Math.abs(x)>8||v<0||v>119||Math.abs(lat)>22||Math.abs(y)>2||Math.abs(r)>1||Math.abs(kick)>2)return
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
   if(!valid([model,color],[15,8])||Math.abs(t[j])>2000||Math.abs(t[j+1])>8||t[j+2]<0||t[j+2]>105)continue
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
  if(now-this.posted<(this.channel?.relay?82:23)||this.channel?.dataChannel?.bufferedAmount>16384)return
  this.posted=now
  const m={tier:this.ui.profile?.()[1],damage:d.damage,n:this.seq++,epoch:this.epoch,p:[round(d.s),round(d.x),round(d.v),round(d.lat),round(d.yaw),round(d.roll),round(d.brake),d.points,round(d.spin)]}
  if(this.host&&now-this.trafficAt>=(this.channel?.relay?218:72)){
   this.trafficAt=now;m.t=[]
   for(const t of d.traffic)m.t.push(round(t.s-d.s),round(t.x),round(t.v),t.model,t.color,round(t.rot+t.spin),t.brake,t.turn,t.damage,t.generation)
  }
  this.send(m)
 }
 fail(msg){this.close();this.ui.lost(msg)}
 close(){
  clearInterval(this.timer)
  this.nextJoin=this.reconnectAt=this.nextDial=0;this.ready=false
  const p=this.peer
  const closing=this.channel
  this.peer=this.channel=this.packet=null
  if(closing?.relay)closing.close()
  this.relay?.close();this.relay=null;this.relayReady=false;this.relayAt=0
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
