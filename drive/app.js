import {wrapPanel,readWrap} from './vinyl.js'
import {highwayMap} from './radar.js'
import {Race,format as lapTime} from './race.js'
import {dial,award,arrow} from './instruments.js'
import {Requests} from './requests.js'
import {pauseSheet,settingsUI,panelPad,menuAction} from './menus.js'
import {carStyles,displayCars,nextCar} from './fleet.js'
import {Budget,present,sustainedRate,measuredWindow} from './pacing.js'
import {musicSheet,radioChoices,dockPlayer,fromPlaylist,engineLevel,otherTab,externalListening} from './playlist.js'
import {radioMenu,stopRadio,toggleRadio,nextSong,playerState,closeMusic} from './radio.js'
import {search} from './match.js'
import {Steering} from './input.js'
import {driverNames} from './tags.js'
import {driverPic,portraitSheet,bindPortraits} from './portraits.js'
import {Live,validName} from './live.js'
import {Career,ranks} from './career.js'
import {standings} from './standings.js'
let storage
try{storage=localStorage}catch{}
const career=new Career(storage)
import {paintPanel,tabButton,upgradePanel} from './workshop.js'
import {buildStats} from './upgrades.js'
import {mass} from './contact.js'
import {Duo,roomCode,parseRoom} from './duo.js'
import {badge} from './marks.js'
import {Storm} from './weather.js'
import {Drive,clamp,districts,zone,specs,mod} from './sim.js'
import {Road} from './world.js'
import {Motor} from './audio.js'
import {Lounge} from './lounge.js'
import {toast,wallet,warmPrizes} from './wallet.js'
import {prizeName,prizeDetail} from './prizes.js'
import {finishes} from './mesh.js'
const $=id=>document.getElementById(id),body=document.body
const live=new Live(career,$('onlineCount'))
function showProfile(){
 $('profile').innerHTML=driverPic(live.picture)
 $('profile').title=(live.name?live.name+' · ':'')+'Change profile picture (G)'
}
showProfile()
body.style.setProperty('--chrome','url("'+(window.media?.['drive/chrome.webp']||new URL('drive/chrome.webp',document.baseURI).href)+'")')
const defaults={menuFx:2,lounge:1,graphics:readWrap(),invites:0,lyrics:0,flip:0x5bcade,projection:0,upholstery:-1,launch:0,tipFinish:1,flameColor:0xff813d,flames:1,plume:100,polish:1,fiber:0,tips:0x8b959f,smoke:0xe1e5ed,cloud:1,lamps:0,logo:-1,logoScale:100,wrapScale:100,start:0,mode:0,car:10,paint:-1,finish:0,design:0,rims:3,caliper:0x90969d,wing:0,insignia:1,tint:1,bodyColor:0x181e28,accent:0xc9d1dc,rimColor:0x999fa8,quality:0,grip:0,flow:1,density:1,camera:0,manual:0,wet:1,light:0,units:0,volume:3,fps:0}
if(/CrOS/.test(navigator.userAgent))defaults.quality=1
const cfg={...defaults},best={}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('yeshesi.settings')));Object.assign(best,JSON.parse(localStorage.getItem('yeshesi.records')))}catch{}
let duo,requests,restoreRoad,presets={}
try{presets=JSON.parse(localStorage.getItem('yeshesi.builds'))||{}}catch{}
const parts=['graphics','flip','upholstery','tipFinish','flameColor','flames','plume','polish','fiber','tips','smoke','cloud','lamps','logo','logoScale','wrapScale','caliper','insignia','bodyColor','accent','rimColor','rims','wing','tint','finish','design','paint']
let portrait,portraitCar=-1,portraitDirty=true
const save=()=>{if(body.dataset.state==='menu')portraitDirty=true;try{presets[cfg.car]=Object.fromEntries(parts.map(k=>[k,cfg[k]]));localStorage.setItem('yeshesi.builds',JSON.stringify(presets));localStorage.setItem('yeshesi.settings',JSON.stringify({...cfg,...restoreRoad,...duo?.saved,upgrades:undefined}));localStorage.setItem('yeshesi.records',JSON.stringify(best))}catch{}}
const settings={
 lounge:['Garage music','Off','Low','Medium','High'],menuFx:['Menu effects','Off','Low','Medium','High'],
 invites:['Join requests','Ask me','Off'],lyrics:['Music display','Both','Corner','Cockpit'],
 insignia:['Badges','Off','Factory','Signature','Blackout'],wing:['Spoiler','None','Ducktail','Track wing'],design:['Livery','Solid','Twin stripe','Wave','Offset','Slashes','Pinstripe','Checkered','Asymmetric','Rising belt','Ripples'],
 launch:['Free drive start','Rolling','Standing'],tipFinish:['Pipe finish','Satin','Chrome','Burnt titanium'],flames:['Backfire','Off','Short','Long'],polish:['Rim surface','Brushed','Polished','Mirror'],fiber:['Carbon fiber','Off','Hood','Roof','Wing','Hood + wing','Full kit','Full body'],lamps:['Headlights','Neutral LED','Warm white','Ice blue','Amber'],cloud:['Tire smoke','Off','Light','Dense'],
 finish:['Finish','Clear coat','Satin','Chrome','Metallic','Pearl','Color shift'],tint:['Window tint','Light','Smoke','Deep'],
 rims:['Wheel design','Five spoke','Turbine','Split seven','Mesh','Track six','Split five','Factory'],
 mode:['Event','Free drive','Daily 90 s','Sprint 3 min','Endurance 10 min','Cruise'],
 start:['District',...districts.map(s=>s.toLowerCase().replace(/\b\w/g,x=>x.toUpperCase()))],
 car:['Car',...specs.map(x=>x.name)],quality:['Graphics','Adaptive','Chromebook','High'],
 grip:['Handling','Sport','Street'],flow:['Traffic speed','Relaxed','Normal','Fast'],
 density:['Traffic','Light','Regular','Rush hour','Empty'],camera:['Camera','Chase','Cockpit','Hood','Overlook'],
 manual:['Transmission','Automatic','Manual'],wet:['Weather','Dry','Wet','Rain','Coastal fog','Storm'],light:['Sky','Blue hour','Midnight','Daylight'],
 projection:['Windshield speed','On turns','Always','Off'],units:['Speed','MPH','KM/H'],volume:['Volume','Off','25%','50%','75%','100%'],fps:['Frame counter','Hidden','Show']
}
for(let [k,s] of Object.entries(settings))if(!s[1+cfg[k]])cfg[k]=defaults[k]
career.catchUp(cfg.car)
cfg.upgrades=career.build(cfg.car).fitted
cfg.graphics=readWrap(cfg.graphics)
let shownKeys=false
let race,road,d,phase='load',section='menu',last=0,timer=0,worst=0,acc=0,popUntil=0,showHint=0,lastStamp=0,frames=0,fps=0,previous=0,frameTimes=[]
const budget=new Budget()
const storm=new Storm($('rain'))
const wheelInput=new Steering()
const keys=new Set(),audio=new Motor(),panel=$('panel')
audio.mix=engineLevel
const lounge=new Lounge(audio,cfg,()=>{
 return !!live.name&&!externalListening()&&!fromPlaylist()&&playerState().paused
})
const speed=v=>Math.round(v*(cfg.units?3.6:2.23694))
const label=k=>k==='rims'&&cfg.car===15&&cfg.rims>=4?['Aero shield','Trail split'][cfg.rims-4]:k==='finish'&&cfg.car===15&&cfg.finish===1?'Brushed steel':k==='insignia'&&(cfg.car===6||cfg.car===9)?['Off','Factory','Quarter vinyl','Blackout'][cfg.insignia]:k==='wing'&&(cfg.car===3||cfg.car===6||cfg.car===11)?['None','Roof lip','Roof wing'][cfg.wing]:settings[k][cfg[k]+1]
const recKey=()=>cfg.mode?(cfg.mode===1?'daily-'+Math.floor(Date.now()/86400000):'event-'+cfg.mode)+'-'+[cfg.car,cfg.grip,cfg.density,cfg.flow,cfg.start,cfg.wet,cfg.manual].join('.'):'free'
function record(){
 if(duo?.active||duo?.saved||restoreRoad)return
 const k=recKey()
 if(d.points>(best[k]||0)){best[k]=d.points;save()}
}
function state(value){
 if(section==='music')dockPlayer()
 if(value!=='menu')road?.installation?.clear(true)
 if(value!=='menu'&&road?.studioView)studio(0)
 phase=value;body.dataset.state=value;keys.clear();wheelInput.clear();acc=0
 if(phase!=='run')audio.mute()
 lounge.state(phase==='menu')
 if(phase!=='run')toast()
 if(panel.open)panel.close()
}
function row(k){return '<span>'+settings[k][0]+'</span>'+label(k)}
function centerCar(){
 const strip=$('cars'),el=strip.querySelector('.active')
 if(!el||!el.offsetWidth)return
 const dx=el.getBoundingClientRect().left-strip.getBoundingClientRect().left
 strip.scrollLeft+=dx+(el.offsetWidth-strip.clientWidth)*.5
}
// When there is no room for the footer, keep the very same button,
// listeners and focus order beside the title.
const shortMenu=matchMedia('(max-width:1050px), (max-height:670px)')
function balanceSpot(){
 const b=$('balance')
 if(shortMenu.matches)document.querySelector('header .brand').append(b)
 else $('smallprint').insertBefore(b,$('record'))
}
shortMenu.addEventListener('change',balanceSpot)
balanceSpot()
function updateMenu(){
 const spec=buildStats(cfg.upgrades,cfg.car)
 body.dataset.newFleet=cfg.car>=6?'yes':'no'
 if(road?.studioView&&cfg.car<6)studio(0)
 for(const k of ['mode','start','density','wet'])$(k).innerHTML=row(k)
 $('chassis').textContent=String(cfg.car+1).padStart(2,'0')+'    /    '+carStyles[cfg.car]
 const mark=$('crest').getContext('2d')
 mark.clearRect(0,0,144,144);badge(mark,cfg.car,144)
 $('specname').textContent=specs[cfg.car].name
 $('numbers').innerHTML='<div><b>'+spec.horsepower+'</b><small>HP</small></div><div><b>'+Math.round(mass[cfg.car]*spec.weight)+'</b><small>KG</small></div><div><b>'+[6,8,4,8,6,8,8,8,8,8,6,8,6,16,3,3,8,8,8][cfg.car]+'</b><small>'+(specs[cfg.car].ev?'Motors':'Cylinders')+'</small></div>'
 displayCars(cfg,i=>cycle('car',i-cfg.car),centerCar)
 $('specinfo').textContent=specs[cfg.car].label+'  ·  '+speed(specs[cfg.car].limit*spec.speed)+' '+label('units')
 body.dataset.cruise=cfg.mode===4?'yes':'no'
 $('record').textContent=cfg.mode===4?'UNSCORED':'Personal best    /    '+(best[recKey()]||0).toLocaleString()
 wallet($('balance'),career.credits,ranks[career.rank])
 const notice=$('seeWinnings')
 notice.hidden=!career.unseen
 if(career.unseen){
  const fresh=career.prizes.slice(-career.unseen),one=fresh.at(-1)
  notice.textContent=(fresh.length===1?prizeName(one)+' unlocked':fresh.length+' items unlocked')+'  ·  View rewards'
  notice.title=fresh.slice(-3).map(prizeName).join(' · ')
 }
 $('balance').title='Rewards and collection'+(career.unseen?' · '+career.unseen+' new':'')
 $('balance').setAttribute('aria-label',$('balance').title+' · '+$('balance').getAttribute('aria-label'))
 for(const id of ['balance','career']){
  const el=$(id)
  if(career.unseen)el.dataset.new=career.unseen
  else delete el.dataset.new
 }
 if($('workshopBalance'))wallet($('workshopBalance'),career.credits)
 $('sound').textContent=cfg.volume?'Sound on':'Sound off'
 $('colors').innerHTML=finishes.map((c,i)=>'<button style="--p:#'+c.toString(16).padStart(6,'0')+'" aria-label="'+['Silver','Graphite','Red','Blue','White'][i]+'" class="'+(cfg.paint===i?'active':'')+'"></button>').join('')
 Array.from($('colors').children).forEach((el,i)=>el.onclick=()=>{cfg.paint=i;cfg.bodyColor=finishes[i];save();updateMenu()})
 body.dataset.lyrics=cfg.lyrics;body.dataset.camera=cfg.camera;$('unit').textContent=label('units');$('dash').toggleAttribute('data-metric',!!cfg.units)
}
function cycle(k,delta=1){
 cfg[k]=mod(cfg[k]+delta,k==='rims'&&(cfg.car<6||cfg.car===15)?6:settings[k].length-1)
 if(k==='car'){
  applyBuild(false)
  $('specname').animate([{opacity:.1,filter:'blur(4px)',transform:'translateY(5px)'},{opacity:1,filter:'blur(0px)',transform:'none'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'})
 }
 if(k==='insignia')road.aimView={angle:1.48,zoom:1.08,lift:.02}
 if(k==='wing'||k==='rims')road.rebuild()
 if(k==='volume'||k==='menuFx'||k==='lounge'){
  lounge.unlock();lounge.refresh();lounge.play('tap')
 }else if(section==='setup')lounge.play('tap')
 if(k==='quality'){budget.reset();road.scale=1;road.economy=false;road.resize()}
 if(['car','start','density','flow','mode'].includes(k))d.reset()


 save();updateMenu()
}
function popup(msg,seconds=1.12){
 award($('pop'),msg);popUntil=d.age+seconds
}
function event(type,a,b,c){
 audio.event(type,a,b,c)
 if(type==='trafficHit')duo?.trafficHit(a,b,c)
 if(type==='hit')popup('CONTACT   /   CHAIN LOST')
 if(type==='repair')popup('BODY REPAIRED',1)
 if(type==='score'){
  const tier=career.rank,pay=career.score(a,d.points,cfg.car,d.chain);live.sync()
  if(career.bonus||career.won.length)toast(career.goalName,career.bonus,career.won)
  if(tier!==career.rank||career.bonus||career.won.length)lounge.play(tier!==career.rank?'rank':'earn')
  const title=(a==='PASS'?'NEAR PASS':a)+'   +'+b.toLocaleString('en-US')
  const payout='+'+pay.toLocaleString('en-US')+' CR'
  const detail=tier!==career.rank?ranks[career.rank].toUpperCase()+' ↑':a==='PASS'?'':Math.max(0,c).toFixed(2)+' m'
  popup([title,detail,payout].filter(Boolean).join('   ·   '));record()
 }
 if(type==='yield')popup(a>0?'SIGNAL   →':'←   SIGNAL',.88)
 if(type==='flash')popup('HIGH BEAMS',.66)
 if(type==='finish'){career.finish(cfg.car);live.sync();record();state('result');summary()}
}
function applyBuild(reset){
 cfg.upgrades=career.build(cfg.car).fitted
 const standard={...defaults,caliper:[0xd7dae1,0xf34927,0xc4422a,0xabb2c3,0xd65831,0x5b6068,0xffed00,0xe91e11,0xe62721,0x9b151a,0xe8bb36,0xcc3729,0xf17a26,0x4786cd,0xca3a33,0x42474b,0xdd7523,0xaec1dd,0xc33025][cfg.car],insignia:1,paint:3,tint:0,bodyColor:0x2c69be,rimColor:0xcdd4de,accent:0xeff4ff,...[{}, {bodyColor:0xc32b34,paint:2,rims:0,wing:2,design:3}, {bodyColor:0xeeeae3,paint:4,rims:1,wing:0,accent:0xd4271a},{bodyColor:0x26303e,paint:1,rims:3,wing:1},{bodyColor:0xefede6,paint:4,rims:0,wing:0,accent:0xca3c21},{bodyColor:0xb43a1d,paint:2,rims:0,wing:0,design:1,accent:0x121212},{bodyColor:0x545962,paint:-1,rims:2,rimColor:0x34363c,wing:1,insignia:2,tint:1,accent:0xffed00},{bodyColor:0xf26019,paint:-1,rims:1,rimColor:0x2e3239,wing:2,accent:0xd21d13},{bodyColor:0xe22114,paint:-1,rims:2,rimColor:0x535967,wing:1,accent:0xd42918},{bodyColor:0xe31018,paint:-1,tint:1,insignia:2,rims:2,rimColor:0x373941,wing:1,accent:0x151618},{paint:-1,bodyColor:0x181e28,wing:0,rims:3,rimColor:0x989a9e},{paint:-1,bodyColor:0x20453f,wing:1,rims:5,rimColor:0xb9c0ca,tint:1},{paint:-1,bodyColor:0xb7b9c1,wing:2,rims:4,rimColor:0x353944,fiber:3},{bodyColor:0x1747aa,accent:0x11182a,paint:-1,rims:3,wing:0,polish:2},{bodyColor:0xa80c1d,paint:-1,wing:0,rims:1,rimColor:0x353538},{bodyColor:0xb7bcc3,paint:-1,insignia:0,wing:0,rims:4,rimColor:0x282c30,finish:1,tint:2},{paint:-1,bodyColor:0xbac4cc,wing:0,accent:0x2e3239,rimColor:0x303038,finish:1},{paint:-1,bodyColor:0x1859b2,wing:0,accent:0x1c1e26,rimColor:0x535964,finish:4},{paint:-1,bodyColor:0xe1e3eb,wing:0,accent:0x841e2a,rimColor:0x262b30,finish:4}][cfg.car]}
 if(cfg.car>=6&&cfg.car!==15){
  standard.rims=6
  if(cfg.car===7||cfg.car===12)standard.wing=1
 }
 for(let part of parts)cfg[part]=(!reset&&presets[cfg.car]?presets[cfg.car][part]:null)??standard[part]
 cfg.graphics=readWrap(cfg.graphics)
 road.rebuild()
 if(road.cabin.last!==cfg.car)road.cabin.build(d)
}
function focusWheel(value){
 road.wheelView=value
 $('wheelView').textContent=value?'Full car':'Inspect wheels'
}
$('wheelView').onclick=()=>focusWheel(!road.wheelView)
$('lampView').onclick=()=>{
 road.previewLightsOff=!road.previewLightsOff
 $('lampView').textContent=road.previewLightsOff?'Lights off':'Lights on'
 $('lampView').setAttribute('aria-pressed',String(!road.previewLightsOff))
}
const leatherColors=[['Factory',-1],['Graphite',0x30323a],['Chalk',0xefece3],['Tobacco',0xbb7041],['Oxblood',0x902b2d],['Baltic blue',0x2d5480]]
function seatColor(tone){
 cfg.upholstery=tone;save();showInserts()
}
function stepColor(delta){
 const i=leatherColors.findIndex(([,value])=>value===cfg.upholstery)
 const next=mod(i+delta,leatherColors.length)
 seatColor(leatherColors[next][1])
 $('seatSwatches').children[next].focus({preventScroll:true})
}
function showInserts(){
 for(const b of $('seatSwatches').querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.dataset.tone===cfg.upholstery))
}
for(const [name,tone] of leatherColors){
 const button=document.createElement('button')
 button.dataset.tone=tone;button.title=name;button.setAttribute('aria-label',name+' seat inserts')
 if(tone<0)button.textContent=name
 else button.style.setProperty('--hide','#'+tone.toString(16).padStart(6,'0'))
 button.onclick=()=>seatColor(tone);$('seatSwatches').append(button)
}
let studioFocus=null,wasWheel=false
function studio(mode){
 const on=!!mode
 if(on&&!road.studioView){
  studioFocus=document.activeElement;wasWheel=road.wheelView;focusWheel(false)
 }
 if(road.studioView&&!on)focusWheel(wasWheel&&body.dataset.trim==='yes')
 road.studioView=mode
 road.seatRaise=road.seatPan=0;road.seatZoom=1;road.lastCapture=-10
 body.dataset.studio=String(mode)
 $('seatLook').setAttribute('aria-pressed',String(mode===1))
 $('dashLook').setAttribute('aria-pressed',String(mode===2))
 $('seatCar').textContent=specs[cfg.car].name
 if(on){
  clearTimeout(newsTimer);$('preview').hidden=true;showInserts()
  if(!$('cabinView').contains(document.activeElement))$('seatBack').focus({preventScroll:true})
  else if(mode===2&&$('seatSwatches').contains(document.activeElement))$('dashLook').focus({preventScroll:true})
 }else if(studioFocus?.isConnected){
  studioFocus.focus({preventScroll:true});studioFocus=null
 }
 if(!road.motion.matches)$('game').animate([{opacity:.31,filter:'blur(4px)'},{opacity:1,filter:'blur(0px)'}],{duration:305,easing:'cubic-bezier(.22,1,.36,1)'})
}
function studioStep(delta){
 const n=6+mod(cfg.car-6+delta,specs.length-6)
 cycle('car',n-cfg.car);studio(road.studioView)
}
$('seatPrev').onclick=()=>studioStep(-1)
$('seatNext').onclick=()=>studioStep(1)
$('interiorView').onclick=$('seatLook').onclick=()=>studio(1)
$('dashLook').onclick=()=>studio(2)
$('seatBack').onclick=()=>studio(0)
let group=4,undoBuild=null
const rememberLooks=()=>({car:cfg.car,...Object.fromEntries(parts.map(key=>[key,cfg[key]]))})
function paintInfo(charge=0){
 $('workshopName').textContent=specs[cfg.car].name
 $('workshopMark').textContent=cfg.car<9?'0'+(cfg.car+1)+'   /   Workshop':(cfg.car+1)+'   /   Workshop'
 $('workshopDetail').textContent=group===5?buildStats(cfg.upgrades,cfg.car).horsepower+' HP   ·   '+Math.round(mass[cfg.car]*buildStats(cfg.upgrades,cfg.car).weight)+' kg':label('finish')+'   ·   '+hex(cfg.bodyColor).toUpperCase()
 wallet($('workshopBalance'),career.credits,'',charge)
}
const hex=v=>'#'+v.toString(16).padStart(6,'0')
const colors={flameColor:'Flame color',bodyColor:'Paint',accent:'Graphics',logo:'Logo color',rimColor:'Wheel finish',caliper:'Calipers',tips:'Exhaust tips',smoke:'Smoke color'}
const scales={plume:['Smoke size',60,165],wrapScale:['Pattern size',50,160],logoScale:['Logo size',45,122]}
const pages=[
 ['Body',['fiber','wing','tint','lamps'],2.36,.95,.23],
 ['Graphics',['design','accent','wrapScale','insignia','logo','logoScale'],1.49,1.08,.01],
 ['Wheels',['rims','polish','rimColor','caliper'],1.17,1,.05],
 ['Exhaust',['tips','tipFinish','flames','flameColor','cloud','smoke','plume'],.49,.97,-.43],
 ['Paint',[],2.24,.917,.233],
 ['Upgrades',[],.61,.933,.09]
]
function trim(show,prize){
 if(!show||group!==5)road.installation.clear()
 if(road?.studioView)studio(0)
 road.previewLightsOff=false
 $('lampView').textContent='Lights on'
 $('lampView').setAttribute('aria-pressed','true')
 body.dataset.fleet='no'
 focusWheel(false)
 road.aimView=null;road.previewFire=false;road.previewSmoke=false
 body.dataset.trim=show?'yes':'no'
 $('mainTab').classList.toggle('chosen',!show);$('styleTab').classList.toggle('chosen',show)
 if(!show){undoBuild=null;return}
 if(!undoBuild||undoBuild.car!==cfg.car)undoBuild=rememberLooks()
 body.dataset.part=pages[group][0]
 const [,baseList,angle,zoom,lift]=pages[group]
 const list=specs[cfg.car].ev&&group===3?['cloud','smoke','plume']:baseList
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)Object.assign(road,{angle,zoom,lift})
 else road.aimView={angle,zoom,lift}
 if(group===2)focusWheel(true)
 road.previewSmoke=group===3;road.previewFire=group===3
 const ui=$('custom')
 ui.innerHTML='<div class="partTabs">'+[4,0,1,2,3,5].map(i=>tabButton(i===3&&specs[cfg.car].ev?'Smoke':pages[i][0],i,group)).join('')+'</div><div class="parts"></div>'+
 '<div class="actions">'+(group===5?'<button id="workshopBalance" title="View rewards"></button>':'<button id="undoCustom" aria-label="Undo session changes" title="Revert to the look you came in with">Revert</button><button id="resetCustom">Factory</button>')+'<button id="trimDone" class="primary">Done</button></div>'
 paintInfo()
 if($('workshopBalance'))$('workshopBalance').onclick=()=>$('balance').click()
 for(const b of ui.querySelectorAll('[data-page]'))b.onclick=()=>{group=+b.dataset.page;trim(true);ui.querySelector('[data-page="'+group+'"]').focus({preventScroll:true})}
 const target=ui.querySelector('.parts')
 if(group===4)paintPanel(target,cfg,()=>{save();paintInfo()})
 if(group===5)upgradePanel(target,cfg,career,(charge,key)=>{
  if(charge)lounge.play('buy')
  d.reset()
  // Only the active wing changes exterior geometry. Tire and rotor
  // upgrades are uniforms, the other parts live in the drivetrain.
  if(key==='aero')road.rebuild()
  save();updateMenu();paintInfo(charge)
 },(title,key,choice,current,removed)=>{
  $('workshopMark').textContent=title
  const toggle=$('partView'),replay=$('replayPart')
  const show=(full,compare)=>{
   toggle.setAttribute('aria-pressed',String(!full))
   toggle.textContent=full?'View part':'Full car'
   if(full)road.installation.clear()
   else road.installation.show(key,choice,current,compare)
  }
  show(false,removed)
  toggle.onclick=()=>show(road.installation.active)
  replay.onclick=()=>show(false,removed??current)
 },prize)
 const tones=group===2?[0xffffff,0xb4c0d4,0x6b7078,0x202329,0xaa7347,0xeabb78,0x9f352c,0x215797,0x485d4f]:[0xffffff,0x9ca4ac,0x282a31,0x0f121a,0xd51a28,0xe87925,0xf5d140,0x155896,0x76c4db]
 function control(k,host=target){
  const el=document.createElement('div')
  host.append(el)
  if(colors[k]){
   const color=hex(cfg[k]<0?cfg.accent:cfg[k])
   el.className='paintControl'
   el.innerHTML='<label for="clr'+k+'">'+colors[k]+'</label><div class="swatches">'+tones.map(t=>'<button style="--sw:'+hex(t)+'" aria-label="'+colors[k]+' '+hex(t)+'" data-ink="'+t+'"></button>').join('')+'<input id="clr'+k+'" type="color" title="Custom color" value="'+color+'"></div>'
   const input=$('clr'+k)
   input.oninput=()=>{
    cfg[k]=parseInt(input.value.slice(1),16)
    if(k==='bodyColor')cfg.paint=-1
    if(k==='tips'){road.previewSmoke=false;road.previewFire=false}
    if(k==='flameColor'){road.previewSmoke=false;road.previewFire=true}
    if(k==='smoke')road.previewSmoke=true
    if(k==='accent'&&cfg.logo<0)$('clrlogo').value=input.value
    if(k==='logo'&&(cfg.insignia===0||cfg.insignia===3)){cfg.insignia=2;$('triminsignia').textContent=label('insignia')}
    save()
   }
   for(const b of el.querySelectorAll('button'))b.onclick=()=>{input.value=hex(+b.dataset.ink);input.oninput()}
  }else if(scales[k]){
   const [name,min,max]=scales[k]
   el.className='slide'
   el.innerHTML='<label for="'+k+'">'+name+'</label><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" value="'+cfg[k]+'"><output>'+cfg[k]+'%</output>'
   if(k==='logoScale')$(k).onchange=()=>road.rebuild()
   $(k).oninput=e=>{cfg[k]=+e.target.value;if(k==='plume')road.previewSmoke=true;el.lastChild.textContent=cfg[k]+'%';save()}
  }else{
   el.className='stepper'
   const name=settings[k][0]
   el.innerHTML='<span>'+name+'</span><button aria-label="Previous '+name+'">‹</button><button id="trim'+k+'" aria-label="Change '+name+'">'+label(k)+'</button><button aria-label="Next '+name+'">›</button>'
   Array.from(el.querySelectorAll('button')).forEach((b,i)=>b.onclick=()=>{
    cycle(k,i===0?-1:1);$('trim'+k).textContent=label(k)
    if(k==='rims'||k==='polish')focusWheel(true)
    if(k==='lamps')road.aimView={angle:2.78,lift:.03,zoom:.89}
    if(k==='cloud')road.previewSmoke=true
    if(k==='flames'){road.previewSmoke=false;road.previewFire=true}
    if(k==='fiber')road.aimView={angle:cfg.fiber===3?.61:2.58,lift:1.87,zoom:.98}
    if(k==='wing')road.aimView={angle:.74,lift:.35,zoom:.98}
   })
  }
 }
 if(group===1){
  const views=[
   {angle:2.51,zoom:.95,lift:1.23},
   {angle:1.57,zoom:.933,lift:-.22},
   {angle:1.57,zoom:.129,lift:cfg.car===15?8.16:6.62},
   {angle:.54,zoom:.923,lift:1.04},
   {angle:-1.57,zoom:.933,lift:-.22}
  ]
  wrapPanel(target,cfg,save,(index,coverage,view)=>{
   focusWheel(false)
   const aim=views[view]||(index===1?{angle:3.14,zoom:.425,lift:2.57,bonnet:true}:index===2?views[1]:coverage===2?views[3]:views[coverage?0:1])
   road.aimView=aim
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)Object.assign(road,{angle:aim.angle,zoom:aim.zoom,lift:aim.lift})
  },details=>list.forEach(key=>control(key,details)),career)
 }else list.forEach(key=>control(key))
 if(group===3)target.insertAdjacentHTML('beforeend',specs[cfg.car].ev?'<small>Electric drive. Tire smoke appears under hard braking or when sliding.</small>':'<small>Hard braking and slides make smoke. Shift or lift at high RPM for flames.</small>')
 if(group!==5){
  $('resetCustom').onclick=()=>{applyBuild(true);save();trim(true);updateMenu()}
  $('undoCustom').onclick=()=>{Object.assign(cfg,undoBuild);road.rebuild();save();trim(true);updateMenu()}
 }
 $('trimDone').onclick=()=>{trim(false);updateMenu()}
 $('garage').scrollTop=0
}

