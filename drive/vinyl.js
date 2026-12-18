import * as T from './three.js'
import {fitted} from './fitment.js'

import {prints,exclusive} from './prizes.js'
import {colorField,mixColor} from './workshop.js'
export {prints}
// Physical repeat in metres. A wrap keeps the same detail size across car
// models, and the doors and hood share a single sheet when coverage is full.
const tile={17:1.28,18:1.84,21:1.64,22:1.26,23:1.42,25:1.64,26:1.17}
const mono=id=>id===17||id===18||id===21
const wide=id=>id===19||id===20||id===24
const aspect=n=>tile[n]?1:wide(n)?-3:-3.41
const url=i=>window.media?.['drive/print'+i+'.webp']||'drive/print'+i+'.webp'
const blank=()=>[0,100,0,0,0,100,-1,0]
const range=(x,from,to)=>Number.isInteger(x)&&x>=from&&x<=to
// The optional ninth entry on the first layer is 1 for full or 2 for a
// rear fade. Old side and hood decals retain their exact 8-entry saves.
const valid=(p,body)=>Array.isArray(p)&&(p.length===8||body&&p.length===9&&p[0]!==0&&range(p[8],1,2))&&range(p[0],0,prints.length)&&range(p[1],30,185)&&
 range(p[2],-120,120)&&range(p[3],-55,55)&&range(p[4],-180,180)&&range(p[5],10,100)&&
 range(p[6],-1,0xffffff)&&range(p[7],0,1)
export const validWrap=a=>Array.isArray(a)&&a.length===2&&valid(a[0],true)&&valid(a[1],false)
export const readWrap=a=>validWrap(a)?a:[blank(),blank()]

