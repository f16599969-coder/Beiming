// From the project root, after building the current game:
//   node qa/look.cjs qa/templeSource.js    # 5 actual, lossless canvas atlases
//   node studio/extract-temple.mjs         # Node >=22.15 with registerHooks
//   node studio/extract-temple.mjs --check # Desktop & mobile, no file writes
// Both use SEA_WORK, default ./work. The Blender importer
// reads xingque.json and these five PNGs; it loads scans and the CC0 gate
// directly from assets/. Do not stage a second GLB or bake out the live city.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import * as T from 'three'

const folder=process.env.SEA_WORK||'./work'
const checkOnly=process.argv.includes('--check')
// Validate the route with the real bell inscription, including its 2D text.
// Production signboards are still captured in the actual game.
if(checkOnly){
  await import('./canvas.mjs')
  globalThis.matchMedia=()=>({matches:false})
}
const panels={facade:'facade',silk:'silk',paintwork:'paint',lantern:'lamp',sign:'sign'}
if(!checkOnly)for(const image of Object.values(panels)){
  const b=fs.readFileSync(path.join(folder,image+'.png'))
  assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a',image+' — run qa/templeSource.js')
}

// Resolve the game's extensionless imports in Node. File-backed materials
// travel by reference, since Blender opens their actual pixels and GLB.
const hooks=registerHooks({
  resolve(specifier,context,next){
    return next(specifier.startsWith('./')&&!path.extname(specifier)?specifier+'.js':specifier,context)
  },
  load(url,context,next){
    const mod=source=>({format:'module',shortCircuit:true,source})
    if(url.endsWith('/longmen.bin'))return mod('export default "data:application/octet-stream;base64,'+fs.readFileSync(new URL(url)).toString('base64')+'"')
    if(url.endsWith('.webp'))return mod('export default '+JSON.stringify(path.basename(url,'.webp')))
    if(url.endsWith('/src/meshWire.js'))return next(url,{...context,format:'commonjs'})
    if(checkOnly&&url.endsWith('.glb')){
      if(!/\/(?:paifang|loong|ting)\.glb$/.test(url))return mod('export default ""')
      return mod('export default "data:model/gltf-binary;base64,'+fs.readFileSync(new URL(url)).toString('base64')+'"')
    }
    if(!checkOnly&&url.endsWith('/src/sculpture.js'))return mod(`
      import * as T from 'three'
      export function sculpture(asset){
        const material=new T.MeshStandardMaterial()
        material.name='Mint • '+asset;material.userData.asset=asset
        return {geometry:new T.BufferGeometry(),material}
      }`)
    if(url.endsWith('/src/ocean.js'))return mod('export const clamp=T=>Math.max(0,Math.min(1,T))')
    if(url.includes('/src/')&&url.endsWith('.js'))return next(url,{...context,format:'module'})
    return next(url,context)
  }
})
const texture=(name,done)=>{const tex=new T.Texture();tex.name=name.startsWith('blob:')?'':name;if(done)done(tex);return tex}
const load=T.TextureLoader.prototype.load
T.TextureLoader.prototype.load=texture
const {starIsles}=await import('../src/starIsles.js')
const {createCityRuin}=await import('../src/cityRuin.js')
const {collisions}=await import('../src/physics.js')
const {starGuide}=checkOnly?await import('../src/starGuide.js'):{}
const {grove,gateOrigin}=checkOnly?await import('../src/longmenMesh.js'):{}
if(checkOnly){
  // The pavilion floor and roof collider come from its indexed triangles.
  // Test the actual game loader and scale instead of an empty stand-in.
  const {sculpture}=await import('../src/sculpture.js')
  for(const [key,triangles] of [['paifang',19142],['loong',19958],['ting',19056]]){
    const {geometry:g,material}=sculpture(key)
    material.userData.asset=key
    assert.equal(g.index.count,triangles*3,key)
    g.computeBoundingBox()
    assert(Math.abs(g.boundingBox.max.x-g.boundingBox.min.x-1)<1e-5,key+' scale')
  }
}
T.TextureLoader.prototype.load=load
hooks.deregister()

