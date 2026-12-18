import {fitted} from './fitment.js'

export function rearDeck(i,L,belt){
 if(i===3)return [1.601,1.67]
 if(i===15)return [2.547,1.30]
 const d=fitted[i]
 if(!d)return [L-.237,belt+.022]
 const [,y,z]=d.mount
 const roof=i===6||i===11
 return [z+(roof?.187:.012),y+(roof?.028:i===10?.119:i===16||i===18?.134:.034)]
}
// A short telescoping actuator and hinged carbon blades. Vertex UVs
// carry the pivot height and local chord, so motion needs no CPU remesh.
export function activeWing(b,n,i,L,belt){
 const [z,y]=rearDeck(i,L,belt),start=b.p.length/3
 const section=[[-.081,.001],[-.067,.014],[.048,.021],[.067,.016],[.068,.003],[.027,-.008],[-.071,-.01],[-.081,.001]]
 for(let j=0;j<n;j++){
  const blade=(u,k)=>[u*.702,y+.112+.037*j+.025*u*u+section[k][1],z+j*.091+section[k][0]+u*u*.024]
  for(let t=-8;t<8;t++)for(let k=0;k<section.length-1;k++)b.quad(blade(t/8,k),blade(t/8,k+1),blade((t+1)/8,k+1),blade((t+1)/8,k),0x22272d,91)
 }
 for(const s of [-1,1]){
  b.box(.704*s,y+.117+.017*n,z+.046*(n-1),.014,.114+.022*n,.069+.104*n,0x282a32,91)
  const height=y+.113
  b.bar([.468*s,y-.135,z-.04],[.468*s,height,z],.022,0x515664,92,7)
  b.bar([.468*s,y-.111,z-.022],[.468*s,y+.111+.036*(n-1),z+.091*(n-1)],.015,0x373d41,92,7)
 }
 for(let j=start;j<b.p.length/3;j++){
  b.uv[2*j]=Math.max(0,Math.min(1,(b.p[3*j+1]-y)/.096))
  b.uv[2*j+1]=b.p[3*j+2]-z
 }
}
