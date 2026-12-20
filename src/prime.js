import * as T from 'three'
const isDebris=o=>o.name==='瓦木与烟尘'||o.name.startsWith('山崩')||o.name.startsWith('岁逆')
// Low quality removes the shadow pass. The WebGL program key also changes
// on objects which have not yet come into view. Submit those programs as
// one batch while the player has settings open. Unlike primeSpells(), this
// pass never draws or alters visibility, live instance counts or uniforms.
export function primeLighting(renderer,camera,scene){
 const original=renderer.getRenderTarget()
 const tiny=new T.WebGLRenderTarget(1,1)
 const variants=new T.Group(),seen=new Set(),first=new Map()
 function add(o,shared=false){
   const m=o.material
   if(!m||Array.isArray(m)||!o.geometry)return
   const lit=m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.lights
   if(!shared&&!lit&&!(m.transparent&&m.side===T.DoubleSide&&!m.forceSinglePass))return
   // Hull and anchor use the same material with different vertex layouts.
   const layout=m.id*8+(o.isInstancedMesh?1:0)+(o.instanceColor?2:0)+(o.isSkinnedMesh?4:0)
   if(seen.has(layout))return
   seen.add(layout)
   variants.children.push(o)
 }
 scene.traverse(o=>{
   if(isDebris(o)||o.userData.primeLighting)o.traverse(add)
   const m=o.material
   if(!m||Array.isArray(m)||!o.geometry)return
   const other=first.get(m)
   if(!other)first.set(m,o)
   else if(!!other.isInstancedMesh!==!!o.isInstancedMesh){
     add(other,true);add(o,true)
   }
 })
 try{
   renderer.setRenderTarget(tiny)
   renderer.compile(variants,camera,scene)
 }finally{
   renderer.setRenderTarget(original)
   tiny.dispose()
 }
}

// Compile against the same lights, colour space and depth mode as the HDR
// scene. Prime each ability's vertex layout in a tiny target. No spell is
// cast here, no gravity step is taken, and no world object is reparented.
export async function primeSpells(renderer,camera,scene,api,group,...landmarks){
 const original=renderer.getRenderTarget(),tiny=new T.WebGLRenderTarget(6,6,{
   depthTexture:new T.DepthTexture(6,6),type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const sample=new T.Scene(),restore=[]
 sample.fog=scene.fog;sample.matrixWorldAutoUpdate=false
 const seen=new Set()
 function add(o,full=false){
   if(!o.material||!o.geometry||seen.has(o.material)||Array.isArray(o.material)||o.isSkinnedMesh)return
   const g=o.geometry
   if(!g.attributes.position?.count||!full&&!o.material.isShaderMaterial&&!o.isInstancedMesh&&o.parent!==group)return
   seen.add(o.material)
   const undo=[o,o.visible,o.frustumCulled,o.count,g.instanceCount,g.drawRange.count,o.castShadow,o.boundingSphere]
   restore.push(undo)
   sample.children.push(o)
   o.visible=true;o.frustumCulled=false;o.castShadow=full&&o.castShadow
   if(o.isInstancedMesh)o.count=Math.min(1,o.instanceMatrix.count)
   if(g.isInstancedBufferGeometry)g.instanceCount=1
   g.drawRange.count=Math.min(g.drawRange.count,48)
 }
 scene.children.forEach(o=>{if(o.isLight)sample.children.push(o)})
 group.traverse(add)
 for(const branch of landmarks)branch.traverse(o=>add(o,true))
 scene.traverse(o=>{if(isDebris(o))o.traverse(add)})
 const shadow=renderer.shadowMap.needsUpdate
 const shadows=sample.children.filter(c=>c.isLight&&c.shadow&&c.castShadow).map(light=>[light.shadow,light.shadow.needsUpdate])
 const aerial=camera.clone()
 aerial.position.set(0,385,15);aerial.updateMatrixWorld()
 try{
   renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(tiny)
   for(const [map] of shadows)map.needsUpdate=true
   await renderer.compileAsync(sample,camera)
   renderer.render(sample,camera)
   // A real depth texture avoids a second cold compile the first time
   // flight, a lift or the map activates the two aerial fog passes.
   api.renderClouds(renderer,tiny,aerial)
 }finally{
   for(let i=restore.length-1;i>=0;i--){
     const [o,vis,cull,n,inst,range,cast,bounds]=restore[i]
     o.visible=vis;o.frustumCulled=cull;o.castShadow=cast
     // Sorting the one-instance warm-up can cache a tiny bounding sphere.
     // Retain the full-world bounds or let the first real draw compute them.
     if(o.isInstancedMesh){o.count=n;o.boundingSphere=bounds}
     if(o.geometry.isInstancedBufferGeometry)o.geometry.instanceCount=inst
     o.geometry.drawRange.count=range
   }
   for(const [map,was] of shadows)map.needsUpdate=was
   renderer.setRenderTarget(original);renderer.shadowMap.needsUpdate=shadow
   tiny.dispose()
 }
}
