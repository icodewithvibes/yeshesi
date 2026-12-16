import * as T from './three.js'
import {specs,clamp,approach,underground,districts,zone} from './sim.js'
const pi=Math.PI
// Consolidate stationary fittings by finish. Keep the wheel, pointers and screens independent.
function batch(group){
 const parts=new Map()
 for(const m of group.children.slice()){
  if(!m.isMesh||m.userData.live)continue
  m.updateMatrix()
  const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry
  geo.applyMatrix4(m.matrix)
  if(!parts.has(m.material))parts.set(m.material,[])
  parts.get(m.material).push(geo)
  group.remove(m)
 }
 for(const [mat,list] of parts){
  const g=new T.BufferGeometry()
  for(const k of ['position','normal','uv']){
   let data=new Float32Array(list.reduce((n,p)=>n+p.attributes[k].array.length,0)),j=0
   for(const part of list){let a=part.attributes[k].array;data.set(a,j);j+=a.length}
   g.setAttribute(k,new T.BufferAttribute(data,k==='uv'?2:3))
  }
  group.add(new T.Mesh(g,mat))
 }
}
function display(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 return {g:canvas.getContext('2d'),map,material:new T.MeshBasicMaterial({map})}
}
function dial(mph,rpm){
 const {g,material}=display(384,384)
 g.fillStyle='#060a10';g.fillRect(0,0,384,384);g.translate(192,192)
 g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<=40;i++){
  const a=2.37+i*.117
  g.save();g.rotate(a);g.fillStyle=i>33?'#ff4836':'#deedff';g.fillRect(153,i%5?-1:-3,i%5?13:24,i%5?2:6)
  g.restore()
  if(!(i%5)){
   g.fillStyle=i>=35?'#ff5140':'#e8f2ff';g.font='bold 26px Arial'
   g.fillText(i/5*(rpm?1:mph?25:40),Math.cos(a)*125,Math.sin(a)*125)
  }
 }
 g.fillStyle='#bac6d3';g.font='bold 19px Arial';g.fillText(rpm?'×1000':mph?'MPH':'KM/H',0,111)
 return material
}
export class Cabin{
 constructor(leather,sky){
  this.skyMap=sky
  this.leather=leather;leather.colorSpace=T.SRGBColorSpace
  this.rear=new T.WebGLRenderTarget(448,112)
  this.eye=new T.PerspectiveCamera(70,1,.025,6)
  this.drops=new T.CanvasTexture(document.getElementById('rain'))
  this.drops.generateMipmaps=false;this.drops.minFilter=T.LinearFilter
  this.glass=new T.Scene()
  this.glass.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,transparent:true,uniforms:{water:{value:this.drops}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 st;uniform sampler2D water;void main(){gl_FragColor=texture2D(water,st);}'
  })))
  this.glass.children[0].frustumCulled=false
  this.last=-1;this.lastMirror=-1
 }
 build(d){
  if(this.scene){
   const materials=new Set()
   this.scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();materials.add(m.material)}})
   for(let m of materials){if(m.map&&m.map!==this.rear.texture&&m.map!==this.leather)m.map.dispose();m.dispose()}
  }
  const cfg=d.cfg,id=cfg.car,classic=id===5,truck=id===3||id===6,sport=id===8||id===1||id===4
  const scene=this.scene=new T.Scene(),dash=new T.Group(),wheel=this.wheel=new T.Group(),hood=this.hood=new T.Group()
  scene.add(dash,wheel,hood);this.dash=dash
  const phong=(color,shine=12,specular=0x30343b,map=null)=>new T.MeshPhongMaterial({color,shininess:shine,specular,map,side:T.DoubleSide})
  const black=phong(0x2a2b32,17,0x191b1f),leather=phong(0x7383a1,22,0x333337,this.leather)
  const trim=phong(0x444953,35,0x777c83),metal=phong(0x90959d,48,0xf5f6f9),rubber=phong(0x25272c,6,0x16171a)
  const accent=phong([0x6388bb,0xbd2725,0x9aa9c1,0x776859,0xb43027,0x764524,0x9299a3,0xea5426,0xb32721,0xb22622][id],29)
  const glow=new T.MeshBasicMaterial({color:0xdaebff}),red=new T.MeshBasicMaterial({color:0xff4836})
  this.paint=phong(cfg.bodyColor,57,0xefefff)
  this.paint.onBeforeCompile=shader=>{
   shader.uniforms.bg=this.skyMap
   shader.fragmentShader='uniform sampler2D bg;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 reflected=reflect(-normalize(vViewPosition),normal);
    vec3 skyColor=texture2D(bg,vec2(.5+reflected.x*.41,.36+reflected.y*.65)).rgb;
    outgoingLight+=.33*skyColor*skyColor;
    #include <opaque_fragment>`)
  }
  const mesh=(group,geo,m,x=0,y=0,z=0)=>{
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);group.add(o);return o
  }
  function block(group,m,x,y,z,w,h,l,r=.003){
   if(!r)return mesh(group,new T.BoxGeometry(w,h,l),m,x,y,z)
   const p=new T.Shape(),a=w*.5,b=h*.5
   r=Math.min(r,a,b)
   p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r)
   p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);p.lineTo(-a+r,b)
   p.quadraticCurveTo(-a,b,-a,b-r);p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b)
   const edge=Math.min(.003,l*.25,r*.5)
   return mesh(group,new T.ExtrudeGeometry(p,{depth:l,bevelSegments:2,curveSegments:4,bevelSize:edge,bevelThickness:edge}),m,x,y,z-l/2)
  }
  const ring=(gr,m,x,y,z,r,t)=>mesh(gr,new T.TorusGeometry(r,t,10,68),m,x,y,z)
  const disc=(gr,m,x,y,z,r)=>mesh(gr,new T.CircleGeometry(r,64),m,x,y,z)
  function pipe(gr,m,r,...pts){
   const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
   return mesh(gr,new T.TubeGeometry(path,pts.length*5,r,9),m)
  }
  // Cowl, side glass frames and headliner surround the driver's eye in metres.
  block(dash,black,.315,-.451,-.937,1.94,.47,.399,.096)
  block(dash,leather,.315,-.282,-.932,1.94,.135,.339,.059)
  for(let s of [-1,1]){
   const x=.325+s*.943
   block(dash,black,x,-.416,-.259,.124,.408,1.22,.044)
   pipe(dash,trim,.018,[x,-.235,.15],[x,-.219,-.49],[x,-.179,-.899])
   const frame=[[.325+s*.734,.37,-.34],[.325+s*.794,.212,-.493],[.325+s*.87,-.02,-.732],[.325+s*.922,-.23,-.98]]
   pipe(dash,black,truck?.059:.046,...frame)
   pipe(dash,trim,.012,...frame.map(([a,b,c])=>[a-s*.036,b,c+.017]))
   pipe(dash,rubber,.009,...frame.map(([a,b,c])=>[a+s*.051,b,c]))
  }
  if(id!==4){
   block(dash,black,.32,.455,-.513,1.74,.27,.28,.05)
   pipe(dash,trim,.012,[-.47,.32,-.57],[.25,.337,-.575],[1.09,.313,-.57])
  }
  for(const [y,r,m] of [[-.282,.009,accent],[-.297,.004,metal],[-.311,.005,black]]){
   pipe(dash,m,r,[-.65,y-.015,-.6],[-.39,y,-.613],[.02,y,-.71],[.3,y,-.77],[.62,y+.012,-.76],[1.31,y-.014,-.76])
  }
  for(let i=0;i<98;i++)block(dash,trim,-.57+.015*i,-.241,-.667,.009,.002,.003,0)
  // Arched instrument binnacle with separate chrome bezels and mechanical needles.
  const cx=-.041
  block(dash,black,cx,-.248,-.764,.447,.254,.21,.092)
  pipe(dash,leather,.021,[-.28,-.24,-.661],[-.224,-.154,-.665],[cx,-.123,-.663],[.135,-.154,-.665],[.199,-.24,-.661])
  this.needles=[]
  for(let s of [-1,1]){
   const x=cx+s*.106,y=-.224
   disc(dash,dial(!cfg.units,s<0),x,y,-.65,.08)
   ring(dash,metal,x,y,-.65,.081,.0045);ring(dash,trim,x,y,-.646,.076,.0025)
   const pin=new T.Group();pin.position.set(x,y,-.643);dash.add(pin);this.needles.push(pin)
   block(pin,red,.028,0,0,.082,.0026,.002,0)
   disc(dash,metal,x,y,-.64,.011);disc(dash,black,x,y,-.639,.008)
  }
  const readout=this.readout=display(144,244)
  mesh(dash,new T.PlaneGeometry(.055,.092),readout.material,cx,-.219,-.637)
  // Inset screen, aluminium vent vanes, knurled climate knobs and control bank.
  const consoleGroup=new T.Group();consoleGroup.position.set(.358,-.237,-.641);consoleGroup.rotation.y=-.245
  dash.add(consoleGroup)
  const w=truck?.295:sport?.312:.277,h=truck?.163:.137
  block(consoleGroup,trim,0,0,0,w+.024,h+.023,.048,.016)
  block(consoleGroup,black,0,0,.022,w+.014,h+.016,.013,.013)
  this.screen=display(512,244)
  mesh(consoleGroup,new T.PlaneGeometry(w,h),this.screen.material,0,0,.033)
  function vent(group,x,y,z,width){
   block(group,metal,x,y,z,width,.072,.023,.017)
   block(group,black,x,y,z+.006,width-.006,.066,.02,.015)
   for(let j=-2;j<=2;j++)block(group,trim,x,y+.011*j,z+.019,width-.017,.003,.012,0)
   block(group,metal,x,y,z+.027,.036,.008,.009)
  }
  vent(dash,-.388,-.259,-.626,.155)
  for(let s of [-1,1]){
   vent(consoleGroup,s*.08,-.136,.028,.136)
   ring(consoleGroup,metal,s*.116,-.21,.061,.023,.005);disc(consoleGroup,rubber,s*.116,-.21,.065,.021)
   block(consoleGroup,glow,s*.116,-.195,.066,.002,.009,.001,0)
   block(dash,metal,cx+s*.15,-.261,-.566,.033,.106,.013,.012).rotation.z=-s*.208
   block(dash,black,cx+s*.145,-.232,-.553,.016,.003,.002,0)
   if(s===1)block(dash,black,cx+s*.145,-.232,-.553,.003,.016,.002,0)
   block(dash,rubber,cx+s*.15,-.317,-.574,.175,.028,.026,.009).rotation.z=s*.173
  }
  block(consoleGroup,red,0,-.136,.051,.009,.009,.004,0).rotation.z=.78
  batch(consoleGroup)
  // The steering rack rotates independently of the static paddles.
  wheel.position.set(cx,-.295,-.491);wheel.rotation.order='XYZ';wheel.rotation.x=-.255
  const radius=truck?.186:sport?.168:.177
  ring(wheel,classic?accent:leather,0,0,0,radius,classic?.014:.021)
  ring(wheel,trim,0,0,.012,radius-.016,.0021)
  for(let j=0;j<98;j++){
   let a=j*2*pi/98
   block(wheel,metal,Math.cos(a)*(radius-.017),Math.sin(a)*(radius-.017),.013,.0047,.0012,.0012,0).rotation.z=a+pi*.5
  }
  block(wheel,accent,0,radius,0,.013,.042,.041,.004)
  for(let s of [-1,1]){
   pipe(wheel,rubber,.022,[s*.151,.079,0],[s*(radius-.008),.032,.004],[s*(radius-.006),-.035,0])
   block(wheel,metal,s*.104,-.006,.003,.122,.049,.02,.015).rotation.z=s*.21
   block(wheel,black,s*.109,0,.012,.101,.043,.02,.012).rotation.z=s*.21
   for(let j=0;j<3;j++){
    block(wheel,trim,s*(.088+.021*j),.002+j*.004,.024,.018,.016,.007)
    block(wheel,glow,s*(.088+.021*j),.002+j*.004,.029,.007,.0014,.001,0)
   }
   block(wheel,trim,s*.032,-.106,0,.022,.133,.02).rotation.z=s*.22
  }
  block(wheel,leather,0,-.009,.016,.15,.122,.058,.045)
  ring(wheel,metal,0,0,.05,.029,.002)
  disc(wheel,black,0,0,.051,.028)
  for(let j=-1;j<=1;j++)block(wheel,metal,.009*j,0,.053,.005,.029,.003,0).rotation.z=-.48
  // Live rear image sits on a physical mirror in the cabin and follows head movement.
  const mirror=new T.Group();dash.add(mirror);mirror.position.set(.262,.244,-.548);mirror.rotation.y=-.178
  block(mirror,rubber,0,.066,-.051,.038,.119,.045,.011)
  block(mirror,trim,0,0,0,.292,.087,.038,.018)
  block(mirror,black,0,0,.017,.286,.081,.018,.016)
  mesh(mirror,new T.PlaneGeometry(.263,.064),new T.MeshBasicMaterial({map:this.rear.texture}),0,0,.033)
  batch(mirror)
  const bonnet=mesh(hood,new T.SphereGeometry(1,44,16),this.paint,.319,-.463,-1.642)
  bonnet.scale.set(.99,.172,.83)
  for(let s of [-1,1])pipe(hood,this.paint,.029,[.32+s*.689,-.362,-1.987],[.32+s*.598,-.321,-1.51],[.32+s*.42,-.326,-1.015])
  batch(dash);batch(wheel);batch(hood)
  this.sky=new T.HemisphereLight(0xd2e6ff,0x9299b7,1.25)
  this.key=new T.DirectionalLight(0xffebdc,2);this.key.position.set(-1,2,1)
  scene.add(this.sky,this.key)
  this.last=id;this.units=cfg.units;this.lastText=-1
 }
 instruments(d){
  const cfg=d.cfg,v=Math.round(d.v*(cfg.units?3.6:2.23694))
  if(d.age-this.lastText<.066&&d.age>=this.lastText&&v===this.lastV)return
  this.lastText=d.age;this.lastV=v
  const a=this.readout.g,b=this.screen.g
  a.fillStyle='#080c12';a.fillRect(0,0,144,244);a.textAlign='center'
  a.font='bold 72px Arial';a.fillStyle='#f7fbff';a.fillText(v,72,158)
  a.font='bold 26px Arial';a.fillStyle='#a4bcd4';a.fillText(cfg.units?'KM/H':'MPH',72,198)
  a.fillStyle='#ff6446';a.font='bold 52px Arial';a.fillText((cfg.manual?'M':'D')+d.gear,72,65)
  this.readout.map.needsUpdate=true
  if(d.age-this.lastScreen<.16&&d.age>=this.lastScreen)return
  this.lastScreen=d.age
  b.fillStyle='#0d131b';b.fillRect(0,0,512,244)
  b.fillStyle='#dce5ed';b.font='bold 24px Arial';b.fillText(specs[cfg.car].name.toUpperCase(),24,38)
  b.fillStyle='#aabbcf';b.font='18px Arial';b.fillText('PACIFIC  LOOP',349,37)
  for(let i=0;i<38;i++){b.fillStyle=i>d.rpm/209?'#282f3c':i>30?'#ff563f':'#c6d6ec';b.fillRect(23+i*12.34,74,8,32)}
  b.fillStyle='#f6faff';b.font='bold 29px Arial';b.fillText(Math.round(d.rpm/10)*10+' RPM',25,149)
  b.fillText((Math.max(0,d.s-d.start)/1000).toFixed(2)+' KM',335,149)
  b.fillStyle='#1e2939';b.fillRect(0,175,512,69);b.fillStyle='#eff4ff';b.font='bold 21px Arial'
  b.fillText('↑    '+districts[zone(d.s)],26,214);b.fillText(d.points+' PTS',341,214)
  this.screen.map.needsUpdate=true
 }
 draw(r,d,view,dt){
  const cfg=d.cfg
  if(this.last!==cfg.car||this.units!==cfg.units)this.build(d)
  const cockpit=view===1,eye=this.eye
  this.dash.visible=this.wheel.visible=cockpit
  this.paint.color.setHex(cfg.bodyColor)
  this.hood.position.set(cockpit?0:-.32,cockpit?-.16:-.109,cockpit?0:.53)
  const tube=underground(d.s),day=cfg.light===2
  const light=tube?1.55:day?2.33:cfg.light===1?.91:1.42
  this.sky.intensity=approach(this.sky.intensity,light,12,dt)
  this.key.color.setHex(tube?0xffae72:0xc7ddff)
  this.key.intensity=light*(1.17+.64*Math.cos(d.s*pi/(tube?4:12)))
  this.key.position.z=1.45+Math.sin(d.s*pi/12)*1.35
  this.wheel.rotation.z=-d.steer*1.13-d.yaw*.5-d.spin*.68
  this.needles[0].rotation.z=-2.37-4.68*d.rpm/8000
  this.needles[1].rotation.z=-2.37-4.68*d.v/89
  const aspect=innerWidth/innerHeight
  eye.aspect=aspect;eye.fov=(cockpit?70:60)+Math.max(0,1.42-aspect)*20+d.v*.022;eye.updateProjectionMatrix()
  eye.position.set(d.roll*.6+d.kick*.36+d.look*.07,d.pitch*.39+d.shake*.009*Math.sin(d.age*61),.032*d.load-.042*d.brake+d.pitch*.58)
  eye.rotation.set(-.037+d.pitch*.41,-d.look*.47-d.yaw*.24-d.spin*.26,d.roll*.39+d.kick*.32,'YXZ')
  if(cockpit)this.instruments(d)
  r.autoClear=false
  if(this.rain?.visible){
   if(this.stamp!==this.rain.time){this.drops.needsUpdate=true;this.stamp=this.rain.time}
   r.render(this.glass,eye)
  }
  r.clearDepth();r.render(this.scene,eye);r.autoClear=true
 }
}
