import {tr} from './enEvents.js'
import * as T from 'three'
import {eclipseCrown} from './eclipseCrown'
import {vertexWeights} from './archonRig'
import {read} from './regalia'
import {scans} from './scans'

const clock={value:0},o=new T.Object3D()
function skin(kind,count,root,nimbus){
 const {p,n,uv,idx,material}=read(kind),lord=kind==='archon'
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(name,new T.BufferAttribute(data,size))
 g.setIndex(new T.BufferAttribute(idx,1))
 const states=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('summon',states)
 if(lord)g.setAttribute('joint',new T.BufferAttribute(vertexWeights(p),4))
 const mat=new T.MeshStandardMaterial({...material,side:T.FrontSide,roughness:lord?.68:.76,metalness:lord?.28:.13})
 mat.customProgramCacheKey=()=>kind+'-shroud'
 mat.onBeforeCompile=s=>{
   s.uniforms.soul=clock
   if(lord){
     const {joints}=nimbus
     Object.assign(s.uniforms,{cinderPlate:{value:scans.bronze.map},lordHead:{value:joints.head.matrix},
       lordSword:{value:joints.sword.matrix},lordPalm:{value:joints.palm.matrix}})
     s.vertexShader='attribute vec4 joint;uniform mat4 lordHead,lordSword,lordPalm;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
       #include <beginnormal_vertex>
       mat3 metalBone=mat3(lordHead)*joint.x+mat3(lordSword)*joint.y+mat3(lordPalm)*joint.z;
       float fixedBone=1.-dot(joint.xyz,vec3(1.));
       objectNormal=normalize(objectNormal*fixedBone+metalBone*objectNormal);
     `)
   }
   s.vertexShader='attribute vec4 summon;uniform float soul;varying vec4 wound;varying vec3 seedP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    wound=summon;seedP=position;
    float t=soul+summon.x;
    ${lord?`
    // A single set of rigid joint transforms drives skin and accessories.
    transformed=position*fixedBone+metalBone*position+lordHead[3].xyz*joint.x
      +lordSword[3].xyz*joint.y+lordPalm[3].xyz*joint.z;
    float wing=joint.w;
    float sweep=.73*sin(2.76*t-1.4*abs(position.x))+.24*summon.w;
    transformed.x*=1.+wing*(.08+.14*summon.z-.079*summon.w);
    transformed.z+=wing*(.16*sweep-.091);
    transformed.y+=wing*(.064*sin(2.76*t+.79)+.086*summon.w);
    float cloth=(1.-smoothstep(-.82,-.08,position.y))*smoothstep(.05,.14,-position.z);
    transformed.z+=cloth*.083*sin(4.4*t+13.*position.y+4.*position.x);
    transformed.x+=cloth*.059*sin(3.3*t+7.*position.y);
    `:`
    transformed.z+=smoothstep(.06,.8,position.z)*.11*summon.w;
    transformed.x*=1.+summon.z*.24*smoothstep(.11,.85,position.y);
    transformed.y+=smoothstep(.21,.72,position.y)*(.22*summon.z+.03*cos(t*3.4));
    transformed.y+=.046*sin(5.*t+position.z*3.)*(1.-smoothstep(-.58,-.21,position.y));
    `}
   `)
   s.fragmentShader='uniform sampler2D cinderPlate;uniform float soul;varying vec4 wound;varying vec3 seedP;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float shade=dot(diffuseColor.rgb,vec3(.23,.63,.14));
    float ruby=smoothstep(.023,.22,diffuseColor.r-diffuseColor.g*1.49);
    float vein=1.-abs(sin(seedP.y*51.+cos(seedP.z*22.)+seedP.x*13.+soul*.35));
    float glow=pow(vein,16.)*.2;
    ${lord?`
    // Follow the apertures and the hot fissures of the original armour.
    // All markings use undeformed coordinates and cannot slide off the mask.
    float x=abs(seedP.x),y=seedP.y;
    float front=smoothstep(.06,.148,seedP.z);
    float build=wound.w+.45*wound.z;
    vec3 alloy=texture2D(cinderPlate,seedP.xy*2.8+seedP.zz*.415).rgb;
    float bronzeTrim=smoothstep(.006,.066,diffuseColor.r-1.19*diffuseColor.g);
    diffuseColor.rgb=diffuseColor.rgb*vec3(1.84,1.96,2.18)+alloy*vec3(.089,.079,.117);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.395,.331,.438);
    totalEmissiveRadiance+=vec3(2.76,.324,.028)*(ruby*.37+bronzeTrim*.244)*(.46+build);
    vec2 socket=vec2(x-.0255,y-.574-(x-.0255)*.484);
    float gaze=length(socket*vec2(56.,148.));
    float eyes=(1.-smoothstep(.21,1.09,gaze))*front;
    float coal=front/(1.+gaze*gaze*1.11);
    float blink=.82+.22*cos(soul*4.6);
    totalEmissiveRadiance+=(eyes*vec3(6.1,2.45,.57)+coal*vec3(4.53,.23,.025))*(blink+build*2.);
    // Warm screen-space contrast is concentrated on the sockets.
    float etched=pow(vein,19.)*smoothstep(.19,.34,x)*smoothstep(-.41,.18,y);
    float throat=1.-smoothstep(.01,.16,abs(y-.33)+.57*x);
    totalEmissiveRadiance+=vec3(.96,.151,.026)*(etched*(.13+build*.68)+throat*.31*front);
    `:`
    vec2 hollow=vec2(abs(seedP.x)-.244,seedP.y+.167-(abs(seedP.x)-.244)*.22);
    float depthEye=length(hollow*vec2(13.4,18.9));
    float iris=(.81/(1.+depthEye*depthEye*1.95)+1.-smoothstep(.12,.56,depthEye))*smoothstep(-.03,.119,seedP.z);
    totalEmissiveRadiance+=mix(vec3(.16,1.3,2.44),vec3(2.72,.41,.039),wound.z)*iris*(.91+1.39*wound.w);
    diffuseColor.rgb=mix(vec3(.94,.88,1.04),vec3(.41,.23,.27),wound.z)*shade;
    totalEmissiveRadiance+=vec3(1.35,.102,.015)*wound.z*(glow+wound.w*.17);
    totalEmissiveRadiance+=mix(vec3(.21,.045,.57),vec3(.86,.049,.24),wound.z)*(.29+glow+.85*wound.w)*(1.-smoothstep(.013,.14,shade));
    `}
    totalEmissiveRadiance+=vec3(1.28,.38,.095)*wound.y;
   `).replace('#include <opaque_fragment>',`
     float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
     outgoingLight+=rim*${lord?'vec3(.33,.104,.048)':'vec3(.35,.16,.79)'}*(.49+wound.w+.34*wound.z);
     #include <opaque_fragment>
   `)
   if(lord)nimbus.burn(s)
 }
 const m=new T.InstancedMesh(g,mat,count)
 m.name=lord?'蚀曜 · 玄甲':'吞星 · 骨面';m.frustumCulled=false
 m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;root.add(m)
 return {m,states}
}
function tails(root,max,env,lite){
 const g=new T.PlaneGeometry(2,1,lite?3:6,lite?12:19)
 const hue=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('vow',hue)
 const mesh=new T.InstancedMesh(g,new T.ShaderMaterial({
   uniforms:{now:clock,noise:env.fields.foam},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
   vertexShader:`attribute vec4 vow;uniform float now;varying vec4 q;
    void main(){
      float a=vow.x,t=now+a,u=uv.y;
      vec3 local=vec3(position.x*(.46-.38*u),0.,-u*3.2);
      float curl=a+u*2.46+now;
      local.xy+=vec2(cos(curl)*(.56+u*.76),sin(curl)*(.53+u*.43));
      local.y+=.18+u*(.45*sin(u*7.-t*5.4)-1.31);
      local.x+=u*.27*sin(t*3.+u*8.);
      q=vec4(uv,vow.y,vow.z);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(local,1.);
    }`,
   fragmentShader:`varying vec4 q;uniform sampler2D noise;uniform float now;
    void main(){
      float s=texture2D(noise,vec2(.46*q.x,q.y-now*.81)).g;
      float r=abs(q.x-.5+.3*(s-.5));
      float f=pow(max(0.,1.-2.*r),2.1)*(1.-q.y)*smoothstep(0.,.13,q.y);
      vec3 c=mix(vec3(.18,.034,1.19),vec3(1.38,.046,.129),q.z);
      gl_FragColor=vec4(c+vec3(.52,.25,.189)*f,f*(.49+s)*(.96+.48*q.w));
    }`
 }),max)
 mesh.name='魔焰 · 残魂';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=9;root.add(mesh)
 return {mesh,hue}
}
export function outerHost(parent,api,env,foes,count){
 const root=new T.Group();root.name='天外 · 罅隙';root.visible=false;parent.add(root)
 root.userData.primeLighting=true
 const shelter=api.archonCover??=new T.Vector4(0,0,0,0)
 const nimbus=eclipseCrown(root,env,api)
 const mobs=skin('wraith',count,root),boss=skin('archon',1,root,nimbus)
 const fire=tails(root,(count+2)*4,env,api.mobile)
 const band=[]
 for(let i=0;i<=count;i++){
   const chief=i===count
   const bar=document.createElement('div');bar.className='foe exile'
   bar.hidden=true;bar.innerHTML='<i></i>'
   document.getElementById('foes').appendChild(bar)
   const model={root:new T.Object3D(),name:chief?'蚀曜魔君':i%3?'吞星魇':'冥火魇'}
   bar.dataset.name=tr(model.name)
   const f={i:foes.length,slot:i,boss:chief,exile:true,model,bar,active:false,dead:-1,
     pos:model.root.position,vel:new T.Vector3(),from:new T.Vector3(),goal:new T.Vector3(),
     r:chief?5.4:1.46,maxHp:chief?7600:i%3?206:259,hp:0,hurt:0,stun:0,wind:0}
   band.push(f);foes.push(f)
 }
 const screen=new T.Vector3()
 function render(now){
   clock.value=now;nimbus.hide()
   shelter.w=0
   boss.m.count=mobs.m.count=fire.mesh.count=0
   for(const f of band){
     const dying=f.boss?1.52:.57
     if(!f.active&&!(f.dead>=0&&now-f.dead<dying)){f.bar.hidden=true;continue}
     const corpse=!f.active,t=now-f.born
     const emerge=Math.min(1,.067+(f.boss?1.14:1.6)*t),fade=corpse?Math.max(0,1-(now-f.dead)/dying):1
     const ease=emerge*emerge*(3-2*emerge)*(f.boss?1-.29*(1-fade)**3:fade)
     const size=(f.boss?9.35:(f.slot%3?1.28:1.63)*(f.second?1.13:1.))*ease
     const {m,states}=f.boss?boss:mobs
     o.position.copy(f.pos)
     const roll=corpse?(f.boss?.42:1.94)*(1.-fade):f.model.root.rotation.z+(f.boss?.028:.112)*Math.sin(t*2.37+f.slot)
     if(f.boss){
       shelter.set(o.position.x,o.position.y+1.6,o.position.z,emerge*Math.min(1,1.45*fade))
       const draw=f.wind*(1-T.MathUtils.smoothstep(f.wind,.85,1))
       o.position.y+=.145*Math.sin(2.61*t)+.51*draw-(corpse?3.3*(1.-fade)**2:0)
       const cleave=f.act?.kind==='cleave'
       o.rotation.set((f.pitch||0)-draw*(cleave?.16:.083)+(1.-fade)*.63,f.yaw,roll-.063*draw,'YXZ')
     }else o.rotation.set(f.pitch||0,f.yaw,roll,'YXZ')
     o.scale.setScalar(size);o.updateMatrix();m.setMatrixAt(m.count,o.matrix)
     const blood=f.boss?Number(f.hp<=f.maxHp*.5):f.second?1:0
     const rage=f.boss?nimbus.show(f,now,o,blood,fade):blood
     const hit=corpse&&f.boss?f.hurt*fade**9:Math.max(f.hurt,1-ease)
     states.setXYZW(m.count++,f.slot*.53,hit,rage,f.wind)
     if(f.boss){f.bar.hidden=true;continue}
     const n=api.mobile?2:4
     o.scale.multiplyScalar(f.second?1.03:.83);o.updateMatrix()
     for(let j=0;j<n;j++){
       fire.mesh.setMatrixAt(fire.mesh.count,o.matrix)
       fire.hue.setXYZW(fire.mesh.count++,f.slot*2.4+j*6.283/n,blood,f.wind,0)
     }
     if(corpse||f.pos.distanceTo(api.camera.position)>67||emerge<.7){f.bar.hidden=true;continue}
     screen.copy(f.pos);screen.y+=size*1.18;screen.project(api.camera)
     const inside=screen.z>=0&&screen.z<1&&Math.abs(screen.x)<.955&&Math.abs(screen.y)<.915
     f.bar.hidden=!inside
     if(inside){
       f.bar.classList.toggle('alert',f.wind>.02)
       f.bar.style.transform='translate('+Math.round((screen.x+1)*.5*innerWidth)+'px,'+Math.round((1-screen.y)*.5*innerHeight)+'px) translateX(-50%)'
       f.bar.firstChild.style.transform='scaleX('+f.hp/f.maxHp+')'
     }
   }
   root.visible=!!(boss.m.count+mobs.m.count)
   for(const {m,states} of [boss,mobs]){
     m.visible=!!m.count
     if(m.count)m.instanceMatrix.needsUpdate=states.needsUpdate=true
   }
   fire.mesh.visible=fire.mesh.count>0
   if(fire.mesh.visible)fire.mesh.instanceMatrix.needsUpdate=fire.hue.needsUpdate=true
 }
 function hide(){shelter.w=0;root.visible=false;for(const f of band)f.bar.hidden=true}
 return {band,render,hide}
}
