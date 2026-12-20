import * as T from 'three'

// A periodic density field in R, with an optical-depth sample along the sun
// direction baked into G. The same volume is sampled in different coordinate
// frames for the body, wind curl and erosion of a bank.
function vapourField(){
  const n=64, v=n*n*n, density=new Float32Array(v)
  let seed=1876593
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const curve=x=>x*x*(3-2*x),mix=(a,b,t)=>a+t*(b-a)
  for(let grid=4;grid<=n;grid*=2){
    const samples=Float32Array.from({length:grid**3},()=>random()-.5)
    const amplitude=.88*(4/grid)**.74
    for(let z=0;z<n;z++){
      let f=z*grid/n,iz=f|0,rz=curve(f-iz),sz=(iz+1)%grid
      for(let y=0;y<n;y++){
        f=y*grid/n;let iy=f|0,ry=curve(f-iy),sy=(iy+1)%grid
        const u=(iy+iz*grid)*grid,b=(sy+iz*grid)*grid,c=(iy+sz*grid)*grid,d=(sy+sz*grid)*grid
        for(let x=0;x<n;x++){
          f=x*grid/n;let ix=f|0,rx=curve(f-ix),sx=(ix+1)%grid
          density[x+n*(y+z*n)]+=amplitude*mix(
            mix(mix(samples[u+ix],samples[u+sx],rx),mix(samples[b+ix],samples[b+sx],rx),ry),
            mix(mix(samples[c+ix],samples[c+sx],rx),mix(samples[d+ix],samples[d+sx],rx),ry),rz)
        }
      }
    }
  }
  const bytes=new Uint8ClampedArray(v*2)
  for(let i=0;i<v;i++){
    const x=i&63,y=i>>6&63,z=i>>12
    let s=0
    for(let j=1;j<=6;j++){
      let q=(x-Math.round(j*.29)&63)+64*((y+Math.round(j*.5)&63)+64*(z-j&63))
      s+=density[q]
    }
    bytes[2*i]=128+density[i]*268
    bytes[2*i+1]=128+s*42
  }
  const noise=new T.Data3DTexture(new Uint8Array(bytes.buffer),64,64,64)
  noise.format=T.RGFormat
  noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping
  noise.minFilter=noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  return noise
}
const vert=`varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const integrate=`
precision highp sampler3D;
varying vec2 st;
uniform sampler3D cumulus;
uniform sampler2D groundDepth;
uniform mat4 invProj,worldView;
uniform vec3 origin, sunDir, rider, course;
uniform vec2 nearFar;
uniform float clockSea, eclipse, ascension, night, squall, power, reach, cameraMode;
uniform vec4 path[9];
uniform vec4 archonCover;
float sat(float x){return clamp(x,0.,1.);}

float field(vec3 p,bool high,out float lit){
  vec3 q=p+vec3(-.61*clockSea,.15*sin(clockSea*.11),clockSea*.18);
  bool upper=origin.y>246.;
  float center=upper?(high?341.:296.):(high?102.:36.);
  vec2 weather=texture(cumulus,vec3(q.x*.0045,q.z*.0035,.33)).rg;
  float alt=(p.y-center)-(weather.g-.5)*(high?8.:4.);
  float band=abs(alt)/(high?12.:7.3);
  vec3 detail=q*.0135;
  vec2 body=texture(cumulus,detail).rg;
  float lobes=texture(cumulus,q.zxy*.038+vec3(.17,clockSea*.007,.35)).r;
  float shape=.61*body.r+.21*lobes+.32*weather.r;
  float central=1.-smoothstep(40.,100.,abs(p.x));
  if(upper){
    shape+=high?.088:.055;
    shape-=.126*(1.-smoothstep(7.,43.,length(p.xz-vec2(.0,77.))));
  }else if(high){
    float corridor=central*(1.-smoothstep(38.,76.,abs(p.z-49.)));
    shape+=.106*corridor;
    shape+=.115*central*(1.-smoothstep(27.,52.,abs(p.z+78.)));
  }else{
    shape-=.081+.39*central;
  }
  float d=shape-.538-.27*band*band-.06*smoothstep(.65,1.,band);
  d*=1.-smoothstep(1.02,1.43,band);
  lit=clamp(.75+(alt*.038)+.52*(body.r-body.g)-.46*body.g+.20*(lobes-.5),.045,.985);
  if(d<=.005||band>1.43)return 0.;
  if(distance(p,origin)<100.){
    float fine=texture(cumulus,q.yzx*.107+lobes*.117+clockSea*.012).r;
    d-=.068*(1.-fine);
    lit+=.17*(fine-.55);
  }
  return max(0.,d);
}

