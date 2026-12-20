import * as T from 'three'
import {scans,grain} from './scans'
import {satin} from './avatar'
import {archonRig} from './archonRig'

const ease=(a,b,x)=>(x=Math.max(0,Math.min(1,(x-a)/(b-a))),x*x*(3-2*x))
const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const V=T.Vector3

// The skin and every separate piece of armour burn at the same world
// height. Reconstructing from view space also covers instanced feathers.
function burn(s,uniforms){
 s.uniforms.pyre=uniforms.pyre
 s.uniforms.starCloud=uniforms.starCloud
 s.fragmentShader='uniform vec3 pyre; uniform sampler2D starCloud;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(pyre.x>0.){
     vec3 ashP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
     float ashH=(ashP.y-pyre.y)*pyre.z;
     float grain=texture2D(starCloud,.152*ashP.xz+ashP.yy*vec2(.091,.047)).g;
     float embers=.083*sin(ashP.z*1.76+sin(ashP.x))+.046*cos(ashP.x*3.15+ashP.z)+.31*(grain-.5);
     float burning=ashH+embers-mix(-1.26,1.89,pyre.x);
     if(burning<0.)discard;
     outgoingLight+=vec3(3.8,.73,.082)*(1.-smoothstep(.0,.058+.059*grain,burning));
   }
   #include <opaque_fragment>
 `)
}

// The original Poly Haven scan supplies micro-relief to the bronze. The
// two inlay coordinates distinguish enamel heat and woven gold edging.
function lacquer(material,uniforms,silk){
 material.map=silk?satin:scans.bronze.map
 material.normalMap=silk?satin:scans.bronze.normalMap
 material.normalScale=new T.Vector2().setScalar(silk?.89:1.83)
 material.customProgramCacheKey=()=>silk?'archon-silk':'archon-metal'
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='attribute vec2 inlay; varying vec2 ore; varying vec3 design;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     ore=inlay; design=position;
   `)
   s.fragmentShader='uniform vec4 heart; varying vec2 ore; varying vec3 design;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 grit=texture2D(map,vMapUv).rgb;
     float brushed=dot(grit,vec3(.36,.43,.21));
     float corrosion=0.,wire=0.;
     ${silk?`
       diffuseColor.rgb*=clamp(.86+(brushed-.5)*4.8,.48,1.16);
       float hem=min(vMapUv.x,1.-vMapUv.x);
       wire=1.-smoothstep(.006,.018,abs(hem-.09-.021*sin(vMapUv.y*53.)));
     `:`
       // The plate scan is deliberately low contrast. Expand it in linear
       // space, using a second local projection for larger oxidation marks.
       vec2 etching=design.xy+vec2(.71,.47)*design.z;
       vec3 spots=texture2D(map,4.7*etching+.126*vMapUv).rgb;
       float tarnish=dot(spots,vec3(.36,.43,.21));
       corrosion=(1.-smoothstep(.177,.312,.32*brushed+.68*tarnish))*(1.-ore.y);
       diffuseColor.rgb*=clamp(.92+3.39*(brushed-.277)+2.81*(tarnish-.277),.38,1.37);
       // A chasing tool follows each plate's curved centre ridge. At a
       // distance the two close-set lines merge cleanly into its colour.
       float ridge=abs(fract(vMapUv.x*2.+.875)-.5);
       float turn=vMapUv.y*13.35;
       float folded=abs(ridge-.253-.033*cos(turn));
       float cut=abs(folded-.031-.012*sin(.57*turn));
       float px=length(fwidth(vMapUv)*vec2(2.,.59));
       wire=(1.-smoothstep(.002,.008+px*.61,cut))*(1.-smoothstep(.018,.068,px));
       wire*=(1.-smoothstep(.13,.35,ore.x))*(.69+.17*sin(.33*turn));
     `}
   `).replace('#include <color_fragment>',`
     #include <color_fragment>
     float charge=heart.y,rage=heart.z;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.102,.084),corrosion*.63);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.343,.104),wire*.63);
     float gilded=smoothstep(.036,.48,diffuseColor.r-diffuseColor.b);
     float ray=1.-smoothstep(.0,.04,abs(fract(design.y*.87-.47*heart.x)-.5));
     float heat=.36+.14*sin(3.6*heart.x+design.y*8.)+.44*charge+.37*rage;
     vec3 blood=mix(vec3(1.56,.67,.18),vec3(2.23,.27,.042),rage);
     float jewel=smoothstep(.009,.118,diffuseColor.g-diffuseColor.r);
     totalEmissiveRadiance+=ore.x*heat*mix(blood,vec3(.047,1.06,.85),jewel);
     totalEmissiveRadiance+=diffuseColor.rgb*(.093+gilded*(.13+.32*ray*charge));
     totalEmissiveRadiance+=blood*heart.w*.41;
     totalEmissiveRadiance+=vec3(.21,.097,.031)*wire;
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.19,.42,.32),gilded*.69*rage);
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor+=.21*ore.y+.261*corrosion-.071*wire;
   `).replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor*=(1.-.92*ore.y)*(1.-.74*corrosion);
   `).replace('#include <opaque_fragment>',`
     vec3 nEye=normalize(vViewPosition);
     float silver=pow(max(0.,1.-abs(dot(normal,nEye))),3.);
     float stripe=1.-smoothstep(.025,.31,abs(reflect(-nEye,normal).y-.337));
     outgoingLight+=vec3(.13,.215,.312)*stripe*(.12+.59*metalnessFactor);
     outgoingLight+=mix(vec3(.241,.366,.4),blood,gilded)*silver*(.201+heat*.145);
     outgoingLight*=1.-.41*corrosion;
     ${silk?'':`
       // Keep the slit pupil and corneal catchlight on the convex jewel
       // even while its surface tilts away from the viewer.
       vec2 iris=(design.xy-vec2(0.,.3))*vec2(37.,23.8);
       if(design.z>.248&&length(iris)<1.03){
         float radius=length(iris);
         float a=atan(iris.y,iris.x+.00001);
         float fibre=.5+.5*sin(a*29.+sin(a*47.)+11.*radius);
         float irisLight=(.32+fibre*.67)*(1.-smoothstep(.62,1.,radius));
         float slit=length(iris*vec2(4.8+.57*sin(1.92*heart.x),1.29));
         vec3 flame=mix(vec3(.32,.031,.009),blood*(1.31+heat),irisLight);
         flame*=.016+.984*smoothstep(.84,1.18,slit);
         flame+=vec3(1.13,.79,.47)*(1.-smoothstep(.031,.147,length(iris-vec2(-.23,.31))));
         outgoingLight=mix(outgoingLight,flame,1.-smoothstep(.94,1.03,radius));
       }
       if(design.z>.2&&abs(design.x)<.019&&abs(design.y-.666)<.034){
         vec2 brow=(design.xy-vec2(0.,.666))*vec2(62.5,30.3);
         float radial=length(brow);
         vec3 gem=blood*(.17+1.18*(1.-smoothstep(.01,.91,radial)));
         gem+=vec3(2.3,1.51,.48)*(1.-smoothstep(.04,.29,length(brow*vec2(1.,.31))));
         outgoingLight=mix(outgoingLight,gem,1.-smoothstep(.8,1.02,radial));
       }
     `}
     #include <opaque_fragment>
   `)
   burn(s,uniforms)
 }
 grain(material)
}

