import {fitCircuit} from './radar.js'
import {TrackView,gt,length,sample,survey} from './circuit.js'
import {dial} from './instruments.js'
import {clamp,mod} from './sim.js'
import {slot,pilot,roll,contact,turns,recover,coast} from './formula.js'
import {pack,receive as acceptPose,resolve} from './race-sync.js'
import {symbol} from './menus.js'
import {Budget} from './pacing.js'
import {driverPic,pictureId} from './portraits.js'
import {validName} from './live.js'
import {roomsDB} from './relay.js'
import {roomCode} from './duo.js'
const $=id=>document.getElementById(id)
export const format=t=>{
 const ticks=Math.round(t*100)
 return Math.floor(ticks/6000)+':'+(ticks%6000*.01).toFixed(2).padStart(5,'0')
}
const cover=i=>window.media?.['drive/formula'+i+'.jpg']||'drive/formula'+i+'.jpg'
const selection='yeshesi.grid.2'
const roomPrefix=()=>'g/nse/r/r-yh8_'+(globalThis.bench?'test_':'')+'formula_'
export class Race{
 constructor(road,audio,live,ui){
  this.road=road;this.cfg=road.cfg;this.audio=audio;this.live=live;this.ui=ui
  this.type=0;this.laps=1;this.cpu=3;this.hood=false;this.mode='solo';this.budget=new Budget()
  try{
   const [type,laps,cpu,hood]=JSON.parse(localStorage.getItem(selection))
   if(Number.isInteger(type)&&gt[type])this.type=type
   if([1,2,3].includes(laps))this.laps=laps
   if(Number.isInteger(cpu)&&cpu>=0&&cpu<=5)this.cpu=cpu
   this.hood=hood===true
  }catch{}
  const path=survey()
  this.pos=fitCircuit(path)
  this.outline=new Path2D()
  for(const p of path)this.outline.lineTo(...this.pos(p.x,p.z))
  this.outline.closePath()
  addEventListener('pagehide',()=>this.leave())
 }
 save(){
  try{localStorage.setItem(selection,JSON.stringify([this.type,this.laps,this.cpu,this.hood]))}catch{}
 }
 viewKey(){this.hood=!this.hood;document.body.dataset.camera=+this.hood;this.save()}
 menu(focus=''){
  this.leave()
  this.save()
  const list=gt.map((g,i)=>'<button data-gt="'+i+'" aria-pressed="'+(i===this.type)+'"><img alt="" src="'+cover(i)+'"><strong>'+g.name+'</strong><small>'+g.trait+'</small></button>').join('')
  this.ui.dialog('<div class="gridSheet"><header class="gridTitle"><div><div class="overline">Formula &nbsp; / &nbsp; Italian GP</div><h2>Monza</h2><p>5.793 km &nbsp; · &nbsp; 11 turns &nbsp; · &nbsp; Manual steering</p></div><canvas id="lapShape" width="640" height="192"></canvas><button aria-label="Back to garage" id="exitGT">'+symbol('close')+'</button></header>'+
   '<div class="racers">'+list+'</div><div class="raceSetup"><button id="laps">Distance <b>'+this.laps+' lap'+(this.laps===1?'':'s')+'</b></button><button id="bots">CPU rivals <b>'+this.cpu+'</b></button><button id="gridCamera">View <b>'+(this.hood?'Cockpit':'Chase')+'</b></button></div>'+
   '<div class="actions"><button class="primary" id="startGT">'+(this.cpu?'Race CPU':'Solo time trial')+'</button><button id="matchGT">Find a race</button><button id="privateGT">Host friends</button><button id="joinGT">Join by code</button></div>'+
   '<p>Up to six drivers. Public races run one lap and start with two players. The CPU fills the rest of the grid.</p></div>')
  const ctx=$('lapShape').getContext('2d')
  ctx.strokeStyle='#aeb7c9';ctx.lineWidth=4;ctx.stroke(this.outline)
  const start=sample(0)
  ctx.fillStyle='white';ctx.beginPath();ctx.arc(...this.pos(start.x,start.z),7,0,Math.PI*2);ctx.fill()
  for(const b of document.querySelectorAll('[data-gt]'))b.onclick=()=>{this.type=+b.dataset.gt;this.menu('[data-gt="'+this.type+'"]')}
  $('laps').onclick=()=>{this.laps=this.laps%3+1;this.menu('#laps')}
  $('bots').onclick=()=>{this.cpu=(this.cpu+1)%6;this.menu('#bots')}
  $('gridCamera').onclick=()=>{this.viewKey();this.menu('#gridCamera')}
  if(focus)document.querySelector(focus)?.focus({preventScroll:true})
  else $('startGT').focus({preventScroll:true})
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
 seat(){return {name:this.live.name,picture:this.live.picture,id:this.live.c.driver,type:this.type}}
 leave(){
  clearInterval(this.keep);clearTimeout(this.launch);this.launch=null
  this.active=false;this.waiting=false;this.token=(this.token||0)+1
  this.room?.off();this.mine?.remove().catch(()=>{})
  this.room=this.mine=null;this.leader=null
  this.rows=[];this.seats=[]
  if($('raceNames'))$('raceNames').replaceChildren()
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
   const room=this.room=db.ref(roomPrefix()+(code||'open'))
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
      const state=value.pose?JSON.parse(value.pose.slice(1)):null
      p={id:card.id,name:card.name,picture:pictureId(card.picture),host:card.host===true,type:card.type,state,_t:value._t,flag:value.flag,running:value.running}
     }catch{return}
     if(p?.id===ch.key&&validName(p.name)&&Number.isInteger(p.type)&&gt[p.type]&&Number.isFinite(p._t)&&Math.abs(p._t-now())<18000)rows.push(p)
    })
    if(this.active){
     const participants=this.rows.filter(r=>!r.bot)
     for(const r of participants){
      if(r===this.me)continue
      const other=rows.find(v=>v.id===r.id)
      if(!other){if(!r.finish)r.left=true;continue}
      const msg=other.state
      if(!msg||msg.grid!==this.matchId||!Number.isFinite(msg.time)||Math.abs(msg.time-now())>4000)continue
      acceptPose(r,msg.p,msg.time,this.total)
     }
     this.leader=participants.find(r=>!r.left&&!r.finish)??this.me
     if(this.leader!==this.me){
      const msg=rows.find(p=>p.id===this.leader.id)?.state
      if(msg?.grid===this.matchId&&Array.isArray(msg.cpu)&&Math.abs(msg.time-now())<4000){
       for(const r of this.rows)if(r.bot)acceptPose(r,msg.cpu[r.botIndex],msg.time,this.total)
      }
     }
     return
    }
    const open=rows.filter(p=>!p.running)
    const leader=code?open.find(p=>p.host):open[0]
    if(!leader){status('Waiting for the host. Check the race code.');return}
    let flag
    try{flag=JSON.parse(leader.flag?.slice(1))}catch{}
    this.seats=open.slice(0,6)
    const lineup=this.seats.map(p=>'<b>'+driverPic(p.picture)+p.name+'</b>').join('')
    if(this.lineup!==lineup||!$('lineup').hasChildNodes()){$('lineup').innerHTML=lineup;this.lineup=lineup}
    if(flag&&Array.isArray(flag.order)&&flag.order.length<=6&&flag.order.length>=2&&new Set(flag.order).size===flag.order.length&&flag.order.includes(me.id)&&Number.isFinite(flag.go)&&Math.abs(flag.go-now())<12000&&[1,2,3].includes(flag.laps)&&Number.isInteger(flag.cpu)&&flag.cpu>=0&&flag.cpu<=5){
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
  this.rows=grid.map((r,i)=>slot({name:r.name,picture:r.picture,type:r.type,id:r.id},i))
  this.me=this.rows.find(r=>r.id===(this.mine?this.gridId:this.live.c.driver))
  this.matchId=grid[0].id;this.leader=this.rows[0]
  for(let n=0;n<cpu&&this.rows.length<6;n++){
   this.rows.push(slot({bot:true,botIndex:n,picture:[3,2,0,1,11][n],name:'CPU '+(n+1),type:(this.leader.type+n+1)%4,pace:.804+n*.029},this.rows.length))
  }
  // Start a solo driver in the pack, with the quickest rivals on
  // either side. Online grids keep the host and guests together.
  if(!this.mine&&this.rows.length>=2){
   const first=this.rows.splice(1,Math.ceil((this.rows.length-1)*.6))
   this.rows.unshift(...first)
   this.rows=this.rows.map((r,i)=>slot(r,i))
   this.me=this.rows.find(r=>!r.bot)
   this.leader=this.me
  }
  this.view??=new TrackView(this.road)
  this.view.grid(this.rows,this.me)
  this.budget.reset()
  this.frameCount=this.frameAge=0;this.reward=0
  this.audioAt=0;this.hudAt=0
  this.audio.start();this.ui.run()
  document.body.dataset.camera=+this.hood
  $('signal').textContent='';$('checkBody').hidden=true
  $('points').removeAttribute('data-wide')
  $('pop').textContent='';$('notes').textContent='WASD  Drive    /    Space  Brake    /    C  View    /    R  Recover    /    Esc  Menu'
  $('raceNames').replaceChildren()
  for(const r of this.rows){
   if(r.bot||r===this.me)continue
   r.tag=document.createElement('span');r.tag.innerHTML=driverPic(r.picture);r.tag.append(r.name);$('raceNames').append(r.tag)
  }
 }
 recover(){
  if(this.active&&this.elapsed>0&&!this.me.finish)recover(this.me)
 }
 publish(now){
  if(!this.mine)return
  const msg={time:now,grid:this.matchId,p:pack(this.me)}
  if(this.me===this.leader)msg.cpu=this.rows.filter(r=>r.bot).map(pack)
  this.mine.update({pose:'J'+JSON.stringify(msg),_t:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{})
  this.sent=now
 }
 step(dt,k,now){
  const m=this.me,host=this.leader===m
  const local=r=>r===m||r.bot&&host
  const gear=m.gear
  for(const r of this.rows){
   if(local(r)){
    roll(r,r.bot?pilot(r,this.rows):k,dt)
    if(r===m&&r.hit){this.audio.event('hit',r.hit.force,r.hit.side);r.hit=null}
    if(r.lap>this.lapCount&&!r.finish){
     // Interpolate the transponder crossing within this physics tick.
     r.cross=(now-this.go)*.001+dt-clamp((r.s-this.total)/Math.max(1,r.v),0,dt)
     r.finish=r.cross+r.penalty
     r.s=this.total
    }
   }else resolve(r,now,dt)
  }
  if(gear!==m.gear)this.audio.event('shift',1)
  for(let i=0;i<this.rows.length;i++)for(let j=0;j<i;j++){
   const a=this.rows[i],b=this.rows[j]
   if((!local(a)&&a.stale)||(!local(b)&&b.stale))continue
   if(local(a)||local(b))contact(a,b,local(a),local(b))
  }
 }
 tick(dt,k){
  if(!this.active)return
  const now=Date.now()+this.skew,m=this.me
  this.elapsed=(now-this.go)*.001
  this.frameAge+=dt;this.frameCount++
  if(this.frameAge>=1.12){
   this.budget.observe(this.road,this.cfg.quality,this.frameCount/this.frameAge)
   this.frameCount=this.frameAge=0
  }
  if(this.elapsed>0){
   let remaining=Math.min(dt,this.elapsed)
   while(remaining>.00001){
    const step=Math.min(.01,remaining)
    this.step(step,k,now-remaining*1000)
    remaining-=step
   }
   if(!m.finish&&now-this.sent>=49)this.publish(now)
  }
  const order=this.rows.filter(r=>!r.left).sort((a,b)=>a.finish&&b.finish?a.finish-b.finish:a.finish?-1:b.finish?1:b.s-a.s)
  const place=order.indexOf(m)+1
  if(m.finish&&!this.finishTime){
   this.finishTime=m.finish;this.publish(now)
   const key='yeshesi.formula.'+this.lapCount+'.'+this.type
   try{if(+localStorage.getItem(key)>m.finish||!localStorage.getItem(key))localStorage.setItem(key,m.finish)}catch{}
   this.standings=Math.max(m.cross+1.76,m.cross+Math.min(4.5,m.penalty+.39))
  }
  const finishers=this.rows.some(r=>r.finish)
  const view=finishers?this.rows.map(r=>coast(r,this.elapsed,this.total)):this.rows
  const driver=view[m.index]
  if(now-(this.audioAt||0)>18){
   this.audio.tick(driver,this.cfg.volume*.25,this.hood,view)
   this.audioAt=now
  }
  this.view.draw(view,driver,this.hood,this.elapsed,dt)
  if(now-(this.hudAt||0)>28){
   this.hudAt=now
   const dist=mod(m.s,length)
   const bend=turns.findIndex(t=>t[0]>=dist-6)
   const next=turns[Math.max(0,bend)],range=mod(next[0]-m.s,length)
   const wrong=Math.cos(m.yaw)<0&&m.v>2||m.v< -3
   $('where').textContent=range<366?'T'+(Math.max(0,bend)+1)+'   /   '+next[1].toUpperCase():'MONZA   /   ITALY'
   $('dist').textContent='LAP '+Math.min(m.lap,this.lapCount)+' / '+this.lapCount+'    '+format(this.finishTime||Math.max(0,this.elapsed))
   $('score').textContent='P'+place;$('chain').textContent='/ '+order.length
   $('challenge').textContent=(m.penalty?'+'+m.penalty+' S    ':'')+(range<366?(next[2]<0?'LEFT':'RIGHT')+'   '+Math.round(range)+' M':gt[m.type].badge)
   $('ttl').style.setProperty('--ttl',100-clamp(m.s/this.total)*100+'%')
   $('speed').textContent=Math.round(Math.abs(driver.v)*(this.cfg.units?3.6:2.23694))
   $('gear').textContent=m.v<-.28?'R':m.gear;dial(driver.rpm,false,true)
   const safe=sample(m.s+Math.max(5,m.v*.185)).safe
   const note=this.elapsed<0?String(Math.ceil(-this.elapsed)):this.elapsed<.85?'GO':m.finish?'FINISH   /   P'+place:
    m.reset>.08?'REJOINING':wrong?'WRONG WAY   /   R TO RESET':m.stuck>2||m.off>1.82?'R   /   RECOVER':m.warning>0?'TRACK LIMITS    +2 S':
    m.v>safe+1?'BRAKE':m.v>safe-5&&safe<82?'LIFT':''
   if(note!==this.notice){$('pop').textContent=note;this.notice=note}
   $('pop').style.opacity=+!!note;$('notes').style.opacity=+(this.elapsed<3)
   this.map()
  }
  for(let i=0;i<this.rows.length;i++){
   const r=this.rows[i]
   if(!r.tag)continue
   const v=this.view.cars[i].position.clone()
   v.y+=1.56;v.project(this.view.camera)
   r.tag.hidden=!this.view.cars[i].visible||r.stale||r.left||Math.abs(v.x)>.96||v.y>.62||v.y<-.52||v.z>1||v.z<0||Math.abs(m.s-r.s)>115
   if(!r.tag.hidden)r.tag.style.transform='translate('+Math.round((v.x+1)*.5*innerWidth)+'px,'+Math.round((1-v.y)*.5*innerHeight)+'px) translate(-50%,-100%)'
  }
  if(m.finish&&this.elapsed>this.standings){
   this.active=false;this.audio.mute()
   this.reward=this.live.c.racePay(this.lapCount,place,order.length,m.penalty,this.cfg.car)
   this.ui.result(order,this.reward)
  }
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
   const self=r===this.me
   const centre=this.pos(r.px,r.pz)
   c.beginPath();c.arc(...centre,self?9:6,0,Math.PI*2)
   c.fillStyle=self?'#8fd5ff':r.bot?'#b8c4ce':'white';c.fill()
   c.strokeStyle=self?'white':'#0a192c';c.lineWidth=2;c.stroke()
  }
  for(const r of this.rows)if(!r.left&&r!==this.me)dot(r)
  dot(this.me)
 }
}