const round=x=>Math.round(x*1e6)/1e6
const array=a=>a?Array.from(a,round):[]
const matrices=[],packets=[],batches=new Map(),shapeIds=new Map()
const scene=new T.Scene(),root=new T.Group()
const api={mobile:false,camera:new T.PerspectiveCamera(),cityTex:{}}
for(const [key,name] of Object.entries(panels))api.cityTex[key]=texture(name+'.png')
const game=api.ruin=createCityRuin(scene,api)
let current
api.templeSource={
  group(s){current=s},
  ground(z,vertices,faces,start,offset){
    // Islands are contiguous blocks in the same live terrain geometry.
    // The tiny coincident centre fan triangles are not usable polygons.
    const p=array(vertices.slice(3*start)),index=[]
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    for(let i=offset;i<faces.length;i+=3){
      const j=faces[i]-start,k=faces[i+1]-start,l=faces[i+2]-start
      a.fromArray(p,j*3);b.fromArray(p,k*3);c.fromArray(p,l*3)
      if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-12)index.push(j,k,l)
    }
    const name=z<0?'星台 · 主山':'登天门 · 下界'
    packets.push({name,group:'悬山 · 岩层',p,index,c:[],uv:[],geo:name,
      instances:[new T.Matrix4().toArray()],mat:'斑岩',scan:'cliff',map:'',asset:'',
      tint:[.48,.59,.62],rough:.84,metal:0,light:0,emission:[0,0,0]})
  }
}
const track=game.track
game.track=(batch,index)=>{
  track(batch,index)
  if(!current)return
  const h=game.owner
  const side=h?.center.x<0?'西':'东'
  let group=current
  if(h)group=h.name+(h.name==='凌星阁'?' · '+side+(h.i+1)+'层':
    h.name==='回星廊'?' · '+side:h.name==='星衡殿'?(h.i?' · 重檐':' · 正堂'):'')
  matrices.push([batch,index,group])
}

