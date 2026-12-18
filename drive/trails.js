import * as T from './three.js'
import {clamp} from './sim.js'
// Tyre contacts are sampled in road coordinates. Particles stay in the air
// after the car changes direction. Two bounded buffers, two draw calls.
export class Trails{
 constructor(scene,noise){
  this.puffs=[];this.lines=[];this.emit=0;this.mark=0
  const attrib=(g,key,n,size)=>{const a=new T.BufferAttribute(new Float32Array(n*size),size);a.setUsage(T.DynamicDrawUsage);g.setAttribute(key,a);return a}
  const g=new T.BufferGeometry()
  this.p=attrib(g,'position',168,3);this.q=attrib(g,'phase',168,3)
  const u=this.u={grit:{value:noise},cloud:{value:new T.Color()},cap:{value:160},height:{value:1},clock:{value:0}}
  const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
   vertexShader:`attribute vec3 phase;varying mediump vec4 life;uniform float height,cap,clock;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float a=phase.z+clock*.43;
    life=vec4(cos(a),sin(a),phase.z,phase.y*smoothstep(.25,1.4,-p.z));
    gl_PointSize=clamp(height*phase.x/max(.2,-p.z),1.,cap);
   }`,
   fragmentShader:`varying mediump vec4 life;uniform vec3 cloud;uniform float clock;uniform sampler2D grit;
   void main(){
    mediump vec2 uv=mat2(life.x,life.y,-life.y,life.x)*(gl_PointCoord-.5);
    mediump float n=texture2D(grit,uv*.35+vec2(life.z,clock*.1)).r;
    mediump float f=texture2D(grit,uv*.72+vec2(clock*.09,life.z)).r;
    mediump float mask=1.-smoothstep(.03,.51,length(uv)+.23*(n-.42)+.12*(f-.38));
    gl_FragColor=vec4(cloud*(.76+.34*n+.22*uv.y),mask*mask*life.w*(.34+n+f));}`})
  const dots=this.dots=new T.Points(g,mat);dots.frustumCulled=false;dots.renderOrder=1100;scene.add(dots)
  const r=new T.BufferGeometry()
  this.path=attrib(r,'position',6*340,3);this.uv=attrib(r,'tread',6*340,3)
  const rubber=this.rubber=new T.Mesh(r,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`attribute vec3 tread; varying vec3 st;
    void main(){st=tread;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 st;uniform sampler2D grit;
   void main(){float k=texture2D(grit,st.xy*vec2(.41,.22)).r;
    float edge=smoothstep(.0,.12,min(st.x,1.-st.x));
    float ridge=smoothstep(.62,.97,cos(25.13*st.x));
    gl_FragColor=vec4(.015,.017,.023,st.z*edge*(.56+.74*k-.32*ridge));}`}))
  rubber.frustumCulled=false;rubber.renderOrder=1080;scene.add(rubber)
  this.hide()
 }
 hide(){this.dots.visible=this.rubber.visible=false}
 draw(d,menu,preview,cfg,dt,t,height,tone,axle,width,cheap){
  if(this.menu!==menu||d.age<this.last||this.car!==cfg.car||Math.abs(this.prevS-d.s)>20){
   this.lines.length=this.puffs.length=0;this.old=null
  }
  this.prevS=d.s;this.last=d.age;this.menu=menu;this.car=cfg.car
  const s=menu?0:d.s,angle=menu?0:d.yaw+d.spin
  const wet=[0,.45,.78,.18,.96][cfg.wet]
  const stress=menu?+!!preview:clamp(d.slip*.96+Math.abs(d.spinRate)*.25+Math.abs(d.spin)*1.26+Math.max(0,d.brake-.56)*2.1+Math.max(0,Math.abs(d.lat)-5)*.08)*clamp(d.v/9)
  const scale=cfg.plume/100
  this.u.clock.value=t;this.u.height.value=height;this.u.cloud.value.copy(tone)
  this.emit-=dt;this.mark-=dt
  const rubber=!menu&&stress>.21
  if(!rubber)this.old=null
  if(stress>.08){
   const emit=cfg.cloud&&this.emit<=0,mark=rubber&&this.mark<=0
   if(mark||emit){
    const pair=[]
    for(const side of [-1,1]){
     const x=d.x+side*width*Math.cos(angle)-axle*Math.sin(angle)
     const z=s-axle*Math.cos(angle)-side*width*Math.sin(angle)
     if(emit){
      const count=cheap?1:cfg.cloud
      for(let n=0;n<count;n++){
       const life=(.82+Math.random()*.96)*scale
       this.puffs.push({x,z,y:.12+Math.random()*.21,life,age:0,seed:Math.random()*15,
        vx:(menu?0:d.lat*.28)+side*(.38+Math.random()*.72),vy:.31+Math.random()*.48,
        vz:menu?-1.25-Math.random():d.v*(.1+Math.random()*.27),
        weight:stress*(menu?.76:1-.4*wet)*(.129+.079*cfg.cloud)})
      }
     }
     if(mark){
      const last=this.old?.[pair.length],point={x,z}
      if(last&&Math.hypot(x-last.x,z-last.z)<6)this.lines.push({a:last,b:point,life:0,k:stress*(.79-wet*.37)})
      pair.push(point)
     }
    }
    if(emit)this.emit=cheap?.037:.024
    if(mark){this.old=pair;this.mark=.022}
   }
  }
  if(this.puffs.length>168)this.puffs.splice(0,this.puffs.length-168)
  if(this.lines.length>340)this.lines.splice(0,this.lines.length-340)
  // Several overlapping slides can cover the same pixels dozens of
  // times. Preserve the plume, cap each puff's area near the camera.
  this.u.cap.value=height*(menu?.46:cheap?clamp(1.36/Math.sqrt(this.puffs.length+1),.162,.32):.46)
  let n=0
  for(let a of this.puffs){
   a.age+=dt;const f=a.age/a.life
   if(f>=.91||s-a.z>25)continue
   this.puffs[n]=a
   a.vx+=dt*(Math.sin(t*4+a.seed)*1.38-a.vx*1.24);a.vz*=Math.exp(-1.74*dt)
   a.x+=a.vx*dt;a.y+=dt*(a.vy+.66*f);a.z+=a.vz*dt
   this.p.setXYZ(n,a.x,a.y,s-a.z)
   this.q.setXYZ(n++,scale*(.29+2.07*Math.sqrt(f)),a.weight*(1-f)**2.1*clamp(a.age*20),a.seed)
  }
  this.puffs.length=n
  if(n){this.upload(this.p,n);this.upload(this.q,n);this.dots.geometry.setDrawRange(0,n);this.dots.visible=true}
  n=0
  for(let l of this.lines){
   l.life+=dt
   if(l.life>=18||s-l.b.z>120)continue
   this.lines[n]=l
   const dx=l.b.x-l.a.x,dz=l.b.z-l.a.z,k=.147/Math.max(.01,Math.hypot(dx,dz))
   for(let j=0;j<6;j++){
    const v=j===1||j===2||j===4?1:-1,p=j===2||j===4||j===5?l.b:l.a
    this.path.setXYZ(n*6+j,p.x+v*dz*k,.022,s-p.z+v*dx*k)
    this.uv.setXYZ(n*6+j,(v+1)*.5,p.z,l.k*clamp((18-l.life)*.19))
   }
   n++
  }
  this.lines.length=n
  if(n){this.upload(this.path,n*6);this.upload(this.uv,n*6);this.rubber.geometry.setDrawRange(0,n*6);this.rubber.visible=true}
 }
 upload(a,n){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
}
