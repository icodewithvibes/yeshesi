import * as T from './three.js'

// The sky is projected on world-space rays for every pass. The background
// camera, rear mirror, wet road and paint probe all see the same cloud banks.
export function horizon(uniforms){
 const u=uniforms
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{clock:u.rainTime,sky:u.sky,noise:u.grainWall,mist:u.mist,storm:u.storm,night:u.night,
   urban:{value:+!!u.towers},blocks:u.towers||u.sky,lateral:{value:0},heading:{value:0},distanceRun:{value:0},daylight:u.sun,reflection:u.reflection,inStudio:u.inStudio},
  depthWrite:false,depthTest:true,
  vertexShader:`varying vec3 ray;
  void main(){
   vec2 plane=position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
   ray=(vec4(plane,-1.,0.)*viewMatrix).xyz;
   gl_Position=vec4(position.xy,.999998,1.);
  }`,
  fragmentShader:`varying vec3 ray;
  uniform sampler2D sky,noise,blocks;
  uniform float urban,lateral,heading,clock,distanceRun,night,mist,storm,reflection,inStudio,daylight;
  void main(){
   if(inStudio>.5){gl_FragColor=vec4(vec3(.019,.022,.027)*(.92+.27*ray.y),1.);return;}
   vec3 v=normalize(ray);
   v.y=mix(v.y,-v.y,reflection);
   float angle=atan(v.x,-v.z)+heading;
   float elevation=asin(clamp(v.y,-1.,1.));
   float h=clamp(.037+elevation*1.46,0.,1.);
   // Sample a second, lower layer on a finite cloud deck. Its motion is
   // proportional to metres travelled, even if the frame rate changes.
   vec2 ground=vec2(sin(angle),cos(angle))/max(.105,.13+v.y);
   vec2 wind=vec2(.008,.003)*clock*(1.+storm);
   vec2 advection=wind+vec2(0.,distanceRun*.00038);
   vec2 field=ground*.174+advection;
   float curl=texture2D(noise,field).r-.5;
   vec2 uv=vec2(.5+angle*.31831+wind.x*.17,h);
   vec2 layer=vec2(.58+ground.x*.116+wind.x,ground.y*.184+advection.y);
   vec3 high=texture2D(sky,uv+curl*vec2(.025,.06)*h).rgb;
   vec3 low=texture2D(sky,layer).rgb;
   float band=smoothstep(-.02,.28,v.y);
   float weight=band*(.31+storm*.20+.50*curl);
   vec3 col=mix(high,low,weight)*night;
   col+=curl*band*vec3(.065,.075,.096);
   float light=smoothstep(0.,.38,daylight);
   col=mix(col*vec3(.79,.82,.89),col,light);
   col+=vec3(.046,.029,.022)*(1.-band)*(1.-light);
   vec3 haze=mix(vec3(.335,.414,.531)*night,vec3(.685,.78,.88),light);
   col=mix(col,haze,1.-smoothstep(-.038,.098,v.y));
   if(urban>.5&&elevation<.305){
    // Distant buildings have a slower angular motion than nearby blocks.
    // Sample the same angular range in the mirrors and on wet pavement.
    float route=mod(distanceRun,3456.);
    float local=sin(route*.00181805-.27);
    float skyline=.092+.021*local;
    float park=smoothstep(2792.,2960.,route)*(1.-smoothstep(3290.,3456.,route));
    float y=(elevation+skyline+park*.181)*3.019;
    if(y<.993){
     float pan=.483+angle*.955+sin(route*.0036361)*.059+lateral*.00069;
     vec4 city=texture2D(blocks,vec2(pan,max(.008,y)));
     float lum=max(city.r,max(city.g,city.b));
     vec3 silhouette=city.rgb*(.69+.49*smoothstep(.314,.727,lum));
     silhouette*=night+.128+.387*light;
     silhouette+=max(city.rgb-vec3(.374,.391,.4),vec3(0.))*.794*(1.-light);
     float air=.147+.251*light+.28*storm+.132*(1.-smoothstep(.07,.231,elevation));
     col=mix(col,mix(silhouette,haze,air),city.a*(1.-smoothstep(.932,.99,y)));
    }
   }
   gl_FragColor=vec4(mix(col,vec3(.45,.535,.608),mist*.87+storm*.115),1.);
  }`
 }))
 sky.frustumCulled=false
 // Defer the expensive cloud layers until walls and pavement have
 // written depth. The sky then fills only uncovered pixels, before cars.
 if(u.towers){
  sky.material.transparent=true
  sky.material.blending=T.NoBlending
  sky.renderOrder=1
 }else sky.renderOrder=-300
 return sky
}

// Reuse the same vertex buffers with a compact index list beyond 100 m.
// Retain lamps, tunnel mouths, markings and tower silhouettes.
export function farIndex(mesh){
 const near=mesh.geometry,idx=near.index.array,p=near.attributes.position.array,k=near.attributes.shade.array
 const far=new T.BufferGeometry(),out=[]
 for(const name of Object.keys(near.attributes))far.setAttribute(name,near.attributes[name])
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3,id=k[idx[i]*4+3]
  if(id!==1&&id!==12&&id!==50&&id!==16){
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
   const area=(y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2
   // Thin poles, cantilever arms and bridge supports carry visible lights.
   // Preserve long edges and the actual streetlight housing at every LOD.
   const arm=p[a+1]>7.4&&p[a+1]<8.55&&Math.abs(p[a])<9.5
   if(!arm&&area<.76&&Math.max(x*x+y*y+z*z,u*u+v*v+w*w)<10)continue
  }
  out.push(idx[i],idx[i+1],idx[i+2])
 }
 far.setIndex(out)
 mesh.userData.near=near;mesh.userData.far=far
}
