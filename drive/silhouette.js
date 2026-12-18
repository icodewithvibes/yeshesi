// At a few dozen pixels the silhouette, backlight, moving glass and signal
// are legible. Avoid running the showroom's leather, wheel, vinyl and flake
// shaders in the mirrors and on distant vehicles.
export const silhouette=`
varying vec3 wp,n,albedo,local;
varying float type;
varying vec2 tc;
uniform sampler2D sky;
uniform float travel,px,sun,night,storm,mist,reflection;
#ifdef FLEET_SIZE
 varying vec4 trafficPaint,trafficFit;
 varying float trafficBrake;
 #define paint trafficPaint.rgb
 #define turn trafficFit.w
 #define stopLight trafficBrake
#else
 uniform vec3 paint;
 uniform float turn,stopLight;
#endif
void main(){
 vec3 eye=wp-cameraPosition;
 float dist=length(eye);
 vec3 ray=eye/max(.01,dist);
 int k=int(type+.5);
 float z=travel-wp.z;
 mediump float tunnel=1.-smoothstep(279.,297.,abs(mod(z,1728.)-864.));
 mediump float day=sun*(1.-tunnel);
 mediump float lamp=.5+.5*cos(z*.2617994);
 mediump vec3 tint=mix(vec3(.796,.918,1.052),vec3(1.13,.88,.68),tunnel);
 mediump float alpha=1.;
 mediump vec3 c=albedo;
 if(k==10||k==11||k==25){
  vec3 N=normalize(n);
  if(dot(ray,N)>0.)N=-N;
  vec3 R=reflect(ray,N);
  mediump float fresnel=1.-abs(dot(ray,N));
  mediump vec3 image=texture2D(sky,vec2(.5+R.x*.439,clamp(.105+R.y*.778,.019,.974)),1.).rgb;
  image=mix(image*night,vec3(.55,.394,.26)*(.49+lamp),tunnel);
  mediump float gloss=fresnel*fresnel;
  mediump float band=max(0.,1.-abs(R.y-.4-.09*R.z)*12.);
  if(k==11){
   c=vec3(.009,.019,.036)+image*(.537+.31*gloss)+.087*band;
   // Simplified shells have no interior. Keep the dark window line.
   alpha=.875;
  }else{
   mediump vec3 pigment=k==25?albedo:paint;
   mediump float g=clamp(N.y+.2,0.,1.);
   mediump float a=lamp*(.21+.18*g)+(.273+.345*g+.07*abs(N.x))*night;
   a+=day*(.128+.28*g);
   c=pigment*tint*a+image*(.12+.39*gloss+.11*g)+.12*band;
   c+=max(.0,1.-abs(R.y-.281)*8.)*lamp*vec3(.08,.105,.138);
  }
 }else if(k==13||k==93)c*=tint*(.571+.205*lamp+.201*day);
 else if(k==16||k==15)c=albedo*1.17+vec3(.188,.058,.035)+stopLight*vec3(.51,.342,.27);
 else if(k==14)c=vec3(.59,.65,.697);
 else if(k==17||k==18)c*=k==17?step(.5,-turn):step(.5,turn);
 else if(k==19||k==20){
  if((k==20&&ray.z>0.)||(k==19&&ray.z<0.))discard;
  mediump vec2 p=(tc-.5)*2.;
  mediump float halo=max(0.,1.-length(p));
  mediump float slit=1./(1.+596.*p.y*p.y);
  mediump float core=1./(1.+31.*p.x*p.x+71.*p.y*p.y);
  if(k==19)c=vec3(.803,.904,1.);
  else c+=vec3(.286,.249,.174)*core;
  alpha=(halo*halo*(.29+stopLight*.45)+.21*core+(.22+.31*stopLight)*halo*slit)
    *smoothstep(.21,.74,abs(ray.z))*(1.-day*.71);
  if(alpha<.015)discard;
 }
 mediump vec3 fog=mix(vec3(.32,.39,.515)*night,vec3(.27,.205,.172),tunnel);
 fog=mix(mix(fog,vec3(.68,.788,.896),day),vec3(.45,.535,.608),mist);
 mediump float haze=exp(-dist*(.0021+.0127*mist+.002*storm));
 gl_FragColor=vec4(mix(fog,c,haze),alpha);
}`
