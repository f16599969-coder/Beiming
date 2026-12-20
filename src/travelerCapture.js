// Derived from ACCAD Open Motion Project, The Ohio State University,
// CC BY 3.0. Source files, transforms and rights: assets/motion/SOURCES.md.
import * as T from 'three'
import takes from '../assets/motion/takes.json'

const {min,max,cos,sin,atan2,hypot,abs}=Math
const sat=n=>max(0,min(1,n))
const mix=(a,b,k)=>a+(b-a)*k
const ease=x=>sat(x)**2*(3-2*sat(x))
const gait=new Float32Array(32),action=new Float32Array(16)
const r=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion()
const goal=new T.Quaternion(),footPitch=new T.Quaternion(),up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
const pose=(joint,x,y,z,k)=>joint.quaternion.slerp(q.setFromEuler(r.set(x,y,z,'YXZ')),k)

// Capture samples are integers in 1/10000 m or rad. Use periodic Hermite
// interpolation for walking and running. Never loop a strike or guard.
function sample(clip,u,out,amount=1,loop=false,first=0,end=out.length){
  const n=clip.length,t=loop?n*(u-Math.floor(u)):(n-1)*sat(u)
  const i=Math.floor(t),x=t-i,x2=x*x,x3=x*x2
  const a=clip[i?i-1:loop?n-1:0],b=clip[i]
  const c=clip[i+1<n?i+1:loop?0:n-1],d=clip[i+2<n?i+2:loop?(i+2)%n:n-1]
  const h0=x2-.5*(x+x3),h1=1+1.5*x3-2.5*x2,h2=.5*x+2*x2-1.5*x3,h3=.5*(x3-x2)
  for(let j=first;j<end;j++){
    const value=(h0*a[j]+h1*b[j]+h2*c[j]+h3*d[j])*.0001
    out[j]=amount===1?value:mix(out[j],value,amount)
  }
}

