import * as T from 'three'
import {starIsles} from './starIsles'
import {starGuide} from './starGuide'
import {dragonGate} from './dragonGate'
import {TOP} from './tide'
import {scans,grain} from './scans'

const {PI,cos,sin}=Math,H=.5*PI,TAU=PI*2
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const G=(parent,x=0,y=0,z=0)=>{
 const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
}
const M=(parent,g,m,x=0,y=0,z=0)=>{
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
}
const bright=(r,g,b)=>new T.MeshBasicMaterial({color:new T.Color(r,g,b)})
const tube=(parent,r,w,m,x=0,y=0,z=0)=>M(parent,new T.TorusGeometry(r,w,6,100),m,x,y,z)
// Each orbit spins about one pivot. Keep the original orbits and ticks but
// submit all gems of equal material in local coordinates at once.
function gatherBeads(parent,geometry){
 const batches=new Map()
 for(const o of [...parent.children]){
   if(o.geometry!==geometry||o.isInstancedMesh)continue
   const list=batches.get(o.material)||[]
   o.updateMatrix();list.push(o.matrix);parent.remove(o);batches.set(o.material,list)
 }
 for(const [mat,list] of batches){
   const merged=new T.InstancedMesh(geometry,mat,list.length)
   merged.name='星盘 · 镶珠'
   list.forEach((matrix,i)=>merged.setMatrixAt(i,matrix))
   merged.computeBoundingSphere();parent.add(merged)
 }
}

