// Run against the local server or Pages. The bench rooms are isolated
// from normal matchmaking. Set RELAY=1 for the slow connection path.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=new URL(process.argv[2]||'http://127.0.0.1:8241/')
url.search='?bench&separation='+Date.now()
const relay=!!process.env.RELAY
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const errors=[],pages=[]
 async function player(i){
  const p=await browser.newPage({viewport:{width:1024,height:600}})
  p.setDefaultTimeout(39000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST/.test(e.text()))errors.push(e.text().slice(0,180))})
  await p.addInitScript(({i,relay})=>{
   localStorage.setItem('yeshesi.name',['Harbor','Summit','Cascade'][i])
   localStorage.setItem('yeshesi.film.v1','seen')
   localStorage.setItem('yeshesi.settings',JSON.stringify({volume:0,quality:1,car:[10,16,6][i],density:3,wet:1,invites:1}))
   if(i!==1)return
   const raf=requestAnimationFrame.bind(window)
   let due=0
   window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(function frame(t){
    if(t<due){raf(frame);return}
    due=Math.max(due+1000/23,t+24)
    fn(t)
   })
   if(relay){
    const Native=window.RTCPeerConnection
    window.RTCPeerConnection=class extends Native{constructor(cfg){super({...cfg,iceTransportPolicy:'relay'})}}
   }
  },{i,relay})
  await p.goto(url.href,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.bench)
  await p.evaluate(()=>{
   const {duo,live,d}=bench
   live.sync=()=>{}
   const receive=duo.receive.bind(duo)
   duo.receive=(packet,link)=>{
    if(!packet.p)return receive(packet,link)
    if(packet.n%14===8||performance.now()<window.blackout)return
    setTimeout(()=>{if(duo.links.has(link.c))receive(packet,link)},10+42*Math.sin(packet.n*.66)**2)
   }
   const tick=duo.tick.bind(duo)
   window.maxMove=0
   duo.tick=(...args)=>{
    const s=d.s
    tick(...args)
    window.maxMove=Math.max(window.maxMove,Math.abs(s-d.s))
   }
  })
  await p.click('#online')
  return p
 }
 const all=fn=>Promise.all(pages.map(p=>p.evaluate(fn)))
 const until=fn=>Promise.all(pages.map(p=>p.waitForFunction(fn)))
 const join=async(p,code)=>{await p.fill('#code',code);await p.click('#join')}
 const snapshot=()=>all(()=>({s:bench.d.s,x:bench.d.x,v:bench.d.v,chain:bench.d.chain,epoch:bench.duo.epoch,
  trip:bench.d.s-bench.d.start,points:bench.d.points,maxMove:window.maxMove}))
 try{
  pages.push(...await Promise.all([0,1].map(player)))
  const [host,guest]=pages
  await host.click('#create')
  await host.waitForFunction(()=>document.querySelector('#status').textContent.includes('Waiting'))
  const code=await host.inputValue('#code')
  await join(guest,code)
  await until(()=>bench.duo.active&&bench.duo.rx>2&&!bench.d.remote.pending)
  if(relay)assert(await guest.evaluate(()=>bench.duo.channel.relay))
  console.log('Connected',await guest.evaluate(()=>bench.duo.channel.relay?'relay':'direct'))
  await host.keyboard.down('s')
  await guest.keyboard.down('w')
  await guest.waitForFunction(()=>bench.d.s-bench.d.remote.s>245)
  await guest.waitForTimeout(1550)
  const fast=await snapshot()
  console.log('Driving gap',Math.round(fast[1].s-fast[0].s),'m, largest network jump',fast[1].maxMove,'m')
  assert.equal(fast[1].maxMove,0)
  assert(fast[1].s-fast[0].s>300)
  await host.keyboard.up('s');await guest.keyboard.up('w')
  // Repeat the pass, a 1s network stall and a complete stop on both
  // sides of the old distance limits, including several highway laps.
  for(const gap of [-116,258,-7820,11800]){
   await all(()=>{Object.assign(bench.d,{s:9000,v:0,load:0,lat:0,brake:0,chain:8,combo:5,ttl:120,points:931})})
   await guest.evaluate(gap=>{bench.d.s+=gap},gap)
   await host.waitForFunction(g=>Math.abs(bench.d.remote.s-bench.d.s-g)<.5,gap)
   await guest.waitForFunction(g=>Math.abs(bench.d.s-bench.d.remote.s-g)<.5,gap)
   await guest.evaluate(()=>{window.blackout=performance.now()+1050})
   await guest.waitForFunction(()=>bench.d.remote.stale)
   await guest.waitForFunction(()=>!bench.d.remote.stale)
   await guest.waitForTimeout(1200)
   const [a,b]=await snapshot()
   assert.equal(b.s-a.s,gap)
   assert.equal(b.maxMove,0)
   assert.equal(b.chain,8)
   assert.equal(b.epoch,1)
   console.log('Held gap through stalled link',gap,'m')
  }
  await guest.keyboard.press('Escape')
  await until(()=>bench.phase()==='pause')
  assert.match(await guest.innerText('#restart'),/Regroup/)
  assert.match(await host.innerText('#restart'),/Restart all/)
  const before=await snapshot()
  await guest.click('#resume')
  await until(()=>bench.phase()==='run')
  await guest.waitForTimeout(1150)
  assert.deepEqual(await snapshot(),before)
  await guest.keyboard.press('r')
  await host.waitForFunction(()=>Math.abs(bench.d.remote.s-bench.d.s)<75)
  const [a,b]=await snapshot()
  assert.deepEqual(a,before[0])
  assert.equal(b.trip,before[1].trip)
  assert.equal(b.epoch,1)
  assert.equal(b.points,before[1].points)
  assert.equal(b.chain,0)
  assert(Math.abs(b.s-a.s)<75)
  console.log('Manual regroup in a pair kept the host, score and distance intact')
  pages.push(await player(2))
  await join(pages[2],code)
  await until(()=>bench.duo.count===3&&bench.d.remotes.every(o=>!o.pending&&!o.stale))
  await guest.keyboard.press('Escape')
  await host.waitForFunction(()=>bench.duo.cars.get(1).away&&bench.phase()==='run')
  const parked=(await snapshot())[1]
  await host.evaluate(()=>{bench.d.s+=7800})
  await guest.waitForFunction(()=>bench.d.remote.stream.current.s>16000)
  await guest.click('#resume')
  await guest.waitForTimeout(1560)
  assert.deepEqual((await snapshot())[1],parked)
  await pages[2].waitForFunction(()=>bench.d.remote.s>16000&&bench.duo.cars.get(1).s<10000&&!bench.duo.cars.get(1).stale)
  await guest.keyboard.press('Escape');await guest.click('#restart')
  await until(()=>bench.phase()==='run')
  await host.waitForFunction(()=>Math.abs(bench.duo.cars.get(1).s-bench.d.s)<75)
  const end=await snapshot()
  assert.equal(end[1].trip,parked.trip)
  assert.equal(end[1].epoch,1)
  await guest.keyboard.press('Escape')
  await host.waitForFunction(()=>bench.duo.cars.get(1).away)
  const third=pages.pop()
  await third.keyboard.press('Escape');await third.click('#home')
  await third.close()
  await until(()=>bench.duo.count===2)
  await guest.click('#resume')
  await host.waitForFunction(()=>!bench.duo.cars.get(1).away&&!bench.duo.cars.get(1).stale)
  assert.deepEqual((await snapshot())[1],end[1])
  console.log('Guest visible in place after third driver leaves during pause')
  await host.keyboard.press('r')
  await until(()=>bench.duo.epoch===2&&bench.phase()==='run')
  assert.deepEqual(errors,[])
  console.log('PASS Two and three players, both directions, loss, resume, manual regroup and explicit host restart')
 }catch(e){
  console.log(errors,await snapshot().catch(()=>[]))
  throw e
 }finally{
  await all(()=>bench.duo.close()).catch(()=>{})
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
