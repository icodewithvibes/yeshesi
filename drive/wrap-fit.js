// Fit a single sheet over each shell. Distances in metres, measured from
// the road. Columns: shoulder, nose, tail, corner transition, flank and
// bumper corrections. The same fit drives the garage and rolling meshes.
const folds=[
 [0.923,0.598,0.885,1.201,-0.046,0.809],
 [0.814,0.597,0.802,1.202,-0.002,0.985],
 [0.950,0.650,0.887,1.135,-0.024,0.985],
 [1.113,0.850,1.060,1.156,0.064,0.810],
 [0.815,0.644,0.834,1.310,-0.089,0.679],
 [0.870,0.695,0.855,1.135,-0.046,0.832],
 [1.187,1.034,1.136,0.872,0.807,0.985],
 [0.952,0.727,0.917,0.741,0.873,0.985],
 [0.854,0.537,0.857,0.873,0.764,0.985],
 [0.972,0.772,0.959,0.763,0.785,0.854],
 [0.782,0.535,0.795,0.850,0.698,0.985],
 [1.016,0.789,0.949,0.718,0.939,0.810],
 [0.940,0.657,0.927,1.091,0.786,0.985],
 [0.766,0.577,0.824,1.004,0.720,0.985],
 [0.910,0.663,0.926,0.631,0.633,0.831],
 [1.553,1.030,1.172,1.507,0.808,0.985],
 [0.781,0.429,0.809,0.522,0.983,0.919],
 [0.733,0.436,0.769,0.807,0.720,0.985],
 [0.697,0.367,0.777,0.960,0.720,0.985]
]

function ease(v){
 v=v<0?0:v>1?1:v
 return v*v*(3-2*v)
}

// Only painted metal (10) has spare UVs. Keep the values below the
// wheel/suspension marker at u=3 and preserve the cockpit hide bit.
// Using rest positions, independent of surface normals and triangle
// order, keeps continuous artwork at the panel seams and during a dent.
export function fitVinyl(id,profile,p,shade,uv,normals){
 const [L,,W]=profile
 const [shoulder,nose,tail,corner,side,end]=folds[id]
 for(let i=0;i<p.length/3;i++){
  if(shade[i*4+3]!==10)continue
  const x=p[i*3],y=p[i*3+1],z=p[i*3+2]
  const mask=uv[i*2+1]<-3?-6:0
  if(id===15&&normals){
   // This pickup uses large planar facets. Unroll the vertical panels
   // around the tailgate. Join at the hard front corner under the lamp.
   const top=Math.abs(normals[i*3+1])>.71
   const cap=Math.abs(normals[i*3+2])>.7
   const along=top?z:cap?(z>0?-x:x-7.23):Math.sign(x)*(z-3.65)
   uv[i*2]=.25*along
   uv[i*2+1]=mask+.5*(top?-x:y-1.08)
   continue
  }
  const a=W-Math.abs(x),b=L-Math.abs(z)
  const t=ease(.5+.5*(a-b)/corner)
  const ax=ease((Math.abs(x)-.06)/.85)*(1-t)
  const az=ease((Math.abs(z)-.2)/.25)*t
  const n=1/Math.sqrt(Math.max(.75,ax*ax+az*az))
  const dx=shoulder-y,dz=(z<0?nose:tail)-y
  // Roll down as the panel becomes vertical, with a softer shoulder
  // over the wheel arches. Avoid projecting a round spot into a line.
  const bx=.5*(dx+Math.sqrt(dx*dx+.006))+(a-.08)*ease(dx/.275)*side
  const bz=.5*(dz+Math.sqrt(dz*dz+.001))+(b-.045)*ease(dz/.42)*end
  uv[i*2]=.25*(z+Math.sign(z)*n*az*bz)
  uv[i*2+1]=mask-.5*(x+Math.sign(x)*n*ax*bx)
 }
}
