import * as T from './three.js'
import {survey,segments,step,sample,at,distance,halfWidth} from './autodromo.js'
import {bakeShadows,trackLight,parkUV} from './circuit-light.js'
import {Batch} from './mesh.js'
import {clamp,mod,random} from './sim.js'

// Each panel is placed in 3D. Signs, braking boards and pit numbers share
// one atlas, and the seats and garage interiors share a second.
function signage(){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1536
 const c=canvas.getContext('2d')
 c.fillStyle='#202434';c.fillRect(0,0,2048,1536)
 for(let i=0;i<4;i++){
  c.save();c.translate(0,192*i)
  c.fillStyle=['#071927','#e8edf1','#193a62','#aa0b23'][i];c.fillRect(0,0,2048,192)
  c.textAlign='center';c.textBaseline='middle';c.font='italic 900 135px Arial';c.letterSpacing=i===3?'-5px':'17px'
  c.fillStyle=i===1?'#142132':'#fff'
  c.fillText(['AUTODROMO  MONZA','MONZA   •   ITALIA','PARCO  DI  MONZA','YesHesi           YesHesi'][i],1024,101,1830)
  for(let j=0;j<3;j++){
   c.fillStyle=['#128265','#fff','#d72838'][j]
   if(i!==3)c.fillRect(2012-13*j,0,13,192)
   if(!i)c.fillRect(46+j*13,0,13,192)
  }
  c.restore()
 }
 c.fillStyle='#f6f5f4';c.fillRect(0,768,2048,256)
 c.font='italic 1000 197px Arial';c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<4;i++){
  c.fillStyle='#171820';c.fillText([200,150,100,50][i],256+i*512,905)
 }
 for(let j=0;j<2;j++)for(let i=0;i<8;i++){
  c.fillStyle='#e8edf3';c.font='700 142px Arial';c.fillText((1+i+8*j).toString().padStart(2,'0'),128+i*256,1152+256*j)
 }
 const t=new T.CanvasTexture(canvas);t.anisotropy=4
 return t
}
const shader=(r,u)=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{
 asphalt:r.U.road,grain:r.U.grainWall,rough:r.U.grainRoad,park:r.U.forest,stands:u.seats,signs:u.signs,
 lights:u.lights,wind:u.clock,shadowField:u.shadowField
},vertexShader:`attribute vec4 shade;
 varying vec4 color;varying vec3 W,N;varying vec2 tc;uniform float wind;
 void main(){
  color=shade;tc=uv;W=position;N=normal;
  if(shade.a>=4.&&shade.a<=6.)W.x+=.084*uv.y*sin(1.64*wind+.72*position.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,fragmentShader:`${trackLight}${parkUV}
 varying vec4 color;varying vec3 W,N;varying vec2 tc;
 uniform sampler2D asphalt,grain,rough,park,stands,signs;
 uniform float lights,wind;
 void main(){
  float k=color.a;
  vec3 col=color.rgb;
  vec3 V=cameraPosition-W;
  float d=length(V);
  vec3 n=normalize(N);if(dot(V,n)<0.)n=-n;
  vec3 sun=normalize(sunDirection);
  float direct=max(0.,dot(n,sun));
  if(k==1.){
    // Use the measured path coordinate for the rubbered-in line and
    // stagger the aggregate in world space so it never skews on a bend.
    vec2 uv=W.xz;
    float m=texture2D(asphalt,uv*.061).r;
    float grit=texture2D(rough,uv*.458).r;
    float worn=texture2D(grain,uv*.14+uv.yx*.021).r;
    float tyre=abs(abs(tc.x+.11*(worn-.5))-.837);
    float streak=(1.-smoothstep(.098,.51,tyre))*.118+(1.-smoothstep(.83,2.16,abs(tc.x)))*.086;
    vec3 paving=vec3(.294,.301,.322)*(.324+1.07*m+.346*grit+.212*worn);
    float sheen=pow(max(0.,dot(normalize(V),reflect(-sun,n))),19.);
    paving+=vec3(.173,.146,.107)*sheen+smoothstep(0.,420.,d)*.126;
    col=paving*(1.-streak)*color.r;
  }else if(k==2.||k==3.){
    float m=texture2D(grain,W.xz*.066).r;
    float b=texture2D(asphalt,W.xz*.31).r;
    float a=texture2D(rough,W.xz*.731).b;
    col*=.325+.52*m+.39*b+.176*a;
    float patchTone=texture2D(grain,W.xz*.013).g;
    col*=.81+.28*patchTone;
    if(k==2.)col*=.911+.089*smoothstep(.38,.45,fract(tc.y*.17));
    else col*=.917+.083*cos(tc.x*6.28);
  }else if(k>=4.&&k<=6.){
    if(d<6.8)discard;
    vec2 q=parkUV(k,tc);
    vec4 tree=texture2D(park,q);
    if(tree.a<.43)discard;
    col=tree.rgb*(.566+.584*tc.y)*color.rgb;
  }else if(k>=7.&&k<=9.){
    vec2 uv=vec2(tc.x,(tc.y*.956+.02+(9.-k))/3.);
    vec3 tex=texture2D(stands,uv).rgb;
    col=tex*color.rgb*(k==9.?.85:1.);
  }else if(k==10.){
    vec3 refl=reflect(-normalize(V),n);
    float band=step(.931,fract(tc.x*1.29));
    col=mix(vec3(.059,.091,.126),vec3(.32,.416,.49),smoothstep(-.24,.26,refl.y));
    col+=.084*sin(floor(tc.x*1.29)*31.);
    col=mix(col,vec3(.099,.132,.17),band);
    col+=.45*pow(max(0.,dot(refl,sun)),86.);
  }else if(k==11.){
    vec2 g=vec2(tc.x+tc.y,tc.x-tc.y)*7.;
    float f=min(.365,max(fwidth(g.x),fwidth(g.y)));
    vec2 cells=abs(fract(g)-.5);
    float net=smoothstep(.477-f*.15,.499,min(.5,max(cells.x,cells.y)));
    if(net<.5||d>88.)discard;
    col=vec3(.212,.228,.237);
  }else if(k==12.){
    col*=.523+texture2D(grain,W.xz*.39+vec2(0.,tc.y*.5)).r;
    col*=.392+.293*smoothstep(0.,.68,tc.y)+.207*direct;
  }else if(k==13.){
    col=texture2D(signs,tc).rgb*(.738+.184*direct);
  }else if(k==14.){
    vec2 uv=vec2(tc.x*5.,tc.y*2.);
    float circle=length(fract(uv)-.5);
    float on=1.-step(lights,floor(uv.x));
    float dot=1.-smoothstep(.306,.38,circle);
    col=vec3(.021,.026,.034)+vec3(.142,.023,.026)*dot+on*dot*vec3(1.22,.093,.034);
    col+=on*vec3(.38,.012,.013)*(1.-smoothstep(.14,.655,circle));
  }else if(k==15.){
    float m=texture2D(asphalt,W.xz*.336).r;
    col*=.676+.529*m;
  }else if(k==16.){
    float m=texture2D(asphalt,W.xz*.193).g;
    col*=.55+.94*m;
  }else if(k==17.){
    float corr=sin(tc.y*13.);
    col*=.691+.161*direct+.24*corr;
  }else col*=.639+.154*max(0.,n.y)+direct*.452;
  if((k>=1.&&k<=3.)||k==12.||k==15.||k==16.){
    float cover=shelter(W);
    // Keep diffuse skylight under trees. The driver sees one continuous
    // band of shade across the racing line, striping and grass.
    col*=mix(vec3(1.068,1.047,1.012),vec3(.498,.575,.664),cover);
   }
   gl_FragColor=vec4(mix(col,vec3(.709,.792,.873),smoothstep(59.,442.,d)*.982),1.);
 }`})

const steel=0x747e86,concrete=0xafb0af,white=0xf3f2ea,green=0x197c5c,dark=0x20252b,red=0xbf2632
const grid=[-8,-16,-24,-32,-40,-48,-56,-64,-72,-80,-88,-96,-104,-112,-120,-128,-136,-144,-152,-160]
const braking=[621,1843,2256,2578,3645,4842]
function panel(b,a,c,d,e,x1=0,y1=0,x2=1,y2=1){
 const start=b.uv.length
 b.quad(a,c,d,e,white,13)
 b.uv.splice(start,8,x1,1-y2,x2,1-y2,x2,1-y1,x1,1-y1)
}
function gate(b,p,row){
 const pole=(x,y,z=0)=>at(p,x,y,z)
 for(const s of [-1,1]){
  const x=(s===1?Math.max(8.4,p.right):Math.max(10,p.left))*s
  for(const z of [-.11,1.06])b.bar(pole(x,0,z),pole(x,7,z),.136,steel)
  b.bar(pole(x,6.36),pole(0,6.36),.167,steel)
  b.bar(pole(x,6.36,1),pole(0,6.36,1),.167,steel)
 }
 const w=10.441
 panel(b,pole(-w,5.54,-.248),pole(w,5.54,-.248),pole(w,7.54,-.248),pole(-w,7.54,-.248),0,row/8,1,(row+1)/8)
 b.quad(pole(-w,5.54,-.231),pole(w,5.54,-.231),pole(w,5.54,1.224),pole(-w,5.54,1.224),dark)
 for(let x=-10;x<=10;x+=2)b.bar(pole(x,5.58,1.114),pole(x+.95,7.51,1.114),.072,steel)
 if(!row){
  b.quad(pole(-1.74,3.995,-.101),pole(1.74,3.995,-.101),pole(1.74,5.49,-.101),pole(-1.74,5.49,-.101),dark)
  b.quad(pole(-1.681,4.074,-.122),pole(1.681,4.074,-.122),pole(1.681,5.43,-.122),pole(-1.681,5.43,-.122),white,14)
  for(const s of [-1,1])b.bar(pole(s*1.51,4.273),pole(s*1.51,5.61),.066,steel)
 }
}
function furniture(b){
 for(const [s,row] of [[33,0],[464,1],[1655,2],[3482,3],[4681,2],[5528,1]])gate(b,sample(s),row)
 for(const [i,s] of grid.entries()){
  const p=sample(s),x=i%2===0?-2.74:2.74
  const mark=(w,z,d,c,y=.016)=>{
   const q=(u,v)=>at(p,x+u,y,z+v)
   b.quad(q(-w/2,0),q(w/2,0),q(w/2,d),q(-w/2,d),c,15)
  }
  mark(2.95,2.86,.135,white)
  mark(2.3,1.69,.079,0xf4cf55)
  for(const side of [-1,1]){
   const q=(a,v)=>at(p,x+side*1.48+a,.017,v)
   b.quad(q(-.063,.89),q(.063,.89),q(.063,2.98),q(-.063,2.98),white,15)
  }
 }
 const p=sample(0)
 for(let j=0;j<3;j++)for(let i=-15;i<15;i++){
  const q=(x,d)=>at(p,x*.42,.017,d*.42)
  b.quad(q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1),(i+j)%2?white:0x1d2022,15)
 }
 for(const s of braking)for(let k=0;k<4;k++)for(const side of [-1,1]){
  const p=sample(s-200+50*k)
  const x=side*(Math.min(9.45,side>0?p.right:p.left)-.92)
  const q=(u,y)=>at(p,x+u,y)
  b.bar(q(0,0),q(0,1.68),.061,dark)
  panel(b,q(-1.12,.827),q(1.12,.827),q(1.12,1.947),q(-1.12,1.947),k*.25,.5,(k+1)*.25,2/3)
 }
}

// Project the whole cross section through the same banking transform
// used for the tyre contact patches. Split at short intervals so the
// test for visibility can skip entire bends in a single operation.
function sector(b,path,start,end,rng){
 function tint(v){const t=clamp(Math.round(v*255),0,255);return t*65793}
 const pAt=(p,side,w,y=0)=>at(p,side*w,y+p.bank*side*Math.max(0,w-9))
 for(let i=start;i<end;i++){
  const p=path[i],q=path[(i+1)%segments]
  const u=p.u,dist=distance(u,0),pit=Math.abs(dist)<305
  const line=Math.abs(p.lane)
  const h=halfWidth
  const stripe=(x,y,a,v,c,k=0)=>b.quad(at(p,x,y),at(p,a,v),at(q,a,v),at(q,x,y),c,k)
  const mark=b.uv.length
  const darken=pit?.925:((.86+.14*clamp(.5+Math.sin(p.u*.067)*.58+Math.sin(p.u*.26)*.33))*(p.run>.45?1.057:1))
  stripe(-h,0,h,0,tint(darken),1)
  b.uv.splice(mark,8,-h-p.line,0,h-p.line,0,h-q.line,0,-h-q.line,0)
  for(let s of [-1,1]){
   const k=s>0?'right':'left',w=p[k],v=q[k]
   const side=(x,y,a,z,c,kind=0)=>stripe(s*x,y,s*a,z,c,kind)
   const band=(x,y,xx,yy,x2,x3,c,kind=0)=>{
    const ix=b.uv.length
    b.quad(pAt(p,s,x,y),pAt(p,s,xx,yy),pAt(q,s,x3,yy),pAt(q,s,x2,y),c,kind)
    if(kind===2||kind===3)b.uv.splice(ix,8,x,u,xx,u,x3,u+step,x2,u+step)
    if(kind===11)b.uv.splice(ix,8,0,y,0,yy,step,yy,step,y)
   }
   side(6.24,.009,6.398,.009,0xffffff,15)
   if(s===p.paint){
    side(h,.003,7.452,.061,i%3===2?red:i%3===1?white:green,15)
    side(7.452,.062,7.631,.016,i%2?concrete:0x898984,15)
    side(7.63,.015,8.492,0,green,15)
    if(p.kerb===s&&line>2.43&&i%2===0)side(7.571,.061,7.856,.075,0xe6b022,15)
   }else{
    side(h,0,6.85,0,0x73757b,16)
    side(6.85,0,8.49,0,pit?0x366f5a:p.run>.68?0x3a836e:0x596d39,pit?15:p.run>.68?15:2)
   }
   const outside=s!==p.kerb
   const gravel=p.run>.56&&outside
   const field=pit?0x727476:gravel?0xab9988:0x566e39
   const verge=Math.min(w,9.916),vergeEnd=Math.min(v,9.916)
   band(8.44,-.006,verge,.001,8.44,vergeEnd,p.run>.47?green:field,p.run>.47?15:pit?16:2)
   band(verge,.001,w+.125,.009,vergeEnd,v+.125,field,pit?16:gravel?3:2)
   band(w,-.078,w+25,-.618,v,v+25,pit?0x54555a:0x607744,pit?16:2)
   const color=pit?0xacb2b3:p.run>.58?(i%14>=7?0x255b45:0xe3e1de):0x8a9392
   band(w,-.048,w,1.085,v,v,color,pit||p.run>.58?12:17)
   band(w,1.085,w+.22,1.085,v,v+.22,0xe3e3df)
   band(w+.14,1.085,w+.14,3.39,v+.14,v+.14,steel,11)
   for(const y of [1.21,3.32])band(w+.11,y,w+.11,y+.034,v+.11,v+.11,0x4a5254)
   if(i%2===0){
    const arm=(y,x)=>pAt(p,s,w+x,y)
    b.bar(arm(.64,.12),arm(3.4,.12),.046,0x596268,0,4)
    b.bar(arm(3.4,.12),arm(3.89,-.287),.044,steel,0,4)
   }
   if(i%7===0&&Math.abs((w-v))<.019&&((i%28===0&&p.run<.05)||pit)){
    const x=w-.033,A=(z,y)=>at(p,x*s,y,z)
    const row=pit&&s===1?1:i%3+1
    panel(b,A(s*5.96,.013),A(s*-5.96,.013),A(s*-5.96,1.05),A(s*5.96,1.05),0,row/8,1,(row+1)/8)
   }
   if(pit&&s===1){
    // Fenced pit lane, marker stripe, and separate fast lane.
    side(8.47,-.022,23.831,-.022,0x717272,16)
    side(11.732,.025,11.94,.025,white,15)
    side(16.62,.025,17.43,.025,0x007561,15)
    side(17.43,.025,17.657,.025,white,15)
    if(i%3===0)side(16.56,.02,22.61,.02,white,15)
   }
   if(pit||Math.abs(dist)<319)continue
   const viewing=(u>382&&u<581||u>1654&&u<1822||u>3452&&u<3616||u>4698&&u<4821)&&s===-1
   if(viewing)continue
   if(i%2!==0)continue
   // Keep a whole crown clear of both arms of a chicane. Checking only
   // the normal at the trunk misses the opposite run-off on a hairpin.
   if(p.radius<48&&s===Math.sign(p.bend))continue
   const size=10.15+rng()*12.74,kind=i%10<4?4:i%10>6?6:5
   const dx=s*(w+10.86+rng()*9.6),wide=size*(kind===4?.473:kind===5?.573:.256)
   const tx=p.x+p.c*dx,tz=p.z+p.s*dx
   let clear=true
   for(let j=-58;j<=58;j+=2){
    const a=path[mod(i+j,segments)],rx=tx-a.x,rz=tz-a.z
    const verge=rx*a.c+rz*a.s>0?a.right:a.left
    const reach=verge+wide*.783
    if(rx*rx+rz*rz<reach*reach){clear=false;break}
   }
   if(!clear)continue
   for(let j=0;j<3;j++){
    const theta=Math.PI*.46*j+rng()*.18
    const P=(x,y)=>at(p,dx+(j===2?s*6.57:0)+x*Math.cos(theta),y+p.bank*dx,Math.sin(theta)*x)
    if(j===2)b.quad(P(-12,-5.132),P(12,-5.132),P(12,size*.469),P(-12,size*.469),0x778582,4)
    else b.quad(P(-wide,-.85),P(wide,-.85),P(wide,size),P(-wide,size),tint(.692+rng()*.244),kind)
   }
  }
 }
}
function terrace(b,p,s,offset,span,level,seed){
 const half=span*.5
 const P=(z,y,x=0)=>at(p,(offset+x)*s,y+p.bank*s*(offset+x),z)
 const band=(x,y,v,w,c,k=0)=>b.quad(P(-half,y,x),P(half,y,x),P(half,w,v),P(-half,w,v),c,k)
 const post=(a,c,r,col=steel)=>b.bar(P(...a),P(...c),r,col,0,5)
 band(0,-.92,0,level,0x7a7c7e,12)
 band(8.5,-1.08,8.5,level+6.64,0x575e69,12)
 for(let z of [-half,half]){
  b.quad(P(z,-1,0),P(z,-1,8.5),P(z,level+6.64,8.5),P(z,level,0),0x676b71,12)
  post([z,level,0],[z,level+6.74,8.5],.132,steel)
  post([z,level+.61,0],[z,level+7.32,8.5],.063,steel)
 }
 const tiles=seed%2?7:8
 for(let j=0;j<2;j++){
  const yy=level+j*3.25,xx=j*4.04
  const tier=j?7:tiles
  for(let row=0;row<5;row++){
   const x=xx+row*.808,y=yy+row*.65
   const uv=b.uv.length
   band(x,y,x+.47,y+.726,seed%3===0?0xced0da:0xe5e6e8,tier)
   b.uv.splice(uv,8,0,row*.2,1,row*.2,1,(row+1)*.2,0,(row+1)*.2)
   band(x+.47,y+.719,x+.82,y+.631,0x50535b)
  }
  band(xx-.121,yy-.11,xx-.121,yy+.416,0x272f39)
  for(const dy of [.071,.54,1.039])band(xx-.138,yy+dy,xx-.138,yy+dy+.063,0x999896)
  for(let z=-half;z<half;z+=4.07)post([z,yy,xx-.095],[z,yy+1.039,xx-.095],.034)
 }
 if(seed%4!==3){
  band(-2,level+8.04,11.03,level+10.413,0x6a6c73)
  band(-2,level+8.04,-2,level+8.508,0x919698)
  for(const z of [-half+.128,0,half-.127]){
   post([z,level+.02,6.47],[z,level+9.731,6.47],.103)
   post([z,level+8.131,-1.171],[z,level+9.68,6.47],.12,dark)
   post([z,level+8.18,-1.171],[z,level+8.193,6.47],.071,dark)
  }
 }
}
function garages(b,p,i){
 const P=(z,y,x=0)=>at(p,21.671+x,y+p.bank*21.671,z)
 const a=13.51
 const strip=(x,y,n,k,c,j=0,u=1,v=1)=>b.quad(P(-a,y,x),P(a,y,x),P(a,k,n),P(-a,k,n),c,j,u,v)
 strip(0,0,0,3.367,0xffffff,9)
 strip(-.218,3.367,-.218,4.209,0x101827)
 strip(-.235,4.074,-.235,4.28,0xc02025)
 strip(.42,4.278,.42,7.355,0x273e51,10,21)
 strip(-.291,4.249,.51,4.249,dark)
 strip(-.211,7.28,-.211,7.82,0xc3c5c7)
 strip(.08,7.82,.08,10.17,0x34414e,10,19)
 strip(-1.24,10.182,9.86,10.496,0xe7e7e8)
 strip(-1.24,10.187,-1.24,10.52,0x687379)
 for(const y of [4.48,4.792,5.15,8.104,8.927,9.216])strip(-.18,y,-.18,y+.074,0xb2bcc0)
 for(let j=0;j<7;j++){
  const z=-a+j*a/3
  b.bar(P(z,0,-.05),P(z,10.22,-.05),.096,concrete)
  if(j===6)continue
  const n=(i*6+j)%16,u=n%8*.125,v=2/3+Math.floor(n/8)/6
  const A=(x,y)=>P(z+2.25+x,3.706+y,-.259)
  panel(b,A(.414,-.32),A(-.414,-.32),A(-.414,.32),A(.414,.32),u,v,u+.125,v+1/6)
 }
}
function facilities(b){
 let seed=16
 for(let j=-10;j<=10;j++)garages(b,sample(j*26.84),j+10)
 for(const [start,end,x] of [[-283,248,16],[394,573,29.7],[1651,1823,32.13],[3456,3612,34.6],[4689,4812,31.8]]){
  for(let pos=start+17;pos<end;pos+=34.716)terrace(b,sample(pos),-1,x,34.81,1.87,seed++)
 }
}
export function parco(road,scene){
 const path=survey()
 const rng=random(781049)
 const load=name=>new T.TextureLoader().load(window.media?.['drive/'+name+'.webp']||'drive/'+name+'.webp')
 const u={shadowField:{value:null},clock:{value:0},lights:{value:0},seats:{value:load('grandstand')},signs:{value:signage()}}
 u.seats.value.anisotropy=4
 const mat=shader(road,u)
 const objects=[],casters=[]
 function put(b,start,span){
  const mesh=b.mesh(mat);mesh.frustumCulled=true;mesh.geometry.computeBoundingSphere();scene.add(mesh);casters.push(mesh)
  if(span)objects.push({mesh,start,span})
 }
 for(let start=0;start<segments;start+=48){
  const b=new Batch()
  sector(b,path,start,start+48,rng)
  put(b,(start+24)*step,24*step)
 }
 const stands=new Batch(),boards=new Batch()
 facilities(stands);furniture(boards)
 put(stands);put(boards)
 road.parkShade=bakeShadows(road,casters)
 u.shadowField.value=road.parkShade.texture
 casters.length=0
 return (r,elapsed,cheap)=>{
  u.lights.value=elapsed>=0?0:clamp(6-Math.ceil(-elapsed*1.62),0,5)
  u.clock.value=elapsed
  for(const item of objects){
   const d=distance(item.start,r.s)
   item.mesh.visible=Math.abs(d)<item.span+(cheap?356:504)
  }
 }
}
