import * as T from 'three'
import {crowd} from './villagerCostume'

const {sin,cos,min,max,abs,PI,atan2,hypot}=Math
const sat=x=>min(1,max(0,x)),V=T.Vector3
const dye=[
 [0xa12d2a,0x27898d,0xa3636d,0x367990,0xa05539,0xc27c57],
 [0x698997,0x705144,0x577069,0x927450,0x783f39,0x834120],
 [0x5d2430,0x273849,0x3d241e,0x712b20,0x323653,0x233b3c],
 [0x798584,0xd3c49d,0x587e86,0x697085,0x316966,0x8c5644]]
const limitHP=[120,140,190,110]

// Ground nav cells stay conservative after a collapse, avoiding routes through
// windows, wooden fences, water channels and the old city's sunken well.
function streets(world){
 const size=263,mid=131,step=1.48
 const cells=new Int8Array(size*size)
 const links=new Int32Array(cells.length)
 const queue=new Int32Array(cells.length)
 const dirs=[1,-1,size,-size]
 const access=(x,z)=>abs(x)<193&&abs(z)<193&&
   (abs(abs(x)-92)>5.25||x>0&&z< -104)&&
   !(z< -44&&z> -100&&abs(x)<18.6)&&
   !world.test(x,z,0,1.96,.51,.081)&&abs(world.floor(x,z,0))<.081
 const at=(x,z)=>Math.round(x/step)+mid+(Math.round(z/step)+mid)*size
 const px=q=>(q%size-mid)*step,pz=q=>((q/size|0)-mid)*step
 function canWalk(q){
   if(!cells[q])cells[q]=access(px(q),pz(q))?1:-1
   return cells[q]>0
 }
 function route(x,z,X,Z){
   const N=Math.ceil(hypot(X-x,Z-z)/.43)
   for(let k=1;k<=N;k++)if(!access(x+(X-x)*k/N,z+(Z-z)*k/N))return false
   return true
 }
 let origin=-1
 // Share one reverse flood between every pursuer. A player flying directly
 // over a tower is tracked at the nearest reachable piece of pavement.
 function seek(x,z){
   if(abs(x)>225||abs(z)>225){origin=-1;return}
   const a=at(x,z)
   if(origin===a)return
   origin=a
   let head=0,tail=0
   links.fill(0)
   for(let r=0;r<=10&&!tail;r++){
     for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
       if(abs(dx)<r&&abs(dz)<r)continue
       const q=a+dx+dz*size
       if(q>=0&&q<cells.length&&canWalk(q)){queue[tail++]=q;links[q]=-1}
     }
   }
   while(head<tail){
     const q=queue[head++]
     if(abs(px(q)-x)>65||abs(pz(q)-z)>65)continue
     for(const d of dirs){
       const n=q+d
       if(links[n]===0&&canWalk(n)){links[n]=q;queue[tail++]=n}
     }
   }
 }
 function target(x,z,out){
   const q=at(x,z)
   if(origin<0||!links[q]||links[q]===-1)return false
   let goal=links[q]
   if(links[goal]>0&&links[goal]-goal===goal-q)goal=links[goal]
   out.set(px(goal),0,pz(goal))
   return true
 }
 return {access,route,seek,target}
}

