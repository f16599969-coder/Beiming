// Run with node qa/eclipse17.mjs. No WebGL, browser, disk save or player profile.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
const {tr}=await import('data:text/javascript,'+encodeURIComponent(readFileSync(new URL('../src/enEvents.js',import.meta.url),'utf8')))

// Load only trusted project modules. Stub browser texture imports and GPU
// shells without bundling a second copy of the world for a CPU-only check.
const source=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8')
const fixture=(name,args)=>new Function(...Object.keys(args),source(name)
 .replace(/^import .*$/gm,'').replace('export function '+name,'return function '+name))(...Object.values(args))
const {riftProgress,victoryKey}=await import('data:text/javascript,'+encodeURIComponent(source('riftProgress')))

function store(){
 const data=new Map()
 return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}
const restricted={get localStorage(){throw Error('blocked')},sessionStorage:store()}
const tab=riftProgress(true,restricted)
tab.close()
assert.equal(tab.mode,'sessionStorage')
assert(riftProgress(true,restricted).sealed)
const memory=riftProgress(true,{})
memory.close()
assert.equal(memory.mode,'memory')
assert(memory.read())
const profile=Object.assign(new EventTarget(),{localStorage:store()})
const late=riftProgress(true,profile)
const practice=riftProgress(false,profile)
practice.close()
assert(!late.read()&&!practice.sealed)

// Exercise the actual game state machine. Only the graphical and DOM shells
// are fixtures so this test cannot touch data outside its own in-memory profile.
const noop=()=>{}
function create(open,targets=[]){
 const p=new T.Vector3(0,390,55),enemies=[],damage=[]
 const document={getElementById:()=>({classList:{toggle:noop,remove:noop},style:{}})}
 const outerHost=(_root,_api,_env,list,n)=>{
   const band=Array.from({length:n+1},(_,i)=>({
     slot:i,boss:i===n,exile:true,maxHp:i===n?7600:250,
     bar:{dataset:{}},model:{root:new T.Object3D()},
     pos:new T.Vector3(),goal:new T.Vector3(),vel:new T.Vector3(),from:new T.Vector3()
   }))
   list.push(...band)
   return {band,hide:noop,render:noop}
 }
 const skyJudgement=()=>({mark:noop,reset:noop,draw:noop})
 const riftGlass=()=>({root:{visible:false},update(_p,_y,_t,alpha){this.root.visible=alpha>.002}})
 const factory=fixture('cataclysm',{tr,T,document,outerHost,riftGlass,skyJudgement,riftProgress:s=>riftProgress(s,profile)})
 const api={peaks:{faults:[]},camera:{rotation:{x:.1}}}
 const world={test:()=>false,floor:()=>365}
 const ctx={player:()=>p,hurt:(_f,n,k)=>damage.push([n,k]),fx:{enemyStorm:()=>noop},
   damage:(...a)=>event.hurt(...a),phasing:()=>false,
   play:noop,say:noop,pose:noop,reward:noop,fire:noop,blast:noop,condemn:noop,punch:noop,impact:noop}
 const hits=[]
 ctx.break=b=>{if(!b.active)throw Error('duplicate impact');hits.push(b.id);b.active=false;return true}
 const event=factory({},api,{},world,{targets},enemies,open,ctx)
 let ticks=0
 const run=n=>{while(n-->0)event.update(++ticks/60,1/60,p)}
 const cast=()=>event.cast(p,0)
 return {event,p,run,cast,damage,hits,state:()=>event.status}
}
const {event,p,run,cast,state,damage}=create(true)
for(let i=0;i<32;i++){cast();run(3);assert(state().waves<=8)}
run(246)
assert.equal(state().casts,32)
assert.equal(state().era,1)
assert.equal(state().alive,10)
event.reset()
assert.equal(state().sealed,false)
cast();run(320)
for(let i=0;i<2;i++){
 assert.equal(state().alive,10)
 cast();run(282)
}
assert.equal(state().phase,'archon')
const lord=event.band.at(-1)
const moves=new Set()
for(let i=0;i<960&&lord.act?.kind!=='cleave';i++){
 run(1)
 if(lord.act)moves.add(lord.act.kind)
}
assert.deepEqual([...moves],['eclipse','spears','cleave'])
assert.equal(lord.act?.kind,'cleave')
const locked=lord.aim.clone()
p.x+=8
damage.length=0
run(72)
assert(lord.aim.equals(locked),'attack must commit before the blink')
run(27)
assert(lord.pos.distanceTo(locked)>7.5)
assert.equal(damage.length,0)
const sibling=create(true)
sibling.cast();sibling.run(320)
assert.equal(sibling.state().alive,10)
for(let i=0;i<3;i++){sibling.event.provoke(sibling.p);sibling.run(13)}
assert(sibling.state().ward.on)
event.hurt(lord,1e5,'heavens')
assert.equal(profile.localStorage.getItem(victoryKey),'1')
profile.dispatchEvent(Object.assign(new Event('storage'),{key:victoryKey,newValue:'1'}))
sibling.run(2)
assert(sibling.state().sealed&&!sibling.state().alive&&!sibling.state().showing)
assert(sibling.state().ward.on)
assert(late.read()&&!practice.sealed)
cast();run(308)
assert.equal(state().phase,'clear')
assert.equal(state().era,1)
assert(!state().showing)
event.reset()
for(let i=0;i<3;i++){event.provoke(p);run(13)}
assert(state().ward.on)
cast();cast();run(215)
assert(state().ward.spent&&!state().ward.on)
assert.equal(state().era,0)
assert(state().sealed&&!state().alive)
for(let i=0;i<600;i++){cast();run(1);assert(state().waves<=8)}
run(330)
assert(!state().waves&&!state().alive&&!state().showing)
for(const world of [true,false]){
 const next=create(world)
 next.cast();next.run(288)
 assert.equal(next.state().sealed,world)
 assert.equal(next.state().showing,!world)
}
console.log('PASS storage fallback, cross-tab and reload seal, 600-cast cap, three attacks, dodge and two-seal break')

