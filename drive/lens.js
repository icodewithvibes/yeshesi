import * as T from './three.js'
// The linear scene alpha carries driver IDs on the actual mesh. Glass
// keeps its usual colour blend. Use that same colour fetch for the mask.
const passing=`
 uniform mediump vec4 flight[7];
 uniform float crew;
 void motion(vec2 uv,float tag,inout vec2 blur,inout float softness){
  if(crew<.5||tag>.946)return;
  float raw=min(6.,max(0.,7.-tag*8.)),slot=floor(raw+.5);
  mediump vec4 v=flight[int(slot)];
  float w=v.w*(1.-smoothstep(.14,.47,abs(slot-raw)));
  vec2 velocity=v.xy+v.z*(uv-.5);
  float amount=length(velocity*vec2(1.42,1.));
  vec2 trail=velocity*min(1.,.0265/max(.0001,amount));
  blur=mix(blur,trail,w);
  softness=mix(softness,.859*smoothstep(.0018,.0092,amount),w);
 }`
// Avoid carrying the garage bloom and eight-tap shutter program in the
// low-power path. Keep UV math in full precision for the far lane marks.
// A single sample serves both the colour grade and the edge resolve.
const shutter=`${passing}
 varying vec2 tc;
 uniform sampler2D pic;
 uniform vec2 px;
 uniform float speed,shock,drift,resolve;
 void main(){
  vec2 p=tc-vec2(.5+drift,.55);
  mediump float edge=smoothstep(.178,.59,length(p*vec2(1.57,.81)));
  mediump float nearCar=(1.-smoothstep(.111,.184,abs(tc.x-.5)))*(1.-smoothstep(-.05,.045,p.y));
  mediump float soft=min(.96,edge*speed*1.12+shock*.47)*(1.-nearCar);
  mediump vec4 sampleColor=texture2D(pic,tc);
  mediump vec3 col=sampleColor.rgb;
  mediump vec3 mean;
  float side=smoothstep(.128,.447,abs(p.x));
  vec2 blur=((edge*(.52+.48*side)*speed*.054+shock*.018)*p+vec2(drift*speed*.045*edge,0.))*(1.-nearCar);
  motion(tc,sampleColor.a,blur,soft);
  if(soft>.118){
   // Each pair straddles the same point. Stagger the sample interval
   // between adjacent pixels so moving lights never split into copies.
   float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
   vec2 offset=blur*(.055+seed*.421);
   mean=(texture2D(pic,tc-offset).rgb+texture2D(pic,tc+offset).rgb+
    texture2D(pic,tc+offset-blur).rgb+texture2D(pic,tc-offset+blur).rgb)*.25;
   col=mix(col,mean,soft*.93);
  }else{
   vec2 m=px*.62;
   mediump vec3 a=texture2D(pic,tc+m).rgb,b=texture2D(pic,tc-m).rgb;
   m.x=-m.x;
   mediump vec3 c=texture2D(pic,tc+m).rgb,d=texture2D(pic,tc-m).rgb;
   mean=(a+b+c+d)*.25;
   mediump float diff=dot(abs(a-b)+abs(c-d),vec3(.42,.86,.36));
   mediump float aa=smoothstep(.096,.697,diff);
   mediump vec3 clean=mean;
   // Spend two extra taps only on the local silhouette. Follow the
   // tangent to soften stepped glass and mirrors without blurring paint.
   if(nearCar>.06&&diff>.14){
    mediump vec3 w=vec3(.26,.62,.12);
    mediump vec2 g=vec2(dot(a+d-b-c,w),dot(a+c-b-d,w));
    vec2 along=vec2(-g.y,g.x)*px/(max(abs(g.x),abs(g.y))+.033);
    clean=mix(mean,(texture2D(pic,tc+along).rgb+texture2D(pic,tc-along).rgb)*.5,.68);
   }
   col+=clamp((col-mean)*resolve*(.81-.32*nearCar)*(1.-aa),-.023,.031);
   col=mix(col,clean,.026+(.394+.261*nearCar)*aa);
  }
  mediump float lum=dot(col,vec3(.2126,.7152,.0722));
  mediump float chroma=max(max(col.r,col.g),col.b)-min(min(col.r,col.g),col.b);
  col+=(col-lum)*(.14*(1.-smoothstep(.18,.58,chroma)));
  col+=col*(1.-col)*vec3(.098,.092,.063);
  mediump float spill=1.-.8*nearCar*smoothstep(.48,.81,lum);
  col+=spill*max(mean-vec3(.686,.662,.64),0.)*.58;
  col+=shock*vec3(.15,.025,0.);
  gl_FragColor=vec4(((col-.27)*1.098+.27)*(1.-dot(p,p)*.49),1.);
 }`
