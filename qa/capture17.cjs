// Movement regression fixture for the traveler. This runs the same compact
// clips, IK and swordForms code as the game, with no canvas or pointer lock.
const assert=require('node:assert/strict')
const T=require('three')
const {buildSync}=require('esbuild')
const js=buildSync({entryPoints:['src/travelerMotion.js'],format:'cjs',platform:'node',
  external:['three'],write:false,bundle:true}).outputFiles[0].text
const mod={exports:{}}
Function('module','exports','require',js)(mod,mod.exports,require)
const {momentum,swordForms}=mod.exports
const rad=Math.PI/180
function rig(hz){
  const joint=(parent,x=0,y=0)=>{
    const j=new T.Group()
    j.position.set(x,y,0)
    if(parent)parent.add(j)
    return j
  }
  const pelvis=joint(),torso=joint(pelvis),head=joint(torso,0,.60)
  const limbs=[-1,1].map(s=>{
    const thigh=joint(pelvis,s*.085),shin=joint(thigh,0,-.41),foot=joint(shin,0,-.411)
    const arm=joint(torso,s*.177,.45),elbow=joint(arm,0,-.289),hand=joint(elbow,0,-.265)
    return {s,thigh,shin,foot,arm,elbow,hand}
  })
  const joints=[pelvis,torso,head,...limbs.flatMap(l=>[l.thigh,l.shin,l.foot,l.arm,l.elbow,l.hand])]
  const forms=swordForms({pelvis,torso,head,limbs,fingers:[],blade:joint()})
  const flow=momentum(),dt=1/hz
  let phase=0,air=0
  return ({rate=0,vy=0,grounded=true,land=0,qi=0,fly=0,yaw=0,side=0,type=0,age=1,guard=0,gap}={})=>{
    for(const j of joints)j.rotation.set(0,0,0)
    pelvis.position.set(0,.904,0)
    for(const {arm} of limbs)arm.position.set(arm.position.x,.45,0)
    const motion={speed:rate,forward:Math.sqrt(Math.max(0,rate*rate-side*side)),side,vertical:vy,qi,guard,gap}
    const walk=Math.min(1,rate/3.4),u=Math.max(0,Math.min(1,(rate-4.5)/5.5)),run=u*u*(3-2*u)
    const F=Math.max(fly,qi*.44)
    air+=((grounded?0:1-F)-air)*(1-Math.exp(-dt*18))
    phase=(phase+rate*dt*(1-.71*air)/((1.65+.73*run)*2))%1
    flow.update(dt,F,walk,0,rate,0,motion)
    forms.locomotion(phase,walk,run,0,land,0,air,type,age,dt,rate,grounded,vy,F,0,flow,yaw,motion)
    forms.update(type,age,flow,0,F,air)
    pelvis.updateMatrixWorld(true)
    const angles=joints.map(j=>j.quaternion.clone())
    const soles=limbs.flatMap(({foot})=>[.076,-.187].map(z=>new T.Vector3(0,-.089,z).applyMatrix4(foot.matrixWorld)))
    for(const q of angles)assert(Math.abs(q.length()-1)<1e-5)
    for(const p of soles)assert(Number.isFinite(p.length()))
    return {angles,soles,hands:limbs.map(({hand})=>hand.getWorldPosition(new T.Vector3())),hips:pelvis.position.clone(),knees:limbs.map(({shin})=>shin.rotation.x)}
  }
}

function stride(rate,hz,side=0){
  const step=rig(hz)
  let prev=null,contacts=0,slide=0,lowest=1,maxTurn=0,maxHip=0,fast=0
  for(let i=0;i<3*hz;i++){
    const p=step({rate,side})
    if(i>hz){
      for(let j=0;j<4;j++){
        const a=prev.soles[j],b=p.soles[j]
        lowest=Math.min(lowest,b.y)
        if(a.y<.002&&b.y<.002){
          const move=Math.hypot(b.x-a.x+side/hz,b.z-a.z-Math.sqrt(rate*rate-side*side)/hz)
          slide+=move;contacts++
          if(move>.005)fast++
        }
      }
      maxHip=Math.max(maxHip,p.hips.distanceTo(prev.hips))
      maxTurn=Math.max(maxTurn,...p.angles.map((q,j)=>q.angleTo(prev.angles[j])/rad))
    }
    prev=p
  }
  const slip=slide*1000/contacts
  console.log(`Speed ${rate} m/s, lateral ${side}, ${hz} Hz, ${contacts} contacts, mean drift ${slip.toFixed(3)} mm/frame`)
  assert(contacts>4&&slip<3.5&&lowest>-.002)
  assert(maxTurn<39&&maxHip<.045&&fast<contacts*.15)
}

