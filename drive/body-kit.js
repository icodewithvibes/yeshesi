import {fitted} from './fitment.js'

// Machined faces, front and rear rolling radius, track and tread all follow
// the chassis. The garage and the smaller moving version share their pivots.
const factory=[
 [5,.062,-.018,.106], [5,.087,.041,.155], [5,.052,.19,.143],
 [5,.07,.082,.19], [10,.041,.016,.074], [5,.062,.189,.207],
 [10,.051,-.066,0], [8,.04,.074,.126], [15,.071,.298,0],null,
 [7,.066,.092,.11], [5,.079,-.069,.082], [10,.047,.173,.067]
]
const tau=Math.PI*2
// Share the two vertices at each angular step. Each machined edge keeps
// its own normals, while a curved face interpolates smoothly all the way
// round the wheel or tailpipe. A cap uses one centre, no collapsed quads.
function revolve(b,N,pt){
 return (outer,inner,a,z,col,kind=25)=>{
  const base=b.p.length/3,hub=base+N
  const red=(col>>16)/255,green=(col>>8&255)/255,blue=(col&255)/255
  const vertex=p=>{b.p.push(...p);b.uv.push(0,0);b.c.push(red,green,blue,kind)}
  for(let j=0;j<N;j++)vertex(pt(outer,tau*j/N,a))
  if(inner===0)vertex(pt(0,0,z))
  else for(let j=0;j<N;j++)vertex(pt(inner,tau*j/N,z))
  for(let j=0;j<N;j++){
   const next=(j+1)%N
   if(inner===0)b.idx.push(base+j,base+next,hub)
   else b.idx.push(base+j,base+next,hub+next,base+j,hub+next,hub+j)
  }
 }
}
function wheel(b,i,d,side,a,style,simple,rim){
 const first=b.p.length/3,hub=d.track[a],r=d.radius[a],w=d.tire[a]
 const edge=(hub+w*.5-.006)*side,z=a?d.rear:d.front
 const lambda=r/.35
 if(!simple){
  rim(b,edge,z,side,style,style===6?factory[i-6]:null)
  for(let j=first;j<b.p.length/3;j++){
   const k=j*3
   b.p[k]=edge+(b.p[k]-edge)*w/.25
   b.p[k+1]*=lambda
   b.p[k+2]=z+(b.p[k+2]-z)*lambda
  }
 }else{
  const [arms,sweep,fork]=style===6?factory[i-6]||[6,.05,.086]:
   [[5,.084,0],[12,.011,.222],[7,.042,.121],[10,.032,-.146],[6,.091,0],[5,.079,.146]][style]||[6,.063,.07]
  // Keep the selected spoke count, polished lips, recessed discs and
  // fixed caliper on the lightweight highway version of the wheel.
  const N=24
  const pt=(u,t,dx)=>[edge+side*dx,r+r*u*Math.sin(t),z+r*u*Math.cos(t)]
  const ring=revolve(b,N,pt)
  ring(1,1,-w,-.019,0x19191e,59)
  ring(1,.94,-.019,.002,0x202329,58)
  ring(.94,.742,.002,.003,0x191c22,58)
  ring(.742,.705,.006,.007,0x999da6,25)
  ring(.705,.687,.007,-.032,0x8a8b98,28)
  ring(.687,.593,-.068,-.068,0x191b21,13)
  ring(.593,.138,-.067,-.067,0x686973,60)
  ring(.143,.067,.012,.016,0x93969e,28)
  ring(.067,0,.016,.016,0x28282e,13)
  const split=style===2||style===5||style===3||style===6&&i===6
  for(let j=0;j<arms;j++){
   const a=tau*j/arms
   const spread=Math.min(.316,1.56/arms)
   const wide=Math.min(spread*.97,sweep*2.18+.021)
   const twist=style===1?.292:style===3?.141:style===6?fork*.45:.042
   const b0=a+side*twist
   const pt0=pt(.109,a-wide*1.83,.009),pt1=pt(.109,a+wide*1.83,.009)
   const web0=pt(.414,b0-wide*.79,-.012),web1=pt(.414,b0+wide*.79,-.012)
   b.quad(pt0,pt1,web1,web0,0xa9acb2,28)
   const lug=(angle,half)=>{
    const left=pt(.696,angle-half,.003),right=pt(.696,angle+half,.003)
    b.quad(web0,web1,right,left,0xa4a9b3,28)
    b.quad(web0,left,pt(.696,angle-half,-.019),pt(.414,b0-wide*.79,-.031),0x424754,25)
   }
   if(split){lug(b0-spread*.68,wide*.31);lug(b0+spread*.68,wide*.31)}
   else lug(b0+side*twist*.56,wide*.61)
  }
  b.box(edge-side*.052,r,z+(a?1:-1)*r*.483,.036,r*.441,r*.19,0xb82518,26)
  for(let j=0;j<5;j++){
   const t=tau*j/5
   b.quad(pt(.081,t-.182,.017),pt(.081,t+.182,.017),pt(.135,t+.10,.017),pt(.135,t-.10,.017),0xacafb6,25)
  }
 }
 for(let j=first;j<b.p.length/3;j++){
  b.uv[2*j]=5+z;b.uv[2*j+1]=side*hub
 }
}

