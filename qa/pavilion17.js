// A continuous walk from the dragon bridge to the chime and back.
// Close and reverse views at the end deliberately orbit the live scene.
const fs=require('node:fs'),assert=require('node:assert/strict'),errors=[]
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340))})
p.on('pageerror',e=>errors.push(String(e)))
await play()
const enter=await ev(()=>{
 const q=qa,emit=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
 const shots={},track=[]
 const shot=key=>shots[key]=q.renderer.domElement.toDataURL('image/jpeg',.949).split(',')[1]
 q.travel(['dragon','龙门悬瀑',115,459,-105,0,.248,false]);q.sim(20);shot('bridge')
 const go=(code,n,arrived)=>{
   emit(code,true)
   for(let i=0;i<n&&!arrived();i++){
     q.sim(5)
     if(i%8===0)track.push(q.p.toArray().map(n=>+n.toFixed(2)))
   }
   emit(code,false);q.sim(21)
 }
 go('KeyW',76,()=>q.p.z< -126.25)
 shot('fork')
 go('KeyD',96,()=>q.p.x>=139.7)
 shot('walkin')
 return {shots,track,pos:q.status.p,mode:q.status.action,feet:q.status.grounded,
   pillar:q.world.test(140.44,-123.44,468.35),center:q.world.test(140.44,-126.5,468.35)}
})
function save(images){
 if(process.env.SEA_PROOF)for(const [name,data] of Object.entries(images))fs.writeFileSync(path.join(process.env.SEA_PROOF,(mobile?'m-':'')+'chime-'+name+'.jpg'),Buffer.from(data,'base64'))
}
save(enter.shots);delete enter.shots
console.log('walk',JSON.stringify(enter),errors)
assert(enter.feet&&enter.pos[1]>468&&enter.pillar&&!enter.center)
assert.match(enter.mode,/鸣钟/)
const ring=()=>mobile?p.tap('#event'):p.keyboard.press('KeyE')
await ring()
const hearing=await ev(()=>{
 const q=qa,shots={},gate=q.beyond.gate,shot=name=>shots[name]=q.renderer.domElement.toDataURL('image/jpeg',.958).split(',')[1]
 const look=(name,x,y,z,h,tilt,f=58)=>{
   const c=q.camera,copy=c.clone()
   c.position.set(115+x,459+y,-158+z);c.rotation.set(tilt,h,0,'YXZ');c.fov=f
   c.updateProjectionMatrix();c.updateMatrixWorld()
   q.renderer.render(q.scene,c);shot(name);c.copy(copy)
 }
 q.sim(34);shot('strike')
 const before=gate.status.flow
 look('bell',21.71,10.98,30.85,-1.706,.21)
 look('front',10.44,11.35,33.27,-1.43,.119)
 q.sim(61);shot('shoal');look('glow',21.71,10.98,30.85,-1.706,.21)
 q.sim(123);shot('ribbon')
 look('east',7.93,7.85,45.41,-.723,.202)
 look('return',21.82,11.56,32.5,.766,.069)
 q.sim(105);look('gate',0,4.85,47,0,.236)
 const data={...gate.status}
 document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA',bubbles:true}))
 for(let i=0;i<84&&q.p.x>115.32;i++)q.sim(5)
 document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyA',bubbles:true}))
 q.sim(36);shot('cascade')
 return {shots,before,data,feet:q.status.grounded,pos:q.status.p,gl:q.renderer.getContext().getError()}
})
save(hearing.shots);delete hearing.shots
console.log('water',hearing)
assert(hearing.data.reversed&&hearing.data.school>.94&&hearing.data.flow<hearing.before-1)
assert(hearing.feet&&Math.abs(hearing.pos[0]-115)<1.2&&hearing.pos[1]<460.12)
await ev(()=>{qa.place(139.46,468.33,-126.5,-Math.PI*.5,.22);qa.sim(10)})
await ring()
await sim(95)
const after=await ev(()=>qa.beyond.gate.status)
assert(!after.reversed&&after.school<.02)
assert.deepEqual(errors,[]);assert.equal(hearing.gl,0)
console.log('PASS crossing the same steps both ways, column collision, chime, upstream shoal and second ring')
