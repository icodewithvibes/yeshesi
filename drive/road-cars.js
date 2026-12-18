import {fitted} from './fitment.js'
import {Batch} from './mesh.js'

// Mid-distance silhouettes use the same stations as the Blender body and
// glass, measured in millimetres. At this distance a door handle is a single
// pixel. Preserve the roofline, wheels and light signatures instead.
export function roadSilhouette(mat,id){
 const d=fitted[id],b=new Batch(),dark=0x181d23
 const rows=d.outline.map(row=>row.map((v,i)=>i<11?v*.001:v))
 const ends=[rows[0],rows.at(-1)]
 for(const s of [-1,1]){
  const path=rows.map(([w,q,r,h,z,g,y,u,t,a,lip])=>[
   [s*w*.964,lip,q],[s*w,Math.max(lip,.397),q],[s*r,h,z],
   [s*g,y,u],[s*g*.81,t*.61+y*.39,a*.55+u*.45],[0,t,a]
  ])
  for(let j=1;j<path.length;j++){
   const a=path[j-1],c=path[j]
   for(let k=0;k<5;k++){
    const glass=k===2?rows[j-1][11]||rows[j][11]:k===4&&rows[j-1][12]
    b.quad(a[k],c[k],c[k+1],a[k+1],glass?0x1a2734:0xffffff,glass?11:10)
   }
   b.quad(a[0],c[0],[0,.139,c[0][2]],[0,.139,a[0][2]],dark,13)
  }
  for(const i of [0,1]){
   const z=i?d.rear:d.front,r=d.radius[i],x=d.track[i]+.49*d.tire[i]
   const wheel=(j,u,dx=0)=>[s*(x+dx),r+r*u*Math.sin(j*Math.PI/6),z+r*u*Math.cos(j*Math.PI/6)]
   for(let j=0;j<12;j++){
    b.quad(wheel(j,1),wheel(j+1,1),wheel(j+1,1,-d.tire[i]),wheel(j,1,-d.tire[i]),dark,13)
    b.quad(wheel(j,1),wheel(j+1,1),wheel(j+1,.68),wheel(j,.68),dark,13)
    b.quad(wheel(j,.68),wheel(j+1,.68),wheel(0,0),wheel(0,0),j%2?0x707884:0x505764,25)
   }
  }
 }
 // The cap uses the same bumper rake and corner radius as the lamp
 // mountings. Preserve the concavity below the boot lid and the dark diffuser.
 const [tx,ty]=d.tail,[hx,hy]=d.head
 const [,z0,,,z1]=ends[1]
 function backDepth(y){
  const p=d.cap,t=y*1000
  if(t<=p[0])return p[1]*.001
  for(let i=2;i<p.length;i+=2)if(t<=p[i]){
   return (p[i-1]+(p[i+1]-p[i-1])*(t-p[i-2])/(p[i]-p[i-2]))*.001
  }
  return p.at(-1)*.001
 }
 const tail=(x,y,rise=.018)=>{
  const u=Math.abs(x/d.W),a=u*u
  return [x,y,d.L-backDepth(y)-d.corner[1]*(.32*a+.25*a*a+.65*a*a*a*a*u)+rise]
 }
 for(const [i,[w,q,r,h,z,,,,,a,floor]] of ends.entries()){
  const low=Math.min(.35,h*.7)
  const ys=[floor,id===6?.341:id===8||id===11?.411:Math.min(.338,h*.7),...(i?[h*.6,h*.747,h*.872]:[]),h].sort((a,b)=>a-b)
  const point=(v,y)=>{
   const t=Math.min(1,Math.max(0,(y-low)/(h-low)))
   const x=v*(w*(1.-t)+r*t)
   if(!i)return [x,y,(-d.L+.039)*(1-v*v)+(t*z+(1.-t)*q)*v*v]
   if(Math.abs(v)===1)return [x,y,t*z1+(1.-t)*z0]
   return tail(x,y,0)
  }
  for(let j=-6;j<6;j++)for(let k=0;k<ys.length-1;k++){
   const u=j/6,v=(j+1)/6
   const shade=k===0||id===13&&i&&k<4
   b.quad(point(u,ys[k]),point(v,ys[k]),point(v,ys[k+1]),point(u,ys[k+1]),shade?dark:0xffffff,shade?13:10)
  }
 }
 const bar=(x1,y1,x2,y2,width,color=0xc91611,k=16,depth=.038)=>{
  const dx=x2-x1,dy=y2-y1,h=width*.5/Math.hypot(dx,dy)
  b.quad(tail(x1-dy*h,y1+dx*h,depth),tail(x2-dy*h,y2+dx*h,depth),
   tail(x2+dy*h,y2-dx*h,depth),tail(x1+dy*h,y1-dx*h,depth),color,k)
 }
 const pz=Math.max(d.plateZ,tail(0,d.plate[0],.03)[2])
 b.face(0,d.plate[0],pz,d.plate[1]+.038,.146,0x0b1014,13)
 b.face(0,d.plate[0],pz+.003,d.plate[1],.118,0xffffff,14)
 b.face(0,d.mark[2],d.mark[3]+.021,.08,.041,0xbcc2c6,25)
 if([6,11].includes(id)){
  const s=rows.slice().reverse().find(r=>r[12]===0&&r[11]===1)
  if(s)b.face(0,s[8]-.016,s[9]+.18,.34,.027,0xe51109,16)
 }
 if([7,8,9,12].includes(id))b.face(0,d.deck-.029,d.L-.01,.325,.02,0xb91c16,16)
 b.face(0,.363,-d.L-.015,-1.1,.274,dark,13)
 for(const s of [-1,1]){
  b.face(s*hx,hy,-d.L-.022,-.296,.061,0xeff7ff,12)
  b.face(s*hx,hy,-d.L-.023,.002,.002,0xbde0ff,19)
  const edge=(id===9||id===13)?.778:id===10?.719:.812
  const span=[9,10,13].includes(id)?0:id===6?.43:.304
  if(id!==12){
   const height=id===10?.087:id===13?.098:id===6?.169:.146
   for(let j=0;j<4;j++){
    const u=j/4,v=(j+1)/4
    bar(s*(span+(edge-span)*u),ty+.016*u,s*(span+(edge-span)*v),ty+.016*v,height,0x3a171a,13,.013)
   }
  }
  const [tip,rad,count]=d.tip
  for(let j=0;j<count;j++){
   const x=s*(tip+j*.147)
   const z=d.outletZ+.025-j*.012
   b.face(x,d.outletY??.237,z,rad*(id===11?2.94:2.1),rad*2.1,0xaab2bc,25)
   b.face(x,d.outletY??.237,z+.004,rad*(id===11?2.27:1.56),rad*1.53,0x0b0d12,13)
  }
  if(id===12){
   for(const [x,r] of [[.468,.076],[.712,.102]]){
    for(let k=0;k<10;k++){
     const p=k=>[s*(x+r*Math.cos(k*.6283185)),ty+r*Math.sin(k*.6283185)]
     bar(...p(k),...p(k+1),.041)
    }
   }
  }else if([9,10,13].includes(id)){
   for(const v of id===9?[-.053,.06]:[0]){
    bar(0,ty+v,s*.45,ty+v,.036)
    bar(s*.45,ty+v,s*.763,ty+v+.019,.036)
   }
   if(id===9)bar(s*.763,ty-.034,s*.763,ty+.079,.037)
   if(id===13)bar(s*.763,ty+.019,s*.675,ty-.029,.024)
  }else{
   const start=id===6?.452:.339,end=id===14?.679:.81
   if(id===8||id===7){
    for(const x of [.352,.589])bar(s*x,ty,s*(x+.19),ty+.006,.065)
   }else bar(s*start,ty,s*end,ty+.034,.047)
   if(id===11)for(let j=0;j<5;j++)bar(s*(.416+.069*j),ty-.022,s*(.461+.069*j),ty-.064,.023)
  }
  b.face(s*tx,ty,d.lampZ[1]+.023,.002,.002,0xff1509,20)
  b.face(s*(tx+.018),ty-.03,d.lampZ[1]+.016,.112,.03,0xffa522,s>0?18:17)
 }
 return b.mesh(mat)
}