// Check the controller's actual head clearance and step height along the
// centre and both shoulders of all three paths, in either direction.
function validate(scene,root,api){
  const world=collisions(),ruin=api.ruin,env={fields:{clockSea:{value:0},ascension:{value:0}}}
  scene.add(root)
  starIsles(root,api,env,world)
  const paths=[[0,39,365.46,0,-64,383.19],[-24.6,-40.6,382.07,-63.75,-5.25,359],[24.9,-61,382.07,68.64,-78.75,399]]
  for(const [x,z,y,X,Z,Y] of paths)for(const reverse of [false,true])for(const lane of [-1,0,1]){
    let height=reverse?Y:y
    const shift=lane/Math.hypot(X-x,Z-z)
    for(let i=0;i<=1750;i++){
      const t=reverse?1-i/1750:i/1750
      const px=x+(X-x)*t+(Z-z)*shift,pz=z+(Z-z)*t-(X-x)*shift
      const next=world.floor(px,pz,height)
      if(world.test(px,pz,height)||Math.abs(next-height)>.48)
        throw Error('通路受阻 '+[px,height,pz].join(', '))
      height=next
    }
    assert(Math.abs(height-(reverse?y:Y))<.48)
  }
  // Undo must restore every instance of the temple, including signs,
  // the structural blockers and the detail meshes under the LOD node.
  ruin.finish()
  const backup=[]
  root.traverse(m=>{
    if(m.instanceMatrix)backup.push([m,m.instanceMatrix.array.slice(),m.instanceColor.array.slice()])
  })
  const parts=ruin.targets.filter(h=>!h.parent&&
    (['星衡殿','回星廊','登天门'].includes(h.name)||(h.name==='凌星阁'&&Math.abs(h.center.x)===19)))
  const top=parts.find(h=>h.name==='星衡殿'&&h.i===1)
  let guideStep
  if(checkOnly){
    // The atmospheric route must clear the temple roofs and the actual
    // dragon-gate terrain, and stop the moment its supporting hall falls.
    const effects=new T.Group(),p=new T.Vector3(0,382.35,-60)
    grove(new T.Group(),world,api,env,new T.Group())
    const update=starGuide(effects,api,env),noop=()=>{}
    guideStep=()=>update(0,1/60,p,noop,noop)
    const {position,detail}=effects.getObjectByName('七曜 · 引路金丝').geometry.attributes
    for(let i=0;i<position.count;i+=2)if(detail.getZ(i)===1)
      assert(!world.test(position.getX(i),position.getZ(i),position.getY(i)-.41,1.33,.26,0),'引路线碰到建筑')
    assert.equal(guideStep().label,'点亮七星灯')
    guideStep().action()
    for(let i=0;i<360;i++)guideStep()
    assert.equal(guideStep().label,'收起引路星灯')
    p.copy(gateOrigin);p.z+=53;guideStep()
    assert(!effects.children[0].visible)
    p.set(0,382.35,-60);guideStep().action()
  }
  assert.equal(ruin.strike(top,350,null,top.center),1)
  assert(!top.active&&top.stack[0].active,'分层破坏')
  for(const p of parts)if(p.active){
    ruin.strike(p,47,null,p.center)
    ruin.strike(p,750,null,p.center)
  }
  for(let i=0;i<200;i++)ruin.update(i/30,1/30)
  if(checkOnly)assert.equal(guideStep(),undefined)
  for(const p of parts){
    assert(!p.active&&p.boxes.every(({b})=>b.max===-1000),p.name)
    for(const [batch,runs] of p.runs)for(const {first,end} of runs)
      for(let i=first;i<end;i++)assert.equal(batch.mesh.instanceMatrix.array[i*16+13],-5000,p.name)
  }
  for(let i=0;i<=30;i++)ruin.rewind(i/30)
  ruin.reset()
  if(checkOnly)assert.equal(guideStep().label,'点亮七星灯')
  for(const [m,p,c] of backup){
    assert(p.every((v,i)=>v===m.instanceMatrix.array[i]),m.name)
    assert(c.every((v,i)=>v===m.instanceColor.array[i]),m.name)
  }
  for(const p of parts)assert(p.active&&p.hp===p.maxHp&&p.boxes.every(({b,lo,hi})=>b.min===lo&&b.max===hi),p.name)
  console.log(api.mobile?'Mobile':'Desktop','· 18 walks, collapse, rewind and reset OK')
}
validate(scene,root,api)
if(checkOnly){
  const scene=new T.Scene(),mobile={cityTex:api.cityTex,mobile:true,camera:new T.PerspectiveCamera()}
  mobile.ruin=createCityRuin(scene,mobile)
  validate(scene,new T.Group(),mobile)
}
root.updateMatrixWorld(true)
const mat4=new T.Matrix4(),color=new T.Color()
for(const [{mesh},i,group] of matrices){
  const {geometry:g,material:m}=mesh
  mesh.getMatrixAt(i,mat4)
  mat4.premultiply(mesh.matrixWorld)
  mesh.getColorAt(i,color)
  const tint=array(color.multiply(m.color).toArray())
  if(!shapeIds.has(g))shapeIds.set(g,'mesh-'+shapeIds.size)
  const geo=shapeIds.get(g),key=[group,geo,m.id,...tint].join('/')
  let packet=batches.get(key)
  if(!packet){
    const label=m.name.replace(/^星阙 · /,'')
    const asset=m.userData.asset||''
    const ref=label==='金漆匾额'?'sign.png':m.map?.name||''
    const map=ref.endsWith('.png')?ref:'',scan=map?'':ref
    const a=g.attributes
    const name=g.name||label+' · '+({BoxGeometry:'梁板',CylinderGeometry:'柱础',OctahedronGeometry:'宝珠',
      SphereGeometry:'球饰',ConeGeometry:'塔刹'}[g.type]||g.type)
    packet={name,group,geo,asset,mat:label,scan,map,tint,instances:[],
      p:array(a.position?.array),index:array(g.index?.array),uv:array(a.uv?.array),c:array(a.color?.array),
      metal:m.metalness||0,rough:m.roughness??.54,
      light:m.isMeshBasicMaterial?1:m.emissiveIntensity&&m.emissive?.getHex()?m.emissiveIntensity:0,
      emission:array(m.emissive?.toArray()||tint)}
    if(!asset){
      assert(packet.p.length&&packet.p.every(Number.isFinite),name)
      assert(packet.index.every(x=>x>=0&&x<packet.p.length/3),name)
      assert(!packet.c.length||packet.c.length===packet.p.length,name)
      assert(!map||packet.uv.length===packet.p.length/3*2,name)
    }
    if(scan)assert(fs.existsSync(new URL('../assets/stone/'+scan+'.webp',import.meta.url)),scan)
    batches.set(key,packet);packets.push(packet)
  }
  assert(mat4.elements.every(Number.isFinite)&&Math.abs(mat4.determinant())>1e-10,packet.name)
  packet.instances.push(array(mat4.elements))
}
assert.equal(packets.filter(p=>p.asset==='paifang').length,1)
assert.equal(new Set(packets.map(p=>p.map).filter(Boolean)).size,5)
const painted=packets.filter(p=>p.scan==='xuanzi'),pillars=packets.filter(p=>p.scan==='vermilion')
for(const parts of [painted,pillars]){
  assert.deepEqual(new Set(parts.map(p=>p.group)),new Set(['星衡殿 · 正堂','星衡殿 · 重檐']))
  for(const part of parts){
    assert.equal(part.uv.length,part.p.length/3*2)
    assert(part.uv.every(Number.isFinite))
  }
}
assert.equal(pillars.reduce((n,p)=>n+p.instances.length,0),36)
for(const p of pillars)for(let i=0;i<p.uv.length/2;i++)
  assert(Math.abs(p.uv[2*i+1]-(.5+p.p[3*i+1])*3)<1e-5,'朱柱木纹应沿纵向')
