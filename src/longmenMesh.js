// Exported by studio/longmen.py. Coordinates in metres. Geometry data is shared
// by the visible instances, the walkable rock caps and the Blender master.
import * as T from 'three'
import payload from '../assets/stone/longmen.bin'
import {grain,scans,rockLight,cliffMaps} from './scans'
import {sculpture} from './sculpture'
import {conifer} from './skyDetail'

export const gateOrigin = new T.Vector3(115,459,-158)
const {x:X,y:Y,z:Z}=gateOrigin
const tau=Math.PI*2
function library(){
 const bytes=Uint8Array.from(atob(payload.split(',')[1]),ch=>ch.charCodeAt(0))
 const view=new DataView(bytes.buffer)
 if(view.getUint32(0,true)!==0x37314d4c)throw Error('龙门模型版本不匹配')
 const first=8+view.getUint32(4,true)
 const {meshes,records}=JSON.parse(new TextDecoder().decode(bytes.subarray(8,first)))
 const models=meshes.map(({offset,count,indices,span,mint})=>{
   if(mint)return sculpture(mint).geometry
   const v=new Float32Array(count*3),uv=new Float32Array(count*2),norm=new Float32Array(count*3)
   let k=first+offset
   for(let i=0;i<count;i++,k+=14){
     for(let j=0;j<3;j++){
       v[3*i+j]=view.getInt16(k+2*j,true)*span/32766
       norm[3*i+j]=view.getInt8(k+10+j)/127
     }
     uv[2*i]=view.getInt16(k+6,true)*span/32766
     uv[2*i+1]=view.getInt16(k+8,true)*span/32766
   }
   const g=new T.BufferGeometry()
   g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,k,indices),1))
   for(const [key,p,size] of [['position',v,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(key,new T.BufferAttribute(p,size))
   return g
 })
 return {models,records}
}
function chisel(env){
 return new T.ShaderMaterial({uniforms:{...env.fields,...cliffMaps,lichen:{value:scans.moss.map},slate:{value:scans.basalt.map}},
 vertexShader:`varying vec3 wn,wp,albedo;
 void main(){
   vec3 scale2=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
   wn=normalize(mat3(instanceMatrix)*(normal/scale2));
   wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   albedo=instanceColor;
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:`varying vec3 wp,wn,albedo;
 uniform vec3 sunDir;
 uniform sampler2D lichen,slate,foam;
 uniform float ascension,eclipse;
 `+rockLight+`
 void main(){
   vec3 p=wp-vec3(115.,459.,-158.);
   vec3 n=normalize(wn);
   vec3 v=cameraPosition-wp;
   float fog=smoothstep(65.,404.,length(v));
   float d=length(p.xz*vec2(.84,.53)+vec2(0.,5.));
   vec2 q=p.xz*.072+p.y*vec2(.048,.033);
   vec4 mist=texture2D(foam,q*.165);
   vec3 col=scannedCrag(wp,n,.51+.45*mist.r);
   vec3 moss=texture2D(lichen,q*.92).rgb;
   float growth=smoothstep(.36,.87,wn.y*.66+.5*mist.g+.18*moss.g);
   float inside=(1.-smoothstep(6.,15.,d))*(1.-smoothstep(10.,31.,p.y));
   vec3 day=vec3(.31,.42,.57)*(.83+.24*n.y)+vec3(1.56,1.09,.64)*max(.0,dot(n,sunDir));
   float moon=max(ascension,eclipse);
   vec3 light=mix(day,vec3(.16,.31,.55)*(.74+.52*n.y),moon);
   col=col*albedo*(.82+texture2D(slate,q*.3).r);
   col=mix(col,moss*vec3(.41,.73,.52),growth*.88);
   col*=light*(.46+.54*smoothstep(-44.,22.,p.y))*(1.-inside*.42);
   col+=inside*(vec3(.023,.09,.086)*(.75+.35*mist.g)+vec3(.27,.077,.013)*exp(-.092*abs(p.y-14.)-.23*abs(abs(p.x)-7.)));
   col+=mix(vec3(.19,.25,.29),vec3(.047,.091,.151),moon)*(1.-smoothstep(-62.,13.,p.y))*.47;
   col+=vec3(.077,.078,.054)*pow(clamp(1.-abs(dot(normalize(v),n)),0.,1.),3.);
   col=mix(col,mix(vec3(.413,.297,.372),vec3(.035,.096,.23),moon),fog*.97);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`})
}
function stone(scan,color,metalness=.1,roughness=.63){
 const mat=grain(new T.MeshStandardMaterial({...scans[scan],color,roughness,metalness,normalScale:new T.Vector2(.52,.52)}))
 const prev=mat.onBeforeCompile
 mat.customProgramCacheKey=()=> 'lmg-scan-v3'
 mat.onBeforeCompile=function(s,r){
   prev.call(this,s,r)
   // World-space scale follows the stone block even on the end grain.
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 n=abs(normal);
    vec2 useSpan=n.y>.78?span.xz:(n.z>n.x?span.xy:span.zy);
    vec2 st=uv*max(useSpan,vec2(.8))*.39+instanceMatrix[3].xz*vec2(.24,.47);
    vMapUv=st;vNormalMapUv=st;
   `)
 }
 return mat
}
// Local branch coordinates and photographed pine sprays share a single draw each.
function needles(env,small,root,seeds){
 const {g,m}=conifer(env,small),sticks=[],tufts=[],a=new T.Object3D(),up=new T.Vector3(0,1,0)
 let state=7962
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 function stick(start,end,w){
   const dir=end.clone().sub(start)
   a.position.copy(start).lerp(end,.5)
   a.quaternion.setFromUnitVectors(up,dir.clone().normalize())
   a.scale.set(w,dir.length(),w);a.updateMatrix();sticks.push(a.matrix.clone())
 }
 for(const base of seeds){
   const deck=base.z>12&&Math.abs(base.x)<9
   const height=1.74+rand()*(deck?1.02:3.96),lean=deck?Math.sign(base.x)*.41:1.85*rand()-.93,angle=rand()*tau
   let p=base.clone().addScaledVector(up,-.34)
   for(let j=0;j<4;j++){
     const next=p.clone().add(new T.Vector3(lean+.33*Math.sin(j*4.4+angle),height*.26,.36*Math.cos(angle+2*j)))
     stick(p,next,height*(.062-j*.012));p=next
     if(!j)continue
     for(let i=0;i<(small?3:5);i++){
       const t=i*2.4+j*1.27+angle,r=height*(.64-.14*j)*(.86+.34*rand())
       const end=p.clone().add(new T.Vector3(r*Math.cos(t),.23+.13*r,r*Math.sin(t)))
       stick(p,end,height*.018)
       for(let k=0;k<(small?2:4);k++){
         a.position.copy(end).lerp(p,rand()*.21).add(new T.Vector3(rand()-.5,rand()*.34,rand()-.5))
         a.rotation.set(rand()*.75-.36,t+rand()*3,.25-rand()*.5)
         a.scale.setScalar(.67+.32*height);a.updateMatrix();tufts.push(a.matrix.clone())
       }
     }
   }
 }
 for(const [model,mat,list] of [[new T.CylinderGeometry(.44,.69,1,5),new T.MeshLambertMaterial({color:0x392623}),sticks],[g,m,tufts]]){
   const mesh=new T.InstancedMesh(model,mat,list.length)
   list.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
   mesh.name='悬瀑 · 风松';mesh.computeBoundingSphere();root.add(mesh)
 }
}
// Cylindrical inscription follows the moving casting. Lit in bronze at
// rest, with a travelling highlight after a hit. The bell is hollow.
function inscription(){
 const paper=document.createElement('canvas');paper.width=1024;paper.height=128
 const c=paper.getContext('2d')
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 88px KaiTi,STKaiti,FangSong,serif'
 Array.from('潮起天河动钟鸣碧海回').forEach((t,i)=>c.fillText(t,(i+.5)*102.4,65))
 const seal=new T.CanvasTexture(paper);seal.anisotropy=4
 return seal
}
function bellFinish(uni,trim,seal){
 const material=new T.MeshStandardMaterial({...scans.bronze,side:T.DoubleSide,metalness:.63,roughness:.43,normalScale:new T.Vector2(.76,.76)})
 material.customProgramCacheKey=()=>trim?'ting-gilt-17':'ting-bell-17'
 material.onBeforeCompile=s=>{
   s.uniforms.chimeAge=uni.chimeAge;s.uniforms.returning=uni.returning;s.uniforms.sealBell={value:seal}
   s.vertexShader='varying vec3 casting;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     casting=(instanceMatrix*vec4(position,1.)).xyz+vec3(0.,2.53,0.);
     vec2 polish=casting.xy+vec2(.49,.137)*casting.z;
     vMapUv=polish*1.67;vNormalMapUv=vMapUv;
   `)
   s.fragmentShader='varying vec3 casting;uniform float chimeAge,returning;uniform sampler2D sealBell;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     const float tau=6.283185;
     float h=casting.y;
     float wide=smoothstep(.25,.39,length(casting.xz));
     float u=atan(casting.z,casting.x)/tau+.5;
     float phi=tau*u;
     float arc=abs(fract(u*10.)-.5);
     float lotus=abs(abs(h+.019)-.219+.048*cos(phi*20.));
     float readout=texture2D(sealBell,vec2(fract(.05-u),h*3.03+.546)).a*(1.-smoothstep(.136,.168,abs(h+.013)));
     float lip=1.-smoothstep(.004,.016,abs(h+.809+.06*cos(phi*20.)));
     float stroke=1.-smoothstep(.004,.023,lotus);
     float rim=1.-smoothstep(.005,.018,abs(abs(h+.012)-.546));
     float frame=(1.-smoothstep(.01,.033,arc))*(1.-smoothstep(.19,.26,abs(h)));
     float etch=max(readout,max(stroke,max(rim,max(lip,frame))))*wide;
     vec3 N=normalize(normal),V=normalize(vViewPosition);
     vec3 n=normalize((vec4(N,0.)*viewMatrix).xyz);
     vec3 e=normalize((vec4(V,0.)*viewMatrix).xyz);
     float sky=.5+.5*n.y;
     float fr=pow(1.-abs(dot(N,V)),3.);
     vec3 bounce=reflect(-e,n);
     float flame=pow(max(.0,dot(normalize(bounce.xz+vec2(.0001)),normalize(vec2(.33,-.78)))),14.);
     float window=.33+.27*sin(atan(bounce.z,bounce.x)*6.)+.64*flame;
     float glint=max(.0,window-.15)*exp(-2.47*abs(bounce.y-.16))+.17*fr;
     float hammer=clamp(.32+2.6*diffuseColor.r,.31,1.11);
     float gold=max(etch,${trim?'1.':'0.'});
     float age=chimeAge;
     float sound=exp(-age*1.096)*(.6+.4*cos(17.*age+6.*h));
     vec3 patina=mix(vec3(.009,.031,.038),vec3(.083,.036,.009),smoothstep(.12,.38,diffuseColor.r));
     vec3 alloy=mix(patina,vec3(.383,.146,.027),gold);
     outgoingLight=outgoingLight*.19+alloy*hammer*(.57+.29*sky+.31*cos(phi-h));
     outgoingLight+=glint*mix(vec3(.237,.091,.031),vec3(.701,.427,.159),gold);
     outgoingLight+=vec3(.216,.107,.028)*fr+.027*sky*vec3(.36,.47,.69);
     outgoingLight+=vec3(1.13,.499,.098)*(etch*(.18+.341*returning)+sound*(gold+.051)+.044*gold);
     #include <opaque_fragment>
   `)
 }
 return material
}
export function grove(root,world,api,env,heart,uni){
 const {models,records}=library(),small=api.mobile
 const basalt=chisel(env),layers=new Map(),trees=[],water=[],lights=[]
 const paints={
   ashlar:stone('ashlar',0xd9e4e1,.04,.52),granite:stone('granite',0x96b8b3),
   basalt:stone('basalt',0x64859a,.09,.45),bronze:stone('bronze',0xffd29b,.47,.33),
   gold:stone('bronze',0xffcc81,.31,.28),red:stone('timber',0xca3f24,.14,.42),
   lamp:new T.MeshBasicMaterial({color:new T.Color(3.37,1.21,.33)}),
   pearl:new T.MeshBasicMaterial({color:new T.Color(.37,2.76,2.44)})
 }
 paints.gold.emissive.set(0x6f3109);paints.gold.emissiveIntensity=.52
 paints.bronze.emissive.set(0x3c1706);paints.bronze.emissiveIntensity=.59
 paints.basalt.emissive.set(0x1b303b);paints.basalt.emissiveIntensity=.56
 paints.red.emissive.set(0x41140b);paints.red.emissiveIntensity=.61
 const halo=stone('basalt',0x7d918f,.27,.41),old=halo.onBeforeCompile
 halo.customProgramCacheKey=()=>'dragon-plate'
 halo.onBeforeCompile=function(s,r){
   old.call(this,s,r)
   s.uniforms.awake=uni.awake;s.uniforms.flicker=uni.clockSea
   s.vertexShader='varying vec3 plate;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n plate=position;')
   s.fragmentShader='uniform float awake,flicker;varying vec3 plate;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     {float r=length(plate.xz)*2.;
     float phi=atan(plate.x,plate.z);
     float glimmer=pow(max(0.,sin(r*28.-4.*flicker)),6.);
     vec3 pigment=texture2D(map,vMapUv).rgb;
     vec3 brass=mix(vec3(.033,.19,.18),vec3(1.,.335,.039),awake);
     float line=abs(r-.537-.105*cos(24.*phi)-.022*sin(48.*phi));
     float filigree=1.-smoothstep(.001,.006+fwidth(r)*.74,line);
     float ticks=(1.-smoothstep(.05,.09,abs(cos(96.*phi))))*(1.-smoothstep(.023,.03,abs(r-.886)));
     float spark=exp(-4.*abs(r-.6))*(.16+.25*glimmer)+.32*filigree+.53*ticks;
     outgoingLight+=pigment*vec3(.23,.32,.31)+brass*(.42+awake)*spark;}
     #include <opaque_fragment>
   `)
 }
 paints.lamp.customProgramCacheKey=()=>'dragon-silk-lamp'
 paints.lamp.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 lantern;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lantern=position;')
   s.fragmentShader='varying vec3 lantern;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     {float a=atan(lantern.x,lantern.z);
     float edge=1.-smoothstep(.08,.22,abs(sin(8.*a)));
     float rim=smoothstep(.354,.413,abs(lantern.y));
     float zone=clamp(1.-1.79*abs(lantern.y),0.,1.);
     outgoingLight*=mix(vec3(.45,.16,.042),vec3(1.,.86,.48),zone)*(.92+.08*sin(128.*lantern.y));
     outgoingLight=mix(outgoingLight,vec3(.178,.046,.008),max(rim,edge*.69));}
     #include <opaque_fragment>
   `)
 }
 const detail=new T.Group();root.add(detail)
 const bell=new T.Group()
 const seal=inscription(),struck={bronze:bellFinish(uni,false,seal),gold:bellFinish(uni,true,seal)}
 bell.name='倒流钟 · 悬轴';bell.position.set(26.5,14.66,31.5);root.add(bell)
 const localBell=new T.Matrix4().makeTranslation(-bell.position.x,-bell.position.y,-bell.position.z)
 const scratch=new T.Vector3(),s=new T.Vector3(),pos=new T.Vector3(),rot=new T.Quaternion()
 let count=0,dragon,pearl
 for(const [id,key,kind,collision,...values] of records){
   const mesh=models[id],mat=new T.Matrix4().set(...values,0,0,0,1)
   mat.decompose(pos,rot,s)
   const {x,y,z}=pos,w=s.x,h=s.y,d=s.z
   const angle=Math.atan2(-mat.elements[2],mat.elements[0])
   if(key==='water'){water.push({x,y,z,w,h,kind});continue}
   if(kind==='pavilion'){
     const canopy=new T.Mesh(mesh,sculpture(key).material)
     canopy.name='听雨亭 · 碧瓦朱栏';canopy.receiveShadow=true;canopy.castShadow=!small
     mat.decompose(canopy.position,canopy.quaternion,canopy.scale);root.add(canopy)
     const v=mesh.attributes.position,ix=mesh.index.array
     const points=new Float32Array(v.count*3),caps=[]
     for(let k=0;k<v.count;k++){
       scratch.fromBufferAttribute(v,k).applyMatrix4(mat).add(gateOrigin)
       scratch.toArray(points,k*3)
     }
     // The GLB's open stair faces -X. Retain the triangulated step and
     // roof heights instead of blocking entry with a solid pavilion box.
     for(let j=0;j<ix.length;j+=3){
       const lo=Math.min(v.getY(ix[j]),v.getY(ix[j+1]),v.getY(ix[j+2]))
       const hi=Math.max(v.getY(ix[j]),v.getY(ix[j+1]),v.getY(ix[j+2]))
       if(hi<.122||lo>.412)caps.push(ix[j],ix[j+1],ix[j+2])
     }
     world.land(points,caps,0,true)
     for(let k=0;k<6;k++){
       const a=k*Math.PI/3
       world.box(X+x+3.058*Math.sin(a),Z+z+3.058*Math.cos(a),.59,.59,Y+y+1.12,Y+y+5.65)
     }
     for(let k=-4;k<=4;k++){
       const extent=Math.sqrt(5.17**2-k*k)
       world.box(X+x+k,Z+z,1.01,2*extent,Y+y+6.47-.134*Math.abs(k),Y+y+6.84-.103*Math.abs(k))
     }
     for(const s of [-1,1]){
       world.box(X+x,Z+z+5.46*s,3.83,.26,Y+y+1.14,Y+y+2.04)
       world.box(X+x+4.74,Z+z+s*1.49,.27,2.93,Y+y+1.15,Y+y+2.05)
       world.box(X+x-4.74,Z+z+s*2.22,.27,1.46,Y+y+1.15,Y+y+2.05)
       for(const side of [-1,1])world.box(X+x+3.3*side,Z+z+4.19*s,4,.325,Y+y+1.16,Y+y+2.02,s*side*.809)
     }
     continue
   }
   if(kind==='terrace'){
     for(let k=-6;k<=6;k++){
       const extent=Math.sqrt((w*.5)**2-k*k)
       world.box(X+x+k,Z+z,1.01,2*extent,Y+y-h*.5,Y+y+h*.5)
     }
   }
   if(kind==='chime')mat.premultiply(localBell)
   if(kind==='heart'){
     pearl=new T.Mesh(mesh,paints.pearl)
     mat.decompose(pearl.position,pearl.quaternion,pearl.scale)
     heart.add(pearl);continue
   }
   if(kind==='dragon'){
     const orig=sculpture(key)
     dragon=new T.Mesh(mesh,orig.material)
     dragon.name='守珠赤龙';mat.decompose(dragon.position,dragon.quaternion,dragon.scale)
     dragon.receiveShadow=true;dragon.castShadow=!small;heart.add(dragon);continue
   }
   if(key==='lamp')lights.push([x,y,z,Math.min(3.7,h*2.3)])
   if(kind==='screen'){
     const disk=new T.InstancedMesh(mesh,halo,1)
     disk.setMatrixAt(0,mat);disk.name='赤日光背';disk.receiveShadow=true;heart.add(disk)
     for(let j=-9;j<=9;j++){
       const extent=Math.sqrt(1-(j/10)**2)*w*.5
       world.box(X+x+j*w/20,Z+z,w/20,h,Y+y-extent,Y+y+extent)
     }
     continue
   }
   const rock=kind==='crag'
   if(key==='moss'){
     // Shading grows directly on the real rock. Avoid flat green disks in mid-air.
     continue
   }
   if(collision===1){
     world.box(X+x,Z+z,w,d,Y+y-h*.5,Y+y+h*.5,angle)
   }else if(rock){
     const v=mesh.attributes.position,ix=mesh.index.array
     const points=new Float32Array(v.count*3),top=[]
     for(let k=0;k<v.count;k++){
       scratch.fromBufferAttribute(v,k).applyMatrix4(mat).add(gateOrigin)
       scratch.toArray(points,k*3)
     }
     for(let j=0;j<ix.length;j+=3)if(Math.min(v.getY(ix[j]),v.getY(ix[j+1]),v.getY(ix[j+2]))>.28)top.push(ix[j],ix[j+1],ix[j+2])
     if(collision===2||z>=15)world.land(points,top,0,true)
     if(collision===2){
       world.box(X+x,Z+z,w*.65,d*.68,Y+y-h*.32,Y+y+h*.41,angle)
       world.box(X+x,Z+z,w*.4,d*.43,Y+y-h*.424,Y+y-h*.307,angle)
       if((count++%3===0||z>9)&&y+h*.5>5&&!(Math.abs(x-25.44)<7&&Math.abs(z-31.5)<7)){
         // At the true crown, not the nominal top of the bounding box.
         let crown=0
         for(let j=0;j<v.count;j++)if(v.getY(j)>v.getY(crown))crown=j
         const at=new T.Vector3().fromArray(points,crown*3).sub(gateOrigin)
         at.y-=.24;trees.push(at)
       }
     }else if(z>14){
       world.box(X+x,Z+z,w*.57,d*.61,Y+y-h*.31,Y+y+h*.41,angle)
       if(z<48)trees.push(new T.Vector3(x,y+h*.5-.51,z))
     }
   }
   const label=rock?id+'-stone':id+'-'+key+(kind==='chime'?'-chime':'')
   if(!layers.has(label))layers.set(label,{mesh,paint:rock?basalt:kind==='chime'&&struck[key]?struck[key]:paints[key],list:[],rock,chime:kind==='chime'})
   layers.get(label).list.push([mat,key])
 }
 // Keep the arch open; only the actual annulus is solid.
 for(let i=0;i<60;i++){
   const a=tau*i/60,y=9.94+9.26*Math.sin(a)
   if(y<2.1)continue
   world.box(X+9.26*Math.cos(a),Z+11,1.63,2.19,Y+y-.75,Y+y+.75)
 }
 for(let j=0;j<48;j++){
   const y=Y+Math.min(2.4,Math.max(0,(j-13)*.16))
   for(const k of [-2.67,2.67])if(k<0||j<15||j>18)world.box(X+k,Z+48-j,.14,1,y+.046,y+1.13)
 }
 for(let j=0;j<40;j++)for(const s of [-1,1]){
   const x=X+3.03+.4*j,y=Y+.62+.188*(j+1)
   world.box(x,Z+31.5+s*1.51,.4,.138,y+.18,y+1.1)
 }
 const tint={granite:0xdde8e4,cliff:0xbce0d9,basalt:0x89aab8}
 for(const [label,{mesh,paint,list,rock,chime}] of layers){
   const group=new T.InstancedMesh(mesh,paint,list.length)
   group.name='龙门 · '+label
   group.receiveShadow=!rock;group.castShadow=!small&&paint!==paints.lamp&&paint!==paints.pearl
   list.forEach(([matrix,key],i)=>{
     group.setMatrixAt(i,matrix)
     if(rock)group.setColorAt(i,new T.Color(tint[key]))
   })
   group.computeBoundingSphere()
   const tiny=!rock&&list.every(([m])=>s.setFromMatrixScale(m).length()<1.29)
   ;(chime?bell:tiny?detail:root).add(group)
 }
 needles(env,small,detail,trees)
 return {dragon,pearl,water,lights,detail,bell}
}
