// Only public song pages from the artists' Audiomack catalogs. Each player
// stays on its own origin and handles playback, seeking, art and availability.
// No account IDs, remote control tokens, copies of recordings or auto-plays.
export const program=[
 ["Skrt","Kodak Black",225,"kodakblack/skrt"],
 ["9","Drake",256,"drake/9"],
 ["Leave Her","LUCKI",138,"lucki/leave-her"],
 ["Wok & Minute Maid","Loe Shimmy",146,"loeshimmy/wok-minute-maid"],
 ["Ski","Luhh Dyl",151,"luhhdyl/ski-5555142"],
 ["New Detroit","Lelo",193,"lelo/new-detroit-3185759"],
 ["Let It Out","Loe Shimmy",169,"loeshimmy/let-it-out"],
 ["The Resistance","Drake",226,"drake/the-resistance-2487579"],
 ["Change My Wayz","Luh Tyler",116,"luhtyler/change-my-wayz"],
 ["Death B4 Dishonor","BashfortheWorld, SSG Splurge",210,"bashfortheworld/death-b4-dishonor-5006439"],
 ["New Drank","LUCKI",89,"lucki/new-drank"],
 ["Feel No Ways","Drake",241,"drake/feel-no-ways"],
 ["again","Gunna",181,"gunna/again-3973551"],
 ["Sparks Will Fly","J. Cole, Jhené Aiko",253,"j-cole/sparks-will-fly"],
 ["Weston Road Flows","Drake",254,"drake/weston-road-flows"],
 ["Pain & Possibilities","Nino Paid",115,"ninopaid/pain-possibilities"],
 ["Safe 2","Veeze",152,"veeze/safe-2"],
 ["For Me (Remix)","Loe Shimmy, Brent Faiyaz",204,"loeshimmy/for-me-remix"],
 ["Come Thru","Drake",237,"drake/come-thru-6392126"]
]
const $=id=>document.getElementById(id)
const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const remember=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
const embed=document.createElement('aside')
embed.id='recordPlayer'
embed.setAttribute('aria-label','Music player')
const canMove=typeof document.body.moveBefore==='function'
let current=-1,touched=false,retry=0,frame=null
const change=()=>window.dispatchEvent(new Event('musicchange'))
const focusPlayer=()=>{if(!touched&&frame&&frame===document.activeElement){touched=true;change()}}
// The third-party play button owns focus. Never read into the iframe.
window.addEventListener('blur',()=>{if(frame)setTimeout(focusPlayer,0)})
embed.addEventListener('focusin',focusPlayer)
export function fromPlaylist(){return touched&&!!frame}
export function stopPlayer(){
 clearTimeout(retry)
 embed.remove();embed.replaceChildren()
 frame=null;touched=false;current=-1
 change()
}
function move(parent){
 if(embed.parentNode===parent)return
 if(embed.isConnected&&canMove)parent.moveBefore(embed,null)
 else parent.append(embed)
}
export function dockPlayer(){
 focusPlayer()
 if(!fromPlaylist())return stopPlayer()
 move(document.body)
}
function highlight(i){
 const box=$('recordQueue')
 if(!box)return
 for(const b of box.children)b.setAttribute('aria-pressed',String(+b.dataset.record===i))
 const b=box.querySelector('[data-record="'+i+'"]')
 if(b&&b.offsetHeight){
  const y=b.getBoundingClientRect().top-box.getBoundingClientRect().top
  if(y<0||y+b.offsetHeight>box.clientHeight)box.scrollTop+=y-box.clientHeight*.33
 }
}
function load(i,selected=false){
 const [title,artist,,key]=program[i]
 if(i===current&&frame){
  if(selected){touched=true;change()}
  return
 }
 stopPlayer()
 current=i;touched=selected
 remember('yeshesi.station',key)
 const seat=$('playerSeat')
 move(canMove&&seat&&!$('radioProgram').hidden?seat:document.body)
 embed.innerHTML='<div class="turntable"></div><div class="dockActions"><button id="openQueue" title="Choose a song (J)">Music</button><button id="offAir" title="Stop and close" aria-label="Stop and close music">×</button></div>'
 $('offAir').onclick=()=>{stopPlayer();$('game').focus()}
 $('openQueue').onclick=()=>{$('music').click()}
 const player=frame=document.createElement('iframe')
 player.title=title+' by '+artist+' · Audiomack'
 player.width=336;player.height=252
 player.allow='encrypted-media'
 player.referrerPolicy='strict-origin-when-cross-origin'
 player.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox')
 if('credentialless' in player)player.credentialless=true
 player.src='https://audiomack.com/embed/'+key.replace('/','/song/')
 const box=embed.firstElementChild
 const status=$('stationHint')
 const message=msg=>{if(status?.isConnected&&player===frame)status.textContent=msg}
 message('Loading '+title+'…')
 retry=setTimeout(()=>message('Still loading. Check your connection or retry.'),11000)
 player.onload=()=>{if(player===frame){clearTimeout(retry);message('Press play on the cover panel. Audio stays on when you drive.')}}
 player.onerror=()=>message('This song could not load. Retry or choose another.')
 box.append(player)
 highlight(i);change()
}
export function radioChoices(stopLocal,localPlaying,close){
 const head=$('musicHeader'),programTab=$('stationTab'),files=$('filesTab'),programPane=$('radioProgram')
 const queue=$('recordQueue'),search=$('findSong')
 const index=()=>Math.max(0,program.findIndex(row=>row[3]===read('yeshesi.station')))
 const panel=$('panel')
 const browse=(local,save=true)=>{
  if(save)remember('yeshesi.musicView',local?'file':'radio')
  panel.dataset.library=local?'file':'radio'
  programTab.setAttribute('aria-pressed',String(!local))
  files.setAttribute('aria-pressed',String(local))
  programPane.hidden=local
  $('localMusic').hidden=!local
  if(local){dockPlayer();return}
  if(frame){
   if(canMove)move($('playerSeat'))
   highlight(current)
  }else if(canMove&&!localPlaying()&&navigator.onLine)load(index())
  else $('stationHint').textContent=!navigator.onLine?'Connect to the internet to use the player.':'Choose a title to load it.'
 }
 const select=i=>{
  stopLocal()
  load(i,true)
  if(!canMove)close()
 }
 $('retryStation').onclick=()=>{const i=current<0?index():current;stopPlayer();select(i)}
 $('stopStation').onclick=()=>{stopPlayer();highlight(-1);$('stationHint').textContent='Select a song to listen.'}
 queue.innerHTML=program.map(([title,artist,duration],i)=>
  '<button data-record="'+i+'" aria-pressed="false"><i>'+String(i+1).padStart(2,'0')+'</i><span><b></b><small></small></span><time>'+time(duration)+'</time></button>').join('')
 for(const [i,row] of Array.from(queue.children).entries()){
  const [title,artist]=program[i]
  row.querySelector('b').textContent=title;row.querySelector('small').textContent=artist
  row.onclick=()=>select(i)
 }
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 search.oninput=()=>{
  const q=norm(search.value.trim())
  let total=0
  for(const [i,b] of Array.from(queue.children).entries()){
   b.hidden=!norm(program[i][0]+' '+program[i][1]).includes(q)
   if(!b.hidden)total++
  }
  $('noSongs').hidden=!!total
  queue.scrollTop=0
 }
 programTab.onclick=()=>browse(false)
 files.onclick=()=>browse(true)
 head.addEventListener('show-files',()=>browse(true))
 browse(!frame&&(localPlaying()||read('yeshesi.musicView')==='file'),false)
}
export function musicSheet(){
 return '<div id="musicHeader"><h2>Music</h2><div><button id="stationTab">Pacific Loop</button><button id="filesTab">My files</button></div><button id="returnMusic" class="primary">Done</button></div>'+
 '<section id="radioProgram"><div class="nowColumn"><div id="playerSeat"><div class="silentSleeve"><span>YESHESI</span><b>Pacific Loop</b></div></div>'+
 '<div class="recordInfo"><div><b>Pacific Loop</b><small>'+program.length+' songs &nbsp;·&nbsp; '+Math.floor(program.reduce((sum,row)=>sum+row[2],0)/60)+' min &nbsp;·&nbsp; Audiomack</small></div><button id="retryStation" title="Reload player" aria-label="Reload player"><svg viewBox="0 0 24 24"><path d="M20 9a8.4 8.4 0 1 0 0 6M20 4v5h-5"/></svg></button><button id="stopStation" aria-label="Stop music" title="Stop music"><svg viewBox="0 0 24 24"><rect x="5" y="5" height="14" width="14" rx="3"/></svg></button></div>'+
 '<small id="stationHint" role="status">Select a song, then press play.</small></div>'+
 '<div class="radioBrowser"><label><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><input id="findSong" type="search" autocomplete="off" placeholder="Find a song or artist" aria-label="Find a song or artist"></label><div id="recordQueue"></div><span hidden id="noSongs">No matches</span></div></section>'+
 '<div id="localMusic" hidden><div id="musicList"></div></div>'
}
