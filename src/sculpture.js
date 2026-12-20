import * as T from 'three'
import {read} from './regalia'

// Fit imported GLBs identically to the measure in the Blender library.
const library=new Map()
export function sculpture(name){
  if(library.has(name))return library.get(name)
  const {p,n,uv,idx,material:maps}=read(name),geometry=new T.BufferGeometry()
  geometry.setIndex(new T.BufferAttribute(idx,1))
  geometry.setAttribute('position',new T.BufferAttribute(p.slice(),3))
  geometry.setAttribute('normal',new T.BufferAttribute(n,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.computeBoundingBox()
  const box=geometry.boundingBox,c=box.getCenter(new T.Vector3()),s=1/(box.max.x-box.min.x)
  geometry.translate(-c.x,-box.min.y,-c.z).scale(s,s,s)
  const material=new T.MeshStandardMaterial({...maps,side:T.DoubleSide,metalness:.4,metalnessMap:maps.roughnessMap,roughness:.94})
  material.name='Mint • '+name
  // Preserve the actual painted details, shift the synthetic lime towards
  // mineral blue and mute the lacquer in linear space.
  if(name==='paifang'||name==='ting'){
    material.customProgramCacheKey=()=> 'mineral-green'
    material.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        vec3 glaze=diffuseColor.rgb;
        float pigment=smoothstep(.005,.07,glaze.g-max(glaze.b,glaze.r)*1.07);
        float lacquer=smoothstep(.008,.095,glaze.r-glaze.g*1.43);
        vec3 azurite=glaze.g*vec3(.071,.32,.36)+glaze.b*vec3(.12,.31,.43);
        diffuseColor.rgb=mix(glaze,azurite,pigment);
        diffuseColor.rgb=mix(diffuseColor.rgb,glaze*vec3(.63,.79,.65)+glaze.r*vec3(.0,.036,.013),lacquer);
      `)
    }
  }
  const asset={geometry,material}
  library.set(name,asset)
  return asset
}
