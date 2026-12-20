import * as T from 'three'
import {scans} from './scans'

// Spectral eclipse and the seven swords share one world frame at the place
// and heading of the cast. The player can turn away or fly right through it.
const {sin,cos,min,max,PI}=Math
const sat=x=>min(1,max(0,x)),sm=x=>(x=sat(x),x*x*(3-2*x))
const translucent={transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide}
const add={...translucent,blending:T.AdditiveBlending}

function corona(root,env){
 const intensity={value:0},body=new T.Vector4()
 const g=new T.SphereGeometry(1.79,44,30)
 const material=new T.ShaderMaterial({
   ...translucent,side:T.BackSide,uniforms:{body:{value:body},intensity,noiseMap:env.fields.foam,rock:{value:scans.basalt.map}},
   vertexShader:`
   varying vec3 ray,origin;
   void main(){
     vec4 w=modelMatrix*vec4(position,1.);
     origin=modelMatrix[3].xyz;
     ray=w.xyz-cameraPosition;
     gl_Position=projectionMatrix*viewMatrix*w;
   }`,
   fragmentShader:`
   uniform float intensity;
   uniform vec4 body;
   uniform sampler2D rock,noiseMap;
   varying vec3 ray,origin;
   float line(float f,float sharp){return 1./(1.+f*f*sharp*sharp);}
   void main(){
     vec3 centre=origin-cameraPosition;
     float distanceToSun=length(centre),R=length(ray-centre)/1.79;
     vec3 normal=centre/max(.0001,distanceToSun);
     vec3 right=normalize(cross(normal,vec3(.0001,1.,0.))+.00001);
     vec3 up=cross(right,normal);
     vec3 delta=cross(normal,cross(normal,normalize(ray)));
     vec2 xy=-vec2(dot(delta,right),dot(delta,up))*distanceToSun/max(.001,R);
     float r=length(xy),t=body.w;
     float a=atan(xy.y,xy.x+.00001);
     vec2 n=xy/max(r,.0001);
     float v=texture2D(noiseMap,n*.72+vec2(-t*.12,r*.11)).g;
     float strands=texture2D(noiseMap,n*2.7+v*.42+vec2(r*.37,-t*.27)).b;
     float granules=texture2D(noiseMap,xy*4.4+n*.32+t*.038).r;
     float d=r-1.+.013*(granules-.5)+.021*(strands-.5);
     float rim=line(d,96.);
     float corona=line(d,11.)*(.33+1.18*strands);
     float arch=pow(max(0.,1.-abs(d)*1.56),3.)*smoothstep(.38,.79,v+.4*(strands-.5));
     float beads=pow(max(0.,cos(a*33.+v*7.)),5.)*line(d,32.);
     float m=2.37-t*.98;
     vec2 b=xy-vec2(cos(m),sin(m));
     float diamond=line(length(b),11.)+line(b.y,150.)*line(b.x,1.8)+line(b.x,256.)*line(b.y,5.);
     float face=sqrt(max(0.,1.-r*r));
     vec2 ground=xy*(.367+.16*(1.-face))+.03*t;
     vec3 stone=texture2D(rock,ground).rgb;
     vec3 base=vec3(.005,.015,.033)+stone*vec3(.058,.24,.29)+vec3(.017,.068,.094)*r*r;
     float dawn=smoothstep(.24,1.,-n.y*.48+n.x*.83+t*.111);
     vec3 warm=mix(vec3(.1,1.24,1.37),vec3(2.4,.77,.11),.23+.77*dawn);
     vec3 veil=warm*(corona*.49+arch*(.31+1.9*strands)+beads*.97);
     float crescent=line(r-.92-.045*dawn,27.)*dawn;
     vec3 light=veil+warm*(crescent*.74+rim*2.3)+vec3(2.6,1.75,.73)*(diamond+rim);
     float alpha=mix(.946,min(1.,.042+corona+arch+diamond+rim),smoothstep(1.,1.029,r));
     alpha*=intensity*(1.-smoothstep(1.36,1.73,r))*smoothstep(1.79,3.1,distanceToSun/max(.001,R));
     gl_FragColor=vec4(base+light,alpha);
   }`
 })
 const globe=new T.Mesh(g,material)
 globe.name='天倾 · 日冕';globe.renderOrder=6;globe.frustumCulled=false;root.add(globe)
 return (at,t,r,lit)=>{
   globe.visible=lit>.005
   if(!globe.visible)return
   globe.position.copy(at);globe.scale.setScalar(r)
   body.set(at.x,at.y,at.z,t);intensity.value=lit
 }
}

