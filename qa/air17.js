const assert=require('node:assert/strict'),fs=require('node:fs'),faults=[]
p.on('pageerror',e=>faults.push(e.message))
p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,250))})
await play()
await ev(()=>{
 const e=document.querySelector('#quality');e.value='ultra';e.dispatchEvent(new Event('change'))
 qa.travel(['cloud','云海长空',0,96,96,0,-.29,true]);qa.sim(45)
})
const tour=await p.evaluate(()=>{
 const images={},q=qa,emit=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
 const shoot=(name,n=1)=>{
   if(n)q.sim(n)
   images[name]=q.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
 }
 const side=(name,x,h,z,at,zoom=45)=>{
   const c=q.camera,o=q.p.clone(),saved=c.clone()
   c.fov=zoom;c.updateProjectionMatrix();c.position.copy(o).add({x,y:h,z})
   c.lookAt(o.x,o.y+at,o.z);c.updateMatrixWorld()
   q.renderer.render(q.scene,c)
   shoot(name,0)
   c.copy(saved)
 }
 shoot('cloud')
 q.travel(['cloud','云海长空',86,120,99,.715,-.578,true]);shoot('town',49)
 q.travel(['cloud','云海长空',0,119,145,0,.01,true]);shoot('moor',40)
 emit('KeyW',true);shoot('lift',29);side('glide',3.5,1.26,-1.77,.92,39)
 emit('ShiftLeft',true);emit('ShiftLeft',false)
 shoot('boost',29);side('fast',3.86,1.12,-.76,.88,41)
 shoot('breeze',22);side('face',1.29,1.46,-2.42,1.16,36)
 const speed=q.status.speed
 emit('KeyW',false);shoot('brake',27)
 q.travel(['stars','天外星阙',66,412,99,.61,-.144,true]);shoot('sect',59)
 q.travel(['deep','倒悬海',1,198,78,0,-.04,true]);shoot('deep',57)
 q.travel(['palace','海月宫',0,209,11,0,.008,true]);shoot('palace',49)
 q.travel(['home','沉舟古街',0,0,76,0,.252,false]);shoot('street',41)
 return {images,speed,gl:q.renderer.getContext().getError()}
})
if(process.env.SEA_PROOF)for(const [label,data] of Object.entries(tour.images))fs.writeFileSync(path.join(process.env.SEA_PROOF,(mobile?'m-':'')+'air-'+label+'.jpg'),Buffer.from(data,'base64'))
console.log(Object.keys(tour.images),tour.speed,tour.gl,faults)
assert.equal(tour.gl,0);assert.deepEqual(faults,[])
if(!mobile)assert(tour.speed>45)
