import {hallRuin} from './hallRuin'
import * as T from 'three'
import {palaceArts} from './lacquer'
import {makeRelics} from './relics'
import {roofMesh} from './city'
import {clamp} from './ocean'

const PI=Math.PI,H=PI/2,TAU=PI*2,{abs,sin,cos,hypot}=Math
const ease=x=>(x=clamp(x),x*x*(3-2*x))
const V=(...a)=>new T.Vector3(...a)
const gold=0xd39c4c,bronze=0x8c5223,red=0x922019,blue=0x125164,black=0x1c292e,jade=0x107a76,ivory=0xc9bea2
const within=(x,y,z)=>y>=205.7&&y<220.7&&(
  abs(x)<11.2&&z< -4.8&&z> -31.45||
  abs(x)<27.2&&abs(z+18)<6.67&&y<217.6||
  abs(x)<8.65&&z< -30&&z> -48.5&&y<218.8)

function carpentry(root,env,ruin){
 const cube=new T.BoxGeometry(),post=new T.CylinderGeometry(.5,.5,1,14)
 const globe=new T.SphereGeometry(.5,12,8),rim=new T.TorusGeometry(.5,.012,6,64)
 const vault=roofMesh(20,9,true),roof=roofMesh(20,9)
 const timber=new T.ShaderMaterial({
  uniforms:{...env.fields},side:T.DoubleSide,
  vertexShader:`varying vec3 pointW,n,tint;varying vec2 q;
    void main(){
      pointW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      n=normalize(mat3(modelMatrix*instanceMatrix)*normal);tint=instanceColor;q=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(pointW,1.);
    }`,
  fragmentShader:`uniform sampler2D foam;uniform float clockSea,eclipse;
    varying vec3 pointW,n,tint; varying vec2 q;
    void main(){
      vec3 a=pointW,N=normalize(n);
      vec3 v=normalize(cameraPosition-a);
      vec2 p=vec2(a.x+.72*a.z,a.y+a.z*.34-a.x*.36);
      vec4 noise=texture2D(foam,p*.18);
      float grit=texture2D(foam,p*.73+noise.ga*.013).g;
      float streak=.68+.22*grit+.18*noise.b+.07*sin(62.*p.y+12.*noise.g);
      vec3 key=normalize(vec3(.24,.73,.64));
      float lambert=.39+.57*max(dot(N,key),0.)+.27*abs(N.y);
      float fres=pow(1.-abs(dot(N,v)),3.);
      float h=pow(max(0.,dot(N,normalize(key+v))),24.);
      vec3 col=tint*lambert*streak;
      vec2 zone=vec2(abs(a.x),abs(a.z+18.));
      float lantern=1./(1.+.075*dot(zone-vec2(7.6,7.5),zone-vec2(7.6,7.5))+.027*(a.y-212.)*(a.y-212.));
      float stripe=.5+.5*cos(a.x*1.07+a.z*.59+2.*noise.b+clockSea*.58);
      float wet=pow(stripe,8.)*.11+.17;
      col+=vec3(.014,.078,.092)*(wet+fres*.51)+tint*(.18+.42*wet);
      col+=vec3(.046,.23,.29)*h+vec3(.31,.18,.064)*lantern*(tint.r+fres*.23);
      col+=vec3(.12,.064,.041)*tint.r*pow(.5+.5*sin(a.y*8.+p.x*.65+clockSea*.5),3.);
      float local=smoothstep(204.,207.,a.y)*(1.-smoothstep(218.,224.,a.y))*smoothstep(0.,5.,-a.z);
      float band=smoothstep(0.,1.,fract((a.y+.25)/3.14));
      vec3 radial=a-vec3(0.,212.,-18.);
      float pool=1.-smoothstep(3.,11.,length(radial.xz));
      float shade=.59+.41*lantern+.22*pool+.084*band;
      vec2 marks=vec2(a.x*.37+a.z*.38,a.y*.036);
      float brushed=.65+.33*texture2D(foam,marks+noise.gg*.025).a;
      col*=mix(.74,.27+.49*shade,local)*brushed;
      col+=vec3(.006,.013,.014)*fres;
      // The east chamber catches amber light, the west is lit by the cold dial.
      float wing=smoothstep(11.,15.,abs(a.x))*(1.-smoothstep(216.5,218.,a.y));
      vec3 wash=mix(vec3(.58,.95,1.18),vec3(1.11,.8,.53),step(0.,a.x));
      col*=mix(vec3(1.),wash,wing);
      float onStone=1.-smoothstep(.15,.47,abs(a.y-206.));
      float plinth=length(vec2(abs(a.x)-20.,a.z+18.));
      float altar=length(vec2(a.x,a.z+40.));
      float pillars=length(vec2(abs(a.x)-7.97,min(abs(abs(a.z+18.)-9.54),abs(abs(a.z+18.)-4.68))));
      float shadeDist=min(min(plinth,altar)-2.,pillars-.77);
      col*=1.-.72*onStone*(1.-smoothstep(.1,2.,shadeDist));
      col+=.013*wash*wing*max(0.,1.-abs(a.y-210.)*.25);
      gl_FragColor=vec4(col*(1.-.31*eclipse),1.);
    }`})
 const luminous=new T.MeshBasicMaterial({fog:false,side:T.DoubleSide})
 const shapes={cube,post,globe,rim,vault,roof},batches=new Map(),o=new T.Object3D()
 function put(id,c,x,y,z,w,h,d,ry=0,rx=0,rz=0,gain=0){
  const k=id+(gain?'*':'')
  if(!batches.has(k))batches.set(k,{id,gain,items:[]})
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix()
  batches.get(k).items.push([o.matrix.clone(),new T.Color(c).multiplyScalar(gain||1),ruin.select(x,y,z)])
 }
 const bar=(...args)=>put('cube',...args)
 function done(){
   for(let {id,gain,items} of batches.values()){
    const m=new T.InstancedMesh(shapes[id],gain?luminous:timber,items.length)
    items.forEach(([matrix,tint,owner],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tint);ruin.track(owner,m,i,matrix)})
    root.add(m)
   }
   batches.clear()
 }
 return {put,bar,done}
}

