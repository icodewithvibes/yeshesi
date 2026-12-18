import {prizeName,prizeDetail} from './prizes.js'
import {partsCatalog,partKey} from './upgrades.js'
import {specs} from './sim.js'
// The balance itself is always the saved number. Tween only the readout.
const number=new Intl.NumberFormat('en-US')
const short=n=>number.format(n)
const stamp=()=>'<img class="credit" src="'+(window.media?.['drive/credit.webp']||'drive/credit.webp')+'" alt="">'
const clocks=new WeakMap()
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
export function countTo(node,start,end,places=0,delay=0){
 if(!node)return
 cancelAnimationFrame(clocks.get(node))
 const show=n=>node.textContent=places?n.toFixed(places):short(Math.round(n))
 if(start===end||reduced()){show(end);return}
 const time=performance.now()+delay
 const step=t=>{
  if(!node.isConnected)return
  const p=Math.max(0,Math.min(1,(t-time)/680))
  show(end+(start-end)*Math.pow(1-p,3))
  if(p<1)clocks.set(node,requestAnimationFrame(step))
  else clocks.delete(node)
 }
 show(start)
 clocks.set(node,requestAnimationFrame(step))
}
export function wallet(node,total,rank='',charge=0){
 if(!node)return
 const label=(rank?rank+' · ':'')+short(total)+' credits'
 node.setAttribute('aria-label',label+(rank||node.id==='workshopBalance'?' · View rewards':''))
 node.innerHTML=(rank?'<span class="walletRank">'+rank+'</span>':'')+
  '<span class="creditLine">'+stamp()+'<b></b> CR</span>'+
  (charge?'<span class="receipt">−'+short(charge)+'</span>':'')
 countTo(node.querySelector('b'),total+charge,total)
 if(charge)node.querySelector('.credit').classList.add('charged')
}
const displayParts=[...partsCatalog,...partsCatalog.filter(p=>p.electric)]
const media=path=>window.media?.[path]||path
const revealed=new Map()
export function warmPrizes(c,car){
 const asset=path=>{
  if(revealed.has(path))return
  const img=new Image()
  img.src=media(path)
  revealed.set(path,img)
  img.decode().catch(()=>revealed.delete(path))
 }
 document.documentElement.style.setProperty('--parts-sheet','url("'+(window.media?.['drive/parts.webp']||new URL('drive/parts.webp',document.baseURI).href)+'")')
 asset('drive/parts.webp')
 for(const {prize} of c.daily(car))if(prize?.print)asset('drive/print'+prize.print+'.webp')
}
function illustration(p){
 if(!p||p.extra)return stamp()
 if(p.print)return '<img class="winPrint" alt="" src="'+media('drive/print'+p.print+'.webp')+'">'
 const index=specs[p.car].ev&&partKey.get(p.key).electric?displayParts.findLastIndex(t=>t.key===p.key):displayParts.findIndex(t=>t.key===p.key)
 const n=index*3+p.level-1
 return '<i class="winPart" aria-hidden="true" style="background-position:'+((n%6)*20)+'% '+(Math.floor(n/6)*12.5)+'%"></i>'
}
const inspect=(p,i)=>'<button data-prize="'+i+'" aria-label="'+(p.print?'Apply ':'Inspect ')+prizeName(p)+' · '+prizeDetail(p)+'">'+(p.print?'Apply vinyl':'View part')+'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>'
export function goalsHTML(c,car,newCount=0){
 const goals=c.daily(car)
 return '<ol class="goals">'+goals.map(({title,detail,done,count,total,bonus,prize:p},i)=>{
  const item=p&&!p.extra,slot=c.prizes.indexOf(p),fresh=done&&item&&slot>=c.prizes.length-newCount
  return '<li class="'+(done?'collected':'')+(fresh?' newlyWon':'')+'"><div class="winImage">'+illustration(p)+'</div>'+
   '<div class="goalCopy"><div class="goalName">'+(fresh?'New · ':'')+title+(done?' · Unlocked':' · '+count+' / '+total)+'</div><b>'+(p?prizeName(p):title)+'</b><small>'+(done&&item?prizeDetail(p):detail)+'</small>'+
   (done?'':'<div class="goalTrack"><i style="width:'+100*count/total+'%"></i></div>')+'</div>'+
   '<div class="goalValue"><strong>'+stamp()+'+'+bonus+' CR</strong>'+(done&&item?inspect(p,slot):'<small>'+(item?prizeDetail(p):'Complete')+'</small>')+'</div></li>'
 }).join('')+'</ol>'
}
export function albumHTML(c,limit,newCount=0){
 const all=c.prizes.map((p,i)=>({p,i})).filter(r=>!r.p.extra).reverse()
 const entries=all.slice(0,limit).map(({p,i})=>{
  const date=new Date(p.day*86400000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})
  return '<li><div class="winImage">'+illustration(p)+'</div><div class="goalCopy"><div class="goalName">'+(i>=c.prizes.length-newCount?'New · ':'')+date+'</div><b>'+prizeName(p)+'</b><small>'+prizeDetail(p)+'</small></div><div class="goalValue">'+inspect(p,i)+'</div></li>'
 }).join('')
 return '<ol class="goals album">'+entries+'</ol>'+(all.length>limit?'<button id="morePrizes">Show more</button>':'')
}
let hide,valueSoFar=0,queue=[]
export function toast(label='',value=0,items=[]){
 const tag=document.getElementById('awardNotice')
 clearTimeout(hide)
 if(!value&&!items.length){tag.hidden=true;queue=[];valueSoFar=0;return}
 if(tag.hidden){queue=[];valueSoFar=0}
 // A streak can complete several goals on the same pass. Keep all the
 // names and the combined value until the driver has time to read them.
 queue.push(...items)
 const current=queue.at(-1)
 tag.hidden=false
 tag.innerHTML=(current?'<div class="winImage">'+illustration(current)+'</div>':stamp())+
  '<span><small>'+(current?'Unlocked':label)+(valueSoFar+value?' &nbsp; +<span></span> CR':'')+'</small><b>'+(queue.length?queue.map(prizeName).join(' · '):label)+'</b></span>'
 countTo(tag.querySelector('small span'),valueSoFar,valueSoFar+value)
 valueSoFar+=value
 tag.getAnimations().forEach(a=>a.cancel())
 const duration=queue.length>1?4250:3080
 if(!reduced())tag.animate([{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none',offset:.14},{opacity:1,offset:.88},{opacity:0}],{duration,fill:'forwards',easing:'ease-out'})
 hide=setTimeout(()=>{tag.hidden=true;queue=[];valueSoFar=0},duration+10)
}