function tailpipes(b,i,d,side,lite){
 const [x0,r,n]=d.tip
 if(!n)return
 const N=lite?16:28,elliptic=i===11?1.44:i===9?1.18:1
 for(let k=0;k<n;k++){
  const x=side*(x0+k*.147),z=d.outletZ-(i===13?.002:.009)*k
  const pt=(u,a,dz)=>[x+side*r*elliptic*u*Math.cos(a),(d.outletY??.237)+r*u*Math.sin(a),z+dz+.012*Math.sin(a)-.014*Math.cos(a)]
  const ring=revolve(b,N,pt)
  ring(.986,1,-.17,-.007,0x858994)
  if(!lite)ring(1,.965,-.007,0,0xcad2de)
  ring(lite?1:.965,.845,lite?-.007:0,.001,0xc2cad5)
  ring(.845,.799,.001,-.011,0x5a616a)
  ring(.799,.68,-.011,-.018,0x17181c,13)
  ring(.68,0,-.018,-.021,0x05070b,13)
 }
}

function wing(b,d,i,option){
 if(!option)return
 const roof=i===6||i===11,high=option===2,bridge=!high&&(i===12||i===8||i===7)
 const [x,y,z]=d.mount
 const w=roof?.764:Math.min(d.W-.026,bridge?.823:.959)
 const rise=roof?high?.123:.039:high?.315:i===12?.139:bridge?.108:.063
 const span=roof?.186:high?.29:.184
 // A series of joined sections nests the low extension into the sloping boot lid.
 if(!roof&&!high&&!bridge){
  function sample(t){
   const u=Math.abs(t)*4,j=Math.min(3,Math.floor(u)),k=j*3
   return [0,1,2].map(h=>d.rails[k+h]+(d.rails[k+3+h]-d.rails[k+h])*(u-j))
  }
  const path=[[-.105,-.042],[-.074,.015],[-.027,.034],[.038,.055],[.057,.052],[.053,.024],[.027,-.04],[-.105,-.042]]
  const p=(t,idx)=>{
   const [x,y,z]=sample(t),[dz,dy]=path[idx],taper=1-.47*t**6
   return [Math.sign(t)*x,y+dy*taper,z+dz*taper]
  }
  for(let j=-14;j<14;j++)for(let k=0;k<path.length-1;k++)b.quad(p(j/14,k),p((j+1)/14,k),p((j+1)/14,k+1),p(j/14,k+1),k===1||k===5?0x181b21:0xffffff,k===1||k===5?13:63)
  for(let s of [-1,1])for(let j=1;j<path.length-2;j++)b.quad(p(s,0),p(s,j),p(s,j+1),p(s,0),0xffffff,63)
  return
 }
 const mid=y+rise,rear=z+(roof?.168:.079)
 if(roof&&!high){
  const base=(t,f)=>[t*w*.965,y+.032-.049*t*t-.043*f,z-.053+.187*f-.056*t*t]
  for(let j=-10;j<10;j++){
   let a=j/10,c=(j+1)/10
   b.quad(base(a,0),base(c,0),base(c,1),base(a,1),0xffffff,63)
   b.quad(base(a,1),base(c,1),[base(c,1)[0],mid+.004,base(c,1)[2]],[base(a,1)[0],mid+.004,base(a,1)[2]],0x191d24,13)
  }
 }
 const p=(t,u,h)=>[t*w,mid+h+(high?.036:roof?-.026:-.041)*t*t+u*.027,rear+u*span+(high?.056:-.098)*t*t]
 const section=[[-.68,-.003],[-.607,.014],[-.39,.024],[-.09,.022],[.404,.011],[.55,.001],[.51,-.011],[.07,-.021],[-.421,-.023],[-.68,-.003]]
 for(let j=0;j<22;j++)for(let k=0;k<section.length-1;k++){
  const a=j/11-1,b1=(j+1)/11-1
  b.quad(p(a,...section[k]),p(b1,...section[k]),p(b1,...section[k+1]),p(a,...section[k+1]),0xffffff,k<6?63:13)
 }
 for(const s of [-1,1]){
  const base=s*x,top=p(s*x/w,0,-.009),bottom=[base,y-.029,z]
  if(high){
   for(const off of [-.089,.064]){
    b.bar([base,y-.029,z+off],top,.025,0x171d24,13,7)
    b.bar([base,y-.021,z+off],[base,y+.012,z+off],.039,0x353b44,13,8)
   }
   const edge=(a,v,u)=>{let [x,y,z]=p(s,v,u);return [x+a,y,z]}
   const end=[[-.64,.012],[-.44,.077],[.41,.091],[.607,.037],[.472,-.077],[-.41,-.049],[-.64,.012]]
   for(let j=0;j<end.length-1;j++){
    const u=end[j],v=end[j+1]
    b.quad(edge(-.009,...u),edge(.009,...u),edge(.009,...v),edge(-.009,...v),0x515363,13)
    for(const a of [-.009,.009])b.quad(edge(a,...u),edge(a,...v),edge(a,0,0),edge(a,0,0),0xffffff,63)
   }
   for(const off of [-.274,.256])b.bar(edge(.01,off,.012),edge(.013,off,.012),.008,0xb6bece,25,8)
  }else{
   const k=i===12?10:63
   const profile=(f,j)=>{
    const a=tau*j/12
    return [base+Math.cos(a)*(.045-.014*f),(1-f)*bottom[1]+f*top[1],z+(top[2]-z)*f+Math.sin(a)*(.105-.042*f)]
   }
   for(let j=0;j<12;j++)b.quad(profile(0,j),profile(0,j+1),profile(1,j+1),profile(1,j),0xffffff,k)
   for(let j=0;j<section.length-1;j++)b.quad(p(s,...section[j]),p(s,...section[j+1]),p(s,0,0),p(s,0,0),0xffffff,k)
  }
 }
 if(high&&roof)b.face(0,mid+.006,rear+.55*span+.002,.362,.013,0xf61711,16)
}