// One shared ridged jian with a diamond section, gilt cutting edges,
// pierced pommel, swept quillons and raised turquoise setting.
function bladeForm(){
 const xyz=[],kind=[]
 function wall(a,b,c,d,k){
   for(const pt of [a,b,c,a,c,d]){xyz.push(...pt);kind.push(k)}
 }
 function sides(a,b,k){
   for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length
     wall(a[i],a[j],b[j],b[i],typeof k==='function'?k(i):k)
   }
 }
 function profile(points,loop,k){
   let from
   for(const p of points){
     const to=loop(...p)
     if(from)sides(from,to,k)
     from=to
   }
 }
 const blade=(y,r)=>[[0,y,.018*r],[.012*r,y,.016*r],[.043*r,y,.006*r],[.054*r,y,0],
                      [.043*r,y,-.006*r],[.012*r,y,-.016*r],[0,y,-.018*r],[-.012*r,y,-.016*r],
                      [-.043*r,y,-.006*r],[-.054*r,y,0],[-.043*r,y,.006*r],[-.012*r,y,.016*r]]
 profile([[0,.001],[.098,.76],[.54,.92],[.612,1.13],[.681,.82],[.727,.76]],blade,i=>[1,0,3,3,0,1][i%6])
 const disc=(y,r,offset=0)=>Array.from({length:10},(_,i)=>[r*cos(i*.2*PI),y,r*sin(i*.2*PI)+offset])
 profile([[.678,.051],[.708,.057],[.743,.031],[.759,.039],[.774,.021],[.912,.021],[.924,.035],[.934,.022],[.952,.005]],disc,2)
 for(let i=0;i<5;i++)profile([[.785+i*.024,.021],[.788+i*.024,.024],[.791+i*.024,.021]],disc,3)
 for(const side of [-1,1]){
   const guard=(x,y,h,d)=>[[x*side,y+h,0],[x*side,y,d],[x*side,y-h,0],[x*side,y,-d]]
   profile([[0,.7,.061,.043],[.065,.729,.041,.029],[.118,.722,.021,.018],[.156,.748,.012,.009],[.194,.81,0,0]],guard,2)
   profile([[.018,.693,.034,.023],[.079,.692,.022,.017],[.113,.654,.011,.007],[.143,.645,0,0]],guard,3)
   const setting=(y,w,d)=>[[0,y,.044*side+d*side],[w,y,.041*side],[0,y,0],[-w,y,.041*side]]
   profile([[.635,0,.003],[.705,.029,.031],[.771,0,.003]],setting,1)
 }
 const pommel=a=>Array.from({length:6},(_,j)=>{
   const radius=.045+.009*cos(j*PI/3)
   return [cos(a)*radius,.98+sin(a)*radius,.009*sin(j*PI/3)]
 })
 profile(Array.from({length:25},(_,i)=>[i*PI/12]),pommel,2)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('metal',new T.Float32BufferAttribute(kind,1))
 return g
}

