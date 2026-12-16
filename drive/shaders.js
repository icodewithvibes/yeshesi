export const vert=`
attribute vec4 shade;
uniform vec4 endDents,doorDents;
uniform vec2 hubHeight;
uniform float pickupBody,damaged,puff,backfire,modelId;
uniform vec3 tail;
varying float bruise;
uniform float travel,reflection,inStudio,wheelPhase,wheelTurn;
varying vec3 local;
varying vec3 wp, n, albedo;
varying vec2 tc;
varying float type;
void main(){
 vec3 at=position,nn=normal;
 if(shade.w==62.){
  at.y*=puff;
  at.z=2.1+(at.z-2.1)*puff;
 }else if(shade.w==64.){
  float j=abs(position.x)-1.;
  float x=sign(position.x)*(tail.x+j*.147);
  float r=(uv.x-.5)*(.157+.046*(1.-tail.z))*(1.-.91*uv.y);
  at=vec3(x+r*cos(position.y),.237+r*sin(position.y)+backfire*.113*uv.y*uv.y,tail.y+uv.y*backfire);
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
 if(damaged>.5&&uv.x<=3.&&(shade.w<58.||shade.w==85.||shade.w==63.)){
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
 vec3 p=(modelMatrix*vec4(at,1.)).xyz;
 float d=-p.z;
 // Two horizontal bends and a crest, expressed in the tangent frame of the car.
 float a=travel*.0072722052,b=travel*.01272636;
 float f=d*.0072722052,g=d*.01272636;
 if(inStudio<.5)p.x+=26.*(sin(a+f)-sin(a)-f*cos(a))+6.*(cos(b+g)-cos(b)+g*sin(b));
 if(inStudio<.5)p.y+=2.65*(sin(b+g)-sin(b)-g*cos(b));
 local=position;
 if(reflection>.5)p.y=-p.y;
 wp=p;tc=uv;n=mat3(modelMatrix)*nn;type=shade.w;albedo=shade.rgb;
 vec4 eye=viewMatrix*vec4(p,1.);
 if(modelId>5.5&&modelId<14.5&&(shade.w==19.||shade.w==20.)){
  // Anchor the halo at the deformed optic. A lens flare lives in the image
  // plane, so it should stay centred on a low sloping hood at every angle.
  eye.xy+=(uv-.5)*(shade.w==19.?vec2(.96,.434):vec2(1.051,.443));
  eye.z+=.029;
 }
 gl_Position=projectionMatrix*eye;
}`
export const frag=`
varying float bruise;
uniform sampler2D tyre,forest,chip,panels,grainWall,grainRoad;
uniform vec2 hubHeight;
uniform float modelId,showLamps,seatCamera,customHide;
uniform vec4 seatPoint;
uniform vec3 seatTone,contactFit;
uniform float pickupBody,mist,storm;
uniform sampler2D road,wall,tiles,city,sky,signs,plate,tree;
uniform float tipFinish,backfire;
uniform vec3 tail,projector,flameTone;
uniform vec3 paint,rimColor,accent,caliper,logoTone,tipTone,smokeTone,lightTone;
uniform float polish,fiber,logoScale,logoInk,smokeLevel,aim,wrapScale;
uniform vec2 buf,badgeFit;
uniform float insignia,spray,special,sun;
uniform sampler2D puddles;
uniform samplerCube probe;
uniform float inStudio,reflection,probeReady,finish,design,glassTint,rainTime;
varying vec3 local;
uniform float travel,px,beam,stopLight,turn,wet,night,hero;
varying vec3 wp,n,albedo;
varying vec2 tc;
varying float type;
float sat(float a){return clamp(a,0.,1.);}
float sq(float a){return a*a;}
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
 if(reflection>.5&&(k==1||k==21||k==22||k==40)) discard;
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
 if(seatCamera>.5&&hero>.5&&tc.y< -3.)discard;
 float alpha=1.;
 // Two projector lobes with a low-beam cutoff and softer peripheral spill.
 float direct=sun*(1.-inside);
 float ahead=max(0.,-wp.z-1.86);
 float sideDist=wp.x-px-aim*(ahead+1.86);
 float span=.52+ahead*(.127-.029*beam);
 float l=(sideDist+.625+.017*ahead)/span;
 float rbeam=(sideDist-.625-.044*ahead)/span;
 float lens=.58/(1.+l*l)+.68/(1.+rbeam*rbeam);
 float shoulder=.29/(1.+sq(sideDist/(.96+.34*ahead)));
 float reach=(1.-smoothstep(17.+beam*19.,59.+beam*43.,ahead))/(1.+sq(ahead/(26.+beam*27.)));
 float edge=projector.x+ahead*(.006*projector.y*30.-.011+.008*smoothstep(-.5,1.7,sideDist)+beam*.024)-projector.z*sideDist;
 float cutoff=1.-smoothstep(edge-.04,edge+.072+.003*ahead,wp.y);
 float head=(lens+shoulder)*reach*cutoff*smoothstep(.07,2.15,ahead)*(1.-direct*.91)*(1.-inStudio);
 float pool=mix(lit*lit,.5+.5*cos((z-4.)*.785398),inside);
 vec3 street=mix(vec3(.82,.91,1.),vec3(1.,.743,.48),max(inside,1.-smoothstep(265.,298.,abs(mod(z-1152.+1728.,3456.)-1728.))));
 tint=mix(tint,vec3(1.04,1.012,.971),direct);
 float lux=(.415+.21*lit)*night+.34*inside+direct*(.58-.16*lit);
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
 }else if(k==1){
  // Worn asphalt, longitudinal aggregate, retroreflective stripes and pools of light.
  vec2 uv=vec2(tc.x,z);
  float noise=texture2D(road,uv*vec2(.36,.19)).r;
  float aggregate=texture2D(road,uv*vec2(.093,.041)).r;
  float x=abs(tc.x), lane=abs(mod(x+1.99,3.98)-1.99);
  float tracks=1.-smoothstep(.15,.62,abs(lane-1.01));
  float grains=texture2D(road,uv*vec2(.86,.58)).g;
  vec2 rNormal=texture2D(grainRoad,uv*vec2(.24,.143)).rg-.5;
  float base=.097+.39*noise+.18*aggregate+.124*grains-.064*tracks;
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
  col+=tint*(.55+wet)*spec*(.07+.5*aggregate)*(.48+noise)*smoothstep(0.,7.,abs(wp.z));
  float throwLight=pool/(1.+sq((x-5.4)*.32));
  col+=street*throwLight*(.061+wet*.053)*(.64+aggregate)*(1.-direct*.88);
  float glint=wet*(1.-inside)/(1.+sq((abs(sideDist+.14*rNormal.x)-.64)/(.15+ahead*.031)));
  col+=lightTone*head*((.197+.122*beam)*(.49+noise+stripe*.55)+glint*(.096+.37*grains))*(.87+night*.13);
  float streak=1./(1.+sq((x-6.47+rNormal.x*.88+.41*(noise-.32))*3.2));
  col+=street*streak*wet*(.12+.53*pool)*(.21+.93*noise)*(1.-direct*.75);
  if(wet>.0&&reflection<.5&&inside<.99){
   vec2 st=gl_FragCoord.xy/buf;
   float ripple=texture2D(road,vec2(tc.x*.414,z*.41+rainTime*.075)).r-.37;
   float grain=(noise-.36)*.013+ripple*.026;
   vec3 refl=texture2D(puddles,st+(vec2(grain*.51,grain*2.5)+rNormal*vec2(.013,.041))).rgb;
   float puddleMask=smoothstep(.21,.46,texture2D(road,vec2(tc.x*.17,z*.041)).r);
   float fresnel=pow(1.-sat(abs(dir.y)),2.);
   float water=wet*.86*(1.-inside)*(1.-smoothstep(54.,115.,dist));
   col=col*(1.-water*.39)+refl*water*(.37+.44*puddleMask)*(.43+.73*fresnel);
   vec3 tails=texture2D(puddles,st+vec2(grain*.67,grain*4.2-.029)).rgb;
   col+=.52*water*max(refl-vec3(.45),vec3(0.))+.41*water*max(tails-vec3(.56),vec3(0.));
   col*=vec3(.93,.961,1.);
  }
  col*=1.-.45*smoothstep(7.83,8.52,x);
 }else if(k>=44&&k<=46){
  vec4 leaf=texture2D(forest,vec2((.012+.976*tc.x+float(k-44))/3.,tc.y));
  if(leaf.a<.45)discard;
  col=leaf.rgb*vec3(.59,.74,.92)*(.57+.43*tc.y);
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
 }else if(k==84){
  vec3 ray=reflect(dir,N);
  vec3 env=texture2D(sky,vec2(.5+ray.x*.455,.336+ray.y*.42)).rgb;
  float graze=1.-sat(dot(-dir,N));
  float rim=smoothstep(.90,.99,abs(tc.y*2.-1.));
  col=env*(.53+.26*graze)+albedo*(.5+.42*lit);
  alpha=.159+.181*graze+.137*rim;
 }else if(k>=66&&k<=83){
  // Single atlas, full image per elevation. Each window is emissive according
  // to its own photographed lights. No procedural squares over brick or trim.
  float id=floor(type+.1)-66.;
  vec2 cell=vec2(mod(id,3.),5.-floor(id/3.));
  vec2 uv=(cell+.012+tc*.976)/vec2(3.,6.);
  vec3 facade=texture2D(city,uv).rgb;
  float brightness=max(facade.r,max(facade.g,facade.b*.83));
  float hot=smoothstep(.36,.895,brightness);
  float warm=smoothstep(.035,.315,facade.r-facade.b);
  float glow=hot*(.67+.33*warm);
  float face=sat(dot(N,normalize(vec3(-.56,.64,.53))));
  float indirect=mix(.63,.218+night*.43,sat(1.-direct));
  float exposure=.47+.31*night+.34*face+.41*direct;
  exposure*=.73+.27*smoothstep(-.4,11.,wp.y);
  col=facade*albedo*mix(exposure,1.27+.45*warm,glow*(1.-.59*direct));
  // Reflections follow the view and sky. Restrict them to cold, dark glass so
  // stone, air ducts and illuminated rooms retain their texture.
  if(k==66||k==68||k==70||k==74||k==78){
   vec3 ray=reflect(dir,N);
   float glazing=smoothstep(.022,.113,facade.b-facade.r)*(1.-hot);
   float angle=1.-sat(dot(-dir,N));
   vec2 skyUV=vec2(.5+ray.x*.41,clamp(.18+ray.y*.6,.02,.98));
   col+=texture2D(sky,skyUV).rgb*glazing*(.066+.104*angle+.105*direct)*night;
  }
  float floorEdge=min(tc.y,1.-tc.y);
  col*=.77+.23*smoothstep(.005,.061,floorEdge+dist*.000076);
  col*=.86+.14*smoothstep(.0,.066,min(tc.x,1.-tc.x)+.00028*dist);
  col+=vec3(.96,.727,.432)*warm*glow*(.17+.06*indirect);
 }else if(k>=34&&k<=37){
  col=texture2D(tree,vec2((tc.x+float(k-34))*.25,tc.y)).rgb*1.36;
 }else if(k>=50&&k<56){
  col=texture2D(signs,vec2(tc.x,(tc.y+55.-float(k))/6.)).rgb*(.91+.2*head);
 }else if(k==5){
  col=texture2D(signs,tc).rgb*(.77+.2*head);
 }else if(k==6){
  vec4 sampleTree=texture2D(tree,tc);
  if(sampleTree.a<.52)discard;
  col=sampleTree.rgb*vec3(.42,.52,.72);
 }else if(k==7){
  float r=length(tc-.5)*2.;
  float star=1./(1.+sq((tc.y-.5)*25.));
  alpha=(.59-.49*direct)*sat(1.-r)*(sq(sat(1.-r))+.21*star)*(1.+.38*mist+.17*storm);
 }else if(k==10||k==11||k==25||k==28||k==63){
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
  if(hero>.5&&k==10){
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
  if(k==25&&hero>.5&&tail.x>0.&&abs(local.z-tail.y)<.094&&abs(local.y-.237)<.103&&abs(abs(local.x)-tail.x-.073*tail.z)<.157)base=tipTone;
  float gloss=hero>.5&&k==10?(finish<.5?1.:finish<1.5?.29:1.44):1.;
  if(probeReady>.5&&hero>.5){
   vec3 reflected=textureCube(probe,vec3(-ref.x,ref.y,ref.z)).rgb;
   env=mix(env,reflected,.78);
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
  if(k==10&&hero>.5&&wet>.5&&inStudio<.5){
   vec2 samplePos=local.xz*vec2(74.,61.)+local.y*37.;
   vec2 bead=fract(samplePos)-.5;
   float seed=fract(sin(dot(floor(samplePos),vec2(37.,41.)))*961.42);
   col+=step(.77,seed)*(1.-smoothstep(.04,.186,length(bead)))*(.063+.09*spot);
  }
  if(k==25&&hero>.5&&tail.x>0.&&abs(local.z-tail.y)<.094&&abs(local.y-.237)<.103&&abs(abs(local.x)-tail.x-.073*tail.z)<.157)
  {
   float rim=pow(sat(1.-abs(ref.y-.36+.23*ref.z)),18.);
   vec3 tube=tipTone;
   if(tipFinish>1.5)tube=mix(tube,mix(vec3(.71,.42,.22),vec3(.17,.29,.64),smoothstep(-.055,-.002,local.z-tail.y)),.86);
   col=tube*(.48+.34*abs(N.z))+.19*env+vec3(.17*spot);
   if(tipFinish>.5)col+=env*.34+.46*rim+.077*abs(N.y);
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
  if(k==10&&finish>1.5&&hero>.5)col=mix(col,env*.93+.078*base,.55);
  if(hero>.5&&fiber>.5&&(k==10||k==63)){
   bool hood=local.z< -1.065&&abs(local.x)<.69&&N.y>.47&&local.y>.46;
   bool roof=abs(local.x)<.79&&local.y>1.041&&N.y>.61&&local.z>-.62;
   bool weave=fiber==6.||(k==63&&fiber>=3.)||(hood&&(fiber==1.||fiber>=4.))||(roof&&(fiber==2.||fiber>=5.));
   if(weave){
    vec2 uvw=vec2(local.x+local.y*.65,local.z+local.y);
    vec2 weaveUV=vec2(uvw.x+uvw.y,uvw.x-uvw.y)*39.;
    float fade=1.-smoothstep(.32,1.12,length(fwidth(weaveUV)));
    float strand=step(2.,mod(floor(weaveUV.x)-floor(weaveUV.y),4.));
    float yarn=mix(fract(weaveUV.x),fract(weaveUV.y),strand);
    float thread=(.54+.46*sin(3.14159*yarn))*(.52+.48*strand);
    vec3 graphite=vec3(.135,.148,.16)*mix(.65,thread,fade);
    col=graphite*grad+env*(.185+fres*.34)+vec3(.109*spot+.21*sheen+.072*line);
   }
  }
  if(k==11){
   float g=hero>.5?glassTint:1.;
   float skyband=smoothstep(.045,.64,ref.y);
   float rolloff=smoothstep(.76,1.36,local.y);
   vec3 glassEnv=mix(env,texture2D(sky,uv).rgb,.33*(1.-inStudio));
   col=vec3(.014,.025,.033)+glassEnv*(.31+.33*skyband-.092*g+fres*.41)+vec3(spot*.064+line*.053+strip*(.06+.25*inStudio));
   if(pickupBody>.5&&inStudio>.5){
    float glint=1./(1.+sq(38.*(ref.z-.4*ref.x-.38)));
    float sweep=1./(1.+sq(4.*(ref.x+.64*ref.z+.07)));
    col=col*.76+vec3(.704,.865,1.)*(.048*sweep+.084*glint+.042*fres);
   }
   alpha=clamp(.32+.177*g+.28*fres+.125*rolloff,.33,.93);
  }
  if(hero>.5&&special>.5&&insignia>1.5&&local.x*(cameraPosition.x-px)>.18&&abs(local.x)>.635&&abs(N.x)>.31&&(k==10||k==11||k==25)){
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
  col*=.63+.37*smoothstep(.14,.65,abs(wp.y));
  if(seatCamera>.5&&modelId>5.5&&k==10)col=vec3(.086,.091,.097)*(.58+.53*abs(N.y));
 }else if(k==58||k==59||k==60){
  float hub=tc.x>5.?hubHeight.y:hubHeight.x;
  vec2 wheel=vec2((local.z-tc.x+5.)*sign(tc.y),local.y-hub);
  if(modelId>5.5&&modelId<14.5)wheel*=.35/hub;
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
   float chevron=abs(fract(angle*72.+width*6.)-.5);
   col=vec3(.045+.056*smoothstep(.05,.14,min(cut,chevron)));
  }else{
   float cut=length(vec2(fract(angle*28.+radius*19.)-.5,(fract(radius*37.)-.5)*.83));
   float machine=.017*sin(radius*2400.);
   col=vec3(.289+.06*wheel.y+machine)*(.26+.74*smoothstep(.076,.143,cut));
  }
  if(k==60&&modelId>5.5&&modelId<14.5)col*=.44+.12*abs(N.y);
  col*=tint*(.48+.49*inStudio+.37*direct+.39*lit+.18*N.y);
 }else if(k==61){col=vec3(.072);
 }else if(k==85){
  // Banded, antialiased expanded mesh follows the real bumper surface.
  vec2 lattice=vec2(local.x+.43*local.z,local.y+.21*local.z)*vec2(45.,58.);
  vec2 cells=vec2(1.,1.73205);
  vec2 a=mod(lattice,cells)-.5*cells;
  vec2 b=mod(lattice-.5*cells,cells)-.5*cells;
  vec2 h=abs(dot(a,a)<dot(b,b)?a:b);
  float dist=max(h.x,dot(h,vec2(.5,.866)));
  float aa=clamp(.45*length(fwidth(lattice)),.025,.36);
  float edge=smoothstep(.402-aa,.402+aa,dist);
  edge=mix(edge,.30,smoothstep(.43,1.26,length(fwidth(lattice))));
  col=(.014+edge*(albedo+.055*(a.y+.56)))*tint*(.65+.39*direct+.41*inStudio);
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
 }else if(k==26){col=caliper*(.82+.22*abs(N.x));}else if(k==13){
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
  if(hero>.5&&probeReady>.5)mirrored=mix(mirrored,textureCube(probe,vec3(-ray.x,ray.y,ray.z)).rgb,.79);
  float key=pow(sat(1.-abs(ray.y-.41-.18*ray.z)),55.);
  float rim=pow(sat(1.-abs(ray.y-.6+.03*ray.x)),130.);
  float prism=.024*cos(local.y*620.+ray.z*4.);
  col=mirrored*(.79+.44*edge)+vec3(.032,.056,.08)+vec3(.81,.92,1.)*(key+.82*rim+prism);
  alpha=clamp(.19+edge*.49+.29*rim+.3*key,.18,.83);
  if(modelId>5.5&&modelId<14.5){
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
  }else col=col*(.94+.16*night)+vec3(.046,.038,.033)+stopLight*vec3(.68,.24,.16);
  if(hero>.5&&showLamps<.5)col=albedo*.29;
 }else if(k==17||k==18){
  if((k==17?turn>-0.5:turn<.5))col*=.085;
 }else if(k==19||k==20){
  if((k==20&&dir.z>0.)||(k==19&&dir.z<0.))discard;
  vec2 p=(tc-.5)*2.;
  float falloff=sat(1.-length(p));
  float glare=falloff/(1.+sq(17.*p.y));
  if(k==19)col=hero>.5?lightTone:vec3(.8,.91,1.);
  alpha=(falloff*falloff+.26*glare)*(k==19?.47+hero*beam*.22:.46+stopLight*.48)*smoothstep(.18,.74,abs(dir.z))*(1.-direct*.74);
  if(modelId>5.5&&modelId<14.5){
   float core=1./(1.+sq(5.*p.x)+sq(7.8*p.y));
   float glint=1./(1.+sq(39.*p.y));
   alpha+=core*(k==19?.22:.15)*smoothstep(.42,.76,abs(dir.z));
   alpha=mix(alpha,alpha*(.68+.203*glint),inStudio);
  }
  if(hero>.5&&showLamps<.5)discard;
  if(pickupBody>.5&&k==20)alpha*=.9+stopLight*(abs(local.x)>.82||abs(local.x)<.32?1.03:-.57);
 }else if(k==57){
  if(direct<.02||reflection>.5)discard;
  vec2 uv=abs(tc-.5)*2.;
  alpha=.67*direct*(1.-smoothstep(.52,.995,uv.x))*(1.-smoothstep(.64,.994,uv.y));
 }else if(k==65){
  if(hero>.5||inStudio>.5||reflection>.5||direct>.91)discard;
  float x=abs(tc.x-.5)*6.8;
  float halo=1./(1.+sq((x-.63)/(.34+.84*tc.y)));
  alpha=(.17+.034*wet)*halo*smoothstep(0.,.12,tc.y)*(1.-smoothstep(.12,1.,tc.y))*(1.-direct)*(1.-smoothstep(2.5,3.4,x));
  col=mix(vec3(.83,.91,1.),vec3(1.,.882,.704),sat(paint.r-paint.b+.23));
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
 }else if(k==56){
  if(wet<.55||inside>.93||reflection>.5||inStudio>.5||spray<.14)discard;
  float grain=texture2D(road,tc*vec2(.72,.19)+vec2(wp.x,rainTime*1.8)).r;
  alpha=sat(1.-abs(tc.x-.5)*2.)*pow(1.-tc.y,1.74)*(.08+.47*grain)*spray*wet*(1.-inside);
  col=mix(vec3(.62,.67,.74),vec3(.89,.33,.36),stopLight*.58);
 }else if(k==21){
  vec2 p=abs(tc-.5)*2.;
  float edge=max(p.x,p.y);
  float ellipse=length(p)*.766;
  alpha=(1.-smoothstep(.42,1.,max(edge,ellipse)))*.78;
 }else if(k==22){
  if(inStudio>.5)discard;
  vec2 p=vec2((tc.x-.5)*2.,tc.y);
  float jitter=texture2D(road,vec2(wp.x*.7,z*.79)).r;
  if(hero>.5)col+=flameTone*backfire*1.8;
  float travelZ=max(0.,local.z-contactFit.z);
  float pool=abs(local.x)-contactFit.x+(jitter-.47)*.074;
  float spread=.091+.061*travelZ+.073*wet;
  float streak=1./(1.+sq(pool/spread));
  float tailFade=1.-smoothstep(.03,1.,travelZ/3.71);
  float wetLine=texture2D(road,vec2(local.x*1.44,z*.93)).g;
  float edgeFade=1.-smoothstep(.71,1.,abs(p.x));
  alpha=streak*tailFade*edgeFade*(.113+wet*.685+stopLight*.22)*(.047+.72*jitter+.67*wetLine)*smoothstep(.0,.28,travelZ+.083);
 }else if(k==0){
  col*=tint*(lux+.12*N.y+.2*head)*(.76+.44*texture2D(wall,vec2(local.x+local.z,local.y)*.26).r);
 }
 if(bruise>.025){
  if(k==10||k==27||k==25||k==13||k==14||k==15||k==16||k==12){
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
 if(alpha<.012)discard;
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
 float haze=1.-exp(-dist*(.0026+.0127*mist+.002*storm));
 col=mix(col,fog,sat(haze+smoothstep(315.,544.,dist)*.55));
 gl_FragColor=vec4(col,alpha);
}`
