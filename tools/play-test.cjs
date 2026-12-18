// End-to-end smoke test. This uses a throwaway Chrome profile, suppresses
// outside connections and never writes to a human player's local save.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const arg=process.argv[2]||'http://127.0.0.1:8241/'
const url=/^https?:/.test(arg)?new URL(arg):pathToFileURL(path.resolve(arg))
const offline=url.protocol==='file:'
url.search='?bench&smoke'
const destination=process.env.PREVIEW
const width=+process.env.WIDTH||1366,height=+process.env.HEIGHT||768

function audioFixture(){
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
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors=[],localLoads=new Set()
  p.setDefaultTimeout(21000)
  p.on('pageerror',e=>errors.push(e.stack?.slice(0,380)||e.message.slice(0,320)))
  p.on('console',m=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,300))})
  p.on('response',r=>{
   if(r.url().startsWith(url.origin+'/')&&r.status()>=400)errors.push([r.url(),r.status()])
  })
  await p.route('**/*',r=>{
   const target=new URL(r.request().url())
   if(/^https?:/.test(target.protocol)&&(offline||target.origin!==url.origin))return r.abort()
   if(offline&&target.protocol==='file:'&&target.pathname!==url.pathname)localLoads.add(target.pathname)
   return r.continue()
  })
  if(offline)await p.context().setOffline(true)
  const wait=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k),click=s=>p.click(s),ev=f=>p.evaluate(f)
  const snapshot=async name=>{
   if(!destination)return
   fs.mkdirSync(destination,{recursive:true})
   await wait(380);await p.screenshot({path:path.join(destination,name+'.jpg'),quality:94})
  }
  const ready=async()=>{
   await p.waitForFunction(()=>window.bench,null,{timeout:78000})
   await ev(()=>{bench.live.sync=()=>{};bench.cfg.volume=0})
  }
  await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000})
  await ready()
  assert(await p.isVisible('#username'))
  await p.fill('#username','TestDrive')
  assert.equal(await p.locator('[data-picture]').count(),16)
  await click('[data-picture="4"]');await key('ArrowRight')
  assert.equal(await ev(()=>document.querySelector('#profilePreview em').dataset.portrait),'5')
  await snapshot('signup')
  await click('#enterGarage')
  await p.waitForFunction(()=>document.querySelector('#reel')?.currentTime>.1)
  await snapshot('film');await click('#skipFilm')
  await p.waitForFunction(()=>document.querySelector('#preview img')?.naturalWidth>0)
  await snapshot('news');await click('#preview button')
  const picture=async()=>ev(()=>[bench.live.picture,localStorage.getItem('yeshesi.picture'),document.querySelector('#profile em').dataset.portrait])
  assert.deepEqual(await picture(),[5,'5','5'])
  if(await p.isVisible('#profile'))await click('#profile')
  else await key('g')
  await click('[data-picture="14"]');await key('Escape')
  assert.deepEqual(await picture(),[5,'5','5'])
  await click('#career');await click('#editProfile')
  await click('[data-picture="7"]');await snapshot('portraits')
  await click('#savePicture')
  await p.waitForSelector('#editProfile [data-portrait="7"]')
  await click('#dismiss')
  assert.deepEqual(await picture(),[7,'7','7'])
  await click('#setup')
  assert.equal(await p.locator('#setupTabs button').count(),5)
  await click('#setupTabs button:nth-child(2)')
  await click('[data-for=quality][data-value="1"]')
  await click('#setupTabs button:nth-child(3)')
  await click('[data-for=wet][data-value="2"]');await snapshot('weather');await click('#back')
  await click('#fleet')
  assert.equal(await p.locator('#cars button').count(),19)
  await p.waitForFunction(()=>[...document.querySelectorAll('#cars img')].every(img=>img.naturalWidth>0))
  await snapshot('fleet')
  await click('#fleet')
  await click('#styleTab')
  await click('[data-tint="16777215"]');await click('[data-finish="4"]')
  await click('[data-page="1"]');await click('[data-print="2"]')
  await p.waitForFunction(()=>bench.road.vinyl.loaded.get(2)?.ready)
  await snapshot('paint')
  assert(await ev(()=>{
   const bounds=id=>document.querySelector(id).getBoundingClientRect()
   return bounds('#trimDone').bottom<=bounds('#garage').bottom&&bounds('.partTabs').top>=bounds('#garage').top
  }),'Keep customization actions visible')
  await ev(()=>{bench.career.credits=1000})
  await click('[data-page="5"]')
  await click('[data-part="1"]');await click('[data-stage="2"]')
  await click('#install');await wait(785)
  assert.equal(await ev(()=>bench.cfg.upgrades.boost),2)
  assert.equal(await ev(()=>bench.career.credits),395)
  await p.waitForFunction(()=>bench.road.installation.part?.visible)
  await ev(()=>{
   const part=bench.road.installation.part
   part.traverse(m=>{if(m.isMesh){const original=m.onBeforeRender;m.onBeforeRender=function(...args){window.drawnPart=true;original.apply(this,args)}}})
  })
  await p.waitForFunction(()=>window.drawnPart)
  await snapshot('installed')
  await click('#trimDone');await click('#music')
  // An unavailable third-party embed must never block switching to another
  // tab or using the on-device library. No network requests for bookmarks.
  await click('#outsideTab')
  assert.equal(await p.locator('#recordPlayer iframe').count(),0)
  await click('#addBookmark')
  await p.fill('#linkField','https://open.spotify.com.example.org/playlist/'+'A'.repeat(22))
  await click('#saveBookmark button:first-of-type')
  assert(!await p.isVisible('#myBookmark'))
  const bookmark='https://open.spotify.com/playlist/'+'A'.repeat(22)
  await p.fill('#linkField',bookmark+'?tracking=1')
  await click('#saveBookmark button:first-of-type')
  assert.equal(await p.getAttribute('#myBookmark','href'),bookmark)
  await click('#clearBookmark')
  await p.setInputFiles('#audioFiles',audioFixture())
  await p.waitForSelector('.playTrack')
  assert.equal(await p.innerText('.playTrack em'),'Synced')
  await click('.playTrack')
  await p.waitForFunction(()=>bench.playerState().line==='The lights came on')
  assert(await ev(()=>bench.playerState().local))
  assert.equal(await p.locator('iframe').count(),0)
  await click('#styleTab')
  assert(!await p.isVisible('#radioDock'))
  assert(!await ev(()=>bench.playerState().paused))
  await click('#trimDone')
  assert(await p.isVisible('#radioDock'))
  await click('#drive');await p.keyboard.down('w');await p.keyboard.down('Shift')
  await p.waitForFunction(()=>bench.d.firing&&bench.d.age>.8)
  await snapshot('boost');await p.keyboard.up('Shift');await p.keyboard.up('w')
  await key('c');await wait(550);await snapshot('cockpit')
  assert.equal(await ev(()=>document.body.dataset.camera),'1')
  assert(!await p.isVisible('#dash'))
  await key('j');await p.waitForFunction(()=>bench.playerState().paused)
  await key('Escape');await p.waitForSelector('#resume');await snapshot('pause')
  assert(await p.isVisible('.session canvas'),'Pause uses the saved custom car')
  await click('#config');await key('Escape');await click('#resume')
  await p.waitForFunction(()=>bench.phase()==='run')
  await key('Escape');await click('#home')
  await p.reload({waitUntil:'domcontentloaded',timeout:60000});await ready()
  await p.waitForFunction(()=>bench.phase()==='menu')
  assert.equal(await ev(()=>bench.live.name),'TestDrive')
  assert.deepEqual(await picture(),[7,'7','7'])
  assert.deepEqual(await ev(()=>{const c=bench.cfg;return [c.quality,c.wet,c.bodyColor,c.finish,c.graphics[0][0],c.upgrades.boost]}),[1,2,0xffffff,4,2,2])
  await click('#music');await p.waitForSelector('.playTrack');await click('.playTrack')
  await p.waitForFunction(()=>bench.playerState().line==='The lights came on')
  assert(await ev(()=>document.querySelector('#radioDock img')?.naturalWidth>0))
  await key('j')
  // Export a user-selected track, remove only this fixture from this
  // throwaway profile, then load and play it from the downloaded blob.
  await click('#silence')
  await click('#music');await click('#musicList details:first-of-type summary')
  const [download]=await Promise.all([p.waitForEvent('download'),click('#musicBackup')])
  const backup={name:download.suggestedFilename(),mimeType:'application/octet-stream',buffer:fs.readFileSync(await download.path())}
  assert.equal(backup.name,'YesHesi-Music.yhm')
  assert(backup.buffer.length>600000)
  await click('.editTrack');await click('#removeTrack');await click('#removeTrack')
  await p.waitForSelector('#musicDrop')
  await p.setInputFiles('#audioFiles',backup)
  await p.waitForSelector('.playTrack')
  await p.setInputFiles('#audioFiles',backup)
  await p.waitForFunction(()=>document.querySelector('#musicStatus')?.textContent.includes('already'))
  assert.equal(await p.locator('.playTrack').count(),1)
  await click('.playTrack')
  await p.waitForFunction(()=>bench.playerState().line==='The lights came on')
  assert(await ev(()=>bench.playerState().local&&document.querySelector('#radioDock img')?.naturalWidth>0))
  await key('j')
  await click('#raceMenu');assert.equal(await p.locator('[data-gt]').count(),4)
  await click('[data-gt="3"]');await snapshot('monza')
  await click('#startGT');await p.waitForFunction(()=>bench.race?.active)
  await p.keyboard.down('w');await p.waitForFunction(()=>bench.race.me.v>4)
  await p.keyboard.up('w');await snapshot('grid')
  await key('c');await snapshot('formula')
  await key('Escape');await click('#resetRace')
  await key('Escape');await click('#leaveRace')
  await p.waitForFunction(()=>bench.phase()==='menu')
  await click('#drive');await p.waitForFunction(()=>bench.phase()==='run')
  await wait(455)
  // Standard-mapping gamepad, with a real frame between button edges.
  await ev(()=>{
   const pad={mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true})
   dispatchEvent(new Event('gamepadconnected'))
  })
  const pad=async index=>{
   for(const on of [true,false]){
    await p.evaluate(([i,flag])=>{navigator.getGamepads()[0].buttons[i]={pressed:flag,value:+flag}},[index,on])
    await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))))
   }
  }
  await pad(9);await p.waitForSelector('#resume')
  await pad(13)
  assert.equal(await ev(()=>document.activeElement.id),'inspectBody')
  await pad(13)
  assert.equal(await ev(()=>document.activeElement.id),'config')
  await pad(0);await p.waitForSelector('#setupTabs')
  await pad(1);await p.waitForSelector('#resume')
  await pad(0);await p.waitForFunction(()=>bench.phase()==='run')
  // Simulate only scored events here. These go through the same wallet,
  // dashboard and installation code as a physical pass, with no network.
  const [balance,gifts]=await ev(()=>{
   const {career,d}=bench
   for(let i=1;i<=10;i++){d.chain=i;d.points+=176;d.emit('score','CUT',176,.3)}
   return [career.credits,career.prizes]
  })
  assert.equal(gifts.length,3)
  await key('Escape');await click('#home')
  const rewards=async()=>{
   if(await p.isVisible('#seeWinnings'))await click('#seeWinnings')
   else if(await p.isVisible('#balance'))await click('#balance')
   else{await click('#career');await click('[data-tab="6"]')}
  }
  await rewards()
  assert.equal(await p.locator('.collected').count(),3)
  assert.equal(await p.locator('.goals .winPart').count(),2)
  await snapshot('earned')
  await click('#openAlbum')
  await click('[data-prize="'+gifts.findIndex(g=>!!g.print)+'"]')
  assert.equal(await ev(()=>bench.cfg.graphics[0][0]),9)
  await click('#undoCustom')
  assert.equal(await ev(()=>bench.cfg.graphics[0][0]),2)
  await click('[data-shelf="earned"]');await click('[data-print="9"]')
  await p.waitForFunction(()=>bench.road.vinyl.loaded.get(9)?.ready)
  await click('#trimDone');await rewards()
  const part=gifts.findIndex(g=>!!g.key)
  await click('[data-prize="'+part+'"]')
  assert.equal(await ev(()=>bench.road.installation.mount.key),gifts[part].key)
  assert.match(await p.innerText('#install'),/Owned/)
  await click('#install');await click('#trimDone')
  await p.reload({waitUntil:'domcontentloaded',timeout:60000});await ready()
  assert.equal(await ev(()=>bench.career.credits),balance)
  assert.deepEqual(await ev(()=>bench.career.prizes),gifts)
  assert.equal(await ev(()=>bench.cfg.graphics[0][0]),9)
  assert.equal((await ev(()=>bench.cfg.upgrades))[gifts[part].key],gifts[part].level)
  assert.deepEqual([...localLoads],[])
  assert.deepEqual(errors,[])
  console.log('PASS',offline?'offline':url.origin,width,height,'profile pictures, film, garage, paint, install, playback, lyrics, music backup, boost, pause, saved build, Formula, highway return, gamepad menus, earned vinyl and free upgrade after reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
