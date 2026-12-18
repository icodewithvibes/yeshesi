import {clamp,specs,mod,lane,zone,districts} from './sim.js'
import {dashboardSong} from './radio.js'
import {trafficGlyph} from './radar.js'

// Display artwork is built once per car/units change. The instrument cover,
// bezels, dial wells and screens themselves are meshes in interiors.js.
const tau=Math.PI*2
const ice='#c4daef',white='#f4f7fa',muted='#99a7b7'
const faceColor=['#bedcff','#f6f8ff','#f0f4ff','#f1f4fa','#eeece6','#ebf0ff','#f0e4cd','#e5dbc8','#deecf6',null,'#dbe4ee','#c4d8ea','#f2f4ff']
const gaugeColor=['#b32525','#343942','#222a32','#8e0e1c','#32373d','#253445','#a33023','#172027','#132130',null,'#2b333c','#1e252f','#2c2329']
const ticks=(g,x,y,r,start,end,color,weight)=>{
 g.beginPath();g.strokeStyle=color;g.lineWidth=weight;g.arc(x,y,r,start,end);g.stroke()
}
const stroke=(g,x,y,x1,y1,color,w)=>{
 g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()
}
const label=(g,s,x,y,size,color=white,bold=550,max=900,alignment='center')=>{
 g.textAlign=alignment;g.fillStyle=color;g.font=bold+' '+size+'px Geist, Arial, sans-serif';g.fillText(String(s),x,y,max)
}
function gradient(g,w,h,first,second){
 const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,first);bg.addColorStop(1,second)
 g.fillStyle=bg;g.fillRect(0,0,w,h)
}
function face(g,id,x,y,r,value,segments,name){
 const center=g.createRadialGradient(x,y,0,x,y,r)
 center.addColorStop(0,'#080c12');center.addColorStop(.64,'#141a22');center.addColorStop(1,gaugeColor[id-6])
 g.fillStyle=center;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
 ticks(g,x,y,r-4,0,tau,'#7a8187',2)
 const arc=Math.PI*1.477,origin=.7615*Math.PI
 for(let j=0;j<=segments*5;j++){
  const start=origin+arc*j/(segments*5),u=Math.cos(start),v=Math.sin(start)
  const major=j%5===0,hot=name==='RPM'&&j>=segments*4
  const ink=hot?'#ff7264':major?white:'#c3c8d0'
  const point=r-(major?22:14)
  stroke(g,x+u*point,y+v*point,x+u*(r-6),y+v*(r-6),ink,major?4.5:2)
  if(major){
   const t=r*(name==='RPM'?.657:.641)
   label(g,Math.round(value*j/(segments*5)),x+u*t,y+v*t+8,name==='RPM'?26:21,ink,620)
  }
 }
 label(g,name==='RPM'?'× 1000':name,x,y+.44*r,16,muted,590)
}
export function makeCluster(cabin,id,display,metric){
 const main=cabin.readout=display(828,318,.72)
 const texture=document.createElement('canvas');texture.width=828;texture.height=318
 const g=texture.getContext('2d',{alpha:false})
 const type=id===14?'electric':id===8||id===11||id>=17?'display':id===10||id===13||id===16?'single':'twin'
 const top=metric?(id===13?500:360):(id===13?300:220)
 gradient(g,828,318,'#0c1017','#020509')
 if(type==='twin'){
  face(g,id,167,161,144,8,8,'RPM')
  face(g,id,661,161,144,top,metric?9:11,metric?'KM/H':'MPH')
 }else if(type==='single'){
  face(g,id,414,159,155,id===13?top:8,id===13?10:8,id===13?(metric?'KM/H':'MPH'):'RPM')
  for(const x of [116,712]){
   ticks(g,x,159,98,.71*Math.PI,2.29*Math.PI,'#576071',4)
   ticks(g,x,159,89,.71*Math.PI,2.29*Math.PI,'#222d39',8)
  }
 }else if(type==='display'){
  const r=134,x=id===8?295:412
  ticks(g,x,162,r,0,tau,'#3b4857',2)
  ticks(g,x,162,r-19,0,tau,'#131d2b',25)
  for(let j=0;j<=40;j++){
   const a=2.49+j*.114,t=j%5===0?28:12
   stroke(g,x+Math.cos(a)*(r-t),162+Math.sin(a)*(r-t),x+Math.cos(a)*r,162+Math.sin(a)*r,j>34?'#ee534b':white,j%5===0?4:2)
  }
  label(g,'× 1000 RPM',x,240,17,muted)
  if(id===8){
   stroke(g,469,67,469,251,'#43546c',2)
   label(g,'DRIVE',528,108,20,muted)
  }else{
   label(g,'DRIVE',128,98,20,muted)
   label(g,'POWER',704,98,20,muted)
  }
 }else{
  gradient(g,828,318,'#182534','#050a12')
  label(g,'P O W E R',685,116,21,muted)
  label(g,'M O D U L   S',148,92,23,ice)
 }
 const cast=g.createLinearGradient(125,0,438,318)
 cast.addColorStop(0,'#9aaec313');cast.addColorStop(.57,'#e7f0fc08');cast.addColorStop(.58,'#e7f0fc00')
 g.fillStyle=cast;g.fillRect(0,0,828,318)
 cabin.cluster={type,texture,top,metric};cabin.needles=[]
 cabin.lastText=-1;cabin.lastScreen=-1
 return main
}
function needle(g,x,y,r,t){
 const a=.7615*Math.PI+1.477*Math.PI*clamp(t)
 g.save();g.translate(x,y);g.rotate(a)
 g.fillStyle='#ff5742';g.beginPath();g.moveTo(-r*.187,5.1);g.lineTo(r*.89,1.8);g.lineTo(r*.89,-1.8);g.lineTo(-r*.187,-5.1);g.fill()
 stroke(g,0,0,r*.83,0,'#ffcab9',1.4)
 g.fillStyle='#262d3a';g.beginPath();g.arc(0,0,12,0,tau);g.fill()
 ticks(g,0,0,11,0,tau,'#85909f',1.9)
 g.restore()
}
function instruments(cabin,d,v){
 const id=d.cfg.car,g=cabin.readout.g
 const {type,texture,top,metric}=cabin.cluster
 const gear=d.parked?'P':d.car.ev?'D':(d.cfg.manual?'M':'D')+d.gear
 const color=faceColor[id-6],unit=metric?'KM/H':'MPH',rpm=d.rpm/8000
 const kW=Math.round((d.load-.17*d.brake)*761)
 const fill=(x,y,w,t,c)=>{
  stroke(g,x,y,x+w,y,'#263647',8)
  stroke(g,x,y,x+w*clamp(t),y,c,8)
 }
 g.drawImage(texture,0,0)
 if(type==='twin'){
  needle(g,167,161,144,rpm);needle(g,661,161,144,v/top)
  label(g,gear,414,101,39,color,600)
  label(g,v,414,188,81,white,630,175)
  label(g,unit,414,228,26,muted)
  fill(352,251,124,rpm,rpm>.87?'#ff6251':ice)
 }else if(type==='single'){
  const t=id===13?v/top:rpm
  needle(g,414,159,155,t)
  label(g,gear,414,292,30,white)
  label(g,v,116,179,68,white,590,152);label(g,unit,116,214,20,muted)
  label(g,id===13?Math.round(d.rpm/10)*10:gear,712,175,48,color,590,144)
  label(g,id===13?'RPM':'DRIVE',712,211,19,muted)
  ticks(g,116,159,89,.71*Math.PI,.71*Math.PI+4.96*clamp(v/top),ice,7)
  ticks(g,712,159,89,.71*Math.PI,.71*Math.PI+4.96*clamp(rpm),'#f46c58',7)
 }else if(type==='display'){
  const x=id===8?295:412
  ticks(g,x,162,111,2.49,2.49+4.56*clamp(rpm),rpm>.86?'#fe4f3e':color,12)
  label(g,v,x,182,80,white,570,147);label(g,unit,x,214,21,muted)
  if(id===8){
   label(g,gear,528,183,58,white)
   label(g,'RPM',679,108,20,muted)
   label(g,Math.round(d.rpm/10)*10,677,177,44,white)
   fill(502,222,238,rpm,ice)
  }else{
   label(g,gear,128,186,63,white)
   label(g,Math.round(d.load*100)+'%',704,181,40,color)
   fill(633,212,143,d.load,ice)
  }
 }else{
  label(g,v,148,186,84,white,570,203);label(g,unit,148,224,22,muted)
  laneScreen(g,d,283,9,288,302)
  label(g,gear,75,152,24,muted)
  label(g,kW+' kW',685,183,43,white,540,190)
  fill(593,220,184,(kW/761+.17)/1.17,ice)
 }
 cabin.readout.upload()
}

