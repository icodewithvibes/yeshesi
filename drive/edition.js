// Shared by the browser and the offline build command. Only the catalogued
// application files and an explicitly supplied music backup go in the copy.
// Never serialize live DOM, cookies, settings, names, URLs or driver saves.
const marker='<script type="module" src="./drive/app.js"></script>'
const peer='<script src="drive/peer.min.js"></script>'
const text=new TextEncoder()
const mime={bin:'application/octet-stream',webp:'image/webp',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',ogg:'audio/ogg',woff2:'font/woff2'}
const pieceSize=768*1024
export const bundled=typeof document!=='undefined'&&!!document.querySelector('script.soundPiece')
const check=ok=>{if(!ok)throw Error('Incomplete game files')}
// Keep the old teaser URL valid for cached clients without bundling it twice.
export const gamePath=p=>p==='index.html'||typeof p==='string'&&p!=='drive/rebuilt.mp4'&&/^drive\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\.(?:js|css|bin|webp|jpg|png|mp4|ogg|woff2|txt)$/.test(p)
function encode(bytes){
 if(bytes.toBase64)return bytes.toBase64()
 let binary=''
 for(let p=0;p<bytes.length;p+=16384)binary+=String.fromCharCode(...bytes.subarray(p,p+16384))
 return btoa(binary)
}
function decode(str){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(str)
 const raw=atob(str),values=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)values[i]=raw.charCodeAt(i)
 return values
}
const data=(type,bytes)=>'data:'+type+';base64,'+encode(bytes)
const script=s=>'<script>'+s+'</script>'
const later=()=>new Promise(resolve=>setTimeout(resolve,0))
export async function collectFiles(paths,load,update=()=>{},signal){
 check(Array.isArray(paths)&&paths.length>0&&paths.length<=512&&paths.every(gamePath)&&new Set(paths).size===paths.length)
 const files=Object.create(null),media=Object.create(null),imports=Object.create(null)
 let next=0,loaded=0
 async function worker(){
  while(next<paths.length){
   signal?.throwIfAborted()
   const key=paths[next++],asset=await load(key)
   signal?.throwIfAborted()
   check(asset?.size>0)
   const type=mime[key.split('.').at(-1)]
   if(type)media[key]=data(type,new Uint8Array(await asset.arrayBuffer()))
   else{
    const source=await asset.text()
    if(key.endsWith('.js')&&key!=='drive/peer.min.js'){
     const module=source.replace(/from\s*['"]\.\/([\w.-]+\.js)['"]/g,"from 'yh/$1'")
     imports['yh/'+key.slice(6)]=data('text/javascript',text.encode(module))
    }else files[key]=source
   }
   update(++loaded/paths.length)
  }
 }
 await Promise.all(Array.from({length:5},worker))
 const raw=files['index.html']
 check(raw?.includes(marker)&&raw.includes(peer)&&files['drive/peer.min.js']&&imports['yh/app.js'])
 let shell=raw.replace(peer,()=>script(files['drive/peer.min.js']+'\n'))
 shell=shell.replace(/<link rel="stylesheet" href="(drive\/[\w.-]+\.css)">/g,(_,p)=>{
  check(files[p]);return '<style>'+files[p]+'</style>'
 })
 const notes=paths.filter(p=>p.endsWith('.txt')).map(p=>'<!-- '+files[p].replaceAll('-->','-- >')+' -->\n').join('')
 shell=shell.replace('</body>',()=>notes+'</body>')
 return {shell,media,imports}
}

export async function makeEdition({shell,media,imports},backup,update=()=>{},signal){
 signal?.throwIfAborted()
 check(shell.includes(marker)&&imports['yh/app.js'])
 // Keep an inert copy of the pristine shell for offline re-export. CSS,
 // modules and assets are never taken from the player's current screen.
 const recipe=encode(text.encode(shell))
 const assets=media
 function inline(key){
  const uri=assets[key]
  check(uri);return uri
 }
 shell=shell.replace('src="drive/arrival.webp"',()=> 'src="'+inline('drive/arrival.webp')+'"')
 shell=shell.replace(/url\('([\w.-]+\.(?:woff2|webp))'\)/g,(_,file)=>"url('"+inline('drive/'+file)+"')")
 const [head,tail]=shell.split(marker)
 const pieces=[head,'<script type="application/octet-stream" id="editionSource">',recipe,'</script>\n<script>window.media={']
 let separator=''
 for(const [key,value] of Object.entries(assets)){
  check(gamePath(key)&&value.startsWith('data:')&&!value.includes('<'))
  pieces.push(separator,JSON.stringify(key),':',JSON.stringify(value))
  separator=','
 }
 pieces.push('}</script>\n<script type="importmap">',JSON.stringify({imports}).replaceAll('<','\\u003c'),'</script>\n')
 if(backup){
  // A long playlist may exceed the browser's maximum string length. Convert
  // and release one slice at a time. Metadata can never close a script tag.
  for(let p=0;p<backup.size;p+=pieceSize){
   signal?.throwIfAborted()
   const bytes=new Uint8Array(await backup.slice(p,p+pieceSize).arrayBuffer())
   pieces.push('<script type="application/octet-stream" class="soundPiece">',new Blob([encode(bytes)]),'</script>\n')
   update((p+bytes.length)/backup.size)
   if((p/pieceSize)%8===7)await later()
  }
 }
 signal?.throwIfAborted()
 pieces.push('<script type="module">import "yh/app.js"</script>',tail)
 return new Blob(pieces,{type:'text/html;charset=utf-8'})
}
export async function readPieces(){
 const parts=[]
 for(const node of document.querySelectorAll('script.soundPiece')){
  parts.push(new Blob([decode(node.textContent)]))
  node.textContent='';node.remove()
  if(parts.length%8===0)await later()
 }
 return new Blob(parts,{type:'application/octet-stream'})
}

async function application(report,signal){
 const source=document.getElementById('editionSource')
 if(source){
  const shell=new TextDecoder().decode(decode(source.textContent))
  const {imports}=JSON.parse(document.querySelector('script[type="importmap"]').textContent)
  return {shell,media:window.media,imports}
 }
 const asset=async key=>{
  for(let attempt=0;attempt<2;attempt++){
   signal.throwIfAborted()
   try{
    const res=await fetch(key,{signal:AbortSignal.any([signal,AbortSignal.timeout(45000)]),mode:'same-origin',redirect:'error',credentials:'omit',cache:attempt?'reload':'no-cache'})
    if(res.ok)return await res.blob()
   }catch{signal.throwIfAborted()}
  }
  throw Error('Missing '+key)
 }
 const paths=JSON.parse(await (await asset('drive/edition.json')).text())
 return collectFiles(paths,asset,f=>report('Preparing game',f),signal)
}
export async function withMusic(backup,report,signal){
 const game=await application(report,signal)
 return makeEdition(game,backup,f=>report('Packing music',f),signal)
}
