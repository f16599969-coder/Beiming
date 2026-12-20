import * as T from 'three'
import {TOP} from './tide'
import {shroud} from './zenith'

// A dense travelling grid keeps the crests resolved at the rider's feet.
// Directional swells, then two oppositely advected bands of capillary ripples.
const seaVertex = `
uniform float clockSea,upperTide;
uniform vec2 grid;
varying vec3 wp, norm;
vec3 wave(vec2 p, vec2 k, float omega, float amp) {
  float phase=dot(k,p)+clockSea*omega;
  return amp*vec3(sin(phase),k*cos(phase));
}
void main(){
  vec2 q=position.xy;
  vec2 p=grid+vec2(1.,-1.)*q*(21.+920.*pow(abs(q),vec2(7.)));
  float fade=1.-smoothstep(49.,245.,distance(cameraPosition.xz,p));
  vec3 w=wave(p,vec2(.31,.51),2.45,.079)+wave(p,vec2(.69,-.38),2.78,.058)
         +wave(p,vec2(-.86,1.14),-3.74,.031)+wave(p,vec2(1.73,2.4),5.38,.021)
         +wave(p,vec2(-2.8,.94),5.42,.018);
  float coast=upperTide>0.?1.:smoothstep(204.96,206.2,max(abs(p.x),abs(p.y)));
  wp=vec3(p.x,-.068+w.x*fade*coast,p.y);
  norm=normalize(vec3(-w.y,1.,-w.z));
  gl_Position=projectionMatrix*viewMatrix*vec4(wp+vec3(0.,upperTide,0.),1.);
}`

