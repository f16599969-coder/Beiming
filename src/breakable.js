import * as T from 'three'
import {templeKit} from './breakableSkin'
import {makeShatter} from './breakableFX'

const {PI,sin,cos,abs,min,max}=Math,halfPI=PI*.5
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const gold=0xffbe55,wood=0x943122,lacquer=0xb82319,black=0x311e22,ash=0xaaa698,teal=0x32625c,white=0xffffff

// Each wall bay, spine and ring beam has a persistent hit record. Collision
// boxes live in the existing broad phase and are disabled, never reallocated.
export function makeBreakable(group,api,world){
 const kit=templeKit(api.mobile)
 const {cube,pole,globe,plane,wood:timber,gilt,granite,plain,tile,lamp}=kit
 const targets=[],pieces=[],meta=new Map(),groups=new Map(),bodies=new Set()
 const root=new T.Group();root.name='镇岳台 · 断阙';group.add(root)
 const fx=makeShatter(root,api.mobile)
 const p=vec(),s=vec(),q=new T.Quaternion(),mat=new T.Matrix4(),angle=new T.Euler(),up=vec(0,1,0)
 let seed=84807
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let floor,part,current,X,Z,yaw,C,S
 const frame=(x,z,a=0)=>{X=x;Z=z;yaw=a;C=cos(a);S=sin(a)}
 const pt=(x,y,z)=>vec(X+x*C+z*S,y,Z+z*C-x*S)
 function target(name,x,y,z,w,h,d,hp,kind){
   const center=pt(x,y,z),half=vec((abs(C)*w+abs(S)*d)/2,h/2,(abs(C)*d+abs(S)*w)/2)
   const hit={center,half,hp,maxHp:hp,active:true,name}
   part={hit,floor,kind,boxes:[],shapes:[],burn:0}
   meta.set(hit,part);targets.push(hit);floor.parts.push(part)
   return part
 }
 function block(x,y,z,w,h,d){
   const v=pt(x,y,z)
   const b=world.box(v.x,v.z,w,d,y-h/2,y+h/2,yaw)
   part.boxes.push({b,lo:b.min,hi:b.max})
 }
 function chunk(x,y,z,w,h,d,kind){
   const center=pt(x,y,z)
   current={center,half:vec((abs(C)*w+abs(S)*d)/2,h/2,(abs(C)*d+abs(S)*w)/2),
    kind,refs:[],pos:center.clone(),vel:vec(),spin:vec(),rot:new T.Quaternion(),part}
   part.shapes.push(current);pieces.push(current)
 }
 function store(g,m,c){
   const key=g.id+':'+m.id
   let pool=groups.get(key)
   if(!pool){pool={g,m,refs:[]};groups.set(key,pool)}
   const ref={pool,i:pool.refs.length,base:mat.clone(),c}
   pool.refs.push(ref);current.refs.push(ref)
 }
 function obj(g,m,c,x,y,z,w,h,d,a=0,rx=0,rz=0){
   p.set(X+x*C+z*S,y,Z+z*C-x*S)
   q.setFromEuler(angle.set(rx,yaw+a,rz,'YXZ'))
   mat.compose(p,q,s.set(w,h,d));store(g,m,c)
 }
 const box=(m,c,x,y,z,w,h,d)=>obj(cube,m,c,x,y,z,w,h,d)
 const post=(m,c,x,y,z,w,h)=>obj(m===gilt&&h<.1?kit.band:pole,m,c,x,y,z,w,h,w)
 function beam(m,c,x,y,z,u,v,t,r){
   const a=pt(x,y,z),b=pt(u,v,t)
   p.lerpVectors(a,b,.5);s.set(r,a.distanceTo(b)+.03,r)
   q.setFromUnitVectors(up,b.sub(a).normalize())
   mat.compose(p,q,s);store(cube,m,c)
 }
 function bay(bay,w,h,y,z,front,main,open){
   const x=bay*w,gate=bay===0&&front&&!open,sy=y+h/2
   const clear=open&&!gate
   const key=Math.abs(floor.x*17+floor.z*9+floor.level*31+bay*11+Math.round(yaw/halfPI)*7)
   const worn=!gate&&(key%5===2||key%7===1||key%13===3)
   const node=target(gate?'山门':'承重廊柱',clear?x-w*.5+.045:x,sy,clear?z+.118:z,clear?.46:w,h,clear?.46:.65,open?80:gate?78:main?110:89,'wall')
   floor.walls.push(node)
   if(!open||gate){
     block(x,sy,z,w,h,.41)
     chunk(x,sy,z,w,h,.4,'wall')
     const tint=[0xe2bd99,0x836556,0x473c36,0xffcf97,0x675641,0xb17251][key%6]
     box(gate?kit.panel:worn?kit.ruin:kit.lattice,gate?white:tint,x,sy,z,w-.02,h-.09,.37)
     if(worn){
       const a=w*.436,dy=h*.164,k=key%2?1:-1
       beam(timber,wood,x-a,sy+k*dy,z+.265,x+a,sy-k*dy,z+.265,.218)
       if(key%4!==1)beam(timber,black,x-a,sy-.76-k*dy,z+.282,x+.55*a,sy-.75+k*dy,z+.282,.14)
     }
     if(!gate){
       box(timber,black,x,y+h*.258,z+.25,w-.035,.131,.463)
       box(timber,wood,x,y+h*.235,z+.29,w-.095,.074,.364)
     }
     for(let k of [.11,.71,.855]){
       const ly=y+h*k
       box(timber,black,x,ly,z,w,.093,.49)
       box(gilt,gold,x,ly+.055,z,w,.026,.52)
     }
     if(gate){
       box(timber,black,x,y+h*.862,z+.21,w*.94,.91,.296)
       const sign=main?0:floor.x<0?(floor.z<0?1:3):(floor.z<0?2:4)
       obj(plane,kit.signs[sign],white,x,y+h*.862,z+.369,w*.91,.84,1)
     }
   }
   for(const j of [-1,1]){
     if(j>0&&bay<1)continue
     const u=x+j*(w/2-.045),r=main?.487:.38
     block(u,sy,z+.118,r,h,r)
     chunk(u,sy,z+.113,r,h,r,'column')
     post(timber,lacquer,u,sy,z+.119,r,h)
     post(granite,ash,u,y+.214,z+.119,r*1.52,.427)
     post(plain,black,u,y+.438,z+.119,r*1.36,.137)
     for(let k of [.101,.767,.878])post(gilt,gold,u,y+h*k,z+.119,r*1.11,.075)
     for(let i=0;i<3;i++){
       const v=y+h-.642+.177*i
       box(timber,i===1?teal:wood,u,v,z+.254,.71+i*.39,.167,.58+i*.21)
       box(gilt,gold,u,v+.073,z+.24,.735+i*.399,.043,.592+i*.213)
     }
     if(abs(u)>w&&floor.level%2===0&&key%6!==3){
       beam(timber,wood,u,y+h-1.346,z+.314,u,y+h-.23,z+1.183,.159)
       const a=u-Math.sign(u)*.69,b=y+h-.672,c=z+.798
       box(timber,black,a,b+.218,c,.054,.62,.054)
       obj(globe,lamp,white,a,b-.437,c,.554,.813,.554)
       for(let d of [-1,1])post(gilt,gold,a,b-.44+d*.372,c,.281,.105)
       post(plain,lacquer,a,b-.989,c,.117,.35)
     }
   }
   chunk(x,y+h-.282,z,w,.45,.73,'beam')
   box(timber,wood,x,y+h-.31,z,w+.015,.543,.811)
   box(timber,teal,x,y+h-.335,z,w+.021,.275,.858)
   for(let k of [.176,.476])box(gilt,gold,x,y+h-k,z,w+.03,.045,.892)
   if(!floor.level&&!open){
     chunk(x,y+.122,z,w,.247,1.73,'stone')
     box(granite,ash,x,y+.094,z,w,.188,1.72)
     box(granite,0xccc1a7,x,y+.253,z,w,.127,1.11)
     block(x,y+.156,z,w,.31,1.71)
   }
   if(floor.level>0){
     const outer=z+.813
     chunk(x,y+.73,outer,w,.96,.13,'beam')
     for(const v of [.6,1.17])box(timber,lacquer,x,y+v,outer,w,.093,.13)
     box(gilt,gold,x,y+1.24,outer,w,.049,.142)
     for(let k=0;k<5;k++){
       const xx=x+w*(k/5-.5)
       box(timber,k?wood:lacquer,xx,y+.793,outer,k?.075:.139,k?.81:1.22,.118)
     }
   }
   if(main&&front&&abs(bay)===1&&floor.level%2===0){
     chunk(x,y+h*.49,z+.586,w*.33,h*.73,.09,'wood')
     box(timber,black,x,y+h*.813,z+.533,1.82,.107,.236)
     obj(plane,kit.silk,white,x,y+h*.46,z+.66,w*.32,h*.701,1,0,-.075)
   }
 }
 function canopy(x,z,w,y,top,main){
   const size=w+(main?4.4:3.46),height=top?size*.306:1.62
   const color=main?0x88ada5:x<0?0x9bb5c5:0xe1b289
   frame(x,z)
   floor.cap=target('飞檐横梁',0,y+height*.35,0,size,height*.74+.47,size,main?153:117,'roof')
   block(0,y-.09,0,size,.331,size)
   if(top){
     for(let i=0;i<7;i++){
       const t=i/7,r=size*(1-.992*t)
       const lo=height*(.47*t+.53*t*t)
       const v=(i+1)/7,hi=height*(.47*v+.53*v*v)
       block(0,y+(lo+hi)/2,0,r,hi-lo+.018,r)
     }
   }
   const m=w/2
   for(let i=0;i<4;i++){
     frame(x,z,i*halfPI)
     const center=size*(top?.299:.381)
     chunk(0,y+height*.34,center,size*.76,height*.54,size*(top?.48:.24),'roof')
     const pat=Math.abs(floor.x*19+floor.z*3+floor.level*11+i*19)
     const chipped=(pat%7===2||pat%5===1)&&!main
     obj(top?(chipped?kit.broken:kit.spire):(chipped?kit.chipped:kit.roof),tile,color,0,y,0,size,height,size)
     box(timber,wood,0,y-.16,m+.538,w+1.43,.33,.745)
     box(gilt,gold,0,y-.253,m+.896,w+1.5,.089,.135)
     for(let j of [-1,1]){
       let u=j*size/2,v=y+.252*height,t=size*.5
       if(j>0)obj(kit.ridge,gilt,0xf5b659,u,v,t,.692,.91,.723)
       if(j>0&&(top||main)){
         box(plain,black,u-.16,v-.45,t-.15,.048,1.22,.048)
         post(gilt,gold,u-.16,v-1.031,t-.15,.324,.274)
         box(timber,lacquer,u-.16,v-1.534,t-.15,.102,.842,.091)
       }
       for(let k=1;k<=5;k++){
         const f=k*.2,r=size*(.5-(top?.496:.228)*f)
         const h=y+height*(.47*f+.53*f*f+.252*(1-f)**2)+.085
         if(j>0)beam(gilt,0xd4a25a,u,v,t,r,h,r,.184)
         const px=j*size*.5*(1-f)
         const zr=y+.252*height*(1-f)**4
         if(!chipped||k<4)beam(gilt,gold,j*size*.5*(1-f+.2),y+.252*height*(1.2-f)**4,size/2,px,zr,size/2,.084)
         u=j*r;v=h;t=r
       }
     }
     if(pat%4!==0&&(top||main&&floor.level%2===0||pat%6===3)){
       const xx=size*.5-.496,zz=size*.5+.023,yy=y+height*.195
       const len=min(yy-.52,2.51+(pat%5)*.621+(main?1.64:0))
       const wid=.49+.115*(pat%4)
       chunk(xx,yy-len*.5,zz,wid,len,.17,'silk')
       box(gilt,gold,xx,yy,zz,wid+.61,.064,.101)
       obj(kit.ribbons,kit.banner,white,xx,yy,zz,wid,len,.914,-.66)
       if(pat%2===1)obj(kit.ribbons,kit.banner,0xfa8c42,xx-.446,yy-.08,zz,.247,len*1.34,1.35,-.46)
     }
   }
   frame(x,z)
   for(let i of [-1,1]){
     chunk(i*w*.247,y-.13,0,w*.5,.317,w,'wood')
     box(timber,black,i*w*.249,y-.13,0,w*.5,.302,w)
   }
   if(top){
     const h=y+height
     chunk(0,h+1.24,0,.5,3.14,.5,'column')
     post(gilt,gold,0,h+1.315,0,.234,3.366)
     for(let j=0;j<6;j++)post(gilt,gold,0,h+.176+j*.317,0,1.52-j*.198,.14)
     obj(globe,kit.jade,white,0,h+2.178,0,.74,.947,.74)
   }
 }
 function hall(x,z,size,levels,rotation=0,main=false,open=false){
   const stack=[]
   let y=0,w=size
   for(let level=0;level<levels;level++){
     const h=(level?4.61:5.53)*(main?1.158:open?.801:1)
     floor={stack,level,y,top:y+h,w,x,z,walls:[],parts:[]}
     stack.push(floor)
     for(let i=0;i<4;i++){
       frame(x,z,rotation+i*halfPI)
       for(let k=-1;k<=1;k++)bay(k,w/3,h,y,w*.5,i===0&&level===0,main,open)
     }
     frame(x,z)
     floor.core=target('镇殿龙柱',0,y+h/2,0,1.68,h,1.68,main?147:118,'spine')
     chunk(0,y+h/2,0,1.472,h,1.472,'column')
     block(0,y+h/2,0,1.572,h,1.572)
     post(timber,wood,0,y+h/2,0,1.42,h)
     for(let f of [.07,.21,.78,.93])post(gilt,gold,0,y+h*f,0,1.62,.183)
     canopy(x,z,w,y+h,level===levels-1,main)
     y+=h;w*=.918
   }
 }
 hall(0,-42,15.84,6,0,true)
 hall(-26,-18,11.35,3,halfPI)
 hall(26,-18,11.26,2,-halfPI)
 hall(-27,11,10.83,1,halfPI)
 hall(27,11,10.74,2,-halfPI)
 for(let side of [-1,1]){
   hall(side*20,-40,10.2,1,0,false,true)
   hall(side*38,-4,8.9,1,-side*halfPI,false,true)
   hall(side*24,29,8.72,1,PI,false,true)
 }
 for(const pool of groups.values()){
   if(pool.m.userData.scorch){
     pool.g=pool.g.clone()
     pool.stress=new T.InstancedBufferAttribute(new Float32Array(pool.refs.length),1)
     pool.g.setAttribute('ruinStress',pool.stress)
   }
   const mesh=pool.mesh=new T.InstancedMesh(pool.g,pool.m,pool.refs.length)
   for(const {i,base,c} of pool.refs){mesh.setMatrixAt(i,base);mesh.setColorAt(i,new T.Color(c))}
   mesh.castShadow=pool.m!==lamp&&pool.m!==kit.jade;mesh.receiveShadow=true
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false;root.add(mesh)
 }
 const transform=new T.Matrix4(),turn=new T.Quaternion(),normal=vec()
 const ashColor=new T.Color()
 function draw(body,scale=1){
   transform.compose(body.pos,body.rot,s.setScalar(scale))
   transform.setPosition(p.copy(body.center).applyQuaternion(body.rot).multiplyScalar(-scale).add(body.pos))
   for(const ref of body.refs){
     ref.pool.mesh.setMatrixAt(ref.i,mat.multiplyMatrices(transform,ref.base))
     ref.pool.dirty=true
   }
 }
 function flush(){
   for(const pool of groups.values()){
     if(pool.dirty)pool.mesh.instanceMatrix.needsUpdate=true
     if(pool.color){
       pool.mesh.instanceColor.needsUpdate=true
       if(pool.stress)pool.stress.needsUpdate=true
     }
     pool.color=pool.dirty=false
   }
 }
 function fell(node,dir,delay,hard){
   if(!node.hit.active)return 0
   node.hit.active=false;node.hit.hp=0
   for(const {b} of node.boxes)b.min=b.max=-1000
   for(const body of node.shapes){
     body.time=-delay-(hard?0:rand()*.117)
     body.hits=0;body.impact=-1;body.support=null;body.startScale=1;body.scale=1;body.fracture=!hard&&(body.kind==='column'||body.kind==='roof')
     const push=hard?4+rand()*5:1.7+rand()*1.47
     body.vel.copy(dir).multiplyScalar(push)
     body.vel.x+=(rand()-.5)*4;body.vel.z+=(rand()-.5)*4
     body.vel.y=hard?1.7+rand()*3.1:-rand()*.66
     body.spin.set(body.vel.z,rand()-.5,-body.vel.x).normalize()
     body.speed=(body.kind==='roof'?.32:1.21)+rand()*2.28
     body.stop=.36+rand()*.245
     bodies.add(body)
   }
   return 1
 }
 function char(body,intensity){
   for(const ref of body.refs){
     ref.pool.mesh.setColorAt(ref.i,ashColor.set(ref.c).multiplyScalar(1-.75*intensity))
     if(ref.pool.stress)ref.pool.stress.setX(ref.i,intensity)
     ref.pool.color=true
   }
 }
 function strike(hit,damage,direction,point){
   const node=meta.get(hit)
   if(!node||!hit.active||!(damage>0))return 0
   const dir=direction?vec().copy(direction).normalize():vec(0,0,-1)
   hit.hp=max(0,hit.hp-damage)
   const origin=point||hit.center
   fx.burst(origin,dir,hit.hp>0?.51:1.29,node.kind==='roof')
   if(hit.hp>0){
     for(const body of node.shapes)char(body,1-hit.hp/hit.maxHp)
     flush()
     return 0
   }
   let count=fell(node,dir,0,true)
   const f=node.floor
   if(node===f.core||node===f.cap||f.walls.filter(w=>!w.hit.active).length>=3){
     for(let j=f.level;j<f.stack.length;j++){
       for(const other of f.stack[j].parts)count+=fell(other,dir,.072+(j-f.level)*.127,false)
     }
   }
   // Pieces settled on that storey lose their support if it breaks later.
   if(count>1)for(const body of pieces){
     if(body.support&&!body.support.active){
       body.support=null;body.time=0;body.impact=-1;body.hits=0
       body.startScale=body.scale;body.stop=body.scale*.78
       body.vel.set(0,-1.11,0);body.speed=.33+rand();bodies.add(body)
     }
   }
   return count
 }
 function extent(body){
   const h=body.half,u=body.rot
   return abs(2*(u.x*u.y+u.z*u.w))*h.x+abs(1-2*(u.x*u.x+u.z*u.z))*h.y+abs(2*(u.y*u.z-u.x*u.w))*h.z
 }
 function fall(body,dt){
   body.time+=dt
   if(body.time<=0)return
   const pos=body.pos,vel=body.vel,rot=body.rot
   const {floor:f}=body.part
   if(body.fracture){
     body.fracture=false
     if(body.kind==='roof'||rand()<.17)fx.burst(body.center,body.spin,body.kind==='roof'?.46:.26,body.kind==='roof')
   }
   if(body.impact<0){
     vel.y-=22.6*dt
     pos.addScaledVector(vel,dt)
     rot.premultiply(turn.setFromAxisAngle(body.spin,body.speed*dt))
   }
   let ground=0,support=null
   for(let i=f.level-1;i>=0;i--){
     const floor=f.stack[i]
     if(floor.cap.hit.active&&abs(pos.x-f.x)<floor.w*.55&&abs(pos.z-f.z)<floor.w*.55){
       ground=floor.top;support=floor.cap.hit;break
     }
   }
   const bottom=pos.y-extent(body)*body.startScale
   if(body.impact<0&&bottom<ground&&vel.y<0){
     if(body.hits===0)char(body,.68+rand()*.29)
     if(body.hits===0&&(body.kind==='roof'||body.kind==='column'||rand()<.16)){
       fx.ground(normal.set(pos.x,ground+.156,pos.z),body.kind==='column'&&rand()<.53,min(1.58,.62-vel.y*.045))
       if(body.kind==='roof'&&rand()<.23)fx.plume(pos,ground,3.25,body.spin)
     }
     pos.y+=ground-bottom
     vel.x*=.497;vel.z*=.497
     vel.y*=-.223;body.speed*=-.38
     if(++body.hits>1||vel.y<2.24){
       const h=body.half,r=min(h.x,h.y,h.z)
       normal.set(+(r===h.x),+(r===h.y&&h.x!==r),+(r===h.z&&h.x!==r&&h.y!==r)).applyQuaternion(rot)
       if(normal.y<0)normal.negate()
       body.rest=turn.setFromUnitVectors(normal,up).multiply(rot).clone()
       body.impact=0
     }
   }
   let scale=body.startScale
   if(body.impact>=0){
     body.impact=min(1,body.impact+dt*2.43)
     rot.slerp(body.rest,min(1,dt*16))
     const t=body.impact
     scale=body.startScale-(body.startScale-body.stop)*t*t*(3-2*t)
     pos.y=ground+extent(body)*scale+.03
     if(t===1){bodies.delete(body);body.support=support}
   }
   body.scale=scale;draw(body,scale)
 }
 function update(t,dt){
   kit.tick.value=t
   if(!(dt>0))return
   const n=Math.max(1,Math.ceil(dt/.025))
   for(let i=0;i<n;i++)for(const body of bodies)fall(body,dt/n)
   fx.update(t,dt)
   flush()
 }
 function reset(){
   bodies.clear();fx.reset()
   for(const hit of targets){
     hit.active=true;hit.hp=hit.maxHp
     for(const {b,lo,hi} of meta.get(hit).boxes){b.min=lo;b.max=hi}
   }
   for(const body of pieces){body.pos.copy(body.center);body.rot.identity();body.support=null}
   for(const pool of groups.values()){
     for(const {i,base,c} of pool.refs){
       pool.mesh.setMatrixAt(i,base);pool.mesh.setColorAt(i,ashColor.set(c))
     }
     if(pool.stress)pool.stress.array.fill(0)
     pool.color=pool.dirty=true
   }
   flush()
 }
 return {targets,strike,update,reset}
}
