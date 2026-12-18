import * as T from './three.js'

// Project the actual trackside geometry along the sun vector. The park
// fits in a 1.4 by 2.35 km rectangle. All receivers use the same projection
// across banked turns, different elevations, kerbs and moving cars.
export const project=`
const vec3 sunDirection=vec3(-.851,.526,.387);
vec2 sunUV(vec3 p){
 vec2 ground=p.xz-p.y*(sunDirection.xz/sunDirection.y);
 return (ground+vec2(102.,1462.))/vec2(1410.,2354.);
}
`
export const parkUV=`
vec2 parkUV(float k,vec2 tc){
 return vec2(k==4.?tc.x*.324+.002:k==5.?tc.x*.405+.328:tc.x*.179+.76,tc.y);
}
`
export const trackLight=project+`
uniform sampler2D shadowField;
float shelter(vec3 p){return texture2D(shadowField,sunUV(p)).r;}
`

// One red channel, no depth buffer. Only build on first entry to a race.
// Shrink gracefully on WebGL implementations with a 2048 texture limit.
export function bakeShadows(road,casters){
 const r=road.r
 const h=Math.min(r.capabilities.maxTextureSize,road.cfg.quality===1?2560:3584)
 const map=new T.WebGLRenderTarget(Math.round(h*1410/2354/16)*16,h,{
  depthBuffer:false,stencilBuffer:false,format:T.RedFormat,
  minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false
 })
 const material=new T.ShaderMaterial({
  uniforms:{park:road.U.forest},side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.NoBlending,
  vertexShader:project+`
   attribute vec4 shade;
   varying vec2 tc;
   varying float k;
   void main(){
    tc=uv;k=shade.w;
    // Asphalt, lawns, painted kerbs and the gaps in safety nets let
    // sunlight through. The posts, barriers and trusses cast shadows.
    if(k==1.||k==2.||k==3.||k==11.||k==15.||k==16.)gl_Position=vec4(2.,2.,2.,1.);
    else gl_Position=vec4(sunUV(position)*2.-1.,0.,1.);
   }`,
  fragmentShader:parkUV+`
   uniform sampler2D park;
   varying vec2 tc;
   varying float k;
   void main(){
    if(k>=4.&&k<=6.&&texture2D(park,parkUV(k,tc)).a<.43)discard;
    gl_FragColor=vec4(1.);
   }`
 })
 const scene=new T.Scene(),camera=new T.Camera()
 for(const source of casters){
  const m=new T.Mesh(source.geometry,material)
  m.frustumCulled=false;scene.add(m)
 }
 const target=r.getRenderTarget(),bg=r.getClearColor(new T.Color()),alpha=r.getClearAlpha()
 try{
  r.setRenderTarget(map);r.setClearColor(0x000000,1);r.clear();r.render(scene,camera)
 }finally{
  r.setRenderTarget(target);r.setClearColor(bg,alpha);material.dispose()
 }
 return map
}
