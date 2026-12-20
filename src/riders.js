import * as T from 'three'
import {makeTraveler} from './traveler'
import {makeSword} from './sword'
import {clamp} from './ocean'
const V=T.Vector3,{sin,cos}=Math
export const routes=[[0,12,31],[66,38,-7],[-66,32,2],[91,46,88],[-89,57,97],[0,68,-139]]
const names=['凌霜','赤霞','玄渊','白鹤','松岚','逐星']
// The collision point is at the chest. Rig and flying sword both use a foot pivot.
export function rider(group,api,i){
 const root=new T.Group(),model=makeTraveler({rival:i+1}),flight=new T.Group()
 root.name='剑修 · '+names[i];group.add(root);root.add(model.root);group.add(flight)
 const sword=makeSword(flight,{...api,mobile:true})
 const hue=[0x7aebff,0xff7544,0xc39bff,0xffdb94,0x4effa0,0xff3d44][i]
 let streak=new T.Mesh(new T.TorusGeometry(.96,.021,5,56),new T.MeshBasicMaterial({color:hue,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
 root.add(streak);streak.position.z=-.82
 const shield=new T.Mesh(new T.IcosahedronGeometry(1.62,2),new T.ShaderMaterial({
   uniforms:{t:{value:0},hit:{value:0},tint:{value:new T.Color(hue)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec3 n,v,p;void main(){p=position;vec4 s=modelViewMatrix*vec4(position,1.);v=-s.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*s;}`,
   fragmentShader:`uniform float t,hit;uniform vec3 tint;varying vec3 n,v,p;
     void main(){float a=abs(dot(normalize(n),normalize(v)));
       float band=abs(length(p.xy)+.04*sin(7.*atan(p.y,p.x)+3.*t)-1.24);
       float g=.1+.62*pow(1.-a,3.)+exp(-band*64.)+.56*exp(-abs(band-.13)*102.);
       g+=.17*pow(max(.0,cos(14.*p.y-t*8.)),8.);
       gl_FragColor=vec4(mix(tint,vec3(1.8,.63,.2),.33+hit*.56),g*(1.+hit));}`
 }))
 root.add(shield);shield.visible=false
 const base=new V(),last=new V(),travel=new V()
 let age=25,elapsed=0,windup=false
 function reset(){shield.visible=false;lastY=null;age=25;elapsed=0;windup=false;flight.visible=true;model.root.position.set(0,-1.12,0);root.scale.setScalar(1.14);root.visible=true;streak.visible=false;sword.reset();last.copy(root.position)}
 function update(t,dt,hurt,charge,dead,act,impact=0){
   if(charge>.01&&!windup){age=0;windup=true}
   if(charge<.01)windup=false
   age+=dt;elapsed+=dt
   const dist=api.camera.position.distanceTo(root.position),lost=dead>=.76||dist>218
   root.visible=flight.visible=!lost
   if(lost){last.copy(root.position);return}
   const fade=dead<0?1:clamp(1-dead/.74)
   travel.subVectors(root.position,last).multiplyScalar(1/Math.max(.001,dt)).clampLength(0,70)
   const speed=travel.length();last.copy(root.position)
   const block=act?.kind==='guard'&&dead<0
   shield.visible=block
   if(block){shield.material.uniforms.t.value=t;shield.material.uniforms.hit.value=impact}
   root.scale.setScalar(fade*1.16)
   base.copy(root.position);base.y-=1.29*fade
   const dy=lastY===null?0:clamp((base.y-lastY)/Math.max(.001,dt*17),-1,1);lastY=base.y
   model.root.rotation.z=sin(6*t+i)*.027+hurt*.23
   if(elapsed>(dist>98?.09:dist>47?.032:0)){
    const yaw=root.rotation.y
    model.update(t,Math.min(.1,elapsed),speed,false,dy*6,0,1,1,0,0,0,0,0,charge>.001||act?.pose?1:0,charge,act?.pose||(age<1.55?2:0),act?.age??age,hurt,{
       speed,side:travel.x*cos(yaw)-travel.z*sin(yaw),forward:-travel.x*sin(yaw)-travel.z*cos(yaw),
       vertical:travel.y,pitch:dy*.53,bank:travel.x*.05,guard:block?1:0
    })
    elapsed=0
   }
   sword.update(t,dt,base,root.rotation.y,dy,speed,fade,speed>24,false)
   streak.visible=charge>0;streak.rotation.z=t*3
   streak.scale.setScalar(1.52-charge*.96);streak.material.opacity=.12+charge*.86
 }
 let lastY=null
 return {name:names[i],root,reset,update,hide(){root.visible=flight.visible=false}}
}

const target=new V(),delta=new V(),next=new V(),point=new V()
// Patrols stay over the streets. In an exchange, bank around the player and
// climb around walls instead of clipping through tiled roofs.
export function steer(f,t,dt,center,world){
 const {i,pos}=f,home=routes[i],range=pos.distanceTo(center)
 const approach=f.engaged
 if(!approach){
   target.fromArray(home)
   target.x+=sin(t*.23+i)*[5,17,25,13,22,26][i]
   target.z+=sin(t*.15+i*2)*[8,24,19,25,15,16][i]
   target.y+=sin(t*.64+i*1.21)*2.3
 }else{
   const angle=f.angle+sin((t-f.woke)*(.32+i*.05))*(i===0?.22:.48)
   const orbit=12.7+2.33*i+sin(t*.85+i*1.7)*3.1
   target.set(center.x+sin(angle)*orbit,Math.max(3.4,center.y+2.3+sin(t*.87+3*i)*2.5+1.34*i),center.z+cos(angle)*orbit)
   if(center.y>161&&center.y<253)target.y=Math.min(target.y,252)
 }
 let maxSpeed=approach?(range>56?74:range>32?24:9.1):5.3
 if(f.wind)maxSpeed*=.32
 if(f.hurt>.1)maxSpeed*=.33
 const move=delta.subVectors(target,pos).multiplyScalar(approach?2.15:.75).clampLength(0,maxSpeed)
 f.vel.lerp(move,1-Math.exp(-dt*5.8))
 next.copy(pos).addScaledVector(f.vel,dt)
 const wall=world.test(next.x,next.z,next.y-1.35,2.62,.56,.01)
 if(wall){
   if(f.vel.y<0&& !world.test(next.x,next.z,pos.y-1.35,2.62,.56,.01)){next.y=pos.y;f.vel.y=0}
   else{
     next.copy(pos)
     next.y+=dt*13.5
     if(next.y>158&&pos.y<=158)next.y=pos.y
     f.vel.y=6
   }
 }
 pos.copy(next)
 const facing=approach?center:point.copy(pos).add(f.vel)
 const yaw=Math.atan2(pos.x-facing.x,pos.z-facing.z)
 const body=f.model.root
 let diff=Math.atan2(sin(yaw-body.rotation.y),cos(yaw-body.rotation.y))
 body.rotation.y+=diff*(1-Math.exp(-dt*(approach?11:6)))
}

