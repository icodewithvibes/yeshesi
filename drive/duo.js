import {Relay} from './relay.js'
import {apply,betweenFrames,saveHull,unseat,holdContact} from './contact.js'
import {clamp,lane} from './sim.js'
import {card,validCard,sendCard,receiveCard,actor,pose,validPose,packTraffic,unpackTraffic,seats} from './replication.js'
import {advertise} from './match.js'

const clock=()=>performance.now(),roomId=code=>'yh-pacific-v7-'+(globalThis.bench?'test-':'')+code
export const roomCode=()=>String(10000+crypto.getRandomValues(new Uint32Array(1))[0]%90000)
export const parseRoom=s=>String(s).split('#room=').at(-1).trim().replace(/[ -]/g,'')
const valid=(a,max)=>Array.isArray(a)&&a.length===max.length&&a.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=max[i])
const validImpulse=q=>Array.isArray(q)&&q.length===8&&q.every((v,i)=>Number.isFinite(v)&&Math.abs(v)<=[4,5,150,150,200,1,1,1][i])&&q[7]>=0
const free=c=>c.open&&!(c.dataChannel?.bufferedAmount>12288)
const keys=['mode','start','wet','light','flow','density']
// A freshly joined guest can spend several frames compiling its first set
// of materials. Use the shortest observed travel time in each direction to
// align the two performance clocks, independent of that first delayed frame.
// The two clock origins cancel on addition. No wall-clock time is shared.
function align(link,m,slot,now){
 if(!Number.isFinite(m.sent)||m.sent<0||m.sent>1e12||m.p&&(!Number.isFinite(m.stamp)||Math.abs(m.sent-m.stamp)>960))return
 const one=now-m.sent
 if(!link.windowAt||now-link.windowAt>=5500){
  link.old=now-link.windowAt<11000?link.recent:Infinity
  link.windowAt=now;link.recent=one
 }
 link.recent=Math.min(link.recent,one)
 link.floor=Math.round(Math.min(link.recent,link.old)*10)/10
 const reverse=Array.isArray(m.transit)?m.transit[slot]:m.transit
 if(Number.isFinite(reverse)&&link.floor+reverse>=-1&&link.floor+reverse<900){
  link.reverse=reverse;link.syncedAt=now
 }
 if(Number.isFinite(link.reverse)&&now-link.syncedAt<3400&&link.floor+link.reverse>=-1){
  const delta=(link.floor-link.reverse)*.5
  link.aligned=link.aligned==null?delta:Math.abs(delta-link.aligned)>12?delta:link.aligned+.26*(delta-link.aligned)
  return link.aligned
 }
}
// A driver connects only to the host. One authoritative traffic set, roster
// and collision decision per pair, even with both direct and relayed guests.
export class Duo{
 constructor(d,handlers){
  this.d=d;this.cfg=d.cfg;this.ui=handlers;this.ping=0
  this.links=new Map();this.cars=new Map();d.remotes=[];this.locks=new Map()
 }
 get channel(){return this.links.keys().next().value}
 get count(){return this.cars.size+1}
 open(code,host){
  this.close()
  this.code=code;this.host=host;this.slot=host?0:-1
  this.rx=-1;this.epoch=1;this.ping=0;this.seq=0;this.rosterId=0
  this.attempts=0;this.tries=0;this.expiry=clock()+32000
  this.relayAt=clock()+(host?1300:3600)
  try{this.dial()}catch{this.relayAt=clock();this.ui.status('Trying room relay…')}
  this.timer=setInterval(()=>this.watch(),320)
 }
 // Upgrade a live solo run into a host without restarting its physics or score.
 receiveSolo(){
  if(this.host&&this.ready)return Promise.resolve(this.code)
  if(!this.rolling){
   this.open(roomCode(),true)
   this.rolling=true
  }
  if(this.ready)return Promise.resolve(this.code)
  return new Promise(resolve=>{
   const finish=code=>{clearTimeout(timer);this.onReady=null;resolve(code)}
   const timer=setTimeout(()=>finish(null),8500)
   this.onReady=finish
  })
 }
 available(){
  this.ready=true
  if(!this.host||this.active)return
  this.onReady?.(this.code)
  if(this.rolling)return
  this.ui.code?.(this.code)
  this.ui.status('Waiting for friends · 1 of '+seats+' drivers')
 }
 fallback(){
  this.relayAt=0
  const relay=this.relay=new Relay(this.code,this.host,()=>{
   if(this.relay!==relay)return
   this.relayReady=true;this.available()
  },c=>{
   if(this.relay!==relay||(!this.host&&this.active)){c.close();return}
   if(!this.host){
    this.discard()
    this.nextJoin=this.nextDial=0
    this.ui.status('Connecting through the room relay…')
   }
   this.bind(c)
  })
 }
 dial(){
  this.nextDial=0
  const old=this.peer
  this.peer=null;old?.destroy()
  const p=this.peer=new Peer(this.host?roomId(this.code):undefined,{debug:0})
  this.openedAt=clock()
  p.on('error',e=>{
   if(p!==this.peer||this.active||!this.host&&this.channel?.relay)return
   if(e.type==='unavailable-id'&&!this.ready){
    if(++this.tries<4){
     this.relay?.close();this.relay=null;this.relayAt=clock()+1600
     this.code=roomCode();this.ui.code?.(this.code);return this.retryPeer()
    }
    return this.fail('Could not reserve a room. Try again.')
   }
   if(e.type==='peer-unavailable'&&!this.host){
    if(this.channel)this.drop(this.channel,'Checking the code…')
    else this.nextJoin=clock()+1250
    return
   }
   if(this.host&&e.type==='webrtc')return
   if(!this.channel?.open)this.retryPeer()
  })
  p.on('open',()=>{
   if(p!==this.peer)return
   if(this.host)this.available()
   else if(!this.active)this.join()
  })
  p.on('connection',c=>{
   if(!this.host||p!==this.peer){c.close();return}
   const timeout=setTimeout(()=>c.close(),12000)
   c.on('error',()=>clearTimeout(timeout))
   c.on('open',()=>{
    clearTimeout(timeout)
    if(p!==this.peer){c.close();return}
    this.bind(c)
   })
  })
  p.on('disconnected',()=>{
   if(p!==this.peer||p.destroyed)return
   if(!this.active&&!this.relayReady)this.ui.status('Restoring room connection…')
   this.reconnectAt=clock()+1100
  })
 }
 discard(){
  const old=this.channel
  if(old){this.links.delete(old);old.close()}
 }
 retryPeer(){
  if(this.active||!this.host&&this.channel?.relay)return
  const p=this.peer;this.peer=null
  if(!this.host)this.discard()
  p?.destroy();this.nextDial=clock()+1250;this.reconnectAt=0
  if(!this.relayReady)this.ui.status('Reconnecting to the room service…')
 }
 join(){
  if(this.channel||!this.peer?.open)return
  this.nextJoin=0;this.attempts++
  this.ui.status(this.attempts===1?'Connecting to host…':'Retrying room…')
  const c=this.peer.connect(roomId(this.code),{serialization:'json',reliable:false})
  if(c)this.bind(c)
  else this.retryPeer()
 }
 bind(c){
  if(this.links.has(c))return
  if(this.host&&this.links.size>seats+2){c.close();return}
  const link={c,last:clock(),ping:0,probe:0,hello:0,slot:-1,lastTap:0}
  this.links.set(c,link)
  c.on('data',m=>{
   if(this.links.get(c)===link&&m&&typeof m==='object')this.receive(m,link)
  })
  c.on('close',()=>this.drop(c,'Driver left.'))
  c.on('error',()=>this.drop(c,'Connection interrupted. Retrying…'))
  const start=()=>{if(this.links.has(c)&&!this.host)this.hello(link)}
  if(c.open)start();else c.on('open',start)
 }
 watch(){
  const t=clock()
  if(!this.active&&(!this.host||!this.ready)&&t>this.expiry)return this.fail('Could not reach the room. Check the code and that both games are up to date.')
  if(this.relayAt&&t>=this.relayAt&&(this.host||!this.active))this.fallback()
  if(this.relay?.closed&&(this.host||!this.active)&&!this.relayAt)this.relayAt=t+8000
  if(this.nextDial&&t>=this.nextDial){
   try{this.dial()}catch{this.nextDial=0}
  }
  const p=this.peer
  if(p&&!p.open&&!this.active&&t-this.openedAt>10500)this.retryPeer()
  else if(p?.disconnected&&t>=this.reconnectAt){
   this.reconnectAt=t+3200
   try{p.reconnect()}catch{if(!this.active)this.retryPeer()}
  }
  if(!this.host&&this.nextJoin&&t>=this.nextJoin)this.join()
  for(const [c,link] of this.links){
   if(t-link.last>9500){this.drop(c,'Connection interrupted.');continue}
   if(!c.open)continue
   if(!this.host&&!this.active&&t-link.hello>780)this.hello(link)
   if(link.slot>=0&&(!link.probe||t-link.probe>980)){
    link.probe=t;c.send({ping:t})
   }
  }
 }
 hello(link){
  link.hello=clock()
  const {row,art}=sendCard(card(0,this.cfg,this.ui.profile()))
  link.c.send({sent:link.hello,hello:row,art,wide:1})
 }
 send(m){for(const {c,slot} of this.links.values())if(c.open&&slot>=0)c.send(m)}
 drop(c,message){
  const link=this.links.get(c)
  if(!link)return
  this.links.delete(c);c.close()
  if(this.host){
   if(link.slot<0)return
   this.cars.delete(link.slot);this.refresh()
   this.active=!!this.cars.size
   this.publish()
   this.ui.status(this.active?link.name+' left · '+this.count+'/'+seats:'Room '+this.code+' open · Friends can rejoin')
   if(this.peer?.destroyed)this.retryPeer()
  }else if(this.active)this.fail('Host left. Continue solo or rejoin from Online.')
  else{
   this.ui.status(message)
   if(c.relay){this.relay?.close();this.relay=null;this.relayAt=clock()+1200}
   this.nextJoin=clock()+Math.min(3400,780*Math.max(1,this.attempts))
  }
 }
 refresh(){
  const d=this.d
  d.remotes=Array.from(this.cars.values())
  d.remote=this.cars.get(0)||d.remotes[0]||null
  this.profile=d.remote?[d.remote.driver,d.remote.rank,d.remote.name]:null
  this.ui.roster?.()
 }
 publish(){
  this.rosterId++
  this.roster=[card(0,this.cfg,this.ui.profile())]
  for(const link of this.links.values())if(link.slot>=1)this.roster.push(link.card)
  const packed=this.roster.map(sendCard)
  this.rosterPacket={roster:packed.map(a=>a.row),rev:this.rosterId}
  if(packed.some(a=>a.art))this.rosterPacket.art=packed.map(a=>a.art||null)
  this.send({...this.rosterPacket,epoch:this.epoch})
  if(this.code.startsWith('m')){
   if(this.board)this.board.refresh()
   else this.board=advertise(this.code,()=>this.count)
  }
 }
 syncRoster(rows,rev,art){
  if(!Number.isSafeInteger(rev)||rev<=this.rosterId||!Array.isArray(rows)||rows.length<2||rows.length>seats||
    !rows.every(validCard)||!rows.some(a=>a[0]===this.slot)||rows[0][0]!==0||
    new Set(rows.map(a=>a[0])).size!==rows.length)return
  if(Array.isArray(art)&&art.length===rows.length)rows=rows.map((r,i)=>receiveCard(r,art[i]))
  this.rosterId=rev;this.roster=rows
  const cars=new Map()
  for(const a of rows)if(a[0]!==this.slot){
   let o=this.cars.get(a[0])
   if(!o||o.driver!==a[3]||o.model!==a[1]||o.name!==a[5]||a.length===15&&o.picture!==a[14])o=actor(a)
   cars.set(a[0],o)
   this.ui.name?.(o.driver,o.name,o.picture)
  }
  this.cars=cars;this.refresh()
 }
 start(keep=false){
  this.saved??=Object.fromEntries(keys.map(k=>[k,this.cfg[k]]))
  this.cfg.mode=0
  this.active=true
  if(keep){this.rolling=false;this.ui.upgrade?.()}
  else this.ui.start()
  this.d.follower=!this.host;this.d.away=false;this.d.lastHull=null
  this.locks.clear();this.rx=-1;this.posted=this.trafficAt=this.sentRelay=this.relayTraffic=this.listAt=-3000
  this.frameAt=null;this.hitSeq=this.tapSeq=this.lastHit=0
  this.d.remotes=[];this.d.remote=null
 }
 space(slot,lead=this.d){
  const d=this.d
  // Reserve a short clear corridor. Include pending arrivals which have an
  // assigned position, and leave room for a lane change or spinning chassis.
  const occupants=[...d.remotes,...d.traffic]
  if(lead===d)occupants.push(d)
  else if(!occupants.includes(lead))occupants.push(lead)
  const order=[2,0,3,1],horizon=.69
  let best=-Infinity,result
  for(let row=0;row<9;row++)for(let k=0;k<4;k++){
   const x=lane(order[(slot-1+k)%4]),s=lead.s-row*9
   let gap=Infinity
   for(const a of occupants){
    if(a.stale||a.away||a.synced===false||!Number.isFinite(a.s))continue
    const angle=(a.yaw??a.rot??0)+(a.spin||0)
    const breadth=1.38+Math.abs(Math.cos(angle))*a.width+Math.abs(Math.sin(angle))*a.half
    const lateral=a.side??((a.lat||0)+Math.sin(a.rot||0)*a.v)
    const dx=a.x-x,dxEnd=dx+lateral*horizon
    if(Math.min(dx,dxEnd)>breadth||Math.max(dx,dxEnd)<-breadth)continue
    const ds=a.s-s,dv=a.v-lead.v
    gap=Math.min(gap,Math.abs(ds)-Math.max(0,-dv*Math.sign(ds))*horizon)
   }
   if(gap>8)return [s,x,lead.v]
   if(gap>best){result=[s,x,lead.v];best=gap}
  }
  return result
 }
 admit(link,a){
  if(!validCard(a))return
  const c=link.c
  if(link.slot<0){
   if(this.count>=seats||a[3]===this.ui.profile()[0]||this.d.remotes.some(o=>o.driver===a[3])){
    c.send({busy:this.count>=seats?'full':'duplicate'})
    setTimeout(()=>this.drop(c),360);return
   }
   let slot=1
   while(this.cars.has(slot))slot++
   const returning=!!this.saved
   if(!returning)this.start(!!this.rolling)
   this.active=true
   const row=link.card=[slot,...a.slice(1)]
   link.slot=slot;link.name=a[5]
   const o=actor(row)
   this.ui.name?.(o.driver,o.name,o.picture)
   o.channel=c;link.spawn=this.space(slot);[o.s,o.x,o.v]=link.spawn
   this.cars.set(slot,o);this.refresh();this.publish()
   this.trafficAt=this.relayTraffic=-2000
   this.ui.status(o.name+' joined · '+this.count+'/'+seats)
  }
  c.send({welcome:link.slot,epoch:this.epoch,sent:clock(),transit:link.floor,setup:keys.slice(1).map(k=>this.cfg[k]),
   ...this.rosterPacket,spawn:link.spawn,hold:!!this.ui.paused?.()})
 }
 welcome(m,link){
  if(!Number.isInteger(m.welcome)||m.welcome<1||m.welcome>=seats||!Number.isSafeInteger(m.epoch)||m.epoch<1||
   !valid(m.setup,[5,4,2,2,3])||!Array.isArray(m.spawn)||m.spawn.length!==3||!m.spawn.every(Number.isFinite)||
   Math.abs(m.spawn[0])>1e8||Math.abs(m.spawn[1])>7.5||m.spawn[2]<0||m.spawn[2]>170)return
  this.slot=m.welcome
  this.syncRoster(m.roster,m.rev,m.art)
  if(!this.cars.has(0))return
  this.saved=Object.fromEntries(keys.map(k=>[k,this.cfg[k]]))
  ;[this.cfg.start,this.cfg.wet,this.cfg.light,this.cfg.flow,this.cfg.density]=m.setup
  this.epoch=m.epoch;link.slot=0
  this.start();this.refresh()
  const d=this.d
  ;[d.s,d.x,d.v]=m.spawn;d.start=d.s
  for(const t of d.traffic)t.synced=false
  if(m.hold)this.ui.hold(true)
 }
 receive(m,link){
  const now=clock(),{c,slot}=link,d=this.d
  link.last=now
  if(m.left)return this.drop(c,'Driver left.')
  if(m.busy&&!this.host&&!this.active)return this.fail(m.busy==='full'?'Room full · seven drivers.':'This driver is already in the room.')
  if(Number.isFinite(m.ping)){c.send({pong:m.ping,clock:now});return}
  if(Number.isFinite(m.pong)&&m.pong===link.probe){
   const ms=clamp(now-m.pong,0,2000)
   if(Number.isFinite(m.clock)&&m.clock>=0&&m.clock<1e12&&(!link.best||ms<link.best+12)){
    const offset=now-ms*.5-m.clock
    link.offset=link.offset==null?offset:link.offset+.25*(offset-link.offset)
    link.best=Math.min(link.best||Infinity,ms)+1
   }
   link.ping=link.ping?link.ping*.72+.28*ms:ms
   this.ping=link.ping;return
  }
  if(this.host&&m.hello){
   align(link,m,0,now)
   link.wide=m.wide===1
   return this.admit(link,receiveCard(m.hello,m.art))
  }
  if(!this.host&&m.welcome&&!this.active){
   align(link,m,m.welcome,now)
   return this.welcome(m,link)
  }
  if(!this.active||slot<0)return
  if(!this.host&&Number.isSafeInteger(m.reset)&&m.reset>this.epoch){
   this.epoch=m.reset
   // A deliberate room restart begins a new run and motion history.
   this.cars=new Map(this.roster.filter(a=>a[0]!==this.slot).map(a=>[a[0],actor(a)]))
   this.start();this.refresh()
   for(const t of d.traffic)t.synced=false
   ;[d.s,d.x,d.v]=m.spawn?.length===3&&m.spawn.every(Number.isFinite)&&Math.abs(m.spawn[0])<1e8&&Math.abs(m.spawn[1])<8&&m.spawn[2]>=0&&m.spawn[2]<170?m.spawn:[d.start,lane(2),29]
   d.start=d.s
   this.ui.status('Host restarted the drive')
   return
  }
  if(m.epoch!==this.epoch)return
  if(m.ask||m.done||m.reply){this.ui.ask?.(m,link);return}
  if(!this.host&&m.roster)this.syncRoster(m.roster,m.rev,m.art)
  const o=this.cars.get(slot)
  if(!o)return
  if(!this.host&&validImpulse(m.impact)&&Number.isSafeInteger(m.id)&&m.id>this.lastHit){
   this.lastHit=m.id
   const peer=this.cars.get(m.by)
   if(peer&&m.impact[7]>0)holdContact(d,peer,m.nx,m.nz,true)
   d.impulse(m.impact,peer?.slot)
   return
  }
  if(this.host&&validImpulse(m.tap)&&Number.isInteger(m.car)){
   let t=d.traffic[m.car]
   // Lists compact as occupied stretches merge. A delayed hit can
   // still find the same car, never a replacement at the old index.
   if(!t||(t.generation&65535)!==m.gen)t=d.traffic.find(a=>(a.generation&65535)===m.gen)
   if(t&&(t.generation&65535)===m.gen&&Math.abs(t.s-o.s)<19&&Math.abs(t.x-o.x)<5&&m.id>link.lastTap&&Number.isSafeInteger(m.id)){
    link.lastTap=m.id;apply(t,m.tap);unseat(t,m.tap,this.cfg.wet);t.drift+=m.tap[0];t.hit=.47
   }
   return
  }
  if(m.beam&&this.host){d.beams(o);return}
  if(typeof m.hold==='boolean'){
   // An individual pause can outlive a third driver leaving the room.
   if(!this.host){if(!d.away)this.ui.hold(m.hold)}
   else if(this.count===2&&!link.paused)this.ui.hold(m.hold)
   else link.paused=o.away=m.hold
   return
  }
  // The highway is continuous. A driver's distance from the host is
  // unrelated to whether their position is valid, even after a long stop.
  if(!validPose(m.p)||!Number.isSafeInteger(m.n)||m.n<=o.stream.rx)return
  const bias=align(link,m,this.slot,now)??link.offset??link.floor
  // A burst of queued relay updates can arrive after a Wi-Fi stall. Do
  // not wake a stale car on a position from before the interruption.
  if(Number.isFinite(bias)&&now-m.stamp-bias>385)return
  if(!o.stream.add(m.p,m.n,m.stamp,now,link.ping,bias))return
  this.rx=m.n;this.packet=o.stream.current
  this.rival(o,m.p)
  if(this.host)return
  if(Array.isArray(m.crew)&&m.crew.length<seats){
   for(const row of m.crew){
    if(!Array.isArray(row)||row.length!==2||row[0]===0)continue
    const car=this.cars.get(row[0])
    if(car&&validPose(row[1])&&car.stream.add(row[1],m.n,m.stamp,now,link.ping,bias))this.rival(car,row[1])
   }
  }
  if(m.road||m.t){
   const lag=clamp((now-m.stamp-o.stream.offset)*.001,0,.22)
   unpackTraffic(d,m.road||m.t,m.p[0],lag,!!m.road)
  }
 }
 rival(o,a){
  if(a[7]>0&&o.announced!==a[7]){
   o.announced=a[7];this.ui.rival?.(o.driver,a[9],o.model,a[7],o.picture,o.name)
  }
 }
 trafficHit(car,gen,tap){this.send({epoch:this.epoch,car,gen:gen&65535,tap,id:++this.tapSeq})}
 catchUpRemotes(){
  // Guests can pause independently in a group. Refresh other drivers
  // without moving our car or sweeping collisions through the pause.
  const now=clock()
  for(const car of this.d.remotes){
   car.lastHull=null;car.guard=null
   if(!car.stream.current)continue
   car.pending=true;car.stream.sample(car,now,0,!!this.channel?.relay)
  }
  this.d.lastHull=null;this.frameAt=null
 }
 hold(value){
  if(this.d.away&&!value)this.catchUpRemotes()
  this.d.away=!this.host&&value&&this.count>2
  this.send({hold:value,epoch:this.epoch})
 }
 restart(){
  if(!this.host){
   // R / Regroup is the only way a guest can move back to the host.
   // In a paused pair both cars are frozen at the last displayed position.
   if(this.ui.paused?.()){this.ui.hold(false);this.hold(false)}
   const moved=this.regroup(this.cars.get(0))
   this.ui.status(moved?'REGROUPED':'Host location unavailable · Try again')
   return
  }
  ++this.epoch;this.start()
  for(const link of this.links.values())if(link.slot>0){
   const o=actor(link.card)
   o.channel=link.c;link.lastTap=0;link.paused=false
   link.spawn=this.space(link.slot);[o.s,o.x,o.v]=link.spawn
   this.cars.set(link.slot,o)
   this.d.remotes.push(o)
   link.c.send({reset:this.epoch,spawn:link.spawn})
  }
  this.refresh()
 }
 regroup(o){
  if(!o||o.pending||o.stale||o.uncertain||o.away)return false
  const d=this.d
  const traveled=d.s-d.start
  ;[d.s,d.x,d.v]=this.space(this.slot,o)
  d.start=d.s-traveled;d.clear();d.lastHull=null
  for(const car of d.remotes)car.guard=null
  d.sliding=d.spin=d.spinRate=d.steer=d.lateralG=d.lat=d.yaw=d.roll=0
  d.releaseMount();d.pulse=d.shake=d.force=d.impact=d.kick=d.kickRate=d.bounce=d.bounceRate=0
  d.crashAt=-10
  for(const t of d.traffic){t.passed=t.s<=d.s;t.min=9;t.whoosh=t.passed}
  return true
 }
 collide(a,b,now,dt){
  if(a.uncertain||b.uncertain||a.pending||b.pending||a.away||b.away||a.stale||b.stale||Math.abs(a.s-b.s)>6.2+Math.min(dt,.1)*206)return
  const key=(a.slot||0)*seats+b.slot
  const lock=this.locks.get(key)
  if(lock&&now<lock.until)return
  const hit=betweenFrames(a,b,dt,!lock||now>=lock.next)
  if(!hit)return
  const send=(o,q,other,sign)=>{
   if(o===this.d){
    if(q[7]>0)holdContact(o,other,hit.nx,hit.nz,true)
    o.impulse(q,other.slot)
   }else if(o.channel?.open)o.channel.send({impact:q,id:++this.hitSeq,epoch:this.epoch,
    by:other===this.d?0:other.slot,nx:sign*hit.nx,nz:sign*hit.nz})
  }
  send(a,hit.a,b,1);send(b,hit.b,a,-1)
  const rtt=Math.max(this.links.get(a.channel)?.ping||0,this.links.get(b.channel)?.ping||0)
  this.locks.set(key,{until:now+clamp(rtt+68,95,360),next:hit.speed>.32?now+460+Math.min(1,hit.speed/20)*420:lock?.next||0})
 }
 tick(dt,display=clock(),fraction=0){
  if(!this.active)return
  // The sent pose belongs to the completed simulation tick. A slow GPU can
  // deliver the RAF callback long after that instant. Using callback time
  // here made the apparent gap depend on both devices' rendering costs.
  const now=display-fraction*1000,d=this.d
  const span=this.frameAt==null?dt:clamp((now-this.frameAt)*.001,0,.25)
  this.frameAt=now
  for(const o of d.remotes){
   o.stream.sample(o,now,span,this.host?o.channel?.relay:this.channel?.relay)
   if(this.host&&this.links.get(o.channel)?.paused)o.away=true
  }
  if(this.host){
   for(let i=0;i<d.remotes.length;i++){
    const a=d.remotes[i]
    this.collide(d,a,now,span)
    for(let j=0;j<i;j++)this.collide(d.remotes[j],a,now,span)
   }
   saveHull(d)
   for(const o of d.remotes){if(o.uncertain)o.lastHull=null;else saveHull(o)}
  }else{
   // Preview contact only on a crossing. Keep the remote's simulation
   // position untouched until the host sends the authoritative impulse.
   if(!d.away){
    for(const o of d.remotes){
     if(!o.pending&&!o.away&&!o.uncertain&&!o.stale&&!o.discontinuous&&
        Math.abs(o.s-d.s)<6.2+Math.min(span,.1)*150&&Math.abs(o.x-d.x)<5&&
        (!o.guard||d.age<o.guard.at||d.age>o.guard.until+.18)){
      const touch=betweenFrames(d,o,span)
      if(touch&&touch.speed>.32)holdContact(d,o,touch.nx,touch.nz)
     }
     if(o.uncertain)o.lastHull=null;else saveHull(o)
    }
    saveHull(d)
   }
  }
  this.post(now,display)
 }
 syncClock(frame,key,display){
  if(!this.host||this[key]&&display-this[key]<190)return
  frame.transit=[]
  for(const link of this.links.values())if(link.slot>0&&Number.isFinite(link.floor))frame.transit[link.slot]=link.floor
  this[key]=display
 }
 snapshot(){
  const d=this.d
  if(!d.coverage)return {t:packTraffic(d)}
  const packet={road:packTraffic(d,true)}
  // Old tabs only follow the host and understand the fixed-size packet.
  for(const link of this.links.values())if(link.slot>0&&!link.wide){
   const traffic=d.traffic.slice().sort((a,b)=>Math.abs(a.s-d.s-192)-Math.abs(b.s-d.s-192)).slice(0,d.population)
   packet.t=packTraffic({s:d.s,traffic});break
  }
  return packet
 }
 post(now,display=now){
  const direct=display-this.posted>=23,relay=display-this.sentRelay>=64
  if(!direct&&!relay)return
  let frame,packed,local,relayed
  for(const link of this.links.values()){
   const {c,slot}=link
   if(slot<0||!(c.relay?relay:direct)||!free(c))continue
   if(!frame){
    frame={epoch:this.epoch,n:this.seq++,stamp:Math.round(now*10)/10,p:pose(this.d,this.ui.profile()[1]),sent:Math.round(clock()*10)/10}
    if(this.host){
     frame.crew=[]
     for(const o of this.cars.values())if(!o.pending&&!o.stale&&!o.uncertain)frame.crew.push([o.slot,pose(o,o.rank)])
     if(now-this.listAt>1250){Object.assign(frame,this.rosterPacket);this.listAt=now}
    }else if(Number.isFinite(link.floor))frame.transit=link.floor
   }
   if(c.relay){
    if(!relayed){
     relayed={...frame};this.sentRelay=display;this.syncClock(relayed,'relaySync',display)
     if(this.host&&now-this.relayTraffic>=137){Object.assign(relayed,packed??=this.snapshot());this.relayTraffic=now}
    }
    c.send(relayed)
   }else{
    if(!local){
     local={...frame};this.posted=display;this.syncClock(local,'directSync',display)
     if(this.host&&now-this.trafficAt>=69){Object.assign(local,packed??=this.snapshot());this.trafficAt=now}
    }
    c.send(local)
   }
  }
 }
 fail(msg){this.close();this.ui.lost(msg)}
 close(){
  this.onReady?.(null);this.rolling=false
  clearInterval(this.timer);this.board?.();this.board=null
  this.nextJoin=this.reconnectAt=this.nextDial=0;this.ready=false
  const p=this.peer;this.peer=this.packet=null
  const channels=Array.from(this.links.keys())
  this.links.clear()
  for(const c of channels){
   if(c.open)c.send({left:1})
   c.close()
  }
  this.relay?.close();this.relay=null;this.relayReady=false;this.relayAt=0
  this.cars.clear();this.locks.clear();this.d.remotes=[];this.d.remote=null
  if(this.d.follower)this.d.takeTraffic()
  this.d.follower=this.d.away=false
  if(this.saved){this.ui.restore(this.saved);this.saved=null}
  this.active=false
  p?.destroy()
 }
}
