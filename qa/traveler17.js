// Same render paths and models as the game. Compare clips at reproducible times.
const fs=require('fs'),errors=[],assert=require('node:assert/strict')
const dir=process.env.SEA_PROOF,tag=process.env.HERO_TAG||'hero'
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,191))})
await play()
await ev(()=>{
 const q=document.getElementById('quality');q.value='ultra';q.dispatchEvent(new Event('change'))
 qa.travel(['home','沉舟古街',0,0,76,0,.055,false]);qa.sim(50);qa.change('photo')
})
function save(name,data){
 if(dir)fs.writeFileSync(path.join(dir,tag+'-'+name+'.jpg'),Buffer.from(data,'base64'))
}
const portrait=await ev(()=>{
 document.querySelector('#portrait').click();qa.sim(2)
 const grab=()=>qa.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]
 const accumulate=()=>{
   const initial=qa.camera.projectionMatrix.clone()
   for(let i=0;i<10;i++)qa.sim(0)
   if(!initial.equals(qa.camera.projectionMatrix)||qa.renderer.info.render.calls!==1)throw Error('still did not converge')
   return grab()
 }
 const a=accumulate()
 for(let i=0;i<4;i++)qa.renderer.domElement.dispatchEvent(new WheelEvent('wheel',{deltaY:-80}))
 qa.sim(6)
 const first=grab(),b=accumulate()
 if(first===b)throw Error('subpixel passes did not change the image')
 const toggle=id=>{document.querySelector('#'+id).click();qa.sim(2)}
 toggle('maskStyle');const mask=grab(),worn=qa.player.wardrobe.mask.visible
 toggle('maskStyle');toggle('attire');const armor=grab(),outfit=qa.player.wardrobe.silk
 toggle('attire');toggle('portrait')
 if(!worn||qa.player.wardrobe.mask.visible||outfit||!qa.player.wardrobe.silk)throw Error('portrait options failed to restore')
 return [a,b,mask,armor,first]
})
save('portrait',portrait[0]);save('close',portrait[1])
save('mask',portrait[2]);save('armor',portrait[3])
save('sample',portrait[4])
if(process.env.PORTRAIT_ONLY==='1'){
 assert.deepEqual(errors,[])
 console.log('PASS 9 / 5 subpixel samples, zoom, new clothes and mask invalidate the old view')
 return
}
const list=await p.evaluate(()=>{
 const q=qa,f=q.player,P=f.root,s=q.scene,c=q.camera,origin=q.p.clone()
 const pos=(x,y,z)=>origin.clone().add({x,y,z})
 const shots={}
 function shot(name,x,y,z,at=1,zoom=42){
   c.fov=zoom;c.updateProjectionMatrix();c.position.copy(pos(x,y,z));c.lookAt(pos(0,at,0));c.updateMatrixWorld()
   q.renderer.render(s,c);shots[name]=q.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]
 }
 function grip(name,side=1,dx=.372,dy=.102,dz=-.21){
   const o=f.hands[side],a=o.localToWorld(origin.clone().set(0,-.077,0))
   c.fov=33;c.updateProjectionMatrix();c.position.copy(a).add({x:dx,y:dy,z:dz});c.lookAt(a);c.updateMatrixWorld()
   q.renderer.render(s,c);shots[name]=q.renderer.domElement.toDataURL('image/jpeg',.943).split(',')[1]
 }
 let t=4.22
 function step(n,speed=0,fly=0,turn=0,attack=0,dt=1/60){
   for(let k=0;k<n;k++){
     t+=dt
     f.update(t,dt,speed,!fly,0,0,fly,fly,turn,0,0,0,0,0,0,attack,attack?k*dt:99,0,{speed,forward:speed,side:0,vertical:0,pitch:0,bank:turn,boost:speed>40,guard:0})
   }
 }
 step(84);P.visible=true;P.rotation.y=0
 shot('front',.38,1.26,-2.98)
 shot('coat',.36,1.25,-1.51,1.12,39)
 shot('cuff',.98,1.026,-.86,.954,36)
 grip('open');grip('other',0,-.28,-.063,-.346)
 shot('back',-.32,1.29,3.2)
 shot('left',2.95,1.19,-.42)
 shot('head',.21,1.677,-.64,1.65,39)
 shot('eyes',.022,1.621,-.371,1.61,35)
 shot('profile',-.69,1.642,-.22,1.65,38)
 shot('under',-.266,1.357,-.477,1.547,32)
 shot('brow',-.156,1.736,-.397,1.602,35)
 shot('locks',.39,1.63,.73,1.56,43)
 shot('bun',.089,2.257,.175,1.64,38)
 shot('hairpin',-.42,1.953,.26,1.719,35)
 step(95,4.8);shot('walk',2.94,1.17,-.27)
 let high=0,v=7.3
 for(let j=0;j<57;j++){
   t+=1/60
   v-=20/60;high=Math.max(0,high+v/60)
   f.update(t,1/60,4.8,high===0,high?v:0,high?0:Math.max(0,.75-(j-43)*.08),0,0,0,0,0,0,0,0,0,0,99,0,{speed:4.8,forward:4.8,side:0,vertical:high?v:0,pitch:0,bank:0,boost:0,guard:0,gap:high})
   if([3,10,18,20,23,27,30,36,41,45,55].includes(j))shot('jump'+j,3.25,1,-.52,.98)
 }
 for(let j=0;j<4;j++){step(j===0?41:8,10);shot('run'+j,3.14,1.09,-.76)}
 step(60,26,1);shot('blade',.72,1.71,3.35,1,46);shot('sail',3.27,1.19,-.42,1,45)
 grip('sign',1,.341,.112,-.326);grip('balance',0,-.31,.154,.224)
 step(72,52,1,.23);shot('rush',2.6,1.37,1.81,.85,50)
 grip('fast',1,.28,.214,-.282)
 step(26,52,1,-.78);shot('turn',2.74,1.42,1.97,.91,49)
 for(let j=0;j<3;j++){step(12,0,1);shot('rest'+j,2.74,1.42,1.97,.91,49)}
 step(58);step(17,0,0,0,1);shot('sword',.58,1.24,-3.12,.9,48)
 for(const a of [6,7]){
   step(49);step(8,0,0,0,a)
   grip('grip'+a);grip('palm'+a,1,-.142,-.289,-.329)
   shot('art'+a,.92,1.31,-3.15,1.014,52)
 }
 step(49,28,1)
 for(let k=0;k<=9;k++){
   t+=1/60
   f.update(t,1/60,28,false,0,0,1,1,.05,0,0,0,0,0,0,8,k/60,0,{speed:28,forward:28,side:0,vertical:0,pitch:0,bank:.05,boost:0,guard:0})
   shot('cast'+k,1.74,1.47,-2.37,.965,53)
 }
 let calls=0,tri=0
 P.traverseVisible(o=>{if(o.isMesh){calls++;tri+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}})
 return {shots,tri:Math.round(tri),calls,gl:q.renderer.getContext().getError()}
})
for(const [name,image] of Object.entries(list.shots))save(name,image)
console.log(tag,list.calls,list.tri,list.gl,errors);assert.equal(list.gl,0);assert.deepEqual(errors,[])
