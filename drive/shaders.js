import {beamPattern,wetVertex,wetProject,wetSurface} from './headlights.js'
export const bend=`
 float d=-p.z;
 // Two horizontal bends and a crest, expressed in the tangent frame of the car.
 float a=travel*.0072722052,b=travel*.01272636;
 float f=d*.0072722052,g=d*.01272636;
 if(inStudio<.5)p.x+=26.*(sin(a+f)-sin(a)-f*cos(a))+6.*(cos(b+g)-cos(b)+g*sin(b));
 if(inStudio<.5)p.y+=2.65*(sin(b+g)-sin(b)-g*cos(b));
`
export const vert=`
#ifdef STREET
${wetVertex}
#endif
attribute vec4 shade;
uniform vec4 endDents,doorDents;
uniform vec2 hubHeight;
uniform float pickupBody,damaged,puff,backfire,modelId,airfoil;
uniform vec4 tail;
varying float bruise;
uniform float travel,reflection,inStudio,wheelPhase,wheelTurn;
varying vec3 local,bodyNormal;
varying vec3 wp, n, albedo;
varying vec2 tc;
varying float type;
#ifdef FLEET_SIZE
 attribute float vehicleId;
 uniform mat4 fleet[FLEET_SIZE];
 varying vec4 trafficPaint,trafficFit;
 varying float trafficBrake;
 #define modelId trafficPaint.w
#endif
void main(){
 #ifdef STREET
 if(reflection>.5&&shade.w==1.){gl_Position=vec4(0.,0.,2.,1.);return;}
 #endif
 vec3 at=position,nn=normal;
#ifdef FLEET_SIZE
 mat4 data=fleet[int(vehicleId)];
 mat2 yaw=mat2(data[0].z,data[0].w,-data[0].w,data[0].z);
 at.xz=yaw*at.xz+data[0].xy;
 nn.xz=yaw*nn.xz;
 trafficPaint=data[1];trafficFit=data[2];trafficBrake=data[3].x;
 bruise=0.;
#elif defined(VEHICLE)
 if(shade.w==91.||shade.w==92.){
  if(airfoil<0.){gl_Position=vec4(0.,0.,2.,1.);return;}
  at.y+=uv.x*airfoil*(.094+.355*uv.y);
  if(shade.w==91.)nn.z-=airfoil*nn.y*.35;
 }
 if(shade.w==62.){
  at.y*=puff;
  at.z=2.1+(at.z-2.1)*puff;
 }else if(shade.w==64.){
  float j=abs(position.x)-1.;
  float x=sign(position.x)*(tail.x+j*.147);
  float r=(uv.x-.5)*(.157+.046*(1.-tail.z))*(1.-.91*uv.y);
  at=vec3(x+r*cos(position.y),tail.w+r*sin(position.y)+backfire*.113*uv.y*uv.y,tail.y+uv.y*backfire);
  if(j>tail.z)at=vec3(0.);
  nn=vec3(0.,0.,1.);
 }
 if(uv.x>3. && (shade.w==13.||shade.w==25.||shade.w==26.||shade.w==28.||shade.w>=58.)){
  vec3 hub=vec3(uv.y,uv.x>5.?hubHeight.y:hubHeight.x,uv.x-5.);
  at-=hub;
  if(shade.w!=26.&&shade.w!=61.){
   float c=cos(wheelPhase),s=sin(wheelPhase);
   mat2 spin=mat2(c,-s,s,c);
   at.yz=spin*at.yz;nn.yz=spin*nn.yz;
  }
  if(hub.z<0.){
   float c=cos(wheelTurn),s=sin(wheelTurn);
   mat2 turn=mat2(c,s,-s,c);
   at.xz=turn*at.xz;nn.xz=turn*nn.xz;
  }
  at+=hub;
 }
 // Deform in chassis space so panels, trim and lamp housings fold together.
 // Wheel and suspension vertices are tagged with axle coordinates in the UVs.
 bruise=0.;
 if(damaged>.5&&uv.x<=3.&&(shade.w<58.||shade.w==85.||shade.w==90.||shade.w==91.||shade.w==92.||shade.w==93.||shade.w==63.)){
  float across=smoothstep(-.55,.55,at.x);
  vec2 caps=at.z<0.?endDents.xy:endDents.zw;
  vec2 flank=at.x<0.?doorDents.xy:doorDents.zw;
  float top=1.-smoothstep(.85,1.32,at.y);
  float end=mix(caps.x,caps.y,across)*smoothstep(1.12,2.26,abs(at.z))*top;
  float side=mix(flank.x,flank.y,smoothstep(-.64,.64,at.z))*smoothstep(.48,.89,abs(at.x))
     *(1.-smoothstep(.83,1.99,abs(at.z)))*top;
  bruise=min(1.,end+side);
  float crease=sin(at.x*18.+at.z*11.+at.y*13.)*.5+sin(at.y*30.-at.z*7.)*.5;
  float fold=sin(abs(at.z)*16.+at.x*8.)*.5+.5;
  at.z-=sign(at.z)*end*(.288+.043*crease);
  at.x-=sign(at.x)*side*(.15+.033*crease);
  at.y+=end*(.024+.105*fold+.02*crease)+side*.019*crease;
  nn=normalize(nn+bruise*vec3(.32*fold,.62*crease,-.28*crease));
 }
#else
 bruise=0.;
#endif
 vec3 p=(modelMatrix*vec4(at,1.)).xyz;
 ${bend}
 local=position;bodyNormal=normal;
 if(reflection>.5)p.y=-p.y;
 #ifdef STREET
 ${wetProject}
 #endif
 wp=p;tc=uv;n=mat3(modelMatrix)*nn;type=shade.w==91.?63.:shade.w==92.?25.:shade.w;albedo=shade.rgb;
 vec4 eye=viewMatrix*vec4(p,1.);
#ifdef VEHICLE
 if(modelId>5.5&&modelId!=15.&&(shade.w==19.||shade.w==20.)){
  // Anchor the halo at the deformed optic. A lens flare lives in the image
  // plane, so it should stay centred on a low sloping hood at every angle.
  eye.xy+=(uv-.5)*(shade.w==19.?vec2(.96,.434):vec2(1.051,.443));
  eye.z+=.029;
 }
#endif
 gl_Position=projectionMatrix*eye;
}`
export const frag=`
varying float bruise;
uniform sampler2D tyre,forest,chip,panels,grainWall,grainRoad;
uniform vec2 hubHeight;
uniform float modelId,showLamps,seatCamera,customHide;
uniform vec4 sideArt,sideTone,hoodArt,hoodTone,printFit,printSheet,inspection;
uniform vec3 bounds;
uniform vec2 printAngle,roadParts;
uniform vec4 seatPoint;
uniform vec3 seatTone,contactFit,studioFit;
uniform vec4 passing[2];
uniform float pickupBody,mist,storm;
uniform sampler2D road,wall,tiles,city,sky,signs,plate,tree;
uniform float tipFinish,backfire;
uniform vec4 tail;
uniform vec3 projector,flameTone;
uniform float rival;
uniform vec3 flipTone;
uniform vec3 paint,rimColor,accent,caliper,logoTone,tipTone,smokeTone,lightTone;
uniform float polish,fiber,logoScale,logoInk,smokeLevel,wrapScale;
uniform vec2 buf,badgeFit;
uniform float insignia,spray,special,sun;
uniform sampler2D puddles;
uniform samplerCube probe;
uniform float inStudio,reflection,probeReady,finish,design,glassTint,rainTime;
varying vec3 local,bodyNormal;
uniform float travel,px,beam,stopLight,turn,wet,night,hero;
varying vec3 wp,n,albedo;
varying vec2 tc;
varying float type;
#ifdef FLEET_SIZE
 varying vec4 trafficPaint,trafficFit;
 varying float trafficBrake;
 #define paint trafficPaint.rgb
 #define modelId trafficPaint.w
 #define pickupBody (1.-step(.5,abs(modelId-15.)))
 #define contactFit trafficFit.xyz
 #define turn trafficFit.w
 #define stopLight trafficBrake
 #define hero 0.
 #define rival 0.
#endif
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
${beamPattern}
#ifdef STREET
${wetSurface}
#endif
// Two very local lights, chosen on the CPU. A wide diffuse bounce follows
// the sheet metal, a narrower lobe travels in the clear coat.
vec3 reflectedCar(vec4 lamp,vec3 nrm,vec3 ray){
 vec3 v=lamp.xyz-wp;
 float r2=dot(v,v);
 vec3 to=v*inversesqrt(.0001+r2);
 float strength=abs(lamp.w)*sat(.29+dot(to,nrm))/(1.+.135*r2);
 float spot=1./(1.+49.*(1.-min(1.,dot(to,ray))));
 vec3 rgb=lamp.w<0.?vec3(.744,.857,1.):vec3(1.,.086,.037);
 return rgb*strength*(.154+.819*spot);
}
// Vinyl is projected in body coordinates. Damage displaces the decorated
// panels together. Premultiplied artwork preserves wisps at mip boundaries.
// Body coordinates are baked into the painted vertices. Decode the
// hidden-in-cockpit flag without allocating another texture or varying.
vec2 wrapUV(){
 return vec2(4.*tc.x,2.*(tc.y< -3.?tc.y+6.:tc.y));
}
vec4 printInk(sampler2D paper, vec2 p, vec4 art, vec4 tone, float angle, bool reverse, float aspect){
 vec2 v=p-art.xy;
 float c=cos(angle),s=sin(angle);
 v=mat2(c,-s,s,c)*v;
 if(mod(abs(tone.a)-1.,2.)>.5||(reverse&&abs(tone.a)==3.))v.x=-v.x;
 vec2 st=vec2(.5)+v*vec2(1.,abs(aspect))/art.z;
 vec4 ink=texture2D(paper,st);
 float bounds=aspect>0.?1.:step(max(abs(st.x-.5),abs(st.y-.5)),.499);
 ink.rgb/=max(ink.a,.00392);
 if(tone.a>4.5)ink.rgb=tone.rgb;
 else if(tone.a>0.){
  float light=dot(ink.rgb,vec3(.26,.62,.12));
  ink.rgb=clamp(tone.rgb*(.248+1.35*light)+.24*pow(light,4.),0.,1.);
 }
 ink.a*=art.w*bounds;
 return ink;
}
// The badge atlas is packed next to the plate to stay within 16 WebGL samplers.
vec4 badgeSample(vec2 uv,bool word){
 vec2 loc=word?vec2(.5+uv.x*.5,.75+uv.y*.25):vec2(.5*uv.x,uv.y);
 vec4 ink=texture2D(plate,loc);
 if(logoInk>.5&&insignia<2.5)ink.rgb=logoTone*(.79+.21*ink.g);
 else if(!word&&ink.r>ink.b+.27&&insignia>1.5)ink.rgb=accent;
 else if(insignia>2.5)ink.rgb=vec3(.026,.034,.041)+ink.rgb*.145;
 else ink.rgb*=.84+.24*pow(.5+.5*sin(22.*uv.y+cameraPosition.x),3.);
 return ink;
}
void main(){
 int k=int(type+.5);
#if !defined(VEHICLE) && !defined(STREET)
 if(k>=100){
  k-=100;
  // Cut away only the foreground shell, keeping the far room and the
  // complete light rig in the paint probe and mirrored floor.
  if(reflection<.5){
   vec2 cam=cameraPosition.xz-vec2(px,0.);
   vec2 panel=wp.xz-vec2(px,0.);
   bvec2 edgeOfRoom=greaterThan(abs(panel),vec2(10.05));
   if((edgeOfRoom.x&&abs(cam.x)>10.12&&cam.x*panel.x>0.)||
      (edgeOfRoom.y&&abs(cam.y)>10.12&&cam.y*panel.y>0.))discard;
   if(cameraPosition.y>3.17&&wp.y>3.04&&dot(panel,cam)>length(cam)*1.87)discard;
   if(cameraPosition.y>4.08&&wp.y>4.07)discard;
  }
 }
#endif
#ifndef STREET
 if(reflection>.5&&(k==1||k==40)) discard;
#endif
 vec3 eye=wp-cameraPosition;
 float dist=length(eye);
 vec3 dir=eye/max(.01,dist);
 vec3 N=normalize(n);
 if(dot(dir,N)>0.)N=-N;
 float z=travel-wp.z;
 float section=abs(mod(z,1728.)-864.);
 float inside=1.-smoothstep(279.,297.,section);
 if(inStudio>.5)inside=0.;
 float phase=fract(z/24.);
 float lit=.5+.5*cos(phase*6.28318);
 vec3 tint=mix(vec3(.8,.91,1.06),vec3(1.13,.88,.68),inside);
 vec3 col=albedo;
#ifdef VEHICLE
 if(seatCamera>.5&&hero>.5&&tc.y< -3.)discard;
 if(inspection.w>0.&&hero>.5&&inStudio>.5){
  vec3 offset=local-inspection.xyz;
  if(bounds.x<0.){
   // A wheel opening follows the tire, with extra space only above the
   // upright when a spring and damper are being changed.
   offset.y-=clamp(offset.y,0.,max(0.,bounds.y-bounds.z));
   if(abs(offset.x)<-bounds.x&&length(offset.yz)<bounds.z*inspection.w)discard;
  }else{
   vec3 edge=abs(offset)/bounds-vec3(inspection.w-.205);
   if(length(max(edge,0.))<.205)discard;
  }
 }
#endif
 float alpha=1.;
 float direct=sun*(1.-inside);
 vec2 toPoint=wp.xz-vec2(px,0.);
 float ahead=dot(toPoint,vec2(axis.y,-axis.x))-axis.w;
 float sideDist=dot(toPoint,axis.xy);
 float head=headlight(sideDist,ahead,wp.y,direct)*(1.-inStudio);
 float pool=mix(lit*lit,.5+.5*cos((z-4.)*.785398),inside);
 float express=1.-smoothstep(269.,307.,abs(mod(z-288.+1728.,3456.)-1728.));
 vec3 street=mix(vec3(.826,.913,1.),vec3(1.,.772,.544),max(express,max(inside,1.-smoothstep(265.,298.,abs(mod(z-1440.+1728.,3456.)-1728.)))));
 tint=mix(tint,vec3(1.04,1.012,.971),direct);
 float lux=(.388+.222*lit)*night+.28*inside+direct*(.536-.167*lit);
 // Compile the road and cars separately. The cost of paint and glass
 // should never fall on a fragment of asphalt or a shop window.
#ifndef VEHICLE
#ifndef STREET
 if(k==40){
  vec2 pos=local.xz;
  float r=length(pos);
  vec3 grain=texture2D(wall,pos*.177).rgb;
  float grout=1.-smoothstep(.002,.009,min(abs(fract(pos.x*.43)-.5),abs(fract(pos.y*.43)-.5)));
  float grain2=texture2D(road,pos*.095).g;
  col=vec3(.95,.97,1.01)*(.029+.16*grain.r+.13*grain2);
  col*=.77+.61*(1.-smoothstep(1.,7.2,r))-.37*grout;
  vec2 st=gl_FragCoord.xy/buf;
  if(wet>.001){
   vec2 jitter=(grain.xy-.47)*.009;
   vec3 mirror=texture2D(puddles,st+jitter).rgb;
   col=col*.74+mirror*.39;
  }


  col*=.44+.56*smoothstep(.21,1.28,length(pos*vec2(.91,.43)));
  if(showLamps>.5){
   float reach=abs(pos.y)-studioFit.z;
   bool nose=pos.y<0.;
   float width=nose?.236+.231*reach:.213+.121*reach;
   float line=abs(pos.x)-(nose?studioFit.x:studioFit.y);
   float pool=smoothstep(-.18,.41,reach)*(1.-smoothstep(.18,nose?5.2:2.32,reach));
   vec3 spill=nose?lightTone*vec3(.21,.223,.248):vec3(.191,.019,.009);
   col+=spill*pool*(.61+.93*grain2)/(1.+sq(line/max(.19,width)));
  }
 }else
#endif
 if(k==1){
  // Worn asphalt, longitudinal aggregate, retroreflective stripes and pools of light.
  vec2 uv=vec2(tc.x,z);
  float noise=texture2D(road,uv*vec2(.36,.19)).r;
  float aggregate=texture2D(road,uv*vec2(.093,.041)).r;
  float x=abs(tc.x), lane=abs(mod(x+1.99,3.98)-1.99);
  float tracks=1.-smoothstep(.15,.62,abs(lane-1.01));
  float grains=texture2D(road,uv*vec2(.86,.58)).g;
  vec2 rNormal=texture2D(grainRoad,uv*vec2(.24,.143)).rg-.5;
  float base=.09+.338*noise+.158*aggregate+.114*grains-.032*tracks;
  base*=1.-.294*wet;
  base*=.94+.04*sat(10.*abs(lane-.82));
  float joint=abs(mod(z+.016*noise,19.27)-.057);
  base*=.75+.25*smoothstep(.007,.048+fwidth(z),joint);
  col=tint*(base+rNormal.x*.17+rNormal.y*.093)*(lux+.21*head);
  float aa=clamp(fwidth(lane),.009,.16);
  float stripe=(1.-smoothstep(.074-aa,.074+aa,lane))*1.;
  stripe*=max(step(7.3,x),step(mod(z,12.),4.));
  float seam=1.-smoothstep(.006,.034+aa,abs(lane-.19));
  col*=1.-.22*seam;
  col=mix(col,tc.x< -7.3?vec3(.92,.59,.14):vec3(.88,.9,.97),stripe*(.47+noise*.46+head*.34));
  float spec=pow(max(0.,lit),4.)/(1.+sq((x-6.1+noise*.85)*.84));
  col+=street*(.46+wet)*spec*(.071+.468*aggregate)*(.49+noise)*smoothstep(0.,7.,abs(wp.z))*(1.-direct*.78);
  float throwLight=pool/(1.+sq((x-5.4)*.32));
  col+=street*throwLight*(.073+wet*.076)*(.64+aggregate)*(1.-direct*.88);
  col+=lightTone*head*litAsphalt(sideDist,max(0.,ahead),wet*(1.-inside),stripe,grains,rNormal.x)*(.87+night*.13);
  float streak=1./(1.+sq((x-6.47+rNormal.x*.88+.41*(noise-.32))*3.2));
  col+=street*streak*wet*(.116+.49*pool)*(.23+.92*noise)*(1.-direct*.76);
  if(inside>.001){
   // Semi-gloss tunnel paving scatters the ceiling tubes into two
   // continuous ribbons. No need for the full wet-world render in here.
   float tube=1./(1.+sq(2.43*(x-6.073+rNormal.x*.82)));
   col+=street*inside*wet*tube*(.16+.46*pool)*(.61+grains);
   col+=vec3(.088,.061,.036)*inside*head;
  }
  if(wet>.0&&reflection<.5&&inside<.99){
   #ifdef STREET
    vec2 st=reflectionUV();
    float available=coverage(st);
   #else
    vec2 st=gl_FragCoord.xy/buf;
    float available=1.;
   #endif
   float ripple=texture2D(road,vec2(tc.x*.414,z*.41+rainTime*.075)).r-.37;
   float grain=(noise-.36)*.018+ripple*.024;
   // Water fills the long tyre channels first. The lamp streaks broaden
   // along the direction of travel, with a sharper core near the source.
   vec3 refl=texture2D(puddles,st+(vec2(grain*.51,grain*2.5)+rNormal*vec2(.007,.026))).rgb;
   float puddleMask=smoothstep(.21,.46,texture2D(road,vec2(tc.x*.17,z*.041)).r);
   float fresnel=pow(1.-sat(abs(dir.y)),2.);
   float water=wet*(1.-inside)*(1.-smoothstep(64.,149.,dist));
   float channel=mix(.793,1.035,tracks);
   water*=channel;
   // Suppress clamped edge pixels when turning past the last capture.
   float mirrorFilm=water*available;
   if(sun>0.){
    // Sky and sunlit facades are broad daylight sources. Feeding them
    // through the nighttime lamp threshold causes a glowing blue road.
    // Preserve lane paint and let the dark aggregate show between pools.
    float mirrorWeight=mirrorFilm*(.17+.45*fresnel)*(.48+.55*puddleMask)*(1.-.41*stripe);
    float luminance=dot(refl,vec3(.2126,.7152,.0722));
    vec3 ambient=mix(refl,vec3(luminance),.278)*vec3(.916,.909,.893);
    col=mix(col,ambient,mirrorWeight);
    col+=mirrorFilm*max(refl-.85,vec3(0.))*.33;
   }else{
    vec3 waterKey=vec3(.925,.937,.969);
    col=col*(1.-mirrorFilm*.48)+refl*mirrorFilm*waterKey*(.381+.322*puddleMask)*(.432+.713*fresnel);
    vec3 tails=texture2D(puddles,st+vec2(grain*.67,grain*4.2-.029)).rgb;
    vec3 stretch=texture2D(puddles,st+vec2(.42*grain,grain*6.8+.058)).rgb;
    col+=.702*mirrorFilm*max(refl-.393,0.)+.435*mirrorFilm*max(tails-.486,0.);
    col+=mirrorFilm*(.104*stretch+.49*max(stretch-.49,0.))*(.37+puddleMask);
   }
   // Screen-space mirror supplies broad light. A long streak is evaluated
   // analytically at the reflected lamp for a bright core even on low.
   float eyeY=max(cameraPosition.y,.43);
   float ratio=8.19/eyeY;
   float projectedX=tc.x+(tc.x-cameraPosition.x)*ratio;
   float projectedZ=z+(cameraPosition.z-wp.z)*ratio;
   float smear=mod(projectedZ+12.,24.)-12.;
   float lampline=abs(projectedX)-6.55+(noise-.386)*2.31+rNormal.x*2.14;
   float gleam=1./(1.+sq(lampline*.876)+sq(smear*.171));
   float glossy=(.452+noise+rNormal.y*.814)*(.52+puddleMask);
   col+=street*water*gleam*glossy*(.726-.58*direct)*smoothstep(.3,5.2,abs(wp.z));
   col*=vec3(.971,.966,.952);
  }
  col*=1.-.45*smoothstep(7.83,8.52,x);
 #ifndef STREET
 }else if(k>=44&&k<=46){
  vec4 leaf=texture2D(forest,vec2(k==44?tc.x*.324+.002:k==45?tc.x*.405+.328:tc.x*.179+.76,tc.y));
  if(leaf.a<.45)discard;
  float rim=smoothstep(.51,.94,tc.y);
  col=leaf.rgb*vec3(.359,.483,.644)*(.61+.38*tc.y)*night;
  col+=vec3(.029,.044,.066)*rim+.094*lit*leaf.rgb*(1.-rim);
 #endif
 }else if(k==41||k==42||k==43){
  vec2 uv=vec2(z,abs(wp.y));
  vec3 norm=texture2D(grainWall,uv*vec2(.38,.69)).rgb*2.-1.;
  float rough=texture2D(chip,uv*vec2(.27,.71)).g;
  float panel=texture2D(panels,uv*vec2(.17,.33)).r;
  float dirt=texture2D(road,uv*vec2(.58,.09)).r;
  if(k==42){
   float roll=sat(.31+.74*N.y);
   float spark=1./(1.+sq(9.*(reflect(dir,N).y-.34+.07*norm.y)));
   float seam=abs(mod(z,6.)-3.);
   col=(col*(.47+.36*roll)+vec3(.082*rough+.126*norm.y))*(.31+.53*lit+.237*head+.366*direct)*tint;
   col+=vec3(.87,.91,1.)*(.038+.17*spark+.093*roll)*lit;
   col*=.72+.28*smoothstep(.008,.048+fwidth(z),3.-seam);
  }else{
   float occlusion=.42+.58*smoothstep(.01,.91,abs(wp.y));
   float seam=abs(mod(z,6.)-3.);
   float mark=1.-smoothstep(.022,.064+fwidth(uv.x),abs(sin(z*.72)*.037+uv.y-.487));
   float grain=.41*panel+.66*rough+.39*dirt+.17*norm.x-.135*norm.y;
   col*=grain*(.59+.34*lit+.43*head)*tint*occlusion;
   if(k==41){
    col*=.77+.23*smoothstep(.04,.13,3.-seam);
    col*=1.-mark*.37;
    float stud=length(vec2(abs(mod(z,2.)-1.),abs(uv.y-.744)));
    col*=.48+.52*smoothstep(.011,.029+fwidth(uv.x),stud);
   }
   col+=wet*lit*sat(.53+.38*norm.x)*.12*tint;
  }
 }else if(k==2||k==3){
  vec2 uv=abs(N.x)>.5?vec2(z,wp.y):abs(N.y)>.5?vec2(wp.x,z):wp.xy;
  float grain=k==2?texture2D(wall,uv*.22).r:texture2D(tiles,uv*.19).r;
  float form=abs(fract((uv.x+.001)/3.1)-.5);
  if(k==2){
   grain*=.65+.35*smoothstep(.002,.007+fwidth(form),form);
   float bolt=length(vec2(min(abs(form-.07),abs(form-.43)),abs(fract(uv.y*1.6)-.5)*.21));
   grain*=.51+.49*smoothstep(.003,.008+fwidth(form),bolt);
   grain*=.79+.49*texture2D(wall,uv*vec2(.71,.19)).g;
  }
  if(k==3)grain+=.19*pow(lit,4.)*max(0.,1.-abs(wp.y-3.)*.23);
  col*=grain*tint*(lux+.27*head)*(.76+.24*max(0.,N.y));
  if(k==3)col*=.65+.45*lit;
  if(k==2&&abs(N.x)>.5&&wp.y<1.3)col*=.57+.51*wp.y;
 #ifndef STREET
 }else if(k==84){
  vec3 ray=reflect(dir,N);
  vec3 env=texture2D(sky,vec2(.5+ray.x*.455,.336+ray.y*.42)).rgb;
  float graze=1.-sat(dot(-dir,N));
  float rim=smoothstep(.90,.99,abs(tc.y*2.-1.));
  col=env*(.53+.26*graze)+albedo*(.5+.42*lit);
  alpha=.159+.181*graze+.137*rim;
 #endif
 }else if(k>=66&&k<=83){
  // Single atlas, full image per elevation. Each window is emissive according
  // to its own photographed lights. No procedural squares over brick or trim.
  float id=floor(type+.1)-66.;
  vec2 cell=vec2(mod(id,3.),5.-floor(id/3.));
  vec2 uv=(cell+.012+tc*.976)/vec2(3.,6.);
  vec3 facade=texture2D(city,uv).rgb;
  float brightness=max(facade.r,max(facade.g,facade.b*.83));
  float hot=smoothstep(.255,.754,brightness);
  float warm=smoothstep(.035,.315,facade.r-facade.b);
  float hue=facade.r-facade.b;
  float pane=smoothstep(-.056,.043,hue);
  float glow=hot*(.71+.29*warm)*(.534+.466*pane);
  float face=sat(dot(N,normalize(vec3(-.56,.64,.53))));
  float indirect=mix(.63,.218+night*.43,sat(1.-direct));
  float exposure=.332+.373*night+.32*face+.402*direct;
  exposure*=.73+.27*smoothstep(-.4,11.,wp.y);
  col=facade*albedo*mix(exposure,1.51+.55*warm,glow*(1.-.73*direct));
  float emission=glow*(1.-.75*direct);
  vec3 bulbs=mix(vec3(.786,.89,1.),vec3(1.,.773,.487),warm);
  col+=bulbs*emission*(.25+warm*.153+smoothstep(70.,210.,dist)*.265);
  col+=street*albedo*(.045+.086*lit)*(1.-smoothstep(1.,10.96,wp.y))*(1.-direct);
  // In the deep skyline, bright office windows stay visible after
  // mipmapping. Only illuminated rooms seed the surrounding soft light.
  if(emission>.008&&dist<113.){
   vec3 halo=texture2D(city,uv,2.06).rgb;
   col+=bulbs*emission*.469*max(halo.r-.084,0.);
  }
  // Reflections follow the view and sky. Restrict them to cold, dark glass so
  // stone, air ducts and illuminated rooms retain their texture.
  if(k==66||k==68||k==70||k==74||k==78){
   vec3 ray=reflect(dir,N);
   float glazing=smoothstep(.022,.113,facade.b-facade.r)*(1.-hot);
   float angle=1.-sat(dot(-dir,N));
   vec2 skyUV=vec2(.5+ray.x*.41,clamp(.18+ray.y*.6,.02,.98));
   col+=texture2D(sky,skyUV).rgb*glazing*(.088+.164*angle+.165*direct)*night;
  }
  float floorEdge=min(tc.y,1.-tc.y);
  col*=.77+.23*smoothstep(.005,.061,floorEdge+dist*.000076);
  col*=.86+.14*smoothstep(.0,.066,min(tc.x,1.-tc.x)+.00028*dist);
  col+=vec3(.96,.727,.432)*warm*glow*(.11+.06*indirect);
 }else if(k>=34&&k<=37){
  col=texture2D(tree,vec2((tc.x+float(k-34))*.25,tc.y)).rgb*1.36;
 }else if(k>=50&&k<56){
  col=texture2D(signs,vec2(tc.x,(tc.y+55.-float(k))/6.)).rgb*(.91+.2*head);
 }else if(k==5){
  col=texture2D(signs,tc).rgb*(.77+.2*head);
 #ifndef STREET
 }else if(k==6){
  vec4 sampleTree=texture2D(tree,tc);
  if(sampleTree.a<.52)discard;
  col=sampleTree.rgb*vec3(.42,.52,.72);
 }else if(k==7){
  float r=length(tc-.5)*2.;
  float star=1./(1.+sq((tc.y-.5)*25.));
  float centre=1./(1.+sq(9.*r));
  float bloom=sat(1.-r)*(.62*sq(sat(1.-r))+.32*star)+centre*.407;
  alpha=(.667-.554*direct)*bloom*(1.+.25*mist+.18*storm);
  if(abs(wp.x)>9.)alpha*=.8;
  if(abs(wp.x)<9.)col=mix(col,street*vec3(1.,.85,.771),.51);
 #endif
 }else
#else
 if(k==10||k==11||k==25||k==28||k==63){
  vec3 ref=reflect(dir,N);
  vec2 uv=vec2(.5+ref.x*.43+.065*sin(travel*.006),clamp(.13+ref.y*.85,.018,.985));
  vec3 env=texture2D(sky,uv).rgb;
  float fres=pow(sat(1.+dot(dir,N)),3.);
  float line=pow(sat(1.-abs(ref.y-.28+.12*sin(ref.x*5.))),18.);
  float spot=pow(sat(1.-abs(ref.x-.65*sin(z*.26))),14.)*sat(ref.y+.26);
  env=mix(env,vec3(.49,.33,.21)*(.41+lit),inside);
  float grad=direct*(.134+.224*max(dot(N,normalize(vec3(-.54,1.,.23))),0.))+.25+.43*sat(N.y+.16)+.25*lit+.07*abs(N.x)+.18*head;
  if(inStudio>.5){
   grad=.46+.41*sat(N.y+.16)+.13*sat(dot(N,normalize(vec3(.8,.4,.57))));
   env*=1.25;
   spot*=.16;
   vec3 R=normalize(ref);
   float strip=pow(sat(1.-abs(R.y-.584+R.x*.14)),60.)+pow(sat(1.-abs(R.y-.69+R.x*.14)),80.);
   env+=vec3(.83,.927,1.)*(strip*.726);
   col*=1.;
  }
  vec3 base=k==28?rimColor:(k==25?albedo:paint);
  bool customPaint=(hero>.5||rival>.5)&&k==10;
  float falloff=sat(1.+dot(dir,N));
  if(customPaint&&finish>4.5){
   // Iridescent interference coat shifts across the curvature, beneath vinyl.
   float film=smoothstep(.17,.81,falloff*.88+.23*sat(ref.y*.5+.5));
   base=mix(base,flipTone,film);
  }
  if(customPaint){
   float stripe=abs(local.x),y=local.y,zl=local.z;
   float size=wrapScale;
   if(design==1.&&stripe<.223*size&&stripe>.023*size&&y>.49)base=accent;
   if(design==2.&&stripe>.803&&abs(y-.42-.13*sin(zl*1.9))<.08*size)base=accent;
   if(design==3.&&(abs(stripe-.33)<.051*size||abs(stripe-.23)<.012*size)&&y>.48)base=accent;
   float dash=abs(y-.362-.055*zl);
   if(design==5.&&stripe>.75&&(dash<.038*size||abs(dash-.077*size)<.009*size))base=accent;
   if(design==6.&&stripe>.78&&abs(y-.52)<.142*size&&abs(zl)<1.37&&mod(floor(zl*10./size)+floor((y-.52)*10./size),2.)<1.)base=accent;
   if(design==7.&&y>.44&&abs(stripe-.446+.067*zl)<.068*size&&local.x>0.)base=accent;
   if(design==8.&&stripe>.78&&abs(y-.46-.22*max(0.,zl-.22))<.078*size&&zl<1.4)base=accent;
   if(design==9.&&stripe>.73&&abs(zl-.12)<.532&&abs(y-.51-.035*sin(zl*6.3))<.117*size&&fract((y-.51-.035*sin(zl*6.3))*21./size)<.43)base=accent;
   if(design==4.&&stripe>.62&&fract(zl*.92-y*1.8)<.32*size&&zl>.11)base=accent;
  }
  if(k==25&&hero>.5&&tail.x>0.&&abs(local.z-tail.y)<.094&&abs(local.y-tail.w)<.103&&abs(abs(local.x)-tail.x-.073*tail.z)<.157)base=tipTone;
  float gloss=customPaint?(finish<.5?1.08:finish<1.5?.24:finish<2.5?1.31:1.07):1.;
  if(probeReady>.5&&(hero>.5||dist<32.)){
   // CubeCamera sees +X on the +X face. Only imported, left-handed
   // skyboxes would need the usual horizontal flip.
   vec3 reflected=textureCube(probe,ref).rgb;
   env=mix(env,reflected,hero>.5?.864:.71*(1.-smoothstep(13.,32.,dist)));
  }
  float halo=pow(sat(1.-abs(ref.y-.43+.11*cos(z*.24+ref.x*3.))),38.);
  float sheen=pow(sat(1.-abs(ref.x-.72*sign(ref.x))),40.)*sat(ref.y+.1);
  float coat=.17+.52*fres+.16*sat(N.y+.35);
  vec3 key=mix(tint,vec3(1.,1.,1.016),inStudio*.95);
  float luminance=dot(base,vec3(.23,.67,.10));
  vec3 pigment=mix(vec3(luminance),base,1.07);
  col=(k==11?albedo*.16:pigment*grad*(.88+.16*inStudio))*key;
  if(k==11)coat=(hero>.5?.49-glassTint*.094:.32)+fres*.26;
  if(k==28||k==25)coat=.38;
  float strip=pow(sat(1.-abs(ref.y-.42-.16*ref.z)),92.)*sat(.26+abs(ref.x));
  col+=gloss*(env*coat*(.74+.26*fres)+key*(line*.05+spot*.18+halo*.092+sheen*.184+strip*(.12+.34*inStudio)));
  if(k==10&&pickupBody>.5&&(hero<.5||finish==1.)){
   // Satin rolled steel. Keep the panel boundaries crisp, but spread vertical
   // light sources across the grain. The view ray moves the broad highlights.
   float side=abs(N.x);
   float plane=abs(N.y);
   float along=mix(local.x,local.z,smoothstep(.21,.87,side));
   float grainY=mix(local.y,local.z,smoothstep(.53,.85,plane));
   float brush=texture2D(grainRoad,vec2(.14*along,grainY*2.4)).r-.46;
   float rough=texture2D(wall,vec2(.17*along+.27,grainY*.52)).r-.39;
   vec3 r=ref+.0025*brush+.017*rough;
   float u=along+(side>.64?r.z:r.x)*4.3+.08*r.y;
   float top=smoothstep(-.28,.41,r.y+.12*rough);
   float pad=1./(1.+sq((u+1.76+grainY*.083)*2.25));
   float lamp=1./(1.+sq((u-.83+grainY*.067)*3.57));
   float gobo=1./(1.+sq((u-3.76-grainY*.11)*1.42));
   float edge=1./(1.+sq((u+4.72+grainY*.16)*3.4));
   float cutoff=1.-smoothstep(.035,.326,abs(r.y-.072));
   float shoulder=1.-smoothstep(.0,.064,abs(local.y-(1.063+.03934*(local.z+2.635))));
   float shade=.45+.26*top+.096*plane+.082*fres+.1*rough+.068*brush;
   float spec=pad*.21+lamp*.33+gobo*.24+edge*.16;
   float rim=.178*sat(N.y*3.9)-.202*sat(-N.y*3.7);
   float stream=1./(1.+sq(14.*(r.y-.58+.118*r.x)));
   vec3 reflector=vec3(.835,.92,1.)*spec*(.58+.43*cutoff);
   reflector+=vec3(1.,.806,.637)*(.032+.064*pad+.053*cutoff)*(1.-top);
   reflector+=vec3(.9,.973,1.)*(.22*stream+.087*shoulder);
   vec3 bay=pigment*(shade+rim-.071)+reflector+env*.152;
   // Roll off showroom strip lights instead of clipping the upper folds white.
   vec3 peaks=max(vec3(0.),bay-.646);
   bay=min(bay,vec3(.646))+peaks/(1.+peaks*2.63);
   vec3 roadSteel=pigment*(.81*grad+.17*top+.24*rim+.047*brush)*key;
   roadSteel+=env*(.43+.21*fres)+key*(.12*spot+.16*sheen+.12*halo+.044*shoulder);
   if(local.z>2.5&&N.z>.54&&inStudio<.5){
    float across=ref.x*2.8+local.x;
    float moving=sin(z*.2618+across*.34);
    float bend=1./(1.+sq(4.6*(across+.73*moving-.55)));
    float flank=1./(1.+sq(5.9*(across-.77*moving+.87)));
    float roadLight=smoothstep(.552,1.137,local.y);
    roadSteel*=.76+.31*roadLight;
    roadSteel+=(.37+.62*lit)*(.31+.69*roadLight)*(bend*vec3(.125,.109,.093)+flank*vec3(.081,.13,.183));
    roadSteel+=vec3(.114,.012,.007)*exp(-25.*abs(local.y-1.155))*(.63+stopLight);
   }
   col=mix(roadSteel,bay,inStudio);
  }
  if(k==25&&hero>.5&&tail.x>0.&&abs(local.z-tail.y)<.094&&abs(local.y-tail.w)<.103&&abs(abs(local.x)-tail.x-.073*tail.z)<.157)
  {
   float rim=pow(sat(1.-abs(ref.y-.36+.23*ref.z)),18.);
   vec3 tube=tipTone;
   if(tipFinish>1.5)tube=mix(tube,mix(vec3(.71,.42,.22),vec3(.17,.29,.64),smoothstep(-.055,-.002,local.z-tail.y)),.86);
   col=tube*(.48+.34*abs(N.z))+.19*env+vec3(.17*spot);
   if(tipFinish>.5){
    float x=abs(local.x)-tail.x;
    if(tail.z>.5&&x>.0735)x-=.147;
    float height=local.y-tail.w;
    vec2 axis=vec2(x,height)*inversesqrt(max(.00001,x*x+height*height));
    float roll=axis.y+.24*axis.x;
    float gleam=1./(1.+sq((roll-.49)*6.3))+.66/(1.+sq((roll+.96)*7.));
    float dark=1./(1.+sq((roll+.042)*7.4));
    float outer=smoothstep(-.037,-.004,local.z-tail.y);
    col*=.74+.22*axis.y-.29*dark*outer;
    col+=env*.32+.31*rim+.055*abs(N.y)+outer*gleam*(.3+.29*lit)*vec3(.91,.94,1.);
   }
   col+=flameTone*backfire*.34;
  }
  if(hero>.5&&k==28){
   float mirror=polish*.5;
   float flash=pow(sat(1.-abs(ref.y-.39+.17*ref.z)),24.);
   float shine=pow(sat(dot(ref,normalize(vec3(-.34,.82,.43)))),28.);
   vec3 metal=rimColor*(.25+grad*.47)+env*(.25+.76*mirror)*(.63+.37*rimColor);
   float band=pow(sat(1.-abs(ref.y-.13*ref.x+.26)),16.);
   col=mix(col,metal,.59+.17*mirror)+(.19+.72*mirror)*vec3(flash*.65+shine+line*.32+spot*.39+band*.77+.082);
   if(pickupBody>.5&&tc.x>3.&&abs(local.x)>1.023){
    // The turbine covers are powder coated. Only the raised faces flash.
    float ridge=1.-smoothstep(.03,.39,abs(ref.y-.16*ref.z-.28));
    vec3 powder=rimColor*(.6+.52*grad+.15*N.y)+env*.081;
    col=mix(powder+.11*ridge*mirror,col,.08+.35*mirror);
   }
  }
  vec3 vinylSpec=vec3(0.);
  if(customPaint&&!(pickupBody>.5&&finish==1.)){
   // Separate the colored substrate, metallic ground and colorless clear
   // layer. Keep highlights directional even in the dark inspection bay.
   vec3 R=normalize(ref);
   float bank=R.y-.36+.18*R.x-.13*R.z;
   float panel=smoothstep(-.144,-.086,bank)*(1.-smoothstep(.24,.27,bank));
   float rib=1./(1.+sq((bank-.146)*116.));
   float gate=smoothstep(-.43,.11,R.y)*.33+.28;
   float soft=pow(max(0.,dot(N,normalize(vec3(.55,.83,-.41)))),4.);
   float edgeLight=smoothstep(.21,.86,falloff);
   float pigmentLight=dot(base,vec3(.21,.69,.10));
   vec3 coatColor=mix(vec3(pigmentLight),base,1.091);
   vec3 colorKey=mix(key,vec3(.99,.996,1.),.34+.62*inStudio);
   float face=sat(.41+grad*.57+soft*.082);
   float wetGloss=gloss*(.14+.235*fres+.156*edgeLight+.048*sat(N.y));
   vec3 baseCoat=coatColor*(.57*grad+.41*face+.098*soft)*colorKey;
   vec3 specular=env*wetGloss+key*gloss*(strip*.175+sheen*.088+halo*.068+spot*.143);
   specular+=inStudio*gloss*vec3(.904,.95,1.)*(rib*.214+panel*.062+gate*.019);
   vinylSpec=specular;
   if(finish==2.){
    vec3 alloy=mix(1.26*env,env*base*1.36,.38);
    baseCoat=mix(baseCoat,alloy,.73)+gate*base*.14;
   }
   if(finish>=3.){
    vec2 flakeUV=(local.xz+local.y*vec2(.71,.921))*172.;
    float micro=fract(sin(dot(floor(flakeUV),vec2(41.41,75.53)))*7161.);
    float stable=1.-smoothstep(.3,1.26,length(fwidth(flakeUV)));
    float glint=stable*(micro-.41)*(.048+soft*.147+panel*.106);
    float flip=pow(falloff,1.73);
    if(finish==3.){
     baseCoat*=.68+.37*sat(N.y+.48)+.23*panel;
     specular+=mix(base,key,.55)*(.067*face+glint+.137*edgeLight);
    }else if(finish==4.){
     vec3 pearl=mix(vec3(1.,.84,.73),vec3(.51,.746,1.),smoothstep(.17,.72,falloff));
     baseCoat=mix(baseCoat,base*(.55+.42*face)*colorKey,.19);
     specular+=pearl*(.084*panel+glint+.155*flip+.037*soft);
    }else specular+=mix(base,flipTone,flip)*(.14*panel+.147*flip+glint);
   }
   // A white panel keeps its shape in sun and under fluorescent bars.
   vec3 litPaint=max(vec3(0.),baseCoat+specular);
   vec3 peak=max(litPaint-.79,vec3(0.));
   litPaint=min(litPaint,vec3(.79))+peak/(1.+peak*4.55);
   col=mix(col,litPaint,inStudio>.5?1.:.84);
  }else if(customPaint)vinylSpec=env*(.095+.22*fres)+vec3(.037*spot+.055*sheen+.041*line+.073*strip);
  bool factoryCarbon=k==63&&albedo.r<.24;
  if(hero>.5&&(factoryCarbon||fiber>.5&&(k==10||k==63))){
   bool hood=local.z< -1.065&&abs(local.x)<.69&&N.y>.47&&local.y>.46;
   bool roof=abs(local.x)<.79&&local.y>1.041&&N.y>.61&&local.z>-.62;
   bool weave=factoryCarbon||fiber==6.||(k==63&&fiber>=3.)||(hood&&(fiber==1.||fiber>=4.))||(roof&&(fiber==2.||fiber>=5.));
   if(weave){
    // 2x2 twill. Crossing bundles trade highlights under a shared
    // clear coat. Fade the filament and bundle frequencies independently.
    vec3 axis=abs(N);
    vec2 plane=axis.y>max(axis.x,axis.z)?local.xz:axis.x>axis.z?local.zy:local.xy;
    vec2 carbon=vec2(plane.x+plane.y,plane.x-plane.y)*77.;
    float footprint=length(fwidth(carbon));
    float keep=1.-smoothstep(.48,1.16,footprint);
    vec2 knot=floor(carbon);
    float strand=step(2.,mod(knot.x-knot.y,4.));
    vec2 loom=mix(carbon,carbon.yx,strand);
    float u=fract(loom.x),v=fract(loom.y*.5);
    float across=pow(max(0.,sin(u*3.14159)),.44);
    float strandCurve=sin((u-.5)*3.14159);
    float micro=cos(25.13274*u+sin(loom.y*.18)*.41)*(1.-smoothstep(.05,.26,footprint));
    vec3 H=normalize(-dir+normalize(vec3(.54,1.,.31)));
    vec3 rail=axis.y>max(axis.x,axis.z)?vec3(1.,0.,mix(-1.,1.,strand)):axis.x>axis.z?vec3(0.,1.,mix(-1.,1.,strand)):vec3(1.,mix(-1.,1.,strand),0.);
    float spec=1./(1.+sq((dot(rail,H)*.707+strandCurve*.135)*7.8));
    float relief=across*(.72+.23*sin(3.14159*v)+micro*.13);
    float bundle=relief*(.047+.041*strand+.148*spec);
    vec3 graphite=vec3(.89,.958,1.035)*mix(.087+.029*spec,.012+bundle,keep);
    col=graphite*(grad+.22)+env*(.115+.326*fres)+vec3(.127*spot+.234*sheen+.054*line);
   }
  }
  if(customPaint&&(sideArt.w>0.||hoodArt.w>0.)){
   bool full=printSheet.z>.5;
   if(sideArt.w>0.&&(full||(abs(local.x)>printFit.z&&abs(bodyNormal.x)>.32&&local.y>.12))){
    vec2 panel=full?wrapUV():local.zy-printFit.xy;
    vec4 ink=printInk(tree,panel,sideArt,sideTone,printAngle.x,!full&&local.x>0.,printSheet.x);
    if(printSheet.z>1.5)ink.a*=smoothstep(-1.18,1.16,local.z-sideArt.x);
    col=mix(col,ink.rgb*(.51+.49*grad)*key+vinylSpec,ink.a);
   }
   if(hoodArt.w>0.&&abs(bodyNormal.y)>.44&&local.z<-.67&&local.y>.37){
    vec4 ink=printInk(grainWall,vec2(-local.x,local.z-printFit.w),hoodArt,hoodTone,printAngle.y,false,printSheet.y);
    col=mix(col,ink.rgb*(.51+.49*grad)*key+vinylSpec,ink.a);
   }
  }
  if(k==11){
   float g=hero>.5?glassTint:1.;
   float skyband=smoothstep(.045,.64,ref.y);
   float rolloff=smoothstep(.76,1.36,local.y);
   vec3 glassEnv=mix(env,texture2D(sky,uv).rgb,.135*(1.-inStudio)*(1.-inside));
   col=vec3(.014,.025,.033)+glassEnv*(.486+.36*skyband-.073*g+fres*.42)+vec3(spot*.064+line*.053+strip*(.06+.25*inStudio));
   if(pickupBody>.5&&inStudio>.5){
    float glint=1./(1.+sq(38.*(ref.z-.4*ref.x-.38)));
    float sweep=1./(1.+sq(4.*(ref.x+.64*ref.z+.07)));
    col=col*.76+vec3(.704,.865,1.)*(.048*sweep+.084*glint+.042*fres);
   }
   alpha=clamp(.345+.168*g+.29*fres+.125*rolloff,.33,.91);
   if(albedo.r>.998){
    // Nine fine demister filaments, filtered by their actual footprint.
    // Their coordinates are baked onto the curved rear glass in Blender.
    float row=(albedo.g-.23)/.08325;
    float dx=abs(albedo.b-.5);
    float px=max(fwidth(row),.008);
    float wire=abs(row-floor(row+.5));
    float band=(1.-smoothstep(.015,.019+.71*px,wire))*min(1.,.037/px);
    band*=1.-smoothstep(.32,.74,px);
    band*=1.-smoothstep(.237,.268,dx);
    if(row>-.48&&row<8.48)col=mix(col,vec3(.145,.094,.069),band*.59);
   }
  }
  if(hero>.5&&special>.5&&insignia>1.5&&local.x*(cameraPosition.x-wp.x+local.x)>.18&&abs(local.x)>.635&&abs(N.x)>.31&&(k==10||k==11||k==25)){
   // One projector per quarter so glass, wheel flares and paint align across panel gaps.
   bool wolf=special<1.5;
   vec2 dims=wolf?vec2(1.924,1.331):vec2(.93,.824);
   vec2 origin=wolf?vec2(1.114,.953):vec2(.584,.618);
   vec2 project=vec2(origin.x-local.z,local.y-origin.y)/(dims*logoScale)+.5;
   float mask=0.;
   if(all(lessThan(abs(project-.5),vec2(.485)))){
    // Limit the mip level near a folded door seam. Coarser samples cross
    // the atlas divider and leave thin stripes of the neighbouring wordmark.
    vec2 decalUV=project*vec2(.5,1.);
    vec2 footprint=fwidth(decalUV)*vec2(1024.,512.);
    mask=textureLod(plate,decalUV,clamp(log2(max(1.,max(footprint.x,footprint.y))),0.,2.)).a;
   }
   if(!wolf){
    vec2 word=vec2((1.636-local.z)*sign(local.x)/(1.384*logoScale)+.5,(local.y-.881)/(.172*logoScale)+.5);
    if(all(lessThan(abs(word-.5),vec2(.499))))mask=max(mask,textureLod(plate,.5*vec2(1.+word.x,1.5+.5*word.y),1.25).a);
   }
   vec3 vinyl=insignia>2.5?vec3(.036):logoTone;
   col=mix(col,vinyl*(.84+.16*grad)+.064*env,mask);
   alpha=mix(alpha,1.,mask);
  }
  if(k==10){
   float flake=texture2D(road,vec2(local.x+local.y,local.z+local.y)*1.14).g;
   col+=(flake-.36)*.092*gloss;
   if(hero>.5&&modelId<5.5&&(special<.5||insignia<1.5)&&insignia>.5&&abs(local.x)>.78&&abs(N.x)>.67){
    bool wide=insignia>1.5;
    float diameter=wide?(badgeFit.y>.6?.458:.358):.215;
    vec2 point=vec2(local.z-badgeFit.x,local.y-badgeFit.y);
    if(!wide)point+=vec2(.204,.01);
    vec2 uv=point/(diameter*logoScale)+.5;
    if(all(lessThan(abs(uv-.5),vec2(.495)))){
     vec4 decal=badgeSample(uv,false);
     col=mix(col,decal.rgb*(.88+.16*lit)+env*.067,decal.a);
    }
    float side=-sign(local.x);
    vec2 word=vec2((local.z-badgeFit.x)*side/(.588*logoScale)+.5,(local.y-(badgeFit.y>.72?.418:.305))/(.099*logoScale)+.5);
    if(all(lessThan(abs(word-.5),vec2(.49)))){
     vec4 decal=badgeSample(word,true);
     col=mix(col,decal.rgb*.91+env*.053,decal.a);
    }
   }
  }
  if(reflection<.5&&(hero>.5||dist<37.)){
   float glossCoat=k==11?1.09:k==10?gloss:k==25?.746:.61;
   if(inStudio<.5){
    // Intersect the reflected ray with the *actual* two rows of fixtures.
    // Motion comes from world position, with no lag from probe cadence.
    float ceiling=inside>.5?5.27:8.2;
    float pitch=inside>.5?8.:24.;
    float height=(ceiling-wp.y)/max(.133,ref.y);
    float dx=abs(wp.x+ref.x*height)-(inside>.5?6.87:6.55);
    float dz=mod(z-ref.z*height+.5*pitch-(inside>.5?4.:0.),pitch)-.5*pitch;
    float rim=1./(1.+sq(dx*1.56)+sq(dz*(inside>.5?.58:1.35)));
    float bloom=1./(1.+sq(dx*.526)+sq(dz*.394));
    float cone=smoothstep(.132,.4,ref.y)*(1.-.94*direct);
    float sunKey=1./(1.+147.*(1.-dot(ref,vec3(-.469,.872,.137))));
    float coat=glossCoat*(1.-smoothstep(24.,37.,dist));
    col+=coat*(street*cone*(.746*rim+.171*bloom)+vec3(1.,.943,.813)*direct*sunKey*.803);
    vec3 bounce=street*(.021+.062*pool)*(.32+.68*sat(N.y+.227));
    col+=bounce*(1.-direct)*(.32+.91*max(base.b,base.r));
    // Near-field light from the cars that are actually passing us.
    if(hero>.5){
     vec3 spill=reflectedCar(passing[0],N,ref)+reflectedCar(passing[1],N,ref);
     col+=spill*coat*(1.-direct*.713);
    }
    if(k==10||k==11){
     float top=smoothstep(.02,.86,N.y);
     col+=env*(.063+.137*top)*coat*(1.-.54*direct)*(.53+.47*wet);
     if(hero>.5&&wet>.5){
      // Fixed, uneven droplets. Each bead has a dark refracted belly and
      // a point reflection, anchored to the panel even under yaw.
      vec2 beads=vec2(local.x+.43*local.y,local.z-.95*local.y)*vec2(38.,31.);
      vec3 h=fract(floor(beads).xyx*vec3(.1731,.11369,.13787));
      h+=dot(h,h.yzx+13.37);h=fract((h.xxy+h.yxx)*h.zyx);
      vec2 p=fract(beads)-.29-.42*h.xy;
      p.y*=.89;
      float size=.061+.149*h.z*h.z;
      float body=step(.42,h.z)*(1.-smoothstep(.6*size,size+.057,length(p)));
      float twinkle=1./(1.+dot(p+vec2(.041,.071),p+vec2(.041,.071))*261.);
      col+=body*((.234+.39*rim+.26*pool)*twinkle-col*.48)*wet*(.42+.58*top);
     }
    }
   }else{
    // Large diffusers above the display bay, with a crisp outer edge.
    float foil=ref.y-.58+.27*abs(ref.x)+.079*ref.z;
    float panel=smoothstep(-.098,-.067,foil)*(1.-smoothstep(.04,.081,foil));
    float edge=1./(1.+sq((foil+.081)*112.));
    float pillar=1./(1.+sq((abs(ref.x+.11*ref.z)-.834)*52.));
    vec3 softbox=vec3(.865,.94,1.)*(.078*panel+.143*edge+.111*pillar*sat(ref.y+.23));
    col+=glossCoat*(softbox+.056*env);
   }
  }
  if((k==10||k==25||k==63)&&local.z>contactFit.z-.66&&showLamps>.5){
   vec2 d=vec2(abs(local.x)-contactFit.x,local.y-contactFit.y);
   float light=1./(1.+sq(d.x*4.38)+sq(d.y*12.62)+sq((local.z-contactFit.z)*4.4));
   col+=vec3(1.,.065,.03)*light*(.181+stopLight*.281)*(1.-direct*.78);
  }
  col*=.63+.37*smoothstep(.14,.65,abs(wp.y));
  if(k==10||k==25||k==63){
   // Compress only the bright end of the clear coat before the 8-bit
   // framebuffer. Preserve the tint of both the paint and the lamp.
   float value=dot(col,vec3(.265,.59,.145));
   float excess=max(0.,value-(.556+.1*inStudio));
   col*=1.-excess*excess/(max(.556,value)*(.518+excess));
  }
  if(seatCamera>.5&&modelId>5.5&&k==10)col=vec3(.086,.091,.097)*(.58+.53*abs(N.y));
 }else if(k==58||k==59||k==60){
  float hub=tc.x>5.?hubHeight.y:hubHeight.x;
  vec2 wheel=vec2((local.z-tc.x+5.)*sign(tc.y),local.y-hub);
  if(modelId>5.5&&modelId!=15.)wheel*=.35/hub;
  float angle=atan(wheel.y,wheel.x)/6.283185+.5;
  float radius=length(wheel);
  if(pickupBody>.5&&radius>.264)radius=.264+.515*(radius-.264);
  if(k==58){
   float height=clamp((radius-.281)*18.18,.004,.995);
   float raised=texture2D(tyre,vec2(angle,.5*(height+pickupBody))).r;
   float edge=1.-smoothstep(.00045,.0018,min(abs(radius-.278),abs(radius-.33)));
   float rib=.004*cos(angle*1357.);
   col=vec3(.067+.027*smoothstep(.29,.345,radius)+.117*raised+edge*.039+rib);
  }else if(k==59){
   float width=abs(local.x-tc.y);
   float cut=abs(fract(width*19.)-.5);
   float compound=hero>.5?roadParts.x:0.;
   float chevron=abs(fract(angle*(72.-compound*8.)+width*(6.+compound*2.))-.5);
   if(compound>2.5){chevron=1.;cut=abs(fract(width*10.)-.5)*3.;}
   col=vec3(.045+.056*smoothstep(.05,.14,min(cut,chevron)));
  }else{
   float cut=length(vec2(fract(angle*28.+radius*19.)-.5,(fract(radius*37.)-.5)*.83));
   float machine=.017*sin(radius*2400.);
   col=vec3(.289+.06*wheel.y+machine)*(.26+.74*smoothstep(.076,.143,cut));
  }
  if(k==60&&hero>.5)col*=1.+roadParts.y*.152;
  if(k==60&&modelId>5.5&&modelId!=15.)col*=.44+.12*abs(N.y);
  col*=tint*(.48+.49*inStudio+.37*direct+.39*lit+.18*N.y);
 }else if(k==61){col=vec3(.072);
 }else if(k==85||k==90){
  // Staggered hexagonal openings. Shade the top edge, rolled inside wall
  // and lower lip independently. The backing stays visible through holes.
  vec2 face=tc.y>1.5?local.zy:tc.y>.5?local.xz:vec2(local.x-sign(local.x)*.42*smoothstep(.14,.68,abs(local.x))*(abs(local.z)-2.37),local.y+.13*local.z);
  if(k==85&&tc.x< -3.){
   vec2 fins=face*vec2(47.,169.);
   vec2 fw=fwidth(fins);
   float ribs=(1.-smoothstep(.08,.13,abs(fract(fins.x)-.5)))*(1.-smoothstep(.38,.93,fw.x));
   float slots=.5+.5*cos(6.283185*fins.y)*(1.-smoothstep(.37,.82,fw.y));
   float back=.011+.024*ribs+.014*slots+.028*(1.-smoothstep(.002,.006,abs(mod(face.x,.173)-.092)));
   col=vec3(.77,.85,.96)*back*(.67+.6*inStudio+.61*direct);
  }else{
   vec2 lattice=face*vec2(38.,48.);
   vec2 cells=vec2(1.,1.7320508);
   vec2 a=mod(lattice,cells)-.5*cells;
   vec2 b=mod(lattice-.5*cells,cells)-.5*cells;
   vec2 h=dot(a,a)<dot(b,b)?a:b;
   float side=dot(abs(h),vec2(.5,.8660254));
   float gap=max(abs(h.x),side);
   vec2 normal=sign(h)*(abs(h.x)>side?vec2(1.,0.):vec2(.5,.8660254));
   float footprint=length(fwidth(lattice));
   float aa=clamp(.45*fwidth(gap),.012,.158);
   float edge=smoothstep(.398-aa,.398+aa,gap);
   float dissolve=smoothstep(.42,1.15,footprint);
   vec3 R=reflect(dir,N);
   float glint=.5+.5*dot(normal,normalize(vec2(.36-R.x,.84+R.y*.36)));
   float rim=1.-smoothstep(.029,.07,abs(gap-.446));
   float reflection=1./(1.+sq(13.*(R.y-normal.x*.21-.48)));
   vec3 iron=albedo*(.61+.41*glint+.17*lit);
   iron+=vec3(.75,.84,.96)*rim*(.025+.176*glint*glint+.24*reflection);
   float facing=abs(dot(dir,N));
   iron*=.64+.47*facing+.33*inStudio+.32*direct;
   if(k==90){
    alpha=mix(edge,.325,dissolve);
    if(alpha<.015)discard;
    col=mix(iron,albedo*1.13,dissolve);
   }else{
    col=mix(vec3(.014),mix(iron,albedo*1.18,dissolve),mix(edge,.314,dissolve));
   }
  }
 }else if(k==86||k==87||k==88||k==89){
  vec3 material=albedo;
  if(customHide>.5&&hero>.5&&(k==86||k==89||(k==87&&abs(local.x)>.623&&length(albedo)>.37)))material=seatTone;
  float heading=abs(N.z);
  vec2 sampleLeather=vec2(local.x+local.z*.35,local.y-local.z*.51);
  float grain=texture2D(wall,sampleLeather*4.3).r;
  vec3 R=reflect(dir,N);
  float shine=1./(1.+sq(2.91*(R.y-.57-.16*R.x)));
  float crease=abs(dot(N,dir));
  float rim=1.-smoothstep(.036,.66,crease);
  float g=dot(normalize(vec3(-.27,.69,-.46)),N)*.51+.49;
  float wallLight=.84+.121*cos(local.z*4.-1.39);
  float padZ=seatPoint.y,seatY=seatPoint.z;
  float seatT=clamp((local.y-seatY)/max(.3,seatPoint.w-seatY),0.,1.);
  float once=1.-smoothstep(.15,.485,local.z-padZ);
  float occlusion=(.48+.52*smoothstep(-.1,.171,local.y-seatY))*(.55+.45*once);
  float shade=(.36+.48*g+.06*heading+.16*inStudio)*wallLight;
  shade*=.94+.19*grain;
  float soft=.023+.052*shine+.042*rim;
  if(seatCamera>.5){
   occlusion=.205+.795*occlusion;
   // Falloff beneath each shoulder wing and a broader side-window highlight.
   float under=1.-smoothstep(.016,.069,abs(abs(abs(local.x)-seatPoint.x)-.136));
   float shoulder=1.-smoothstep(.52,.81,seatT);
   shade*=1.-.199*under*shoulder*once;
   float window=1./(1.+sq(4.6*(abs(R.x)-.8)));
   soft+=.087*window+.038*rim+.046*max(0.,N.y);
  }
  col=(material*shade+soft*(.51+.49*grain))*occlusion;
  if(k==88){
   vec2 cord=vec2(local.y-.392*local.z,local.x-local.z*.3)*95.;
   float stitch=1.-smoothstep(.17,.462,abs(fract(cord.x+cord.y)-.5));
   col*=mix(.56+.44*stitch,.79,smoothstep(.31,1.03,length(fwidth(cord))));
  }
  if(k==86||k==89){
  vec2 leather=vec2(local.x,k==89?local.z:local.y);
  vec2 uv=leather*vec2(108.,124.);
  uv.x+=.5*mod(floor(uv.y),2.);
  float holes=1.-smoothstep(.097,.227,length(fract(uv)-.5));
  float fade=1.-smoothstep(.29,.95,length(fwidth(leather*117.)));
  float piping=0.;
  if(modelId==11.||modelId==13.){
   vec2 diamond=leather*vec2(11.8,8.6);
   if(modelId==11.){
    // Distance to the nearest centre in a staggered hexagonal lattice.
    vec2 q=leather*vec2(13.2,16.);
    vec2 period=vec2(1.73205,1.);
    vec2 a=mod(q,period)-period*.5;
    vec2 b=mod(q+period*.5,period)-period*.5;
    vec2 center=abs(dot(a,a)<dot(b,b)?a:b);
    float quilt=max(center.y,dot(center,vec2(.866025,.5)));
    piping=smoothstep(.429,.492,quilt);
    col*=1.044-.201*smoothstep(.269,.49,quilt);
    col+=vec3(.219,.026,.015)*piping;
   }else{
    vec2 thread=abs(fract(vec2(diamond.x+diamond.y,diamond.x-diamond.y))-.5);
    float edge=min(thread.x,thread.y);
    piping=1.-smoothstep(.015,.052,abs(edge-.043));
    col*=.783+.24*smoothstep(.003,.223,edge);
    col+=.031*clamp(thread.x-thread.y,-.3,.3);
   }
   piping*=1.-smoothstep(.14,.6,length(fwidth(diamond)));
  }
  float puff=.95+.034*cos(2.*3.14159*seatT*7.4)+.022*sin(local.x*77.);
  col=col*(puff-.56*holes*fade-.28*piping)+.019*piping;
  }
  bool headrest=seatT>.79&&once>.94&&hero>.5&&insignia>.5&&local.z<padZ+.108;
  if(headrest&&k!=88){
   vec2 point=vec2((abs(local.x)-seatPoint.x)*sign(local.x),local.y-seatPoint.w+.091);
   vec2 uv=point/.075+.5;uv.x=1.-uv.x;
   if(all(lessThan(abs(uv-.5),vec2(.487)))){
    vec4 mark=badgeSample(uv,false);
    mark.a*=1.-smoothstep(.4,.48,max(abs(uv.x-.5),abs(uv.y-.5)));
    col=mix(col,col*.51+vec3(.292,.31,.34),.69*mark.a*heading);
   }
  }
  col*=mix(tint,vec3(1.,.99,.974),.86*inStudio);
 }else if(k==26){col=(hero>.5?caliper:vec3(.28,.29,.31))*(.82+.22*abs(N.x));}else if(k==13||k==93){
  if(k==93){
   // Filter the 7 mm seals by the pixel's footprint on the sloping cover.
   // Even the light mesh keeps the same rib spacing as the garage model.
   float u=(local.z-.943)*(35./1.633);
   float span=fwidth(u);
   float width=clamp(span,.03,.67);
   float seam=abs(fract(u+.5)-.5);
   float shadow=clamp((.075+.5*width-seam)/width,0.,min(1.,.15/width));
   float resolved=1.-smoothstep(.55,1.13,span);
   shadow=mix(.15,shadow,resolved);
   float highlight=1.-smoothstep(.009,.045+.27*width,abs(seam-.172));
   float edge=smoothstep(.683,.772,abs(local.x));
   float satin=1./(1.+sq(5.*(reflect(dir,N).x+.13*local.x)));
   col*=1.-.81*shadow+.13*highlight*resolved-.28*edge;
   col+=vec3(.013,.019,.027)*satin*(.44+.43*lit);
  }
  col*=tint*(lux+.29*head+.17*max(0.,N.y)+inStudio*.205);
  if(hero>.5)col*=.73+.66*texture2D(wall,vec2(local.x+local.z,local.y)*3.).r;
  if(modelId>5.5){
   vec3 reflected=reflect(dir,N);
   float under=smoothstep(.18,.64,local.y);
   float satin=1./(1.+sq(6.3*(reflected.y-.23*reflected.z-.41)));
   float brow=1./(1.+sq(4.8*(reflected.y-.18*reflected.x-.12)));
   col+=vec3(.84,.91,1.)*(.071*satin+.047*brow+.051*max(0.,N.y))*(.49+.51*under)*(.21+.51*direct+.67*inStudio+.29*lit);
   col*=.77+.23*under;
  }
 }else if(k==14){
  col=texture2D(plate,vec2(.503+tc.x*.494,.379+tc.y*.305)).rgb;
 }else if(k==49){
  if(insignia<.5)discard;
  vec4 trim=texture2D(plate,vec2(.5+tc.x*.5,tc.y*.35));
  if(trim.a<.25)discard;
  col=insignia>2.5?trim.rgb*.17:logoInk>.5?logoTone:trim.rgb;alpha=trim.a;
 }else if(k==47||k==48){
  if(insignia<.5)discard;
  vec4 ink=badgeSample(tc,k==48);
  if(ink.a<.25)discard;
  col=special>.5&&k==47&&logoInk<.5?vec3(.774):ink.rgb;alpha=ink.a;
 }else if(k==27){
  vec3 ray=reflect(dir,N);
  float edge=pow(1.-sat(dot(-dir,N)),3.);
  vec3 mirrored=texture2D(sky,vec2(.5+ray.x*.46,.36+ray.y*.53)).rgb;
  if(hero>.5&&probeReady>.5)mirrored=mix(mirrored,textureCube(probe,ray).rgb,.79);
  float key=pow(sat(1.-abs(ray.y-.41-.18*ray.z)),55.);
  float rim=pow(sat(1.-abs(ray.y-.6+.03*ray.x)),130.);
  float prism=.024*cos(local.y*620.+ray.z*4.);
  col=mirrored*(.79+.44*edge)+vec3(.032,.056,.08)+vec3(.81,.92,1.)*(key+.82*rim+prism);
  alpha=clamp(.19+edge*.49+.29*rim+.3*key,.18,.83);
  if(modelId>5.5&&modelId!=15.){
   float curve=smoothstep(.067,.89,abs(ray.x));
   alpha*=.85;
   col+=vec3(.071,.098,.145)*curve;
  }
 }else if(k==12&&local.y<1.18&&local.z< -1.46&&abs(local.x)<1.1){
  vec3 led=hero>.5?lightTone:vec3(.92,.965,1.);
  col=mix(col,led*(.85+.15*abs(N.z)+.087*hero*beam)+vec3(.08*pow(abs(N.z),12.)),step(.55,albedo.b));
  if(hero>.5&&showLamps<.5)col=albedo*.21+abs(N.z)*.04;
 }else if(k==15||k==16){
  if(pickupBody>.5&&local.y>1.17){
   float endpoints=smoothstep(.809,.821,abs(local.x));
   float brake=max(endpoints,1.-smoothstep(.297,.311,abs(local.x)));
   float core=1.-smoothstep(.002,.014,abs(local.y-1.228));
   col=albedo*(.68+.28*core+.066*night)+vec3(.10,.081,.049)*core;
   col+=stopLight*(brake*vec3(.71,.29,.18)-.49*(1.-brake)*albedo);
  }else{
   float core=smoothstep(.57,.974,albedo.r)*(.48+.52*abs(N.z));
   col=col*(1.+.18*night)+vec3(.064,.038,.026)+stopLight*vec3(.68,.28,.196);
   col+=vec3(.25,.142,.093)*core*(1.-.72*direct);
  }
  if(hero>.5&&showLamps<.5)col=albedo*.29;
 }else if(k==17||k==18){
  if((k==17?turn>-0.5:turn<.5))col*=.085;
 }else if(k==19||k==20){
  if((k==20&&dir.z>0.)||(k==19&&dir.z<0.))discard;
  vec2 p=(tc-.5)*2.;
  float falloff=sat(1.-length(p));
  float glare=falloff/(1.+sq(17.*p.y));
  if(k==19)col=hero>.5?lightTone:vec3(.8,.91,1.);
  alpha=(falloff*falloff+.34*glare)*(k==19?.47+hero*beam*.22:.49+stopLight*.48)*smoothstep(.18,.74,abs(dir.z))*(1.-direct*.74);
  if(modelId>5.5&&modelId!=15.){
   float core=1./(1.+sq(5.*p.x)+sq(7.8*p.y));
   float glint=1./(1.+sq(39.*p.y));
   alpha+=core*(k==19?.224:.187)*smoothstep(.42,.76,abs(dir.z));
   if(k==20){
    float fire=core*(.46+.81*glint);
    col+=vec3(.306,.269,.193)*fire;
    alpha+=glint*falloff*(.19+.441*stopLight);
   }
   alpha=mix(alpha,alpha*(.68+.203*glint),inStudio);
  }
  if(hero>.5&&showLamps<.5)discard;
  if(pickupBody>.5&&k==20)alpha*=.9+stopLight*(abs(local.x)>.82||abs(local.x)<.32?1.03:-.57);
 }else if(k==64){
  if(backfire<.018||reflection>.5)discard;
  float grain=texture2D(road,vec2(tc.x*.37+local.x,tc.y*.47-rainTime*3.)).r;
  float fringe=sat(1.-abs(tc.x*2.-1.)+(grain-.53)*.96);
  alpha=fringe*(1.-smoothstep(.28,1.,tc.y+(grain-.5)*.48))*sat(5.*backfire)*.83;
  col=mix(vec3(.36,.61,1.),flameTone,smoothstep(.0,.38,tc.y));
  col+=vec3(.86,.81,.62)*fringe*(1.-tc.y);
 }else if(k==62){
  if(smokeLevel<.025||reflection>.5)discard;
  vec2 v=tc*2.-1.;
  float grain=texture2D(road,local.xz*.29+vec2(local.y*.33,-rainTime*.77)).r;
  float misty=texture2D(road,vec2(local.z*.43-rainTime*.91,local.y*.54-rainTime*.234)).g;
  alpha=smokeLevel*.44*sat(1.-dot(v,v))*(.14+grain+misty)*sat(tc.y*5.)*(1.-tc.y*.83);
  col=smokeTone*(.73+.48*misty+.24*grain);
 }else
#endif
 if(k==0){
  col*=tint*(lux+.12*N.y+.2*head)*(.76+.44*texture2D(wall,vec2(local.x+local.z,local.y)*.26).r);
 }
#ifdef VEHICLE
 if(bruise>.025){
  if(k==10||k==63||k==27||k==25||k==13||k==93||k==14||k==15||k==16||k==12){
   // Fine bright gouges, rough exposed steel and a darker rim on the torn paint.
   float u=local.x+local.z*.86;
   vec2 uv=vec2(u,local.y+.052*sin(u*4.)+.027*u);
   float rough=texture2D(road,uv*vec2(.55,4.6)).r;
   float scuff=texture2D(wall,uv*vec2(.34,9.1)).g;
   float band=1.-smoothstep(.035,.295,abs(uv.y-.56+.049*sin(3.*u)));
   float grain=texture2D(road,uv*vec2(.29,.91)).r;
   float wear=bruise*band;
   float stripe=texture2D(grainRoad,uv*vec2(.16,5.2)).r;
   float scratch=texture2D(road,uv*vec2(.12,7.2)).b;
   float gouge=texture2D(chip,uv*vec2(.5,1.75)).r;
   float torn=smoothstep(.28,.54,.22*wear+abs(stripe-.5)*2.45+(rough-.36)*1.5+(scratch-.37)*1.46+(gouge-.5)*1.56);
   vec3 steel=vec3(.48,.51,.53)*(.41+grain+scuff*.36+.23*lit);
   col*=1.-.49*wear-.11*bruise;
   col=mix(col,steel,min(.94,wear*1.21)*torn);
   if(k==15||k==16||k==12)col*=1.-.82*smoothstep(.28,.64,bruise);
  }else if(k==19||k==20)alpha*=1.-smoothstep(.24,.67,bruise);
 }
#endif
#ifndef STREET
 if(alpha<.012)discard;
#endif
 if(direct>.01){
  if(k==1||k==2||k==41||k==42||k==43||k==10||k==11){
   float span=abs(mod(z+wp.x*.46+wp.y*.32-228.+144.,288.)-144.);
   float shadow=1.-smoothstep(6.,7.5,span);
   float exposed=mod(z,3456.);
   if(exposed>1152.&&exposed<1728.)shadow=0.;
   if(exposed>2880.||exposed<576.){
    float treeShade=texture2D(road,vec2(z*.065,wp.x*.12+z*.02)).r;
    shadow=max(shadow,smoothstep(.39,.53,treeShade)*smoothstep(3.,8.,abs(wp.x))*.71);
   }
   col*=1.-.39*direct*shadow;
  }
  if(k>=44&&k<=46)col*=vec3(1.62,1.94,1.45);
 }
 vec3 fog=mix(vec3(.32,.39,.515)*night,vec3(.27,.205,.172),inside);
 fog=mix(fog,vec3(.68,.788,.896),direct);
 fog=mix(fog,vec3(.45,.535,.608),mist);
 float haze=1.-exp(-dist*(.0021+.0127*mist+.002*storm));
 if(k>=66&&k<=83){
  float bright=max(col.r,max(col.g,col.b));
  // Preserve contrast across the entire face. Adding a second haze
  // factor used to turn the last tower into a flat slab with floating
  // lit windows. Let the whole building approach the sky together.
  float nightGlow=smoothstep(.36,.96,bright)*(1.-.67*direct);
  float horizon=smoothstep(318.,548.,dist);
  haze=mix(haze*(1.-nightGlow*.62),.84-.19*nightGlow,horizon*(1.-mist));
  fog*=mix(vec3(1.),vec3(.708,.766,.851),horizon*(1.-direct)*(1.-mist));
 }else haze+=smoothstep(315.,544.,dist)*.55;
 col=mix(col,fog,sat(haze));
 gl_FragColor=vec4(col,alpha);
}`
