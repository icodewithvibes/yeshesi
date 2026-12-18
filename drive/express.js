import {bend} from './shaders.js'

// The highway has a fixed orientation. Put elevation, atmospheric attenuation,
// street temperature, lamp pools and atlas addresses on its existing vertices.
// Leave sharply changing details (beams, paint, light streaks) per pixel.
export const streetVertex=`
attribute vec4 shade;
uniform float travel,inStudio,reflection,night,sun,mist,storm;
varying vec3 wp;
varying vec2 tc;
varying mediump vec4 coating,env;
varying mediump vec3 N;
void main(){
 if(reflection>.5&&shade.w==1.){gl_Position=vec4(0.,0.,2.,1.);return;}
 vec3 p=position+modelMatrix[3].xyz;
 ${bend}
 if(reflection>.5)p.y=-p.y;
 wp=p;N=normal;coating=shade;tc=uv;
 float z=travel-p.z;
 float haze=length(p-cameraPosition)*(.0021+.0127*mist+.002*storm);
 float inside=1.-smoothstep(279.,297.,abs(mod(z,1728.)-864.));
 float orange=1.-smoothstep(265.,298.,abs(mod(z-1440.+1728.,3456.)-1728.));
 float warm=1.-smoothstep(269.,307.,abs(mod(z-288.+1728.,3456.)-1728.));
 env=vec4(inside,.5+.5*cos(z*.261799388),max(inside,max(orange,warm)),1.-exp(-haze));
 int k=int(shade.w+.5);
 if(k>=66&&k<=83){
  float id=shade.w-66.;
  tc=(vec2(mod(id,3.),5.-floor(id/3.))+.012+tc*.976)/vec2(3.,6.);
 }
 gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.));
}`
const common=`
uniform float sun,mist,storm,night,travel,wet;
uniform sampler2D sky;
varying vec3 wp;
varying vec2 tc;
varying mediump vec3 N;
varying mediump vec4 coating,env;
mediump float sq(mediump float a){return a*a;}
mediump float sat(mediump float a){return clamp(a,0.,1.);}
mediump vec3 atmosphere(mediump float day){
 mediump vec3 air=mix(vec3(.32,.39,.515)*night,vec3(.27,.205,.172),env.x);
 air=mix(air,vec3(.68,.788,.896),day);
 return mix(air,vec3(.45,.535,.608),mist);
}
mediump vec3 lamps(){return mix(vec3(.826,.913,1.),vec3(1.,.772,.544),env.z);}
`
export const foliage=common+`
uniform sampler2D forest;
void main(){
 int k=int(coating.w+.5);
 mediump float day=sun*(1.-env.x);
 mediump vec3 c;
 mediump float a=1.;
 if(k==7){
  mediump vec2 p=tc-.5;
  mediump float r2=dot(p,p)*4.;
  mediump float inner=max(0.,1.-sqrt(r2));
  mediump float flare=.32/(1.+625.*p.y*p.y);
  a=(.667-.554*day)*(inner*(.62*inner*inner+flare)+.407/(1.+81.*r2))*(1.+.25*mist+.18*storm);
  if(abs(wp.x)>9.)a*=.8;
  c=abs(wp.x)<9.?mix(coating.rgb,lamps()*vec3(1.,.85,.771),.51):coating.rgb;
 }else if(k==84){
  vec3 ray=normalize(wp-cameraPosition);
  mediump float angle=abs(dot(ray,N));
  mediump vec2 uv=vec2(.5+reflect(ray,N).x*.455,.336+ray.y*.42);
  c=texture2D(sky,uv).rgb*(.79-.26*angle)+coating.rgb*(.5+.42*env.y);
  a=.34-.181*angle+.137*step(.94,abs(tc.y*2.-1.));
 }else{
  mediump vec4 leaf=texture2D(forest,vec2(k==44?tc.x*.324+.002:k==45?tc.x*.405+.328:tc.x*.179+.76,tc.y));
  if(leaf.a<.45)discard;
  mediump float rim=smoothstep(.51,.94,tc.y);
  c=leaf.rgb*vec3(.359,.483,.644)*(.61+.38*tc.y)*night;
  c+=vec3(.029,.044,.066)*rim+.094*env.y*leaf.rgb*(1.-rim);
  c*=vec3(1.+.62*day,1.+.94*day,1.+.45*day);
 }
 gl_FragColor=vec4(mix(c,atmosphere(day),env.w),a);
}`
export const express=common+`
uniform sampler2D forest,city,wall,road,puddles,grainRoad,panels,tiles,signs,tree;
uniform float px,aim,beam;
uniform vec3 projector,lightTone;
uniform vec2 buf;
void main(){
 int k=int(coating.w+.5);
 mediump float inside=env.x;
 mediump float day=sun*(1.-inside);
 mediump float haze=env.w;
 mediump vec3 c=coating.rgb;
 mediump vec3 street=lamps();
 if(k>=66&&k<=83){
  mediump vec3 facade=texture2D(city,tc).rgb;
  mediump float hue=facade.r-facade.b;
  mediump float warm=smoothstep(.035,.315,hue);
  mediump float hot=smoothstep(.255,.754,max(facade.r,max(facade.g,facade.b*.83)));
  mediump float emission=hot*(.71+.29*warm)*(.534+.466*smoothstep(-.056,.043,hue))*(1.-.72*day);
  mediump float gain=.332+.373*night+.32*sat(dot(N,vec3(-.56,.64,.53)))+.402*day;
  gain*=.73+.27*smoothstep(-.4,11.,wp.y);
  c=facade*coating.rgb*mix(gain,1.51+.55*warm,emission);
  c+=mix(vec3(.786,.89,1.),vec3(1.,.773,.487),warm)*emission*(.33+.28*warm+.31*haze);
  c+=street*coating.rgb*(.045+.086*env.y)*(1.-smoothstep(1.,11.,wp.y))*(1.-day);
  c+=vec3(.023,.039,.087)*smoothstep(.021,.12,-hue)*(1.-hot)*night;
  haze*=1.-smoothstep(.36,.96,max(c.r,max(c.g,c.b)))*.621;
 }else if(k>=34&&k<=37){
  c=texture2D(tree,vec2((tc.x+float(k-34))*.25,tc.y)).rgb*1.36;
 }else if(k>=50&&k<56){
  c=texture2D(signs,vec2(tc.x,(tc.y+55.-float(k))/6.)).rgb*.94;
 }else if(k==5){
  c=texture2D(signs,tc).rgb*.79;
 }else if(k<4||k==41||k==42||k==43){
  float z=travel-wp.z;
  mediump float lit=.5+.5*cos(z*.2617994);
  mediump vec3 tint=mix(vec3(.8,.91,1.06),vec3(1.13,.88,.68),inside);
  tint=mix(tint,vec3(1.04,1.012,.971),day);
  mediump float lux=(.388+.222*lit)*night+.28*inside+day*(.536-.167*lit);
  mediump float ahead=max(0.,-wp.z-1.86);
  mediump float side=wp.x-px-aim*(ahead+1.86);
  mediump float head=0.;
  if(ahead>0.&&ahead<103.){
   mediump float span=1./(.52+ahead*(.127-.029*beam));
   mediump float lens=.58/(1.+sq((side+.625+.017*ahead)*span))+.68/(1.+sq((side-.625-.044*ahead)*span));
   mediump float reach=(1.-smoothstep(17.+beam*19.,59.+beam*43.,ahead))/(1.+sq(ahead/(26.+beam*27.)));
   mediump float edge=projector.x+ahead*(.18*projector.y-.011+.008*smoothstep(-.5,1.7,side)+beam*.024)-projector.z*side;
   mediump float cutoff=1.-smoothstep(edge-.04,edge+.072+.003*ahead,wp.y);
   head=(lens+.29/(1.+sq(side/(.96+.34*ahead))))*reach*cutoff*smoothstep(.07,2.15,ahead)*(1.-day*.91);
  }
  if(k==1){
   vec2 uv=vec2(tc.x,z);
   // Two different asphalt scales feed colour, channel wetness and ripple
   // displacement. A single normal and two mirror taps complete the road.
   mediump float noise=texture2D(road,uv*vec2(.36,.19)).r;
   mediump float poolGrain=texture2D(road,uv*vec2(.17,.041)).r;
   mediump vec2 delta=texture2D(grainRoad,uv*vec2(.24,.143)).rg-.5;
   mediump float x=abs(tc.x),lane=abs(mod(x+1.99,3.98)-1.99);
   mediump float tracks=1.-smoothstep(.15,.62,abs(lane-1.01));
   mediump float base=(.089+.44*noise+.17*poolGrain-.032*tracks)*(1.-.294*wet);
   mediump float aa=clamp(fwidth(lane),.009,.16);
   mediump float stripe=(1.-smoothstep(.074-aa,.074+aa,lane))*max(step(7.3,x),step(mod(z,12.),4.));
   c=tint*(base+delta.x*.17+delta.y*.093)*(lux+.21*head);
   c*=.78+.22*smoothstep(.006,.034+aa,abs(lane-.19));
   c=mix(c,tc.x< -7.3?vec3(.92,.59,.14):vec3(.88,.9,.97),stripe*(.47+noise*.46+head*.34));
   mediump float pool=mix(lit*lit,.5+.5*cos((z-4.)*.7854),inside);
   mediump float spec=sq(lit*lit)/(1.+sq((x-6.1+noise*.85)*.84));
   mediump float rays=(.46+wet)*spec*(.071+.468*poolGrain)*(.49+noise)*smoothstep(0.,7.,abs(wp.z));
   rays+=pool*(.073+wet*.076)*(.64+poolGrain)/(1.+sq((x-5.4)*.32));
   rays+=wet*(.116+.49*pool)*(.23+.92*noise)/(1.+sq((x-6.47+delta.x*.88+.41*(noise-.32))*3.2));
   rays+=inside*wet*(.16+.46*pool)*(.61+noise)/(1.+sq(2.43*(x-6.073+delta.x*.82)));
   c+=street*rays*(1.-day*.785);
   mediump float glint=wet*(1.-inside)/(1.+sq((abs(side+.14*delta.x)-.64)/(.15+ahead*.031)));
   c+=lightTone*head*((.148+.122*beam)*(.49+noise+stripe*.55)+glint*(.096+.37*noise));
   if(wet>0.&&inside<.99){
    vec2 st=gl_FragCoord.xy/buf;
    mediump float grain=(noise-.36)*.026+delta.y*.017;
    mediump vec2 flow=vec2(grain*.51,grain*2.5)+delta*vec2(.007,.026);
    mediump vec3 mirror=texture2D(puddles,st+flow).rgb;
    mediump float mask=smoothstep(.21,.46,poolGrain);
    mediump float fresnel=sq(1.-sat(abs(normalize(wp-cameraPosition).y)));
    mediump float water=wet*(1.-inside)*(1.-smoothstep(64.,149.,-wp.z))*(.793+.242*tracks);
    if(day>.01){
     mediump float lum=dot(mirror,vec3(.2126,.7152,.0722));
     c=mix(c,(.722*mirror+.278*lum)*.91,water*(.17+.45*fresnel)*(.48+.55*mask)*(1.-.41*stripe));
     c+=water*max(mirror-.85,vec3(0.))*.33;
    }else{
     mediump vec3 tails=texture2D(puddles,st+vec2(grain*.61,grain*5.+.042)).rgb;
     c=c*(1.-water*.48)+mirror*water*(.363+.303*mask)*(.432+.713*fresnel);
     c+=water*(.72*max(mirror-.393,0.)+.97*max(tails-.481,0.)+.103*tails);
    }
    float ratio=8.19/max(cameraPosition.y,.43);
    float spread=mod(z+(cameraPosition.z-wp.z)*ratio+12.,24.)-12.;
    mediump float dx=abs(tc.x+(tc.x-cameraPosition.x)*ratio)-6.55+(noise-.386)*2.31+delta.x*2.14;
    mediump float gleam=1./(1.+sq(dx*.876)+sq(spread*.171));
    c+=street*water*gleam*(.452+noise+delta.y*.814)*(.52+mask)*(.726-.58*day)*smoothstep(.3,5.2,abs(wp.z));
    c*=vec3(.971,.966,.952);
   }
   c*=1.-.45*smoothstep(7.83,8.52,x);
  }else if(k>=41){
   vec2 uv=vec2(z,abs(wp.y));
   mediump vec3 concrete=texture2D(panels,uv*vec2(.17,.33)).rgb;
   mediump float grit=texture2D(wall,uv*vec2(.38,.69)).g;
   mediump float seam=3.-abs(mod(z,6.)-3.);
   if(k==42){
    mediump float roll=sat(.31+.74*N.y);
    c=(c*(.47+.36*roll)+.09*grit)*(.31+.53*lit+.237*head+.366*day)*tint;
    c+=vec3(.87,.91,1.)*(.066+.093*roll+.024*concrete.g)*lit;
   }else{
    c*=(.26+.52*concrete.r+.59*grit)*(.59+.34*lit+.43*head)*tint*(.42+.58*smoothstep(.01,.91,abs(wp.y)));
    if(k==41)c*=.63+.37*smoothstep(.02,.076,abs(uv.y-.487));
    c+=wet*lit*(.027+.074*concrete.g)*tint;
   }
   c*=.76+.24*smoothstep(.024,.098,seam);
  }else{
   vec2 uv=abs(N.x)>.5?vec2(z,wp.y):abs(N.y)>.5?vec2(wp.x,z):wp.xy;
   mediump float grain=k==3?texture2D(tiles,uv*.19).r:texture2D(wall,uv*.24).r;
   if(k==0)c*=tint*(lux+.12*N.y+.2*head)*(.76+.44*grain);
   else{
    if(k==3)grain=(grain+.14*sq(lit*lit))*(.65+.45*lit);
    else grain*=.65+.35*smoothstep(.002,.009+fwidth(uv.x)*.3,abs(fract(uv.x/3.1)-.5));
    c*=grain*tint*(lux+.27*head)*(.76+.24*max(0.,N.y));
   }
  }
  if(day>.01){
   mediump float shadow=1.-smoothstep(6.,7.5,abs(mod(z+wp.x*.46+wp.y*.32-84.,288.)-144.));
   if(z>1152.&&z<1728.)shadow=0.;
   if(z>2880.||z<576.)shadow=max(shadow,smoothstep(.39,.53,texture2D(road,vec2(z*.065,wp.x*.12+z*.02)).r)*smoothstep(3.,8.,abs(wp.x))*.71);
   c*=1.-.39*day*shadow;
  }
 }
 gl_FragColor=vec4(mix(c,atmosphere(day),haze),1.);
}`
