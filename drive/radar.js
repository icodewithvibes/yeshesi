import {clamp,lane,mod} from './sim.js'

import {footprint} from './contact.js'
// Use one homography throughout the whole contact region. This preserves
// straight body edges and intersections, even for a sideways car. Compress
// distant traffic only beyond the furthest possible point of contact.
const rear=-16,front=84,edge=lane(3.5)
const pitch=4.66,scaleAtEye=32.2,slope=5.4/69,depth=pitch*slope/scaleAtEye
const zone=9.45
const nose=zone*pitch/(1+zone*depth),tail=-zone*pitch/(1-zone*depth)
const farStretch=(69-nose)/Math.log1p((front-zone)/3.34)
const backStretch=(-52-tail)/Math.log1p((-rear-zone)/.565)
export function project(x,gap){
 const rise=gap>zone?nose+farStretch*Math.log1p((gap-zone)/3.34):
  gap< -zone?tail+backStretch*Math.log1p((-gap-zone)/.565):gap*pitch/(1+gap*depth)
 const scale=scaleAtEye-slope*rise
 return {x:320+x*scale,y:76-rise,scale}
}
export const projectedHull=(car,origin)=>footprint(car).map(([x,z])=>project(x,z-origin))
const trafficArt=typeof Image==='undefined'?null:new Image()
if(trafficArt)trafficArt.src=globalThis.media?.['drive/traffic-marker.webp']||'drive/traffic-marker.webp'
let roadPlate,markerAtlas,player
function layer(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d',{willReadFrequently:true})
}
function guide(c,x,a,b,color,width){
 const p=project(x,a),q=project(x,b)
 c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y)
 c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function buildPlate(){
 const g=layer(640,132)
 const fade=g.createLinearGradient(0,0,0,128)
 fade.addColorStop(0,'#07122200');fade.addColorStop(.09,'#0a152697')
 fade.addColorStop(.66,'#071323c3');fade.addColorStop(.88,'#091728ab');fade.addColorStop(1,'#09203a00')
 // Feather the shoulders without dimming a car in an outside lane.
 for(let y=0;y<=128;y++){
  const w=248+.68*y
  const shade=g.createLinearGradient(320-w-18,0,320+w+18,0)
  shade.addColorStop(0,'#060a1200');shade.addColorStop(.104,'#111b2b')
  shade.addColorStop(.896,'#111b2b');shade.addColorStop(1,'#060a1200')
  g.fillStyle=shade;g.fillRect(0,y,640,1)
 }
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,640,132)
 g.globalCompositeOperation='source-over'
 const glint=g.createLinearGradient(0,0,640,0)
 glint.addColorStop(0,'#8bbfff00');glint.addColorStop(.36,'#adcfff5a');glint.addColorStop(.5,'#edfcffde')
 glint.addColorStop(.64,'#adcfff5a');glint.addColorStop(1,'#8bbfff00')
 g.fillStyle=glint;g.shadowColor='#89c8ff';g.shadowBlur=6
 g.fillRect(0,6.5,640,1.35);g.fillRect(0,121,640,1.25)
 g.shadowBlur=0
 for(const s of [-1,1])guide(g,s*edge,rear,front,'#d9eeff13',1)
 return g.canvas
}
function buildMarkers(){
 // Cache each tint at 2x. No blur, compositing or image decoding in the traffic loop.
 const atlas=layer(128*4,80)
 for(let i=0;i<4;i++){
  const g=layer(128,80)
  if(trafficArt?.naturalWidth){
   g.imageSmoothingQuality='high'
   g.drawImage(trafficArt,22,33,212,72,18,15,92,50)
  }else{
   g.beginPath();g.moveTo(25,15);g.lineTo(103,15);g.lineTo(110,39);g.lineTo(110,65);g.lineTo(18,65);g.lineTo(18,39);g.closePath()
   const paint=g.createLinearGradient(0,15,0,65)
   for(const [pos,color] of [[0,'#f3fbff'],[.44,'#7c99b9'],[.48,'#f7ffff'],[.52,'#4d647c'],[1,'#92a9c7']])paint.addColorStop(pos,color)
   g.fillStyle=paint;g.fill();g.strokeStyle='#f3fcff';g.lineWidth=3;g.stroke()
  }
  if(i){
   g.globalCompositeOperation='source-atop'
   g.fillStyle=['','#00a8ff9c','#ff806633','#ff493199'][i]
   g.fillRect(0,0,128,80)
   g.fillStyle=i===1?'#e4fcff':'#ffe8da'
   g.fillRect(21,54,18,5);g.fillRect(89,54,18,5)
  }
  atlas.shadowColor=['#bfdaff91','#64e4ff','#ffb897','#ff3929'][i]
  atlas.shadowBlur=i?13:8
  atlas.drawImage(g.canvas,i*128,0)
 }
 return atlas.canvas
}
if(trafficArt)trafficArt.onload=()=>{markerAtlas=null}
function playerIcon(arrow){
 const c=layer(120,108)
 const halo=c.createRadialGradient(60,55,0,60,55,49)
 halo.addColorStop(0,'#cbfaffea');halo.addColorStop(.37,'#88d6ff99');halo.addColorStop(1,'#61bfff00')
 c.fillStyle=halo;c.fillRect(0,0,120,108)
 c.drawImage(arrow,-46,-52,212,212)
 return c.canvas
}
export function trafficGlyph(c,x,y,w,swatch=0){
 markerAtlas??=buildMarkers()
 const h=.625*w
 c.drawImage(markerAtlas,swatch*128,0,128,80,x-w/2,y-h/2,w,h)
}
function hullPath(c,h){
 c.beginPath()
 c.moveTo(h[0].x,h[0].y)
 for(let i=1;i<4;i++)c.lineTo(h[i].x,h[i].y)
 c.closePath()
}
function closeIcon(c,d,t,swatch){
 const h=projectedHull(t,d.s)
 c.save()
 hullPath(c,h)
 const headX=.5*(h[0].x+h[1].x),headY=.5*(h[0].y+h[1].y)
 const rearX=.5*(h[2].x+h[3].x),rearY=.5*(h[2].y+h[3].y)
 const grad=c.createLinearGradient(headX,headY,rearX,rearY)
 const color=['#d6e4f9','#74c9ff','#dfdbe2','#ff8671'][swatch]
 grad.addColorStop(0,color);grad.addColorStop(.26,'#253959')
 grad.addColorStop(.69,swatch===3?'#962125':'#506d8b');grad.addColorStop(1,color)
 c.save();c.globalAlpha*=.25;c.fillStyle=grad;c.fill();c.restore()
 // Clip the shaded marker to the same four corners as the solver.
 if(trafficArt?.naturalWidth){
  c.save();c.clip()
  c.transform((h[1].x-h[0].x+h[2].x-h[3].x)*.5,(h[1].y-h[0].y+h[2].y-h[3].y)*.5,
    rearX-headX,rearY-headY,headX,headY)
  c.drawImage(markerAtlas,swatch*128+18,15,92,50,-.493,.006,.986,.989)
  c.restore()
 }
 c.strokeStyle=swatch===3?'#ffaba2':color+'a6';c.lineWidth=1.15;c.stroke()
 // The bumper ends line up with the physics hull even when the car rotates.
 for(const i of [2,3]){
  const a=h[i],b=h[5-i]
  c.beginPath();c.moveTo(a.x*.96+b.x*.04,a.y*.96+b.y*.04-.9)
  c.lineTo(.78*a.x+.22*b.x,.78*a.y+.22*b.y-.9)
  c.strokeStyle=swatch>=2?'#ff4934':'#f3faff';c.lineWidth=2.4;c.stroke()
 }
 c.restore()
}
function marker(c,d,t,friend){

 const gap=t.s-d.s
 if(gap<rear||gap>front){
  if(friend){
   const a=project(t.x,gap<rear?rear:front),dir=gap<rear?-1:1
   c.beginPath();c.moveTo(a.x-9,a.y+dir*10);c.lineTo(a.x,a.y);c.lineTo(a.x+9,a.y+dir*10)
   c.strokeStyle='#72c2ff';c.lineWidth=3;c.stroke()
  }
  return
 }
 const p=project(t.x,gap),closing=d.v-t.v,eta=closing>0?gap/closing:Infinity
 const risk=eta>=0&&eta<1.25&&Math.abs(t.x-d.x-d.lat*Math.min(.3,eta))<d.width+t.width
 const w=2.3*(t.width-.021)*p.scale*clamp(1-gap*.006,.57,1)
 const swatch=friend?1:risk?3:t.brake>.15?2:0
 if(!friend)c.globalAlpha=clamp(Math.min(front-gap,gap-rear)/5)*.98
 if(Math.abs(gap)<10)closeIcon(c,d,t,swatch)
 else{
  // Keep the recognizable car art ahead, transitioning into the actual hull
  // before the vehicles are close enough to touch.
  const mix=clamp((Math.abs(gap)-10)*.15)
  const alpha=c.globalAlpha
  if(mix<1){c.globalAlpha=alpha*(1-mix);closeIcon(c,d,t,swatch)}
  c.globalAlpha=alpha*mix;trafficGlyph(c,p.x,p.y,w,swatch)
 }
 c.globalAlpha=1
}
export function highwayMap(c,d,arrow){
 if(c.canvas.height!==132)c.canvas.height=132
 c.clearRect(0,0,640,132)
 roadPlate??=buildPlate();markerAtlas??=buildMarkers()
 c.drawImage(roadPlate,0,0)
 for(const side of [-1,1]){
  if(side*(d.x+d.lat*.24)+d.width>edge)
   guide(c,side*edge,rear,front,'#ffac8c',3)
 }
 // Show every third group of dashes at HUD scale. Phase is locked to the road.
 for(let i=0;i<3;i++){
  const x=lane(i+.5)
  for(let gap=rear-mod(d.s+rear,36);gap<front;gap+=36)
   if(gap+14>rear)guide(c,x,Math.max(rear,gap),Math.min(front,gap+14),i===1?'#f2f9ffed':'#deedffcc',1.6)
 }
 const self=project(d.x,0),aim=project(clamp(d.x+d.lat*.45,-edge,edge),Math.min(61,d.v*.73))
 c.beginPath();c.moveTo(self.x,self.y);c.lineTo(aim.x,aim.y)
 c.lineWidth=1.8;c.strokeStyle='#e6f6ffbc';c.stroke()
 for(const t of d.traffic)if(!d.follower||t.synced!==false)marker(c,d,t,false)
 for(const o of d.remotes||[])if(!o.pending&&!o.away&&!o.stale)marker(c,d,o,true)
 const hull=projectedHull(d,d.s)
 hullPath(c,hull)
 c.fillStyle='#72c9ff28';c.fill()
 c.lineWidth=1.6;c.strokeStyle='#b7e8ffde';c.stroke()
 c.save();c.translate(self.x,self.y);c.rotate(d.yaw+d.spin)
 if(arrow.naturalWidth){
  player??=playerIcon(arrow)
  c.drawImage(player,-30,-27,60,54)
 }else{
  c.fillStyle='#d3eaff';c.beginPath()
  c.moveTo(0,-14);c.lineTo(-15,11);c.lineTo(0,9);c.lineTo(15,11);c.closePath()
  c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.fill()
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