function seven(root,env){
 const g=bladeForm()
 const states=new T.InstancedBufferAttribute(new Float32Array(7*2),2).setUsage(T.DynamicDrawUsage)
 g.setAttribute('solarState',states)
 const m=new T.ShaderMaterial({side:T.DoubleSide,
   uniforms:{copper:{value:scans.bronze.map},noiseMap:env.fields.foam},
   vertexShader:`
     attribute vec2 solarState;
     attribute float metal;
     varying vec3 w,v,ink;
     void main(){
       v=position;ink=vec3(metal,solarState);
       vec4 a=modelMatrix*instanceMatrix*vec4(position,1.);
       w=a.xyz;
       gl_Position=projectionMatrix*viewMatrix*a;
     }`,
   fragmentShader:`
     varying vec3 w,v,ink;
     uniform sampler2D copper,noiseMap;
     void main(){
       vec2 uv=v.xy*vec2(4.,2.1)+v.z*.7;
       vec3 metal=texture2D(copper,uv).rgb;
       float age=ink.y,power=ink.z;
       vec3 n=normalize(cross(dFdx(w),dFdy(w)));
       float fresnel=pow(1.-min(1.,abs(dot(n,normalize(w-cameraPosition)))),3.);
       float light=.34+.66*abs(dot(n,vec3(.57,.58,-.58)));
       float reflection=pow(max(0.,dot(reflect(normalize(w-cameraPosition),n),vec3(-.44,.76,.47))),8.);
       float grain=texture2D(noiseMap,uv*1.6+age*.033).g;
       float breath=sin(v.y*18.-age*9.)*.33+.66;
       float lattice=abs(fract(v.y*24.+v.x*32.)-.5);
       lattice=min(lattice,abs(fract(v.y*24.-v.x*32.)-.5));
       float detail=(1.-smoothstep(.02,.07,lattice))*smoothstep(.01,.022,abs(v.x));
       vec3 gold=vec3(1.34,.624,.135),ice=vec3(.075,1.25,1.65);
       vec3 c=(vec3(.007,.027,.047)+metal*vec3(.11,.32,.37))*light+gold*detail*(.13+grain*.29);
       if(ink.x>.5)c=ice*(.29+.66*breath+grain*.45);
       if(ink.x>1.5)c=gold*(.18+metal*.79+grain*.18)*(.22+light*.81);
       if(ink.x>2.5)c=gold*(.8+.77*breath)+vec3(.41,.26,.096);
       c+=gold*(.49*fresnel+.52*reflection);
       float cut=power+grain*.23-.24;
       if(cut<0.||distance(w,cameraPosition)<1.)discard;
       c+=gold*(1.-smoothstep(0.,.135,cut))*1.66;
       gl_FragColor=vec4(c,1.);
     }`
 })
 const blades=new T.InstancedMesh(g,m,7),o=new T.Object3D()
 blades.name='天倾 · 七曜剑';blades.frustumCulled=false;blades.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(blades)
 // Local landing lanes, measured in the cast frame. Keep the middle of
 // the view open and alternate shallow and deep pairs across the front.
 const spread=[0,8.9,13.5,22.6],depth=[20.7,25.1,21.6,28.2]
 return (t,scale,h)=>{
   blades.visible=t>.1&&t<2.08
   if(!blades.visible)return
   for(let i=0;i<7;i++){
     const j=i-3,k=Math.abs(j)
     const s=sm((t-.14-k*.03)/.41)
     // Preserve the original gathering fan for the first 0.70 s. The
     // leading point breaks the casting plane on the 1.05 s impact cue.
     // Each successive pair follows 90 ms later, independent of frame rate.
     const held=sat((min(t,.7)-.52-k*.045)/.53)**3
     const hit=1.05+k*.09,flight=sat(1+(t-hit)/.35),sweep=sm(flight)
     const arc=flight*flight,fall=held+(1-held)*arc
     const fade=1-sm((t-1.11-k*.063)/.66)
     const rise=s*fade
     const length=(j===0?16.6:14.3-k*1.12)*scale*(.22+.78*s)*(1+.13*fall)
     o.scale.set(length*1.08,length,length)
     const x=j*(3.7+2.6*held)*s,z=-30.3+1.27*k+held*7.9
     const high=(.43*h+.61*k)*(.72+.28*s)*(1-held)-scale*held*(j===0?2.43:1.12)
     const aim=j?Math.sign(j)*spread[k]+.33:3.06
     const release=j?sweep:sm(flight*1.37)
     // Ease sideways before accelerating down. Carry the point through
     // the plane rather than halting the entire rank at identical heights.
     const follow=max(0,t-hit)
     const plunge=j?.86*length*(1-Math.exp(-follow*4.1)):scale*follow*(36+13*follow)
     o.position.set((x+(aim-x)*release)*scale,high*(1-arc)-plunge,
       (z+(-depth[k]+.46*j-z)*sweep)*scale)
     const bank=j?-j*(.197-.09*held-.216*sweep):.163*release-.223*sweep
     o.rotation.set(.06-.22*fall+.037*j*sweep,.19*sin(i)+.17*sin(t*3.7)+.21*j,.027+bank,'YXZ')
     // Turn the leading quillons edgeward as the next pair crosses behind.
     if(!j)o.rotateY(-1.012*sm((t-.981)/.276))
     o.updateMatrix();blades.setMatrixAt(i,o.matrix)
     states.setXY(i,t,rise)
   }
   blades.instanceMatrix.needsUpdate=states.needsUpdate=true
 }
}

