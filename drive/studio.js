import {Batch} from './mesh.js'
// Full enclosure so the showroom and reflected light bars rotate together.
export function studio(material){
 const b=new Batch()
 b.floor(0,-.012,0,100,100,0xffffff,40)
 b.floor(0,4.12,0,31,31,0x101115,13)
 for(const s of [-1,1]){
  for(let i=-4;i<=4;i++){
   const k=i*2.48
   b.box(10.8*s,2,k,.2,4.23,2.46,0x34373c,2)
   b.box(k,2,10.8*s,2.46,4.23,.2,0x35383c,2)
   b.box(10.59*s,2,k-.9,.33,4.23,.12,0x16181a,13)
   b.box(k-.9,2,10.59*s,.12,4.23,.33,0x181a1e,13)
   b.box(10.405*s,2,k-.91,.019,4.05,.025,0x7a7e84,25)
   b.box(k-.91,2,10.405*s,.025,4.05,.019,0x808286,25)
   if(i%2===0){
    b.box(10.38*s,3.67,k,.34,.08,1.85,0xf9faff,12)
    b.box(k,3.67,10.38*s,1.85,.08,.34,0xf9faff,12)
   }
  }
  b.box(10.36*s,.078,0,.18,.12,22,0x636669,13)
  b.box(0,.078,10.36*s,22,.12,.18,0x636669,13)
  for(let i=-3;i<=3;i++){
   b.box(i*2.56,3.31,s*5.03,2.12,.126,.24,0x131417,13)
   b.box(i*2.56,3.236,s*5.03,2.04,.052,.129,0xfcfdff,12)
   b.box(s*5.5,3.51,i*2.57,.084,.042,2.11,0xf8fcff,12)
   b.bar([i*2.56,3.31,s*5.03],[i*2.56,4.1,s*5.03],.023,0x313438,13)
  }
 }
 // Mark enclosure triangles, but leave the reflecting floor alone. The
 // exterior camera can move through a near wall or over a suspended bar.
 for(let i=3;i<b.c.length;i+=4)if(b.c[i]!==40)b.c[i]+=100
 return b.mesh(material)
}