$('edit').onclick=$('styleTab').onclick=()=>{group=4;trim(true)}
$('upgrade').onclick=()=>{group=5;trim(true)}
$('mainTab').onclick=()=>{trim(false);updateMenu()}
$('fleet').onclick=()=>{body.dataset.fleet=body.dataset.fleet==='yes'?'no':'yes';updateMenu()}
$('build').onclick=()=>{group=4;trim(true)}
$('tune').onclick=()=>setup()
$('find').onclick=()=>rooms()
let orbit=null
$('game').style.pointerEvents='auto'
$('game').onpointerdown=e=>{if(phase==='menu'||phase==='inspect'){focusWheel(false);road.aimView=null;orbit=[e.clientX,e.clientY];$('game').setPointerCapture(e.pointerId)}}
$('game').onpointermove=e=>{if(orbit!==null){
 if(road.installation.active){
  const lens=road.installation
  lens.orbit=clamp(lens.orbit+(e.clientX-orbit[0])*.008,-1.36,1.36)
  lens.pitch=clamp(lens.pitch+(e.clientY-orbit[1])*.006,-.41,.7)
  orbit=[e.clientX,e.clientY];return
 }
 if(road.studioView){
  road.seatPan=clamp(road.seatPan+(e.clientX-orbit[0])*.0015,-.36,.36)
  road.seatRaise=clamp(road.seatRaise+(e.clientY-orbit[1])*.0008,-.09,.149)
  orbit=[e.clientX,e.clientY];return
 }
 road.angle+=(e.clientX-orbit[0])*.009;road.lift=clamp(road.lift+(e.clientY-orbit[1])*.01,-.85,3.5);orbit=[e.clientX,e.clientY]}}