for(const p of painted)for(const m of p.instances){
  const ratio=Math.hypot(m[0],m[2])/(3*m[5])
  assert(ratio>.90&&ratio<1.1,'旋花比例失真 '+ratio)
}
const sign=packets.find(p=>p.name==='星衡殿 · 题字')
assert.equal(sign.instances.length,2)
for(const s of sign.instances){
  // Signed clearance from the face of every overlapping front/rear beam.
  const depth=Math.sign(s[14]+70)
  const boards=painted.filter(p=>p.group===sign.group).flatMap(p=>p.instances)
    .filter(m=>Math.abs(m[12]-s[12])<(Math.abs(m[0])+Math.abs(s[0]))*.5&&
      Math.abs(m[13]-s[13])<(m[5]+s[5])*.5&&depth*(m[14]+70)>0)
  assert(boards.length&&boards.every(m=>depth*(s[14]-m[14])-.5*Math.abs(m[10])>.05),'旋子额枋与匾额重叠')
}
const dst=path.join(folder,'xingque.json'),result=JSON.stringify(packets)
if(!checkOnly&&(!fs.existsSync(dst)||fs.readFileSync(dst,'utf8')!==result))fs.writeFileSync(dst,result)
console.log(dst,{bytes:Buffer.byteLength(result),groups:new Set(packets.map(p=>p.group)).size,
  meshes:new Set(packets.map(p=>p.geo)).size,objects:packets.reduce((n,p)=>n+p.instances.length,0),
  triangles:packets.reduce((n,p)=>n+(p.index.length||p.p.length/3)*p.instances.length/3,0)})
