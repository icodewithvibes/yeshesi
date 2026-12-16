// Axles are measured from the centre of the body, not from the centre of the wheelbase.
export const pickup={front:-1.96315,rear:1.67185,track:.886,radius:.431,half:2.84145,width:1.0158}

// Seven deep facets and a stepped ring. Both the aero panel and exposed split
// spoke option fit the same 20-inch barrel and rotate about the same hub.
export function pickupWheel(b,side,z,style,lite,makeRim){
 const start=b.p.length/3,face=1.008
 const hub=pickup.radius,tau=2*Math.PI
 const point=(r,a,d=0)=>[side*(face+d),hub+r*Math.sin(a),z+r*Math.cos(a)]
 const ring=(r0,r1,d0,d1,color,k=13,n=lite?20:56)=>{
  for(let j=0;j<n;j++){
   const a=j*tau/n,h=a+tau/n
   b.quad(point(r0,a,d0),point(r0,h,d0),point(r1,h,d1),point(r1,a,d1),color,k)
  }
 }
 if(style!==4&&!lite){
  // Retain the selected wheel and disc dimensions. Replace just the outer tire.
  makeRim(b,side*face,z,side,style,null,48)
  for(let j=start;j<b.p.length/3;j++){
   const y=b.p[3*j+1]-.35,d=b.p[3*j+2]-z,r=Math.hypot(y,d)
   const grow=r>.264?1+.081*(r-.264)/(.086*r):1
   b.p[j*3+1]=hub+y*grow;b.p[3*j+2]=z+d*grow
   if(r>.31&&side*b.p[j*3]<face-.11)b.p[3*j]-=side*.017
  }
 }else{
  ring(.432,.432,-.254,-.032,0x191b1c,59)
  ring(.432,.405,-.032,.001,0x252728,58)
  ring(.405,.36,.001,.009,0x252728,58)
  ring(.36,.278,.009,-.001,0x191b1e,58)
  if(style===4){
   ring(.33,0,-.009,-.016,0x0b0e13)
   ring(.358,.337,.002,.021,0x33383c,13,14)
   ring(.337,.313,.021,.016,0x14191d,13,14)
   const pitch=tau/7
   for(let j=0;j<7;j++){
    const a=j*pitch+Math.PI*.43
    const pt=(r,t,d)=>point(r,a+t,d)
    // Each spoke has a separate outer bevel and a narrow inner ridge.
    for(let s of [-1,1]){
     const edge=(r,w,d)=>pt(r,w*s,d)
     b.quad(pt(.106,0,.04),edge(.112,.236,.028),edge(.344,.093,.019),pt(.373,0,.032),0x9da0a5,28)
     b.quad(edge(.112,.236,.028),edge(.113,.296,.017),edge(.334,.125,.005),edge(.344,.093,.019),0x444a54,13)
     b.quad(edge(.113,.296,.017),edge(.109,pitch*.5,.018),edge(.317,pitch*.5,.01),edge(.334,.125,.005),0x383f47,13)
     b.quad(edge(.109,pitch*.5,.018),edge(.113,.296,.017),edge(.112,.236,.028),pt(.106,0,.04),0x44474e,13)
     if(!lite){
      b.quad(edge(.126,.35,.018),edge(.128,pitch*.5,.022),edge(.302,pitch*.5,.017),edge(.31,.161,.013),0x43494f,13)
      b.quad(edge(.312,.15,.017),edge(.302,pitch*.5,.017),edge(.316,pitch*.5,.007),edge(.327,.131,.008),0x666b70,13)
      b.quad(edge(.344,.093,.019),pt(.373,0,.032),pt(.377,0,.005),edge(.346,.094,-.004),0x282d33,13)
     }
    }
   }
   ring(.124,.104,.017,.045,0x282b2f,13,14)
   ring(.104,.081,.045,.047,0xa5acb9,28,14)
   ring(.081,.078,.047,.049,0x191d24,13,14)
   ring(.078,0,.049,.05,0x3b4045,13,14)
  }else{
   ring(.279,.253,0,.006,0x8d9094,25)
   ring(.253,0,.006,-.045,0x272a30)
   for(let j=0;j<14;j++){
    const a=tau*j/14
    b.quad(point(.049,a-.209,0),point(.252,a-.097,.003),point(.252,a+.097,.003),point(.049,a+.209,0),0x9098a3,28)
   }
  }
 }
 // Alternating shoulder lugs and inset grooves give the all-terrain tire real depth.
 if(!lite){
  const n=63
  for(let j=0;j<n;j++){
   const a=j*tau/n,h=a+.069,skew=j%2?.014:-.01
   const a0=point(.393,a,.006),b0=point(.393,h,.006)
   const a1=point(.416,a+skew,.002),b1=point(.416,h+skew,.002)
   const a2=point(.433,a+skew*1.46,-.03),b2=point(.433,h+skew*1.46,-.03)
   b.quad(a0,b0,b1,a1,0x292c30)
   b.quad(a1,b1,b2,a2,0x212529)
   b.quad(a2,b2,point(.433,h-skew,-.078),point(.433,a-skew,-.078),0x1b1e21)
   b.quad(a0,a1,a2,point(.405,a,-.013),0x0c0f14)
  }
 }
 for(let j=start;j<b.p.length/3;j++){
  b.uv[2*j]=5+z;b.uv[2*j+1]=side*pickup.track
 }
}

