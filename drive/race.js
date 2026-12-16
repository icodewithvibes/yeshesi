import {fitCircuit} from './radar.js'
import {TrackView,gt,length,sample,survey} from './circuit.js'
import {dial} from './instruments.js'
import {approach,clamp,specs} from './sim.js'
import {validName} from './live.js'
import {roomsDB} from './relay.js'
import {roomCode} from './duo.js'
const $=id=>document.getElementById(id)
const format=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
const slot=(r,i)=>({...r,x:i%2?2.7:-2.7,s:-6-i*6.5,v:0,yaw:0,lat:0,brake:0,gear:1,rpm:920,slip:0,load:0,shake:0,cut:0,lap:1})
const paints=['#c5defd','#cdd2d8','#ededed','#dfdfdf','#e4e5ef','#f6f9fe']
export class Race{
 constructor(road,audio,live,ui){
  this.road=road;this.cfg=road.cfg;this.audio=audio;this.live=live;this.ui=ui
  this.type=0;this.laps=1;this.cpu=3;this.hood=false;this.mode='solo'
  const path=survey()
  this.pos=fitCircuit(path)
  this.outline=new Path2D()
  for(const p of path)this.outline.lineTo(...this.pos(p.x,p.z))
  this.outline.closePath()
  addEventListener('pagehide',()=>this.leave())
 }
 menu(){
  this.leave()
  const list=gt.map((g,i)=>'<button data-gt="'+i+'" aria-pressed="'+(i===this.type)+'"><img alt="" src="'+(window.media?.['drive/car'+g.model+'.jpg']||'drive/car'+g.model+'.jpg')+'">'+g.name+'</button>').join('')
  this.ui.dialog('<small>ITALY &nbsp; / &nbsp; 5.793 KM</small><h2>Monza</h2><div class="racers">'+list+'</div><div class="raceSetup"><button id="laps">'+this.laps+' lap'+(this.laps===1?'':'s')+'</button><button id="bots">'+this.cpu+' CPU rivals</button></div><button id="startGT" class="wide primary">Race solo</button><button id="matchGT" class="wide">Find a public race</button><div class="actions"><button id="privateGT">Host friends</button><button id="joinGT">Join by code</button></div><p>Up to six drivers. Public races start with two or more players and fill the rest of the grid with CPU rivals for one lap.</p><button class="wide" id="exitGT">Back to garage</button>')
  for(const b of document.querySelectorAll('[data-gt]'))b.onclick=()=>{this.type=+b.dataset.gt;this.menu()}
  $('laps').onclick=()=>{this.laps=this.laps%3+1;this.menu()}
  $('bots').onclick=()=>{this.cpu=(this.cpu+1)%6;this.menu()}
  $('startGT').onclick=()=>{this.mode='solo';this.skew=0;this.start([this.seat()],this.laps,this.cpu,Date.now()+3100)}
  $('matchGT').onclick=()=>this.lobby('public')
  $('privateGT').onclick=()=>this.lobby('host',roomCode())
  $('exitGT').onclick=()=>this.ui.exit()
  $('joinGT').onclick=()=>{
   this.ui.dialog('<h2>Join race</h2><input class="streamField" placeholder="5 digits" id="gtCode" maxlength="5" inputmode="numeric"><div class="actions"><button id="gtBack">Back</button><button id="gtEnter" class="primary">Join</button></div>')
   $('gtBack').onclick=()=>this.menu()
   $('gtEnter').onclick=()=>{const code=$('gtCode').value.trim();if(/^\d{5}$/.test(code))this.lobby('join',code)}
  }
 }
 seat(){return {name:this.live.name,id:this.live.c.driver,type:this.type}}
 leave(){
  clearInterval(this.keep);clearTimeout(this.launch);this.launch=null
  this.active=false;this.waiting=false;this.token=(this.token||0)+1
  this.room?.off();this.mine?.remove().catch(()=>{})
  this.room=this.mine=null
  this.audio.mute()
 }
 async lobby(mode,code){
  this.mode=mode
  const token=this.token
  this.ui.dialog('<h2>'+(code?'Race '+code:'Finding a race')+'</h2><div id="lineup"></div><p id="waiting">Connecting…</p><button class="wide primary" id="green" hidden>Start race</button><button class="wide" id="gtBack">Cancel</button>')
  $('gtBack').onclick=()=>this.menu()
  this.audio.start()
  const status=s=>{if(token===this.token&&$('waiting'))$('waiting').textContent=s}
  try{
   const db=await roomsDB()
   this.skew=(await db.ref('.info/serverTimeOffset').once('value')).val()||0
   if(this.token!==token)return
   const now=()=>Date.now()+this.skew
   const stamp=firebase.database.ServerValue.TIMESTAMP
   const room=this.room=db.ref('g/nse/r/r-yh5_gt_'+(code||'open'))
   const mine=this.mine=room.push()
   const me={...this.seat(),id:mine.key,born:now(),host:mode==='host'}
   this.gridId=me.id
   await mine.onDisconnect().remove()
   if(this.token!==token)return
   const payload={profile:'J'+JSON.stringify(me),_t:stamp}
   await mine.set(payload)
   if(this.token!==token)return
   this.keep=setInterval(()=>mine.update({_t:stamp}).catch(()=>{}),5200)
   this.waiting=true
   let scheduled=false
   const publish=()=>{
    if(!this.waiting||this.token!==token||scheduled||this.seats.length<2)return
    scheduled=true
    const order=this.seats.slice(0,6).map(r=>r.id)
    const flag={order,go:now()+4400,cpu:code?this.cpu:5,laps:code?this.laps:1}
    mine.update({flag:'J'+JSON.stringify(flag),_t:stamp}).catch(()=>{scheduled=false;status('Start failed. Try again.')})
   }
   $('green').onclick=publish
   const receive=s=>{
    if(this.token!==token||(!this.active&&!this.waiting))return
    const rows=[]
    s.forEach(ch=>{
     const value=ch.val()
     let p
     try{
      const card=JSON.parse(value.profile.slice(1))
      const pose=value.pose?JSON.parse(value.pose.slice(1)):{}
      p={...card,...pose,_t:value._t,flag:value.flag,running:value.running}
     }catch{return}
     if(p?.id===ch.key&&validName(p.name)&&Number.isInteger(p.type)&&gt[p.type]&&Number.isFinite(p._t)&&Math.abs(p._t-now())<18000)rows.push(p)
    })
    if(this.active){
     for(const r of this.rows){
      if(r===this.me||r.bot)continue
      const other=rows.find(v=>v.id===r.id)
      if(!other){if(!r.finish)r.left=true;continue}
      const {x,v,s,finish}=other
      if(![x,v,s].every(Number.isFinite)||Math.abs(x)>8||v<0||v>85||s< -55||s>this.total+1)continue
      r.left=false;r.target={x,v,s,time:other._t}
      if(finish>0&&Number.isFinite(finish)&&s>=this.total)r.finish=finish
     }
     return
    }
    const open=rows.filter(p=>!p.running)
    const leader=code?open.find(p=>p.host):open[0]
    if(!leader){status('Waiting for the host. Check the race code.');return}
    let flag
    try{flag=JSON.parse(leader.flag?.slice(1))}catch{}
    this.seats=open.slice(0,6)
    $('lineup').textContent=this.seats.map(p=>p.name).join('   ·   ')
    if(flag&&Array.isArray(flag.order)&&flag.order.length<=6&&flag.order.includes(me.id)&&Number.isFinite(flag.go)&&Math.abs(flag.go-now())<12000&&[1,2,3].includes(flag.laps)&&Number.isInteger(flag.cpu)&&flag.cpu>=0&&flag.cpu<=5){
     const grid=flag.order.map(id=>rows.find(r=>r.id===id))
     if(grid.every(Boolean)){
      this.start(grid,flag.laps,flag.cpu,flag.go)
      // Keep the flag visible until the last participant has seen it.
      this.launch=setTimeout(()=>mine.update({running:'J1',_t:stamp}).catch(()=>{}),Math.max(50,flag.go-now()))
     }
     return
    }
    status(this.seats.some(p=>p.id===me.id)?this.seats.length+' of 6 drivers · '+(code?'Waiting for the host':'Starts automatically with 2+ drivers'):'Waiting for the next grid…')
    if(me.id!==leader.id)return
    if(code){$('green').hidden=false;$('green').disabled=this.seats.length<2}
    else if(open.length>=2&&!this.launch)this.launch=setTimeout(()=>{this.launch=null;publish()},4800)
   }
   room.on('value',receive,()=>status('Lobby unavailable. Try again.'))
  }catch{status('Could not reach race service. Check your connection.')}
 }
 start(grid,laps,cpu,go){
  this.waiting=false;this.active=true;this.go=go;this.lapCount=laps;this.total=length*laps
  this.elapsed=0;this.simTime=0;this.sent=0;this.finishTime=0;this.notice='';this.soloPause=0
  this.rows=grid.map((r,i)=>slot({name:r.name,type:r.type,id:r.id},i))
  this.me=this.rows.find(r=>r.id===(this.mine?this.gridId:this.live.c.driver))
  this.me.cfg={car:gt[this.me.type].model,wet:0}
  this.me.car=specs[this.me.cfg.car]
  for(let n=0;n<cpu&&this.rows.length<6;n++)this.rows.push(slot({bot:true,name:'CPU '+(n+1),type:(n+1)%3,pace:.83+.025*n},this.rows.length))
  this.view??=new TrackView(this.road)
  this.view.grid(this.rows)
  this.audio.start();this.ui.run()
  $('signal').textContent='';$('checkBody').hidden=true
  $('points').removeAttribute('data-wide')
  $('where').textContent='MONZA';$('notes').textContent='WASD   Drive   /   Space   Brake   /   C   View   /   Esc   Race menu'
 }
 step(r,k,dt){
  if(r.finish||r.left)return
  if(!r.bot&&r!==this.me){
   const p=r.target;if(!p)return
   const lag=clamp((Date.now()+this.skew-p.time)*.001,0,.21)
   r.s=approach(r.s,p.s+p.v*lag,18,dt);r.x=approach(r.x,p.x,17,dt);r.v=p.v
   return
  }
  const profile=gt[r.type],pt=sample(r.s),safe=pt.safe*Math.sqrt(profile.grip/15.4)
  let {steer,gas,brake}=k
  if(r.bot){
   const target=safe*r.pace
   gas=clamp((target-r.v)*.42+.26);brake=clamp((r.v-target)*.6)
   let line=clamp(Math.sin(r.s*.008+r.type*2.3)*1.4+pt.bend*98,-3.4,3.4)
   for(const a of this.rows)if(a!==r&&!a.left&&a.s>r.s&&a.s-r.s<17&&Math.abs(a.x-r.x)<2.15)line=clamp(a.x+(a.x<0?2.6:-2.6),-4.6,4.6)
   steer=clamp((line-r.x)*.44,-.72,.72)
  }
  const speed=r.v
  r.load=approach(r.load,gas,11,dt);r.brake=approach(r.brake,brake,16,dt)
  r.cut=Math.max(0,r.cut-dt)
  const ratio=[0,21,33,45,58,71,86]
  if(speed>ratio[r.gear]&&r.gear<6){r.gear++;r.cut=.095;if(r===this.me)this.audio.event('shift',1)}
  else if(r.gear>1&&speed<ratio[r.gear-1]*.81)r.gear--
  r.rpm=approach(r.rpm,1050+speed/ratio[r.gear]*6730,20,dt)
  const excess=clamp((speed-pt.limit)/12)
  const lateral=steer*Math.min(10,speed*.55)-Math.sign(pt.bend)*excess*11
  r.lat=approach(r.lat,lateral,6.3,dt);r.x+=dt*r.lat
  r.yaw=approach(r.yaw,Math.atan2(r.lat,Math.max(18,r.v))*.64,12,dt)
  r.slip=excess;r.shake*=Math.exp(-7*dt)
  const drive=r.cut?0:r.load*profile.acc*(1-.93*(speed/profile.speed)**1.6)
  r.v=clamp(speed+dt*(drive*(1-r.brake)-r.brake*14.6-.38-21*excess-(Math.abs(r.x)>5.7?10:0)),0,profile.speed)
  if(Math.abs(r.x)>6.52){
   if(r.shake<.045&&r.v>10){r.v*=.8;r.shake=.48;if(r===this.me)this.audio.event('hit',.42,Math.sign(r.x))}
   r.x=Math.sign(r.x)*6.48;r.lat*=-.35
  }
  r.s+=dt*r.v
  if(r.s>=r.lap*length){
   r.lap++
   if(r.s>=this.total){r.s=this.total;r.finish=this.elapsed;r.v=0}
  }
 }
 publish(){
  if(!this.mine)return
  const {s,v,x,finish}=this.me
  this.mine.update({pose:'J'+JSON.stringify({s,v,x,finish:finish||0}),_t:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{})
 }
 tick(dt,k){
  if(!this.active)return
  const now=Date.now()+this.skew
  this.elapsed=(now-this.go)/1000
  const m=this.me
  if(this.elapsed>0){
   let remaining=Math.min(dt,this.elapsed)
   while(remaining>.0001){
    const step=Math.min(.01,remaining)
    for(const r of this.rows)this.step(r,k,step)
    remaining-=step
   }
   for(const r of this.rows)if(r!==m&&!r.left&&!r.finish&&!m.finish&&Math.abs(r.s-m.s)<4.46&&Math.abs(r.x-m.x)<1.88){
    const side=Math.sign(m.x-r.x)||1
    if(r.s>m.s&&r.s-m.s>3.45&&m.v>r.v){m.v=Math.max(0,r.v-.7);m.s=r.s-4.48;m.shake=.27}
    else {m.x=clamp(m.x+side*dt*4,-6.4,6.4);m.lat+=side*dt*6}
   }
   if(!m.finish&&now-this.sent>73){this.publish();this.sent=now}
  }
  const order=this.rows.filter(r=>!r.left).sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:b.s-a.s)
  const place=order.indexOf(m)+1
  if(m.finish&&!this.finishTime){
   this.finishTime=m.finish;this.publish()
   const key='yeshesi.monza.'+this.lapCount+'.'+this.type
   try{if(+localStorage.getItem(key)>m.finish||!localStorage.getItem(key))localStorage.setItem(key,m.finish)}catch{}
  }
  this.audio.tick(m,this.cfg.volume*.25,this.hood)
  this.view.draw(this.rows,m,this.hood)
  $('dist').textContent='LAP '+Math.min(m.lap,this.lapCount)+' / '+this.lapCount
  $('score').textContent='P'+place;$('chain').textContent='/ '+order.length
  $('challenge').textContent=format(this.finishTime||Math.max(0,this.elapsed))
  $('ttl').style.setProperty('--ttl',100-clamp(m.s/this.total)*100+'%')
  $('speed').textContent=Math.round(m.v*(this.cfg.units?3.6:2.23694));$('gear').textContent=m.gear;dial(m.rpm)
  const safe=sample(m.s).safe
  const note=this.elapsed<0?String(Math.ceil(-this.elapsed)):this.elapsed<.85?'GO':m.finish?'FINISH   /   P'+place:m.v>safe+1?'BRAKE':m.v>safe-3&&safe<68?'LIFT':''
  if(note!==this.notice){$('pop').textContent=note;this.notice=note}
  $('pop').style.opacity=+!!note;$('notes').style.opacity=+(this.elapsed<4)
  this.map()
  if(m.finish&&this.elapsed>m.finish+1.55){this.active=false;this.audio.mute();this.ui.result(order)}
 }
 map(){
  const c=$('map').getContext('2d')
  if(c.canvas.height!==192)c.canvas.height=192
  c.clearRect(0,0,640,192);c.lineJoin='round'
  c.lineWidth=9;c.strokeStyle='#091326c9';c.stroke(this.outline)
  c.lineWidth=5;c.strokeStyle='#eff6ffda';c.stroke(this.outline)
  const start=sample(0),[x,y]=this.pos(start.x,start.z)
  for(let i=0;i<2;i++)for(let j=0;j<4;j++){
   c.fillStyle=(i+j)%2?'#131620':'white'
   c.fillRect(x-4+i*4,y-8+j*4,4,4)
  }
  const dot=r=>{
   const p=sample(r.s),self=r===this.me
   const centre=this.pos(p.x+r.x*Math.cos(p.h),p.z+r.x*Math.sin(p.h))
   c.beginPath();c.arc(...centre,self?9:6,0,Math.PI*2)
   c.fillStyle=self?'#8fd5ff':r.bot?'#b8c4ce':'white';c.fill()
   c.strokeStyle=self?'white':'#0a192c';c.lineWidth=2;c.stroke()
  }
  for(const r of this.rows)if(!r.left&&r!==this.me)dot(r)
  dot(this.me)
 }
}
