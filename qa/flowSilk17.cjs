// CPU-only continuity checks. Run: node qa/flowSilk17.cjs
const assert=require('node:assert/strict')
const T=require('three')
const {buildSync}=require('esbuild')
const mod={exports:{}}
const code=buildSync({stdin:{contents:"export {flowSilk} from './src/flowSilk';export {momentum} from './src/travelerMotion'",resolveDir:process.cwd()},
  format:'cjs',platform:'node',external:['three'],write:false,bundle:true}).outputFiles[0].text
Function('module','exports','require',code)(mod,mod.exports,require)
const {momentum,flowSilk}=mod.exports
const joint=(parent,x,y)=>{
 const b=new T.Bone()
 parent.add(b);b.position.set(x,y,0)
 return b
}
function run(hz,coarse=false){
 const torso=new T.Bone()
 const limbs=[-1,1].map(s=>{
   const arm=joint(torso,.177*s,.45),elbow=joint(arm,0,-.289),hand=joint(elbow,0,-.265)
   return {s,arm,elbow,hand}
 })
 const media=globalThis.matchMedia
 globalThis.matchMedia=()=>({matches:coarse})
 const satin=new T.Texture(),crimson=new T.Texture(),flow=momentum()
 const scarf=flowSilk(torso,limbs,satin,crimson)
 globalThis.matchMedia=media
 const meshes=torso.children.at(-1).children
 const cloth=meshes.filter(m=>m.geometry.attributes.uv)
 assert.equal(cloth.length,2)
 const tails=[]
 let trim
 for(const m of cloth){
   const shader={fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}}
   m.material.onBeforeCompile(shader)
   for(const str of ['vec3 needle','vec3 warp','vec3 silkEye'])assert(shader.fragmentShader.includes(str))
   assert.equal(m.material.map,satin)
   if(!m.material.transparent)assert.equal(shader.uniforms.silkLotus.value,crimson)
   trim??=shader.uniforms.silkBrocade.value
   assert.equal(shader.uniforms.silkBrocade.value,trim)
   const {uv,position:p,normal}=m.geometry.attributes
   let stride=1
   while(uv.getY(stride)===0)stride++
   const rows=p.count/(2*stride)-1,mid=stride>>>1
   for(let n=0;n<2;n++){
     const base=(rows+1)*stride*n+mid
     tails.push({p,normal,base,stride,rows,last:new T.Vector3(),root:new T.Vector3()})
   }
 }
 let maxStretch=0,maxStep=0,idle=0,flying=0,stopped=0,drift=0,under=0,cpu=0
 const a=new T.Vector3(),b=new T.Vector3()
 for(let frame=0;frame<=hz*6;frame++){
   const dt=frame?1/hz:0,t=frame/hz
   const F=t>=1&&t<3?1:0,W=t>=5?1:0,rush=t>=1&&t<2.55?1:0
   const turn=Math.max(0,Math.min(1,(t-1.9)/.24))
   const yaw=turn*Math.PI*2,attack=Math.sin(turn*Math.PI),speed=58*rush
   torso.rotation.set(-.36*rush,yaw,.13*attack)
   for(const {s,arm,elbow} of limbs){
     arm.rotation.x=.18+.63*s*rush+.68*attack
     elbow.rotation.x=-.37+.52*s*attack
   }
   flow.update(dt,F,0,W,speed,0,{forward:speed,speed,boost:true})
   flow.orient(dt,yaw,turn,0,torso.rotation.x,.904+.02*Math.sin(t*3.6))
   const tic=performance.now()
   scarf.update(t,dt,flow,0,F,W,0,attack,yaw,0,0)
   cpu+=performance.now()-tic
   for(const tail of tails){
     const {p,normal,base,stride,rows,root,last}=tail
     a.fromBufferAttribute(p,base)
     if(!frame)root.copy(a)
     assert(root.equals(a),'moving shoulder pin')
     for(let i=1;i<=rows;i++){
       b.fromBufferAttribute(p,base+i*stride)
       const ds=a.distanceTo(b)
       tail.ds??=ds
       maxStretch=Math.max(maxStretch,Math.abs(ds-tail.ds))
       a.copy(b)
     }
     if(frame)maxStep=Math.max(maxStep,last.distanceTo(a))
     last.copy(a)
     if(frame%hz===0){
       assert(p.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
       if(t===3)stopped+=a.z/4
       if(t===4)drift+=a.z/4
       if(t===6)under+=a.y/4
     }
     if(frame===Math.round(hz*.85))idle+=a.z/4
     if(frame===Math.round(hz*1.8))flying+=a.z/4
   }
 }
 assert(maxStretch<1e-6,'stretched centreline')
 assert(flying>idle+.36&&drift<flying-.27,'missing takeoff or braking')
 assert(stopped>drift+.23&&stopped<flying,'braking impulse vanished')
 assert(under>.36,'no underwater buoyancy')
 if(hz===60){
   function drape(air,vy,run){
     let y=0
     for(let i=0;i<hz;i++){
       flow.update(1/hz,0,1-air,0,0,0,{})
       flow.orient(1/hz,0,0)
       scarf.update(i/hz,1/hz,flow,1-air,0,0,0,0,0,air,0,run,vy)
       if(i>=hz/2)for(const {p,base,rows,stride} of tails)y+=p.getY(base+rows*stride)/(2*hz)
     }
     return y
   }
   let worst=0
   const prev=new T.Vector3(),next=new T.Vector3()
   for(let j=0;j<2*hz;j++){
     for(const {arm,elbow,s} of limbs){
       arm.rotation.x=.6*s*Math.sin(j/hz*9)
       elbow.rotation.x=.37
     }
     flow.update(1/hz,0,1,0,4,0,{})
     flow.orient(1/hz,0,0)
     scarf.update(j/hz,1/hz,flow,1,0,0,0,0,0,0,0)
     if(j<hz/2)continue
     for(const {p,base,rows,stride} of tails){
       a.fromBufferAttribute(p,base)
       for(let k=1;k<=rows;k++){
         b.fromBufferAttribute(p,base+k*stride)
         next.subVectors(b,a)
         if(k>1)worst=Math.max(worst,prev.angleTo(next))
         prev.copy(next);a.copy(b)
       }
     }
   }
   assert(worst<22*Math.PI/180,'sharp fold at cuff under walking swing')
   const walk=drape(0,0,0),run=drape(0,0,1)
   const up=drape(1,7,0),down=drape(1,-7,0)
   assert(run>walk+.1,'running and walking have the same lift')
   assert(down>up+.35,'jump ascent and descent are not distinguished')
 }
 const round=x=>Number(x.toFixed(4))
 console.log({hz,coarse,cpuMs:round(cpu/(hz*6+1)),maxStretch,maxStep:round(maxStep),idle:round(idle),
   flying:round(flying),stopped:round(stopped),drift:round(drift),under:round(under)})
 return tails.map(({last})=>last)
}
const ref=run(144)
for(const [hz,coarse] of [[60,false],[30,false],[15,false],[30,true]]){
 const end=run(hz,coarse)
 const deviation=Math.max(...end.map((tip,i)=>tip.distanceTo(ref[i])))
 assert(deviation<.105,'unstable hem under frame skips '+deviation)
}
