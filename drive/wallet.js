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
export function goalsHTML(c){
 const goals=c.daily()
 return '<ol class="goals">'+goals.map(({title,detail,done,count,total,bonus},i)=>
  '<li class="'+(done?'collected':'')+'"><div class="goalIndex">'+(done?'<svg viewBox="0 0 20 20"><path d="m3 10 4 4 10-10"/></svg>':'0'+(i+1))+'</div>'+
  '<div class="goalCopy"><b>'+title+'</b><small>'+detail+'</small><div class="goalTrack"><i style="width:'+100*count/total+'%"></i></div></div>'+
  '<div class="goalValue"><strong>'+stamp()+'+'+bonus+' CR</strong><small>'+(done?'Collected':count+' / '+total)+'</small></div></li>'
 ).join('')+'</ol>'
}
let hide
export function toast(label='',value=0){
 const tag=document.getElementById('awardNotice')
 clearTimeout(hide)
 if(!value){tag.hidden=true;return}
 tag.hidden=false
 tag.innerHTML=stamp()+'<span><small>'+label+'</small><b>+<span></span> CR</b></span>'
 countTo(tag.querySelector('b span'),0,value)
 if(!reduced())tag.animate([{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none',offset:.19},{opacity:1,offset:.86},{opacity:0}],{duration:2460,fill:'forwards',easing:'ease-out'})
 hide=setTimeout(()=>{tag.hidden=true},2470)
}
