import {specs} from './sim.js'
// The 9 silhouettes share one generated transparent atlas. The source rectangles exclude the adjoining metal edges.
const art=new Image()
art.src=window.media?.['drive/crests.png']||'drive/crests.png'
const vinyl=new Image()
vinyl.src=window.media?.['drive/vinyl.png']||'drive/vinyl.png'
export const ready=Promise.all([art.decode(),vinyl.decode()])
const frames=[[51,41,356,366],[407,83,438,323],[867,67,373,337],[63,440,316,374],[413,473,409,289],[847,474,387,342],[24,839,395,379],[416,833,419,365],[833,902,414,265]]
export function badge(g,i,size=512){
 if(i>=10){
  g.save();g.scale(size/100,size/100)
  const steel=g.createLinearGradient(0,0,20,99)
  ;['#a6b4bf','#ffffff','#8595a9','#ffffff'].forEach((color,j)=>steel.addColorStop(j/3,color))
  g.fillStyle=steel;g.strokeStyle=steel;g.lineWidth=6
  const mark=new Path2D([
   'M4 80 44 12H56L21 80ZM39 80 63 37 96 80H75L64 63 54 80Z',
   'M5 42 25 22H90L81 34H30L10 54ZM22 58 37 40H78L67 52H43L31 67ZM39 76 54 58H92L80 70H59L50 81Z',
   'M9 18H28V45L60 18H84L46 49 69 79H45L28 56V79H9ZM62 53 93 24V46L74 64Z',
   'M7 50 23 17H85L70 33H34L24 50 34 67H70L85 83H23Z M38 44H93L84 56H38Z',
   'M4 21H24L52 72 39 88ZM37 12H58L48 40ZM58 62 72 21H96L53 88Z',
   'M5 25 50 7 95 25 50 21ZM10 34 43 39 49 93ZM55 37 94 31 61 65Z',
   'M9 18 50 6 91 18 85 57 50 96 15 57ZM21 24 27 54 50 81 73 54 79 24 50 16ZM24 38 44 24 53 35 39 52 52 66 43 75 23 54ZM54 39 68 25 76 37 64 53 73 63 59 79 48 65 59 52Z',
   'M6 19H90L80 33H43L21 79H6L30 32H6ZM46 40H81L75 53H52L49 60H76L67 80H30Z',
   'M7 16 93 16 87 29 53 92 15 32H29L52 65 72 29H14ZM33 34H66L51 57Z'
  ][i-10])
  g.fill(mark);g.restore();return
 }
 if(i===6||i===9){
  g.save()
  const x=i===6?40:944
  g.drawImage(vinyl,x,42,i===6?832:770,763,0,0,size,size)
  g.globalCompositeOperation='source-in';g.fillStyle='#fafbfc';g.fillRect(0,0,size,size);g.restore()
  return
 }
 const [x,y,w,h]=frames[i],scale=(size*.979)/Math.max(w,h)
 g.drawImage(art,x,y,w,h,(size-w*scale)*.5,(size-h*scale)*.5,w*scale,h*scale)
 if(i===8){
  // A checked left vane and a red right vane on the Vivet.
  g.save();g.scale(size/100,size/100)
  for(let s of [-1,1]){
   g.save();g.translate(50,50);g.scale(s,1)
   const vane=new Path2D('M10 -11L44 -26 36 -12 11 -3Z')
   g.clip(vane);g.fillStyle=s===1?'#dd0910':'#e5edf9';g.fill(vane)
   if(s===-1){
    g.rotate(-.4);g.fillStyle='#0a0c11'
    for(let a=0;a<11;a++)for(let b=-6;b<=4;b++)if((a+b)%2)g.fillRect(5*a,b*5,5,5)
   }
   g.restore()
  }
  g.restore()
 }
}
export function paintMarks(g,i){
 g.clearRect(0,0,1024,512);badge(g,i)
 g.save();g.translate(768,85);g.transform(1,0,i===7?0:-.23,1,0,0)
 g.textAlign='center';g.font='900 89px Arial';g.letterSpacing=i===7?'8px':'4px'
 const name=specs[i].name.toUpperCase()
 const metal=g.createLinearGradient(0,-75,0,7)
 ;['#fff','#a1abb7','#f7fbff','#798292','#fff'].forEach((c,j)=>metal.addColorStop(j*.25,c))
 g.lineJoin='round';g.lineWidth=12;g.strokeStyle='#080c10';g.strokeText(name,0,0,482)
 g.fillStyle=metal;g.fillText(name,0,0,482);g.restore()
 if(i===7){
  g.fillStyle='#090b10';g.fillRect(747,25,42,59)
  ;['#e52024','#f7fafc','#3665b7'].forEach((c,j)=>{g.fillStyle=c;g.fillRect(750+j*12,28,11,52)})
 }else{
  g.fillStyle='#10151b';g.fillRect(522,100,492,17)
  g.fillStyle='#ff1304';g.fillRect(522,104,98,9)
  g.fillStyle='#f0f5fa';g.fillRect(626,104,388,9)
 }
 if(i===9){
  g.clearRect(512,0,512,130)
  g.save();g.translate(765,107);g.transform(1,0,-.31,1,0,0)
  g.fillStyle='#fff';g.font='1000 114px Arial';g.fillText('HELLCAT',0,0,470);g.restore()
 }
 g.fillStyle='#0c1727';g.fillRect(512,160,512,160);g.strokeStyle='#96aec3';g.lineWidth=8;g.strokeRect(518,166,500,148)
 g.font='italic 900 86px Arial';g.fillStyle='#e6edf9';g.textAlign='center';g.fillText('YES HESI',768,271)
 g.save();g.translate(691,461);g.transform(1,0,-.44,1,0,0);g.fillStyle='#f61519';g.lineWidth=16
 g.font='1000 103px Arial';g.strokeStyle='#080b0e'
 const trim=['TR','458','EVO','RR','BS','M69','TRK','Z1','C8','HC','911','RS6','R35','W16','MS','KT','V8','F5','TT'][i]
 g.strokeText(trim,0,0,308);g.fillText(trim,0,0,308);g.restore()
 const corner=document.createElement('canvas');corner.width=corner.height=174
 badge(corner.getContext('2d'),i,173)
 g.drawImage(corner,845,335)
}