// A clip drives hips, spine, head, arms and legs. Solve the knee and ankle
// after retargeting for the traveler's actual boots and 41 cm thigh length.
// The animation never integrates horizontal root motion into the controller.
export function capturedMotion({pelvis,torso,head,limbs}){
  const steps=[{pivot:0},{pivot:0}]
  const stepGait=new Float32Array(32)
  const leap=new Float32Array(24),sway=new Float32Array(10),ready=new Float32Array(16)
  let cycle=0,clock=0,yawPrev,turn=0,turnStep=0,dirX=0,dirZ=1,travel=0,gaitRate=0
  let wasGrounded=true,impact=0,settle=1,board=0,lastVy=0,plant=0,hang=0
  const limit=(n,a,b)=>max(a,min(b,n))

  // All targets use the same pair of boots. Solve the hips once for BOTH
  // legs before bending either knee. In particular, a deep bank may move
  // the rear hip further from its contact than the front one.
  function feet(x,height,z,yaw,w){
    const c=cos(yaw),sn=sin(yaw)
    for(let i=0;i<2;i++){
      const step=steps[i],px=step.x-x,pz=step.z-z
      step.dx=c*px-sn*pz-.085*limbs[i].s
      step.reach=-sn*px-c*pz
      const extend=.814**2-step.reach**2-step.dx**2
      const ceiling=step.y+Math.sqrt(max(.125,extend))
      // Smooth minimum: never hyperextend the knee as the heel swings
      // underneath it, even at the sprint's shortest contact interval.
      height=min(height,ceiling)-max(.034-abs(height-ceiling),0)**2/.136
    }
    pelvis.position.x=mix(pelvis.position.x,x,w)
    pelvis.position.y=mix(pelvis.position.y,height,w)
    pelvis.position.z=mix(pelvis.position.z,z,w)
    pelvis.rotation.y=mix(pelvis.rotation.y,yaw,w)
    for(let i=0;i<2;i++){
      const {thigh,shin,foot}=limbs[i],step=steps[i]
      const down=height-step.y,dx=step.dx,reach=step.reach
      const length=hypot(down,dx,reach)
      const half=Math.acos(min(1,length/.821))
      const swing=atan2(reach,hypot(down,dx))+half
      goal.setFromEuler(r.set(swing,0,atan2(dx,down),'ZXY'))
      thigh.quaternion.slerp(goal,w)
      shin.rotation.x=mix(shin.rotation.x,-2*half,w)
      goal.multiply(q.setFromAxisAngle(right,-2*half)).invert()
      goal.multiply(q.setFromAxisAngle(up,step.yaw-yaw)).multiply(footPitch.setFromAxisAngle(right,step.pitch))
      foot.quaternion.slerp(goal,w)
    }
  }

  // From heel strike to toe off, the planted foot must move backwards
  // at world speed. Warp the support fraction, not the whole clip. The
  // remaining swing still uses the actor's actual knee lift and recovery.
  function ground(phase,stride,moving,run,cast,land,weight,catchStep=0){
    sample(takes.walk,phase,gait,1,true)
    if(run>.001)sample(takes.run,phase,gait,run,true)
    const flank=abs(dirX),pace=moving*(1-.42*land)
    const span=mix(.634,.714,run)*(1-.5*flank)
    const support=span/stride,contact=mix(.503,.259,run)
    for(let i=0;i<2;i++){
      const {s}=limbs[i],k=s===1?16:28,step=steps[i]
      const u=(phase+(s===1?0:.5))%1
      const v=u<=support?u/support*contact:contact+(u-support)/(1-support)*(1-contact)
      sample(takes.walk,v-(s===1?0:.5),stepGait,1,true,k,k+4)
      if(run>.001)sample(takes.run,v-(s===1?0:.5),stepGait,run,true,k,k+4)
      const pedal=ease((u-support)/.118)*ease((1-u)/.096)
      const pivot=(turnStep+(s===1?0:.5))%1
      const lift=abs(turn)*(1-moving)*max(0,sin(2*Math.PI*pivot))**2
      const pitch=step.pitch=limit(stepGait[k+3],-1.31,.36)*pace*(1-.54*flank)-.13*lift
      const edge=pitch>0?.076:-.187
      const roll=-.089*sin(pitch)+edge*(cos(pitch)-1)
      const stance=u<=support?span*.5-stride*u:
        u<.5*(1+support)?-span*.5-.049*Math.tanh((u-support)*stride/.049):
          span*.5+.039*Math.tanh((1-u)*stride/.039)
      const swing=stepGait[k]*(1-.54*flank)
      const reach=mix(stance,swing,pedal)*pace
      const toe=sin(pitch)*edge+.089*cos(pitch)
      step.yaw=-s*(.132-.078*pace)-.2*dirX*pace-.13*turn
      const clearance=(.019+.016*run)*ease((u-support)/.076)*ease((1-u)/.073)*pace
      const heelLift=max(0,stepGait[k+1]-.008)*pedal*pace*(1-.213*run)
      step.y=max(toe+clearance,.089+heelLift)+.047*lift
      step.x=s*mix(.103,.079+.131*flank,pace)+dirX*reach-sin(step.yaw)*roll
      step.z=-s*(.066*(1-pace)+.091*land+.075*flank*pace)-dirZ*reach-cos(step.yaw)*roll
      const rootTurn=step.pivot*(1-pace)
      if(abs(rootTurn)>.0001){
        const x=step.x,z=step.z
        step.x=cos(rootTurn)*x+sin(rootTurn)*z
        step.z=cos(rootTurn)*z-sin(rootTurn)*x
        step.yaw+=rootTurn
      }
      // The support leg can take the first stride on contact. Let the
      // trailing leg settle and extend before resuming its normal swing.
      if(s<0&&catchStep>.001){
        step.pitch*=1-catchStep
        step.y=mix(step.y,.089+.037*pace,catchStep)
        step.z=mix(step.z,.074+.083*pace,catchStep)
        step.x=mix(step.x,-.115,catchStep)
      }
    }
    // In repose the weight stays mostly on the back foot. The heel
    // remains on the ground as the actor changes supporting hip.
    const x=mix(-.013+.225*sway[0],gait[0],pace)-.017*turn
    const compression=.032*run*(1-land)*ease((.132-abs(phase-.5*Math.round(phase*2)))/.12)
    const y=mix(.896+.0025*sin(clock*2.35),.878-.058*run+gait[1]-compression,pace)-.119*land
    const yaw=mix(.115+.39*sway[1],gait[2],pace)-.19*turn-.25*dirX*pace
    feet(x,y,.024*(1-pace),yaw,weight)
    const w=pace*weight,rest=(1-pace)*weight
    torso.rotation.x=mix(torso.rotation.x,gait[3]*dirZ-.14*land,.8*w)+sway[2]*rest
    torso.rotation.y=mix(torso.rotation.y,gait[4]-yaw-.19*dirX,.91*w)+(.47*sway[3]-.089)*rest
    torso.rotation.z=mix(torso.rotation.z,.71*gait[5]-.091*dirX,.76*w)+.39*rest*sway[5]+.139*turn*weight
    head.rotation.x=mix(head.rotation.x,gait[6]-.81*gait[3]*dirZ,.7*w)
    head.rotation.y=mix(head.rotation.y,-.85*gait[4],.72*w)+.31*turn*weight
    head.rotation.z=mix(head.rotation.z,gait[7]-.64*gait[5],.72*w)-.086*turn*weight-.31*rest*sway[5]
    const drive=w*(1-sat(cast)),loose=rest*(1-sat(cast))
    for(const {s,arm,elbow,hand} of limbs){
      const k=s===1?8:20,restArm=s===1?6:8
      arm.position.y=mix(arm.position.y,.45+.37*gait[k+6],drive)
      arm.position.z=mix(arm.position.z,.37*gait[k+7],drive)
      const sweep=gait[k]*mix(1,.56,flank)+.078*run
      pose(arm,sweep,gait[k+1],s*max(.203,s*gait[k+2]),drive*.91)
      pose(elbow,gait[k+3],0,0,drive*.91)
      pose(hand,gait[k+4],s*.16,gait[k+5],drive*.89)
      arm.rotation.x+=loose*(sway[restArm]+.076*s)-turn*s*.12*weight
      arm.rotation.z+=loose*s*(.068+.42*sway[4])+.13*abs(turn)*s*weight
      elbow.rotation.x+=loose*(sway[restArm+1]+(s===1?.067:.216))
      hand.rotation.z+=loose*(s===1?.13:-.085)
    }
  }

  // The filmed leap contains a leading knee, a trailing foot delayed
  // by eight frames and an asymmetric overhead reach. Map it to the
  // vertical velocity instead of assuming a fixed landing altitude.
  function jump(frame,qi,w,arms,lift,landing){
    sample(takes.jump,(frame-10)/36,leap)
    const yaw=.76*leap[2],float=sin(clock*3.61)
    // The captured sports jump tucks both legs and holds both forearms
    // forward. Open the silhouette for the long sleeves, keeping the
    // actor's timing and the captured asymmetry during takeoff/landing.
    const spread=ease((frame-12)/6.5)*(1-ease((frame-26)/9))
    pelvis.rotation.y=mix(pelvis.rotation.y,yaw,lift)
    pelvis.position.x=mix(pelvis.position.x,(leap[0]-.09)*.36,lift)
    pelvis.position.y=mix(pelvis.position.y,.899+.016*qi*float,lift)
    torso.rotation.x=mix(torso.rotation.x,.81*leap[3]-.071*(1-landing)-.052*qi,w)
    torso.rotation.y=mix(torso.rotation.y,.71*leap[4]-yaw,w)
    torso.rotation.z=mix(torso.rotation.z,.7*leap[5]-.053*qi,w)
    head.rotation.x=mix(head.rotation.x,.42*leap[6]-.68*leap[3]+.07*spread+.078*qi,.72*w)
    head.rotation.y=mix(head.rotation.y,-.61*leap[4],.72*w)
    head.rotation.z=mix(head.rotation.z,.46*leap[7]-.51*leap[5],.72*w)
    for(const {s,arm,elbow,hand,thigh,shin,foot} of limbs){
      const front=s===1,k=front?8:12,j=front?16:20
      const knee=front?.81*leap[j]:mix(leap[j],.46*leap[j]-.21,spread)
      const tuck=leap[j+2]*(front?.85:1-.45*spread)
      const bend=mix(limit(knee,-.24,1.37),front?.79+.052*float:-.127+.041*float,qi)
      const fold=mix(min(1.79,tuck),front?1.034:.671+.11*float,qi)
      const pitch=mix(limit(leap[j+3]-.087-(front?.27:.05)*spread,-1.22,.33),front?-.435:-.86,qi)
      goal.setFromEuler(r.set(bend,0,s*max(.049,s*.78*leap[j+1]),'ZXY'))
      thigh.quaternion.slerp(goal,lift)
      shin.rotation.x=mix(shin.rotation.x,-fold,lift)
      goal.multiply(q.setFromAxisAngle(right,-fold)).invert().multiply(q.setFromAxisAngle(up,-yaw-.059*s))
      foot.quaternion.slerp(goal.multiply(footPitch.setFromAxisAngle(right,pitch)),lift)
      const reach=mix(mix(.84*leap[k],front?-.94:.837,spread*.88),front?.632:-.414,qi)
      const roll=mix((.74-.32*spread)*leap[k+2]+s*.172,s*(front?.67:.97)+.067*float,qi)
      const swing=mix(.7*leap[k+1],front?-.351:-.247,spread)
      const hinge=leap[k+3]*(.716-(front?.514:.275)*spread)
      pose(arm,reach,swing,roll,arms)
      pose(elbow,mix(hinge,front?.653:.314,qi),0,-.118*s,arms)
      pose(hand,-.073+s*qi*.231,-s*.42,.087*s,arms)
    }
  }

  // The mounting gesture borrows the shoulder and forearm timing of
  // the actor stepping into a guard. At speed the body is still driven by
  // the flight controller, while the lower body stays planted on the blade.
  function sword(flow,cast,w){
    const brace=4*board*(1-board)
    const bank=(flow.turn||0)-(flow.side||0),thrust=flow.thrust||0
    sample(takes.ready,board,ready)
    for(let i=0;i<2;i++){
      const {s}=limbs[i],step=steps[i]
      step.y=.093
      step.x=s*.043
      step.z=s===1?-.204:.19
      step.pitch=0
      step.yaw=s===1?.045:.48
    }
    const yaw=.537+.049*sin(clock*1.54)-.109*(flow.sprint||0)+.087*bank
    const y=.867-.027*(flow.speed||0)-.021*(flow.sprint||0)-.006*sin(clock*1.68)-.046*brace-.014*abs(bank)
    feet(-.012*bank+.078*sway[0],y,-.025*thrust-.014*(flow.drive||0),yaw,w)
    const drive=w*(1-sat(cast))
    torso.rotation.y+=w*(.128+.21*brace*(ready[5]-.57))
    torso.rotation.z+=w*(.35*brace*ready[6]+.29*sway[4])
    head.rotation.y+=w*(.055-.115*brace*(ready[5]-.57))
    for(const {s,arm,elbow,hand} of limbs){
      const k=s===1?8:12
      const weight=drive*brace*(s===1?.56:.34)
      pose(arm,ready[k],ready[k+1],ready[k+2]+.14*s,weight)
      pose(elbow,ready[k+3],0,-.12*s,weight)
      // Lead with the sword fingers and trail the opposite hand. The
      // nearer arm braces as the blade banks, the elbow opens at speed.
      const rush=flow.sprint||0
      arm.rotation.x+=drive*(s===1?.217+.181*rush:-.152*thrust)
      arm.rotation.z+=drive*s*(.093+.081*abs(bank))
      elbow.rotation.x+=drive*(s===1?.053-.107*rush:-.079*thrust)
      hand.rotation.x+=drive*(s===1?-.147-.119*rush:.096*thrust)
      arm.position.y+=drive*(.029*brace+.014*s*bank)
      hand.rotation.z+=drive*(.065*sin(2.26*clock+s)+.23*brace*s)
    }
  }

  function locomotion(phase,walk,run,cast=0,land=0,hurt=0,air=0,type=0,age=0,
      dt,speed=0,grounded=true,vy=0,flight=0,water=0,flow={},heading=0,motion){
    if(dt===undefined){
      ground(phase,1.32+1.84*run,walk,run,cast,land,1)
      return
    }
    dt=limit(dt,0,.12);clock+=dt
    const qi=sat(motion?.qi||0),ride=sat((flight-.44*qi)/(1-.44*qi))
    const w=(1-sat(water))*(1-.78*sat(hurt))
    const diff=heading-(yawPrev??heading),delta=atan2(sin(diff),cos(diff))
    yawPrev=heading
    turn=mix(turn,limit(delta/max(.001,dt)*.119,-1,1),1-Math.exp(-15*dt))
    turnStep=(turnStep+min(.21,abs(delta)/2.38))%1
    for(let i=0;i<2;i++){
      const step=steps[i],u=(turnStep+(limbs[i].s===1?0:.5))%1
      const free=max(0,sin(2*Math.PI*u))
      const follow=free*free*31+12*(1-ease(abs(turn)*5))
      step.pivot=grounded&&speed<1.25&&abs(delta)<.58?
        limit(step.pivot-delta,-.41,.41)*Math.exp(-dt*follow):0
    }
    board=sat(board+dt*(ride>.057?2.85:-4.38))
    const rate=limit(speed,0,10)
    const forward=motion?.forward??rate,side=motion?.side??0
    const length=hypot(forward,side)
    const change=1-Math.exp(-18*dt)
    dirX=mix(dirX,length>.24?side/length:0,change)
    dirZ=mix(dirZ,length>.24?forward/length:1,change)
    travel=mix(travel,ease(rate/1.28),change)
    // Let cadence and posture settle at a different rate from distance.
    // Otherwise a hard stop switches the running knees to walking in a
    // couple of frames, while the foot still needs to finish its stride.
    gaitRate=mix(gaitRate,rate,1-Math.exp(-22*dt))
    const jog=ease((gaitRate-1.55)/2.84)
    const stride=1.32+max(0,min(gaitRate,4.8)-1.43)*.476+max(0,gaitRate-4.8)*.271
    cycle=(cycle+rate*dt/stride*(1-ride)*(1-sat(water)))%1
    if(grounded&&!wasGrounded){
      impact=sat(max(land,-lastVy/10));settle=0
      if(impact>.24)cycle=.012
    }
    hang=grounded?0:hang+dt
    wasGrounded=grounded;lastVy=vy
    sample(takes.sway,clock/5.37,sway,1,true)
    plant=0
    if(w<.001)return
    const flightPose=ease(ride),loaded=grounded?impact*(1-ease((settle-.067)/.29)):0
    const arc=grounded?0:ease(hang/.119)*ease(air*1.64+qi*.7)
    // Estimate time to contact using the controller's 20 m/s² gravity.
    // Keep the knees lifted on a long fall from the sky, even at high
    // downward speed. Other rigs may supply velocity alone.
    const gap=motion?.gap
    const readyLand=grounded||vy>=0?0:(Number.isFinite(gap)?
      ease((.168-2*max(0,gap)/(Math.sqrt(vy*vy+40*max(0,gap))-vy))/.151):
      ease((-vy-4.37)/2.62))*(1-qi)
    const catchStep=grounded?ease(impact/.45)*(1-ease(settle/.131)):readyLand
    const landWeight=loaded*(.29+.71*ease(settle/.072))
    if((arc<.999||readyLand>.001)&&flightPose<.999){
      ground(readyLand>.001?.012:cycle,stride,travel,jog,cast,landWeight,w*(1-flightPose),catchStep)
    }
    if(arc>.001||loaded>.001){
      const frame=grounded?33+13*sat(settle/.359):mix(
        vy>=0?12+10*(1-sat(vy/7.3)):22+6.1*sat(-vy/5.5)+4.9*readyLand,21.5+.79*sin(clock*1.78),qi)
      const lift=(grounded?loaded/max(.45,impact):arc)*w*(1-flightPose)
      jump(frame,qi,lift,lift*(1-sat(cast)),grounded?0:lift*(1-readyLand),grounded)
    }
    settle+=dt
    if(flightPose>.001)sword(flow,cast,flightPose*w)
    plant=w*max(ease((flightPose-.67)/.33),ease((.18-flightPose)/.18)*(1-arc))
  }

  // A swing transfers weight through the hips, not by dragging both feet.
  // Release the planted foot during rotational techniques and dodges.
  function replant(type){
    if(plant<.001||type===8||type===9||type===12)return
    const {x,y,z}=pelvis.position
    feet(x,y,z,pelvis.rotation.y,plant)
  }

  // Remap the actor's full-speed impulse to the exact hit time. Keep the
  // weapon path authored for the sword. Shoulder, elbow, pelvis and head
  // borrow the lead, follow-through and recovery of the unarmed takes.
  function martial(type,t,weight,guard,side,water){
    let clip,u,k,mirror=1
    if(type===6&&weight>.001){
      clip=takes.cross
      u=t<.133?.3*t/.133:.3+.7*(t-.133)/.173
      k=weight
    }else if(type===7&&weight>.001){
      // The uppercut supplies the lowering and push of the rear hip.
      // Its fist path is deliberately not copied onto a descending sword.
      clip=takes.lift
      u=t<.17?.43*t/.17:.43+.57*(t-.17)/.172
      k=weight
    }else if(type===8&&weight>.001){
      clip=takes.whip
      u=t<.202?.38*t/.202:.38+.62*(t-.202)/.254
      k=weight
    }else if(type===1&&t<.32){
      clip=takes.jab
      u=t<.09?.28*t/.09:.28+.72*(t-.09)/.23
      k=ease((t+.01)/.05)*(1-ease((t-.13)/.19))*(1-water)
    }else if(type===9&&weight>.001){
      clip=takes.dodge;u=t/.371;k=weight;mirror=side
    }else if(guard>.001){
      clip=takes.guard;u=guard;k=guard
    }else return
    sample(clip,u,action)
    const origin=clip[0]
    const delta=i=>action[i]-.0001*origin[i]
    const dodge=clip===takes.dodge,slash=clip===takes.cross||type===7||type===8,block=clip===takes.guard
    const pivot=(slash?.202:dodge?.34:.24)*k*mirror*delta(3)
    const turn=k*(slash?.208:.52)*mirror*(delta(5)-delta(3))
    pelvis.rotation.y+=pivot
    if(slash)pelvis.position.y+=limit(action[1],-.09,.039)*.39*k
    pelvis.position.x+=action[0]*k*mirror*(dodge?.77:.43)
    pelvis.position.z+=action[2]*k*(block?.092:.31)
    torso.rotation.y+=turn
    torso.rotation.x+=k*(dodge?.52:.39)*delta(4)
    torso.rotation.z+=k*mirror*(dodge?.67*delta(7):.28*delta(6))
    head.rotation.y-=(pivot+turn)*.87
    head.rotation.z-=k*mirror*delta(7)*.38
    head.rotation.x-=k*delta(4)*.29
    for(const {s,arm,elbow} of limbs){
      const draw=mirror*s===1,i=draw?8:12
      const factor=k*(block?.39:dodge?.16:draw?(type===7?.04:type===8?.13:slash?.245:.29):.178)
      arm.position.z+=k*mirror*s*max(-.019,min(.019,-.028*delta(5)))
      arm.position.y+=k*s*mirror*delta(6)*.079
      pose(arm,action[i],mirror*action[i+1],mirror*action[i+2],factor)
      pose(elbow,action[i+3],0,0,factor)
    }
  }
  return {locomotion,martial,replant}
}