// Distance from the swept curve of the sword tip. The shock front leads the
// traveller. Two vortices of dense mist form along the torn edge of the wake.
float punch(vec3 p,float rho,inout float lit){
  vec3 dr=p-rider;
  if(dot(dr,dr)>6000.)return rho;
  float front=dot(dr,course);
  float h=clamp(front,0.,reach);
  vec3 dp=dr-h*course;
  float edge=length(dp),radius=power*(6.8-3.55*h/max(reach,.01));
  float clear=edge-radius;
  float warp=.0;
  for(int i=1;i<9;i++){
    vec4 a=path[i-1],b=path[i];
    vec3 chord=b.xyz-a.xyz;
    float u=clamp(dot(chord,p-a.xyz)/max(.0001,dot(chord,chord)),0.,1.);
    vec3 off=p-(a.xyz+u*chord);
    float age=(float(i)-1.+u)*.125;
    float r=mix(a.w,b.w,u)*(4.9+age*7.5)*(1.-smoothstep(.48,1.,age));
    clear=min(clear,length(off)-r);
    warp=max(warp,r);
  }
  if(max(radius,warp)<.03)return rho;
  float amp=sat(max(radius,warp)*.55);
  float curl=texture(cumulus,p*.08+vec3(front*.012,clockSea*.064,0.)).r;
  clear+=1.62*(curl-.5);
  float plume=exp(-.49*(clear-.56)*(clear-.56))*amp;
  lit+=plume*.53;
  float channel=(1.-smoothstep(.42,.76,length(dr-course*front)/max(.01,front+8.)))*smoothstep(3.,13.,front);
  return (rho*(1.-amp*(1.-smoothstep(-1.3,.32,clear))+2.6*plume)+.23*plume)*(1.-.72*channel*amp);
}

