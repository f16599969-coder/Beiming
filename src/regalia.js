// CC0, Mint. Build-time mesh quantization, one shared set of materials per import.
// Read the indexed GLB streams once. Each rig shares the geometry and maps.
import {swordRobe} from './swordRobe'
import restoreStream from './meshWire'
import {faceplate} from './faceplate'
import {gaze} from './faceArt'
import {complexion} from './heroFabric'
import * as T from 'three'
import scholar from '../assets/immortal/wuxia.glb'
import general from '../assets/immortal/general.glb'
import regent from '../assets/immortal/regent.glb'
import youth from '../assets/immortal/youth.glb'
import archon from '../assets/immortal/archon.glb'
import wraith from '../assets/immortal/wraith.glb'
import loong from '../assets/immortal/loong.glb'
import paifang from '../assets/immortal/paifang.glb'
import ting from '../assets/immortal/ting.glb'
const portable=matchMedia('(pointer:coarse)').matches
const cache={},variants={},partials=new WeakMap()
const {sin,cos,abs,max,min}=Math
const sat=x=>Math.max(0,Math.min(1,x))
export function read(name){
 if(cache[name])return cache[name]
 const encoded=({war:general,silk:scholar,regent,youth,archon,wraith,loong,paifang,ting})[name]
 const b=restoreStream(Uint8Array.from(atob(encoded.split(',')[1]),x=>x.charCodeAt(0)))
 if(new DataView(b.buffer).getUint32(0,true)===0x33315753){
   const [magic,count,total,...lengths]=new Uint32Array(b.buffer,0,6)
   let offset=24
   function stream(Type,n,scale){
     const v=new Type(b.buffer,offset,n)
     offset+=n*Type.BYTES_PER_ELEMENT;offset+=offset%2
     return scale?Float32Array.from(v,x=>x/scale):v.slice()
   }
   const p=stream(Int16Array,count*3,32767),uv=stream(Uint16Array,count*2,65535),n=stream(Int8Array,count*3,127),idx=stream(Uint16Array,total)
   const [map,rough,normal]=lengths.map((len,i)=>{
     const url=URL.createObjectURL(new Blob([b.subarray(offset,offset+len)],{type:'image/webp'}))
     offset+=len
     const done=()=>URL.revokeObjectURL(url)
     const tex=new T.TextureLoader().load(url,done,undefined,done)
     if(!i)tex.colorSpace=T.SRGBColorSpace
     tex.flipY=false;tex.anisotropy=4;return tex
   })
   return cache[name]={p,n,uv,idx,material:{map,roughnessMap:rough,normalMap:normal,normalScale:new T.Vector2(.9,.9),side:T.DoubleSide}}
 }
 const length=new DataView(b.buffer).getUint32(12,true)
 const g=JSON.parse(new TextDecoder().decode(b.subarray(20,20+length)))
 function data(a){const k=g.bufferViews[a];return b.subarray(28+length+(k.byteOffset||0),28+length+(k.byteOffset||0)+k.byteLength)}
 const [map,rough,normal]=g.images.map(({bufferView,mimeType},i)=>{
    const u=URL.createObjectURL(new Blob([data(bufferView)],{type:mimeType}))
    const done=()=>URL.revokeObjectURL(u)
    const tex=new T.TextureLoader().load(u,done,undefined,done)
    if(!i)tex.colorSpace=T.SRGBColorSpace
    tex.flipY=false;tex.anisotropy=4;return tex
 })
 function stream(i){
   const a=g.accessors[i],d=data(a.bufferView)
   const Type=({5125:Uint32Array,5126:Float32Array,5123:Uint16Array})[a.componentType]
   return new Type(d.buffer,d.byteOffset+(a.byteOffset||0),a.count*({VEC3:3,VEC2:2,SCALAR:1})[a.type])
 }
 return cache[name]={p:stream(0),n:stream(1),uv:stream(2),idx:stream(3),
   material:{map,roughnessMap:rough,normalMap:normal,normalScale:new T.Vector2(.9,.9),side:T.DoubleSide}}
}
function build(kind){
 if(variants[kind])return variants[kind]
 const war=kind==='helmet',dress=kind==='dress',face=kind==='youth',silk=kind==='regent'
 const src=read(silk||face?kind:war?'war':'silk')
 const {p,n,uv,idx}=src
 const points=[],normals=[],coords=[],index=[],ids=new Map()
 // Refine along the tangent planes so a cheek, ribbon or cuff does not
 // turn into a row of planar facets under the rim light.
 function vertex(i){
   if(ids.has(i))return ids.get(i)
   const k=points.length/3
   points.push(p[3*i],p[3*i+1],p[3*i+2]);normals.push(n[3*i],n[3*i+1],n[3*i+2]);coords.push(uv[2*i],uv[2*i+1])
   ids.set(i,k);return k
 }
 function between(i,j){
   const key=(min(i,j)+1)*65536+max(i,j)
   if(ids.has(key))return ids.get(key)
   const k=points.length/3
   const a=new T.Vector3().fromArray(points,i*3),b=new T.Vector3().fromArray(points,j*3)
   const na=new T.Vector3().fromArray(normals,i*3),nb=new T.Vector3().fromArray(normals,j*3)
   const d=b.clone().sub(a),mid=a.lerp(b,.5)
   if(na.dot(nb)>.53)mid.addScaledVector(na,-.17*d.dot(na)).addScaledVector(nb,.17*d.dot(nb))
   points.push(...mid.toArray());normals.push(...na.add(nb).normalize().toArray());coords.push((coords[i*2]+coords[j*2])*.5,(coords[i*2+1]+coords[j*2+1])*.5)
   ids.set(key,k);return k
 }
 for(let j=0;j<idx.length;j+=3){
   const a=idx[j],b=idx[j+1],c=idx[j+2]
   const avg=k=>(p[3*a+k]+p[3*b+k]+p[3*c+k])/3
   const x=abs(avg(0)),y=avg(1),z=avg(2)
   if(face){
     if(y<-.70)continue
   }else if(silk){
     // The retained scan is the fitted undercoat. Split skirts and sleeves
     // are independently articulated around their own joints.
     if(y>.603||y<.065||x>.214+.02*sat((y-.38)*6)||y>.445&&z>.122)continue
   }else if(dress){
     if(y>.578||(y>.42&&z<-.148&&x<.145)||y>.55&&x>.21)continue
   }else if(war){
     if(y<.532||y<.625&&(x<.063||z>.044)||x>.117)continue
   }else if(y<.602||x>.127||y<.64&&z>.008&&x<.058||y<.766&&z>.085&&x<.042)continue
   const u=vertex(a),v=vertex(b),w=vertex(c)
   if(portable||dress||war||face){index.push(u,v,w);continue}
   const f=between(u,v),g=between(v,w),h=between(w,u)
   index.push(u,f,h,f,v,g,h,g,w,f,g,h)
 }
 const geo=new T.BufferGeometry()
 for(let j=0;j<points.length;j+=3){
   let x=-points[j],y=points[j+1],z=-points[j+2]
   if(face){
     const jaw=Math.exp(-(((y+.30)/.26)**2))
     const bridge=Math.exp(-((x/.09)**2)-((y/.21)**2))
     x*=.154*(1.-.123*jaw-.073*sat((y-.22)*4))
     z=z*.153-.004-.0022*bridge
     y=y*.152+.0815
     // Soften the tip of the nose, bring out the zygoma and leave wider
     // planes on either side of the chin. Start/end hide below the skin.
     const front=sat((-z-.041)*30),cheek=Math.exp(-((y-.083)**2)/.00034-((abs(x)-.04)**2)/.00028)
     const mouth=Math.exp(-((y-.043)**2)/.000081-((abs(x)-.021)**2)/.000056)
     z+=front*(.0031*Math.exp(-((y-.074)**2)/.000094-x*x/.000102)-.0019*cheek-.0018*Math.exp(-((y-.017)**2)/.000181))
     y-=front*mouth*.00152
     const nostril=Math.exp(-((y-.067)**2)/.000135-x*x/.00038)
     x*=1.-.028*front*Math.exp(-((y-.042)**2)/.00059)-.079*front*nostril
     // The flat area above the lip catches direct sunlight. A shallow
     // philtrum and a marginal ridge keep that highlight off the mouth.
     const fold=Math.exp(-((y-.052)**2)/.000046-x*x/.000061)
     z+=front*fold*.00095*cos(x*576.)
     // The original bust includes flared shoulder roots that used to
     // reappear as jagged patches through the back of the raised collar.
     if(y<.041&&z>-.021){
       const q=sat((.041-y)/.039),taper=q*q*(3-2*q)*sat((z+.021)/.042)
       x*=1.-.166*taper
       z=.006+(z-.006)*(1.-.27*taper)
     }
   }
   else if(silk){
     x*=.78;z=.759*z+.019
     const collar=sat((y-.445)/.149)
     z=max(z,-.116+.031*collar);z+=.021*collar*sat((-z-.02)*16)
     y=(y-.032)*.924
     if(y>.421){z=max(z,-.073);y-=.017*sat((y-.42)/.1)}
     // Retain the original pleats on the rear and side seams. Keep the
     // inner front and hem behind the silk and waist binding at full stride.
     z=max(z,-.069)
     const taper=sat((.209-y)/.128)
     x*=.91-.16*taper
     y=max(.082,y);z=min(z,.14-.039*taper)
   }
   else if(war){x*=1.13;y=(y-.485)*1.018;z=(z-.025)*1.11}
   else if(dress){
     z+=.023
     y*=.956
     x*=.94
   }else{
     x*=.958;z=(z+.044)*.89;y=(y-.639)*.909
     if(z<-.05)z-=.001*sat((y-.103)/.05)
   }
   points[j]=x;points[j+1]=y;points[j+2]=z
   normals[j]*=-1;normals[j+2]*=-1
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geo.setIndex(index)
 return variants[kind]={geo,source:src.material}
}
function paint(kind,rival,wind,dye,eyes){
 const {source}=build(kind)
 const m=new T.MeshStandardMaterial({...source})
 if(kind==='youth'){
   m.normalScale.setScalar(.61)
   m.roughness=.91
 }
 m.customProgramCacheKey=()=>kind
 m.onBeforeCompile=s=>{
   if(eyes)s.uniforms.eyePulse=eyes
   if(kind==='youth')s.uniforms.complexion={value:complexion}
   s.uniforms.sway=wind;s.uniforms.tint={value:new T.Color(dye)}
   s.vertexShader='uniform float eyePulse; uniform vec4 sway;varying vec3 base;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     base=position;
     `+(kind==='youth'?`
       float lid=1.-smoothstep(.82,1.18,length((vec2(abs(base.x),base.y)-vec2(.0305,.1069))*vec2(46.,112.)));
       lid*=1.-smoothstep(-.078,-.058,base.z);
       transformed.y+=eyePulse*lid*(.105-base.y);
     `:kind==='regent'?`
       float sleeve=smoothstep(.225,.332,abs(base.x));
       float drape=(1.-sleeve)*(1.-smoothstep(-.766,-.026,base.y))*smoothstep(-.83,-.747,base.y);
       float cloth=atan(base.x,base.z+.0001);
       float folds=.008*sin(19.*cloth+.83*sin(6.*base.y))+.004*cos(33.*cloth-3.5*base.y);
       float billow=sin(sway.x*3.6+6.9*base.y+.62*sin(6.*cloth)+1.6*cloth);
       float wake=.04+.16*sway.y+.06*sway.w;
       float trailing=smoothstep(-.132,.13,base.z);
       transformed.xz+=drape*vec2(sin(cloth),cos(cloth))*(folds+.014*billow);
       transformed.x+=drape*(.043*sway.z+(.012+.032*sway.y)*billow);
       transformed.z+=drape*(wake*trailing+.013*sin(23.*base.y-2.2*sway.x));
       transformed.y+=drape*(.014*billow+trailing*wake*.39);
       float cuff=sleeve*(1.-smoothstep(-.37,.058,base.y));
       transformed.x+=cuff*(.045*sway.z+.017*billow);
       transformed.z+=cuff*(.032*billow+.135*sway.y+.05*sway.w);
       transformed.y+=cuff*(.031*billow+.08*sway.y);
     `:kind==='dress'?`
       float hem=1.-smoothstep(-.74,-.12,base.y);
       float crease=sin(49.*base.x+3.*sin(6.*base.y)+sway.x*2.);
       transformed.z+=hem*(.019*crease+.32*sway.y*smoothstep(-.105,.19,base.z));
       transformed.x+=hem*(.057*sway.z+.02*sin(sway.x+base.y*5.));
     `:kind==='helmet'?`
       float silk=smoothstep(.17,.34,base.z);
       transformed.x+=silk*(.037*sin(sway.x*4.)-.10*sway.z);
       transformed.y+=silk*(.021*sin(sway.x*6.+base.z*18.)+.084*sway.y);
     `:`
       float tip=1.-smoothstep(-.03,.116,base.y);
       if(base.z<.003){
          transformed.x=mix(transformed.x,sign(base.x)*.077,tip*tip);
          transformed.y-=tip*(.039+.024*cos(201.*base.x)+.008*sin(350.*base.z));
          transformed.z+=tip*(-.022+.052*sway.y);
          transformed.x+=tip*(.005*cos(13.*base.y+4.*sway.x)+.02*sway.z);
       }
       float slack=(1.-smoothstep(.0,.13,base.y))*smoothstep(.04,.16,base.z);
       transformed.x+=slack*(.018*sin(5.*sway.x+base.y*30.)-.038*sway.z);
       transformed.z+=slack*.07*sway.y;
     `))
   s.fragmentShader='uniform float eyePulse; uniform vec3 tint;varying vec3 base;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 paint=diffuseColor.rgb;
     `+(kind==='youth'?`
       vec2 dist=vec2(abs(base.x)-.0305,base.y-.1069);
       float front=1.-smoothstep(-.077,-.059,base.z);
       float socket=(1.-smoothstep(.50,1.13,length(dist*vec2(47.,120.))))*front;
       float skin=smoothstep(.017,.105,paint.r-paint.b);
       vec3 ivory=paint*vec3(.512,.554,.703);
       // Keep the sculpted cheek planes visible under the warm bounce.
       float chin=smoothstep(.007,.046,base.y);
       float fringe=1.-smoothstep(.12,.163,base.y);
       ivory*=.63+.37*chin*(.74+.26*fringe);
       float hairline=base.y+.50*abs(base.x-.007);
       ivory*=1.-.39*front*smoothstep(.133,.161,hairline);
       float temple=smoothstep(.032,.062,abs(base.x-.003));
       ivory*=1.-.18*temple*front*smoothstep(.062,.133,base.y);
       vec2 micro=vec2(base.x+.31*base.z,base.y+.42*base.z)*1739.;
       float pore=fract(52.982*fract(dot(floor(micro),vec2(.06711,.00584))))-.5;
       ivory*=1.+pore*.067*(1.-smoothstep(.7,2.35,fwidth(micro.x)));
       ivory*=1.-socket*.23;
       ivory*=1.-.21*front*smoothstep(.032,.073,abs(base.x));
       float cut=1.-smoothstep(.067,.102,base.y);
       float plane=smoothstep(.016,.027,abs(base.x)-.026*cut);
       ivory*=1.-.065*plane*front;
       vec2 orbit=dist*vec2(56.,128.);
       float canthus=1.-smoothstep(.84,1.24,length(orbit));
       ivory=mix(ivory,vec3(.282,.119,.083),canthus*.52*front);
       float crease=abs(dist.y-.00425-.019*dist.x-.00236*cos(103.*dist.x));
       ivory*=1.-.35*(1.-smoothstep(.00010,.00108,crease))*socket;
       float lower=dist.y+.0038-.016*dist.x+.00144*cos(133.*dist.x);
       float bias=(1.-smoothstep(.006,.017,abs(dist.x)))*front*(1.-eyePulse);
       ivory+=bias*vec3(.035,.017,.019)*exp(-pow(abs(lower)*834.,2.));
       ivory*=1.-.156*bias*exp(-pow(abs(lower+.00172)*644.,2.));
       vec2 lip=vec2(base.x*43.,(base.y-.042+.0006*cos(base.x*240.))*138.);
       float mouth=(1.-smoothstep(.6,1.16,length(lip)))*front;
       ivory*=mix(vec3(1.),vec3(.766,.787,.921),mouth);
       float split=base.y-.0426-.00044*sin(220.*abs(base.x));
       ivory*=1.-.59*mouth*(1.-smoothstep(.00023,.00092,abs(split)));
       ivory+=vec3(.032,.019,.015)*mouth*exp(-pow(abs(split+.00372)*799.,2.));
       float naris=length(vec2((abs(base.x)-.0098)*243.,(base.y-.064+.21*(abs(base.x)-.0098))*533.));
       ivory*=1.-.34*front*(1.-smoothstep(.28,1.18,naris));
       float blush=exp(-dot((dist-vec2(.013,-.023))*vec2(56.,105.),(dist-vec2(.013,-.023))*vec2(56.,105.)));
       ivory+=blush*front*vec3(.032,-.012,-.007);
       diffuseColor.rgb=mix(paint*vec3(.53,.62,.91),ivory,skin);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.308,.156,.119),socket*eyePulse);
       float brow=exp(-dot((dist-vec2(.005,.016))*vec2(50.,221.),(dist-vec2(.005,.016))*vec2(50.,221.)));
       diffuseColor.rgb*=1.-front*brow*.55;
       float arch=dist.y-.014+.23*abs(dist.x-.007)+.0004*sin(1870.*dist.x+350.*dist.y);
       float feather=exp(-pow(abs(arch)*357.,2.))*exp(-pow(abs(dist.x)*48.,4.));
       diffuseColor.rgb*=1.-feather*front*.42;
     `:kind==='regent'?`
       float dyeable=smoothstep(.036,.28,paint.g-paint.b)*smoothstep(.05,.28,paint.r-paint.b);
       float sleeve=smoothstep(.23,.31,abs(base.x));
       float v=mix((base.y+.77)/1.32,(base.y+.414)/.911,sleeve);
       float x=atan(base.x,base.z+.00001);
       float border=v+.007*sin(13.*x)+.003*cos(31.*x);
       float zari=1.-smoothstep(.001,.004,min(abs(border-.067),abs(border-.085)));
       float mist=smoothstep(.15,.83,v+.047*sin(6.*x)+.021*cos(17.*x));
       vec3 silk=mix(vec3(.025,.112,.151),vec3(.81,.915,.868),mist);
       silk=mix(silk,vec3(.021,.051,.078),1.-smoothstep(.0,.064,v));
       float weave=sin(1910.*vMapUv.y)*sin(1557.*vMapUv.x);
       float gold=max(zari,smoothstep(.78,.92,paint.r-paint.b)*.34);
       silk=mix(silk,vec3(1.,.545,.123),gold);
       float body=1.-smoothstep(.155,.219,abs(base.x));
       float lapel=(1.-smoothstep(.027,.037,abs((base.y-.335)*.506+base.x)))*smoothstep(.09,.255,base.y);
       float fold=(1.-smoothstep(.011,.017,abs((base.y-.335)*.49-base.x)))*smoothstep(.327,.381,base.y);
       float collar=max(lapel,fold)*(1.-smoothstep(-.114,-.03,base.z))*body;
       float shade=mix(.68,.93,1.-smoothstep(.36,.528,base.y));
       vec3 dyed=silk*(.155+.43*paint.r+.49*paint.g)*(.95+.034*weave);
       diffuseColor.rgb=dyed*shade*vec3(.27,.482,.678);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.083,.115),collar*.67);
     `:kind==='dress'?`
       float pale=smoothstep(.17,.8,paint.r);
       float trim=smoothstep(.02,.29,paint.b-paint.r);
       float thread=.94+.055*sin(2400.*vMapUv.y)+.027*sin(1734.*vMapUv.x);
       diffuseColor.rgb*=mix(vec3(1.),tint,clamp(trim+pale,0.,1.))*thread;
       diffuseColor.rgb+=vec3(.068,.034,.013)*trim*smoothstep(.91,.98,sin(108.*base.x+68.*base.y+sin(80.*base.y)*.47));
     `:kind==='helmet'?`
       if(base.y<.154+.030*smoothstep(.015,.085,abs(base.x))&&abs(base.x)<.077&&base.z<-.01)discard;
       if(base.y<.073&&base.z>.017)discard;
       diffuseColor.rgb*=mix(vec3(.44,.40,.39)*mix(vec3(1.),tint,.31),tint,smoothstep(.064,.28,paint.r-paint.g));
       if(base.y<.17&&abs(base.x)<.074)diffuseColor.rgb*=.37;
     `:`
       if(paint.r>paint.b*1.09+.026&&base.y<.211)discard;
       if(base.y<.08&&paint.r>.047)discard;
       if(base.y<.109&&base.z<-.003&&paint.b-paint.r>.038)discard;
       if(base.y<.067&&base.z<-.009&&abs(base.x)<.051)discard;
       if(base.y<.07&&base.z<-.012&&abs(base.x)<.063-.038*base.y)discard;
       float comb=sin((base.x-.052*base.y+.084*base.z)*3971.+sin(base.z*83.)*.77);
       diffuseColor.rgb*=.72+.32*comb+.20*sin(1736.*base.x+194.*base.z);
       diffuseColor.rgb*=mix(vec3(.255,.263,.34),tint,smoothstep(.06,.35,paint.b-paint.r));
       diffuseColor.rgb+=.003*vec3(.4,.5,1.);
     `))
   if(kind==='youth'||kind==='regent'){
     if(kind==='youth'){
       s.vertexShader='varying vec3 cheekAxis;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n cheekAxis=normalMatrix*vec3(1.,0.,0.);')
       s.fragmentShader='varying vec3 cheekAxis;uniform sampler2D complexion;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
         #include <normal_fragment_maps>
         vec2 skinUV=vec2(base.x+.32*base.z,base.y-.18*base.z)*16.65;
         vec2 detail=(texture2D(complexion,skinUV).rg-.5);
         normal=normalize(normal+.516*(detail.x*cheekAxis+detail.y*cross(cheekAxis,normal))*skin);
         float velvet=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
         diffuseColor.rgb+=vec3(.033,.008,.006)*velvet*skin;
         float oil=exp(-2580.*base.x*base.x)*front*smoothstep(.061,.083,base.y);
         roughnessFactor=clamp(roughnessFactor-.127*oil+.106*detail.x,.42,.92);
       `)
     }
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
       float fray=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
       outgoingLight=outgoingLight/(1.+outgoingLight*${kind==='youth'?'.34':'.28'});
       outgoingLight+=fray*vec3(.047,.066,.083);
       #include <opaque_fragment>`)
   }
 }
 return m
}

