import {countTo} from './wallet.js'
import {partsCatalog,buildStats,price} from './upgrades.js'
import {mass} from './contact.js'
import {clamp,mod,specs} from './sim.js'

const paints=[
 ['Pure white',0xffffff],['Porcelain',0xf9f5ea],['Ice white',0xe1ecfb],['Titanium',0x9da8b9],
 ['Smoked steel',0x505a6e],['Obsidian',0x171c26],['Piano black',0x040406],['Black cherry',0x490c1d],
 ['Rosso',0xcd1323],['Lava',0xf7571a],['Sunburst',0xfcc143],['Sage',0x92ac98],
 ['Malachite',0x085a49],['Atlantic',0x133984],['Glacier',0x56b6d7],['Amethyst',0x574478]
]
const finishes=['Gloss','Satin','Chrome','Metallic','Pearl','Color shift']
const paths=[
 'M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0C19 11 14 7 12 3ZM8 15q0 3 3 4',
 'M3 12l3-6h12l3 6v6h-2v-2H5v2H3v-6ZM4 11h16M6 13h2m8 0h2',
 'M4 18 13 4h3L7 18ZM11 18l7-11m-3 11 5-8',
 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM12 10V3m2 8 6-2m-6 4 4 6m-8-6-4 6m4-8L4 9',
 'M3 16h6l6-5h6V7h-7l-7 5H3ZM18 7v4M6 18H3m11-3h-2m9-1h-4',
 'M3 17a10 10 0 1 1 18 0H3Zm9-4 5-6m-5-2v2m-6 3h2m8 3h2'
]
export function tabButton(name,i,group){
 return '<button data-page="'+i+'" aria-pressed="'+(i===group)+'" title="'+name+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[[1,2,3,4,0,5][i]]+'"/></svg>'+name+'</button>'
}
const css=n=>'#'+n.toString(16).padStart(6,'0')
export function fromHSV(h,s,v){
 const f=n=>{const k=mod(n+h/60,6);return Math.round(255*v*(1-s*Math.max(0,Math.min(1,k,4-k))))}
 return (f(5)<<16)|(f(3)<<8)|f(1)
}
export function toHSV(rgb,hue=0){
 const r=(rgb>>16)/255,g=((rgb>>8)&255)/255,b=(rgb&255)/255
 const v=Math.max(r,g,b),d=v-Math.min(r,g,b)
 const h=d?60*mod(v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d,6):hue
 return [h,v?d/v:0,v]
}
// The paint shop and the vinyl editor share an in-game picker. It works
// in fullscreen, with touch and with a keyboard, without an OS color dialog.
export const colorField='<div class="mixPaint"><div id="shadeField" role="group" aria-label="Drag to adjust saturation and brightness"><i></i></div><input aria-label="Hue" type="range" id="hue" min="0" max="359" step="1">'+
 '<div class="fine"><label>Saturation <input id="sat" type="range" min="0" max="100" step="1"><output></output></label><label>Brightness <input id="val" type="range" min="0" max="100" step="1"><output></output></label></div></div>'
