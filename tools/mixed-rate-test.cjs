// Two real browsers. Keep one display near 23 Hz and leave the other
// uncapped. Observe relative motion as sent to the GPU on a controlled
// drive at equal speed, then equal acceleration/braking through lane changes.
const {chromium}=require('playwright')
const fs=require('fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8241/',prefix=process.env.OUT||'pair'
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const errors=[],results=[]
 try{
 const [host,guest]=await Promise.all([0,1].map(async i=>{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  p.setDefaultTimeout(40000)
  p.on('pageerror',e=>{if(errors.length<3)console.log('ERROR',e.stack);errors.push(e.message)})
  await p.addInitScript(({i,relay})=>{
   localStorage.setItem('yeshesi.name',['Alpine','Ridge'][i])
   localStorage.setItem('yeshesi.film.v1','seen')
   localStorage.setItem('yeshesi.settings',JSON.stringify({quality:i?1:2,camera:0,density:3,volume:0,wet:1,car:i?9:10,bodyColor:i?0x9f071e:0x999fac}))
   if(i){
    const raf=requestAnimationFrame.bind(window)
    let goal=0
    window.requestAnimationFrame=fn=>{
     if(fn.name!=='loop')return raf(fn)
     return raf(function tick(t){if(t<goal){raf(tick);return}goal=Math.max(goal+1000/23,t+25);fn(t)})
    }
    if(relay){
     const Direct=window.RTCPeerConnection
     window.RTCPeerConnection=class extends Direct{constructor(cfg){super({...cfg,iceTransportPolicy:'relay'})}}
    }
   }
  },{i,relay:!!process.env.RELAY})
  await p.goto(url+'?bench&pair='+Date.now(),{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.bench)
  await p.evaluate(i=>{
   bench.live.sync=()=>{}
   const duo=bench.duo,receive=duo.receive.bind(duo)
   duo.receive=(m,link)=>{
    if(!m.p&&!m.ping&&!m.pong)return receive(m,link)
    if(m.p&&!(m.n%18))return
    const n=m.n||0
    setTimeout(()=>{if(duo.links.has(link.c))receive(m,link)},Math.max(18+Math.sin(n*.8)**2*38,window.holdAt&&performance.now()>=holdAt?holdAt+1080-performance.now()+(performance.now()-holdAt)*.08:0))
   }
  },i)
  await p.click('#online')
  return p
 }))
 const both=fn=>Promise.all([host,guest].map((p,i)=>p.evaluate(fn,i)))
 await host.click('#create')
 await host.waitForFunction(()=>document.querySelector('#status').textContent.includes('Waiting'))
 await guest.fill('#code',await host.inputValue('#code'))
 await guest.click('#join')
 await Promise.all([host,guest].map(p=>p.waitForFunction(()=>bench.duo.active&&bench.duo.rx>3)))
 await host.waitForTimeout(1450)
 console.log('linked',await both(()=>[bench.duo.count,bench.duo.ping,!!bench.duo.channel.relay,bench.cfg.quality]))
 await both(i=>{
  const {d,road:r,duo}=bench
  d.traffic=[]
  let u=0
  window.runs=[];window.holdAt=performance.now()+12100
  d.step=dt=>{
   d.age+=dt;u+=dt
   const phase=Math.max(0,u-11.3)
   d.s=84+68*u+7*(1-Math.cos(1.15*phase))/1.15+((u<6.5)===(i===0)?14:0)
   d.x=i?-.59:.59
   d.x+=phase?1.8*(1-Math.cos(1.9*phase)):0
   d.lat=3.42*Math.sin(1.9*phase);d.yaw=d.lat*.011
   d.v=68+7*Math.sin(1.15*phase);d.brake=phase&&Math.cos(1.15*phase)<-.25?.8:0
  }
  const draw=r.drawCar.bind(r)
  r.drawCar=(...args)=>{
   if(args[11])runs.push([u,-args[2],args[1],performance.now(),d.s,duo.rx])
   return draw(...args)
  }
 })
 await host.waitForTimeout(4090)
 if(process.env.OUT)await guest.screenshot({path:prefix+'-slow.jpg',quality:94})
 await host.waitForTimeout(4990)
 if(process.env.OUT)await host.screenshot({path:prefix+'-high.jpg',quality:94})
 await host.waitForTimeout(8400)
 const logs=await both(()=>runs)
 if(process.env.OUT)fs.writeFileSync(prefix+'-pair.json',JSON.stringify(logs))
 const quant=(a,k=.95)=>+a.sort((m,n)=>m-n)[Math.floor(a.length*k)].toFixed(4)
 for(const [idx,lo,hi] of [[1,2,6],[0,8,11],[0,12,16]]){
  const l=logs[idx].filter(a=>a[0]>lo&&a[0]<hi)
  assert(l.length>30,'too few remote frames '+l.length)
  const gaps=l.map(p=>p[1]),steps=gaps.slice(1).map((g,i)=>Math.abs(g-gaps[i]))
  const stat={client:idx===1?'low':'high',mode:lo===12?'brake / turn':'cruise',fps:Math.round((l.length-1)*1000/(l.at(-1)[3]-l[0][3])),frames:l.length,packets:new Set(l.map(p=>p[5])).size,step95:quant(steps),step99:quant(steps,.99),peak:quant(steps,.999),gap:quant(gaps,.5)}
  console.log(JSON.stringify(stat));results.push(stat)
 }
 assert(!errors.length)
 assert(results[2].peak<4,'A delayed packet pulled a friend back into the player')
 assert(results.every(s=>s.step95<(s.mode==='cruise'?.12:.24)))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
