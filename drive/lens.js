import * as T from './three.js'
export class Lens{
 constructor(){
  this.target=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
  this.size=new T.Vector2()
  this.cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
  this.stage=new T.Scene()
  this.motion=matchMedia("(prefers-reduced-motion: reduce)")
  this.u={drift:{value:0},lean:{value:0},pic:{value:this.target.texture},px:{value:new T.Vector2()},speed:{value:0},shock:{value:0},menu:{value:0}}
  this.stage.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:this.u,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 tc; void main(){tc=uv;gl_Position=vec4(position.xy,.5,1.);}',
   fragmentShader:`varying vec2 tc;uniform sampler2D pic;uniform vec2 px;uniform float speed,shock,menu,lean,drift;
   void main(){
    vec2 p=tc-vec2(.5+drift,.575);
    vec3 col=texture2D(pic,tc).rgb;
    vec2 m=px*.65;
    vec3 a=texture2D(pic,tc+m).rgb,b=texture2D(pic,tc-m).rgb;
    vec3 c=texture2D(pic,tc+vec2(-m.x,m.y)).rgb,d=texture2D(pic,tc+vec2(m.x,-m.y)).rgb;
    vec3 mean=(a+b+c+d)*.25;
    float contrast=length(a-b)+length(c-d);
    col=mix(col,mean,.16+.4*smoothstep(.21,.9,contrast));
    float edge=smoothstep(.173,.56,length(p*vec2(1.45,.71)));
    float flank=edge*(.46+.54*smoothstep(.12,.46,abs(p.x)));
    vec2 blur=(flank*speed*.069+shock*.019)*p+vec2(drift*speed*.024*edge,0.);
    float luma=dot(col,vec3(.2126,.7152,.0722));
    float chroma=max(max(col.r,col.g),col.b)-min(min(col.r,col.g),col.b);
    col=mix(vec3(luma),col,1.+(.24-.1*menu)*(1.-smoothstep(.2,.68,chroma)));
    col+=col*(1.-col)*vec3(.098,.092,.063);
    if(lean>.5){
     // Reuse edge taps for highlight spill. Keep motion softness off the car.
     vec3 glow=max(mean-.63,0.);
     if(edge*speed+shock>.08)col=mix(col,(texture2D(pic,tc+blur*.46).rgb+texture2D(pic,tc-blur*.48).rgb)*.5,.62*edge*speed+.26*shock);
     col+=glow*.42+shock*vec3(.15,.025,0.);
     gl_FragColor=vec4(((col-.27)*1.098+.27)*(1.-dot(p,p)*.49),1.);
     return;
    }
    if(edge*speed+shock>.05){
     float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
     vec3 streak=vec3(0.);
     for(int i=0;i<8;i++)streak+=texture2D(pic,tc+blur*((float(i)+seed)*.25-1.)).rgb;
     col=mix(col,streak*.125,min(.92,edge*speed+.5*shock));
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
 draw(r,scene,cam,d,menu,cheap){
  this.u.lean.value=+cheap
  const size=r.getDrawingBufferSize(this.size)
  this.target.setSize(size.x,size.y)
  this.u.px.value.set(1/size.x,1/size.y)
  this.u.drift.value=menu?0:Math.max(-.14,Math.min(.14,d.yaw*.49))
  this.u.speed.value=menu||this.motion.matches?0:Math.min(1.22,Math.max(0,(d.v-15)/55))
  this.u.menu.value=+menu;this.u.shock.value=this.motion.matches?0:d.shake
  r.setRenderTarget(this.target);r.render(scene,cam)
  r.setRenderTarget(null);r.render(this.stage,this.cam)
 }
}
