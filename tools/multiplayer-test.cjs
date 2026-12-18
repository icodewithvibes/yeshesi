// Live integration test. Requires Playwright, Chrome, the signaling and
// room services. Always use a test build with ?bench room isolation.
// One host and six guests. Two rely on the relay. Force jitter and skipped
// packets. Verify roster, peer builds, full-room rejection and rejoining.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const names=['Orbit','Eclipse','Slate','Frost','Aster','Rook','Vector','Quartz']
const url=new URL(process.argv[2]||'http://127.0.0.1:8241/')
url.search='?bench&check=seven'
const output=process.env.PREVIEW
// Optional mixed-version room. Keep the older client on an isolated
// bench and verify it still receives the unchanged base graphic.
const older=process.env.OLDER_BUILD?new URL(process.env.OLDER_BUILD):null
const beforeRewards=older&&!process.env.HAS_REWARDS
if(older)older.search=url.search
if(output)fs.mkdirSync(output,{recursive:true})
const photo=(page,name)=>output&&page.screenshot({path:path.join(output,name+'.jpg'),quality:94})

async function main(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-features=CalculateNativeWinOcclusion']})
 const pages=[],errors=[]
 const every=fn=>Promise.all(pages.map(p=>p.evaluate(fn)))
 const until=fn=>Promise.all(pages.map(p=>p.waitForFunction(fn)))
 async function make(i){
  const p=await browser.newPage({viewport:i?{width:832,height:468}:{width:1366,height:768}})
  p.setDefaultTimeout(48000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST/.test(m.text()))errors.push(m.text().slice(0,200))})
  await p.addInitScript(({i,name})=>{
   localStorage.setItem('yeshesi.name',name)
   localStorage.setItem('yeshesi.picture',String(4+i))
   localStorage.setItem('yeshesi.film.v1','seen')
   localStorage.setItem('yeshesi.film.22','seen')
   localStorage.setItem('yeshesi.settings',JSON.stringify({
    car:[10,9,6,8,12,15,16,18][i],bodyColor:[0x161b23,0x9a0b13,0xfbfbfb,0x1a428c,0x7f848b,0x838690,0xe0a230,0xfafafa][i],
    quality:1,volume:0,density:1,camera:0,start:0
   }))
   if(i===4||i===5){
    // No usable direct path for these guests.
    const Native=window.RTCPeerConnection
    window.RTCPeerConnection=class extends Native{constructor(cfg){super({...cfg,iceTransportPolicy:'relay'})}}
   }
  },{i,name:names[i]})
  await p.goto((older&&i===3?older:url).href,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.bench)
  await p.evaluate(i=>{
   bench.live.sync=()=>{} // The transport test does not submit scores.
   const r=bench.duo,receive=r.receive.bind(r)
   r.receive=(m,link)=>{
    if(!m.p&&!m.ping&&!m.pong)return receive(m,link)
    if(m.p&&!(m.n%16))return
    setTimeout(()=>{if(r.links.has(link.c))receive(m,link)},20+Math.random()*53)
   }
   if(i===0||i===4)bench.cfg.graphics=[[i?16:9,100,0,0,0,100,-1,0],[0,100,0,0,0,100,-1,0]]
   if(i===5)bench.cfg.graphics=[[21,94,10,-3,7,84,0x91c9ff,1,1],[20,62,1,3,0,92,-1,0]]
   if(i===6)bench.cfg.graphics=[[26,120,0,1,-8,76,-1,0,2],[0,100,0,0,0,100,-1,0]]
   if(i===1){
    Object.assign(bench.cfg,{rimColor:0xff6529,caliper:0xfee431,wing:2,fiber:1,tint:0,logo:0x333333,insignia:2,
     graphics:[[4,106,-67,-5,0,100,-1,0],[1,115,0,0,32,84,0x95c8f3,0]]})
    bench.road.rebuild()
   }
  },i)
  await p.click('#online')
  return p
 }
 async function sample(){
  const all=await every(()=>({
   slot:bench.duo.slot,s:bench.d.s,x:bench.d.x,v:bench.d.v,t:performance.timeOrigin+performance.now(),
   peers:bench.d.remotes.map(o=>[o.slot,o.s,o.x])
  }))
  const offsets=all.flatMap(o=>o.peers.map(([slot,s,x])=>{
   const from=all.find(v=>v.slot===slot)
   return [Math.abs(from.s-s+(o.t-from.t)*from.v/1000),Math.abs(from.x-x)]
  }))
  assert.equal(offsets.length,42)
  const measure=i=>[offsets.reduce((s,p)=>s+p[i],0)/offsets.length,Math.max(...offsets.map(p=>p[i]))].map(n=>+n.toFixed(3))
  const longitudinal=measure(0),lateral=measure(1)
  console.log('Network position sample in metres, mean and max',{longitudinal,lateral})
  // These snapshots include prediction, browser scheduling and the
  // interpolation delay. Catch stale drivers and visible discontinuities.
  assert(longitudinal[0]<3&&longitudinal[1]<11&&lateral[0]<.9,'position sync')
 }
 const join=async(p,code)=>{await p.fill('#code',code);await p.click('#join')}
 try{
  for(const batch of [[0,1,2],[3,4,5],[6]])pages.push(...await Promise.all(batch.map(make)))
  const host=pages[0],guest=pages[6]
  await host.click('#create')
  await host.waitForFunction(()=>document.querySelector('#status').textContent.includes('Waiting'))
  const code=await host.inputValue('#code')
  assert.match(code,/^\d{5}$/)
  for(const p of pages.slice(1)){await join(p,code);await host.waitForTimeout(100)}
  await until(()=>bench.duo.active&&bench.duo.count===7&&bench.d.remotes.length===6&&bench.d.remotes.every(o=>!o.stale&&!o.pending))
  const cards=await every(()=>bench.d.remotes.map(o=>[o.name,o.picture]))
  for(const rows of cards)for(const [name,picture] of rows)assert.equal(picture,4+names.indexOf(name))
  const links=await every(()=>bench.duo.channel?.relay?'relay':'direct')
  console.log('Guest connections',links.slice(1))
  for(const i of [4,5])assert.equal(links[i],'relay')
  await host.waitForFunction(()=>bench.road.guests.size===6&&bench.road.vinyl.loaded.get(4)?.ready&&bench.road.vinyl.loaded.get(1)?.ready)
  const builds=await every(()=>{
   const o=bench.d.remotes.find(o=>o.name==='Eclipse')
   return o&&[o.wing,o.rimColor,o.graphics[0][0],o.logo,o.insignia,o.tint,o.caliper]
  })
  for(const i of [0,2,3,4,5,6])assert.deepEqual(builds[i],[2,0xff6529,4,0x333333,2,0,0xfee431])
  const prints=await every(()=>Object.fromEntries(bench.d.remotes.map(o=>[o.name,o.graphics[0][0]])))
  for(const [i,ids] of prints.entries()){
   if(i!==0)assert.equal(ids.Orbit,beforeRewards&&i===3?0:9)
   if(i!==4)assert.equal(ids.Aster,beforeRewards&&i===3?0:16)
   if(i!==6)assert.equal(ids.Vector,older&&i===3?0:26)
   if(i!==5)assert.equal(ids.Rook,older&&i===3?0:21)
  }
  const wraps=await every(()=>bench.d.remotes.find(o=>o.name==='Rook')?.graphics)
  for(const [i,wrap] of wraps.entries()){
   if(i===5||older&&i===3)continue
   assert.deepEqual(wrap,[[21,94,10,-3,7,84,0x91c9ff,1,1],[20,62,1,3,0,92,-1,0]])
  }
  console.log('Earned art, tinted full wrap and hood layer by relay, legacy guest',!!older)
  for(const p of pages)await p.keyboard.down('w')
  await host.waitForTimeout(1810)
  await sample()
  const tags=await every(()=>document.querySelectorAll('#driverNames span:not([hidden])').length)
  assert(tags.some(n=>n>=2),'visible usernames')
  const portraits=await every(()=>[...document.querySelectorAll('#driverNames span')].map(s=>[s.textContent,Number(s.querySelector('.driverPic').dataset.portrait)]))
  for(const rows of portraits)for(const [name,picture] of rows)assert.equal(picture,4+names.indexOf(name))
  await photo(host,'host');await photo(pages[1],'guest')
  for(const p of pages)await p.keyboard.up('w')
  const extra=await make(7)
  await join(extra,code)
  await extra.waitForFunction(()=>document.querySelector('#status')?.textContent.includes('full'))
  await extra.close()
  await guest.keyboard.press('Escape');await guest.click('#home')
  await host.waitForFunction(()=>bench.duo.count===6&&bench.phase()==='run')
  await guest.keyboard.press('g')
  await guest.click('[data-picture="13"]');await guest.click('#savePicture')
  await guest.click('#online');assert.equal(await guest.inputValue('#code'),code)
  await guest.click('#join')
  await until(()=>bench.duo.active&&bench.duo.count===7)
  await until(()=>bench.live.name==='Vector'?bench.live.picture===13:
   bench.d.remotes.some(o=>o.name==='Vector'&&o.picture===13)&&
   document.querySelector('#driverNames [data-portrait="13"]')?.parentElement.textContent==='Vector')
  await host.waitForTimeout(800)
  await host.keyboard.press('Escape')
  await until(()=>bench.phase()==='pause')
  await photo(host,'roster');await host.click('#resume')
  await until(()=>bench.phase()==='run')
  await host.keyboard.press('r')
  await until(()=>bench.duo.epoch===2&&bench.d.remotes.every(o=>!o.pending)&&bench.duo.rx>1)
  await host.waitForTimeout(1800)
  const starts=await every(()=>bench.d.s)
  assert(Math.max(...starts)-Math.min(...starts)<21,JSON.stringify(starts))
  await sample()
  assert.deepEqual(errors,[])
  console.log('PASS 7 drivers, position sync, builds, names, profile pictures, capacity, rejoin, pause, resume and restart')
 }catch(e){
  console.log(await every(()=>[bench.phase(),bench.duo.count,bench.duo.slot,bench.duo.rx,document.querySelector('#status')?.textContent]).catch(()=>[]))
  console.error(errors)
  throw e
 }finally{
  await every(()=>bench.duo.close()).catch(()=>{})
  await browser.close()
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
