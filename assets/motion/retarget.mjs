import * as T from 'three'
import {BVHLoader} from 'three/examples/jsm/loaders/BVHLoader.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const {min,max,atan2,hypot,round} = Math
const path=process.argv[2]
function loadBVH(file){
  const {skeleton:{bones},clip} = new BVHLoader().parse(readFileSync(join(path,file+'.bvh'),'utf8'))
  const names=new Map(bones.map(bone=>[bone.name,bone]))
  const tracks=clip.tracks.map(track=>{
    const [name,key]=track.name.split('.'),bone=names.get(name)
    return frame=>bone[key].fromArray(track.values,frame*track.getValueSize())
  })
  return Array.from(clip.tracks[0].times,(_,frame)=>{
    for (const apply of tracks) apply(frame)
    bones[0].updateMatrixWorld()
    const pose={}
    for(const bone of bones)pose[bone.name==='ENDSITE'?bone.parent.name+'End':bone.name]=new T.Vector3().setFromMatrixPosition(bone.matrixWorld)
    return pose
  })
}
const v=(a,b)=>a.clone().sub(b)
function align(seq){
  const axis=v(seq.at(-1).Hips,seq[0].Hips)
  axis.y=0
  axis.normalize()
  const right=new T.Vector3(-axis.z,0,axis.x)
  const start=seq[0].Hips.clone()
  for(const f of seq)for(const p of Object.values(f)){
    p.sub(start)
    p.set(p.dot(right),p.y,-p.dot(axis))
  }
  return seq
}

const mean=(a,b)=>a.clone().lerp(b,.5)

const euler=new T.Euler(0,0,0,'YXZ')
const matrix=new T.Matrix4()
// Fit the actor's world-space joints to the game's coordinate system. BVH
// local rest axes differ even between the two performers and can't be copied.
function fit(f){
  const hips=mean(f.LeftUpLeg,f.RightUpLeg)
  const shoulders=mean(f.LeftArm,f.RightArm)
  const spine=v(shoulders,hips)
  const across=v(f.RightArm,f.LeftArm)
  const pelvis=v(f.RightUpLeg,f.LeftUpLeg)
  const yaw=atan2(-across.z,across.x)
  const bank=atan2(across.y,hypot(across.x,across.z))
  const pitch=atan2(spine.z,spine.y)
  const rotation=new T.Quaternion().setFromEuler(euler.set(pitch,yaw,bank,'YXZ')).invert()
  const neck=v(f.HeadEnd,f.Head).normalize()
  const result=[hips.x*.009,hips.y*.009,atan2(-pelvis.z,pelvis.x),pitch,yaw,bank,atan2(neck.z,neck.y),atan2(-neck.x,neck.y)]
  for(const side of ['Right','Left']){
    const shoulder=f[side+'Arm'],elbow=f[side+'ForeArm'],hand=f[side+'Hand'],tip=f[side+'HandEnd']
    const upper=v(elbow,shoulder).normalize().applyQuaternion(rotation)
    const lower=v(hand,elbow).normalize().applyQuaternion(rotation)
    const palm=v(tip,hand).normalize().applyQuaternion(rotation)
    const y=upper.clone().negate(),x=y.clone().cross(lower).normalize().negate(),z=x.clone().cross(y)
    matrix.makeBasis(x,y,z)
    const hinge=upper.angleTo(lower)
    const arm=euler.setFromRotationMatrix(matrix,'YXZ')
    const wrist=palm.applyQuaternion(new T.Quaternion().setFromRotationMatrix(matrix).invert())
    const ankle=f[side+'Foot'],toe=f[side+'ToeBaseEnd']
    const foot=v(toe,ankle)
    result.push(arm.x,arm.y,arm.z,hinge,atan2(-wrist.z,-wrist.y)-hinge,atan2(wrist.x,hypot(wrist.y,wrist.z)),
      (shoulder.y-shoulders.y)*.009, (shoulder.z-shoulders.z)*.009,
      (hips.z-ankle.z)*.009,ankle.y*.009,(ankle.x-hips.x)*.009,atan2(foot.y,-foot.z))
  }
  return result
}

