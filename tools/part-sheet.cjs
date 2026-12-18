// Bake the workshop models with the actual garage light probe. A single
// image serves the entire rewards panel, including all three EV stages.
// Start the game on localhost then run node tools/part-sheet.cjs [URL].
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
;(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:8241/')
 if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Run from a local checkout.')
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort())
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',m=>{if(/Shader Error|GL_INVALID/.test(m.text()))console.error(m.text())})
  await page.goto(url.href+'?bench')
  await page.waitForFunction(()=>window.bench)
  await page.fill('#username','ShopPreview')
  await page.click('#enterGarage')
  if(await page.isVisible('#skipFilm'))await page.click('#skipFilm')
  await page.waitForFunction(()=>bench.road.U.probeReady.value>.5)
  const data=await page.evaluate(async()=>{
   const [T,{mount},{component},{partsCatalog}]=await Promise.all(['three','installation','components','upgrades'].map(m=>import('./drive/'+m+'.js')))
   const {r,installation}=bench.road,material=installation.mat
   const oldTarget=r.getRenderTarget(),oldColor=r.getClearColor(new T.Color()),oldAlpha=r.getClearAlpha()
   const width=216,height=162,w=width*3,h=height*3,aspect=w/h
   const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
   const layer=canvas(w,h),sheet=canvas(6*width,9*height)
   const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.01,20)
   const target=new T.WebGLRenderTarget(w,h)
   const pixels=new Uint8Array(w*h*4),frame=layer.createImageData(w,h)
   r.setRenderTarget(target)
   r.setClearColor(0,0);r.autoClear=true
   material.uniforms.torque.value=.78;material.uniforms.action.value.set(0,1,0)
   const direction={power:[.87,1.16,-1.23],boost:[.54,1.24,.49],gear:[.88,1.24,.61],cool:[.64,.94,-1.12],susp:[1,.36,-.58],aero:[.97,.55,1.23],brake:[1,.33,-.48]}
   const all=[...partsCatalog,...partsCatalog.filter(p=>p.electric)]
   if(all.length!==18)throw Error('Atlas dimensions changed')
   for(const [index,p] of all.entries())for(let stage=1;stage<=3;stage++){
    const id=index>=partsCatalog.length?14:9
    const m=mount(id,p.key),item=component(id,p.key,stage,m.ev,0xd5342c,m.radius,m.tire).mesh(material,1)
    scene.add(item)
    const axis=(direction[p.key]?new T.Vector3(...direction[p.key]):m.from).normalize()
    eye.position.copy(axis).multiplyScalar(6)
    eye.lookAt(0,0,0);eye.updateMatrixWorld()
    const position=item.geometry.getAttribute('position'),box=new T.Box3(),v=new T.Vector3()
    for(let i=0;i<position.count;i++)box.expandByPoint(v.fromBufferAttribute(position,i).applyMatrix4(eye.matrixWorldInverse))
    const center=box.getCenter(v)
    const size=Math.max(box.max.x-center.x,(box.max.y-center.y)*aspect)*1.08
    eye.left=center.x-size;eye.right=center.x+size
    eye.bottom=center.y-size/aspect;eye.top=center.y+size/aspect;eye.updateProjectionMatrix()
    r.clear();r.render(scene,eye)
    r.readRenderTargetPixels(target,0,0,w,h,pixels)
    for(let y=0;y<h;y++)frame.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-y-1)*w*4)
    if(frame.data[3])throw Error('Missing transparency')
    layer.putImageData(frame,0,0)
    const n=index*3+stage-1
    sheet.imageSmoothingQuality='high'
    sheet.drawImage(layer.canvas,(n%6)*width,Math.floor(n/6)*height,width,height)
    scene.remove(item);item.geometry.dispose()
   }
   r.setRenderTarget(oldTarget);r.setClearColor(oldColor,oldAlpha);target.dispose()
   return sheet.canvas.toDataURL('image/webp',.92)
  })
  if(!data.startsWith('data:image/webp;base64,'))throw Error('No WebP codec')
  const out=Buffer.from(data.split(',')[1],'base64')
  fs.writeFileSync(path.join(__dirname,'../drive/parts.webp'),out)
  console.log('54 transparent part renders',out.length,'bytes')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
