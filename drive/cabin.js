import {mirrorBox} from './lens.js'
import {specs} from './sim.js'
import {underground} from './sim.js'
const circle=Math.PI*2
export class Cabin{
 constructor(node){
  this.el=node;this.g=node.getContext('2d')
  this.leather=new Image();this.leather.src='drive/fabric_leather_01.webp'
  this.leather.onload=()=>{this.grain=this.g.createPattern(this.leather,'repeat')}
 }
 resize(){
  this.el.width=innerWidth;this.el.height=innerHeight
 }
 draw(view,d,kph){
  const g=this.g,w=innerWidth,h=innerHeight
  g.clearRect(0,0,w,h)
  if(!view)return
  const gradient=(y,h,...colors)=>{
   let p=g.createLinearGradient(0,y,0,y+h)
   colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p
  }
  function path(str,color,line=0){
   let p=new Path2D(str)
   if(line){g.strokeStyle=color;g.lineWidth=line;g.stroke(p)}
   else{g.fillStyle=color;g.fill(p)}
  }
  function box(x,y,w,h,r,c,l=0){
   g.beginPath();g.roundRect(x,y,w,h,r)
   if(l){g.strokeStyle=c;g.lineWidth=l;g.stroke()}else{g.fillStyle=c;g.fill()}
  }
  function arc(x,y,r,a,b,c,l){
   g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=l;g.strokeStyle=c;g.stroke()
  }
  function label(str,x,y,size,col='#eff6ff',weight=600){
   g.fillStyle=col;g.textAlign='center';g.font=weight+' '+size+'px Arial';g.fillText(str,x,y)
  }
  const roadster=d.cfg.car===4,truck=d.cfg.car===6||d.cfg.car===3
  const warmth=underground(d.s),tint=warmth?'#85685b':'#4a6685',pulse=.5+.5*Math.cos(d.s*Math.PI/12)
  g.save();g.scale(w/1600,h/900)
  const paint='#'+d.cfg.bodyColor.toString(16).padStart(6,'0')
  path('M0 845 Q170 761 800 752 Q1430 761 1600 845 V900 H0Z',gradient(758,159,paint,tint,'#101b2c'))
  for(let s of [-1,1]){
   g.save();if(s<0){g.translate(1600,0);g.scale(-1,1)}
   path('M1180 766 Q1290 755 1400 778 L1568 900 L1438 900Z',gradient(766,122,'#cddaf6a0','#31425704'))
   path('M1154 766 L1370 900','#06101780',3)
   g.restore()
  }
  if(view===2){g.restore();return}
  path('M-10 0 H1610 V65 Q1520 71 1490 119 L1600 296 V413 L1420 123 Q1410 106 1260 98 Q818 59 330 91 L167 107 Q131 114 142 141 L410 657 L282 714 L0 117Z',gradient(0,550,'#020409','#121821','#06080e'))
  path('M0 50 Q45 56 72 130 L374 694 L314 695 L11 138Z',gradient(50,640,'#05080b','#303745','#14191f'))
  path('M0 679 Q420 588 946 627 Q1406 634 1600 677 V912 H0Z',gradient(624,267,tint,'#161c25','#0b0f14','#050608'))
  path('M0 715 Q661 643 1600 702 V920 H0Z','#0c1015')
  if(this.grain){g.globalAlpha=.27;path('M0 715 Q661 643 1600 702 V920 H0Z',this.grain);g.globalAlpha=1}
  path('M0 818 L324 776 L1600 761','#555d69',4)
  path('M0 824 L324 782 L1600 767','#000',6)
  path('M0 830 L324 788 L1600 773',warmth?'#d68c5a':'#658aba',2)
  if(roadster)g.clearRect(0,0,1600,53)
  if(truck){
   path('M0 798 L300 767 L1600 746 L1600 770 L300 799 L0 836Z',gradient(758,72,'#c1b9af','#6d625d','#383335'))
   path('M0 813 L300 787 L1600 759','#101219',2)
  }
  if(d.cfg.car===7||d.cfg.car===8){
   path('M0 765 L338 731 L1453 715 L1600 724',paint,5)
  }
  g.restore()
  const [x,y,mw,mh]=mirrorBox(w,h)
  g.clearRect(x,y,mw,mh)
  box(x+mw*.45,0,mw*.14,y,3,'#090b0e')
  box(x-3,y-3,mw+6,mh+6,8,'#030406',9)
  box(x-8,y-8,mw+16,mh+16,12,'#333842',1.5)
  box(x,y,mw,mh,4,'#768aac1c')
  g.save()
  let scale=Math.min(h/900,w/1330)
  g.translate(w*.461,h*.872);g.scale(scale,scale)
  g.translate(0,d.brake*8-d.load*3+d.shake*7)
  const bezel=gradient(-218,320,'#58606b','#0c0f14','#232933','#07080a')
  path('M-341 1 Q-304 -166 -191 -181 Q0 -219 191 -181 Q304 -166 341 1 L320 170 H-315Z',bezel)
  box(-254,-140,508,249,89,'#04070a')
  box(-250,-136,500,240,85,'#151d28',4)
  const max=8000
  for(let s of [-1,1]){
   g.save();g.translate(s*99,-23)
   arc(0,0,88,0,circle,'#252d3a',3)
   arc(0,0,83,2.42,7.02,'#697889',1)
   for(let i=0;i<=40;i++){
    let a=2.42+i*.115
    arc(0,0,79,a,a+.016,i>=34?'#ff5637':'#d7ebfa',i%5?5:11)
    if(!(i%5))label(i/(s<0?5:.125),Math.cos(a)*63,Math.sin(a)*63+4,11)
   }
   let t=s<0?d.rpm/max:d.v*3.6/320
   arc(0,0,87,2.42,2.42+t*4.6,s<0?'#ff4231':'#96ceff',3)
   g.save();g.rotate(2.42+t*4.6);path('M-17 -3 L78 -1 L78 1 L-17 3Z','#ff4829');g.restore()
   arc(0,0,7,0,circle,'#10131a',12)
   label(s<0?'RPM × 1000':'KM/H',0,48,9);g.restore()
  }
  box(-37,-81,74,109,10,'#090c10')
  label(d.gear,0,-40,36);label(Math.round(d.v*(kph?3.6:2.237)),0,1,29)
  label(kph?'KM/H':'MPH',0,17,10,'#9daebf')
  box(326,-112,422,156,14,'#05070c')
  box(331,-107,412,146,12,'#303944',2)
  label(specs[d.cfg.car].name.toUpperCase()+'   /   YESHESI',537,-66,13,'#a8b6c4')
  for(let i=0;i<36;i++)box(370+9.5*i,-35,7,18,2,i<d.rpm/216?i>=29?'#ff4b37':'#c2ddff':'#222830')
  label((d.s-d.start<0?0:(d.s-d.start)/1000).toFixed(2)+' KM     /     '+Math.round(d.rpm)+' RPM',540,14,14)
  for(let s of [-1,1]){
   box(s*194-25,-63,50,147,14,gradient(-69,144,'#788492','#1b1f28','#090b0f'))
   label(s>0?'+':'−',s*194,-26,24)
  }
  // Small, damped steering corrections keep the cluster in the driver's sightline.
  g.translate(0,112);g.rotate(d.steer*.88+d.yaw*.7)
  arc(0,0,240,0,circle,'#030407',57)
  arc(0,0,240,0,circle,gradient(-264,492,'#3d4450','#0a0d11','#1a1f22','#09090c'),49)
  if(this.grain){g.globalAlpha=.48;arc(0,0,240,0,circle,this.grain,43);g.globalAlpha=1}
  arc(0,0,264,3.3,6.18,'#8591a1',2)
  arc(0,0,240,4.667,4.757,paint,47)
  g.setLineDash([4,4]);arc(0,0,221,0,circle,'#9098a2',1.8);g.setLineDash([])
  for(let s of [-1,1]){
   g.save();g.scale(s,1)
   path('M52 -32 L224 -74 L237 -10 L74 58Z',gradient(-74,137,'#737c86','#1d222d','#07080b'))
   box(101,-34,92,39,10,'#07090c')
   for(let j=0;j<3;j++)box(112+j*28,-18,12,3,1,'#c5d5e1')
   g.restore()
  }
  arc(0,0,50,0,circle,'#11161b',83)
  for(let j=-1;j<=1;j++)path('M'+(j*15-8)+' 7 l15 -32','#d3dce7',7)
  g.restore()
  if(pulse>.1){g.fillStyle=warmth?'rgba(255,169,75,'+pulse*.048+')':'rgba(170,200,255,'+pulse*.039+')';g.fillRect(0,h*.72,w,h*.28)}
 }
}