function sample(frames,pos){
  const i=Math.floor(pos),j=i+1
  return frames[i].map((a,k)=>a+(frames[j][k]-a)*(pos-i))
}
const pack=row=>row.map(n=>{if(!Number.isFinite(n))throw new Error('invalid channel');return round(10000*n)})
// Resample at right heel strike. Center lateral drift and joint calibration
// errors independently, so the motion loops without advancing the player.
function stride(file,cycles,run){
  const frames=align(loadBVH(file)).map(fit)
  const samples=32
  const cycle=Array.from({length:samples+1},(_,j)=>{
    const rows=cycles.map(([a,b])=>sample(frames,a+(b-a)*j/samples))
    return rows[0].map((_,i)=>rows.reduce((sum,row)=>sum+row[i],0)/rows.length)
  })
  const end=cycle.pop()
  const avg=cycle[0].map((_,i)=>cycle.reduce((sum,row)=>sum+row[i],0)/samples)
  const floor=avg.map((_,i)=>min(...cycle.map(row=>row[i])))
  const center=[0,0,0,run?-.184:-.045,0,0,0,0]
  for(const s of [1,-1])center.push(run?-.432:-.158,s*(run?.205:.298),s*(run?.34:.239),run?1.255:.399,0,s*.041,0,0,null,null,s*.078,null)
  const endDelta=end.map((n,i)=>n-cycle[0][i])
  return cycle.map((row,j)=>pack(row.map((val,i)=>{
    const trend=(j/samples-.5)*endDelta[i]
    if(i===17||i===29)return max(0,val-floor[i]-trend)
    if(i===19||i===31)return val+.452-trend
    if(i===16||i===28)return val-trend
    return center[i]+val-avg[i]-trend
  })))
}
// The second performer and the martial clips face +Z in the studio. A half turn (not a
// reflection) gives the same handedness as the in-game sword arm.
function martial(file,start,stop){
  const seq=loadBVH(file).slice(start,stop+1)
  const origin=seq[0].Hips.clone()
  return seq.map(f=>{
    for(const p of Object.values(f)){p.sub(origin);p.x=-p.x;p.z=-p.z}
    const pose=fit(f)
    const reach=mean(f.RightArm,f.LeftArm).sub(mean(f.LeftUpLeg,f.RightUpLeg))
    return pack([f.Hips.x*.009,f.Hips.y*.009,f.Hips.z*.009,pose[2],pose[3],pose[4],pose[5],atan2(-reach.x,reach.y),
      ...pose.slice(8,12),...pose.slice(20,24)])
  })
}
// World-space body mass and feet must not advance the game controller.
// Capture the bend and spread of each thigh relative to the actor's hip
// heading. The three channels for the ankle are replaced by foot pitch.
function leap(){
  const seq=align(loadBVH('Male2_C19_RunToJumpToWalk'))
  const vertical=new T.Vector3(0,1,0)
  return seq.slice(10,47).map(f=>{
    const p=fit(f)
    const row=[...p.slice(0,8),...p.slice(8,12),...p.slice(20,24)]
    for(const side of ['Right','Left']){
      const upper=v(f[side+'Leg'],f[side+'UpLeg']).applyAxisAngle(vertical,-p[2])
      const lower=v(f[side+'Foot'],f[side+'Leg']).applyAxisAngle(vertical,-p[2])
      row.push(atan2(-upper.z,-upper.y),atan2(upper.x,hypot(upper.y,upper.z)),
        upper.angleTo(lower),p[side==='Right'?19:31]+.45)
    }
    return pack(row)
  })
}

// A deliberately slow, low-amplitude weight transfer for the long robe.
// Remove calibration bias and meet the first pose at the seam.
function balance(){
  const seq=martial('Male1_A2_Sway',14,134).filter((_,i)=>i%4===0)
  const end=seq.pop()
  const channels=[0,3,4,5,6,7,8,11,12,15]
  return seq.map((row,i)=>channels.map(k=>{
    const bias=seq.reduce((sum,r)=>sum+r[k],0)/seq.length
    return round(row[k]-bias-(end[k]-seq[0][k])*(i/seq.length-.5))
  }))
}
const data={
  walk:stride('Male1_B3_Walk',[[30.75,64],[64,97.5],[97.5,131.5]],false),
  run:stride('Male1_C03_Run',[[8.4,27.7]],true),
  jab:martial('Male2_E2_JabRight',18,43),
  cross:martial('Male2_E4_CrossRight',11,44),
  dodge:martial('Male2_E20_DodgeRight',14,54),
  guard:martial('Male2_E17_BlockMiddleHigh',9,28),
  jump:leap(),
  sway:balance(),
  ready:martial('Male2_D1_StandToReady',8,42).filter((_,i)=>i%2===0),
  lift:martial('Male2_E8_UppercutRight',7,40),
  whip:martial('Male2_E12_BackfistRight',17,46)
}
writeFileSync(new URL('./takes.json',import.meta.url),JSON.stringify(data))
