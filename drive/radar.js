import {clamp,lane,mod} from './sim.js'
import {footprint,body} from './contact.js'

// The contact zone is a single perspective transform. Distances only
// compress after both cars (including the pickup on a diagonal) clear.
const rear=-16,front=84,edge=lane(3.5),eye=94
const pitch=3.58,scaleAtEye=32.8,slope=.117,depth=pitch*slope/scaleAtEye
const zone=6.46
const nose=zone*pitch/(1+zone*depth),tail=-zone*pitch/(1-zone*depth)
const farStretch=(eye-8-nose)/Math.log1p((front-zone)/8.8)
const backStretch=(eye-128-tail)/Math.log1p((-rear-zone)/1.79)
export function project(x,gap){
 const rise=gap>zone?nose+farStretch*Math.log1p((gap-zone)/8.8):
  gap< -zone?tail+backStretch*Math.log1p((-gap-zone)/1.79):gap*pitch/(1+gap*depth)
 const scale=scaleAtEye-slope*rise
 return {x:320+x*scale,y:eye-rise,scale}
}
export const projectedHull=(car,origin)=>footprint(car).map(([x,z])=>project(x,z-origin))
const sideSpeed=o=>o.side??((o.lat||0)+Math.sin(o.rot||0)*o.v)
const extent=(o,x,z)=>o.w*Math.abs(o.c*x-o.s*z)+o.h*Math.abs(o.s*x+o.c*z)
// Continuous separating-axis test, using the very same four normals and
// half-extents as contact.js. Predict a warning only if the occupied time
// intervals overlap along every axis. Never steer or score from this.
export function conflict(d,t,ours=body(d),horizon=1.24){
 const x=t.x-d.x,z=t.s-d.s,v=t.v-d.v,u=sideSpeed(t)-(d.lat||0)
 if(Math.abs(z)>6.46+Math.abs(v)*horizon||Math.abs(x)>6.46+Math.abs(u)*horizon)return Infinity
 const other=body(t)
 let enter=0,leave=horizon
 for(let i=0;i<4;i++){
  const o=i<2?ours:other,nx=i%2?o.s:o.c,nz=i%2?o.c:-o.s
  const r=extent(ours,nx,nz)+extent(other,nx,nz)
  const gap=x*nx+z*nz,speed=u*nx+v*nz
  if(Math.abs(speed)<.000001){
   if(Math.abs(gap)>=r)return Infinity
  }else{
   const a=(-r-gap)/speed,b=(r-gap)/speed
   enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b))
   if(leave<=enter)return Infinity
  }
 }
 return enter
}

