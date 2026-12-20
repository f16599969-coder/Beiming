// The game is the source of both the mesh and the timing. Replace only
// the browser image loader and the instanced draw call for the calendar.
import * as T from 'three'
import {seal} from '../src/lunarSeal.js'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import './canvas.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')
const obj=name=>read(name).replace(/^import .*$/gm,'').replace('export function '+name,'return function '+name)
const solar=new Function('T','scans',obj('solarJudgement'))(T,{bronze:{map:null},basalt:{map:null}})
const run=new Function('T','ritual','solarJudgement',obj('skyJudgement'))
let dials=[]
const ritual=()=>({dial:(...args)=>dials.push(args),clear:()=>dials=[],shaft(){},show(){}})
const stage=resolve(process.env.SEA_WORK||'./work')
const scene=new T.Group(),env={fields:{foam:{value:null}}}
const sky=run(T,ritual,solar)(scene,{mobile:false},env)
const blades=scene.getObjectByName('天倾 · 七曜剑'),sphere=scene.getObjectByName('天倾 · 日冕')
const p=new T.Vector3(0,18,0),wave={from:p,yaw:0,pitch:.045,age:0}
const g=blades.geometry,h=g.getAttribute('metal'),v=g.getAttribute('position'),m=new T.Matrix4()
const geom={points:[],faces:[],metal:[]},lut=new Map()
for(let i=0;i<v.count;i+=3){
 const face=[]
 for(let j=0;j<3;j++){
   const pt=new T.Vector3().fromBufferAttribute(v,i+j).toArray(),key=pt.map(a=>a.toFixed(6)).join()
   if(!lut.has(key)){lut.set(key,lut.size);geom.points.push(pt)}
   face.push(lut.get(key))
 }
 if(new Set(face).size<3)continue
 geom.faces.push(face);geom.metal.push(h.getX(i))
}
assert.equal(blades.count,7)
const frames=[]
for(let tick=0;tick<=260;tick++){
 const t=tick/60
 wave.age=t;sky.draw(t,1/60,p,[wave],{},[])
 const pose=[]
 if(blades.visible&&blades.parent.visible)for(let i=0;i<7;i++){
   blades.getMatrixAt(i,m)
   const weight=g.getAttribute('solarState').getY(i)
   assert(m.elements.every(Number.isFinite))
   pose.push([weight,...m.toArray()])
 }
 const globe=sphere.visible&&sphere.parent.visible?[...sphere.position.toArray(),sphere.scale.x,sphere.material.uniforms.intensity.value]:null
 const plates=[...dials]
 if(!globe&&plates.length<5)plates.unshift(null,null)
 const sun=globe&&globe[4]>.005?globe:null
 if(plates[0]&&plates[0][1]<p.y+4)plates.unshift(null,null)
 for(const a of plates)if(a)a[1]-=p.y
 frames.push({pose,sun,plates})
}
const crossing=[]
for(let i=0;i<7;i++){
 const f=frames.findIndex(x=>x.pose[i]?.[0]>.25&&x.pose[i][14]<=.0001)
 assert.equal(f,Math.ceil((1.05+Math.abs(i-3)*.09)*60-1e-6))
 crossing.push(f+1)
}
const image=seal(false).image.toBuffer('image/png')
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const out={geom,frames,crossing,art:hash(image),source:hash(read('skyJudgement')+read('solarJudgement')+read('lunarSeal'))}
const payload=JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(7):v)
if(!process.argv.includes('--check')){
 mkdirSync(stage,{recursive:true})
 for(const [file,bytes] of [['tianqing.json',payload],['tianqing.png',image]]){
   const path=join(stage,file)
   if(!existsSync(path)||hash(readFileSync(path))!==hash(bytes))writeFileSync(path,bytes)
 }
}
console.log('PASS seven linked swords, 60 Hz',crossing,geom.points.length,geom.faces.length,frames.length,'frames. Seal bytes',image.length)