export function mixColor(root,hex,initial,commit,ink=false){
 const find=s=>root.querySelector(s)
 const hue=find('#hue'),sat=find('#sat'),val=find('#val'),field=find('#shadeField')
 let h=208,s=0,v=1
 function sync(rgb){
  root.style.setProperty('--hue',h)
  root.style.setProperty('--sx',(s*100)+'%')
  root.style.setProperty('--sy',((1-v)*100)+'%')
  hex.value=css(rgb).slice(1).toUpperCase();hex.removeAttribute('aria-invalid')
  hue.value=Math.round(h);sat.value=Math.round(s*100);val.value=Math.round(v*100)
  for(const slider of [sat,val])slider.nextElementSibling.textContent=slider.value+'%'
 }
 function reset(rgb){[h,s,v]=toHSV(rgb,h);sync(rgb)}
 function change(){const rgb=fromHSV(h,s,v);sync(rgb);commit(rgb)}
 function parse(){
  let raw=hex.value.trim().replace(/^#/,'')
  if(/^[a-f\d]{3}$/i.test(raw))raw=Array.from(raw,x=>x+x).join('')
  if(/^[a-f\d]{6}$/i.test(raw)){
   const color=parseInt(raw,16);reset(color);commit(color);return true
  }
  hex.setAttribute('aria-invalid','true')
 }
 hex.onchange=parse
 hex.onfocus=()=>hex.select()
 hex.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(parse())hex.blur()}
  if(e.key==='Escape'){e.stopPropagation();sync(fromHSV(h,s,v));hex.blur()}
 }
 const select=e=>{
  const box=field.getBoundingClientRect()
  s=clamp((e.clientX-box.left)/box.width);v=clamp(1-(e.clientY-box.top)/box.height)
  change()
 }
 field.onpointerdown=e=>{if(e.isPrimary&&e.button===0){field.setPointerCapture(e.pointerId);select(e)}}
 field.onpointermove=e=>{if(field.hasPointerCapture(e.pointerId))select(e)}
 hue.oninput=()=>{
  h=+hue.value
  // A black or white cutout has no hue. Make the first hue drag visible.
  if(ink&&(s<.015||v<.04)){s=.83;v=.94}
  change()
 }
 sat.oninput=()=>{s=+sat.value/100;change()}
 val.oninput=()=>{v=+val.value/100;change()}
 reset(initial)
 return reset
}
export function paintPanel(root,cfg,commit){
 root.innerHTML='<section class="finishes">'+finishes.map((label,i)=>'<button data-finish="'+i+'"><i></i>'+(i===1&&cfg.car===15?'Steel':label)+'</button>').join('')+'</section>'+
  '<div class="swatchTitle"><strong></strong><button id="switchCoat"></button><label><span>#</span><input id="hexPaint" spellcheck="false" maxlength="7" aria-label="Paint hex code" autocomplete="off"></label></div>'+
  '<section class="factoryColors">'+paints.map(([name,c])=>'<button data-tint="'+c+'" title="'+name+'" aria-label="'+name+'" style="--tint:'+css(c)+'"></button>').join('')+'</section>'+colorField
 const find=s=>root.querySelector(s)
 const tones=root.querySelectorAll('[data-tint]'),types=root.querySelectorAll('[data-finish]')
 const other=find('#switchCoat')
 let key='bodyColor'
 const reset=mixColor(root,find('#hexPaint'),cfg[key],change)
 function sync(){
  root.style.setProperty('--tone',css(cfg.bodyColor))
  root.style.setProperty('--flip',css(cfg.flip))
  find('.swatchTitle strong').textContent=paints.find(a=>cfg[key]===a[1])?.[0]||'Custom color'
  for(const t of tones)t.setAttribute('aria-pressed',String(+t.dataset.tint===cfg[key]))
  for(const t of types)t.setAttribute('aria-pressed',String(+t.dataset.finish===cfg.finish))
  other.hidden=cfg.finish!==5
  other.textContent=key==='bodyColor'?'Edit shift':'Edit base'
  other.style.setProperty('--second',css(key==='bodyColor'?cfg.flip:cfg.bodyColor))
 }
 function change(rgb){cfg[key]=rgb;cfg.paint=-1;sync();commit()}
 for(const t of tones)t.onclick=()=>{reset(+t.dataset.tint);change(+t.dataset.tint)}
 for(const t of types)t.onclick=()=>{
  cfg.finish=+t.dataset.finish
  key='bodyColor';reset(cfg[key]);sync();commit()
 }
 other.onclick=()=>{key=key==='bodyColor'?'flip':'bodyColor';reset(cfg[key]);sync()}
 sync()
}