$('game').onlostpointercapture=()=>orbit=null
$('game').onwheel=e=>{
 if(road.installation.active){road.installation.dolly=clamp(road.installation.dolly+e.deltaY*.00067,.68,1.52);return}
 if(road.studioView){road.seatZoom=clamp(road.seatZoom+e.deltaY*.00058,.61,1.11);return}
 if(phase==='menu'||phase==='inspect'){road.aimView=null;road.zoom=clamp(road.zoom+e.deltaY*.00068,.73,1.45)}}
function garage(){
 const inRoom=!!(duo.active||duo.saved||restoreRoad)
 duo.close()
 if(restoreRoad){Object.assign(cfg,restoreRoad);restoreRoad=null}
 $('signal').textContent='';driverNames($('driverNames'),road,d)
 trim(false)
 if(!inRoom)record()
 state('menu');d.reset();updateMenu()
 if(pendingFilm)movie()
}
let inspection,cameraBefore
function inspect(){
 road.aimView=null;road.previewFire=false;road.previewSmoke=false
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
 if(!live.name)return registration()
 if(phase==='inspect'){Object.assign(road,cameraBefore);inspection=null;orbit=null}
 if(duo?.active&&!remote){
  if(restart){duo.restart();return}
  duo.hold(false)
 }
 if(phase==='load')return
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
 road.previewSmoke=false;road.aimView=null
 if(restart){record();career.start(cfg.mode,duo.active||!!duo.saved||!!restoreRoad);d.reset();if(cfg.launch&&!duo.active&&cfg.mode===0)Object.assign(d,{v:0,peak:0,gear:1,rpm:d.car.ev?0:940});popUntil=0;road.follow=0;showHint=shownKeys?0:2.4;shownKeys=true}
 audio.start();state('run');updateMenu();last=performance.now();timer=0;frames=0;worst=0;frameTimes=[];budget.start(road,cfg.quality,storage)
 $('notes').textContent='WASD    Drive     /     C    Camera     /     '+(d.kit.tank?'Shift    Boost':'L    Lights')+'     /     H    Flash     /     Esc    Pause'
}
function stats(){
 return '<div class="numbers">'+d.points.toLocaleString()+' pts</div><p>'+d.passes+' passes &nbsp; · &nbsp; '+d.close+' close &nbsp; · &nbsp; '+d.hits+' contacts<br>'+d.cuts+' cuts &nbsp; · &nbsp; '+d.splits+' splits<br>Best chain '+d.bestChain+' &nbsp; · &nbsp; Peak '+speed(d.peak)+' '+label('units')+' &nbsp; · &nbsp; '+((d.s-d.start)/1000).toFixed(2)+' km</p>'+ (career.mode<0?'':'<div class="payout">'+ranks[career.rank]+' &nbsp; · &nbsp; +'+career.gained.toLocaleString()+' XP &nbsp; · &nbsp; +'+career.earned.toLocaleString()+' CR</div>')+(career.runPrizes.length?'<p class="wonLine">Unlocked · '+career.runPrizes.map(prizeName).join(' · ')+'</p>':'')
}
function dialog(html){
 panel.dataset.sheet=section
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
// Keep a small snapshot of the actual build for Pause. Copy the garage
// framebuffer only when the car changes, before WebGL discards it. No
// additional 3D pass, readPixels or image encoding in the driving loop.
function rememberPaint(){
 if(!portraitDirty&&portraitCar===cfg.car)return
 if(body.dataset.trim==='yes'||body.dataset.fleet==='yes'||road.studioView||road.wheelView||
    road.installation.active||road.installation.mix>.035||road.closeUp>.035||road.fleetMix>.025)return
 if(!road.shells[cfg.car]||cfg.graphics.some(([id])=>id&&!road.vinyl.loaded.get(id)?.ready))return
 if(!portrait){
  portrait=document.createElement('canvas')
  portrait.width=560;portrait.height=284
 }
 const frame=$('game'),w=frame.width,h=frame.height,wide=innerWidth/innerHeight>1.2
 const ratio=portrait.width/portrait.height
 const sw=Math.min(w*(wide?.81:.99),h*(cfg.car===15?1.63:1.38)/Math.max(.7,road.zoom))
 const sh=sw/ratio
 const ctx=portrait.getContext('2d',{alpha:false})
 ctx.drawImage(frame,(wide?.595:.5)*w-sw*.5,(wide?.51:.35)*h-sh*.5,sw,sh,0,0,portrait.width,portrait.height)
 portraitCar=cfg.car;portraitDirty=false
}
function paused(){
 section='paused'
 const roomList=duo.saved?'<div class="crew"><div><strong>'+(duo.code.startsWith('m')?'Highway match':'Room '+duo.code)+'</strong><small>'+duo.count+' / 7 drivers</small></div>'+d.remotes.map(o=>{
  const link=duo.host?duo.links.get(o.channel):duo.links.get(duo.channel)
  return '<div><b>'+driverPic(o.picture,o.driver)+o.name+'</b><span>'+specs[o.model].name+'</span><small>'+(o.away?'Paused':o.stale?'Reconnecting':duo.host||o.slot===0?(link?.c.relay?'Relay':'Direct')+' · '+Math.round(link?.ping||0)+' ms':o.points.toLocaleString()+' pts')+'</small></div>'
 }).join('')+(!duo.active?'<small>Open for rejoin</small>':'')+'</div>':''
 dialog(pauseSheet(d,duo,career,speed,label,roomList))
 if(portraitCar===cfg.car&&portrait)$('panel').querySelector('.session img')?.replaceWith(portrait)
 $('pauseMusic').onclick=music
 $('inspectBody').onclick=inspect
 $('resume').onclick=()=>drive(false);$('config').onclick=setup;$('restart').onclick=()=>drive();$('home').onclick=garage
}
function setup(initial){
 section='setup'
 const options=[...(phase==='menu'?['density','flow','grip','launch']:[]),...(phase==='menu'||cfg.mode===0?(duo.active?['manual']:['manual','wet']):[]),'camera','quality',...(duo.active?[]:['light']),'units',...(cfg.car>=6?['projection']:[]),'volume','lounge','menuFx','fps','lyrics','invites']
 dialog('<div class="settingsHead"><h2>Settings</h2><button id="back" class="primary">Done</button></div><div id="setupTabs" role="group" aria-label="Settings"></div><div id="opts"></div>')
 settingsUI({options,cfg,settings,cycle,label,done:back,initial})
}
let recentCode=''
function music(){
 section='music'
 dialog(musicSheet()+'<label class="mixLevel">Game audio <input type="range" min="0" max="4" step="1" id="mixVolume" value="'+cfg.volume+'"><output id="mixText">'+label('volume')+'</output></label>')
 $('mixVolume').oninput=e=>{cfg.volume=+e.target.value;lounge.unlock();lounge.refresh();$('mixText').textContent=label('volume');$('sound').textContent=cfg.volume?'Sound on':'Sound off';save()}
 $('returnMusic').onclick=back
 const leave=()=>{if(phase==='pause')drive(false);else back()}
 radioChoices(stopRadio,()=>!!playerState().title,leave)
 radioMenu($('musicList'),leave)
}
$('music').onclick=music
let cancelSearch,retrySearch,retryMatch
function stopSearch(){
 cancelSearch?.();cancelSearch=null;retryMatch=null;clearTimeout(retrySearch)
}
function findMatch(unavailable=new Map()){
 stopSearch();duo.close();section='room'
 dialog('<h2>Find a highway match</h2><p id="status">Searching for open seats…</p><button class="wide" id="cancel">Cancel search</button>')
 $('cancel').onclick=back
 cancelSearch=search(career.driver,(code,host)=>{
  $('status').textContent='Match found · Connecting…'
  retryMatch=()=>{
   if(!cancelSearch||duo.active||section!=='room')return
   // Don't repeatedly dial a stale public ad after a full or departed host.
   if(code.startsWith('m'))unavailable.set(code,performance.now()+11500)
   findMatch(unavailable)
  }
  retrySearch=setTimeout(retryMatch,17000)
  duo.open(code,host)
 },msg=>{if($('status'))$('status').textContent=msg},{name:live.name,model:cfg.car,picture:live.picture},unavailable)
}
function rooms(){
 section='room'
 dialog('<h2>Drive together</h2><p>Join an open highway or ask to enter a private or solo drive. Up to seven drivers can share the road.</p><button id="findMatch" class="wide primary">Find match</button><button id="create" class="wide">Create private room</button><p>Or join with a room code</p><input id="code" placeholder="5 digits" inputmode="numeric" spellcheck="false" maxlength="5" autocomplete="off" aria-label="Room code"><div class="actions"><button id="cancel">Back</button><button id="join" class="primary">Join</button></div><p id="status">7 drivers · Direct connection with automatic relay</p>')
 $('cancel').onclick=back
 $('findMatch').onclick=()=>findMatch()
 $('create').onclick=()=>connect(true)
 $('join').onclick=()=>connect(false)
 $('code').value=recentCode
 $('code').onpaste=e=>{
  e.preventDefault()
  $('code').value=parseRoom(e.clipboardData.getData('text')).replace(/[^0-9]/g,'').slice(0,5)
 }
 $('code').oninput=()=>{$('code').value=$('code').value.replace(/[^0-9]/g,'')}
 $('code').onkeydown=e=>{if(e.key==='Enter')connect(false)}
}
function connect(host){
 const code=host?roomCode():parseRoom($('code').value)
 if(!/^[0-9]{5}$/.test(code)){$('status').textContent='Enter the five digits from your host.';return}
 audio.start()
 dialog('<h2>'+(host?'Your room':'Joining room')+'</h2><input readonly aria-label="Room code" id="code"><p id="status">Connecting…</p><div class="actions"><button id="cancel">Leave</button><button id="copy" class="primary">Copy code</button></div>')
 $('code').value=code;recentCode=code;$('cancel').onclick=back
 if(host){
  $('copy').disabled=true
  const share=document.createElement('button');share.className='wide';share.textContent='Copy invite link';share.id='invite';share.disabled=true
  panel.append(share)
  share.onclick=async()=>{
   const url='https://icodewithvibes.github.io/yeshesi/#room='+$('code').value
   try{await navigator.clipboard.writeText(url);share.textContent='Invite copied'}catch{$('status').textContent=url}
  }
 }
 $('copy').onclick=async()=>{const button=$('copy');$('code').select();try{await navigator.clipboard.writeText($('code').value);button.textContent='Copied'}catch{button.textContent='Select and copy'}}
 try{duo.open(code,host)}catch{duo.fail('Could not start WebRTC. Check your browser settings.')}
}
$('online').onclick=rooms
$('seeWinnings').onclick=()=>$('balance').click()
function seePrize(item){
 if(item.print){
  if(!career.hasPrint(item.print))return
  // Replace only the side layer. Revert restores the exact previous build.
  undoBuild=rememberLooks()
  if(cfg.graphics[0][0]!==item.print){
   cfg.graphics=[[item.print,100,0,0,0,100,-1,0],cfg.graphics[1]]
   save()
  }
  group=1;trim(true);updateMenu()
  $('custom').querySelector('[data-print="'+item.print+'"]')?.focus({preventScroll:true})
 }else{
  if(cfg.car!==item.car)cycle('car',item.car-cfg.car)
  group=5;trim(true,item)
  if(!$('install').disabled)$('install').focus({preventScroll:true})
 }
}
$('career').onclick=$('balance').onclick=e=>{
 section='career'
 panel.classList.add('career')
 standings(panel,career,cfg.mode,pack=>{
  const [,,,bodyColor,accent,rimColor,caliper,finish,rims,design]=pack
  Object.assign(cfg,{paint:-1,fiber:0,bodyColor,accent,rimColor,caliper,finish,rims,design})
  road.rebuild();trim(false);road.angle=2.24;road.zoom=1.1;road.lift=.33;save();updateMenu()
 },back,live,()=>{back();pictureMenu(true)},e.currentTarget.id==='balance',key=>lounge.play(key),cfg.car,seePrize)
}
$('onlineCount').onclick=()=>$('career').click()
let fromBoard=false
function pictureMenu(board=false){
 fromBoard=board
 section='picture'
 dialog(portraitSheet(live))
 const selected=bindPortraits($('joinDrive'),live.picture)
 $('portraitGrid').querySelector('[aria-pressed=true]').focus({preventScroll:true})
 $('cancelPicture').onclick=back
 $('joinDrive').onsubmit=e=>{
  e.preventDefault()
  live.setPicture(selected());showProfile()
  back()
 }
}
$('profile').onclick=()=>pictureMenu()
function registration(){
 section='register'
 dialog(portraitSheet(live,true))
 const selected=bindPortraits($('joinDrive'),live.picture)
 $('username').focus()
 $('joinDrive').onsubmit=e=>{
  e.preventDefault()
  const name=$('username').value.trim()
  if(!validName(name)){$('nameHint').textContent='Use 3–16 letters, numbers or underscores.';return}
  panel.close();section='menu';live.setPicture(selected());live.enter(name);showProfile();lounge.unlock();lounge.refresh();welcome()
 }
}
let newsTimer
function preview(manual){
 const key='yeshesi.notes.22'
 if(!manual){
  try{if(storage?.getItem(key))return;storage?.setItem(key,'seen')}catch{}
 }
 const box=$('preview')
 const updates=[
  ['vinyl22.jpg','Wrap the whole car','Ten new designs in Customize → Graphics.','Pick a vinyl, then choose Sides, Full body or Rear fade. Use Tint for color and Fit to inspect every angle. Add a separate design on the hood.'],
  ['prize21.jpg','Earn gear as you drive','Daily goals unlock new vinyls and parts.','Open your balance to track goals. Each one unlocks something you don’t own, plus credits.'],
  ['crew21.jpg','Drive at your own pace','Traffic follows every driver.','Pull ahead or fall back as far as you like. Guests can press R to regroup near the host. Only the host can restart everyone.'],
  ['build21.jpg','Fit your upgrades','Watch each part go in.','Preview a part up close. Fit earned stages for free and hold Shift to use installed nitrous.'],
  ['dash21.jpg','Take your music with you','Save a copy with your music.','In Music, add your own files once and choose Save game with music. The copy includes your tracks, covers and timed lyrics.']
 ]
 if(manual){
  clearTimeout(newsTimer);box.hidden=true
  section='choice'
  dialog('<div class="updateTitle"><h2>What’s new</h2><button id="closeNews">Done</button></div><button class="wide" id="watchFilm">Watch The rebuild &nbsp; · &nbsp; 1:04</button><div class="updateList">'+updates.map(([,name,,detail])=>
   '<article><img alt=""><div><b>'+name+'</b><p>'+detail+'</p></div></article>').join('')+
   '</div><button id="openPrizes" class="wide primary">View rewards</button>')
  panel.querySelectorAll('.updateList img').forEach((img,i)=>{
   const url='drive/'+updates[i][0]
   img.src=window.media?.[url]||url
  })
  $('closeNews').onclick=back
  $('watchFilm').onclick=movie
  $('openPrizes').onclick=()=>{back();$('balance').click()}
  return
 }
 let i=0
 const next=()=>{
  clearTimeout(newsTimer)
  if(i===3||phase!=='menu'||panel.open){box.hidden=true;return}
  const [image,title,detail]=updates[i++],url='drive/'+image
  box.hidden=false;box.innerHTML='<img alt=""><span><b>'+title+'</b><small>'+detail+'</small></span><button aria-label="Skip updates">×</button><i></i>'
  box.firstChild.src=window.media?.[url]||url
  box.querySelector('button').onclick=()=>{clearTimeout(newsTimer);box.hidden=true}
  newsTimer=setTimeout(next,3450)
 }
 next()
}
$('news').onclick=()=>preview(true)
// A film has its own release key. Reading the short patch notes or seeing
// the original comparison never suppresses a new premiere.
const filmKey='yeshesi.film.22'
const chapters=[[0,'Origins'],[8,'Garage'],[12,'Vinyls'],[25,'Upgrades'],[32,'Rewards'],[37,'Online'],[41,'Cameras'],[48,'Impacts'],[52,'Racing']]
let pendingFilm=false
function sawFilm(){try{return !!storage?.getItem(filmKey)}catch{return false}}
function markFilm(){try{storage?.setItem(filmKey,'seen')}catch{}}
function movie(){
 clearTimeout(newsTimer);$('preview').hidden=true
 pendingFilm=false;section='movie';lounge.state(false)
 dialog('<div class="filmBar"><div class="filmName"><h2>The rebuild</h2><span>19 road cars &nbsp;·&nbsp; 10 new vinyls &nbsp;·&nbsp; 7 drivers</span></div>'+
  '<button id="filmSound" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/><path class="silent" d="m16 10 5 5m-5 0 5-5"/></svg><span>Sound on</span></button>'+
  '<button class="primary" id="skipFilm">Enter garage <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button></div>'+
  '<video id="reel" playsinline muted autoplay controls disablepictureinpicture aria-label="YesHesi – The rebuild. Game update film."></video>'+
  '<div class="filmChapters" role="group" aria-label="Jump to a chapter">'+chapters.map(([at,name])=>'<button data-chapter="'+at+'" aria-label="'+name+' at '+at+' seconds">'+name+'</button>').join('')+'</div>')
 const video=$('reel'),sound=$('filmSound'),tabs=[...panel.querySelectorAll('[data-chapter]')]
 const current=()=>section==='movie'&&panel.open&&video===$('reel')
 let active=-1
 function sync(){
  const idx=chapters.findLastIndex(([s])=>video.currentTime>=s)
  if(active===idx)return
  tabs[active]?.removeAttribute('aria-current')
  active=idx;tabs[idx]?.setAttribute('aria-current','step')
 }
 function volume(){
  const audible=!video.muted&&video.volume>0
  sound.setAttribute('aria-pressed',String(audible))
  sound.lastChild.textContent=audible?'Mute':'Sound on'
  sound.setAttribute('aria-label',audible?'Mute film':'Turn film sound on')
 }
 // Let a blocked mobile autoplay fall back to the built-in play button.
 const play=()=>video.play().catch(()=>{})
 video.muted=true;video.volume=cfg.volume?cfg.volume/4:.65
 video.ontimeupdate=sync;video.onvolumechange=volume
 sound.onclick=()=>{
  if(!video.volume){video.volume=.75;video.muted=false}
  else video.muted=!video.muted
  if(video.paused&&!video.muted)play()
 }
 for(const tab of tabs)tab.onclick=()=>{
  video.currentTime=Number(tab.dataset.chapter);sync();play()
 }
 video.onplaying=()=>{if(current())markFilm()}
 video.onended=()=>{if(current())back()}
 video.onerror=()=>{if(current())leaveFilm(false)}
 $('skipFilm').onclick=back
 video.poster=window.media?.['drive/vinyl22.jpg']||'drive/vinyl22.jpg'
 video.src=window.media?.['drive/rebuild22.mp4']||'drive/rebuild22.mp4'
 volume();sync();play()
}
function leaveFilm(deliberate){
 const video=$('reel')
 if(deliberate)markFilm()
 video.onended=video.onerror=video.onplaying=video.ontimeupdate=video.onvolumechange=null
 video.pause();video.removeAttribute('src');video.load()
 panel.close();panel.replaceChildren();section='menu';lounge.state(true)
 preview(false)
}
$('replay').onclick=movie
function welcome(){
 if(/^#room=[0-9]{5}$/.test(location.hash)){
  pendingFilm=!sawFilm()
  recentCode=parseRoom(location.hash);rooms();$('status').textContent='Invite ready. Select Join to connect.'
  history.replaceState(null,'',location.pathname+location.search)
 }else if(sawFilm())preview(false)
 else movie()
}
function back(){
 if(section==='picture'){
  panel.close();section='menu'
  if(fromBoard)$('career').click()
  else $('profile').focus({preventScroll:true})
  return
 }
 if(section==='movie'){leaveFilm(true);return}
 if(section==='race'){exitRace();return}
 if(section==='raceHold'){resumeRace();return}
 if(section==='music'){dockPlayer();closeMusic();if(phase==='pause')paused();else{panel.close();section='menu'}return}
 if(section==='career'){live.stop?.();panel.close();panel.classList.remove('career');section='menu';updateMenu();return}
 if(section==='room'){stopSearch();duo.close();section='menu';panel.close();if(pendingFilm)movie();return}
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
   const pic=new Image(),url='drive/'+key+i+'.jpg'
   pic.alt='';pic.src=window.media?.[url]||url;item.append(pic)
  }
  item.append(document.createTextNode(name));item.onclick=()=>{cycle(key,i-cfg[key]);back()}
  $('choices').append(item)
 })
}
for(let k of ['wet','start','density','mode'])$(k).onclick=()=>choose(k)
$('drive').onclick=()=>drive();$('setup').onclick=setup;$('pause').onclick=()=>phase==='circuit'?holdRace():pause()
function mute(){cfg.volume=cfg.volume?0:3;lounge.unlock();lounge.refresh();lounge.play('tap');save();updateMenu();if(phase==='run')popup(cfg.volume?'SOUND ON':'MUTED',.65)}
$('sound').onclick=mute
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
function exitRace(){
 race.leave();document.querySelector('#touch [data-action=KeyH]').textContent='Flash';body.dataset.track='no';section='menu';state('menu');updateMenu()
}
function holdRace(){
 if(section==='raceHold'||!race.active)return
 section='raceHold'
 if(!race.mine){race.held=Date.now();race.active=false;audio.mute()}
 const me=race.me
 dialog('<div class="pauseHead"><div><div class="overline">Monza &nbsp; / &nbsp; '+me.car.name+'</div><h2>'+(race.mine?'Race in progress':'Paused')+'</h2></div><div class="sessionTime">Lap '+Math.min(me.lap,race.lapCount)+' / '+race.lapCount+'<span>'+Math.max(0,race.elapsed).toFixed(2)+' s</span></div></div>'+
  '<div class="pauseSplit"><div class="session"><img alt="" src="'+(window.media?.['drive/formula'+me.type+'.jpg']||'drive/formula'+me.type+'.jpg')+'"><span class="sessionCar">'+me.car.name+'</span></div>'+
  '<div class="pauseActions">'+menuAction('continueRace','resume','Resume','Esc')+menuAction('resetRace','retry','Recover car','R')+menuAction('changeRaceView','inspect','Switch view','C')+
  menuAction('leaveRace','garage','Leave race')+'</div></div><p>WASD or arrows to drive. Hold the brake after stopping to reverse.'+(race.mine?' Drivers stay live while this menu is open.':'')+'</p>')
 $('resetRace').onclick=()=>{race.recover();resumeRace()}
 $('changeRaceView').onclick=()=>{race.viewKey();resumeRace()}
 $('continueRace').onclick=resumeRace;$('leaveRace').onclick=exitRace
}
function resumeRace(){
 if(!race.mine){race.go+=Date.now()-race.held;race.active=true}
 keys.clear();wheelInput.clear()
 section='racing';panel.close();last=performance.now()
}
$('raceMenu').onclick=()=>{
 section='race'
 race??=new Race(road,audio,live,{
  dialog,exit:exitRace,
  run(){
   section='racing';state('circuit');document.querySelector('#touch [data-action=KeyH]').textContent='Reset';body.dataset.track='yes';body.dataset.camera=0;body.dataset.cruise='no'
   $('rain').getContext('2d')?.clearRect(0,0,$('rain').width,$('rain').height)
   last=performance.now()
  },
  result(order,reward){
   section='race';lounge.play(career.bonus?'rank':'earn')
   const rows=order.map((r,i)=>{
    const gap=Math.max(1,Math.round(race.total-r.s))
    const mark=r.finish?lapTime(r.finish):gap>=1000?(gap/1000).toFixed(2)+' km back':gap+' m back'
    return '<div class="row"'+(r===race.me?' aria-current="true"':'')+'><b>'+(i+1)+' &nbsp; '+driverPic(r.picture)+r.name+'</b><span>'+r.car.badge+' &nbsp; · &nbsp; '+mark+(r.finish&&r.penalty?' (+'+r.penalty+' s)':'')+'</span></div>'
   }).join('')
   dialog('<div class="overline">Monza &nbsp; / &nbsp; +'+reward+' CR'+(career.bonus?' · Includes '+career.bonus+' CR daily goal':'')+'</div><h2>Race results</h2><p>'+(career.won.length?'Unlocked '+career.won.map(p=>prizeName(p)+' · '+prizeDetail(p)).join(' / '):'At the flag · Times include penalties')+'</p>'+rows+'<div class="actions"><button id="repeatGT">Race menu</button><button class="primary" id="endGT">Garage</button></div>')
   $('repeatGT').onclick=()=>{exitRace();$('raceMenu').click()};$('endGT').onclick=exitRace
  }
 })
 race.menu()
}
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
 if((code==='KeyN'||code==='KeyJ')&&fromPlaylist()&&phase!=='circuit'){
  if(phase==='run')pause()
  music();return
 }
 if(code==='KeyN'&&!fromPlaylist()&&!otherTab())nextSong()
 if(code==='KeyJ'&&toggleRadio())return
 if(phase==='circuit'){
  if(code==='KeyC')race.viewKey()
  if(code==='KeyR'||code==='KeyH'||code==='KeyB')race.recover()
  if(code==='Escape'||code==='KeyP')holdRace()
  if(code==='KeyM')mute()
  return
 }
 if(code==='KeyM')mute()
 if(code==='KeyF')$('full').click()
 if(phase==='menu'){
  if(road.studioView){
   if(code==='Escape'||code==='KeyI')studio(0)
   if(code==='KeyC')studio(road.studioView===1?2:1)
   if(road.studioView===1&&(code==='ArrowUp'||code==='ArrowDown'))stepColor(code==='ArrowUp'?-1:1)
   if(code==='ArrowRight'||code==='ArrowLeft')studioStep(code==='ArrowRight'?1:-1)
   return
  }
  if(code==='KeyI'){
   if(body.dataset.trim==='yes'&&group===5)$('partView').click()
   else if(cfg.car>=6)studio(1)
  }
  if(code==='KeyJ')music()
  if(code==='KeyU')preview(true)
  if(code==='KeyL')$('career').click()
  if(code==='KeyG')pictureMenu()
  if(code==='Escape')trim(false)
  if(['Enter','Space'].includes(code))drive()
  if(code==='ArrowRight'||code==='ArrowLeft'){cycle('car',nextCar(cfg.car,code==='ArrowRight'?1:-1)-cfg.car);if(body.dataset.trim==='yes')trim(true)}
  return
 }
 if(phase!=='run')return
 switch(code){
  case 'KeyJ':pause();music();break
  case 'KeyC':cycle('camera');popup(label('camera').toUpperCase(),.7);break
  case 'KeyL':road.highBeams=!road.highBeams;popup(road.highBeams?'HIGH BEAMS':'LOW BEAMS',.84);break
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
 if(requests?.current&&!e.repeat&&!e.target.matches?.('input,textarea')&&(e.code==='KeyY'||e.code==='KeyU')){
  e.preventDefault();requests.answer(e.code==='KeyY');return
 }
 if(panel.open&&e.code!=='Escape'){
  if(section==='paused'&&['KeyJ','KeyR','KeyV','KeyP'].includes(e.code)&&!e.repeat)$({KeyJ:'pauseMusic',KeyR:'restart',KeyV:'inspectBody',KeyP:'resume'}[e.code]).click()
  return
 }
 if(e.target.matches?.('input,textarea,select')&&e.code!=='Escape')return
 if(phase==='menu'&&!panel.open&&e.target.matches?.('#custom button')&&['Enter','Space'].includes(e.code))return
 if(phase==='inspect'&&document.activeElement.matches('button:focus-visible')&&['Enter','Space'].includes(e.code))return
 if(!panel.open&&phase==='menu'&&document.activeElement.matches('a:focus-visible,button:focus-visible')&&['Enter','Space'].includes(e.code))return
 if(['Space','Escape','Enter','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 if(!e.repeat)action(e.code)
 if((phase==='run'||phase==='circuit')&&!e.repeat)wheelInput.key(e.code,true,e.timeStamp)
 keys.add(e.code)
})
addEventListener('keyup',e=>{keys.delete(e.code);wheelInput.key(e.code,false,e.timeStamp)})
addEventListener('blur',()=>{keys.clear();wheelInput.clear();if(!$('radioDock').contains(document.activeElement))pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(phase==='circuit'&&race.active&&!race.mine)holdRace();else pause()}})
for(let el of $('touch').children){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(el.dataset.key){keys.add(el.dataset.key);wheelInput.key(el.dataset.key,true,e.timeStamp)}else action(el.dataset.action)}
 el.onlostpointercapture=e=>{keys.delete(el.dataset.key);wheelInput.key(el.dataset.key,false,e.timeStamp)}
}
let lastBtns=[],checkPadAt=0
// Poll connected pads on every frame. Chrome emits a connection event on
// first input, so keyboard players can skip the device scan between checks.
addEventListener('gamepadconnected',()=>{checkPadAt=0})
function controller(t){
 if(t<checkPadAt)return
 try{
  const pads=navigator.getGamepads?.()
  if(pads)for(let i=0;i<pads.length;i++)if(pads[i]?.mapping==='standard')return pads[i]
 }catch{ /* Some embedded browsers only permit keyboard input. */ }
 checkPadAt=t+1000
}
function controls(dt,t){
 const p=controller(t)
 if(p){
  const garage=phase==='menu'&&!panel.open,inside=garage&&road.studioView
  const binds=inside?{0:'KeyC',1:'Escape',2:'KeyC',3:'KeyI',4:'ArrowLeft',5:'ArrowRight',14:'ArrowLeft',15:'ArrowRight'}
   :garage?{1:'Escape',3:'KeyI',12:'KeyG',4:'ArrowLeft',5:'ArrowRight',9:'Enter',14:'ArrowLeft',15:'ArrowRight'}
   :{0:'KeyH',2:'KeyC',3:'KeyB',4:'KeyQ',5:'KeyE',9:phase==='run'||phase==='circuit'?'Escape':'Enter'}
  const pressed=i=>p.buttons[i]?.pressed&&!lastBtns[i]
  if(panel.open){
   panelPad(panel,pressed,back)
   lastBtns=p.buttons.map(b=>b.pressed)
   return {gas:0,brake:0,steer:0,boost:false}
  }
  if(inside){
   const axis=i=>Math.sign(p.axes[i]||0)*clamp((Math.abs(p.axes[i]||0)-.16)/.84)
   road.seatPan=clamp(road.seatPan+axis(0)*dt*.53,-.36,.36)
   road.seatRaise=clamp(road.seatRaise+axis(1)*dt*.23,-.09,.149)
   road.seatZoom=clamp(road.seatZoom+((p.buttons[6]?.value||0)-(p.buttons[7]?.value||0))*dt*.5,.61,1.11)
   if(inside===1&&(pressed(12)||pressed(13)))stepColor(pressed(12)?-1:1)
  }
  for(const i in binds)if(pressed(i)){action(binds[i]);break}
  lastBtns=p.buttons.map(b=>b.pressed)
 }else if(lastBtns.length)lastBtns=[]
 const axis=p?.axes[0]||0
 return {boost:keys.has('ShiftLeft')||keys.has('ShiftRight')||!!p?.buttons[1]?.pressed,
 gas:keys.has('KeyW')||keys.has('ArrowUp')?1:p?.buttons[7]?.value||0,
 brake:keys.has('KeyS')||keys.has('ArrowDown')||keys.has('Space')?1:p?.buttons[6]?.value||0,
 steer:clamp((phase==='run'||phase==='circuit'?0:(keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft')))+Math.sign(axis)*clamp((Math.abs(axis)-.085)/.915)**1.24,-1,1)}
}
const radar=$('map').getContext('2d')
// Paint the reusable gauge and map layers once, out of the first turn.
function primeInstruments(){
 const prepare=()=>{
  if(phase!=='menu'||document.hidden)return
  highwayMap(radar,d,arrow);dial(d.rpm,d.car.ev)
 }
 if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:720})
 else setTimeout(prepare,70)
}
// Avoid replacing identical text nodes or invalidating layout every 26 ms.
function readout(id,value){
 const el=$(id),next=String(value)
 if(el.textContent!==next)el.textContent=next
}
function hud(){
 const tank=$('nitro')
 if(d.kit.tank){
  tank.hidden=false
  tank.style.setProperty('--charge',(d.tank/d.kit.tank*100).toFixed(1)+'%')
  tank.toggleAttribute('data-burn',d.firing)
  const value=(d.car.ev?'Overboost':'Nitrous')+'  '+d.tank.toFixed(1)+' s'
  if(tank.firstChild.textContent!==value)tank.firstChild.textContent=value
 }else if(!tank.hidden)tank.hidden=true
 $('checkBody').hidden=!d.damage
 if(d.remote){
   const crew=d.remotes
   const name=duo.code.startsWith('m')?'Highway':'Room '+duo.code
   const nearest=crew.reduce((a,b)=>Math.abs(a.s-d.s)<Math.abs(b.s-d.s)?a:b)
   const gap=Math.round(nearest.s-d.s)
   const display=name+'   ·   '+duo.count+'/7   ·   '+nearest.name+' '+(gap>=0?'+':'')+gap+' m'
   if($('signal').textContent!==display)$('signal').textContent=display
 }else readout('signal','')
 readout('where',districts[zone(d.s)])
 const miles=!cfg.units
 $('dist').textContent=((d.s-d.start)/(miles?1609.344:1000)).toFixed(1)+(miles?' MI':' KM')+'  /  '+String(Math.floor(d.age/60)).padStart(2,'0')+':'+(d.age%60).toFixed(3).padStart(6,'0')
 const left=Math.max(0,Math.ceil(d.duration-d.age))
 readout('challenge',d.duration?['','DAILY','SPRINT','ENDURANCE'][cfg.mode]+'   '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'')
 readout('score',d.points.toLocaleString('en-US'));$('points').toggleAttribute('data-wide',d.points>=1000000)
 readout('chain','×'+d.combo.toFixed(1))
 $('ttl').style.setProperty('--ttl',100-clamp(d.ttl/6.5)*100+'%')
 readout('speed',speed(d.v));readout('gear',d.car.ev?'D':d.gear)
 if(cfg.camera!==1)dial(d.rpm,d.car.ev)
 $('pop').style.opacity=+(popUntil>d.age);$('notes').style.opacity=+(d.age<showHint)
 readout('stats',cfg.fps?fps+' FPS   '+road.lens.target.width+' × '+road.lens.target.height:'')
}
function drawMap(){highwayMap(radar,d,arrow)}
function drawLabels(){driverNames($('driverNames'),road,d)}
function loop(t){
 requestAnimationFrame(loop)
 const elapsed=Math.max(0,t-last),dt=Math.min(.1,elapsed/1000)
 if((phase==='menu'||phase==='inspect')&&elapsed<(cfg.quality===1?31:15))return
 last=t
 if(phase==='load'||document.hidden)return
 const input=controls(dt,t)
 // Keep gamepad navigation available without drawing a second 3D scene.
 if(section==='movie'&&panel.open)return
 let moved=false
 if(phase==='inspect'){road.render(inspection,0,true,t*.001,dt);return}
 if(phase==='circuit'){
  if(!panel.open)input.steer=clamp(input.steer+wheelInput.sample(performance.now()),-1,1)
  if(panel.open)Object.assign(input,{steer:0,gas:0,brake:.46})
  race.tick(dt,input)
  return
 }
 if(phase==='pause'||phase==='result'||(panel.open&&!portraitDirty&&(section==='career'||section==='music'||section==='room'||section==='picture'||section==='register')))return
 if(phase==='run'){
  acc+=duo.active?Math.min(.25,elapsed/1000):dt
  const ticks=wheelInput.steps(acc)
  moved=ticks>0
  const axis=input.steer
  const now=performance.now()
  acc=Math.max(0,acc-ticks*.01)
  for(let i=ticks-1;i>=0&&phase==='run';i--){
   input.steer=clamp(axis+wheelInput.sample(now-10*i),-1,1)
   d.step(.01,input)
  }
  if(phase!=='run')return
  if(duo.active)duo.tick(dt,t,acc)
  if(t-previous>20){audio.tick(d,cfg.volume*.25,cfg.camera===1);previous=t}
  d.look+=((cfg.camera===1?Number(keys.has('KeyX'))-Number(keys.has('KeyZ')):0)-d.look)*(1-Math.exp(-9*dt))
  if(t-lastStamp>26){hud();lastStamp=t}
  if(window.bench)frameTimes.push(elapsed)
  // Use the actual RAF intervals for both counters. The first timestamp
  // can precede the click that opened this run.
  timer+=elapsed;worst=Math.max(worst,elapsed);frames++
  if(!budget.window)budget.opening(road,cfg.quality,elapsed)
  if(measuredWindow(frames,timer,worst)){
   fps=Math.round(frames*1000/timer)
   budget.observe(road,cfg.quality,sustainedRate(frames,timer,worst))
   timer=0;frames=0;worst=0
  }
 }
 storm.draw(dt,d,phase==='menu',cfg.camera,cfg)
 if(phase==='run')present(road,d,cfg.camera,t*.001,dt,acc,moved||duo.active?drawMap:null,drawLabels)
 else {road.render(d,cfg.camera,true,t*.001,dt);rememberPaint()}
}
async function boot(){
 try{
  if(!presets[cfg.car]&&cfg.car>=6&&cfg.car!==15&&cfg.rims===defaults.rims)cfg.rims=6
  let step=1
  road=new Road($('game'),cfg,text=>{
   $('loadStatus').textContent=text
   const marker=document.querySelector('.bootIndex b')
   if(marker)marker.textContent=String(++step).padStart(2,'0')
   $('loading').style.setProperty('--meter',[0,.1,.29,.66,.95][step]||1)
  })
  d=new Drive(cfg,event);await road.ready
  window.addEventListener('contextmenu',e=>{if(e.target===$('game'))e.preventDefault()})
  addEventListener('resize',()=>{
   road.resize()
   if(phase==='menu')centerCar()
   if(phase==='run'){
    timer=frames=worst=0
    budget.start(road,cfg.quality,storage)
   }
  })
  road.cabin.rain=storm
  road.cabin.build(d)
  road.primeCockpit()
  duo=new Duo(d,{
   paused:()=>phase==='pause'||phase==='inspect',
   code(s){if(s.startsWith('m'))return;recentCode=s;if($('code')&&panel.open){$('code').value=s;$('copy').disabled=$('invite').disabled=!(duo.peer?.open||duo.relayReady)}},
   profile:()=>[career.driver,career.rank,live.name,live.picture],
   name(id,name,picture){live.names.set(id,name);live.pictures.set(id,picture)},
   roster(){if(phase==='pause'&&section==='paused')paused()},
   rival:(...args)=>career.rival(...args),
   start(){stopSearch();drive(true,true)},
   upgrade(){stopSearch();career.mode=4;body.dataset.cruise='no';d.duration=0;updateMenu()},
   ask(m,link){requests?.packet(m,link)},
   restore(s){restoreRoad=s},
   hold(on){if(on)pause(true);else if(phase==='pause'||phase==='inspect')drive(false,true)},
   status(s){if(duo.code?.startsWith('m')&&s.includes(duo.code))s=phase==='run'?'Driver left · Solo':'Connecting drivers…';if($('status')&&panel.open)$('status').textContent=s;else popup(s)},
   lost(s){if(retryMatch)return retryMatch();if(phase==='menu'){rooms();$('status').textContent=s}else{popup(s,3);$('signal').textContent='';if(phase==='pause'){$('panel').querySelector('h2').textContent='Driver left · Solo'}}}
  })
  requests=new Requests(duo,allowMember=>{
   if(!live.name||!live.connected||cfg.invites||location.protocol==='file:'||document.hidden)return false
   if(duo.active&&(!duo.host&&!allowMember||duo.count>=7))return false
   if(duo.code?.startsWith('m')&&(duo.active||duo.ready))return false
   if(phase==='menu')return section==='room'&&duo.host&&duo.ready&&!cancelSearch
   if(phase!=='run'&&phase!=='pause')return false
   return cfg.mode===0||cfg.mode===4
  })
  addEventListener('pagehide',()=>{stopSearch();duo.close()})
  if(location.search.includes('bench'))window.bench={requests,get race(){return race},live,career,duo,road,d,cfg,frameTimes:()=>frameTimes,phase:()=>phase,audio,lounge,playerState}
  road.render(d,cfg.camera,true,0,0);$('loading').style.setProperty('--meter',1);state('menu');updateMenu();requestAnimationFrame(loop)
  road.installation.sound=type=>lounge.play(type)
  if(cfg.volume>0){audio.prepare();lounge.prepare()}
  document.fonts.ready.then(primeInstruments)
  warmPrizes(career,cfg.car)
  if(!live.name)registration()
  else{live.enter(live.name);welcome()}
 }catch(e){
  console.error(e)
  body.dataset.state='load'
  const status=$('loadStatus')
  status.textContent=$('game').getContext('webgl2')?'Some game assets could not load.':'This browser needs WebGL 2.'
  status.classList.add('failed')
  const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>location.reload()
  status.append(retry)
 }
}
boot()