// Charged filaments branch from the disc. A ribbon is evaluated in world
// space, widened only across the sight line. Independent of screen edges.
function forks(root,api){
 const seg=api.mobile?24:42,n=api.mobile?13:23
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,1,1,seg))
 const ids=new Float32Array(n*3)
 for(let i=0;i<n;i++)ids.set([Math.PI*2*i/n,i*.6272%1,i*.3961%1],3*i)
 g.setAttribute('seed',new T.InstancedBufferAttribute(ids,3));g.instanceCount=n
 const life=new T.Vector4()
 const m=new T.ShaderMaterial({...add,uniforms:{life:{value:life}},
   vertexShader:`
    attribute vec3 seed;uniform vec4 life;
    varying vec3 band;
    float rand(float v){return fract(sin(v)*8383.43)-.5;}
    void main(){
      float t=life.x,unit=life.y,h=life.z,a=seed.x,k=seed.y,j=seed.z,f=uv.y;
      float period=t-.36-.35*k;
      float q=clamp(period*2.31,0.,1.);
      float alpha=smoothstep(0.,.22,q)*(1.-smoothstep(.55,1.21,period));
      float progress=min(1.,q*1.32)*f;
      vec3 v=vec3(cos(a),0.,sin(a));
      vec3 start=vec3(0.,h,-36.*unit);
      vec3 end=vec3(v.x*(31.+k*58.),1.,v.z*(26.+k*42.)-16.)*unit;
      vec3 p=mix(start,end,progress);
      float sharp=0.82+.26*rand(floor(t*7.)+seed.x);
      float curl=sin(3.141592*progress);
      float seed0=a+f*91.+floor(t*5.3)*.7;
      vec3 arc=vec3(rand(seed0),rand(seed0+16.1),rand(seed0-7.7));
      p+=unit*curl*(vec3(v.z*4.,7.+23.*j,-v.x*13.)+arc*2.52+1.81*sin(f*12.+a));
      vec3 w=(modelMatrix*vec4(p,1.)).xyz;
      vec3 tangent=mat3(modelMatrix)*(end-start);
      vec3 side=normalize(cross(tangent,cameraPosition-w)+.00001);
      w+=side*position.x*.73*unit*(1.3-.74*f);
      band=vec3(position.x,j,alpha*sharp*(.94-.65*f)*smoothstep(3.,11.,distance(cameraPosition,w)));
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
   fragmentShader:`
     varying vec3 band;
     void main(){
       float s=abs(band.x);
       float hi=1.-smoothstep(.02,.15,s);
       float glow=max(0.,1.-s);
       vec3 c=mix(vec3(.089,1.11,1.65),vec3(2.7,1.01,.136),step(.49,band.y));
       gl_FragColor=vec4(c*(.17*glow*glow+hi)+vec3(.95,.82,.59)*hi,band.z);
     }`
 })
 const m0=new T.Mesh(g,m);m0.renderOrder=9;m0.frustumCulled=false;m0.name='天倾 · 游雷';root.add(m0)
 return (t,unit,h)=>{m0.visible=t>.36&&t<1.95;life.set(t,unit,h,0)}
}

function waveFront(root,api,env){
 const data=new T.Vector4()
 const g=new T.RingGeometry(.82,1.04,api.mobile?112:218,6)
 // Hue and opacity are generated by the scan's green/blue channels.
 const m=new T.ShaderMaterial({...add,uniforms:{data:{value:data},foam:env.fields.foam},
   vertexShader:`
    uniform vec4 data;
    varying vec4 hit;
    void main(){
      float r=length(position.xy);
      float a=atan(position.y,position.x);
      float x=cos(23.*a+1.33*data.x)*.36+.41*cos(53.*a)+.22*sin(a*79.+data.x*3.);
      float b=(r-.82)/.22;
      float wave=sin(b*3.14159);
      vec3 p=vec3(position.x*data.y,wave*data.z*(1.+x*.59)*b,position.y*data.y);
      vec4 w=modelMatrix*vec4(p,1.);
      hit=vec4(a,b,x,smoothstep(1.,11.,length(w.xyz-cameraPosition)));
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
   fragmentShader:`
    varying vec4 hit;
    uniform vec4 data;uniform sampler2D foam;
    void main(){
      float f=hit.y,a=hit.x;
      vec2 p=vec2(cos(a),sin(a));
      float n=texture2D(foam,p*4.+p*f*.64-data.x*.29).g;
      float rail=f-.72-.146*(n-.5);
      float front=1./(1.+1250.*rail*rail);
      float mist=sin(3.14159*f)*n*n*(.7+.23*hit.z);
      vec3 c=mix(vec3(.061,1.1,1.5),vec3(2.27,.96,.18),smoothstep(.31,.81,f));
      gl_FragColor=vec4(c*(front+.73*mist),data.w*hit.w*smoothstep(.0,.23,f)*(1.-smoothstep(.9,1.,f)));
    }`
 })
 const mesh=new T.Mesh(g,m);mesh.renderOrder=11;mesh.frustumCulled=false;mesh.name='天倾 · 潮锋';root.add(mesh)
 return (t,y)=>{
   mesh.visible=t>.96&&t<4.33
   if(!mesh.visible)return
   const r=6+max(0,t-1.03)*149
   data.set(t,r,min(21,2.8+r*.143),sm((t-.96)/.21)*(1-sm((t-2.76)/1.57)))
   mesh.position.y=y+.31
 }
}

