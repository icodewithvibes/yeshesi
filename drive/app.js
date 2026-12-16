import {Career,ranks} from './career.js'
import {standings,handle} from './standings.js'
let storage
try{storage=localStorage}catch{}
const career=new Career(storage)
import {mass} from './contact.js'
import {Duo,roomCode} from './duo.js'
import {badge} from './marks.js'
import {Storm} from './weather.js'
import {Drive,clamp,districts,zone,specs,mod} from './sim.js'
import {Road} from './world.js'
import {Motor} from './audio.js'
import {finishes} from './mesh.js'
const $=id=>document.getElementById(id),body=document.body
const defaults={start:3,mode:0,car:6,paint:-1,finish:0,design:0,rims:2,caliper:0xffed00,wing:1,insignia:2,tint:1,bodyColor:0x545962,accent:0xffed00,rimColor:0x34363c,quality:0,grip:0,flow:1,density:1,camera:0,manual:0,wet:1,light:0,units:0,volume:3,fps:0}
if(/CrOS/.test(navigator.userAgent))defaults.quality=1
const cfg={...defaults},best={}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('yeshesi.settings')));Object.assign(best,JSON.parse(localStorage.getItem('yeshesi.records')))}catch{}
let duo,restoreRoad,presets={}
try{presets=JSON.parse(localStorage.getItem('yeshesi.builds'))||{}}catch{}
const parts=['caliper','insignia','bodyColor','accent','rimColor','rims','wing','tint','finish','design','paint']
const save=()=>{try{presets[cfg.car]=Object.fromEntries(parts.map(k=>[k,cfg[k]]));localStorage.setItem('yeshesi.builds',JSON.stringify(presets));localStorage.setItem('yeshesi.settings',JSON.stringify({...cfg,...restoreRoad,...duo?.saved}));localStorage.setItem('yeshesi.records',JSON.stringify(best))}catch{}}
const settings={
 insignia:['Badges','Off','Factory','Signature','Blackout'],wing:['Spoiler','None','Ducktail','Track wing'],design:['Livery','Solid','Twin stripe','Wave','Offset','Slashes'],
 finish:['Finish','Clear coat','Satin','Chrome'],tint:['Window tint','Light','Smoke','Deep'],
 rims:['Wheel design','Five spoke','Turbine','Split seven','Mesh','Track six','Split five'],
 mode:['Event','Free drive','Daily 90 s','Sprint 3 min','Endurance 10 min','Cruise'],
 start:['District',...districts.map(s=>s.toLowerCase().replace(/\b\w/g,x=>x.toUpperCase()))],
 car:['Car',...specs.map(x=>x.name)],quality:['Graphics','Adaptive','Chromebook','High'],
 grip:['Handling','Sport','Street'],flow:['Traffic speed','Relaxed','Normal','Fast'],
 density:['Traffic','Light','Regular','Rush hour','Empty'],camera:['Camera','Chase','Cockpit','Hood'],
 manual:['Transmission','Automatic','Manual'],wet:['Weather','Dry','Wet','Rain','Coastal fog','Storm'],light:['Sky','Blue hour','Midnight','Daylight'],
 units:['Speed','MPH','KM/H'],volume:['Volume','Off','25%','50%','75%','100%'],fps:['Frame counter','Hidden','Show']
}
for(let [k,s] of Object.entries(settings))if(!s[1+cfg[k]])cfg[k]=defaults[k]
let road,d,phase='load',section='menu',last=0,timer=0,acc=0,popUntil=0,showHint=0,lastStamp=0,frames=0,fps=0,slow=0,previous=0,frameTimes=[]
const storm=new Storm($('rain'))
const keys=new Set(),audio=new Motor(),panel=$('panel')
const speed=v=>Math.round(v*(cfg.units?3.6:2.23694))
const label=k=>k==='insignia'&&(cfg.car===6||cfg.car===9)?['Off','Factory','Quarter vinyl','Blackout'][cfg.insignia]:k==='wing'&&(cfg.car===3||cfg.car===6)?['None','Roof lip','Roof wing'][cfg.wing]:settings[k][cfg[k]+1]
const recKey=()=>cfg.mode?(cfg.mode===1?'daily-'+Math.floor(Date.now()/86400000):'event-'+cfg.mode)+'-'+[cfg.car,cfg.grip,cfg.density,cfg.flow,cfg.start,cfg.wet,cfg.manual].join('.'):'free'
function record(){
 if(duo?.active||restoreRoad)return
 const k=recKey()
 if(d.points>(best[k]||0)){best[k]=d.points;save()}
}
function state(value){
 phase=value;body.dataset.state=value;keys.clear();acc=0
 if(phase!=='run')audio.mute()
 if(panel.open)panel.close()
}
function row(k){return '<span>'+settings[k][0]+'</span>'+label(k)}
function updateMenu(){
 for(const k of ['mode','start','density','wet'])$(k).innerHTML=row(k)
 $('chassis').textContent=['01    /    Sport coupe','02    /    Supercar','03    /    Sport sedan','04    /    Performance SUV','05    /    Open roadster','06    /    Classic muscle','07    /    Super SUV','08    /    Muscle coupe','09    /    Mid-engine coupe','10    /    Widebody sedan'][cfg.car]
 const mark=$('crest').getContext('2d')
 mark.clearRect(0,0,144,144);badge(mark,cfg.car,144)
 $('specname').textContent=specs[cfg.car].name
 $('numbers').innerHTML='<div><b>'+[586,714,408,685,484,511,707,650,495,717][cfg.car]+'</b><small>HP</small></div><div><b>'+mass[cfg.car]+'</b><small>KG</small></div><div><b>'+[6,8,4,8,6,8,8,8,8,8][cfg.car]+'</b><small>Cylinders</small></div>'
 $('cars').innerHTML=specs.map((car,i)=>'<button class="'+(cfg.car===i?'active':'')+'"><img src="drive/car'+i+'.jpg" alt=""><b>'+car.name.split(' ')[0]+'</b></button>').join('')
 Array.from($('cars').children).forEach((el,i)=>el.onclick=()=>cycle('car',i-cfg.car))
 $('specinfo').textContent=specs[cfg.car].label+'  ·  '+speed(specs[cfg.car].limit)+' '+label('units')
 body.dataset.cruise=cfg.mode===4?'yes':'no'
 $('record').textContent=cfg.mode===4?'UNSCORED':'Personal best    /    '+(best[recKey()]||0).toLocaleString()
 $('balance').textContent=ranks[career.rank]+'   ·   '+career.credits.toLocaleString()+' CR'
 $('sound').textContent=cfg.volume?'Sound on':'Sound off'
 $('colors').innerHTML=finishes.map((c,i)=>'<button style="--p:#'+c.toString(16).padStart(6,'0')+'" aria-label="'+['Silver','Graphite','Red','Blue','White'][i]+'" class="'+(cfg.paint===i?'active':'')+'"></button>').join('')
 Array.from($('colors').children).forEach((el,i)=>el.onclick=()=>{cfg.paint=i;cfg.bodyColor=finishes[i];save();updateMenu()})
 body.dataset.camera=cfg.camera;$('unit').textContent=label('units')
}
function cycle(k,delta=1){
 cfg[k]=mod(cfg[k]+delta,settings[k].length-1)
 if(k==='car'){
  applyBuild(false)
  $('specname').animate([{opacity:.1,filter:'blur(4px)',transform:'translateY(5px)'},{opacity:1,filter:'blur(0px)',transform:'none'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'})
 }
 if(k==='insignia'){road.angle=1.47;road.zoom=1.05;road.lift=.07}
 if(k==='wing'||k==='rims')road.rebuild()
 if(k==='quality'){road.scale=1;road.resize()}
 if(['car','start','density','flow','mode'].includes(k))d.reset()


 save();updateMenu()
}
function popup(msg,seconds=1.12){
 $('pop').textContent=msg;popUntil=d.age+seconds
}
function event(type,a,b,c){
 audio.event(type,a,b)
 if(type==='trafficHit')duo?.trafficHit(a,b,c)
 if(type==='hit')popup('CONTACT   /   CHAIN LOST')
 if(type==='repair')popup('BODY REPAIRED',1)
 if(type==='score'){
  const tier=career.rank,pay=career.score(a,d.points,cfg.car)
  popup((tier!==career.rank?ranks[career.rank].toUpperCase()+' ↑  ·  ':'')+a+'   +'+b+(a!=='PASS'?'   ·   '+Math.max(0,c).toFixed(2)+' m':'')+'   ·   +'+pay+' CR');record()
 }
 if(type==='yield')popup(a>0?'SIGNAL   →':'←   SIGNAL',.88)
 if(type==='flash')popup('HIGH BEAMS',.66)
 if(type==='finish'){career.finish(cfg.car);record();state('result');summary()}
}
function applyBuild(reset){
 const standard={...defaults,caliper:[0xd7dae1,0xf34927,0xc4422a,0xabb2c3,0xd65831,0x5b6068,0xffed00,0xe91e11,0xe62721,0x9b151a][cfg.car],insignia:1,paint:3,tint:0,bodyColor:0x2c69be,rimColor:0xcdd4de,accent:0xeff4ff,...[{}, {bodyColor:0xc32b34,paint:2,rims:0,wing:2,design:3}, {bodyColor:0xeeeae3,paint:4,rims:1,wing:0,accent:0xd4271a},{bodyColor:0x26303e,paint:1,rims:3,wing:1},{bodyColor:0xefede6,paint:4,rims:0,wing:0,accent:0xca3c21},{bodyColor:0xb43a1d,paint:2,rims:0,wing:0,design:1,accent:0x121212},{bodyColor:0x545962,paint:-1,rims:2,rimColor:0x34363c,wing:1,insignia:2,tint:1,accent:0xffed00},{bodyColor:0xf26019,paint:-1,rims:1,rimColor:0x2e3239,wing:2,accent:0xd21d13},{bodyColor:0xe22114,paint:-1,rims:2,rimColor:0x535967,wing:1,accent:0xd42918},{bodyColor:0xe31018,paint:-1,tint:1,insignia:2,rims:2,rimColor:0x373941,wing:1,accent:0x151618}][cfg.car]}
 for(let part of parts)cfg[part]=(!reset&&presets[cfg.car]?presets[cfg.car][part]:null)??standard[part]
 road.rebuild()
 if(road.cabin.last!==cfg.car)road.cabin.build(d)
}
function focusWheel(value){
 road.wheelView=value
 $('wheelView').textContent=value?'Full car':'Inspect wheels'
}
$('wheelView').onclick=()=>focusWheel(!road.wheelView)
function trim(show){
 focusWheel(false)
 body.dataset.trim=show?'yes':'no'
 $('mainTab').classList.toggle('chosen',!show);$('styleTab').classList.toggle('chosen',show)
 if(!show)return
 road.angle=1.16;road.lift=.13;road.zoom=1.02
 const types=['insignia','finish','design','rims','wing','tint']
 const paints=[['bodyColor','Paint'],['accent',cfg.car===6||cfg.car===9?'Vinyl':'Livery color'],['rimColor','Wheels'],['caliper','Brake calipers']]
 $('custom').innerHTML=paints.map(([k,name])=>'<label class="row"><span>'+name+'</span><input id="clr'+k+'" type="color" value="#'+cfg[k].toString(16).padStart(6,'0')+'"></label>').join('')+
 types.map(k=>'<button class="row" id="trim'+k+'">'+row(k)+'</button>').join('')+
 '<div class="actions"><button id="resetCustom">Factory reset</button><button id="trimDone" class="primary">Done</button></div>'
 for(let [k] of paints)$('clr'+k).oninput=e=>{cfg[k]=parseInt(e.target.value.slice(1),16);if(k==='bodyColor')cfg.paint=-1;save()}
 for(let k of types)$('trim'+k).onclick=e=>{if(k!=='rims')focusWheel(false);cycle(k,e.shiftKey?-1:1);e.currentTarget.innerHTML=row(k)}
 $('resetCustom').onclick=()=>{applyBuild(true);save();trim(true);updateMenu()}
 $('trimDone').onclick=()=>{trim(false);updateMenu()}
}
$('edit').onclick=$('styleTab').onclick=()=>trim(true)
$('mainTab').onclick=()=>{trim(false);updateMenu()}
let orbit=null
$('game').style.pointerEvents='auto'
$('game').onpointerdown=e=>{if(phase==='menu'||phase==='inspect'){focusWheel(false);orbit=[e.clientX,e.clientY];$('game').setPointerCapture(e.pointerId)}}
$('game').onpointermove=e=>{if(orbit!==null){road.angle+=(e.clientX-orbit[0])*.009;road.lift=clamp(road.lift+(e.clientY-orbit[1])*.01,-.85,3.5);orbit=[e.clientX,e.clientY]}}
$('game').onlostpointercapture=()=>orbit=null
$('game').onwheel=e=>{if(phase==='menu'||phase==='inspect')road.zoom=clamp(road.zoom+e.deltaY*.00068,.73,1.45)}
function garage(){
 const inRoom=!!(duo.active||restoreRoad)
 duo.close()
 if(restoreRoad){Object.assign(cfg,restoreRoad);restoreRoad=null}
 $('signal').textContent=''
 trim(false)
 if(!inRoom)record()
 state('menu');d.reset();updateMenu()
}
let inspection,cameraBefore
function inspect(){
 if(phase==='run'&&duo.active)duo.hold(true)
 state('inspect')
 cameraBefore={angle:road.angle,zoom:road.zoom,lift:road.lift}
 road.angle=d.wall||Math.abs(d.hitZ)<d.half*.78?Math.sign(d.hitX||1)*1.34:d.hitZ<0?.57:2.62
 road.lift=.39;road.zoom=1.03;road.closeUp=0
 inspection=Object.assign(Object.create(d),{inspect:true,yaw:0,spin:0,roll:0,kick:0,pitch:0,brake:0,shake:0,v:0})
 condition()
}
function condition(){
 const labels=['Front','Rear','Left side','Right side'].filter((_,i)=>d.damage>>>(i*8)&255)
 $('condition').textContent=labels.join('  ·  ')||'Body intact'
 $('repairBody').disabled=!d.damage
}
function repair(){
 if(d.damage)d.repair()
 else popup('BODY INTACT',.8)
 if(phase==='inspect')condition()
}
$('returnDrive').onclick=()=>drive(false)
$('checkBody').onclick=inspect
$('repairBody').onclick=repair
function drive(restart=true,remote=false){
 if(phase==='inspect'){Object.assign(road,cameraBefore);inspection=null;orbit=null}
 if(duo?.active&&!remote){
  if(restart){duo.restart();return}
  duo.hold(false)
 }
 if(phase==='load')return
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
 if(restart){record();career.start(cfg.mode,duo.active||!!restoreRoad);d.reset();popUntil=0;road.follow=0;showHint=6}
 audio.start();state('run');updateMenu();last=performance.now();timer=last;frames=0;frameTimes=[];slow=0
 $('notes').textContent='WASD    Drive     /     C    Camera     /     H    Flash     /     Esc    Pause'
}
function stats(){
 return '<div class="numbers">'+d.points.toLocaleString()+' pts</div><p>'+d.passes+' passes &nbsp; · &nbsp; '+d.close+' close &nbsp; · &nbsp; '+d.hits+' contacts<br>'+d.cuts+' cuts &nbsp; · &nbsp; '+d.splits+' splits<br>Best chain '+d.bestChain+' &nbsp; · &nbsp; Peak '+speed(d.peak)+' '+label('units')+' &nbsp; · &nbsp; '+((d.s-d.start)/1000).toFixed(2)+' km</p>'+ (career.mode<0?'':'<div class="payout">'+ranks[career.rank]+' &nbsp; · &nbsp; +'+career.gained.toLocaleString()+' XP &nbsp; · &nbsp; +'+career.earned.toLocaleString()+' CR</div>')
}
function dialog(html){
 panel.innerHTML=html;if(!panel.open)panel.showModal()
}
function summary(){
 section='summary'
 dialog('<h2>'+['','Daily run','Sprint','Endurance'][cfg.mode]+' complete</h2>'+stats()+'<p>Best with this setup &nbsp; '+(best[recKey()]||0).toLocaleString()+'</p><div class="actions"><button class="primary" id="retry">Retry</button><button id="home">Garage</button></div>')
 $('retry').onclick=()=>drive();$('home').onclick=garage
}
function pause(remote=false){
 if(phase!=='run')return
 if(duo.active&&remote!==true)duo.hold(true)
 state('pause');paused()
}
function paused(){
 section='paused'
 dialog('<h2>Paused</h2>'+stats()+'<button class="wide" id="inspectBody">Inspect &amp; repair body</button><div class="actions"><button id="resume" class="primary">Resume</button><button id="config">Setup</button></div><div class="actions"><button id="restart">Restart</button><button class="primary" id="home">Garage</button></div>')
 $('inspectBody').onclick=inspect
 $('resume').onclick=()=>drive(false);$('config').onclick=setup;$('restart').onclick=()=>drive();$('home').onclick=garage
}
function setup(){
 section='setup'
 const options=[...(phase==='menu'?['density','flow','grip']:[]),...(phase==='menu'||cfg.mode===0?(duo.active?['manual']:['manual','wet']):[]),'camera','quality',...(duo.active?[]:['light']),'units','volume','fps']
 dialog('<h2>Drive setup</h2>'+options.map(k=>'<button class="row" id="o-'+k+'">'+row(k)+'</button>').join('')+
 '<p>Sport responds faster. Street takes longer to change direction and loses steering grip under braking. Flash high beams to request space. A driver needs a clear lane to move.</p>'+
 '<p>WASD or arrows drive · C camera · Z/X look left/right in cockpit · H flash · Q/E down/up · B repair · V inspect damage · M mute · R restart · F fullscreen · Esc pause<br>Controller uses the left stick, triggers, face buttons and bumpers.</p><button id="back" class="primary wide">Done</button>')
 for(let k of options)$('o-'+k).onclick=e=>{cycle(k,e.shiftKey?-1:1);e.currentTarget.innerHTML=row(k)}
 $('back').onclick=back
}
function rooms(){
 section='room'
 dialog('<h2>Drive together</h2><p>Pick a car first. The host sets the district, sky, weather and traffic. Both cars can collide. Repair your own car for free. Your partner sees your pilot tag, rank and score.</p><button id="create" class="wide primary">Create room</button><p>Or join with a room code</p><input id="code" placeholder="7 letters or digits" spellcheck="false" maxlength="7" autocomplete="off" aria-label="Room code"><div class="actions"><button id="cancel">Back</button><button id="join" class="primary">Join</button></div><p id="status">Two drivers · Direct WebRTC connection via PeerJS</p>')
 $('cancel').onclick=back
 $('create').onclick=()=>connect(true)
 $('join').onclick=()=>connect(false)
 $('code').onkeydown=e=>{if(e.key==='Enter')connect(false)}
}
function connect(host){
 const code=host?roomCode():$('code').value.trim().toUpperCase()
 if(!/^[A-HJ-NP-Z2-9]{7}$/.test(code)){$('status').textContent='Enter the seven characters from the host.';return}
 audio.start()
 dialog('<h2>'+(host?'Your room':'Joining room')+'</h2><input readonly aria-label="Room code" id="code"><p id="status">Connecting…</p><div class="actions"><button id="cancel">Leave</button><button id="copy" class="primary">Copy code</button></div>')
 $('code').value=code;$('cancel').onclick=back
 $('copy').onclick=async()=>{const button=$('copy');$('code').select();try{await navigator.clipboard.writeText(code);button.textContent='Copied'}catch{button.textContent='Select and copy'}}
 try{duo.open(code,host)}catch{duo.fail('Could not start WebRTC. Check your browser settings.')}
}
$('online').onclick=rooms
$('career').onclick=$('balance').onclick=()=>{
 section='career'
 panel.classList.add('career')
 standings(panel,career,cfg.mode,pack=>{
  const [,,,bodyColor,accent,rimColor,caliper,finish,rims,design]=pack
  Object.assign(cfg,{paint:-1,bodyColor,accent,rimColor,caliper,finish,rims,design})
  road.rebuild();trim(false);road.angle=2.24;road.zoom=1.1;road.lift=.33;save();updateMenu()
 },back)
}
function back(){
 if(section==='career'){panel.close();panel.classList.remove('career');section='menu';updateMenu();return}
 if(section==='room'){duo.close();section='menu';panel.close();return}
 if(section==='choice'){panel.close();section='menu'}
 else if(section==='setup'){if(phase==='pause')paused();else panel.close()}
 else if(phase==='result')garage()
 else if(phase==='pause')drive(false)
}
panel.oncancel=e=>{e.preventDefault();back()}
function choose(key){
 section='choice'
 dialog('<h2>'+settings[key][0]+'</h2><div id="choices"></div><button class="wide" id="return">Cancel</button>')
 $('return').onclick=back
 settings[key].slice(1).forEach((name,i)=>{
  const item=document.createElement('button')
  if(i===cfg[key])item.className='picked'
  if(key==='wet'||key==='start'){
   const pic=new Image();pic.alt='';pic.src='drive/'+key+i+'.jpg';item.append(pic)
  }
  item.append(document.createTextNode(name));item.onclick=()=>{cycle(key,i-cfg[key]);back()}
  $('choices').append(item)
 })
}
for(let k of ['wet','start','density','mode'])$(k).onclick=()=>choose(k)
$('drive').onclick=()=>drive();$('setup').onclick=setup;$('pause').onclick=pause
function mute(){cfg.volume=cfg.volume?0:3;save();updateMenu();if(phase==='run')popup(cfg.volume?'SOUND ON':'MUTED',.65)}
$('sound').onclick=mute
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await body.requestFullscreen()}catch{}}
function action(code){
 if(phase==='load')return
 if(panel.open){
  if(code==='Escape')back()
  else if(code==='Enter'&&phase==='pause'&&section==='paused')drive(false)
  else if(code==='Enter'&&phase==='result')drive()
  return
 }
 if(phase==='inspect'){
  if(code==='KeyB')repair()
  if(code==='Escape'||code==='KeyV'||code==='Enter')drive(false)
  return
 }
 if(code==='KeyM')mute()
 if(code==='KeyF')$('full').click()
 if(phase==='menu'){
  if(code==='KeyL')$('career').click()
  if(code==='Escape')trim(false)
  if(['Enter','Space'].includes(code))drive()
  if(code==='ArrowRight'||code==='ArrowLeft'){cycle('car',code==='ArrowRight'?1:-1);if(body.dataset.trim==='yes')trim(true)}
  return
 }
 if(phase!=='run')return
 switch(code){
  case 'KeyC':cycle('camera');popup(label('camera').toUpperCase(),.7);break
  case 'KeyH':if(duo.active&&!duo.host){d.flash=.5;duo.send({beam:true,epoch:duo.epoch})}else d.beams();break
  case 'KeyE':case 'KeyQ':if(cfg.manual)d.shiftGear(code==='KeyE'?1:-1);else popup('AUTOMATIC',.55);break
  case 'Escape':case 'KeyP':pause();break
  case 'KeyB':repair();break
  case 'KeyV':inspect();break
  case 'KeyR':drive();break
 }
}
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(panel.open&&e.code!=='Escape')return
 if(phase==='inspect'&&document.activeElement.matches('button:focus-visible')&&['Enter','Space'].includes(e.code))return
 if(!panel.open&&phase==='menu'&&document.activeElement.matches('a:focus-visible,button:focus-visible')&&['Enter','Space'].includes(e.code))return
 if(['Space','Escape','Enter','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 if(!e.repeat)action(e.code)
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
for(let el of $('touch').children){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(el.dataset.key)keys.add(el.dataset.key);else action(el.dataset.action)}
 el.onlostpointercapture=()=>keys.delete(el.dataset.key)
}
let lastBtns=[]
function controls(){
 const p=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.mapping==='standard')
 if(p){
  const binds={0:'KeyH',2:'KeyC',3:'KeyB',4:'KeyQ',5:'KeyE',9:phase==='run'?'Escape':'Enter'}
  for(let i in binds)if(p.buttons[i]?.pressed&&!lastBtns[i])action(binds[i])
  lastBtns=p.buttons.map(b=>b.pressed)
 }else lastBtns=[]
 const axis=p?.axes[0]||0
 return {gas:keys.has('KeyW')||keys.has('ArrowUp')?1:p?.buttons[7]?.value||0,
 brake:keys.has('KeyS')||keys.has('ArrowDown')||keys.has('Space')?1:p?.buttons[6]?.value||0,
 steer:clamp((keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft'))+Math.sign(axis)*clamp((Math.abs(axis)-.105)/.895)**1.4,-1,1)}
}
const radar=$('map').getContext('2d')
function hud(){
 $('checkBody').hidden=!d.damage
 const c=radar
 c.clearRect(0,0,218,240);c.fillStyle='#060d19a6';c.beginPath();c.roundRect(8,5,202,228,30);c.fill()
 c.fillStyle='#e5efff37'
 for(let i=0;i<5;i++)c.fillRect(21+44*i,21,1.8,196)
 for(let t of d.traffic){
  let y=166-(t.s-d.s)*1.38
  if(y<20||y>213)continue
  c.fillStyle=t.brake?'#ff755b':'#e9f4ff';c.fillRect(102+11.056*t.x,y-10,13,21)
 }
 c.fillStyle='#ff5138';c.beginPath();let x=109+11.056*d.x
 c.moveTo(x,151);c.lineTo(x-11,178);c.lineTo(x,174);c.lineTo(x+11,178);c.fill()
 if(d.remote){
  const t=d.remote,gap=t.s-d.s
  c.fillStyle='#6bc5ff';c.fillRect(101+11.056*t.x,clamp(155-gap*1.38,15,198),16,25)
  $('signal').textContent=(duo.profile?handle(duo.profile[0])+'  ·  '+t.points.toLocaleString()+' pts':specs[t.model].name)+'   ·   '+(gap>=0?'+':'')+Math.round(gap)+' m   ·   '+Math.round(duo.ping)+' ms'
 }else $('signal').textContent=''
 $('where').textContent=districts[zone(d.s)]
 $('dist').textContent=((d.s-d.start)/1000).toFixed(2)+' KM   /   '+d.passes+' PASSES'
 const left=Math.max(0,Math.ceil(d.duration-d.age))
 $('challenge').textContent=d.duration?['','DAILY','SPRINT','ENDURANCE'][cfg.mode]+'   '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'FREE DRIVE'
 $('score').textContent=d.points.toLocaleString()
 $('chain').textContent=d.chain?'×'+Number(d.combo.toFixed(2))+'   /   '+d.chain+' CHAIN':'×1   /   READY'
 $('ttl').style.transform='scaleX('+clamp(d.ttl/6.5)+')'
 $('speed').textContent=speed(d.v);$('gear').textContent=d.gear
 $('tach').style.setProperty('--rpm',100-clamp(d.rpm/7700)*100+'%')
 $('pop').style.opacity=+(popUntil>d.age);$('notes').style.opacity=+(d.age<showHint)
 $('stats').textContent=cfg.fps?fps+' FPS  '+road.r.domElement.width+'px':''
}
function loop(t){
 requestAnimationFrame(loop)
 const elapsed=Math.max(0,t-last),dt=Math.min(.1,elapsed/1000)
 if((phase==='menu'||phase==='inspect')&&elapsed<(cfg.quality===1?31:15))return
 last=t
 if(phase==='load'||document.hidden)return
 const input=controls()
 if(phase==='inspect'){road.render(inspection,0,true,t*.001,dt);return}
 if(phase==='pause'||phase==='result'||(panel.open&&section==='career'))return
 if(phase==='run'){
  acc+=dt
  while(acc>=1/100&&phase==='run'){acc-=.01;d.step(.01,input)}
  if(phase!=='run')return
  if(duo.active)duo.tick(dt)
  if(t-previous>20){audio.tick(d,cfg.volume*.25,cfg.camera===1);previous=t}
  d.look+=((cfg.camera===1?Number(keys.has('KeyX'))-Number(keys.has('KeyZ')):0)-d.look)*(1-Math.exp(-9*dt))
  if(t-lastStamp>26){hud();lastStamp=t}
  if(window.bench)frameTimes.push(elapsed);frames++
  if(t-timer>=1100){
   fps=Math.round(frames*1000/(t-timer));timer=t;frames=0
   if(cfg.quality!==2){
    slow=fps<(cfg.quality===1?55:49)?Math.max(1,slow+1):fps>=58?Math.min(-1,slow-1):0
    let s=road.scale
    if(slow>=2||slow<=-8){
     road.scale=clamp(s+(slow>0?-.125:.0625),cfg.quality===1?.62:.5,1);slow=0
     if(s!==road.scale)road.resize()
    }
   }
  }
 }
 storm.draw(dt,d,phase==='menu',cfg.camera,cfg)
 road.render(d,cfg.camera,phase==='menu',t*.001,dt)
}
async function boot(){
 try{
  road=new Road($('game'),cfg);d=new Drive(cfg,event);await road.ready
  window.addEventListener('contextmenu',e=>{if(e.target===$('game'))e.preventDefault()})
  addEventListener('resize',()=>{road.resize()})
  road.cabin.rain=storm
  road.cabin.build(d)
  duo=new Duo(d,{
   profile:()=>[career.driver,career.rank],
   rival:(driver,rank,car,points)=>career.rival(driver,rank,car,points),
   start(){drive(true,true)},
   restore(s){restoreRoad=s},
   hold(on){if(on)pause(true);else if(phase==='pause'||phase==='inspect')drive(false,true)},
   status(s){if($('status')&&panel.open)$('status').textContent=s;else popup(s)},
   lost(s){if(phase==='menu'){rooms();$('status').textContent=s}else{popup(s,3);$('signal').textContent='';if(phase==='pause'){$('panel').querySelector('h2').textContent='Driver left · Solo'}}}
  })
  addEventListener('pagehide',()=>duo.close())
  if(location.search.includes('bench'))window.bench={career,duo,road,d,cfg,frameTimes:()=>frameTimes,phase:()=>phase,audio}
  road.render(d,cfg.camera,true,0,0);state('menu');updateMenu();requestAnimationFrame(loop)
 }catch(e){
  console.error(e)
  $('loading').innerHTML='The 3D renderer could not start. Check WebGL 2 and reload.<br><a href="classic.html">Open the classic game</a>'
 }
}
boot()
