// Each material occupies one 418 px cell. Individual bays and railings are
// positioned at the actual edges in that cell, never on a generic window grid.
const finishes=[
 // family of upper floors, base levels, crown material, pier finish
 [[0,4,8],[12,13],17,0x5d6978],     // glass office
 [[1,15],[14,13],17,0xbab5aa],     // limestone
 [[2,4,0],[13,9],17,0x8f9fab],     // brushed aluminum
 [[3,7],[12,13],7,0x95979f],       // hotel
 [[5,16,7],[9,16],17,0x929198],    // apartments
 [[6,11],[14,11],17,0x795a4c],     // brick loft
 [[10,9,15],[10,9],17,0x646b78]    // industrial
]
const choose=(a,k)=>a[Math.abs(k)%a.length]
const lights=[0xcee2fe,0xffdcaf,0xc7d8ec,0xffcab2]
const frame=0x293440
function wall(b,id,vertices,tone,flip,left=0,right=1){
 const i=b.uv.length
 b.quad(...vertices,tone,66+id)
 for(let j=0;j<4;j++)b.uv[i+j*2]=(j<1||j===3)!==flip?left:right
}
function level(b,s,x,z,base,h,w,d,front,side,tone,flip=false,far=false){
 const top=base+h,left=x-w/2,right=x+w/2,a=z-d/2,v=z+d/2,u=x-s*w/2
 const face=t=>[[left,base,t],[right,base,t],[right,top,t],[left,top,t]]
 wall(b,front,face(v),tone,flip)
 wall(b,front,face(a),tone,!flip)
 function lateral(at){
  wall(b,side,[[at,base,a],[at,base,v],[at,top,v],[at,top,a]],tone,!flip)
 }
 lateral(u)
 if(!far)lateral(x+s*w/2)
 b.floor(x,top,z,w,d,0x444852)
}
function edgeStrips(b,s,x,z,y,w,d,h,id,trim,flip){
 const u=x-s*w*.5,v=z+d*.5
 // Protruding piers at outer corners catch light even at oblique angles.
 for(const side of [-1,1]){
  b.box(x+side*w*.5,y+h/2,v,.19,h,.204,trim)
  if(side===-s)b.box(u,y+h/2,z-d/2,.19,h,.201,trim)
 }
 if(id===3||id===5||id===16){
  // Individual reinforced slabs at the balcony break, with a dark edge reveal.
  const count=id===16?5:4
  const t=id===16?.5:id===5?.26:.202
  for(let i=1;i<count;i++){
   const rise=y+h*(i+.018)/count
   b.box(u-s*.24,rise,z+(flip?-1:1)*(t-.5)*d,.63,.17,d*(t*2),trim)
   b.box(u-s*.54,rise+.125,z+(flip?-1:1)*(t-.5)*d,.063,.045,d*(t*2),frame)
  }
 }else if(id===1||id===2||id===15){
  if(id===2)for(let i=1;i<5;i++)b.box(u-s*.068,y+h*(i+.13)/5,z,.22,.156,d+.25,trim)
  else for(let j=1;j<(id===15?4:5);j++){
   const t=j/(id===15?4:5)-.5
   b.box(u-s*.124,y+h/2,z+d*t,.265,h,.165,trim)
  }
 }else if(id===8){
  // Geometric returns on the ends of the diagonal braces.
  b.box(u,y+.047,z,.3,.137,d+.24,trim)
 }else if(id===11||id===6){
  b.box(u-s*.1,y+h/2,z+d*.419,.127,h,.14,0x493d37)
 }
}
function skyline(b,s,z,index,r,light){
 // Secondary skyline in openings between street blocks, with an inexpensive
 // silhouette at oblique angles. Number avoids reusing a neighbouring tower.
 const w=16+r()*14,d=16+r()*6,x=s*(51+w*.5+r()*39)
 const kind=choose([0,1,2,3],index+Math.floor(r()*3))
 const [upper]=finishes[kind]
 const n=2+Math.floor(r()*4),h=17+r()*6
 const tint=choose([0x94a1b4,0xb2b9c7,0x858f9b,0x8191a7,0xbdc8cd],index)
 let y=-3
 for(let a=0;a<n;a++){
  const id=choose(upper,index*3+a),tw=w*(1-.11*+(a===n-1&&index%2===0))
  level(b,s,x,z,y,h,tw,d,id,choose(upper,index+a+1),tint,!!(a%2),true)
  y+=h
 }
 b.box(x,y+1.7,z,w*.64,3.4,d*.63,0x48515b)
 b.face(x-s*w*.28,y+3.47,z+2,.57,.45,0xff5244,12)
 if(index%3===1){
  b.box(x,y+6,z,.437,11,.43,0x86929f)
  b.face(x,y+11.53,z+.1,.682,.514,0xff4939,12)
  light.face(x,y+11.53,z+.13,2.09,2.06,0xff2930,7)
 }
}

