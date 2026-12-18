// Local paired GPU benchmark. Start two static servers on the revisions
// under comparison. Requires Node, Playwright, and a WebGL2-capable Chrome.
// node tools/benchmark.cjs http://127.0.0.1:8240/ http://127.0.0.1:8241/
// The test never contacts match services, submits scores, or signs anyone in.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const targets=process.argv.slice(2)
const repeats=+(process.env.REPEATS||3),windowMs=+(process.env.MEASURE||5900)
const modes=(process.env.QUALITY||'1,0,2').split(',').map(Number)
const cpu=+(process.env.CPU||1)
// A fixed scale tests the minimum Chromebook setting separately from
// adaptation. The view and HUD still target the full window. LIVE_DIALS
// advances the dashboard on the actual display clock as speed changes.
const fixed=Number(process.env.WORLD_SCALE||1)
assert(fixed>=.625&&fixed<=1)
const nativeSize=process.env.AUTO_SCALE!=='1',live=process.env.LIVE_DIALS==='1'
const software=process.env.SOFTWARE==='1'
const size=[1366,Number(process.env.REPLAY_HEIGHT||768)]
assert([610,768].includes(size[1]))
const summary=items=>{
 const values=items.filter(Number.isFinite).sort((a,b)=>a-b)
 return values.length?[values.reduce((a,b)=>a+b)/values.length,...[.5,.95,.99].map(p=>values[Math.floor(p*values.length)])].map(n=>+n.toFixed(4)):null
}
async function collect(page,quality){
 await page.evaluate(mode=>{
  const {road,cfg}=bench
  Object.assign(cfg,{quality:mode,density:1,volume:0,camera:0,light:0,wet:1,start:0})
  road.scale=1;road.economy=false;road.resize()
 },quality)
 await page.click('#drive')
 const data=await page.evaluate(async ({ms,nativeSize,fixed,live})=>{
  const {road:r,d,cfg}=bench,gl=r.r.getContext(),render=r.render.bind(r)
  const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const dbg=gl.getExtension('WEBGL_debug_renderer_info')
  const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'WebGL 2'
  const pending=[],views=[]
  let records=[],capturing=false,start=0,last=0
  const wait=t=>new Promise(done=>setTimeout(done,t))
  function collect(){
   if(!timer||!pending.length)return
   const disjoint=gl.getParameter(timer.GPU_DISJOINT_EXT)
   while(pending.length&&(disjoint||gl.getQueryParameter(pending[0][0],gl.QUERY_RESULT_AVAILABLE))){
    const [q,rec]=pending.shift()
    if(!disjoint)rec[2]=gl.getQueryParameter(q,gl.QUERY_RESULT)*1e-6
    gl.deleteQuery(q)
   }
  }
  // Pin weather, traffic, speed and path. Advance with wall time so the
  // slower device goes through exactly the same positions and lamp phases.
  r.render=(...args)=>{
   // Use identical resolution in both builds, including the earlier
   // implementation which resized the entire drawing buffer. AUTO_SCALE=1
   // is a separate check of the real adaptive behaviour.
   if(nativeSize&&(r.scale!==fixed||!!r.economy!==(fixed<1))){
    r.scale=fixed;r.economy=fixed<1
    if(fixed===1&&r.r.domElement.width!==innerWidth)r.resize()
   }
   collect()
   const t=performance.now()
   const s=94+Math.max(0,Math.min(1,(t-start)/ms))*128
   Object.assign(d,{s,x:-1.99,v:61,steer:0,yaw:0,age:211+(s-94)*.018,shake:0,impact:0,hits:0,spin:0,wallTime:0,lat:0,brake:0})
   if(live){
    const sec=Math.max(0,(t-start)*.001)
    d.v=50+10*Math.sin(.9*sec);d.age=211+sec
    d.load=Math.abs(Math.cos(.9*sec));d.rpm=1800+d.v*58
   }
   d.traffic.forEach((car,i)=>{
    const l=[0,2,1,3,2,0,1,2,3,1][i%10]
    Object.assign(car,{x:(l-1.5)*3.98,l,to:l,s:s+([9,24,31,40,51,63,88,110,156][i]||i*23),v:34,cruise:34,next:9999,
     model:[6,2,11,8,2,10,6,4,14,8][i%10],rot:0,spin:0,brake:0,turn:0})
   })
   if(!capturing||!last){
    last=t
    return render(...args)
   }
   const q=timer&&gl.createQuery()
   if(q)gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
   const before=performance.now()
   render(...args)
   const submit=performance.now()-before
   if(q)gl.endQuery(timer.TIME_ELAPSED_EXT)
   const now=r.r.info.render
   const rec=[t-last,submit,null,now.triangles,now.calls,r.lens.target.width,r.lens.target.height,r.r.domElement.width,r.r.domElement.height]
   if(q)pending.push([q,rec])
   records.push(rec);last=t
  }
  for(const eye of [0,1]){
   cfg.camera=eye;document.body.dataset.camera=String(eye)
   start=performance.now()+1180
   await wait(1180)
   start=performance.now();records=[];capturing=true
   await wait(ms)
   capturing=false;views.push(records)
   await wait(210)
  }
  r.render=render
  for(let k=0;k<8&&pending.length;k++){collect();await wait(50)}
  return {gpu,views,opening:bench.frameTimes().slice(0,24)}
 },{ms:windowMs,nativeSize,fixed,live})
 return {gpu:data.gpu,openingMs:data.opening.map(x=>+x.toFixed(2)),views:data.views.map((rows,view)=>{
  const values=i=>summary(rows.map(r=>r[i]))
  const fps=Number((1000/values(0)[0]).toFixed(1))
  return {view,frames:rows.length,fps,interval:values(0),submit:values(1),gpuMs:values(2),triangles:values(3),draws:values(4),width:values(5),height:values(6),composite:[values(7)[0],values(8)[0]],minWidth:Math.min(...rows.map(row=>row[5]))}
 })}
}
;(async()=>{
 assert(targets.length)
 targets.forEach(url=>assert(['127.0.0.1','localhost'].includes(new URL(url).hostname)))
 const args=['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']
 if(software)args.push('--use-angle=swiftshader')
 else if(/^\d+,\d+$/.test(process.env.ADAPTER||'')){
  // Optionally target an installed D3D adapter for this browser process.
  args.push('--enable-gpu','--use-gl=angle','--use-angle=d3d11','--use-adapter-luid='+process.env.ADAPTER)
 }
 const b=await chromium.launch({channel:'chrome',args})
 const report={chrome:b.version(),size,cpu,repeats,windowMs,nativeSize,fixed,live,results:[]}
 try{
  for(let k=0;k<repeats;k++){
   const order=k%2?targets.slice().reverse():targets
   for(const url of order){
    for(const quality of k%2?modes.slice().reverse():modes){
     const p=await b.newPage({viewport:{width:size[0],height:size[1]}})
     const errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     p.on('console',m=>{if(/Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text().slice(0,300))})
     await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
     await p.goto(url+'?bench',{waitUntil:'domcontentloaded'})
     p.setDefaultTimeout(90000)
     await p.waitForFunction(()=>!!window.bench||document.getElementById('loadStatus')?.classList.contains('failed'))
     if(!await p.evaluate(()=>!!window.bench))throw Error('Game did not load on '+url+' '+(await p.innerText('#loadStatus'))+' '+JSON.stringify(errors))
     await p.fill('#username','FrameTest');await p.click('#enterGarage')
     if(await p.isVisible('#skipFilm'))await p.click('#skipFilm')
     if(cpu!==1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:cpu})
     const sample=await collect(p,quality)
     await p.close()
     assert.deepEqual(errors,[])
     if(nativeSize)for(const v of sample.views)assert(v.minWidth===Math.round(size[0]*fixed)&&v.width[0]===v.minWidth,'scene resolution')
     report.results.push({pass:k,url,quality,...sample})
     if(process.env.REPORT)fs.writeFileSync(process.env.REPORT,JSON.stringify(report,null,1))
     console.log(k,url,quality,sample.views.map(t=>[t.fps,t.gpuMs?.[0],t.gpuMs?.[2],Math.round(t.triangles[0]),t.width[0]]))
    }
   }
  }
 }finally{await b.close()}
 if(!process.env.REPORT)console.log(JSON.stringify(report,null,1))
})().catch(e=>{console.error(e);process.exitCode=1})
