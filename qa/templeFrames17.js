// Normal flight framing followed by five extra inspection angles.
const save=(name,png)=>{if(process.env.SEA_PROOF)require('fs').writeFileSync(path.join(process.env.SEA_PROOF,'sect-'+name+'.jpg'),Buffer.from(png,'base64'))}
await play()
await ev(()=>{const q=document.querySelector('#quality');q.value='ultra';q.dispatchEvent(new Event('change'))})
for(let [name,args] of Object.entries({stars:[0,385,61,0,.081],close:[1,369,25,0,.33],high:[98,436,100,.68,-.4],main:[0,386,-49,0,.16],roof:[3,391,-38,-.25,.04],door:[1,369,51,0,.15],ground:[4,383,-48,0,.3],rail:[-44,377,-16,.5,.06]})){
let [png,stat,frame]=await p.evaluate(args=>{qa.travel(['stars','天外星阙',...args,true]);qa.sim(21);return [qa.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1],qa.status.info,qa.status.p]},args)
save(name,png); console.log(name,stat.calls,stat.triangles,frame)
}
await ev(()=>{const q=document.querySelector('#quality');q.value='ultra';q.dispatchEvent(new Event('change'));qa.travel(['stars','天外星阙',0,385,-53,0,.22,true]);qa.sim(45);qa.change('photo')})
for(const [name,args] of Object.entries({grain:[4.75,387.05,-61.6,0,.29],plaque:[0,386,-59.5,0,.14],beam:[-5.46,387.3,-62.49,-.56,.36],porch:[-9,385.5,-57,-.74,.32],inner:[2,387.2,-68,2.7,.22]})){
const png=await p.evaluate(([x,y,z,yaw,pitch])=>{
 const q=qa,c=q.camera;c.fov=51;c.updateProjectionMatrix();c.position.set(x,y,z);c.rotation.set(pitch,yaw,0,'YXZ');c.updateMatrixWorld()
 q.renderer.render(q.scene,c);return q.renderer.domElement.toDataURL('image/jpeg',.98).split(',')[1]},args)
save(name,png)}
if(await ev(()=>qa.renderer.getContext().getError()))throw Error('GL error in temple review')
