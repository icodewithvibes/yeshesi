import {trimArray,trimSurface,groupFinishes,paintFinishes} from './cabin-surfaces.js'
import {roadCabin} from './interiors.js'
import {dashboardSong} from './radio.js'
import {refreshCabin} from './interior-instruments.js'
import {truckCabin,truckInstruments} from './truck-cabin.js'
import {badge} from './marks.js'
import {dent} from './contact.js'
import * as T from './three.js'
import {specs,clamp,approach,districts,zone} from './sim.js'
const pi=Math.PI
// Consolidate stationary fittings by finish. Keep the wheel, pointers and screens independent.
function batch(group,indexed=false,shadeFootwell=false,surface=null){
 const parts=new Map()
 for(const m of group.children.slice()){
  if(!m.isMesh||m.userData.live)continue
  m.updateMatrix()
  const geo=!indexed&&m.geometry.index?m.geometry.toNonIndexed():m.geometry
  geo.applyMatrix4(m.matrix)
  // Trim tiles are mapped in metres, independent of the size of each part.
  const repeat=m.material.userData.scale
  if(repeat){
   const {position:p,uv}=geo.attributes
   for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    uv.setXY(i,(p.getX(i)+z*.41)*repeat,(p.getY(i)-z*.75)*repeat)
   }
  }
  if(!parts.has(m.material))parts.set(m.material,[])
  parts.get(m.material).push(geo)
  group.remove(m)
 }
 const layers=surface?groupFinishes(parts,surface):null
 for(const [mat,list] of parts){
  const g=new T.BufferGeometry()
  for(const k of ['position','normal','uv']){
   let data=new Float32Array(list.reduce((n,p)=>n+p.attributes[k].array.length,0)),j=0
   for(const part of list){let a=part.attributes[k].array;data.set(a,j);j+=a.length}
   g.setAttribute(k,new T.BufferAttribute(data,k==='uv'?2:3))
  }
  if(indexed){
   // Swept panels and rims reuse their edge loops. Preserve shared vertices
   // when batching them together with non-indexed vent and switch mouldings.
   const ArrayType=g.attributes.position.count>65535?Uint32Array:Uint16Array
   const faces=new ArrayType(list.reduce((n,p)=>n+(p.index?.count??p.attributes.position.count),0))
   let start=0,j=0
   for(const p of list){
    if(p.index)for(const i of p.index.array)faces[j++]=start+i
    else for(let k=0;k<p.attributes.position.count;k++)faces[j++]=start+k
    start+=p.attributes.position.count
   }
   g.setIndex(new T.BufferAttribute(faces,1))
  }
  if(shadeFootwell&&mat.isMeshPhongMaterial){
   // Bake indirect shadow below the cowl and under the steering column.
   // It costs one interpolated attribute and no extra lights or texture reads.
   const p=g.attributes.position,colors=new Uint8Array(p.count*3)
   mat.vertexColors=true
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    const fall=clamp((-y-.277)*4.2)
    const side=clamp((Math.abs(x-.363)-.17)*4.1)
    const depth=clamp((.59+z)*3)
    const seat=clamp((.283-Math.abs(x+.041))*4)*clamp((-y-.29)*6)
    const shade=255*(1.-.74*fall*(.69+.31*side)*(1.-.29*depth))*(1.-.36*seat)
    colors.fill(Math.round(shade),j*3,j*3+3)
   }
   g.setAttribute('color',new T.BufferAttribute(colors,3,true))
  }
  if(mat===surface?.material)paintFinishes(g,layers,surface.seat)
  group.add(new T.Mesh(g,mat))
 }
}
function display(w,h,stream=0){
 if(stream){
  // Keep the dashboard on the compositor. Reading the entire canvas
  // back to JavaScript stalls the frame that updates a gauge.
  const canvas=document.createElement('canvas')
  canvas.width=Math.round(w*stream);canvas.height=Math.round(h*stream)
  const g=canvas.getContext('2d',{alpha:false})
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false
  map.minFilter=map.magFilter=T.LinearFilter
  function upload(){map.needsUpdate=true}
  g.scale(canvas.width/w,canvas.height/h)
  return {g,map,upload,material:new T.MeshBasicMaterial({map})}
 }
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 return {g:canvas.getContext('2d'),map,material:new T.MeshBasicMaterial({map})}
}
// Bake the weave, perforations and brushed alloy once. Mipmaps keep them
// stable around the steering rim when the driver's head moves.
function swatch(type,atlas,layer){
 const c=document.createElement('canvas');c.width=c.height=256
 const g=c.getContext('2d'),pixels=g.createImageData(256,256)
 let seed=23934
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  seed=(seed*16807)%2147483647
  const grain=seed/2147483647-.5
  const u=(x+y)%16,v=(x-y+256)%16
  let l
  if(type==='weave')l=58+((u<8)===(v<8)?u:v)%8*6+grain*14
  if(type==='brushed')l=167+12*Math.cos(y*5.55)+9*Math.cos(y*1.9)+grain*38
  if(type==='grip'){
   const r=Math.hypot(u-8,v-8)
   l=r<3?19:r<4?130:76+grain*37
  }
  if(type==='hide')l=76+grain*37+8*Math.sin(x*.32+Math.sin(y*.8)*3.2)
  if(type==='ceramic')l=202+grain*9
  if(type==='walnut')l=111+16*Math.sin(y*.45+Math.sin(x*.05)*1.4)+grain*28
  const j=4*(y*256+x)
  pixels.data[j]=l;pixels.data[j+1]=l;pixels.data[j+2]=l;pixels.data[j+3]=255
 }
 for(let y=0;y<256;y++)atlas.set(pixels.data.subarray(y*1024,(y+1)*1024),(256*layer+255-y)*1024)
 g.putImageData(pixels,0,0)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping
 map.anisotropy=2
 return map
}
function dial(mph,rpm,classic,sport){
 const {g,material}=display(384,384)
 const face=g.createRadialGradient(174,149,16,192,192,192)
 face.addColorStop(0,classic?'#494442':sport?'#303946':'#232e3a');face.addColorStop(.73,'#0b1019');face.addColorStop(1,'#010206')
 g.fillStyle=face;g.fillRect(0,0,384,384);g.translate(192,192)
 g.strokeStyle=classic?'#cac1b6':sport?'#e74a33':'#8995a5'
 g.lineWidth=4;g.beginPath();g.arc(0,0,181,2.37,7.06);g.stroke()
 g.strokeStyle='#3c4751';g.lineWidth=2;g.beginPath();g.arc(0,0,97,2.37,7.06);g.stroke()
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
// A collimated speed readout sits just above the lower driver-side glass.
// In automatic mode it appears before a steering spoke crosses the gauges
// and stays through a direction change. No texture upload while it is hidden.
function speedGlass(pane,d,dt){
 const option=d.cfg.projection
 if(d.age<pane.clock||d.parked){pane.until=-1;pane.opacity=0}
 pane.clock=d.age
 if(Math.abs(d.steer)>.27&&d.v>3)pane.until=d.age+.8
 const wanted=!d.parked&&(option===1||(!option&&d.age<pane.until))
 const amount=option===2?0:approach(pane.opacity,+wanted,wanted?24:7,dt)
 const on=pane.mesh.visible=amount>.018
 pane.opacity=amount
 if(!on)return
 pane.material.opacity=amount*.93
 const metric=d.cfg.units,speed=Math.round(d.v*(metric?3.6:2.23694))
 if(speed===pane.speed&&metric===pane.metric)return
 pane.speed=speed;pane.metric=metric
 const g=pane.g
 g.clearRect(0,0,360,126)
 g.save();g.translate(198,89);g.transform(1,0,-.12,1,0,0)
 g.shadowBlur=8;g.shadowColor='rgba(4,15,22,.96)'
 g.textAlign='right';g.font='550 87px Geist, Arial'
 g.fillStyle='#f0faff';g.fillText(speed,0,0,181)
 g.textAlign='left';g.font='620 30px Geist, Arial'
 g.fillStyle='#dff3ff';g.fillText(metric?'KM/H':'MPH',12,-1,118)
 const cast=g.createLinearGradient(-178,0,126,0)
 cast.addColorStop(0,'#d8e9ff00');cast.addColorStop(.52,'#d8efffeb');cast.addColorStop(1,'#ccedff00')
 g.fillStyle=cast;g.fillRect(-178,12,304,3)
 g.restore();pane.map.needsUpdate=true
}
export class Cabin{
 constructor(leather,sky){
  this.skyMap=sky
  this.roadLight={value:new T.Vector4()}
  this.exposure={value:new T.Vector2()}
  this.halogen=new T.Color(0xffb879)
  this.skylight=new T.Color(0xc7ddff)
  this.trimArray=trimArray(this,swatch)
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
 rearMaterial(){
  return new T.ShaderMaterial({
   // The road pass already supplies display RGB. A basic material would
   // apply the display curve twice and leave the rear view milky at dusk.
   uniforms:{rear:{value:this.rear.texture},route:this.roadLight},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 st;
    uniform sampler2D rear;uniform vec4 route;
    void main(){
     vec3 c=texture2D(rear,st).rgb;
     // In a small mirror the broad reflected band can reuse the upper
     // part of the rear image. Leave lanes and following cars readable.
     float road=(1.-smoothstep(.18,.555,st.y))*(1.-smoothstep(.28,.51,abs(st.x-.5)));
     float ripple=sin(162.*st.y+2.*sin(6.*st.x)+.89*route.x);
     vec3 gleam=texture2D(rear,vec2(st.x+.0031*ripple,.953-st.y*.719+.018*ripple)).rgb;
     c+=road*route.w*((.33+.057*ripple)*gleam-.371*c);
     vec2 q=st-.5;
     c*=vec3(.904,.958,1.)*(1.04-.39*dot(q,q));
     gl_FragColor=vec4(c+vec3(.016,.019,.023),1.);
    }`
  })
 }
 build(d){
  if(this.scene){
   const materials=new Set()
   this.scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();materials.add(m.material)}})
   for(let m of materials){if(m.map&&m.map!==this.rear.texture&&m.map!==this.leather&&!Object.values(this.trimMaps).includes(m.map))m.map.dispose();m.dispose()}
  }
  const cfg=d.cfg,id=cfg.car,classic=id===5,truck=id===15||id===3||id===6,sport=id>=16||id===13||id===10||id===8||id===1||id===4
  const scene=this.scene=new T.Scene(),dash=new T.Group(),wheel=this.wheel=new T.Group(),hood=this.hood=new T.Group()
  scene.add(dash,wheel,hood);this.dash=dash
  const phong=(color,shine=12,specular=0x30343b,map=null)=>new T.MeshPhongMaterial({color,shininess:shine,specular,map,side:T.DoubleSide})
  const black=phong(0x2a2b32,17,0x191b1f),leather=phong(0x7383a1,22,0x333337,this.leather)
  const trim=phong(0x444953,35,0x777c83),metal=phong(0x90959d,48,0xf5f6f9),rubber=phong(0x25272c,6,0x16171a)
  const accent=phong([0x6388bb,0xbd2725,0x9aa9c1,0x776859,0xb43027,0x764524,0x9299a3,0xea5426,0xb32721,0xb22622,0x809eb6,0xb6b9be,0xf9a458,0x6a86b8,0xcdced1,0xa1aab7,0xc9c1ae,0x3d6c9d,0xac2326][id],29)
  const muscle=id===7||id===9,wood=classic||id===3
  function grain(mat,map,scale){
   mat.map=map;mat.userData.scale=scale
   return mat
  }
  grain(black,this.trimMaps.hide,4.1);black.color.setHex(0x898b93)
  grain(leather,this.leather,3.9);leather.color.setHex(0x898fa1)
  grain(metal,this.trimMaps.brushed,4)
  const grip=grain(phong(0x999ca4,24,0x48484b),this.trimMaps.grip,6.6)
  const fascia=grain(phong(wood?0xc48d68:0xa5acb4,31,0x59606a),wood?this.trimMaps.walnut:this.trimMaps.weave,4.8)
  const thread=new T.MeshBasicMaterial({color:muscle||sport?0xc65445:0x9ca5af})
  const glow=new T.MeshBasicMaterial({color:0xdaebff}),red=new T.MeshBasicMaterial({color:0xff4836})
  this.paint=phong(cfg.bodyColor,57,0xefefff)
  this.crush={value:new T.Vector2()}
  this.paint.onBeforeCompile=shader=>{
   shader.uniforms.bends=this.crush
   shader.vertexShader='uniform vec2 bends; varying vec3 bonnetPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    float depth=mix(bends.x,bends.y,smoothstep(-.02,.66,position.x))*smoothstep(1.33,2.23,-position.z);
    transformed.y+=depth*(.18+.068*sin(18.*position.z+position.x*6.)+.041*sin(14.*position.x));
    transformed.z+=depth*.21;
    bonnetPoint=(modelMatrix*vec4(transformed,1.)).xyz;`)
   shader.uniforms.bg=this.skyMap
   shader.uniforms.roadLight=this.roadLight
   shader.uniforms.exposure=this.exposure
   shader.fragmentShader='uniform sampler2D bg; uniform vec4 roadLight; uniform vec2 exposure; varying vec3 bonnetPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    // The near-field hood has its own camera. Transform back to road
    // coordinates so a head turn can't take the ceiling lights with it.
    vec3 reflected=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
    float tube=roadLight.z;
    float wetness=roadLight.w;
    vec3 skyColor=texture2D(bg,vec2(.5+reflected.x*.41,.36+reflected.y*.65)).rgb;
    vec3 lamp=mix(vec3(.81,.88,1.),vec3(1.,.617,.338),tube);
    float distanceZ=roadLight.x-bonnetPoint.z;
    float along=roadLight.y+bonnetPoint.x;
    // Intersect both sets of lights, then crossfade through the portal.
    vec2 height=vec2(7.41,4.48)/max(.14,reflected.y);
    vec2 dx=abs(along+reflected.x*height)-vec2(6.55,6.87);
    vec2 dz=mod(distanceZ-reflected.z*height+vec2(12.,0.),vec2(24.,8.))-vec2(12.,4.);
    vec2 halo=1./(1.+dx*dx*.49+dz*dz*vec2(.413,.199));
    vec2 filament=1./(1.+dx*dx*12.+dz*dz*vec2(12.,1.31));
    vec2 light=halo*.118+filament*.79;
    float spark=mix(light.x*(1.-exposure.y),light.y,tube)*smoothstep(.13,.35,reflected.y);
    vec3 roof=mix(.33*skyColor*skyColor*exposure.x,vec3(.057,.034,.018),tube);
    outgoingLight+=roof+lamp*spark*(.74+.46*wetness);
    if(wetness>.01){
     vec2 cells=bonnetPoint.xz*vec2(119.,93.);
     vec2 ip=floor(cells),j=fract(ip*vec2(.1031,.1030));
     j+=dot(j,j.yx+33.33);
     vec2 h=fract(j*vec2(j.y+.29,j.x+.51));
     vec2 offset=fract(cells)-.22-.56*h;
     float bead=(1.-smoothstep(.001,.036,dot(offset,offset)))*smoothstep(.58,.98,h.y);
     outgoingLight+=bead*wetness*(roof*.6+lamp*(.055+spark));
    }
    #include <opaque_fragment>`)
  }
  const mesh=(group,geo,m,x=0,y=0,z=0)=>{
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);group.add(o);return o
  }
  const coachbuilt=id>=6
  function block(group,m,x,y,z,w,h,l,r=.003){
   if(!r)return mesh(group,new T.BoxGeometry(w,h,l),m,x,y,z)
   const p=new T.Shape(),a=w*.5,b=h*.5
   r=Math.min(r,a,b)
   p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r)
   p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);p.lineTo(-a+r,b)
   p.quadraticCurveTo(-a,b,-a,b-r);p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b)
   const edge=Math.min(.003,l*.25,r*.5)
   return mesh(group,new T.ExtrudeGeometry(p,{depth:l,bevelSegments:coachbuilt&&r<.012?1:2,curveSegments:coachbuilt&&r<.009?2:4,bevelSize:edge,bevelThickness:edge}),m,x,y,z-l/2)
  }
  const ring=(gr,m,x,y,z,r,t)=>mesh(gr,new T.TorusGeometry(r,t,coachbuilt?7:10,coachbuilt?(r<.022?24:52):68),m,x,y,z)
  const disc=(gr,m,x,y,z,r)=>mesh(gr,new T.CircleGeometry(r,coachbuilt&&r<.022?24:64),m,x,y,z)
  function pipe(gr,m,r,...pts){
   const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
   return mesh(gr,new T.TubeGeometry(path,coachbuilt?Math.max(6,(pts.length-1)*4):pts.length*5,r,coachbuilt&&r<.008?5:9),m)
  }
  this.lastScreen=-1;this.wasParked=null;this.parkedArt=false;this.screen=null;this.hideKey=null;this.seatMaterial=null;this.cluster=null
  if(id===15){
   truckCabin(this,{phong,grain,black,trim,grip,metal,rubber,glow,mesh,block,pipe,display,batch})
  }else if(id>=6){
   roadCabin(this,id,cfg,{phong,grain,black,leather,trim,grip,metal,rubber,fascia,accent,glow,red,mesh,block,pipe,display,ring,disc})
  }else{
  // Cowl, side glass frames and headliner surround the driver's eye in metres.
  block(dash,black,.315,-.451,-.937,1.94,.47,.399,.096)
  block(dash,leather,.315,-.282,-.932,1.94,.135,.339,.059)
  // Sculpted instrument rail with a recessed passenger-side trim insert.
  block(dash,fascia,.84,-.302,-.722,1.016,.124,.074,.028)
  block(dash,fascia,-.453,-.287,-.676,.32,.163,.052,.028)
  pipe(dash,leather,.037,[-.597,-.224,-.687],[-.304,-.209,-.693],[.26,-.21,-.717],[.767,-.214,-.694],[1.22,-.239,-.668])
  pipe(dash,metal,.002,[.512,-.252,-.67],[.89,-.248,-.673],[1.23,-.27,-.666])
  for(let j=0;j<149;j++){
   const x=-.57+j*.012
   if(x<-.278||x>.5)block(dash,thread,x,-.209-.018*x*x,-.654,.007,.0015,.0016,0)
  }
  for(let s of [-1,1]){
   const x=.325+s*.943
   block(dash,black,x,-.416,-.259,.124,.408,1.22,.044)
   pipe(dash,trim,.018,[x,-.235,.15],[x,-.219,-.49],[x,-.179,-.899])
   const frame=[[.325+s*.734,.37,-.34],[.325+s*.794,.212,-.493],[.325+s*.87,-.02,-.732],[.325+s*.922,-.23,-.98]]
   pipe(dash,black,truck?.054:.043,...frame)
   pipe(dash,fascia,.028,[x-s*.067,-.29,.07],[x-s*.079,-.265,-.31],[x-s*.082,-.259,-.574],[x-s*.109,-.27,-.692])
   pipe(dash,accent,.003,[x-s*.095,-.28,.07],[x-s*.105,-.25,-.329],[x-s*.116,-.244,-.626])
   pipe(dash,metal,.007,[x-s*.076,-.266,-.367],[x-s*.108,-.259,-.433],[x-s*.092,-.266,-.54])
   const tweeter=mesh(dash,new T.SphereGeometry(1,16,8),grip,x-s*.097,-.188,-.773)
   tweeter.scale.set(.056,.039,.089)
   pipe(dash,trim,.012,...frame.map(([a,b,c])=>[a-s*.036,b,c+.017]))
   pipe(dash,rubber,.009,...frame.map(([a,b,c])=>[a+s*.051,b,c]))
  }
  if(id!==4){
   block(dash,black,.32,.475,-.513,1.74,.27,.28,.05)
   block(dash,rubber,-.052,.359,-.536,.393,.093,.08,.024)
   block(dash,trim,-.052,.317,-.532,.316,.004,.043,.002)
   block(dash,black,.247,.367,-.604,.178,.136,.161,.031)
   for(const x of [-.24,.133])block(dash,metal,x,.333,-.512,.019,.02,.03,.004)
   pipe(dash,trim,.012,[-.47,.32,-.57],[.25,.337,-.575],[1.09,.313,-.57])
  }
  for(const [y,r,m] of [[-.282,.009,accent],[-.297,.004,metal],[-.311,.005,black]]){
   pipe(dash,m,r,[-.65,y-.015,-.6],[-.39,y,-.613],[.02,y,-.71],[.3,y,-.77],[.62,y+.012,-.76],[1.31,y-.014,-.76])
  }

  // Arched instrument binnacle with separate chrome bezels and mechanical needles.
  const cx=-.041
  block(dash,black,cx,-.248,-.764,.447,.254,.21,.092)
  if(!muscle&&!classic)pipe(dash,leather,.021,[-.28,-.24,-.661],[-.224,-.154,-.665],[cx,-.123,-.663],[.135,-.154,-.665],[.199,-.24,-.661])
  this.needles=[]
  for(let s of [-1,1]){
   const x=cx+s*.106,y=-.224
   if(muscle||classic){
    ring(dash,fascia,x,y,-.666,.094,.011)
    ring(dash,metal,x,y,-.654,.089,.002)
   }
   disc(dash,dial(!cfg.units,s<0,classic,sport),x,y,-.65,.08)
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
  consoleGroup.position.set(truck?.366:sport?.33:.347,truck?-.229:classic?-.254:-.224,truck?-.643:-.631)
  consoleGroup.rotation.y=sport?-.46:truck?-.125:-.263
  const w=truck?.289:sport?.27:classic?.246:.286,h=truck?.185:sport?.142:classic?.116:.148
  block(consoleGroup,fascia,0,-.106,-.019,w+.077,h+.27,.079,.038)
  for(const s of [-1,1]){
   pipe(consoleGroup,metal,.004,[s*(w*.5+.029),h*.5,-.003],[s*(w*.5+.029),-.108,.025],[s*.144,-.26,.066])
   pipe(consoleGroup,accent,.0025,[s*(w*.5+.034),h*.48,.001],[s*(w*.5+.034),-.109,.027],[s*.15,-.26,.066])
  }
  block(consoleGroup,trim,0,0,0,w+.024,h+.023,.048,.016)
  block(consoleGroup,black,0,0,.022,w+.014,h+.016,.013,.013)
  this.screen=display(512,244)
  mesh(consoleGroup,new T.PlaneGeometry(w,h),this.screen.material,0,0,.033)
  function vent(group,x,y,z,width){
   if(sport||classic){
    for(const side of [-1,1]){
     const a=x+side*.032
     disc(group,black,a,y,z+.011,.03)
     ring(group,metal,a,y,z+.018,.029,.0032)
     ring(group,trim,a,y,z+.016,.025,.0025)
     for(let n=0;n<8;n++){
      const t=n*pi/4
      block(group,trim,a+.014*Math.sin(t),y+.014*Math.cos(t),z+.018,.0026,.02,.005,0).rotation.z=-t
     }
     disc(group,metal,a,y,z+.023,.006)
    }
    return
   }
   block(group,metal,x,y,z,width,.072,.023,.017)
   block(group,black,x,y,z+.006,width-.006,.066,.02,.015)
   for(let j=-2;j<=2;j++)block(group,trim,x,y+.011*j,z+.019,width-.017,.003,.012,0)
   block(group,metal,x,y,z+.027,.036,.008,.009)
  }
  vent(dash,-.388,-.259,-.626,.155)
  for(let s of [-1,1]){
   vent(consoleGroup,s*.08,truck?-.15:classic?-.113:-.136,.028,.136)
   ring(consoleGroup,metal,s*.116,-.21,.061,.023,.005);disc(consoleGroup,rubber,s*.116,-.21,.065,.021)
   block(consoleGroup,glow,s*.116,-.195,.066,.002,.009,.001,0)
   block(dash,metal,cx+s*.15,-.261,-.566,.033,.106,.013,.012).rotation.z=-s*.208
   block(dash,black,cx+s*.145,-.232,-.553,.016,.003,.002,0)
   if(s===1)block(dash,black,cx+s*.145,-.232,-.553,.003,.016,.002,0)
   block(dash,rubber,cx+s*.15,-.317,-.574,.175,.028,.026,.009).rotation.z=s*.173
  }
  for(let j=-2;j<=2;j++){
   block(consoleGroup,trim,j*.031,-.202,.056,.027,.022,.012,.003)
   block(consoleGroup,glow,j*.031,-.197,.063,.009,.0017,.002,0)
  }
  block(consoleGroup,red,0,truck?-.15:classic?-.113:-.136,.051,.009,.009,.004,0).rotation.z=.78
  batch(consoleGroup)
  // The steering rack rotates independently of the static paddles.
  wheel.position.set(cx,-.295,-.491);wheel.rotation.order='XYZ';wheel.rotation.x=-.255
  const radius=truck?.186:sport?.168:.177
  const rim=ring(wheel,classic?fascia:grip,0,0,0,radius,classic?.014:.021)
  if(sport){
   const a=rim.geometry.attributes.position
   for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)*(.89+.11*Math.abs(a.getX(i)/radius)))
   rim.geometry.computeVertexNormals()
  }
  if(!sport)ring(wheel,trim,0,0,.012,radius-.016,.0021)
  for(let j=0;j<98;j++){
   let a=j*2*pi/98
   block(wheel,thread,Math.cos(a)*(radius-.014),Math.sin(a)*(radius-.014)*(sport?.89+.11*Math.abs(Math.cos(a)):1),.016,.006,.0015,.0015,0).rotation.z=a+pi*.5
  }
  if(!classic)block(wheel,accent,0,radius*(sport?.89:1),0,.013,.042,.041,.004)
  for(let s of [-1,1]){
   if(!classic)pipe(wheel,grip,.023,[s*.151,.079,0],[s*(radius-.008),.032,.004],[s*(radius-.006),-.035,0])
   block(wheel,metal,s*.104,-.006,.003,.122,.049,.02,.015).rotation.z=s*.21
   block(wheel,black,s*.109,0,.012,.101,.043,.02,.012).rotation.z=s*.21
   for(let j=0;j<3;j++){
    block(wheel,trim,s*(.088+.021*j),.002+j*.004,.024,.018,.016,.007)
    block(wheel,glow,s*(.088+.021*j),.002+j*.004,.029,.007,.0014,.001,0)
   }
   block(wheel,trim,s*.032,-.106,0,.022,.133,.02).rotation.z=s*.22
  }
  block(wheel,metal,0,-.01,.011,.158,.126,.048,.048)
  block(wheel,grip,0,-.009,.016,.15,.122,.058,.045)
  ring(wheel,metal,0,0,.05,.029,.002)
  disc(wheel,black,0,0,.051,.028)
  const mark=display(192,192)
  badge(mark.g,id,192)
  mark.material.transparent=true
  mesh(wheel,new T.PlaneGeometry(.042,.042),mark.material,0,0,.053)
  // Live rear image sits on a physical mirror in the cabin and follows head movement.
  const mirror=new T.Group();dash.add(mirror);mirror.position.set(.262,.244,-.548);mirror.rotation.y=-.178
  block(mirror,rubber,0,.066,-.051,.038,.119,.045,.011)
  block(mirror,trim,0,0,0,.292,.087,.038,.018)
  block(mirror,black,0,0,.017,.286,.081,.018,.016)
  mesh(mirror,new T.PlaneGeometry(.263,.064),this.rearMaterial(),0,0,.033)
  batch(mirror)
  const bonnet=mesh(hood,new T.SphereGeometry(1,44,16),this.paint,.319,-.463,-1.642)
  bonnet.scale.set(.99,.172,.83)
  for(let s of [-1,1])pipe(hood,this.paint,.029,[.32+s*.689,-.362,-1.987],[.32+s*.598,-.321,-1.51],[.32+s*.42,-.326,-1.015])
  }
  const finish=trimSurface(this)
  batch(dash,coachbuilt,coachbuilt&&id!==15,finish);batch(wheel,coachbuilt,false,finish);batch(hood,coachbuilt)
  // Material instances are shared between the wheel and stationary pieces.
  // Supply a white vertex tint to fittings outside the footwell.
  if(coachbuilt&&id!==15){
   for(const child of [...wheel.children,...hood.children]){
    if(child.isMesh&&child.material.vertexColors&&!child.geometry.attributes.color){
     const white=new Uint8Array(child.geometry.attributes.position.count*3).fill(255)
     child.geometry.setAttribute('color',new T.BufferAttribute(white,3,true))
    }
   }
  }
  this.projection=null
  if(coachbuilt){
   const pane=this.projection=display(360,126)
   pane.material.transparent=true;pane.material.depthWrite=false
   pane.mesh=mesh(scene,new T.PlaneGeometry(.249,.087),pane.material,-.373,-.136,-1.37)
   pane.mesh.visible=false
   Object.assign(pane,{until:-1,opacity:0,clock:-1})
  }
  this.sky=new T.HemisphereLight(0xd2e6ff,0x9299b7,1.25)
  this.key=new T.DirectionalLight(0xffebdc,2);this.key.position.set(-1,2,1)
  scene.add(this.sky,this.key)
  this.last=id;this.units=cfg.units;this.lastText=-1
 }
 instruments(d){
  const cfg=d.cfg,v=Math.round(d.v*(cfg.units?3.6:2.23694))
  if(cfg.car===15)return truckInstruments(this,d,v)
  if(this.cluster)return refreshCabin(this,d,v)
  if(d.age-this.lastText<.066&&d.age>=this.lastText&&v===this.lastV)return
  this.lastText=d.age;this.lastV=v
  const a=this.readout.g,b=this.screen.g
  const accent=['#9cbef4','#ff9185','#a9ccff','#c2d3da','#ffe2b2','#ebbf8c','#b1caff','#f7b295','#fba898','#efb0ad','#9dc8f4','#ecf5fa','#ffc168','#aaddff','#e8f3fb','#acbace','#f4f5fa','#b7ceea','#c7cee1'][cfg.car]
  const gradient=a.createLinearGradient(0,0,0,244)
  gradient.addColorStop(0,'#202b3a');gradient.addColorStop(1,'#06090d')
  a.fillStyle=gradient;a.fillRect(0,0,144,244);a.textAlign='center'
  a.font='bold 75px Arial';a.fillStyle='#f7fbff';a.fillText(v,72,146,143)
  a.font='bold 23px Arial';a.fillStyle='#a4bcd4';a.fillText(cfg.units?'KM/H':'MPH',72,178)
  a.fillStyle=accent;a.font='bold 48px Arial';a.fillText(d.car.ev?'EV':(cfg.manual?'M':'D')+d.gear,72,60)
  for(let i=0;i<15;i++){a.fillStyle=i>d.rpm/515?'#283243':i>12?'#ee6856':accent;a.fillRect(6+i*9,207,6,17)}
  this.readout.map.needsUpdate=true
  if(d.age-this.lastScreen<(cfg.quality===1?.113:.075)&&d.age>=this.lastScreen)return
  this.lastScreen=d.age
  b.fillStyle='#0a1019';b.fillRect(0,0,512,244)
  b.fillStyle='#152132';b.fillRect(0,0,512,49)
  b.textAlign='left';b.fillStyle='#edf3fc';b.font='bold 24px Arial';b.fillText(districts[zone(d.s)],18,33,294)
  b.fillStyle=accent;b.font='bold 20px Arial';b.textAlign='right';b.fillText((Math.max(0,d.s-d.start)/1000).toFixed(2)+' KM',490,33)
  // Lane view is tied to actual traffic positions. Keep the nearest 70 metres in view.
  b.save();b.beginPath();b.rect(0,50,231,194);b.clip()
  b.fillStyle='#1d2939';b.fillRect(0,50,232,194)
  const roadX=(x,y)=>114+x*(5.6+y*.033)+Math.sin(d.s*.006)*.001*(y-198)**2
  for(let i=-2;i<=2;i++){
   b.beginPath();b.lineWidth=i===2||i===-2?5:2.5;b.strokeStyle=Math.abs(i)===2?'#b0c8e4':'#6d819a'
   b.setLineDash(Math.abs(i)===2?[]:[14,11]);b.lineDashOffset=-d.s*2.25
   for(let y=46;y<260;y+=12)b.lineTo(roadX(3.98*i,y),y)
   b.stroke()
  }
  const marker=(x,s,color)=>{
   const y=198-(s-d.s)*2.25
   if(y<45||y>252)return
   const w=8+y*.044
   b.fillStyle=color;b.beginPath();b.roundRect(roadX(x,y)-w/2,y-w*.78,w,w*1.56,4);b.fill()
  }
  for(const t of d.traffic)marker(t.x,t.s,t.brake?'#ed7266':'#8396ac')
  for(const o of d.remotes||[])if(!o.away&&!o.pending&&!o.stale)marker(o.x,o.s,'#8eb9ff')
  marker(d.x,d.s,'white');b.restore()
  b.textAlign='left';b.fillStyle='#b4c7df';b.font='bold 20px Arial'
  b.fillText(specs[cfg.car].name.toUpperCase(),252,85,242)
  b.fillStyle='#f0f5fa';b.font='bold 40px Arial'
  b.fillText(d.car.ev?Math.round((d.load-d.brake*.17)*(cfg.car===14?761:630))+' kW':Math.round(d.rpm/10)*10+' RPM',252,137,236)
  for(let i=0;i<27;i++){
   b.fillStyle=i>d.rpm/286?'#263243':i>22?'#ee6856':accent
   b.fillRect(253+i*8.8,155,6,19)
  }
  b.fillStyle=accent;b.font='bold 24px Arial';b.fillText(d.points.toLocaleString()+' PTS',252,217,226)
  dashboardSong(b,237,52,274,190)
  const glass=b.createLinearGradient(0,0,512,244)
  glass.addColorStop(0,'#f7fcff1c');glass.addColorStop(.48,'#c9e0ff09');glass.addColorStop(.49,'#c9e0ff00')
  b.fillStyle=glass;b.fillRect(0,0,512,244)

  this.screen.map.needsUpdate=true
 }
 draw(r,d,view,dt,previewPan=null,previewZoom=1,previewRaise=0){
  const cfg=d.cfg
  if(this.last!==cfg.car||this.units!==cfg.units)this.build(d)
  const cockpit=view===1,eye=this.eye
  this.dash.visible=this.wheel.visible=cockpit
  this.crush.value.set(dent(d.damage,0),dent(d.damage,1))
  this.paint.color.setHex(cfg.bodyColor)
  if(this.seatMaterial&&this.hideKey!==cfg.upholstery){
   this.hideKey=cfg.upholstery
   this.seatMaterial.color.setHex(cfg.upholstery>=0?cfg.upholstery:this.seatMaterial.userData.factory)
  }
  if(cfg.car===15)this.hood.position.set(cockpit?0:-.38,cockpit?-.204:-.144,cockpit?0:.971)
  else this.hood.position.set(cockpit?0:-.32,cockpit?-.16:-.109,cockpit?0:.53)
  const day=cfg.light===2,travel=(d.s%3456+3456)%3456
  const q=d.parked?0:clamp((297-Math.abs(travel%1728-864))/18)
  const tube=q*q*(3-2*q)
  const exterior=d.parked?2.19:(day?2.33:cfg.light===1?.91:1.42)*(cfg.wet===4?.77:1)
  const light=exterior+tube*(1.44-exterior)
  this.roadLight.value.set(travel,d.x,tube,d.parked||!cfg.wet?0:cfg.wet===3?.34:cfg.wet===1?.75:1)
  this.exposure.value.set(exterior/1.48,day||d.parked?1:0)
  this.sky.intensity=approach(this.sky.intensity,light,12,dt)
  this.key.color.lerpColors(this.skylight,this.halogen,tube)
  const street=Math.cos(travel*pi/12),overhead=Math.cos((travel-4)*pi/4)
  this.key.intensity=d.parked?3.14:light*(1.17+(day?.08:.39)*street*(1-tube)+.186*overhead*tube)
  this.key.position.z=1.45+Math.sin(travel*pi/12)*(.94-.56*tube)
  this.key.position.x=d.parked?1.16:1.36*Math.sin(travel*pi/24)
  this.wheel.rotation.z=-d.steer*1.13-d.yaw*.5-d.spin*.68
  if(this.needles.length){
   this.needles[0].rotation.z=-2.37-4.68*d.rpm/8000
   this.needles[1].rotation.z=-2.37-4.68*d.v/89
  }
  const aspect=innerWidth/innerHeight
  eye.aspect=aspect;eye.fov=(cockpit?70:60)+Math.max(0,1.42-aspect)*20+d.v*.022;eye.updateProjectionMatrix()
  const m=this.motion??1
  eye.position.set(d.roll*.6+d.look*.07+m*(d.kick*.39-.088*d.pushX),d.pitch*.39+d.bounce*.36*m,
   .032*d.load-.042*d.brake+d.pitch*.58+.11*m*d.pushZ)
  eye.rotation.set(-.037+d.pitch*.41,-d.look*.47-d.yaw*.24-d.spin*.26-m*d.pushRoll*.061,d.roll*.39+m*d.kick*.32,'YXZ')
  if(previewPan!==null){
   eye.rotation.x=-.219
   eye.position.z+=.069
   eye.position.y+=.027
   eye.rotation.y=-previewPan*1.3
   eye.position.x=previewPan*.177;eye.position.y+=previewRaise*.35
   eye.fov*=previewZoom;eye.updateProjectionMatrix()
  }
  if(cockpit)this.instruments(d)
  if(this.projection){
   if(cockpit)speedGlass(this.projection,d,dt)
   else this.projection.mesh.visible=false
  }
  r.autoClear=false
  if(this.rain?.visible){
   if(this.stamp!==this.rain.time){
    // Canvas dimensions can change on rotation or when quality is changed.
    // WebGL2 immutable texture storage cannot take a larger sub-image.
    const {width,height}=this.drops.image
    if(width!==this.rainWidth||height!==this.rainHeight){
     this.drops.dispose();this.rainWidth=width;this.rainHeight=height
    }
    this.drops.needsUpdate=true;this.stamp=this.rain.time
   }
   r.render(this.glass,eye)
  }
  r.clearDepth();r.render(this.scene,eye);r.autoClear=true
 }
}