function laneScreen(g,d,x,y,w,h){
 g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
 gradient(g,w,h,'#182533','#2a394c')
 const sx=(q,z)=>w*.5+w*q*(.031+.025*z/h)
 for(let i=-2;i<=2;i++){
  g.setLineDash(Math.abs(i)===2?[]:[15,14])
  g.lineDashOffset=-mod(d.s,12)*29/12
  stroke(g,sx(lane(i+1.5),0),0,sx(lane(i+1.5),h),h,Math.abs(i)===2?'#c0cee0':'#87919b',Math.abs(i)===2?2.6:2)
 }
 g.setLineDash([])
 const vehicle=(t,kind)=>{
  const yy=h*(.827-(t.s-d.s)/85)
  if(yy< -20||yy>h+20)return
  const size=(sx(t.x+t.width,yy)-sx(t.x-t.width,yy))*.893
  trafficGlyph(g,sx(t.x,yy),yy,size,kind,t.model)
 }
 for(const t of d.traffic)vehicle(t,t.brake>.1?2:0)
 for(const o of d.remotes||[])if(!o.away&&!o.pending&&!o.stale)vehicle(o,1)
 const yy=.827*h
 g.translate(sx(d.x,yy),yy);g.rotate(d.yaw+d.spin);g.fillStyle='#a8dafe';g.strokeStyle=white;g.lineWidth=2.6
 g.beginPath();g.moveTo(0,-15);g.lineTo(13,11);g.lineTo(0,7);g.lineTo(-13,11);g.closePath();g.fill();g.stroke();g.restore()
}

