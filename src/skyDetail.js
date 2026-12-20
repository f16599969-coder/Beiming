import * as T from 'three'
import {scans} from './scans'

// Seven separate crossed needle sprays from the same photographed twig.
// Lift the centre and roll the sides so a branch still reads from above.
export function conifer(env,small){
 const v=[],uv=[],index=[],weights=[]
 const count=small?5:9
 for(let j=0;j<count;j++){
   const s=(j/(count-1)-.5),r=s*2.7
   const q=Math.cos(s*2.)*.45+.27
   const l=.31*Math.sin(r),d=.29*Math.cos(r)-.14
   const angle=.52*Math.sin(7.31*j)
   const x=new T.Vector3(Math.cos(r)*Math.cos(angle),Math.sin(angle),-Math.sin(r)*Math.cos(angle)).multiplyScalar(.36)
   const y=new T.Vector3(Math.sin(r),.34+.51*Math.cos(j*2.4),Math.cos(r)).multiplyScalar(q)
   const c=new T.Vector3(l,.075*Math.sin(19*j),d)
   for(let i=0;i<4;i++){
     const a=i%2-.5,b=(i>>1)-.5
     v.push(...c.clone().addScaledVector(x,a).addScaledVector(y,b).toArray())
     uv.push(a+.5,b+.5);weights.push(.23+.54*(b+.5))
   }
   const i=j*4;index.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('sway',new T.Float32BufferAttribute(weights,1))
 g.setIndex(index);g.computeVertexNormals()
 const m=new T.MeshLambertMaterial({map:scans.pine,side:T.DoubleSide,alphaTest:.24})
 m.customProgramCacheKey=()=>'pine-shoot'
 m.onBeforeCompile=s=>{
   s.uniforms.gustTime=env.fields.clockSea
   s.vertexShader='uniform float gustTime;attribute float sway;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    float phase=dot(instanceMatrix[3].xz,vec2(.31,.23))+gustTime*1.83;
    vec3 transformed=position+vec3(.038,.022,.016)*sway*sin(phase+sway);
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb*=vec3(1.38,1.78,1.51);
   `)
 }
 return {g,m}
}

// Off-centre rock joints and flared upper shelves. Use a single indexed
// sculpt everywhere in this layer, with variations from the instance basis.
export function weatheredStone(){
 const g=new T.IcosahedronGeometry(.5,1)
 const v=g.attributes.position
 for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   const k=.83+Math.sin(31*x+7*y-13*z)*.107+Math.sin(z*18-y*26)*.095+Math.min(.136,y*.64)
   v.setXYZ(i,x*k+.061*Math.cos(8*y),y*(1+.22*Math.sin(x*23+z*31)),z*k+x*.14)
 }
 g.computeVertexNormals()
 return g
}