const fmt=n=>n.toLocaleString('en-US')
const numeral=['Stock','I','II','III']
export function upgradePanel(root,cfg,career,changed,preview,prize){
 const car=cfg.car,ev=!!specs[car].ev,build=career.build(car)
 let selected=prize?partsCatalog.findIndex(p=>p.key===prize.key):1,choice=prize?.level,notice=''
 const names=p=>ev&&p.electric?p.electric:p.name
 function stats(levels){
  const spec=buildStats(levels,car)
  return [spec.horsepower,Math.round(mass[car]*spec.weight),Math.round(specs[car].limit*spec.speed*(cfg.units?3.6:2.23694)),spec.tank.toFixed(1)]
 }
 function render(focus,removed){
  const p=partsCatalog[selected],key=p.key,current=build.fitted[key]||0,owned=build.owned[key]||0
  if(choice===undefined)choice=owned>current?owned:owned<3?owned+1:current
  preview(names(p)+'   /   '+(choice?'Stage '+numeral[choice]:'Stock')+(choice!==current?' preview':' fitted'),key,choice,current,removed)
  const cost=price(p,owned,choice),short=cost-career.credits
  const old=stats(build.fitted),next=stats({...build.fitted,[key]:choice})
  const disabled=short>0||choice===current
  const action=choice===current?'Installed':short>0?'Need '+fmt(short)+' more CR':cost?'Buy & install  ·  '+fmt(cost)+' CR':'Fit '+(choice?'stage '+numeral[choice]+'  ·  Owned':'stock')
  const effect=(p.values[choice]||0)+(key==='boost'?' s':'%')+' '+(key==='boost'?'boost':p.unit)
  root.innerHTML='<section class="buildStats">'+['HP','kg',cfg.units?'km/h':'mph',ev?'Boost (s)':'N₂O (s)'].map((unit,i)=>'<span><small>'+unit+'</small><b>'+next[i]+'</b>'+(old[i]!==next[i]?'<s>'+old[i]+'</s>':'')+'</span>').join('')+'</section>'+
   '<div class="upgradeList">'+partsCatalog.map((part,i)=>'<button data-part="'+i+'" aria-pressed="'+(i===selected)+'"><span>'+names(part)+(build.owned[part.key]>(build.fitted[part.key]||0)?'<em class="inStock" title="Higher stage owned" aria-label="Higher stage owned"></em>':'')+'</span><i data-level="'+(build.fitted[part.key]||0)+'" aria-label="'+(build.fitted[part.key]||0)+' of 3"></i></button>').join('')+'</div>'+
   '<div class="tuning"><div><b>'+names(p)+'</b><small>'+effect+'</small></div>'+
   '<section class="stage">'+numeral.map((label,i)=>'<button aria-pressed="'+(i===choice)+'" data-stage="'+i+'" '+(i>0&&i<=owned?'data-owned title="Owned"':'')+'>'+label+'</button>').join('')+'</section>'+
   '<p role="status">'+(notice||(ev&&p.evEffect?p.evEffect:p.effect))+'</p><button id="install" '+(disabled?'disabled':'')+'>'+action+'</button>'+
   '<small>'+(career.temporary?'Storage unavailable. Purchases last this session.':(cfg.mode&&cfg.mode!==4?'This event runs stock. ':'')+'Active in Free drive, Cruise and Online.')+'</small></div>'
  for(const b of root.querySelectorAll('[data-part]'))b.onclick=()=>{
   selected=+b.dataset.part;choice=undefined;notice='';render('[data-part="'+selected+'"]')
  }
  for(const b of root.querySelectorAll('[data-stage]'))b.onclick=()=>{
   choice=+b.dataset.stage;notice='';render('[data-stage="'+choice+'"]')
  }
  root.querySelector('#install').onclick=()=>{
   if(disabled||!career.fit(car,key,choice))return
   const from=p.values[current],to=p.values[choice]
   notice=key==='boost'?from+' s → '+to+' s'+(choice?'   ·   Hold Shift above '+(cfg.units?'32 km/h':'20 mph'):'   ·   Boost removed'):
    key==='power'||key==='turbo'?old[0]+' → '+next[0]+' HP   ·   '+old[2]+' → '+next[2]+(cfg.units?' km/h':' mph'):
    key==='light'?old[1]+' → '+next[1]+' kg   ·   '+to+'% lighter':
    from+'% → '+to+'% '+p.unit+'   ·   '+names(p)+' '+numeral[choice]
   changed(cost,key);render('[data-stage="'+choice+'"]',current)
   const confirm=root.querySelector('#install')
   confirm.classList.add('purchased')
   confirm.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 4 4 10-10"/></svg>Installed'+(cost?' · '+fmt(cost)+' CR paid':choice?' · Owned':' · Stock')
   const stats=root.querySelectorAll('.buildStats b')
   for(let i=0;i<stats.length;i++)if(next[i]!==old[i]){
    countTo(stats[i],+old[i],+next[i],i===3?1:0,268)
    stats[i].classList.add('tuned')
   }
  }
  if(focus)root.querySelector(focus)?.focus({preventScroll:true})
 }
 render()
}
