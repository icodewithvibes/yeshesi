import {roadBasis} from './headlights.js'
import {reflectionPass} from './pacing.js'
import {express,streetVertex,foliage} from './express.js'
import {silhouette} from './silhouette.js'
import {Distant} from './distant.js'
import {fitted} from './fitment.js'
import {roadSilhouette} from './road-cars.js'
import {pickup,distantPickup} from './pickup.js'
import {Trails} from './trails.js'
import {dent} from './contact.js'
import {Impact} from './impact.js'
import {paintMarks,ready} from './marks.js'
import {shoulder} from './roadside.js'
import {studio} from './studio.js'
import {background,block,towerAds} from './city.js'
import {Installation} from './installation.js'
import {VinylShelf} from './vinyl.js'
import {readShell,buildHero,chaseOrder,profile,outlets} from './garage.js'
import * as T from './three.js'
import {Batch,palette} from './mesh.js'
import {mod,zone,random,clamp,approach} from './sim.js'
import {Footprints} from './footprints.js'
import {Cabin} from './cabin.js'
import {Lens} from './lens.js'
import {horizon,farIndex} from './horizon.js'
import {vert,frag} from './shaders.js'

function drawing(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
 return new T.CanvasTexture(c)
}
function highway(mat,idx,glow,detail){
 const light=new Batch(),glass=new Batch(),leaves=new Batch(),b=new Batch(),start=idx*96,area=zone(start),tube=area===1||area===4
 const r=random(700+idx*7381),steel=0x778798,white=0xfff7e2
 for(let i=0;i<4;i++){
  const z=-24*i,t=z-12,number=idx*4+i
  for(let j=0;j<4;j++){
   const p=b.uv.length
   b.floor(0,0,z-j*6-3,17.1,6,0xffffff,1)
   for(let m=p;m<p+8;m+=2)b.uv[m]=b.uv[m]*17.1-8.55
  }
  for(const s of [-1,1]){
   const x=s*8.64
   shoulder(b,s,z,number,area,light,glass)
   if(tube){
    // Chamfered vault, recessed service bays, panel seams and utility trays.
    const arc=(a,k)=>[s*(6.02+2.44*Math.cos(a)),3.31+2.24*Math.sin(a),k]
    for(let a=0;a<7;a++){
     const u=a*Math.PI/14,v=(a+1)*Math.PI/14
     b.quad(arc(u,z),arc(v,z),arc(v,z-24),arc(u,z-24),0xe9e1d4,2)
     for(const dz of [0,12])b.bar(arc(u,z-dz),arc(v,z-dz),.072,0x555658,2)
    }
    for(let y of [2.84,3.06,3.22])b.bar([s*8.33,y,z],[s*8.33,y,z-24],.046,steel,5)
    for(let j=0;j<6;j++){
     b.box(s*8.379,2.19,z-4*j,.14,2.7,.048,0x414448)
     b.box(s*8.274,1.08,z-4*j,.15,.063,.44,0xe7f1ff,12)
    }
    b.box(x,3.48,t,.32,5.2,24,0xffebdb,3)
    b.box(x*.979,1.69,t,.084,.24,24,area===1?0xab562b:0x32798e)
    b.box(x*.981,4.94,t,.14,.47,24,0x544d49)
    b.box(6.89*s,5.45,t,.39,.185,24,0x554e50)
    for(let j=0;j<3;j++){
     b.box(6.87*s,5.34,z-4-j*8,.29,.079,5.9,white,12)
     light.face(6.87*s,5.27,z-1-j*8,1.55,.75,0xffc47b,7)
    }
    if(number%4===2){
     b.box(s*8.328,1.39,t,.13,2.78,1.79,0x222727)
     b.box(s*8.294,3,t,.212,.41,1.15,0xa3e7e6,12)
    }
   }else{
    b.bar([x,.92,z],[x,7.51,z],.074,steel)
    b.bar([x,7.51,z],[6.76*s,8.34,z],.063,steel)
    b.box(6.55*s,8.32,z,.97,.116,.41,steel)
    b.box(6.55*s,8.246,z,.94,.075,.379,0x151e27)
    for(let lens of [-1,1])b.box((6.55+.212*lens)*s,8.2,z,.38,.032,.306,area===2||area===0?0xffe2b8:0xe2eeff,12)
    b.box(x,.998,z,.23,.34,.26,0x313845)
    b.box(x,1.159,z,.192,.052,.21,0xffbf7a,12)
    light.face(6.55*s,8.2,z+.19,5.7,3.52,area===2||area===0?0xffc38a:0xc9deff,7)
    light.face(6.55*s,8.2,z+.2,3.55,.51,0xfff2de,7)
    if(area===2){
     for(let h=0;h<3;h++)b.bar([x,1.12+h*.23,z],[x,1.12+h*.23,z-24],.034,steel)
     if(number%8===0){
      b.box(s*9.88,14,z,1.76,43,3,0xe1dad6,2)
      b.box(s*9.88,14,z+1.509,.37,41,.038,0xb4d8ff,12)
      for(let a=1;a<6;a++)for(const sign of [-1,1])
       b.bar([s*9.47,32-a*.93,z],[s*9.02,.981,z+sign*17*a],.074,0xabbad2)
      light.face(s*9.88,35.81,z,1.3,.66,0xff3322,7)
     }
    }else if(area===5){
     b.box(s*9.43,1.47,t,1,3.96,24,0x99a8ba,2)
     for(let a=0;a<6;a++){
      let h=9+r()*15,px=s*(15+r()*19),pz=z-a*4
      const id=44+Math.floor(r()*3)
      for(let j=0;j<3;j++){
       const angle=j*Math.PI/3+.18*r(),x=h*.27*Math.cos(angle),y=h*.27*Math.sin(angle)
       leaves.quad([px-x,0,pz-y],[px+x,0,pz+y],[px+x,h,pz+y],[px-x,h,pz-y],0xffffff,id)
      }
     }
    }else if(area===0){
     // The expressway sits above the city. Leave long sightlines toward
     // the viaduct and break the left edge with banks of trees.
     if((number+(s===1?2:0))%5===0)block(b,r,s,t,false,number,light)
     else if(number%4!==3)background(b,r,s,t,number,light)
     if(s<0){
      for(let j=0;j<3;j++){
       const X=-16-r()*10,Y=9.7+r()*7.43,Z=z-j*8-r()*4
       const id=44+((number+j)%5===0?2:(number+j)%2)
       leaves.quad([X,-1,Z],[X,-1,Z-Y*.74],[X,Y,Z-Y*.74],[X,Y,Z],0xe3ecf5,id)
       leaves.quad([X-Y*.38,-1,Z-3],[X+Y*.38,-1,Z-3],[X+Y*.38,Y,Z-3],[X-Y*.38,Y,Z-3],0xe3ecf5,id)
      }
     }
    }else if(area===3){
     block(b,r,s,t,area===3,number,light)
    }else background(b,r,s,t,number,light)
   }
  }
  if(tube){
   b.box(0,5.98,t,18,.84,24,0x67615d,2)
   for(let j=-2;j<=2;j++)b.box(j*1.29,5.52,t,.087,.097,24,0x444244)
   if(number%24===0){
    b.box(0,8,z-.85,27,5,1.72,0xb6c0c9,2)
    b.box(0,10.66,z-.71,28,.39,2.65,steel)
    b.box(0,5.61,z+.16,18.2,.24,.58,0x333b44)
    for(const s of [-1,1]){
     b.box(10.94*s,2.73,z-.62,4.85,5.68,1.55,0x9eacb2,2)
     for(let k=0;k<8;k++)b.box(s*(9.05+k*.59),5.07,z+.23,.18,10.36,.32,0x78828b,2)
     for(let k=0;k<3;k++)b.box(s*8.73,2.5+k*.48,z+.39,.17,.24,.18,0xeff5ff,12)
     b.box(s*5.1,8.35,z+.13,6.27,1.92,.22,0x31383e)
     for(let k=0;k<7;k++)b.box(s*5.1,7.57+k*.252,z+.27,6.14,.082,.23,steel)
    }
    for(let k=-1.5;k<=1.5;k++){
     b.box(k*3.98,6.32,z+.34,1.08,.78,.2,0x070e13)
     for(const sign of [-1,1])b.bar([k*3.98,6.11,z+.48],[k*3.98+sign*.31,6.48,z+.48],.049,0x9effee,12,5)
    }
   }
  }else if(area===2&&number%8===0){
   b.box(0,25,z,19,1.7,2.8,0xe2dcd6,2)
   b.box(0,15,z,19,.86,2.8,steel)
  }else if(area!==0&&area!==2&&number%12===9){
   b.box(0,7.97,t,120,1.8,13,0xc3c5c6,2)
   for(let j=0;j<5;j++)b.box(0,6.75,t-5+j*2.5,97,.65,.64,0x576371)
   for(let s of [-1,1])b.box(s*12,2,t,2,11,7,0xcfcfcf,2)
   b.box(0,9,t,95,.52,13.2,0x8998a2)
  }
  if((area===0?number%24===17:number%12===3)&&!tube){
   b.box(0,6.93,t,18,.28,.31,steel)
   for(const s of [-1,1])b.box(s*8.62,3.5,t,.24,7,.36,steel)
   b.box(0,6.96,t,10.62,2.13,.16,0x202b35)
   b.face(0,6.96,t+.172,10.59,2.10,0xffffff,50+area)
   for(let j=-3;j<=3;j++)b.box(j*1.53,5.83,t+.38,.59,.054,.35,white,12)
  }
 }
 // Translucent details go over the completely drawn skyline, including
 // the delayed sky. Keep all beacon glows in the additive batch.
 const mesh=b.mesh(mat)
 if(leaves.p.length){
  const trees=leaves.mesh(detail);trees.renderOrder=0;mesh.add(trees)
 }
 if(glass.p.length){
  const panes=glass.mesh(detail);panes.renderOrder=2;mesh.add(panes)
 }
 if(light.p.length){
  const flares=light.mesh(glow);flares.renderOrder=1100;mesh.add(flares)
 }
 return mesh
}
function farCar(mat,model){
 if(fitted[model])return roadSilhouette(mat,model)
 const b=new Batch(),[L,axle,W,belt,h]=profile[model]
 if(model===15){distantPickup(b);return b.mesh(mat)}
 const tall=model===3||model===6||model===11,open=model===4,roof=[1.35,1.16,1.44,1.78,1.24,1.31,1.73,1.33,1.24,1.48,1.29,1.47,1.37,1.212,1.426,1.786][model]
 // Tapered sills, glasshouse, roof and lamp signatures remain distinct in the distance.
 const row=(z,w,y)=>[[-w*.87,.15,z],[-w,.36,z],[-w,y-.067,z],[-.87*w,y,z],[.87*w,y,z],[w,y-.067,z],[w,.36,z],[w*.87,.15,z]]
 const rows=[row(-L,W*.82,belt*.78),row(-axle,W,belt*.95),row(.23,W*.99,belt),row(axle,W,belt),row(L,W*.9,belt*.91)]
 function bridge(a,c,k){for(let j=0;j<a.length-1;j++)b.quad(a[j],a[j+1],c[j+1],c[j],0xffffff,k)}
 for(let i=1;i<rows.length;i++)bridge(rows[i-1],rows[i],10)
 for(const r of [rows[0],rows[4]])for(let j=0;j<3;j++)b.quad(r[j],r[j+1],r[6-j],r[7-j],0xffffff,10)
 const cabin=(z,w,y)=>[[-w,y,z],[w,y,z]]
 const bottom=cabin(-axle*.73,.864*W,belt*.93),front=cabin(-.39,.718*W,roof),back=cabin(tall?L*.73:.69,.71*W,roof),tail=cabin(L*(tall?.92:.69),.848*W,belt*.95)
 bridge(bottom,front,11)
 if(!open){
  bridge(front,back,10);bridge(back,tail,11)
  for(let j=0;j<2;j++)b.quad(bottom[j],front[j],back[j],tail[j],0x192638,11)
 }
 for(const sign of [-1,1]){
  b.face(sign*.567,h,L+.012,model===9?.87:.424,.096,0xff2518,16)
  b.face(sign*.57,h,L+.028,1.65,1.04,0xff1a0e,20)
  b.face(sign*.59,.61,-L-.012,-.388,.11,0xffffff,12)
  for(const a of [-axle,axle])b.box(sign*W*.83,.255,a,.258,.502,.61,0x121417,13)
  b.face(sign*.747,h+.041,L+.015,.14,.09,0xffa522,sign>0?18:17)
 }
 return b.mesh(mat)
}
function rgb(col,out){return out.setRGB((col>>16)/255,((col>>8)&255)/255,(col&255)/255)}
const bulb=[0xf1f5ff,0xffdda9,0xbddfff,0xffb354]
function badgeFit(v,id){
 return v.set([-.176,-.28,-.364,-.36,-.19,-.11,-.49,-.19,-.44,-.37,-.175,-.33,-.26,-.32,-.31,-.417,-.332,-.379,-.287][id],[.564,.521,.57,.654,.541,.556,.786,.576,.533,.578,.542,.633,.578,.532,.574,.701,.59,.584,.543][id])
}
export class Road {
 constructor(canvas,cfg,progress=()=>{}){
  this.cfg=cfg;this.scene=new T.Scene()
  this.cam=new T.PerspectiveCamera(63,1,.071,720)
  this.follow=0;this.scale=1;this.loaded=false
  this.lens=new Lens();this.mirror=new T.PerspectiveCamera(22,4.05,.22,287);this.ready=this.init(canvas,progress)
 }
 async init(canvas,progress){
  const loader=new T.TextureLoader(),U={}
  // Download just the selected showroom mesh and the compact traffic fleet
  // while the sky, lighting and surfaces decode. A failed high-detail request
  // must never hold the whole garage on its loading screen.
  this.shells=[];this.pendingShells=new Map();this.recentShells=[]
  const selected=this.cfg.car
  this.loadShell(selected)
  const traffic=Promise.all(profile.map((_,i)=>readShell(i,true).catch(()=>readShell(i)))).then(low=>({low}),error=>({error}))
  const names={leather:'fabric_leather_01.webp',day:'day.webp',forest:'canopy.webp',grainRoad:'asphalt_02-map.webp',grainWall:'concrete_wall_004-map.webp',chip:'chipped_concrete-map.webp',panels:'concrete_panels-map.webp',sky:'drive/dusk.webp',towers:'towers.webp',road:'asphalt_02.webp',city:'facades.webp',wall:'concrete_wall_004.webp',tiles:'square_tiled_wall.webp'}
  const surfaces=Promise.all(Object.entries(names).map(async([name,path])=>{
   const key=path.includes('/')?path:'drive/'+path
   const t=await loader.loadAsync(window.media?.[key]||key)
   if(!['tree','sky','day'].includes(name))t.wrapS=t.wrapT=T.RepeatWrapping
   if(name==='sky'||name==='day'||name==='towers')t.wrapS=t.wrapT=T.MirroredRepeatWrapping
   if(name==='road'||name==='city')t.anisotropy=2
   U[name]={value:t}
  })).then(()=>null,error=>error)
  // Fetch while the browser opens the WebGL context. Give the first
  // paint and any connection errors a chance to reach the screen.
  await new Promise(done=>setTimeout(done,0))
  this.r=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  this.r.info.autoReset=false
  this.r.setClearColor(0x304261)
  progress('Loading the city')
  const surfaceError=await surfaces
  if(surfaceError)throw surfaceError
  this.cabin=new Cabin(U.leather.value,U.sky);delete U.leather
  this.skies=[U.sky.value,U.day.value];delete U.day
  U.tyre={value:drawing(2048,192,g=>{
   for(let row=0;row<2;row++){
   g.fillStyle='black';g.fillRect(0,0,2048,96)
   g.textAlign='center';g.fillStyle='white';g.font='italic 900 49px Arial'
   for(let j=0;j<2;j++){
    const a=1024*j
    g.fillText(row?'PACIFIC   //   SPORT':'PACIFIC   //   TRAIL',a+291,66)
    g.font='bold 31px Arial';g.fillText(row?'295/35  ZR20    105 Y':'285/65   R20     A/T',a+794,58)
    for(let i=0;i<5;i++)g.fillRect(a+538+7*i,21,4,49)
    g.font='italic 900 49px Arial'
   }
    g.translate(0,96)
   }
  })}
  U.tyre.value.anisotropy=4
  U.tree={value:drawing(1024,1024,towerAds)}
  U.buf={value:new T.Vector2()};U.puddles={value:null};U.probe={value:null}
  for(const key of ['flipTone','logoTone','tipTone','smokeTone','lightTone','flameTone'])U[key]={value:new T.Color()}
  for(const key of ['rival','polish','fiber','logoScale','logoInk','smokeLevel','puff','backfire','tipFinish','wrapScale'])U[key]={value:0}
  U.caliper={value:new T.Color()};U.rimColor={value:new T.Color()};U.accent={value:new T.Color()}
  for(const key of ['finish','design','glassTint','reflection','probeReady','rainTime','inStudio','mist','storm'])U[key]={value:0}
  this.poolRT=new T.WebGLRenderTarget(512,288)
  this.envRT=new T.WebGLCubeRenderTarget(192)
  this.envCam=new T.CubeCamera(.13,139,this.envRT)
  this.closeUp=0;this.wheelView=false;this.lastCapture=-10;this.angle=2.51;this.lift=-.16;this.zoom=1
  await ready
  U.plate={value:drawing(1024,512,c=>paintMarks(c,this.cfg.car))}
  U.plate.value.anisotropy=4;U.special={value:0};U.sun={value:0};U.insignia={value:1};U.badgeFit={value:new T.Vector2()}
  U.signs={value:drawing(1280,1536,c=>{
   const route=['Bayridge Expressway','The Narrows','Bay Crossing','Midtown','East Tube','North Ridge']
   for(let j=0;j<6;j++){
    c.fillStyle='#144057';c.fillRect(0,0,1280,256)
    c.strokeStyle='#edfaff';c.lineWidth=7;c.strokeRect(7,7,1266,242)
    c.textAlign='left';c.fillStyle='#ffffff';c.font='bold 31px Arial'
    c.fillText('P 0'+(j+1)+'    /    PACIFIC LOOP',54,63)
    c.font='bold 84px Arial';c.fillText(route[(j+1)%6],48,169,788)
    c.font='bold 27px Arial';c.fillStyle='#dae9fe'
    c.fillText('VIA   '+route[j].toUpperCase(),55,218)
    c.fillStyle='#fff';c.fillRect(889,8,6,240);c.textAlign='center'
    c.font='bold 35px Arial';c.fillText('THRU',1087,88)
    c.font='bold 92px Arial';c.fillText('↓    ↓',1087,198)
    c.translate(0,256)
   }
  })}
  for(let k of ['pickupBody','spray','wheelPhase','wheelTurn','travel','px','beam','stopLight','turn','wet','night','hero'])U[k]={value:0}
  U.airfoil={value:0};U.roadParts={value:new T.Vector2()}
  U.hubHeight={value:new T.Vector2(.35,.35)};U.modelId={value:-1};U.showLamps={value:1}
  U.passing={value:[new T.Vector4(),new T.Vector4()]}
  U.studioFit={value:new T.Vector3()}
  U.contactFit={value:new T.Vector3()};U.seatCamera={value:0};U.seatPoint={value:new T.Vector4()};U.seatTone={value:new T.Color()};U.customHide={value:0}
  U.damaged={value:0};U.endDents={value:new T.Vector4()};U.doorDents={value:new T.Vector4()}
  U.paint={value:new T.Color()}
  // Share uniforms directly. Cloning a material with a second material
  // in userData serialized every texture into a JPEG during boot.
  const surface=(body=true)=>new T.ShaderMaterial({defines:body?{VEHICLE:1}:{},uniforms:U,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide,transparent:true,forceSinglePass:true})
  const mat=this.mat=surface()
  this.vehicleSurface=surface
  this.silhouetteSurface=()=>{
   const material=surface()
   material.fragmentShader=silhouette
   return material
  }
  const tile=surface(false),gm=surface(false);gm.depthWrite=false;gm.blending=T.AdditiveBlending
  // Keep the discard-free geometry opaque. Foliage, glass and halos stay
  // separate so a tree's alpha test cannot disable early Z on the city.
  const structures=surface(false)
  structures.defines.STREET=1
  structures.transparent=false;structures.blending=T.NoBlending
  const street=(fragmentShader,transparent=false,glow=false)=>new T.ShaderMaterial({
   uniforms:U,vertexShader:streetVertex,fragmentShader,side:T.DoubleSide,transparent,forceSinglePass:true,
   depthWrite:!glow,blending:glow?T.AdditiveBlending:transparent?T.NormalBlending:T.NoBlending
  })
  this.roads=[structures,tile,gm]
  this.fastRoads=[street(express),street(foliage,true),street(foliage,true,true)]
  U.tail={value:new T.Vector4()}
  U.projector={value:new T.Vector3()}
  U.axis={value:new T.Vector4(1,0,.62,2)}
  U.blocker={value:new T.Vector4()}
  U.waterView={value:new T.Matrix4()}
  this.wetCamera=new T.Matrix4();this.wetBasis=new T.Matrix4();this.reflectRay=new T.Matrix4()
  this.vinyl=new VinylShelf(U)
  this.U=U
  this.installation=new Installation(this)
  this.motion=matchMedia("(prefers-reduced-motion: reduce)")
  this.trails=new Trails(this.scene,U.road.value)
  this.impact=new Impact(this.scene,U.road.value)
  const scene=this.scene
  // Several cameras see a single pose. Updating the hidden city twelve
  // times in one frame does nothing for the road or mirror.
  scene.matrixWorldAutoUpdate=false
  const backdrop=horizon(U)
  this.bg=backdrop.material.uniforms;scene.add(backdrop)
  delete U.towers
  this.room=studio(tile);this.room.renderOrder=-50;scene.add(this.room)
  // Start the main program on the offscreen target used by the game,
  // in parallel with batching the roads. Check link status before drawing.
  progress('Building the expressway')
  this.r.setRenderTarget(this.poolRT)
  const program=this.r.compileAsync(this.room,this.cam,this.scene)
  this.r.setRenderTarget(null)
  this.track=[]
  for(let i=0;i<36;i++){
   const m=highway(structures,i,gm,tile);farIndex(m);this.track.push(m);scene.add(m)
   if(i%6===5)await new Promise(done=>setTimeout(done,0))
  }
  const {low,error}=await traffic
  if(error)throw error
  this.models=low.map((v,i)=>new T.Mesh(buildHero(mat,v,i,{wing:0},true),mat))

  this.lowShells=low
  this.simple=this.models.map((_,i)=>farCar(mat,i))
  this.distant=new Distant(this.simple,this.silhouetteSurface())
  scene.add(this.distant.mesh)
  this.footprints=new Footprints(U)
  scene.add(this.footprints.mesh)
  // Draw only the player's active plumes, after opaque bodywork, without writing depth.
  const b=new Batch()
  for(const side of [-1,1])for(let j=1;j<=2;j++)for(let k=0;k<4;k++){
   const point=[side*j,k*.785398,0]
   b.quad(point,point,point,point,0xffffff,64)
  }
  const vapor=surface()
  vapor.uniforms=U;vapor.depthWrite=false;vapor.forceSinglePass=true
  this.plumes=b.mesh(vapor);this.plumes.visible=false;this.plumes.renderOrder=1099
  scene.add(this.plumes)
  progress('Lighting the garage')
  // The traffic program and contact lights always draw to the linear
  // scene target. Linking these for the sRGB canvas instead can leave the
  // driver compiling a second variant on the first freeway frame.
  this.r.setRenderTarget(this.poolRT)
  // Compile the five collision and tyre materials while the linear road
  // target is active. Neither driver should link a shader at first contact.
  const incidents=[this.impact.trails,this.impact.broken,this.impact.smoke,this.trails.dots,this.trails.rubber]
  const assembly=this.installation.primer()
  const driving=[assembly,...incidents,this.track[0],new T.Mesh(this.track[0].geometry,this.fastRoads[0]),new T.Mesh(this.track[0].geometry,this.fastRoads[1]),new T.Mesh(this.simple[0].geometry,this.silhouetteSurface()),this.models[0],this.distant.mesh,this.footprints.mesh].map(m=>this.r.compileAsync(m,this.cam,this.scene))
  this.r.setRenderTarget(null)
  await Promise.all([program,...driving])
  // ANGLE can still create the backend pipeline and bind vertex buffers on
  // first draw after compileAsync succeeds. Issue the actual primitives on
  // the offscreen 1x1 scene target once, before anyone touches the road.
  const prime=new T.Scene()
  prime.add(assembly)
  for(const item of incidents){
   const copy=item.clone(false)
   copy.visible=true;copy.position.z=-3
   copy.geometry.setDrawRange(0,item.isLineSegments?2:item.isPoints?1:3)
   prime.add(copy)
  }
  this.r.setRenderTarget(this.lens.target)
  this.r.render(prime,this.cam)
  this.r.setRenderTarget(null)
  assembly.geometry.dispose()
  // A slow mesh can finish during program linking. Resolve the actual
  // selection after the last await so that full detail always replaces it.
  this.rebuild()
  this.pool=[];this.guests=new Map();this.loaded=true;this.resize()
 }
 loadShell(id){
  if(this.shells[id])return Promise.resolve(this.shells[id])
  if(this.pendingShells.has(id))return this.pendingShells.get(id)
  const request=readShell(id).then(shell=>{
   this.shells[id]=shell
   this.recentShells.push(id)
   // Four full cars cover quick menu revisits. Release the decoded CPU arrays
   // of older cars. Never evict the active model on a late network response.
   while(this.recentShells.length>4){
    const idx=this.recentShells.findIndex(i=>i!==this.cfg.car)
    const [old]=this.recentShells.splice(idx,1)
    delete this.shells[old]
   }
   if(this.loaded&&this.cfg.car===id)this.rebuild()
   return shell
  },()=>{
   // A compact version remains playable. Revisiting the car retries the file.
   return null
  }).finally(()=>this.pendingShells.delete(id))
  this.pendingShells.set(id,request)
  return request
 }
 rebuild(){
  const c=this.cfg
  if(this.markIndex!==c.car){
   const t=this.U.plate.value
   paintMarks(t.image.getContext('2d'),c.car);t.needsUpdate=true;this.markIndex=c.car
   badgeFit(this.U.badgeFit.value,c.car)
  }
  this.chaseGeo?.dispose()
  this.heroGeo?.dispose()
  const full=this.shells[c.car]
  this.heroGeo=buildHero(this.mat,full||this.lowShells[c.car],c.car,c)
  if(!full&&this.loaded)this.loadShell(c.car)
  if(full){
   this.recentShells=this.recentShells.filter(id=>id!==c.car)
   this.recentShells.push(c.car)
  }
  // In the chase view the body covers the wheel faces and the front fascia.
  this.chaseGeo=chaseOrder(buildHero(this.mat,this.lowShells[c.car],c.car,{...c,rolling:true}))
  this.lastCapture=-10
  this.primeCockpit()
 }
 primeCockpit(){
  // Let the driver compile the interior materials while the garage is
  // visible. Debounce left/right selection and never hold up Drive.
  clearTimeout(this.cabinTimer)
  this.cabinTimer=setTimeout(()=>{
   if(!this.room.visible||!this.cabin.scene||this.cabin.warmed===this.cabin.scene)return
   const {scene,eye}=this.cabin
   this.cabin.warmed=scene
   // compile submits the programs now. Do not poll disposed materials
   // if a different car is selected while the driver is linking them.
   this.r.compile(scene,eye)
   if(this.trimPrimed)return
   const maps=[this.cabin.leather,this.cabin.trimArray]
   const next=()=>{
    if(!this.room.visible){this.trimPrimed=false;return}
    this.r.initTexture(maps.pop())
    if(maps.length)requestAnimationFrame(next)
   }
   this.trimPrimed=true
   requestAnimationFrame(next)
  },260)
 }
 resize(){
  let q=this.cfg.quality,lim=q===1?1366:q===2?1920:1440
  // Keep the final composite and cockpit at the display resolution. Only
  // the intermediate 3D target scales down under sustained GPU pressure.
  const scale=Math.min(innerWidth*devicePixelRatio,lim)/innerWidth
  const probeSize=q===1?104:q===0?144:192
  if(this.envRT.width!==probeSize){this.envRT.setSize(probeSize,probeSize);this.probeBuilt=false;this.lastCapture=-10}
  this.canvasWidth=Math.round(innerWidth*scale)
  this.canvasHeight=Math.round(innerHeight*scale)
  this.r.setSize(this.canvasWidth,this.canvasHeight,false)
  this.lightBuffer=false
  this.cabin.lastMirror=-1;this.wetAt=-1
  this.cam.aspect=innerWidth/innerHeight;this.cam.updateProjectionMatrix()
 }
 simplifyReflections(radius){
  // Rough glass and wet asphalt resolve outlines and lamps. Use the
  // silhouette mesh and skip the contact shader on secondary views.
  for(let i=0;i<this.count;i++){
   const o=this.pool[i]
   if(!o.car.visible)continue
   o.mainGeometry=o.car.geometry;o.mainMaterial=o.car.material
   if(o.hero||Math.abs(o.car.position.z)>=radius){
    o.car.geometry=this.simple[o.id].geometry;o.car.material=o.lite
   }
  }
 }
 restoreMainView(){
  for(let i=0;i<this.count;i++){
   const o=this.pool[i]
   if(!o.mainGeometry)continue
   o.car.geometry=o.mainGeometry;o.car.material=o.mainMaterial;o.mainGeometry=null
  }
 }
 // Build a driver's rolling version once on join, outside the hot draw
 // loop. Share the base body buffers. Never use another car's badge sheet.
 guestKit(driver){
  const id=driver.model,f=fitted[id],color=n=>rgb(n,new T.Color())
  const mesh=buildHero(this.mat,this.lowShells[id],id,{...driver,rolling:true,upgrades:{aero:driver.aero}})
  const plate=drawing(512,256,g=>{g.scale(.5,.5);paintMarks(g,id)})
  const visual={plate,badgeFit:badgeFit(new T.Vector2(),id),glassTint:driver.tint,polish:driver.polish,
   caliper:color(driver.caliper),rimColor:color(driver.rimColor),fiber:driver.fiber,tipFinish:driver.tipFinish,
   tipTone:color(driver.tips),lightTone:color(bulb[driver.lamps]),insignia:driver.insignia,logoTone:color(driver.logo<0?driver.accent:driver.logo),
   logoScale:driver.logoScale*.01,logoInk:+(driver.logo>=0),special:id===9?2:id===6?1:0,customHide:0,
   tail:new T.Vector4(outlets[id],f?.outletZ??profile[id][0]+.164,f?Math.max(0,f.tip[2]-1):1,f?.outletY??.237),
   seatPoint:new T.Vector4().fromArray(f?.seat||[.405,.091,.58,1.516]),roadParts:new T.Vector2(),beam:0}
  const keys=Object.keys(visual),U=this.U,save=[]
  return {mesh,plate,
   bind(){for(let i=0;i<keys.length;i++){const k=keys[i];save[i]=U[k].value;U[k].value=visual[k]}},
   reset(){for(let i=0;i<keys.length;i++)U[keys[i]].value=save[i]},
   dispose(){mesh.dispose();plate.dispose()}}
 }
 prepareGuests(remotes){
  for(const [driver,kit] of this.guests)if(!remotes.includes(driver)){
   kit.dispose();this.guests.delete(driver)
  }
  // Spread simultaneous joins across frames. Keep a normal traffic
  // silhouette available from the first packet until its kit is ready.
  for(const driver of remotes)if(!this.guests.has(driver)){
   this.guests.set(driver,this.guestKit(driver));break
  }
 }
 drawCar(model,x,z,yaw,roll,color,brake,turn,hero=false,speed=0,damage=0,friend=null){
  let i=this.count++,obj=this.pool[i]
  if(!obj){
   // Distinct material IDs tell Three to upload one set of pose uniforms
   // per draw. Instances share the same program, textures and storage.
   // Forcing uniformsNeedUpdate also uploaded the entire set a second time.
   const car=new T.Mesh(this.models[0].geometry,this.vehicleSurface())
   obj={car,body:car.material,lite:this.silhouetteSurface()}
   this.scene.add(car);car.frustumCulled=false
   car.onAfterRender=()=>{
     // A distant silhouette never binds a vinyl or a wheel kit. Restoring an
     // unbound kit would overwrite the shared uniforms with undefined.
     if(car.material!==obj.lite){
      if(obj.hero||obj.friend)this.vinyl.restore(this.U)
      obj.kit?.reset()
     }
     this.U.pickupBody.value=0;this.U.modelId.value=-1;this.U.damaged.value=0
     this.U.hero.value=this.U.rival.value=0
   }
   car.onBeforeRender=()=>{
     const u=this.U,bits=obj.damage
     if(car.material===obj.lite){
      u.modelId.value=obj.id;u.stopLight.value=obj.brake;u.turn.value=obj.turn
      rgb(obj.color,u.paint.value)
      return
     }
     u.pickupBody.value=+obj.pickup;u.damaged.value=+!!bits;u.modelId.value=obj.id
     const dims=profile[obj.id]
     u.contactFit.value.set(obj.fit?.tail[0]??.593,obj.fit?.tail[1]??dims[4],obj.fit?.L??dims[0])
     if(obj.fit)u.hubHeight.value.fromArray(obj.fit.radius)
     else u.hubHeight.value.setScalar(obj.pickup?pickup.radius:.35)
     if(bits){
      u.endDents.value.set(dent(bits,0),dent(bits,1),dent(bits,2),dent(bits,3))
      u.doorDents.value.set(dent(bits,4),dent(bits,5),dent(bits,6),dent(bits,7))
     }
     u.spray.value=obj.spray;u.wheelPhase.value=obj.spin;u.wheelTurn.value=obj.turnAngle
     u.rival.value=+!!obj.friend
     const build=obj.friend||this.cfg
     if(obj.hero||obj.friend){
      obj.kit?.bind()
      this.vinyl.bind(u,build,obj.id,dims)
     }
     u.finish.value=build.finish;u.design.value=build.design
     u.wrapScale.value=(build.wrapScale||100)*.01
     rgb(build.flip,u.flipTone.value);rgb(build.accent,u.accent.value)
     rgb(obj.color,u.paint.value);u.stopLight.value=obj.brake;u.turn.value=obj.turn;u.hero.value=obj.kit?1:obj.hero
   }
   this.pool.push(obj)
  }
  obj.friend=friend;obj.kit=friend?this.guests.get(friend):null;obj.damage=damage;obj.pickup=model===15;obj.fit=fitted[model];obj.id=model
  obj.spray=clamp(speed/50)
  obj.spin=this.room.visible?0:mod((this.U.travel.value-z)/(obj.fit?.radius[1]??(obj.pickup?pickup.radius:.347)),Math.PI*2);obj.turnAngle=hero?this.turnAngle:yaw*.49
  obj.color=color;obj.brake=brake;obj.turn=turn;obj.hero=+hero
  const m=obj.car
  const cheap=this.cfg.quality===1||this.economy||this.scale<.83
  // Preserve the full body throughout passing and side-by-side driving.
  const high=this.cfg.quality===2
  // Use the projected body width, not the number of cars, to choose the
  // LOD. At a typical Chromebook FOV a car 25 m away is under 50 px.
  // Force the detailed shell for friends, close cars, and damaged panels.
  const limit=this.detailDistance&&!friend&&!damage?this.detailDistance+(obj.fit?0:6):
   obj.fit?(cheap?34:high?78:50):(cheap?42:high?104:65)
  m.geometry=hero?(!this.room.visible&&(cheap||!high&&speed>21)?this.chaseGeo:this.heroGeo):Math.abs(z)<limit?obj.kit?.mesh??this.models[model].geometry:this.simple[model].geometry

  m.material=!friend&&!hero&&!damage&&m.geometry===this.simple[model].geometry&&cheap?obj.lite:obj.body
  // Source alpha continues to blend paint and glass normally in RGB.
  // In the offscreen alpha channel only, store the motion slot. A close
  // pass can then blur exactly the visible panels without a second draw.
  if(friend&&friend.slot!=null){
   m.material.blending=T.CustomBlending
   m.material.blendSrcAlpha=T.ConstantAlphaFactor
   m.material.blendDstAlpha=T.OneMinusSrcAlphaFactor
   m.material.blendAlpha=1-(friend.slot+1)*.125
  }else m.material.blending=T.NormalBlending
  if(hero||Math.abs(z)<(cheap?57:high?125:81)){
   const led=friend?bulb[friend.lamps]:model===5?0xffddad:model===3||model===2?0xffecd4:0xd8e9ff
   this.footprints.add(x,z,yaw,obj.fit,profile[model],brake,led,obj.spray,hero)
  }
  m.visible=true
  m.position.set(x,0,z);m.rotation.set(0,-yaw,-roll,'YXZ')
  m.renderOrder=1000-Math.abs(z)+.02
 }
 // One nearest optic on each side. The car can pass out of the camera
 // frustum and still light up our quarter panel and the side windows.
 nearLights(d,menu){
  const src=this.U.passing.value
  const fit=fitted[this.cfg.car]
  const dims=profile[this.cfg.car]
  this.U.studioFit.value.set(fit?.head[0]??.62,fit?.tail[0]??.59,fit?.L??dims[0])
  src[0].set(0,0,0,0);src[1].set(0,0,0,0)
  const blocker=this.U.blocker.value,axis=this.U.axis.value
  blocker.set(0,60,0,0)
  if(menu)return
  let left=256,right=256
  for(let group=0;group<2;group++)for(const t of group?d.remotes:d.traffic){
   const z=d.s-t.s
   if(Math.abs(z)>42||(group?t.stale||t.away||t.pending:d.follower&&t.synced===false))continue
   const x=t.x-d.x,r2=x*x+z*z
   const dist=x*axis.y-z*axis.x-axis.w
   if(dist>1.2&&dist<blocker.y&&dist<38){
    const side=x*axis.x+z*axis.y
    const width=(t.width||.96)+Math.min(.71,Math.abs((group?t.yaw:t.rot+t.spin)-d.yaw-d.spin)*1.37)
    const cover=clamp((width+1.36+.082*dist-Math.abs(side))*.92)*clamp((38-dist)*.134)
    if(cover>.04)blocker.set(side,dist,width,cover*.83)
   }
   if(Math.abs(z)>16)continue
   if(r2>=(x>0?right:left))continue
   if(x>0)right=r2;else left=r2
   const f=fitted[t.model],shape=profile[t.model],front=z>0
   const light=front?f?.head:f?.tail
   const side=(x>0?-1:1)*(light?.[0]??.607)
   const end=f?.lampZ[+!front]??shape[0]*(front?-1:1)
   const a=group?t.yaw:t.rot+t.spin,c=Math.cos(a),s=Math.sin(a)
   const fade=1-clamp((r2-70)/186)
   src[+(x>0)].set(t.x+side*c-end*s,light?.[1]??(front?.67:shape[4]),z+end*c+side*s,(front?-1:1+t.brake*1.78)*fade)
  }
 }
 render(d,view,menu,time,dt){
  if(!this.loaded)return
  this.r.info.reset();this.U.damaged.value=0
  const cfg=this.cfg,U=this.U,cam=this.cam
  const inspecting=menu&&this.installation.active&&this.installation.mount?.key==='aero'
  const active=menu||!d.duration
  U.roadParts.value.set(active?cfg.upgrades?.tire||0:0,active?cfg.upgrades?.brake||0:0)
  this.airfoil=approach(this.airfoil||0,menu?.18:clamp((d.v-31.29)*.017+.5*d.brake*clamp(d.v/42)),6.27,dt)
  U.airfoil.value=inspecting||!active?-1:this.airfoil
  U.special.value=cfg.car===9?2:cfg.car===6?1:0
  U.polish.value=cfg.polish;U.fiber.value=cfg.fiber;U.insignia.value=cfg.insignia
  rgb(cfg.logo<0?cfg.accent:cfg.logo,U.logoTone.value)
  rgb(cfg.tips,U.tipTone.value);rgb(cfg.smoke,U.smokeTone.value)
  rgb(bulb[cfg.lamps],U.lightTone.value)
  U.logoScale.value=cfg.logoScale*.01;U.logoInk.value=+(cfg.logo>=0)
  U.wrapScale.value=cfg.wrapScale*.01
  const slip=menu?(this.previewSmoke?.53+.21*Math.sin(time*2.35):0):clamp((Math.abs(d.lat)-3.6)*.19+Math.abs(d.spin)*2.2+d.brake*d.brake*.95)*clamp(d.v*.067)
  U.smokeLevel.value=approach(U.smokeLevel.value,cfg.cloud*.58*slip,slip>.08?9:3,dt)
  this.room.visible=menu;this.room.position.x=d.x;U.inStudio.value=+menu
  rgb(cfg.caliper,U.caliper.value);rgb(cfg.rimColor,U.rimColor.value);rgb(cfg.accent,U.accent.value)
  rgb(cfg.flip,U.flipTone.value);U.rival.value=0;U.finish.value=cfg.finish;U.design.value=cfg.design;U.glassTint.value=cfg.tint;U.rainTime.value=time
  const daytime=!menu&&cfg.light===2
  U.sky.value=this.skies[+daytime];U.sun.value=daytime?(cfg.wet===4?.42:cfg.wet===2?.63:1):0
  U.travel.value=mod(d.s,3456);U.px.value=d.x;U.wet.value=menu?1:[0,.76,1,.34,1][cfg.wet];U.night.value=menu?1:(cfg.light===1?.515:1)*(cfg.wet===4?.68:1)
  U.mist.value=+(!menu&&cfg.wet===3);U.storm.value=+(!menu&&cfg.wet===4)
  const bright=!menu&&(this.highBeams||d.flash>0&&(d.flash>.32||d.flash<.19))
  const seating=menu&&!d.inspect&&cfg.car>=6&&this.studioView===1
  const drivingSeat=menu&&!d.inspect&&cfg.car>=6&&this.studioView===2
  const seats=fitted[cfg.car]?.seat||[.405,.091,.58,1.516]
  U.seatCamera.value=+seating;U.seatPoint.value.fromArray(seats)
  U.customHide.value=+(cfg.upholstery>=0);rgb(cfg.upholstery??0,U.seatTone.value)
  U.showLamps.value=+(!menu||!this.previewLightsOff)
  U.beam.value=approach(U.beam.value,+bright,36,dt)
  const fit=fitted[cfg.car]
  const h=fit?.head[1]??[.556,.406,.57,.718,.489,.557,.827,.61,.47,.621,.634,.68,.548,.521,.564,.537][cfg.car]
  const angle=menu?0:d.yaw+d.spin
  const nose=fit?-fit.lampZ[0]:profile[cfg.car][0]-.088
  const sprung=menu?0:d.bounce+d.pitch*nose*.64
  U.axis.value.set(Math.cos(angle),Math.sin(angle),fit?.head[0]??(cfg.car===15?.813:.616),nose)
  U.projector.value.set(h+sprung,menu?0:clamp(d.pitch,-.054,.054),menu?0:d.roll+d.kick*.39)
  U.puff.value=cfg.plume/100
  U.tipFinish.value=cfg.tipFinish
  U.tail.value.set(outlets[cfg.car],fit?.outletZ??profile[cfg.car][0]+.164,fit?Math.max(0,fit.tip[2]-1):1,fit?.outletY??.237)
  rgb(cfg.flameColor,U.flameTone.value)
  const flare=menu?(this.previewFire?.76+.15*Math.sin(time*9):0):d.flare
  U.backfire.value=cfg.car!==14&&cfg.car!==15&&cfg.flames?flare*(cfg.flames===1?.62:1.12)*(.95+.09*Math.sin(time*52)):0
  const speed=d.v/88
  const cockpit=view===1,hood=view===2,exterior=!cockpit&&!hood
  // Fly between the two outside rigs. A switch from a bumper or eye
  // camera cuts straight to the rig rather than travelling through glass.
  const targetLift=+(view===3)
  if(menu||!exterior||this.motion.matches||this.vantage===undefined)this.vantage=targetLift
  else this.vantage=approach(this.vantage,targetLift,10.25,dt)
  const overlook=this.vantage
  this.follow=approach(this.follow,menu?0:clamp(d.lat*.064,-.75,.75),15.5,dt)
  let fov=menu?40:cockpit?64:hood?59:46.85+overlook*2.4
  this.pace=approach(this.pace??speed,speed,6,dt)
  const age=d.age-d.crashAt,scale=this.motion.matches?.13:1
  const surge=scale*d.pushZ,sway=scale*d.pushX,twist=scale*d.pushRoll
  this.cabin.motion=scale
  const slide=scale*(Math.sin(d.spin)**2+Math.abs(d.spinRate)*.052)
  const reveal=menu||cockpit||hood?0:clamp(slide+scale*d.force*Math.exp(-age*2.55)*Math.sin(Math.min(Math.PI*.56,age*9)),0,1.1)
  cam.near=.071
  cam.fov=fov+(menu?0:(d.jet||0)*scale*3.15+this.pace*(cockpit?11:7.05)+surge*6.7+Math.abs(twist)*3.2+reveal*4.8)+Math.max(0,1.42-cam.aspect)*18
  cam.updateProjectionMatrix()
  let tilt=.079
  if(menu){
   if(this.aimView){
    const aim=this.aimView
    this.angle+=Math.atan2(Math.sin(aim.angle-this.angle),Math.cos(aim.angle-this.angle))*(1-Math.exp(-dt*10))
    this.zoom=approach(this.zoom,aim.zoom,11,dt);this.lift=approach(this.lift,aim.lift,11,dt)
   }
   // Fit the long pickup as well as the shorter coupes on a tall screen.
   const a=this.angle+(this.motion.matches?0:.095*Math.sin(time*.25))
   const narrow=cam.aspect<=1.2
   const radius=narrow?Math.max(8.72,(cfg.car===15?6.33:5.38)/cam.aspect):Math.max(7.32,12.8/cam.aspect)
   const trimming=document.body.dataset.trim==='yes'&&!d.inspect
   const fleet=document.body.dataset.fleet==='yes'&&!trimming&&!d.inspect&&innerWidth>=900&&innerHeight>=600
   this.fleetMix=approach(this.fleetMix??0,+fleet,this.motion.matches?300:12,dt)
   const r=radius*this.zoom*(1+.105*this.fleetMix)*(trimming&&cam.aspect>1.2?(cfg.car===15?1.22:1.064):1)
   cam.position.set(d.x+Math.sin(a)*r,1.52+(this.motion.matches?0:.13*Math.cos(time*.26))+this.lift,Math.cos(a)*r)
   this.closeUp=approach(this.closeUp,+this.wheelView,8,dt)
   const f=this.closeUp,axle=fit?-fit.front:cfg.car===15?-pickup.front:profile[cfg.car][1]
   if(f>.001)cam.position.lerp(new T.Vector3(d.x+2.55,.561,-axle-.42-.09*Math.sin(time*.5)),f)
   const hubY=fit?.radius[0]??(cfg.car===15?pickup.radius:.35)
   this.bonnet=approach(this.bonnet||0,this.aimView?.bonnet?1:0,this.motion.matches?300:10,dt)
   const focusZ=cfg.car===15?-2.32:-axle-.386
   cam.lookAt(d.x+.93*f,.86+(hubY-.86)*f-.19*this.bonnet,-axle*f+focusZ*this.bonnet)
   cam.setViewOffset(innerWidth,innerHeight,cam.aspect>1.2?innerWidth*(trimming?(cam.aspect<1.55?.208:.181):-.095):0,cam.aspect>1.2?innerHeight*(trimming?.037:.032+.123*this.fleetMix):innerHeight*.188,innerWidth,innerHeight)
   if(d.inspect)cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.09,innerWidth,innerHeight)
   if(seating){
    const [spacing,base,bottom,top]=seats
    const offset=clamp(this.seatPan||0,-.36,.36)
    const centered=cam.aspect>1.13
    const sweep=this.motion.matches?0:Math.sin(time*.21)*.031
    const x=d.x+(centered?0:spacing*.63)
    cam.clearViewOffset();cam.near=.081
    cam.fov=(centered?69:73)*(this.seatZoom||1)
    cam.position.set(x+.041+sweep+offset,bottom+.529+(this.seatRaise||0),base-.998)
    cam.lookAt(x+(centered?-.018:spacing*.24)-offset*.437,(bottom+top)*.5-.099,base)
    cam.updateProjectionMatrix()
   }else if(drivingSeat){
    cam.clearViewOffset()
    cam.position.set(d.x-seats[0],seats[3]-.142,seats[1]-.071)
    cam.fov=(70+Math.max(0,1.42-cam.aspect)*20)*this.seatZoom;cam.rotation.set(-.219,-(this.seatPan||0)*1.3,0,'YXZ')
    cam.updateProjectionMatrix()
   }
   if(!seating&&!drivingSeat&&!d.inspect)this.installation.camera(cam,d.x,dt)
   tilt=.013
  }else{
   cam.clearViewOffset()
   // Keep the visible shock below the aliasing threshold at 20 FPS.
   // At lower refresh rates the chassis and head mount supply the motion.
   const buzz=scale*d.shake*Math.sin(age*(26+9*d.force+d.hitX*3))*clamp(1.5-dt*14)
   const j=buzz*.024+scale*speed*.0026*Math.sin(time*33)
   const high=cfg.car===6||cfg.car===3||cfg.car===15
   // Frame the rear axle and leave visible asphalt under each different
   // bumper, even stationary. The extra height over an SUV needs setback.
   const lift=high?.367:cfg.car===2||cfg.car===11||cfg.car===14?.09:0
   const y=cockpit?(high?1.54:cfg.car===8?1.035:1.218):hood?(high?1.32:1.1):1.58+speed*.135+lift
   const shift=cockpit?-.16:hood?-.25:-.89
   cam.position.set(d.x+(cockpit?-.32:hood?0:-this.follow)+shift*(sway+.47*twist)+j*d.impactX,
    y+j+scale*d.bounce*(cockpit?.52:1.62)+Math.abs(surge)*.12,
    (cockpit?-.084:hood?-1.31:profile[cfg.car][0]+3.73+this.pace*.114+lift*1.91)+surge*(cockpit?.19:hood?.31:1.24))
   // Clear the rear quarter of tall SUVs and stay beneath the tunnel
   // arch even under braking and during the high part of an impact.
   cam.position.y+=reveal*.72-.046*d.brake+overlook*(1.92-.64*lift)
   if(overlook)cam.position.y=Math.min(4.72,cam.position.y)
   cam.position.z+=reveal*1.39+overlook*2.68
   cam.position.x+=Math.sin(d.spin)*reveal*.35
   tilt=cockpit?.024:hood?.045:.056+overlook*.126
   cam.rotation.order='YXZ'
   cam.rotation.set(-tilt-.096*reveal+d.pitch*(cockpit?.64:.38+.13*scale)+j*.39+surge*.064,-d.yaw*(cockpit?.61:.262)-this.follow*.041-twist*(cockpit?.085:.165)-sway*.079-(cockpit?d.spin:Math.sin(d.spin)*.067)-(cockpit?d.look*.47:0),-d.roll*.52-j*.28+scale*d.kick*.34+sway*.084)
  }
  this.bg.heading.value=menu?0:Math.atan(.1891*Math.cos(d.s*.0072722052)-.07636*Math.sin(d.s*.01272636))
  this.bg.distanceRun.value=menu?0:d.s
  this.bg.lateral.value=d.x
  const paced=cfg.quality!==2&&!menu
  const cheap=cfg.quality===1||!menu&&(this.economy||this.scale<.83)
  const low=cheap&&this.economy
  const lean=this.lean=low&&!menu&&this.scale<.8
  if(cheap!==this.quickRoad){
   this.quickRoad=cheap
   const [mat,detail,light]=cheap?this.fastRoads:this.roads
   for(const m of this.track){
    m.material=mat
    for(const layer of m.children)layer.material=layer.renderOrder===1100?light:detail
   }
  }
  const limit=cheap?(this.scale<.85?245:304):paced?375:480
  // Never update the wet-road mirror and a secondary view together on
  // low settings if we can do the other one on the next display frame.
  const probeEvery=menu?4:lean?.181:low?.058:cheap?.030:paced?.017:.062
  const glassDelay=lean?.091:cheap?(low?.057:this.scale<.85?.045:.031):paced?.023:.016
  const glassAge=time-(this.wetAt??-1)
  const tubeOffset=mod(d.s,1728)-864
  // The longest wet reflection reaches 149 m. While it and the camera
  // both lie under the arch there is no open sky to sample.
  const tube=tubeOffset> -248&&tubeOffset<124
  let glass=menu?!seating&&!drivingSeat:U.wet.value>0&&!tube&&(glassAge>glassDelay||this.lastView!==view)
  const probeAge=time-this.lastCapture
  const mirrorAge=time-this.cabin.lastMirror,mirrorEvery=lean?.092:cheap?.057:.032
  let probe=(menu||exterior)&&probeAge>probeEvery
  let rear=(drivingSeat||cockpit&&!menu)&&mirrorAge>mirrorEvery
  if(paced&&glass&&(probe||rear)&&this.wasMenu===menu&&this.lastView===view){
   // Never show a newly allocated texture until it has been filled.
   if(this.wetAt>=0&&(probe?this.lastCapture>=0:this.cabin.lastMirror>=0)){
    const pass=reflectionPass(glassAge,glassDelay,probe?probeAge:mirrorAge,probe?probeEvery:mirrorEvery)
    if(pass===1)probe=rear=false
    else glass=false
   }
  }
  const behind=rear?(paced?188:234):probe?136:105
  this.track.forEach((m,i)=>{
   let z=mod(d.s-i*96+1728,3456)-1728
   m.visible=!menu&&z<behind&&z>-limit
   m.position.z=z;m.renderOrder=-120-z*.19
   m.userData.main=z< -(cheap?69:paced?119:183)||z>106?m.userData.far:m.userData.near
   m.geometry=paced?m.userData.far:m.userData.main
  })
  this.detailDistance=cheap&&!menu?clamp(cam.projectionMatrix.elements[5]*innerHeight*Math.min(1,this.scale)/60-(exterior?5:0),14,29):0
  this.turnAngle=menu?0:d.steer*.126
  this.count=0;this.footprints.reset();this.distant.begin()
  this.nearLights(d,menu)
  if(this.vinyl.loaded.size>6)this.vinyl.trim(cfg,d.remotes)
  if(d.remotes.length||this.guests.size)this.prepareGuests(d.remotes)
  if(!menu)for(const t of d.traffic){
   if(d.follower&&t.synced===false)continue
   let z=d.s-t.s
   if(z>(rear?116:exterior?9+overlook*3:3)||z< -limit)continue
   if(cheap&&!rear&&!probe&&Math.abs(d.yaw+d.spin)<.14&&Math.abs(d.look||0)<.08&&Math.abs(t.x-d.x)>Math.max(0,-z+(exterior?7+overlook*3:0))*cam.aspect*.86+4.2)continue
   const signal=t.turn&&(d.age-(t.blink||0))%.634<.36?t.turn:0
   if(paced&&z< -(cheap?(low?45:52):81)&&this.distant.add(t,z,signal))continue
   this.drawCar(t.model,t.x,z,t.rot+t.spin,0,palette[t.color],t.brake,signal,false,t.v,t.damage)
  }
  if(!menu)for(const o of d.remotes){
   if(o.away||o.pending||o.stale||d.s-o.s>(rear?116:exterior?9+overlook*3:3)||o.s-d.s>limit)continue
   this.drawCar(o.model,o.x,d.s-o.s,o.yaw,o.roll,o.color,o.brake,0,false,o.v,o.damage,o)
   const shell=this.pool[this.count-1].car
   shell.rotation.x=(o.pitch||0)*.71;shell.position.y=Math.abs(o.pitch||0)*.38+(o.bounce||0)
  }
  if(!drivingSeat&&(menu||exterior)){
   this.drawCar(cfg.car,d.x,0,d.yaw+d.spin,d.roll+d.kick*.63,cfg.bodyColor,d.brake,0,true,d.v,d.damage)
   const body=this.pool[this.count-1].car
   body.rotation.x=d.pitch*.71
   body.position.y=Math.abs(d.pitch)*.38+d.bounce
  }
  for(let i=this.count;i<this.pool.length;i++)this.pool[i].car.visible=false
  const r=this.r
  // The player, overlays and instruments keep their own resolution. In a
  // constrained fullscreen scene spend the smaller window's pixel budget
  // on the road and let the browser reconstruct the final small step.
  const reduce=lean&&this.canvasWidth*this.canvasHeight>790000
  if(reduce!==this.lightBuffer){
   const k=reduce?Math.sqrt(790000/(this.canvasWidth*this.canvasHeight)):1
   r.setSize(Math.round(this.canvasWidth*k),Math.round(this.canvasHeight*k),false)
   this.lightBuffer=reduce
  }
  r.getDrawingBufferSize(U.buf.value)
  const renderScale=menu||cfg.quality===2?1:reduce?Math.min(1,this.scale*this.canvasWidth/U.buf.value.x):this.scale
  if(renderScale<1)U.buf.value.multiplyScalar(renderScale).round()
  // At the bottom of the adaptive range keep horizontal lane detail intact.
  // Fullscreen may expose 25% more road pixels than the normal Chrome tab.
  if(lean&&U.buf.value.x*U.buf.value.y>432000)
   U.buf.value.y=Math.max(Math.ceil(U.buf.value.y*.84),Math.round(432000/U.buf.value.x))
  for(const object of this.scene.children)if(object.visible)object.updateMatrixWorld()
  const capture=!drivingSeat&&(menu||exterior)
  U.probeReady.value=0
  if(this.wasMenu!==menu){this.lastCapture=-10;this.wasMenu=menu}
  if(capture&&(probe||time-this.lastCapture>(menu?4:1))){
   this.lastCapture=time
   const own=this.pool[this.count-1]
   own.car.visible=false
   U.probe.value=null
   const hidden=[]
   const distant=this.track.filter(m=>m.visible&&(m.position.z< -100||m.position.z>136))
   for(const m of distant)m.visible=false
   for(let i=0;i<this.count-1;i++){
    const o=this.pool[i]
    if(Math.abs(o.car.position.z)>(cheap?18:paced?26:46)){o.car.visible=false;hidden.push(o)}
   }
   if(paced)this.simplifyReflections(0)
   this.envCam.position.set(d.x,1.27,0)
   U.wet.value=0
   if(paced&&this.envCam.coordinateSystem===r.coordinateSystem&&this.probeBuilt){
    // Spread the six views over separate frames instead of a six-render spike.
    this.envCam.updateMatrixWorld()
    this.face=((this.face??0)+1)%6
    r.setRenderTarget(this.envRT,this.face)
    r.render(this.scene,this.envCam.children[this.face]);this.lens.finishDepth(r)
    r.setRenderTarget(null)
   }else{
    this.envCam.update(r,this.scene)
    this.probeBuilt=!menu
   }
   U.wet.value=menu?1:[0,.76,1,.34,1][cfg.wet]
   if(paced)this.restoreMainView()
   for(const m of distant)m.visible=true
   for(let o of hidden){o.car.visible=true}
   own.car.visible=true
   U.probe.value=this.envRT.texture
  }
  U.probeReady.value=+capture
  if(glass){
   this.lastView=view;this.wetAt=time
   const width=cheap?(menu?536:lean?304:low?352:448):Math.min(paced?560:832,Math.floor(U.buf.value.x*.5))
   this.poolRT.setSize(width,Math.round(width/cam.aspect))
   U.puddles.value=null;U.reflection.value=1
   const trim=this.track.filter(m=>m.visible&&(m.position.z< -(cheap?64:paced?102:158)||m.position.z>120))
   for(const m of trim)m.visible=false
   // Tail lamps are reflected at the current contact points below.
   // Putting our own mirrored bumper in this slower buffer imprinted the
   // plate under the rear axle and slid it sideways on every turn.
   const mirrorLimit=cheap?55:paced?73:115
   const culled=this.pool.filter(o=>{
    if(!o.car.visible)return false
    const range=Math.abs(o.car.position.z)
    // On the slower update interval nearby traffic changes too rapidly
    // to mirror. Its beams, brake lights and shadows still run every frame.
    return range>mirrorLimit||!menu&&(o.hero||lean&&exterior&&range<35)
   })
   for(const o of culled){o.car.visible=false}
   if(paced)this.simplifyReflections(cheap?0:13)
   r.setRenderTarget(this.poolRT)
   r.render(this.scene,cam);this.lens.finishDepth(r)
   this.wetDistance=d.s
   this.wetCamera.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   if(paced)this.restoreMainView()
   r.setRenderTarget(null)
   for(const m of trim)m.visible=true
   for(const o of culled){o.car.visible=true}
   U.puddles.value=this.poolRT.texture;U.reflection.value=0
  }
  if(!menu&&U.wet.value>0&&!tube&&Number.isFinite(this.wetDistance)){
   const frame=U.waterView.value
   if(glass)frame.copy(this.wetCamera)
   else{
    const eye=cam.position
    // Project the current ray against the old skyline's virtual depth.
    // Above the car we see mainly towers and sky. From a low seat the
    // visible strip of wet road is dominated by nearby bumpers.
    const h=(exterior?38:1.5)/Math.max(.6,eye.y)
    const ray=this.reflectRay.set(1+h,0,0,-h*eye.x,0,1+h,0,-h*eye.y,0,0,1+h,-h*eye.z,0,0,0,1)
    frame.multiplyMatrices(this.wetCamera,roadBasis(this.wetBasis,this.wetDistance,d.s)).multiply(ray)
   }
  }
  // Finish every auxiliary view before touching the screen. On tile GPUs
  // switching out to the mirror between the lens and dash stores and then
  // reloads the whole output. Restore wetness before shading the road.
  if(rear){
   this.cabin.lastMirror=time
   const wet=U.wet.value
   U.wet.value=0
   const m=this.mirror
   m.position.set(d.x,1.35,1.06)
   m.rotation.set(-.036,Math.PI,0,'YXZ')
   m.projectionMatrix.elements[0]=-Math.abs(m.projectionMatrix.elements[0])

   const ahead=this.pool.filter(o=>o.car.visible&&o.car.position.z< -4)
   for(const o of ahead)o.car.visible=false
   const skip=this.track.filter(m=>m.visible&&m.position.z< -4)
   for(const m of skip)m.visible=false
   if(paced){
    this.simplifyReflections(9)
    for(const m of this.track)if(m.visible)m.geometry=m.userData.far
   }
   r.setRenderTarget(this.cabin.rear)
   r.render(this.scene,m);this.lens.finishDepth(r)
   U.wet.value=wet
   r.setRenderTarget(null)
   if(paced)this.restoreMainView()
   for(const o of ahead)o.car.visible=true
   for(const m of skip)m.visible=true
  }
  if(paced)for(const m of this.track)if(m.visible)m.geometry=m.userData.main
  this.impact.draw(d,menu,U.buf.value.y,cheap)
  const msaa=menu?(cheap?2:4):0
  if(this.lens.target.samples!==msaa){
   this.lens.target.dispose();this.lens.target.samples=msaa
  }
  this.lens.target.setSize(U.buf.value.x,U.buf.value.y)
  if(paced&&!exterior&&!(hood&&cfg.car===15)){
   // The lower windscreen is occluded by the cabin/bonnet. Keep extra room for head motion.
   const cut=Math.floor(U.buf.value.y*(cockpit?.226:.19))
   this.lens.target.scissor.set(0,cut,U.buf.value.x,U.buf.value.y-cut);this.lens.target.scissorTest=true
  }
  this.trails.draw(d,menu,this.previewSmoke&&!this.studioView,cfg,dt,time,U.buf.value.y,U.smokeTone.value,profile[cfg.car][1],fit?fit.track[1]:cfg.car===15?pickup.track:profile[cfg.car][2]-.102,cheap)
  if(!this.studioView&&(menu||exterior)&&U.backfire.value>.02){
   this.plumes.position.set(d.x,0,0);this.plumes.rotation.y=-d.yaw-d.spin
   this.plumes.visible=true;this.plumes.updateMatrixWorld()
  }
  if(menu&&!d.inspect){
   this.installation.beforeDraw()
   if(this.installation.group.visible)this.installation.group.updateMatrixWorld()
  }
  this.footprints.show();this.distant.show()
  this.lens.draw(r,this.scene,cam,d,menu,cheap&&!menu,renderScale)
  this.footprints.mesh.visible=false;this.distant.mesh.visible=false
  this.installation.afterDraw()
  this.plumes.visible=false;this.trails.hide()
  this.lens.target.scissorTest=false
  this.impact.hide()
  if(!menu&&!exterior)this.cabin.draw(r,d,view,dt)
  if(drivingSeat){
   const parked=Object.assign(Object.create(d),{v:0,gear:0,rpm:0,load:0,brake:0,steer:0,age:time,look:0,traffic:[],remote:null,remotes:[],parked:true})
   this.cabin.draw(r,parked,1,dt,this.seatPan||0,this.seatZoom,this.seatRaise)
  }
 }
}
