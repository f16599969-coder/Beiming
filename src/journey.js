import * as T from 'three'
import {buildShips} from './ships'
import {buildAbyss} from './abyss'
import {buildBell} from './bell'
import {clamp,lerp} from './ocean'
const tau=Math.PI*2
function carp(scene,api){
 const group=new T.Group();scene.add(group)
 const bronze=new T.MeshPhongMaterial({color:0x97673b,specular:0xedc880,shininess:43})
 const jade=new T.MeshPhongMaterial({color:0x205666,specular:0x7dcbc2,shininess:29})
 const lamp=new T.MeshBasicMaterial({color:new T.Color(2.9,1.31,.32)})
 const obsidian=new T.MeshStandardMaterial({color:0x38484b})
 const mesh=(g,m,y)=>{let obj=new T.Mesh(g,m);group.add(obj);obj.position.y=y;obj.receiveShadow=true;return obj}
 const o=new T.Object3D()
 function pattern(g,m,n,fn){
  const z=new T.InstancedMesh(g,m,n);for(let i=0;i<n;i++){
    let a=i*tau/n;o.position.setScalar(0);o.scale.setScalar(1);o.rotation.set(0,a,0);fn(o,a,i);o.updateMatrix();z.setMatrixAt(i,o.matrix)
  }group.add(z);z.castShadow=z.receiveShadow=true;return z
 }
 for(let [r,h,mat] of [[8,.13,obsidian],[7.52,.26,bronze],[7.32,.28,jade],[6.94,.305,obsidian],[3.15,.42,bronze],[2.96,.44,jade]])mesh(new T.CylinderGeometry(r,r,h,96),mat,h/2)
 api.box(0,0,13,13,0,.23)
 for(let [r,y] of [[7.4,.275],[6.2,.318],[3.3,.32],[4.93,.32],[2.7,.45],[10,.024],[13,.024]]){
   mesh(new T.TorusGeometry(r,.026,5,127),lamp,y).rotation.x=Math.PI*.5
 }
 pattern(new T.BoxGeometry(.05,.02,1),bronze,128,(o,a,i)=>{o.position.set(Math.sin(a)*5.53,.325,Math.cos(a)*5.53);o.scale.z=i%4?.48:1.05})
 for(let [i,r] of [1.22,.72].entries()){
  pattern(new T.SphereGeometry(1,12,9),i?bronze:jade,12,(o,a,j)=>{let b=a+i*.26;o.position.set(Math.sin(b)*r,.7+i*.38,Math.cos(b)*r);o.scale.set(.38,.22,1.25);o.rotation.set(-.52-.39*i,b,0,'YXZ')})
 }
 api.box(0,0,2.95,2.95,0,1.72)
 const pearl=mesh(new T.SphereGeometry(.57,32,24),lamp,3.4)
 const hoops=[]
 for(let i=0;i<3;i++)hoops.push(mesh(new T.TorusGeometry(1.02+i*.34,.045,8,96),i===1?lamp:bronze,3.4))
 api.glow(0,3.4,0,7,0xffcf72,.81)
 pattern(new T.CylinderGeometry(.21,.29,3.4,8),jade,12,(o,a,i)=>{
   let b=a+tau/24;o.position.set(Math.sin(b)*11.5,1.67,Math.cos(b)*11.5);api.box(o.position.x,o.position.z,.5,.5,0,3.4);api.glow(o.position.x,3.8,o.position.z,3.3,0xffaa3c,.55)
 })
 pattern(new T.SphereGeometry(.38,16,12),lamp,12,(o,a)=>{let b=a+tau/24;o.position.set(Math.sin(b)*11.5,3.77,Math.cos(b)*11.5);o.scale.y=1.4})
 for(let y of [.35,3.35,4.24])pattern(new T.CylinderGeometry(.53,.67,.25,8),bronze,12,(o,a)=>{let b=a+tau/24;o.position.set(Math.sin(b)*11.5,y,Math.cos(b)*11.5)})
 const geo=new T.InstancedBufferGeometry()
 const fish=[],idx=[]
 for(let [x,y,z] of [[.6,0,0],[.28,.158,.115],[0,.128,.117],[-.37,.034,.026],[-.45,.018,.019]]){
   let j=fish.length/3
   for(let i=0;i<6;i++){let a=i*tau/6;fish.push(x,y*Math.cos(a),z*Math.sin(a))
    if(j){let k=j+i,l=j+(i+1)%6;idx.push(k,k-6,l,l,k-6,l-6)}
   }
 }
 let j=fish.length/3;fish.push(-.35,.02,0,-.72,.23,0,-.61,0,0,-.72,-.23,0,.24,0,0,-.22,-.12,.25,-.11,.01,0,-.22,-.12,-.25)
 idx.push(j,j+1,j+2,j,j+2,j+3,j+4,j+5,j+6,j+4,j+7,j+6)
 geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(fish,3))
 const seeds=new Float32Array(3100*4);for(let i=0;i<seeds.length;i++)seeds[i]=api.rng()
 // With age < 0 the shader gives all fish at or above .225 zero area.
 // Preserve the complete original order for a live fountain and compact
 // only the idle prefix. A fixed attribute capacity also survives warm-up.
 const count=api.mobile?2530:3100,ambient=[]
 for(let j=0;j<count*4;j+=4){
   if(seeds[j]<Math.fround(.225))ambient.push(seeds[j],seeds[j+1],seeds[j+2],seeds[j+3])
 }
 const idle=new Float32Array(ambient),original=seeds.slice(0,idle.length)
 const seedAttribute=new T.InstancedBufferAttribute(seeds,4)
 seeds.set(idle)
 geo.setAttribute('seed',seedAttribute);geo.instanceCount=idle.length/4
 let live=false
 let tm={value:0},phase={value:-1},center={value:new T.Vector3()}
 let school=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{uTime:tm,age:phase,origin:center},side:T.DoubleSide,vertexShader:`
 attribute vec4 seed;uniform float uTime,age;uniform vec3 origin; varying vec3 tint;
 void main(){
 float t=uTime;
 float s=seed.x*6.283;
 float j=age-seed.z*4.8;
 float r=1.1+seed.y*4.9;
 float a=s+t*.42;
 vec3 at;
 vec3 f;
 float sc=.125+.35*pow(seed.w,3.);
 if(seed.x<.19){
   float k=floor(seed.z*6.);
   a=t*.086+k*1.047+seed.y*.52;
   float rad=85.+seed.w*13.+k*6.;
   at=vec3(cos(a)*rad,53.+sin(s*10.)*6.+k*5.,sin(a)*rad);
   f=vec3(-sin(a),0.,cos(a));sc=(.48+seed.w*1.16)*smoothstep(6.,22.,distance(at,cameraPosition));
   tint=mix(vec3(.009,.085,.12),vec3(.13,.59,.58),seed.w*.5)*(.69+seed.z*.53);
 }else{
   float waking=smoothstep(0.,3.,j);
   float lift=smoothstep(6.,16.,j);
   a=(seed.z>.5?1.:-1.)*(seed.z*25.+seed.y*.6+seed.w*.6+t*.56+waking*3.+lift*5.);
   float radius=mix(r*.58,2.2+r*1.45,waking)+lift*12.;
   float wave=.58*sin(2.*a+seed.y*3.+t);
   at=vec3(radius*cos(a),.4+waking*(1.5+seed.y*4.+wave)+lift*95.,radius*sin(a))+origin*waking*(1.-lift);
   f=normalize((seed.z>.5?1.:-1.)*vec3(-sin(a),0.,cos(a))+vec3(0.,.23*cos(a*2.)+lift*1.6,0.));
   sc*=waking*(1.-smoothstep(14.,16.,j))*smoothstep(2.,5.,distance(at,cameraPosition));
   if(seed.x<.225&&j<0.){at.y=2.6+sin(t+s+seed.z*9.)*1.2;sc=.31;}
   tint=mix(vec3(.06,1.22,1.68),vec3(3.3,.89,.071),step(.36,seed.y))*(.45+.5*seed.w);
 }
 vec3 local=position;
 local.z+=sin(local.x*4.+seed.w*84.+t*8.)*.22*max(0.,-local.x);
 vec3 side=normalize(cross(f,vec3(0,1,0)));
 at+=mat3(f,cross(side,f),side)*local*sc;
 gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
 tint*=.56+position.y*2.4+position.x*.65;
 if(position.x<-.35)tint+=vec3(.17,.084,.012);
 if(position.x>.2&&position.y>.035)tint+=vec3(.31,.21,.039);
 if(position.x<0.&&position.y<-.11)tint+=vec3(.12,.21,.21);
 }`,fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'}))
 school.frustumCulled=false;scene.add(school)
 return function(t,age,p){
   if(live!==(age>=0)){
     live=age>=0
     seeds.set(live?original:idle)
     seedAttribute.needsUpdate=true
     geo.instanceCount=live?count:idle.length/4
   }
   tm.value=t;phase.value=age;center.value.set(p.x,0,p.z).clampLength(0,6.2)
   let e=age>0?Math.sin(clamp(age/21)*Math.PI):0
   pearl.position.y=3.44+.26*Math.sin(t*1.7)+e*6
   for(let i=0;i<3;i++){let h=hoops[i];h.rotation.set(t*.56+i,t*.2+i*1.8,t*.35);h.position.y=pearl.position.y;h.scale.setScalar(1+e*2.2)}
 }
}
export function journey(scene,api){
 const ships=buildShips(scene,api),pit=buildAbyss(scene,api),bell=buildBell(scene,api),schools=carp(scene,api)
 const boat=ships.boat,home=new T.Vector3(-65,3.1,0),target=bell.target
 boat.position.copy(home);scene.add(boat)
 const deck=new T.Group();scene.add(deck)
 const wood=new T.MeshPhongMaterial({color:0x633d30}),brass=new T.MeshPhongMaterial({color:0xe7a443}),post=new T.MeshPhongMaterial({color:0x23353a})
 const batches=new Map()
 function box(m,x,y,z,w,h,d,solid=false){
   if(!batches.has(m))batches.set(m,[])
   batches.get(m).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
   if(solid)api.box(x,z,w,d,y-h/2,y+h/2)
 }
 for(let i=0;i<18;i++){let h=(i+1)*3.1/18
   box(wood,-50.25-i*.5,h-.13,0,.505,.26,5.4,true)
   box(brass,-50.024-i*.5,h,.0,.039,.025,5.36)
 }
 for(let j=0;j<7;j++){box(wood,-59.25-j*.5,2.97,0,.498,.26,5.4,true)}
 for(let s of [-1,1])for(let i=0;i<6;i++){
   let x=-50.4-i*2.24,y=3.1*clamp((i*2.24+.5)/9)
   box(post,x,(y+1)/2,2.5*s,.28,y+1,.28,true)
   box(brass,x,y+1.08,2.5*s,.39,.16,.39)
   api.glow(x,y+1.26,2.5*s,1.8,0xffae56,.58)
 }
 for(let [m,list] of batches){let inst=new T.InstancedMesh(new T.BoxGeometry(),m,list.length);list.forEach((u,i)=>inst.setMatrixAt(i,u));inst.castShadow=inst.receiveShadow=true;deck.add(inst)}
 const board=api.box(-65,0,5.2,12,2.79,3.1)
 const mast=api.box(-65,4.25,.5,.5,3.1,12.4)
 const hull=api.box(-65,0,4.4,10,.3,2.8)
 const curve=new T.CatmullRomCurve3([home,new T.Vector3(-65,23,-1),new T.Vector3(-65,49,-32),new T.Vector3(-29,58,-67),new T.Vector3(12,51,-59),new T.Vector3(31,41,-19),new T.Vector3(21,34,13),new T.Vector3(-24,31,31),new T.Vector3(-62,33,19),new T.Vector3(-65,23,0),home])
 let flight=-100,ring=-100,fountain=-100,chasm=-100,fly=false
 let paintedAt=-Infinity,paintedShore=false
 const adj=new T.Vector3()
 const smooth=x=>(x=clamp(x),x*x*(3-2*x))
 const self={boat,target,call:0,flying:false,get ages(){return {flight,ring,fountain,chasm}},
 reset(){fly=self.flying=false;flight=ring=fountain=chasm=-100;boat.position.copy(home);boat.rotation.set(0,0,0);board.max=3.1;board.min=2.79;mast.max=12.4;hull.max=2.8},
 step(t,dt,p,play,say,rot){
  let out=null
  const dist=(x,z)=>Math.hypot(p.x-x,p.z-z)
  if(dist(0,0)<10.6&&p.y<3&&t-fountain>24){
   fountain=t;play('fish',p);say('万鲤入海')
  }
  if(dist(0,-82)<5.8&&p.y< -7&&t-chasm>17){
   chasm=t;play('abyss',p);say('俯身望向深渊',3.2)
  }
  if(api.ruin?.bellActive!==false&&Math.abs(p.y-target.y)<2&&dist(65,-.3)<7.9&&t-ring>22){
   out={label:'敲响古钟',action:()=>{ring=t;play('bell',target);say('面向北方，望向栏杆外',5.5)}}
  }
  let since=t-ring
  if(since>=2&&since-dt<2)play('kun',adj.copy(target).add(new T.Vector3(0,8,-12)))
  self.call=smooth(since/7)*(1-smooth((since-14)/7))
  // The ferry is a moving floor. Preserve the rider's ability to turn and switch camera.
  if(!fly&&Math.abs(p.z)<2.7&&p.x< -60&&p.x> -67.8&&Math.abs(p.y-3.1)<.65){
    out={label:'乘舟入云',action:()=>{flight=t;fly=self.flying=true;hull.max=mast.max=board.min=board.max=-40;play('ship',home);say('云游天海　可自由环顾')}}
  }
  if(fly){
    let a=clamp((t-flight)/42),q=a-Math.sin(a*tau)*.089
    curve.getPointAt(q,boat.position)
    const v=curve.getTangentAt(q,adj),turn=-Math.atan2(v.x,-v.z),u=smooth(a/.075)*(1-smooth((a-.90)/.10))
    let prev=boat.rotation.y
    boat.rotation.set(0,Math.atan2(Math.sin(turn),Math.cos(turn))*u,.041*u*Math.sin(t*1.8),'YXZ')
    p.copy(boat.position);p.z+=.38*Math.cos(boat.rotation.y);p.x+=.38*Math.sin(boat.rotation.y)
    let d=boat.rotation.y-prev
    out={turnDelta:Math.atan2(Math.sin(d),Math.cos(d)),label:'提前返航',action:()=>{flight=t-42}}
    if(a>=1){self.resetBoat();play('ship',home);p.set(-61.18,3.1,0);say('已靠岸');out={turn:-Math.PI/2}}
    else if(a<.003){out.turn=0}
  }
  return out
 },present(t,p,shore,wreck){
  // Called after camera culling. These poses use the same absolute world
  // clock as step(), so a hidden region needs no catch-up simulation.
  if(!shore&&!wreck||paintedAt===t&&(!shore||paintedShore))return
  paintedAt=t;paintedShore=shore
  ships.update(t,fly?1:0,shore)
  if(!shore)return
  schools(t,t-fountain>=22?-1:t-fountain,p)
  bell.update(t,Math.exp(-(t-ring)*.31));pit.update(t,smooth((t-chasm)/2)*(1-smooth((t-chasm-9)/6)))
 },resetBoat(){fly=self.flying=false;boat.position.copy(home);boat.rotation.set(0,0,0);board.min=2.79;board.max=3.1;mast.max=12.4;hull.max=2.8}}
 return self
}