// The observation dial borrows its colour from the same sky shader. Turning
// the instrument changes the sky, object lighting and reflected water together.
function instrument(root,api,env){
 const brass=grain(new T.MeshStandardMaterial({...scans.bronze,color:0xfff0d4,metalness:.44,normalScale:new T.Vector2(.35,.35),roughness:.31,emissive:0x71391b,emissiveIntensity:.41}))
 const green=grain(new T.MeshStandardMaterial({...scans.bronze,color:0x48d9ee,normalScale:new T.Vector2(.65,.65),metalness:.27,roughness:.36}))
 const light=bright(3.91,1.82,.36),cyan=bright(.24,3.24,3.61)
 const bead=new T.OctahedronGeometry(1),orb=new T.SphereGeometry(1,16,12)
 const hub=G(root,0,397,-46),rings=[]
 const hand=new T.Object3D()
 const frame=G(hub);frame.rotation.y=.18
 tube(frame,12.32,.28,green);tube(frame,12.6,.096,brass)
 tube(frame,11.93,.124,brass);tube(frame,12.32,.057,light,0,0,.287)
 const marks=new T.InstancedMesh(new T.BoxGeometry(),brass,144)
 for(let j=0;j<144;j++){
   const a=TAU*j/144
   hand.position.set(12.34*sin(a),12.34*cos(a),0)
   hand.rotation.set(0,0,-a);hand.scale.set(j%6===0?.227:.09,j%6===0?1.54:.77,.35)
   hand.updateMatrix();marks.setMatrixAt(j,hand.matrix)
   if(j%12===0){
     const item=M(frame,bead,cyan,sin(a)*12.33,cos(a)*12.33,.37)
     item.scale.set(.274,.724,.315);item.rotation.z=-a
   }
 }
 frame.add(marks)
 gatherBeads(frame,bead)
 for(let j=0;j<3;j++){
   const o=G(hub),r=10.8-1.984*j
   rings.push(o)
   tube(o,r,.204,brass)
   tube(o,r+.28,.045,j===1?cyan:light)
   tube(o,r-.29,.051,green)
   for(let n=0;n<9;n++){
     let a=n/9*TAU
     const m=M(o,n?bead:orb,n?(j===1?cyan:light):green,r*cos(a),r*sin(a))
     m.scale.setScalar(n?(n%3?.119:.369):.93)
     if(!n){
        tube(o,1.01,.041,light,r).rotation.x=.94
        tube(o,1.35,.024,brass,r).rotation.x=.94
     }
   }
   gatherBeads(o,bead)
 }
 for(let j=0;j<5;j++){
   const d=G(root,0,382.907+.066*j,-46)
   tube(d,4.12+1.49*j,.067,j%2?brass:light).rotation.x=H
 }
 const core=new T.Mesh(new T.SphereGeometry(4.74,56,38),new T.ShaderMaterial({
   uniforms:env.fields,
   vertexShader:`varying vec3 n,p,w;
   void main(){
     n=normal;p=position;w=(modelMatrix*vec4(p,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
   }`,
   fragmentShader:`uniform sampler2D foam;uniform float clockSea,ascension;
   varying vec3 n,p,w;
   void main(){
     vec3 N=normalize(n),V=normalize(cameraPosition-w);
     vec2 q=(p.xy+p.z*vec2(.487,.179))*.061;
     float t=clockSea*.027;
     vec4 a=texture2D(foam,q+vec2(t*.196,-t));
     vec4 b=texture2D(foam,q*2.17+.22*a.gb-t*.4);
     float r=1.-abs(dot(N,V));
     float hot=pow(max(0.,1.-abs(.57-.46*b.g-.7*a.g)*6.),4.);
     vec3 base=mix(vec3(.13,.28,.29),vec3(.019,.07,.218),ascension);
     vec3 light=mix(vec3(1.5,.618,.162),vec3(.04,1.06,1.52),ascension);
     vec3 c=base*(.32+1.47*r)+light*(1.39*pow(a.g,3.)+hot+pow(r,3.)*3.2);
     c+=vec3(.5,.76,.86)*pow(max(0.,1.-8.*abs(.79-b.b)),5.)*hot;
     gl_FragColor=vec4(c,1.);
   }`}))
 hub.add(core)
 // Suspended coronal light. Distance is evaluated in view units so it
 // remains soft when a first-person camera flies through the orbits.
 const halo=M(hub,new T.PlaneGeometry(33,33),new T.ShaderMaterial({...additive,uniforms:env.fields,
  vertexShader:`varying vec2 v;
    void main(){v=uv;vec4 pos=modelViewMatrix*vec4(0.,0.,0.,1.);pos.xy+=position.xy;
    gl_Position=projectionMatrix*pos;}`,
  fragmentShader:`uniform float ascension,clockSea;varying vec2 v;
  void main(){
    vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x);
    float ray=.36+.24*cos(a*7.+clockSea*.43)+.15*sin(a*11.-clockSea*.42);
    float q=.47*exp(-abs(r-.288)*24.)+(ray*.48+.105)*pow(max(0.,1.-r),2.);
    q+=.134*pow(max(0.,1.-2.*abs(p.y)),16.)*pow(max(0.,1.-abs(p.x)),2.);
    gl_FragColor=vec4(mix(vec3(2.83,.86,.19),vec3(.113,1.39,2.14),ascension),q);
  }`}))
 halo.renderOrder=4
 return (t,phase,pulse)=>{
   for(let j=0;j<3;j++){
     const o=rings[j]
     o.rotation.set(.52+j*.71+.4*cos(phase*.58+j),phase*(j%2?-.61:.49)+j*1.72,phase*.61+j*.83)
   }
   core.scale.setScalar(1+.031*sin(t*1.63)+.194*pulse)
   frame.rotation.z=.47*phase
 }
}
// Silvery streams break up and evaporate before reaching the water.
function veils(parent,env,api){
 const g=new T.PlaneGeometry(1,1,7,api.mobile?28:48)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:env.fields,
   vertexShader:`
    varying vec2 sheet;varying float seed;
    uniform float clockSea;
    void main(){
     sheet=uv;seed=instanceMatrix[3].x*.2;
     float f=1.-uv.y;
     float time=clockSea*1.2+seed;
     float fall=max(0.,(f-.116)/.884);
     float edge=sin(uv.x*13.+seed);
     float shoulder=sin(3.14159*min(1.,9.2*f));
     vec3 p=vec3(uv.x-.5,0.,0.);
     p.y=-pow(fall,1.88)-fall*.006+.0015+.00063*edge;
     p.x*=.95+.28*shoulder+.38*fall+.25*sin(fall*3.8+.38*time)*fall;
     p.x+=fall*fall*(.74*sin(3.9*fall+seed)+.28*cos(fall*8.+time));
     p.z=-.98+1.026*smoothstep(0.,.126,f)+1.57*fall+.1*edge+.036*sin(f*39.-time*4.6);
     p.z+=fall*.45*sin(7.*fall+seed+time*.8);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec2 sheet;varying float seed;
    uniform sampler2D foam;uniform float clockSea,ascension;
    void main(){
      vec2 st=sheet;
      float f=1.-st.y;
      vec2 q=st+vec2(seed,clockSea*.257+seed*.11);
      vec4 noise=texture2D(foam,q*vec2(2.46,.49));
      vec4 froth=texture2D(foam,q*vec2(.77,2.1)+noise.ag*.055);
      vec4 stria=texture2D(foam,q*vec2(7.77,.65)+froth.br*.063);
      float edge=abs(st.x-.5+.135*(noise.g-.5)+.036*sin(8.*st.y+clockSea));
      float profile=1.-smoothstep(.27,.48,edge+.19*(froth.r-.5));
      float breakup=smoothstep(.13,.47,st.y+.4*(noise.g-.55)+.17*(stria.b-.5));
      float density=smoothstep(.32,.83,.59*noise.g+.22*froth.g+.19*stria.g);
      float spray=pow(max(0.,1.-abs(f-.14)*9.5),2.);
      float pierce=smoothstep(.59,.75,stria.g);
      float fade=smoothstep(.01,.07,f);
      vec3 river=mix(vec3(.088,.36,.36),vec3(.54,.82,.97),density);
      river+=vec3(.89,.76,.57)*(spray*.83+pierce*.24);
      river*=mix(vec3(1.,1.,1.),vec3(.27,.76,1.05),ascension);
      gl_FragColor=vec4(river,profile*fade*breakup*(.38+.46*density+.115*pierce));
    }`
 })
 const falls=api.starWater
 const mesh=new T.InstancedMesh(g,mat,falls.length*3),o=new T.Object3D()
 mesh.name='悬泉 · 飞练';mesh.frustumCulled=false;mesh.count=0;parent.add(mesh)
 for(let [x,y,z,w,h,a] of falls){
   for(const i of [-1,0,1]){
     const l=i*w*.36,sw=i?w*.24:w*.79
     o.position.set(x+cos(a)*l,y,z-sin(a)*l)
     o.rotation.y=a+i*.24
     o.scale.set(sw,h*(1+i*.145),w*(i?.82:1.1))
     o.updateMatrix();mesh.setMatrixAt(mesh.count++,o.matrix)
   }
 }
}
// One instanced ribbon draw for a shower of stars. The burst starts at
// the observatory, then the trail of each star follows its own direction.
function shower(parent,env,mobile){
 const n=mobile?146:428,g=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1)
 g.setAttribute('position',plane.attributes.position);g.setAttribute('uv',plane.attributes.uv);g.setIndex(plane.index)
 const params=[]
 for(let i=0;i<n;i++)params.push(i*.61803399%1,i*.41421356%1,i*.278098%1,i*.74789%1)
 g.setAttribute('path',new T.InstancedBufferAttribute(new Float32Array(params),4));g.instanceCount=n
 const epoch={value:-23}
 const m=new T.ShaderMaterial({...additive,uniforms:{...env.fields,epoch},side:T.DoubleSide,
  vertexShader:`attribute vec4 path;varying vec3 tint;varying vec2 v;
   uniform float clockSea,epoch;
   void main(){
     v=uv;
     float age=clockSea-epoch;
     float u=fract(.14*age+path.y);
     float pyro=1.-smoothstep(.81,3.8,age);
     u=mix(u,clamp((age-path.z*.33)*(.27+.28*path.y),0.,1.),pyro);
     float a=path.x*6.283185;
     vec3 d=vec3(sin(a),path.w*2.6-.81,cos(a));
     vec3 velocity=mix(vec3(-.79,-1.,.114),d,pyro);
     vec3 origin=vec3(-220.+path.w*512.,104.,-282.+410.*path.z);
     vec3 p=mix(origin,vec3(0.),pyro)+vec3(0.,397.,-46.)+u*velocity*(78.+path.z*139.);
     vec4 dest=viewMatrix*vec4(p,1.);
     vec2 dir=normalize((viewMatrix*vec4(velocity,0.)).xy+vec2(.00001,0.));
     dest.xy+=dir*(uv.y-1.)*(6.+17.*path.w)+vec2(-dir.y,dir.x)*(uv.x-.5)*(.21+.53*path.y);
     gl_Position=projectionMatrix*dest;
     tint=mix(vec3(.13,2.16,2.86),vec3(4.84,1.94,.37),step(.36,path.w))*sin(u*3.14159);
   }`,
   fragmentShader:`varying vec3 tint;varying vec2 v;
   void main(){float f=pow(max(0.,1.-2.*abs(v.x-.5)),2.)*pow(v.y,2.);gl_FragColor=vec4(tint*(1.+3.*pow(v.y,28.)),f);}`})
 const o=M(parent,g,m);o.frustumCulled=false
 return epoch
}