function embers(root,env,api){
 const v=new T.Vector3()
 const n=api.mobile?416:1196,g=new T.BufferGeometry(),p=new Float32Array(n*3)
 for(let i=0;i<n;i++)p.set([i*2.399963,(i*.792277)%1,(i*.572013)%1],3*i)
 g.setAttribute('position',new T.BufferAttribute(p,3))
 const m=new T.ShaderMaterial({...add,uniforms:{time:{value:v}},
  vertexShader:`
    uniform vec3 time;
    varying vec3 shade;
    void main(){
      float t=time.x,k=position.y,h=position.z;
      float age=t-h*.37;
      float blast=clamp(age-1.05,0.,3.);
      float a=position.x+1.6*min(age,1.1)+.12*blast;
      float u=clamp(age,0.,1.);
      float r=(6.+k*11.)*(1.-u*.36)+blast*(9.+h*h*33.);
      float y=sin(3.14159*u)*(k*8.+1.)+blast*(12.+k*16.-13.*blast);
      vec3 v=vec3(r*cos(a),max(-1.,y),r*sin(a));
      vec4 q=modelViewMatrix*vec4(v,1.);
      float strong=(.48+.48*sin(h*13.+t*11.));
      shade=mix(vec3(1.8,.49,.083),vec3(.25,1.58,1.7),step(.672,k));
      shade*=strong*smoothstep(.0,.27,age)*(1.-smoothstep(1.5,2.88,age))*smoothstep(.06,2.,v.y);
      gl_PointSize=clamp((36.+116.*k*k)/max(1.,-q.z),1.,10.);
      gl_Position=projectionMatrix*q;
    }`,
  fragmentShader:`
    varying vec3 shade;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float r=length(p),s=max(0.,1.-2.*r);
      float f=max(0.,1.-abs(p.x)*9.)*s+.53*max(0.,1.-abs(p.y)*12.)*s;
      gl_FragColor=vec4(shade,s*s+.64*f);
    }`
 })
 const fragments=new T.Points(g,m)
 fragments.frustumCulled=false;fragments.renderOrder=12;fragments.name='天倾 · 飞金';root.add(fragments)
 return t=>{fragments.visible=t<3.26;v.x=t}
}

export function solarJudgement(parent,api,env,sigils){
 const root=new T.Group()
 root.name='天倾 · 七曜垂天';root.visible=false;parent.add(root)
 const eclipse=corona(root,env),swords=seven(root,env),storm=forks(root,api)
 const ring=waveFront(root,api,env),sparks=embers(root,env,api),point=new T.Vector3()
 return w=>{
   root.visible=!!w&&w.age<4.33
   if(!root.visible)return
   const t=w.age,{x,y,z}=w.from,yaw=w.yaw,scale=y<15?.77:1
   root.position.copy(w.from);root.rotation.y=yaw
   const h=scale*(14.15+min(.44,max(-.33,w.pitch||0))*23.2)
   const onset=sm(t/.43),glint=sm(t/.68)*(1-sm((t-.93)/.63))
   const glow=onset*(1-sm((t-.89)/.97))
   const r=scale*(3.2+onset*5.33+glint*1.38)
   const offset=36*scale
   point.set(0,h,-offset)
   eclipse(point,t,r,glow)
   const sx=x-sin(yaw)*offset,sz=z-cos(yaw)*offset
   // The calendar and outward spinning gold nave travel with the sun.
   sigils.dial(sx,y+h,sz,r*1.68,t*1.2,.56*glow,3,1,-.35,yaw)
   sigils.dial(sx,y+h,sz,r*1.98,-t*.84,.31*glow,0,1,.73,yaw+.55)
   swords(t,scale,h);storm(t,scale,h);sparks(t)
   const level=y>301?370:y>=255?256:y>=164?188:y<=-2?y:0
   ring(t,level-y)
   const rush=sm(t/.43)*(1-sm((t-1.16)/1.27))
   api.darkGate=max(api.darkGate||0,rush*(.69-.24*sm((t-.88)/.17)))
 }
}
