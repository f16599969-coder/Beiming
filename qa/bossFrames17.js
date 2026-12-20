// Assisted stills for reviewing the boss mesh and strike timing.
// This skips the early waves. qa/fiends14.js wins the encounter with normal skills.
const fs=require('fs')
await play()
await ev(()=>{const q=document.querySelector('#quality');q.value='ultra';q.dispatchEvent(new Event('change'))})
const report=await ev(()=>{
 qa.travel(['cloud','云海长空',0,90,74,0,.124,true])
 qa.arena.invoke(8)
 qa.sim(338)
 const e=qa.arena.event
 for(let i=0;i<90&&!e.band.some(f=>f.active&&f.boss);i++){
  for(const f of e.band)if(f.active&&!f.boss)e.hurt(f,1e6,'bolt')
  qa.sim(32)
 }
 const f=e.band.find(f=>f.active&&f.boss)
 if(!f)throw Error('missing boss')
 window.foe=f
 qa.sim(88)
 return [e.status,f.pos.toArray(),f.model.root.position.toArray(),f.model.root.scale.toArray(),f.yaw]
})
console.log(report)
for(let [step,n,style] of [['appear',1],['lock',7,'x'],['face',20,'face'],['wind',70],['eruption',52],['enraged',12,'hurt'],['wide',71],['slash',0,'swing'],['strike',0,'blade'],['cut',11],['burn',27,'kill'],['cinder',30]]){
 const a=await p.evaluate(([n,style])=>{
   const f=foe,e=qa.arena.event
   if(style==='x')for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{code:'KeyX',bubbles:true}))
   if(style==='hurt')e.hurt(f,.64*f.maxHp,'bolt')
   if(style==='kill')e.hurt(f,100000,'bolt')
   if(style==='swing')for(let j=0;j<182&&(f.act?.kind!=='cleave'||f.wind<.76);j++)qa.sim(4)
   if(style==='blade')for(let j=0;j<12&&f.act?.kind==='cleave'&&f.wind<.96;j++)qa.sim(1)
   qa.sim(n)
   if(style==='face'){
     const ray=qa.p.clone().sub(f.pos);ray.y=0;ray.normalize()
     qa.camera.position.copy(f.pos).addScaledVector(ray,7.5);qa.camera.position.y+=5.5
     qa.camera.lookAt(f.pos.clone().add({x:0,y:5.3,z:0}));qa.renderer.render(qa.scene,qa.camera)
   }
   return [qa.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1], f.act?.kind,f.wind,f.pos.toArray(),qa.arena.duel.target?.boss,qa.renderer.getContext().getError()]
 },[n,style])
 const png=a.shift()
 if(process.env.SEA_PROOF)fs.writeFileSync(path.join(process.env.SEA_PROOF,'boss-'+step+'.jpg'),Buffer.from(png,'base64'))
 if(a.at(-1)!==0)throw Error('GL error in '+step)
 console.log(step,...a)
}
