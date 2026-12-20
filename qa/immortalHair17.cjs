// Run from project root with node qa/immortalHair17.cjs. No renderer or files.
const assert=require('node:assert/strict')
async function main(){
 const T=await import('three')
 const {buildSync}=require('esbuild')
 const mod={exports:{}}
 const code=buildSync({stdin:{contents:"export {makeTraveler} from './src/traveler';export {silkHair} from './src/immortalHair'",resolveDir:process.cwd()},format:'cjs',platform:'node',external:['three'],write:false,bundle:true,
   loader:{'.glb':'dataurl','.bin':'dataurl','.webp':'dataurl','.jpg':'dataurl','.png':'dataurl'}}).outputFiles[0].text

 globalThis.Path2D=class{}
 const ctx=new Proxy({},{get:()=>()=>ctx})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 T.TextureLoader.prototype.load=function(url,done){const tex=new T.Texture(); done?.(tex);return tex}

 const unlit=new T.MeshBasicMaterial({side:T.DoubleSide})
 function checkRoots(skull,hair){
  // Exclude the transparent cards: only the continuous foundation counts.
  const {index,attributes:{position,curl}}=hair
  const inner=new T.BufferGeometry(),idx=[]
  for(let i=0;i<index.count;i+=3)if(curl.getX(index.getX(i))<0)idx.push(index.getX(i),index.getX(i+1),index.getX(i+2))
  inner.setIndex(idx);inner.setAttribute('position',position)
  const cap=new T.Mesh(inner,unlit),face=new T.Mesh(skull,unlit),probe=new T.Raycaster()
  // Minimum heights in millimetres at 15° intervals, from forehead to nape.
  const line=[155,159,149,134,112,95,107,110,81,68,62,57,54]
  let rays=0,minimum=Infinity
  for(let deg=-180;deg<180;deg+=4){
    const a=deg*Math.PI/180,u=Math.abs(deg)/15,i=Math.floor(u)
    const bottom=(1+i-u)*line[i]+(u-i)*line[i+1]
    const d=new T.Vector3(Math.sin(a),0,-Math.cos(a))
    for(let y=bottom+4;y<227;y+=4){
      probe.set(new T.Vector3(0,y*.001,.004),d)
      const skin=probe.intersectObject(face,false).at(-1)
      if(!skin)continue
      const top=probe.intersectObject(cap,false).at(-1)
      const gap=1000*((top?.distance??0)-skin.distance)
      assert(gap>0,'exposed scalp at '+deg+' degrees, '+y+' mm')
      minimum=Math.min(minimum,gap)
      rays++
    }
  }
  assert(rays>2400,'missing face geometry')
  return {rays,clearanceMm:+minimum.toFixed(3)}
 }
 function checkMesh(mesh){
  const g=mesh.geometry,shader={...T.ShaderLib.standard,uniforms:{}}
  mesh.material.onBeforeCompile(shader)
  assert(shader.vertexShader.includes('normalMatrix*combAxis')&&shader.fragmentShader.includes('hairDir'))
  assert(shader.uniforms.fibre.value.isTexture&&mesh.material.map.isTexture)
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite))
  const axis=g.attributes.combAxis,v=new T.Vector3()
  for(let i=0;i<axis.count;i++)assert(Math.abs(v.fromBufferAttribute(axis,i).length()-1)<.001)
 }
 function run(coarse){
  globalThis.matchMedia=()=>({matches:coarse})
  Function('module','exports','require',code)(mod,mod.exports,id=>id==='three'?T:require(id))
  const {makeTraveler,silkHair}=mod.exports,hero=makeTraveler()
  const scalp=hero.root.getObjectByName('墨发 · 云鬓'),tail=hero.root.getObjectByName('墨发 · 长束')
  const face=hero.root.getObjectByName('沧溟 · 东方面容')
  const n=(scalp.geometry.index.count+tail.geometry.index.count)/3
  assert(scalp.material===tail.material)
  checkMesh(scalp);checkMesh(tail)
  const stats=checkRoots(face.geometry,scalp.geometry)
  const p=tail.geometry.attributes.position,a=new T.Vector3().fromBufferAttribute(p,p.count-1)
  for(let i=0;i<90;i++){
    const speed=i<60?50:0,bank=i<32?0:-.78
    hero.update(i/60,1/60,speed,false,0,0,1,1,bank,0,0,0,0,0,0,0,99,0,
      {speed,forward:speed,side:0,vertical:0,pitch:0,bank,boost:speed>40,guard:0})
    if(i===59){
      checkMesh(tail)
      assert(a.distanceTo(new T.Vector3().fromBufferAttribute(p,p.count-1))>.08,'static ponytail')
    }
  }
  checkMesh(tail)
  const standalone=new T.Group()
  silkHair(standalone)
  checkMesh(standalone.children[0])
  console.log(coarse?'touch':'desktop',{triangles:n,...stats})
 }
 run(false)
 run(true)
}
main().catch(error=>{console.error(error);process.exitCode=1})
