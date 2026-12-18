// Chrome and Playwright. Uses the isolated ?bench room service. Records CPU and GPU work on both sides of a real collision.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8241/',prefix=process.env.OUT||'crash'
;(async()=>{
 const args=['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--no-first-run']
 if(!process.env.DESKTOP)args.push('--use-gl=angle','--use-angle=d3d11','--use-adapter-luid=0,94019')
 const b=await chromium.launch({channel:'chrome',args})
 const errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{
  const p=await b.newPage({viewport:{width:1366,height:768}})
  p.setDefaultTimeout(48000)
  p.on('pageerror',e=>{if(errors.length<2)console.log('ERROR',e.stack.slice(0,360));errors.push(e.message)})
  p.on('console',msg=>{if(/Shader Error|GL_INVALID/.test(msg.text()))errors.push(msg.text().slice(0,150))})
  await p.addInitScript(({i,q,view,hz,relay})=>{
   if(i&&hz){
    const raf=requestAnimationFrame.bind(window)
    let due=0
    window.requestAnimationFrame=fn=>fn.name!=='loop'?raf(fn):raf(function next(t){
     if(t<due){raf(next);return}
     due=Math.max(due+1000/hz,t+460/hz)
     fn(t)
    })
   }
   if(i&&relay){
    const Direct=window.RTCPeerConnection
    window.RTCPeerConnection=class extends Direct{constructor(cfg){super({...cfg,iceTransportPolicy:'relay'})}}
   }
   localStorage.setItem('yeshesi.name',['Alpine','Ridge'][i]);localStorage.setItem('yeshesi.film.22','seen')
   localStorage.setItem('yeshesi.settings',JSON.stringify({quality:q,camera:view,density:3,volume:3,wet:1,car:i?9:10,bodyColor:i?0x9f071e:0x999fac}))
  },{i,q:i&&process.env.HZ?1:+(process.env.Q||1),view:+(process.env.CAM||0),hz:Number(process.env.HZ)||0,relay:!!process.env.RELAY})
  await p.goto(url+'?bench&crash='+Date.now(),{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.bench)
  await p.evaluate(()=>{bench.live.sync=()=>{}})
  await p.click('#online')
  return p
 }))
 const [host,guest]=pages
 const both=fn=>Promise.all(pages.map((p,i)=>p.evaluate(fn,i)))
 await host.click('#create')
 await host.waitForFunction(()=>document.querySelector('#status').textContent.includes('Waiting'))
 await guest.fill('#code',await host.inputValue('#code'))
 await guest.click('#join')
 await Promise.all(pages.map(p=>p.waitForFunction(()=>bench.duo.active&&bench.duo.rx>3)))
 await host.waitForTimeout(650)
 if(process.env.HZ)await guest.evaluate(()=>{bench.road.economy=true;bench.road.scale=.6875})
 const setup=await both(async i=>{
  const {road:r,d,duo,cfg}=bench
  window.tape=[];window.trial=0
  const bank=await bench.audio.contactReady
  const gl=r.r.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const raw=r.render.bind(r),fx=r.impact.draw.bind(r.impact),update=duo.tick.bind(duo)
  const event=bench.audio.event.bind(bench.audio),shader=gl.compileShader.bind(gl)
  const now=()=>performance.now()
  let effects=0,physics=0,sound=0,shaders=0,first=-1,frame=0
  gl.compileShader=s=>{shaders++;shader(s)}
  bench.audio.event=(...args)=>{const s=now();event(...args);sound+=now()-s}
  duo.tick=(...args)=>{const s=now();update(...args);physics=now()-s}
  r.impact.draw=(...arg)=>{const s=now();fx(...arg);effects=now()-s}
  const results=[]
  r.render=(...a)=>{
   const at=now()
   const item={trial,t:at,gpu:-1,dt:frame?at-frame:0,hits:d.hits,age:+(d.age-d.crashAt).toFixed(3),s:d.s,z:d.s-d.remote.s,x:d.remote.x-d.x,guard:d.remote.guard?.amount??0,by:d.hitPeer,half:d.half+d.remote.half}
   if(ext){
    while(results.length&&gl.getQueryParameter(results[0].q,gl.QUERY_RESULT_AVAILABLE)){
     const {q,v}=results.shift()
     if(!gl.getParameter(ext.GPU_DISJOINT_EXT))v.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6
     gl.deleteQuery(q)
    }
    const q=gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT,q);results.push({q,v:item})
   }
   frame=at;raw(...a)
   if(ext)gl.endQuery(ext.TIME_ELAPSED_EXT)
   Object.assign(item,{cpu:now()-at,shaders,effects,sound,physics,tri:r.r.info.render.triangles,calls:r.r.info.render.calls,
     p:r.impact.events.length?r.impact.smoke.geometry.drawRange.count:0,e:r.impact.events.length,programs:r.r.info.programs.length,width:r.lens.target.width,damage:d.damage})
   tape.push(item)
   shaders=sound=0
  }
  const gpu=gl.getExtension('WEBGL_debug_renderer_info')
  return [gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),cfg.camera,cfg.quality,!!ext,bank,!!duo.channel.relay]
 })
 console.log('profile',setup)
 for(const [n,offset,lead] of [[1,.46,0],[2,-.73,1],[3,1.29,0]]){
  await Promise.all(pages.map((p,i)=>p.evaluate(({n,i,offset,lead})=>{
   const d=bench.d
   window.trial=n
   const fast=i===lead
   Object.assign(d,{s:165+(fast?0:48),x:fast?-.68:-.68+offset,v:fast?64:26,gear:fast?4:2,impact:0,spin:0,yaw:0,roll:0,pitch:0,bounce:0,bounceRate:0,kick:0,kickRate:0,lat:0,spinRate:0,sliding:0,wallTime:0,pulse:0,damage:0,hits:0,shake:0,crashAt:-10})
   d.releaseMount?.();d.traffic=[]
  },{n,i,offset,lead})))
  await host.waitForTimeout(3230)
 }
 const logs=await both(()=>tape)
 if(process.env.OUT)fs.writeFileSync(prefix+'.json',JSON.stringify(logs))
 const tape=logs
 function q(a,f=.95){return +a.sort((a,b)=>a-b)[Math.floor(a.length*f)]?.toFixed(2)}
 for(const [i,rec] of tape.entries())for(let n=1;n<=3;n++){
  const l=rec.filter(v=>v.trial===n&&v.dt>0),contact=l.findIndex(v=>v.hits)
  assert(contact>=0,'Missing impact on player '+i+' trial '+n)
  const before=l.slice(Math.floor(contact*.3),contact-1),after=l.slice(contact).filter(v=>v.t-l[contact].t<1150)
  const field=(key,a=after,f=.95)=>q(a.map(v=>v[key]),f)
  const max=k=>field(k,after,.999)
  assert(!after.some(v=>v.e>5||v.p>(setup[i][2]===1?20:62)),'Exceeded the incident drawing budget')
  if(process.env.HZ&&i)assert(after.every(v=>v.width<=940))
  if(process.env.RELAY&&i)assert(setup[i][5])
  assert(after.some(v=>v.damage&&v.p>0))
  assert(!after.some(v=>v.shaders),'New shader compiled during contact')
  console.log(i,n,'p95 dt',field('dt',before),field('dt'),'max',max('dt'),'GPU',field('gpu',before),field('gpu'),max('gpu'),'cpu',max('cpu'),'fx',max('effects'),'net',max('physics'),'sound',max('sound'),'shaders',after.reduce((s,v)=>s+v.shaders,0),'width',max('width'),'smoke',max('p'),'hits',max('hits'),'gap',l[contact].z.toFixed(2),'by',l[contact].by)
 }
 assert(!errors.length,errors.join(' | '))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
