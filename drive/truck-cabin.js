import * as T from './three.js'
import {clamp,districts,zone,lane,mod} from './sim.js'
import {dashboardSong} from './radio.js'
import {trafficGlyph} from './radar.js'

// Driver's eye at the origin. Creases, seams and luminaires are constructed
// in the same space as the steering shaft and windscreen. No dashboard image.
export function truckCabin(cabin,tools){
 const {dash,hood,wheel}=cabin
 const {phong,grain,black,trim,grip,metal,rubber,glow,mesh,block,pipe,display,batch}=tools
 const ivory=grain(phong(0xdddcd6,11,0x171b22),cabin.trimMaps.ceramic,4.1)
 const satin=phong(0x191b1f,39,0x4e5157)
 const leather=grain(phong(0x777b86,17,0x24282c),cabin.trimMaps.hide,3.2)
 const ice=new T.MeshBasicMaterial({color:0x85bfff})
 const edge=new T.MeshBasicMaterial({color:0x39567d})
 ice.side=edge.side=T.DoubleSide
 const seam=new T.MeshBasicMaterial({color:0x5d6066})
 function facet(group,m,...pts){
  const geometry=new T.BufferGeometry(),pos=[],uv=[]
  for(let i=2;i<pts.length;i++)for(const p of [pts[0],pts[i-1],pts[i]]){
   pos.push(...p);uv.push(p[0],p[1])
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  return mesh(group,geometry,m)
 }
 function fold(group,a,b,mats){
  for(let i=0;i<mats.length;i++)facet(group,mats[i],a[i],b[i],b[i+1],a[i+1])
 }
 const c=.38
 // Broad upper pad, deeply recessed vent, illuminated reveal and faceted fascia.
 const section=(x,reach=0)=>[
  [x,-.31,-1.69],[x,-.199,-1.02],[x,-.194,-.809+reach],[x,-.203,-.778+reach],
  [x,-.22,-.767+reach],[x,-.226,-.812+reach],[x,-.252,-.805+reach],
  [x,-.253,-.783+reach],[x,-.256,-.779+reach],[x,-.261,-.782+reach],
  [x,-.308,-.704+reach],[x,-.41,-.775+reach],[x,-.425,-.774+reach],[x,-.66,-.788+reach]
 ]
 const cross=[[-.595,-.032],[-.456,0],[.379,0],[1.227,0],[1.352,-.032]]
 for(let i=1;i<cross.length;i++)fold(dash,section(...cross[i-1]),section(...cross[i]),
  [black,leather,leather,black,trim,satin,edge,ice,edge,ivory,ivory,rubber,black])
 block(dash,black,c,-.437,-.863,1.83,.441,.085,0)
 block(dash,rubber,c,-.236,-.791,1.804,.004,.022,0)
 block(dash,grip,c,-.236,-1.187,1.634,.017,.311,0)
 block(dash,trim,c,-.211,-1.084,1.692,.005,.021,0)
 block(dash,satin,c,-.208,-1.073,1.67,.004,.023,0)
 for(let i=0;i<85;i++)block(dash,black,-.451+i*.0197,-.206,-1.074,.003,.004,.014,0)
 // Tilt the folded door cards inboard, with a diagonal break under each tweeter.
 block(dash,edge,c,-.248,-.77,1.769,.008,.003,0)
 block(dash,ice,c,-.246,-.766,1.771,.003,.003,0)
 for(const side of [-1,1]){
  const at=(w,y,z)=>[c+side*w,y,z]
  const door=z=>[at(.987,-.149,z),at(.926,-.148,z),at(.898,-.188,z),at(.895,-.219,z),
   at(.894,-.223,z),at(.894,-.226,z),at(.895,-.231,z),at(.871,-.345,z),at(.854,-.357,z),
   at(.851,-.37,z),at(.844,-.39,z),at(.842,-.638,z)]
  const fore=door(-.841),aft=door(.21)
  for(const a of [fore[3],fore[4],fore[5],fore[6]])a[1]-=.032
  fore[7][0]-=side*.067
  fold(dash,fore,aft,[black,leather,leather,edge,ice,edge,ivory,black,satin,rubber,black])
  facet(dash,ivory,fore[6],at(.895,-.237,-.316),at(.871,-.343,-.34),fore[7])
  block(dash,black,c+side*.87,-.384,-.401,.057,.049,.484,.012)
  block(dash,metal,c+side*.84,-.361,-.332,.005,.005,.125,0)
  // One long inclined pillar, two seals and the fixed triangular front window.
  const start=at(.772,.438,-.296),end=at(.975,-.282,-1.442)
  const aPillar=(dx,dz)=>[start,end].map(([x,y,z])=>[x+side*dx,y,z+dz])
  fold(dash,aPillar(.038,.029),aPillar(-.051,.029),[black])
  fold(dash,aPillar(-.051,.029),aPillar(-.064,-.023),[leather])
  fold(dash,aPillar(-.064,-.023),aPillar(-.048,-.056),[trim])
  fold(dash,aPillar(-.048,-.056),aPillar(.051,-.038),[rubber])
  pipe(dash,rubber,.009,...aPillar(.028,.041))
  pipe(dash,trim,.004,...aPillar(-.054,.02))
  pipe(dash,rubber,.012,at(.949,-.194,-.726),at(.908,-.02,-.734),at(.836,.184,-.737))
  facet(dash,satin,at(.952,-.213,-1.342),at(.929,-.193,-.758),at(.907,-.062,-.837))
  facet(dash,black,at(.946,-.163,-1.32),at(.966,-.172,-.796),at(.871,-.254,-.728),at(.811,-.24,-1.34))
  block(dash,grip,c+side*.93,-.194,-.815,.034,.139,.114,.023)
  block(dash,rubber,c+side*.902,-.213,-.804,.021,.104,.107,.006)
 }
 block(dash,black,c,.474,-.424,1.785,.231,.24,.053)
 block(dash,rubber,c,.363,-.484,1.769,.036,.063,.017)
 block(dash,leather,-.044,.395,-.505,.452,.107,.056,.019)
 block(dash,black,c,.339,-.566,.178,.18,.17,.025)
 // Tablet and cantilever pedestal, facing slightly upward toward the driver's eyes.
 const tablet=new T.Group()
 tablet.position.set(c,-.235,-.666);tablet.rotation.set(-.084,-.108,0)
 dash.add(tablet)
 block(dash,rubber,c,-.254,-.744,.089,.061,.112,.015)
 block(tablet,trim,0,0,-.008,.421,.265,.019,.015)
 block(tablet,satin,0,0,.003,.42,.263,.007,.014)
 cabin.screen=display(672,404)
 mesh(tablet,new T.PlaneGeometry(.404,.243),cabin.screen.material,0,0,.009)
 batch(tablet)
 cabin.needles=[];cabin.readout=null
 // Anti-glare glass at the windshield edge. The mirrors remain live in this view.
 const mirror=new T.Group();dash.add(mirror)
 mirror.position.set(.283,.216,-.556);mirror.rotation.y=-.191
 block(mirror,black,0,.066,-.042,.042,.12,.036,.008)
 block(mirror,trim,0,0,-.008,.266,.079,.024,.014)
 block(mirror,rubber,0,0,.009,.265,.076,.015,.012)
 mesh(mirror,new T.PlaneGeometry(.256,.064),cabin.rearMaterial(),0,0,.022)
 batch(mirror)
 // A folded hood plane follows the same slope as the outside panel. It responds
 // to impact through the shared deformation material.
 const hoodPoint=(x,z)=>[x,.333*(z+1.8)-.251,z]
 // Include the cowl under the camera so the bottom of a wide view is covered.
 fold(hood,[-.63,1.39].map(x=>[x,-.187,-1.105]),[-.546,1.307].map(x=>hoodPoint(x,-1.33)),[black])
 fold(hood,[-.546,1.307].map(x=>hoodPoint(x,-1.33)),[-.565,1.329].map(x=>hoodPoint(x,-2.568)),[cabin.paint])
 for(const s of [-1,1]){
  facet(hood,cabin.paint,hoodPoint(c+s*.94,-2.568),hoodPoint(c+s*.62,-2.68),hoodPoint(c,-2.7),hoodPoint(c,-2.568))
 }
 // Sculpted closed rim. The upper and lower rails are deliberately flat.
 const hub=-.056
 wheel.position.set(hub,-.263,-.539);wheel.rotation.x=-.223
 block(dash,black,hub,-.312,-.666,.131,.101,.214,.042)
 const outline=[[-.074,.131],[0,.132],[.074,.131],[.115,.12],[.151,.086],[.167,.026],
  [.168,-.046],[.154,-.096],[.115,-.126],[.054,-.13],[0,-.13],[-.054,-.13],[-.115,-.126],
  [-.154,-.096],[-.168,-.046],[-.167,.026],[-.151,.086],[-.115,.12]]
 const loop=new T.CatmullRomCurve3(outline.map(([x,y])=>new T.Vector3(x,y,.005-.04*y)),true)
 mesh(wheel,new T.TubeGeometry(loop,100,.0187,12,true),leather)
 const stitch=new T.CatmullRomCurve3(outline.map(([x,y])=>new T.Vector3(.918*x,.893*y,.0183-.037*y)),true)
 mesh(wheel,new T.TubeGeometry(stitch,82,.0011,5,true),seam)
 for(const s of [-1,1]){
  pipe(wheel,grip,.0207,[s*.151,.082,.001],[s*.166,.038,.003],[s*.168,-.038,.008],[s*.158,-.081,.009])
  pipe(wheel,satin,.008,[s*.159,-.022,.013],[s*.138,-.034,.017],[s*.083,-.069,.017],[s*.051,-.111,.018])
  pipe(wheel,trim,.0021,[s*.153,-.02,.022],[s*.121,-.035,.026],[s*.079,-.074,.026],[s*.05,-.11,.025])
  // Touch surfaces with an inset scroll wheel, knurl, and quiet backlit icons.
  block(wheel,black,s*.101,.009,.007,.123,.061,.026,.016).rotation.z=s*.113
  block(wheel,satin,s*.103,.011,.021,.099,.048,.009,.013).rotation.z=s*.103
  const roller=mesh(wheel,new T.CylinderGeometry(.009,.009,.019,16),trim,s*.108,.012,.025)
  roller.rotation.z=Math.PI/2
  for(let j=-3;j<=3;j++)block(wheel,rubber,s*.108,.012+.002*j,.034-.00031*j*j,.018,.0008,.0005,0)
  for(let a of [-1,1]){
   const x=s*(.108+a*.021),y=.013+a*.002
   for(let b of [-1,1])block(wheel,glow,x,y+b*.0011,.029,.004,.00099,.0008,0).rotation.z=-b*a*s*.68
  }
  // Faceted lower return, narrow satin chamfer and inset central pad.
  const center=(x,y,z)=>[s*x,y,z]
  const inner=[[0,.042,.046],[.061,.042,.044],[.065,.034,.044],[.044,-.075,.043],[.037,-.082,.043],[0,-.082,.043]]
  const mid=inner.map(([x,y,z])=>center(x,y,z))
  const edge=inner.map(([x,y,z])=>center(1.134*x,1.092*y,z-.011))
  const back=inner.map(([x,y,z])=>center(1.158*x,1.14*y,.002))
  facet(wheel,black,...mid)
  fold(wheel,mid,edge,Array(5).fill(leather));fold(wheel,edge,back,Array(5).fill(trim))
  block(wheel,satin,s*.031,-.099,.019,.041,.046,.017,.005).rotation.z=-s*.087
  block(wheel,trim,s*.03,-.11,.029,.041,.002,.002,0)
  block(wheel,metal,s*.014,.009,.048,.031,.00205,.001,0).rotation.z=-s*.28
  block(wheel,metal,s*.014,-.001,.048,.031,.00205,.001,0).rotation.z=-s*.44
 }
}

// A live instrument display, drawn to one texture at a bounded update rate.
// Its traffic markers share the HUD atlas, with a longer vertical projection.
export function truckInstruments(cabin,d,v){
 const {cfg}=d
 if(d.age-cabin.lastScreen<(cfg.quality===1?.097:.066)&&d.age>=cabin.lastScreen&&v===cabin.lastV)return
 if(d.age-cabin.lastScreen<.039&&d.age>=cabin.lastScreen)return
 cabin.lastScreen=d.age;cabin.lastV=v
 const g=cabin.screen.g
 const text=(msg,x,y,size,color='#f3f6fb',weight=500,max=300)=>{
  g.fillStyle=color;g.font=weight+' '+size+'px Geist, Arial, sans-serif';g.fillText(msg,x,y,max)
 }
 g.fillStyle='#121921';g.fillRect(0,0,672,404);g.textAlign='left'
 const top=g.createLinearGradient(0,0,0,354)
 top.addColorStop(0,'#1b2532');top.addColorStop(1,'#111821')
 g.fillStyle=top;g.fillRect(0,0,276,354)
 text(d.parked?'P':'D',23,40,24,'#e9f3ff',640)
 text('AWD',56,40,18,'#9fadc1')
 const speed=String(v)
 text(speed,18,155,122,'#f5f8fc',520,235)
 text(cfg.units?'km/h':'mph',28,192,24,'#b0c3db')
 const kw=Math.round(630*(d.load-.17*d.brake))
 text(kw+' kW',24,273,31,'#f7faff',550,217)
 g.fillStyle='#39414d';g.fillRect(26,288,223,6)
 g.fillStyle='#b7d7f8';g.fillRect(59,288,190*kw/630,6)
 g.fillStyle='#e7f3ff';g.fillRect(58,284,2,14)
 text(kw<0?'Regen':'Power',24,326,19,'#bac8d7')
 // Align each simulated vehicle to metres, not to its target lane index.
 g.save();g.beginPath();g.rect(276,0,396,354);g.clip()
 const shade=g.createLinearGradient(0,0,0,354)
 shade.addColorStop(0,'#182331');shade.addColorStop(1,'#304054')
 g.fillStyle=shade;g.fillRect(276,0,396,354)
 const road=(x,y)=>474+x*(14.9+y*.028)
 for(let i=-2;i<=2;i++){
  const edge=Math.abs(i)===2
  g.beginPath();g.lineWidth=edge?3:2;g.strokeStyle=edge?'#9eb1c7':'#778b9f'
  g.setLineDash(edge?[]:[19,21]);g.lineDashOffset=-mod(d.s,12)*40/12
  g.moveTo(road(lane(1.5+i),55),55);g.lineTo(road(lane(1.5+i),354),354);g.stroke()
 }
 g.setLineDash([])
 const marker=(t,friend)=>{
  const gap=t.s-d.s,y=286-gap*2.74
  if(y<44||y>376)return
  const w=t.width*(41+y*.077)
  trafficGlyph(g,road(t.x,y),y,w,friend?1:t.brake>.1?2:0,t.model)
 }
 for(const t of d.traffic)marker(t,false)
 for(const o of d.remotes||[])if(!o.away&&!o.pending&&!o.stale)marker(o,true)
 g.translate(road(d.x,286),286);g.rotate(d.yaw+d.spin)
 g.beginPath();g.moveTo(0,-20);g.lineTo(-18,14);g.lineTo(0,10);g.lineTo(18,14);g.closePath()
 g.fillStyle='#8bd8ff';g.strokeStyle='white';g.lineWidth=3;g.fill();g.stroke()
 g.restore()
 g.fillStyle='#0d151fe8';g.fillRect(276,0,396,56)
 text(districts[zone(d.s)],295,35,20,'#f2f5fc',540,356)
 g.fillStyle='#0b1018';g.fillRect(0,354,672,50)
 text('Kybertruck',22,386,21,'#dee9fa',580,202)
 text(d.points.toLocaleString()+' pts',294,386,21,'#d6e4f9',500,179)
 g.textAlign='right'
 text((Math.max(0,d.s-d.start)/(cfg.units?1000:1609.344)).toFixed(1)+(cfg.units?' km':' mi'),648,386,21,'#d6e4f9',500,148)
 if(!d.parked)dashboardSong(g,290,62,366,272)
 const glass=g.createLinearGradient(0,0,672,404)
 glass.addColorStop(0,'#ddecff1f');glass.addColorStop(.435,'#ddecff05');glass.addColorStop(.439,'#ddecff00')
 g.fillStyle=glass;g.fillRect(0,0,672,404)
 cabin.screen.map.needsUpdate=true
}
