import * as T from 'three'
import {clamp} from './ocean'
export const LEVEL=164,TOP=256
export const submerged=y=>y>LEVEL&&y<TOP
export const tideHeight=(x,z,t)=>LEVEL+.49*Math.sin(x*.155+t*1.36+z*.047)+.25*Math.cos(z*.24-t*1.62-x*.09)+.12*Math.sin(x*.46+z*.41+t*2)
const ease=x=>(x=clamp(x),x*x*(3-2*x))
// Forward-project a grid through the normals of a periodic swell. Each
// refracted sample deposits its energy into four neighbouring texels. The
// folds in that distribution give the moving nets of light their sharp cusps.
function causticMap(lite){
 const n=lite?128:256,m=n*2,mask=n-1
 const flux=new Float32Array(n*n),sx=new Float32Array(m*m),sz=new Float32Array(m*m)
 const phase=new Float32Array(m)
 const waves=[[3,2,.027],[4,-3,.018],[-2,5,.017],[5,4,.012],[-5,6,.009],
   [-7,-2,.009],[5,-7,.007],[2,11,.0055],[12,4,.0038],[9,9,.0034],[-6,13,.003]]
 for(let j=0;j<waves.length;j++){
   const [x,z,w]=waves[j],r=w/Math.hypot(x,z)
   for(let i=0;i<m;i++)phase[i]=r*Math.cos(2*Math.PI*i/m+j*2.632)
   for(let y=0;y<m;y++)for(let i=0;i<m;i++){
     const f=phase[(x*i+y*z)&(m-1)],k=i+y*m
     sx[k]+=f*x;sz[k]+=f*z
   }
 }
 for(let y=0;y<m;y++)for(let x=0;x<m;x++){
   const k=x+m*y,u=x*.5+sx[k]*n+2*n,v=y*.5+sz[k]*n+2*n
   const a=u|0,b=v|0,f=u-a,g=v-b
   const lo=(b&mask)*n,hi=((b+1)&mask)*n
   flux[(a&mask)+lo]+=.25*(1-f)*(1-g)
   flux[((a+1)&mask)+lo]+=.25*f*(1-g)
   flux[(a&mask)+hi]+=.25*(1-f)*g
   flux[((a+1)&mask)+hi]+=.25*f*g
 }
 const bytes=new Uint8ClampedArray(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=y*n+x,j=2*y*m+2*x
   bytes[k*4]=(flux[k]-.54)*49
   bytes[k*4+1]=(flux[k]*2+flux[y*n+((x-2)&mask)]+flux[y*n+((x+2)&mask)]+
                 flux[x+((y-2)&mask)*n]+flux[x+((y+2)&mask)*n])*8
   bytes[k*4+2]=128+sx[j]*2020;bytes[k*4+3]=128+sz[j]*2020
 }
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n)
 map.wrapT=map.wrapS=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

