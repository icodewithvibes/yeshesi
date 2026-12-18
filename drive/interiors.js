import * as T from './three.js'
import {badge} from './marks.js'
import {makeCluster} from './interior-instruments.js'
import {fitted} from './fitment.js'

const tau=Math.PI*2
const bell=(x,c,r)=>Math.exp(-(((x-c)/r)**2))
const power=(x,k)=>Math.sign(x)*Math.abs(x)**k
const range=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))

// All dimensions are metres in the driver's head frame. All curved panels,
// grab handles and cockpit rims are actual surfaces, so head movement changes
// the visible sidewalls. group consolidation happens after assembly.
function skin(group,material,rows){
 const w=rows[0].length,p=[],uv=[],indices=[]
 for(let i=0;i<rows.length;i++)for(let j=0;j<w;j++){
  p.push(...rows[i][j]);uv.push(i/(rows.length-1),j/(w-1))
  const k=i*w+j
  if(i&&j)indices.push(k-w-1,k-1,k,k-w-1,k,k-w)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 group.add(new T.Mesh(geo,material))
}
function section(group,m,rows,a,b){
 skin(group,m,rows.map(r=>r.slice(a,b+1)))
}
function stitch(group,material,path,radius=.0011){
 // A dashed bead is cheaper than hundreds of cylinders, and the ends of
 // each stitch follow the true curved seam as the wheel turns.
 const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)))
 const n=Math.min(220,Math.ceil(curve.getLength()/.008)),p=[],uv=[],indices=[]
 for(let j=0;j<n;j++){
  const a=curve.getPointAt(j/n),b=curve.getPointAt((j+.58)/n)
  const cross=new T.Vector3().subVectors(b,a).cross(new T.Vector3(0,.56,.854)).normalize().multiplyScalar(radius)
  const k=p.length/3
  for(const t of [a,b])for(const s of [-1,1]){
   const f=t.clone().addScaledVector(cross,s);p.push(f.x,f.y,f.z);uv.push(0,0)
  }
  indices.push(k,k+1,k+2,k+1,k+2,k+3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals();group.add(new T.Mesh(geo,material))
}
function rimTube(group,mat,curve,r=.002,n=76,closed=true){
 const line=new T.CatmullRomCurve3(curve.map(v=>new T.Vector3(...v)),closed)
 group.add(new T.Mesh(new T.TubeGeometry(line,n,r,7,closed),mat))
}
const shapes={
 // screen centre, size, inward angle, cluster arch radius and deck rake
 6:[.389,-.251,-.714,.263,.155,-.148,.127,.065],
 7:[.363,-.248,-.714,.278,.148,-.186,.098,.098],
 8:[.327,-.216,-.672,.257,.147,-.31,.075,.151],
 9:[.367,-.222,-.703,.26,.151,-.185,.114,.092],
 10:[.413,-.238,-.743,.308,.133,-.161,.146,.07],
 11:[.39,-.259,-.714,.298,.151,-.217,.083,.118],
 12:[.391,-.228,-.728,.248,.146,-.163,.114,.069],
 13:[.385,-.251,-.703,.141,.108,-.139,.139,.109],
 14:[.393,-.223,-.682,.37,.202,-.141,.09,.059],
 16:[.37,-.236,-.707,.21,.181,-.18,.089,.115],
 17:[.358,-.226,-.683,.254,.156,-.263,.115,.154],
 18:[.342,-.223,-.692,.234,.149,-.284,.088,.122]
}
export function roadCabin(c,id,cfg,tools){
 const {dash,wheel,hood}=c
 const {grain,phong,black,leather,metal,rubber,fascia,grip,trim,accent,glow,red,mesh,block,pipe,display,ring,disc}=tools
 const [sx,sy,sz,sw,sh,yaw,arch,rake]=shapes[id]
 const race=[7,8,10,12,13,16,17,18].includes(id),ev=id===14,lux=id===13
 const classic=id===6||id===9||id===12
 const ink=phong(0x0b0d11,19,0x171921),satin=phong(0x191c21,49,0x656b79)
 const thread=new T.MeshBasicMaterial({color:[0xb4b4b1,0xd36141,0xe35041,0xacaeb1,0xc1a78e,0xda5141,0xe7b890,0xc9b89b,0xc9cdd3,0,0xda9345,0xc9cfdf,0xa72c35][id-6],side:T.DoubleSide})
 const hide=cfg.upholstery>=0?cfg.upholstery:[0xbdbab2,0x393c46,0x9a241d,0x32353b,0x33363b,0x30343c,0xb4552c,0xe1caab,0xe4e4e2,0,0xd1ccbe,0x48352b,0x26282d][id-6]
 const tone=c.seatMaterial=grain(phong(hide,20,0x39383b),c.trimMaps.ceramic,3.7)
 tone.userData.factory=hide
 const ice=new T.MeshBasicMaterial({color:0x9eabb8,side:T.DoubleSide})
 const piano=phong(0x101215,69,0x434753)
 black.color.setHex(0x696c73)
 leather.map=c.trimMaps.hide
 leather.color.setHex(0x787d85)
 rimCluster()
 panels()
 consoleAndVents()
 footwell()
 selector()
 makeWheel()
 surround()
 exterior()

 // Fixed console and mirror pieces can share a single draw per finish with
 // the dash. Dynamic screens still have their own canvas or render target.
 function fold(group){
  group.updateMatrix()
  for(const item of group.children.slice()){
   item.applyMatrix4(group.matrix)
   dash.add(item)
  }
  dash.remove(group)
 }
 function panels(){
  const rail=[]
  for(let q=0;q<=72;q++){
   const x=-.638+1.971*q/72
   const center=bell(x,sx,lux?.13:.211),driver=bell(x,-.03,.218)
   const wave=ev?.009:lux?.066:id===8?.042:.026
   const u=(x-.33)/.988
   const z=-.797+rake*u*u+.028*driver+.018*center+.016*Math.sin(x*4)
   const y=(ev?-.214:lux?-.218:id===8?-.223:-.202)+wave*driver-.011*u*u+.009*Math.cos(x*4.7)
   const a=wave*(.64*bell(x,.88,.247)-center)
   rail.push([[x,y-.137,-1.37],[x,y+.019,-1.138],[x,y+.023,-.995],[x,y+.016,z-.127],
     [x,y+.012,z-.067],[x,y+.005,z-.021],[x,y-.008,z-.002],[x,y-.028,z+.009],
     [x,y-.044,z+.011],[x,y-.049,z+.012],[x,y-.056,z+.011],[x,y-.059,z+.009],
     [x,y-.076+a*.42,z+.002],[x,y-.116+a,z-.001],[x,y-.128+a,z+.007],
     [x,y-.139+a,z+.014],[x,y-.155+a,z+.022],[x,y-.187+a,z+.012],
     [x,y-.238+a,z-.044],[x,y-.327,z-.098],[x,y-.57,z-.114]])
  }
  section(dash,black,rail,0,5)
  section(dash,leather,rail,5,9)
  section(dash,ev?ice:metal,rail,9,10)
  section(dash,ink,rail,10,11)
  section(dash,ev||lux?tone:id===11?piano:fascia,rail,11,14)
  section(dash,id===8||id===12?tone:metal,rail,14,15)
  section(dash,lux||ev||id===12?tone:black,rail,15,19)
  section(dash,rubber,rail,19,20)
  if(!ev){
   const path=rail.map(r=>[r[4][0],r[4][1]+.003,r[4][2]])
   stitch(dash,thread,path)
   stitch(dash,thread,path.map(([x,y,z])=>[x,y-.0005,z+.008]))
  }
  if(lux){
   // Padded wrap flowing over both sides of the centre spine.
   const saddle=range(42,t=>{
    const x=.506+.769*t,z=-.689+.076*t,y=-.179-.128*(t-.52)**2
    return [[x,y-.061,z-.113],[x,y-.019,z-.072],[x,y-.014,z-.033],[x,y-.026,z+.013],
            [x,y-.041,z+.026],[x,y-.111,z+.021],[x,y-.15,z+.011],[x,y-.184,z-.052]]
   })
   skin(dash,tone,saddle)
   rimTube(dash,ink,saddle.map(r=>r[5]),.004,44,false)
   stitch(dash,thread,saddle.map(r=>[r[3][0],r[3][1],r[3][2]+.002]))
  }
  if(id===9||id===6||id===11||id===8){
   // One unbroken brow over the cluster and the infotainment stack.
   const start=-.281,end=sx+sw*.5+(id===6?.106:.08)
   const path=range(40,t=>[start+(end-start)*t,-.18+.064*bell(t,.239,.242)+.033*bell(t,.753,.239),-.75+.009*Math.cos(t*tau)])
   rimTube(dash,leather,path,.019,58,false)
  }
 }

 function rimCluster(){
  const cx=-.047,cy=ev?-.234:classic||id===7?-.239:-.233,cz=-.686
  const w=ev?.366:id===8?.395:id===10||id===13||id===16?.364:classic||id===7?.353:.388,h=classic||id===7?.135:.151
  const single=id===13||id===10||id===16
  const brow=range(54,t=>{
   const u=Math.cos(t*Math.PI)
   const dx=u*(w*.5+.031)
   const bend=single?bell(u,0,.528):classic?.59*bell(Math.abs(u),.546,.376)+.33:.78
   const y=cy+(.081+arch*.246*bend)*Math.pow(Math.sin(t*Math.PI),id===8||ev?.296:.596)
   const z=cz-.008+.013*u*u
   return [[cx+dx,cy-.096,z-.254],[cx+dx,y-.029,z-.176],[cx+dx,y+.007,z-.087],
           [cx+dx,y+.011,z-.038],[cx+dx,y+.006,z+.011],[cx+dx,y-.003,z+.024],
           [cx+dx,y-.013,z+.016],[cx+dx,y-.017,z-.032]]
  })
  section(dash,lux?tone:leather,brow,0,5);section(dash,satin,brow,5,7)
  rimTube(dash,classic||lux?metal:trim,brow.map(r=>r[5]),.0027,68,false)
  stitch(dash,thread,brow.map(r=>[r[4][0],r[4][1]+.0017,r[4][2]]))
  block(dash,ink,cx,cy,cz-.018,w+.057,h+.034,.039,.043)
  const cluster=makeCluster(c,id,display,cfg.units)
  mesh(dash,new T.PlaneGeometry(w,h),cluster.material,cx,cy,cz+.008)
  if(classic||id===7||single){
   for(const offset of single?[0]:[-.298,.298]){
    const x=cx+offset*w,r=(single?.481:.456)*h
    ring(dash,trim,x,cy,cz+.012,r+.003,.0043)
    ring(dash,metal,x,cy,cz+.018,r+.003,.0019)
    ring(dash,rubber,x,cy,cz+.005,r,.0026)
   }
  }
  // A recessed steering column and two stalks sit under the instrument glass.
  block(dash,black,cx,-.334,-.622,.177,.114,.182,.042)
  for(const s of [-1,1]){
   pipe(dash,rubber,.008,[cx+s*.054,-.303,-.624],[cx+s*.112,-.278,-.616],[cx+s*.208,-.254,-.598])
   block(dash,black,cx+s*.207,-.254,-.598,.067,.028,.033,.012).rotation.z=s*.168
   for(const offset of [-.015,-.007,.009])block(dash,trim,cx+s*(.207+offset),-.253,-.579,.002,.017,.002,.0007)
  }
 }

 function acVent(group,x,y,z,w,h,round=false){
  if(round){
   const r=w*.5
   disc(group,ink,x,y,z,r)
   ring(group,metal,x,y,z+.002,r,.0047)
   ring(group,trim,x,y,z+.002,r*.827,.006)
   for(let j=-2;j<=2;j++){
    const step=.275*j
    block(group,black,x,y+step*r,z+.006,r*1.54*Math.sqrt(1-step*step),.006,.013,0)
   }
   block(group,metal,x,y,z+.013,w*.28,.006,.009,.002)
   return
  }
  block(group,trim,x,y,z,w+.011,h+.011,.028,.016)
  block(group,ink,x,y,z+.012,w,h,.02,.014)
  const vertical=w<h
  for(let j=-2;j<=2;j++){
   block(group,satin,x+(vertical?j*w*.155:0),y+(vertical?0:j*h*.155),z+.021,
    vertical?.005:w*.91,vertical?h*.834:.0048,.013,0)
  }
  block(group,metal,x,y,z+.03,vertical?.027:.038,vertical?.009:.007,.008,.002)
 }
 function knob(group,x,y,z,r){
  const q=mesh(group,new T.CylinderGeometry(r,r*.898,.022,30),trim,x,y,z)
  q.rotation.x=Math.PI*.5
  ring(group,metal,x,y,z+.011,r,.0029)
  disc(group,rubber,x,y,z+.013,r*.853)
  block(group,ice,x,y+r*.511,z+.014,.002,.009,.003,0)
  for(let j=-2;j<=2;j++){
   const a=j*.7
   block(group,metal,x+Math.sin(a)*(r+.003),y+Math.cos(a)*(r+.003),z+.006,.0017,.0017,.009,0)
  }
 }
 function consoleAndVents(){
  const group=new T.Group()
  group.position.set(sx+(id===8?.047:0),sy,sz)
  group.rotation.set(ev?-.08:-.109,yaw,0)
  dash.add(group)
  if(lux){
   // A tall, upholstered waterfall and four machined rotary controls. The
   // central analogue speed dial carries the instruments on this layout.
   const spine=range(24,t=>{
    const y=-.545+.402*t,x=.379+.026*(1-t),z=-.465-.267*t**.82,w=.087-.026*Math.sin(t*Math.PI)
    return [[x-w-.035,y,z-.089],[x-w-.019,y,z],[x-w,y,z+.009],[x,y,z+.016],
            [x+w,y,z+.009],[x+w+.023,y,z-.009],[x+w+.04,y,z-.083]]
   })
   skin(dash,satin,spine)
   for(let j of [1,5])rimTube(dash,metal,spine.map(r=>r[j]),.005,32,false)
   for(let j=0;j<4;j++){
    const row=spine[9+j*4][3]
    knob(dash,row[0],row[1],row[2]+.015,.0214)
   }
   acVent(dash,.257,-.235,-.666,.069,.072,true)
   acVent(dash,.544,-.226,-.655,.069,.072,true)
   c.screen=null
  }else{
   const punch=id===9||id===6
   const frame=ev?.015:punch?.025:id===11?.031:.018
   const mat=ev?trim:id===12?tone:classic?leather:fascia
   block(group,mat,0,0,-.051,sw+2*frame+.018,sh+frame*2+.019,ev?.061:.116,.023)
   block(group,metal,0,0,.008,sw+.024,sh+.024,.024,.014)
   block(group,piano,0,0,.018,sw+.021,sh+.022,.012,.014)
   c.screen=display(584,296,.72)
   mesh(group,new T.PlaneGeometry(sw,sh),c.screen.material,0,0,.030)
   if(ev){
    // Open shelf, floating screen and slim full-width outlet.
    block(group,trim,0,-.103,-.038,.068,.082,.051,.009)
    pipe(dash,ink,.007,[-.564,-.22,-.724],[-.257,-.233,-.723],[.732,-.252,-.754],[1.19,-.249,-.701])
   }else{
    if(punch){
     for(const s of [-1,1])acVent(group,s*(sw*.5+.053),-.003,-.013,.054,sh*.973)
    }else if(id===7){
     for(const sign of [-1,1])acVent(group,sign*.081,-.141,.017,.097,.095,true)
    }else if(id===11){
     acVent(group,0,.112,-.045,.291,.051)
     block(group,trim,0,-.165,.023,.315,.117,.062,.016)
     block(group,piano,0,-.165,.056,.305,.108,.009,.012)
     for(const s of [-1,1]){
      knob(group,s*.108,-.163,.066,.019)
      for(let j=0;j<3;j++)block(group,satin,s*(.027+.021*j),-.163,.068,.017,.029,.009,.003)
     }
    }else if(id===8){
     // Raised rail between the operator and passenger, with individual keys.
     const path=[[.655,-.439,-.413],[.614,-.33,-.51],[.553,-.235,-.619],[.5,-.161,-.749]]
     pipe(dash,tone,.041,...path)
     pipe(dash,satin,.021,...path.map(([x,y,z])=>[x-.017,y+.025,z+.006]))
     const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
     for(let k=0;k<17;k++){
      const q=curve.getPoint(k/17)
      block(dash,k%4===0?trim:satin,q.x-.025,q.y+.044,q.z+.024,.023,.009,.016,.001).rotation.x=.713
      block(dash,k===9?red:ice,q.x-.025,q.y+.05,q.z+.029,k===9?.008:.006,.0017,k===9?.008:.002,0).rotation.x=.713
     }
    }else{
     acVent(group,0,-.141,.007,sw,.061)
     if(id===10){
      // Chronometer in its own pod above the centre of the dashboard.
      const housing=mesh(dash,new T.SphereGeometry(1,22,13),black,.37,-.157,-.872)
      housing.scale.set(.057,.058,.101)
      disc(dash,satin,.37,-.154,-.775,.045);ring(dash,metal,.37,-.154,-.774,.044,.0025)
      for(let a=0;a<12;a++){
       const theta=a*tau/12
       block(dash,glow,.37+.035*Math.sin(theta),-.154+.035*Math.cos(theta),-.771,.0025,.005,.001,0).rotation.z=-theta
      }
      pipe(dash,ice,.002,[.356,-.139,-.77],[.37,-.154,-.77],[.389,-.144,-.77])
     }
    }
    if(![11,7,8].includes(id)){
     const h=punch?-.121:-.096
     for(let s of [-1,1]){
      knob(group,s*(sw*.5-.019),h,.048,.022)
      for(let j=0;j<3;j++){
       const x=s*(.019+.023*j)
       block(group,black,x,h,.036,.022,.024,.018,.003)
       block(group,ice,x,h+.001,.047,.008,.0014,.002,0)
      }
     }
     block(group,red,0,h,.039,.009,.009,.003,.001).rotation.z=.777
    }
   }
   fold(group)
  }
  if(!ev){
   const round=id===7||lux||id===12
   acVent(dash,-.347,-.261,-.608,round?.104:.114,round?.099:.079,round)
   acVent(dash,1.084,-.258,-.681,round?.104:.186,.084,round)
  }
  if(id===12){
   const ledge=range(32,t=>[.227+.88*t,-.322+.018*Math.sin(t*Math.PI),-.652+.028*t])
   rimTube(dash,tone,ledge,.026,40,false)
   stitch(dash,thread,ledge.map(([x,y,z])=>[x,y+.019,z+.017]))
  }
 }

 function footwell(){
  // A footwell behind the perforated lower glovebox comes right up to the
  // door cards. Close the lower dash even at the limit of a side glance.
  const lower=range(30,t=>{
   const x=-.622+1.945*t
   const knee=.064*Math.cos(2*Math.PI*t)
   return [[x,-.338,-.87],[x,-.388,-.736+knee*.4],[x,-.41,-.703+knee*.4],
           [x,-.428,-.707+knee*.4],[x,-.441,-.718+knee*.4],[x,-.521,-.787],
           [x,-.582,-.892],[x,-.895,-.993],[x,-.879,.412]]
  })
  section(dash,leather,lower,0,4)
  section(dash,black,lower,4,6)
  section(dash,rubber,lower,6,8)
  for(const row of [lower[0],lower.at(-1)]){
   skin(dash,black,[row,row.map(([x,y,z])=>[x,-.966,z])])
  }
  const top=lower.slice(19,29).map(r=>r[2])
  rimTube(dash,ink,top,.004,21,false)
  if(!ev)block(dash,trim,.832,-.431,-.722,.096,.017,.017,.004)
  if(!lux&&!ev){
   const base=range(20,t=>{
    const z=-.694+.438*t*t
    const y=-.325-.244*t,w=.185-.052*t
    return [[sx-w-.021,y-.009,z-.035],[sx-w,y,z],[sx-w+.016,y,z+.011],
            [sx-w+.03,y,z+.006],[sx+w-.03,y,z+.006],[sx+w-.016,y,z+.011],
            [sx+w,y,z],[sx+w+.021,y-.009,z-.035]]
   })
   section(dash,leather,base,0,1);section(dash,trim,base,1,3)
   section(dash,fascia,base,3,4);section(dash,trim,base,4,6)
   section(dash,leather,base,6,7)
   if(id!==11){
    const z=id===8?-.588:-.603
    const y=id===10||id===7?-.415:-.409
    block(dash,piano,sx,y,z,.262,.052,.044,.009)
    for(let j=-3;j<=3;j++){
     const x=sx+.034*j
     block(dash,j===0?ink:trim,x,y,z+.029,.03,.031,.018,.004)
     if(j===0){
      for(const sign of [-1,1])block(dash,red,x+sign*.003,y+.004,z+.04,.0017,.01,.002,0).rotation.z=sign*.54
      block(dash,red,x,y,z+.04,.012,.0015,.002,0)
     }else{
      block(dash,ice,x,y+.005,z+.04,.009,.00145,.002,0)
      if(j===1||j===-2)block(dash,ice,x,y+.005,z+.04,.0016,.009,.002,0)
      if(j===-1||j===3)block(dash,metal,x,y-.009,z+.04,.012,.0018,.002,0)
     }
    }
   }
  }
  for(const sign of [-1,1]){
   const x=fitted[id].seat[0]+sign*.917
   block(dash,leather,x,-.525,-.321,.089,.644,1.42,.038)
   const line=range(21,t=>[x-sign*(.087+.031*Math.sin(t*3.14159)),-.357+.121*t-.062*t*t,-.128-.575*t])
   rimTube(dash,metal,line,.0042,28,false)
   const pull=range(13,t=>[x-sign*(.093+.046*Math.sin(t*3.14)),-.334+.039*t,-.366-.197*t])
   rimTube(dash,metal,pull,.0098,21,false)
   const hole=pull.map(([x,y,z])=>[x+sign*.019,y-.038,z])
   rimTube(dash,ink,hole,.032,21,false)
  }
 }

 // The controls follow the rake of the transmission tunnel, inside the
 // trim rails. One small texture carries both the drive-mode legend and
 // the switch labels. The mechanical controls have their own depth.
 function selector(){
  if(ev)return
  const panel=new T.Group()
  const lever=classic||id===7,short=id===10||id===11
  panel.position.set(lux?.383:sx,lux?-.496:-.482,lux?-.425:-.489)
  panel.rotation.x=-(lux?.78:1.066)
  panel.rotation.y=id===8?-.135:-.045
  dash.add(panel)
  const w=lux?.124:id===8?.232:.248
  block(panel,satin,0,-.039,-.018,w+.018,.222,.036,.014)
  block(panel,piano,0,-.039,.002,w,.215,.016,.014)
  const labels=display(512,384)
  labels.map.generateMipmaps=true;labels.map.minFilter=T.LinearMipmapLinearFilter
  const g=labels.g
  g.fillStyle='#0b1016';g.fillRect(0,0,512,384)
  g.strokeStyle='#434b54';g.lineWidth=2
  g.beginPath();g.roundRect(2,2,508,380,26);g.stroke()
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#aeb5be';g.font='600 22px Arial'
  const x=lux?414:id===8?102:257
  for(let j=0;j<4;j++){
   const y=57+j*47
   g.fillStyle='#becbd9'
   g.fillText('PRND'[j],x,y)
  }
  for(let j=0;j<3;j++){
   const y=50+j*68
   g.fillStyle='#8998a7'
   if(!lux)g.fillText(['MODE','ESC','AUTO'][j],411,y)
  }
  if(!lux){g.beginPath();g.moveTo(292,30);g.lineTo(292,312);g.stroke()}
  mesh(panel,new T.PlaneGeometry(w-.009,.203),labels.material,0,-.039,.014)
  if(!lux){
   for(let j=0;j<3;j++){
    const y=.035-j*.036
    block(panel,trim,.038,y,.014,.024,.027,.011,.002)
    block(panel,ice,.039,y+.006,.021,.011,.0015,.001,0)
   }
   const dialX=id===8?.073:.067
   knob(panel,dialX,-.082,.02,.033)
   ring(panel,ink,dialX,-.082,.033,.026,.0024)
  }
  if(id===8){
   // Independent push/pull keys beside the drive mode dial.
   for(let j=0;j<4;j++){
    const y=.031-j*.026
    block(panel,rubber,-.032,y,.015,.042,.02,.013,.004)
    block(panel,j===0||j===2?trim:metal,-.032,y+.004,.024,.041,.008,.008,.002)
   }
  }else{
   const x=lux?-.014:-.056
   const h=lever?.087:short?.042:.055
   const gaiter=range(10,t=>{
    const width=(short?.031:.043)-.018*t
    return range(24,u=>{
     const a=tau*u,wrinkle=.002*Math.sin(6*a+.54*t)*Math.sin(t*Math.PI)
     return [x+(width+wrinkle)*power(Math.cos(a),.767),
      -.038+(.068-.041*t)*power(Math.sin(a),.717)+.041*t,.011+h*t]
    })
   })
   skin(panel,leather,gaiter)
   rimTube(panel,trim,gaiter[0].slice(0,-1),.0026,33)
   for(const idx of [5,19])stitch(panel,thread,gaiter.map(r=>r[idx]),.001)
   const grip=range(12,t=>range(24,u=>{
    const e=u*tau,r=.027+.01*Math.sin(t*Math.PI)-.021*t**6
    return [x+r*power(Math.cos(e),.72),.002+r*power(Math.sin(e),.72)*(lever?1.37:1.06)+t*.009,h+.006+.041*t]
   }))
   skin(panel,trim,grip.slice(0,4))
   skin(panel,id===12?tone:rubber,grip.slice(3,11))
   skin(panel,satin,grip.slice(10))
   block(panel,black,x,.01,h+.047,.041,.042,.004,.01)
   block(panel,metal,x,.003,h+.051,.025,.002,.002,0)
  }
  fold(panel)
 }

 function makeWheel(){
  const dx=-.042,rad=ev?.171:id===8?.191:.183
  wheel.position.set(dx,ev?-.289:-.292,ev?-.541:-.524)
  wheel.rotation.x=-.208
  const padded=id===12?tone:leather
  // A swept variable section gives the hand grips a palm bulge and thumb
  // recess. The yoke is open at the top. The Vivet has a squared top rail.
  function rim(t){
   const a=ev?(2.73+3.965*t):t*tau
   const f=id===8||id===17||id===18?.582:ev?.57:id===6||id===9?.883:.958
   const x=rad*power(Math.cos(a),f)
   let y=(ev?.126:id===8?.168:.181)*power(Math.sin(a),f)
   if(race||id===9)y=Math.max(y,-.139-.009*(x/rad)**2)
   return [x,y,.006+.005*Math.cos(2*a)]
  }
  const seats=range(104,t=>{
   const [x,y,z]=rim(t)
   const a=rim(t-.0002),b=rim(t+.0002)
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])-Math.PI*.5
   const scale=bell(y,.035,.047)
   const h=.0189+.0063*scale
   return range(12,j=>[x+h*Math.cos(j*tau)*Math.cos(angle),y+h*Math.cos(j*tau)*Math.sin(angle),
                            z+(.019+.0046*scale)*Math.sin(j*tau)])
  })
  skin(wheel,padded,seats)
  for(const sign of [-1,1]){
   const part=seats.filter(row=>Math.sign(row[0][0])===sign&&Math.abs(row[0][1])<.123)
   if(!ev&&part.length>4){
    const gripSection=part.map(row=>{
     const [x,y,z]=row[0]
     return row.map(q=>[q[0]+sign*.0014,q[1],q[2]+Math.sign(q[2]-z)*.0014])
    })
    if(sign>0){
     const j=gripSection.findIndex(r=>r[0][1]<0)
     if(j>0)gripSection.push(...gripSection.splice(0,j))
    }
    skin(wheel,grip,gripSection)
   }
   if(ev){
    const pos=rim(sign===1?1:0)
    block(wheel,black,...pos,.041,.042,.045,.016)
   }
   // Thumb switches are sloped radially inwards, with recessed key beds.
   const rails=range(12,t=>{
    const x=sign*(.037+.127*t),y=.018*t**2,z=.013+.013*t
    const w=.051-.036*t+.013*t*t
    return [[x,y+w,z-.028],[x,y+w,z+.008],[x,y+w-.004,z+.014],
            [x,y-w+.006,z+.016],[x,y-w,z+.01],[x,y-w,z-.031]]
   })
   skin(wheel,classic?metal:trim,rails)
   section(wheel,ink,rails.map(r=>r.map(([x,y,z])=>[x,y,z+.0016])),2,3)
   if(ev||id===10||lux){
    knob(wheel,sign*.119,.009,.036,.0115)
    for(const side of [-1,1])block(wheel,ice,sign*.094,.009+side*.009,.039,.005,.0018,.001,0)
   }else{
    for(let q=0;q<3;q++){
     const x=sign*(.092+.021*q),y=.004+.003*q
     block(wheel,rubber,x,y,.035,.019,.028,.009,.003)
     if(q===0){
      ring(wheel,ice,x,y,.041,.004,.0009)
      block(wheel,ice,x,y+.004,.042,.0016,.005,.001,0)
     }else if(q===1){
      block(wheel,ice,x,y,.041,.008,.0015,.001,0)
      block(wheel,ice,x,y,.041,.0015,.008,.001,0)
      block(wheel,trim,x,y-.011,.04,.011,.002,.002,0)
     }else{
      for(const s of [-1,1])block(wheel,ice,x+s*.0025,y,.041,.007,.0016,.001,0).rotation.z=sign*s*.58
     }
    }
   }
   if(!ev){
    block(wheel,metal,.147*sign,.005,-.034,.031,.088,.013,.012).rotation.z=-sign*.333
    block(wheel,black,.138*sign,.032,-.025,.015,.003,.004,0)
    if(sign>0)block(wheel,black,.138,.032,-.025,.003,.015,.004,0)
   }
   const lower=range(9,t=>{
    const x=sign*(.064-.035*t),y=-.035-t*(ev?.081:.108),z=.016-.009*t
    return [[x,y,z+.005],[x-sign*.01,y,z+.012],[x-sign*.028,y,z+.008],[x-sign*.031,y,z-.016]]
   })
   skin(wheel,metal,lower);section(wheel,black,lower,1,3)
  }
  const seam=seats.map(row=>[row[5][0],row[5][1],row[5][2]+.001])
  stitch(wheel,thread,seam,.0011)
  if(race&&!lux)block(wheel,accent,0,id===8?.168:.181,.002,.009,.04,.044,.003)
  const rounded=id===7||id===10||lux
  if(rounded){
   const pad=mesh(wheel,new T.SphereGeometry(1,30,16),padded,0,.001,.026)
   pad.scale.set(.072,.072,.027)
   ring(wheel,trim,0,0,.034,.071,.004)
   ring(wheel,metal,0,0,.037,.069,.0016)
  }else{
   // A tapered airbag cover, stitched on both shoulders. The bottom
   // radius narrows into the lower spoke on the mid-engine car.
   const yoke=id===8||id===17||id===18
   const cap=range(10,t=>range(52,u=>{
    const a=tau*u,sy=power(Math.sin(a),yoke?.67:.539)
    const width=.079*(yoke?.9+sy*.176:1.+.039*sy)
    const f=1.-.147*t**4
    return [f*width*power(Math.cos(a),yoke?.7:.551),-.002+sy*f*(yoke?.067:.062),.017+.043*t+.004*(1.-sy*sy)*t]
   }))
   skin(wheel,leather,cap)
   rimTube(wheel,metal,cap[6].slice(0,-1),.0027,56)
   const top=range(9,t=>cap.at(-1).map(([x,y,z])=>[x*(1-t),y*(1-t),z+.005*(1-(1-t)**2)]))
   skin(wheel,grip,top)
   stitch(wheel,thread,cap[8],.00082)
  }
  const mark=display(160,160);badge(mark.g,id,160)
  mark.material.transparent=true;mark.material.depthWrite=false
  mesh(wheel,new T.PlaneGeometry(.047,.047),mark.material,0,.002,rounded?.054:.0698)
 }

 function surround(){
  const center=fitted[id].seat[0],high=id===6||id===11
  for(let s of [-1,1]){
   const p=range(26,t=>{
    const dy=.435-.697*t,dx=center+s*(.724+.199*t+.031*Math.sin(Math.PI*t))
    const z=-.348-.698*t*(high?.823:1.)
    return [[dx+s*.065,dy,z-.033],[dx+s*.016,dy,z-.049],[dx-s*.023,dy,z-.043],
            [dx-s*.046,dy,z-.019],[dx-s*.052,dy,z+.017],[dx-s*.039,dy,z+.04],
            [dx+s*.018,dy,z+.084],[dx+s*.066,dy,z+.094]]
   })
   section(dash,ink,p,0,2);section(dash,black,p,2,6);section(dash,trim,p,6,7)
   stitch(dash,thread,p.map(r=>r[4]))
   const door=range(29,t=>{
    const z=.16-1.136*t,x=center+s*(.901-.048*Math.sin(t*3.14159))
    const y=-.242+.054*t-.024*Math.sin(t*Math.PI)
    return [[x+s*.12,y,z],[x+s*.061,y+.009,z],[x,y,z],[x-s*.018,y-.023,z],
     [x-s*.024,y-.069,z],[x-s*.036,y-.074,z],[x-s*.027,y-.109,z],
     [x-s*.011,y-.135,z],[x-s*.019,y-.193,z],[x-s*.053,y-.226,z],[x-s*.053,y-.53,z]]
   })
   section(dash,black,door,0,3)
   section(dash,id===12||lux||ev?tone:fascia,door,3,5)
   section(dash,trim,door,5,6)
   section(dash,leather,door,6,8)
   section(dash,id===6||ev?tone:rubber,door,8,10)
   const rail=door.map(([a,b,c,d,e,f,g,h,i])=>{
    const [x,y,z]=i
    const peak=.034*bell(z,-.33,.196)
    return [[x,y+peak,z],[x-.068*s,y+peak+.011,z],[x-.091*s,y+peak+.004,z],[x-.097*s,y+peak-.026,z],[x-.096*s,y+peak-.039,z],[x-.042*s,y+peak-.084,z]]
   })
   section(dash,leather,rail,0,3)
   section(dash,ink,rail,3,5)
   stitch(dash,thread,rail.map(r=>r[2]))
   rimTube(dash,metal,door.map(r=>r[5]),.0032,39,false)
   const grab=door.slice(11,19).map((r,j)=>[r[5][0]-s*.04,r[5][1]-.058+.047*Math.sin(j*.31),r[5][2]])
   rimTube(dash,metal,grab,.011,23,false)
   const speaker=mesh(dash,new T.SphereGeometry(1,16,8),grip,center+s*.77,-.201,-.799)
   speaker.scale.set(.065,.041,.074)
  }
  // Headliner, sun visor and an independently rendered rear-view mirror.
  skin(dash,black,range(23,t=>{
   const x=-.541+t*1.797,h=(high?.387:.362)-.061*(t-.5)**2
   return [[x,h+.102,-.143],[x,h+.008,-.376],[x,h,-.556],[x,h+.009,-.631],[x,h+.063,-.651]]
  }))
  block(dash,black,-.037,.362,-.492,.393,.077,.07,.018)
  block(dash,trim,-.049,.325,-.49,.291,.004,.041,.002)
  const mirror=new T.Group()
  dash.add(mirror);mirror.position.set(.267,high?.259:.251,-.588);mirror.rotation.y=-.183
  block(mirror,rubber,0,.067,-.078,.047,.147,.047,.009)
  block(mirror,trim,0,0,-.012,.283,.089,.044,.025)
  block(mirror,ink,0,0,.009,.28,.086,.018,.022)
  mesh(mirror,new T.PlaneGeometry(.262,.065),c.rearMaterial(),0,0,.024)
  fold(mirror)
 }

 function exterior(){
  const f=fitted[id],center=f.seat[0],width=f.W
  const reach=f.L
  const shell=range(27,t=>{
   const z=-.872-(reach-.876)*t
   return range(42,u=>{
    const x=u*2-1,k=Math.abs(x)
    const crown=bell(k,classic?.337:.706,.19)*(.095+(id===10?.031:0))
    const y=-.338+.076*(1-k*k)+crown*bell(t,.46,.357)-(.078+rake*1.52)*t**2
    return [center+x*width*(1-.109*t**3),y,z+.261*k**3*t**4]
   })
  })
  skin(hood,c.paint,shell)
  for(const s of [-1,1]){
   const k=s===1?38:4
   rimTube(hood,c.paint,shell.map(r=>r[k]),.009,32,false)
  }
 }
}
