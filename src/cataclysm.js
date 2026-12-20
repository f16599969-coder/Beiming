import {tr} from './enEvents.js'
import * as T from 'three'
import {outerHost} from './outerHost'
import {skyJudgement} from './skyJudgement'
import {riftGlass} from './riftGlass'
import {riftProgress} from './riftProgress'

const V=T.Vector3,$=id=>document.getElementById(id)
const {min,max,sin,cos,atan2,exp,hypot}=Math
const sat=x=>max(0,min(1,x)),ease=x=>(x=sat(x),x*x*(3-2*x))
const star=b=>b.center.y>307
const up=new V(0,1,0)
export function cataclysm(root,api,env,world,ruin,enemies,open,ctx){
 const rituals=skyJudgement(root,api,env),portal=riftGlass(root,api,env)
 const victory=riftProgress(open)
 const size=10,army=outerHost(root,api,env,enemies,size),band=army.band,chief=band[size]
 const bolts=[],waves=[],pivot=new V(),aim=new V(),point=new V(),normal=new V(),anchor=new V()
 let t=0,era=0,casts=0,phase='quiet',start=0,angle=0,kills=0,deployed=0,delay=0,stage=0,assaults=0
 let portalAge=-100,clearAt=0,nextShot=0,remnant=0,lastAnnounce=-10,stagger=0,flash=0
 let ward
 const sources=ruin.targets.filter(b=>!b.parent)
 const terrain=open?api.peaks.faults:[]
 // Cards sharing names are separate batches on the same map. The campaign
 // keeps its current phase across normal map travel and the photo menu.
 const strip=$('eclipseHud'),wardUI=$('aegis'),bar=$('lordLife'),warn=$('verdict')
 const set=(id,value)=>{const el=$(id);value=tr(value);if(el.textContent!==value)el.textContent=value}
 function dismiss(){
   api.darkGate=0
   $('trialHud').classList.remove('besieged')
   strip.hidden=wardUI.hidden=warn.hidden=true
   for(const f of band)f.bar.hidden=true
 }
 function banish(){
   army.hide();portal.root.visible=false;bolts.length=0
   for(const f of band){f.cancelStorm?.();f.cancelStorm=null;f.active=false;f.dead=-1;f.aim=f.act=null;f.bar.hidden=true;f.wind=0;f.hp=0;f.stun=-100}
 }
 function reset(){
   pending.clear();front=slag=null;dismiss();banish();rituals.reset()
   ward={hits:0,last:-100,on:false,spent:false,seals:2,age:0,remaining:0,near:false,charges:0,avoided:0,fade:0}
   phase='quiet';kills=deployed=delay=stage=assaults=casts=era=0
   waves.length=0;nextShot=flash=stagger=0;portalAge=-100;remnant=0;lastAnnounce=-10
   api.darkGate=0
 }
 function provoke(q){
   if(!open||ward.spent||ward.on||api.rewinding||q.y<311||hypot(q.x,q.z+37)>460||t-ward.last<.142)return
   if(t-ward.last>13)ward.hits=0
   ward.last=t
   if(++ward.hits<3){
     if(t-lastAnnounce>.6){ctx.say('星阙禁制受到冲击　'+ward.hits+' / 3',1.58);lastAnnounce=t}
     return
   }
   ward.on=true;ward.age=0;ward.seals=2;ward.remaining=3.96
   ctx.play('wardRise',ctx.player())
   ctx.say(api.mobile?'护山阵已开　红圈合拢时瞬移，或施放两次天倾':'护山阵已开　Z 瞬移避劫，或按两次 6 破阵',3.15)
 }
 function shield(dt,p){
   ward.fade=max(0,ward.fade-dt*.79)
   if(!ward.on)return
   ward.age+=dt
   const near=p.y>304&&p.y<559&&hypot(p.x,p.z+31)<473
   if(near&&!ward.near)ward.remaining=max(2.52,ward.remaining)
   ward.near=near
   if(!near)return
   const x=ward.remaining
   ward.remaining-=dt
   if(x>1.32&&ward.remaining<=1.32)ctx.play('warning',p)
   if(ward.remaining>0)return
   ward.charges++;ward.remaining=ward.seals===1?3.46:4.53
   rituals.mark(p,7.8,1);ctx.play('boltHit',p)
   if(ctx.phasing()){
     ward.avoided++;ctx.survive();ctx.say('踏虚无痕　避开天罚',1.24)
   }else ctx.hurt({ward:true,pos:anchor.set(p.x,p.y+12,p.z)},39,'ward')
 }
 function rupture(p,yaw){
   if(phase!=='quiet'&&phase!=='clear')return
   if(victory.read())return
   era++;stage=0;phase='tearing';start=t;delay=t+1.38;deployed=kills=0
   portalAge=0;angle=yaw
   const d=open?39:27
   pivot.set(p.x-sin(yaw)*d,p.y+(p.y<12?16:6.7),p.z-cos(yaw)*d)
   if(p.y>164&&p.y<256)pivot.y=min(231,max(179,pivot.y))
   if(p.y>307)pivot.y=max(p.y+7,395)
   for(let i=0;i<14&&world.test(pivot.x,pivot.z,pivot.y,3,2,0);i++)pivot.y+=1.9
   ctx.play('fractureSky',pivot)
   if(!ward.on&&!ward.fade)ctx.say('天幕破裂　域外邪魔正在降临',2.45)
 }
 function cast(p,yaw){
   if(api.rewinding)return ctx.say('山河正归位，稍候再起天倾',1.4)
   casts++
   // New presses still inflict damage. Repeated visual layers and identical
   // structural sweeps share a front, never a stack of map-sized meshes.
   const latest=waves[waves.length-1]
   const full=waves.length>=8,spent=full?waves.findIndex(w=>w.impact):-1
   const merge=latest&&(latest.age<.11||full&&spent<0)
   const people=merge?latest.people:new Map()
   for(const f of enemies)if(f.active){
     const prior=people.get(f)
     if(prior&&prior.born===f.born)prior.count++
     else people.set(f,{born:f.born,count:1})
   }
   if(merge){latest.power++;return}
   if(spent>=0)waves.splice(spent,1)
   const wave={from:p.clone(),age:0,yaw,pitch:api.camera.rotation.x,power:1,people,impact:false}
   waves.push(wave)
   flash=.46;ctx.pose(11,2.33);ctx.play('lastHeaven',p)
   ctx.punch(.23,.032,.53)
 }
 // Reuse membership while waves overlap. The pop path also retires
 // cancelled and ward-protected supports so later casts can retry them.
 const pending=new Set()
 let front=null,slag=null
 function sweep(origin,unsealed){
   if(!front)front=[]
   const before=front.length
   for(const b of sources){
     if(!b.active||pending.has(b)||!unsealed&&star(b))continue
     // A support takes every higher storey with it. If a support was
     // already removed, the first remaining storey takes its place.
     if(b.stack&&b.i&&b.stack[b.i-1]?.active)continue
     const r=hypot(b.center.x-origin.x,b.center.z-origin.z)
     pending.add(b);front.push({b,origin,when:t+min(2.43,r/148)})
   }
   if(front.length>before)front.sort((a,b)=>b.when-a.when)
   if(!slag&&terrain.length&&api.peaks.status.damaged<terrain.length){
     slag=terrain.map(f=>({f,when:t+min(2.98,hypot(f.core.x-origin.x,f.core.z-origin.z)/156)})).sort((a,b)=>b.when-a.when)
   }
 }
 function release(w){
   w.impact=true;const p=w.from
   if(ward.on){
     ward.seals=max(0,ward.seals-w.power)
     if(!ward.seals){
       ward.on=false;ward.spent=true;ward.fade=1
       ctx.play('fractureSky',p);ctx.say('两仪皆破　护山阵消散',2.46)
     }else{
       ward.remaining=max(1.69,ward.remaining)
       ctx.say('首重阵眼已破　再施天倾',2.27)
     }
   }
   sweep(p,!ward.on)
   ctx.blast(p);ctx.play('rupture',p)
   ctx.punch(1.13,.055,1.04)
   flash=1
   if(t-remnant>.16||!remnant){ctx.condemn(p);remnant=t}
   // Snapshot the targets on keydown. A new wave cannot be killed before
   // its portal has actually opened.
   for(const [f,{born,count}] of w.people){
     if(!f.active||f.born!==born)continue
     const power=(f.exile&&f.boss?1780:3400)*count
     const n=ctx.damage(f,power,'heavens')
     if(n&&f.pos.distanceToSquared(ctx.player())<8100)ctx.impact(f.pos,up,true)
   }
   if(!w.people.has(chief))rupture(p,w.yaw)
   w.people.clear()
 }
 function march(p,dt){
   let n=api.mobile?7:12
   while(front?.length&&n>0&&front[front.length-1].when<=t){
     const {b,origin}=front.pop()
     pending.delete(b)
     if(!b.active||ward.on&&star(b))continue
     point.copy(b.center);point.y-=b.half.y*.36
     normal.subVectors(b.center,origin);normal.y=7;normal.normalize()
     const parts=ctx.break(b,normal,point)
     if(parts&&p.distanceToSquared(point)<102*102&&t>=stagger){
       rituals.mark(point,min(8,b.half.x+1),3);stagger=t+.096
     }
     n--
   }
   if(!front?.length)front=null
   n=api.mobile?2:4
   while(slag?.length&&n-->0&&slag[slag.length-1].when<=t){
     const {f}=slag.pop()
     normal.set(f.core.x,.85,f.core.z).normalize()
     const hit=api.peaks.shear(f,normal)
     if(hit)ctx.rock(hit)
   }
   if(!slag?.length)slag=null
 }
 function spawn(f,p){
   f.active=true;f.hp=f.maxHp;f.hurt=f.wind=f.pitch=0;f.dead=-1
   f.born=t;f.pinned=false;f.second=stage===2
   f.model.name=f.boss?'蚀曜魔君':f.second?'冥火魇':'吞星魇';f.bar.dataset.name=tr(f.model.name)
   f.aim=null;f.stun=t+.66;f.act=null;f.vel.setScalar(0);f.turn=0
   f.from.copy(pivot);f.from.x+=cos(angle)*(f.slot%4-1.5)*1.31
   f.from.y+=f.boss?0:5*sin(f.slot*2.4)
   f.from.z-=sin(angle)*(f.slot%4-1.5)*1.31;f.pos.copy(f.from)
   f.theta=angle+(f.slot%2===0?-1:1)*(.22+.28*Math.floor(f.slot/2))
   f.ready=t+(f.boss?2.6:2.17+f.slot*.31)
   f.yaw=angle;f.model.root.rotation.z=0
   if(f.boss){
     rituals.mark(pivot,12,2,'wake');ctx.play('awaken',pivot);ctx.punch(.53,.05,.8)
   }
 }
 function wave(n){
   stage=n;phase=n===3?'archon':'host';deployed=0;delay=t
   if(n===3){spawn(chief,ctx.player());ctx.say('域外魔君　蚀曜现世',2.43)}
   else{ctx.play('invoke',pivot);ctx.say(n===1?'第一波　吞星魇':'第二波　冥火入世',1.8)}
 }
 function hurt(f,damage,kind){
   if(!f.active)return 0
   if(f.boss&&f.hp<.5*f.maxHp&&kind==='bolt')damage=Math.ceil(damage*.8)
   const was=f.hp;f.hp=max(0,was-damage);f.hurt=1
   if(f.boss&&was>f.maxHp*.5&&f.hp<=f.maxHp*.5&&f.hp){
     rituals.mark(f.pos,13,2,'rage');ctx.play('wardRise',f.pos);ctx.say('魔君震怒　当心连环劫火',1.88)
     f.ready=t+1.15
   }
   if(f.hp===0){
     f.cancelStorm?.();f.cancelStorm=null;f.active=false;f.dead=t;f.aim=null;f.bar.hidden=true;f.wind=0;f.act=null
     rituals.mark(f.pos,f.boss?13.4:2.2,2,f.boss?'ash':null)
     if(f.boss){
       victory.close()
       phase='closing';clearAt=t+1.85
       bolts.length=0;ctx.reward();ctx.play('clearTrial',f.pos);ctx.punch(.98,.071,1)
       ctx.say('蚀曜伏诛　天隙将合',2.56)
     }else{
       kills++
       if(nextShot<t){ctx.play('shatter',f.pos);nextShot=t+.17}
     }
   }
   return min(was,damage)
 }
 function conjure(f,p){
   const enraged=f.boss&&f.hp<=f.maxHp*.5
   const type=f.boss?['eclipse','spears','cleave'][f.turn%3]:(f.slot+f.turn)%(f.second?2:3)===0?'dive':'spit'
   const n=type==='dive'?3.76:type==='eclipse'?(enraged?12.4:9.6):type==='spears'?5.25:type==='cleave'?5.65:2.74
   f.range=n;f.turn++
   f.aim=p.clone();f.aim.y+=1.07
   f.wind=.01;f.act={kind:type,start:t,period:f.boss?(enraged?1.08:1.56):f.second?.73:.91,from:f.pos.clone()}
   if(type==='eclipse'){f.act.period=1.65;f.cancelStorm=ctx.fx.enemyStorm(f.pos,f.aim,f.range)}
   if(type==='cleave'){
     // Commit to a point immediately. Side steps and timed blinks must work
     // after windup begins, even if the traveller flies through the attacker.
     f.act.period=enraged?1.26:1.59
     const end=f.pos.clone().sub(f.aim);end.y=0
     if(end.lengthSq()<.001)end.set(-sin(f.yaw),0,-cos(f.yaw))
     end.setLength(9.3).add(f.aim)
     end.y=max(end.y+4.6,world.floor(end.x,end.z,end.y+5)+8.73)
     for(let i=0;i<5&&world.test(end.x,end.z,end.y,1.72,1.05,.16);i++)end.y+=2.6
     f.act.end=end
   }
   if(f.boss)ctx.play('warning',f.pos)
   f.ready=t+(f.boss?(enraged?2.63:3.45):(f.second?3.93:4.78)+(f.slot%3)*.58)
 }
 function blast(f,q,range,power,wait,style){
   const from=f.pos.clone()
   if(wait>.01)ctx.fire(from,q,wait)
   bolts.push({f,spot:q.clone(),range,power,when:t+wait,style})
 }
 function fight(f,dt,p){
   const i=f.slot,age=t-f.born,chief=f.boss,engaged=f.pos.distanceTo(p),red=chief&&f.hp<f.maxHp*.5
   f.hurt=max(0,f.hurt-dt*4.5)
   const a=chief?angle+.54*sin(.52*age):f.theta+age*(i%2?.205:-.189)
   const d=chief?21+4.4*sin(t*.72):9+i%3*3+3.1*cos(t+i)
   const h=chief?5.9+2.36*sin(1.2*age):1.76+1.61*(i%3)+1.04*sin(2.*t+i)
   f.goal.set(p.x-sin(a)*d,p.y+h,p.z-cos(a)*d)
   if(!chief&&age>4&&age%5.1<1.4&&i%3===1)f.goal.lerp(aim.set(p.x,p.y+1.3,p.z),.61)
   if(engaged>171&&age>2.2){
     f.from.copy(f.goal);f.from.y+=9;f.pos.copy(f.from);f.born=t
     f.act=f.aim=null;f.wind=0;f.ready=t+1.79
   }
   if(t>=f.ready&&!f.act&&t>=f.stun&&age>1.62&&engaged<64)conjure(f,p)
   if(!chief&&t<f.stun&&age>.68&&f.act){
     f.act=f.aim=null;f.wind=0
     f.ready=max(t+1.26,f.ready)
   }
   const q=f.act
   if(q){
     f.wind=sat((t-q.start)/q.period)
     if(q.kind==='dive')f.pos.lerpVectors(q.from,f.aim,ease((f.wind-.32)/.68))
     if(q.kind==='cleave')f.pos.lerpVectors(q.from,q.end,ease((f.wind-.62)/.32))
     if(f.wind>=1){
       assaults++
       if(q.kind==='eclipse'){
         blast(f,f.aim,f.range,red?39:33,0,'nova')
         if(red)for(let j=0;j<6;j++){
           const dest=f.aim.clone().add(aim.set(13*cos(j*1.047),0,13*sin(j*1.047)))
           blast(f,dest,5.3,23,.43+j*.059,'fork')
         }
       }else if(q.kind==='cleave'){
         blast(f,f.aim,f.range,red?44:34,0,'cleave')
         ctx.play('rupture',f.aim)
         if(p.distanceToSquared(f.aim)<28*28)ctx.punch(.67,.027,.44)
       }else if(q.kind==='spears'){
         for(let j=-2;j<=2;j++){
           const dest=f.aim.clone().add(aim.set(cos(angle)*j*4.3,0,-sin(angle)*j*4.3))
           blast(f,dest,4.2,24,.59+j*.075,'lance')
         }
       }else{
         const dive=q.kind==='dive'
         blast(f,f.aim,f.range,dive?13:9,dive?0:.54,'soul')
         if(f.second&&!dive&&i%2){
           const towards=f.aim.clone().add(aim.set(Math.cos(f.yaw)*3.4,0,-Math.sin(f.yaw)*3.4))
           blast(f,towards,f.range,10,.73,'fork')
         }
       }
       if(t>nextShot&&q.kind!=='cleave'){ctx.play(q.kind==='eclipse'?'rupture':'venom',f.pos);nextShot=t+.21}
       f.aim=f.act=null;f.wind=0
     }
   }else{
     if(age<1.83&&!f.pinned)f.pos.lerpVectors(f.from,f.goal,ease(age/1.83))
     else if(t>=f.stun){
       // Interact with the actual floor, including sky stairs and changing terrain.
       const floor=world.floor(f.goal.x,f.goal.z,f.goal.y)
       f.goal.y=max(f.goal.y,floor+(chief?8.73:1.22))
       if(world.test(f.goal.x,f.goal.z,f.goal.y,.86,.68,.16))f.goal.y+=4.5
       f.pos.lerp(f.goal,1-exp(-dt*(chief?.91:2.85)))
     }
   }
   if(f.vel.lengthSq()>.002){
     f.pos.addScaledVector(f.vel,dt*(chief?.088:.57));f.vel.multiplyScalar(exp(-dt*6))
   }
   const facing=f.act?.kind==='cleave'?f.aim:p
   const wish=atan2(facing.x-f.pos.x,facing.z-f.pos.z)
   f.yaw+=atan2(sin(wish-f.yaw),cos(wish-f.yaw))*(1-exp(-dt*9))
   f.pitch=chief?.06*sin(t*2.26):min(.56,max(-.5,atan2(f.pos.y-p.y-1,d)))
 }
 function encounter(dt,p){
   if(phase==='quiet'||phase==='clear'){api.darkGate=0;return}
   if(phase==='tearing'&&t>=delay)wave(1)
   if(phase==='between'&&t>=delay)wave(stage+1)
   if(phase==='host'&&t>=delay&&deployed<size){
     spawn(band[deployed++],p);delay=t+.17
   }
   if(phase==='host'&&deployed===size&&kills>=stage*size){phase='between';delay=t+1.33}
   if(phase==='closing'&&t>=clearAt){
     phase='clear'
     const result=!open?'天隙已封　试炼可再战':victory.mode==='localStorage'?'天隙永封　魔君已伏诛'
       :victory.mode==='sessionStorage'?'魔君伏诛　仅存至本页关闭':'魔君伏诛　浏览器未允许存档，仅本局生效'
     ctx.say(result,3.1)
   }
   const alpha=phase==='closing'?sat((clearAt-t)/1.85):phase==='clear'?0:sat((t-start)*1.8)
   const scale=stage===3?ease((t-delay)/1.2):0
   // Distant travel carries the active incursion to the player's new altitude.
   if(p.distanceToSquared(pivot)>181*181){
     pivot.set(p.x-sin(angle)*40,p.y+10,p.z-cos(angle)*40)
   }
   portalAge=t-start
   portal.update(pivot,angle,portalAge,alpha,scale)
   api.darkGate=alpha*(.75-.1*scale)
   for(const f of band)if(f.active)fight(f,dt,p)
   for(let i=bolts.length-1;i>=0;i--){
     const b=bolts[i];if(b.when>t)continue
     bolts.splice(i,1);if(!b.f.active)continue
     const q=b.spot
     rituals.mark(q,b.range,b.style==='cleave'?1:b.f.boss?2:1,b.f.boss?b.style:null)
     if(aim.copy(p).add(up).distanceToSquared(q)<=b.range*b.range)ctx.hurt(b.f,b.power,b.f.boss?'storm':'bolt')
   }
   army.render(t)
 }
 function hud(){
   const fight=!['clear','quiet'].includes(phase)
   strip.hidden=!fight
   $('trialHud').classList.toggle('besieged',fight||ward.on&&ward.near)
   if(fight){
     const lord=phase==='archon'||phase==='closing'
     const title=lord?'蚀 曜 魔 君':phase==='tearing'?'天 隙 初 开':'域 外 邪 魔'
     set('hostTitle',api.mobile?title.replaceAll(' ',''):title)
     set('hostRank',lord?(phase==='closing'?'伏诛':chief.hp<=chief.maxHp*.5?'狂怒':'魔尊'):stage===2?'贰·冥火':'壹·吞星')
     set('hostCount',lord?Math.ceil(100*chief.hp/chief.maxHp)+'%':kills+(api.mobile?'/':' / ')+(size*2))
     bar.style.transform='scaleX('+(lord?chief.hp/chief.maxHp:1-kills/(size*2))+')'
     strip.classList.toggle('king',lord)
   }
   const alert=ward.on&&ward.near
   wardUI.hidden=!alert;warn.hidden=true
   if(alert){
     set('sealCount',ward.seals===2?'◆ ◆':'◆ ◇')
     set('wardTime',Math.max(0,ward.remaining).toFixed(1)+' 秒')
     $('wardGauge').style.transform='scaleX('+sat(ward.remaining/(ward.seals===1?3.46:4.53))+')'
     if(ward.remaining<1.59){
       warn.hidden=false;warn.classList.toggle('now',ward.remaining<.39)
       const timing=ward.remaining<.39
       const s=timing?(api.mobile?'现在瞬移':'Z　现在瞬移'):'护山剑雨　'+ward.remaining.toFixed(1)
       set('verdict',s)
     }
   }
   if(warn.hidden&&chief.active&&chief.wind>.28){
     warn.hidden=false;warn.classList.toggle('now',chief.wind>.74)
     set('verdict',chief.act.kind==='cleave'?'断 岳　·　瞬移避刃':chief.act.kind==='eclipse'?'蚀 日　·　离开紫阵':'贯 星　·　侧向瞬移')
   }
 }
 function update(time,dt,p){
   t=time;flash=max(0,flash-dt*.94)
   // A second tab may already have defeated this boss. Retire just the
   // invasion, leaving the player's unrelated casts and the sect ward alone.
   if(victory.sealed&&active()&&phase!=='closing'){banish();phase='clear'}
   for(let i=waves.length-1;i>=0;i--){
     const w=waves[i];w.age+=dt
     if(!w.impact&&w.age>=1.05)release(w)
     if(w.age>4.9)waves.splice(i,1)
   }
   if(front||slag)march(p,dt)
   shield(dt,p);encounter(dt,p)
   rituals.draw(t,dt,p,waves,ward,band)
   hud()
 }
 reset()
 return {
   band,provoke,cast,update,reset,dismiss,hurt,
   protects(b){return ward.on&&star(b)},
   get engaged(){return ward.on&&ward.near||active()||!!waves.length},
   get busy(){return !!front||!!slag||!!waves.length},
   get status(){return {casts,phase,era,stage,kills,deployed,alive:band.filter(f=>f.active).length,boss:chief.active?chief.hp:0,
     assaults,sealed:victory.sealed,saveMode:victory.mode,ward:{...ward},pending:(front?.length||0)+(slag?.length||0),waves:waves.length,
     portal:pivot.toArray(),showing:portal.root.visible,targets:band.map(f=>f.active?f.hp:0)}}
 }
 function active(){return phase!=='quiet'&&phase!=='clear'}
}
