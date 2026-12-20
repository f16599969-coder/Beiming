import * as T from 'three'
import {immersion,refractScreen} from './immersion'
import {firmament} from './zenith'
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)), lerp=(a,b,t)=>a+(b-a)*t
export function noiseMap(rng){
 const s=512,a=new Uint8Array(s*s*4), f=new Float32Array(s*s)
 for(let i=0;i<s*s;i++)a[4*i]=rng()*256
 for(let n=4;n<=s;n*=2){
  const ar=Float32Array.from({length:n*n},()=>rng()-.5)
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){
    let ix=x*n/s,iy=y*n/s,u=ix%1,v=iy%1;ix|=0;iy|=0; u=u*u*(3-2*u);v=v*v*(3-2*v)
    let h=(ix+1)%n,j=(iy+1)%n
    const k=y*s+x,b=lerp(lerp(ar[iy*n+ix],ar[iy*n+h],u),lerp(ar[j*n+ix],ar[j*n+h],u),v)
    f[k]+=b*Math.pow(4/n,.72)
    if(n===16)a[4*k+2]=clamp(.5+f[k]*.72)*255
    if(n===64)a[4*k+3]=clamp(.5+b)*255
    if(n===s)a[4*k+1]=clamp(.5+f[k]*.78)*255
  }
 }
 let t=new T.DataTexture(a,s,s); t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=t.needsUpdate=true
 return t
}
export function atmosphere(scene,api){
 const noise=noiseMap(api.rng),sunDir=new T.Vector3(-.255,.43,-.87).normalize()
 const fields={ascension:{value:0},ignition:{value:new T.Vector4(0,0,0,0)},dojo:{value:0},squall:{value:0},foam:{value:noise},clockSea:{value:0},sunDir:{value:sunDir},shadowPos:{value:new T.Vector3(-200,72,40)},night:{value:0},below:{value:0},eclipse:{value:0}}
 const params='uniform sampler2D foam;uniform float clockSea,night,below,eclipse,dojo,squall,ascension;uniform vec3 sunDir,shadowPos;uniform vec4 ignition;'
 const sky=new T.Mesh(new T.SphereGeometry(690,50,32),new T.ShaderMaterial({
 uniforms:fields, depthWrite:false,side:T.BackSide,
 vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:params+firmament+`varying vec3 ray;
 float n(vec2 p){return texture2D(foam,p).g;}
 void main(){
 vec3 d=normalize(ray);
 if(cameraPosition.y>238.&&dojo<.5){
   vec3 high=highHeaven(d);
   gl_FragColor=vec4(mix(vec3(.003,.11,.16),high,smoothstep(238.,255.8,cameraPosition.y)),1.);return;
 }
 float t=clockSea*.011;
 float c=max(0.,dot(sunDir,d));float l=pow(c,5.);
 float h=clamp(d.y,0.,1.);
 vec2 p=d.xz/(.12+h)*vec2(.17,.29)+cameraPosition.xz*.00115;
 vec4 dis=texture2D(foam,p*.63+vec2(t*.65,0.));
 p+=.04*vec2(dis.b,dis.a)+.075*dis.g;
 vec4 r=texture2D(foam,p+vec2(0.,-t*.42));
 vec4 q=texture2D(foam,p*vec2(1.73,2.85)+r.g*.08+vec2(t*.72,t*.13));
 vec4 u=texture2D(foam,p*vec2(3.5,9.1)-vec2(t*.44,t)+q.a*.019);
 float w=r.g*.47+q.g*.28+u.g*.15+dis.a*.1;
 float curl=pow(max(0.,1.-abs(q.g*.54+u.g*.18+.28*r.g-.54)*4.),6.);
 float waves=pow(max(0.,w*1.65-.26),3.);
 vec3 deep=vec3(.003,.062,.095),aqua=vec3(.023,.52,.53);
 vec3 sea=mix(deep,aqua,clamp(w*.72+waves*.52,0.,1.))*(1.1-.56*h);
 sea+=vec3(.31,.81,.79)*(curl*.46+waves*.49)*smoothstep(.12,.86,r.g);
 float beam=texture2D(foam,vec2(atan(d.x+.272,d.y-.53)*.16,t*.4)).a;
 vec3 mist=mix(vec3(.3,.65,.68),vec3(1.6,.96,.41),l);
 vec3 col=mix(mist,sea,smoothstep(.005,.34,h));
 col+=vec3(1.,.74,.34)*(pow(c,13.)*(.33+beam*.34)*(.4+waves)+pow(c,75.)*(waves*1.6+curl*.52)+pow(c,480.)*3.2+pow(c,2050.)*7.);
 col+=vec3(.56,.86,.75)*pow(max(0.,1.-abs(d.y-.15)),12.)*(.04+dis.g*.11);
 col*=1.-.58*night;
 vec2 sp=d.xz/(1.01+d.y)*vec2(1.43,1.31);
 vec4 astral=texture2D(foam,sp*.54);
 float speck=pow(astral.r,32.)*smoothstep(.22,.55,astral.a);
 float aurora=pow(max(0.,1.-abs(.46-h-.65*(dis.g-.5))*.94),11.);
 vec3 stars=mix(vec3(.002,.01,.036),vec3(.017,.115,.167),1.-h)+
 vec3(.014,.3,.36)*aurora*(.33+curl+waves)+vec3(.078,.134,.35)*waves*.45+vec3(.6,.85,1.)*speck;
 float moon=length(d-normalize(vec3(.32,.56,-1.)));
 stars+=vec3(.72,.88,1.)*(.006/(.006+moon*moon)+1.7*(1.-smoothstep(.062,.064,moon)));
 col=mix(col,stars,eclipse);
 if(dojo>.5){
   // Only the trial sky has an annular eclipse. Storm bands pick up the
   // same moving ridges as the sea and drift across its lower limb.
   float radius=length(sunDir-d);
   float limb=radius-.143;
   vec2 dir=normalize(vec2(d.x+.25,d.y-.43)+.000001);
   float halo=n(dir*.14+clockSea*.004);
   float vein=n(dir*.84+clockSea*.017);
   float stormCloud=smoothstep(.22,.9,w*.68+dis.a*.28+curl*.12);
   float band=pow(max(0.,1.-abs(d.y-.12)),5.);
   vec3 muted=mix(vec3(.008,.044,.085),vec3(.066,.34,.365),stormCloud);
   muted+=vec3(.009,.13,.145)*curl+vec3(.2,.5,.76)*speck;
   muted=mix(muted,mix(vec3(.084,.226,.27),vec3(.86,.316,.119),l),band);
   vec3 fire=mix(vec3(1.,.308,.088),vec3(1.,.094,.036),squall);
   muted+=fire*(.22+stormCloud)*pow(c,9.);
   muted+=fire*pow(c,27.)*(.38+halo+vein*.33);
   muted=mix(muted,vec3(.004,.014,.026)+vec3(.026,.032,.041)*stormCloud,1.-smoothstep(-.001,.002,limb));
   float stream=abs(limb)+.001;
   muted+=fire*(.008/stream)*(.7+halo*.4+vein*.4);
   muted+=vec3(1.6,1.2,.44)*pow(max(0.,1.-abs(limb)*142.),2.);
   muted+=fire*.17*(1.-smoothstep(.002,.094,abs(limb)))*smoothstep(.38,.75,vein)*halo;
   col=mix(muted,muted*.31+vec3(.033,.046,.055),stormCloud*(1.-smoothstep(.08,.41,d.y))*.65);
   col*=1.-.65*squall;
 }
 if(dojo<.5){
   float stormReflect=pow(max(.0,u.g+r.g-.88),2.);
   float eclipseSun=pow(c,2.18);
   vec3 cover=mix(vec3(.015,.045,.095),vec3(.046,.17,.225),w);
   cover+=vec3(.104,.084,.19)*curl+vec3(.21,.31,.43)*stormReflect;
   col=mix(col,cover,squall*(.54+.30*eclipseSun));
   col*=1.-.49*squall;
 }
 col=mix(col,vec3(.003,.025,.055),max(below*(1.-smoothstep(.08,.65,d.y)),smoothstep(0.,.4,-d.y)));
 gl_FragColor=vec4(mix(col,vec3(.005,.059,.103),smoothstep(160.,168.,cameraPosition.y)),1.);
 }`}))
 sky.renderOrder=-999;scene.add(sky)
 const ambient=new T.HemisphereLight(0xc7f5ff,0xcca086,1.62),sun=new T.DirectionalLight(0xffd195,3.25)
 sun.castShadow=true;sun.shadow.mapSize.set(api.mobile?1024:2048,api.mobile?1024:2048)
 Object.assign(sun.shadow.camera,{near:1,far:265,top:48,bottom:-48,left:-48,right:48});sun.shadow.normalBias=.033;sun.shadow.bias=-.00026;sun.shadow.radius=2
 scene.add(ambient,sun,sun.target);scene.fog=new T.FogExp2(0x96c7c8,.006)
 // Shared aerial perspective, dappled lighting and a projected penumbra travelling under the whale.
 function shade(obj){
  if(!obj.isMesh&&!obj.isPoints&&!obj.isSprite)return
  for(let m of [obj.material].flat()){
   if(!m||!m.fog||m.isShaderMaterial||m.userData.atmosphere)continue
   m.userData.atmosphere=true
   const prev=m.onBeforeCompile, key=m.customProgramCacheKey();m.customProgramCacheKey=()=>key
   m.onBeforeCompile=function(s,ren){
    prev.call(this,s,ren);Object.assign(s.uniforms,fields)
    s.vertexShader='varying vec3 pointW;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n pointW=cameraPosition+vec3(vec4(mvPosition.xyz,0.)*viewMatrix);')
    s.fragmentShader=params+'varying vec3 pointW;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
      vec3 delta=pointW-cameraPosition;
      float range=length(delta);
      vec3 look=normalize(delta);
      float alignSun=max(0.,dot(look,sunDir));
      float loft=smoothstep(6.,75.,pointW.y);
      float under=max(below,(1.-smoothstep(-7.,-.15,pointW.y)));
      vec2 shadow=(pointW.xz-shadowPos.xz+vec2(-.11,-.36)*max(0.,shadowPos.y-pointW.y))/vec2(68.,26.);
      float dark=(1.-smoothstep(.36,1.32,length(shadow)))*smoothstep(0.,16.,shadowPos.y-pointW.y);
      float sunlit=(1.-.7*dark)*(1.-.29*night);
      vec2 uvC=pointW.xz*.024+pointW.y*.009;
      vec4 cp=texture2D(foam,uvC+clockSea*.009);
      float ca=1.-abs(cp.g*.6+texture2D(foam,uvC.yx*.86+cp.a*.019-clockSea*.006).g*.4-.48)*5.;
      vec3 light=gl_FragColor.rgb;
      light*=mix(1.,sunlit*(.89+.42*cp.g+.78*pow(max(0.,ca),5.)),1.-loft*.66);
      light=mix(light,light*vec3(.24,.53,.72),under*.7);
      float a=pow(alignSun,5.);
      vec3 haze=mix(vec3(.102,.318,.391),vec3(1.35,.753,.279),a);
      float highView=smoothstep(15.,100.,cameraPosition.y);
      float above=highView*smoothstep(-.18,.72,-look.y);
      float fac=1.-exp(-range*(.009-.0057*loft)*(.87+.28*cp.b)*(1.-.66*above-.13*highView));
      light*=1.+.16*above;
      haze=mix(haze,vec3(.018,.23,.28),loft*.71);
      haze=mix(haze,vec3(.004,.047,.082),under);
      haze*=1.-night*.37;haze=mix(haze,vec3(.011,.049,.104),eclipse);
      if(dojo<.5){
        vec3 dv=pointW-ignition.xyz;
        float hot=ignition.w/(1.+.086*dot(dv,dv));
        light+=(light+.17)*vec3(3.8,1.54,.35)*hot;
        haze=mix(haze,vec3(.019,.082,.138)+vec3(.071,.039,.023)*a,.87*squall);
        fac*=.9-.19*squall;
      }
      if(dojo>.5){
        haze=mix(vec3(.036,.151,.207),vec3(.433,.163,.063),a)*(1.-.63*squall);
        vec3 dv=pointW-ignition.xyz;
        light+=(light+.14)*vec3(2.9,1.23,.26)*ignition.w/(1.+.095*dot(dv,dv));
        fac*=.78;
      }
      float dawn=smoothstep(245.,280.,cameraPosition.y);
      vec3 vapor=mix(vec3(.618,.337,.281),vec3(.152,.134,.322),smoothstep(.03,.51,look.y));
      vapor=mix(vapor,vec3(.042,.16,.218),max(eclipse,ascension));
      haze=mix(haze,vapor,dawn);
      // Keep distant ridges aerial and the courtyard crisp. Haze starts
      // outside the central terrace, even when viewed from the staircase.
      float deck=smoothstep(278.,341.,cameraPosition.y);
      float hazeM=mix(.00252,.00136,deck)*(.81+.29*cp.b);
      fac=mix(fac,1.-exp(-max(0.,range-21.*deck)*hazeM),dawn);
      light*=mix(vec3(1.),vec3(1.036,1.011,1.065),dawn);
      gl_FragColor.rgb=mix(light,haze,fac);
    `)
   }
  }
 }
 const moonColor=new T.Color(0x549bfa),last=new T.Vector3(1e4,1e4,1e4)
 return {fields,shade,sky,sun,update(t,camera,kun,night,under){
  fields.dojo.value=api.trial?1:0;fields.squall.value=api.tempest||0;fields.clockSea.value=t;fields.shadowPos.value.copy(kun);fields.night.value=night;fields.below.value=under
  sky.position.copy(camera.position)
  if(last.distanceTo(camera.position)>6){
   last.copy(camera.position);sun.target.position.copy(last);sun.target.position.y=camera.position.y<61?Math.min(13,camera.position.y):camera.position.y-3;
   sun.position.copy(sun.target.position).addScaledVector(sunDir,135);sun.shadow.needsUpdate=true
  }
  const dusk=fields.eclipse.value;sun.color.set(0xffd195).lerp(moonColor,dusk);sun.intensity=3.45*(1-night*.76)*(1-under*.95)*(1-dusk*.69);ambient.intensity=(1.54-night*.60-under*.43)*(1-dusk*.59)
  if(!api.trial){
    ambient.intensity*=.98-.31*fields.squall.value
    sun.intensity*=1.07-.82*fields.squall.value
  }
  if(camera.position.y>244&&!api.trial){
    const u=clamp((camera.position.y-244)/15),gold=u*(1.-fields.ascension.value*.8)
    sun.color.setRGB(1.,.795-.115*gold,.96-.5*gold)
    ambient.color.setRGB(.59,.733,.97);ambient.groundColor.setRGB(.385,.298,.248)
    ambient.intensity*=1.06-.42*fields.ascension.value;sun.intensity*=1.14-.72*fields.ascension.value
  }else{ambient.color.setHex(0xc7f5ff);ambient.groundColor.setHex(0xcca086)}
  if(api.trial){ambient.intensity*=.92-.46*fields.squall.value;sun.color.set(0xffb471);sun.intensity*=1.07-.78*fields.squall.value}
 }}
}
// A single screen pass combines depth contact shading, scattered light, a soft highlight halo and film curve.
export function cinema(renderer,camera,scene,env,api){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const rt=new T.WebGLRenderTarget(16,16,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(16,16,T.UnsignedIntType)})
 let pix=new T.Vector2(),sun=new T.Vector3(),pc=new T.OrthographicCamera(-1,1,1,-1,0,2),post=new T.Scene()
 const fx=new T.ShaderMaterial({uniforms:{waterInv:{value:camera.projectionMatrixInverse},waterCam:{value:camera.matrixWorld},patterns:env.fields.foam,interior:{value:0},caustics:{value:null},soak:{value:0},breakThrough:{value:0},litPearl:{value:0},pic:{value:rt.texture},dep:{value:rt.depthTexture},px:{value:pix},source:{value:sun},tick:env.fields.clockSea,rush:{value:0},shock:{value:0},quality:{value:1},seam:{value:0},eclipse:env.fields.eclipse,under:env.fields.below},
 vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 st;uniform sampler2D pic,dep;uniform vec2 px;uniform vec3 source;uniform float tick,quality,under,eclipse,rush,shock,seam,focus,weight;
 ${immersion}
 float zAt(vec2 q){return .075/(1.00008334-texture2D(dep,q).r);}
 // A depth-aware aperture only for the frozen portrait. Samples nearer
 // than the focus plane never leak dark hair over bright lanterns.
 vec3 portraitLens(vec3 original,vec2 q,float z,float noise){
   float nearD=focus+.245;
   float coc=smoothstep(.006,.85,1.-nearD/max(z,.01));
   if(coc<.007)return original;
   float spread=coc*clamp(.0103/focus,.003,.0155);
   vec2 rad=vec2(px.x/px.y,1.)*spread;
   float angle=6.283185*noise;
   vec2 d=vec2(cos(angle),sin(angle));
   vec3 sum=original;float total=1.;
   const int samples=${api.mobile?15:36};
   for(int i=0;i<samples;i++){
     float r=sqrt((float(i)+.5)/float(samples));
     vec2 tap=q+rad*r*d;
     float dz=.075/(1.00008334-textureLod(dep,tap,0.).r);
     float k=smoothstep(nearD,nearD+.32,dz);
     vec3 c=textureLod(pic,tap,0.).rgb;
     k*=1.+.46*smoothstep(.51,2.1,dot(c,vec3(.299,.587,.114)));
     sum+=c*k;total+=k;d=mat2(-.737369,.67549,-.67549,-.737369)*d;
   }
   return mix(original,sum/total,smoothstep(.0,.245,coc));
 }
 void main(){
 vec2 uv=st;
 ${refractScreen}
 vec3 base=texture2D(pic,uv).rgb;
 if(quality>.5){
   vec3 l=texture2D(pic,uv-vec2(px.x,0.)).rgb;
   vec3 r=texture2D(pic,uv+vec2(px.x,0.)).rgb;
   vec3 b=texture2D(pic,uv-vec2(0.,px.y)).rgb;
   vec3 t=texture2D(pic,uv+vec2(0.,px.y)).rgb;
   vec3 w=vec3(.299,.587,.114);
   vec2 edge=vec2(dot(b-t,w),dot(r-l,w));
   float contrast=length(edge);
   vec2 axis=clamp(edge/(.02+contrast),-1.,1.)*.55*px;
   vec3 aa=.5*(texture2D(pic,uv+axis).rgb+texture2D(pic,uv-axis).rgb);
   base=mix(base,aa,.77*smoothstep(.06,.39,contrast));
 }
 if(rush+shock>.01){
   vec2 dv=uv-vec2(.5,.52);
   float r=length(dv);
   float band=smoothstep(.17,.62,r);
   float blur=(.061*rush+.073*shock)*band;
   vec3 moving=base*2.;
   for(int i=1;i<=5;i++)moving+=texture2D(pic,uv-dv*(blur*float(i)*.2)).rgb;
   base=mix(base,moving/7.,band*.86);
   float pulse=pow(max(0.,1.-abs(r-(.18+.55*(1.-shock)))*13.),3.)*shock;
   base+=vec3(.22,.76,.88)*.32*pulse;
 }
 float z=zAt(uv);float ao=0.;vec3 glow=vec3(0.);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 if(focus>0.)base=portraitLens(base,uv,z,fract(grain+.618034/weight));
 vec2 diff=source.xy-uv;float rays=0.;
 vec2 ring=vec2(.924,.382);
 if(quality>.5){
 for(int i=0;i<9;i++){
    float j=float(i)+grain;
    ring=mat2(-.737,.675,-.675,-.737)*ring;
    float sampleZ=zAt(uv+ring*(2.+j*1.6)*px);
    float gap=z-sampleZ;
    ao+=smoothstep(.045,.46,gap)*(1.-smoothstep(.46,3.6,gap));
    vec3 tap=texture2D(pic,uv+ring*(.002+j*.00185)).rgb;
    glow+=max(tap-.88,vec3(0.));
    vec2 uvR=uv+diff*j*.078;
    rays+=smoothstep(170.,500.,zAt(uvR));
 }
 }
 vec3 col=base*(1.-.041*ao)+glow*mix(.033,.018,smoothstep(307.,363.,waterCam[3].y));
 col+=vec3(1.,.72,.36)*rays*mix(.026,.006,smoothstep(285.,360.,waterCam[3].y))*source.z*(1.-under)*(1.-eclipse)*(1.-soak)*exp(-dot(diff,diff)*5.);
 if(soak>.001||(waterCam[3].y>140.&&waterCam[3].y<256.06))col=oceanLight(col,uv,z);
 col+=breakThrough*vec3(.14,.62,.7)*(.21+.58*length(uv-.5));
 if(seam>.002){
    float dim=seam*(.16+.84*smoothstep(7.,65.,z));
    float cloud=smoothstep(.27,1.,uv.y);
    float lum=dot(col,vec3(.24,.72,.04));
    vec3 dusk=vec3(.04,.017,.11)*(.24+.76*cloud);
    // Keep the coloured highlights of blade, rift and armour, dim the
    // low-chroma haze further away. Depth keeps the traveller legible.
    vec3 energy=max(vec3(0.),col-lum*1.12);
    col=mix(col,col*vec3(.355,.185,.414)+energy*.37+dusk,dim*.89);
    col*=1.-.57*seam*dot(uv-.5,uv-.5);
 }
 col*=1.23-.76*dot(uv-.5,uv-.5);
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
 col=pow(max(vec3(.0001),col),vec3(.475));col+=.016*(grain-.5);
 gl_FragColor=vec4(col,weight);
 }`})
 fx.uniforms.focus={value:0}
 fx.uniforms.weight={value:1}
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),fx))
 // A still photograph can amortize stratified subpixel coverage over
 // several display frames. Accumulate in a single 4B/px target after
 // grading. No motion history, lag or additional passes while playing.
 const view=new T.Matrix4(),lens=new T.Matrix4()
 const pattern=[[0,0],[-3,-2],[3,2],[2,-3],[-2,3],[-4,1],[4,-1],[1,4],[-1,-4]]
 const album=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const blit=new T.Scene(),paper=new T.ShaderMaterial({
   depthWrite:false,depthTest:false,uniforms:{paper:{value:album.texture}},
   vertexShader:fx.vertexShader,
   fragmentShader:'varying vec2 st;uniform sampler2D paper;void main(){gl_FragColor=vec4(texture2D(paper,st).rgb,1.);}'})
 blit.add(new T.Mesh(post.children[0].geometry,paper))
 let samples=0,outfit=-1,stamp=-1,focus=-1
 const show=()=>{renderer.setRenderTarget(null);renderer.render(blit,pc)}
 return (hq,time,reflect)=>{
 let w=renderer.domElement.width,h=renderer.domElement.height
 if(rt.width!==w||rt.height!==h){rt.setSize(w,h);pix.set(1/w,1/h);samples=0}
 camera.updateMatrixWorld()
 fx.uniforms.focus.value=api.portraitFocus||0
 const frozen=api.still
 if(frozen){
   if(time!==stamp||outfit!==api.outfit||focus!==fx.uniforms.focus.value||!view.equals(camera.matrixWorld)||!lens.equals(camera.projectionMatrix)){
     samples=0;stamp=time;outfit=api.outfit;focus=fx.uniforms.focus.value
     view.copy(camera.matrixWorld);lens.copy(camera.projectionMatrix)
   }
   album.setSize(w,h)
   if(samples>=(api.mobile?5:9)){show();return}
 }else if(samples||album.width!==1){
   samples=0;album.setSize(1,1)
 }
 // The game clock is paused in the album. Refresh the water mirror
 // when the framing changes, once per shot before subpixel jitter.
 if(!frozen||samples===0)reflect()
 if(frozen&&samples){
   const [x,y]=pattern[samples]
   camera.projectionMatrix.elements[8]+=2*x/(9*w)
   camera.projectionMatrix.elements[9]+=2*y/(9*h)
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 }
 sun.copy(camera.position).addScaledVector(env.fields.sunDir.value,500).project(camera)
 sun.set(sun.x*.5+.5,sun.y*.5+.5,sun.z>1?0:api.trial?.11:(.78-.61*env.fields.squall.value)*(1.-.94*env.fields.ascension.value)*clamp(1.4-Math.hypot(sun.x,sun.y)*.49))
 fx.uniforms.interior.value=api.interior||0;fx.uniforms.caustics.value=api.causticMap||env.fields.foam
 fx.uniforms.soak.value=api.soak||0;fx.uniforms.breakThrough.value=api.splash||0;fx.uniforms.litPearl.value=api.pearl||0
 fx.uniforms.seam.value=api.darkGate||0;fx.uniforms.quality.value=hq?1:0
 fx.uniforms.rush.value=frozen?0:api.rush||0;fx.uniforms.shock.value=frozen?0:api.shock||0
 renderer.setRenderTarget(rt);renderer.render(scene,camera)
 if(camera.position.y<164||camera.position.y>253&&camera.position.y<670)api.renderClouds?.(renderer,rt,camera)
 if(!frozen){
   renderer.setRenderTarget(null);renderer.render(post,pc);return
 }
 const clear=renderer.autoClear
 renderer.setRenderTarget(album);renderer.autoClear=!samples
 fx.transparent=samples>0;fx.uniforms.weight.value=1/(samples+1)
 renderer.render(post,pc)
 renderer.autoClear=clear;fx.transparent=false;fx.uniforms.weight.value=1
 camera.projectionMatrix.copy(lens);camera.projectionMatrixInverse.copy(lens).invert()
 samples++;show()
 }
}