// Repeatable CPU-only test of the map sweep. The same support must be
// scheduled just once, even when a reset interrupts an earlier sweep.
{
 const targets=Array.from({length:473},(_,i)=>({id:i,active:true,
   center:new T.Vector3((i%22-10)*17,3,(Math.floor(i/22)-10)*17),half:new T.Vector3(2,3,2)}))
 const test=create(true,targets)
 const renew=()=>{test.event.reset();test.hits.length=0;for(const b of targets)b.active=true}
 test.cast();test.run(113)
 assert(test.hits.length>0&&test.state().pending>100)
 const costs=[]
 let pattern
 for(let k=0;k<(process.env.BENCH_SWEEP?130:3);k++){
   renew()
   const start=performance.now()
   for(let i=0;i<12;i++){test.p.x=i*7;test.cast();test.run(14)}
   test.run(228)
   const ms=performance.now()-start
   if(k>=30)costs.push(ms)
   assert.equal(test.state().pending,0)
   assert.equal(test.hits.length,targets.length)
   assert.equal(new Set(test.hits).size,targets.length)
   pattern??=test.hits.slice()
   assert.deepEqual(test.hits,pattern)
 }
 if(costs.length){
   costs.sort((a,b)=>a-b)
   console.log('12 casts, 396 CPU ticks, 473 supports; ms median and p95',costs[50].toFixed(3),costs[95].toFixed(3))
 }
}

const scans={basalt:{map:null},bronze:{map:null}},env={fields:{foam:{value:null}}}
const solar=fixture('solarJudgement',{T,scans}),portal=fixture('riftGlass',{T,scans,grain:m=>m})
for(const mobile of [true,false]){
 const group=new T.Group(),draw=solar(group,{mobile},env,{dial:noop})
 const blades=group.getObjectByName('天倾 · 七曜剑'),model=new T.Matrix4()
 assert.equal(blades.count,7)
 // Test the rendered instance transforms. The tip of each jian is local
 // zero, so y=0 marks its passage through the plane of the cast.
 for(const altitude of [0,69]){
   const from=new T.Vector3(0,altitude,0),pitch=.055
   const tip=(i,age)=>{
     draw({age,from,yaw:0,pitch})
     blades.getMatrixAt(i,model)
     return new T.Vector3().setFromMatrixPosition(model)
   }
   assert.equal(tip(3,41/60).x,0,'gathering sword left the central halo')
   for(let i=0;i<7;i++){
     const cue=1.05+.09*Math.abs(i-3)
     assert(tip(i,cue-.005).y>0&&tip(i,cue+.005).y<0,'incorrect sword impact order')
   }
   const depths=Array.from({length:7},(_,i)=>tip(i,1.35).z)
   assert(Math.max(...depths)-Math.min(...depths)>5,'volley flattened into one rank')
   assert(tip(3,1.48).y<tip(2,1.48).y-5,'leading sword stopped after impact')
   // Check the actual quillon vertices too, not only the centre point.
   // Use the unoccluded third-person framing on the street and in flight.
   const flight=altitude>0,dist=flight?6.35:5.25
   const cam=new T.PerspectiveCamera(68,1200/680,.2,300)
   cam.position.set(0,(flight?2.26:2.3)-dist*Math.sin(pitch)*(flight?1:.64),dist*Math.cos(pitch))
   cam.rotation.x=pitch;cam.updateMatrixWorld()
   const headY=y=>new T.Vector3(0,y,0).project(cam).y
   const top=headY(2.06),bottom=headY(1.53),v=new T.Vector3(),p=blades.geometry.attributes.position
   let clearance=Infinity
   for(let frame=54;frame<95;frame++){
     tip(3,frame/60)
     for(let j=0;j<p.count;j++){
       v.fromBufferAttribute(p,j).applyMatrix4(model).project(cam)
       if(v.y<=top&&v.y>=bottom)clearance=Math.min(clearance,Math.abs(v.x))
     }
   }
   assert(Number.isFinite(clearance)&&clearance>.035,'leading sword obscured the traveller')
 }
 let meshes=0,triangles=0,points=0,bytes=0
 group.traverse(o=>{
   const g=o.geometry
   if(!g)return
   meshes++
   if(o.isPoints)points+=g.attributes.position.count
   else triangles+=(o.count??g.instanceCount??1)*(g.index?.count??g.attributes.position.count)/3
   for(const a of [o.instanceMatrix,g.index,...Object.values(g.attributes)])if(a){
     assert(a.array.every(Number.isFinite))
     bytes+=a.array.byteLength
   }
 })
 const rift=portal(group,{mobile},env)
 for(const h of [-38,0,69,181,255,344,404]){
   const from=new T.Vector3(5,h,7),yaw=h*.2,pitch=(h*.21)%1
   for(let i=0;i<300;i+=3){
     const age=i/60
     draw({age,from,yaw,pitch})
     rift.update(from,yaw,age,Math.min(1,age,5-age),Math.min(1,age*.45))
     group.updateMatrixWorld(true)
     group.traverse(o=>{
       assert(o.matrixWorld.elements.every(Number.isFinite))
       if(o.instanceMatrix)assert(o.instanceMatrix.array.every(Number.isFinite))
     })
   }
 }
 draw(null);rift.update(p,0,0,0,0)
 assert(!group.children[0].visible&&!rift.root.visible)
 console.log('PASS solar geometry',{mobile,meshes,triangles,points,bytes})
}
