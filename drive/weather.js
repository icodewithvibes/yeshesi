import {random,underground,clamp,approach} from './sim.js'
export class Storm{
 constructor(el){
  this.canvas=el;el.hidden=true;this.ctx=el.getContext('2d')
  const rand=random(444)
  this.streaks=Array.from({length:470},()=>[rand(),rand(),rand(),rand()])
  this.alpha=0;this.time=0;this.visible=false
 }
 draw(dt,d,menu,view,cfg){
  const cheap=cfg.quality===1
  this.elapsed=(this.elapsed||0)+dt
  if(!menu&&cheap&&this.elapsed<.032&&this.visible)return
  dt=this.elapsed;this.elapsed=0
  const g=this.ctx,w=cheap?Math.min(854,innerWidth):innerWidth,h=Math.round(w*innerHeight/innerWidth)
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}
  let active=!menu&&(cfg.wet===2||cfg.wet===4)&&!underground(d.s)
  this.alpha=approach(this.alpha,+active,4,dt)
  if(this.alpha<.01){
   if(this.visible){g.clearRect(0,0,w,h);this.canvas.hidden=true}
   this.visible=false;return
  }
  if(!this.visible)this.canvas.hidden=false
  this.visible=true;this.time+=dt
  let speed=menu?0:d.v/75
  g.clearRect(0,0,w,h);g.save()
  if(view===1&&!menu){
   g.beginPath();g.moveTo(w*.09,h*.09);g.lineTo(w*.92,h*.09);g.lineTo(w,h*.39)
   g.lineTo(w,h*.699);g.lineTo(w*.215,h*.708);g.closePath();g.clip()
  }
  g.globalAlpha=.12*this.alpha;g.fillStyle='#8ea9c2';g.fillRect(0,0,w,h)
  g.lineWidth=1
  const total=cheap?(cfg.wet===4?204:132):cfg.wet===4?470:321
  for(let k=0;k<3;k++){
   g.beginPath();g.globalAlpha=this.alpha*(.085+k*.045)*(cfg.wet===4?1.48:1)
   g.strokeStyle='#e6f5ff'
   for(let i=k;i<total;i+=3){
    const [a,b,v,f]=this.streaks[i]
    const progress=(this.time*(.7+v*.53+speed*.66)+f)%1
    const x=(a-.5)*(1+speed*.57*progress)+(b-.5)*.12*progress
    const y=(progress*1.3-.14)
    const X=(x+.5)*w,Y=h*y
    const l=(.004+.011*v)*(cfg.wet===4?1.56:1)
    g.moveTo(X,Y);g.lineTo(X+w*l*(-.24+x*speed*3.55),Y+h*l*(.99+speed*(y-.46)*3.11))
   }
   g.stroke()
  }
  if(cfg.wet===4){
   let t=this.time%13.47
   if(t>9.22&&t<9.81){
    g.globalAlpha=.17*Math.exp(-(t-9.22)*5)*this.alpha
    g.fillStyle='#dce9ff';g.fillRect(0,0,w,h)
   }
  }
  if(view===1&&!menu){
   // A single long blade pivots at the lower driver-side corner on the pickup.
   // The shorter conventionally mounted wiper keeps its own sweep on other cars.
   const truck=cfg.car===15
   const cycle=truck?((this.time*(cfg.wet===4?.89:.61))%1):0
   const angle=truck?-1.95+1.895*(.5-.5*Math.cos(Math.min(1,cycle*1.16)*2*Math.PI)):-.11-1.93*(.5-.5*Math.cos(this.time*4.35))
   const ax=w*(truck?.248:.412),ay=h*(truck?.633:.648),span=truck?Math.min(.68*w,1.22*h):.59*h
   for(let j=0;j<110;j++){
    const [a,b,v,f]=this.streaks[j]
    const x=a*w,y=h*((b+this.time*.027*(v+.3))%.75)
    if(y<h*.15&&a>.53&&a<.79)continue
    const a0=Math.atan2(y-ay,x-ax)
    if(Math.hypot(x-ax,y-ay)<span){
     if(truck){
      if(a0>=-1.95&&a0<=-.055){
       const phase=Math.acos(clamp(1-2*(a0+1.95)/1.895,-1,1))/(2*Math.PI)
       const since=Math.min((cycle-phase/1.16+1)%1,(cycle-(1-phase)/1.16+1)%1)
       if(since<.16+f*.214)continue
      }
     }else if(a0<angle)continue
    }
    g.globalAlpha=(.21+.26*v)*this.alpha;g.fillStyle='#c9e3ff'
    g.beginPath();g.ellipse(x,y,.52+v*1.23,1+v*2.27,a-.5,0,Math.PI*2);g.fill()
   }
   g.save();g.translate(ax,ay);g.rotate(angle);g.globalAlpha=this.alpha
   g.fillStyle='#05090e'
   if(truck){
    const r=h*.0032
    g.fillRect(0,-r,span*.56,2*r)
    g.fillRect(span*.063,-r*1.35,span*.937,r*2.7)
    g.fillStyle='#56616b';g.fillRect(span*.066,-r*1.35,span*.92,r*.43)
   }else{
    g.fillRect(0,-2,h*.48,5);g.rotate(.13);g.fillRect(h*.22,-4,h*.37,8)
    g.fillStyle='#56616b';g.fillRect(h*.22,-5,h*.37,1)
   }
   g.restore()
  }
  g.restore()
 }
}
