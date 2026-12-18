// Shared by the full road, the lower-cost road, and the panels of a car
// ahead. The origin is between the real two optics, along the body axis.
// axis.xy = cos/sin, z = half lamp spacing, w = axle-centre to optic.
// blocker = sideways and forward position, width and opacity of the
// foremost vehicle intercepting the rays. It only shades the far side.
export const beamPattern=`
uniform vec4 axis,blocker;
mediump float headlight(mediump float s,mediump float d,mediump float y,mediump float day){
 if(d<=0.||d>108.||abs(s)>3.6+.69*d)return 0.;
 mediump float right=smoothstep(-.59,1.22+.057*d,s);
 mediump float slope=-.0174+.0066*right+beam*.021+.264*projector.y;
 mediump float cutoff=projector.x+slope*d-projector.z*s;
 mediump float edge=.028+.0026*d;
 mediump float height=1.-smoothstep(cutoff-edge,cutoff+edge*1.42,y);
 mediump float z=1./(.321+d*(.121-.048*beam));
 mediump float l=(s+axis.z+.022*d)*z,r=(s-axis.z-.034*d)*z;
 mediump float core=.603/(1.+l*l)+.669/(1.+r*r);
 mediump float low=(1.-smoothstep(7.,26.,d))*.224/(1.+sq(s/(1.13+.43*d)));
 mediump float fill=.232/(1.+sq(s/(.74+.324*d)));
 mediump float reach=(1.-smoothstep(27.+beam*33.,65.+beam*43.,d))/(1.+sq(d/(34.+31.*beam)));
 mediump float lamp=(core*(1.+.27*beam)+fill+low)*height*reach;
 if(blocker.w>.0&&d>blocker.y){
  mediump float t=blocker.y/d;
  mediump float shadow=abs(s*t-blocker.x);
  mediump float width=.127+(1.-t)*.92;
  mediump float cover=1.-smoothstep(blocker.z-width,blocker.z+width,shadow);
  lamp*=1.-blocker.w*cover*smoothstep(.24,1.73,d-blocker.y);
 }
 return lamp*smoothstep(.03,1.33,d)*(1.-day*.93);
}
// In the forward view wet aggregate and paint scatter the light unevenly.
// The visible film belongs to the road surface, not the player's axle.
mediump float litAsphalt(mediump float s,mediump float d,mediump float wetness,mediump float stripe,
                         mediump float grain,mediump float bump){
 mediump float line=(abs(s+bump*.21)-axis.z-.022*d)/(.32+d*.116);
 mediump float scatter=wetness*(.066+.16*grain)/(1.+line*line);
 return (.181+.107*beam)*(.501+1.16*grain+stripe*.64+.28*bump)+scatter;
}
`

// Save homogeneous coordinates for the camera that actually drew the
// wet mirror. The matrix also accounts for the change of tangent frame
// and the reflected ray between successive captures.
export const wetVertex=`
uniform mat4 waterView;
varying vec3 wetPoint;
`
export const wetProject=`
 if(shade.w==1.)wetPoint=(waterView*vec4(p,1.)).xyw;
 else wetPoint=vec3(0.,0.,1.);
`
export const wetSurface=`
varying vec3 wetPoint;
vec2 reflectionUV(){return .5+.5*wetPoint.xy/max(.01,wetPoint.z);}
mediump float coverage(vec2 st){
 mediump vec2 rim=min(st,1.-st);
 return smoothstep(-.008,.11,min(rim.x,rim.y));
}
`

// The renderer follows the highway tangent frame. The road basis
// g(s) - g(t) - (s-t)*g'(t) is curved, yet its change from one frame to
// the previous is affine in depth. Build the exact transform once per
// frame on the CPU, with no per-fragment curvature or camera lookups.
const modes=[[26,.0072722052,0],[6,.01272636,Math.PI*.5],[2.65,.01272636,0]]
export function roadBasis(matrix,from,to){
 const delta=to-from
 let x=0,y=0,xz=0,yz=0
 for(let i=0;i<modes.length;i++){
  const [a,w,phase]=modes[i],p=from*w+phase,q=to*w+phase,c=Math.cos(p)
  const offset=a*(Math.sin(q)-Math.sin(p)-delta*w*c),slope=a*w*(c-Math.cos(q))
  if(i===2){y=offset;yz=slope}
  else{x+=offset;xz+=slope}
 }
 return matrix.set(1,0,xz,x,0,1,yz,y,0,0,1,-delta,0,0,0,1)
}