export function makeVillagers(root,api,world,{play,say,attack}){
 const city=new T.Group()
 city.name='灯市人间';root.add(city)
 const nav=streets(world),all=[],alerts=[]
 const cap=api.mobile?9:13
 const subject=new V(),way=new V(),tmp=new V(),ray=new T.Ray(),unit=new V()
 const clip=new T.Frustum(),proj=new T.Matrix4(),bound=new T.Sphere(new V(),1.72)
 let seed=0x92c0ffee
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const roleAt=()=>Math.floor(random()*4)
 // Peacetime routes use vetted, continuous paths. Residents walk on the exact
 // same ground and solid boxes as the traveler. Vendors can face their booths.
 function spawn(x,z,role,ex=x,ez=z,yaw=0,space=1.38){
   if(!nav.access(x,z)||all.some(v=>(v.home.x-x)**2+(v.home.z-z)**2<space*space))return false
   if((x!==ex||z!==ez)&&!nav.route(x,z,ex,ez))return false
   const wrap=dye[role],home=new V(x,0,z)
   const height=(role===2?1.014:role===0?.935:.965)+random()*.076
   const patrol=ex!==x||ez!==z
   const start=patrol?atan2(ex-x,ez-z):yaw
   all.push({role,home,pos:home.clone(),end:new V(ex,0,ez),patrol,heading:start,yaw:start,
     tint:new T.Color(wrap[Math.floor(random()*wrap.length)]),height,breadth:height*(.93+random()*.14),
     seed:random()*19,offset:random()*3.5,walk:role===2?1.29+random()*.24:.76+random()*.44,
     velocity:new V(),push:new V(),aim:new V(),memory:[],cool:0,ready:false})
   return true
 }
 // Position a few pairs beside the storefronts but leave the central axis
 // unobstructed so the traveler has a direct view of the ocean on arrival.
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     const z=43.5+11.75*i+(side>0?.51:0)
     spawn(side*4.78,z+.9,(i+(side<0?1:2))%4,side*4.78,z+.9,side*(-1.2+random()*.8))
     if(i%2===0)spawn(side*4.22,z-1.5,1,side*4.22,z-1.5,side*2.61)
   }
 }
 for(const path of [[-2.8,68,0,-2.8,41],[2.5,61.5,3,2.5,82.7],[-1.45,49.5,2,-1.45,60],
                    [1.4,38,1,1.4,56.1],[1.5,92,2,1.5,77.3],[-2.6,86.4,3,-2.6,78.7]])spawn(...path)
 for(const sx of [-1,1])for(const sz of [-1,1]){
   const x=sx*30,z=sz*21,yaw=atan2(-x,-z)
   for(const s of [-1,1]){
     const X=x+s*2.2*sin(yaw),Z=z+s*2.2*cos(yaw)
     spawn(X,Z,s<0?1:0,X,Z,yaw+(s>0?PI:0))
   }
   spawn(sx*23,sz*8,2,sx*9,sz*8)
   spawn(sx*15,sz*18,3,sx*10,sz*24)
   spawn(sx*42,sz*2.2,roleAt(),sx*16,sz*2.2)
   spawn(sx*68,sz*4.95,roleAt(),sx*76,sz*4.95)
   spawn(sx*43,sz*5.22,roleAt())
 }
 for(let j=0;j<11;j++){
   const a=j*PI*2/11,r=10.8+2.84*random(),x=sin(a)*r,z=cos(a)*r
   spawn(x,z,roleAt(),x,z,a+PI)
 }
 // Seed the outer quarters in small, irregularly spaced groups.
 function settle(x,z,space){
   const role=roleAt()
   for(let j=0;j<5;j++){
     const a=PI*.5*(j%4)+random()*.46
     const n=3.5+random()*11
     if(spawn(x,z,role,x+sin(a)*n,z+cos(a)*n,0,space))return true
   }
   return spawn(x,z,role,x,z,random()*6.283,space)
 }
 for(let side of [-1,1])for(const s of [-1,1])for(let z=-174;z<186;z+=21){
   const x=92*side+s*6.9
   settle(x,z+random()*10,5)
 }
 const targetCount=api.mobile?178:232
 for(let i=0;i<4350&&all.length<targetCount;i++){
   const x=(random()-.5)*368,z=(random()-.5)*370
   if(abs(x)<28&&z> -35&&z<94)continue
   settle(x,z,6.7)
 }
 const figures=crowd(city,all.length)
 let t=0,nextNav=0,alarmTime=-50,attacks=0,alertsIssued=0,routed=0,drawn=0,detailed=0
 function pacify(v,warp=false){
   v.ready=false;v.hp=limitHP[v.role];v.wind=-1;v.cast=v.stagger=0;v.knelt=-1
   v.push.setScalar(0);v.velocity.setScalar(0);v.cower=0
   v.rest=0;v.nextTrail=0;v.live=0;v.away=0
   if(warp){
     v.pos.copy(v.home);v.memory.length=0;v.yaw=v.heading;v.goal=v.end;v.rest=v.offset*.21
     v.gait=v.elapsed=0;v.cycle=v.seed
   }
 }
 function peace(){
   for(const v of all)pacify(v,true)
   alerts.length=0;alarmTime=-50;nextNav=0
 }
 function reset(){
   peace();attacks=alertsIssued=routed=drawn=detailed=0
 }
 reset()

 function alarm(point,p){
   if(!point||point.y>159||p.y>165||p.y< -4||abs(point.x)>222||abs(point.z)>222)return
   // Collapse cascades can report hundreds of sections in one simulation
   // step. One rally covers the same neighbourhood and does not stack volleys.
   if(t-alarmTime<.78||alerts.length>=cap)return
   const near=[]
   for(const v of all){
     if(v.ready||v.knelt>t)continue
     const a=hypot(v.pos.x-point.x,v.pos.z-point.z)
     const b=hypot(v.pos.x-p.x,v.pos.z-p.z)
     if((a<=46||b<=17)&&b<=104)near.push({v,score:a+b*.56-(v.role===2?4:0)})
   }
   if(!near.length)return
   near.sort((a,b)=>a.score-b.score)
   if(alerts.length===0){say('城中示警　居民护城！',2);play('charge',near[0].v.pos)}
   const n=min(near.length,cap-alerts.length,api.mobile?6:8)
   for(let i=0;i<n;i++){
     const v=near[i].v
     v.ready=true;v.wind=-1;v.live=0;v.cool=t+.46+random()*.66+i*.276
     v.memory.push(v.pos.clone());alerts.push(v)
   }
   alarmTime=t;alertsIssued++
 }
 function hit(point,radius,power){
   let n=0
   for(let i=alerts.length-1;i>=0;i--){
     const v=alerts[i]
     tmp.copy(v.pos);tmp.y+=.98*v.height
     if(point.distanceToSquared(tmp)>(radius+.48)**2)continue
     v.hp-=power;v.stagger=1;v.wind=-1;v.cast=0;v.cool=max(v.cool,t+.58)
     v.push.subVectors(v.pos,point);v.push.y=0
     if(v.push.lengthSq()<.002)v.push.set(-sin(v.yaw),0,-cos(v.yaw))
     v.push.normalize().multiplyScalar(min(6.8,1+power*.038))
     if(v.hp<=0){
       alerts.splice(i,1);v.ready=false;v.knelt=t+11+random()*4;v.cower=.23;routed++
     }
     n++
   }
   return n
 }
 function pick(from,dir,dist,assist=false){
   if(!alerts.length)return null
   ray.set(from,dir)
   let found=false,point
   for(const v of alerts){
     tmp.copy(v.pos);tmp.y+=v.height*1.04
     const depth=unit.subVectors(tmp,from).dot(dir)
     if(depth<0||depth>dist+.31)continue
     const gap=assist?min(api.mobile?2.15:1.31,depth*.032):0
     const lateral=ray.distanceSqToPoint(tmp)
     if(lateral>(.51+gap)**2)continue
     dist=max(.02,depth-.27);found=true;point=tmp.clone()
   }
   return found?{point,dist,villager:true,hit:null,normal:dir.clone().negate()}:null
 }

 const heading=new V(),candidate=new V()
 function chooseWalk(v){
   const stop=v.memory.length
   if(stop){
     while(v.memory.length&&v.pos.distanceToSquared(v.memory[v.memory.length-1])<.15)v.memory.pop()
     if(v.memory.length){
       heading.subVectors(v.memory[v.memory.length-1],v.pos).normalize()
       return v.walk*1.24
     }
   }
   if(t<v.rest||!v.patrol)return 0
   if(v.pos.distanceToSquared(v.goal)<.09){
     v.goal=v.goal===v.home?v.end:v.home
     v.rest=t+1.35+random()*3.8
     return 0
   }
   heading.subVectors(v.goal,v.pos).normalize()
   return v.walk
 }
 function onGuard(v,dt,p){
   const d=hypot(v.pos.x-p.x,v.pos.z-p.z)
   v.live+=dt
   const high=p.y>160.5||p.y< -5
   v.away=high||d>90?v.away+dt:0
   if(v.away>2.2||(v.live>38&&d>42)||v.live>68){
     v.ready=false;v.hp=limitHP[v.role]
     v.wind=-1;v.cool=t
     const slot=alerts.indexOf(v)
     if(slot!==-1)alerts.splice(slot,1)
     return 0
   }
   const range=v.role===2?1.67:2.27
   const swing=d<range+.84&&abs(p.y-v.pos.y)<1.81
   if(v.wind>=0){
     v.wind+=dt
     v.cast=sat(v.wind/.42)
     if(v.wind>=.49){
       v.wind=-1;v.cool=t+(swing?2.11:4.15)+random()*1.33
       const damage=swing?(v.role===2?12:9):(v.role===2?8:6)
       const hand=v.pos.clone()
       hand.x+=.42*sin(v.yaw)-.29*cos(v.yaw)
       hand.z+=.42*cos(v.yaw)+.29*sin(v.yaw)
       hand.y+=1.27*v.height
       if(!high&&d<72&&!world.test(hand.x,hand.z,hand.y,.16,.08,.01)){
         attack(hand,v.aim.clone(),damage)
         attacks++
       }
     }
     return 0
   }
   if(!high&&t>=v.cool&&d<=68){
     v.wind=0;v.aim.copy(subject)
     return 0
   }
   if(d<range||d<5&&p.y>4||v.stagger>.27)return 0
   let distance=d
   if(d>5.5&&nav.target(v.pos.x,v.pos.z,way)){
     heading.subVectors(way,v.pos)
     distance=heading.length()
   }else{
     heading.subVectors(p,v.pos);heading.y=0
   }
   if(distance>.01)heading.normalize()
   const trail=v.memory
   if(t>=v.nextTrail&&trail.length&&v.pos.distanceToSquared(trail[trail.length-1])>.82){
     if(trail.length<110)trail.push(v.pos.clone())
     v.nextTrail=t+.19
   }
   if(d<6.4&&d>range){
     // Stand around the traveler instead of sharing one spot.
     for(const other of alerts){
       if(other===v)continue
       const r=candidate.subVectors(v.pos,other.pos).length()
       if(r<1.52&&r>.01)heading.addScaledVector(candidate,(1.68-r)/r)
     }
     heading.normalize()
   }
   return min(v.role===2?4.21:3.49,max(1.35,d-range+.46))
 }
 function step(v,dt,p){
   const paused=v.knelt>t
   if(!paused&&v.knelt>0){v.hp=limitHP[v.role];v.knelt=-1}
   v.stagger=max(0,v.stagger-dt*3.65)
   v.cast=max(0,v.cast-dt*3.37)
   v.cower+=((paused?1:0)-v.cower)*(1-Math.exp(-dt*5.4))
   heading.setScalar(0)
   const pace=paused?0:v.ready?onGuard(v,dt,p):chooseWalk(v)
   let yaw=v.heading
   if(v.ready)yaw=atan2(p.x-v.pos.x,p.z-v.pos.z)
   else if(pace>.1)yaw=atan2(heading.x,heading.z)
   else if(v.patrol)yaw=v.yaw
   if(!paused)v.yaw+=atan2(sin(yaw-v.yaw),cos(yaw-v.yaw))*(1-Math.exp(-dt*(v.ready?10:4.3)))
   v.velocity.lerp(heading.multiplyScalar(pace),1-Math.exp(-dt*10))
   const dx=(v.velocity.x+v.push.x)*dt,dz=(v.velocity.z+v.push.z)*dt
   const x=v.pos.x,z=v.pos.z
   v.push.multiplyScalar(Math.exp(-dt*7))
   if(abs(dx)+abs(dz)>.0001){
     if(nav.access(x+dx,z+dz)){v.pos.x=x+dx;v.pos.z=z+dz}
     else if(nav.access(x+dx,z))v.pos.x=x+dx
     else if(nav.access(x,z+dz))v.pos.z=z+dz
   }
   const travelled=hypot(v.pos.x-x,v.pos.z-z)
   if(!v.ready&&!paused&&travelled<dt*.05&&pace>.12){
     v.block=(v.block||0)+dt
     if(v.block>.61){
       if(v.memory.length)v.memory.pop()
       else v.goal=v.goal===v.home?v.end:v.home
       v.block=0
     }
   }else v.block=0
   v.gait+=(sat(travelled/(dt*2.17+.00001))-v.gait)*(1-Math.exp(-dt*11))
   v.cycle+=travelled*(v.ready?3.18:5.67)
 }

 function update(time,dt,p){
   t=time
   subject.copy(p);subject.y+=1.18
   if(p.y>171){
     if(alerts.length)peace()
     city.visible=false;return
   }
   if(alerts.length&&time>=nextNav){
     nav.seek(p.x,p.z);nextNav=t+.35
   }
   figures.begin()
   clip.setFromProjectionMatrix(proj.multiplyMatrices(api.camera.projectionMatrix,api.camera.matrixWorldInverse))
   const near=api.mobile?15:24,far=api.mobile?97:154
   drawn=detailed=0
   for(const v of all){
     v.elapsed+=dt
     const d=api.camera.position.distanceToSquared(v.pos)
     const inc=v.ready||d<900?0:d<4900?.066:.19
     if(v.elapsed>=inc){
       const n=Math.ceil(v.elapsed/.083)
       for(let k=0;k<n;k++)step(v,v.elapsed/n,p)
       v.elapsed=0
     }
     if(d>(v.ready?181**2:far*far)||d<.14)continue
     bound.center.copy(v.pos);bound.center.y+=1
     if(!clip.intersectsSphere(bound))continue
     const detail=d<near*near
     if(detail)detailed++
     figures.append(v,time,detail)
     drawn++
   }
   figures.commit();city.visible=drawn>0
 }
 return {update,alarm,hit,pick,reset,peace,
   get status(){return {count:all.length,active:alerts.length,attacks,alarms:alertsIssued,routed,drawn,detailed}}}
}