void main(){
  vec3 projected=(invProj*vec4(st*2.-1.,1.,1.)).xyz;
  vec3 eye=normalize(projected);
  vec3 dir=mat3(worldView)*eye;
  float raw=texture2D(groundDepth,st).r;
  float viewDepth=nearFar.x/(1.-raw*(1.-nearFar.x/nearFar.y));
  float rayEnd=min(325.,viewDepth/max(.001,-eye.z)-.12);
  float vertical=dir.y<0.?min(-.0001,dir.y):max(.0001,dir.y);
  float facing=max(0.,dot(dir,sunDir));
  float glare=pow(facing,8.);
  float scatter=pow(facing,63.);
  float rand=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  vec4 result=vec4(0.);
  // March in near-to-far order, skipping all empty space between decks.
  for(int k=0;k<2;k++){
    bool high=dir.y>=0.?k==1:k==0;
    float lo=high?81.:23.,hi=high?123.:49.;
    bool upper=origin.y>246.;
    if(upper){lo=high?320.:283.;hi=high?362.:309.;}
    vec2 s=(vec2(lo,hi)-origin.y)/vertical;
    float start=max(1.25,min(s.x,s.y)),stop=min(rayEnd,max(s.x,s.y));
    if(stop-start<=.1)continue;
    float total=stop-start;
    float nSteps=clamp(total/1.15,1.,float(STEPS));
    float scale=1./nSteps;
    float curve=smoothstep(36.,210.,total);
    for(int j=0;j<STEPS;j++){
      float part=(float(j)+.04+.92*rand)*scale;
      float dist=start+total*mix(part,.11*part+.89*part*part,curve);
      float stepSize=scale*total*mix(1.,.11+1.78*part,curve);
      if(dist>stop||result.a>.955)break;
      vec3 p=origin+dir*dist;
      float illumination;
      float d=field(p,high,illumination);
      if(power>.01||path[4].w>.01||path[8].w>.01)d=punch(p,d,illumination);
      if(d<=.001)continue;
      float amount=d*(high?.214:.135);
      // Looking down from above a deck, leave clear openings over the roofs.
      if(upper){
        // A valley of clear air along the observatory approach. Retain
        // moving clouds under the outlying islands, not over their roofs.
        float aisle=1.-smoothstep(32.,106.,length((p.xz-vec2(0.,-8.))*vec2(1.,.55)));
        float relief=smoothstep(318.,363.,origin.y);
        amount*=mix(.97,.28,relief)*(1.-aisle*.86*relief);
      }else amount*=1.-.77*smoothstep(.12,.72,-dir.y)*smoothstep(41.,121.,origin.y);
      amount*=smoothstep(1.4,7.,dist)*(1.-smoothstep(165.,325.,dist));
      amount*=high?mix(.14,1.,smoothstep(10.,79.,origin.y)):mix(.29,1.,smoothstep(9.,30.,origin.y));
      // Suppress excess opacity looking along the plane of the clouds.
      float axial=dot(dir,course);
      float cleared=smoothstep(.74,.985,axial)*sat(power);
      amount*=mix(.2,1.,sat(abs(dir.y)*1.6+.07));
      amount*=1.-.84*cleared*smoothstep(12.,74.,dist);
      float trans=1.-exp(-amount*min(10.,stepSize));
      if(trans<.001)continue;
      float light=sat(illumination);
      vec3 shade=mix(vec3(.042,.119,.158),vec3(.68,1.08,1.24),light*light);
      shade+=vec3(1.05,.72,.37)*glare*(.07+.47*light);
      shade+=vec3(1.,.64,.28)*scatter*.55;
      shade*=1.-night*.43;
      shade*=1.-.19*sat(power)*smoothstep(14.,48.,dist);
      vec3 moon=mix(vec3(.005,.022,.071),vec3(.135,.316,.47),light*light);
      if(upper){
        shade=mix(vec3(.221,.151,.292),vec3(1.51,.873,.52),light*light)+vec3(.99,.464,.118)*(glare*.36+scatter*.44);
        shade=mix(shade,moon*1.16,max(ascension,eclipse));
      }else shade=mix(shade,moon,eclipse);
      result+=vec4(shade,1.)*trans*(1.-result.a);
    }
  }
  result.rgb*=mix(vec3(1.),vec3(.26,.37,.57),squall);
  // An active archon pushes vapour away from solid surfaces in its
  // immediate vicinity. Keep the intervening cloud bank on distant rays.
  if(archonCover.w>.001){
    vec3 target=origin+dir*rayEnd-archonCover.xyz;
    float clear=(1.-smoothstep(17.,32.,length(target)))*archonCover.w;
    result*=1.-.845*clear;
  }
  gl_FragColor=result*smoothstep(4.,14.,origin.y)*(1.-.55*squall);
}
`
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
export function makeClouds(scene,api,env){
  const mobile=api.mobile
  const path=Array.from({length:9},()=>new T.Vector4(0,0,0,0))
  const rider=new T.Vector3(),forward=new T.Vector3(0,0,-1)
  const uniforms={...env.fields,cumulus:{value:vapourField()},groundDepth:{value:null},
    archonCover:{value:api.archonCover??=new T.Vector4(0,0,0,0)},
    invProj:{value:null},worldView:{value:null},origin:{value:null},nearFar:{value:new T.Vector2(.075,900)},
    power:{value:0},reach:{value:0},course:{value:forward},rider:{value:rider},path:{value:path},cameraMode:{value:0}}
  const low=new T.WebGLRenderTarget(4,4,{depthBuffer:false,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const cam=new T.OrthographicCamera(-1,1,1,-1,.01,2)
  const screen=new T.PlaneGeometry(2,2)
  const pass1=new T.Scene(),pass2=new T.Scene()
  function pass(owner,fragmentShader,options={}){
    const pane=new T.Mesh(screen,new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader,depthTest:false,depthWrite:false,...options}))
    pane.frustumCulled=false;owner.add(pane)
  }
  pass(pass1,integrate,{defines:{STEPS:mobile?14:24}})
  pass(pass2,`varying vec2 st;uniform sampler2D mist;
    void main(){vec2 pixel=.73/vec2(textureSize(mist,0));gl_FragColor=.32*texture2D(mist,st)+.17*(texture2D(mist,st+pixel)+texture2D(mist,st-pixel)+texture2D(mist,st+vec2(pixel.x,-pixel.y))+texture2D(mist,st+vec2(-pixel.x,pixel.y)));}`,
    {transparent:true,premultipliedAlpha:true,uniforms:{mist:{value:low.texture}}})
  api.renderClouds=(renderer,rt,camera)=>{
    if(!rt.depthTexture||camera.position.y<4)return
    const scale=Math.min(mobile?.33:.45,(mobile?390:810)/Math.max(rt.width,rt.height))
    const w=Math.max(1,Math.round(rt.width*scale)),h=Math.max(1,Math.round(rt.height*scale))
    if(low.width!==w||low.height!==h)low.setSize(w,h)
    uniforms.invProj.value=camera.projectionMatrixInverse
    uniforms.worldView.value=camera.matrixWorld
    uniforms.origin.value=camera.position
    if(!api.darkGate)uniforms.archonCover.value.w=0
    uniforms.groundDepth.value=rt.depthTexture
    uniforms.nearFar.value.set(camera.near,camera.far)
    const save=renderer.autoClear
    renderer.autoClear=false
    renderer.setRenderTarget(low);renderer.render(pass1,cam)
    renderer.setRenderTarget(rt);renderer.render(pass2,cam)
    renderer.autoClear=save
  }

  // A curved sheet of condensed droplets forms a collar around the rider's
  // flight vector. Three broken waves stream outwards along it in world space.
  const condensation=new T.PlaneGeometry(1,1,mobile?64:112,mobile?14:21)
  uniforms.spindrift={value:0};uniforms.travel={value:0}
  const bursts=new T.Mesh(condensation,new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec2 angle;varying float axial;
      uniform float clockSea,travel,spindrift,cameraMode;
      void main(){
        float u=uv.x*6.2831853,s=uv.y;
        float curl=sin(6.*u-2.5*s+clockSea*.76)+.65*cos(11.*u+clockSea*.85)+.38*sin(27.*u+1.3*s+clockSea*1.2);
        float roll=-s*.8+.12*sin(clockSea*.67);
        angle=vec2(cos(u+roll),sin(u+roll));axial=s;
        float r=(1.45+7.6*s-1.35*s*s+.39*curl+.21*sin(6.283*(2.6*s-travel)))*(1.08-.19*spindrift)*(1.-.33*cameraMode);
        vec3 local=vec3(angle*r,mix(7.+cameraMode*1.8,-2.,s));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
      }`,
    fragmentShader:`
      varying vec2 angle;varying float axial;
      uniform float travel,clockSea,eclipse,spindrift,cameraMode;
      uniform sampler2D foam;
      void main(){
        float s=axial;
        vec2 wind=angle*(.24+.036*sin(7.*s));
        vec4 swirls=texture2D(foam,wind+vec2(.5*s-travel*.084,.03*clockSea));
        float fine=texture2D(foam,angle*1.95+swirls.g*.37+vec2(.13*s-travel*.04,s*.38)).g;
        float front=2.85*s-travel+.29*swirls.g+.07*fine+.016*swirls.a;
        float band=abs(fract(front)-.5);
        float crest=exp(-band*25.);
        float spray=exp(-band*6.);
        float wet=smoothstep(.17,.75,swirls.g*.68+fine*.32);
        float cover=smoothstep(.03,.28,s)*(1.-smoothstep(.68,1.,s));
        float rim=smoothstep(.48,.82,fine)*smoothstep(.18,.55,swirls.a);
        float alpha=(.52*crest+.59*spray+.26+.4*rim)*wet*cover*spindrift;
        vec3 silver=mix(vec3(.084,.26,.33),vec3(1.54,1.72,1.61),wet*.63+crest*.49+.19*rim);
        vec3 moon=mix(vec3(.038,.137,.214),vec3(.29,.79,1.18),wet*.42+.68*crest);
        float bank=smoothstep(267.,295.,cameraPosition.y);
        silver=mix(silver,vec3(.86,.69,.77)*silver,bank);
        gl_FragColor=vec4(mix(silver,moon,eclipse),min(.81,alpha*(1.-.2*cameraMode)*(1.-.56*bank)));
      }`
  }))
  bursts.name='御风 · 流云'
  bursts.frustumCulled=false;bursts.forceSinglePass=true;bursts.visible=false;bursts.renderOrder=2;scene.add(bursts)
  const axis=new T.Vector3(0,0,1),drift=new T.Vector3(0,0,-1)
  let next=0,initial=true,energy=0
  function reset(){
    initial=true;next=0;energy=0;bursts.visible=false;drift.set(0,0,-1);uniforms.travel.value=0;uniforms.spindrift.value=0
    for(const v of path)v.set(0,0,0,0)
    uniforms.power.value=0;uniforms.reach.value=0
  }
  function update(t,dt,p,velocity,fly,boost,first){
    if(initial||p.distanceToSquared(rider)>225){
      for(const v of path)v.set(p.x,p.y+.74,p.z,0)
      next=t+.085;initial=false
      if(velocity.lengthSq()>.1)drift.copy(velocity).normalize()
    }
    rider.copy(p);rider.y+=.74
    const speed=velocity.length()
    if(speed>.1)forward.copy(velocity).normalize()
    const power=smooth(1.2,23,speed)*fly*(boost?1.19:.91)
    uniforms.power.value+=(power-uniforms.power.value)*(1-Math.exp(-dt*13))
    uniforms.reach.value=2.6+Math.min(14,speed*.21)
    uniforms.cameraMode.value=first?1:0
    if(t>=next){
      for(let i=path.length-1;i>0;i--)path[i].copy(path[i-1])
      next=t+.085
    }
    path[0].set(rider.x,rider.y,rider.z,uniforms.power.value)
    const proximity=p.y>246?Math.max(1-smooth(4,16,Math.abs(p.y-341)),1-smooth(2,10,Math.abs(p.y-296))):Math.max(1-smooth(4,15,Math.abs(p.y-102)),(1-smooth(1.7,9,Math.abs(p.y-36)))*smooth(37,85,Math.abs(p.x))*.75)
    energy+=(Math.min(1,power)*proximity-energy)*(1-Math.exp(-dt*9))
    bursts.visible=energy>.004&&fly>.01
    if(bursts.visible){
      if(dt>0&&dt<.25){
        drift.lerp(forward,1-Math.exp(-dt*29))
        if(drift.lengthSq()<.03)drift.copy(forward)
        drift.normalize()
      }else drift.copy(forward)
      uniforms.spindrift.value=energy*(boost?1.:.68)
      uniforms.travel.value+=(.65+speed*.020)*dt
      bursts.position.copy(rider)
      bursts.quaternion.setFromUnitVectors(axis,drift)
    }
  }
  return {update,reset,get intensity(){return energy}}
}
