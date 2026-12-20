// CPU-only consistency probe for the live wardrobe. No WebGL context.
const assert=require('node:assert/strict'), T=require('three')
const mod={exports:{}}
const stub=new Proxy(()=>stub,{get:()=>stub})
globalThis.document={createElement:()=>({getContext:()=>stub})}
globalThis.Path2D=function(){}
globalThis.matchMedia=()=>({matches:process.env.MOBILE==='1'})
T.TextureLoader.prototype.load=()=>new T.Texture()
const code=require('esbuild').buildSync({entryPoints:['src/traveler.js'],bundle:true,
  format:'cjs',platform:'node',external:['three'],write:false,
  loader:{'.glb':'dataurl','.bin':'dataurl','.webp':'dataurl','.png':'dataurl','.jpg':'dataurl'}})
let source=code.outputFiles[0].text
const reference=process.env.REFERENCE_NORMALS==='1'
if(reference){
 const call='function drapeNormals(g) {'
 assert(source.includes(call))
 source=source.replace(call,call+'return g.computeVertexNormals();')
}
Function('module','exports','require',source)(mod,mod.exports,require)
const a=mod.exports.makeTraveler(),list=[]
a.root.traverseVisible(o=>{if(o.isMesh)list.push(o)})
const find=name=>list.find(o=>o.name.includes(name))?.geometry.attributes.position
const cloth=find('分襟'),silk=find('云袖'),jade=find('行云'),hair=find('长束')
for(const p of [cloth,silk,jade,hair])assert(p?.count,'missing garment')
const normalTime=new Map(),checks=new Set([cloth,silk,jade,hair])
let last=-1,displace=0,frames=0
const prev=new Float32Array(jade.array.length)
const expensive=!!process.env.RIG_TRACE
for(const obj of list)if(expensive&&obj.geometry.attributes.position.version){
 const g=obj.geometry,fn=g.computeVertexNormals
 g.computeVertexNormals=function(){
   const start=performance.now()
   fn.call(g)
   const name=obj.name||'secondary'
   normalTime.set(name,(normalTime.get(name)||0)+performance.now()-start)
 }
}
const times=[]
for(let i=0;i<610;i++){
 const t=i/60,fly=T.MathUtils.smoothstep(t,4,4.48)*(1-T.MathUtils.smoothstep(t,8,8.7))
 const speed=t<1?0:t<2?4.8:t<4?10:fly*64,turn=.68*Math.sin(1.7*t)*fly
 const water=T.MathUtils.smoothstep(t,8.3,9.4)
 const motion={speed,forward:speed,side:turn*13,vertical:0,bank:turn,pitch:fly*.26,boost:speed>41}
 const start=performance.now()
 a.update(t,1/60,speed,!fly&&!water,0,0,fly,fly,turn,water,.12,.85,0,0,0,0,100,0,motion)
 a.root.updateMatrixWorld(true)
 if(i>=110){times.push(performance.now()-start);frames++}
 if(i%20===0){
   for(const p of checks)assert(p.array.every(x=>Number.isFinite(x)&&Math.abs(x)<3))
   for(const o of list){
     const n=o.geometry.attributes.normal
     if(n)assert(n.array.every(Number.isFinite),o.name)
   }
   assert(cloth.version>last);last=cloth.version
 }
 if(i>1)for(let j=0;j<prev.length;j+=3){
   const d=(jade.array[j]-prev[j])**2+(jade.array[j+1]-prev[j+1])**2+(jade.array[j+2]-prev[j+2])**2
   displace=Math.max(d,displace)
 }
 prev.set(jade.array)
}
const sort=times.sort((a,b)=>a-b)
const ms=n=>+n.toFixed(3)
console.log({mobile:process.env.MOBILE==='1',reference,draws:list.length,triangles:list.reduce((n,m)=>n+(m.geometry.index?.count||m.geometry.attributes.position.count)/3,0),
 frames,msP50:ms(sort[250]),msP95:ms(sort[475]),maxCharmStepMm:ms(Math.sqrt(displace)*1000)})
assert(displace<.14**2,'belt ornament snapped on a motion transition')
for(const obj of list){
 const g=obj.geometry
 if(!g.index||!checks.has(g.attributes.position))continue
 const copy=g.attributes.normal.array.slice()
 g.computeVertexNormals()
 const three=g.attributes.normal.array
 assert(copy.every((n,i)=>Math.abs(n-three[i])<=1e-6),obj.name+' normal drift')
}
if(expensive)console.log('ms for average normal refresh per tick',Object.fromEntries([...normalTime].map(([k,v])=>[k,ms(v/610)])))
