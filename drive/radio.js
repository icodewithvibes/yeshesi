import {stopPlayer,localSource,fromPlaylist} from './playlist.js'
import {bundled,readPieces,withMusic} from './edition.js'
import {audioFile,artFile,wordFile,metadata,parseLines,stamp,stem,readWords} from './tracks.js'
import {musicBackup,readBackup} from './music-backup.js'
const $=id=>document.getElementById(id)
const sound=new Audio()
const dock=document.createElement('aside')
const library=[]
const thumbs=new Map()
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let active=null,mediaUrl='',lines=[],lastCue=-1,lastWord=-1,clock=0,session=0,store,warning='',loaded
let paused=false,editing=false,packing
const sessionCopy='Save a new copy to keep changes.'
sound.preload='metadata'
try{sound.volume=Math.max(0,Math.min(1,Number(localStorage.getItem('yeshesi.mix')??.57)))}catch{sound.volume=.57}
const paths={play:'M6 3 21 12 6 21Z',next:'M4 4 16 12 4 20Z M19 4V20',pause:'M8 4V20M16 4V20',close:'M6 6L18 18M18 6L6 18',note:'M9 17V5L20 3V15 M9 8L20 6 M9 17a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0 M20 15a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0',edit:'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4',plus:'M12 4V20 M4 12H20',back:'M15 5 8 12 15 19'}
function icon(id){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'}
dock.id='radioDock';dock.hidden=true;document.body.append(dock)
dock.innerHTML='<div class="songInfo"><button class="album" id="nowPlaying" aria-label="Pause music"></button><span><strong></strong><small></small></span><button id="nextTrack" aria-label="Next song">'+icon('next')+'</button><button id="silence" aria-label="Stop music">'+icon('close')+'</button></div><div class="timedLine" dir="auto"></div><i class="songProgress"></i>'
const lyric=dock.querySelector('.timedLine'),progress=dock.querySelector('.songProgress')
$('silence').onclick=stopRadio;$('nextTrack').onclick=nextSong
$('nowPlaying').onclick=toggleRadio
function animate(el,y=6){
 if(reduced.matches||!el.animate)return
 for(const a of el.getAnimations())a.cancel()
 el.animate([{opacity:0,transform:'translateY('+y+'px)',filter:'blur(2.4px)'},{opacity:1,transform:'none',filter:'none'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})
}
function storageError(){warning='Browser storage unavailable. Your music works in this session.'}
function transaction(mode,op){
 return new Promise((ok,fail)=>{
  if(!store)return fail(new Error('Storage unavailable'))
  const tx=store.transaction('tracks',mode)
  const result=op(tx.objectStore('tracks'))
  tx.oncomplete=()=>ok(result.result)
  tx.onabort=tx.onerror=()=>fail(tx.error)
 })
}
function open(){
 if(loaded)return loaded
 return loaded=(async()=>{
  if(bundled){
   try{
    library.push(...await readBackup(await readPieces()))
   }catch{warning='This music copy is incomplete. Open the original or add a backup.'}
   return
  }
  try{
   store=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('yeshesi.local-audio',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('tracks',{keyPath:'id'})
    r.onsuccess=()=>resolve(r.result);r.onerror=r.onblocked=()=>reject(r.error)
   })
   store.onversionchange=()=>{store.close();store=null;storageError()}
   const all=await transaction('readonly',s=>s.getAll())
   library.push(...all.sort((a,b)=>a.added-b.added))
  }catch{storageError()}
 })()
}
// Load built-in tracks as soon as the copy opens, including on ChromeOS.
// Keep this library independent of the browser's normal IndexedDB library.
if(localSource())open()
async function save(row){
 const i=library.findIndex(o=>o.id===row.id)
 if(i<0)library.push(row)
 else library[i]=row
 if(bundled){warning=sessionCopy;return}
 try{await transaction('readwrite',s=>s.put(row))}
 catch(e){if(e?.name==='QuotaExceededError')warning='Storage full. This change lasts until you close the tab.';else storageError()}
}
function clearArt(track){
 const old=thumbs.get(track.id)
 if(old)URL.revokeObjectURL(old)
 thumbs.delete(track.id)
}
function art(el,track){
 el.innerHTML=icon('note')
 if(!(track.art||track.cover))return
 if(track.art&&!thumbs.has(track.id))thumbs.set(track.id,URL.createObjectURL(track.art))
 const img=new Image()
 img.alt='Album cover';img.decoding='async';img.referrerPolicy='no-referrer'
 img.onerror=()=>{el.innerHTML=icon('note')}
 img.src=thumbs.get(track.id)||track.cover
 el.replaceChildren(img)
}
function seconds(n){
 if(!Number.isFinite(n))return '0:00'
 return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
}
function syncHeader(){
 dock.querySelector('strong').textContent=active.title
 dock.querySelector('small').textContent=active.artist||'Local audio'
 art($('nowPlaying'),active)
 $('nextTrack').hidden=library.length<2
}
function playback(){
 window.dispatchEvent(new Event('musicchange'))
 paused=sound.paused
 dock.classList.toggle('stopped',paused)
 $('nowPlaying').setAttribute('aria-label',paused?'Play music':'Pause music')
 for(const b of document.querySelectorAll('.trackRow')){
  const current=library[b.dataset.slot]?.id===active?.id
  b.classList.toggle('current',current)
  b.querySelector('.playTrack i').innerHTML=icon(current&&!paused?'pause':'play')
 }
 const toggle=$('listen')
 if(toggle)toggle.innerHTML=icon(paused?'play':'pause')
}
function syncLyrics(){
 if(!active)return
 lines=parseLines(active.words);lastWord=lastCue=-1
 lyric.replaceChildren();update()
}
function update(){
 if(!active||sound.error)return
 const time=sound.currentTime-(active.offset||0),len=sound.duration,progression=len>0?sound.currentTime/len:0
 progress.style.transform='scaleX('+Math.min(1,progression)+')'
 let lo=0,hi=lines.length
 while(lo<hi){
  const mid=(lo+hi)>>>1
  if(lines[mid].time<=time)lo=mid+1
  else hi=mid
 }
 const i=lo-1,point=lines[i]
 if(i!==lastCue){
  lastCue=i;lastWord=-1
  lyric.replaceChildren()
  if(point?.cues?.length){
   for(const cue of point.cues){
    const span=document.createElement('span');span.textContent=cue.text;lyric.append(span)
   }
  }else lyric.textContent=point?.text||''
  if(point?.text)animate(lyric,7)
 }
 if(point?.cues?.length){
  const lit=point.cues.findLastIndex(x=>x.time<=time)
  if(lit!==lastWord){lastWord=lit;for(let j=0;j<lyric.children.length;j++)lyric.children[j].classList.toggle('sung',j<=lit)}
 }
 const seek=$('songSeek')
 if(seek&&Number.isFinite(len)){
  seek.max=len
  if(!seek.matches(':active'))seek.value=sound.currentTime
  $('songTime').textContent=seconds(sound.currentTime)+' / '+seconds(len)
 }
 const line=$('currentLine')
 if(line&&line.textContent!==lyric.textContent)line.textContent=lyric.textContent
}
export function stopRadio(){
 session++;active=null;sound.pause();clearInterval(clock);dock.hidden=true
 sound.removeAttribute('src');sound.load()
 if(mediaUrl)URL.revokeObjectURL(mediaUrl)
 mediaUrl='';lyric.replaceChildren();playback()
}
export function nextSong(){
 if(!library.length)return
 const i=library.findIndex(r=>r.id===active?.id)
 play(library[(i+1)%library.length])
}
export function toggleRadio(){
 if(!active){
  if(localSource()&&library.length&&!fromPlaylist()){play(library[0]);return true}
  return false
 }
 if(sound.paused)sound.play().catch(()=>notice('Tap the cover to play'))
 else sound.pause()
 return true
}
function notice(msg){
 lyric.textContent=msg
 if($('musicStatus'))$('musicStatus').textContent=msg
}
function play(track){
 stopPlayer()
 stopRadio()
 active=track
 const stamp=session
 if(track.file)mediaUrl=URL.createObjectURL(track.file)
 sound.src=mediaUrl||track.url
 syncHeader();syncLyrics()
 progress.style.transform='scaleX(0)'
 dock.hidden=false;animate(dock,10)
 sound.play().then(()=>{if(stamp===session)update()}).catch(e=>{
  if(stamp!==session||e.name==='AbortError')return
  notice(e.name==='NotAllowedError'?'Tap cover to play':'Can’t play this file. Try MP3, WAV or M4A.')
 })
}
sound.onplaying=()=>{playback();clearInterval(clock);clock=setInterval(update,55)}
sound.onpause=()=>{clearInterval(clock);playback()}
sound.onseeked=sound.onloadedmetadata=update
sound.onended=()=>{if(!editing&&library.length>1)nextSong();else{sound.currentTime=0;playback()}}
sound.onerror=()=>{if(active)notice('Audio unavailable. Try a different file.')}
function https(value){
 const url=new URL(value)
 if(url.protocol!=='https:'||url.username||url.password)throw Error()
 return url.href
}
const musicTypes='audio/*,.mp3,.m4a,.ogg,.opus,.wav,.flac,.aac,.weba,.mp4,.lrc,.txt,.srt,.vtt,.jpg,.jpeg,.png,.webp,.yhm'
function matchName(filename,track){
 const a=stem(filename).trim().toLowerCase()
 return a===stem(track.name).toLowerCase()||a===track.title.toLowerCase()||a===track.artist.toLowerCase()+' - '+track.title.toLowerCase()
}
async function add(files,onProgress){
 const list=Array.from(files),songs=list.filter(audioFile),artwork=list.filter(artFile),words=list.filter(wordFile)
 const existing=library.slice(),batch=[],updates=new Set()
 const backups=list.filter(f=>/\.yhm$/i.test(f.name))
 if(backups.length){
  if(list.length!==1)return 'Open one music backup at a time.'
  let tracks
  try{tracks=await readBackup(backups[0])}catch{return 'Couldn’t read this backup. Select the original .yhm file.'}
  const saved=new Set(existing.map(row=>row.id))
  let restored=0
  for(const row of tracks){
   if(saved.has(row.id))continue
   onProgress('Restoring '+row.title+'…')
   await save(row);saved.add(row.id);restored++
  }
  if(active)$('nextTrack').hidden=library.length<2
  return warning||(restored?restored+' restored · Existing songs kept':'All songs are already here.')
 }
 for(let i=0;i<songs.length;i++){
  onProgress('Reading '+(i+1)+' of '+songs.length+'…')
  const file=songs[i]
  try{
   const row=await metadata(file)
   const old=existing.find(track=>track.id===row.id)
   if(old)batch.push({...old,file})
   else batch.push(row)
  }catch{warning='Couldn’t read '+file.name}
 }
 let ignored=0
 for(const file of [...artwork,...words]){
  const track=[...batch,...existing].find(track=>matchName(file.name,track))||(batch.length===1?batch[0]:!batch.length&&existing.length===1?existing[0]:!batch.length&&existing.includes(active)?active:null)
  if(!track){ignored++;continue}
  if(artFile(file)){track.art=file;clearArt(track)}
  else track.words=await readWords(file)
  updates.add(track)
 }
 for(const row of new Set([...batch,...updates])){
  await save(row)
  if(active?.id===row.id){active=row;syncHeader();syncLyrics()}
 }
 if(active)$('nextTrack').hidden=library.length<2
 if(ignored)return 'Match artwork and lyrics to a song’s filename, or use Edit.'
 if(!batch.length&&!updates.size)return 'Choose an audio file, album cover or timed lyrics.'
 return warning||(batch.length?batch.length+' added · Saved in this browser':'Updated · Saved in this browser')
}
async function lookup(title,artist,duration){
 const query=new URLSearchParams({track_name:title})
 if(artist)query.set('artist_name',artist)
 const res=await fetch('https://lrclib.net/api/search?'+query,{signal:AbortSignal.timeout(12000),referrerPolicy:'no-referrer',credentials:'omit'})
 if(!res.ok)throw Error()
 const rows=await res.json()
 return rows.filter(t=>t.syncedLyrics&&t.syncedLyrics.length<96000&&parseLines(t.syncedLyrics).length)
  .sort((a,b)=>Math.abs(a.duration-duration)-Math.abs(b.duration-duration)).slice(0,5)
}
function editor(root,row,back){
 editing=true
 const draft={...row}
 root.innerHTML='<div class="trackEdit"><div class="tagEditor"><button class="album" id="chooseArtwork" aria-label="Choose cover"></button><div><input class="field" id="songTitle" aria-label="Title" maxlength="100" placeholder="Track title"><input class="field" id="songArtist" aria-label="Artist" maxlength="100" placeholder="Artist"></div></div><input type="file" id="artwork" hidden accept=".jpg,.jpeg,.png,.webp"><div class="musicTools"><button id="listen" aria-label="Preview song">'+icon('play')+'</button><input id="songSeek" aria-label="Position" type="range" min="0" max="1" step=".01" value="0"><output id="songTime">0:00</output></div><div id="currentLine" dir="auto"></div><textarea id="words" class="field" maxlength="96000" aria-label="Lyrics" placeholder="Paste LRC or one line per row. Play and tap Mark line in time."></textarea><div class="musicTools"><button id="getWords">Find lyrics</button><button id="pickWords">Open LRC</button><input hidden id="wordFile" type="file" accept=".txt,.lrc,.vtt,.srt"><button id="markWord">Mark line</button><button id="clearTimes">Reset timing</button></div><div id="wordResults"></div><small id="wordMsg" role="status">Find lyrics sends the title and artist to LRCLIB.</small><label class="mixLevel">Lyric delay<input aria-label="Lyric delay" id="delay" type="range" min="-5" max="5" step=".05"><output id="delayRead"></output></label><div class="musicTools bottom"><button id="removeTrack">Remove</button><button id="cancelEdit">Cancel</button><button class="primary" id="saveTags">Save changes</button></div></div>'
 const a=$('songArtist'),t=$('songTitle'),w=$('words'),msg=$('wordMsg'),offset=$('delay')
 t.value=draft.title;a.value=draft.artist;w.value=draft.words;offset.value=draft.offset
 art($('chooseArtwork'),draft)
 if(active?.id===row.id){active=draft;playback();update()}
 function refresh(){
  draft.words=w.value;draft.offset=+offset.value
  $('delayRead').textContent=(draft.offset>=0?'+':'')+draft.offset.toFixed(2)+' s'
  if(active?.id===row.id){active=draft;syncLyrics()}
  const count=parseLines(draft.words).length
  $('markWord').textContent=count?'Mark '+(count+1):'Mark line'
 }
 refresh();w.oninput=offset.oninput=refresh
 $('listen').onclick=()=>{if(active?.id===row.id)toggleRadio();else play(draft)}
 $('songSeek').oninput=e=>{if(active?.id===row.id&&Number.isFinite(sound.duration)){sound.currentTime=Number(e.target.value);update()}}
 $('chooseArtwork').onclick=()=>$('artwork').click()
 $('artwork').onchange=e=>{
  const f=e.target.files[0]
  if(!artFile(f||{})){msg.textContent='Use a JPG, PNG or WebP up to 12 MB.';return}
  draft.art=f;clearArt(row);art($('chooseArtwork'),draft)
  if(active?.id===row.id)syncHeader()
 }
 $('pickWords').onclick=()=>$('wordFile').click()
 $('wordFile').onchange=async e=>{
  const f=e.target.files[0]
  if(f&&wordFile(f)){w.value=await readWords(f);refresh()}
 }
 $('clearTimes').onclick=()=>{w.value=w.value.replace(/\[\d+:[^\]]+\]\s*/g,'');refresh()}
 $('markWord').onclick=()=>{
  if(active?.id!==row.id||paused){msg.textContent='Play the track, then mark each line as you hear it.';return}
  const all=w.value.split(/\r?\n/),i=all.findIndex(q=>q.trim()&&!q.startsWith('['))
  if(i<0){msg.textContent='All lines timed. Save to keep the changes.';return}
  all[i]=stamp(sound.currentTime-draft.offset)+all[i]
  w.value=all.join('\n');w.scrollTop=Math.max(0,(i-1)*18)
  msg.textContent='Next · '+(all[i+1]||'All lines timed');refresh()
 }
 $('getWords').onclick=async e=>{
  const el=e.currentTarget,results=$('wordResults')
  if(!t.value.trim())return
  el.disabled=true;results.replaceChildren();msg.textContent='Looking for timed lyrics…'
  try{
   const matches=await lookup(t.value.trim(),a.value.trim(),active?.id===row.id&&Number.isFinite(sound.duration)?sound.duration:0)
   if(!results.isConnected)return
   msg.textContent=matches.length?'Choose the matching recording.':'No timed version found. Open a file or time the lines here.'
   for(const match of matches){
    const button=document.createElement('button')
    button.textContent=match.trackName+' · '+match.artistName+' · '+seconds(match.duration)
    button.onclick=()=>{w.value=match.syncedLyrics;results.replaceChildren();msg.textContent='Preview and adjust the delay, then save.';refresh()}
    results.append(button)
   }
  }catch{msg.textContent='Lyrics service unavailable. Open an LRC file or time the lines here.'}
  finally{el.disabled=false}
 }
 $('cancelEdit').onclick=()=>{clearArt(row);if(active?.id===row.id){active=row;syncHeader();syncLyrics()}back()}
 $('saveTags').onclick=async e=>{
  e.currentTarget.disabled=true
  draft.title=t.value.trim()||row.title;draft.artist=a.value.trim();refresh()
  await save(draft)
  if(active?.id===row.id)syncHeader()
  back(warning||'Changes saved')
 }
 $('removeTrack').onclick=async e=>{
  if(e.target.textContent!=='Confirm removal'){e.target.textContent='Confirm removal';return}
  try{if(store)await transaction('readwrite',s=>s.delete(row.id))}
  catch{msg.textContent='Could not remove the saved track.';return}
  if(active?.id===row.id)stopRadio()
  library.splice(library.indexOf(row),1);clearArt(row)
  back(bundled?'Removed for now. '+sessionCopy:'Removed from this browser')
 }
}
export async function radioMenu(el,close){
 el.textContent='Opening your music…';await open()
 if(!el.isConnected)return
 function list(note){
  if(!el.isConnected)return
  editing=false
  el.innerHTML='<div class="musicTop"><div><b>'+(bundled?'Built-in music':'On this device')+'</b><small id="musicStatus" role="status"></small></div><input type="file" hidden multiple id="audioFiles" accept="'+musicTypes+'"><button class="primary" id="addSongs">'+icon('plus')+' Add files</button></div><div class="stations"></div><label class="mixLevel">Music volume<input aria-label="Music volume" type="range" id="songVolume" min="0" max="1" step=".01"><output id="songLevel"></output></label><details><summary>Play a direct audio stream</summary><form id="ownTrack"><input class="streamField" required type="url" placeholder="HTTPS audio URL" aria-label="Audio URL"><input class="streamField" placeholder="Title" maxlength="70"><input class="streamField" type="url" placeholder="Cover URL"><button class="wide">Play stream</button><small></small></form></details>'
  const root=el.querySelector('.stations'),status=$('musicStatus'),addFiles=$('audioFiles')
  const copy=document.createElement('details')
  copy.innerHTML='<summary>Move music to another device</summary><small>Save your local songs, artwork and lyrics together. On the other device, choose Add files and open the .yhm backup. Existing tracks stay in place.</small>'
  if(library.length){
   const actions=document.createElement('div')
   actions.className='takeMusic'
   actions.innerHTML='<button id="saveGameMusic">Save game with music</button><small id="packStatus" role="status">Private HTML copy · Includes all local tracks, covers and timed lyrics. Keep it for personal use.</small>'
   el.insertBefore(actions,el.querySelector('details'))
   const full=$('saveGameMusic'),label=$('packStatus')
   full.onclick=async()=>{
    if(packing){packing.abort();return}
    const controller=packing=new AbortController()
    const lock=[...el.querySelectorAll('.editTrack,#addSongs,#musicBackup')]
    const report=(step,value)=>{
     const line=step+' · '+Math.floor(value*100)+'%'
     if(label.textContent!==line)label.textContent=line
    }
    try{
     full.textContent='Cancel'
     label.textContent='Preparing game…'
     for(const b of lock)b.disabled=true
     const songs=musicBackup(library)
     await readBackup(songs)
     const file=await withMusic(songs,report,controller.signal)
     controller.signal.throwIfAborted()
     const a=document.createElement('a')
     a.download='YesHesi-Private.html';a.href=URL.createObjectURL(file)
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),180000)
     label.textContent='Copy ready · '+(file.size/1048576).toFixed(1)+' MB. Open the file and press J to listen.'
    }catch{
     label.textContent=controller.signal.aborted?'Copy canceled. Your music is unchanged.':'Couldn’t save the copy. Check game files, available space and your connection.'
     controller.abort()
    }finally{
     for(const b of lock)b.disabled=false
     full.textContent='Save game with music'
     if(packing===controller)packing=null
    }
   }
   const backup=document.createElement('button')
   backup.id='musicBackup';backup.textContent='Save music backup'
   backup.onclick=()=>{
    try{
     const file=musicBackup(library),a=document.createElement('a')
     a.download='YesHesi-Music.yhm';a.href=URL.createObjectURL(file)
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),180000)
     status.textContent='Backup prepared · '+(file.size/1048576).toFixed(1)+' MB'
    }catch{status.textContent='Couldn’t create a backup. Check available storage.'}
   }
   copy.append(backup)
  }
  el.insertBefore(copy,el.querySelector('details'))
  $('addSongs').onclick=()=>addFiles.click()
  async function importFiles(files){
   if(!files?.length||packing)return
   $('musicHeader')?.dispatchEvent(new Event('show-files'))
   $('addSongs').disabled=true
   try{list(await add(files,t=>{status.textContent=t}))}catch{list('Could not read all the files. Try adding one at a time.')}
  }
  addFiles.onchange=e=>importFiles(e.target.files)
  el.ondragover=e=>e.preventDefault()
  el.ondrop=e=>{e.preventDefault();if(!editing)importFiles(e.dataTransfer.files)}
  status.textContent=note||warning||(library.length?library.length+(bundled?' on board':' saved')+' · J play or pause · N next':'Audio, artwork and timed lyrics')
  if(!library.length){
   root.innerHTML='<button id="musicDrop">'+icon('note')+'<b>Drop a song here</b><small>MP3, M4A, WAV, Ogg or FLAC</small><small>Add matching cover art or LRC files in the same drop.</small></button>'
   $('musicDrop').onclick=()=>addFiles.click()
  }
  library.forEach((track,i)=>{
   const row=document.createElement('div');row.className='trackRow';row.dataset.slot=i
   row.innerHTML='<button class="playTrack"><div class="album"></div><span><b></b><small></small></span><em></em><i></i></button><button class="editTrack" aria-label="Edit song">'+icon('edit')+'</button>'
   art(row.querySelector('.album'),track)
   row.querySelector('b').textContent=track.title;row.querySelector('small').textContent=track.artist||'Local audio'
   row.querySelector('em').textContent=parseLines(track.words).length?'Synced':''
   row.querySelector('.playTrack').onclick=()=>{if(active?.id===track.id)toggleRadio();else play(track);close()}
   row.querySelector('.editTrack').onclick=()=>editor(el,track,list)
   root.append(row)
  })
  playback()
  const level=$('songVolume')
  level.value=sound.volume;const meter=$('songLevel')
  level.oninput=()=>{sound.volume=Number(level.value);meter.textContent=Math.round(sound.volume*100)+'%';try{localStorage.setItem('yeshesi.mix',String(sound.volume))}catch{}}
  level.oninput()
  $('ownTrack').onsubmit=e=>{
   e.preventDefault();const [audio,title,cover]=Array.from(e.target.elements,x=>x.value.trim())
   try{
    const url=https(audio),img=cover?https(cover):''
    if(/(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/.test(new URL(url).hostname))throw Error()
    play({id:'stream',url,cover:img,title:title||'My stream',artist:'Live audio',words:''});close()
   }catch{e.target.querySelector('small').textContent='Use a direct link to an audio file.'}
  }
 }
 list()
}
export function closeMusic(){
 packing?.abort()
 editing=false
 if(active){
  const row=library.find(t=>t.id===active.id)
  if(row&&active!==row){active=row;clearArt(row);syncHeader();syncLyrics()}
 }
}
export const playerState=()=>({title:active?.title,elapsed:sound.currentTime,paused:sound.paused,local:sound.src.startsWith('blob:'),count:library.length,line:lyric.textContent})