// A real sphere sits behind the mantle. The bright shell and photosphere
// use the same local coordinates as the solid mesh, even viewed edge-on.
function blackSun(root,mobile,uniforms){
 const sphere=new T.SphereGeometry(1,mobile?24:36,mobile?16:24)
 const vertexShader=`varying vec3 solar; varying vec3 normalV,viewV;
   void main(){
     solar=position;normalV=normalMatrix*normal;
     vec4 v=modelViewMatrix*vec4(position,1.);
     viewV=-v.xyz;gl_Position=projectionMatrix*v;
   }`
 const head=`varying vec3 solar;varying vec3 normalV,viewV;
   uniform vec4 heart;uniform sampler2D starCloud;
   void main(){
     float t=heart.x,wind=heart.y,rage=heart.z;
     float f=abs(dot(normalize(normalV),normalize(viewV)));
     vec3 p=normalize(solar);
     vec2 uv=.62*p.xy+.37*p.yz;
     float a=texture2D(starCloud,uv+vec2(.091,-.028)*t).g;
     float b=texture2D(starCloud,uv*1.93+vec2(.19*a,.09*t)).r;
     float strands=.5+.5*cos((a+.61*b+p.x)*27.+t);
     vec3 color=mix(vec3(1.65,.55,.105),vec3(2.33,.2,.047),rage);
     float state=.52+wind+.51*rage;
   `
 const sun=new T.Group();root.add(sun)
 sun.name='日蚀 · 玄曜'
 const core=new T.Mesh(sphere,new T.ShaderMaterial({uniforms,vertexShader,
    fragmentShader:head+`
     float edge=1.-smoothstep(.022,.316,f);
     float wisps=pow(max(.001,1.-f),3.)*(.23+a*b+.11*strands);
     float penumbra=clamp(1.44*a+b-.63,0.,1.)*(.18+.47*strands+.22*wind);
     vec3 temp=color*(edge*.33+wisps*.46)*state+vec3(.053,.007,.021)*penumbra;
     gl_FragColor=vec4(vec3(.008,.008,.019)+temp+vec3(1.55,.91,.24)*edge*edge,1.);
   }`}))
 sun.add(core)
 const plumes=new T.Mesh(sphere,new T.ShaderMaterial({...glow,uniforms,vertexShader,side:T.BackSide,
   fragmentShader:head+`
     float edge=f-.724;
     float corona=1./(1.+abs(edge)*29.);
     float smoke=smoothstep(.24,.718,f+.21*(b-.5));
     vec3 c=color*state*(.27+1.08*strands*b)*smoke;
     gl_FragColor=vec4(c*corona+vec3(1.36,.73,.139)*corona*corona,.67*smoke);
   }`}))
 plumes.scale.setScalar(1.455);plumes.renderOrder=8;sun.add(plumes)
 sun.position.set(0,1.065,-.736)
 return sun
}

