// Playback stays in the official, visible player. Videos supply their own
// cover art and subtitles. No media or lyric text is copied into the game.
const catalog=[
 ['Super Gremlin','Kodak Black · Lyric video','pN8aFdiL2hg'],
 ['Passionfruit','Drake','EgfsXTOn_pI'],
 ['Skrt','Kodak Black','S0IRK_o1KCY'],
 ['New Drank','LUCKI','Dn9A3Ri5DAs'],
 ['Club Paradise','Drake','oNcQ_Frs__k'],
 ['again','Gunna','CBCu1gB38B8'],
 ['No Flockin’','Kodak Black','JrCsGPYQXbQ'],
 ['The Resistance','Drake','ahTCY6593HM'],
 ['For Me','Loe Shimmy & Brent Faiyaz','E_8vWfCQQwU'],
 ['Come Thru','Drake','-HLGCKkDoPw'],
 ['Search & Rescue','Drake','ee2MTcUwas8']
]
const $=id=>document.getElementById(id)
let index=-1,timer
const dock=document.createElement('aside')
dock.id='radioDock';dock.hidden=true;document.body.append(dock)
export function stopRadio(){
 clearInterval(timer);dock.querySelector("audio")?.pause();dock.hidden=true;dock.replaceChildren();index=-1
}
function dockFrame(title,artist){
 dock.hidden=false
 dock.innerHTML='<div class="songInfo"><span><strong></strong><small></small></span><button id="nextTrack" aria-label="Next track">›</button><button id="silence" aria-label="Turn off music">×</button></div>'
 dock.querySelector('strong').textContent=title
 dock.querySelector('small').textContent=artist
 $('silence').onclick=stopRadio;$('nextTrack').onclick=nextSong
}
export function nextSong(){
 if(index<0)return
 play((index+1)%catalog.length)
}
function play(i){
 stopRadio();index=i
 const [name,artist,id]=catalog[i]
 dockFrame(name,artist)
 const frame=document.createElement('iframe')
 frame.title=artist+' · '+name
 frame.referrerPolicy='strict-origin-when-cross-origin'
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
 frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&cc_load_policy=1&cc_lang_pref=en&rel=0'
 dock.prepend(frame)
}
function https(value){
 const url=new URL(value)
 if(url.protocol!=='https:'||url.username||url.password)throw Error()
 return url.href
}
function stream(src,cover,title,words){
 stopRadio()
 dockFrame(title||'My stream','Now playing')
 $('nextTrack').hidden=true
 if(cover){
  const img=new Image();img.referrerPolicy='no-referrer';img.alt='Album cover';img.src=cover
  dock.firstChild.prepend(img)
 }
 const audio=new Audio(src);audio.controls=true;audio.volume=.56
 const lyric=document.createElement('div');lyric.className='timedLine'
 dock.append(lyric,audio)
 audio.onerror=()=>{lyric.textContent='Stream unavailable. Check the audio URL.'}
 audio.play().catch(()=>{})
 if(!words)return
 const lines=[]
 for(const row of words.split(/\r?\n/)){
  const line=row.replace(/\[[^\]]*\]/g,'').trim()
  for(const m of row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g))lines.push([+m[1]*60+Number(m[2]),line])
 }
 lines.sort((a,b)=>a[0]-b[0])
 let current=-1
 timer=setInterval(()=>{
  if(audio.error)return
  const at=lines.findLastIndex(entry=>entry[0]<=audio.currentTime)
  if(at===current)return
  current=at;lyric.textContent=lines[at]?.[1]||''
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   lyric.animate([{opacity:0,transform:'translateY(5px)',filter:'blur(2px)'},{opacity:1,transform:'none',filter:'none'}],{duration:340,easing:'cubic-bezier(.22,1,.36,1)'})
 },75)
}
export function radioMenu(el,close){
 el.innerHTML='<div class="stations"></div><p>Play here with YouTube. Album art and lyrics depend on the video and its captions. Ads may play. Press N to skip or J to stop.</p><details><summary>My HTTPS stream + synced lyrics</summary><form id="ownTrack"><input class="streamField" required type="url" placeholder="Direct HTTPS audio link" aria-label="Audio URL"><input class="streamField" placeholder="Track title" maxlength="55"><input class="streamField" type="url" placeholder="Album cover URL"><textarea maxlength="48000" class="streamField" placeholder="Paste timed LRC lyrics you can use"></textarea><button class="wide">Play stream</button><small></small></form></details>'
 const list=el.firstChild
 catalog.forEach(([song,artist],i)=>{
  const button=document.createElement('button')
  button.innerHTML='<b>'+song+'</b><small>'+artist+'</small>'
  button.onclick=()=>{close();play(i)}
  button.disabled=location.protocol==='file:'
  list.append(button)
 })
 if(location.protocol==='file:')el.querySelector('p').textContent='The YouTube player needs the online version of YesHesi. Direct streams work here with internet access.'
 $('ownTrack').onsubmit=e=>{
  e.preventDefault();const [audio,title,cover,words]=Array.from(e.target.elements,x=>x.value.trim())
  try{const url=https(audio),img=cover?https(cover):'';close();stream(url,img,title,words)}
  catch{e.target.querySelector('small').textContent='Use HTTPS URLs.'}
 }
}