const lightSource=`
uniform float eclipse,night,clockSea,upperTide,ascension;
uniform vec3 sunDir;
uniform sampler2D foam;
vec3 star(){return normalize(mix(sunDir,vec3(.32,.56,-1.),eclipse));}
vec3 keyLight(){
  return mix(vec3(1.32,.91,.48),vec3(.32,.68,1.),eclipse)*(1.-.62*night);
}
float pier(vec3 p){return upperTide>0.?320.:max(abs(p.x),abs(p.z));}
`
const seaFragment = lightSource+shroud+`
uniform sampler2D reflectedSea;
uniform mat4 refProj;
uniform float mirrorMix;
uniform vec4 blade;
uniform vec4 steps[4];
varying vec3 wp,norm;
void main(){
  float coast=pier(wp)-204.94;if(coast<0.)discard;
  float t=clockSea;
  vec3 relative=cameraPosition-wp-vec3(0.,upperTide,0.);
  float range=length(relative);
  vec3 V=relative/range;
  float detail=1.-smoothstep(38.,115.,range);
  vec2 p=wp.xz;
  vec4 field=texture2D(foam,p*.014+vec2(.008,-.004)*t);
  vec2 twist=field.gb*.016;
  vec4 a=texture2D(foam,p*vec2(.038,.086)+twist+vec2(t*.028,.014*t));
  vec4 b=texture2D(foam,p.yx*vec2(.134,.053)+twist-vec2(t*.019,.048*t));
  vec4 c=texture2D(foam,p*vec2(.21,.34)+twist+vec2(t*.062,-t*.084));
  vec2 rough=vec2(a.a+b.g-.98,a.g+b.a-.92)*.21+vec2(c.a-.5,c.g-.5)*.124;
  vec3 N=normalize(mix(vec3(0.,1.,0.),norm,.45+.55*detail)+vec3(rough.x,0.,rough.y)*(.34+.66*detail));
  // Once the wave grid is smaller than a screen pixel, use a continuous
  // derivative in world space. This avoids a checkerboard from high above.
  if(upperTide>0.){
    vec2 swell=vec2(a.g-field.g,b.g-field.g);
    N=normalize(mix(N,vec3(.24*swell.x,1.,.19*swell.y),smoothstep(26.,87.,range)));
    for(int i=0;i<4;i++){
      vec2 offset=p-steps[i].xy;float age=t-steps[i].z;
      if(age>.0&&age<1.49){
        float q=length(offset)-age*1.95;
        float energy=steps[i].w*exp(-q*q*7.)*(1.-smoothstep(.09,1.49,age));
        N.xz+=normalize(offset+vec2(.0001))*energy*.23*sin(q*19.);
        N=normalize(N);
      }
    }
  }
  vec3 R=reflect(-V,N);
  vec3 light=star();
  float fres=pow(1.-clamp(dot(V,N),0.,1.),4.);
  float warm=pow(max(0.,dot(R,light)),10.);
  float ripple=a.a*.3+b.a*.23+c.g*.21+field.g*.26;
  vec3 deep=mix(vec3(.002,.044,.068),vec3(.012,.29,.328),clamp(field.g*.72+wp.y*1.14,0.,1.));
  deep*=mix(vec3(.91,1.,.93),vec3(.11,.22,.4),eclipse)*(.69+ripple*.66);
  vec3 sky=mix(vec3(.185,.458,.528),vec3(.011,.191,.24),clamp(abs(R.y)*1.5,0.,1.));
  sky=sky*(.76+.41*field.g)*(1.-.83*eclipse)+warm*.34*keyLight();
  if(upperTide>0.){
    float fire=pow(max(0.,dot(R,sunDir)),4.);
    sky=mix(vec3(.73,.31,.207),vec3(.12,.098,.31),smoothstep(.0,.58,abs(R.y)))+fire*vec3(2.1,.97,.347);
    deep=mix(vec3(.006,.045,.102),vec3(.03,.24,.277),field.g);
    if(cameraPosition.y<upperTide){
      float ray=max(0.,dot(normalize(-V),sunDir));
      vec3 seaglass=mix(vec3(.025,.34,.45),vec3(.35,.76,.65),field.g);
      float shimmer=smoothstep(.57,.87,ripple);
      seaglass+=vec3(1.1,1.02,.67)*(.13+.87*pow(ray,6.))*(.5+shimmer*1.62);
      gl_FragColor=vec4(seaglass*(.84+rough.x+rough.y),1.);return;
    }
  }
  if(mirrorMix>.01){
    vec4 h=refProj*vec4(wp+vec3(0.,upperTide,0.),1.);
    vec2 uv=h.xy/h.w*.5+.5;
    vec2 warp=N.xz*.13+vec2(.01,wp.y*.21);
    uv+=warp;
    float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    vec3 reflected=texture2D(reflectedSea,clamp(uv,.002,.998)).rgb;
    sky=mix(sky,min(reflected,vec3(2.1)),mirrorMix*.81*smoothstep(.0,.085,edge));
  }
  vec3 col=mix(deep,sky,.23+.72*fres);
  float H=max(0.,dot(normalize(V+light),N));
  col+=keyLight()*(.16*pow(H,38.)+1.16*pow(H,330.)+4.7*pow(H,1600.));
  float froth=smoothstep(.70,.87,ripple+wp.y*.26)+.61*(1.-smoothstep(0.,1.45,coast))*smoothstep(.27,.76,ripple);
  col=mix(col,vec3(.77,.99,.96)*(1.-eclipse*.64),min(froth,.93));
  float wash=exp(-.20*distance(p,blade.xy))*blade.z;
  col+=vec3(.04,.86,.88)*wash*(.31+smoothstep(.44,.78,ripple));
  vec3 haze=mix(vec3(.163,.393,.428)+warm*vec3(.43,.19,.08),vec3(.007,.035,.074),eclipse);
  if(upperTide>0.){
    float offshore=smoothstep(33.,115.,range);
    vec4 swirl=texture2D(foam,p*.004+vec2(.009*t,.0));
    vec2 slope=vec2(.0034,.0);
    vec2 tilt=vec2(texture2D(foam,p*.004+vec2(.009*t,.0)+slope).g,texture2D(foam,p*.004+vec2(.009*t,.0)+slope.yx).g)-swirl.gg;
    float fire=pow(max(0.,dot(reflect(-V,normalize(vec3(tilt.x,1.,tilt.y))),sunDir)),56.);
    vec3 shoal=mix(vec3(.006,.065,.141),vec3(.096,.321,.327),swirl.g);
    col=mix(col,shoal+vec3(2.11,.99,.36)*fire,.78*offshore);
    for(int i=0;i<4;i++){
      float age=t-steps[i].z;
      if(age>.0&&age<1.49){
        float delta=distance(p,steps[i].xy)-age*1.95;
        float foamAt=exp(-abs(delta)*18.)+.46*exp(-abs(delta+.34)*32.);
        col+=vec3(.52,1.64,2.34)*foamAt*steps[i].w*(1.-smoothstep(.0,1.49,age));
      }
    }
    col=mix(col,col*vec3(.083,.287,.716)+vec3(.004,.022,.051),ascension);
  }
  if(upperTide>0.)haze=mix(vec3(.098,.19,.24),vec3(.89,.48,.29),.44+warm*.43)*(1.-.79*ascension);
  col=mix(col,haze,smoothstep(28.,upperTide>0.?690.:480.,range));
  if(upperTide>0.&&cameraPosition.y>268.){
    float above=smoothstep(273.,410.,cameraPosition.y);
    col=mix(col,astralClouds(-V),max(.88*above,smoothstep(223.,595.,range)));
  }
  // Only the distant lower sea should meet the sky. Use the sky already
  // drawn behind this pixel, so sunset, eclipse and storm need no second
  // sky shader. Fade to zero before either the far clip or a grid corner.
  float coverage=1.;
  if(upperTide==0.&&range>235.){
    vec4 bank=texture2D(foam,p*vec2(.00136,.00233)+field.gb*.023+vec2(t*.00131,-t*.00049));
    float swell=.67*bank.g+.22*field.g+.11*a.g;
    float distant=smoothstep(235.,470.,range);
    float glancing=pow(max(0.,dot(-V,light)),5.);
    vec3 lightBand=keyLight()*glancing*(.024+.161*swell);
    col=mix(col,col*(.82+.36*swell)+lightBand,distant);
    coverage=1.-smoothstep(292.,752.,range+78.*(swell-.5));
  }
  gl_FragColor=vec4(col,coverage);
}`

