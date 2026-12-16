import {clamp,lane,mod} from './sim.js'

// Road coordinates in metres. Project markings, car centres and clearance
// warnings through one shallow perspective, before the canvas is resized.
const rear=-16,front=84,edge=lane(3.5)
export function project(x,gap){
 const u=(gap-rear)/(front-rear),scale=1/(1+.56*u)
 return {x:320+x*36*scale,y:129-126*1.56*u*scale,scale:36*scale}
}
export function highwayMap(c,d,arrow){
 if(c.canvas.height!==132)c.canvas.height=132
 c.clearRect(0,0,640,132)
 c.save()
 const line=(x,a,b,color,width)=>{
  const p=project(x,a),q=project(x,b)
  c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 c.beginPath()
 for(const side of [-1,1]){
  const a=project(side*edge,side<0?rear:front),b=project(side*edge,side<0?front:rear)
  c.lineTo(a.x,a.y);c.lineTo(b.x,b.y)
 }
 c.closePath();c.fillStyle='#06121fc4';c.fill()
 c.strokeStyle='#d7e6ff72';c.lineWidth=2;c.stroke()
 for(const side of [-1,1]){
  const approaching=side*(d.x+d.lat*.24)+d.width>edge
  line(side*edge,rear,front,approaching?'#ff9279':'#d7e6ff83',approaching?5:2)
 }
 // The asphalt shader paints the first four metres of each twelve.
 for(let i=0;i<3;i++){
  const x=lane(i+.5)
  for(let gap=rear-mod(d.s+rear,12);gap<front;gap+=12)
   if(gap+4>rear)line(x,Math.max(rear,gap),Math.min(front,gap+4),'#ecf4ffe6',2)
 }
 const self=project(d.x,0),aim=project(clamp(d.x+d.lat*.45,-edge,edge),Math.min(45,d.v*.45))
 c.beginPath();c.moveTo(self.x,self.y);c.lineTo(aim.x,aim.y)
 c.lineWidth=8;c.strokeStyle='#b4d8fe47';c.stroke()
 function marker(t,friend){
  const gap=t.s-d.s
  if(gap<rear||gap>front){
   if(friend){
    const a=project(t.x,gap<rear?rear:front),dir=gap<rear?-1:1
    c.beginPath();c.moveTo(a.x-9,a.y+dir*10);c.lineTo(a.x,a.y);c.lineTo(a.x+9,a.y+dir*10)
    c.strokeStyle='#72c2ff';c.lineWidth=4;c.stroke()
   }
   return
  }
  const p=project(t.x,gap),eta=gap/Math.max(.001,d.v-t.v)
  const risk=eta>=0&&eta<1.25&&Math.abs(t.x-d.x-d.lat*Math.min(.3,eta))<d.width+t.width
  const w=t.width*p.scale,h=Math.max(7,(project(0,gap-t.half).y-project(0,gap+t.half).y)*.5)
  c.save();c.translate(p.x,p.y)
  c.globalAlpha=clamp(Math.min(p.y,132-p.y)/h,.25,1)
  c.fillStyle=friend?'#72c2ff':risk?'#ff8b74':t.brake?'#ffb699':'#b8c3d1'
  c.beginPath();c.roundRect(-w,-h,w*2,h*2,4);c.fill()
  c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke()
  c.fillStyle='#192f49bf';c.fillRect(-w*.83,-h*.69,w*1.66,h*1.08)
  c.fillStyle='#fff9';c.fillRect(-w*.7,-h*.57,w*1.4,1.4);c.restore()
 }
 for(const t of d.traffic)marker(t,false)
 if(d.remote)marker(d.remote,true)
 c.translate(self.x,self.y);c.rotate(d.yaw+d.spin)
 if(arrow.naturalWidth)c.drawImage(arrow,-53,-53,106,106)
 else{
  c.shadowBlur=13;c.shadowColor='#82bfff';c.fillStyle='#d3eaff';c.beginPath()
  c.moveTo(0,-17);c.lineTo(-16,13);c.lineTo(0,9);c.lineTo(16,13);c.closePath()
  c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.fill()
 }
 c.restore()
}

// Rotate the whole survey to fit the wide HUD, preserving one pixels/metre
// ratio. Compute bounds once, including space for the outermost marker.
export function fitCircuit(path){
 let best=0,projectPoint
 for(let deg=-90;deg<90;deg++){
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const {x,z} of path){
   const u=-z*c+x*s,v=x*c+z*s
   l=Math.min(u,l);r=Math.max(u,r);t=Math.min(v,t);b=Math.max(v,b)
  }
  const k=Math.min(604/(r-l),160/(b-t))
  if(k>best){
   best=k
   projectPoint=(x,z)=>[320+(-z*c+x*s-(l+r)/2)*k,96+(x*c+z*s-(t+b)/2)*k]
  }
 }
 return projectPoint
}
