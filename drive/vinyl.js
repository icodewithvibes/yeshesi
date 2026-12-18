import * as T from './three.js'
import {fitted} from './fitment.js'

import {prints,exclusive,openPrints} from './prizes.js'
export {prints}
const url=i=>window.media?.['drive/print'+i+'.webp']||'drive/print'+i+'.webp'
const blank=()=>[0,100,0,0,0,100,-1,0]
const range=(x,from,to)=>Number.isInteger(x)&&x>=from&&x<=to
const valid=p=>Array.isArray(p)&&p.length===8&&range(p[0],0,prints.length)&&range(p[1],30,185)&&
 range(p[2],-120,120)&&range(p[3],-55,55)&&range(p[4],-180,180)&&range(p[5],10,100)&&
 range(p[6],-1,0xffffff)&&range(p[7],0,1)
export const validWrap=a=>Array.isArray(a)&&a.length===2&&valid(a[0])&&valid(a[1])
export const readWrap=a=>validWrap(a)?a:[blank(),blank()]

// Per-car draw calls never need the sign or building normal textures.
// Borrow those units for the two vinyl layers, then restore the street.
// This stays within WebGL 2's 16 fragment samplers on integrated graphics.
export class VinylShelf{
 constructor(U){
  this.normals=U.grainWall.value;this.ads=U.tree.value
  this.loader=new T.TextureLoader()
  this.loaded=new Map()
  for(const k of ['sideArt','sideTone','hoodArt','hoodTone','printFit'])U[k]={value:new T.Vector4()}
  U.printAngle={value:new T.Vector2()}
 }
 texture(id){
  if(!id)return
  let result=this.loaded.get(id)
  if(!result){
   const img=this.loader.load(url(id),()=>{
    img.anisotropy=4
    img.premultiplyAlpha=true
    img.needsUpdate=true
    result.ready=true
   },undefined,()=>{result.failed=true})
   result={img,ready:false};this.loaded.set(id,result)
  }
  return result.ready?result.img:null
 }
 bind(U,cfg,id){
  const layers=cfg.graphics,side=layers?.[0],hood=layers?.[1]
  const s=side?.[0]?this.texture(side[0]):null,h=hood?.[0]?this.texture(hood[0]):null
  U.sideArt.value.w=0;U.hoodArt.value.w=0
  if(!s&&!h)return
  const fit=fitted[id],truck=id===15
  const axle=fit?.front??(truck?-1.51:-1.35),back=fit?.rear??(truck?1.58:1.35)
  const tall=[3,6,15].includes(id)
  const track=fit?.W??(truck?1.098:.959)
  const belt=tall?(truck?.787:.645):id>=16?.475:[2,9,11,14].includes(id)?.544:.497
  // Start just behind the leading wheel arch. The R35 has a tall door
  // outlet, so its artwork clears the vent by an additional 27 cm.
  const w=(back-axle)*(id===12?.696:tall?.87:id===10?.745:.781)
  const left=axle+(id===12?.766:tall?.416:.428)
  U.printFit.value.set(left+w*.5,belt,track*.629,truck?-2.32:axle-.386)
  if(s){
   U.tree.value=s
   U.sideArt.value.set(side[2]*.01,side[3]*.01,w*side[1]*.01,side[5]*.01)
   shade(U.sideTone.value,side)
   U.printAngle.value.x=side[4]*Math.PI/180
  }
  if(h){
   U.grainWall.value=h
   U.hoodArt.value.set(hood[2]*.01,hood[3]*.01,track*1.26*hood[1]*.01,hood[5]*.01)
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
 // and the single number graphic whose digits need to read both ways.
 v.set((rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,(rgb===-1?-1:1)*(1+p[7]+(p[0]===5?2:0)))
}
const htmlColor=n=>'#'+(n<0?0xdce6f8:n).toString(16).padStart(6,'0')
export function wrapPanel(root,cfg,save,look,more,career){
 const library=prints.map((name,i)=>({name,id:i+1})).filter(o=>!exclusive(o.id)||career?.hasPrint(o.id))
 const earned=library.length-openPrints.length
 let won=exclusive(cfg.graphics?.[0]?.[0])&&!!earned
 const layers=readWrap(cfg.graphics).slice()
 let index=0
 const edit=(key,v)=>{
  const next=layers[index].slice()
  next[key]=v;layers[index]=next;cfg.graphics=layers.slice()
  save()
 }
 function render(){
  const [id,size,x,y,turn,opacity,rgb,flip]=layers[index]
  const range=(title,n,min,max,message='')=>'<label class="printControl"><span>'+title+'</span><output>'+layers[index][n]+message+'</output><input title="'+title+'" aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" value="'+layers[index][n]+'" data-printvalue="'+n+'" data-unit="'+message+'"></label>'
  root.innerHTML='<div class="printHead"><button data-side="0" aria-pressed="'+(index===0)+'">Both sides</button><button data-side="1" aria-pressed="'+(index===1)+'">Hood</button><button data-side="2" aria-pressed="'+(index===2)+'">Stripes & badges</button></div>'+
   (earned?'<div class="printSwitch"><button data-shelf="standard" aria-pressed="'+!won+'">Collection</button><button data-shelf="earned" aria-pressed="'+won+'">Earned · '+earned+'</button></div>':'')+
   '<div class="printShelf">'+library.filter(o=>exclusive(o.id)===won).map(o=>'<button title="'+o.name+'" data-print="'+o.id+'" aria-pressed="'+(id===o.id)+'"><img src="'+url(o.id)+'" alt="" draggable="false"><span>'+o.name+'</span></button>').join('')+'</div>'+
   '<div class="printActions"><button id="removePrint" '+(id?'':'disabled')+'>Clear</button><button id="resetPrint" '+(id?'':'disabled')+'>Reset fit</button><button id="reversePrint" aria-pressed="'+!!flip+'" '+(id&&id!==5?'':'disabled')+'>Flip</button></div>'+
   (id?'<div class="printSize">'+range('Scale',1,30,185,'%')+range('Angle',4,-180,180,'°')+range(index?'Across':'Along car',2,-120,120,' cm')+range(index?'Along car':'Height',3,-55,55,' cm')+range('Opacity',5,10,100,'%')+
    '<div class="printInks"><button id="untint" aria-pressed="'+(rgb<0)+'">Original</button><label>Tint<input id="printInk" aria-label="Vinyl tint" type="color" value="'+htmlColor(rgb)+'"></label></div></div>':'<p class="printTip">Choose an illustration to try on this car.</p>')
  const details=document.createElement('section')
  details.className='stripeDetails'
  root.append(details)
  const show=()=>{
   for(const child of root.children)child.hidden=index===2?child!==details&&!child.classList.contains('printHead'):child===details
   root.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.side===index))
   look(index)
  }
  for(const b of root.querySelectorAll('[data-side]'))b.onclick=()=>{
   index=+b.dataset.side
   if(index!==2&&layers[index][0])won=exclusive(layers[index][0])&&!!earned
   if(index===2){if(!details.children.length)more(details);show()}
   else{render();root.querySelector('[data-side="'+index+'"]').focus({preventScroll:true})}
  }
  for(const b of root.querySelectorAll('[data-shelf]'))b.onclick=()=>{
   won=b.dataset.shelf==='earned'
   render();root.querySelector('[data-shelf="'+b.dataset.shelf+'"]').focus({preventScroll:true})
  }
  const select=id=>{
   if(exclusive(id)&&!career?.hasPrint(id))return
   if(id===5)edit(7,0)
   edit(0,id)
   render()
   root.querySelector('[data-print="'+id+'"]')?.focus({preventScroll:true})
  }
  for(const b of root.querySelectorAll('[data-print]'))b.onclick=()=>select(+b.dataset.print)
  for(const input of root.querySelectorAll('[data-printvalue]'))input.oninput=()=>{
   edit(+input.dataset.printvalue,+input.value)
   input.previousElementSibling.textContent=input.value+input.dataset.unit
  }
  root.querySelector('#removePrint').onclick=()=>select(0)
  root.querySelector('#resetPrint').onclick=()=>{layers[index]=blank();select(id)}
  root.querySelector('#reversePrint').onclick=()=>{edit(7,1-flip);render()}
  if(id){
   const tint=root.querySelector('#printInk'),full=root.querySelector('#untint')
   tint.oninput=()=>{edit(6,parseInt(tint.value.slice(1),16));full.setAttribute('aria-pressed','false')}
   full.onclick=()=>{edit(6,-1);full.setAttribute('aria-pressed','true')}
  }
  show()
 }
 render()
}