// One texel per instant of contact. Every patch stays tied to its own launch
// position and bow direction. It keeps travelling outwards after a turn or stop.
const trailVertex=`
uniform highp sampler2D historyTex;
uniform int head;
uniform float clockSea,fp,upperTide;
struct Sample {vec2 center,axis; float age,power,speed,side;};
Sample trace(int n,float side) {
  int k=(head-n+128)%128;
  vec4 a=texelFetch(historyTex,ivec2(k,0),0),b=texelFetch(historyTex,ivec2(k,1),0);
  Sample s;
  if(dot(a.zw,a.zw)<.5) {
    a=texelFetch(historyTex,ivec2(head,0),0);
    b=vec4(clockSea-1.68,0.,0.,0.);
  }
  s.center=a.xy;s.axis=vec2(-a.w,a.z)*side;s.age=max(0.,clockSea-b.x);
  s.speed=b.z;s.power=b.y;s.side=side;
  return s;
}
float breaker(Sample s){
  float front=smoothstep(.0,.131-.059*fp,s.age);
  float fall=exp(-1.87*max(s.age-.15,0.));
  return front*fall*s.power*(1.-smoothstep(.84,1.53,s.age));
}
float radius(Sample s){
  return .42+s.age*(5.75+.135*s.speed);
}
`
const waveVertex=trailVertex+`
attribute vec2 row;
varying vec4 layer;
varying vec3 pos;
void main(){
  int k=int(row.x);float frac=fract(row.x);
  Sample s=trace(k,row.y),tail=trace(k+1,row.y);
  if(tail.age>1.66){tail.center=s.center;tail.axis=s.axis;}
  s.center=mix(s.center,tail.center,frac);
  s.axis=mix(s.axis,tail.axis,frac);
  s.age=mix(s.age,tail.age,frac);
  s.power=mix(s.power,tail.power,frac);
  s.speed=mix(s.speed,tail.speed,frac);
  float u=uv.x, age=s.age;
  float force=breaker(s);
  float h=force*(.65+.35*smoothstep(0.,.056,age))*(.852-.11*fp);
  float drag=age*1.56;
  float grain=dot(s.center,vec2(.48,.73))+1.5*s.side+clockSea*5.;
  float front=sin(grain+drag)+.54*sin(grain*2.4-u*6.);
  float chip=.096*sin(5.12*grain+u*19.)+.042*sin(grain*8.+u*3.);
  float r=radius(s)+.146*front;
  float span=(.45+1.48*s.power+4.25*age)*smoothstep(0.,.058,age);
  float width=(u-.53+.29*smoothstep(.29,.64,u)-.23*smoothstep(.64,.85,u))*span;
  float b=clamp(1.-abs(u-.64)*(u<.64?1.5625:2.78),0.,1.);
  float lip=pow(b,1.6)*(.9+.12*front+chip*pow(b,2.));
  float H=h*(4.29*lip+1.16*sin(u*3.14159));
  H+=.19*h*pow(b,2.)*sin(4.31*grain-16.*u+clockSea*3.);
  vec2 p=s.center+s.axis*(max(.21,r+width)+h*(.32*sin(u*3.)+.17*front));
  pos=vec3(p.x,H-.144,p.y);
  layer=vec4(u,age,force,front);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos+vec3(0.,upperTide,0.),1.);
}`
const waveFragment=lightSource+`
varying vec4 layer;
varying vec3 pos;
void main(){
  if(pier(pos)<204.98)discard;
  vec3 d=cameraPosition-pos-vec3(0.,upperTide,0.);
  float fade=smoothstep(.48,2.25,length(d))*smoothstep(.001,.095,layer.z);
  float u=layer.x;
  float rim=smoothstep(.20,.62,u)*(1.-smoothstep(.66,.955,u));
  vec2 p=(pos.xz+vec2(.26,.19)*pos.y)*.137;
  float flow=clockSea*.65-pos.y*.22;
  vec4 curl=texture2D(foam,p*.37+flow*.1);
  vec4 veins=texture2D(foam,p*vec2(.74,.69)+.09*curl.ga+flow*.053);
  vec4 spray=texture2D(foam,p*1.76+veins.gb*.048+flow*.28);
  float foamDensity=veins.g*.28+spray.g*.20+spray.a*.19+curl.a*.18+curl.g*.15;
  float turbulence=rim*.54+.12*layer.w+.48*smoothstep(.41,1.3,layer.y);
  float top=smoothstep(.72,1.02,foamDensity+turbulence);
  vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
  float sheen=clamp(abs(dot(N,normalize(d))),0.,1.);
  float highlights=pow(max(0.,1.-abs(veins.g+.46*spray.a+.27*spray.g-.886)*4.),6.);
  float sprayLine=pow(max(.0,1.-6.*abs(veins.a*.25+spray.g*.44+spray.b*.31-.5)),3.);
  top=max(top,sprayLine*rim);
  float glitter=smoothstep(.6,.89,foamDensity+spray.r*.11);
  float sun=pow(max(0.,dot(-normalize(d),star())),4.);
  vec3 water=mix(vec3(.002,.034,.076),vec3(.008,.4,.48),clamp(.06+rim*.52+foamDensity*.54,0.,1.));
  water*=vec3(.87,.94,1.)*(1.-eclipse*.56);
  vec3 white=vec3(.49,.8,1.12)*(1.-.72*eclipse)+(.075+.65*sun)*keyLight();
  white*=.77+.14*sheen+.61*spray.a;
  water+=keyLight()*(.18*highlights+.022*(1.-sheen));
  vec3 col=mix(water,white*(.32+1.04*foamDensity),top)+glitter*.91;
  col+=vec3(.02,.19,.2)*smoothstep(.34,.57,foamDensity)*rim;
  float crack=smoothstep(.22,.54,foamDensity+1.2*(1.-rim));
  gl_FragColor=vec4(col,(.65+.29*top)*fade*crack*smoothstep(.0,.37,pos.y+.12));
}`