function consoleScreen(cabin,d){
 const id=d.cfg.car,g=cabin.screen.g,car=specs[id]
 const W=cabin.screen.upload?584:g.canvas.width,H=cabin.screen.upload?296:g.canvas.height
 g.save();g.scale(W/584,H/296)
 gradient(g,584,296,'#17202e','#070c14')
 const region=districts[zone(d.s)]
 const distance=(Math.max(0,d.s-d.start)/(d.cfg.units?1000:1609.344)).toFixed(1)+(d.cfg.units?' km':' mi')
 if(d.parked){
  const carImage=document.querySelectorAll('#cars img')[id]
  cabin.parkedArt=carImage?.naturalWidth>0
  if(cabin.parkedArt)g.drawImage(carImage,0,0,584,287)
  const black=g.createLinearGradient(0,158,0,296)
  black.addColorStop(0,'#070c1400');black.addColorStop(1,'#070c14')
  g.fillStyle=black;g.fillRect(0,158,584,138)
  label(g,car.name,20,270,35,white,560,278,'left')
  label(g,'PARK',559,270,21,ice,510,192,'right')
 }else{
  laneScreen(g,d,0,52,270,244)
  label(g,region,15,34,24,white,590,425,'left')
  label(g,distance,562,34,22,muted,540,158,'right')
  if(!dashboardSong(g,282,56,292,229)){
  label(g,car.name,294,101,29,white,560,267,'left')
  // These clusters already show numeric RPM or power. Use the slower
  // centre screen for lateral acceleration, sampled from the tire model.
  const meter=id===8||id===13||id===14||id>=16
  const lateral=d.lateralG/9.81
  label(g,(meter?'Cornering force':'Engine speed'),294,136,20,muted,530,267,'left')
  label(g,meter?Math.abs(lateral).toFixed(2)+' g':Math.round(d.rpm/10)*10+' RPM',294,199,42,white,610,259,'left')
  const n=meter?clamp(lateral/2,-1,1):clamp(d.rpm/8000)
  for(let k=0;k<26;k++){
   const lit=meter?(n>0?k>=13&&k<13+n*13:k<13&&k>=13+n*13):k/26<n
   g.fillStyle=lit?(k>=22&&!meter?'#f4534b':ice):'#273443'
   g.fillRect(294+k*10,215,7,13)
  }
  if(meter)stroke(g,422,211,422,231,white,2)
  label(g,d.points.toLocaleString('en-US')+' pts',294,268,24,muted,580,247,'left')
  }
 }
 const glass=g.createLinearGradient(70,60,537,269)
 glass.addColorStop(0,'#e7f3ff19');glass.addColorStop(.38,'#e7f3ff09');glass.addColorStop(.383,'#e7f3ff00')
 g.fillStyle=glass;g.fillRect(0,0,584,296)
 g.restore();if(cabin.screen.upload)cabin.screen.upload();else cabin.screen.map.needsUpdate=true
}
export function refreshCabin(cabin,d,v){
 const cheap=d.cfg.quality===1
 const park=!!d.parked
 const changes=cabin.wasParked!==park||d.age<cabin.lastText
 if(!changes&&park){
  if(!cabin.screen||cabin.parkedArt||!(document.querySelectorAll('#cars img')[d.cfg.car]?.naturalWidth>0))return
  consoleScreen(cabin,d);cabin.lastScreen=d.age;return
 }
 cabin.wasParked=park
 if(changes||d.age-cabin.lastText>(cheap?.079:.044)||cabin.lastText<0||v!==cabin.lastV||d.gear!==cabin.lastGear){
  instruments(cabin,d,v);cabin.lastText=d.age;cabin.lastV=v;cabin.lastGear=d.gear
 }
 if(cabin.screen&&(changes||d.age-cabin.lastScreen>(cheap?.157:.087)||cabin.lastScreen<0)&&(!cheap||cabin.lastText!==d.age||changes||d.age-cabin.lastScreen>.2)){
  consoleScreen(cabin,d);cabin.lastScreen=d.age
 }
}
