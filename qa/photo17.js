// Orbit a frozen action in the regular photo mode. Use the real canvas,
// wheel handler and emulated touch records, without a native pointer lock.
const fs=require('node:fs'),assert=require('node:assert/strict'),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
const dir=process.env.SEA_PROOF,base=process.env.LENS_BASE==='1'
const prefix='lens-'+(mobile?'touch-':'desk-')+(base?'before-':'after-')
const cdp=mobile?await p.context().newCDPSession(p):null
const touch=(kind,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints})
const pause=()=>ev(()=>{qa.change('photo');qa.sim(1);return qa.status.time})
const button=id=>mobile?p.tap('#'+id):p.click('#'+id)
const take=async key=>{
 const state=await p.evaluate(grab=>{
   const {camera:c,p,renderer:r,player}=qa
   const frames=mobileView=>mobileView?5:9
   // Wait for ordinary orbit easing, then inspect the static cost.
   qa.sim(60)
   const at=c.projectionMatrix.clone(),view=c.matrixWorld.clone(),still=frames(matchMedia('(pointer:coarse)').matches)
   let last
   for(let i=0;i<still+1;i++){
     qa.sim(0)
     if(!at.equals(c.projectionMatrix)||!view.equals(c.matrixWorld))throw Error('drifting lens')
     if(i===still-1)last=r.domElement.toDataURL('image/jpeg',.943)
   }
   const img=r.domElement.toDataURL('image/jpeg',.943)
   return {image:grab?img.split(',')[1]:null,cost:qa.status.info.calls,still:last===img,aspect:c.aspect,clock:qa.status.time,angle:qa.status.yaw,dist:qa.status.camDist,
     foot:p.clone().project(c).y,top:player.head.localToWorld(p.clone().set(0,.320,0)).project(c).y,
     wind:qa.scene.getObjectByName('踏云 · 飞绡').visible,gl:r.getContext().getError()}
 },!!dir)
 const {image,...record}=state
 if(dir&&image)fs.writeFileSync(path.join(dir,prefix+key+'.jpg'),Buffer.from(image,'base64'))
 console.log(key,record)
 assert.equal(state.gl,0)
 if(!base){assert.equal(record.cost,1,key+' must idle after settling');assert.ok(record.still,key+' keeps moving')}
 return record
}
await play()
await ev(()=>{
 const el=document.querySelector('#quality');el.value='ultra';el.dispatchEvent(new Event('change'))
 qa.travel(['home','沉舟古街',0,0,76,0,.04,false]);qa.sim(32)
})
const now=await pause()
await take('wide')
await button('portrait')
const close=await take('head')
if(!mobile){
 await p.mouse.move(490,305)
 for(let i=0;i<18;i++)await p.mouse.wheel(0,85)
}else{
 const pair=d=>[{id:11,x:206-d,y:370},{id:12,x:206+d,y:370}]
 await touch('Start',...pair(165))
 for(const d of [126,82,59,47,36])await touch('Move',...pair(d))
 await touch('End')
}
const body=await take('body')
if(!base){
 assert.ok(body.dist>3&&body.foot>-.91&&body.top<.92&&body.top-body.foot>.68,'full outfit framing')
 assert.ok(Math.abs(body.angle-close.angle)<1e-6,'pinch changed angle')
}
if(mobile){
 await touch('Start',{id:7,x:64,y:357})
 await touch('Move',{id:7,x:118,y:357})
 await touch('Move',{id:7,x:230,y:357})
 await touch('End')
}else{
 await p.mouse.move(220,352);await p.mouse.down();await p.mouse.move(910,351,{steps:7});await p.mouse.up()
}
const side=await take('side')
assert.ok(Math.abs(side.angle-body.angle)>.33,'single drag after pinch')
assert.equal(side.clock,now)
if(mobile){
 await p.setViewportSize({width:860,height:412})
 await p.waitForFunction(()=>innerWidth>innerHeight&&qa.camera.aspect>1)
 await take('landscape')
}
await button('portrait')
await p.waitForFunction(()=>document.getElementById('portrait').textContent==='人物特写')
const restored=await take('return')
assert.ok(Math.abs(restored.angle)<1e-6&&restored.dist>5,'restore was ignored')
if(mobile){
 for(const id of ['attire','maskStyle']){
   const worn=()=>ev(()=>[qa.player.wardrobe.silk,qa.player.wardrobe.mask.visible])
   const old=await worn();await button(id)
   const once=await worn()
   assert.notDeepEqual(old,once,id+' tap was lost or toggled twice')
   await button(id);assert.deepEqual(await worn(),old)
 }
}
await button('return')
await p.waitForFunction(()=>qa.status.state==='play')
const inAir=await p.evaluate(touchscreen=>{
 qa.travel(['home','沉舟古街',0,0,76,0,.04,false]);qa.sim(11)
 for(const code of ['KeyW','Space'])document.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true}))
 qa.sim(56)
 const wind=qa.scene.getObjectByName('踏云 · 飞绡').visible
 if(touchscreen){document.getElementById('menu').click();document.getElementById('snap').click()}
 else qa.change('photo')
 for(const code of ['Space','KeyW'])document.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))
 return {wind,clock:qa.status.time}
},mobile)
const still=await take('cloudstep')
assert.ok(inAir.wind)
if(!base){assert.ok(still.wind,'entering photo hid cloudstep');assert.equal(still.clock,inAir.clock)}
await button('return')
await p.waitForFunction(()=>qa.status.state==='play')
const back=await ev(()=>{qa.sim(130);return [qa.status.grounded,qa.status.state,qa.status.info.calls>10,qa.scene.getObjectByName('踏云 · 飞绡').visible]})
assert.deepEqual(back,[true,'play',true,false])
assert.deepEqual(errors,[])
console.log(base?'BASELINE':'PASS portrait, full outfit, orbit, touch, frozen cloudstep and resume')
