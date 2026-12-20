import {tr} from './enEvents.js'
import * as T from 'three'
import {cataclysm} from './cataclysm'
import {hitIndex} from './hitIndex'
import {rivals} from './duelBrain'
import {makeVillagers} from './villagers'
import {rider,routes,steer} from './riders'
import {makeImmortalArts} from './immortalArts'
import {makeSentinels} from './sentinels'
import {makeBladeArts,rainSource} from './bladeArts'
import {makeBreakable} from './breakable'
import {swordplay} from './fencing'
import {court} from './court'
import {clamp} from './ocean'

const V=T.Vector3,up=new V(0,1,0),$=id=>document.getElementById(id)
const entry=[[0,3.85,6],[-13,4.25,-4],[13,4.25,-4],[0,6.65,-14]]
// Cadence is only for unattended repeats while a control is held. Every
// discrete press starts a separate attack, even during an earlier cast.
const repeat=[0,.17,.49,.208,.36,.43,.72,.57,1.84]
export function makeCombat(api,env,world,play,say,revive,open=false){
 const {scene,camera,mobile}=api,root=new T.Group()
 root.name=open?'九霄行剑':'问剑台';scene.add(root)
 const set=court(root,api,env,world,open),ruin=open?api.ruin:makeBreakable(root,api,world)
 const host=makeSentinels(root,api),art=makeBladeArts(root,api)
 const skills=makeImmortalArts(root,api),times=repeat.map(()=>0),requests=[],sustained=new Map(),rains=[]
 let attackType=0,attackAt=-50,actTo=-1,shortHit=0,ult=0
 const foes=(open?routes:entry).map((start,i)=>{
   const boss=!open&&i===3,model=open?rider(root,api,i):host.create(i,boss),maxHp=open?[585,710,825,690,780,930][i]:boss?1380:252
   const bar=document.createElement('div')
   bar.innerHTML='<i></i>';bar.className='foe'+(boss?' boss':'');bar.hidden=true;$('foes').appendChild(bar)
   if(open){bar.classList.add('rival');bar.setAttribute('data-name',tr(model.name))}
   return {i,boss,start,model,bar,vel:new V(),pos:model.root.position,r:open?1.48:boss?4.7:2.38,maxHp}
 })
 const ringTex=document.createElement('canvas');ringTex.width=ringTex.height=256
 const ctx=ringTex.getContext('2d');ctx.translate(128,128)
 const fill=ctx.createRadialGradient(0,0,0,0,0,124)
 fill.addColorStop(0,'#ff29151f');fill.addColorStop(.72,'#ff1a0922');fill.addColorStop(.98,'#ff3612e6');fill.addColorStop(1,'#ff320000')
 ctx.fillStyle=fill;ctx.fillRect(-126,-126,252,252)
 ctx.strokeStyle='#ff701f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,103,0,6.284);ctx.stroke()
 for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,110);ctx.lineTo(4,99);ctx.lineTo(0,83);ctx.lineTo(-4,99);ctx.closePath();ctx.stroke()}
 const decal=new T.CanvasTexture(ringTex),plane=new T.PlaneGeometry(1,1)
 for(let f of foes){
   const m=new T.Mesh(plane,new T.MeshBasicMaterial({map:decal,transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,color:new T.Color(2,1.5,1)}))
   m.rotation.x=-Math.PI/2;m.visible=false;root.add(m);f.warning=m
 }
 const town=open?makeVillagers(root,api,world,{play,say,attack:retaliation}):null
 root.traverse(env.shade)
 $('trialHud').classList.toggle('touch',mobile)
 let hp,started,stage,kill,broken,recovery,roundTime,shiver,hurt,lastShot,confirm,fireSide,fireUntil,nextBoom,nextHit,tap,held,castUntil,pose,pulse,spawnAt
 const feedback=$('fracture'),alarm=$('ambush')
 let relief=0,breach=0
 const queue=[],axis=new V(),center=new V(),uv=new V(),ray=new T.Ray(),at=new V(),probe=new V(),look=new V()
 for(const b of ruin.targets)b.volume=new T.Box3().setFromCenterAndSize(b.center,b.half.clone().multiplyScalar(2))
 const spatial=hitIndex(ruin.targets)
 let playerPos=null
 const lastCast=repeat.map(()=>-99),arc=repeat.map(()=>0),targets=[]
 let fanClock=-100,fanStep=0,lastFanTime=-100
 const debug=location.hash==='#test'
 function chip(q,d,n,r=0,column=false){
   if(!open||!api.peaks)return 0
   const pieces=api.peaks.strike(q,d,n,r,column)
   if(pieces){shiver=Math.max(.38,shiver);if(nextBoom<roundTime){play('shatter',q);nextBoom=roundTime+.23}}
   return pieces
 }
 function note(type,point,fan){
   if(debug){targets.push([type,point.x,point.y,point.z,fan]);if(targets.length>120)targets.shift()}
 }
 // The opening shot follows the reticle. Consecutive spells sample a
 // rotating spiral about the caster instead of reusing a locked world point.
 function pattern(type,p){
   const interval=roundTime-lastCast[type],burst=interval<Math.max(.65,repeat[type]+.35)
   lastCast[type]=roundTime
   if(roundTime-lastFanTime>1.18)fanStep=0
   lastFanTime=roundTime
   const multi=roundTime-fanClock<.17&&type!==1
   if(type!==1)fanClock=roundTime
   const count=arc[type]=burst?arc[type]+1:0
   const initial=aim(p,type!==1)
   if(!count&&!multi||type===1&&count%2===0||duel.target&&count>0&&count%5===0){
     note(type,initial.point,0);return initial
   }
   camera.getWorldDirection(look)
   const step=++fanStep,angle=Math.atan2(look.x,look.z)+step*2.39996323
   const reach=[0,91,36,82,44,52,72,62][type]*(.73+.27*(.5+.5*Math.cos(step*1.731)))
   const goal=new V(p.x+Math.sin(angle)*reach,p.y,p.z+Math.cos(angle)*reach)
   if(p.y>=256)goal.y=Math.max(257,p.y+look.y*reach+12*Math.sin(step*1.2))
   else if(p.y>164)goal.y=clamp(p.y+look.y*reach+12*Math.sin(step*1.2),170,252)
   else if(p.y>24){
     goal.y=clamp(p.y+look.y*reach+(step%3===0?5:-12),1,150)
     if(type>=4&&step%3!==0&&p.y<150)goal.y=5+Math.abs(Math.cos(angle))*11
   }else goal.y=Math.max(p.y<-3?-9:1.1,p.y+1.5+look.y*reach*.68+Math.sin(angle*3)*3.7)
   const from=p.clone();from.y+=1.36
   const n=goal.clone().sub(from),len=n.length()
   const cast=trace(from,n.normalize(),len,false)
   cast.scattered=true
   note(type,cast.point,step)
   return cast
 }
 const combatants=foes.slice()
 const duel=swordplay(root,api,world,combatants,ruin,{
   trace,aim,damage,play,say,retaliate:q=>town?.hit(q,2,145),nova:(q,r)=>{town?.hit(new V(q.x,1,q.z),r,980);broken+=chip(q,1100,up,r,true)},player:()=>playerPos,
   start(f){started=true;if(open&&!f.exile&&!f.engaged)engage(f)},
   break(b,power,n,point){const parts=breakPart(b,power,n,point);broken+=parts;return parts},
   pose(type,duration){attackType=type;attackAt=roundTime;actTo=roundTime+duration},
   impact(point,n,heavy){
     art.impact(point,n,heavy);env.fields.ignition.value.set(point.x,point.y,point.z,heavy?1.3:.6)
   },
   punch(v,d,s){shiver=Math.max(shiver,v);shortHit=Math.max(shortHit,d);pulse=Math.max(pulse,s)},
   blast(point){set.blast(point);if(point.y<5)set.scorch(point);env.fields.ignition.value.set(point.x,point.y,point.z,2)},
   rumble(point){shiver=Math.max(.35,shiver);if(nextBoom<=roundTime){play('shatter',point);nextBoom=roundTime+.38}}
 })
 const brain=open?rivals(world,{
   foes,fx:duel.fx,canBlink:api.canBlink,play,
   clear(a,b){
     const d=a.distanceTo(b)
     if(trace(a,axis.subVectors(b,a).normalize(),d-.12,false,true).hit)return false
     for(let s=.45;s<d-.3;s+=.68)if(world.occluded(a.x+axis.x*s,a.y+axis.y*s,a.z+axis.z*s))return false
     return true
   },
   hit:receive,
   impact:(q,n,h)=>art.impact(q,n,h)
 }):null
 const event=cataclysm(root,api,env,world,ruin,combatants,open,{
   play,say,fx:duel.fx,damage,player:()=>playerPos,phasing:()=>duel.phasing,
   survive(){duel.count('避劫')},hurt:receive,reward(){hp=100;recovery=roundTime+4},
   rock(n){broken+=n},
   break(b,n,point){const amount=ruin.strike(b,9999,n,point);broken+=amount;return amount},
   pose(type,duration){attackType=type;attackAt=roundTime;actTo=roundTime+duration;ult=roundTime+4},
   punch(v,d,s){shiver=Math.max(shiver,v);shortHit=Math.max(shortHit,d);pulse=Math.max(pulse,s)},
   impact:(q,n,h)=>art.impact(q,n,h),blast:q=>set.blast(q),
   fire:(a,b,d)=>skills.cast(6,a,b,d),
   condemn(q){town?.hit(new V(q.x,1,q.z),2200,1400)}
 })
 root.traverse(env.shade)
 function breakPart(b,power,n,point){
   const h=b.parent||b,hp=h.hp
   if(event.protects(h))return 0
   if(h.active&&h.center.y>307)event.provoke(h.center)
   const parts=ruin.strike(b,power,n,point)
   if(town&&playerPos&&(parts||h.hp<hp)&&b.center.y<162){
     // Attack the person who struck the actual structure. Misses and damage
     // from hostile projectiles must never turn neutral residents hostile.
     town.alarm(b.volume.clampPoint(point,new V()),playerPos)
   }
   return parts
 }
 function retaliation(from,to,amount=7){
   const a=from.clone(),v=to.clone().sub(a),distance=v.length()
   v.normalize()
   const test=trace(a,v,distance,false,true)
   if(test.hit)return
   const point=to.clone(),delay=clamp(.31+distance/92,.38,1.46)
   skills.cast(6,a,point,delay)
   queue.push({when:roundTime+delay,enemy:{civilian:true,pos:a},amount,vector:v,point})
   if(nextHit<=roundTime){play('venom',a);nextHit=roundTime+.23}
 }
 function receive(f,amount,kind){
   if(recovery>roundTime&&kind!=='ward')return
   if(kind!=='ward'&&duel.defend(f))return
   const heavy=kind==='storm'||kind==='ward'
   hp=Math.max(0,hp-amount);hurt=1;shiver=heavy?1.24:kind==='cut'?.87:.59
   recovery=roundTime+(kind==='cut'?.38:.49)
   shortHit=heavy?.12:.077;play(heavy?'impactHeavy':'wound',center)
   if(!hp){
     hp=100;if(!open)revive();recovery=roundTime+3.6;hurt=.35
     say(open?'护心玉生效　气血已复':'护心玉生效　返回剑台续战',2.5)
   }
 }
 function release(){held=tap=false;requests.length=0;sustained.clear();duel.release()}
 function sustain(type,id){
   if(sustained.has(id))return
   requests.push(type);sustained.set(id,{type,next:roundTime+repeat[type]})
 }
 function stop(id){sustained.delete(id)}

 function idle(){
   event.dismiss()
   arc.fill(0);lastCast.fill(-99);fanClock=lastFanTime=-100;fanStep=0;targets.length=0
   release();duel.reset();queue.length=rains.length=0;town?.peace();brain?.clear();art.reset();skills.reset();host.reset()
   hurt=shiver=castUntil=pulse=pose=0;attackAt=-50;fireUntil=actTo=-1
   for(let f of foes){brain?.reset(f);f.bar.hidden=true;f.warning.visible=false;f.aim=null;f.engaged=false;f.wind=0;f.vel.setScalar(0)}
 }
 function reset(){
   idle();event.reset();if(open)api.peaks?.reset();town?.reset();times.fill(0);ult=0;shortHit=0;attackType=0
   queue.length=0;hp=100;kill=broken=stage=roundTime=shiver=confirm=pulse=pose=hurt=fireSide=0
   recovery=nextBoom=nextHit=castUntil=fireUntil=0;started=false;lastShot=-1;spawnAt=Infinity
   relief=breach=0;feedback.hidden=true;alarm.style.opacity=0
   duel.tick(0);release();host.reset();ruin.reset();art.reset();set.reset()
   for(let f of foes){
     f.model.reset?.();f.pos.fromArray(f.start);f.model.root.visible=!f.boss;f.bar.hidden=true;f.warning.visible=false
     f.hp=f.maxHp;f.hurt=0;f.dead=-1;f.active=!f.boss;f.delay=2.1+f.i*1.34;f.wind=0;f.aim=null
   }
   env.fields.ignition.value.w=0
   api.tempest=0;refresh()
 }
 // Test the actual flight path as well as the view ray. A shoulder camera
 // may be looking past a wall which is still in front of the caster's hand.
 function trace(from,dir,limit,assist=false,onlyWalls=false){
   ray.set(from,dir);let dist=limit,hit=null,normal=dir.clone().negate()
   if(dir.y<-.0001&&from.y>0&&-from.y/dir.y<dist){
     const land=ray.at(-from.y/dir.y,probe)
     if(world.terrain(land.x,land.z)>=0){dist=-from.y/dir.y;normal.copy(up)}
   }
   for(const b of spatial.beam(ray,dist)){
     if(!b.active||!ray.intersectBox(b.volume,probe))continue
     const d=probe.distanceTo(from);if(d>=dist)continue
     dist=d;hit=b;at.subVectors(probe,b.center).divide(b.half)
     const x=Math.abs(at.x),y=Math.abs(at.y),z=Math.abs(at.z)
     normal.set(0,0,0);let k=x>=y&&x>=z?'x':y>=z?'y':'z';normal[k]=Math.sign(at[k])||1
   }
   if(!onlyWalls)for(const f of combatants){
     if(!f.active)continue
     const ahead=at.subVectors(f.pos,from).dot(dir)
     if(ahead<0)continue
     const side=ray.distanceSqToPoint(f.pos)
     const radius=f.r+(assist?Math.min(mobile?5.4:open?2.8:1.25,ahead*(mobile?.103:open?.048:.021)):0)
     if(side>=radius*radius)continue
     const d=Math.max(.01,ahead-Math.sqrt(Math.max(0,f.r*f.r-side)))
     if(d>dist)continue
     hit=f;dist=d;normal.copy(dir).negate()
   }
   if(open&&api.peaks){
     const rock=api.peaks.trace(from,dir,dist)
     if(rock&&rock.dist<dist){dist=rock.dist;normal.copy(rock.normal);hit=rock.hit}
   }
   if(town&&!onlyWalls){
     const npc=town.pick(from,dir,dist,assist)
     if(npc)return npc
   }
   const point=ray.at(dist,new V())
   if(assist&&hit?.model)point.lerp(hit.pos,open?.94:.76)
   return {hit,point,normal,dist}
 }
 function aim(p,heavy){
   const f=duel.target
   if(f)return {hit:f,point:f.pos.clone(),dist:f.pos.distanceTo(p)}
   camera.getWorldDirection(look)
   const a=trace(camera.position,look,open?540:172,true)
   if(heavy&&!a.hit&&a.dist>=(open?539:170)){
     const len=clamp(p.y*1.5+32,32,99)
     a.point.copy(p).addScaledVector(look,len);a.point.y=open&&p.y>20?Math.max(1,a.point.y):0
   }
   return a
 }
 function send(start,dest,heavy){
   const vector=dest.clone().sub(start),d=vector.length();vector.normalize()
   const strike=trace(start,vector,d+.25)
   const duration=heavy?clamp(strike.dist/56,.16,.62):clamp(strike.dist/109,.075,1.6)
   art.fire(start,strike.point,duration,heavy)
   queue.push({...strike,vector,when:roundTime+duration,heavy})
 }
 function volley(p,yaw){
   if(roundTime>actTo){attackType=1;attackAt=roundTime}
   const a=pattern(1,p),side=++fireSide%2?1:-1
   const hand=p.clone();hand.y+=1.37
   const offset=new V(Math.cos(yaw)*side*.85,.54+(fireSide%3)*.21,-Math.sin(yaw)*side*.85)
   if(!trace(hand,axis.copy(offset).normalize(),offset.length(),false,true).hit)hand.add(offset)
   send(hand,a.point,false);play('blade',hand);lastShot=roundTime;fireUntil=roundTime+.25
 }
 function array(p){
   times[2]++
   const a=pattern(2,p)
   attackType=2;attackAt=roundTime;actTo=roundTime+1.35
   const barrage={goal:a.point.clone(),i:0,caster:p.clone(),start:roundTime}
   rains.push(barrage);castUntil=roundTime+3.5
   shiver=.35;pulse=1;play('invoke',p);art.cast(p,barrage.goal);set.blast(barrage.goal)
 }
 function rain(barrage){
   const {goal}=barrage
   while(barrage.i<24&&roundTime-barrage.start>=.65+barrage.i*.075){
     const i=barrage.i++,target=goal.clone()
     if(i%3){
       const r=(i%4===1?10.4:5.8),angle=i*2.39996
       target.x+=r*Math.cos(angle);target.z+=r*Math.sin(angle);target.y=open?Math.max(0,goal.y-1.7):0
     }
     send(rainSource(goal,i,barrage.caster),target,true)
   }
   return barrage.i===24
 }
 function engage(f){
   f.engaged=true;f.woke=roundTime
   f.angle=Math.atan2(f.pos.x-center.x,f.pos.z-center.z)
   f.delay=1.2+f.i*.94
 }
 function challenge(p,yaw){
   if(!open)return
   const restart=stage===3
   for(let i=queue.length-1;i>=0;i--)if(queue[i].enemy)queue.splice(i,1)
   host.reset();skills.cancelEnemy?.()
   if(restart){idle();stage=kill=0;hp=100}
   brain.clear()
   center.copy(p);center.y+=1.25;started=true
   for(let f of foes){
     if(!f.active&&!restart)continue
     if(restart){f.active=true;f.dead=-1;f.hp=f.maxHp}
     brain.reset(f)
     const s=[0,-1,1,-2,2,3][f.i],angle=yaw+s*(mobile?.255:.47),r=[12.7,18,18,22,22,26][f.i]
     f.pos.set(p.x-Math.sin(angle)*r,p.y+[2.12,3.12,3.12,6.8,5.9,2.7][f.i],p.z-Math.cos(angle)*r)
     for(let i=0;i<22&&world.test(f.pos.x,f.pos.z,f.pos.y-1.3,2.6,.45,.01);i++)f.pos.y+=1.76
     f.aim=null;f.warning.visible=false;f.wind=0;f.stun=-100;f.vel.setScalar(0)
     f.model.reset();f.model.root.rotation.y=yaw+Math.PI
     engage(f)
     host.burst(f.pos,false)
   }
   play('invoke',center)
   say(mobile?'点锁敌，再点瞬身接连斩':'X 锁敌　Q 瞬身　按住左键连斩',2.4)
 }
 function invoke(type,p,yaw){
   if(type===8){if(!api.rewinding)times[type]++;event.cast(p,yaw);return}
   times[type]++
   const aimAt=pattern(type,p)
   if(type===6){duel.ultimate(p,aimAt);ult=roundTime+3.93;return}
   const start=p.clone();start.y+=1.36
   const vector=aimAt.point.clone().sub(start).normalize()
   // Parallax can put a solid wall between the shoulder and the view ray.
   const test=trace(start,vector,start.distanceTo(aimAt.point),false,true)
   const dest=test.hit?test.point:aimAt.point.clone()
   const d=dest.distanceTo(start)
   if(type===7){
     if(!aimAt.scattered&&!test.hit&&!aimAt.hit&&!aimAt.villager&&d>46)dest.copy(start).addScaledVector(vector,33)
     dest.y=clamp(dest.y,open?-8.5:.55,open?Math.max(255,p.y+200):229)
     const n=dest.clone().sub(start).normalize()
     duel.fx.dragon(start,dest);play('roarCast',start)
     queue.push({type:7,point:dest.clone(),vector:n,when:roundTime+1.3})
     attackType=12;attackAt=roundTime;actTo=roundTime+1.88;ult=roundTime+2.35
     pulse=.67;shiver=.18;set.blast(dest);return
   }
   attackType=type;attackAt=roundTime;actTo=roundTime+(type===3?.61:1.5)
   pulse=.52
   if(type!==3)ult=roundTime+1.86
   if(type===3){
     const len=clamp(d+13,26,aimAt.hit?.mountain?545:124),duration=clamp(len/133,.24,.7)
     dest.copy(start).addScaledVector(vector,len)
     const victims=new Set(),charged=duel.empowered()
     const count=Math.ceil(len/4)
     for(let i=1;i<=count;i++)queue.push({type,charged,point:start.clone().lerp(dest,i/count),vector,victims,when:roundTime+i*duration/count})
     skills.cast(type,start,dest,duration);play('crescent',start)
     if(charged){
       const cross=start.clone();cross.y+=1.28
       skills.cast(type,cross,dest,duration*.93);play('riposte',start);pulse=1
     }
   }else{
     const thunder=type===4
     skills.cast(type,start,dest,thunder?1.9:1.6)
     for(const delay of thunder?[.48,.97,1.52]:[1.25])queue.push({type,point:dest.clone(),vector:new V(0,-1,0),when:roundTime+delay})
     play(thunder?'stormCast':'invoke',start)
     set.blast(dest)
   }
 }
 function hitSkill({type,point,vector,victims,charged}){
   const dragon=type===7,slash=type===3,thunder=type===4,r=dragon?48:slash?(charged?9.6:6.65):thunder?7.6:11.6
   // Only a hit on an actual building (breakPart) or an area strike
   // overlapping the main terrace can disturb the ward. Sky shots miss it.
   if(open&&!slash&&point.y>307){
     const rim=Math.max(0,Math.hypot(point.x,point.z+52)-27)
     if(Math.hypot(point.y-382.07,rim)<r+.45)event.provoke(point)
   }
   town?.hit(point,r,dragon?566:slash?134:thunder?117:425)
   const rockParts=chip(point,dragon?1520:slash?(charged?160:95):thunder?218:630,vector,r)
   let parts=rockParts,hits=rockParts
   for(const f of combatants){
     if(!f.active||victims?.has(f))continue
     const d=f.pos.distanceTo(point)
     if(d>r+f.r)continue
     if(slash&&Math.abs(f.pos.y-point.y)>3.7)continue
     const amount=damage(f,dragon?566:slash?(charged?216:134):thunder?117:425,'spell')
     victims?.add(f);if(!amount)continue
     hits++;duel.count(charged?'追月 '+amount:amount)
     if(f.vel)f.vel.addScaledVector(vector,slash?6.1:1.25)
     art.impact(f.pos,vector,false)
   }
   for(const b of spatial.near(point,r)){
     if(!b.active||victims?.has(b))continue
     if(slash&&Math.abs(b.center.y-point.y)>b.half.y+2.25)continue
     victims?.add(b);hits++
     parts+=breakPart(b,dragon?1180:slash?(charged?211:125):thunder?115:450,vector,point)
   }
   if(dragon){
     art.impact(point,vector,true);play('dragonHit',point);pulse=1.22
     shiver=1.27;shortHit=.133
   }
   if(!hits&&slash)return
   broken+=parts
   if(slash&&parts)art.impact(point,up,true)
   if(!slash&&point.y<3)set.scorch(point)
   env.fields.ignition.value.set(point.x,point.y,point.z,slash?.61:1.37)
   if(hits){confirm=1;shortHit=Math.max(.09,shortHit)}
   if(parts){feedback.hidden=false;feedback.firstChild.textContent=tr(rockParts?'山崩':parts>1?'楼阁崩塌':'击破');feedback.lastChild.hidden=true;breach=roundTime+1.14}
   shiver=Math.max(shiver,slash?.39:thunder?.68:1.27)
   if(!dragon&&(nextBoom<roundTime||!slash)){
     play(slash?'shatter':thunder?'boltHit':'impactHeavy',point)
     nextBoom=roundTime+.16
   }
 }
 function damage(f,amount,kind='bolt'){
   if(!f.active)return 0
   if(f.exile){confirm=1;return event.hurt(f,amount,kind)}
   if(open&&kind!=='heavens'){
     if(!f.engaged)engage(f)
     amount=brain.incoming(f,roundTime,amount,kind)
     if(!amount)return 0
   }
   f.hp=Math.max(0,f.hp-amount);f.hurt=1;confirm=1
   if(f.hp)return amount
   f.cancelStorm?.();f.cancelStorm=null
   kill++;f.active=false;f.dead=0;f.warning.visible=false
   host.burst(f.pos,f.boss);play('shatter',f.pos);shiver=Math.max(shiver,f.boss?1:.45)
   if(open){
     if(kill===foes.length){stage=3;if(kind!=='heavens'){hp=100;play('clearTrial',center);say(mobile?'论剑胜　可从舆图再赴凌霄':'论剑胜　按 G 再邀剑修',3)}}
     else if(kind!=='heavens')say(f.model.name+' 收剑　'+kill+' / '+foes.length,1.49)
     return amount
   }
   if(f.boss){
     stage=3;hp=100;play('clearTrial',center)
     say(mobile?'试炼已破　地图可重启问剑台':'试炼已破　可继续拆解殿宇，按 T 重启',4.8)
   }else if(kill===3){stage=1;spawnAt=roundTime+2;say('封印已破　镇山剑尊将至',2.9);play('awaken',center)}
   return amount
 }
 function impact(q){
   const {point,heavy,hit,vector}=q
   if(q.enemy){
     const f=q.enemy
     if(f.civilian){
       if(point.distanceTo(center)<2.95){art.impact(point,up,false);receive(f,q.amount,'civilian')}
       return
     }
     if(f.aim===point){f.warning.visible=false;f.aim=null}
     if(stage===3||open&&!f.active)return
     host.burst(point,false)
     if(hit?.active&&!hit.mountain&&!event.protects(hit))broken+=ruin.strike(hit,f.boss?102:48,vector,point)
     if(!hit&&point.distanceTo(center)<(open?3.65:f.boss?5.1:3.1)&&recovery<roundTime){
       receive(f,f.boss?26:14,'bolt')
     }
     return
   }
   if(q.type)return hitSkill(q)
   if(!hit&&!q.villager&&point.y>.2)return
   if(q.villager||heavy)town?.hit(point,heavy?6.7:1.55,heavy?64:42)
   art.impact(point,q.normal,heavy)
   env.fields.ignition.value.set(point.x,point.y,point.z,heavy?1:.25)
   let parts=heavy?chip(point,202,vector,4.75):0
   if(heavy){
     for(const f of combatants)if(f.active){
       const d=Math.max(0,point.distanceTo(f.pos)-f.r)
       if(d<6.7&&!trace(point,axis.subVectors(f.pos,point).normalize(),Math.max(0,d-.1),false,true).hit){
         const amount=damage(f,Math.ceil(55*(1-d/8.3)));if(amount)duel.count(amount)
       }
     }
     for(const b of spatial.near(point,4.75)){
       if(!b.active)continue
       const d=b.volume.distanceToPoint(point)
       if(d<4.75)parts+=breakPart(b,Math.ceil(202*(1-d/5)),vector,point)
     }
     if(point.y<2.1)set.scorch(point)
   }else if(hit?.mountain){parts=chip(point,65,vector);confirm=.7}
   else if(hit?.model){
     if(hit.active&&hit.pos.distanceTo(point)<hit.r+(open?3.5:1.1)){const n=damage(hit,42);if(!n)return;duel.count(n);shiver=Math.max(.16,shiver);shortHit=.056}
   }else if(hit?.active){parts=breakPart(hit,42,vector,point);confirm=.7}
   if((parts||hit&&!hit.model&&hit.hp>0)&&roundTime>relief){
     const falling=parts>1
     feedback.hidden=false
     feedback.firstChild.textContent=tr(hit?.mountain?'山崩':falling?'楼阁崩塌':parts?(hit?.name||'阵壁')+'已破':hit.name)
     feedback.lastChild.hidden=!!parts
     if(!parts)feedback.lastChild.style.transform='scaleX('+hit.hp/hit.maxHp+')'
     breach=roundTime+(falling?1.52:.95)
     if(falling)relief=roundTime+.76
   }
   if(parts||heavy){
     broken+=parts
     shiver=Math.max(shiver,(parts>2?1:.44)*clamp(43/Math.max(1,point.distanceTo(center))))
     if(nextBoom<=roundTime){play(parts?'shatter':'thunder',point);nextBoom=roundTime+.195}
   }else if(nextHit<=roundTime){play('impact',point);nextHit=roundTime+.11}
 }
 function attack(f,from){
   const origin=from.clone(),point=f.aim
   const v=point.clone().sub(origin),d=v.length();v.normalize()
   const res=trace(origin,v,d,false,true)
   if(res.hit)point.copy(res.point)
   const duration=open?clamp(.38+res.dist/75,.48,1.4):.47+res.dist/(f.boss?64:49)
   if(open)skills.cast(6,origin,point,duration)
   else host.bolt(origin,point,duration)
   queue.push({point,vector:v,when:roundTime+duration,enemy:f,hit:res.hit})
   play('venom',origin)
 }
 function enemies(t,dt,p){
   if(roundTime>=spawnAt){
     stage=2;spawnAt=Infinity
     const f=foes[3]
     f.active=true;f.model.root.visible=true;f.delay=2;f.hurt=.84
     host.burst(f.pos,true);play('awaken',f.pos);shiver=.8
   }
   for(let f of foes){
     f.bar.hidden=true
     if(!f.active&&f.dead===-1)continue
     const pos=f.pos
     if(f.dead>=0){
       f.dead+=dt
       if(f.dead>2){f.model.root.visible=false;f.model.hide?.();continue}
     }else{
       const phase=t*.64+f.i*2.31,dist=pos.distanceTo(center),x=pos.x,z=pos.z
       if(open){
         const directed=brain.tick(f,roundTime,dt,center,dist)
         if(!directed&&roundTime>=f.stun)steer(f,roundTime,dt,center,world)
         else if(!directed&&f.vel.lengthSq()>.001){
           probe.copy(pos).addScaledVector(f.vel,dt)
           if(!world.test(probe.x,probe.z,probe.y-1.3,2.6,.52,0))pos.copy(probe)
           f.vel.multiplyScalar(Math.exp(-dt*7))
         }
         const tell=brain.text(f)
         if(f.tell!==tell){
           f.tell=tell;f.bar.setAttribute('data-name',tr(f.model.name+(tell?' · '+tell:'')))
           f.bar.classList.toggle('alert',!!tell)
         }
       }else{
       f.model.root.rotation.y=Math.atan2(p.x-x,p.z-z)
       if(started&&!f.wind&&roundTime>=f.stun){
         const k=1-Math.exp(-dt*(f.boss?.44:.31))
         const tx=clamp(p.x*.48+f.start[0]+(f.boss?10:4)*Math.sin(phase*.64),-16,16)
         const tz=clamp(p.z*.24+f.start[2]+(f.boss?8:4)*Math.cos(phase*.83),-18,17)
         pos.x+=(tx-x)*k;pos.z+=(tz-z)*k
         f.delay-=dt
         if(f.delay<=0&&dist<112){
           f.aim=center.clone()
           f.wind=.001;play('charge',pos)
           f.warning.visible=true
           f.warning.position.set(p.x,world.floor(p.x,p.z,p.y)+.054,p.z)
         }
       }
       pos.y+=(f.start[1]+Math.min(48,p.y*.75)+Math.sin(t*1.36+f.i*1.34)*.52-pos.y)*(1-Math.exp(-dt*1.73))
       }
       if(f.wind&&roundTime>=f.stun){
         f.wind+=dt/(f.boss?.96:1.28)
         if(f.wind>=1){attack(f,pos);f.wind=0;f.delay=open?2.3+f.i*.55:f.boss?1.62:4.42+f.i*.43}
       }
       if(f.warning.visible){
         f.warning.scale.setScalar((f.act?.kind==='storm'?20.2:f.boss?10.2:6.2)*(f.wind?.63+f.wind*.37:1))
         f.warning.material.opacity=.68+.24*Math.sin(t*15)
         f.warning.rotation.z=t*1.7
       }
       if(open?(dist<84&&(f.engaged||dist<26)&&!trace(camera.position,axis.subVectors(pos,camera.position).normalize(),camera.position.distanceTo(pos)-.3,false,true).hit):(!started||f.boss||f.hurt>.08||f.hp<f.maxHp||f.wind)){
         uv.copy(pos);uv.y+=open?1.87:f.boss?7.5:3.65;uv.project(camera)
         if(Math.abs(uv.x)<1&&uv.z<1&&uv.z>0&&uv.y<1.25&&uv.y>-.97){
           f.bar.hidden=false
           f.bar.style.transform='translate('+Math.round((uv.x+1)*.5*innerWidth)+'px,'+Math.max(f.boss?50:20,Math.round((1-uv.y)*.5*innerHeight))+'px) translateX(-50%) skew(-25deg)'
           f.bar.firstChild.style.transform='scaleX('+f.hp/f.maxHp+')'
         }
       }
     }
     f.hurt=Math.max(0,f.hurt-dt*5.5)
     f.model.update(t,dt,f.hurt,Math.min(1,f.wind),f.dead,f.anim,clamp(((f.guardHit||0)-roundTime)*7))
   }
 }
 function refresh(){
   feedback.hidden=roundTime>=breach
   feedback.style.opacity=clamp((breach-roundTime)*3.9)
   let threat=0
   if(stage!==3)for(const f of foes){
     if(!f.aim||!f.active)continue
     const range=f.act?.kind==='storm'?10:open?3.65:f.boss?5.1:3.1
     if(f.aim.distanceTo(center)<range)threat=Math.max(threat,f.wind||1)
   }
   alarm.style.opacity=threat>0?.21+.74*threat:0
   if(threat)alarm.firstChild.style.strokeDasharray=(182*threat)+' 183'
   duel.hud()
   const angry=town?.status.active||0
   const battling=open&&foes.some(f=>f.active&&f.engaged),fighting=battling||angry||event.engaged
   $('trialHud').classList.toggle('calm',open&&!fighting&&!duel.casting&&!duel.flowing&&roundTime>fireUntil+2&&roundTime>actTo+1&&roundTime>castUntil)
   $('pursuit').hidden=!angry
   if(angry)$('pursuit').textContent=tr('护城 · '+angry+' 人')
   $('phase').textContent=tr(event.engaged?'气血':open?(stage===3?'论剑胜':battling?'剑修 '+kill+' / '+foes.length:'气血'):stage===3?'试炼已破':stage===2?'镇山剑尊':'剑傀  '+Math.min(3,kill)+' / 3')
   $('hp').style.transform='scaleX('+hp/100+')';$('vital').textContent=hp
   $('wounds').style.opacity=hurt
   $('confirm').style.opacity=confirm
   $('shoot').classList.toggle('lit',held)
   $('array').classList.toggle('lit',sustained.has('right')||sustained.has('KeyK'))
 }
 function update(t,dt,p,yaw){
   env.fields.ignition.value.w*=Math.exp(-dt*8)
   roundTime+=dt;playerPos=p
   center.copy(p);center.y+=1.17
   shiver=Math.max(0,shiver-dt*2.8);hurt=Math.max(0,hurt-dt*1.68)
   confirm=Math.max(0,confirm-dt*4.75);pulse=Math.max(0,pulse-dt*1.43)
   shortHit=Math.max(0,shortHit-dt)
   duel.update(roundTime,dt,p,yaw)
   for(const stream of sustained.values()){
     if(roundTime>=stream.next){
       requests.push(stream.type)
       stream.next=roundTime+repeat[stream.type]
     }
   }
   const melee=duel.melee(held||tap,tap)
   if(tap||held||requests.length){
     if(open)for(let f of foes)if(f.active&&!f.engaged&&f.pos.distanceTo(center)<36)engage(f)
     if(!started)$('tip').style.opacity='0'
     started=true
     for(const type of requests)if(type===2)array(p);else invoke(type,p,yaw)
     requests.length=0
     if(!duel.busy&&!melee&&!duel.guarding&&(tap||held&&roundTime>=lastShot+repeat[1]))volley(p,yaw)
     tap=false
   }
   for(let i=rains.length-1;i>=0;i--)if(rain(rains[i]))rains.splice(i,1)
   for(let i=queue.length-1;i>=0;i--){
     if(queue[i].when>roundTime)continue
     impact(queue[i]);queue.splice(i,1)
   }
   event.update(roundTime,dt,p)
   enemies(t,dt,p);town?.update(t,dt,p)
   const action=roundTime<fireUntil||roundTime<actTo
   pose+=((action?1:0)-pose)*(1-Math.exp(-dt*(action?19:6)))
   ruin.update(t,dt);shiver=Math.max(shiver,(ruin.impact||0)*.47);host.update(t,dt);skills.update(t,dt)
   art.update(t,dt,p,yaw,Math.max(0,castUntil-roundTime))
   set.update(t,dt,p,stage,Math.max(0,castUntil-roundTime))
   refresh()
   api.tempest+=((ult>roundTime?.94:castUntil-roundTime>.68?(open?.77:1):stage===2?.48:open&&foes.some(f=>f.active&&f.engaged)?.345:0)-api.tempest)*(1-Math.exp(-dt*4.81))
   if(shiver>.01){
     camera.rotation.x+=Math.sin(roundTime*89)*shiver*.007
     camera.rotation.z+=Math.sin(roundTime*47)*shiver*.008
     camera.position.y+=Math.cos(roundTime*56)*shiver*.041
   }
 }
 return {root,reset,update,release,ruin,foes,idle,challenge,duel,town,sustain,stop,event,
   invoke(type){requests.push(type)},
   get hurt(){return hurt},get strike(){return attackType},get age(){return roundTime-attackAt},
   get kick(){return shortHit},get barrage(){return sustained.size>1||queue.length>26||rains.length>1},
   repair(animated=false){idle();event.reset();if(!animated){if(open)api.peaks?.reset();ruin.reset()}town?.reset();set.reset();broken=0;hp=100;api.tempest=0;refresh()},
   press(heavy){if(heavy)requests.push(2);else tap=held=true},
   up(){held=false},
   get pose(){return pose},get raise(){return attackType===3?0:clamp(1-(roundTime-attackAt-1.05)*3)},
   get flash(){return pulse},get moving(){return event.busy||duel.casting||duel.flowing||queue.length>0||rains.length>0||roundTime<fireUntil+2.8},
   get status(){return {...duel.status,calamity:event.status,targets:debug?targets:undefined,geology:open&&api.peaks?.status,stage,hp,started,kill,broken,attackType,casts:[...times],engaged:foes.map(f=>f.engaged),shots:fireSide,held,cool:0,town:town?.status,ai:brain?.stats,fired:rains[0]?.i,activeCasts:rains.length,streams:sustained.size,queued:queue.length,clock:roundTime,foes:foes.map(f=>f.active?f.hp:0)}}}
}


