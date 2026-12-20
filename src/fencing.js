import {tr} from './enEvents.js'
import * as T from 'three'
import {makeCelestial} from './celestial'
import {clamp} from './ocean'

const V=T.Vector3,$=id=>document.getElementById(id)
const reach=4.05, radius=88
const timeToHit=[0,.1,.125,.18],cadence=[0,.3,.32,.46]
export function swordplay(root,api,world,foes,ruin,ctx){
 const {camera}=api,fx=makeCelestial(root,api)
 let target,guarding,guardAt,guard,parry,dodgeAt,dash,blinkAt,arrival,nextCut,cutAt,cut,hitAt,mark,chain,chainTo,hits,blocked,evaded,reflected,ultAt,los,again,streak,lastDamage,enhancedTo
 const body=new V(),temp=new V(),forward=new V(),screen=new V(),dir=new V()
 const waves=[]
 let t=0
 function reset(){
   release();waves.length=0;target=mark=dash=null;guard=parry=cut=chain=blocked=evaded=reflected=hits=los=streak=0
   guardAt=dodgeAt=blinkAt=ultAt=nextCut=cutAt=chainTo=lastDamage=enhancedTo=-100
   for(const f of foes)f.stun=-100
   arrival=hitAt=Infinity;fx.reset()
   $('focus').hidden=$('flow').hidden=true
 }
 function release(){guarding=false;again=-100}
 function free(a,b){
   const d=a.distanceTo(b)
   if(d<.2)return true
   if(ctx.trace(a,dir.subVectors(b,a).normalize(),d-.16,false,true).hit)return false
   // The landscape and the non-destructible stone foundations also block sight.
   for(let i=.42;i<d-.36;i+=.65)if(world.occluded(a.x+dir.x*i,a.y+dir.y*i,a.z+dir.z*i))return false
   return true
 }
 function source(p){body.copy(p);body.y+=1.17}
 function choose(p,cycle=false,near=false){
   source(p);camera.getWorldDirection(forward)
   let best=Infinity,res=null
   for(const f of foes){
     if(!f.active||cycle&&target===f)continue
     const d=f.pos.distanceTo(body)
     if(d>(near?reach+f.r:125))continue
     const facing=forward.dot(temp.subVectors(f.pos,body).normalize())
     if(near&&facing<.28)continue
     const score=cycle&&target?(f.i-target.i+foes.length)%foes.length:1-facing+d*.0055
     if(score<best&&free(body,f.pos)){best=score;res=f}
   }
   return res
 }
 function lock(p,cycle=false,silent=false){
   if(target&&!cycle){target=null;return}
   const next=choose(p,cycle)
   if(next){target=next;los=0;ctx.start(target);if(!silent)ctx.play('focus',body)}
   else if(!silent)ctx.say(target?'已锁定唯一目标':api.mobile?'附近无目标，点邀战召来剑修':'附近无目标，按 G 邀战',1.6)
 }
 function follow(p,dt){
   if(!target)return
   source(p)
   if(!target.active||target.pos.distanceTo(body)>143){
     target=choose(p);los=0
     if(!target)return
   }
   if(!free(body,target.pos)){los+=dt;if(los>.42){target=null;return}}
   else los=0
   return target.pos
 }
 function inReach(f){
   return f?.active&&body.distanceTo(f.pos)<reach+f.r&&free(body,f.pos)
 }
 function blink(p,yaw){
   if(t===blinkAt)return
   if(!target?.active)lock(p,false,true)
   source(p)
   if(!target)return ctx.say(api.mobile?'附近无目标，先点邀战':'附近无目标，按 G 邀战',1.5)
   const end=target.pos
   if(!free(body,end))return ctx.say('前方有遮挡',1.15)
   const angle=Math.atan2(p.x-end.x,p.z-end.z)
   let goal
   for(const a of [0,-.49,.49,-1,1,1.57,-1.57,Math.PI]){
     const q=end.clone(),d=target.boss?5.8:3.05
     q.x+=Math.sin(angle+a)*d;q.z+=Math.cos(angle+a)*d;q.y-=1.17
     q.y=Math.max(world.floor(q.x,q.z,q.y)+.25,q.y)
     if(world.test(q.x,q.z,q.y,1.88,.68,0)||!api.canBlink(q)||!free(temp.copy(q).add(new V(0,1.17,0)),end))continue
     goal=q;break
   }
   if(!goal)return ctx.say('落点受阻',1.1)
   ctx.start(target)
   const old=p.clone()
   api.blinkTo(goal,end)
   source(p);fx.blink(old,p,false);ctx.play('stepWind',body)
   blinkAt=t;arrival=t+.165;nextCut=arrival;hitAt=Infinity
   if(!['guard','evade'].includes(target.act?.kind)){target.stun=t+.44;target.vel.setScalar(0);if(target.exile)target.pinned=true}
   ctx.pose(10,.26);ctx.punch(.14,.05,.73)
 }
 function dodge(p,yaw,x,z){
   if(t===dodgeAt)return
   if(Math.hypot(x,z)<.15){x=0;z=-1}
   const old=p.clone(),q=p.clone(),direction=Math.atan2(x,z)
   // Sweep the intended path first, then commit a single displacement.
   // In tight lanes a shallow side step is possible, crossing a wall isn't.
   let distance=0
   for(const turn of [0,.39,-.39,.79,-.79]){
     const theta=direction+turn-yaw
     dash=new V(Math.sin(theta),0,-Math.cos(theta))
     for(let i=1;i<=32;i++){
       temp.copy(old).addScaledVector(dash,.2*i)
       if(!api.canBlink(temp)||world.test(temp.x,temp.z,temp.y,1.75,.365,.33))break
       if(i*.2>distance){q.copy(temp);distance=i*.2}
     }
     if(distance>=1.5)break
   }
   if(distance<.19){ctx.say('身后无落脚处',.85);return}
   dodgeAt=t;arrival=hitAt=Infinity;nextCut=t+.165
   api.stepTo(q)
   source(p);fx.blink(old,p,true);ctx.play('stepWind',p);ctx.pose(9,.27);ctx.punch(.12,.04,.72)
 }
 function guardInput(on){if(on&&!guarding)guardAt=t;guarding=on}
 function count(damage){
    streak=t-lastDamage<1.48?streak+1:1
    lastDamage=t
    $('flow').textContent=tr(damage+'　·　'+streak+' 连击')
 }
 function empowered(){
   if(t>enhancedTo)return false
   enhancedTo=-100;return true
 }
 function canGuard(){return guarding&&t-dodgeAt>.28&&t-blinkAt>.22&&t>=nextCut}
 function defend(f){
   if(t-dodgeAt<.36||t-blinkAt<.29){evaded++;return true}
   if(!canGuard())return false
   blocked++;parry=1
   const perfect=t-guardAt<.29
   ctx.play(perfect?'riposte':'guard',body)
   ctx.punch(perfect?.45:.2,perfect?.115:.04,perfect?.65:.18)
   if(perfect){
     reflected++;count('弹反 145')
     if(f.civilian)ctx.retaliate(f.pos)
     else {ctx.damage(f,145,'parry');f.stun=t+.71;f.vel.setScalar(0)}
     fx.slash(body,f.pos,3);blinkAt=-100;enhancedTo=t+1.52;nextCut=t;chain=2;chainTo=t+1.15
   }else count('格挡')
   return true
 }
 function attack(){
   if(t<nextCut||arrival!==Infinity||t-dodgeAt<.25)return true
   if(guarding)return true
   const f=target||choose(ctx.player(),false,true)
   if(!inReach(f))return false
   mark=f;chain=t>chainTo?1:chain%3+1;chainTo=t+1.06
   cut=chain;cutAt=t;nextCut=t+cadence[cut];hitAt=t+timeToHit[cut]
   ctx.pose(5+cut,cadence[cut]);ctx.play('swing'+cut,body)
   fx.slash(body,f.pos,cut)
   again=-100
   return true
 }
 function strike(){
   hitAt=Infinity
   if(!inReach(mark))return
   const amount=[0,93,114,209][cut],heavy=cut===3
   const n=mark.pos.clone().sub(body).normalize()
   const dealt=ctx.damage(mark,amount,'melee')
   if(!dealt)return
   hits++;count(dealt<amount?'破势 '+dealt:amount)
   if(dealt<amount){ctx.punch(.22,.042,.22);return}
   mark.stun=t+(heavy?.16:.33);mark.vel.copy(n).multiplyScalar(heavy?18:1.6)
   mark.model.root.rotation.z=heavy?-.24:cut===1?.12:-.13
   ctx.impact(mark.pos,n,heavy);ctx.play(heavy?'finish':'slice',mark.pos)
   ctx.punch(heavy?.94:.42,heavy?.135:.093,heavy?.86:.39)
   if(heavy){
     blinkAt=-100;enhancedTo=t+1.52
     for(const f of foes)if(f!==mark&&inReach(f))ctx.damage(f,94)
     for(const b of ruin.targets)if(b.active&&b.volume.distanceToPoint(mark.pos)<4)ctx.break(b,165,n,mark.pos)
   }
 }
 function ultimate(p,aimAt=ctx.aim(p,true)){
   const goal=aimAt.point.clone()
   if(!aimAt.scattered&&!aimAt.hit?.mountain&&(Math.hypot(goal.x-p.x,goal.z-p.z)>78||Math.abs(goal.y-p.y)>95)){
     camera.getWorldDirection(forward);goal.copy(body).addScaledVector(forward,34)
   }
   const deck=height=>height>255.97?2:height>164?1:0,layer=deck(body.y),submerged=layer!==0
   goal.y=layer===2?clamp(goal.y,256.1,Math.max(446,p.y+40)):clamp(goal.y,submerged?168:1,submerged?246:154)
   // Address the nearest surface of each structure. Sections that share a
   // support are culled by the destruction system after the first collapse.
   const pieces=[]
   for(const b of ruin.targets){
     if(!b.active||layer!==deck(b.center.y))continue
     b.volume.clampPoint(goal,temp)
     const d=Math.hypot(temp.x-goal.x,temp.z-goal.z)
     if(d<=radius)pieces.push({d,b})
   }
   pieces.sort((a,b)=>b.d-a.d)
   waves.push({start:t,goal,pieces,seen:new Set(),erupted:false,submerged,layer})
   ultAt=t;ctx.pose(11,2.5);ctx.play('ascend',body)
   fx.ultimate(body,goal);ctx.punch(.25,.04,.88)
 }
 function storm(wave){
   if(t-wave.start<1.15)return false
   const {goal,pieces,seen,submerged}=wave
   if(!wave.erupted){
     wave.erupted=true;ctx.play('rupture',goal);ctx.punch(1.42,.15,1.4)
     ctx.blast(goal)
     if(!submerged)ctx.nova(goal,radius)
   }
   const d=radius*clamp((t-wave.start-1.15)/2.15)
   for(const f of foes){
     if(!f.active||seen.has(f)||wave.layer!==(f.pos.y>255.97?2:f.pos.y>164?1:0)||Math.hypot(f.pos.x-goal.x,f.pos.z-goal.z)>d+f.r)continue
     const amount=ctx.damage(f,980,'ultimate');seen.add(f);ctx.impact(f.pos,new V(0,1,0),true);if(amount)count(amount)
   }
   let budget=14,collapse=0
   while(pieces.length&&pieces[pieces.length-1].d<=d&&budget>0){
     const {b}=pieces.pop()
     if(!b.active)continue
     const contact=b.volume.clampPoint(goal,new V())
     const n=b.center.clone().sub(goal);n.y=4;n.normalize()
     collapse+=ctx.break(b,1250,n,contact);budget--
   }
   if(collapse)ctx.rumble(goal)
   return d>=radius&&!pieces.length
 }
 function update(time,dt,p,yaw){
   t=time;source(p)
   if(t>=hitAt)strike()
   if(t>=arrival){arrival=Infinity;attack()}
   const block=canGuard()
   guard+=((block?1:0)-guard)*(1-Math.exp(-dt*25))
   parry=Math.max(0,parry-dt*3.85)
   fx.guard(body,yaw,guard,parry)
   for(let i=waves.length-1;i>=0;i--)if(storm(waves[i]))waves.splice(i,1)
   fx.update(t,dt)
   for(const f of foes)f.model.root.rotation.z*=Math.exp(-dt*8)
 }
 function hud(){
   const ring=$('focus')
   let visible=false
   if(target?.active&&!los){
     screen.copy(target.pos).project(camera)
     if(screen.z<1&&screen.z>0&&Math.abs(screen.x)<1&&Math.abs(screen.y)<1){
       visible=true
       ring.style.transform='translate('+Math.round((screen.x+1)*innerWidth*.5)+'px,'+Math.round((1-screen.y)*innerHeight*.5)+'px) translate(-50%,-50%)'
       ring.classList.toggle('danger',!!target.wind||!!target.aim)
     }
   }
   if(ring.hidden===visible)ring.hidden=!visible
   $('skill3').classList.toggle('imbued',t<enhancedTo)
   for(const f of foes){
     const chosen=target===f&&f.active
     f.bar.classList.toggle('chosen',!!chosen)
     if(chosen)f.bar.dataset.range=Math.round(body.distanceTo(f.pos))+' m'
   }
   $('lock').classList.toggle('lit',!!target)
   $('guard').classList.toggle('lit',guarding)
   $('shoot').lastChild.textContent=tr(target&&body.distanceTo(target.pos)<reach+target.r?'连斩':'飞剑')
   $('flow').hidden=t-lastDamage>1.45
 }
 return {fx,reset,release,update,follow,hud,empowered,lock,blink,dodge,guardInput,defend,ultimate,count,
   tick(time){t=time},
   melee(fire,tap){
     if(tap)again=t+.22
     if(!fire&&again<t)return false
     if(attack())return true
     again=-100;return false
   },
   get guarding(){return guarding},get guard(){return guard},get target(){return !los&&target?.active?target:null},
   get phasing(){return t-dodgeAt<.36},
   get busy(){return t<nextCut||arrival!==Infinity},
   get casting(){return t-ultAt<3.65},get flowing(){return t-lastDamage<1.5},
   get status(){return {phasing:t-dodgeAt<.36,enhanced:t<enhancedTo,lock:target?.active?target.i:null,guarding,guard,blocked,evaded,reflected,hits,cut,streak,dashing:t-dodgeAt<.32,blinking:t-blinkAt<.26,ult:0,wave:waves.length>0,waves:waves.length}}
 }
}
