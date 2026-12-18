// Three isolated profiles. Build from a served or offline game, play from
// the resulting file with all network access off, then save and reopen it.
const fs=require('node:fs/promises')
const path=require('node:path')
const {tmpdir}=require('node:os')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const audioFixture=require('./music-fixture.cjs')
const preview=process.env.PREVIEW
const output=async(page,name)=>{
 if(!preview)return
 await fs.mkdir(preview,{recursive:true})
 await page.waitForTimeout(438)
 await page.screenshot({path:path.join(preview,name+'.jpg'),quality:94})
}
const stamp='NOT_IN_COPY_749'
async function run(){
 const root=await fs.mkdtemp(path.join(tmpdir(),'yh-copy-'))
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 const copies=[],errors=[]
 async function test(uri,index){
  const offline=uri.protocol==='file:',privateCopy=index!==0
  const ctx=await browser.newContext({
   userAgent:'Mozilla/5.0 (X11; CrOS aarch64 158.16868.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
   viewport:{width:index===1?1024:1366,height:index===1?600:768},deviceScaleFactor:1,acceptDownloads:true
  })
  try{
   if(offline)await ctx.setOffline(true)
   const p=await ctx.newPage()
   p.setDefaultTimeout(25000)
   p.on('pageerror',e=>errors.push(e.message.slice(0,320)))
   p.on('console',m=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST|Uncaught/.test(m.text()))errors.push(m.text().slice(0,200))})
   let uploads=0,remoteMusic=0
   await p.route('**/*',async r=>{
    const req=r.request(),target=new URL(req.url())
    if(target.protocol==='file:'&&target.pathname!==uri.pathname)errors.push(target.pathname)
    if(/^https?:/.test(target.protocol)){
     if(/audiomack|spotify|youtube|lrclib/.test(target.hostname))remoteMusic++
     if(offline||target.origin!==uri.origin)return r.abort()
     if(req.method()!=='GET')uploads++
    }
    return r.continue()
   })
   uri.search='?bench&portable'
   await p.goto(uri.href,{waitUntil:'domcontentloaded',timeout:95000})
   const click=s=>p.click(s),key=s=>p.keyboard.press(s),ev=f=>p.evaluate(f)
   await p.waitForFunction(()=>!!window.bench,null,{timeout:79000})
   await ev(()=>{bench.live.sync=()=>{};bench.cfg.volume=0})
   await p.fill('#username',stamp)
   await click('#enterGarage')
   if(await p.isVisible('#skipFilm'))await click('#skipFilm')
   if(await p.isVisible('#preview button'))await click('#preview button')
   await p.waitForFunction(()=>bench.phase()==='menu')
   assert.equal(await ev(()=>document.querySelectorAll('script.soundPiece').length),0)
   if(privateCopy){
    assert.equal(await ev(()=>bench.playerState().count),index===1?3:2)
    await key('j')
    await p.waitForFunction(()=>bench.playerState().line==='The lights came on'&&bench.playerState().elapsed>.8)
    assert(await ev(()=>bench.playerState().local&&document.querySelector('#radioDock img')?.naturalWidth>0))
    await click('#drive');await p.keyboard.down('w')
    await p.waitForFunction(()=>bench.d.age>.95&&bench.playerState().elapsed>1.62)
    assert(await p.isVisible('#radioDock'))
    await output(p,'road'+index)
    await key('c')
    await p.waitForFunction(()=>bench.cfg.camera===1)
    await output(p,'cabin'+index)
    await key('n')
    await p.waitForFunction(()=>bench.playerState().title==='Second'&&bench.playerState().elapsed>.27)
    await key('j')
    await p.waitForFunction(()=>bench.playerState().paused)
    await p.keyboard.up('w')
    await key('Escape');await click('#home');await click('#silence')
    await click('#music')
    await p.waitForSelector('.playTrack')
    assert.equal(await p.locator('#filesTab').getAttribute('aria-pressed'),'true')
    assert.equal(await p.locator('iframe').count(),0)
    await output(p,'built'+index)
    if(index===1){
     await p.locator('.editTrack').last().click()
     await click('#removeTrack');await click('#removeTrack')
     await p.waitForFunction(()=>bench.playerState().count===2)
    }
   }else{
    assert.equal(await ev(()=>bench.playerState().count),0)
    await click('#music');await click('#filesTab')
    const songs=audioFixture()
    for(const title of ['Second','Third'])songs.push({...songs[0],name:title+'.wav'})
    await p.setInputFiles('#audioFiles',songs)
    await p.waitForFunction(()=>document.querySelectorAll('.playTrack').length===3)
    await output(p,'export')
   }
   if(index<2){
    const download=p.waitForEvent('download',{timeout:105000})
    const begin=Date.now()
    await click('#saveGameMusic')
    const result=await Promise.race([download,p.waitForFunction(()=>document.querySelector('#packStatus')?.textContent.includes('Couldn’t'),null,{timeout:105000}).then(()=>{throw Error('No download')})])
    assert.equal(result.suggestedFilename(),'YesHesi-Private.html')
    const copy=path.join(root,'copy'+index+'.html')
    await result.saveAs(copy);copies.push(copy)
    const bytes=await fs.readFile(copy)
    assert(!bytes.includes(stamp));assert(!bytes.includes('Local.wav'))
    assert(bytes.includes('class="soundPiece"'))
    console.log('Saved',index,bytes.length,'bytes in',Date.now()-begin,'ms')
    await output(p,'ready'+index)
   }
   assert.equal(remoteMusic,0)
   assert.equal(uploads,0)
   assert.deepEqual(errors,[])
   console.log('Profile',index,offline?'offline':'web','passed')
  }finally{await ctx.close()}
 }
 try{
  const input=process.argv[2]||'http://127.0.0.1:8241/'
  await test(/^https?:/.test(input)?new URL(input):pathToFileURL(path.resolve(input)),0)
  await test(pathToFileURL(copies[0]),1)
  await test(pathToFileURL(copies[1]),2)
  assert((await fs.stat(copies[1])).size<(await fs.stat(copies[0])).size)
  console.log('PASS exports, cover, timed lines, J/N, cockpit and chase, deletion and offline re-export')
 }finally{
  await browser.close()
  for(const file of copies)await fs.unlink(file).catch(()=>{})
  await fs.rmdir(root).catch(()=>{})
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