function stream(root,env,api){
 const shrine=G(root,0,TOP+.27,77)
 const gold=bright(3.14,1.08,.198),blue=bright(.161,2.29,2.88)
 const gem=new T.OctahedronGeometry(1)
 const base=G(shrine)
 for(const r of [6.22,6.52,12.35])tube(base,r,.06,r<6.4?blue:gold).rotation.x=H
 for(let j=0;j<12;j++){
   const a=TAU*j/12
   const o=M(base,gem,j%3?gold:blue,6.47*cos(a),.156,6.47*sin(a))
   o.scale.set(.337,.469,1.38);o.rotation.y=H-a
 }
 gatherBeads(base,gem)
 const circles=[]
 for(let i=0;i<3;i++){
   const o=G(shrine,0,6.81+34*i,0)
   tube(o,6+i,.061,blue);tube(o,6.25+i,.029,gold)
   circles.push(o)
 }
 const wake={value:0}
 const shader=new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms:{...env.fields,wake},
   vertexShader:`varying vec2 v;uniform float clockSea;
    void main(){
      vec3 p=position;v=uv;
      float angle=sin(uv.y*10.-clockSea*.73)*.19;
      p.xz*=1.+.14*sin(clockSea*1.07+uv.y*23.)+angle;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec2 v;uniform float wake,clockSea;uniform sampler2D foam;
    void main(){
      vec2 q=vec2(v.x*2.+v.y*2.1-clockSea*.41,v.y-clockSea*.163);
      vec4 n=texture2D(foam,q*vec2(1.,.67));
      float fade=(1.-smoothstep(.63,1.,v.y))*(.82+.18*sin(21.*v.y-clockSea*4.));
      float wave=cos(6.283*(q.x*1.5+.102*n.g));
      float twist=pow(max(0.,wave),38.);
      float tail=pow(max(.0,1.-abs(v.y-fract(clockSea*.367))),18.);
      vec3 col=mix(vec3(.17,.98,1.48),vec3(2.49,1.17,.3),twist);
      // A vertical launch puts the front and back of the column on the
      // same sight line. Keep its centre dim enough to read the rider.
      float side=gl_FrontFacing?1.:.54;
      gl_FragColor=vec4(col,side*fade*(.013+.137*twist+.132*tail+.079*pow(n.g,3.))*(.63+wake*.69));
    }`})
 const shell=M(shrine,new T.CylinderGeometry(12,5.4,130,48,56,true),shader,0,64.7,0)
 const count=api.mobile?44:124,shoal=new T.InstancedMesh(gem,blue,count),o=new T.Object3D()
 shrine.add(shoal)
 shoal.boundingSphere=new T.Sphere(new T.Vector3(0,54.5,0),58)
 return (t,dt,flowing,p)=>{
   wake.value+=((flowing?1:0)-wake.value)*(1-Math.exp(-dt*5))
   base.rotation.y=.261*t
   for(let i=0;i<3;i++){
     const r=circles[i];r.rotation.x=H+.1*sin(t*.58+i)
     r.rotation.z=.123*cos(t*.497+i);r.position.y=6.56+i*34+sin(t*2-i)*.82
   }
   shell.rotation.y=-.25*t
   shoal.visible=p.distanceToSquared(shrine.position)<(api.mobile?36000:70000)
   if(!shoal.visible)return
   for(let i=0;i<count;i++){
     const f=(i*.618+t*.118)%1,a=2.41*i-t*1.38,r=6.76+2*sin(a*.5+i)+f*3
     const s=.19*Math.sin(f*PI)
     o.position.set(r*cos(a),f*109,r*sin(a));o.rotation.set(.43,-a,.46)
     o.scale.set(s*.44,s*2.36,s*.49);o.updateMatrix();shoal.setMatrixAt(i,o.matrix)
   }
   shoal.instanceMatrix.needsUpdate=true
 }
}
export function makeAstral(scene,api,env,world){
 const root=G(scene),court=G(root),stars=G(root)
 root.name='云外 · 天外星阙';root.visible=false
 starIsles(court,api,env,world)
 const gate=dragonGate(root,api,env,world),guide=starGuide(root,api,env)
 veils(court,env,api)
 const turn=instrument(court,api,env),epoch=shower(stars,env,api.mobile)
 const lift=stream(root,env,api)
 let phase=0,night=false,pulse=0
 const mix=env.fields.ascension
 function reset(){
   guide.reset();mix.value=0;epoch.value=-28;night=false;pulse=0;root.visible=false
 }
 return {root,reset,gate,get active(){return night},
   update(t,dt,p,say,play,flowing,start){
     root.visible=p.y>233&&p.y<1210
     if(!root.visible){if(night||mix.value)reset();else guide.reset();return}
     let d=Math.hypot(p.x,p.z+46)
     pulse*=Math.exp(-dt*1.58)
     phase+=dt*(.423+2.19*pulse)*(night?-1:1)
     mix.value+=((night?1:0)-mix.value)*(1-Math.exp(-dt*1.39))
     stars.visible=night||t-epoch.value<3.56
     turn(t,phase,pulse);lift(t,dt,flowing,p)
     const jewel=gate.update(t,dt,p,say,play),route=guide(t,dt,p,say,play)
     if(jewel||route)return jewel||route
     if(d<18.7&&p.y>379&&p.y<411)return {label:night?'拨回晨光':'拨动浑天仪',action(){
       night=!night;epoch.value=t;pulse=1
       play('dial');play(night?'clearTrial':'chime')
       say(night?'星河倒涌，万籁归夜':'金乌复升，云海再明',3)
     }}
     if(Math.hypot(p.x,p.z-77)<19.5&&p.y>=TOP-.13&&p.y<282&&!flowing)return {label:'乘风上九霄',action(){
       start();play('ascend')
       say(api.mobile?'向前飞入星阙，点下降可离开上升气流':'W 飞向星阙　C 离开上升气流',3.2)
     }}
   }}
}
