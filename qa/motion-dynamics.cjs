// Isolated deterministic tests, no browser, pointer lock or controller needed.
const assert=require('node:assert/strict')
const T=require('three')
const {buildSync}=require('esbuild')
const js=buildSync({entryPoints:['src/travelerMotion.js'],format:'cjs',platform:'node',
  external:['three'],write:false,bundle:true}).outputFiles[0].text
const mod={exports:{}}
Function('module','exports','require',js)(mod,mod.exports,require)
const {ribbon,momentum,swordForms}=mod.exports
const rad=Math.PI/180

function trail(hz){
  const r=ribbon(21),m=momentum()
  let previous=0,largest=0,flat=0
  for(let i=0;i<5*hz;i++){
    const t=i/hz,dt=1/hz
    const speed=t<.2||t>2.66?0:55
    const yaw=t<1?0:t<1.15?6.28*(t-1)/.15:6.28
    const tilt=t<1.8?-.36:t<2.2?.45:0
    m.update(dt,1,0,0,speed,0,{forward:speed,speed})
    m.orient(dt,yaw,t>1.15?1:0,0,tilt,.934+.024*Math.sin(t*3))
    r.update(dt,t*4.57,m,0,7,0,.8,.5,0,0,yaw,0)
    for(let j=5;j<r.a.length;j+=5){
      const size=Math.hypot(...[2,3,4].map(k=>r.a[j+k]-r.a[j-5+k]))
      assert(Math.abs(size-1/21)<1e-6,'stretched ribbon')
    }
    if(t>.5)largest=Math.max(largest,Math.abs(r.a.at(-3)-previous))
    previous=r.a.at(-3)
    if(t>4.5)flat=Math.max(flat,Math.abs(m.twist))
  }
  assert(flat<1e-4,'turn did not settle')
  console.log(hz,'Hz. Max sideways change/frame',largest.toFixed(4),'m')
  return [...r.a.slice(-3)]
}
function joint(parent,x=0,y=0){
  const b=new T.Group()
  b.position.set(x,y,0);if(parent)parent.add(b)
  return b
}
function stride(run){
  const pelvis=joint(), torso=joint(pelvis),head=joint(torso,0,.6)
  const limbs=[1,-1].map(s=>{
    const thigh=joint(pelvis,s*.085),shin=joint(thigh,0,-.41),foot=joint(shin,0,-.411)
    const arm=joint(torso,s*.177,.45),elbow=joint(arm,0,-.27),hand=joint(elbow,0,-.252)
    return {s,thigh,shin,foot,arm,elbow,hand}
  })
  const rig=swordForms({pelvis,torso,head,limbs,fingers:[],blade:joint()})
  const v=new T.Vector3()
  let previous=[],maxDelta=0,lowest=1,touching=0
  for(let i=0;i<=360;i++){
    for(const b of [pelvis,torso,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])])b.rotation.set(0,0,0)
    rig.locomotion(i/360,1,run,0,0,0,0)
    pelvis.updateMatrixWorld(true)
    const angles=[pelvis,torso,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])].map(b=>b.quaternion.clone())
    if(previous.length)maxDelta=Math.max(maxDelta,...angles.map((a,j)=>a.angleTo(previous[j])))
    previous=angles
    let minY=1
    for(const {foot} of limbs)for(const z of [.076,-.187]){
      const y=v.set(0,-.089,z).applyMatrix4(foot.matrixWorld).y
      assert(Number.isFinite(y),'bad foot position')
      minY=Math.min(minY,y)
    }
    if(minY<.012)touching++
    lowest=Math.min(lowest,minY)
  }
  console.log(run?'Run':'Walk','max angle change',Math.round(maxDelta/rad*100)/100,'deg, lowest shoe',lowest.toFixed(5),'m, grounded frames',touching)
  assert(maxDelta<6*rad&&lowest>-.012&&touching>40)
}
for(const run of [0,.5,1])stride(run)
const ref=trail(120)
for(const hz of [60,30,15,10]){
  const end=trail(hz)
  assert(Math.hypot(...ref.map((n,i)=>n-end[i]))<.094)
}
