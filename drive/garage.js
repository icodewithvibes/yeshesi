import {activeWing} from './aero.js'
import {fitVinyl} from './wrap-fit.js'
import {fitted} from './fitment.js'
import {assemble} from './body-kit.js'
import {pickup,pickupTrim,pickupWheel} from './pickup.js'
import * as T from './three.js'
import {Batch} from './mesh.js'
export const outlets=[.59,.249,.561,.568,.34,.583,.598,.537,.544,.647,.289,.573,.561,.244,0,0]
export const profile=[
 [2.29,1.37,.963,.978,.746],[2.255,1.365,1.005,.887,.678],[2.128,1.264,.918,1,.781],[2.45,1.483,1.01,1.13,.917],[2.018,1.198,.933,.874,.644],[2.435,1.444,.992,.935,.718],[2.404,1.458,.972,1.148,.917],[2.416,1.407,.957,.969,.763],[2.316,1.359,.967,.898,.673],[2.55,1.526,1.014,.982,.785],[2.278,1.226,.952,.873,.768],[2.485,1.469,.984,1.066,.859],[2.354,1.394,.969,.973,.797],[2.264,1.355,1.039,.91,.759],[2.502,1.48,.989,.953,.797],[pickup.half,pickup.rear,pickup.width,1.27,1.226]]
