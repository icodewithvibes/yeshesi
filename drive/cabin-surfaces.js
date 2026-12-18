import * as T from './three.js'

// The swatches share dimensions and wrapping. Array layers retain their
// own mip chains, so leather cannot bleed into chrome on a distant part.
export function trimArray(cabin,swatch){
 const types=['weave','brushed','grip','hide','walnut','ceramic']
 const bytes=new Uint8Array(256*256*4*types.length)
 cabin.trimMaps=Object.fromEntries(types.map((key,i)=>{
  const m=swatch(key,bytes,i)
  m.userData.layer=i+1
  return [key,m]
 }))
 const layers=new T.DataArrayTexture(bytes,256,256,types.length)
 layers.wrapS=layers.wrapT=T.RepeatWrapping
 layers.minFilter=T.LinearMipmapLinearFilter;layers.magFilter=T.LinearFilter
 layers.generateMipmaps=true;layers.colorSpace=T.SRGBColorSpace
 layers.anisotropy=2;layers.needsUpdate=true
 return layers
}

// Preserve Three's Phong light calculation. Replace the individual material
// uniforms with attributes that are constant across each panel. Gauges,
// moving hands, mirrors and the custom paint program stay on separate draws.
export function trimSurface(cabin){
 const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true})
 const leather=cabin.seatMaterial?.color||new T.Color(0xffffff)
 mat.onBeforeCompile=shader=>{
  shader.uniforms.finishes={value:cabin.trimArray}
  shader.uniforms.upholstery={value:leather}
  shader.vertexShader=`
   attribute vec2 coating;
   attribute vec4 highlight;
   varying vec4 vGrain,vSpec;
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   vSpec=highlight;
   vGrain=vec4(uv,coating);
   #include <begin_vertex>`)
  shader.fragmentShader=`
   uniform highp sampler2DArray finishes;
   uniform vec3 upholstery;
   varying vec4 vGrain,vSpec;
  `+shader.fragmentShader
   .replace('#include <map_fragment>',`
    if(vGrain.z>.5)diffuseColor.rgb*=texture(finishes,vec3(vGrain.xy,vGrain.z-1.)).rgb;
    if(vGrain.w>.5)diffuseColor.rgb*=upholstery;`)
   .replace('#include <lights_phong_fragment>',T.ShaderChunk.lights_phong_fragment
    .replace('= specular;','= vSpec.rgb;')
    .replace('= shininess;','= max(1.,vSpec.a*255.);'))
   .replace('#include <opaque_fragment>',`
    if(vSpec.a<.001)outgoingLight=diffuseColor.rgb;
    #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=> 'yeshesi-cabin'
 return {material:mat,seat:cabin.seatMaterial}
}

export function groupFinishes(parts,surface){
 const join=[],layers=[]
 for(const [mat,pieces] of parts){
  if(mat.transparent||mat.map&&!mat.map.userData.layer||!mat.isMeshPhongMaterial&&!mat.isMeshBasicMaterial)continue
  const count=pieces.reduce((n,p)=>n+p.attributes.position.count,0)
  layers.push({mat,count})
  join.push(...pieces)
  parts.delete(mat)
 }
 if(join.length)parts.set(surface.material,join)
 return layers
}
export function paintFinishes(geometry,layers,seat){
 const count=geometry.attributes.position.count
 const ao=geometry.attributes.color?.array
 const tone=new Uint16Array(count*3),spec=new Uint16Array(count*4),layer=new Uint8Array(count*2)
 let i=0
 for(const {mat,count:n} of layers){
  const c=mat.color,gloss=mat.specular,seatPanel=mat===seat
  const coat=mat.map?.userData.layer||0
  const r=Math.round(65535*(gloss?.r||0)),g=Math.round(65535*(gloss?.g||0)),b=Math.round(65535*(gloss?.b||0))
  const shine=Math.min(65535,Math.round((mat.shininess||0)*257))
  const stop=i+n
  for(;i<stop;i++){
   const base=i*3,finish=i*4,scale=ao&&gloss?ao[base]*257:65535
   tone[base]=Math.round(scale*(seatPanel?1:c.r))
   tone[base+1]=Math.round(scale*(seatPanel?1:c.g))
   tone[base+2]=Math.round(scale*(seatPanel?1:c.b))
   spec[finish]=r;spec[finish+1]=g;spec[finish+2]=b;spec[finish+3]=shine
   layer[i*2]=coat;layer[i*2+1]=+seatPanel
  }
 }
 geometry.setAttribute('coating',new T.BufferAttribute(layer,2))
 geometry.setAttribute('color',new T.BufferAttribute(tone,3,true))
 geometry.setAttribute('highlight',new T.BufferAttribute(spec,4,true))
}