export function pickupTrim(b,lite,cfg){
 // The same rear light housing is used in traffic and on the player.
 b.face(0,.464,2.747,.429,.127,0xffffff,14)
 if(!lite){
  b.face(0,.889,2.691,.147,.143,0xffffff,47)
  b.face(.578,.662,2.677,.326,.065,0xffffff,48)
 }
 for(const s of [-1,1]){
  b.face(s*.82,1.226,2.703,.365,.146,0xff200c,20)
  b.face(s*.42,1.226,2.703,1.076,.237,0xff220e,20)
  b.face(s*.53,1.016,-2.801,1.12,.298,0xbddeff,19)
  b.face(s*.665,.537,-2.805,.868,.279,0xbddeff,19)
  if(lite)b.face(s*.902,1.229,2.697,.107,.024,0xff960a,s>0?18:17)
 }
}

// A small, closed silhouette for vehicles beyond the detailed traffic range.
export function distantPickup(b){
 const row=(z,y,w)=>[[-w,.43,z],[-w,y,z],[w,y,z],[w,.43,z]]
 const rows=[row(-2.75,1.025,.923),row(-.442,1.156,.98),row(2.68,1.274,.967)]
 for(let i=1;i<rows.length;i++)for(let j=0;j<3;j++)
  b.quad(rows[i-1][j],rows[i-1][j+1],rows[i][j+1],rows[i][j],0xffffff,10)
 for(const id of [0,2])b.quad(...rows[id],0xffffff,10)
 for(const s of [-1,1]){
  const p=[s*.821,1.794,-.442],a=[s*.916,1.07,-2.51],d=[s*.82,1.568,.921]
  b.quad(a,p,d,[s*.957,1.218,.917],0x1a2533,11)
  b.quad([s*.957,1.218,.917],d,[s*.967,1.274,2.68],[s*.98,1.156,-.442],0xffffff,10)
  for(const z of [pickup.front,pickup.rear])b.box(s*.886,.402,z,.27,.804,.77,0x15181b,13)
  b.face(s*.54,1.226,2.71,1.134,.54,0xff220e,20)
 }
 b.quad([-.916,1.07,-2.51],[.916,1.07,-2.51],[.821,1.794,-.442],[-.821,1.794,-.442],0x182133,11)
 b.quad([-.821,1.794,-.442],[.821,1.794,-.442],[.967,1.274,2.68],[-.967,1.274,2.68],0x272a2f,13)
 b.face(0,1.226,2.69,1.922,.049,0xff2012,16)
 b.face(0,1.006,-2.76,-1.865,.051,0xfcffff,12)
 b.box(0,.351,2.676,1.968,.184,.26,0x25282d,13)
}