for(const [id,body] of Object.entries(fitted)){
 profile[id]=[body.L,body.rear,body.W,body.deck,body.tail[1]]
 outlets[id]=body.tip[0]
}
export async function readShell(i,lite=false){
 const key='drive/'+(lite?'traffic':'shell')+i+'.bin'
 const response=await fetch(globalThis.media?.[key]||key)
 if(!response.ok)throw new Error('Unavailable car mesh '+i+' ('+response.status+')')
 const buf=await response.arrayBuffer()
 const v=new DataView(buf),count=v.getUint32(0,true)
 if(!count||count>65535||buf.byteLength<=4+13*count||(buf.byteLength-4-13*count)%6)throw new Error('Incomplete car mesh '+i)
 // Decode directly into GPU-sized channels. No growing arrays of boxed numbers
 // survive in the full-detail or traffic cache.
 const p=new Float32Array(3*count),n=new Float32Array(3*count)
 const c=new Float32Array(4*count),uv=new Float32Array(2*count)
 let o=4
 for(let j=0;j<count;j++,o+=13){
  for(let k=0;k<3;k++){
   p[3*j+k]=v.getInt16(o+2*k,true)/9000
   n[3*j+k]=v.getInt8(o+6+k)/127
   c[4*j+k]=v.getUint8(o+9+k)/255
  }
  const surface=v.getUint8(o+12)
  c[4*j+3]=surface&127;uv[2*j+1]=surface&128?-4:0
 }
 // Choose a stable projection once per patch, in model space. Front,
 // shoulder and top vents keep the same spacing as the car rotates.
 for(let start=0;start<count;){
  if(c[4*start+3]!==85){start++;continue}
  let end=start,X=0,Y=0,Z=0
  while(end<count&&c[end*4+3]===85){
   X+=Math.abs(n[3*end]);Y+=Math.abs(n[3*end+1]);Z+=Math.abs(n[3*end+2]);end++
  }
  const plane=Y>Math.max(X,Z)?1:X>Z?2:0
  for(;start<end;start++)uv[start*2+1]=plane
 }
 fitVinyl(i,profile[i],p,c,uv,n)
 const idx=new Uint16Array(buf.slice(o))
 return {p,n,c,uv,idx}
}
function rim(b,x,z,s,style,pattern,N=56){
 const tau=Math.PI*2
 const pt=(r,a,d)=>[x+s*d,.35+r*Math.sin(a),z+r*Math.cos(a)]
 function ring(r1,r2,d1,d2,col,k=13){
  for(let j=0;j<N;j++){
   const a=j*tau/N,h=(j+1)*tau/N
   b.quad(pt(r1,a,d1),pt(r1,h,d1),pt(r2,h,d2),pt(r2,a,d2),col,k)
  }
 }
 // Radiused tire shoulders, raised lettering band, bead and polished flange.
 ring(.345,.35,-.25,-.222,0x15161a,59)
 ring(.35,.35,-.222,-.036,0x15161a,59)
 ring(.35,.346,-.036,-.018,0x15161a,59)
 ring(.346,.337,-.018,-.006,0x24252a,58)
 ring(.337,.321,-.006,.001,0x222329,58)
 ring(.321,.296,.001,.003,0x191b1f,58)
 ring(.296,.273,.003,-.002,0x191b20,58)
 ring(.273,.264,-.002,.003,0x141517,58)
 ring(.264,.259,.003,.009,0x9298a0,25)
 ring(.259,.25,.009,.009,0x666970,28)
 ring(.25,.245,.009,.001,0x989eb0,25)
 ring(.245,.238,.001,-.022,0x414752,28)
 ring(.238,.235,-.022,-.147,0x212229,13)
 ring(.236,0,-.137,-.137,0x0a0a0d)
 // Brushed, drilled disc and centre hat behind the curved fixed caliper.
 ring(.21,.094,-.094,-.094,0x676970,60)
 ring(.094,.074,-.094,-.08,0x2d3137)
 ring(.074,0,-.08,-.08,0x484f58)
 let dir=z>0?0:Math.PI
 for(let j=0;j<10;j++){
  const a=dir-.565+j*.113,h=a+.113,r=.207+.012*Math.sin(Math.PI*j/9)
  b.quad(pt(.144,a,-.057),pt(r,a,-.055),pt(r,h,-.055),pt(.144,h,-.057),0xffffff,26)
  b.quad(pt(r,a,-.055),pt(r,a,-.119),pt(r,h,-.119),pt(r,h,-.055),0xffffff,26)
  if(j===2||j===7)b.quad(pt(.16,a,-.053),pt(.216,a,-.053),pt(.216,a+.025,-.053),pt(.16,a+.025,-.053),0x202329,61)
 }
 // Five forged, turbine, forked Y, mesh, six-spoke track and directional split designs.
 const count=pattern?.[0]??[5,10,7,12,6,5][style]
 for(let j=0;j<count;j++){
  const theta=tau*j/count,split=pattern?pattern[3]!==0:[2,3,5].includes(style)
  const width=pattern?.[1]??[.122,.057,.034,.026,.087,.05][style]
  for(const branch of split?[-1,1]:[0]){
   const sweep=pattern?.[2]??[-.088,.297,.026,-.018,.045,.118][style]
   const fork=branch*(pattern?.[3]??[0,0,.157,.191,0,.188][style])
   let rows=[[.047,0,width*2.53,-.035],[.104,sweep*.18+fork*.11,width*1.42,-.021],[.201,sweep*.76+fork*.73,width,.006],[.25,sweep+fork,width*1.04,-.004]]
   let cross=rows.map(([r,a,w,h])=>{
    const c=theta+a
    return [pt(r,c-w,h-.029),pt(r,c-w,h-.006),pt(r,c-w*.7,h),pt(r,c+w*.65,h),pt(r,c+w,h-.006),pt(r,c+w,h-.029)]
   })
   for(let q=0;q<3;q++)for(let k=0;k<5;k++){
    const a=cross[q],h=cross[q+1],edge=k===0||k===4
    b.quad(a[k],a[k+1],h[k+1],h[k],edge?0x333944:k===1?0x949daa:0xffffff,edge?13:k===1&&style!==4?25:28)
   }
  }
 }
 ring(.068,.059,-.037,-.02,0xcdcfd3,28)
 ring(.059,0,-.02,-.02,0xb0bbce,28)
 ring(.031,.026,-.019,-.012,0x9199ab,25)
 ring(.026,0,-.012,-.012,0x14171b,13)
 for(let j=0;j<5;j++){
  const a=j*tau/5,pp=pt(.045,a,-.016)
  const screw=(r,k,d)=>[pp[0]+s*d,pp[1]+r*Math.sin(k*tau/6),pp[2]+r*Math.cos(k*tau/6)]
  for(let k=0;k<6;k++){
   b.quad(screw(.012,k,0),screw(.012,k+1,0),screw(.007,k+1,.006),screw(.007,k,.006),0x2e3138,13)
   b.quad(screw(.007,k,.006),screw(.007,k+1,.006),screw(.004,k+1,.009),screw(.004,k,.009),0xcbd1d8,25)
  }
 }
}
// Duplicate just the intake patches to form a perforated outer screen.
// The radiator remains on the inset surface. Both layers use the exact
// coachbuilt contour and bend together when a corner is damaged.
function screens(b,shell){
 const {p,c,idx,uv}=shell
 const add=new Map()
 for(let i=0;i<idx.length;i+=3){
  if(c[4*idx[i]+3]!==85)continue
  for(let j=i;j<i+3;j++){
   const k=idx[j]
   let id=add.get(k)
   if(id===undefined){
    const x=p[3*k],y=p[3*k+1],z=p[3*k+2]
    // 5.6 mm stand-off. The doors and upper ducts have a different
    // mounting plane to the nose and diffuser.
    const side=uv[k*2+1]===2,up=uv[k*2+1]===1
    id=b.p.length/3
    b.p.push(x+(side?.0056*Math.sign(x):0),y+(up?.0056:0),z+(side||up?0:.0056*Math.sign(z)))
    b.c.push(.117,.131,.149,90)
    b.uv.push(0,uv[k*2+1])
    uv[k*2]=-4
    add.set(k,id)
   }
   b.idx.push(id)
  }
 }
}
export function buildHero(mat,shell,i,cfg,lite=false){
 let b=new Batch(),[L,axle,W,h,taillight]=profile[i]
 if(!lite)screens(b,shell)
 if(!lite&&cfg.upgrades?.aero){activeWing(b,cfg.upgrades.aero,i,L,h);cfg={...cfg,wing:0}}
 if(fitted[i]){
  assemble(b,i,cfg,lite,rim)
  return combine(b,mat,shell,i)
 }
 const suv=i===3
 if(i!==15){
 b.face(0,taillight,L+.085,.54,.203,0x101217,13)
 b.face(0,taillight+.105,L+.091,.715,.012,0x3a414e,25)
 b.face(0,taillight-.103,L+.091,.717,.013,0x222633,13)
 if(!lite){
  b.face(0,taillight,L+(i===9?.132:.109),.139,.139,0xffffff,47)
  b.face(.459,taillight-.162,L+.056,.37,.07,0xffffff,48)
  if(i===6)b.face(-.231,.38,-L-.149,-.337,.106,0xffffff,49)
  else if(i===9)b.face(-.252,.622,-L-.134,-.268,.094,0xffffff,49)
  else if(i===7)b.face(-.221,.617,-L-.094,-.273,.093,0xffffff,49)
  else if(i===8)b.quad([.114,.568,-L+.041],[-.114,.568,-L+.041],[-.114,.616,-L+.174],[.114,.616,-L+.174],0xffffff,47)
  else b.face(0,.314,-L-(i===3?.188:i===5?.142:.143),-.137,.107,0xffffff,47)
 }
 }
 if(i===15)pickupTrim(b,lite,cfg)
 else b.face(0,.45,L+.133,.465,.136,0xffffff,14)
 if(cfg.rolling&&i<14){
  for(let sign of [-1,1]){
   const rr=i===9?.087:.063
   for(let j=0;j<(i===9?1:2);j++){
    const x=sign*(outlets[i]+j*.147)
    b.bar([x,.237,L-.1],[x,.237,L+.165],rr,0x888d95,25,14)
    b.bar([x,.237,L-.093],[x,.237,L+.166],rr*.79,0x080a10,13,14)
   }
  }
 }
 for(let s of [-1,1]){
  if(i===15){
   for(const z of [pickup.front,pickup.rear])pickupWheel(b,s,z,cfg.rims??4,lite||cfg.rolling,rim)
   continue
  }
  for(let z of [-axle,axle]){
    const first=b.p.length/3
    if(!lite&&!cfg.rolling)rim(b,W*s,z,s,cfg.rims)
    else {
     let pt=(a,r,y)=>[s*(W+y),.35+Math.cos(a)*r,z+Math.sin(a)*r]
     for(let j=0;j<14;j++){
      const a=Math.PI*j/7,k=Math.PI*(j+1)/7
      b.quad(pt(a,.35,-.2),pt(k,.35,-.2),pt(k,.35,0),pt(a,.35,0),0x141618,13)
      b.quad(pt(a,.35,0),pt(k,.35,0),pt(k,.256,0),pt(a,.256,0),0x17181c,58)
      b.quad(pt(a,.256,0),pt(k,.256,0),pt(k,.244,0),pt(a,.244,0),0x888e96,25)
      b.quad(pt(a,.244,0),pt(k,.244,0),pt(k,.05,-.022),pt(a,.05,-.022),j%2?0x28292e:0x85878a,13)
      b.quad(pt(a,.05,-.022),pt(k,.05,-.022),pt(k,0,0),pt(a,0,0),0x2f3033,13)
     }
    }
    for(let j=first;j<b.p.length/3;j++){
     b.uv[j*2]=5+z;b.uv[j*2+1]=s*(W-.116)
    }
   }
   if(!lite){
    const y=[.556,.406,.57,.718,.489,.557,.827,.61,.47,.621,.634,.68,.548,.521,.564,.931][i]
    if(i===3){
     b.box(0,.499,-L-.123,.879,.565,.087,0x12151b,13)
     for(let q=-7;q<=7;q++)b.box(q*.052,.499,-L-.171,.016,.526,.021,0x969da6,25)
     for(let q=0;q<3;q++)b.box(s*.669,.302+q*.049,-L-.115,.196,.019,.042,0x667583,25)
    }
    if(i===5){
     b.box(0,.534,-L-.098,.538,.208,.068,0x11141b,13)
     for(let q=-3;q<=3;q++)b.box(0,.534+q*.026,-L-.133,.53,.006,.012,0x6a7984,25)
     b.box(0,.245,-L-.149,1.74,.052,.052,0xb1bdc6,25)
    }
    if(i===0||i===2)b.box(0,y-.02,-L-.091,.53,.075,.043,0x11141b,13)
    for(let q=0;q<4;q++)b.box(s*(.619+q*.045),.312,-L-.102,.009,.128,.01,0x4c545d,13)
   }
   if(lite)b.face(s*.727,taillight+.087,L+.13,.095,.047,0xffb02b,s>0?18:17)
  b.face(s*.537,taillight,L+.114,1.02,.52,0xff2714,20)
  b.face(s*.54,taillight,L+.115,.94,.167,0xff4522,20)
  b.face(s*(i===6?.667:.516),[.556,.406,.57,.718,.489,.557,.827,.61,.47,.621,.634,.68,.548,.521,.564,.931][i],-L-.09,-1.06,.57,0xa7ccff,19)
  if(cfg.wing===2&&!suv){
   const root=s*.524
   b.box(root,h-.008,L-.28,.121,.069,.292,0x171a21,13)
   b.bar([root,h-.025,L-.365],[s*.597,h+.327,L-.135],.032,0x333946,13)
   b.bar([root,h-.026,L-.177],[s*.597,h+.327,L-.135],.029,0x171d29,13)
   b.box(s*.597,h+.322,L-.135,.093,.04,.133,0x292f39,13)
   for(let dz of [-.061,.058])b.bar([s*.599,h+.296,L-.135+dz],[s*.599,h+.336,L-.135+dz],.012,0xafb9c8,25,7)
  }
 }
 // Swept airfoil with a closed underside, curved tips and bolted uprights.
 function foil(y,z,span,chord,angle){
  const pt=(t,q,dy)=>[span*t,y+dy+.036*t*t+angle*q,z+chord*q+.066*t*t]
  const contour=[[-.56,0],[-.53,.016],[-.38,.025],[-.08,.023],[.44,.009],[.48,-.008],[.01,-.026],[-.45,-.019],[-.56,0]]
  for(let j=0;j<20;j++)for(let k=0;k<contour.length-1;k++){
   const v=j*.1-1
   b.quad(pt(v,...contour[k]),pt(v+.1,...contour[k]),pt(v+.1,...contour[k+1]),pt(v,...contour[k+1]),0xffffff,63)
  }
  for(let side of [-1,1]){
   const edge=(x,q,h)=>[side*(span+x),y+h,z+.066+q*chord]
   const ends=[[-.61,.003],[-.41,.077],[.46,.104],[.57,.079],[.47,-.055],[-.35,-.036],[-.61,.003]]
   for(let j=0;j<ends.length-1;j++){
    const a=ends[j],c=ends[j+1]
    b.quad(edge(-.011,...a),edge(.011,...a),edge(.011,...c),edge(-.011,...c),0x343842,13)
    for(let dx of [-.011,.011])b.quad(edge(dx,...a),edge(dx,...c),edge(dx,0,.02),edge(dx,0,.02),0xffffff,63)
   }
   for(let q of [-.29,.22])b.bar(edge(.009,q,.037),edge(.015,q,.037),.009,0x9ca5ad,25,8)
  }
 }
 if(i===15){
  if(cfg.wing){
   b.box(0,1.298,2.65,1.939,.031,.103,0x161b21,13)
   b.box(0,1.32,2.675,1.934,.026,.108,0xffffff,63)
  }
  if(cfg.wing===2){
   for(const s of [-1,1]){
    b.box(s*.824,1.348,2.627,.061,.103,.143,0x232933,13)
    b.box(s*.824,1.386,2.616,.079,.023,.165,0x454952,13)
   }
   foil(1.389,2.574,.929,.182,.026)
  }
 }else if(suv&&cfg.wing){
  // Anchor the extension at the trailing edge of the roof, above the hatch glass.
  const y=i===11?1.449:i===6?1.614:1.692,z=i===11?1.464:i===6?1.55:1.575,long=cfg.wing===2
  b.box(0,y-.015,z+.074,1.458,.082,.277,0xffffff,63)
  b.box(0,y+.002,z+.213,1.508,.044,.216,0x191d25,13)
  b.box(0,y-.031,z+.324,.486,.019,.014,0xfc1d17,16)
  for(const s of [-1,1]){
   b.bar([s*.707,y-.035,z-.051],[s*.741,y-.028,z+.307],.044,0xffffff,63)
   if(long){
    b.bar([s*.54,y,z+.099],[s*.54,y+.082,z+.293],.026,0x22262d,13)
    b.box(s*.786,y+.079,z+.307,.019,.107,.242,0x20242c,13)
   }
  }
  if(long)foil(y+.081,z+.289,.784,.21,.026)
 }else if(cfg.wing===2){
  foil(h+.345,L-.117,Math.min(.951,W-.02),.273,.041)
 }else if(cfg.wing===1){
  // Low curved deck lip follows the rear shoulder.
  function lip(j,d,y){
   let u=j/16-1
   return [u*.801,h+y-.061*u*u,L+d-.119*u*u-.051*u**6]
  }
  for(let j=0;j<32;j++){
   const path=[[-.236,-.051],[-.146,.031],[-.081,.063],[-.055,.059],[-.087,-.032]]
   for(let k=0;k<4;k++)b.quad(lip(j,...path[k]),lip(j+1,...path[k]),lip(j+1,...path[k+1]),lip(j,...path[k+1]),k===2?0xffffff:0x17191e,k===2?63:13)
  }
 }

 // Mark faces have independent anchors. Keep the emblem within the grille or tail panel.
 const emblem=Math.max(.45,Math.min(1.22,(cfg.logoScale||100)/100))
 if(!lite&&emblem!==1)for(let n=0;n<b.p.length;n+=12){
  const k=b.c[n/3*4+3]
  if(k<47||k>49)continue
  for(let axis=0;axis<2;axis++){
   const m=n+axis,center=(b.p[m]+b.p[m+3]+b.p[m+6]+b.p[m+9])*.25
   for(let v=0;v<12;v+=3)b.p[m+v]=center+(b.p[m+v]-center)*emblem
  }
 }
 const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
 for(let n=0;n<b.p.length;n+=3){
  const x=b.p[n],y=b.p[n+1],z=b.p[n+2],k=b.c[4*n/3+3],d=Math.abs(z)
  if(k===91||k===92||i===15||d<L-.24||b.uv[n/3*2]>3||y>1.12||k===10||k===63||k===19||k===20||cfg.wing===2&&y>h-.075)continue
  const u=Math.abs(x)/W,front=[.265,.345,.229,.215,.277,.174,.267,.261,.359,.255,.265,.229,.265,.345,.229,0][i]
  const rear=[.195,.258,.208,.171,.209,.163,.211,.194,.238,.193,.195,.208,.195,.258,.208,0][i]
  // Plates and centre emblems sit on the crown. Wing elements are shaped separately.
  if(k===13&&y>h-.068&&cfg.wing===1&&z>0)continue
  const inset=k===14?.044:k===47?.037:k===48?.039:k===49?.034:.037
  const bend=smooth((d-axle-.367)/(L-axle-.367))
  b.p[n+2]-=Math.sign(z)*(inset+bend*((z<0?front:rear)*(.63*u*u+.58*u**6)+.057*smooth((.44-y)/.26)))-(k===47||k===48||k===49||k===14?Math.sign(z)*.012:0)
  b.p[n+1]-=.079*smooth((u-.63)/.34)*bend*smooth((y-.39)/.33)
 }
 return combine(b,mat,shell,i)
}
function combine(b,mat,shell,id){
 fitVinyl(id,profile[id],b.p,b.c,b.uv)
 let g=b.mesh(mat),geom=g.geometry,combined=new T.BufferGeometry()
 for(const [key,field] of Object.entries({position:'p',normal:'n',shade:'c',uv:'uv'})){
  let base=shell[field],plus=geom.attributes[key],a=new Float32Array(base.length+plus.array.length)
  a.set(base);a.set(plus.array,base.length)
  combined.setAttribute(key,new T.BufferAttribute(a,plus.itemSize))
 }
 const Index=combined.attributes.position.count>65535?Uint32Array:Uint16Array
 const idx=new Index(shell.idx.length+geom.index.count)
 idx.set(shell.idx)
 for(let j=0;j<geom.index.count;j++)idx[shell.idx.length+j]=geom.index.array[j]+shell.p.length/3
 combined.setIndex(new T.BufferAttribute(idx,1))
 geom.dispose();return combined
}

