// Run with node qa/look.cjs qa/spell17.js. Set GROUND=1 for 万鲤广场,
// MOBILE=1 for portrait, or both. SEA_PROOF is an existing output directory.
const fs=require('fs'),assert=require('node:assert/strict'),faults=[]
const ground=process.env.GROUND==='1',prefix=(ground?'ground-':'')+(mobile?'mobile-':'')
p.on('pageerror',error=>faults.push(error.message))
p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,200))})
await play()
const {batch,location,portrait,casts,tips,coverage}=await p.evaluate(({ground,mobile,proof})=>{
 qa.travel(ground?['fish','万鲤广场',0,0,15,0,.12,false]:['cloud','天门',0,69,94,0,.055,true])
 qa.sim(14)
 const start=qa.status,canvas=qa.renderer.domElement
 const portrait=innerWidth<innerHeight&&canvas.width<canvas.height&&matchMedia('(pointer:coarse)').matches
 const location={theme:start.theme,grounded:start.grounded,sword:start.sword}
 const buildings=ground?qa.arena.ruin.targets.filter(b=>b.active&&!b.parent&&!b.i&&b.center.y<=307):[]
 // Stay in this browser task to keep animation frames deterministic. Exercise
 // the 6 key and mobile button bindings without holding either across RAFs.
 if(mobile){
   const el=document.getElementById('skill8'),r=el.getBoundingClientRect()
   if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))throw Error('天倾 button obscured')
   el.click()
 }else if(ground){
   for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{code:'Digit6',key:'6',bubbles:true,cancelable:true}))
 }else qa.arena.invoke(8)
 const tips=[]
 let a=[],prev=0
 for(const n of [23,41,54,58,63,69,75,81,89,112,144,176,241]){
   qa.sim(n-prev);prev=n
   if(n===41||n===63||n===75){
     const blades=qa.arena.root.getObjectByName('天倾 · 七曜剑')
     const matrix=blades.matrixWorld.clone(),point=qa.p.clone(),visible=[]
     for(let i=0;blades.visible&&i<blades.count;i++){
       blades.getMatrixAt(i,matrix)
       point.setFromMatrixPosition(matrix).applyMatrix4(blades.matrixWorld).project(qa.camera)
       if(Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<=1)visible.push(i)
     }
     tips.push([n,visible])
   }
   a.push([n,proof?canvas.toDataURL('image/jpeg',.94).split(',')[1]:null,qa.status.info.calls,qa.renderer.getContext().getError()])
 }
 if(ground&&qa.arena.event.status.pending)qa.sim(90)
 const broken=buildings.filter(b=>!b.active)
 const coverage=ground?{total:buildings.length,broken:broken.length,pending:qa.arena.event.status.pending,
   quadrants:new Set(broken.map(({center:b})=>(b.x>=0?1:0)+(b.z>=start.p[2]?2:0))).size,
   reach:Math.round(Math.max(0,...broken.map(({center:b})=>Math.hypot(b.x-start.p[0],b.z-start.p[2]))))}:null
 return {batch:a,location,portrait,tips,coverage,casts:qa.arena.event.status.casts-start.adventure.calamity.casts}
},{ground,mobile,proof:!!process.env.SEA_PROOF})
for(const [n,image,calls,error] of batch){
 if(process.env.SEA_PROOF)fs.writeFileSync(path.join(process.env.SEA_PROOF,prefix+'spell-'+n+'.jpg'),Buffer.from(image,'base64'))
 assert.equal(error,0);assert(calls>0)
}
console.log('Cast',location,'projected sword tips',tips,'ground sweep',coverage)
assert.equal(casts,1)
if(mobile)assert(portrait,'Expected a touch viewport and a portrait canvas')
for(const [n,ids] of tips)assert(ids.includes(3),'Central sword outside viewport at '+n)
if(ground){
 assert.deepEqual(location,{theme:'万鲤广场',grounded:true,sword:false})
 assert.equal(coverage.pending,0)
 assert.equal(coverage.quadrants,4)
 assert(coverage.reach>85,'No distant buildings hit')
 assert.equal(coverage.broken,coverage.total)
}
assert.deepEqual(faults,[])
console.log('PASS',batch.length,'judgement stages. Draw calls',batch.map(x=>x[2]))
