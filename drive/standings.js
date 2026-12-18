import {goalsHTML,albumHTML,wallet} from './wallet.js'
import {driverPic} from './portraits.js'
import {validName} from './live.js'
import {ranks,editions} from './career.js'
import {specs} from './sim.js'

const number=n=>n.toLocaleString('en-US')
const hex=n=>'#'+n.toString(16).padStart(6,'0')
export const handle=driver=>'Pilot '+driver.slice(-4).toUpperCase()
function medal(tier){
 const stars=Array.from({length:tier+1},(_,i)=>'<circle cx="'+(40+(i-tier/2)*6)+'" cy="32" r="1.9"/>').join('')
 return '<svg class="medal" viewBox="0 0 80 86" aria-hidden="true"><defs><linearGradient id="alloy" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="#8794a8"/><stop offset=".41" stop-color="white"/><stop offset=".63" stop-color="#76849c"/><stop offset="1" stop-color="#e8eaf1"/></linearGradient></defs><g fill="url(#alloy)"><path fill-rule="evenodd" d="M40 3 73 16 69 51 40 81 11 51 7 16ZM40 7 11 19 15 50 40 76 65 50 69 19Z"/><path d="m17 39 23 11 23-11-1 9-22 20-22-20zM16 22 40 12 64 22 40 18z"/>'+stars+'</g></svg>'
}
export function standings(panel,c,mode,equip,close,live,profile,openRewards=false,sound,car,onPrize){
 let shared=!!live.connected
 let tab=openRewards?6:mode===4?0:mode
 let notice='',album=false,limit=6
 const unseen=c.unseen,owned=c.prizes.filter(p=>!p.extra).length
 if(unseen&&c.prizes.slice(-unseen).some(p=>p.day!==c.goals.day))album=true
 function draw(focus,charge=0){
  const store=tab===5,rewards=tab===6,room=tab===4
  const goals=rewards?c.daily(car):[]
  if(rewards)c.seen()
  const global=shared&&!store&&!rewards&&live.connected&&!live.error
  const rows=store||rewards?[]:global?live.top(tab):c.boards[tab].filter(r=>tab!==1||r.day===Math.floor(Date.now()/86400000))
  const tabs=['Free drive','Daily','Sprint','Endurance','Rivals','Shop','Rewards']
  const lead=rewards?album?'Your collection':'Daily goals':store?'Color collections':room?'Room rivals':'Leaderboard'
  const empty=room?'Create or join a room in Online. Your best scores appear here as you pass traffic.':tab===0?'Pass your first car in Free drive to place on the board.':'Finish a scored '+['','Daily','Sprint','Endurance'][tab]+' run to place on the board.'
  const list=rows.map((r,i)=>{
   const car=r.car,own=r.driver===c.driver
   const avatar=driverPic(own?live.picture:live.pictures.get(r.driver)??r.picture,r.driver)
   const key='drive/car'+car+'.jpg'
   const pic=global||room?avatar:'<img alt="" src="'+(window.media?.[key]||key)+'">'
   const name=own?live.name:live.names.get(r.driver)||(validName(r.name)?r.name:handle(r.driver))
   return '<li><b class="place">'+String(i+1).padStart(2,'0')+'</b>'+pic+'<span><strong>'+(global||room?name:specs[car].name)+'</strong><small>'+(global||room?specs[car].name:new Date(r.time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</small></span><span class="tier">'+ranks[r.rank]+'</span><b class="points">'+number(r.points)+' <small>PTS</small></b></li>'
  }).join('')
  const shop=()=>editions.map(([name,cost,rank,paint,accent,rim],i)=>{
   const own=c.owned[i],locked=!own&&(c.rank<rank||c.credits<cost)
   const action=own?'Equip':c.rank<rank?ranks[rank]+' rank':number(cost)+' CR'
   return '<button class="edition" data-item="'+i+'" '+(locked?'disabled':'')+' aria-label="'+name+' '+(own?'Equip':locked?'Locked':'Buy')+' '+action+'"><span style="--paint:'+hex(paint)+';--accent:'+hex(accent)+';--rim:'+hex(rim)+'"></span><strong>'+name+'</strong><small>'+action+'</small></button>'
  }).join('')
  const info=rewards?(album?'Select an item to open it in your garage.':"Items and credits unlock automatically. New goals at midnight UTC."):global?'Best score per driver · Live community results'+(tab===1?' · Resets at midnight UTC':''):store?'Buy once for all cars. Equip replaces the current paint, graphics and wheels.':room?'Best score per driver from your rooms, saved here. Online drivers see your pilot tag and rank.':tab===1?'Today’s best 10 completed runs on this device. Resets at midnight UTC.':'Your 10 best '+(tab?'completed runs':'runs')+' on this device, across cars and setups.'
  panel.innerHTML='<div class="careerHead"><button id="editProfile" aria-label="Change profile picture" title="Change profile picture">'+driverPic(live.picture)+medal(c.rank)+'</button><div class="identityCard"><small>'+live.name+'</small><h2>'+ranks[c.rank]+'</h2><div class="xp"><i style="width:'+(c.fraction*100)+'%"></i></div><small>'+number(c.xp)+' XP &nbsp; · &nbsp; '+(c.remaining?number(c.remaining)+' to '+ranks[c.rank+1]:'Max rank')+'</small></div><div class="wallet"><small>Balance</small><div id="shopBalance"></div></div><button id="dismiss" aria-label="Back to garage">×</button></div>'+
   '<div class="boardTabs">'+tabs.map((t,i)=>'<button aria-pressed="'+(tab===i)+'" data-tab="'+i+'">'+t+'</button>').join('')+'</div>'+
   '<div class="boardLabel"><h3>'+lead+'</h3><small>'+(rewards?
    (album?'':number(goals.reduce((n,g)=>n+(g.done?g.bonus:0),0))+' / '+number(goals.reduce((n,g)=>n+g.bonus,0))+' CR')+
    (owned?'<button id="openAlbum">'+(album?'Daily goals':'Collection · '+owned)+'</button>':''):
    store?'Cosmetics':live.connected&&!live.error?'<button id="scope">'+(global?'Global &nbsp; / &nbsp; View personal':'Personal &nbsp; / &nbsp; View global')+'</button>':'Personal · Offline')+'</small></div>'+
   (rewards?album?albumHTML(c,limit,unseen):goalsHTML(c,car,unseen):store?'<div class="editions">'+shop()+'</div>':list?'<ol class="rows">'+list+'</ol>':'<div class="emptyBoard">'+empty+'</div>')+
   '<p class="boardNote" role="status">'+(c.temporary?'Storage unavailable. This session may not save. ': '')+(notice||info)+'</p><small>'+(rewards?'Vinyls fit all cars. Parts go to your selected car first. Cruise is unscored.':'Earn XP and credits on passes. Threads, cuts and splits pay extra.')+'</small>'
  wallet(panel.querySelector('#shopBalance'),c.credits,'',charge)
  const gallery=panel.querySelector('#openAlbum'),more=panel.querySelector('#morePrizes')
  if(gallery)gallery.onclick=()=>{album=!album;limit=6;draw('#openAlbum')}
  if(more)more.onclick=()=>{
   const length=limit;limit+=9;draw()
   panel.querySelectorAll('[data-prize]')[length]?.focus()
  }
  for(const b of panel.querySelectorAll('[data-prize]'))b.onclick=()=>{
   const p=c.prizes[+b.dataset.prize]
   if(!p||p.extra)return
   sound?.(p.print?'latch':'turn')
   close();onPrize(p)
  }
  const scope=panel.querySelector('#scope')
  if(scope)scope.onclick=()=>{shared=!shared;draw('#scope')}
  panel.querySelector('#editProfile').onclick=profile
  panel.querySelector('#dismiss').onclick=close
  panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=+b.dataset.tab;notice='';album=false;draw('[data-tab="'+tab+'"]')})
  panel.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{
   const i=+b.dataset.item
   if(c.owned[i]){sound?.('latch');close();equip(editions[i]);return}
   if(c.buy(i)){
    sound?.('buy')
    notice=editions[i][0]+' unlocked. Equip it on any car.'
    const selector='[data-item="'+i+'"]'
    draw(selector,editions[i][1]);panel.querySelector(selector).classList.add('purchased')
   }
  })
  if(focus)panel.querySelector(focus)?.focus({preventScroll:true})
 }
 draw()
 panel.showModal()
 live.watch(()=>{if(panel.open&&panel.classList.contains('career')&&tab<5){
  const b=document.activeElement
  draw(b.id==='scope'||b.id==='editProfile'||b.id==='dismiss'?'#'+b.id:b.dataset?.tab?'[data-tab="'+tab+'"]':null)
 }})
}
