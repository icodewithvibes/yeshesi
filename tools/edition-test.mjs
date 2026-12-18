import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {collectFiles,makeEdition,gamePath,readPieces,bundled} from '../drive/edition.js'
import {musicBackup,readBackup} from '../drive/music-backup.js'

const root=new URL('../',import.meta.url)
const list=JSON.parse(await fs.readFile(new URL('drive/edition.json',root),'utf8'))
const complete=(await fs.readdir(new URL('drive/',root))).map(n=>'drive/'+n).filter(gamePath)
assert.deepEqual(list,['index.html',...complete.sort()],'Run node tools/package.cjs --catalog after any file additions or removals')
for(const bad of ['drive/../index.html','drive/.env','https://host/drive/marks.js','drive/private.yhm','drive/audio.mp3','drive/__cache__/foo.js','drive/pic.jpg?x'])assert(!gamePath(bad))
await assert.rejects(collectFiles(['../private.wav'],()=>assert.fail('Read outside list')))
await assert.rejects(collectFiles(['index.html','index.html'],()=>assert.fail('Duplicate input')))
assert(!bundled)
const pick=async path=>new Blob([await fs.readFile(new URL(path,root))])
const kit=await collectFiles(list,pick)
const offline=await makeEdition(kit)
assert('yh/app.js' in kit.imports)
assert.equal(offline.type,'text/html;charset=utf-8')
for(const [mod,data] of Object.entries(kit.imports)){
 const source=Buffer.from(data.split(',')[1],'base64').toString()
 for(const [,dep] of source.matchAll(/from\s*['"]([^'"]+\.js)['"]/g))assert(dep in kit.imports,'Unresolved import in '+mod+' of '+dep)
}
const badTitle='</script><script>window.unwanted=1</script> 🎧'
const original=new File([new Uint8Array(2400000).fill(64)],'Track_02.mp3',{type:'audio/mpeg'})
const music=musicBackup([{file:original,title:badTitle,artist:'Demo',words:'[00:05]Hi',offset:.7}])
const cancel=new AbortController()
await assert.rejects(makeEdition(kit,music,()=>cancel.abort(),cancel.signal),{name:'AbortError'})
const privateCopy=await makeEdition(kit,music)
const html=await privateCopy.text()
assert(!html.includes(badTitle))
assert(!html.includes('Track_02.mp3'))
assert(!html.includes('href="drive/')&&!html.includes('src="drive/'))
let removed=0
const parts=[...html.matchAll(/class="soundPiece">([A-Za-z0-9+/=]+)<\/script>/g)]
assert.equal(parts.length,4)
globalThis.document={querySelectorAll:()=>parts.map(([,textContent])=>({textContent,remove(){assert.equal(this.textContent,'');removed++}}))}
try{
 const rows=await readBackup(await readPieces())
 assert.equal(removed,parts.length)
 assert.equal(rows.length,1);assert.equal(rows[0].file.size,original.size)
 assert.equal(rows[0].title,badTitle);assert.equal(rows[0].offset,.7)
}finally{delete globalThis.document}
console.log(list.length,'files, shared offline builder, catalog, resolved import map, canceled copy, inert title, multiple embedded chunks and readback passed')
