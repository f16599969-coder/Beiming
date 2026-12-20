import {tr} from './enEvents.js'
// Native pointer lock consumes only relative movement. It has no edge,
// velocity or inertia. A restricted window can opt in to a separate pan
// zone at the sides. Both paths feed the same camera and flight controls.
export function desktopLook(canvas,move,enabled){
 let last=null,pair=null,lockAt=-Infinity
 const byId=id=>document.getElementById(id)
 const note=byId('edgeLook'),pan=byId('edgeTurn')
 const retry=byId('retryLook'),hint=byId('pointerHint')
 let mode='idle',edge=0,age=0,depth=0,clamped=0
 function brake(){
   edge=0;age=depth=clamped=0
   if(!note.hidden)note.hidden=true
 }
 function reset(){
   last=pair=null;brake()
   canvas.style.cursor=enabled()?'none':''
 }
 function status(next){
   mode=next
   const denied=next==='denied'
   const limited=denied||next==='window'
   hint.hidden=!denied
   byId('edgePref').hidden=!limited
   byId('lockState').textContent=tr(next==='locked'?'已启用':denied?'窗口受限':next==='request'?'连接中':'')
   retry.hidden=!denied||!enabled()
   if(!limited)brake()
 }
 function atEdge(x,y,dx,same,relative){
   if((mode!=='denied'&&mode!=='window')||!pan.checked)return false
   // Only start after an actual outward sweep. A world loaded underneath
   // a resting cursor, entering from another tab, or a vertical move is inert.
   const band=Math.min(32,Math.max(15,innerWidth*.014))
   const side=x<band?-1:x>=innerWidth-band?1:0
   if(!side||x<0||x>=innerWidth||y<0||y>=innerHeight){
     const stop=edge&&age>.055&&dx*edge<0&&Math.abs(dx)<18
     brake()
     return stop
   }
   if(edge&&side!==edge)brake()
   if(dx*side<0){
     // A tiny inward correction stops a turn without kicking the view back.
     const stop=edge&&age>.055&&Math.abs(dx)<18
     brake()
     return stop
   }
   if(!same||!dx)return false
   // Some embedded browsers keep forwarding real motion even when the
   // absolute coordinate is pinned. Prefer it, never integrate it twice.
   if(relative){
     brake();clamped=side
     return false
   }
   if(clamped===side)return false
   if(!edge){
     edge=side
     note.dataset.side=edge<0?'left':'right'
   }
   depth=Math.max(0,Math.min(1,1-Math.min(x,innerWidth-1-x)/band))
   return false
 }
 // Return an angle per simulation step, independent of FPS and DPI.
 // The native path never enters here, even at a fixed clientX of zero.
 function panAngle(dt){
   if(!edge)return 0
   if(!enabled()||document.pointerLockElement||!pan.checked){brake();return 0}
   const previous=age
   age+=dt
   if(age<=.055)return 0
   if(note.hidden)note.hidden=false
   // Integral of a smoothstep ramp from rest to the selected turn rate.
   const area=t=>{
     const x=Math.max(0,t-.055),u=Math.min(1,x/.145)
     return x>=.145?x-.0725:.145*u*u*u*(1-.5*u)
   }
   return edge*(.7+1.68*depth)*(area(age)-area(previous))
 }
 pan.onchange=brake
 const boost=(v,size)=>Math.max(0,1-Math.min(v,size-v)/Math.max(1,size*.115))
 function sample(e,locked,id){
   const x=e.clientX,y=e.clientY,rx=Number(e.movementX)||0,ry=Number(e.movementY)||0
   if(!Number.isFinite(x+y+rx+ry))return false
   if(locked){
     // Reject the single centre warp on acquisition and pathological OS
     // coordinate jumps, but keep genuine fast sweeps (including high DPI).
     if(!rx&&!ry||Math.abs(rx)>Math.max(3200,innerWidth*2.6)||Math.abs(ry)>Math.max(2400,innerHeight*2.6))return false
     if(performance.now()-lockAt<55&&Math.hypot(rx,ry)>135&&
       (Math.abs(Math.abs(rx)-innerWidth/2)<3||Math.abs(Math.abs(ry)-innerHeight/2)<3))return false
     move(rx,ry);return true
   }
   const prev=last
   last={x,y,id}
   const same=prev&&prev.id===id
   // A browser can clamp client coordinates at the bezel, or in an
   // embedded view, while still forwarding useful relative samples.
   let dx=same?x-prev.x:0,dy=same?y-prev.y:0
   if(Math.abs(dx)>innerWidth*.78&&Math.abs(dx-rx)>3)dx=0
   if(Math.abs(dy)>innerHeight*.78&&Math.abs(dy-ry)>3)dy=0
   const relative=same&&x===prev.x&&rx!==0
   if(!dx&&Math.abs(rx)<=(same?innerWidth:110))dx=rx
   if(!dy&&Math.abs(ry)<=(same?innerHeight:90))dy=ry
   if(atEdge(x,y,dx,same,relative)){
     if(dy)move(0,dy)
     return true // also consume the compatibility mouse event
   }
   if(!dx&&!dy)return false
   move(dx*(1+.36*boost(same?(x+prev.x)*.5:x,innerWidth)**2),dy)
   return true
 }
 function input(e){
   if(e.pointerType&&e.pointerType!=='mouse'||e.sourceCapabilities?.firesTouchEvents)return
   if(!enabled()){last=pair=null;brake();return}
   const pointer=e.type==='pointermove'
   const locked=document.pointerLockElement===canvas
   if(document.pointerLockElement){if(edge)brake();if(!locked)return}
   // Pointer and its compatibility MouseEvent can both arrive, or only one
   // can arrive. A zero relative pointer event must not swallow a real mouse move.
   const old=pair;pair=null
   // Chromium delivers fractional CSS coordinates in a PointerEvent, then
   // the compatibility MouseEvent truncates them. Equal integers are not
   // guaranteed, even with pointer lock. Compare motion as well, so a
   // following mouse-only reversal at the same clamped location survives.
   if(!pointer&&old&&old.locked===locked&&Math.abs(old.x-e.clientX)<1.01&&Math.abs(old.y-e.clientY)<1.01){
     const gap=Math.abs(e.timeStamp-old.stamp)
     const match=old.dx===e.movementX&&old.dy===e.movementY
     if(gap<12&&(!e.movementX&&!e.movementY||old.applied&&(match||gap<.05||old.burst)))return
   }
   const id=e.pointerId??last?.id??1
   const points=pointer&&e.getCoalescedEvents?.()
   let applied=false
   if(points?.length>1)for(const pt of points)applied=sample(pt,locked,id)||applied
   if(!applied)applied=sample(e,locked,id)
   if(pointer)pair={locked,x:e.clientX,y:e.clientY,stamp:e.timeStamp,dx:e.movementX,dy:e.movementY,burst:points?.length>1,applied}
 }
 document.addEventListener('pointermove',input,true)
 document.addEventListener('mousemove',input,true)
 document.documentElement.addEventListener('pointerleave',reset)
 document.documentElement.addEventListener('mouseleave',reset)
 document.addEventListener('pointercancel',reset,true)
 document.addEventListener('pointerlockchange',()=>{lockAt=performance.now();reset()})
 document.addEventListener('visibilitychange',reset)
 window.addEventListener('resize',reset)
 window.addEventListener('blur',reset)
 window.addEventListener('pagehide',reset)
 return {reset,status,panAngle}
}
