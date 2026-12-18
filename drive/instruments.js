function art(key){
 const img=new Image(),src='drive/'+key+'.webp'
 img.src=window.media?.[src]||src
 return img
}
const cell=art('cell')
export const arrow=art('arrow')
for(const [id,key] of [['pop','streak'],['ttl','segments']]){
 document.getElementById(id).style.setProperty('--asset','url("'+art(key).src+'")')
}
const $=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
// Reuse the static face and glass segments. Only the clipped sweep changes with rpm.
const faces=new Map()
let arc,previous=-1
const resetDial=()=>{faces.clear();previous=-1}
cell.addEventListener('load',resetDial)
document.fonts.load('18px Michroma').then(resetDial,()=>{})
function face(electric,formula){
 const make=()=>{
  const layer=document.createElement('canvas');layer.width=560;layer.height=390
  // The two static layers are small. Rasterize their blurred ticks once
  // without flushing dozens of shadow passes through the road renderer.
  const c=layer.getContext('2d',{willReadFrequently:true})
  c.translate(300,308)
  return c
 }
 const plate=make(),glow=make()
 plate.save();plate.scale(1,.69)
 const base=plate.createRadialGradient(0,-151,6,0,-151,284)
 base.addColorStop(0,'#040711ba');base.addColorStop(.7,'#04091698');base.addColorStop(1,'#080c1300')
 plate.fillStyle=base;plate.fillRect(-300,-450,560,590);plate.restore()
 plate.strokeStyle='#b1c5df69';plate.lineWidth=1.5
 plate.beginPath();plate.arc(0,0,263,2.96,5.76);plate.stroke()
 const cap=glow.createLinearGradient(243,0,259,0)
 cap.addColorStop(0,'#dcefff');cap.addColorStop(.62,'#ffffff');cap.addColorStop(1,'#c1d8f7')
 for(let n=0;n<=64;n++){
  const ang=2.96+n*2.8/64,x=Math.cos(ang),y=Math.sin(ang)
  if(n%8===0){
   plate.save();plate.translate(x*221,y*221+8);plate.transform(.94,0,-.34,1,0,0)
   plate.font='23px Michroma, sans-serif';plate.textAlign='center'
   plate.fillStyle='#f7fbff';plate.fillText(String(n/(electric||formula?4:8)),0,0);plate.restore()
  }
  plate.save();glow.save();plate.rotate(ang);glow.rotate(ang)
  plate.strokeStyle='#dfedff72';plate.lineWidth=1.08
  plate.beginPath();plate.moveTo(250,-4.65);plate.lineTo(263,-4.65);plate.stroke()
  if(n%8===0){plate.fillStyle='#eff8ff';plate.fillRect(238,-.78,27,1.56)}
  glow.shadowColor='#a0d6ff';glow.shadowBlur=6;glow.fillStyle=cap;glow.fillRect(244,-4.41,16,8.82)
  if(cell.naturalWidth){
   glow.shadowBlur=0;glow.translate(252,0);glow.rotate(Math.PI/2)
   glow.beginPath();glow.rect(-4.43,-9,8.86,18);glow.clip();glow.drawImage(cell,-16,-14,32,28)
  }
  plate.restore();glow.restore()
 }
 plate.save();plate.translate(4,-146);plate.transform(.9,0,-.32,1,0,0)
 plate.font='17px Michroma, sans-serif';plate.textAlign='center';plate.fillStyle='#e4edf7'
 plate.fillText(electric?'MOTOR ×1000':'RPM ×1000',0,0);plate.restore()
 return [plate.canvas,glow.canvas]
}
export function dial(rpm,electric=false,formula=false){
 arc??=$('dial').getContext('2d')
 const mark=Math.round(Math.min(1,rpm/(electric||formula?16000:8000))*64)
 const key=formula?2:+electric
 if(previous===mark+100*key)return
 previous=mark+100*key
 if(!faces.has(key))faces.set(key,face(electric,formula))
 const [base,lit]=faces.get(key)
 arc.clearRect(0,0,560,390);arc.drawImage(base,0,0)
 if(!mark)return
 arc.save()
 arc.beginPath();arc.moveTo(300,308);arc.arc(300,308,335,2.81,2.96+(mark-.5)*2.8/64)
 arc.closePath();arc.clip();arc.drawImage(lit,0,0);arc.restore()
}
export function award(el,msg){
 const parts=msg.split('   ·   '),title=parts.shift()
 el.replaceChildren()
 const strong=document.createElement('strong')
 strong.textContent=title
 const small=document.createElement('small')
 small.textContent=parts.join('   /   ')
 el.append(strong,small)
 if(reduce.matches)return
 el.getAnimations().forEach(a=>a.cancel())
 el.animate([{translate:'-18px 0',filter:'blur(4px)',scale:'.94'},{translate:'0 0',filter:'none',scale:'1'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'})
 if(msg.includes('+'))$('score').animate([{color:'#acd2ff',translate:'0 3px'},{color:'#fff',translate:'0 0'}],{duration:360})
}
