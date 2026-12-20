import * as T from 'three'
import {capturedMotion} from './travelerCapture'

const {sin,cos,abs,max,min,exp,sqrt,hypot}=Math
const clamp=x=>max(-1,min(1,x))
const sat=x=>max(0,min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
const lerp=(a,b,x)=>a+(b-a)*x
const fromAngles=new T.Euler(),local=new T.Quaternion()

// A critically damped second-order follower. Exact integration for a fixed
// target keeps the returning cloth stable when a distant rival skips frames.
function spring(){
  let y=0,v=0
  return (target,w,dt)=>{
    const x=y-target,f=exp(-dt*w),impulse=v+w*x
    y=target+(x+dt*impulse)*f
    v=(v-dt*w*impulse)*f
    return y
  }
}

export function momentum(){
  const forward=spring(),lateral=spring(),climb=spring(),turn=spring()
  const pitch=spring(),speed=spring(),pressure=spring(),sail=spring(),guard=spring()
  const roll=spring(),heave=spring(),brake=spring(),push=spring(),jump=spring(),twist=spring()
  const out={cross:0,lift:0,luff:0,guard:0,twist:0,reaction:0,rebound:0}
  let prev=0,previousSide=0,lastYaw=0
  out.update=(dt,F,walk,swim,vel,steer,info)=>{
    dt=min(.12,dt)
    const rate=max(0,info?.speed??vel)
    const signed=info?.forward??rate,side=info?.side??0,vertical=info?.vertical??0
    const wind=F*(1-swim)
    const throttle=wind*clamp(signed/24)
    const q=clamp(side/21)*wind
    const up=clamp(vertical/21)*wind
    const bank=clamp(info?.bank??steer)
    const sprint=sat((rate-9)/38)*wind
    const sailDrive=wind*sat(rate/31)
    out.speed=speed(sat(rate/24)*wind,15,dt)
    out.thrust=forward(throttle,15.3,dt)
    out.side=lateral(q,15.2,dt)
    out.heave=climb(up,12.2,dt)
    out.turn=turn(bank*wind,15,dt)
    out.pitch=pitch(clamp(info?.pitch??0)*wind,10.8,dt)
    out.sprint=pressure(sprint*(info?.boost?.21:.08)+sprint*.79,11.6,dt)
    out.drag=sail(sailDrive,8.3,dt)
    out.guard=guard(sat(info?.guard||0)*(1-swim),34,dt)
    out.lift=heave(up,6.71,dt)
    out.cross=roll(wind*clamp(-q*.76+bank*.74),7.75,dt)
    out.luff=brake(clamp((out.thrust-throttle)*2.27),17.71,dt)
    out.drive=push(clamp((throttle-out.thrust)*2.69),23,dt)
    out.jump=jump(clamp((F-prev)*.083/max(.001,dt)),21,dt)
    out.wind=sat(.17*F+.39*walk+.79*out.drag+.17*out.sprint)
    prev=F
    if(abs(side)>1.1)previousSide=Math.sign(side)
    out.dodge=previousSide||1
  }
  // Keep 0.25 s of driver history in world yaw. A ribbon samples the
  // trajectory in seconds, so a dropped frame doesn't stretch its wake.
  const count=64,fields=7,memory=new Float64Array(count*fields)
  let stamp=0,cursor=0,used=0,totalYaw=0
  const buffeting=spring(),surge=spring(),swing=spring()
  function past(delay){
    const when=stamp-delay
    let a=cursor,b=cursor
    for(let i=1;i<used&&memory[a]>when;i++){
      b=a;a=a? a-fields:memory.length-fields
    }
    const k=b===a?0:sat((when-memory[a])/max(.0001,memory[b]-memory[a]))
    out.tailYaw=clamp((lerp(memory[a+1],memory[b+1],k)-totalYaw)*.88)
    out.tailPitch=clamp(memory[cursor+2]-lerp(memory[a+2],memory[b+2],k))
    out.tailRise=clamp((memory[cursor+3]-lerp(memory[a+3],memory[b+3],k))*6)
    out.tailWind=lerp(memory[a+4],memory[b+4],k)
    out.tailCross=lerp(memory[a+5],memory[b+5],k)
    out.tailLift=lerp(memory[a+6],memory[b+6],k)
  }
  out.past=past
  out.orient=(dt,yaw,spin,heading=0,pitch=0,height=.905)=>{
    dt=min(.12,max(0,dt))
    const diff=heading+yaw-lastYaw
    lastYaw=heading+yaw
    // Spin is a normalized progression and may stay at one long after
    // a slash. Only feed actual angular change into the fabric, not pose.
    const rate=used?Math.atan2(sin(diff),cos(diff))/max(.002,dt):0
    totalYaw+=clamp(rate/25)*25*dt
    stamp+=dt
    if(!used||dt>0){
      cursor=(cursor+fields)%memory.length
      used=min(count,used+1)
    }
    memory[cursor]=stamp;memory[cursor+1]=totalYaw
    memory[cursor+2]=pitch;memory[cursor+3]=height
    memory[cursor+4]=out.wind;memory[cursor+5]=out.cross;memory[cursor+6]=out.lift
    past(.097)
    out.twist=twist(clamp(-rate*.041+out.tailYaw*.53),22,dt)
    // Feed the same delayed shoulder/waist signal into the wide sleeves
    // and robe, which are skinned separately from the free ribbons.
    const shift=swing(clamp(out.tailYaw+.74*(out.cross-out.tailCross)),18,dt)
    const ripple=buffeting(clamp(out.tailRise-.68*out.tailPitch),20,dt)
    const brake=surge(clamp(2.2*(out.tailWind-out.wind)),15,dt)
    out.cross=clamp(out.cross+.42*shift)
    out.lift=clamp(out.lift+.49*ripple)
    out.luff=clamp(out.luff+.57*brake-.14*ripple)
    out.reaction=shift
    out.rebound=ripple
  }
  return out
}

// Sleeve, scarf and ponytail use a chain of angular springs. Each node stores
// the direction of a fixed-length strip element. Passing pressure towards
// the tip with increasing delay creates waves while the root stays attached.
export function ribbon(rows){
  const a=new Float32Array((rows+1)*5),velocity=new Float32Array((rows+1)*2)
  let ready=false
  const update=(dt,phase,flow,s,kind,W,buoyancy,wake,turn,action,body,spin)=>{
    const hair=kind===7,scarf=kind===5,train=kind===3
    const side=flow.cross,drag=flow.drag
    const rate=hair?19.7:scarf?14.54:train?18.91:17.56
    const damping=(hair?.658:scarf?.527:train?.69:.565)+.153*W
    const propagation=(hair?.148:scarf?.219:train?.116:.177)*(1-.39*drag+.28*W)
    const air=1-.6*W
    dt=max(0,min(dt,.12))
    const length=hair?1:scarf?1.48:train?.801:s===1?1.11:1.017
    const tr=flow.twist*(hair?.226:.308)
    const offset=s*(scarf?.7:1.41)
    const wave=phase*(hair?.836:scarf?.71:train?.69:.85)
    let x=0,y=0,z=0,px=0,py=0
    for(let j=1;j<=rows;j++){
      const v=j/rows,k=j*5
      const u=wave-v*(5.31+2.18*drag)+offset
      const t=sin(u)+.46*sin(u*1.72+.47*v-.81*offset)
      const sideWind=cos(u*.924-.36)+.38*cos(u*1.38+.72)
      flow.past(propagation*v)
      const dragV=lerp(flow.wind,flow.tailWind,.673)*(.86+.07*t)
      const descent=lerp(flow.lift,flow.tailLift,.51)+.21*(flow.heave-flow.tailLift)
      // Relative rotation and displacement of the anchor oppose changes
      // in direction. Loose ends keep going briefly when the rider brakes.
      const lag=flow.tailYaw*(hair?.556:scarf?.646:.577)
      const toss=(.48*flow.tailPitch-.241*flow.tailRise+.173*flow.drive)*air
      const flutter=sin(1.93*wave-11.33*v+offset)*.049+cos(2.51*wave-9.7*v-offset)*.021
      let rise=(hair?.208:scarf?.517:train?.316:.504)+dragV*(scarf?.703:train?.796:1.003)
        +v*(hair?.116:train?.137:.211)*t+.08*action-.19*flow.luff-.36*descent+toss+flutter*(.31+drag)*v
      let sideways=(scarf?s*(.81-.88*v):hair?0:train?0:s*(.39-.18*v))
        +sideWind*(scarf?.36:hair?.142:.235)*(.37+.72*v)
        +lerp(side,flow.tailCross,.47)*.82+tr*v+lag*air-sin(body)*(train?.83:.64)*flow.wind
      if(hair)rise+=.624*exp(-v*10)
      if(scarf){
        rise+=.26*sin(wave*.611-6.96*v+s)
        sideways+=.33*cos(v*6.22-wave*.55+s)
      }
      if(W){
        const curve=buoyancy*(.33+1.14*v)+.161*sin(u)
        rise=lerp(rise,curve+(hair?.46:scarf?.22:.11)+.41*wake,W)
        sideways=lerp(sideways,sideways*.48+turn*v*.39+.21*cos(u),W)
      }
      rise=max(.084,min(1.753,rise))
      sideways=max(-1.18,min(1.18,sideways))
      // Exact underdamped spring integration. Tension transmits motion
      // from the root; neighboring tangents resist sharp folds. Angular
      // limits and fixed-length reconstruction prevent stretch on turns.
      const stiffness=rate*(1.49-.676*v)*(.97+.146*drag-.217*W)
      const decay=stiffness*damping,f=exp(-dt*decay)
      const freq=stiffness*sqrt(1-damping*damping)
      const A=f*cos(freq*dt),B=f*sin(freq*dt)/freq
      let a0=0,a1=0
      for(let i=0;i<2;i++){
        const p=k+i,l=j*2+i
        let goal=i?sideways:rise
        if(j>1)goal=lerp(goal,i?py:px,.19+.253*v)
        if(ready&&j<rows)goal=lerp(goal,a[p+5],.103)
        if(!ready)a[p]=goal
        const d=a[p]-goal,predicted=goal+d*(A+decay*B)+velocity[l]*B
        const next=i?max(-1.24,min(1.24,predicted)):max(.074,min(1.807,predicted))
        a[p]=next
        velocity[l]=predicted===next?velocity[l]*(A-decay*B)-d*stiffness*stiffness*B:0
        if(i)a1=a[p];else a0=a[p]
      }
      px=a0;py=a1
      const step=length/rows
      const w=cos(a1)
      x+=sin(a1)*step;y-=w*cos(a0)*step;z+=w*sin(a0)*step
      a[k+2]=x;a[k+3]=y;a[k+4]=z
    }
    ready=true
  }
  return {a,update}
}

// Animate the blade in the arm's frame. The impact keyframes coincide with
// the combat hit tests. Camera and collision transforms stay on the root.
export function swordForms({pelvis,torso,head,limbs,fingers,blade}){
  const set=(bone,x,y,z,w)=>bone.quaternion.slerp(local.setFromEuler(fromAngles.set(x,y,z,'YXZ')),w)
  const capture=capturedMotion({pelvis,torso,head,limbs})
  const out={wind:0,spin:0,braced:0,locomotion:capture.locomotion}
  out.update=(type,t,flow,water,flight,air)=>{
    const progress=(lo,hi)=>smooth((t-lo)/(hi-lo))
    const arc=(start,peak,end,tail)=>progress(start,peak)*(1-progress(end,tail))
    let weight=0,yaw=0,roll=0,tilt=0,reach=0,side=0,open=0,elbow=0
    let wrist=0,opp=0,opent=0,left=0,lean=0,bladeIn=0,chin=0,sign=0,spin=0
    const block=flow.guard
    if(type===6){
      const sweep=progress(.037,.168)
      weight=arc(-.022,.036,.176,.306)
      yaw=-.807+1.524*sweep;tilt=.087-.291*sweep;roll=.105-.163*sweep
      reach=1.482+.206*sin(sweep*Math.PI);side=-1.139+2.144*sweep;open=.07
      elbow=.357-.271*sin(Math.PI*sweep);wrist=-.169
      opp=.68-1.23*sweep;opent=-.67-.526*sweep;left=.52
      lean=.047+.052*arc(.011,.12,.156,.266)
      bladeIn=1
    }else if(type===7){
      const cut=progress(.062,.191),coil=progress(0,.069)
      weight=arc(-.02,.049,.231,.342)
      tilt=.19*coil-.504*cut;roll=.091-.192*cut;yaw=.28-.644*cut
      reach=1.137+1.681*coil-1.947*cut;side=.419-.807*cut;open=.16-.057*cut
      elbow=.817-.625*coil+.079*cut;wrist=.147-.476*cut
      opp=.79-1.11*cut;opent=-.36-.76*coil;left=.551
      lean=.038+.112*cut;bladeIn=1
    }else if(type===8){
      const sw=progress(-.002,.202)
      const whirl=arc(.013,.14,.214,.372)
      weight=arc(-.03,.039,.312,.456)
      // The sword follows the shoulders through a full turn.
      spin=sw;tilt=-.122;roll=-.138*whirl
      reach=1.34+.31*whirl;side=-1.41+1.487*sw;open=.196
      elbow=.32-.208*whirl;wrist=-.11;opp=-.33;opent=-1.16;left=.421
      yaw=-.64+.68*sw;lean=.114*whirl;bladeIn=1
    }else if(type===9){
      const s=flow.dodge
      weight=arc(-.028,.069,.163,.371)
      yaw=-.53*s;tilt=-.624;roll=-.586*s
      reach=-.986;side=.37;open=.882;elbow=.289;wrist=.12
      opp=-.78;opent=-1.23;left=.39;lean=.137
    }else if(type===10){
      weight=arc(-.031,.039,.118,.272)
      yaw=-.483;tilt=-.687;roll=.189
      reach=-1.168;side=.317;open=.554;elbow=.128;wrist=-.34
      opp=.921;opent=-.321;left=.614;lean=.107;bladeIn=.94
    }else if(type===11){
      const clasp=progress(.044,.45),lift=progress(.49,.989),release=progress(1.027,1.274)
      weight=arc(0,.219,1.72,2.503)
      yaw=.27*(1-clasp);tilt=.077+.066*lift-.338*release;roll=.088*(1-release)
      reach=.781+1.332*lift-.918*release;side=.655-.34*lift-.12*release
      open=.077+.621*release;elbow=1.441-.947*lift-.362*release;wrist=.163
      opp=reach-.056;opent=-open;left=elbow
      lean=.074-.067*lift+.089*release;chin=.346*lift*(1-release)
      sign=1
    }else if(type===12){
      // Coil into the rising dragon with a crossed guard, reveal the
      // blade on the turn, then drive the shoulder into the final thrust.
      const gather=progress(.04,.27),lift=progress(.21,.78)
      const dive=progress(.84,1.29),recover=progress(1.31,1.79)
      const fall=arc(.85,1.29,1.33,1.76),loop=arc(.14,.53,.74,1.16)
      const release=progress(1.08,1.31)
      weight=arc(-.031,.155,1.42,1.87)
      spin=progress(.21,.88)
      yaw=.53*gather-.99*lift+.76*release
      tilt=-.16*gather+.44*lift-.73*dive+.36*recover
      roll=-.24*loop+.17*fall
      reach=1.066+1.83*lift-1.74*release-.45*recover
      side=.78*gather-1.039*lift+.29*release
      open=.28+.73*loop
      elbow=1.54-.78*lift-.71*dive+.37*recover
      wrist=.31-.77*release
      opp=1.137-.24*loop-1.62*dive;opent=-.34-1.38*loop-.19*fall
      left=.917-.611*loop-.49*fall
      lean=.104*arc(0,.17,.22,.38)+.18*fall
      chin=.22*loop+.143*fall;bladeIn=1
    }
    weight*=1-water
    // The pivot below uses a full angle even during recovery. Remove
    // exactly that angle at the cloth anchor to avoid a second false spin.
    out.spin=weight>.0001?spin:0
    out.wind=weight
    out.braced=block*(1-weight)*(1-water)
    const hips=pelvis,guard=out.braced
    const glide=flight*(1-weight)*(1-guard)*(1-water)
    if(glide>.001){
      const bank=flow.reaction*glide,bob=flow.rebound*glide
      const trace=(flow.drive+.86*flow.luff)*glide
      torso.rotation.z+=.109*bank
      head.rotation.z-=.074*bank
      head.rotation.x+=.046*bob
      for(const {s,arm,elbow,hand} of limbs){
        arm.rotation.z+=s*(.11*abs(bank)+.076*bob)-.106*bank
        arm.rotation.x+=.125*bank*s-.094*trace
        elbow.rotation.x+=.078*abs(bank)-.067*bob
        hand.rotation.x+=.08*trace+.082*bob
        hand.rotation.z+=.138*bank
      }
    }
    if(weight+guard<.0001){
      if(type===1)capture.martial(type,t,0,0,1,water)
      if(type>0&&type<=5)capture.replant(type)
      return
    }
    if(spin>0){
      // The pivot returns to the attack line as the blade reaches the target.
      const angle=2*Math.PI*spin
      hips.rotation.y+=angle
      torso.rotation.y+=.083*sin(angle)
      head.rotation.y+=.434*sin(angle)
    }
    const twist=yaw*weight-.411*guard
    torso.rotation.y+=twist
    torso.rotation.x+=tilt*weight-.162*guard
    torso.rotation.z+=roll*weight+.053*guard
    head.rotation.y-=twist*.643
    head.rotation.x+=weight*(chin-.63*tilt)+guard*.072
    head.rotation.z-=roll*weight*.622
    const grip=max(guard,bladeIn*weight)
    blade.scale.setScalar(max(.0001,grip))
    blade.rotation.set(-.042-.471*guard,1.078,-.058+.46*guard)
    const squat=(lean*weight+.076*guard)*(1-air)*(.93-.43*flight)
    hips.position.y-=squat
    for(const {s,arm,elbow:forearm,hand,thigh,shin,foot} of limbs){
      const draw=s===1
      if(weight>0){
        set(arm,draw?reach:opp,draw?side:-side*(type===11?1:.67),draw?open:opent,weight)
        set(forearm,draw?elbow:left,s*-.14,s*-.031,weight)
        set(hand,draw?wrist:.055,draw?-.41:.69,s*.037,weight)
      }
      if(guard>0){
        set(arm,draw?1.43:.958,draw?.963:-.62,draw?.246:-.226,guard)
        set(forearm,draw?.876:1.173,draw?.25:-.16,0,guard)
        set(hand,draw?.49:.112,draw?-.51:.57,draw?.38:.11,guard)
      }
      const knee=-shin.rotation.x*.5
      const hinge=Math.acos(sat(cos(knee)-squat/.82))-knee
      thigh.rotation.x+=hinge;shin.rotation.x-=2*hinge;foot.rotation.x+=hinge
    }
    capture.martial(type,t,weight,guard,flow.dodge,water)
    capture.replant(type)
    for(const {s,j,knuckle} of fingers){
      const curl=(sign&&j<2)?.018:s===1?1.27:.67
      knuckle.rotation.z=lerp(knuckle.rotation.z,-s*curl,max(weight,guard))
      knuckle.rotation.x=lerp(knuckle.rotation.x,(j-1.5)*.017,max(weight,guard))
    }
  }
  return out
}
