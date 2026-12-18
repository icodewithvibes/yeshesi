// One local backup consists of an 8-byte header, a UTF-8 directory and
// slices of the original files. Never read a whole album into a JS string.
import {audioFile} from './tracks.js'
const signature=0x59484d31 // YHM1
const maxDirectory=16*1024*1024
const formats={mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',wav:'audio/wav',flac:'audio/flac',ogg:'audio/ogg',opus:'audio/ogg',oga:'audio/ogg',weba:'audio/webm',webm:'audio/webm',mp4:'audio/mp4'}
const types=['image/jpeg','image/png','image/webp']
const check=ok=>{if(!ok)throw Error('Invalid music backup')}
const field=(s,n)=>typeof s==='string'&&s.length<=n
const bytes=n=>Number.isSafeInteger(n)&&n>=0
export function musicBackup(library){
 const parts=[],rows=[]
 for(const song of library){
  const {file,art,title,artist,offset,words}=song
  if(!(file instanceof Blob)||!file.size)continue
  const item={name:file.name,size:file.size,modified:file.lastModified,type:file.type,
   picture:art?.size||0,format:art?.type||art?.name?.split('.').at(-1).toLowerCase()||'',title,artist,offset,words}
  rows.push(item)
  parts.push(file)
  if(art)parts.push(art)
 }
 const header=new DataView(new ArrayBuffer(8))
 const directory=new TextEncoder().encode(JSON.stringify(rows))
 check(rows.length>0&&rows.length<=4096&&directory.length<=maxDirectory)
 header.setUint32(0,signature);header.setUint32(4,directory.length)
 return new Blob([header,directory,...parts],{type:'application/octet-stream'})
}
export async function readBackup(file){
 const view=new DataView(await file.slice(0,8).arrayBuffer())
 check(view.byteLength===8&&view.getUint32(0)===signature)
 const length=view.getUint32(4)
 check(length>0&&length<=maxDirectory&&8+length<file.size)
 let p=8+length
 const directory=JSON.parse(await file.slice(8,p).text())
 check(Array.isArray(directory)&&directory.length>0&&directory.length<=4096)
 const rows=[]
 for(const entry of directory){
  const {name,size,type,modified,title,artist,words,offset,picture,format}=entry
  check(field(name,500)&&name.length>0&&!/[\\/\0]/.test(name)&&bytes(size)&&size>0&&Number.isSafeInteger(modified))
  check(field(type,128)&&audioFile({name,type})&&field(title,500)&&field(artist,150)&&field(words,96000))
  check(Number.isFinite(offset)&&Math.abs(offset)<=5&&bytes(picture)&&picture<=12*1024*1024&&p+size+picture<=file.size)
  const suffix=name.split('.').at(-1).toLowerCase()
  const mime=/^audio\/[\w.+-]+$/.test(type)?type:formats[suffix]||''
  const audio=new File([file.slice(p,p+size)],name,{lastModified:modified,type:mime})
  p+=size
  let art=null
  if(picture){
   const detected={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'}[format]
   const cover=types.includes(format)?format:detected
   check(types.includes(cover))
   art=file.slice(p,p+picture,cover);p+=picture
  }
  rows.push({file:audio,id:name+'|'+size+'|'+modified,name,art,title,artist,words,offset,added:Date.now()+rows.length})
 }
 check(file.size===p)
 return rows
}