function sparks(root,mobile,uniforms){
 const n=mobile?96:257,vertices=new Float32Array(3*n)
 for(let i=0;i<n;i++){
   vertices[3*i]=i*2.39996
   vertices[3*i+1]=(i*.257874)%1
   vertices[3*i+2]=(i*.41667)%1
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.BufferAttribute(vertices,3))
 const motes=new T.Points(geom,new T.ShaderMaterial({...glow,uniforms,
   vertexShader:`uniform vec4 heart;uniform float fall;
     varying float heat;
     void main(){
       float t=heart.x,wind=heart.y,rage=heart.z;
       float u=fract(position.z+t*(.33+.35*position.y));
       float a=position.x+.71*u+.3*rage;
       float r=.33+.57*position.y+u*(.48+.37*rage)+fall*.7;
       vec3 p=vec3(cos(a)*r,1.78*u-.77+.31*sin(position.x),sin(a)*r*.62-.076);
       p.y+=.13*sin(u*5.+a)+.54*fall;
       vec4 eye=modelViewMatrix*vec4(p,1.);
       heat=(.59+rage+wind+fall*2.)*sin(u*3.14159)*(1.-smoothstep(.77,.99,fall));
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp((3.+heat*2.4)*22./max(2.,-eye.z),1.,12.);
     }`,
   fragmentShader:`varying float heat;
    void main(){
      vec2 q=2.*gl_PointCoord-1.;
      float f=max(0.,1.-dot(q,q));
      gl_FragColor=vec4(vec3(1.61,.294,.034)+vec3(.9,.52,.17)*f,heat*f*f*.63);
    }`
 }))
 motes.frustumCulled=false;motes.renderOrder=9
 motes.name='蚀曜 · 灰烬';root.add(motes)
}

