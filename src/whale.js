import * as T from 'three'
import {makeKun,crossSection} from './kun'
import {lerp,clamp} from './ocean'
const TAU=Math.PI*2
const step=n=>(n=clamp(n),n*n*(3-2*n))
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// The platform is sampled from the same skinned rings that form the animal's back.
// A standing rider retains barycentric coordinates as the bones move.
function movingSurface(kun){
 const {root,mesh,hullRows:n,hullCols:m}=kun,ids=[],pts=[],columns=23,tri=[],grid=new Map()
 let rows=0
 for(let i=0;i<=n;i+=Math.max(1,Math.round(n/53))){
  let x=mesh.geometry.attributes.position.getX(i*m)
  if(x>49.76||x< -31)continue
  for(let c=0;c<columns;c++){
   let angle=.115+(Math.PI-.23)*c/(columns-1)
   ids.push(i*m+Math.round(m*angle/TAU));pts.push(vec())
   if(c&&rows){let j=pts.length-1;tri.push([j-columns-1,j-1,j],[j-columns-1,j-columns,j])}
  }
  rows++
 }
 const key=(x,z)=>Math.floor(x/8)*512+Math.floor(z/8)
 let valid=false
 function sync(){
  valid=true
  for(let i=0;i<pts.length;i++)mesh.getVertexPosition(ids[i],pts[i]).applyMatrix4(mesh.matrixWorld)
  for(const list of grid.values())list.length=0
  for(let i=0;i<tri.length;i++){
   const f=tri[i],a=pts[f[0]],b=pts[f[1]],c=pts[f[2]]
   let x2=Math.floor(Math.max(a.x,b.x,c.x)/8),z2=Math.floor(Math.max(a.z,b.z,c.z)/8)
   for(let x=Math.floor(Math.min(a.x,b.x,c.x)/8);x<=x2;x++)for(let z=Math.floor(Math.min(a.z,b.z,c.z)/8);z<=z2;z++){
    const k=x*512+z
    let list=grid.get(k)
    if(!list){list=[];grid.set(k,list)}
    list.push(i)
   }
  }
 }
 function at(x,z){
  if(Math.abs(x-root.position.x)>91||Math.abs(z-root.position.z)>91)return null
  if(!valid)sync()
  const list=grid.get(key(x,z))
  if(!list)return null
  let best=null
  for(let i=0;i<list.length;i++){
    const f=tri[list[i]],a=pts[f[0]],b=pts[f[1]],c=pts[f[2]]
    const abx=b.x-a.x,abz=b.z-a.z,acx=c.x-a.x,acz=c.z-a.z,det=abx*acz-abz*acx
    if(Math.abs(det)<.00001)continue
    const u=((x-a.x)*acz-(z-a.z)*acx)/det,v=(abx*(z-a.z)-abz*(x-a.x))/det
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const y=a.y+u*(b.y-a.y)+v*(c.y-a.y)+.036
    if(!best||y>best.y)best={f,u,v,y}
  }
  return best
 }
 function carry(p,hit){
  if(!valid)sync()
  const {f,u,v}=hit,a=pts[f[0]],b=pts[f[1]],c=pts[f[2]]
  p.copy(a).multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v);p.y+=.036
 }
 return {at,carry,invalidate(){valid=false}}
}