export class Lens{
 constructor(){
  this.target=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
  this.stage=new T.Scene()
  this.motion=matchMedia("(prefers-reduced-motion: reduce)")
  this.u={flight:{value:Array.from({length:7},()=>new T.Vector4(0,0,0,0))},crew:{value:0},cut:{value:0},resolve:{value:0},drift:{value:0},lean:{value:0},pic:{value:this.target.texture},px:{value:new T.Vector2()},speed:{value:0},shock:{value:0},menu:{value:0}}
  this.stage.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:this.u,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 tc;uniform float cut;void main(){tc=vec2(uv.x,mix(cut,1.,uv.y));gl_Position=vec4(tc*2.-1.,.5,1.);}',
   fragmentShader:`${passing}
   varying vec2 tc;uniform sampler2D pic;uniform vec2 px;uniform float speed,shock,menu,lean,drift,resolve;
   void main(){
    vec2 p=tc-vec2(.5+drift,.55);
    vec4 sampleColor=texture2D(pic,tc);
    vec3 col=sampleColor.rgb;
    float radius=length(p*vec2(1.57,.81));
    float edge=smoothstep(.178,.59,radius);
    float peripheral=smoothstep(.128,.447,abs(p.x));
    float flank=edge*(.52+.48*peripheral);
    // Follow the vanishing point and lateral velocity. Faces of passing cars
    // spread along their direction of travel. The centre stays sharp.
    float protectedBody=(1.-smoothstep(.111,.184,abs(p.x+drift)))*(1.-smoothstep(-.05,.045,p.y));
    vec2 blur=((flank*speed*.054+shock*.018)*p+vec2(drift*speed*.045*edge,0.))*(1.-protectedBody*.986);
    vec2 m=px*.617;
    float dispersion=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    vec3 mean;
    float softness=min(.974,edge*speed*1.12+shock*.47)*(1.-protectedBody*.993);
    motion(tc,sampleColor.a,blur,softness);
    if(lean>.5&&softness>.144){
     // More taps only at very high speed on the outside of the frame.
     // Pair stratified samples to keep highlights smooth and centred.
     vec2 base=tc+blur*(dispersion-.5)*.27;
     mean=texture2D(pic,base-blur*.24).rgb+texture2D(pic,base+blur*.24).rgb;
     if(softness>.67){
      mean=(mean+texture2D(pic,base-blur*.87).rgb+texture2D(pic,base-blur*.52).rgb+
       texture2D(pic,base+blur*.52).rgb+texture2D(pic,base+blur*.87).rgb)/6.;
     }else mean=(mean+texture2D(pic,base-blur*.73).rgb+texture2D(pic,base+blur*.73).rgb)*.25;
     col=mix(col,mean,softness);
    }else{
     vec3 a=texture2D(pic,tc+m).rgb,b=texture2D(pic,tc-m).rgb;
     vec3 c=texture2D(pic,tc+vec2(-m.x,m.y)).rgb,d=texture2D(pic,tc+vec2(m.x,-m.y)).rgb;
     mean=(a+b+c+d)*.25;
     float contrast=length(a-b)+length(c-d);
     float aa=smoothstep(.17,.89,contrast);
     vec3 edgeMean=mean;
     if(aa>.32&&protectedBody>.07){
      // Estimate the tangent from the four existing corner taps. Resolve
      // along a thin roofline without washing out an adjacent black seal.
      vec3 w=vec3(.26,.62,.12);
      vec2 gradient=vec2(dot(a+d-b-c,w),dot(a+c-b-d,w));
      vec2 dir=vec2(-gradient.y,gradient.x)*px/(max(abs(gradient.x),abs(gradient.y))+.052);
      vec3 along=(texture2D(pic,tc+dir).rgb+texture2D(pic,tc-dir).rgb)*.5;
      edgeMean=mix(mean,along,.56);
     }
     col=mix(col,edgeMean,.026+(.395+.177*protectedBody)*aa);
     col+=clamp((col-mean)*resolve*(1.-aa*.86),vec3(-.042),vec3(.044));
    }
    float luma=dot(col,vec3(.2126,.7152,.0722));
    float chroma=max(max(col.r,col.g),col.b)-min(min(col.r,col.g),col.b);
    col=mix(vec3(luma),col,1.+(.14-.105*menu)*(1.-smoothstep(.18,.58,chroma)));
    col+=col*(1.-col)*vec3(.098,.092,.063);
    if(lean>.5){
     // Reuse edge taps for highlight spill. Keep motion softness off the car.
     vec3 glow=max(mean-.63,0.);
     float spill=1.-.8*protectedBody*smoothstep(.48,.81,luma);
     col+=spill*(max(mean-vec3(.81,.72,.67),vec3(0.))*.19+glow*.42);
     col+=shock*vec3(.15,.025,0.);
     gl_FragColor=vec4(((col-.27)*1.098+.27)*(1.-dot(p,p)*.49),1.);
     return;
    }
    if(softness>.048){
     float seed=dispersion;
     vec3 streak=vec3(0.);
     for(int i=0;i<8;i++)streak+=texture2D(pic,tc+blur*((float(i)+seed)*.25-1.)).rgb;
     col=mix(col,streak*.125,softness);
    }
    vec3 halo=vec3(0.);
    for(int i=0;i<6;i++){
      float a=float(i)*2.39996;
      vec2 delta=vec2(cos(a),sin(a))*px*(2.+float(i)*1.63);
      vec3 hot=texture2D(pic,tc+delta).rgb;
      halo+=max(hot-.67,0.);
    }
    col+=halo*.13;
    col=(col-.26)*1.087+.26;
    col*=1.-dot(p,p)*(.53+menu*.32);
    col.r+=shock*.16;
    gl_FragColor=vec4(col,1.);
   }`
  })))
  this.pass=this.stage.children[0]
  this.full=this.pass.material
  this.mobile=new T.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:this.full.vertexShader,fragmentShader:shutter})
 }
 // Depth is only for visibility inside these passes. The next pass samples
 // colour alone. Let tile GPUs drop the transient attachment before resolve.
 finishDepth(r){
  const gl=r.getContext()
  if(!this.depthOnly)this.depthOnly=[gl.DEPTH_ATTACHMENT]
  gl.invalidateFramebuffer(gl.FRAMEBUFFER,this.depthOnly)
 }
 updateMotion(cam,d,menu){
  const cars=d.remotes,flow=this.u.flight.value
  this.u.crew.value=0
  if(menu||!cars?.length||this.motion.matches)return
  const m=cam.matrixWorldInverse.elements,p=cam.projectionMatrix.elements
  for(const f of flow)f.w=0
  for(const o of cars){
   if(o.away||o.stale||o.pending||o.uncertain||o.slot==null)continue
   const depth=-(m[2]*o.x+m[6]*.72+m[10]*(d.s-o.s)+m[14])
   if(depth<.12||depth>123)continue
   // Project the relative velocity, independent of packet and display rates.
   // The change in depth scales pixels around the lens principal point.
   const x=o.lat-d.lat,z=d.v-o.v,time=.0132/Math.max(depth,2.54)
   const dx=(m[0]*x+m[8]*z)*p[0]*time*.5
   const dy=(m[1]*x+m[9]*z)*p[5]*time*.5
   const dz=(m[2]*x+m[10]*z)*time
   flow[o.slot].set(dx,dy,dz,1)
   this.u.crew.value=1
  }
 }
 draw(r,scene,cam,d,menu,cheap,scale=1){
  this.u.resolve.value=Math.min(.92,(1-scale)*2.45+(cheap?.18:0))
  this.u.lean.value=0
  this.pass.material=cheap?this.mobile:this.full
  this.u.cut.value=this.target.scissorTest?Math.max(0,this.target.scissor.y/this.target.height-.041):0
  this.u.px.value.set(1/this.target.width,1/this.target.height)
  this.u.drift.value=menu?0:Math.max(-.14,Math.min(.14,d.yaw*.49))
  this.u.speed.value=menu||this.motion.matches?0:Math.min(1.22,Math.max(0,(d.v-13)/57+(d.jet||0)*.29))
  this.u.menu.value=+menu;this.u.shock.value=this.motion.matches?0:d.shake
  r.setRenderTarget(this.target);r.render(scene,cam)
  if(!this.target.samples)this.finishDepth(r)
  this.updateMotion(cam,d,menu)
  r.setRenderTarget(null);r.render(this.stage,this.cam)
 }
}