export function block(b,r,s,z,downtown,number,light=b){
 const i=number*2+(s===1?1:0)
 const kind=choose(downtown?[0,1,2,3,0,2,3,4,5,1,0,3,2]:[0,5,2,4,0,6,5,1,4,2,3,0,1,6,3],i)
 const [upper,lower,cap,trim]=finishes[kind]
 const industrial=kind===6,loft=kind===5
 const w=14+r()*9,d=15+r()*7
 const near=downtown?(s>0?22:16)+r()*13:36+r()*23
 const x=s*(near+w/2)
 const n=industrial?1:loft?1+Math.floor(r()*2):downtown?2+Math.floor(r()*3):1+Math.floor(r()*2)
 const tone=choose([0xe3e4e8,0xbccadb,0xf1d7c6,0xe8eefc,0xd5d5d2,0xbac5cc],Math.floor(r()*6))
 const podium=6.6+r()*4.1,pedestal=choose(lower,i+Math.floor(r()*2))
 level(b,s,x,z,-4,podium+4,w+.44,d+.49,pedestal,pedestal,tone,!!(i%2))
 // Recessed entrances, side canopy, columns, underside lights, concrete plinth.
 b.box(x,-2.71,z,w+.9,1.57,d+.95,0x576274,2)
 b.box(x,podium-.098,z,w+1.04,.393,d+1.06,trim)
 const post=s*(near-.719)
 if(!industrial&&pedestal>=12&&pedestal<=14){
  b.box(post,3.51,z,2.18,.21,d*.66,0x454c58)
  b.box(post-s*1.02,3.405,z,.083,.043,d*.61,0xffd2a2,12)
  for(const side of [-1,1])b.box(post-s*.839,.49,z+side*d*.284,.146,5.79,.154,trim)
 }
 let bottom=podium+.064,W=w,D=d,X=x
 const start=Math.floor(r()*upper.length)
 for(let q=0;q<n;q++){
  const id=choose(upper,start+q)
  const height=[17,16,19,14.8,18,14.6,15,17.1,19,15,16,15,12,13,14,18,16,13][id]*(.95+.112*r())
  const top=bottom+height,flip=!!((q+i)%2)
  const side=kind===4&&q%2===0?16:kind===5?choose([6,11],start+q+1):id
  // Keep adjacent walls part of one structure. For a second material select
  // another elevation in the same family and preserve a believable floor scale.
  level(b,s,X,z,bottom,height,W,D,id,side,tone,flip)
  edgeStrips(b,s,X,z,bottom,W,D,height,side,trim,flip)
  b.box(X,top,z,W+.37,.246,D+.393,kind===1?trim:frame)
  if(q===n-1&&kind<4&&i%3!==1){
   b.box(X,top+.071,z,W+.397,.051,D+.417,choose(lights,i),12)
  }
  bottom=top+.091
  if(q===n-2&&r()<.71){
   W*=.798;D*=.877;X+=s*w*.076
  }
 }
 const ch=2.5+r()*3.8
 level(b,s,X,z,bottom,ch,W*.621,D*.68,cap,cap,0x9ba6b8,false,true)
 b.box(X,bottom+ch+.057,z,W*.657,.34,D*.71,trim)
 for(let j=0;j<2;j++)b.box(X+(j-.5)*W*.24,bottom+ch+.62,z,2.2,.961,2.19,0x5c6776)
 if(n>=3||i%5===0){
  b.box(X,bottom+ch+3,z,.17,6.5,.169,trim)
  b.face(X,bottom+ch+6.35,z+.106,.416,.331,0xff422b,12)
  light.face(X,bottom+ch+6.35,z+.131,2.7,2.4,0xff2415,7)
 }
 if(downtown&&(i*7)%11<3){
  let u=s*(near-.762),h=7.8
  b.box(u,8,z,1.17,h,2.05,0x181e25)
  b.face(u,8,z+1.033,1.12,h,0xffffff,34+i%4)
  b.quad([u-s*.599,8-h/2,z+1.014],[u-s*.599,8-h/2,z-1.014],[u-s*.599,8+h/2,z-1.014],[u-s*.599,8+h/2,z+1.014],0xffffff,34+i%4)
 }
 if(downtown||i%3!==2)skyline(b,s,z,i,r,light)
}
export function background(b,r,s,t,k,light=b){skyline(b,s,t,k*2+(s===1?1:0),r,light)}

export function towerAds(g){
 const names=['KAI','東港','N°9','空港']
 for(let i=0;i<4;i++){
  const x=i*256
  g.fillStyle=['#112334','#6e150b','#103859','#2e3946'][i];g.fillRect(x,0,256,1024)
  g.strokeStyle=['#a6ddff','#ff532c','#45baff','#f6f1d8'][i]
  g.lineWidth=9;g.strokeRect(x+11,11,234,1002)
  g.textAlign='center';g.fillStyle='white';g.shadowColor=g.strokeStyle;g.shadowBlur=24;g.font='bold 166px Arial'
  const chars=names[i].split('')
  chars.forEach((a,j)=>g.fillText(a,x+128,562+(j-(chars.length-1)*.5)*204))
  g.font='bold 36px Arial';g.fillText(['HOTEL','PORT','STUDIO','AIR'][i],x+128,935)
  g.fillRect(x+50,104,156,13);g.shadowBlur=0
 }
}