// In chase and Overlook, deep body layers are behind the trunk, roof and
// rear fascia. Submit nearer solid triangles first so the depth buffer can
// reject hidden paint before the expensive clear-coat and reflection work.
// This edits only the player's driving index buffer, once per rebuild. Keep
// the original order within each slice and among all the blended layers.
const blended=new Uint8Array(128)
for(const k of [11,19,20,27,47,48,49,62,64,90])blended[k]=1
export function chaseOrder(geometry){
 const {position,shade}=geometry.attributes,p=position.array,c=shade.array
 const src=geometry.index.array,sorted=new src.constructor(src.length)
 const bucket=new Uint8Array(src.length/3),start=new Uint32Array(50)
 for(let n=0,i=0;i<src.length;n++,i+=3){
  const a=src[i]*3,b=src[i+1]*3,e=src[i+2]*3
  const depth=p[a+2]+p[b+2]+p[e+2]+.156*(p[a+1]+p[b+1]+p[e+1])
  const k=blended[c[src[i]*4+3]]?49:Math.max(0,Math.min(48,24-Math.round(depth*2.45)))
  bucket[n]=k;start[k]+=3
 }
 for(let k=0,at=0;k<start.length;k++){
  const count=start[k]
  start[k]=at;at+=count
 }
 for(let n=0,i=0;i<src.length;n++,i+=3){
  const k=bucket[n],j=start[k]
  sorted[j]=src[i];sorted[j+1]=src[i+1];sorted[j+2]=src[i+2]
  start[k]+=3
 }
 src.set(sorted)
 return geometry
}
