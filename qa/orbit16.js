// Multi-revolution desktop camera tests, all events stay inside this document.
// Do not use OS input or native pointer lock, even in headless browsers.
const assert=require('node:assert/strict')
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const lockMock=await ev(()=>!!Object.getOwnPropertyDescriptor(document,'pointerLockElement')?.get&&Element.prototype.requestPointerLock===HTMLCanvasElement.prototype.requestPointerLock&&Object.hasOwn(HTMLCanvasElement.prototype,'requestPointerLock'))
assert(lockMock,'Missing isolated pointer fixture')
await ev(async()=>{
 const c=qa.renderer.domElement,standard=c.requestPointerLock
 const $=id=>document.getElementById(id)
 const fixture=window.orbit={policy:'allow',calls:[],state:()=>qa.status, $}
 const reject=()=>document.dispatchEvent(new Event('pointerlockerror'))
 c.requestPointerLock=function(options){
   fixture.calls.push([!!options?.unadjustedMovement,fixture.policy])
   switch(fixture.policy){
     case 'raw-denied':if(!options)return standard.call(this)
       return Promise.reject(new DOMException('unsupported','NotSupportedError'))
     case 'deny':queueMicrotask(reject);return Promise.reject(new DOMException('restricted','SecurityError'))
     case 'legacy':queueMicrotask(reject);return
     case 'late':return new Promise(done=>{fixture.grant=()=>{standard.call(this);done()}})
     default:return standard.call(this)
   }
 }
 fixture.wait=()=>new Promise(resolve=>setTimeout(resolve,4))
 fixture.key=(code,down)=>{for(const phase of down===undefined?['keydown','keyup']:[down?'keydown':'keyup'])document.dispatchEvent(new KeyboardEvent(phase,{code,bubbles:true,cancelable:true}))}
 fixture.delta=(x,dx=0,dy=0,y=innerHeight/2,target=c)=>{
   const args={clientX:x,clientY:y,movementX:dx,movementY:dy,pointerType:'mouse',pointerId:5,bubbles:true,cancelable:true}
   target.dispatchEvent(new PointerEvent('pointermove',args))
   target.dispatchEvent(new MouseEvent('mousemove',args))
 }
 fixture.warp=async(port,policy)=>{
   fixture.key('KeyM');await fixture.wait()
   fixture.policy=policy
   document.querySelector('[data-port="'+port+'"]').click()
   await fixture.wait()
   qa.sim(4)
 }
 $('quality').value='low';$('quality').dispatchEvent(new Event('change'))
 const enter=$('wxplay')||$('enter')
 enter.click();await fixture.wait()
})
const report=await ev(async()=>{
 const {delta,key,warp,state,wait,$}=orbit
 const canvas=qa.renderer.domElement
 const sweeps=[]
 const scale=.0021*Number($('sens').value)/100
 for(const port of ['home','sea','deep','stars']){
   await warp(port,'allow')
   const counts=state().yaw,iter=260,dx=106
   const pinned=(x,step)=>{for(let i=0;i<iter;i++)delta(x,step)}
   pinned(0,-dx)
   const left=state().yaw-counts
   qa.sim(135)
   const stopped=state().yaw-counts-left
   pinned(innerWidth-1,dx)
   const back=state().yaw-counts
   qa.sim(64)
   const returned=state().yaw-counts
   const mode=state().theme
   sweeps.push({port,mode,turns:left/Math.PI/2,error:Math.abs(iter*scale*dx-left),back,returned,stopped,
      lock:document.pointerLockElement===canvas,clean:$('edgeLook').hidden&&$('retryLook').hidden})
 }
 await warp('sea','allow')
 key('KeyW',true)
 for(let i=0;i<108;i++){delta(innerWidth-1,76);if(i%12===0)qa.sim(2)}
 const a=qa.p.clone();qa.sim(3);const d=qa.p.clone().sub(a),s=state()
 const aim=(-d.x*Math.sin(s.yaw)-d.z*Math.cos(s.yaw))/Math.hypot(d.x,d.z)
 key('KeyW',false)
 key('KeyI');await wait()
 const yaw=state().yaw;delta(0,-350);qa.sim(60)
 const free=state().yaw===yaw&&!document.pointerLockElement
 key('KeyI');await wait()
 const restored=document.pointerLockElement===canvas
 await warp('deep','deny')
 const denied=!document.pointerLockElement&&!$('retryLook').hidden&&$('edgeTurn').checked
 delta(700);delta(1,-699);const base=state().yaw
 qa.sim(2);const noTwitch=state().yaw===base
 qa.sim(216);const full=state().yaw-base
 const mark=state().yaw
 delta(3,2);qa.sim(118)
 const brake=state().yaw-mark
 const center=innerWidth>>1
 delta(center);delta(innerWidth-1,innerWidth-1-center)
 const right=state().yaw;qa.sim(220)
 const reverse=state().yaw-right
 document.documentElement.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'}))
 const stopped=state().yaw;qa.sim(110)
 const leave=state().yaw===stopped&&$('edgeLook').hidden
 delta(center,0);delta(0,-center);qa.sim(22)
 const active=!$('edgeLook').hidden
 key('KeyI');const off=state().yaw;delta(0,-100);qa.sim(80)
 const released=state().yaw===off&&$('edgeLook').hidden
 key('KeyI');await wait()
 delta(center,0);delta(0,-center);qa.sim(26)
 return {sweeps,aim,free,restored,denied,noTwitch,full,brake,reverse,leave,released,active,
   gl:qa.renderer.getContext().getError()}
})
console.log('angles',JSON.stringify(report))
for(const s of report.sweeps){
 assert(s.turns>8&&s.error<1e-7&&s.lock&&s.clean,s.mode+' lost movement')
 assert(Math.abs(s.back)+Math.abs(s.returned)+Math.abs(s.stopped)<1e-8,s.mode+' drift')
}
assert(report.aim>.94&&report.free&&report.restored)
assert(report.denied&&report.noTwitch&&report.full>6.283&&report.reverse< -6.283&&report.brake===0&&report.leave&&report.released&&report.active)
assert.equal(report.gl,0)
await p.screenshot({path:path.join(process.env.SEA_PROOF||'qa','orbit16-limited.jpg'),quality:91})
await ev(()=>orbit.key('Escape'))
await p.screenshot({path:path.join(process.env.SEA_PROOF||'qa','orbit16-help.jpg'),quality:91})
const retry=await ev(async()=>{
 const {$,wait,key,delta,state}=orbit,canvas=qa.renderer.domElement
 const status=$('lockState').textContent,options=!$('pointerHint').hidden&&!$('edgePref').hidden
 $('resume').click();await wait()
 orbit.policy='allow'
 const actions=state().adventure.shots
 $('retryLook').click();await wait()
 const locked=document.pointerLockElement===canvas&&orbit.calls.at(-1)[0]===false&&$('retryLook').hidden&&state().adventure.shots===actions
 key('Escape');orbit.policy='legacy'
 $('resume').click();await wait()
 const legacy=!document.pointerLockElement&&!$('retryLook').hidden
 key('Escape');orbit.policy='deny';$('edgeTurn').click()
 $('resume').click();await wait()
 const count=orbit.calls.length
 delta(innerWidth/2);delta(0,-innerWidth/2)
 const yaw=state().yaw;qa.sim(195)
 const disabled=yaw===state().yaw&&$('edgeLook').hidden
 for(let i=0;i<18;i++){
   const opts={bubbles:true,pointerId:3,button:0,pointerType:'mouse'}
   canvas.dispatchEvent(new PointerEvent('pointerdown',opts))
   canvas.dispatchEvent(new PointerEvent('pointerup',opts))
 }
 await wait()
 const noLockSpam=orbit.calls.length===count
 key('Escape');$('edgeTurn').click()
 orbit.policy='late';$('resume').click();await wait()
 window.dispatchEvent(new Event('blur'))
 orbit.grant();await wait()
 window.dispatchEvent(new Event('focus'));await wait()
 const paused=!document.pointerLockElement&&state().state==='pause'&&!qa.keys.size
 orbit.policy='allow';$('resume').click();await wait()
 const back=document.pointerLockElement===canvas
 document.exitPointerLock();await wait()
 const unlock=state().state==='pause'&&!document.pointerLockElement
 return {status,options,locked,legacy,disabled,noLockSpam,paused,back,unlock,gl:qa.renderer.getContext().getError()}
})
console.log('recovery',JSON.stringify(retry))
assert(retry.status==='窗口受限'&&retry.options&&retry.locked&&retry.legacy&&retry.disabled&&retry.noLockSpam&&retry.paused&&retry.back&&retry.unlock)
assert.deepEqual(errors,[])
assert.equal(retry.gl,0)
console.log('PASS 8+ full turns both ways in four zones, stationary stops, flight alignment, fallback, retry and foreground safety')