// Per-car draw calls never need the sign or building normal textures.
// Borrow those units for the two vinyl layers, then restore the street.
// This stays within WebGL 2's 16 fragment samplers on integrated graphics.
export class VinylShelf{
 constructor(U){
  this.normals=U.grainWall.value;this.ads=U.tree.value
  this.loader=new T.TextureLoader()
  this.loaded=new Map()
  for(const k of ['sideArt','sideTone','hoodArt','hoodTone','printFit','printSheet'])U[k]={value:new T.Vector4()}
  U.printAngle={value:new T.Vector2()}
 }
 texture(id){
  if(!id)return
  let result=this.loaded.get(id)
  if(!result){
   const img=this.loader.load(url(id),()=>{
    img.anisotropy=4
    img.wrapS=img.wrapT=tile[id]?T.MirroredRepeatWrapping:T.RepeatWrapping
    img.premultiplyAlpha=true
    img.needsUpdate=true
    result.ready=true
   },undefined,()=>{result.failed=true})
   result={img,ready:false};this.loaded.set(id,result)
  }
  return result.ready?result.img:null
 }
 trim(cfg,crew){
  // Keep a few recent picks warm, plus every fitted layer in the room.
  // Browsing the collection should not pin every mip chain on the GPU.
  const limit=Math.max(6,2+crew.length*2)
  if(this.loaded.size<=limit)return
  const active=new Set(cfg.graphics.map(p=>p[0]))
  for(const car of crew)if(car.graphics)for(const p of car.graphics)active.add(p[0])
  for(const [id,result] of this.loaded){
   if(active.has(id))continue
   result.img.dispose()
   this.loaded.delete(id)
   if(this.loaded.size<=limit)break
  }
 }
 bind(U,cfg,id,dims){
  const layers=cfg.graphics,side=layers?.[0],hood=layers?.[1]
  const s=side?.[0]?this.texture(side[0]):null,h=hood?.[0]?this.texture(hood[0]):null
  U.sideArt.value.w=0;U.hoodArt.value.w=0
  if(!s&&!h)return
  const fit=fitted[id],truck=id===15
  const axle=fit?.front??(truck?-1.51:-1.35),back=fit?.rear??(truck?1.58:1.35)
  const tall=[3,6,15].includes(id)
  const track=fit?.W??dims[2]
  const belt=tall?(truck?.787:.645):id>=16?.475:[2,9,11,14].includes(id)?.544:.497
  // Start just behind the leading wheel arch. The R35 has a tall door
  // outlet, so its artwork clears the vent by an additional 27 cm.
  const w=(back-axle)*(id===12?.696:tall?.87:id===10?.745:.781)
  const left=axle+(id===12?.766:tall?.416:.428)
  U.printFit.value.set(left+w*.5,belt,track*.629,truck?-2.32:axle-.386)
  const mode=side?.[8]||0
  // Positive aspect repeats, negative aspect fits a single illustration.
  const ratio=aspect(side?.[0])
  U.printSheet.value.set(mode?Math.abs(ratio):ratio,aspect(hood?.[0]),mode,0)
  if(s){
   U.tree.value=s
   U.sideArt.value.set(side[2]*.01,side[3]*.01,(tile[side[0]]||w)*side[1]*.01,side[5]*.01)
   shade(U.sideTone.value,side)
   U.printAngle.value.x=side[4]*Math.PI/180
  }
  if(h){
   U.grainWall.value=h
   U.hoodArt.value.set(hood[2]*.01,hood[3]*.01,(tile[hood[0]]||track*1.26)*hood[1]*.01,hood[5]*.01)
   shade(U.hoodTone.value,hood)
   U.printAngle.value.y=hood[4]*Math.PI/180
  }
 }
 restore(U){
  U.tree.value=this.ads;U.grainWall.value=this.normals
  U.sideArt.value.w=0;U.hoodArt.value.w=0
 }
}
function shade(v,p){
 const rgb=p[6]
 // The sign carries the tint mode. The magnitude encodes mirroring
 // and the number graphic. Values 5–6 signal a pure cutout ink mask.
 v.set((rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,(rgb===-1?-1:1)*(1+p[7]+(p[0]===5?2:mono(p[0])?4:0)))
}
const htmlColor=n=>'#'+n.toString(16).padStart(6,'0')
const colors=[['White',0xffffff],['Steel',0xa6b6ce],['Obsidian',0x0a0c11],['Scarlet',0xf32137],
 ['Coral',0xff754d],['Lemon',0xffdd55],['Sea glass',0x63e9bc],['Ice',0x6acfff],['Cobalt',0x225af1],['Rose',0xff77aa]]
const shelves=[
 ['animals','Animals',[17,21,18,22]],['water','Water',[23,24,20]],['foil','Foil',[25,26,19]],
 ['standard','Classic',[1,2,3,4,5,6,7,8]]
]
const covers=['Sides','Full body','Rear fade']
const viewpoints=['Front','Side','Roof','Rear','Other side']
const chip=(id)=>'<img class="'+(tile[id]?'tile':'')+(mono(id)||id===22?' pearl':'')+'" src="'+url(id)+'" alt="" draggable="false">'
const button=(key,val,label,active)=>'<button data-'+key+'="'+val+'" aria-pressed="'+(active===val)+'">'+label+'</button>'
export function wrapPanel(root,cfg,save,look,more,career){
 const collection=shelves.slice()
 const earned=prints.map((_,i)=>i+1).filter(n=>exclusive(n)&&career?.hasPrint(n))
 if(earned.length)collection.push(['earned','Earned',earned])
 const layers=readWrap(cfg.graphics).slice()
 const find=s=>root.querySelector(s)
 const chooseShelf=id=>collection.find(c=>c[2].includes(id))?.[0]||'animals'
 let index=0,coverage=layers[0][8]||0,shelf=chooseShelf(layers[0][0]),page='prints'
 const light=((cfg.bodyColor>>16)*.22+(cfg.bodyColor>>8&255)*.7+(cfg.bodyColor&255)*.08)
 const automatic=[false,false]
 const store=next=>{
  layers[index]=next;cfg.graphics=layers.slice();save()
 }
 const edit=(key,val)=>{
  if(layers[index][key]===val)return
  const next=layers[index].slice()
  next[key]=val;store(next)
 }
 const frame=view=>look(index,coverage,view)
 function render(focus){
  const [id,,,,,,rgb,flip]=layers[index]||blank()
  const has=id>0,full=!index&&coverage!==0
  const range=(title,n,min,max,message='')=>'<label class="printControl"><span>'+title+'</span><output>'+layers[index][n]+message+'</output><input title="'+title+'" aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" value="'+layers[index][n]+'" data-printvalue="'+n+'" data-unit="'+message+'"></label>'
  const heading='<section class="printHead">'+['Body vinyl','Hood','Stripes & badges'].map((name,i)=>button('side',i,name,index)).join('')+'</section>'
  let ui=heading
  if(index===2)ui+='<section class="stripeDetails"></section>'
  else{
   if(!index)ui+='<section class="printCoverage" aria-label="Body coverage">'+covers.map((name,i)=>button('coverage',i,name,coverage)).join('')+'</section>'
   if(has)ui+='<section class="inkTabs">'+button('editor','prints',chip(id)+'<span>'+prints[id-1]+'</span>',page)+button('editor','tint','<i class="inkDot"></i>Tint',page)+button('editor','fit','Fit',page)+
    '<button id="removePrint" title="Clear this layer" aria-label="Clear this layer"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M5 15 15 5"/></svg></button></section>'
   if(page==='tint'&&has){
    ui+='<section class="swatchTitle printTint"><button id="untint">Original</button>'+
     '<label><span>#</span><input id="printInk" aria-label="Vinyl tint hex code" spellcheck="false" maxlength="7" autocomplete="off"></label></section>'+
     '<section class="factoryColors inkPalette">'+colors.map(([name,c])=>'<button data-inkcolor="'+c+'" title="'+name+'" aria-label="'+name+'" style="--tint:'+htmlColor(c)+'"></button>').join('')+'</section>'+colorField+
     '<section class="printSize opacityOnly">'+range('Opacity',5,10,100,'%')+'</section>'
   }else if(page==='fit'&&has){
    ui+='<section class="printSize printFit">'+range('Scale',1,30,185,'%')+range('Angle',4,-180,180,'°')+
     range(index?'Across':'Along car',2,-120,120,' cm')+range(index?'Along car':full?'Across':'Height',3,-55,55,' cm')+range('Opacity',5,10,100,'%')+
     '<div class="printActions"><button id="reversePrint" aria-pressed="'+!!flip+'" '+(id===5?'disabled':'')+'>Flip</button><button id="resetPrint">Reset fit</button></div></section>'+
     '<section class="printViews" aria-label="Inspect wrap">'+viewpoints.map((name,i)=>'<button data-wrapview="'+i+'">'+name+'</button>').join('')+'</section>'
   }else{
    const items=collection.find(c=>c[0]===shelf)[2]
    ui+='<section class="printSwitch">'+collection.map(([key,name])=>button('shelf',key,name,shelf)).join('')+'</section>'+
     '<section class="printShelf" style="--columns:'+Math.min(4,items.length)+'">'+items.map(n=>button('print',n,chip(n)+'<span>'+prints[n-1]+'</span>',id)).join('')+'</section>'
    if(has)ui+='<section class="printSize">'+range('Scale',1,30,185,'%')+range('Opacity',5,10,100,'%')+'</section>'
    else ui+='<p class="printTip">'+(index?'Add a second design over your body vinyl.':'Choose a design, then adjust its tint and fit.')+'</p>'
   }
  }
  root.innerHTML=ui
  root.scrollTop=0
  function buttons(key,action){
   for(const b of root.querySelectorAll('[data-'+key+']'))b.onclick=()=>action(b.dataset[key],'[data-'+key+'="'+b.dataset[key]+'"]')
  }
  buttons('side',(value,where)=>{
   index=+value;page='prints'
   if(layers[index]?.[0])shelf=chooseShelf(layers[index][0])
   render(where);frame()
  })
  if(index===2)more(find('.stripeDetails'))
  buttons('coverage',(value,where)=>{
   coverage=+value
   if(has){
    const layer=layers[0].slice(0,8)
    if(coverage)layer.push(coverage)
    store(layer)
   }
   render(where);frame()
  })
  buttons('wrapview',value=>frame(+value))
  buttons('shelf',(value,where)=>{shelf=value;render(where)})
  buttons('editor',(value,where)=>{
   page=value===page?'prints':value
   if(page==='prints')shelf=chooseShelf(id)
   render(where)
  })
  buttons('print',(value,where)=>{
   const n=+value
   if(exclusive(n)&&!career?.hasPrint(n))return
   const next=layers[index].slice(0,8)
   if(n!==id){
    if(automatic[index])next[6]=-1
    automatic[index]=mono(n)&&light<83&&next[6]===-1
    if(automatic[index])next[6]=0xe8edf5
   }
   next[0]=n
   if(n===5)next[7]=0
   if(full)next.push(coverage)
   store(next);render(where)
  })
  for(const input of root.querySelectorAll('[data-printvalue]'))input.oninput=()=>{
   edit(+input.dataset.printvalue,+input.value)
   input.previousElementSibling.textContent=input.value+input.dataset.unit
  }
  if(has){
   find('[data-editor="prints"]').title='Browse vinyls'
   find('#removePrint').onclick=()=>{automatic[index]=false;store(blank());page='prints';render('[data-print="'+id+'"]')}
   const sync=color=>{
    const dot=find('.inkDot'),original=find('#untint')
    dot.classList.toggle('original',color<0)
    dot.style.backgroundColor=color<0?'':htmlColor(color)
    original?.setAttribute('aria-pressed',String(color<0))
    for(const b of root.querySelectorAll('[data-inkcolor]'))b.setAttribute('aria-pressed',String(+b.dataset.inkcolor===color))
   }
   sync(rgb)
   if(page==='fit'){
    find('#resetPrint').onclick=()=>{const next=layers[index].slice();next.splice(1,4,100,0,0,0);next[7]=0;store(next);render('#resetPrint')}
    find('#reversePrint').onclick=()=>{edit(7,1-flip);render('#reversePrint')}
   }else if(page==='tint'){
    const original=mono(id)?0x000000:0xdce6f8
    const tint=color=>{automatic[index]=false;edit(6,color);sync(color)}
    const reset=mixColor(root,find('#printInk'),rgb<0?original:rgb,tint,true)
    buttons('inkcolor',value=>{reset(+value);tint(+value)})
    find('#untint').onclick=()=>{reset(original);tint(-1)}
   }
  }
  if(focus)find(focus)?.focus({preventScroll:true})
 }
 render();frame()
}
