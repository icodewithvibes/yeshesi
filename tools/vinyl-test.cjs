// Browser regression for the two vinyl layers. Test profiles stay isolated,
// with no network other than loading the game. PREVIEW captures actual frames.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const arg=process.argv[2]||'http://127.0.0.1:8241/'
const url=/^https?:/.test(arg)?new URL(arg):pathToFileURL(path.resolve(arg))
const output=process.env.PREVIEW
const offline=url.protocol==='file:'
url.search='?bench&wrap='+Date.now()
if(output)fs.mkdirSync(output,{recursive:true})
async function main(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'})
  const errors=[],ev=fn=>page.evaluate(fn),click=selector=>page.click(selector)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/Shader Error|GL_INVALID|CONTEXT_LOST|WebGL.*error/i.test(m.text()))errors.push(m.text().slice(0,200))})
  page.setDefaultTimeout(17500)
  await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(/^https?:/.test(u.protocol)&&(offline||u.origin!==url.origin))return route.abort()
   return route.continue()
  })
  if(offline)await page.context().setOffline(true)
  await page.addInitScript(()=>{
   if(localStorage.getItem('yeshesi.name'))return
   for(const [k,v] of Object.entries({name:'PaintTest','film.v1':'seen','notes.21':'seen','notes.22':'seen',
    settings:JSON.stringify({car:10,bodyColor:0xe1e9f6,paint:-1,quality:1,volume:0,insignia:0})}))localStorage.setItem('yeshesi.'+k,v)
  })
  const boot=async()=>{
   await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:80000})
   await page.waitForFunction(()=>window.bench&&bench.road.shells[bench.cfg.car],null,{timeout:70000})
   await ev(()=>{bench.live.sync=()=>{}})
  }
  const shot=async name=>{
   if(!output)return
   await page.waitForTimeout(320)
   await page.screenshot({path:path.join(output,name+'.jpg'),quality:93})
  }
  const print=async n=>{
   await click('[data-print="'+n+'"]')
   await page.waitForFunction(n=>bench.road.vinyl.loaded.get(n)?.ready,n)
  }
  const body=()=>ev(()=>bench.cfg.graphics[0])
  const layout=async(label,mustFit=true)=>{
   const s=await ev(()=>{
    const box=document.querySelector('#custom .parts')
    const rect=e=>document.querySelector(e).getBoundingClientRect()
    const panel=rect('#garage'),done=rect('#trimDone'),tabs=rect('.partTabs')
    return {size:[innerWidth,innerHeight],overflow:[box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight],
     actions:done.bottom<=panel.bottom+1&&tabs.top>=panel.top-1&&done.bottom<=innerHeight&&panel.right<=innerWidth+1}
   })
   assert(s.actions&&s.overflow[0]===0&&(!mustFit||s.overflow[1]<=2),label+' '+JSON.stringify(s))
  }
  const select=key=>click('[data-editor="'+key+'"]')
  const open=async()=>{await click('#styleTab');await click('[data-page="1"]')}
  await boot();await open()
  assert.equal(await page.locator('[data-shelf="earned"]').count(),0)
  await click('[data-coverage="1"]');await print(17)
  assert.deepEqual(await body(),[17,100,0,0,0,100,-1,0,1])
  await layout('Leopard');await shot('Leopard')
  await select('tint')
  for(const [width,height] of [[1024,600],[1280,720],[1536,864],[1366,768]]){
   await page.setViewportSize({width,height})
   await layout('Color editor')
   if(width===1024)await shot('Small-tint')
  }
  await page.locator('#hue').press('ArrowRight')
  assert((await body())[6]>0)
  const field=await page.locator('#shadeField').boundingBox()
  await page.mouse.move(field.x+.81*field.width,field.y+.13*field.height)
  await page.mouse.down()
  await page.mouse.move(field.x+.57*field.width,field.y+.21*field.height,{steps:6})
  await page.mouse.up()
  assert(Math.abs(+(await page.inputValue('#sat'))-57)<=1)
  assert(Math.abs(+(await page.inputValue('#val'))-79)<=1)
  await click('[data-inkcolor="16777215"]')
  assert.equal((await body())[6],0xffffff)
  const hex=page.locator('#printInk')
  await hex.fill('#8ae');await hex.press('Enter')
  assert.equal((await body())[6],0x88aaee)
  await hex.fill('ggg');await hex.press('Enter')
  assert.equal(await hex.getAttribute('aria-invalid'),'true')
  assert.equal((await body())[6],0x88aaee)
  await hex.fill('17458A');await hex.press('Enter')
  assert.equal((await body())[6],0x17458a)
  await page.locator('[data-printvalue="5"]').press('ArrowLeft')
  await shot('Tint')
  await select('fit');await layout('Fit')
  await page.locator('[data-printvalue="4"]').press('ArrowRight')
  await page.locator('[data-printvalue="1"]').press('ArrowLeft')
  await click('#reversePrint')
  assert.deepEqual(await body(),[17,99,0,0,1,99,0x17458a,1,1])
  await click('#resetPrint')
  assert.deepEqual(await body(),[17,100,0,0,0,99,0x17458a,0,1])
  for(let i=0;i<5;i++){await click('[data-wrapview="'+i+'"]');await shot('View-'+i)}
  await select('tint');await click('#untint')
  assert.equal((await body())[6],-1)
  await select('prints')
  for(const [key,ids] of [['animals',[21,18,22]],['water',[23,24,20]],['foil',[25,26,19]],['standard',[2]]]){
   await click('[data-shelf="'+key+'"]')
   for(const id of ids){
    await print(id)
    assert.equal((await body())[8],1)
    assert.equal((await body())[0],id)
    await shot('Design-'+id)
   }
  }
  await page.waitForFunction(()=>bench.road.vinyl.loaded.size<=6)
  await click('[data-coverage="0"]')
  assert.equal((await body()).length,8)
  await click('[data-shelf="animals"]');await print(21)
  await click('[data-coverage="2"]')
  assert.equal((await body())[8],2)
  await shot('Rear-fade')
  await click('[data-coverage="1"]');await select('tint')
  await click('[data-inkcolor="658449"]')
  const wrap=await body()
  await click('[data-side="1"]');await click('[data-shelf="water"]');await print(20)
  await select('tint');await click('[data-inkcolor="16777215"]')
  await select('fit');await click('[data-wrapview="0"]')
  assert.deepEqual(await body(),wrap)
  await shot('Hood-layer')
  await click('[data-side="2"]');await page.waitForSelector('#trimdesign')
  await click('[data-side="0"]')
  await click('#trimDone')
  const saved=await ev(()=>JSON.parse(localStorage.getItem('yeshesi.builds'))[10].graphics)
  assert.deepEqual(saved,[wrap,[20,100,0,0,0,100,0xffffff,0]])
  await page.reload({waitUntil:'domcontentloaded',timeout:75000})
  await page.waitForFunction(()=>window.bench&&bench.road.vinyl.loaded.get(21)?.ready&&bench.road.vinyl.loaded.get(20)?.ready,null,{timeout:75000})
  assert.deepEqual(await ev(()=>bench.cfg.graphics),saved)
  await open();await click('#removePrint')
  assert.equal((await body())[0],0)
  assert.equal(await ev(()=>bench.cfg.graphics[1][0]),20)
  await click('#undoCustom');assert.deepEqual(await ev(()=>bench.cfg.graphics),saved)
  await click('#trimDone');await click('#drive');await page.keyboard.down('w')
  await page.waitForFunction(()=>bench.phase()==='run'&&bench.d.v>5)
  await shot('Highway')
  await page.keyboard.up('w')
  assert.deepEqual(errors,[])
  console.log('PASS',offline?'offline':url.origin,'10 new vinyls, classic decal, 4 screen sizes, full wrap, rear fade, 5 views, touch field, hex, white ink, hood, undo, reload and highway')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