const trafficArt=typeof Image==='undefined'?null:new Image()
let roadPlate,markerAtlas,player
if(trafficArt){
 trafficArt.onload=()=>{markerAtlas=null}
 trafficArt.src=globalThis.media?.['drive/lane-icons.webp']||'drive/lane-icons.webp'
}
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
 // Flared, feathered shoulders. Only the middle ticks move.
 const shade=g.createLinearGradient(0,5,0,128)
 for(const [p,c] of [[0,'#0b132845'],[.09,'#0e192dbd'],[.55,'#0c1728e6'],[.88,'#101b2fc9'],[1,'#0a162400']])shade.addColorStop(p,c)
 g.fillStyle=shade;g.fillRect(0,5,640,123)
 g.globalCompositeOperation='destination-in'
 for(let y=5;y<129;y++){
  const w=(scaleAtEye-(eye-y)*slope)*edge
  const fade=g.createLinearGradient(320-w-32,0,320+w+32,0)
  for(const [p,col] of [[0,'#070c1400'],[.156,'#071525'],[.844,'#071525'],[1,'#070c1400']])fade.addColorStop(p,col)
  g.fillStyle=fade;g.fillRect(0,y,640,1)
 }
 g.globalCompositeOperation='source-over'
 const glint=g.createLinearGradient(0,0,640,0)
 for(const [p,c] of [[0,'#6fa3d200'],[.15,'#aacbf315'],[.38,'#b6daf686'],[.52,'#e9f7ffef'],[.64,'#b8d7f884'],[.85,'#99c4ed16'],[1,'#6fa3d200']])glint.addColorStop(p,c)
 g.fillStyle=glint;g.shadowColor='#99ceff';g.shadowBlur=6
 g.fillRect(0,5,640,1.12);g.fillRect(0,121,640,1.44)
 g.shadowBlur=0
 for(const s of [-1,1]){
  guide(g,s*edge,-10,front,'#d9eeff41',1.3)
  guide(g,s*(edge+.083),-10,front,'#d9eeff13',2.4)
 }
 // A faint centre seam remains visible even between lane dashes.
 guide(g,0,-8,front,'#ddebff66',1)
 return g.canvas
}
const shape=[0,3,2,1,0,0,1,0,3,0,0,1,3,3,2,1,3,3,3]
const swatches=['#d7edff','#86dbff','#ffe2de','#ff8d80']
const carFrames=[[178,162,438,295],[909,110,449,351],[153,604,491,333],[879,636,524,301]]
function buildMarkers(){
 const atlas=layer(512,320)
 for(let body=0;body<4;body++)for(let i=0;i<4;i++){
  const g=layer(128,80)
  if(trafficArt?.naturalWidth){
   const box=carFrames[body],s=trafficArt.naturalWidth/1536
   g.imageSmoothingQuality='high'
   g.filter='brightness(1.39) contrast(0.93)'
   g.drawImage(trafficArt,box[0]*s,box[1]*s,box[2]*s,box[3]*s,13,10,102,60)
  }else{
   g.fillStyle='#bcd5f1';g.beginPath();g.roundRect(18,12,92,56,12);g.fill()
   g.fillStyle='#456181';g.fillRect(33,18,62,21)
  }
  g.filter="none"
  if(i){
   g.globalCompositeOperation='source-atop'
   g.fillStyle=['','#179bff88','#ffa28d1a','#e6372855'][i]
   g.fillRect(0,0,128,80)
  }
  g.globalCompositeOperation='source-over'
  g.shadowColor=swatches[i];g.shadowBlur=6
  g.strokeStyle=swatches[i];g.lineWidth=2.8
  g.beginPath();g.moveTo(31,18);g.quadraticCurveTo(64,11,97,18);g.stroke()
  if(i>=2){
   g.shadowBlur=10;g.shadowColor='#ff1808';g.fillStyle='#ff6960'
   for(const x of [20,83])g.fillRect(x,38,25,6)
  }
  atlas.shadowColor=['#b0dbff70','#51cbff','#ffe2d840','#ff423d'][i]
  atlas.shadowBlur=i?10:5
  atlas.drawImage(g.canvas,i*128,body*80)
 }
 return atlas.canvas
}
export function trafficGlyph(c,x,y,w,swatch=0,model=0){
 markerAtlas??=buildMarkers()
 const h=w*(shape[model]===1?.61:.549)
 c.drawImage(markerAtlas,swatch*128,(shape[model]||0)*80,128,80,x-w/2,y-h/2,w,h)
}
function playerIcon(arrow){
 const c=layer(120,108)
 const halo=c.createRadialGradient(60,55,0,60,55,51)
 halo.addColorStop(0,'#cbfaffed');halo.addColorStop(.41,'#88d6ffab');halo.addColorStop(1,'#61bfff00')
 c.fillStyle=halo;c.fillRect(0,0,120,108)
 c.drawImage(arrow,-46,-52,212,212)
 return c.canvas
}
function hullPath(c,h){
 c.beginPath()
 c.moveTo(h[0].x,h[0].y)
 for(let i=1;i<4;i++)c.lineTo(h[i].x,h[i].y)
 c.closePath()
}
function bumper(c,h,stroke,line){
 c.beginPath()
 for(const i of [2,3]){
  const a=h[i],b=h[5-i]
  c.moveTo(a.x,a.y);c.lineTo(.749*a.x+.251*b.x,.749*a.y+.251*b.y)
 }
 c.strokeStyle=stroke;c.lineWidth=line;c.stroke()
}
function closeIcon(c,d,t,swatch,mix,p,w){
 const h=projectedHull(t,d.s),color=swatches[swatch]
 const headX=.5*(h[0].x+h[1].x),headY=.5*(h[0].y+h[1].y)
 const rearX=.5*(h[2].x+h[3].x),rearY=.5*(h[2].y+h[3].y)
 hullPath(c,h)
 c.save();c.globalAlpha*=.24*(1-mix);c.fillStyle=color;c.fill();c.restore()
 // Anchor the back tires to the bumper. Place the roof above the
 // footprint rather than flattening it into a two-metre bar.
 const turn=Math.abs((t.yaw??t.rot??0)+(t.spin||0))
 if(turn<.127){
  const width=h[2].x-h[3].x
  trafficGlyph(c,rearX+(p.x-rearX)*mix,rearY-width*.23+(p.y-2.6-rearY+width*.23)*mix,
    width*1.196+(w-width*1.196)*mix,swatch,t.model)
  c.save();c.globalAlpha*=1-mix
  bumper(c,h,swatch>=2?'#ff6055':color,1.82);c.restore()
  return
 }
 // During a spin the rotated hull takes precedence over the roof.
 c.save();c.globalAlpha*=1-mix
 c.save();c.clip()
 c.transform((h[1].x-h[0].x+h[2].x-h[3].x)*.5,(h[1].y-h[0].y+h[2].y-h[3].y)*.5,
   rearX-headX,rearY-headY,headX,headY)
 c.drawImage(markerAtlas,swatch*128+13,(shape[t.model]||0)*80+10,102,60,-.5,0,1,1)
 c.restore()
 c.strokeStyle=color+'b2';c.lineWidth=1.25;c.stroke()
 bumper(c,h,swatch>=2?'#ff6055':color,2.2)
 c.restore()
 if(mix>.001){c.globalAlpha*=mix;trafficGlyph(c,p.x,p.y-2.6,w,swatch,t.model)}
}
function chevron(c,x,y,sign,vertical,color){
 c.save();c.translate(x,y);c.scale(sign,1)
 if(vertical)c.rotate(Math.PI/2*sign)
 c.beginPath();c.moveTo(-4,-4.4);c.lineTo(1,0);c.lineTo(-4,4.4)
 c.strokeStyle=color;c.lineWidth=2.3;c.stroke();c.restore()
}
function marker(c,d,t,friend,eta){
 const gap=t.s-d.s
 if(gap<rear||gap>front){
  if(friend||eta<1){
   const p=project(t.x,gap<rear?-10:75),dir=gap<rear?1:-1
   chevron(c,p.x,p.y,dir,true,eta<1?'#ff7066':'#81d7ff')
  }
  return
 }
 const p=project(t.x,gap)
 const risk=eta<1,brake=t.brake>.15
 const swatch=risk?3:friend?1:brake?2:0
 const w=2.45*(t.width-.021)*p.scale*clamp(1-Math.max(gap,0)*.006,.61,1)
 let alpha=friend||risk?1:clamp(Math.min(front-gap,gap-rear)/6)
 c.globalAlpha=alpha
 // Occupancy always wins over illustrative artwork within reach of
 // another bumper. Begin the transition well before the contact range.
 const mix=clamp((Math.abs(gap)-zone)*.129)
 if(mix<1)closeIcon(c,d,t,swatch,mix,p,w)
 else trafficGlyph(c,p.x,p.y-2.6,w,swatch,t.model)
 c.globalAlpha=alpha
 if(friend){
  c.beginPath();c.moveTo(p.x-w*.24,Math.min(126,p.y+w*.171+2));c.lineTo(p.x+w*.24,Math.min(126,p.y+w*.171+2))
  c.strokeStyle='#60d6ff';c.lineWidth=2;c.stroke()
 }
 if(t.turn&&gap>1&&gap<67){
  const dir=Math.sign(t.turn)*(t.returning?-1:1)
  chevron(c,p.x+dir*(w*.46+9),p.y,dir,false,'#ffe7db')
 }
 if(risk){
  const dir=gap<0?-1:1
  c.strokeStyle='#ff8f7e';c.lineWidth=2
  const y1=clamp(p.y+dir*(mix<.6?10:w*.187+1),9,125)
  c.beginPath();c.moveTo(p.x-w*.31,y1);c.lineTo(p.x+w*.31,y1);c.stroke()
 }
 c.globalAlpha=1
}
const hits=[],cars=[],others=[]
function order(a,b){return b.s-a.s}
function route(c,d,ours,eta){
 const p=project(d.x,0)
 const dt=clamp(eta,.12,1.04)
 const ahead=clamp(d.v*dt,5.5,64)
 const shift=clamp(d.lat||0,-13,13)*Math.min(.44,dt)
 const end=clamp(d.x+shift,-edge+d.width,edge-d.width)
 const danger=eta<1
 const target=project(end,ahead)
 const a=project(d.x-ours.w,0),b=project(d.x+ours.w,0)
 const left=project(end-ours.w,ahead),right=project(end+ours.w,ahead)
 c.beginPath();c.moveTo(a.x,a.y);c.lineTo(left.x,left.y)
 c.lineTo(right.x,right.y);c.lineTo(b.x,b.y);c.closePath()
 c.fillStyle=danger?'#e7eaff12':'#94d7ff12';c.fill()
 c.beginPath();c.moveTo(p.x,p.y);c.lineTo(target.x,target.y)
 c.strokeStyle=danger?'#ffb3a990':'#d4ecffac';c.lineWidth=1.45;c.stroke()
}
export function highwayMap(c,d,arrow){
 if(c.canvas.height!==132)c.canvas.height=132
 c.clearRect(0,0,640,132)
 roadPlate??=buildPlate();markerAtlas??=buildMarkers()
 c.drawImage(roadPlate,0,0)
 c.lineCap='round';c.lineJoin='round'
 for(const side of [-1,1]){
  if(side*(d.x+d.lat*.24)+d.width>edge)guide(c,side*edge,-8,48,'#ff907d',3)
 }
 for(let i=0;i<3;i++){
  const x=lane(i+.5)
  if(i===1)guide(c,x,-9,front,'#f0faffda',1.66)
  else for(let gap=rear-mod(d.s+rear,12);gap<front;gap+=12)
   if(gap+5>-9)guide(c,x,Math.max(-9,gap),Math.min(front,gap+5),'#dcecffc7',1.74)
 }
 const ours=body(d)
 let eta=Infinity
 cars.length=hits.length=others.length=0
 for(const t of d.traffic){
  if(d.follower&&t.synced===false)continue
  if(Math.abs(d.s-t.s)<104)cars.push(t)
 }
 for(const o of d.remotes||[])if(!o.pending&&!o.away&&!o.stale){cars.push(o);others.push(o)}
 if(cars.length>1)cars.sort(order)
 for(const t of cars){
  const q=conflict(d,t,ours)
  hits.push(q)
  if(t.s>d.s)eta=Math.min(eta,q)
 }
 route(c,d,ours,eta)
 for(let i=0;i<cars.length;i++)marker(c,d,cars[i],others.includes(cars[i]),hits[i])
 const hull=projectedHull(d,d.s),self=project(d.x,0)
 hullPath(c,hull)
 c.fillStyle='#72c9ff24';c.fill()
 // Four compact corner lights identify the actual bumper endpoints
 // without enclosing the arrow in a solid box.
 bumper(c,hull,'#c3eeff',1.86)
 c.beginPath()
 for(const j of [0,1]){
  const a=hull[j],b=hull[3-j]
  c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)
 }
 c.strokeStyle='#a3deffd9';c.lineWidth=1.44;c.stroke()
 c.save();c.translate(self.x,self.y);c.rotate((d.yaw||0)+(d.spin||0))
 if(arrow.naturalWidth){
  player??=playerIcon(arrow)
  c.drawImage(player,-33,-26,66,57)
 }else{
  c.fillStyle='#d3eaff';c.beginPath()
  c.moveTo(0,-14);c.lineTo(-15,11);c.lineTo(0,9);c.lineTo(15,11);c.closePath()
  c.strokeStyle='#fff';c.lineWidth=2;c.stroke();c.fill()
 }
 c.restore();c.lineCap='butt';c.lineJoin='miter'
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