export function tide(scene,api,env){
 const size=api.mobile?82:150
 api.causticMap=causticMap(api.mobile)
 const field={...env.fields,caustics:{value:api.causticMap},origin:{value:new T.Vector2()},impact:{value:new T.Vector3(0,0,-90)},eyeDepth:{value:0},pass:{value:0},screen:{value:0}}
 const plane=new T.PlaneGeometry(2,2,size,size)
 const water=new T.Mesh(plane,new T.ShaderMaterial({
 uniforms:field,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 uniform vec2 origin;uniform float clockSea;
 varying vec3 wp; varying vec3 grad;
 void main(){
   vec2 q=position.xy;vec2 xz=origin+q*(76.+min(1.,dot(q,q))*530.);
   float a=xz.x*.155+clockSea*1.36+xz.y*.047;
   float b=xz.y*.24-clockSea*1.62-xz.x*.09;
   float c=xz.x*.46+xz.y*.41+clockSea*2.;
   float h=164.+.49*sin(a)+.25*cos(b)+.12*sin(c);
   wp=vec3(xz.x,h,xz.y);
   grad=normalize(vec3(-.076*cos(a)-.0225*sin(b)-.055*cos(c),1.,-.023*cos(a)+.06*sin(b)-.049*cos(c)));
   gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,
 fragmentShader:`
 varying vec3 wp; varying vec3 grad;
 uniform vec3 impact;uniform vec3 sunDir;
 uniform float clockSea,eclipse,eyeDepth,pass,screen;
 uniform sampler2D foam,caustics;
 void main(){
  vec3 d=normalize(wp-cameraPosition);float l=length(wp-cameraPosition),t=clockSea*.014;
  vec2 p=wp.xz*.007;
  vec4 a=texture2D(foam,p*.52+vec2(t*.43,-t*.31));
  vec4 b=texture2D(foam,p*vec2(1.31,2.1)+.067*a.ga-vec2(.7*t,-.15*t));
  vec4 c=texture2D(foam,p.yx*4.13+.04*b.ab-.31*t);
  vec4 fine=texture2D(foam,p*13.4+.05*c.ag-vec2(t*.26,.2*t));
  vec4 crest=texture2D(caustics,p*4.2+.093*b.gb+vec2(t*.53,-t*.17));
  vec3 N=normalize(grad+vec3(b.a+c.g-1.,0.,a.a+b.g-1.)*.197+
    vec3(crest.b-.5,0.,crest.a-.5)*.281+vec3(fine.g-.5,0.,fine.a-.5)*.074);
  float cosine=min(1.,abs(dot(d,N)));
  float fr=pow(1.-cosine,4.);
  float through=smoothstep(-.7,.7,eyeDepth);
  float aperture=smoothstep(140.,163.,cameraPosition.y);
  float w=.55*a.g+.3*b.g+.15*c.g;
  float net=crest.r*.87+crest.g*.28;
  float rippleLight=smoothstep(.18,.93,w+.076*fine.a);
  vec3 ripple=reflect(d,N);
  float glint=clamp(dot(ripple,normalize(vec3(-.37,sign(ripple.y)*.56,-.66))),0.,1.);
  float fleck=pow(glint,174.)*1.9+pow(glint,27.)*.23;
  vec3 aqua=mix(vec3(.002,.022,.054),vec3(.011,.248,.316),rippleLight);
  aqua+=vec3(.075,.51,.516)*net*(.41+.53*w)+vec3(.062,.31,.42)*(.41*fr+.48*pow(c.a,5.));
  aqua+=vec3(1.,.81,.51)*fleck*(.22+.68*fine.g);
  aqua+=vec3(.17,.36,.39)*smoothstep(.61,.95,.76*w+.19*c.a+.14*fine.g);
  float edge=pow(clamp(dot(sunDir,d),0.,1.),39.);
  aqua+=vec3(.91,.61,.241)*edge*(.34*w+net)*(.79-.39*aperture);
  aqua=mix(aqua,aqua*vec3(.09,.23,.45)+vec3(.03,.11,.21)*net,eclipse);
  float age=clockSea-impact.z;
  float circle=length(wp.xz-impact.xy)-age*11.-(c.g-.5)*1.5;
  float surf=(1.-smoothstep(0.,2.6,age))*exp(-circle*circle*.6);
  aqua+=vec3(.61,1.51,1.9)*surf;
  // A steep view opens a window onto the world on the opposite side.
  // As the eye skims the boundary the reflection takes over again.
  float view=1.-smoothstep(.56,.835,cosine);
  float outer=mix(.975,.135+.53*fr+.14*view+.071*net,aperture);
  float opacity=mix(outer,.16+view*.84,through);
  opacity+=surf*.59;
  opacity=mix(opacity,1.,screen);
  if(eyeDepth<0.)opacity*=1.-smoothstep(320.,595.,l);else opacity*=1.-smoothstep(95.,255.,l);
  gl_FragColor=vec4(aqua,clamp(opacity*pass,0.,1.));
 }`}))
 water.frustumCulled=false;water.renderOrder=9;scene.add(water)
 // A short history of world-space emissions lets the two bubble streams
 // curl off the swimmer's shoulders and hang in the water through turns.
 const ambient=api.mobile?550:1360,limit=api.mobile?68:128
 const vs=new Float32Array((ambient+limit)*3)
 for(let i=0;i<ambient*3;i++)vs[i]=api.rng()
 const spawn=new T.BufferAttribute(new Float32Array((ambient+limit)*4),4).setUsage(T.DynamicDrawUsage)
 const spray=new T.BufferAttribute(vs,3).setUsage(T.DynamicDrawUsage)
 const bubbleGeo=new T.BufferGeometry()
 bubbleGeo.setAttribute('position',spray)
 bubbleGeo.setAttribute('emission',spawn)
 let seed=19573,head=0,carry=0,stamp=-1,nx=1,nz=0
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const prev=new T.Vector3()
 function clearTrail(){
   stamp=-1;carry=0;head=0
   for(let j=ambient;j<ambient+limit;j++){
     spray.setXYZ(j,0,2,0);spawn.setXYZW(j,0,0,0,-20)
   }
   spray.needsUpdate=spawn.needsUpdate=true
 }
 clearTrail()
 function trail(t,p){
   const swim=clamp(api.swim||0),speed=clamp(api.swimSpeed||0,0,1.6)
   let dt=t-stamp
   if(dt===0)return
   const dx=p.x-prev.x,dy=p.y-prev.y,dz=p.z-prev.z,r=Math.hypot(dx,dz)
   if(stamp<0||dt<0||dt>.25||r>6||Math.abs(dy)>6){
     clearTrail()
   }else if(swim>.05&&speed>.04&&p.y>163.3){
     if(r>.002){nx=-dz/r;nz=dx/r}
     carry+=dt*swim*(7+speed*(api.mobile?17:31))
     const pairs=carry|0
     carry-=pairs
     for(let j=0;j<pairs;j++)for(let side=-1;side<=1;side+=2){
       const i=ambient+head
       head=(head+1)%limit
       const f=(j+random())/pairs,a=.24+random()*.22,strength=.3+random()*.71
       const x=prev.x+f*dx+side*nx*a,z=prev.z+f*dz+side*nz*a
       spawn.setXYZW(i,x,prev.y+f*dy+.83+random()*.47,z,t-dt*(1-f))
       spray.setXYZ(i,nx*side*strength,2+random(),nz*side*strength)
     }
     if(pairs>0){spray.needsUpdate=true;spawn.needsUpdate=true}
   }
   stamp=t;prev.copy(p)
 }
 const mist=new T.Points(bubbleGeo,new T.ShaderMaterial({uniforms:field,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
 vertexShader:`
 uniform float clockSea;uniform vec3 impact;
 attribute vec4 emission;
 varying float fade,bubble;
 void main(){
   float t=clockSea,phase=position.z*6.283;
   if(position.y>1.5){
     float age=max(0.,t-emission.w);
     if(age>1.08){
       gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;fade=0.;bubble=0.;return;
     }
     float scale=position.y-2.;
     float turn=age*(6.+scale*3.)+12.*scale;
     vec3 wp=emission.xyz;
     wp.xz+=position.xz*age*(1.32-.41*age)+vec2(cos(turn),sin(turn))*.13*age;
     wp.y+=age*(.18+.18*sin(turn)-.89*age);
     vec4 p=viewMatrix*vec4(wp,1.);
     fade=smoothstep(0.,.072,age)*(1.-smoothstep(.22,.83+scale*.22,age))*
        smoothstep(.6,1.62,-p.z)*smoothstep(163.9,164.7,wp.y);
     bubble=1.;
     gl_PointSize=clamp((8.+32.*scale*scale)/max(.1,-p.z),1.,15.);
     gl_Position=projectionMatrix*p;
     return;
   }
   vec3 anchor=cameraPosition;
   vec3 d=position*50.;
   d.y-=t*(.29+position.x*position.x*1.57);
   d.x+=.3*sin(phase+t*1.7);d.z+=.38*cos(phase+t*.75);
   vec3 wp=mod(d-anchor+25.,50.)-25.+anchor;
   float age=t-impact.z;
   bubble=step(.78,position.x);
   float burst=step(age,1.65)*step(.51,position.y);
   if(burst>.0){
     float radius=(1.+age*9.)*(.35+position.x);
     wp=vec3(impact.x+radius*cos(phase),164.+(position.y-.67)*age*32.-age*age*4.,impact.y+radius*sin(phase));
     bubble=1.;
   }
   vec4 e=viewMatrix*vec4(wp,1.);
   fade=mix((1.-smoothstep(12.,24.,distance(wp,anchor)))*smoothstep(163.9,171.,wp.y),1.-smoothstep(.3,1.65,age),burst)*smoothstep(.7,2.7,-e.z);
   gl_PointSize=clamp((1.+position.y)*mix(22.,89.,bubble)/max(.01,-e.z),1.,36.);
   gl_Position=projectionMatrix*e;
 }`,
 fragmentShader:`
 varying float fade,bubble;
 void main(){
  vec2 q=gl_PointCoord-.5;float r=length(q);
  float edge=(1.-smoothstep(.404,.5,r))*smoothstep(.32,.433,r);
  float sheen=.44+.56*max(0.,-.83*q.x-1.28*q.y);
  float spec=1.-smoothstep(.01,.123,length(q+vec2(.18,.23)));
  float a=mix(1.-smoothstep(.0,.5,r),edge*.76*sheen+spec*1.46+.021*(1.-smoothstep(.2,.5,r)),bubble);
  gl_FragColor=vec4(.47,1.27,1.45,a*fade*.77);
 }`}))
 mist.frustumCulled=false;mist.renderOrder=10;scene.add(mist)
 let lastSide=0,lastTime=-24,lastTop=0,aboveTime=-24
 function reset(){clearTrail();lastSide=lastTop=0;aboveTime=lastTime=field.impact.value.z=-24;api.splash=0}
 return {reset,update(t,p,camera,say,play){
  if(api.trial){water.visible=mist.visible=false;api.soak=api.splash=0;return}
  const m=camera.position,h=m.y-tideHeight(m.x,m.z,t),e=p.y+.65-tideHeight(p.x,p.z,t)
  const side=e>.65?1:e<-.65?-1:lastSide
  if(side&&side!==lastSide&&lastSide!==0&&t-lastTime>.8){
   field.impact.value.set(p.x,p.z,t);lastTime=t;play('breach')
   say(side>0?(api.mobile?'御剑入海　点游泳可收剑':'御剑入海　按 F 切换游泳'):'冲出海面',2.45)
  }
  const crown=p.y>TOP+.08?1:p.y<TOP-.65?-1:lastTop
  if(crown&&lastTop&&crown!==lastTop&&t-aboveTime>.66){
    aboveTime=t;play('breach')
    say(crown>0?(api.mobile?'踏浪天镜　升高可抵天外星阙':'F 收剑踏浪　继续上升可抵天外星阙'):(api.mobile?'御剑入海　点游泳可收剑':'御剑入海　F 切换游泳'),2.8)
  }
  lastTop=crown;lastSide=side
  trail(t,p)
  field.origin.value.set(Math.floor(m.x),Math.floor(m.z))
  field.pass.value=ease((m.y-62)/64)
  field.eyeDepth.value=h
  field.screen.value=ease((m.y-165)/5)*ease((camera.rotation.x+.24)/.27)
  water.renderOrder=h>0?9:9.6
  water.visible=m.y>62&&m.y<259;mist.visible=m.y>148&&m.y<256||t-lastTime<2
  api.soak=ease((h+1.65)/4.3)*ease((TOP+.82-m.y)/2.34)
  api.splash=.76*(1-ease((t-Math.max(lastTime,aboveTime))/1.22))+.29*(1-ease(Math.min(Math.abs(h),Math.abs(m.y-TOP))/3))
 }}
}
