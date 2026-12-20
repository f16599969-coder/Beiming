// node qa/archon17.mjs — CPU checks only. No browser, profile or image output.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
const {tr}=await import('data:text/javascript,'+encodeURIComponent(readFileSync(new URL('../src/enEvents.js',import.meta.url),'utf8')))

const file=path=>readFileSync(new URL('../'+path,import.meta.url))
const source=name=>file('src/'+name+'.js').toString()
const fixture=(name,exports,scope={})=>new Function('T',...Object.keys(scope),
 source(name).replace(/^import .*$/gm,'').replaceAll('export ','')+'\nreturn '+exports)(T,...Object.values(scope))

// The weights and grip positions must match the on-disk source model.
const raw=file('assets/immortal/archon.glb'),length=raw.readUInt32LE(12)
const asset=JSON.parse(raw.subarray(20,20+length))
function stream(i){
 const accessor=asset.accessors[i],view=asset.bufferViews[accessor.bufferView]
 const Type=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array})[accessor.componentType]
 const offset=raw.byteOffset+28+length+(view.byteOffset||0)+(accessor.byteOffset||0)
 return new Type(raw.buffer,offset,accessor.count*({SCALAR:1,VEC2:2,VEC3:3})[accessor.type])
}
const data={p:stream(0),n:stream(1),uv:stream(2),idx:stream(3),material:{}}
const scans={bronze:{map:new T.Texture(),normalMap:new T.Texture()}}
const env={fields:{foam:{value:new T.Texture()}}}
const document={createElement:()=>({dataset:{}}),getElementById:()=>({appendChild(){}})}
const {archonRig,vertexWeights}=fixture('archonRig','{archonRig,vertexWeights}')
const eclipseCrown=fixture('eclipseCrown','eclipseCrown',{archonRig,scans,satin:new T.Texture(),grain:()=>{}})
const outerHost=fixture('outerHost','outerHost',{tr,eclipseCrown,vertexWeights,scans,read:()=>data,document})
const weights=vertexWeights(data.p)
for(let i=0;i<weights.length;i+=4){
 const row=weights.subarray(i,i+4)
 assert(row.every(x=>x>=0)&&row.reduce((a,b)=>a+b)<=1.00001)
}

for(const mobile of [false,true]){
 const scene=new T.Scene(),api={mobile},army=outerHost(scene,api,env,[],10)
 assert.equal(api.archonCover.w,0)
 const chief=army.band.at(-1),blade=scene.getObjectByName('断岳 · 偃月长钺')
 const vertices=blade.geometry.attributes.position,pt=new T.Vector3(),distances=[]
 Object.assign(chief,{active:true,born:0,hp:7600,yaw:0})
 for(const height of [4.6,7.66,11,15]){
   const aim=new T.Vector3(0,-height,9.3)
   let sum=0
   for(let k=0;k<18;k++){
     const t=12+3.71*k
     chief.act={kind:'cleave',end:chief.pos}
     chief.aim=aim;chief.wind=.98;chief.pitch=.06*Math.sin(t*2.26)
     army.render(t-.03)
     chief.act=chief.aim=null;chief.wind=0
     army.render(t)
     assert.equal(api.archonCover.w,1)
     scene.updateMatrixWorld(true)
     let d=Infinity
     for(let i=0;i<vertices.count;i++){
       pt.fromBufferAttribute(vertices,i)
       if(pt.y>.84)d=Math.min(d,pt.applyMatrix4(blade.matrixWorld).distanceTo(aim))
     }
     assert(d<(height<=11?1.8:3.1),'blade misses telegraph at height '+height)
     if(height===4.6){
       // After impact the tip travels past the player. It must have
       // cleared the third-person sight line eight 60 Hz frames later.
       army.render(t+8/60)
       scene.updateMatrixWorld(true)
       for(let i=0;i<vertices.count;i++){
         pt.fromBufferAttribute(vertices,i)
         if(pt.y<.84)continue
         pt.applyMatrix4(blade.matrixWorld)
         assert(pt.z<=aim.z||Math.abs(pt.x)>1.45,'blade stays over the camera')
       }
     }
     sum+=d
   }
   distances.push(+(sum/18).toFixed(2))
 }
 chief.born=100
 let peak=0,trace=false
 for(let i=0;i<660;i++){
   const t=i/60,k=Math.floor(t/3),w=(t%3)/1.37
   chief.act=k<3&&w<1?{kind:['eclipse','spears','cleave'][k]}:null
   chief.wind=chief.act?w:0;chief.hp=t>4?3500:7600
   if(t>=9){chief.active=false;chief.dead=109;chief.hp=0}
   army.render(t+100)
   scene.updateMatrixWorld(true)
   let tris=0
   scene.traverseVisible(m=>{
     assert(m.matrixWorld.elements.every(Number.isFinite))
     if(m.instanceMatrix)assert(m.instanceMatrix.array.every(Number.isFinite))
     if(m.name==='断岳 · 烧痕')trace=true
     if(m.isMesh)tris+=m.geometry.index.count*(m.count||1)/3
   })
   peak=Math.max(peak,tris)
 }
 assert(trace&&!scene.getObjectByName('天外 · 罅隙').visible)
 assert.equal(api.archonCover.w,0)
 scene.traverse(m=>{
   if(!m.material?.isMeshStandardMaterial||m.name==='吞星 · 骨面')return
   for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
   const s={...T.ShaderLib.standard,uniforms:{}}
   m.material.onBeforeCompile(s)
   assert(s.fragmentShader.includes('ashP')&&s.uniforms.pyre.value.x>.95)
   assert(s.vertexShader.includes(m.isInstancedMesh&&m.name==='蚀曜 · 玄甲'?'metalBone':'inlay'))
 })
 console.log('PASS archon rig',{mobile,frames:660,peakTriangles:peak,meanDistanceM:distances})
}