export function whaleJourney(scene,kun,api){
 const {root}=kun,platform=movingSurface(kun),child=makeKun(true)
 scene.add(child.root);child.root.visible=false;child.root.scale.setScalar(.115)
 child.mesh.material.emissive.set(0x0b4549)
 const route=new T.CatmullRomCurve3([[-32,51,-1],[6,53,18],[71,56,38],[121,60,8],[112,58,-70],[32,56,-116],[-82,64,-99],[-140,63,-26],[-96,56,-14]].map(a=>vec(...a)),true,'catmullrom',.48)
 const pathLength=route.getLength(),tangent=vec(),local=vec(),other=vec(),inverse=new T.Matrix4()
 let trip=0,begin=-1,heading=-.28,holdHeading=0,previousCall=0,rider=null,spark=-1,baseAngle=0,signal=0
 const stars=new T.BufferGeometry(),pos=new Float32Array(480*3),random=new Float32Array(480*3)
 for(let j=0;j<random.length;j++)random[j]=api.rng()
 const attr=new T.BufferAttribute(pos,3);stars.setAttribute('position',attr)
 const motes=new T.Points(stars,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'varying float light;void main(){vec4 p=modelViewMatrix*vec4(position,1.);light=.44+.43*sin(position.z*.76);gl_PointSize=clamp(84./-p.z,1.,14.);gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying float light;void main(){float a=max(0.,1.-length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(mix(vec3(.13,1.7,2.),vec3(3.,1.6,.25),light),a*a);}' }))
 motes.frustumCulled=false;motes.visible=false;scene.add(motes)
 function egg(t,p,play,say,yaw){
  if(!rider){spark=-1;motes.visible=child.root.visible=false;return}
  if(spark<0){spark=t;baseAngle=yaw+Math.PI*.5-.71;play('kun',p);say('踏上鲲背　风声渐远',2.3)}
  const age=t-spark
  if(age>2.8&&child.root.visible===false){play('calf',p);say('一尾小鲲，循声而来',3.8)}
  if(age<2.8)return
  child.root.visible=motes.visible=true
  const arc=(age-2.8)*.26,phase=baseAngle+arc,d=1-step((age-2.8)/2.2)
  const radius=17+5*Math.cos(arc*.71)+d*8
  child.root.position.copy(p).addScaledVector(other.set(Math.cos(phase),0,-Math.sin(phase)),radius)
  child.root.position.y+=3.8+1.8*Math.sin(2*arc)-d*3.2
  child.root.rotation.set(.11*Math.cos(arc),phase+Math.PI*.5,.15*Math.cos(arc*2),'YXZ')
  child.root.scale.setScalar(.116*step((age-2.8)/.75));child.update(t*1.49)
  for(let i=0;i<480;i++){
   let f=random[i*3]*step((age-2.8)/2.7),a=phase-f*1.26,r=radius+f*(random[i*3+1]-.5)*5
   attr.setXYZ(i,p.x+r*Math.cos(a),p.y+3.8+Math.sin(2*(a-baseAngle))*1.8-d*3.2+f*(random[i*3+2]-.5)*5,p.z-r*Math.sin(a))
  }
  attr.needsUpdate=true
 }
 function detach(){rider=null;spark=-1;motes.visible=child.root.visible=false}
 function reset(){detach();trip=0;begin=-1;previousCall=0;signal=0;heading=-.28}
 function update(t,dt,p,call,target,title,play,say){
  if(!title&&begin<0&&((p.z<55&&p.z>24&&Math.abs(p.x)<10)||p.y>9||t>23||rider)){
   begin=t;play('kun',root.position)
  }
  if(begin>=0)trip=(trip+dt*step((t-begin)/2.65)*7.7*(1-call)/pathLength)%1
  route.getPointAt(trip,root.position);route.getTangentAt(trip,tangent)
  let aim=Math.atan2(-tangent.z,tangent.x)
  if(call>0&&previousCall===0)holdHeading=heading
  if(call>0)aim=holdHeading+Math.atan2(Math.sin(aim-holdHeading),Math.cos(aim-holdHeading))
  heading=lerp(aim,0,call)
  const scale=lerp(1.65,1.42,call)
  root.position.y+=Math.sin(t*.45)*1.6
  if(call>0)root.position.lerp(other.set(target.x-24*scale,target.y+3.2+Math.sin(t)*.55,target.z-9.63*scale-8.8),call)
  root.scale.setScalar(scale);root.rotation.set(.035*Math.cos(t*.4),heading,.025*Math.sin(t*.48),'YXZ')
  previousCall=call;kun.update(t)
  root.updateMatrixWorld(true);inverse.copy(root.matrixWorld).invert()
  platform.invalidate()
  if(rider)platform.carry(p,rider)
  const side=other.copy(p).applyMatrix4(inverse)
  let k=clamp(1.19-Math.hypot(side.x/43,(side.z-7)/21))*clamp((root.position.y-p.y)/20)
  if(begin>=0&&signal<.39&&k>=.39&&t-begin>25&&p.y<17)play('kun',root.position)
  signal=k
  return k
 }
 function place(p,over=false){
   root.updateMatrixWorld(true)
   p.set(9,10,0).applyMatrix4(root.matrixWorld)
   const sample=platform.at(p.x,p.z)
   if(!sample)return false
   p.y=sample.y+(over?6:0)
   if(!over)rider=sample
   if(begin<0)begin=api.now()
   return true
 }
 function extent(x,y,z){
   local.set(x,y,z).applyMatrix4(inverse)
   if(local.x< -33||local.x>49.8||Math.abs(local.z)>11)return null
   const [a,b,w]=crossSection(local.x)
   const zFrac=(local.z/w)**2
   if(zFrac>1)return null
   const rel=Math.sqrt(1-zFrac)*(a-b)*.5
   const mid=(a+b)*.5
   return {h:local.y-mid,rad:rel,bottom:y+(mid-rel-local.y)*root.scale.y}
 }
 return {
   update,place,reset,detach,egg,extent,at:platform.at,
   set(hit){rider=hit},get on(){return !!rider},get angle(){return heading-Math.PI/2},get unlocked(){return spark>=0&&child.root.visible},get calf(){return child.root},
   near(p){local.copy(p).applyMatrix4(inverse);return local.x>-24&&local.x<47&&Math.abs(local.z)<13.5&&local.y>0&&local.y<17.3},
   inside(x,y,z){const h=extent(x,y,z);return h&&h.h<h.rad-.05&&h.h> -h.rad},
   marker(dest){return dest.set(9,10,0).applyMatrix4(root.matrixWorld)}
 }
}
