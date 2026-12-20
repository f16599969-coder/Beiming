import {Vector3 as V} from 'three'

// The six swordsmen share attack openings. A rush or a storm is announced
// before contact. The target is sampled once so a well-timed dodge can escape.
const plan=[
 ['rush','bolt','storm','bolt'],['bolt','rush','bolt','storm'],
 ['storm','bolt','rush','bolt'],['bolt','storm','bolt','rush'],
 ['rush','bolt','storm','rush'],['bolt','rush','storm','bolt']
]
const label={guard:'架剑',evade:'闪身',rush:'突袭',cut:'斩',storm:'天罚',bolt:'蓄势'}
const vec=new V(),probe=new V(),foot=new V(0,-1.17,0)
export function rivals(world,ctx){
 let next=0,nextStorm=0,nextRush=0,stats
 function clear(){
   next=nextStorm=nextRush=0
   stats={blinks:0,cuts:0,evades:0,guards:0,blocks:0,storms:0,bolts:0}
 }
 clear()
 function reset(f){
   f.cancelStorm?.();f.cancelStorm=null
   f.act=null;f.action=0;f.reaction=0;f.parries=0;f.underFire=0
   f.counter=false;f.stun=0;f.autoDefend=0;f.anim=null
   f.aim=null;f.wind=0;f.warning.visible=false;f.guardHit=0
   f.model.root.rotation.z=0
 }
 function placeFree(a,b){
   if(world.test(b.x,b.z,b.y-1.29,2.55,.47,.06)||!ctx.canBlink(probe.copy(b).add(foot)))return false
   const d=b.distanceTo(a)
   vec.subVectors(b,a).normalize()
   for(let s=.34;s<d;s+=.52){
     probe.copy(a).addScaledVector(vec,s)
     if(world.occluded(probe.x,probe.y,probe.z))return false
   }
   return true
 }
 function near(f,center){
   const az=Math.atan2(f.pos.x-center.x,f.pos.z-center.z)
   for(const turn of [0,.4,-.4,.95,-.95]){
     const side=az+turn
     const p=new V(center.x+Math.sin(side)*3.23,center.y+.22,center.z+Math.cos(side)*3.23)
     p.y=Math.max(world.floor(p.x,p.z,p.y)+1.4,p.y)
     if(placeFree(f.pos,p)&&placeFree(center,p)&&!ctx.foes.some(o=>o!==f&&o.active&&o.pos.distanceToSquared(p)<2.9))return p
   }
 }
 function face(f,p){
   f.model.root.rotation.y=Math.atan2(f.pos.x-p.x,f.pos.z-p.z)
 }
 function move(f,to,dodge=false){
   const old=f.pos.clone().add(foot)
   f.vel.setScalar(0);f.pos.copy(to)
   ctx.fx.blink(old,to.clone().add(foot),dodge)
   ctx.play('stepWind',to)
 }
 function start(f,kind,t,duration,pose){
   f.act={kind,since:t,until:t+duration,pose}
   f.anim={kind,age:0,pose}
   return f.act
 }
 function guard(f,t){
   f.vel.setScalar(0);stats.guards++
   start(f,'guard',t,.79)
   ctx.play('guard',f.pos)
 }
 function slip(f,t,center){
   const n=vec.subVectors(f.pos,center).setY(0).normalize().clone()
   for(const sign of [f.i%2?-1:1,f.i%2?1:-1]){
     const to=f.pos.clone().addScaledVector(n,2.3)
     to.x+=n.z*sign*6.25;to.z-=n.x*sign*6.25;to.y+=.84
     if(!placeFree(f.pos,to))continue
     const a=start(f,'evade',t,.42,9)
     a.from=f.pos.clone();a.to=to;f.vel.setScalar(0)
     ctx.fx.blink(f.pos.clone().add(foot),to.clone().add(foot),true)
     ctx.play('stepWind',to);stats.evades++;return true
   }
   return false
 }
 function incoming(f,t,amount,kind){
   if(kind==='parry'){
     if(f.act){f.cancelStorm?.();f.cancelStorm=null;end(f)}
     f.counter=false;f.autoDefend=0
     f.delay=Math.max(.55,f.delay);return amount
   }
   if(f.act?.kind==='evade'&&t-f.act.since<.31)return 0
   if(f.act?.kind==='guard'&&t<f.act.until&&t>=f.stun){
     stats.blocks++;f.counter=true
     if(f.guardHit<t){
       ctx.play('guard',f.pos);ctx.impact(f.pos,vec.set(0,1,0),false)
       f.guardHit=t+.14
     }
     return Math.ceil(amount*(amount>=400?.51:.16))
   }
   if(t>=f.reaction){
     f.underFire++
     if(f.underFire>=2||amount>=110){
       // Rush specialists commit to a slower recovery after two close hits.
       // Without that opening every rider escaped just before the third cut.
       const closeOpening=kind==='melee'&&f.i%3===0&&amount<200
       f.autoDefend=t+(closeOpening?.48:.05);f.underFire=0
     }
   }
   return amount
 }
 function rush(f,center,t){
   if(t<nextRush)return false
   const to=near(f,center)
   if(!to)return false
   nextRush=t+2.32
   stats.blinks++
   move(f,to);face(f,center)
   start(f,'rush',t,.46,10)
   f.aim=center.clone();f.warning.visible=true
   f.warning.position.copy(center).add(foot);f.warning.position.y+=.07
   ctx.play('charge',to)
   return true
 }
 function strike(f,center,t,index){
   const pos=f.pos
   if(!f.aim||index===2)f.aim=center.clone()
   const mark=f.aim
   if(mark.distanceTo(pos)>5.6){end(f);return}
   const a=start(f,'cut',t,index===1?.40:.49,index===1?6:8)
   a.index=index;a.contact=t+(index===1?.105:.18)
   face(f,mark);ctx.fx.slash(pos,mark,index===1?1:3)
   ctx.play(index===1?'swing1':'swing3',pos)
 }
 function end(f){
   f.act=f.anim=null;f.aim=null;f.warning.visible=false;f.wind=0
   f.delay=1.85+.23*(f.i%3)
 }
 function tick(f,t,dt,center,dist){
   if(!f.engaged)return false
   if(dist>180){f.cancelStorm?.();f.cancelStorm=null;end(f);f.engaged=false;f.woke=null;return false}
   if(f.wind)return false
   const pos=f.pos
   if(t<f.stun){
     if(f.act?.kind==='storm'){f.cancelStorm?.();f.cancelStorm=null;end(f)}
     if(f.act?.kind==='cut'||f.act?.kind==='rush')end(f)
     return false
   }
   if(!f.act&&f.autoDefend&&t>=f.autoDefend&&dist<58){
     f.autoDefend=0;f.reaction=t+2.25
     if(++f.parries%2===f.i%2||!slip(f,t,center))guard(f,t)
   }
   const a=f.act
   if(a){
     const u=t-a.since
     f.anim.age=u
     if(a.kind==='evade'){
       const k=Math.min(1,u/.255)
       pos.lerpVectors(a.from,a.to,k*k*(3-2*k))
       face(f,center)
     }
     if(a.kind==='guard')face(f,center)
     if(a.kind==='cut'&&t>=a.contact){
       a.contact=Infinity;stats.cuts++
       if(pos.distanceTo(center)<5.32&&f.aim.distanceTo(center)<3.85&&ctx.clear(pos,center)){
         ctx.hit(f,a.index===1?12:18,'cut')
       }
       if(a!==f.act)return true
     }
     if(t>=a.until){
       if(a.kind==='rush')strike(f,center,t,1)
       else if(a.kind==='cut'&&a.index===1&&dist<5.1&&f.aim.distanceTo(center)<3.85)strike(f,center,t,2)
       else if(a.kind==='storm'){
         const goal=f.aim
         if(goal.distanceTo(center)<=10&&ctx.clear(pos,center))ctx.hit(f,32,'storm')
         ctx.play('boltHit',goal);ctx.impact(goal,vec.set(0,1,0),true);end(f)
       }else if(a.kind==='guard'||a.kind==='evade'){
         const counter=f.counter
         f.counter=false;f.act=f.anim=null
         if(counter&&dist<6){strike(f,center,t,2);return true}
         f.delay=Math.min(.45,f.delay)
       }else end(f)
     }
     return true
   }
   if(dist<78)f.delay-=dt
   if(f.delay>0||t<next||dist>78||!ctx.clear(pos,center))return false
   const kind=plan[f.i][f.action%4]
   if(kind==='storm'&&t<nextStorm||kind==='rush'&&t<nextRush)return false
   f.action++;next=t+.82
   if(kind==='rush'&&rush(f,center,t))return true
   if(kind==='storm'){
     nextStorm=t+5.32;stats.storms++
     start(f,'storm',t,1.65,11)
     face(f,center);f.vel.setScalar(0);f.aim=center.clone()
     f.cancelStorm=ctx.fx.enemyStorm(f.pos,f.aim);ctx.play('warning',f.pos)
     f.warning.visible=true;f.warning.position.copy(center).add(foot);f.warning.position.y+=.12
     return true
   }
   stats.bolts++
   f.aim=center.clone();f.wind=.001;ctx.play('charge',pos)
   f.warning.visible=true;f.warning.position.copy(center).add(foot);f.warning.position.y+=.06
   return false
 }
 return {clear,reset,tick,incoming, get stats(){return stats},
   text(f){return label[f.act?.kind]||(f.wind?'蓄势':'')}}
}
