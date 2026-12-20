// Full-quality photo controls for three stills from actual movement.
// Freeze the world before the first image and orbit without moving the rig.
const assert=require('node:assert/strict'),fs=require('node:fs')
const dir=process.env.SEA_PROOF,errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
await play()
await ev(()=>{
 const e=document.getElementById('quality');e.value='ultra';e.dispatchEvent(new Event('change'))
})
const orbit=async (angle,pitch=-.046)=>{
 const {w,h,sens,yaw,tilt}=await ev(()=>({w:innerWidth,h:innerHeight,sens:.0021*Number(document.getElementById('sens').value)/100,yaw:qa.status.yaw,tilt:qa.status.pitch}))
 const dx=(yaw-angle)/sens,dy=(tilt-pitch)/sens
 const turns=Math.max(1,Math.ceil(Math.abs(dx)/(w*.76)))
 for(let i=0;i<turns;i++){
   await p.mouse.move(w/2-dx/turns/2,h*.46)
   await p.mouse.down()
   await p.mouse.move(w/2+dx/turns/2,h*.46+dy/turns)
   await p.mouse.up()
 }
}
const shot=async (name,time)=>{
 const r=await ev(()=>{
   // Apply the last input before taking the stationary samples.
   qa.sim(1)
   for(let i=0;i<10;i++)qa.sim(0)
   const r=qa.renderer
   const direction=qa.p.clone();qa.camera.getWorldDirection(direction)
   const aligned=direction.x*Math.sin(qa.status.yaw)+direction.z*Math.cos(qa.status.yaw)
   return {time:qa.status.time,at:qa.status.p,yaw:qa.status.yaw,aligned,dist:qa.status.camDist,gl:r.getContext().getError(),
     idle:r.info.render.calls,png:r.domElement.toDataURL('image/jpeg',.972).split(',')[1]}
 })
 const {png,...stats}=r
 console.log(name,stats);assert.equal(r.time,time);assert.equal(r.gl,0);assert.equal(r.idle,1)
 assert.ok(r.aligned<-.985,'camera is behind the last input')
 if(dir)fs.writeFileSync(path.join(dir,'pose-'+name+'.jpg'),Buffer.from(png,'base64'))
}
for(const [name,distance] of [['back',9],['run',10],['blade',12],['step',11]]){
 const state=await p.evaluate(([id,steps])=>{
   const flight=id==='blade'
   const key=(code,on)=>document.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
   qa.travel(flight?['cloud','云海长空',0,119,145,0,.01,true]:['home','沉舟古街',0,0,76,0,.045,false])
   qa.sim(42)
   if(id!=='back'){
     key('KeyW',true)
     if(id==='step'){key('Space',true);qa.sim(53)}
     else{
       if(flight)qa.sim(29)
       key('ShiftLeft',true);key('ShiftLeft',false)
       qa.sim(flight?29:49)
     }
   }
   const prior=qa.status
   key('KeyP',true);key('KeyP',false)
   key('KeyW',false);key('Space',false)
   if(qa.status.state!=='photo')throw Error('P failed')
   document.getElementById('portrait').click()
   for(let i=0;i<steps;i++)qa.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:60}))
   qa.sim(1)
   return {speed:prior.speed,d:qa.status.camDist,time:qa.status.time}
 },[name,distance])
 if(name==='blade')assert.ok(state.speed>48)
 if(name==='run')assert.ok(state.speed>7)
 const angle={blade:1.786,run:1.84,back:-.107,step:2.47}[name]
 await orbit(angle,name==='back'?-.096:name==='step'?.088:-.043)
 await shot(name,state.time)
 if(name==='back'){await orbit(3.49,-.042);await shot('full',state.time)}
 if(name==='blade'){await orbit(2.32,.08);await shot('edge',state.time)}
 await p.click('#return')
}
assert.deepEqual(errors,[])
console.log('PASS sword, sprint, forward, rear, step and bank in the camera available to players')