export function finery({root,head,torso,pelvis,limbs,skinMesh,veil,tail,rival,crown,bones}){
 const mask=faceplate(head,rival)
 const loop=new T.Group();torso.add(loop)
 const tailored=rival?null:swordRobe(loop,head,pelvis,limbs)
 if(rival){
   // The two layers of the standing collar dip into a V at the front.
   const throat=(a,u)=>{
     const fold=Math.pow(max(0,cos(a)),8)
     const r=.049+.019*u*u+.0022*sin(7*a+u*3)+.0015*cos(17*u)
     return new T.Vector3(sin(a)*r,.61-.085*u-fold*.024+.003*cos(6*a+u),-cos(a)*(r+.007+u*.01)-fold*.009+.004)
   }
   const cloth=new T.BufferGeometry(),v=[],idx=[]
   for(let i=0;i<=18;i++)for(let k=0;k<=64;k++){
     v.push(throat(k*Math.PI/32,i/18))
     if(i&&k){const j=i*65+k;idx.push(j-66,j-65,j-1,j-1,j-65,j)}
   }
   cloth.setFromPoints(v);cloth.setIndex(idx);cloth.computeVertexNormals()
   loop.add(new T.Mesh(cloth,new T.MeshStandardMaterial({color:0x163943,roughness:.68,side:T.DoubleSide})))
   for(let i=0;i<3;i++){
     const path=new T.CatmullRomCurve3(Array.from({length:64},(_,j)=>throat(j*Math.PI/32,.03+.103*i)),true)
     loop.add(new T.Mesh(new T.TubeGeometry(path,72,i===1?.0038:.0016,5,true),new T.MeshStandardMaterial({color:i===1?0x48857f:0xcc9c56,metalness:.44})))
   }
   const buckle=new T.Mesh(new T.OctahedronGeometry(.011),new T.MeshStandardMaterial({color:0xeab874,metalness:.5,roughness:.3}))
   buckle.position.set(0,.57,-.071);buckle.scale.set(1,1.6,.65);loop.add(buckle)
  
 }
 loop.visible=false
 const wind={value:new T.Vector4()}
 const general=rival===2||rival===6
 const dye=[0xeadac4,0x87ccec,0xff3a23,0x8960ad,0xffffee,0x5dbaa0,0x4057f0][rival]
 const eyes={value:0}
 const kind=!rival?'youth':general?'helmet':'coif'
 const cap=new T.Mesh(build(kind).geo,paint(kind,rival,wind,dye,eyes))
 cap.name=!rival?'沧溟 · 东方面容':general?'玄铁兜鍪':'墨发 · 束冠';head.add(cap)
 if(!rival)gaze(head,cap.geometry,eyes,wind)
 const silks=!rival||rival===1||rival===4
 let gown=null,partial=null
 if(silks){
   const cut=rival?'dress':'regent'
   const {geo}=build(cut)
   const bind=[],list=[],s=new T.Vector3()
   function bone(j,x,y,z,a=0){
     const id=list.length;list.push(j)
     bind.push(new T.Matrix4().makeRotationZ(-a).multiply(new T.Matrix4().makeTranslation(-x,-y,-z)))
     return id
   }
   const hip=bone(pelvis,0,0,0),spine=bone(torso,0,0,0)
   const sides=limbs.map(({s,thigh,shin,foot,arm,elbow,hand})=>({
     thigh:bone(thigh,.087*s,0,0,.12*s),shin:bone(shin,.139*s,-.41,0,.14*s),foot:bone(foot,.195*s,-.824,0),
     arm:bone(arm,.177*s,.45,0,(rival?.465:.594)*s),
     elbow:bone(elbow,(rival?.309:.339)*s,rival?.19:.211,0,(rival?.392:.612)*s),
     hand:bone(hand,(rival?.41:.491)*s,rival?-.054:-.005,0,rival?0:.49*s)
   }))
   if(!geo.attributes.skinIndex){
     const idx=[],wt=[]
     for(let j=0;j<geo.attributes.position.count;j++){
       s.fromBufferAttribute(geo.attributes.position,j)
       const x=abs(s.x),y=s.y,z=s.z,side=sides[s.x>0?1:0]
       let weights={}
       const belt=rival&&(s.x<-.156&&z<-.013&&abs(s.x+.14-.235*y)<.084&&y<.22)
       if(!rival)weights[spine]=1
       else if(belt)weights[hip]=1
       else if(y<-.03&&x<.303){
         const follow=sat((-y-.03)*1.86)*(.38+.62*sat((-y-.58)*9))
         const knee=sat((-y-.298)*4.5),ankle=sat((-y-.77)*12)
         weights[hip]=1-follow
         weights[side.thigh]=follow*(1-knee);weights[side.shin]=follow*knee*(1-ankle);weights[side.foot]=follow*ankle
       }else{
         const sleeve=rival?sat((x-.124-.157*(.44-y))/.097)*sat((y+.27)*7.8):sat((x-.131-.183*(.48-y))/.079)
         const elbow=sat((.263-y)*6.05),hand=rival?sat((-.022-y)*13):sat((x-.446)*17)*sat((y+.139)*7)
         const lower=sat((.184-y)*7.6)
         weights[hip]=(1-sleeve)*lower;weights[spine]=(1-sleeve)*(1-lower)
         weights[side.arm]=sleeve*(1-elbow);weights[side.elbow]=sleeve*elbow*(1-hand);weights[side.hand]=sleeve*hand
       }
       const rank=Object.entries(weights).sort((a,b)=>b[1]-a[1]).slice(0,4)
       const total=rank.reduce((s,x)=>s+x[1],0)
       for(let i=0;i<4;i++){idx.push(Number(rank[i]?.[0]||0));wt.push((rank[i]?.[1]||0)/total)}
     }
     geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
   }
   gown=new T.SkinnedMesh(geo,paint(cut,rival,wind,dye));gown.name=rival?'素绫 · 广袖仙袍':'沧溟 · 流云法衣'
   gown.bind(new T.Skeleton(list,bind),new T.Matrix4());gown.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.6)
   root.add(gown)
   partial=partials.get(skinMesh.geometry)
   if(!partial){
   partial=new T.BufferGeometry()
   for(const [name,a] of Object.entries(skinMesh.geometry.attributes))partial.setAttribute(name,a)
   const keep=new Set([head,crown,...bones.filter(b=>b.parent===limbs[1].hand&&b.position.y===-.068)].map(b=>bones.indexOf(b)))
   if(!rival)for(const {hand,shin,foot} of limbs){
     keep.add(bones.indexOf(shin));keep.add(bones.indexOf(foot))
     hand.traverse(b=>{if(b.isBone)keep.add(bones.indexOf(b))})
   }
   const ids=partial.attributes.skinIndex,arr=skinMesh.geometry.index.array,sub=[]
   for(let i=0;i<arr.length;i+=3)if(keep.has(ids.getX(arr[i])))sub.push(arr[i],arr[i+1],arr[i+2])
   partial.setIndex(sub);partials.set(skinMesh.geometry,partial)
   }
 }
 const full=skinMesh.geometry
 let alt=false
 const setStyle=b=>{
   if(!gown)return
   alt=b;gown.visible=b;loop.visible=b;skinMesh.geometry=b?partial:full
   tailored?.set(b)
   for(const m of [...torso.children,...pelvis.children])if(m.isMesh)m.visible=!b||veil.some(f=>f.geo===m.geometry&&Math.abs(f.kind)>0)
 }
 setStyle(rival===0||rival===1||rival===4)
 if(general){tail.visible=false;crown.scale.setScalar(.000001)}
 else if(rival===1||rival===5)crown.scale.setScalar(.39)
 else if(rival===4)crown.scale.set(.73,.43,.51)
 else if(rival===3)crown.scale.set(.78,1.1,.69)
 return {mask,openEyes(){eyes.value=0},get silk(){return alt},toggle(){setStyle(!alt);return alt},step(t,flow,windAction,blink,walk,fly,water,air){
   eyes.value=blink;wind.value.set(t,flow.wind,flow.side,windAction)
   tailored?.update(t,flow,windAction,walk,fly,water,air)
 }}
}