export function assemble(b,i,cfg,lite,rim){
 const d=fitted[i],small=lite||cfg.rolling
 const [y,w]=d.plate,depth=d.plateZ-d.plateBase
 b.box(0,y,d.plateZ-depth*.5,w+.033,.148,depth,0x13161c,13)
 b.face(0,y,d.plateZ+.001,w+.019,.136,0x4c515b,25)
 b.face(0,y,d.plateZ+.003,w,.122,0xffffff,14)
 if(!lite){
  const m=Math.max(.45,Math.min(1.22,(cfg.logoScale||100)/100))
  const mark=(x,y,z,w,h,k,tilt=0,swing=0)=>{
   const pt=(a,c)=>[x+a*m*w,y+c*h*m,z+c*h*m*tilt-a*w*m*swing]
   b.quad(pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5),0xffffff,k)
  }
  const [fy,fz,ry,rz]=d.mark,[mx,my,mz]=d.word
  mark(0,fy,fz,-.105,.086,47,d.slope[0])
  if(i!==10)mark(0,ry,rz,.106,.084,47,d.slope[1])
  mark(mx,my,mz,.275,.051,48,d.slope[2],mx?.095:0)
  for(const s of [-1,1])for(const u of [-1,1])b.face(s*(w*.5-.018),y+u*.048,d.plateZ+.004,.007,.006,0x7c828c,25)
  wing(b,d,i,cfg.wing)
 }
 for(const s of [-1,1]){
  for(const a of [0,1])wheel(b,i,d,s,a,cfg.rims??6,small,rim)
  tailpipes(b,i,d,s,lite)
  const [hx,hy]=d.head,[tx,ty]=d.tail
  if(lite)b.face(s*(tx+.045),ty+.013,d.lampZ[1],.104,.028,0xff9b24,s>0?18:17)
  b.face(s*tx,ty,d.lampZ[1],.002,.002,0xff160a,20)
  b.face(s*hx,hy,d.lampZ[0],.002,.002,0xaacaff,19)
 }
}
