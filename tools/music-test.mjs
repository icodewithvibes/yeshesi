import assert from 'node:assert/strict'
import {metadata,parseLines,readWords,stamp} from '../drive/tracks.js'
import {musicBackup,readBackup} from '../drive/music-backup.js'

const asFile=(name,bytes,type='')=>new File([bytes],name,{type,lastModified:1688000600000})
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
const ss=n=>Buffer.from([n>>21&127,n>>14&127,n>>7&127,n&127])
const frame=(id,...chunks)=>{
 const b=Buffer.concat(chunks.map(part=>Buffer.from(part)))
 return Buffer.concat([Buffer.from(id),ss(b.length),Buffer.from([0,0]),b])
}
const tag=Buffer.concat([
 frame('TIT2',[3],'Early light'),
 frame('TPE1',[3],'Free drive'),
 frame('APIC',[3],'image/jpeg',[0,3,0,255,216,0,0,255,217]),
 frame('SYLT',[3],'eng',[2,1,0],'A',[0],u32(3250),'B',[0],u32(5850))
])
const file=asFile('one.mp3',Buffer.concat([Buffer.from('ID3'),Buffer.from([4,0,0]),ss(tag.length),tag]),'audio/mpeg')
const song=await metadata(file)
assert.equal(song.title,'Early light')
assert.equal(song.artist,'Free drive')
assert.equal(song.art.type,'image/jpeg')
assert.deepEqual(parseLines(song.words).map(l=>[l.text,l.time]),[['A',3.25],['B',5.85]])
assert.equal(stamp(59.999),'[01:00.00] ')
const srt='1\n00:00:01,010 --> 00:00:02,450\nOne\n<i>two</i>\n\n2\n00:00:04,090 --> 00:00:06,000\nNext'
assert.deepEqual(parseLines(srt).map(l=>[l.time,l.text]),[[1.01,'One two'],[2.45,''],[4.09,'Next'],[6,'']])
assert.deepEqual(parseLines('WEBVTT\n\n00:03.520 --> 00:04.920 align:left\nBlue').map(l=>l.time),[3.52,4.92])
const lrc='[offset:+80]\n[00:05.00]<00:05.00>One <00:05.50>two\n[00:15.52][00:17.20]Again'
const cues=parseLines(lrc)
assert.equal(cues.length,3)
assert.deepEqual(cues[0],{time:4.92,text:'One two',cues:[{time:4.92,text:'One '},{time:5.42,text:'two'}]})
assert.equal(await readWords(asFile('one.lrc',Buffer.from('\ufeff'+lrc.replace(/\n/g,'\r\n'),'utf16le'))),lrc)
const b=await metadata(asFile('04. Artist – Second.wav',new Uint8Array([1,4,6,8])))
assert.deepEqual([b.artist,b.title],['Artist','Second'])
b.words=lrc;b.offset=-.25
const pack=musicBackup([song,b])
const copy=await readBackup(pack)
assert.equal(copy.length,2)
for(const [i,row] of [song,b].entries()){
 const restored=copy[i]
 for(const k of ['artist','title','name','words','offset','id'])assert.equal(restored[k],row[k])
 assert.deepEqual(await restored.file.arrayBuffer(),await row.file.arrayBuffer())
 if(row.art)assert.deepEqual(await restored.art.arrayBuffer(),await row.art.arrayBuffer())
}
await assert.rejects(readBackup(pack.slice(0,-1)))
await assert.rejects(readBackup(new Blob([pack,new Uint8Array([1])])))
await assert.rejects(readBackup(new Blob([u32(0x59484d31),u32(0xffffffff)])))
console.log('Local ID3 art, timed lyrics, LRC, SRT, VTT, UTF-16, backups and invalid-file handling passed')
