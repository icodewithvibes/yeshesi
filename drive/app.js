import {highwayMap} from './radar.js'
import {Race} from './race.js'
import {dial,award,arrow} from './instruments.js'
import {radioMenu,stopRadio,nextSong} from './radio.js'
import {search} from './match.js'
import {Live,validName,named} from './live.js'
import {Career,ranks} from './career.js'
import {standings} from './standings.js'
let storage
try{storage=localStorage}catch{}
const career=new Career(storage)
import {mass} from './contact.js'
import {Duo,roomCode,parseRoom} from './duo.js'
import {badge} from './marks.js'
import {Storm} from './weather.js'
import {Drive,clamp,districts,zone,specs,mod} from './sim.js'
import {Road} from './world.js'
import {Motor} from './audio.js'
import {finishes} from './mesh.js'
const $=id=>document.getElementById(id),body=document.body
const live=new Live(career,$('onlineCount'))
body.style.setProperty('--chrome','url("'+(window.media?.['drive/chrome.webp']||new URL('drive/chrome.webp',document.baseURI).href)+'")')
const defaults={projection:0,upholstery:-1,launch:0,tipFinish:1,flameColor:0xff813d,flames:1,plume:100,polish:1,fiber:0,tips:0x8b959f,smoke:0xe1e5ed,cloud:1,lamps:0,logo:-1,logoScale:100,wrapScale:100,start:0,mode:0,car:10,paint:-1,finish:0,design:0,rims:3,caliper:0x90969d,wing:0,insignia:1,tint:1,bodyColor:0x181e28,accent:0xc9d1dc,rimColor:0x999fa8,quality:0,grip:0,flow:1,density:1,camera:0,manual:0,wet:1,light:0,units:0,volume:3,fps:0}
if(/CrOS/.test(navigator.userAgent))defaults.quality=1
const cfg={...defaults},best={}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('yeshesi.settings')));Object.assign(best,JSON.parse(localStorage.getItem('yeshesi.records')))}catch{}
let duo,restoreRoad,presets={}
try{presets=JSON.parse(localStorage.getItem('yeshesi.builds'))||{}}catch{}
const parts=['upholstery','tipFinish','flameColor','flames','plume','polish','fiber','tips','smoke','cloud','lamps','logo','logoScale','wrapScale','caliper','insignia','bodyColor','accent','rimColor','rims','wing','tint','finish','design','paint']
const save=()=>{try{presets[cfg.car]=Object.fromEntries(parts.map(k=>[k,cfg[k]]));localStorage.setItem('yeshesi.builds',JSON.stringify(presets));localStorage.setItem('yeshesi.settings',JSON.stringify({...cfg,...restoreRoad,...duo?.saved}));localStorage.setItem('yeshesi.records',JSON.stringify(best))}catch{}}
const settings={
 insignia:['Badges','Off','Factory','Signature','Blackout'],wing:['Spoiler','None','Ducktail','Track wing'],design:['Livery','Solid','Twin stripe','Wave','Offset','Slashes','Pinstripe','Checkered','Asymmetric','Rising belt','Ripples'],
 launch:['Free drive start','Rolling','Standing'],tipFinish:['Pipe finish','Satin','Chrome','Burnt titanium'],flames:['Backfire','Off','Short','Long'],polish:['Rim surface','Brushed','Polished','Mirror'],fiber:['Carbon fiber','Off','Hood','Roof','Wing','Hood + wing','Full kit','Full body'],lamps:['Headlights','Neutral LED','Warm white','Ice blue','Amber'],cloud:['Tire smoke','Off','Light','Dense'],
 finish:['Finish','Clear coat','Satin','Chrome'],tint:['Window tint','Light','Smoke','Deep'],
 rims:['Wheel design','Five spoke','Turbine','Split seven','Mesh','Track six','Split five','Factory'],
 mode:['Event','Free drive','Daily 90 s','Sprint 3 min','Endurance 10 min','Cruise'],
 start:['District',...districts.map(s=>s.toLowerCase().replace(/\b\w/g,x=>x.toUpperCase()))],
 car:['Car',...specs.map(x=>x.name)],quality:['Graphics','Adaptive','Chromebook','High'],
 grip:['Handling','Sport','Street'],flow:['Traffic speed','Relaxed','Normal','Fast'],
 density:['Traffic','Light','Regular','Rush hour','Empty'],camera:['Camera','Chase','Cockpit','Hood'],
 manual:['Transmission','Automatic','Manual'],wet:['Weather','Dry','Wet','Rain','Coastal fog','Storm'],light:['Sky','Blue hour','Midnight','Daylight'],
 projection:['Windshield speed','On turns','Always','Off'],units:['Speed','MPH','KM/H'],volume:['Volume','Off','25%','50%','75%','100%'],fps:['Frame counter','Hidden','Show']
}
for(let [k,s] of Object.entries(settings))if(!s[1+cfg[k]])cfg[k]=defaults[k]
let shownKeys=false
let race,road,d,phase='load',section='menu',last=0,timer=0,acc=0,popUntil=0,showHint=0,lastStamp=0,frames=0,fps=0,slow=0,previous=0,frameTimes=[]
const storm=new Storm($('rain'))
const keys=new Set(),audio=new Motor(),panel=$('panel')
const speed=v=>Math.round(v*(cfg.units?3.6:2.23694))
const label=k=>k==='rims'&&cfg.car===15&&cfg.rims>=4?['Aero shield','Trail split'][cfg.rims-4]:k==='finish'&&cfg.car===15&&cfg.finish===1?'Brushed steel':k==='insignia'&&(cfg.car===6||cfg.car===9)?['Off','Factory','Quarter vinyl','Blackout'][cfg.insignia]:k==='wing'&&(cfg.car===3||cfg.car===6||cfg.car===11)?['None','Roof lip','Roof wing'][cfg.wing]:settings[k][cfg[k]+1]
const recKey=()=>cfg.mode?(cfg.mode===1?'daily-'+Math.floor(Date.now()/86400000):'event-'+cfg.mode)+'-'+[cfg.car,cfg.grip,cfg.density,cfg.flow,cfg.start,cfg.wet,cfg.manual].join('.'):'free'
function record(){
 if(duo?.active||duo?.saved||restoreRoad)return
 const k=recKey()
 if(d.points>(best[k]||0)){best[k]=d.points;save()}
}
function state(value){
 if(value!=='menu'&&road?.studioView)studio(0)
 phase=value;body.dataset.state=value;keys.clear();acc=0
 if(phase!=='run')audio.mute()
 if(panel.open)panel.close()
}
function row(k){return '<span>'+settings[k][0]+'</span>'+label(k)}
function centerCar(){
 const strip=$('cars'),el=strip.querySelector('.active')
 if(!el||!el.offsetWidth)return
 const dx=el.getBoundingClientRect().left-strip.getBoundingClientRect().left
 strip.scrollLeft+=dx+(el.offsetWidth-strip.clientWidth)*.5
}
function updateMenu(){
 body.dataset.newFleet=cfg.car>=6?'yes':'no'
 if(road?.studioView&&cfg.car<6)studio(0)
 for(const k of ['mode','start','density','wet'])$(k).innerHTML=row(k)
 $('chassis').textContent=['01    /    Sport coupe','02    /    Supercar','03    /    Sport sedan','04    /    Performance SUV','05    /    Open roadster','06    /    Classic muscle','07    /    Super SUV','08    /    Muscle coupe','09    /    Mid-engine coupe','10    /    Widebody sedan','11    /    Rear-engine coupe','12    /    Performance wagon','13    /    Grand tourer','14    /    Hypercar','15    /    Electric sedan','16    /    Electric pickup'][cfg.car]
 const mark=$('crest').getContext('2d')
 mark.clearRect(0,0,144,144);badge(mark,cfg.car,144)
 $('specname').textContent=specs[cfg.car].name
 $('numbers').innerHTML='<div><b>'+[586,714,408,685,484,511,707,650,495,717,646,623,592,1479,1020,845][cfg.car]+'</b><small>HP</small></div><div><b>'+mass[cfg.car]+'</b><small>KG</small></div><div><b>'+[6,8,4,8,6,8,8,8,8,8,6,8,6,16,3,3][cfg.car]+'</b><small>'+(cfg.car>=14?'Motors':'Cylinders')+'</small></div>'
 $('cars').innerHTML=specs.map((car,i)=>'<button class="'+(cfg.car===i?'active':'')+'"><img src="drive/car'+i+'.jpg" alt=""><b>'+car.name.split(' ')[0]+'</b></button>').join('')
 Array.from($('cars').children).forEach((el,i)=>el.onclick=()=>cycle('car',i-cfg.car))
 centerCar()
 $('specinfo').textContent=specs[cfg.car].label+'  ·  '+speed(specs[cfg.car].limit)+' '+label('units')
 body.dataset.cruise=cfg.mode===4?'yes':'no'
 $('record').textContent=cfg.mode===4?'UNSCORED':'Personal best    /    '+(best[recKey()]||0).toLocaleString()
 $('balance').textContent=ranks[career.rank]+'   ·   '+career.credits.toLocaleString()+' CR'
 $('sound').textContent=cfg.volume?'Sound on':'Sound off'
 $('colors').innerHTML=finishes.map((c,i)=>'<button style="--p:#'+c.toString(16).padStart(6,'0')+'" aria-label="'+['Silver','Graphite','Red','Blue','White'][i]+'" class="'+(cfg.paint===i?'active':'')+'"></button>').join('')
 Array.from($('colors').children).forEach((el,i)=>el.onclick=()=>{cfg.paint=i;cfg.bodyColor=finishes[i];save();updateMenu()})
 body.dataset.camera=cfg.camera;$('unit').textContent=label('units');$('dash').toggleAttribute('data-metric',!!cfg.units)
}
function cycle(k,delta=1){
 cfg[k]=mod(cfg[k]+delta,k==='rims'&&(cfg.car<6||cfg.car===15)?6:settings[k].length-1)
 if(k==='car'){
  applyBuild(false)
  $('specname').animate([{opacity:.1,filter:'blur(4px)',transform:'translateY(5px)'},{opacity:1,filter:'blur(0px)',transform:'none'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'})
 }
 if(k==='insignia')road.aimView={angle:1.48,zoom:1.08,lift:.02}
 if(k==='wing'||k==='rims')road.rebuild()
 if(k==='quality'){road.scale=1;road.resize()}
 if(['car','start','density','flow','mode'].includes(k))d.reset()


 save();updateMenu()
}
function popup(msg,seconds=1.12){
 award($('pop'),msg);popUntil=d.age+seconds
}
function event(type,a,b,c){
 audio.event(type,a,b)
 if(type==='trafficHit')duo?.trafficHit(a,b,c)
 if(type==='hit')popup('CONTACT   /   CHAIN LOST')
 if(type==='repair')popup('BODY REPAIRED',1)
 if(type==='score'){
  const tier=career.rank,pay=career.score(a,d.points,cfg.car);live.sync()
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
 const standard={...defaults,caliper:[0xd7dae1,0xf34927,0xc4422a,0xabb2c3,0xd65831,0x5b6068,0xffed00,0xe91e11,0xe62721,0x9b151a,0xe8bb36,0xcc3729,0xf17a26,0x4786cd,0xca3a33,0x42474b][cfg.car],insignia:1,paint:3,tint:0,bodyColor:0x2c69be,rimColor:0xcdd4de,accent:0xeff4ff,...[{}, {bodyColor:0xc32b34,paint:2,rims:0,wing:2,design:3}, {bodyColor:0xeeeae3,paint:4,rims:1,wing:0,accent:0xd4271a},{bodyColor:0x26303e,paint:1,rims:3,wing:1},{bodyColor:0xefede6,paint:4,rims:0,wing:0,accent:0xca3c21},{bodyColor:0xb43a1d,paint:2,rims:0,wing:0,design:1,accent:0x121212},{bodyColor:0x545962,paint:-1,rims:2,rimColor:0x34363c,wing:1,insignia:2,tint:1,accent:0xffed00},{bodyColor:0xf26019,paint:-1,rims:1,rimColor:0x2e3239,wing:2,accent:0xd21d13},{bodyColor:0xe22114,paint:-1,rims:2,rimColor:0x535967,wing:1,accent:0xd42918},{bodyColor:0xe31018,paint:-1,tint:1,insignia:2,rims:2,rimColor:0x373941,wing:1,accent:0x151618},{paint:-1,bodyColor:0x181e28,wing:0,rims:3,rimColor:0x989a9e},{paint:-1,bodyColor:0x20453f,wing:1,rims:5,rimColor:0xb9c0ca,tint:1},{paint:-1,bodyColor:0xb7b9c1,wing:2,rims:4,rimColor:0x353944,fiber:3},{bodyColor:0x1747aa,accent:0x11182a,paint:-1,rims:3,wing:0,polish:2},{bodyColor:0xa80c1d,paint:-1,wing:0,rims:1,rimColor:0x353538},{bodyColor:0xb7bcc3,paint:-1,insignia:0,wing:0,rims:4,rimColor:0x282c30,finish:1,tint:2}][cfg.car]}
 if(cfg.car>=6&&cfg.car<=14){
  standard.rims=6
  if(cfg.car===7||cfg.car===12)standard.wing=1
 }
 for(let part of parts)cfg[part]=(!reset&&presets[cfg.car]?presets[cfg.car][part]:null)??standard[part]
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
 const n=6+mod(cfg.car-6+delta,10)
 cycle('car',n-cfg.car);studio(road.studioView)
}
$('seatPrev').onclick=()=>studioStep(-1)
$('seatNext').onclick=()=>studioStep(1)
$('interiorView').onclick=$('seatLook').onclick=()=>studio(1)
$('dashLook').onclick=()=>studio(2)
$('seatBack').onclick=()=>studio(0)
let group=0
const hex=v=>'#'+v.toString(16).padStart(6,'0')
const colors={flameColor:'Flame color',bodyColor:'Paint',accent:'Graphics',logo:'Logo color',rimColor:'Wheel finish',caliper:'Calipers',tips:'Exhaust tips',smoke:'Smoke color'}
const scales={plume:['Smoke size',60,165],wrapScale:['Pattern size',50,160],logoScale:['Logo size',45,122]}
const pages=[
 ['Body',['bodyColor','finish','fiber','wing','tint','lamps'],2.36,1.02,.23],
 ['Graphics',['design','accent','wrapScale','insignia','logo','logoScale'],1.49,1.08,.01],
 ['Wheels',['rims','polish','rimColor','caliper'],1.17,1,.05],
 ['Exhaust',['tips','tipFinish','flames','flameColor','cloud','smoke','plume'],.49,.97,-.43]
]
function trim(show){
 if(road?.studioView)studio(0)
 road.previewLightsOff=false
 $('lampView').textContent='Lights on'
 $('lampView').setAttribute('aria-pressed','true')
 body.dataset.fleet='no'
 focusWheel(false)
 road.aimView=null;road.previewFire=false;road.previewSmoke=false
 body.dataset.trim=show?'yes':'no'
 $('mainTab').classList.toggle('chosen',!show);$('styleTab').classList.toggle('chosen',show)
 if(!show)return
 const [,baseList,angle,zoom,lift]=pages[group]
 const list=cfg.car>=14&&group===3?['cloud','smoke','plume']:baseList
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)Object.assign(road,{angle,zoom,lift})
 else road.aimView={angle,zoom,lift}
 if(group===2)focusWheel(true)
 road.previewSmoke=group===3;road.previewFire=group===3
 const ui=$('custom')
 ui.innerHTML='<div class="partTabs">'+pages.map(([name],i)=>'<button data-page="'+i+'" aria-pressed="'+(i===group)+'">'+(i===3&&cfg.car>=14?'Smoke':name)+'</button>').join('')+'</div><div class="parts"></div>'+
 '<div class="actions"><button id="resetCustom">Factory reset</button><button id="trimDone" class="primary">Done</button></div>'
 for(const b of ui.querySelectorAll('[data-page]'))b.onclick=()=>{group=+b.dataset.page;trim(true);ui.querySelector('[data-page="'+group+'"]').focus({preventScroll:true})}
 const target=ui.querySelector('.parts')
 const tones=group===2?[0xf4f7ff,0xb4c0d4,0x6b7078,0x202329,0xaa7347,0xeabb78,0x9f352c,0x215797,0x485d4f]:[0xe8ebef,0x9ca4ac,0x282a31,0x0f121a,0xd51a28,0xe87925,0xf5d140,0x155896,0x76c4db]
 function control(k){
  const el=document.createElement('div')
  target.append(el)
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
 list.forEach(control)
 if(group===3)target.insertAdjacentHTML('beforeend',cfg.car>=14?'<small>Electric drive. Tire smoke appears under hard braking or when sliding.</small>':'<small>Hard braking and slides make smoke. Shift or lift at high RPM for flames.</small>')
 $('resetCustom').onclick=()=>{applyBuild(true);save();trim(true);updateMenu()}
 $('trimDone').onclick=()=>{trim(false);updateMenu()}
 $('garage').scrollTop=0
}

$('edit').onclick=$('styleTab').onclick=()=>trim(true)
$('mainTab').onclick=()=>{trim(false);updateMenu()}
$('fleet').onclick=()=>{body.dataset.fleet=body.dataset.fleet==='yes'?'no':'yes';updateMenu()}
$('build').onclick=()=>trim(true)
$('tune').onclick=()=>setup()
$('find').onclick=()=>rooms()
let orbit=null
$('game').style.pointerEvents='auto'
$('game').onpointerdown=e=>{if(phase==='menu'||phase==='inspect'){focusWheel(false);road.aimView=null;orbit=[e.clientX,e.clientY];$('game').setPointerCapture(e.pointerId)}}
$('game').onpointermove=e=>{if(orbit!==null){
 if(road.studioView){
  road.seatPan=clamp(road.seatPan+(e.clientX-orbit[0])*.0015,-.36,.36)
  road.seatRaise=clamp(road.seatRaise+(e.clientY-orbit[1])*.0008,-.09,.149)
  orbit=[e.clientX,e.clientY];return
 }
 road.angle+=(e.clientX-orbit[0])*.009;road.lift=clamp(road.lift+(e.clientY-orbit[1])*.01,-.85,3.5);orbit=[e.clientX,e.clientY]}}
$('game').onlostpointercapture=()=>orbit=null
$('game').onwheel=e=>{
 if(road.studioView){road.seatZoom=clamp(road.seatZoom+e.deltaY*.00058,.61,1.11);return}
 if(phase==='menu'||phase==='inspect'){road.aimView=null;road.zoom=clamp(road.zoom+e.deltaY*.00068,.73,1.45)}}
function garage(){
 const inRoom=!!(duo.active||duo.saved||restoreRoad)
 duo.close()
 if(restoreRoad){Object.assign(cfg,restoreRoad);restoreRoad=null}
 $('signal').textContent=''
 trim(false)
 if(!inRoom)record()
 state('menu');d.reset();updateMenu()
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
 audio.start();state('run');updateMenu();last=performance.now();timer=last;frames=0;frameTimes=[];slow=0
 $('notes').textContent='WASD    Drive     /     C    Camera     /     L    Lights     /     H    Flash     /     Esc    Pause'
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
 dialog('<h2>Paused</h2>'+(duo.saved?'<p>'+(duo.code.startsWith('m')?'Quick match':'Room '+duo.code)+(duo.active?(duo.channel?.relay?' · Relay':' · Direct'):' · Open for rejoin')+'</p>':'')+stats()+'<button class="wide" id="inspectBody">Inspect &amp; repair body</button><button class="wide" id="pauseMusic">Music &amp; game audio</button><div class="actions"><button id="resume" class="primary">Resume</button><button id="config">Setup</button></div><div class="actions"><button id="restart">Restart</button><button class="primary" id="home">Garage</button></div>')
 $('pauseMusic').onclick=music
 $('inspectBody').onclick=inspect
 $('resume').onclick=()=>drive(false);$('config').onclick=setup;$('restart').onclick=()=>drive();$('home').onclick=garage
}
function setup(){
 section='setup'
 const options=[...(phase==='menu'?['density','flow','grip','launch']:[]),...(phase==='menu'||cfg.mode===0?(duo.active?['manual']:['manual','wet']):[]),'camera','quality',...(duo.active?[]:['light']),'units',...(cfg.car>=6?['projection']:[]),'volume','fps']
 dialog('<h2>Settings</h2><div id="opts">'+options.map(k=>'<div class="setting"><span>'+settings[k][0]+'</span><button aria-label="Previous '+settings[k][0]+'" id="prev-'+k+'">‹</button><button id="o-'+k+'">'+label(k)+'</button><button aria-label="Next '+settings[k][0]+'" id="next-'+k+'">›</button></div>').join('')+'</div>'+
 '<p>Sport responds faster. Street takes longer to change direction and loses steering grip under braking. Flash high beams to request space. A driver needs a clear lane to move.</p>'+
 '<p>WASD or arrows drive · C camera · Z/X look left/right in cockpit · L beams · H flash · J music · N skip · Q/E down/up · B repair · V inspect damage · M mute · R restart · F fullscreen · Esc pause<br>Controller uses the left stick, triggers, face buttons and bumpers.</p><button id="back" class="primary wide">Done</button>')
 for(let k of options)for(const id of ['prev-','o-','next-'])$(id+k).onclick=e=>{cycle(k,id==='prev-'||e.shiftKey?-1:1);$('o-'+k).textContent=label(k)}
 $('back').onclick=back
}
let recentCode=''
function music(){
 section='music'
 dialog('<h2>Music</h2><div id="musicList"></div><label class="mixLevel">Game audio <input type="range" min="0" max="4" step="1" id="mixVolume" value="'+cfg.volume+'"><output id="mixText">'+label('volume')+'</output></label><button class="wide primary" id="returnMusic">Done</button>')
 $('mixVolume').oninput=e=>{cfg.volume=+e.target.value;$('mixText').textContent=label('volume');$('sound').textContent=cfg.volume?'Sound on':'Sound off';save()}
 $('returnMusic').onclick=back
 radioMenu($('musicList'),()=>{if(phase==='pause')drive(false);else back()})
}
$('music').onclick=music
let cancelSearch,retrySearch
function stopSearch(){
 cancelSearch?.();cancelSearch=null;clearTimeout(retrySearch)
}
function findMatch(){
 stopSearch();duo.close();section='room'
 dialog('<h2>Finding a driver</h2><p id="status">Searching for another driver…</p><button class="wide" id="cancel">Cancel search</button>')
 $('cancel').onclick=back
 cancelSearch=search(career.driver,(code,host)=>{
  $('status').textContent='Match found · Connecting…'
  duo.open(code,host)
  retrySearch=setTimeout(()=>{if(!duo.active&&cancelSearch)findMatch()},17000)
 },msg=>{if($('status'))$('status').textContent=msg})
}
function rooms(){
 section='room'
 dialog('<h2>Drive together</h2><p>Pick a car first. The host sets the district, sky, weather and traffic. Both cars can collide. Repair your own car for free. Your partner sees your username, rank and score.</p><button id="findMatch" class="wide primary">Find match</button><button id="create" class="wide">Create private room</button><p>Or join with a room code</p><input id="code" placeholder="5 digits" inputmode="numeric" spellcheck="false" maxlength="5" autocomplete="off" aria-label="Room code"><div class="actions"><button id="cancel">Back</button><button id="join" class="primary">Join</button></div><p id="status">Two drivers · WebRTC with Firebase relay fallback</p>')
 $('cancel').onclick=back
 $('findMatch').onclick=findMatch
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
$('career').onclick=$('balance').onclick=()=>{
 section='career'
 panel.classList.add('career')
 standings(panel,career,cfg.mode,pack=>{
  const [,,,bodyColor,accent,rimColor,caliper,finish,rims,design]=pack
  Object.assign(cfg,{paint:-1,fiber:0,bodyColor,accent,rimColor,caliper,finish,rims,design})
  road.rebuild();trim(false);road.angle=2.24;road.zoom=1.1;road.lift=.33;save();updateMenu()
 },back,live)
}
$('onlineCount').onclick=()=>$('career').click()
function registration(){
 section='register'
 dialog('<form id="joinDrive"><small>YESHESI &nbsp; / &nbsp; PACIFIC LOOP</small><h2>Pick a username</h2><p>Your name, rank, car and best scores are public. Use a nickname. Credits, builds and progress stay in this browser.</p><input id="username" aria-label="Username" placeholder="Driver name" maxlength="16" minlength="3" required autocomplete="off" spellcheck="false" autofocus><p id="nameHint">3–16 letters, numbers or underscores</p><button id="enterGarage" class="primary wide">Enter garage</button></form>')
 $('username').focus()
 $('joinDrive').onsubmit=e=>{
  e.preventDefault()
  const name=$('username').value.trim()
  if(!validName(name)){$('nameHint').textContent='Use 3–16 letters, numbers or underscores.';return}
  panel.close();section='menu';live.enter(name);welcome()
 }
}
let newsTimer
function preview(manual){
 const key='yeshesi.notes.19'
 if(!manual){
  try{if(storage?.getItem(key))return;storage?.setItem(key,'seen')}catch{}
 }
 const box=$('preview')
 const updates=[
  ['car6.jpg','Nine new shapes','Drag to see the new rear lights and trim.'],
  ['seats.jpg','New interiors','Choose a seat color for each car.'],
  ['cockpit.jpg','Windshield speed','See your speed through turns in cockpit view.']
 ]
 let i=0
 const next=()=>{
  clearTimeout(newsTimer)
  if(i===updates.length||phase!=='menu'){box.hidden=true;return}
  const [image,title,detail]=updates[i++],url='drive/'+image
  box.hidden=false;box.innerHTML='<img alt=""><span><b>'+title+'</b><small>'+detail+'</small></span><button aria-label="Skip updates">×</button>'
  box.firstChild.src=window.media?.[url]||url
  box.lastChild.onclick=()=>{clearTimeout(newsTimer);box.hidden=true}
  newsTimer=setTimeout(next,3150)
 }
 next()
}
$('news').onclick=()=>preview(true)
function movie(){
 section='movie'
 dialog('<small>NIGHTSHIFT EXPRESS &nbsp; / &nbsp; YESHESI</small><h2>We rebuilt the whole game.</h2><video id="reel" playsinline muted autoplay controls aria-label="Original and rebuilt gameplay"></video><p>Sixteen cars. New lighting, cockpit views and live races. Your garage is ready.</p><button class="wide primary" id="skipFilm">Enter garage</button>')
 const video=$('reel')
 video.src=window.media?.['drive/rebuilt.mp4']||'drive/rebuilt.mp4'
 video.muted=true
 video.onended=()=>{if(section==='movie')back()}
 video.onerror=()=>{if(section==='movie'&&video.isConnected)back()}
 $('skipFilm').onclick=back
 try{storage?.setItem('yeshesi.film.v1','seen')}catch{}
}
$('replay').onclick=movie
function welcome(){
 if(/^#room=[0-9]{5}$/.test(location.hash)){
  recentCode=parseRoom(location.hash);rooms();$('status').textContent='Invite ready. Select Join to connect.'
  history.replaceState(null,'',location.pathname+location.search)
 }else{
  let seen=false
  try{seen=storage?.getItem('yeshesi.film.v1')}catch{}
  if(seen)preview(false);else movie()
 }
}
function back(){
 if(section==='movie'){$('reel').pause();panel.close();section='menu';preview(false);return}
 if(section==='race'){exitRace();return}
 if(section==='raceHold'){resumeRace();return}
 if(section==='music'){if(phase==='pause')paused();else{panel.close();section='menu'}return}
 if(section==='career'){live.stop?.();panel.close();panel.classList.remove('career');section='menu';updateMenu();return}
 if(section==='room'){stopSearch();duo.close();section='menu';panel.close();return}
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
$('drive').onclick=()=>drive();$('setup').onclick=setup;$('pause').onclick=()=>phase==='circuit'?holdRace():pause()
function mute(){cfg.volume=cfg.volume?0:3;save();updateMenu();if(phase==='run')popup(cfg.volume?'SOUND ON':'MUTED',.65)}
$('sound').onclick=mute
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await body.requestFullscreen()}catch{}}
function exitRace(){
 race.leave();body.dataset.track='no';section='menu';state('menu');updateMenu()
}
function holdRace(){
 if(section==='raceHold')return
 section='raceHold'
 if(!race.mine){race.held=Date.now();race.active=false;audio.mute()}
 dialog('<h2>'+(race.mine?'Race in progress':'Paused')+'</h2><button class="primary wide" id="continueRace">Continue</button><button class="wide" id="leaveRace">Leave race</button>')
 $('continueRace').onclick=resumeRace;$('leaveRace').onclick=exitRace
}
function resumeRace(){
 if(!race.mine){race.go+=Date.now()-race.held;race.active=true}
 section='racing';panel.close();last=performance.now()
}
$('raceMenu').onclick=()=>{
 section='race'
 race??=new Race(road,audio,live,{
  dialog,exit:exitRace,
  run(){
   section='racing';state('circuit');body.dataset.track='yes';body.dataset.camera=0;body.dataset.cruise='no'
   $('rain').getContext('2d')?.clearRect(0,0,$('rain').width,$('rain').height)
   last=performance.now()
  },
  result(order){
   section='race'
   dialog('<h2>Race results</h2>'+order.map((r,i)=>'<div class="row"><b>'+(i+1)+' &nbsp; '+r.name+'</b><span>'+(r.finish?r.finish.toFixed(2)+' s':'Racing')+'</span></div>').join('')+'<div class="actions"><button id="repeatGT">Race menu</button><button class="primary" id="endGT">Garage</button></div>')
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
 if(code==='KeyN')nextSong()
 if(code==='KeyJ'&&!$('radioDock').hidden){stopRadio();return}
 if(phase==='circuit'){
  if(code==='KeyC')race.hood=!race.hood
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
  if(code==='KeyI'&&cfg.car>=6)studio(1)
  if(code==='KeyJ')music()
  if(code==='KeyU')preview(true)
  if(code==='KeyL')$('career').click()
  if(code==='Escape')trim(false)
  if(['Enter','Space'].includes(code))drive()
  if(code==='ArrowRight'||code==='ArrowLeft'){cycle('car',code==='ArrowRight'?1:-1);if(body.dataset.trim==='yes')trim(true)}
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
 if(panel.open&&e.code!=='Escape')return
 if(phase==='menu'&&e.target.matches?.('input')&&e.code!=='Escape')return
 if(phase==='inspect'&&document.activeElement.matches('button:focus-visible')&&['Enter','Space'].includes(e.code))return
 if(!panel.open&&phase==='menu'&&document.activeElement.matches('a:focus-visible,button:focus-visible')&&['Enter','Space'].includes(e.code))return
 if(['Space','Escape','Enter','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault()
 if(!e.repeat)action(e.code)
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();if(!$('radioDock').contains(document.activeElement))pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(phase==='circuit'&&race.active&&!race.mine)holdRace();else pause()}})
for(let el of $('touch').children){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(el.dataset.key)keys.add(el.dataset.key);else action(el.dataset.action)}
 el.onlostpointercapture=()=>keys.delete(el.dataset.key)
}
let lastBtns=[]
function controls(dt){
 const p=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.mapping==='standard')
 if(p){
  const garage=phase==='menu'&&!panel.open,inside=garage&&road.studioView
  const binds=inside?{0:'KeyC',1:'Escape',2:'KeyC',3:'KeyI',4:'ArrowLeft',5:'ArrowRight',14:'ArrowLeft',15:'ArrowRight'}
   :garage?{1:'Escape',3:'KeyI',4:'ArrowLeft',5:'ArrowRight',9:'Enter',14:'ArrowLeft',15:'ArrowRight'}
   :{0:'KeyH',2:'KeyC',3:'KeyB',4:'KeyQ',5:'KeyE',9:phase==='run'?'Escape':'Enter'}
  const pressed=i=>p.buttons[i]?.pressed&&!lastBtns[i]
  if(inside){
   const axis=i=>Math.sign(p.axes[i]||0)*clamp((Math.abs(p.axes[i]||0)-.16)/.84)
   road.seatPan=clamp(road.seatPan+axis(0)*dt*.53,-.36,.36)
   road.seatRaise=clamp(road.seatRaise+axis(1)*dt*.23,-.09,.149)
   road.seatZoom=clamp(road.seatZoom+((p.buttons[6]?.value||0)-(p.buttons[7]?.value||0))*dt*.5,.61,1.11)
   if(inside===1&&(pressed(12)||pressed(13)))stepColor(pressed(12)?-1:1)
  }
  for(const i in binds)if(pressed(i)){action(binds[i]);break}
  lastBtns=p.buttons.map(b=>b.pressed)
 }else lastBtns=[]
 const axis=p?.axes[0]||0
 return {gas:keys.has('KeyW')||keys.has('ArrowUp')?1:p?.buttons[7]?.value||0,
 brake:keys.has('KeyS')||keys.has('ArrowDown')||keys.has('Space')?1:p?.buttons[6]?.value||0,
 steer:clamp((keys.has('KeyD')||keys.has('ArrowRight'))-(keys.has('KeyA')||keys.has('ArrowLeft'))+Math.sign(axis)*clamp((Math.abs(axis)-.105)/.895)**1.4,-1,1)}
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
function hud(){
 $('checkBody').hidden=!d.damage
 if(d.remote){
   const t=d.remote,gap=t.s-d.s
   $('signal').textContent=(duo.profile?named(duo.profile)+'  ·  '+t.points.toLocaleString()+' pts':specs[t.model].name)+'   ·   '+(gap>=0?'+':'')+Math.round(gap)+' m   ·   '+Math.round(duo.ping)+' ms'
 }else $('signal').textContent=''
 $('where').textContent=districts[zone(d.s)]
 const miles=!cfg.units
 $('dist').textContent=((d.s-d.start)/(miles?1609.344:1000)).toFixed(1)+(miles?' MI':' KM')+'  /  '+String(Math.floor(d.age/60)).padStart(2,'0')+':'+(d.age%60).toFixed(3).padStart(6,'0')
 const left=Math.max(0,Math.ceil(d.duration-d.age))
 $('challenge').textContent=d.duration?['','DAILY','SPRINT','ENDURANCE'][cfg.mode]+'   '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):''
 $('score').textContent=d.points.toLocaleString('en-US');$('points').toggleAttribute('data-wide',d.points>=1000000)
 $('chain').textContent='×'+d.combo.toFixed(1)
 $('ttl').style.setProperty('--ttl',100-clamp(d.ttl/6.5)*100+'%')
 $('speed').textContent=speed(d.v);$('gear').textContent=d.car.ev?'D':d.gear
 if(cfg.camera!==1)dial(d.rpm,d.car.ev)
 $('pop').style.opacity=+(popUntil>d.age);$('notes').style.opacity=+(d.age<showHint)
 $('stats').textContent=cfg.fps?fps+' FPS  '+road.r.domElement.width+'px':''
}
function loop(t){
 requestAnimationFrame(loop)
 const elapsed=Math.max(0,t-last),dt=Math.min(.1,elapsed/1000)
 if((phase==='menu'||phase==='inspect')&&elapsed<(cfg.quality===1?31:15))return
 last=t
 if(phase==='load'||document.hidden)return
 const input=controls(dt)
 if(phase==='inspect'){road.render(inspection,0,true,t*.001,dt);return}
 if(phase==='circuit'){race.tick(dt,input);return}
 if(phase==='pause'||phase==='result'||(panel.open&&(section==='career'||section==='music'||section==='room')))return
 if(phase==='run'){
  acc+=dt
  const moved=acc>=.01
  while(acc>=1/100&&phase==='run'){acc-=.01;d.step(.01,input)}
  if(phase!=='run')return
  if(duo.active)duo.tick(dt)
  if(t-previous>20){audio.tick(d,cfg.volume*.25,cfg.camera===1);previous=t}
  d.look+=((cfg.camera===1?Number(keys.has('KeyX'))-Number(keys.has('KeyZ')):0)-d.look)*(1-Math.exp(-9*dt))
  if(moved||duo.active)highwayMap(radar,d,arrow)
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
  if(!presets[cfg.car]&&cfg.car>=6&&cfg.car<15&&cfg.rims===defaults.rims)cfg.rims=6
  road=new Road($('game'),cfg,text=>$('loadStatus').textContent=text)
  d=new Drive(cfg,event);await road.ready
  window.addEventListener('contextmenu',e=>{if(e.target===$('game'))e.preventDefault()})
  addEventListener('resize',()=>{road.resize();if(phase==='menu')centerCar()})
  road.cabin.rain=storm
  road.cabin.build(d)
  road.primeCockpit()
  duo=new Duo(d,{
   paused:()=>phase==='pause'||phase==='inspect',
   code(s){recentCode=s;if($('code')&&panel.open){$('code').value=s;$('copy').disabled=$('invite').disabled=!(duo.peer?.open||duo.relayReady)}},
   profile:()=>[career.driver,career.rank,live.name],
   rival:(driver,rank,car,points)=>career.rival(driver,rank,car,points),
   start(){stopSearch();drive(true,true)},
   restore(s){restoreRoad=s},
   hold(on){if(on)pause(true);else if(phase==='pause'||phase==='inspect')drive(false,true)},
   status(s){if(duo.code?.startsWith('m')&&s.includes(duo.code))s=phase==='run'?'Driver left · Solo':'Connecting drivers…';if($('status')&&panel.open)$('status').textContent=s;else popup(s)},
   lost(s){if(cancelSearch)return findMatch();if(phase==='menu'){rooms();$('status').textContent=s}else{popup(s,3);$('signal').textContent='';if(phase==='pause'){$('panel').querySelector('h2').textContent='Driver left · Solo'}}}
  })
  addEventListener('pagehide',()=>{stopSearch();duo.close()})
  if(location.search.includes('bench'))window.bench={get race(){return race},live,career,duo,road,d,cfg,frameTimes:()=>frameTimes,phase:()=>phase,audio}
  road.render(d,cfg.camera,true,0,0);state('menu');updateMenu();requestAnimationFrame(loop)
  document.fonts.ready.then(primeInstruments)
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