// Wind-blown sheets break into ballistic spray. An elongated soft core gives
// the finest beads a short exposure streak without a separate blur pass.
const sprayVertex=trailVertex+`
attribute vec4 seed;
uniform float scalePx;
varying vec4 tint;
varying vec2 coord;
varying float fluff;
uniform float eclipse;
void main(){
  float side=seed.x<.5?-1.:1.;
  Sample s=trace(int(seed.y),side);
  float age=s.age, power=s.power,water=upperTide>0.?1.:step(205.,max(abs(s.center.x),abs(s.center.y)));
  float life=.21+seed.z*.68;
  float spraySeed=fract(seed.x*2.);
  float r=.65+age*(5.55+.126*s.speed+seed.w*5.8);
  float v=(12.+seed.z*40.)*power;
  vec2 center=s.center+s.axis*(r+.19*sin(seed.x*508.));
  center+=vec2(-s.axis.y,s.axis.x)*((spraySeed*2.-1.)*.92+age*1.45);
  float y=age*(v-47.*age)*(1.-.16*fp);
  float opacity=water*power*smoothstep(.005,.047,age)*(1.-smoothstep(.56*life,life,age))*smoothstep(.0,.33,y);
  fluff=step(.88,seed.w);
  vec4 e=viewMatrix*vec4(center.x,y+upperTide,center.y,1.);
  opacity*=smoothstep(.72,2.7,-e.z);
  float size=mix(.012+.072*spraySeed*spraySeed,.32+seed.z*.81,fluff);
  gl_Position=projectionMatrix*e;
  gl_PointSize=clamp(size*scalePx/max(1.,-e.z),1.,mix(24.,196.,fluff));
  if(opacity<.004||upperTide<1.&&max(abs(center.x),abs(center.y))<204.98)gl_Position=vec4(3.,3.,3.,1.);
  vec3 col=mix(vec3(.64,1.34,1.64),vec3(1.37,1.62,1.42),seed.x)*(1.-eclipse*.48);
  tint=vec4(col,opacity*mix(.71,.053,fluff));
  vec2 tangent=vec2(s.axis.x*viewMatrix[0].x+s.axis.y*viewMatrix[2].x, (v-62.*age)*.062);
  coord=normalize(tangent+vec2(.003,.008));
}`
const sprayFragment=`
varying vec4 tint;
varying vec2 coord;
varying float fluff;
void main(){
  vec2 p=gl_PointCoord-.5;p.y=-p.y;
  float w=dot(p,vec2(coord.y,-coord.x));
  float r2=dot(p,p)+w*w*(1.-fluff)*2.;
  float a=pow(max(0.,1.-r2*4.),1.7);
  gl_FragColor=vec4(tint.rgb,a*tint.a);
}`

