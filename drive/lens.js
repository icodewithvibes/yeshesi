import * as T from './three.js'
export class Lens{
 constructor(){
  this.target=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
  this.size=new T.Vector2()
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
  this.stage=new T.Scene()
  this.motion=matchMedia("(prefers-reduced-motion: reduce)")
  this.u={resolve:{value:0},drift:{value:0},lean:{value:0},pic:{value:this.target.texture},px:{value:new T.Vector2()},speed:{value:0},shock:{value:0},menu:{value:0}}
  this.stage.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:this.u,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 tc; void main(){tc=uv;gl_Position=vec4(position.xy,.5,1.);}',
   fragmentShader:`varying vec2 tc;uniform sampler2D pic;uniform vec2 px;uniform float speed,shock,menu,lean,drift,resolve;
   void main(){
    vec2 p=tc-vec2(.5+drift,.55);
    vec3 col=texture2D(pic,tc).rgb;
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
    if(edge*speed+shock>.05){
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
 }
 draw(r,scene,cam,d,menu,cheap,scale=1){
  this.u.resolve.value=Math.min(.92,(1-scale)*2.45+(cheap?.18:0))
  this.u.lean.value=+cheap
  const size=r.getDrawingBufferSize(this.size).multiplyScalar(scale).round()
  this.target.setSize(size.x,size.y)
  this.u.px.value.set(1/size.x,1/size.y)
  this.u.drift.value=menu?0:Math.max(-.14,Math.min(.14,d.yaw*.49))
  this.u.speed.value=menu||this.motion.matches?0:Math.min(1.22,Math.max(0,(d.v-13)/57+(d.jet||0)*.29))
  this.u.menu.value=+menu;this.u.shock.value=this.motion.matches?0:d.shake
  r.setRenderTarget(this.target);r.render(scene,cam)
  r.setRenderTarget(null);r.render(this.stage,this.cam)
 }
}
