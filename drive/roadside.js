// Tapered concrete sections, service drains, reflective tabs and raised joints.
export function shoulder(b,s,z,number,zone){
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
  for(let k=0;k<(zone===0?0:3);k++){
   const y=1.39+k*.48
   b.box(s*9.7,y,t,.069,.239,24,0xa7b3c5,42)
  }
  for(let k=0;k<(zone===0?0:4);k++){
   b.box(s*9.76,.683,z-k*6,.154,3.58,.247,0x92999e,13)
   if(k===2)b.box(s*9.648,2.571,z-k*6,.089,.083,1.24,number%3?0x93b2cb:0xff9573,12)
  }
  // A secondary level beyond the retaining wall breaks up the skyline.
  if(zone===0?s>0:number%8<5){
   b.box(s*15.7,3.212,t,6.29,.57,24,0xb6bfc4,2)
   b.box(s*12.5,3.722,t,.213,.882,24,0x9ba7b5,41)
   b.box(s*12.39,4.17,t,.19,.104,24,0xd4dbea,42)
   for(let j=0;j<2;j++){
    b.box(s*14.7,.758,z-12*j,1.04,4.932,1.233,0xb1b3bb,2)
    b.box(s*13.84,2.831,z-12*j,2.83,.31,1.61,0x898f98,2)
    b.box(s*12.684,2.821,z-12*j,.063,.068,2.353,0xffca91,12)
   }
  }
 }
 if(zone===5){
  b.box(s*8.731,2.714,z-12,.174,3.232,24,0xb8bec8,43)
  for(let k=0;k<4;k++)b.box(s*8.632,2.714,z-k*6,.145,3.541,.172,0x949ea5,13)
 }
}
