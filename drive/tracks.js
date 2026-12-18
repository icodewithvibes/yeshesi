// Read tags locally. Files never leave the browser. Decode only the small
// metadata ranges needed for each container. A bad tag must not block audio.
const max=12*1024*1024,utf8=new TextDecoder(),latin=new TextDecoder('windows-1252')
const binary=(a,i=0,n=a.length)=>new DataView(a.buffer,a.byteOffset+i,n)
const str=(a,i,n)=>latin.decode(a.subarray(i,i+n))
const u32=(a,i)=>binary(a,i,4).getUint32(0)
const bytes=async(blob,i,n)=>new Uint8Array(await blob.slice(i,i+n).arrayBuffer())
const safe=t=>String(t||'').replace(/[\0-\x08\x0b-\x1f]/g,'').trim()
function name(s){return safe(s).slice(0,100)}
function read(a,type){
 if(type===0)return safe(latin.decode(a))
 if(type===3)return safe(utf8.decode(a))
 return safe(new TextDecoder(type===2||a[0]===254&&a[1]===255?'utf-16be':'utf-16le').decode(a))
}
function end(a,i,enc){
 const step=enc===1||enc===2?2:1
 for(;i<a.length;i+=step)if(!a[i]&&(step===1||!a[i+1]))return i+step
 return a.length
}
function cover(out,a){
 if(out.art||!a?.length||a.length>max)return
 const type=a[0]===255&&a[1]===216?'image/jpeg':str(a,1,3)==='PNG'?'image/png':str(a,8,4)==='WEBP'?'image/webp':''
 if(type)out.art=new Blob([a],{type})
}
const sync=(a,i)=>a[i]*2097152+a[i+1]*16384+a[i+2]*128+a[i+3]
function id3(a,out){
 const v=a[3]
 let n=10
 if(a[5]&64)n+=v===4?sync(a,n):u32(a,n)+4
 while(n<a.length-9&&a[n]){
  const id=str(a,n,v===2?3:4)
  const size=v===2?a[n+3]*65536+a[n+4]*256+a[n+5]:v===4?sync(a,n+4):u32(a,n+4)
  n+=v===2?6:10
  if(size<1||size>max||n+size>a.length)break
  const p=a.subarray(n,n+size),enc=p[0]
  if(id==='TIT2'||id==='TT2')out.title=name(read(p.subarray(1),enc))
  else if(id==='TPE1'||id==='TP1')out.artist=name(read(p.subarray(1),enc))
  else if(id==='APIC'||id==='PIC'){
   const k=end(p,(v===2?4:end(p,1,0))+1,enc)
   cover(out,p.subarray(k))
  }else if(id==='USLT'||id==='ULT'||id==='TXXX'&&read(p.subarray(1,end(p,1,enc)),enc).toLowerCase().includes('lyric')){
   const s=read(p.subarray(end(p,id==='TXXX'?1:4,enc)),enc).slice(0,96000)
   if(!out.words||parseLines(s).length)out.words=s
  }else if(id==='SYLT'&&p[4]===2){
   let k=end(p,6,enc),l=[]
   while(k<p.length-4&&l.length<2400){
    const m=end(p,k,enc)
    if(m+4>p.length)break
    l.push(stamp(u32(p,m)/1000)+read(p.subarray(k,m),enc));k=m+4
   }
   if(l.length)out.words=l.join('\n')
  }
  n+=size
 }
}
function mp4Tags(a,lo,hi,out,depth=0,key=''){
 for(let i=lo;depth<=8&&i+8<=hi;){
  const n=u32(a,i),box=str(a,i+4,4)
  if(n<8||i+n>hi)break
  if(['moov','udta','meta','ilst','©nam','©ART','aART','covr','©lyr'].includes(box))mp4Tags(a,i+8+(box==='meta'?4:0),i+n,out,depth+1,box)
  if(box==='data'&&n>16){
   const p=a.subarray(i+16,i+n)
   if(key==='covr')cover(out,p)
   else if(key==='©nam')out.title=name(read(p,3))
   else if(key==='©ART'||key==='aART'&&!out.artist)out.artist=name(read(p,3))
   else if(key==='©lyr')out.words=read(p,3).slice(0,96000)
  }
  i+=n
 }
}
async function mp4(f,out){
 for(let p=0,count=0;p+8<f.size&&count++<80;){
  const a=await bytes(f,p,16),k=str(a,4,4)
  let n=u32(a,0)
  if(n===1)n=Number(binary(a).getBigUint64(8))
  if(n<8||p+n>f.size)return
  if(k==='moov'){
   if(n<=max)mp4Tags(await bytes(f,p,n),8,n,out)
   return
  }
  p+=n
 }
}
function picture(a,out){
 const k=8+u32(a,4),j=k+20+u32(a,k)
 cover(out,a.subarray(j+4,j+4+u32(a,j)))
}
function vorbis(a,out){
 const view=binary(a),size=k=>view.getUint32(k,true)
 let k=4+size(0),count=Math.min(250,size(k));k+=4
 while(k<a.length&&count--){
  const n=size(k);k+=4
  const v=utf8.decode(a.subarray(k,k+n)),eq=v.indexOf('='),key=v.slice(0,eq).toUpperCase(),value=v.slice(eq+1)
  if(key==='TITLE')out.title=name(value)
  if(key==='ARTIST')out.artist=name(value)
  if(key==='LYRICS'||key==='SYNCEDLYRICS')out.words=value.slice(0,96000)
  if(key==='METADATA_BLOCK_PICTURE'&&value.length<=max)picture(Uint8Array.from(atob(value),s=>s.charCodeAt(0)),out)
  k+=n
 }
}
async function flac(f,out){
 let pos=4,last=false
 for(let count=0;!last&&count++<100&&pos<f.size-4;){
  const b=await bytes(f,pos,4),type=b[0]&127,length=u32(b,0)&16777215
  last=!!(b[0]&128);pos+=4
  if(length<=max&&(type===4||type===6))(type===4?vorbis:picture)(await bytes(f,pos,length),out)
  pos+=length
 }
}
export const stem=s=>s.replace(/\.[^.]+$/,'').trim()
export const audioFile=f=>/\.(mp3|m4a|ogg|opus|aac|flac|wav|webm|weba|oga|mp4)$/i.test(f.name)||/^audio\//.test(f.type)
export const artFile=f=>/\.(jpe?g|png|webp)$/i.test(f.name)&&f.size<=max
export const wordFile=f=>/\.(lrc|txt|srt|vtt)$/i.test(f.name)&&f.size<=350000
export async function metadata(f){
 const title=stem(f.name).replace(/^\d{1,2}[. -]+/,'')
 const out={id:f.name+'|'+f.size+'|'+f.lastModified,title:'',artist:'',name:f.name,file:f,art:null,words:'',offset:0,added:Date.now()}
 try{
  const a=await bytes(f,0,24),tag=str(a,0,4)
  if(tag.startsWith('ID3'))id3(await bytes(f,0,Math.min(max,10+sync(a,6))),out)
  else if(str(a,4,4)==='ftyp')await mp4(f,out)
  else if(tag==='fLaC')await flac(f,out)
  else if(tag==='OggS'){
   const b=await bytes(f,0,Math.min(750000,f.size)),s=latin.decode(b),v=s.indexOf('vorbis',s.indexOf('vorbis')+6),p=s.indexOf('OpusTags')
   if(p>0||v>0)vorbis(b.subarray(p>0?p+8:v+6),out)
  }
 }catch{}
 const [first,...rest]=title.split(/\s+[-–—]\s+/)
 out.title||=name(rest.length?rest.join(' – '):title)||f.name
 if(!out.artist&&rest.length)out.artist=name(first)
 return out
}
export async function readWords(f){
 const a=await bytes(f,0,350000)
 const enc=a[0]===255&&a[1]===254?'utf-16le':a[0]===254&&a[1]===255?'utf-16be':'utf-8'
 let s=new TextDecoder(enc).decode(a)
 if(enc==='utf-8'&&s.includes('\ufffd'))s=latin.decode(a)
 return s.replace(/\r\n?/g,'\n').slice(0,96000)
}
export function stamp(time){
 const tick=Math.max(0,Math.round(time*100))
 return '['+String(Math.floor(tick/6000)).padStart(2,'0')+':'+((tick%6000)/100).toFixed(2).padStart(5,'0')+'] '
}
export function parseLines(words=''){
 const list=[],offset=Number(words.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)/1000
 const timing=s=>{
  const a=s.replace(',','.').split(':').map(Number)
  return a.reduce((t,n)=>t*60+n,0)
 }
 let at=-1,until=-1
 for(const raw of words.split(/\r?\n/)){
  const v=raw.match(/^\s*((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)/)
  if(v){at=timing(v[1]);until=timing(v[2]);continue}
  if(at>=0){
   if(!raw.trim()){at=-1;continue}
   const content=raw.replace(/<[^>]+>/g,'').trim()
   if(list.at(-1)?.time===at)list.at(-1).text=(list.at(-1).text+' '+content).slice(0,350)
   else list.push({time:at,text:content.slice(0,350),until})
   continue
  }
  const text=raw.replace(/\[[^\]]+\]|<[^>]+>/g,'').trim().slice(0,350)
  const cues=[]
  for(const m of raw.matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g))cues.push({time:+m[1]*60+Number(m[2])-offset,text:m[3]})
  for(const m of raw.matchAll(/\[(\d+):(\d+(?:[.,:]\d+)?)\]/g))list.push({time:+m[1]*60+Number(m[2].replace(/[,:]/,'.'))-offset,text,cues})
 }
 list.sort((a,b)=>a.time-b.time)
 const result=[]
 for(let i=0;i<list.length;i++){
  const cue=list[i];result.push(cue)
  if(cue.until>cue.time&&(!list[i+1]||cue.until<list[i+1].time))result.push({time:cue.until,text:''})
 }
 return result
}