// Sweep the real blade from heel to tip. Local coordinates make the
// bounded ribbon independent of player motion and the active camera.
function edgeTrace(root,blade){
 const sections=14,n=sections*2
 const p=new Float32Array(n*3),colors=new Float32Array(n*4),times=new Float64Array(sections)
 const g=new T.BufferGeometry(),index=[]
 const position=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
 const color=new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position);g.setAttribute('color',color)
 for(let k=0;k<n-2;k+=2)index.push(k,k+1,k+2,k+2,k+1,k+3)
 g.setIndex(index)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({...glow,vertexColors:true,side:T.DoubleSide,forceSinglePass:true,fog:false}))
 mesh.renderOrder=9;mesh.frustumCulled=false;mesh.visible=false
 mesh.name='断岳 · 烧痕';root.add(mesh)
 let count=0
 const vec=new V()
 return (t,striking,clear)=>{
   if(clear||t-times[0]>.36)count=0
   if(striking&&(!count||t-times[0]>.006)){
     blade.updateMatrix()
     count=Math.min(sections,count+1)
     times.copyWithin(1,0);times[0]=t
     p.copyWithin(6,0)
     vec.set(-.15,.97,.006).applyMatrix4(blade.matrix).toArray(p)
     vec.set(.211,1.651,.006).applyMatrix4(blade.matrix).toArray(p,3)
     position.needsUpdate=true
   }
   while(count&&t-times[count-1]>.26)count--
   mesh.visible=count>1
   if(!mesh.visible)return
   for(let i=0;i<count;i++){
     const a=(1-ease(.014,.26,t-times[i]))
     color.setXYZW(i*2,1.28,.093,.014,a*.16)
     color.setXYZW(i*2+1,2.63,.92,.12,a*.54)
   }
   color.needsUpdate=true;g.setDrawRange(0,6*(count-1))
 }
}

export function eclipseCrown(parent,env,api){
 const rig=archonRig({mobile:api.mobile})
 const {root,joints}=rig
 root.visible=false
 parent.add(root)
 const uniforms={heart:{value:new T.Vector4()},starCloud:env.fields.foam,fall:{value:0},pyre:{value:new V()}}
 lacquer(rig.metal,uniforms,false)
 lacquer(rig.silk,uniforms,true)
 const sun=blackSun(root,api.mobile,uniforms)
 sparks(root,api.mobile,uniforms)
 const trace=edgeTrace(root,rig.blade)
 let spawn=-1,kind='idle',lastCast=0,finish=-Infinity,rageAt=Infinity,bladeDrop=.1
 function show(f,t,o,blood,fade){
   const fresh=f.born!==spawn
   if(fresh){
     spawn=f.born;kind='idle';lastCast=0;finish=-Infinity
     rageAt=Infinity;bladeDrop=.1
   }
   if(blood&&rageAt===Infinity&&f.active)rageAt=t
   const rage=ease(0,.86,t-rageAt)
   if(f.act){
     kind=f.act.kind;finish=-Infinity
   }else if(lastCast>.71)finish=t
   const recover=t-finish
   if(!f.act&&recover>.63)kind='idle'
   const rec=kind==='idle'||f.act?0:Math.max(.0001,recover/.63)
   lastCast=f.wind
   const wind=lastCast+.43*(1-ease(.04,.43,recover))
   const burst=rageAt===Infinity?0:Math.sin(Math.PI*rage)
   root.visible=fade>.02
   root.position.copy(o.position);root.quaternion.copy(o.quaternion);root.scale.copy(o.scale)
   uniforms.heart.value.set(t,wind,rage,.45*f.hurt*fade**9+.52*burst)
   uniforms.fall.value=1-fade
   uniforms.pyre.value.set(1-fade,o.position.y,1/Math.max(.01,o.scale.y))
   sun.scale.setScalar((.421+.109*rage+.055*wind+.077*burst)*fade)
   rig.pose(t,rage,kind,lastCast,rec,f.hurt)
   // Over rooftops the floor may force the attacker several metres up.
   // Follow the committed strike point, never the player's dodged position.
   if(kind==='cleave'){
     const end=f.act?.end
     if(end&&f.aim){
       const d=Math.hypot(end.x-f.aim.x,end.z-f.aim.z)
       bladeDrop=T.MathUtils.clamp(Math.atan2(end.y-f.aim.y,d)-.36,.07,.67)
     }
     const cut=f.act?ease(.89,.992,lastCast):1-ease(.06,1,rec)
     // Carry momentum across the strike, then lift back to guard. Without
     // this arc the edge stayed in the traveller's sight line for 0.25 s.
     const arc=.69*ease(.003,.218,rec)*(1-ease(.28,1,rec))
     rig.blade.rotation.x+=cut*(bladeDrop-.92*(f.pitch||0))+.10*arc
     rig.blade.rotation.y+=arc
     rig.blade.rotation.z+=cut*.09-.35*arc
   }
   trace(t,kind==='cleave'&&(lastCast>.76||recover<.115),fresh||!f.active)
   return rage
 }
 return {show,joints,burn:s=>burn(s,uniforms),hide(){root.visible=false}}
}
