import {Batch} from './mesh.js'
export function studio(material){
 const b=new Batch()
 b.floor(0,-.01,0,39,39,0xffffff,40)
 b.floor(0,5.72,0,39,39,0x363e48,2)
 const metal=0x434d60,lit=0xe6f4ff
 for(let s of [-1,1]){
  const x=s*10.4
  // Fluted aluminum columns, floating ceiling coves and floor-level guides.
  for(let j=-3;j<=3;j++){
   const z=j*3.4
   b.box(x,2.75,z,.62,6,.94,0x525c6e,2)
   b.box(x-s*.331,2.71,z,.044,5,.051,lit,12)
   b.box(z,2.7,x,.097,5.8,.19,metal,13)
   b.box(z+.093,2.7,x,.028,5.8,.22,0x98a3b4,13)
  }
  for(let j=-6;j<=6;j++){
   b.box(j*1.65,2.99,x,.026,5.44,.095,0x303a49,13)
   b.box(x,2.99,j*1.65,.095,5.44,.026,0x303a49,13)
  }
  b.box(x,.4,0,.78,.8,22,0x525a68,2)
  b.box(0,.53,x,23,1.06,.38,0x444c57,2)
  b.box(0,.939,x-s*.246,21,.032,.08,0xb5d5ff,12)
  b.box(0,3.97,x,23,.085,.18,0x616b76,13)
  b.box(0,4.91,x,23,.136,.29,0x788492,13)
  for(let i=-4;i<=4;i++){
   b.box(s*2.27,5.34,i*1.13,3.93,.13,1.03,0x394152,13)
   b.box(s*2.27,5.26,i*1.13,3.82,.04,.91,0xdceeff,12)
  }
  b.box(0,4.55,s*6.8,17,.078,.19,lit,12)
  b.box(s*5.63,4.52,0,.142,.058,16,lit,12)
  b.box(s*8.66,1.06,0,.042,.025,19,lit,12)
  b.box(s*8.73,.52,0,.16,1.02,19,metal)
  for(let j=0;j<9;j++)b.box(s*8.75,.72,j*2-8,.22,1.5,.09,0x252c36,13)
 }
 for(let i=0;i<2;i++){
  let x=i===0?-5.8:6.5,z=i===0?-7.93:8.7
  b.box(x,2.95,z,5.14,6,.35,0x97a3b2,2)
  for(let j=-18;j<=18;j++)b.box(x+j*.133,2.92,z+(i?-.345:.345),.072,5.96,.133,0x9aa5b9,13)
  for(let k of [-1,1])b.box(x+k*2.55,2.84,z+(i?-.345:.345),.048,5.62,.14,lit,12)
 }
 return b.mesh(material)
}
