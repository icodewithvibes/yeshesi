// Tapered concrete sections, service drains, reflective tabs and raised joints.
export function shoulder(b,s,z,number,zone,light=b,glass=b){
 const rail=zone===2||zone===0
 for(let i=0;i<4;i++){
  const a=z-i*6,t=a-3
  const P=(x,y,d)=>[s*x,y,d]
  const edge=[[8.19,.004],[8.19,.135],[8.227,.186],[8.384,.476],[8.419,.934],[8.446,.985],[8.755,.985]]
  for(let j=0;j<edge.length-1;j++){
   const u=edge[j],v=edge[j+1]
   b.quad(P(...u,a),P(...u,a-6),P(...v,a-6),P(...v,a),0xe6e6e7,41,3,1)
  }
  b.box(s*8.405,.711,a,.051,.487,.038,0x2d3034,13)
  b.box(s*8.335,.385,a,.083,.149,.042,0x444851,13)
  b.floor(s*7.992,.018,t,.376,5.992,0x9b9b9a,2)
  if(i%2===0){
   b.floor(s*7.993,.028,t,.272,1.12,0x0b0e12,13)
   for(let j=-5;j<=5;j++)b.floor(s*7.993,.033,t+j*.092,.269,.032,0x76797d,13)
  }
  if(i===0||i===2){
   b.box(s*8.352,.715,a-.122,.128,.232,.094,0x343b42,13)
   b.face(s*8.349,.724,a-.066,.095,.14,s<0?0xffaa4c:0xfaf4e1,12)
  }
  if(rail){
   b.box(s*8.571,1.153,t,.14,.436,.169,0x737c83,13)
   b.box(s*8.538,1.328,t,.147,.127,6,0x9aabb3,42)
  }
 }
 if(zone===1||zone===4){
  for(let h of [1.172,1.243,4.478,4.553])b.bar([s*8.371,h,z],[s*8.371,h,z-24],.032,0x59575a,13,4)
  for(let i=0;i<4;i++)b.box(s*8.398,3.016,z-i*6,.062,3.844,.027,0x303b46,13)
  return
 }
 if(zone===3||zone===0){
  const t=z-12
  b.floor(s*14.324,-.82,t,11.3,24,0x95949d,2)
  if(zone===3){
   // A rolled steel beam with two crests. Slender mullions and tinted
   // acoustic panels leave the lower part of the street visible between them.
   const folds=[[9.732,1.64],[9.618,1.6],[9.606,1.532],[9.694,1.478],
                [9.691,1.411],[9.601,1.366],[9.606,1.28],[9.736,1.257]]
   for(let k=1;k<folds.length;k++){
    const [[x0,y0],[x1,y1]]=[folds[k-1],folds[k]]
    b.quad([s*x0,y0,z],[s*x1,y1,z],[s*x1,y1,z-24],[s*x0,y0,z-24],0x77818d,42)
   }
   for(let k=0;k<4;k++){
    const at=z-k*6
    b.box(s*9.773,.559,at,.144,2.286,.183,0x5d636d,13)
    b.box(s*9.635,1.452,at,.236,.162,.108,0x787b83,42)
    if(k===2)b.box(s*9.62,1.624,at,.082,.056,.258,number%3?0x93b2cb:0xff9573,12)
    if((number+Number(s>0)*5)%9<4){
     b.box(s*9.787,2.465,at,.095,1.94,.116,0x414951,13)
     b.box(s*9.787,3.448,at-3,.075,.06,6.06,0x748093,42)
     glass.quad([s*9.81,1.62,at],[s*9.81,1.62,at-6],[s*9.81,3.431,at-6],[s*9.81,3.431,at],0x243444,84)
    }
   }
  }
  if(zone===0&&s<0){
   for(let j=0;j<4;j++){
    const at=z-j*6,x=-9.54
    b.box(x,2.51,at,.082,3.76,.096,0x475059,13)
    b.box(x,4.41,at-3,.072,.052,6.01,0x8597ab,42)
    glass.quad([x,1.27,at],[x,1.27,at-6],[x,4.4,at-6],[x,4.4,at],0x121923,84)
   }
  }
  // A secondary level beyond the retaining wall breaks up the skyline.
  if(s>0){
   const first=b.p.length
   b.box(s*15.7,3.212,t,6.29,.57,24,0xb6bfc4,2)
   b.box(s*12.699,2.912,t,.376,.393,24,0x6f7279,2)
   b.box(s*12.476,3.407,t,.201,.185,24,0x4d5054,42)
   b.box(s*12.413,3.049,t,.08,.086,24,0x605c56,13)
   if(number%3===1){
    b.box(s*13.821,6.453,z,.113,6.03,.134,0x4c5560,13)
    b.bar([s*13.821,9.44,z],[s*14.973,9.869,z],.053,0x5c666f)
    b.box(s*15.091,9.858,z,.778,.105,.19,0x585f65)
    b.box(s*15.091,9.799,z,.646,.026,.153,0xffcd94,12)
    light.face(s*15.091,9.801,z+.17,2.62,1.56,0xffb175,7)
   }
   b.box(s*12.5,3.722,t,.213,.882,24,0x9ba7b5,41)
   b.box(s*12.39,4.17,t,.19,.104,24,0xd4dbea,42)
   for(let j=0;j<2;j++){
    b.box(s*14.7,.758,z-12*j,1.04,4.932,1.233,0xb1b3bb,2)
    b.box(s*13.84,2.831,z-12*j,2.83,.31,1.61,0x898f98,2)
    b.box(s*12.471,2.79,z-12*j,.063,.068,2.166,0xffca91,12)
   }
   if(zone===0){
    for(let j=first;j<b.p.length;j+=3){
     const y=b.p[j+1]
     b.p[j+1]=y+Math.min(1,Math.max(0,(y+1.76)/4.3))*2.38
    }
    for(const x of [13.47,15.18,16.89,18.41]){
     b.box(x,4.79,t,.21,.71,24,0x586574,2)
     b.box(x,4.43,t,.31,.11,24,0x737e87,42)
    }
    b.box(12.57,5.24,t,.81,.15,24,0x56606c,42)
    b.box(12.33,6.79,t,.067,.073,24,0x5b6a77,42)
    for(let j=0;j<6;j++)b.box(12.34,6.62,z-j*4,.055,.42,.053,0x525961,42)
    light.face(12.52,5.02,z+.2,3.7,1.52,0xffb378,7)
   }
  }
 }
 if(zone===5){
  b.box(s*8.731,2.714,z-12,.174,3.232,24,0xb8bec8,43)
  for(let k=0;k<4;k++)b.box(s*8.632,2.714,z-k*6,.145,3.541,.172,0x949ea5,13)
 }
}
