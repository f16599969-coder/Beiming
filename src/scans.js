// Shared CC0 Poly Haven maps, in the offline bundle and on mobile.
// RGB base colour includes scan occlusion. The second map packs OpenGL
// tangent normal XY and perceptual roughness in the blue channel.
import * as T from 'three'
import timber from '../assets/stone/timber.webp'
import timberNR from '../assets/stone/timber-nr.webp'
import tile from '../assets/stone/tile.webp'
import tileNR from '../assets/stone/tile-nr.webp'
import wall from '../assets/stone/wall.webp'
import wallNR from '../assets/stone/wall-nr.webp'
import ashlar from '../assets/stone/ashlar.webp'
import ashlarNR from '../assets/stone/ashlar-nr.webp'
import granite from '../assets/stone/granite.webp'
import graniteNR from '../assets/stone/granite-nr.webp'
import cliff from '../assets/stone/cliff.webp'
import cliffNR from '../assets/stone/cliff-nr.webp'
import bronze from '../assets/stone/bronze.webp'
import bronzeNR from '../assets/stone/bronze-nr.webp'
import basalt from '../assets/stone/basalt.webp'
import basaltNR from '../assets/stone/basalt-nr.webp'
import pine from '../assets/stone/pine.webp'
import dawnscale from '../assets/stone/dawnscale.webp'
import moss from '../assets/stone/moss.webp'
import mossNR from '../assets/stone/moss-nr.webp'
const loader=new T.TextureLoader(),cache=new Map()
function map(data,srgb){
 if(cache.has(data))return cache.get(data)
 const t=loader.load(data)
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=srgb?8:4
 cache.set(data,t);return t
}
const surface=(a,n)=>({map:map(a,true),normalMap:map(n,false)})
export const scans={
 dawnscale:map(dawnscale,false),
 timber:surface(timber,timberNR),
 tile:surface(tile,tileNR),
 wall:surface(wall,wallNR),
 ashlar:surface(ashlar,ashlarNR),
 granite:surface(granite,graniteNR),
 cliff:surface(cliff,cliffNR),
 pine:map(pine,true),moss:surface(moss,mossNR),
 bronze:surface(bronze,bronzeNR),basalt:surface(basalt,basaltNR)
}
export function grain(m){
 const old=m.onBeforeCompile,k=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>k+'|photometric'
 m.onBeforeCompile=function(s,r){
    old.call(this,s,r)
    const std=m.isMeshStandardMaterial
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',
     T.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',`
       vec3 scanTexel=texture2D(normalMap,vNormalMapUv).rgb;
       vec2 scanXY=2.*scanTexel.xy-1.;
       vec3 mapN=vec3(scanXY,sqrt(max(.001,1.-dot(scanXY,scanXY))));
       ${std?'roughnessFactor=clamp(roughnessFactor*(.59+.56*scanTexel.z),.11,.985);':'specularStrength*=1.34-.76*scanTexel.b;'}
     `))
 }
 return m
}
export const cliffMaps={outcrop:{value:scans.cliff.map},rockNormal:{value:scans.cliff.normalMap},
  granite:{value:scans.granite.map},grainNormal:{value:scans.granite.normalMap}}
// Project along all three axes. The same metre-scale strata wrap around
// overhangs and continue across the underside of the floating islands.
export const rockLight=`
 uniform sampler2D outcrop,rockNormal,granite,grainNormal;
 vec3 vein(sampler2D tex,vec3 p,vec3 weights){
   return texture2D(tex,p.zy).rgb*weights.x+texture2D(tex,p.xz).rgb*weights.y+texture2D(tex,p.xy).rgb*weights.z;
 }
 vec3 scannedCrag(vec3 p,inout vec3 N,float weather){
   vec3 w=pow(abs(N),vec3(4.));w/=max(1e-5,w.x+w.y+w.z);
   vec3 q=p*vec3(.038,.031,.038);
   q.y+=.095*q.x+.077*q.z;
   vec3 rockCol=vein(outcrop,q,w);
   vec3 grit=texture2D(granite,(p.xy+p.z*vec2(.61,.34))*.161).rgb;
   vec3 a=texture2D(rockNormal,q.zy).rgb-.5;
   vec3 b=texture2D(rockNormal,q.xz).rgb-.5;
   vec3 c=texture2D(rockNormal,q.xy).rgb-.5;
   vec2 d=texture2D(grainNormal,(p.xy+p.z*vec2(.61,.34))*.161).rg-.5;
   vec3 bumps=vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.xy,0.)*w.z;
   N=normalize(N+bumps*.94+vec3(d,d.x*.51)*.48);
   float luma=dot(rockCol,vec3(.26,.62,.12));
   vec3 oxide=mix(vec3(.35,.39,.43),vec3(.91,.965,.94),weather);
   return clamp((rockCol*.72+.28*luma)*oxide*(.68+grit*1.02),vec3(.009),vec3(.75));
 }`