export function palace(parent,api,env){
 const scene=new T.Group();scene.name='海月宫 · 听潮殿';parent.add(scene)
 const ruin=hallRuin(api)
 const {bar,put,done}=carpentry(scene,env,ruin),art=palaceArts()
 const exhibitions=makeRelics(scene,api)
 const orbs=[],veils=[],apertures=[],indicators=[]
 const {box}=ruin
 const solid=(c,x,y,z,w,h,d,angle=0)=>{
  bar(c,x,y,z,w,h,d,angle)
  return box(x,z,w,d,y-h/2,y+h/2,angle)
 }
 const round=(c,x,y,z,r,g=0)=>put('globe',c,x,y,z,r,r,r,0,0,0,g)
 const ring=(c,x,y,z,r,axis=false,ry=0,power=0)=>put('rim',c,x,y,z,r,r,r*.46,ry,axis?-H:0,0,power)
 const plane=new T.PlaneGeometry()
 function panel(owner,map,x,y,z,w,h,ry=0,rx=0,shine=1,clear=false){
  const m=new T.Mesh(plane,new T.MeshBasicMaterial({map,fog:false,side:T.DoubleSide,transparent:clear,depthWrite:!clear,color:new T.Color(shine,shine,shine)}))
  m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.set(rx,ry,0,'YXZ');owner.add(m);if(owner===scene)ruin.select(x,y,z)?.extras.push(m);return m
 }
 function plaque(label,x,y,z,angle,w=4.6){
   bar(black,x,y,z,w+.2,w*.32,.21,angle)
   return panel(scene,art.plaque(label),x+.123*sin(angle),y,z+.123*cos(angle),w,w*.297,angle,0,1.55)
 }
 function lamp(x,y,z,h,tint=0xffa847){
   put('post',bronze,x,y+.5*h,z,.07,h,.07)
   for(let s of [-1,1]){
    put('post',gold,x,y+s*.56,z,.55,.15,.55)
    put('post',red,x,y+s*.47,z,.84,.084,.84)
   }
   put('globe',tint,x,y,z,.81,1.28,.81,0,0,0,2.39)
   put('post',gold,x,y-.97,z,.072,.91,.072)
   round(tint,x,y-1.47,z,.12,2.4)
   for(let j=0;j<6;j++)put('post',bronze,x+.38*cos(j*PI/3),y,z+.38*sin(j*PI/3),.034,.92,.034)
   orbs.push([x,y,z,tint])
 }
 function column(x,z,h,r=.58){
   ruin.start('朱漆柱',x,206+h/2,z,r*2,h,r*2,144)
   put('post',red,x,206+h/2,z,r*2,h,r*2)
   box(x,z,r*1.7,r*1.7,206,206+h)
   for(const [dy,w,b,m] of [[.29,2.88,.53,black],[.59,2.59,.08,gold],[.83,2.38,.37,bronze],[1.12,2.21,.1,gold],[h-1.86,2.12,.15,gold],[h-1.33,2.44,.47,blue],[h-.93,2.63,.12,gold]]){
     put('post',m,x,206+dy,z,w*r,b,w*r)
   }
   for(let j=0;j<3;j++){
    bar(j===1?gold:blue,x,206+h-1.13+j*.39,z,2.17*r+j*.77,.31,2.17*r+j*.77)
   }
   for(let y of [207.45,205.57+h])for(let j=0;j<9;j++){
    let a=TAU*j/9
    bar(gold,x+sin(a)*r,y,z+cos(a)*r,.16,.16,.07,a,0,.78)
   }
   ruin.stop()
 }
 // Split the masonry at every opening so collision follows the doors themselves.
 function wall(x,z,w,y0,y1,angle=0,emboss=true){
   const y=(y0+y1)/2,h=y1-y0
   ruin.start('宫墙',x,y,z,w,h,1.29,124,angle)
   const local=(dx,dz)=>[x+dx*cos(angle)+dz*sin(angle),z-dx*sin(angle)+dz*cos(angle)]
   solid(black,x,y,z,w,h,.6,angle)
   for(let k of [-1,1]){
    const face=(color,u,at,off,W,H,D,lit=0,rot=0)=>{
     let [f,g]=local(u,k*off);bar(color,f,at,g,W,H,D,angle,0,rot,lit)
    }
    face(blue,0,y,.31,w-.08,h-.23,.055)
    for(let s of [-1,1]){
      face(bronze,0,y+s*(h*.5-.34),.39,w,.37,.18)
      face(gold,0,y+s*(h*.5-.63),.42,w,.068,.11)
    }
    if(!emboss||h<3)continue
    const count=Math.max(1,Math.round(w/3.01)),stride=w/count
    for(let j=0;j<count;j++){
     let u=(j+.5)*stride-.5*w
     const big=h>8
     face(red,u,y,.399,stride-.15,h-1.38,.15)
     face(black,u,y,.49,stride-.42,h-1.89,.04)
     face(0x21a1aa,u,y,.527,stride-.51,h-2.2,.043,.154)
     for(let q=-2;q<=2;q++)face(bronze,u+q*(stride-.53)*.23,y,.588,.071,h-2.04,.08)
     for(let v of [-1,1]){
      face(gold,u,y+v*(h*.5-1.12),.603,stride-.31,.08,.09)
      face(black,u,y+v*(h*.5-1.75),.59,stride-.25,.166,.11)
      face(gold,u,y+v*(h*.5-1.89),.61,stride-.32,.05,.11)
     }
     face(bronze,u,y,.61,stride-.44,.12,.15)
     for(let f of [-1,1])for(let v of [-1,1]){
      face(gold,u+v*.39,y+f*.39,.693,.062,1.1,.05,0,v*f*PI/4)
      if(big)face(bronze,u+v*.39,y+f*1.95,.612,.079,1.14,.075,0,v*f*PI/4)
     }
    }
   }
   ruin.stop()
 }
 function chamber(x,z,w,d,h){
  ruin.chamber(x,z,w,d,h)
  solid(black,x,205.48,z,w+1,1.04,d+1)
  solid(black,x,206.52+h,z,w+1,1.04,d+1)
  for(const [a,c] of [[205.27,gold],[205.04,red],[206+h-.42,red],[206+h-.26,gold]]){
   bar(c,x,a,z,w+1.42,.14,d+1.42)
  }
  for(let f of [-1,1]){
    for(let q of [.86,1.17]){
     bar(gold,x+f*(w*.5-q),206.022,z,.075,.025,d-q*2)
     bar(gold,x,206.023,z+f*(d*.5-q),w-q*2,.025,.075)
    }
  }
  for(let j=0;j<=w/2;j++)bar(blue,x+j*2-w/2,206.01,z,.043,.02,d)
  for(let j=0;j<=d/2;j++)bar(blue,x,206.012,z+j*2-d/2,w,.02,.043)
  for(let j=0;j<=d/3;j++)bar(red,x,205.62+h,z+j*3-d*.5,w,.59,.34)
  for(let j=0;j<=w/3;j++)bar(blue,x+j*3-w*.5,205.3+h,z,.26,.38,d)
  for(let dy of [0,.24])put('roof',dy?blue:gold,x,206+h+.67+dy,z,w+5.31-dy,3.6,d+5.37-dy)
  ruin.stop()
 }
 chamber(0,-18,22,26,14)
 chamber(0,-39.5,17,17,12.8)
 wall(0,-48,17,206,218.8)
 for(const s of [-1,1]){
   chamber(19*s,-18,16,13,11.5)
   wall(8*s,-5,6,206,220)
   wall(7.25*s,-31,7.5,206,220)
   wall(8.5*s,-39.5,17,206,218.8,H)
   wall(27*s,-18,13,206,217.5,H)
   for(let v of [-1,1]){
    wall(19*s,-18+6.5*v,16,206,217.5)
    wall(11*s,-18+8*v,10,206,220,H)
    column(14.1*s,-18+4.46*v,11.5,.38)
    lamp(23.9*s,212,-18+4.38*v,5.5,s===1?0xffb552:0x63fff3)
    lamp(6.5*v,213,-39+6*s,5.8,0x8affed)
   }
   wall(11*s,-18,6,214,220,H,false)
   for(let z of [-8.46,-13.32,-22.68,-27.54])column(7.97*s,z,14,.62)
   for(let z of [-10,-26])lamp(6.24*s,213.7,z,6.3)
   for(let z of [-8,-12,-24,-28]){
     bar(blue,0,218.52,z,22.5,.67,.65)
     bar(gold,0,218.11,z,22.3,.096,.71)
   }
   column(4.62*s,-5,12.4,.62)
   column(4.08*s,-30.38,12.2,.45)
   for(let z of [-34.4,-44.8])column(6.02*s,z,12.8,.45)
   lamp(3.92*s,214,-3.84,3.6)
   lamp(3.21*s,213.36,-29.4,3.6,0x75fff2)
   for(let z of [-4.06,-29.8])veils.push(panel(scene,art.textile,6.15*s,211.47,z,1.53,7.3))
 }
 wall(0,-5,10,216,220,0,false);wall(0,-31,7,214,220,0,false)
 plaque('海 月 宫',0,217.91,-4.36,0,6.3)
 plaque('藏 龙 殿',0,215.96,-30.31,0)
 plaque('星 晷 阁',-20,214.66,-23.7,0)
 plaque('听 潮 阁',20,214.66,-23.7,0)
 for(let y of [219.26,219.55])put('roof',y<219.5?gold:blue,0,y,-4.05,21.81,3.59,7.16)
 for(let s of [-1,1]){
   bar(gold,0,215.92,-5+.39*s,10.1,.18,.4)
   for(let i=0;i<6;i++){
    const x=s*(i+.5)*.74
    bar(red,x,216.74,-4.54,.28,.96,1.46)
    bar(gold,x,216.26,-4.1,.33,.096,.66)
   }
 }
 const hanging=ruin.start('海月宫塔',0,229,-18,14.8,16,14.8,228);ruin.ceiling().children.push(hanging)
 // Hanging tiled base and the pavilion anchored into the inverted seabed.
 for(let j=0;j<3;j++){
   const y=223+j*5.4
   bar(black,0,y+2.11,-18,14.8,4.88,14.8)
   for(let s of [-1,1])for(let k=-3;k<=3;k++){
     for(let a of [0,H]){
      const x=cos(a)*k*2+sin(a)*s*7.46,z=-18+cos(a)*s*7.46-sin(a)*k*2
      bar(0xffb15e,x,y+2.69,z,1.81,2.51,.16,a,0,0,1.77)
      for(let i of [-.63,0,.63])bar(red,x+cos(a)*i,y+2.69,z-sin(a)*i,.116,3.6,.29,a)
     }
   }
   put('vault',gold,0,y+.4,-18,21,4,21,0,PI)
   put('vault',blue,0,y+.2,-18,20.86,4,20.86,0,PI)
 }
 box(0,-18,14.8,14.8,221,237);ruin.stop()
 put('vault',gold,0,204.86,-18,27.7,4.82,30,0,PI)
 put('vault',blue,0,204.56,-18,27.53,4.84,29.7,0,PI)
 round(gold,0,199.6,-18,1.18)
 for(let s of [-1,1]){
  put('vault',blue,19*s,204.9,-18,18.86,3.76,15.64,0,PI)
  bar(blue,19*s,229,-18,11,16,9)
 }
 ruin.finish()

 const portalPanel=new T.BoxGeometry(1,1,1),doorMetal=new T.MeshStandardMaterial({color:0x45291a,fog:false,roughness:.49})
 const doorInfo=[[-11,-18,H,6,1],[11,-18,-H,6,2],[0,-31,0,7,0]]
 for(let [x,z,a,w,i] of doorInfo){
   const frame=new T.Group();frame.position.set(x,210,z);frame.rotation.y=a;scene.add(frame)
   const doors=[]
   for(let sign of [-1,1]){
    const wrapper=new T.Group();frame.add(wrapper)
    const slab=new T.Mesh(portalPanel,doorMetal)
    slab.scale.set(w*.5,8,.32);wrapper.add(slab)
    const map=art.panels[i].clone();map.repeat.x=.5;map.offset.x=sign>0?.5:0;map.needsUpdate=true
    for(let s of [-1,1])panel(wrapper,map,0,0,.18*s,w*.5,8,0,0,1.02)
    const block=box(x,z,w,.39,206,214,a)
    block.w=w*.25
    doors.push({wrapper,block,sign})
   }
   const halo=panel(frame,art.glow,0,-.21,.24,5.2,5.5,0,0,1,true)
   halo.material.color.set(i===2?0xff8f28:0x3ae4eb)
   halo.material.blending=T.AdditiveBlending
   for(let s of [-1,1]){
    const off=w*.5+.12
    bar(gold,x+cos(a)*off*s,210,z-sin(a)*off*s,.23,8.4,.9,a)
    bar(black,x+cos(a)*(off+.43)*s,210,z-sin(a)*(off+.43)*s,.34,8.4,1.17,a)
    let ox=x+sin(a)*.71+cos(a)*s*(off+.54),oz=z+cos(a)*.71-sin(a)*s*(off+.54)
    for(let dy of [-1.9,0,1.9])round(gold,ox,210+dy,oz,.21,1.5)
   }
   bar(gold,x,214.09,z,w+.86,.22,1.35,a)
   apertures.push({x,z,w,a,doors,halo})
 }
 // Circular moon stone below, coffered ceiling above.
 const carpet=panel(scene,art.carpet,0,206.055,-18,13,13,0,-H,.89,true)
 carpet.material.alphaTest=.14
 const canopy=panel(scene,art.carpet,0,218.68,-18,12.6,12.6,0,H,1.72,true)
 for(let r of [13,13.42,14.5])ring(gold,0,206.09,-18,r,true,0,1.12)
 for(let i=0;i<72;i++){
   const a=TAU*i/72
   bar(gold,sin(a)*6.95,206.12,cos(a)*6.95-18,i%6?.057:.22,.05,i%6?.24:.57,a,0,0,1.3)
   if(i%6===0){
    const x=5.42*sin(a),z=5.42*cos(a)-18
    lamp(x,216.1+sin(a*3)*.64,z,3.25,i%12?0xffb957:0x62eded)
   }
 }
 for(let r of [2,4.5,7,10.22,12])ring(0xffcb79,0,217.04+r*.12,-18,r,true,0,1.41)
 round(0x6cfff6,0,216.74,-18,1.38,2.6);orbs.push([0,216.74,-18,0x50fff0])
 // The pearl's silver droplets lead upwards to the open entrance.
 for(let s of [-1,1]){
   const m=new T.MeshBasicMaterial({fog:false,color:0x448e9c})
   const dots=new T.InstancedMesh(new T.OctahedronGeometry(1),m,32)
   const o=new T.Object3D()
   for(let i=0;i<32;i++){
     o.position.set(s*(10-i*.284),206.15,-18-i*.39);o.rotation.y=i*.45
     o.scale.set(.121,.06,.18);o.updateMatrix();dots.setMatrixAt(i,o.matrix)
   }
   scene.add(dots)
   const light=new T.Mesh(new T.OctahedronGeometry(.62),m)
   light.position.set(1.16*s,214.67,-30.19);scene.add(light)
   indicators.push({m,light})
   for(let i=0;i<21;i++){
    let a=i/20
    round(0x9cfff1,s*(3.5+.46*sin(a*PI)),196+13*a,-8+6*sin(a*1.81),.11+i*.006,1.5)
   }
 }
 for(const [x,z,w] of [[-20,-18,3.7],[20,-18,4],[0,-40,4]]){
  box(x,z,w,3.58,206,213.11)
  for(let r of [5.8,6.3,7])ring(gold,x,206.102,z,r,true,0,1.3)
  for(let a=0;a<TAU;a+=PI/8)round(0x66efe8,x+3.33*sin(a),206.135,z+3.33*cos(a),.141,1.45)
 }
 done()
 // One additive draw for all lantern glows.
 const lights=new T.InstancedBufferGeometry()
 lights.index=plane.index;lights.attributes=plane.attributes
 const origins=[],hues=[]
 for(const [x,y,z,c] of orbs){origins.push(x,y,z);hues.push(...new T.Color(c).toArray())}
 lights.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),3))
 lights.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(hues),3))
 orbs.forEach(([x,y,z],i)=>ruin.select(x,y,z)?.lights.push([lights.attributes.hue,i,...hues.slice(i*3,i*3+3)]))
 lights.instanceCount=orbs.length
 const shine=new T.Mesh(lights,new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:{glow:{value:art.glow},t:env.fields.clockSea},
    vertexShader:`attribute vec3 origin,hue; varying vec3 v;varying vec2 st;uniform float t;
      void main(){vec4 p=modelViewMatrix*vec4(origin,1.);st=uv;v=hue;p.xy+=position.xy*(4.79+.18*sin(t*2.4+origin.x));p.z+=.38;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform sampler2D glow;varying vec3 v;varying vec2 st;
      void main(){gl_FragColor=vec4(v,texture2D(glow,st).a*.59);}`}))
 shine.frustumCulled=false;scene.add(shine)
 const dust=new T.BufferGeometry(),pp=new Float32Array((api.mobile?780:1820)*3)
 for(let i=0;i<pp.length;i++)pp[i]=api.rng()
 dust.setAttribute('position',new T.BufferAttribute(pp,3))
 const dustMat=new T.ShaderMaterial({uniforms:{t:env.fields.clockSea,release:{value:0}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
 vertexShader:`uniform float t,release;varying float f;
   void main(){
     vec3 q=vec3(18.*(position.x-.5)+sin(t*.46+position.y*21.),206.47+mod(position.y*12.4+t*.26,12.4),-7.-position.z*22.);
     if(position.x>.63){
       float a=position.y*6.283+t*.51,r=1.+6.2*position.z;
       q=vec3(cos(a)*r,206.69+mod(position.y*9.+position.z*6.+t*(1.1+release),10.),-40.+sin(a)*r);
     }
     vec4 p=modelViewMatrix*vec4(q,1.);
     f=(.34+.29*sin(t*1.34+position.z*31.))*(.44+release*1.3);
     gl_PointSize=clamp((53.+release*48.)/max(.1,-p.z),1.,14.);gl_Position=projectionMatrix*p;
   }`,
 fragmentShader:`varying float f;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.68,.99,.39,f*(1.-smoothstep(.07,.5,r)));}`})
 const magic=new T.Points(dust,dustMat);magic.frustumCulled=false;scene.add(magic)
 let opened,progress,solved,charge,entered=false,near=false,first=true
 function shiftDoor(i,f){
   const {a,x,z,w,doors,halo}=apertures[i]
   for(const {sign,block,wrapper} of doors){
    const off=sign*(w*.25+f*w*.505)
    wrapper.position.x=off
    block.x=x+off*cos(a);block.z=z-off*sin(a)
   }
   halo.visible=f<1
   halo.material.opacity=(1-f)*(.28+.15*sin(env.fields.clockSea.value*2.7))
 }
 function reset(){
   opened=[false,false,false];progress=[0,0,0];solved=[false,false,false];charge=[0,0,0]
   entered=near=false;first=true
   for(let i=0;i<3;i++)shiftDoor(i,0)
 }
 reset()
 const district=p=>!within(p.x,p.y,p.z)?'':p.z< -31?'藏龙殿':p.x< -11?'星晷阁':p.x>11?'听潮阁':'海月宫'
 function update(t,dt,p,say,play){
   const place=district(p),inside=!!place
   scene.visible=p.y>135&&api.camera.position.y<257&&Math.hypot(p.x,p.z+21)<268
   if(!scene.visible){entered=near=false;return null}
   const approach=abs(p.x)<13&&p.z> -4.7&&p.z<20&&p.y>193&&p.y<218
   if(approach&&!near&&p.y<205.9)say(api.mobile?'按住上升，游进金匾下的宫门':'按空格上升，游进金匾下的宫门',3)
   near=approach
   if(inside&&!entered&&first){
     first=false;say('星在西，潮在东　两侧画屏暗藏机关',4.2)
   }
   entered=inside
   for(let i=0;i<3;i++){
    const old=progress[i]
    if(opened[i])progress[i]=clamp(progress[i]+dt*(i===2?.63:.91))
    if(solved[i])charge[i]=clamp(charge[i]+dt*.85)
    shiftDoor(i,ease(progress[i]))
    if(i<2){
     const m=indicators[i]
     m.light.rotation.y=t*.85;m.m.color.set(0x23515c).lerp(new T.Color(i?0xffa336:0x62faff).multiplyScalar(2.4),ease(charge[i]))
    }
    if(i===2&&progress[i]===1&&old<1){play('gate',V(0,210,-31));say('双印已合　藏龙殿开启',4)}
   }
   dustMat.uniforms.release.value=ease(charge[2])
   canopy.rotation.z=.062*t
   for(let j=0;j<veils.length;j++)veils[j].rotation.y=.087*sin(t*.92+j*4.5)
   exhibitions.update(t,dt,...charge.map(ease))
   if(!inside)return null
   function respond(label,action){return {label,action}}
   for(let i=0;i<2;i++){
     const s=i===0?-1:1
     if(!opened[i]&&p.x*s>5.3&&abs(p.z+18)<4.96&&p.y<215.3){
       return respond(i?'轻推潮纹屏':'轻推星纹屏',()=>{
        opened[i]=true;play('slide',V(s*11,210,-18));say(i?'听潮阁　钟声可解潮印':'星晷阁　转动星晷可解星印',3.4)
       })
     }
     if(progress[i]>=.94&&!solved[i]&&p.x*s>12.1&&hypot(p.x-s*20,p.z+18,p.y-209)<8.37){
       return respond(i?'敲响潮钟':'转动星晷',()=>{
        solved[i]=true;play(i?'chime':'dial',V(s*20,210,-18))
        if(solved[1-i]){opened[2]=true;play('slide',V(0,210,-31));say('两印相合，北门正在开启',1.55)}
        else say(i?'潮印已亮　向西寻找星纹屏':'星印已亮　向东寻找潮纹屏',4)
       })
     }
   }
   if(!opened[2]&&p.z< -24.8&&abs(p.x)<5.3)return respond('查看双印',()=>say(solved[0]?'东侧尚有一枚潮印':solved[1]?'西侧尚有一枚星印':'转动西阁星晷，敲响东阁潮钟',3.6))
   if(progress[2]>.9&&p.z< -32&&hypot(p.x,p.z+40,p.y-209)<8.3&&!solved[2])
     return respond('唤醒龙珠',()=>{solved[2]=true;play('dragon',V(0,210,-40));say('龙珠归位　星潮共鸣',5)})
   return null
 }
 function blocksLens(x,y,z){
   if(y<209.8||y>218.75||abs(x)>29||z> -1||z< -48)return false
   for(const l of orbs){
     if((x-l[0])**2+(y-l[1])**2*.65+(z-l[2])**2<.53)return true
   }
   return false
 }
 return {ruin,reset,update,district,within,blocksLens,
  get status(){return {opened:[...opened],progress:[...progress],solved:[...solved],inside:entered}},
  get active(){return entered},
  get reward(){return charge[2]}
 }
}

