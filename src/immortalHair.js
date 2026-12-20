import * as T from 'three'
import {drapeNormals} from './drapeNormals'
import {strands,fibre} from './heroFabric'

const {cos,sin,sqrt,abs,pow,max,min}=Math,TAU=2*Math.PI
const slices=[[.008,.265],[.296,.526],[.555,.734],[.756,.87],[.889,.943],[.967,.994]]
const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
// Radius (mm) from the centre of the fitted head, every 15 degrees from brow
// to nape. The lining is just beyond the skin and below the combed locks.
// A spherical skullcap used to clip at the temple and expose the crown.
const profile=[
 [ 45, 98, 96, 92, 85, 70, 60, 57, 59, 61, 63, 68, 70, 70],
 [ 80, 99, 96, 92, 85, 77, 72, 70, 77, 76, 81, 86, 89, 89],
 [115, 99, 97, 94, 86, 84, 81, 81, 86, 89, 94, 98,100,100],
 [135, 98, 97, 95, 89, 85, 82, 80, 85, 90, 95, 99,101,101],
 [150, 96, 98, 96, 89, 84, 81, 80, 83, 88, 94, 97,100,101],
 [165,100,102, 98, 89, 81, 78, 77, 80, 85, 90, 95, 98, 99],
 [180, 98, 97, 92, 85, 79, 75, 73, 76, 80, 84, 89, 94, 96],
 [195, 90, 88, 82, 77, 71, 67, 65, 67, 71, 76, 82, 87, 90],
 [210, 75, 73, 67, 60, 55, 52, 51, 53, 57, 63, 69, 74, 77],
 [223, 52, 50, 44, 39, 35, 33, 33, 35, 38, 42, 48, 53, 56],
 [232, 24, 23, 21, 18, 15, 14, 14, 15, 16, 18, 22, 23, 24],
 [234,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0]
]
const hairline=[155,159,149,134,112,95,107,110,81,68,62,57,54]
function sample(row,f,offset){
 const x=f*12,i=min(11,Math.floor(x)),t=x-i,j=i+offset
 const a=row[max(offset,j-1)],b=row[j],c=row[j+1],d=row[min(offset+12,j+2)]
 return b+(c-b)*t*t*(3-2*t)+.5*t*(1-t)*((c-a)*(1-t)+(b-d)*t)
}
function foundation(v,u,s){
 const start=sample(hairline,u,0)+.32*sin(u*43)*s+.21*sin(u*137)-.35*cos(u*28)
 const y=start+(234-start)*sin(v*1.570796)
 const f=u+.182*sin(u*Math.PI)*ease(v*1.75)
 let j=0
 while(j<profile.length-2&&profile[j+1][0]<y)j++
 const a=profile[j],b=profile[j+1],t=(y-a[0])/(b[0]-a[0])
 const r=((1-t)*sample(a,f,1)+t*sample(b,f,1))*.001
 return [s*r*sin(Math.PI*f),.001*y,.004-(r+.002*v**16)*cos(Math.PI*f),-1]
}

// Interpolate the root-to-tip direction, rather than deriving a constant
// highlight for each triangle. The moving shell uses the very same stencil.
function directions(g,patches){
 const {position,combAxis}=g.attributes,p=position.array,out=combAxis.array
 for(const [base,rows,stride] of patches){
   const step=3*stride
   for(let row=0;row<=rows;row++){
     const start=base*3+row*step
     for(let i=start;i<start+step;i+=3){
       const lo=row?i-step:i,hi=row<rows?i+step:i
       const x=p[hi]-p[lo],y=p[hi+1]-p[lo+1],z=p[hi+2]-p[lo+2]
       const inv=1/sqrt(max(1e-16,x*x+y*y+z*z))
       out[i]=x*inv;out[i+1]=y*inv;out[i+2]=z*inv
     }
   }
 }
 combAxis.needsUpdate=true
}

