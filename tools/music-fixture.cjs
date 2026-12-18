// Offline audio and lyrics for integration tests only. No outside requests.
const fs=require('node:fs')
const path=require('node:path')
module.exports=function audioFixture(){
 const rate=22050,samples=rate*15,b=Buffer.alloc(44+samples*2)
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8)
 b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22)
 b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32)
 b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(samples*2,40)
 for(let i=0;i<samples;i++)b.writeInt16LE(Math.round(340*Math.sin(440*Math.PI*i/rate)),44+i*2)
 return [
  {name:'Local.wav',mimeType:'audio/wav',buffer:b},
  {name:'Local.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(path.join(__dirname,'../drive/car10.jpg'))},
  {name:'Local.lrc',mimeType:'text/plain',buffer:Buffer.from('[00:00.00]Check timing\n[00:00.60]The lights came on\n[00:09.00]One more lap')}
 ]
}
