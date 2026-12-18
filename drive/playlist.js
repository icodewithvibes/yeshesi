// Only public song pages from the artists' Audiomack catalogs. Each player
// stays on its own origin and handles playback, seeking, art and availability.
// No account IDs, remote control tokens, copies of recordings or auto-plays.
import {bundled} from './edition.js'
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
// This preference is local. Other tabs own their audio, artwork and media keys.
const chromebook=/CrOS/.test(navigator.userAgent)
const preference=bundled?'file':read('yeshesi.musicSource')||(read('yeshesi.musicView')==='file'?'file':chromebook?'outside':'radio')
let source=['radio','file','outside'].includes(preference)?preference:'radio'
let motorLevel=Math.min(100,Math.max(0,Number(read('yeshesi.musicMotor')??48)))
if(!Number.isFinite(motorLevel))motorLevel=48
let outsideSelected=!bundled&&read('yeshesi.musicSource')==='outside'
export const otherTab=()=>source==='outside'
export const localSource=()=>source==='file'
export const externalListening=()=>otherTab()&&outsideSelected
export const engineLevel=()=>otherTab()?motorLevel/100:1
// Only a regular, user-supplied playlist bookmark. Strip tracking parameters.
// No player SDK, sign-in, proxy, metadata requests or shared settings.
function bookmark(raw){
 try{
  const u=new URL(raw.trim())
  if(u.protocol!=='https:'||u.username||u.password||u.port)return ''
  const path=u.pathname.replace(/\/$/,'')
  if(u.hostname==='open.spotify.com'&&/^\/(?:intl-[a-z]{2}\/)?playlist\/[A-Za-z0-9]{22}$/.test(path))return u.origin+path
  if(u.hostname==='music.apple.com'&&/^\/[a-z]{2}\/playlist\/[\w%.-]+\/pl\.[\w-]+$/.test(path))return u.origin+path
  if(u.hostname==='music.youtube.com'&&path==='/playlist'&&/^[\w-]{8,128}$/.test(u.searchParams.get('list')||''))return u.origin+path+'?list='+u.searchParams.get('list')
 }catch{}
 return ''
}
function externalControls(){
 const link=$('myBookmark'),box=$('saveBookmark'),entry=$('linkField'),status=$('tabMessage')
 const show=url=>{
  link.hidden=!url
  if(url)link.href=url
  else link.removeAttribute('href')
  $('clearBookmark').hidden=!url
  $('addBookmark').hidden=!!url
  box.hidden=true;entry.value=''
  status.textContent=url?new URL(url).hostname+' · Saved on this browser':'Use your music app’s play and skip controls.'
 }
 show(bookmark(read('yeshesi.bookmark')||''))
 $('addBookmark').onclick=()=>{box.hidden=false;$('addBookmark').hidden=true;entry.focus()}
 $('clearBookmark').onclick=()=>{remember('yeshesi.bookmark','');show('')}
 $('cancelBookmark').onclick=()=>show('')
 box.onsubmit=e=>{
  e.preventDefault()
  const url=bookmark(entry.value)
  if(!url){status.textContent='Paste a playlist link from Spotify, Apple Music or YouTube Music.';entry.focus();return}
  remember('yeshesi.bookmark',url);show(url)
  if(read('yeshesi.bookmark')!==url)status.textContent='Available until this menu closes. Browser storage is disabled.'
  link.focus()
 }
 const level=$('outsideMotor'),out=$('motorValue')
 level.value=motorLevel
 out.textContent=motorLevel+'%'
 level.oninput=()=>{motorLevel=+level.value;out.textContent=motorLevel+'%';remember('yeshesi.musicMotor',String(motorLevel))}
}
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
 player.onload=()=>{if(player===frame){clearTimeout(retry);message('Press play if the player appears. Blocked? Try Other tab.')}}
 player.onerror=()=>message('This song could not load. Retry or choose another.')
 box.append(player)
 highlight(i);change()
}
export function radioChoices(stopLocal,localPlaying,close){
 const head=$('musicHeader'),programTab=$('stationTab'),files=$('filesTab'),programPane=$('radioProgram')
 const queue=$('recordQueue'),search=$('findSong')
 const index=()=>Math.max(0,program.findIndex(row=>row[3]===read('yeshesi.station')))
 const panel=$('panel')
 const browse=(view,save=true)=>{
  const external=view==='outside',local=view==='file'
  source=view
  outsideSelected=external
  if(save&&!bundled)remember('yeshesi.musicSource',view)
  panel.dataset.library=view
  for(const [k,v] of [['radio',programTab],['file',files],['outside',$('outsideTab')]])v.setAttribute('aria-pressed',String(k===view))
  programPane.hidden=external||local
  $('localMusic').hidden=!local
  $('externalMusic').hidden=!external
  if(external){
   if(frame)stopPlayer()
   if(localPlaying())stopLocal()
   change();return
  }
  change()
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
 externalControls()
 programTab.onclick=()=>browse('radio')
 $('outsideTab').onclick=()=>browse('outside')
 $('switchExternal').onclick=()=>{browse('outside');$('outsideTab').focus()}
 files.onclick=()=>browse('file')
 head.addEventListener('show-files',()=>browse('file'))
 browse(frame?'radio':localPlaying()?'file':source,false)
}
export function musicSheet(){
 return '<div id="musicHeader"><h2>Music</h2><div><button id="stationTab">Pacific Loop</button><button id="filesTab">'+(bundled?'On board':'My files')+'</button><button id="outsideTab">Other tab</button></div><button id="returnMusic" class="primary">Done</button></div>'+
 '<section id="radioProgram"><div class="nowColumn"><div id="playerSeat"><div class="silentSleeve"><span>YESHESI</span><b>Pacific Loop</b></div></div>'+
 '<div class="recordInfo"><div><b>Pacific Loop</b><small>'+program.length+' songs &nbsp;·&nbsp; '+Math.floor(program.reduce((sum,row)=>sum+row[2],0)/60)+' min &nbsp;·&nbsp; Audiomack</small></div><button id="retryStation" title="Reload player" aria-label="Reload player"><svg viewBox="0 0 24 24"><path d="M20 9a8.4 8.4 0 1 0 0 6M20 4v5h-5"/></svg></button><button id="stopStation" aria-label="Stop music" title="Stop music"><svg viewBox="0 0 24 24"><rect x="5" y="5" height="14" width="14" rx="3"/></svg></button></div>'+
 '<small id="stationHint" role="status">Select a song, then press play.</small><button id="switchExternal">Player blocked? Use another tab ↗</button></div>'+
 '<div class="radioBrowser"><label><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg><input id="findSong" type="search" autocomplete="off" placeholder="Find a song or artist" aria-label="Find a song or artist"></label><div id="recordQueue"></div><span hidden id="noSongs">No matches</span></div></section>'+
 '<section id="externalMusic" hidden><div class="turnDisc" aria-hidden="true"><i></i></div><div class="outsideCopy"><h3>Play in another tab</h3><p>Start your playlist in your music app, then come back to drive. Garage music stays off and the engine runs quieter.</p>'+
 '<div class="linkActions"><a id="myBookmark" target="_blank" rel="noopener noreferrer" hidden>Open playlist <span>↗</span></a><button id="clearBookmark" hidden>Remove</button><button id="addBookmark">Save a playlist shortcut</button></div>'+
 '<form id="saveBookmark" hidden><input id="linkField" type="url" maxlength="600" placeholder="Paste a playlist link" aria-label="Playlist link" autocomplete="off" required><button>Save</button><button type="button" id="cancelBookmark">Cancel</button></form>'+
 '<small id="tabMessage" role="status"></small></div><label class="mixLevel">Engine <input id="outsideMotor" type="range" min="0" max="100" step="1"><output id="motorValue"></output></label></section>'+
 '<div id="localMusic" hidden><div id="musicList"></div></div>'
}