// Only local cover blobs can be drawn to WebGL-backed cabin textures.
// Remote stream covers stay in the DOM to keep the instrument canvas readable.
export function dashboardSong(g,x,y,w,h){
 if(!active||dock.hidden||document.body.dataset.lyrics==='1')return false
 const pic=$('nowPlaying').querySelector('img'),show=active.art&&pic?.naturalWidth
 const playing=lyric.textContent
 g.save();g.translate(x,y);g.scale(w/300,h/200)
 g.fillStyle='#111925';g.fillRect(0,0,300,200)
 if(show){
  g.save();g.beginPath();g.roundRect(10,12,83,83,10);g.clip()
  g.drawImage(pic,10,12,83,83);g.restore()
 }
 const tx=show?105:13
 g.textAlign='left';g.textBaseline='middle'
 g.fillStyle='#f2f7fd';g.font='600 25px Arial';g.fillText(active.title,tx,38,289-tx)
 g.fillStyle='#b7cde7';g.font='20px Arial';g.fillText(active.artist||'Local audio',tx,71,286-tx)
 g.fillStyle='#435264';g.fillRect(14,118,269,4)
 g.fillStyle='#c1def7';g.fillRect(14,118,269*sound.currentTime/(sound.duration||1),4)
 const delta=sound.currentTime-(active.offset||0)-(lines[lastCue]?.time||0)
 const motion=reduced.matches||!playing?1:1-Math.pow(Math.max(0,1-Math.max(0,delta)*2.48),3)
 g.globalAlpha=.26+.74*motion
 g.fillStyle='#edf4ff';g.font='600 25px Arial'
 g.fillText(playing||(paused?'Paused':seconds(sound.currentTime)+' / '+seconds(sound.duration)),12,159+10*(1-motion),275)
 g.restore();return true
}
