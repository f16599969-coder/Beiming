import * as T from 'three'
import {drapeNormals} from './drapeNormals'
import {lingluo,yunjin,warp,crimson} from './heroFabric'

const {PI,abs,cos,sin,min,max,pow}=Math,tau=2*PI
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),lerp=(a,b,t)=>a+(b-a)*t
const white=[.386,.59,.738],jade=[.011,.047,.073],night=[.004,.019,.029],lake=[.049,.205,.247],navy=[.009,.024,.048]
const gold=[.596,.361,.153],steel=[.32,.429,.531],wine=[.36,.036,.044]
const ink=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t))
const tone=(c,s)=>c.map(x=>x*s)
const sample=(a,t)=>{
 const p=clamp(t)*(a.length-1),k=Math.min(a.length-2,Math.floor(p)),t0=p-k
 return lerp(a[k],a[k+1],t0)
}
function clothAtlas(){
 const mat=new T.MeshStandardMaterial({map:lingluo,side:T.DoubleSide,vertexColors:true,normalMap:warp,normalScale:new T.Vector2(.58,.58),roughness:.655})
 mat.name='月白绫罗 · 海水云锦'
 mat.customProgramCacheKey=()=>'tide-hem-17'
 mat.onBeforeCompile=s=>{
   s.uniforms.brocade={value:yunjin};s.uniforms.lotus={value:crimson}
   s.vertexShader='attribute vec3 ornament; varying vec3 stitch;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stitch=ornament;')
   s.fragmentShader='uniform sampler2D brocade; uniform sampler2D lotus; varying vec3 stitch;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      vec3 silk=diffuseColor.rgb;
      #include <color_fragment>
      vec3 woven=texture2D(brocade,vMapUv).rgb;
      float relief=smoothstep(.1,.55,woven.r);
      vec3 design=mix(vec3(.002,.023,.036)+woven*vec3(.222,.34,.418),vec3(.275,.185,.075),relief*.44);
      float damask=clamp((silk.g-.81)*6.8,-.24,.22);
      diffuseColor.rgb*=1.+damask;
      diffuseColor.rgb=mix(diffuseColor.rgb,design*(.43+.57*silk),stitch.x);
      if(stitch.z>.01)diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(lotus,vMapUv*vec2(2.,1.)).rgb*vec3(.462,.33,.43),stitch.z);
      float grain=sin(3261.*vMapUv.x)*cos(2457.*vMapUv.y);
      float smoothness=1.-smoothstep(.00031,.0022,fwidth(vMapUv.x));
      diffuseColor.rgb*=.96+.038*grain*smoothness;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=max(.26,roughnessFactor-stitch.y*.288-stitch.x*.141*relief);
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor=max(metalnessFactor,.5*stitch.y+.31*stitch.x*relief);
    `).replace('#include <opaque_fragment>',`
      float fres=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
      outgoingLight*=vec3(.779,.861,.965);
      outgoingLight+=vec3(.053,.081,.09)*fres+.009*vec3(.5,.7,.8)*stitch.x;
      outgoingLight=outgoingLight/(1.+outgoingLight*.413);
      #include <opaque_fragment>
    `)
 }
 return mat
}
// Vertex colours carry the garment's large-scale dye. The metal thread and
// two real brocades are separate from the tint for matched lighting on hems.
function panels(parent,material,name){
 const pos=[],uv=[],colors=[],dec=[],ids=[]
 function strip(cols,rows,location,paint,reverse=false){
   const start=pos.length/3
   for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
     const i=start+y*(cols+1)+x,u=x/cols,v=y/rows
     const [shade,a,b,o=0,g=0,r=0]=paint(u,v,x,y)
     pos.push(...(location?location(u,v,x,y):[0,0,0]));uv.push(a,b);colors.push(...shade);dec.push(o,g,r)
     if(y&&x){
       const a=i-cols-2,b=i-cols-1
       if(reverse)ids.push(a,i-1,b,b,i-1,i)
       else ids.push(a,b,i-1,b,i,i-1)
     }
   }
   return {start,cols,rows}
 }
 function build(dynamic=false){
   const g=new T.BufferGeometry()
   for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3],['ornament',dec,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
   if(dynamic)g.attributes.position.setUsage(T.DynamicDrawUsage)
   g.setIndex(ids);g.computeVertexNormals()
   const o=new T.Mesh(g,material);o.name=name;parent.add(o);o.frustumCulled=false;o.castShadow=true
   return {p:g.attributes.position,finish(){g.attributes.position.needsUpdate=true;drapeNormals(g)}}
 }
 return {strip,build}
}
function torsoPanels(parent,material){
 const {strip,build}=panels(parent,material,'云纹交领 · 右衽')
 const chest=[.071,.155,.199,.198,.194,.187,.174,.163,.158]
 const depth=[.074,.096,.11,.119,.125,.129,.121,.115,.109]
 // One common surface function for the tunic and its piped border. This
 // keeps the edge on the chest even at a tangent or at the centre crossing.
 function bodice(a,v){
   const p=sin(a),q=cos(a)
   const y=.578-.476*v-.022*p*p*(1-v)+.0027*cos(a*3.82+v)
   const fall=ease((v-.47)*2.2)
   const pleat=(cos(8*a+v*4+sin(5*v))*.0035+.0023*sin(16*a+v*2.4)+.0017*cos(a*27.+2*v))*(.34+.66*p)
     +fall*(.0035*sin(36*v+5.2*cos(a*2))+.0041*sin(21*a+v*5))*(.38+.62*p)
   return [(sample(chest,v)+pleat)*p,y,.006-(sample(depth,v)+pleat+(.009+.010*ease(v*7.3))*max(0,-q))*q]
 }
 function seam(px,py){
   let v=clamp((.578-py)/.476),a=0,z
   for(let k=0;k<5;k++){
     a=Math.asin(Math.min(.966,abs(px)/(sample(chest,v)+.0001)))
     const [x,h,d]=bodice(a,v)
     v=clamp(v+(h-py)/.476)
     z=d
   }
   const inner=-.102-.002*ease((.504-py)*11)
   return min(z,inner+.038*ease((abs(px)-.033)*18)+.052*ease((py-.51)*25))
 }
 // Wrapped neckline and inner tunic. The opening converges down the front
 // and clears both shoulders in overhead attacks.
 strip(80,34,(u,v)=>{
   const a=(u-.5)*tau,c=cos(a),s=sin(a),face=max(0,c)**4
   const back=max(0,-c),wrapped=1.-ease(4.4*v)
   const x=(sample([.061,.066,.074,.095,.102,.105,.115],v)+.025*back*wrapped)*(1.+.014*sin(9*a+3*v))*s
   const z=.006-c*(sample([.066,.072,.088,.104,.107,.105,.099],v)+.0012*sin(16*a+v*7)+.018*back*wrapped)
   const y=.591+.014*(1-c)-v*.199-face*(.014+.03*v)-.005*back*wrapped
   return [x,y,z]
 },(u,v,x,y)=>{
   let shade=y<3?white:y===3?steel:y<8?navy:ink(jade,lake,.23-.22*v)
   return [shade,3*u,v,y>=4&&y<8?.14:0,y===3?1:0]
 })
 for(const s of [-1,1]){
   const crossed=s>0
   const course=new T.CatmullRomCurve3([
     [0,.594,.068],[s*.059,.593,.049],[s*.072,.58,-.01],
     [s*.067,.548,-.086],[s*.057,.509,-.112],
     [s*.028,.455,-.127],[-s*.006,.411,-.132],
     ...(crossed?[[s*-.063,.327,-.135],[s*-.104,.24,-.123],[s*-.124,.122,-.074]]:[[-s*.022,.399,-.126]])
   ].map(p=>new T.Vector3(...p)))
   const spine=course.getSpacedPoints(55)
   const lift=crossed?.0056:0
   strip(22,55,(u,v,x,y)=>{
      const k=spine[y],d=spine[min(y+1,55)].clone().sub(spine[max(0,y-1)]).normalize()
      const g=ease((v*(crossed?1:.685)-.103)*4.82),mult=(u-.5)*(.04+.034*g)*(crossed?1:1-.61*ease((v-.853)*7))
      const m1=new T.Vector3(0,-1,0),m2=new T.Vector3(-d.y,d.x,0).multiplyScalar(s)
      const across=m1.lerp(m2,g).normalize()
      const fold=sin(u*PI)*.006+.00172*cos(6.28*u*3.2)+.0014*sin(v*19+u*3)
      const x0=k.x+mult*across.x+s*(1-g)*fold,y0=k.y+mult*across.y
      const z=lerp(k.z+mult*across.z,seam(x0,y0),ease((.568-y0)*22))
      const overlap=ease((.485-y0)*22)*ease((y0-.312)*18)
      const base=.0027+.49*fold+lift*overlap
      return [x0,y0,z-(base-.008*ease((abs(u-.5)-.406)*10.9))*g]
   },(u,v,j)=>{
     const rim=j===1||j===5||j===17||j===21
     const shade=rim?(j===1||j===21?steel:gold):j<4?white:j>17?jade:night
     return [tone(shade,.835+.15*sin(3.15*u)),u*.39,(crossed?2.1:1.43)*v,j>5&&j<17?.62:0,rim?.89:0,j===3?.58:0]
   },crossed)
   // Broad shoulder folds under the crossed edge follow the slope of the neck.
   strip(46,37,(u,v)=>{
      const r=ease((.256-v)*4.17),a=PI*u
      const [x,y,z]=bodice(a+.68*(1-u)*r,v)
      return [s*x,y,z]
   },(u,v)=>{
      const c=tone(white,.856+.124*sin(PI*u)-.072*cos(19*u-7*v)-.119*ease((v-.815)*5)-.106*cos(u*51.-v*7.6)*ease(v*2.1))
      const border=1.-ease(v*8.3-.36)
      return [ink(c,lake,.63*border),1.11*u,1.33*v,.08*border+.05]
   },s<0)
 }
 // Oblique sash with crimson inner cord and double gilt binding.
 for(let k=0;k<3;k++){
   strip(88,k===0?26:8,(u,v)=>{
     const a=(u-.5)*tau,c=cos(a),s=sin(a)
     const y=k===0?.159-.118*v-.007*sin(3*a):.136-.023*v-.033*(k-1)+sin(a+k*.93)*.021
     const r=.005*(k+1)+.002*cos(v*27+sin(7*a))-.003*sin(PI*v)
     return [(.178+r)*s,y,(.15+r)*-c+.009]
   },(u,v,x,y)=>{
     const goldEdge=k===0?[1,3,23,25].includes(y):y===1||y===7
     return [goldEdge?gold:k===0?night:k===1?wine:jade,3.52*u,v*(k===0?.51:.16),k===0&&!goldEdge?.41:0,goldEdge?.86:0,k===1&&!goldEdge?.69:0]
   })
 }
 // Bi-disc with inset carved ring, all in the same draw as the sash.
 for(const [r,w,z,color,highlight] of [[.036,.009,-.155,night,.51],[.034,.005,-.163,gold,.9],[.023,.008,-.165,lake,.25],[.013,.003,-.167,gold,.8]]){
   strip(48,9,(u,v)=>{
     const a=u*tau,b=v*tau,d=r+w*cos(b)
     return [d*sin(a)+.014,d*cos(a)+.108,z-w*sin(b)]
   },(u,v)=>[tone(color,.92+.16*sin(tau*u*9)),u*.67,v*.21,0,highlight])
 }
 build()
}
function neckline(material,parent){
 const {strip,build}=panels(parent,material,'内领 · 月白襟边')
 // Cut against measured cross sections of the neck. Wrap the top seam
 // inwards, covering the actual open edge even when looking up the jaw.
 const bound=[.061,.056,.052,.052,.055,.063,.08,.087,.088,.087]
 strip(88,18,(u,v,i,j)=>{
   const a=(u-.5)*tau,c=cos(a),s=sin(a),t=max(0,(j-3)/15)
   const throat=max(0,c)**5,turn=j<4?[.022,.007,.0014,0][j]:0
   const collarBack=max(0,-c)
   const tuck=ease((t-.018)*4.35)*(.009+.015*collarBack)*(1-ease(c*3))
   const r=sample(bound,abs(a)/PI)+.005*t-turn+.00063*cos(11*a+2.65*t)-.014*collarBack-tuck
   const roll=j<4?[.007,.0011,0,.00131][j]:0
   return [s*r,-.0018-.0071*throat-.066*t-roll+.027*collarBack**2*(1-t),.006-c*r]
 },(u,v,i,j)=>[j<2?navy:j===3?gold:j===4||j===6?jade:j===5?steel:white,1.46*u,v*.46,j>6?.07:0,j===3||j===5?.66:0])
 build()
}
// Jade annulus on the front-left belt. Keep a fixed arc length along
// the cloth, so a lifted knee carries the knot instead of stretching it.
function pendant(parent,material,mobile,frame,panel,uTable,vTable,surface){
 const part=panels(parent,material,'行云 · 双绳佩玉')
 const path=Array.from({length:24},()=>new T.Vector3()),lengths=new Float32Array(24)
 const cross=new T.Vector3(),tangent=new T.Vector3(),outside=new T.Vector3()
 const fixed=new T.Vector3(),pt=new T.Vector3(),side=new T.Vector3(),tmp=new T.Vector3()
 const silk=[.244,.009,.016],celadon=[.042,.304,.284],pale=[.164,.477,.404]
 const parts=[]
 function object(m,n,shade,metal,shape){
   const strip=part.strip(m,n,null,(u,v)=>[shade,u*.16,v*.58,0,metal,0])
   const local=new Float32Array((m+1)*(n+1)*4)
   for(let i=0,y=0;y<=n;y++)for(let x=0;x<=m;x++,i+=4)local.set(shape(x/m,y/n),i)
   parts.push({first:strip.start,local})
 }
 for(let k of [-1,1]){
   object(5,12,silk,0,(u,v)=>[.016*k*(1-v)+.005*k*sin(3.14*v)+.003*cos(tau*u),.162*v,.003*sin(tau*u),0])
 }
 // Hoop, enamel inlay, rolled gold rim and a small bead on each end.
 for(const [r,w,d,c,metal] of [[.030,.010,.001,celadon,.21],[.029,.004,.010,pale,.12],[.040,.0028,.006,gold,.91],[.019,.0027,.005,gold,.84]]){
   object(mobile?18:32,6,c,metal,(u,v)=>{
     const radius=r+w*cos(tau*v)
     return [sin(tau*u)*radius,.197+cos(tau*u)*radius,d+w*sin(tau*v),1]
   })
 }
 for(const [at,r,c] of [[.015,.009,gold],[.126,.008,celadon],[.149,.011,gold],[.246,.01,gold],[.263,.009,night],[.274,.008,gold]]){
   object(8,6,c,.66,(u,v)=>[r*sin(PI*v)*cos(tau*u),at+r*1.02*cos(PI*v),r*sin(PI*v)*sin(tau*u),at>.149&&at<.253?1:0])
 }
 for(let k=-2;k<=2;k++){
   object(4,9,k===0?wine:silk,0,(u,v)=>{
     const r=.0036*(1-v*v*.82)
     return [.004*k*(.63+v)+r*cos(tau*u),.27+(.122-.009*abs(k))*v,r*sin(tau*u),-v*v]
   })
 }
 const mesh=part.build(true)
 function along(point,d){
   let i=1
   while(i<lengths.length-1&&lengths[i]<d)i++
   point.lerpVectors(path[i-1],path[i],clamp((d-lengths[i-1])/max(.00001,lengths[i]-lengths[i-1])))
   return point
 }
 return (t,flow,walk,fly,water)=>{
   const yaw=sin(2.33*t)*.006+.015*flow.cross+.011*flow.twist+.008*sin(5.74*t)*walk
   path[0].set(-.105,.111,-.134).applyQuaternion(frame.quaternion)
   for(let i=1;i<24;i++){
     const v=.669*i/23,u=.193+.021*v+v*yaw+.085*v*flow.wind
     let x=1,y=1
     while(uTable[x]<u&&x<panel.cols)x++
     while(vTable[y]<v&&y<panel.rows)y++
     const a=panel.start+(y-1)*(panel.cols+1)+x-1,b=a+panel.cols+1
     const dx=(u-uTable[x-1])/(uTable[x]-uTable[x-1])
     const dy=(v-vTable[y-1])/(vTable[y]-vTable[y-1])
     const p=path[i]
     p.fromBufferAttribute(surface,a).lerp(tmp.fromBufferAttribute(surface,a+1),dx)
     side.fromBufferAttribute(surface,b).lerp(tmp.fromBufferAttribute(surface,b+1),dx)
     p.lerp(side,dy)
     const d=.02+.008*sin(5.*v)+v*v*(.031+.067*flow.wind+.089*fly+.13*water)
     p.x-=d*sin(u*PI);p.z-=d*cos(u*PI)
     if(i<=4)p.lerp(path[0],.75*(1-ease(i*.25)))
     lengths[i]=lengths[i-1]+p.distanceTo(path[i-1])
   }
   along(fixed,.197)
   tangent.copy(along(pt,.247)).sub(along(tmp,.147)).normalize()
   cross.set(-.813,0,.583).applyQuaternion(frame.quaternion)
   outside.crossVectors(tangent,cross).normalize()
   cross.crossVectors(outside,tangent).normalize()
   const sway=sin(t*3.82)*.016+.083*flow.cross+.018*walk*sin(9.72*t)
   for(const {first,local} of parts){
     for(let i=0,k=first;i<local.length;i+=4,k++){
       const u=local[i],v=local[i+1],z=local[i+2],rigid=local[i+3]
       if(rigid>0)pt.copy(fixed).addScaledVector(tangent,v-.197)
       else along(pt,v)
       const f=max(0,-rigid)
       pt.addScaledVector(cross,u+f*sway).addScaledVector(outside,z+.008+f*(.008+.027*flow.wind))
       mesh.p.setXYZ(k,pt.x,pt.y,pt.z)
     }
   }
   mesh.finish()
 }
}
// Sleeves and outer panels sit over the cropped scan of the inner robe.
// Local deformations are independent of the camera and draw order.
export function swordRobe(torsoGroup,head,pelvis,limbs){
 const material=clothAtlas(),lower=new T.Group();pelvis.add(lower)
 // Both facings are sewn to the yoke. The head turns inside the raised
 // edge without dragging the gold cord across the other layer.
 const collar=new T.Group();torsoGroup.add(collar);collar.position.copy(head.position)
 torsoPanels(torsoGroup,material);neckline(material,collar)
 const arms=panels(torsoGroup,material,'云袖 · 双层收口')
 const legs=panels(lower,material,'分襟 · 海水纹外裳')
 const mobile=matchMedia('(pointer:coarse)').matches
 // Pin close pairs of vertices on both sides of the gold thread. A
 // uniformly sampled grid used to smear one line over half a palm.
 const cols=mobile?26:50,rows=mobile?28:44
 const edgeU=[0,.008,.012,.021,.025,.048,.054]
 const edgeV=[1,.996,.985,.981,.962,.958,.875,.869,.854,.849,.843,.805,.801,.795,.79]
 const weaveU=Float32Array.from({length:cols+1},(_,i)=>{
   const n=min(i,cols-i)
   const r=n<=6?edgeU[n]:.054+.892*(n-6)/(cols-12)
   return i<=cols*.5?r:1-r
 })
 const weaveV=Float32Array.from({length:rows+1},(_,i)=>rows-i<15?edgeV[rows-i]:.79*i/(rows-14))
 const reach=new T.Quaternion(),fore=new T.Quaternion(),pose=new T.Quaternion(),center=new T.Vector3(),tmp=new T.Vector3(),bend=new T.Vector3()
 const shank=new T.Vector3(),closest=new T.Vector3(),push=new T.Vector3(),attachment=new T.Vector3()
 function clearLeg(point,base,segment,radius){
   const t=clamp(push.copy(point).sub(base).dot(segment)/.1681)
   closest.copy(base).addScaledVector(segment,t)
   push.copy(point).sub(closest)
   const d=push.lengthSq()
   if(d<(radius+.018)**2&&d>1e-11){
     const gap=radius+.018-Math.sqrt(d)
     point.addScaledVector(push.normalize(),gap>.036?gap-.018:gap*gap/.072)
   }
 }
 const cut=limbs.map(({s})=>{
   const lobe=arms.strip(mobile?20:40,mobile?24:42,null,(u,v,j,k)=>{
     const band=v>.766&&v<.935,line=v>.975||abs(v-.734)<.012||abs(v-.929)<.012
     const dye=ink(white,lake,ease((v-.34)*1.53)*.83)
     return [line?gold:band?night:v>.96?navy:dye,1.49*u,1.72*v,band?.65:.041,line?.86:0]
   })
   const cuff=arms.strip(24,16,null,(u,v,x,y)=>{
     const trim=[1,3,14].includes(y)
     return [trim?gold:y<5?jade:y>13?white:night,u*.87,v*.71,trim?0:.23,trim?.884:0]
   })
   const cut=legs.strip(cols,rows,null,(_,__,x,y)=>{
      const u=weaveU[x],v=weaveV[y],i=min(x,cols-x),j=rows-y
      const seam=i<6||j<=12
      const gilt=i===2||i===3||j===1||j===2||j===8||j===9||j===12||j===13
      const dye=ink(white,ink(lake,jade,.64),ease(v*1.42-.07+.097*cos(7*u)))
      const c=tone(dye,.86+.111*sin(16*u-v*1.19)+.087*sin(31*u+2*v)-.154*ease((.23-v)*6))
      const lining=j<4||i<=1
      return [gilt?gold:seam?(lining?jade:night):c,u*1.69,v*2.12,gilt?0:seam?.68:.034+.206*ease(3.9*(v-.662)),gilt?.84:0]
   },s<0)
   const tunic=legs.strip(mobile?14:27,mobile?12:23,null,(u,v,x,y)=>{
     const hem=y===(mobile?11:22),border=y===(mobile?10:21)
     const leg=ink(navy,jade,.32+.17*sin(5.4*v))
     const stripe=.037+.068*ease((v-.35)*3)+.25*ease((v-.669)*5.2)
     return [hem?steel:border?night:leg,.838*u,1.65*v,hem?0:border?.173:stripe,hem?.55:0]
   })
   return {lobe,cuff,cut,tunic}
 })
 const sleeves=arms.build(true),skirts=legs.build(true)
 const drape=pendant(lower,material,mobile,torsoGroup.parent,cut[0].cut,weaveU,weaveV,skirts.p)
 function update(t,flow,action,walk,fly,water,air){
   if(!lower.visible)return
   const gust=flow.wind,cross=flow.cross,twist=flow.twist
   for(let h=0;h<2;h++){
     const {arm,elbow,thigh,shin,s}=limbs[h],{lobe,cuff,cut:outer,tunic}=cut[h]
     reach.copy(arm.quaternion);fore.multiplyQuaternions(reach,elbow.quaternion)
     bend.copy(elbow.position).applyQuaternion(reach)
     let idx=lobe.start
     for(let k=0;k<=lobe.rows;k++){
       const v=k/lobe.rows,length=.541*v-.075,blend=ease((length-.193)*5.4)
       // Smooth propagation of the elbow bend prevents a sharp spike on a
       // raised arm. Part of the wide sleeve hangs down under its own weight.
       pose.copy(reach).slerp(fore,blend)
       const d=max(0,min(.158,length-.21)),extension=d*d/.316+max(0,length-.368)
       center.set(0,extension-length,0).applyQuaternion(reach).add(arm.position)
       if(extension>0)center.add(tmp.set(0,-extension,0).applyQuaternion(fore))
       const base=sample([.008,.066,.085,.092,.087,.087,.086,.083,.094,.106,.119,.113,.11,.101,.094],v)
       for(let j=0;j<=lobe.cols;j++){
         const u=j/lobe.cols,a=tau*u,c=cos(a),b=sin(a)
         const ruffle=.064*cos(a*7+1.2*sin(6*v))+.052*sin(a*12-4*v)+.02*sin(31*v+3*a)
         const flutter=.73*sin(t*.92+s-a*2-v*4.78)+.27*cos(t*1.27-15*v+3*a)
         const r=base*(1+ruffle)
         tmp.set(b*r*.931,0,c*r*(1+.096*v)).applyQuaternion(pose)
         tmp.x-=s*.043*ease((.212-v)*5.8)
         const weight=v**2.32*pow(.515+.485*c,1.35)
         const lag=weight*(.092+.036*walk+.159*gust+.045*water)
         const free=weight*(.192-.071*gust-.148*water+.024*flutter)
         sleeves.p.setXYZ(idx++,center.x+tmp.x+weight*(.027*s+.041*cross+.025*flutter),
           center.y+tmp.y-free-v*.006*ruffle,center.z+tmp.z+lag+.021*v*v*flutter)
       }
     }
     idx=cuff.start
     for(let j=0;j<=cuff.rows;j++){
       const v=j/cuff.rows,r=sample([.066,.056,.049,.042,.037,.039],v)
       center.set(0,-.062-.207*v,0).applyQuaternion(fore).add(bend).add(arm.position)
       for(let i=0;i<=cuff.cols;i++){
         const a=i*tau/cuff.cols
         tmp.set(r*sin(a),0,r*1.13*cos(a)).applyQuaternion(fore).add(center)
         sleeves.p.setXYZ(idx++,tmp.x,tmp.y,tmp.z)
       }
     }
     // Each half has a rolled front edge. The under-tunic stays close to the
     // leg while the outer layer has a continuous bend and a free rear hem.
     reach.copy(thigh.quaternion);fore.multiplyQuaternions(reach,shin.quaternion)
     const kneeZ=bend.set(0,-.41,0).applyQuaternion(reach).z
     attachment.copy(thigh.position).add(bend)
     shank.set(0,-.41,0).applyQuaternion(fore)
     const forward=ease(-kneeZ*3.48),backward=ease(kneeZ*3.61)
     for(const sheet of [tunic,outer]){
       const inner=sheet===tunic
       idx=sheet.start
       for(let k=0;k<=sheet.rows;k++){
         const v=inner?k/sheet.rows:weaveV[k],height=(inner?.69:.855)*v-.085
         // Keep the fitted lining close to the articulated knee. The
         // wider turn of the outer robes used to expose the boot through
         // the lining in a lunge.
         const span=inner?.157:.32,start=.41-span*.5
         const d=max(0,min(span,height-start)),extension=d*d/(span*2)+max(0,height-start-span)
         center.set(0,extension-height,0).applyQuaternion(reach)
         if(extension>0)center.add(tmp.set(0,-extension,0).applyQuaternion(fore))
         pose.copy(reach).slerp(fore,ease((height-start)/span))
         const drag=v*v*(.456*gust+.171*walk+.12*water+.119*fly)
         const press=ease((v-.451)*4)*(1-ease((v-.821)*5.3))
         const liningR=inner?sample([.046,.061,.076,.081,.081,.083,.082,.074],v):0
         const puff=ease((v-.13)*4.6)*(1.-ease((v-.77)*5.4))
         for(let j=0;j<=sheet.cols;j++){
           const u=inner?j/sheet.cols:weaveU[j]
           if(inner){
             const a=u*tau
             const crepe=.032*sin(11*a+5*v)+.026*cos(a*4-24*v)+.027*sin(44*v+.95*cos(3*a))
             const r=liningR*(1+crepe)+.006*press*forward
             tmp.set(sin(a)*r,0,cos(a)*r*1.182).applyQuaternion(pose)
             const ratio=.67+.33*ease(v*4.6)
             skirts.p.setXYZ(idx++,thigh.position.x*ratio+center.x+tmp.x,center.y+tmp.y,center.z+tmp.z)
           }else{
             const front=1-u,drive=max(forward,backward)
             // A raised knee parts the two fronts at the thigh. The
             // embroidered edge slides outwards, leaving the darker
             // fitted layer visible, while the back still flows freely.
             const knee=forward*(.34+.66*fly)
             const gap=ease((v-.128)*2.18)*(.32*knee+.293*fly+.083*air)
             const split=(ease((v-.23)*1.66)*(.306*drive+.119*fly+.122*air+.106*walk)+gap)*front*front*front
             const a=u*PI+split,c=cos(a),b=sin(a)
             const wave=sin(.86*t-4.8*v+s+.97*cos(u*6))
             const pleat=sin(37*u+1.7*v+2.5*sin(v*3+u*4)+.62*wave)
             const crease=ease((v-.102)*5.)*(1.-ease((v-.72)*4.6))*(1.-ease((u-.26)*2.14))
             const tuck=(.004+.019*knee+.006*fly)*crease
             const wrinkle=(.0105*pleat+.006*cos(76*u-5*v)+.0047*sin(56*u+v*2))*(.86+.56*v)
                  +.009*drive*sin(26*v+10*u-2*wave)*sin(PI*v)*b
                  +tuck*(.86*cos(22*v-5*u+wave*.4)+.34*sin(43*v-19*u+.5*s))
             const hanging=v*v*(.08+.92*u)
             const leading=1.-ease((u-.21)*1.79)
             const movement=(.57+.43*front)*ease(6*v)
             const reachOut=.145+.042*ease(v*3.8)+.029*v*v
             const x=s*((reachOut+wrinkle)*b-.012+.028*v*v+.018*v*gust)
             const sweep=1.-ease((v-.52)*3.3)
             const joint=forward*leading*ease(v*5)*(.65+.35*sweep)
             const edge=.122+.036*ease(v*6.4)+.007*v+wrinkle-.026*fly*v-.043*forward*leading*ease((v-.164)*3.7)
             const weight=lerp(movement,movement*.18,ease((v-.37)*2.5)*u)
             const follow=lerp(-height,center.y,lerp(weight,weight*(.1+.90*leading),forward))
             const lift=v*v*(.031*cos(6*u)+.034*wave+.127*u*gust+.075*water+.097*u*fly+.044*drive*pleat)
             const upper=ease((height+.012)*8.)*(1-ease((height-.344)*5.14))
             const tip=upper*(forward*leading+backward*ease((u-.5)*2.5))
             const depth=lerp(center.z*weight,min(center.z,lerp(center.z,kneeZ,.28*v)),joint)
             const ripple=drive*sin(18.*u-4.*v+wave*.66)*.013*v
             const away=drag*(.181+.822*u)*(1.-joint*.96)+u*v*v*(.072*drive+.062*air)
             const weightLift=tip*(.046+.018*drive)*(.66+.34*b)
             tmp.set(x+center.x*weight+(.096*cross+.052*twist+.019*wave)*hanging+s*.024*drive*b,
               follow+lift+.044*v*v*pow(front,5)+weightLift,-c*(edge+ripple)+depth+away+v*v*.021*wave-(s>0?.013:0)*front-.012*joint+.079*split)
             if(v<.28)tmp.applyQuaternion(pose.identity().slerp(torsoGroup.parent.quaternion,1-ease(v/.28)))
             if(k>0&&v<.9){
               clearLeg(tmp,thigh.position,bend,.094+.025*puff)
               clearLeg(tmp,attachment,shank,.099+.021*puff)
             }
             skirts.p.setXYZ(idx++,tmp.x,tmp.y,tmp.z)
           }
         }
       }
     }
   }
   drape(t,flow,walk,fly,water)
   sleeves.finish();skirts.finish()
 }
 return {update,set(active){lower.visible=active;collar.visible=active}}
}