const cap=(x)=>Math.max(0,Math.min(1,x))
const smooth=x=>(x=cap(x),x*x*(3-2*x))
export function makeSurf(scene,api,env){
  const low=api.mobile, mirror=env.waterMirror
  const pool=new Float32Array(128*8),historyTex=new T.DataTexture(pool,128,2,T.RGBAFormat,T.FloatType)
  historyTex.needsUpdate=true
  const U={
    ...env.fields,upperTide:{value:0},steps:{value:Array.from({length:4},()=>new T.Vector4(0,0,-10,0))},
    reflectedSea:{value:mirror?mirror.texture:env.fields.foam.value},
    refProj:{value:mirror?mirror.matrix:new T.Matrix4()},mirrorMix:mirror?mirror.level:{value:0},
    grid:{value:new T.Vector2()},blade:{value:new T.Vector4()},
    historyTex:{value:historyTex}, head:{value:0},fp:{value:0},scalePx:{value:720}
  }
  function add(obj,order){
    obj.frustumCulled=false;obj.renderOrder=order;obj.layers.set(1);scene.add(obj);return obj
  }
  const size=low?104:172
  const sea=add(new T.Mesh(new T.PlaneGeometry(2,2,size,size),new T.ShaderMaterial({uniforms:U,
    // Custom source-over stays in the opaque queue. The sea still writes
    // depth before translucent clouds, fishing nets and sword wakes.
    vertexShader:seaVertex,fragmentShader:seaFragment,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor})),0)
  sea.name='环城潮海'
  const N=low?18:28,rows=low?80:110,headRows=low?33:79,refine=low?3:5,total=rows+headRows
  const grid=new T.BufferGeometry(),coords=[],uv=[],where=[],idx=[]
  for(const side of [-1,1])for(let i=0;i<total;i++)for(let j=0;j<=N;j++){
    const k=coords.length/3
    const row=i<=headRows?i/refine:headRows/refine+(i-headRows)*((rows-1)-headRows/refine)/(rows-1)
    coords.push(0,0,0);uv.push(j/N,row/(rows-1));where.push(row,side)
    if(i<total-1&&j<N)idx.push(k,k+1,k+N+1,k+N+1,k+1,k+N+2)
  }
  grid.setIndex(idx)
  grid.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  grid.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  grid.setAttribute('row',new T.Float32BufferAttribute(where,2))
  const wall=add(new T.Mesh(grid,new T.ShaderMaterial({uniforms:U,vertexShader:waveVertex,fragmentShader:waveFragment,side:T.DoubleSide,transparent:true,depthWrite:false})),2)
  wall.material.forceSinglePass=true;wall.name='双翼卷潮'
  const dots=new T.BufferGeometry(),per=low?48:133,marks=new Float32Array(rows*per*4)
  for(let i=0;i<rows*per;i++)marks.set([api.rng(),i%rows,api.rng(),api.rng()],i*4)
  dots.setAttribute('position',new T.BufferAttribute(new Float32Array(rows*per*3),3))
  dots.setAttribute('seed',new T.BufferAttribute(marks,4))
  const mist=add(new T.Points(dots,new T.ShaderMaterial({uniforms:U,vertexShader:sprayVertex,fragmentShader:sprayFragment,depthWrite:false,transparent:true})),3)
  mist.name='溅玉生烟'
  let last=-1000,latest=-1000,sample=-1,energy=0,oldX=0,oldZ=0,dx=0,dz=-1
  const cadence=low?1/48:1/70
  function reset(){
    pool.fill(0)
    latest=last=-1000;sample=-1;energy=0;dx=0;dz=-1
    mist.visible=wall.visible=false;U.blade.value.z=0
    historyTex.needsUpdate=true
  }
  reset()
  function update(t,dt,p,velocity,fly,boost,first){
    const level=!api.trial&&api.camera.position.y>178?TOP:0
    if(level!==U.upperTide.value){reset();U.upperTide.value=level}
    const altitude=p.y-level
    U.grid.value.set(api.camera.position.x,api.camera.position.z)
    const v=Math.hypot(velocity.x,velocity.z)
    const intensity=(level?1:smooth((Math.max(Math.abs(p.x),Math.abs(p.z))-205)/1.9))*
      smooth((v-3)/11)*smooth((altitude+.2)/.27)*(1-smooth((altitude-.79)/5.45))*cap(fly)*
      (.39+.52*smooth((v-12)/39)+(boost?.09:0))
    if(last<0||t<last||t-last>.24||Math.hypot(p.x-oldX,p.z-oldZ)>Math.max(12,dt*128)){
      reset();sample=0;last=t;oldX=p.x;oldZ=p.z
    }
    energy+=(intensity-energy)*(1-Math.exp(-dt*(intensity>energy?17:9)))
    if(intensity>.016)latest=t
    U.blade.value.set(p.x,p.z,energy,0)
    if(t-latest>1.6){
      if(wall.visible)reset()
      mist.visible=wall.visible=false;last=t;sample=0;oldX=p.x;oldZ=p.z
      return
    }
    wall.visible=mist.visible=true
    if(v>1){dx=velocity.x/v;dz=velocity.z/v}
    U.fp.value=first?1:0
    U.scalePx.value=Math.min(1180,Math.max(360,(typeof innerHeight==='number'?innerHeight:720)*.93))
    const lead=Math.min(4.42,v*.085)
    while(last+cadence<=t){
      sample=(sample+1)%128;last+=cadence
      const k=sample*4,b=512+k
      pool[k]=p.x+dx*lead-(t-last)*velocity.x
      pool[k+1]=p.z+dz*lead-(t-last)*velocity.z
      pool[k+2]=dx;pool[k+3]=dz;pool[b]=last;pool[b+1]=energy;pool[b+2]=Math.min(64,v)
    }
    oldX=p.x;oldZ=p.z;U.head.value=sample
    historyTex.needsUpdate=true
  }
  let step=0
  function walk(p,time,v){
    U.steps.value[step%4].set(p.x,p.z,time,.64+.36*Math.min(1,v*.15))
    step++
  }
  return {update,reset,walk,get intensity(){return energy}}
}