for(const rate of [0,1.43,2.4,4.8,10])stride(rate,60)
for(const rate of [4.8,10])stride(rate,60,rate)

function jump(rate,hz,drop=0){
  const step=rig(hz),duration=(7.3+Math.sqrt(7.3**2+40*drop))/20
  let prev,peak,late,lowest=1,change=0
  for(let i=-hz;i<(duration+.5)*hz;i++){
    const t=i/hz,grounded=t<0||t>=duration,vy=grounded?0:7.3-t*20
    const gap=grounded?0:drop+7.3*t-t*t*10
    const p=step({grounded,vy,gap,rate})
    if(Math.abs(t-.366)<.5/hz)peak=p
    if(drop&&t>.8&&gap>6)late=p
    if(i>=0)change=Math.max(change,...p.angles.map((q,j)=>q.angleTo(prev.angles[j])/rad))
    if(t>=duration&&t<duration+.16){
      lowest=Math.min(lowest,p.hips.y)
      assert(Math.min(...p.soles.map(s=>s.y))>-.003)
    }
    prev=p
  }
  console.log(`Leap ${rate} m/s at ${hz} Hz, drop ${drop} m, impact ${lowest.toFixed(3)} m, max joint step ${change.toFixed(1)}°`)
  const [,rearToe,,leadToe]=peak.soles
  // Keep one trailing foot and one lifted knee. Both hands extended in
  // front would collapse the silhouette of the two long sleeves.
  assert(rearToe.y>.06&&leadToe.y>.20&&leadToe.y-rearToe.y>.10&&lowest<.85)
  assert(peak.hands[1].z-peak.hands[0].z>.45)
  if(drop)assert(late&&late.soles[3].y>.12&&late.soles[1].y>.015)
  assert(change<43*60/hz)
}
for(const rate of [0,4.8,10])jump(rate,60)
jump(4.8,30)
jump(4.8,60,20)

function aerial(){
  const step=rig(60)
  let p,peak=0,lowest=1,highest=0
  for(let i=0;i<180;i++){
    const qi=Math.min(1,i/20)
    p=step({qi,grounded:false,rate:8,vy:1.8,gap:5})
    if(i>50){
      peak=Math.max(peak,p.hips.y)
      lowest=Math.min(lowest,p.hips.y)
      assert(p.knees[1]<-.95&&p.knees[0]>-.85)
    }
  }
  assert(peak-lowest>.023)
  for(let i=0;i<240;i++){
    const fly=Math.min(1,i/24)
    const attack=Math.floor(i/40)
    p=step({fly,grounded:false,rate:32,side:16*Math.sin(i/21),yaw:i/40,
      type:attack<1?0:[0,1,6,7,10,11][attack],age:(i%40)/60})
    if(i>30)for(const foot of p.soles)highest=Math.max(highest,Math.abs(foot.y-.004))
  }
  console.log(`Sword stance max vertical drift ${(highest*1000).toFixed(3)} mm`)
  assert(highest<.002)
}
aerial()

function turnsAndStrikes(){
  const step=rig(60)
  let left=0,right=0
  for(let i=0;i<150;i++){
    const p=step({yaw:Math.atan2(Math.sin(i*.041),Math.cos(i*.041))})
    left=Math.max(left,p.soles[0].y)
    right=Math.max(right,p.soles[2].y)
    assert(Math.min(...p.soles.map(s=>s.y))<.003)
  }
  assert(left>.009&&right>.009)
  for(const type of [6,7,8,9,10,11,12]){
    const frames=type>=11?169:55
    let previous,maxRad=0,maxReach=0
    for(let i=0;i<frames;i++){
      const p=step({type,age:i/60,guard:type===10?1:0})
      if(previous)maxRad=Math.max(maxRad,...p.angles.map((q,j)=>q.angleTo(previous.angles[j])))
      maxReach=Math.max(maxReach,p.hands[1].distanceTo(p.hands[0]))
      if(type===6||type===7||type===10||type===11)assert(Math.min(...p.soles.map(s=>s.y))>-.003)
      previous=p
    }
    console.log(`Technique ${type}, widest reach ${maxReach.toFixed(2)} m, max step ${(maxRad/rad).toFixed(1)}°`)
    assert(maxReach>.41&&maxRad<Math.PI/2)
  }
}
turnsAndStrikes()
