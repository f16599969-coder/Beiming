// Verify the cold low-quality variant and the return to shadowed rendering.
// No frame-rate threshold: a newly compiled in-combat program is repeatable
// across machines, unlike a single long RAF during a background OS task.
const assert=require('node:assert/strict'),fs=require('node:fs')
await play()
await p.locator('#menu').click()
const before=await ev(()=>[qa.status.state,qa.status.time,qa.renderer.info.programs.length])
assert.equal(before[0],'pause')
await p.locator('#quality').selectOption('low')
const during=await ev(()=>[qa.status.state,qa.status.time,qa.renderer.info.programs.length])
assert.deepEqual(during.slice(0,2),before.slice(0,2))
const delta=during[2]-before[2]
// Use the studio growth policy to flag unexpected changes for review.
// What must stay constant is the number of programs across repeated
// toggles and across the actual cast, regardless of hardware or scene size.
const threshold=require('../studio/limits.json').review.growth_ratio
if(during[2]>before[2]*threshold)console.warn('Review shader growth',before[2],during[2])
await p.locator('#resume').click()
const {records,proof,position,errors,casts}=await p.evaluate(grab=>{
 const q=qa,r=q.renderer,c=r.domElement,gl=r.getContext()
 const records=[],proof={},errors=[]
 const shot=name=>{
  if(grab)proof[name]=c.toDataURL('image/jpeg',.94).split(',')[1]
  records.push({name,shadows:r.shadowMap.enabled,res:[c.width,c.height],programs:r.info.programs.length,textures:r.info.memory.textures,calls:r.info.render.calls})
  if(gl.getError()!==gl.NO_ERROR||r.getRenderTarget()!==null||gl.isContextLost())errors.push(name)
 }
 q.travel(['cloud','云海长空',0,102,106,0,-.055,true])
 q.sim(52);shot('ready')
 const position=q.status.p
 const original=q.status.adventure.calamity.casts
 for(let i=0;i<8;i++){
  q.arena.invoke(8)
  q.sim(23)
  if([0,2,4,7].includes(i))shot('strike'+i)
 }
 const casts=q.status.adventure.calamity.casts-original
 for(const [i,value] of ['ultra','low','medium','low','auto'].entries()){
  const el=document.getElementById('quality')
  el.value=value
  el.dispatchEvent(new Event('change'))
  q.sim(2);shot(value+i)
 }
 return {records,proof,position,errors,casts}
},!!process.env.SEA_PROOF)
for(const [label,data] of Object.entries(proof))fs.writeFileSync(path.join(process.env.SEA_PROOF,(mobile?'m-':'')+'lighting-'+label+'.jpg'),Buffer.from(data,'base64'))
console.table(records)
console.log('precompiled',delta,'casts',casts,'position',position)
assert.equal(casts,8)
assert.deepEqual(errors,[])
for(const r of records)assert.ok(r.calls>50)
assert.deepEqual(records.slice(-5).map(r=>r.shadows),[true,false,true,false,true])
assert.ok(records[5].res[0]>records[6].res[0])
assert.ok(records[8].textures<=records[6].textures+1,'new temporary targets survived resolution changes')
assert.equal(records[8].programs,records[6].programs,'returning to the same quality kept creating programs')
assert.equal(records[4].programs,records[0].programs,'a previously invisible spell had to compile mid-attack')
console.log('PASS low-quality warm-up, eight casts, material reuse, pause and return to shadows')
