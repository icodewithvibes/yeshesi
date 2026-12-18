// Real Chrome, old film flag saved. A launch never writes to a player's
// profile or contacts online services outside this game's own origin.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const entry=process.argv[2]||'http://127.0.0.1:8242/'
const url=/^https?:/.test(entry)?new URL(entry):pathToFileURL(path.resolve(entry))
const offline=url.protocol==='file:'
url.search='?bench&premiere='+Date.now()
const pictures=process.env.PREVIEW
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
 try{
  const p=await browser.newPage({viewport:{width:1024,height:600}})
  const errors=[],ev=f=>p.evaluate(f)
  p.on('pageerror',e=>errors.push(e.message.slice(0,180)))
  p.setDefaultTimeout(28000)
  let media=0,block=false
  if(offline)await p.context().setOffline(true)
  await p.route('**/*',r=>{
   const target=new URL(r.request().url())
   if(/^https?:/.test(target.protocol)&&(offline||target.origin!==url.origin))return r.abort()
   if(target.pathname.endsWith('/rebuild22.mp4')){
    media++
    if(block)return r.fulfill({status:404,body:''})
   }
   return r.continue()
  })
  await p.addInitScript(()=>{
   if(location.protocol==='about:')return
   if(!localStorage.getItem('yeshesi.name')){
    localStorage.setItem('yeshesi.name','RoadTest')
    localStorage.setItem('yeshesi.film.v1','seen')
    localStorage.setItem('yeshesi.settings',JSON.stringify({car:9,volume:2,quality:1}))
   }
  })
  const load=async(hash='')=>{
   await p.goto(url.href+hash,{waitUntil:'domcontentloaded',timeout:70000})
   await p.waitForFunction(()=>!!window.bench,null,{timeout:70000})
  }
  const playing=()=>p.waitForFunction(()=>document.querySelector('#reel')?.currentTime>.11&&!document.querySelector('#reel').paused)
  const done=()=>p.waitForFunction(()=>!document.getElementById('panel').open&&!document.getElementById('reel'))
  const snap=async name=>{
   if(!pictures)return
   fs.mkdirSync(pictures,{recursive:true})
   await p.screenshot({path:path.join(pictures,name+'.jpg'),quality:94})
  }
  await load();await playing()
  assert.deepEqual(await ev(()=>[bench.cfg.car,document.querySelector('#reel').muted,Math.round(document.querySelector('#reel').duration),bench.lounge.enabled]),[9,true,64,false])
  await p.click('#filmSound')
  assert.equal(await ev(()=>document.querySelector('#reel').muted),false)
  await p.click('#filmSound')
  assert.equal(await ev(()=>document.querySelector('#reel').muted),true)
  await p.waitForFunction(()=>document.querySelector('#reel').seekable.end(0)>53)
  for(const target of [12,25,52]){
   await p.click('[data-chapter="'+target+'"]')
   await p.waitForFunction(t=>{
    const v=document.getElementById('reel')
    return !v.seeking&&v.currentTime>t+.72&&v.currentTime<t+4&&Number(document.querySelector('[data-chapter][aria-current]')?.dataset.chapter)===t
   },target)
   await snap('chapter-'+target)
  }
  console.log('PASS returning driver, old film flag, muted playback, sound toggle, chapter seek')
  for(const [width,height] of [[1366,768],[1024,600],[939,528],[690,410],[390,844],[320,568]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(130)
   const fits=await ev(()=>['#panel','#skipFilm','#filmSound','#reel'].every(sel=>{
    const el=document.querySelector(sel),r=el.getBoundingClientRect()
    return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.width>10&&el.scrollWidth<=el.clientWidth+2
   }))
   if(!fits||width===390)await snap('layout-'+width)
   assert(fits,'Player overflow '+width+'x'+height)
  }
  await p.setViewportSize({width:1366,height:768})
  console.log('PASS six layouts, 320 to 1366 pixels')
  await ev(()=>{document.getElementById('reel').currentTime=63.5})
  await done()
  assert(await ev(()=>bench.lounge.enabled))
  const requests=media
  await p.reload({waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.bench&&document.body.dataset.state==='menu')
  assert(!await p.isVisible('#reel'))
  assert.equal(media,requests,'film downloaded again')
  await p.keyboard.press('u')
  await p.click('#watchFilm');await playing();await p.keyboard.press('Escape');await done()
  await p.click('#replay');await playing();await p.click('#skipFilm');await done()
  console.log('PASS auto return, reload without movie fetch, both replay buttons, Escape, skip')
  if(!offline){
   await ev(()=>localStorage.removeItem('yeshesi.film.22'))
   await p.goto('about:blank');await load('#room=34567')
   await p.waitForSelector('#code');assert.equal(await p.inputValue('#code'),'34567')
   assert(!await p.isVisible('#reel'));await p.click('#cancel');await playing()
   await p.click('#skipFilm');await done()
   await ev(()=>localStorage.removeItem('yeshesi.film.22'))
   block=true
   const before=media
   await p.goto('about:blank');await load();await done()
   assert(media>before)
   assert.equal(await ev(()=>localStorage.getItem('yeshesi.film.22')),null)
   block=false
   await p.goto('about:blank');await load();await playing()
   await p.click('#skipFilm');await done()
   console.log('PASS invite first, unavailable video can never lock the garage, successful retry')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
