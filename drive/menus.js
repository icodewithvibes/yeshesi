import {specs,districts,zone} from './sim.js'
const $=id=>document.getElementById(id)
const path={
 drive:'M4 13a8 8 0 1 1 16 0v1l-3 4H7l-3-4zM12 13l4-5M8 14h1m6 0h1',
 monitor:'M3 4h18v13H3Zm5 17h8m-4-4v4',
 sound:'M4 9h4l5-4v14l-5-4H4ZM16 8q4 4 0 8m3-11q6 7 0 14',
 music:'M8 17V6l12-3v12M8 10l12-3M8 17a3 2.5 0 1 0 0 1M20 15a3 2.5 0 1 0 0 1',
 controls:'M8 6h8q4-1 5 5l1 6q0 4-5 0l-2-2H9l-2 2q-5 4-5 0l1-6q1-6 5-5ZM6 11h4m-2-2v4m7-1h.1m2.9-2h.1',
 resume:'M6 4v16l13-8Z',
 inspect:'M2 12Q12-2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 setup:'M3 7h5m4 0h9M3 17h9m4 0h5M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM16 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 garage:'M3 21V8l9-5 9 5v13M7 21V11h10v10m-10-7h10M7 17h10',
 retry:'M4 5v6h6M4 11a8.2 8.2 0 1 1 1 6',
 group:'M3 20v-2c0-6 12-6 12 0v2m-3-13a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm4-3a3 3 0 0 1 0 6m1 4q4 1 4 6',
 close:'M6 6l12 12M6 18 18 6',
 keyboard:'M2 6h20v13H2zM5 10h1m3 0h1m3 0h1m3 0h1M7 15h10'
}
export const symbol=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path[k]+'"/></svg>'
const picture=(key,desc='')=>'<img alt="'+desc+'" src="'+(window.media?.[key]||key)+'">'
export const menuAction=(id,icon,word,hint='')=>'<button id="'+id+'">'+symbol(icon)+word+(hint?'<kbd>'+hint+'</kbd>':'')+'</button>'
export function pauseSheet(d,duo,career,speed,label,roomList){
 const cfg=d.cfg,car=specs[cfg.car]
 const stats=[['Passes',d.passes],['Cuts',d.cuts],['Best chain',d.bestChain],['Peak '+label('units'),speed(d.peak)]]
 const region=districts[zone(d.s)].toLowerCase().replace(/\b\w/g,v=>v.toUpperCase())
 const qualifier=duo.active?duo.count===2||duo.host?'Room paused':'You’re paused':'Paused'
 const earned=career.mode>=0?'+'+career.gained.toLocaleString()+' XP &nbsp; · &nbsp; +'+career.earned.toLocaleString()+' CR':'Cruise · Unscored'
 return '<div class="pauseHead"><div><div class="overline">'+region+' &nbsp; / &nbsp; '+label('mode')+'</div><h2>'+qualifier+'</h2></div><div class="sessionTime">'+String(Math.floor(d.age/60)).padStart(2,'0')+':'+String(Math.floor(d.age%60)).padStart(2,'0')+'<span>'+((d.s-d.start)/(cfg.units?1000:1609.344)).toFixed(2)+(cfg.units?' km':' mi')+'</span></div></div>'+
 '<div class="pauseSplit"><div class="session">'+picture('drive/car'+cfg.car+'.jpg')+'<span class="sessionCar">'+car.name+'</span><div class="sessionResult"><div class="sessionScore">'+d.points.toLocaleString()+' <small>pts</small></div><div class="sessionEarn">'+earned+(career.runPrizes.length?'<br>'+career.runPrizes.length+' new item'+(career.runPrizes.length===1?'':'s')+' in Rewards':'')+'</div></div></div>'+
 '<div class="pauseActions">'+menuAction('resume','resume','Resume','Esc')+
 menuAction('inspectBody','inspect',d.damage?'Inspect & repair':'Inspect car','V')+menuAction('config','setup','Settings')+menuAction('pauseMusic','music','Music','J')+
 menuAction('restart','retry',duo.active?(duo.host?'Restart all':'Regroup'):'Restart','R')+menuAction('home','garage','Garage')+'</div></div>'+
 '<div class="sessionStats">'+stats.map(([k,n])=>'<div><b>'+n+'</b><small>'+k+'</small></div>').join('')+'</div>'+roomList
}
const titles={density:'Traffic',grip:'Handling',manual:'Gearbox',launch:'Start',quality:'Graphics',projection:'Windshield',units:'Units',fps:'Frame rate',flow:'Traffic speed',volume:'Game audio',invites:'Join requests',lyrics:'Music display'}
export function settingsUI({options,cfg,settings,cycle,label,done,initial,quick}){
 const sections=[
  ['Driving','drive',['density','flow','grip','manual','launch','invites']],
  ['Display','monitor',['quality','camera','projection','units','fps']],
  ['Weather','setup',['wet','light']],
  ['Sound','sound',['volume','lounge','menuFx','lyrics']],
  ['Controls','controls',[]]
 ].map(([name,k,list])=>[name,k,list.filter(k=>options.includes(k))]).filter(([name,,items])=>items.length||name==='Controls')
 const nav=$('setupTabs'),area=$('opts')
 function group(i){
  const [name,,list]=sections[i]
  Array.from(nav.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
  if(name==='Controls'){
   const rows=[['Accelerate / brake','W · S','R2 · L2'],['Steer','A · D','Left stick'],['Boost','Shift','○'],['Camera','C','□'],['Flash lights','H','×'],['Shift down / up','Q · E','L1 · R1'],['Repair','B','△'],['Pause','Esc','Options'],['Look in cockpit','Z · X',''],['Play or pause / skip','J · N',''],['Inspect damage','V',''],['Mute / fullscreen','M · F',''],['Profile in garage','G','D-pad up']]
   area.innerHTML='<div class="shortcuts">'+rows.map(([label,key,pad])=>'<div><span>'+label+'</span><kbd>'+key+'</kbd><kbd>'+pad+'</kbd></div>').join('')+'</div>'
   return
  }
  area.innerHTML=list.map(k=>'<div class="setField set-'+k+'"><div class="setTitle">'+(titles[k]||settings[k][0])+'</div><div class="setPicks">'+settings[k].slice(1).map((val,n)=>'<button data-for="'+k+'" data-value="'+n+'" aria-pressed="'+(n===cfg[k])+'">'+(k==='wet'?picture('drive/wet'+n+'.jpg'):'')+'<span>'+val+'</span></button>').join('')+'</div></div>').join('')
  const tip=document.createElement('div');tip.className='settingsTip';area.append(tip)
  function hint(){
   if(name==='Driving')tip.textContent=cfg.grip?'Street uses road tire grip and longer steering transitions.':'Sport responds faster to quick taps. Flash your lights to ask traffic to make room.'
   if(name==='Display')tip.textContent=['Adapts detail and resolution to the time each frame takes.','Keeps the gauges and menus sharp. Lighter reflections and distant cars leave more time for steering.','Uses full bodywork, higher-resolution reflections and longer views.'][cfg.quality]
   if(name==='Weather')tip.textContent=['Clear pavement and long sightlines.','Damp road, reflections and light spray.','Moving rain, heavier spray and less grip.','A low marine layer reduces visibility.','Heavy rain and reduced grip. Brake early.'][cfg.wet]
   if(name==='Sound')tip.textContent='Game audio off mutes the engine, garage and menus. Adjust your songs separately in Music.'
  }
  hint()
  for(const b of area.querySelectorAll('button'))b.onclick=()=>{
   const key=b.dataset.for
   if(cfg[key]!==+b.dataset.value)cycle(key,+b.dataset.value-cfg[key])
   for(const c of b.parentNode.children)c.setAttribute('aria-pressed',String(+c.dataset.value===cfg[key]))
   quick?.(key);hint()
  }
 }
 for(const [i,[name,k]] of sections.entries()){
  const b=document.createElement('button')
  b.innerHTML=symbol(k)+name;b.onclick=()=>group(i);nav.append(b)
 }
 group(Math.max(0,sections.findIndex(([name])=>name===initial)))
 $('back').onclick=done
}
export function panelPad(panel,pressed,back){
 const focus=document.activeElement,all=[...panel.querySelectorAll('input:not([hidden]),textarea,summary,button')].filter(b=>!b.disabled&&b.getClientRects().length)
 if(pressed(1)||pressed(9)){back();return}
 if(pressed(0)){(all.includes(focus)?focus:all[0])?.click();return}
 if(![12,13,14,15].some(pressed))return
 if(!all.includes(focus)){all[0]?.focus();return}
 const dx=+pressed(15)-pressed(14),dy=+pressed(13)-pressed(12)
 if(dy>0&&+focus.dataset.picture>=12){
  panel.querySelector('.profileEnd .primary')?.focus();return
 }
 if(dx&&focus.type==='range'){
  if(dx>0)focus.stepUp();else focus.stepDown()
  focus.dispatchEvent(new Event('input'));return
 }
 const mid=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
 const [x,y]=mid(focus)
 let target,score=Infinity
 for(const b of all){
  const [l,t]=mid(b)
  const ahead=(l-x)*dx+(t-y)*dy,side=Math.abs((l-x)*dy+(t-y)*dx)
  const s=ahead+side*2.1
  if(ahead>2&&s<score){target=b;score=s}
 }
 target?.focus()
}
