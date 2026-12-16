const $=id=>document.getElementById(id)
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
let arc,previous=-1
export function dial(rpm,electric=false){
 if(!arc)arc=$('dial').getContext('2d')
 const c=arc,mark=Math.round(Math.min(1,rpm/(electric?16000:8000))*64)
 if(previous===mark+100*electric)return
 previous=mark+100*electric
 c.clearRect(0,0,560,390);c.save();c.translate(288,315)
 const base=c.createRadialGradient(0,0,36,0,0,310)
 base.addColorStop(0,'#050913ba');base.addColorStop(.62,'#070c169c');base.addColorStop(1,'#080c1300')
 c.fillStyle=base;c.fillRect(-300,-330,580,430)
 c.strokeStyle='#c9d4e68a';c.lineWidth=1.8
 c.beginPath();c.arc(0,0,263,3.01,5.98);c.stroke()
 for(let n=0;n<=64;n++){
  const ang=3.01+n*2.97/64,x=Math.cos(ang),y=Math.sin(ang)
  if(n%8===0){
   c.font='italic 500 23px Geist, sans-serif';c.textAlign='center'
   c.fillStyle='#edf3ff';c.fillText(String(n/(electric?4:8)),x*221,y*221+8)
  }
  c.save();c.rotate(ang)
  if(n<mark){
   c.fillStyle=n>54?'#bdd6f5':'#f5fbff';c.shadowColor='#9fc6ff';c.shadowBlur=10
   c.fillRect(243,-4.55,16,9.1)
  }else{
   c.strokeStyle='#dae4f38a';c.lineWidth=1.2;c.strokeRect(243,-4,15,8)
  }
  if(n%8===0)c.fillRect(236,-1,28,2)
  c.restore()
 }
 c.font='italic 500 16px Geist, sans-serif';c.textAlign='center';c.fillStyle='#ccd6e3'
 c.fillText(electric?'MOTOR  /  1000':'RPM  /  1000',-4,-141)
 c.restore()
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