// Keep the existing rig, coloured interior and exportable tube meshes.
// The core lies in the shade of the outer wisps. Its old wet clearcoat
// made each five-sided bundle look like a separate blue plastic rod.
function shadeCore(core){
 if(!core?.material)return
 const m=core.material,prepare=m.onBeforeCompile
 m.roughness=.84
 m.customProgramCacheKey=()=>'gathered-hair-18'
 m.onBeforeCompile=function(s,renderer){
   prepare.call(m,s,renderer)
   s.vertexShader='varying vec2 coreFiber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoreFiber=uv;')
   s.fragmentShader='varying vec2 coreFiber;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float widthUV=coreFiber.x+.015*sin(coreFiber.y*16.);
     float weave=(1.-smoothstep(.012,.042,fwidth(widthUV)))*(.105*cos(119.*widthUV)+.076*sin(166.*widthUV));
     vec3 bodyLight=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*.58;
     float combed=.5+.5*cos(52.*widthUV+1.4*cos(96.*widthUV));
     float grain=.44+combed*.27+weave;
     outgoingLight=bodyLight*vec3(.48,.46,.39)*(.79+weave)+vec3(.0023,.0029,.0042)*grain;
     #include <opaque_fragment>`)
 }
}

// The texture stores dense ribbons on the left and stray fibres on the right.
export function silkHair(head,core,crown){
 shadeCore(core)
 const wind={value:new T.Vector4()}
 const m=new T.MeshStandardMaterial({map:strands,alphaTest:.425,roughness:.775,side:T.DoubleSide,vertexColors:true})
 m.name='玄丝 · 发束'
 m.customProgramCacheKey=()=>'knotted-hair-18'
 m.onBeforeCompile=s=>{
   s.uniforms.breeze=wind;s.uniforms.fibre={value:fibre}
   s.vertexShader='uniform vec4 breeze;attribute vec2 curl;attribute vec3 combAxis;varying vec4 comb;varying float lining;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      comb=vec4(normalMatrix*combAxis,curl.y);
      lining=clamp(-curl.x,0.,1.);
      float wave=sin(2.32*breeze.x+curl.y+12.7*position.y);
      float drop=max(0.,curl.x)*max(0.,curl.x);
      transformed.x+=drop*(.038*breeze.z+.007*wave);
      transformed.y+=drop*(.036*breeze.y+.019*breeze.w);
      transformed.z+=drop*(.102*breeze.y+.006*wave+.018*breeze.w);
   `)
   s.fragmentShader='uniform sampler2D fibre;varying vec4 comb;varying float lining;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 hairGuide=texture2D(fibre,vMapUv).rgb;
      float value=.59+hairGuide.b*.78;
      float root=vMapUv.x+.0018*sin(vMapUv.y*5.+comb.w);
      float fineHair=sin(1627.*root+2.57*sin(root*180.))+.56*cos(2377.*root+.67*vMapUv.y);
      float individual=1.-smoothstep(.00079,.00233,fwidth(root));
      value*=.94+.207*fineHair*individual+.111*cos(623.*root)*individual;
      diffuseColor.rgb*=value*vec3(.264,.316,.391);
      diffuseColor.a=mix(diffuseColor.a,1.,lining);
    `).replace('#include <opaque_fragment>',`
      vec3 hairDir=normalize(comb.xyz+vec3(1.e-8));
      vec3 eye=normalize(vViewPosition);
      vec3 halfLobe=normalize(eye+vec3(-.56,.74,.37));
      float scatter=dot(hairDir,halfLobe)+(.5-hairGuide.g)*.16+.026*sin(comb.w);
      float glint=pow(clamp(1.-scatter*scatter,0.,1.),15.);
      float fiber=clamp(.97+1.85*(hairGuide.r-.5),.27,1.85);
      float edge=pow(clamp(1.-abs(dot(normal,eye)),0.,1.),4.);
      float wisp=(.42+.52*vMapUv.y)*(1.-.79*lining);
      vec3 broad=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
      float combed=.5+.5*cos(283.*root+1.2*sin(root*102.+vMapUv.y*3.));
      float ridge=(combed-.5)*(1.-smoothstep(.003,.009,fwidth(root)));
      float grain=.67+.36*ridge+.19*individual*fineHair;
      float atRoot=lining*smoothstep(.952,.986,vMapUv.y);
      // Dual fibre glints. The broader lobe follows the skylight, while
      // the narrow warm reflection turns with the actual sun and head.
      vec3 sheen=vec3(.014,.019,.027)*glint;
      #if NUM_DIR_LIGHTS > 0
        vec3 keyDir=directionalLights[0].direction;
        float shine=dot(hairDir,normalize(eye+keyDir))-.092+.176*(hairGuide.g-.5);
        float mirror=pow(clamp(1.-shine*shine,0.,1.),34.);
        float lambert=clamp(.28+.72*dot(normal,keyDir),.08,1.);
        sheen+=.012*directionalLights[0].color*(.45+.55*edge)*mirror*lambert;
      #endif
      outgoingLight=mix(broad,outgoingLight,.34)*vec3(.55,.61,.68)*(.57+.43*value)
        +vec3(.00167,.0021,.0031)*grain+vec3(.009,.004,.001)*atRoot*grain
        +sheen*fiber*value*wisp*(.92+.51*ridge)+vec3(.0037,.0054,.007)*edge*wisp;
      #include <opaque_fragment>
    `)
 }
 let seed=166
 const noise=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
 const mobile=matchMedia('(pointer:coarse)').matches
 function batch(title){
   const p=[],uv=[],c=[],dec=[],index=[],patches=[]
   function card(r,s,f,slice,shade,phase){
     const base=p.length/3,[x1,x2]=slices[slice]
     patches.push([base,r,s+1])
     for(let i=0;i<=r;i++){
       const t=i/r
       for(let j=0;j<=s;j++){
         const u=j/s,q=f(t,u)
         p.push(q[0],q[1],q[2]);uv.push(x1+u*(x2-x1),.984-.969*t);dec.push(q[3]||0,phase)
         const a=shade*(1+.22*sin((u+phase)*10.+t*3.))
         c.push(a,a,a)
         if(i&&j){const k=base+i*(s+1)+j;index.push(k-s-2,k-s-1,k,k-s-2,k,k-1)}
       }
     }
   }
   function finish(){
     const g=new T.BufferGeometry()
     for(const [name,arr,d] of [['position',p,3],['uv',uv,2],['color',c,3],['curl',dec,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,d))
     g.setAttribute('combAxis',new T.BufferAttribute(new Float32Array(p.length),3))
     g.setIndex(index);g.computeVertexNormals()
     directions(g,patches)
     const mesh=new T.Mesh(g,m);mesh.name=title;head.add(mesh)
     mesh.frustumCulled=false
     return g
   }
   return {card,finish,patches}
 }
 const scalp=batch('墨发 · 云鬓')
 // Guide curves run root to tip. Roll is in the fibre's local frame so
 // temple hairs can slip behind the ear instead of lying flat on the skin.
 function lock(nodes,width,slice,options={}){
    const {side=0,depth=0,taper=.38,free=0,curl=.12,delicate=false,shine=1,root=.47}=options
    const curve=new T.CatmullRomCurve3(nodes.map(x=>new T.Vector3(...x)))
    const slim=width<.0038
    const n=mobile?11:delicate?13:slim?19:22,columns=delicate?1:slim?2:mobile?3:5
    const phase=noise()*TAU
    const spine=curve.getPoints(n)
    const normals=spine.map((p,i)=>{
       const tangent=spine[min(i+1,n)].clone().sub(spine[max(i-1,0)]).normalize(),t=i/n
       const r=new T.Vector3(1,side+curl*sin(t*4.6+phase),depth+curl*cos(t*5.+phase))
       r.addScaledVector(tangent,-r.dot(tangent)).normalize()
       const out=new T.Vector3().crossVectors(tangent,r).normalize()
       return [r,out]
    })
    scalp.card(n,columns,(t,u)=>{
      const i=Math.round(t*n),p=spine[i],[rx,ry]=normals[i],v=u*2-1
      const w=width*(root+(1-root)*sin(Math.PI*min(1,t*1.12+.012)))*(1-taper*t*t)
      const b=w*.251*(1.-v*v)
      return [p.x+rx.x*w*v+ry.x*b,p.y+rx.y*w*v+ry.y*b,p.z+rx.z*w*v+ry.z*b,free*max(0,(t-.24)*1.315)]
    },slice,(.72+noise()*.62)*shine,phase)
 }
 // Combed cap. Unequal roots, slightly off-centre part and a tiny widow's peak.
 for(const s of [-1,1]){
   const rows=mobile?12:21
   for(let i=0;i<rows;i++){
     const f=(i+.31+.26*noise())/rows,b=f*f,n=.0022*noise()
     const edge=.1562+.0052*sin(f*4.15)-.031*f**4+.00048*sin(26*f+s*7)
     const x0=.0048+.0596*s*f
     lock([[x0,edge-.0008,-.085+.033*b],
          [.006+s*.061*f,edge+.005,-.0973+.033*b-n],
          [.011+s*.067*f,.187-.047*b,-.100+.048*b-n],
          [.009+s*.072*f,.215-.043*b,-.077+.047*b-n],
          [.002+s*.066*f,.234-.044*b+n,-.027+.028*b],
          [s*.054*f,.237-.025*b+n,.023+.015*b],
          [s*.03*f,.23,.074]],(.0091+.0034*noise()),i%3,{side:-s*.64*f,depth:s*.85*f,curl:.111,taper:.2,root:.108})
   }
   for(let i=0;i<(mobile?10:17);i++){
     const f=i/(mobile?10:17),n=.002*cos(14*i)
     lock([[s*(.05+.018*f),.143-.053*f,-.071+.034*f],
       [s*(.064+.009*f),.155-.058*f,-.057+.03*f],
       [s*(.072+.006*f+n),.178-.061*f,-.026+.015*f],
       [s*(.071+.01*f+n),.197-.077*f,.012+.008*f],
       [s*(.059+.017*f),.22-.072*f,.048+.008*f],
       [s*(.029+.028*f),.23-.057*f,.072+.003*f],
       [s*.006,.231,.079]],.0113,i%3,{side:-s*3,depth:s*1.3,curl:.23,taper:.37,root:.14})
   }
   for(let i=0;i<(mobile?8:14);i++){
     const f=(i+.5)/(mobile?8:14),a=f*1.46
     lock([[s*.059*sin(a),.042+.046*f,.071*cos(a)+.006],
       [s*.07*sin(a),.077+.031*f,.092*cos(a)+.008],
       [s*.076*sin(a),.114+.017*f,.097*cos(a)+.009],
       [s*.068*sin(a),.16+.008*f,.104*cos(a*.84)+.009],
       [s*.051*sin(a),.19,.099*cos(a*.63)+.007],
       [s*.023*sin(a),.224,.081]],.0118,i%3,{side:-s*.26,depth:-s*2.47*f,taper:.3})
   }
   // The underlayer turns behind the helix of the ear. Visible gaps between
   // locks now have hair in shadow, just like the roots at the nape.
   scalp.card(mobile?13:21,mobile?24:42,(v,u)=>foundation(v,.34*u+.66*u*u*(2-u),s),0,.81,1.6*s)
   // Cover the join from the lifted hair at the nape to the bound tail.
   for(let j=0;j<(mobile?7:14);j++){
     const a=1.7+j*.11
     lock([[s*.066*sin(a),.059,-.081*cos(a)],
       [s*.077*sin(a),.101,-.099*cos(a)+.005],
       [s*.076*sin(a),.159,-.095*cos(a)+.027],
       [s*.044*sin(a),.208,-.054*cos(a)+.066],
       [s*.026*sin(a),.225,.097]],.0127,j%3,{side:s*.309,depth:s*1.31*cos(a),root:.18,taper:.5})
   }
   // A few locks escape the binding. The two sides have different lengths.
   const n=mobile?10:17
   for(let j=0;j<n;j++){
     const u=j/n,r=noise(),x=s*(.054+.02*u)
     const z=.053*u
     const y=.021-.116*r-.079*u+.014*s+.039*sin(15*u),width=.0021+noise()**1.6*.00551
     lock([[.001+s*(.014+.035*u),.208-.019*u,-.071+.018*u],
       [.006+s*(.032+.027*u),.178-.012*u+.008*(r-.5),-.099+z*.54+.003*sin(j*1.7)],
       [s*(.052+.018*u),.134+.012*r,-.089+.77*z],
       [x+s*(.006+.006*sin(15*u)),.087,-.076+.86*z],
       [x+s*(.005+r*.01),.033,-.057+z+.012*sin(12*u)],
       [s*(.067+u*.029+r*.006),y*.72+.008,-.038+z+.023*cos(16*u)],
       [s*(.052+u*.061+r*.016),y,-.041+z+.042*sin(9*u+s)]],
       width,j%3===1?4:j%3,{side:-s*.08,depth:s*.82,taper:.999,free:.75+.32*r,curl:.54,root:.094})
   }
   for(let i=0;i<(mobile?7:17);i++){
      const f=noise(),r=noise(),o=.014*f
      lock([[.004+s*(.007+f*.024),.214,-.078],[s*(.023+o),.178,-.101],[s*(.043+o),.146,-.101+.012*f],
        [s*(.052+o+.005*r),.104+.012*r,-.086+.01*f],
        [s*(.054+o+.012*r),.069+.039*r,-.075-.011*r+.014*f],
        [s*(.06+o+.009*r),.011+.077*r,-.074+.008*f]],
        .00063+noise()*.0017,i%2?5:4,{taper:.973,delicate:true,free:.28,depth:.36*s})
   }
   // Asymmetric wisps sweep across the hairline. Their free ends can
   // move under the pin independently without obscuring either iris.
   for(let i=0;i<(mobile?10:17);i++){
      const r=noise(),f=i/(mobile?10:17),j=noise(),u=s>0?1:.49
      const dist=u*(.009+.008*f),cross=s>0?-.01:.006
      lock([[cross,.211+.011*j,-.076],[cross+s*(.005+.008*r),.189,-.105],
        [s*(.006+.009*f),.167,-.1055-.003*r],
        [s*(.024+.011*f),.159-dist,-.098+.003*j],
        [s*(.039+.012*f),.151-dist*1.52,-.09+.002*j],
        [s*(.05+.012*f),.139-dist*2.32,-.081+.003*r],
        [s*(.052+.014*f),.09+.029*j-.035*r,-.076+.008*f-.006*sin(f*10)]],
        i%4===0?.0043:.00054+.0017*r,2+i%4,{side:-s*.65,depth:s*.7,root:.07,taper:.992,free:.104+.18*f,curl:.21,shine:1.08})
   }
   // Finer sections sweep outwards from the part. Taper the roots into the
   // crown to avoid squared ends at grazing angles.
   for(let i=0;i<(mobile?15:33);i++){
     const f=i/(mobile?15:33),n=noise(),o=noise()
     const rootLine=.1554+.0056*sin(5.41*f)
     lock([[.006+s*(.004+.048*f),rootLine-.0007-o*.0016,-.085+.025*f*f],
       [.004+s*(.006+.046*f),rootLine+.004,-.097+.019*f*f],
       [.009+s*(.013+.041*f),.186-.014*f,-.103+.025*f*f],
       [.002+s*(.021+.052*f),.208-.034*f,-.091+.045*f*f],
       [s*(.023+.052*f),.233-.053*f,-.053+.032*f],
       [s*(.021+.05*f),.241-.055*f,.002],
       [s*.03*f,.227,.073]],.0015+.0023*n,i%2?4:3,{side:-s*.71*f,depth:1.063*s*f,root:.04,taper:.84,shine:1.11})
   }
   for(let j=0;j<(mobile?7:14);j++){
      const f=j/(mobile?7:14),n=noise(),d=.008*f,r=.018*f
      lock([[.01+s*(.013+d),.222,-.064],
       [.004+s*(.017+r*.47),.201,-.098],[.004+s*(.022+r),.175,-.104+d],
       [.001+s*(.026+r),.155,-.101+.008*f],[s*(.042+r),.129,-.098+.007*f],
       [s*(.051+r),.09,-.084+.008*f],[s*(.051+r),.072-.039*n,-.081+.009*f]],
       .00077+.0019*n,3+j%3,{side:-s*.612,depth:.726*s,taper:.973,root:.073,free:.22+n*.14})
   }
   for(let i=0;i<10;i++){
     const f=noise(),r=noise()
     lock([[s*(.05+f*.018),.179,-.046],[s*(.075+f*.006),.135,-.031+.026*f],
       [s*(.073+.013*f),.105,-.028+.049*f],[s*(.081+.006*f),.069,-.025+.066*f],
       [s*(.083+.006*f),.015,.009+.053*f],[s*(.093+.018*f),-.048,.072+.061*f],
       [s*(.118+.044*f),-.139-.093*r,.134+.063*f]],i%2?.002:.0053,i%5,{free:.67,depth:s*.61,taper:.98})
   }
 }
 // Tucked and wrapped beneath the pin. The vertical grain on this section
 // joins the swept nape to the free hair and covers the open end of the core.
 scalp.card(13,mobile?20:34,(v,u)=>{
   const t=(.5-v)*3.04,r=cos(t),a=TAU*u+.47*sin(t)
   return [.039*r*sin(a),.207+.025*sin(t),.101-.042*r*cos(a)-.013*sin(t),-1]
 },0,.72,1.2)
 const freeHairSeed=seed
 // Short soft roots break up the silhouette without exposing a band of
 // skin between the forehead and the swept-up sections.
 for(const s of [-1,1]){
   const n=mobile?15:29
   for(let j=0;j<n;j++){
     const f=(j+.68*noise())/n
     const [x,y,z]=foundation(0,.097*f,s),bend=s*(.0016+.003*noise())+.0009
     const lift=.0009+.0017*noise()
     lock([[x,y-lift,z-.00029],[x+.19*bend,y+.0036,z-.0026],
       [x+.43*bend,y+.0094,z-.0041],[x+bend,y+.018,z-.0054],
       [x+1.4*bend,y+.025,z-.0042]],.00046+.00061*noise(),3+j%3,
       {root:.11,taper:.88,curl:.043,depth:.18*s,delicate:true,shine:.93})
   }
 }
 // Spiral grain follows the old bound knot. Work in the pin's local frame
 // so the bronze bands, comb and jade setting remain completely independent.
 if(crown){
   crown.updateMatrix()
   const knot=(v,u,rise)=>{
     const across=(u-.5)*3.13,wrap=(v-.5)*3.99,c=cos(across)
     const roll=.08+.14*sin(1.42*wrap)+.108*sin(across)
     const x=(.0396+rise)*sin(wrap)*c,z=(.0386+rise)*sin(across)
     const y=.035+(.0488+rise)*cos(wrap)*c
     return new T.Vector3(x*cos(roll)-z*sin(roll),y,
       .001+z*cos(roll)+x*sin(roll)).applyMatrix4(crown.matrix).toArray()
   }
   scalp.card(mobile?12:20,mobile?16:26,(v,u)=>[...knot(v,u,0),-1],0,.98,1.24)
   const n=mobile?10:18
   for(let j=0;j<n;j++){
     const phase=noise()*TAU
     scalp.card(mobile?11:20,mobile?2:3,(v,u)=>{
       const x=2*u-1,t=sin(Math.PI*v)
       const crest=.00025+.00195*(1-x*x)*t*(.79+.21*cos(v*5+phase))
       const arc=(j+.5+.76*x+.22*sin(v*6+phase)*t)/n
       return knot(v,.021+.958*arc,crest)
     },j%3,.94+.26*noise(),phase)
   }
 }
 for(const s of [-1,1])for(let i=0;i<(mobile?5:9);i++){
    const f=i/(mobile?5:9),x=s*.037*f
    lock([[x*.62,.222,.069],[x*.79,.232-.005*f,.093],
      [x,.225-.004*f,.123-.022*f*f],[x,.206,.144-.031*f*f],
      [x*.87,.187,.132-.022*f*f],[x*.65,.176,.12-.011*f*f]],
      .0074,i%3,{side:-s*.76*f,depth:-s*1.2*f,taper:.48,root:.19})
 }
 // Fine roots at the part and loose asymmetrical temple curves. The ties
 // keep the eyes visible, even with the lateral wind of a fast turn.
 for(let k=0;k<(mobile?5:9);k++){
   const f=k/(mobile?5:9),n=noise()
   lock([[.016+.003*f,.193,-.091],[.007+.004*f,.171,-.104],
     [-.006-.006*f,.155+.002*f,-.106+.001*n],
     [-.014-.006*f,.143+.006*f+.001*n,-.105+.002*f],
     [-.028-.007*f,.133+.007*f,-.097+.003*f],
     [-.042-.006*f,.125+.007*f,-.09],
     [-.05-.006*f,.104+.014*n,-.082+.002*f],
     [-.055-.007*f,.071+.02*f+.011*n,-.077+.006*f]],
     (k===2?.00137:k===0?.00019:.00032+.00043*n),k===2?3:k%2+4,
     {free:.216+.11*f,root:.13,curl:.14,taper:.99,shine:1.21,depth:-.53,side:-.63})
 }
 for(let k=0;k<(mobile?6:15);k++){
   const f=k/(mobile?6:15),n=noise(),q=noise()
   lock([[.007+.01*f,.182,-.094],[.012+.004*f,.166,-.103],
     [.019+.007*f,.151+.002*n,-.104],
     [.036+.008*f,.14+.01*f,-.097+.004*f],
     [.047+.005*f,.112+.01*f,-.089+.004*n],
     [.056+.002*f,.077+.02*n,-.077],
     [.064+.006*f,.034+.024*q,-.078+.007*n]],
     k===2?.0026:.00071+.00062*n,k===2?3:4+k%2,
     {free:.33+.113*f,root:.13,curl:.26,taper:.99,shine:1.29,depth:.57,side:.54})
 }
 seed=freeHairSeed
 scalp.finish()
 const tail=batch('墨发 · 长束'),plumes=[],count=mobile?20:35,cols=mobile?2:3
 for(let k=0;k<count;k++){
   const a=k*2.399963,r=sqrt((k+.3)/count),n=noise()
   const strand={a,r,x:cos(a)*r,y:sin(a)*r,l:.68+n*.306+r*.068,thick:(.024-.015*r)*(.8+noise()*.4),twist:1.41*noise()}
   plumes.push(strand)
   tail.card(17,cols,()=>[0,0,0],r>.9?4:k%4,.69+noise()*.48,a)
 }
 // A few narrower flyaway strands catch the light around the heavy core.
 // The existing plumes keep their seeds, guide lengths and tip positions.
 for(let j=0;j<(mobile?5:11);j++){
   const a=j*2.399963+.47,r=1.04+.16*noise()
   plumes.push({a,x:cos(a)*r,y:sin(a)*r,l:.72+.28*noise(),thick:.0028+.0041*noise(),twist:1.55*noise()})
   tail.card(17,cols,()=>[0,0,0],j%2+3,.94+.33*noise(),a)
 }
 const g=tail.finish(),pos=g.attributes.position
 pos.setUsage(T.DynamicDrawUsage)
 g.attributes.combAxis.setUsage(T.DynamicDrawUsage)
 function update(t,flow,action,guide,walk,beat,W,neckLift){
    wind.value.set(t,flow.wind,flow.side,action)
    let idx=0
    for(const lock of plumes){
      const {a,x,y,l,thick,twist}=lock
      for(let i=0;i<=17;i++){
        const u=i/17,j=5*i,angle=guide[j],sweep=guide[j+1],ra=sin(angle),rb=cos(angle),ca=cos(sweep),cb=sin(sweep)
        const phase=.711*t-6.1*u+a*.39+.28*sin(a+.36*t)
        const bend=.021*(1+flow.wind)*u*sin(phase)
        const bind=1-ease(u*5.8),v=.022+u*(.046+.016*flow.speed)+.012*bind
        let px=guide[j+2]*l+v*x+bend+.041*u*u*walk*sin(beat-7*u)
        const spread=(v*.73*y+.021*u*cos(phase))
        let py=.209+.006*bind+guide[j+3]*l+ra*spread+.012*u*u*sin(1.35*phase)
        if(W)py+=W*u*(.33*neckLift+.097*cos(phase))
        let pz=.103-.005*bind+.021*u+guide[j+4]*l+rb*spread+.011*u*u*cos(phase)
        const inner=min(1,max(0,(.143-py)/.155))
        pz+=inner*inner*(3-2*inner)*max(0,.174+abs(spread)*.56-pz)
        const roll=a+twist*u+.37*sin(3*u+a),sl=sin(roll),cl=cos(roll)
        const width=thick*(1-.42*bind*bind)*(.91-.88*pow(u,2.36))*(.88+.27*sin(6*u+a))
        for(let c=0;c<=cols;c++){
          const h=(c/cols*2-1),arc=.28*(1-h*h)
          const across=width*(h*cl+arc*sl),out=width*(arc*cl-h*sl)
          pos.setXYZ(idx++,px+across*ca,py+across*cb*rb+out*ra,pz-across*cb*ra+out*rb)
        }
      }
    }
    pos.needsUpdate=true
    drapeNormals(g)
    directions(g,tail.patches)
 }
 return {update}
}
