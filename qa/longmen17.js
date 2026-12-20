const assert=require('node:assert/strict'),fs=require('fs'),errors=[]
p.on('pageerror',a=>errors.push(String(a)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,138))})
const proof=process.env.SEA_PROOF
function save(name,data){
 if(proof)fs.writeFileSync(path.join(proof,(mobile?'m-':'')+'journey-'+name+'.jpg'),Buffer.from(data,'base64'))
}
await play()
if(mobile){
 const cd=await p.context().newCDPSession(p)
 const hold=async(id,n)=>{
  const r=await p.locator(id).boundingBox()
  assert(r,id)
  const point={x:r.x+r.width/2,y:r.y+r.height/2}
  await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
  const mid=await p.evaluate(n=>{qa.sim(n);return [qa.p.y,qa.scene.getObjectByName('踏云 · 飞绡').visible]},n)
  await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await sim(61)
  return [...mid,await ev(()=>qa.status.grounded)]
 }
 await ev(()=>{qa.travel(['home','沉舟古街',0,0,76,0,.095,false]);qa.sim(11)})
 const lift=await hold('#jump',46)
 console.log('touch lift, ribbons, landing',lift);assert(lift[0]>2.5&&lift[1]&&lift[2])
 await p.tap('#location');await p.tap('[data-port="dragon"]')
}else{
 await p.keyboard.press('KeyM')
 await p.locator('[data-port="dragon"]').click()
}
const trial=await p.evaluate(()=>{
 const marks={},log=[],press=(code,down=true)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
 const shot=label=>{marks[label]=qa.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]}
 qa.sim(10)
 const start=qa.status.p,theme=qa.status.theme
 shot('bridge')
 press('KeyW')
 let crossed=false
 for(let i=0;i<85&&qa.p.z> -162.72;i++){
   qa.sim(14)
   if(qa.beyond.gate.status.crossing&&!crossed){shot('spray');crossed=true}
   if(i%5===0)log.push(qa.status.p.map(x=>+x.toFixed(2)))
 }
 press('KeyW',false)
 qa.sim(33);shot('dragon')
 const end=qa.status.p,ground=qa.status.grounded,label=qa.status.action
 return {marks,log,start,end,ground,theme,crossed,label,gate:qa.beyond.gate.status}
})
for(const [label,data] of Object.entries(trial.marks))save(label,data)
delete trial.marks;console.log('walk',trial)
assert.equal(trial.theme,'龙门悬瀑');assert(trial.ground&&trial.crossed&&trial.gate.visited&&trial.end[2]<-162.4)
assert.match(trial.label,/叩珠唤龙/)
async function use(){if(mobile)await p.tap('#event');else await p.keyboard.press('KeyE')}
await use()
const frames=await ev(()=>{
 const a=[]
 for(const n of [4,18,29,43,46]){
   qa.sim(n);a.push([qa.beyond.gate.status.light,qa.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]])
 }
 return a
})
for(let i=0;i<frames.length;i++)save('wake'+i,frames[i][1])
assert(frames.at(-1)[0]>.92)
await use();await sim(136);assert(await ev(()=>!qa.beyond.gate.status.awake&&qa.beyond.gate.status.light<.06))
await ev(()=>{qa.travel(['stars','天外星阙',0,382.35,-60,0,.24,false]);qa.sim(16)})
const hint=await ev(()=>[qa.status.action,qa.status.p])
console.log('lamp',hint);assert.match(hint[0],/点亮七星灯/)
await use()
const sky=await ev(()=>{
 const lamps=[]
 for(let n of [36,76,240]){
   qa.sim(n);lamps.push(qa.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1])
 }
 const label=qa.status.action
 qa.place(-16,400,-40,-.94,.21);qa.sim(1)
 lamps.push(qa.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1])
 for(const view of [[56,441,-173,Math.PI,-.20],[62,433,10,.18,-.07]]){
   qa.place(...view);qa.sim(1)
   lamps.push(qa.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1])
 }
 return {lamps,label,err:qa.renderer.getContext().getError()}
})
sky.lamps.forEach((image,i)=>save('lights'+i,image))
console.log(sky.label,sky.err,errors);assert.match(sky.label,/收起引路星灯/)
assert.equal(sky.err,0);assert.deepEqual(errors,[])
console.log('PASS map to bridge, water crossing, altar response and seven star route',mobile?'mobile emulation':'desktop')
