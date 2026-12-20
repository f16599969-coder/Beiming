const assert=require('node:assert/strict'),errors=[]
p.on('pageerror',e=>errors.push(e.message));await play()
const result=await p.evaluate(()=>{
 const press=(code,hold=true)=>document.dispatchEvent(new KeyboardEvent(hold?'keydown':'keyup',{code,bubbles:true}))
 function tap(code){press(code);press(code,false)}
 const go=()=>{qa.travel(['home','沉舟古街',0,0,76,0,.04,false]);qa.sim(5)}
 const step=qa.scene.getObjectByName('踏云 · 飞绡')
 go();tap('Space');qa.sim(20);let hop=qa.p.y;qa.sim(40)
 const normal=qa.status.grounded
 go();press('Space');press('KeyW');qa.sim(56)
 const shot=qa.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
 const lift=qa.p.y,move=76-qa.p.z,visible=step.visible,sword=qa.status.sword
 press('KeyW',false);press('Space',false);qa.sim(58);const release=qa.status.grounded
 go();press('Space');qa.sim(198);const recharged=qa.status.grounded&&!step.visible;press('Space',false)
 go();press('Space');qa.sim(22);tap('KeyF');qa.sim(27);const switchOK=!step.visible&&qa.status.sword;press('Space',false)
 go();const roof=qa.world.box(0,76,5,5,3.7,4.1);press('Space');qa.sim(85)
 const safe=qa.p.y<1.99&&!qa.world.test(...[qa.p.x,qa.p.z,qa.p.y]);press('Space',false)
 return {hop,normal,lift,move,visible,sword,release,recharged,switchOK,safe,shot,gl:qa.renderer.getContext().getError()}
})
const {shot:pic,...data}=result;console.log(data)
if(process.env.SEA_PROOF)require('fs').writeFileSync(path.join(process.env.SEA_PROOF,'jump.jpg'),Buffer.from(pic,'base64'))
assert(data.hop>1&&data.hop<1.6&&data.normal&&data.lift>2.5&&data.move>5&&data.visible&&!data.sword&&data.release&&data.recharged&&data.switchOK&&data.safe&&!data.gl)
assert.deepEqual(errors,[])
