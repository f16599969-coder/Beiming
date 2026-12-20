import * as T from 'three'

const {PI,sin,cos,sqrt,abs,pow,min,max}=Math, TAU=2*PI
const vec=(...p)=>new T.Vector3(...p)
const point=p=>p.isVector3?p.clone():vec(...p)
const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1)
const ring=(r,y,a)=>[r*sin(a),y,r*cos(a)]
const gold=[.53,.216,.038,0],antique=[.193,.074,.018,0],edge=[.85,.49,.15,0]
const ink=[.008,.029,.038,0],lapis=[.011,.06,.116,0],jade=[.012,.197,.164,0]
const cinnabar=[.327,.027,.012,0],lacquer=[.135,.012,.006,0],turquoise=[.038,.50,.402,0]
const pearl=[.045,.484,.409,1],fire=[.79,.198,.024,1],sun=[.91,.451,.087,1]
const enamel=[.012,.067,.119,2],bronze=[.18,.131,.058,3],scales=[.028,.203,.163,4]

// A material atlas in object coordinates. Specular strips represent the
// overhead skylight and the two warm lanterns on either side of the room.
const vertex=`
attribute vec4 alloy;
attribute float joint;
uniform mat4 poses[16];
varying vec3 N,P,Q;
varying vec2 st;
varying vec4 metal;
void main(){
  mat4 frame=poses[int(joint+.5)];
  vec4 place=frame*vec4(position,1.);
  Q=position;
  N=normalize(mat3(frame)*normal);
  P=place.xyz;
  metal=alloy;
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*place;
}`
const fragment=`
uniform vec3 eye;
uniform float tick,power;
uniform sampler2D age;
varying vec3 N,P,Q;
varying vec2 st;
varying vec4 metal;
float stroke(float x,float w){
  float d=max(.0001,fwidth(x));
  return 1.-smoothstep(w-d*.5,w+d*.5,abs(x));
}
float seam(float x,float w){
  return stroke(fract(x+.5)-.5,w);
}
void main(){
  vec3 view=normalize(eye-P);
  vec3 n=normalize(N);
  if(dot(view,n)<0.)n=-n;
  vec3 color=metal.rgb;
  vec2 q=vec2(Q.x+.63*Q.z,Q.y-.27*Q.x+.19*Q.z);
  vec3 patina=texture2D(age,q*.37).rgb;
  vec3 etch=texture2D(age,vec2(q.y,-q.x)*2.8+.03*patina.g).rgb;
  float grain=.43+.41*patina.r+.27*etch.g+.16*etch.b;
  float glow=0.;
  if(metal.w<.5){
    float oxidized=smoothstep(.618,.98,patina.r+.19*etch.g-.06*etch.b);
    color=mix(color,color.g>.078&&color.r>.2?vec3(.016,.072,.061):.58*color,oxidized*.56);
  }
  if(metal.w>.5&&metal.w<1.5){
    // Polished jade and amber with internal marbling.
    glow=.58+power*.82+.14*sin(2.3*tick+Q.y*4.+Q.x*3.);
    color*=.58+.58*patina.r+.26*etch.r;
  }else if(metal.w>1.5&&metal.w<2.5){
    vec2 a=st*vec2(24.,12.);
    float lattice=max(seam(a.x,.019),seam(a.y,.033));
    color=mix(color,vec3(.81,.38,.12),lattice*.87);
    float cloud=pow(smoothstep(.34,.87,patina.r+.25*etch.r),3.);
    color+=vec3(.008,.117,.15)*cloud;
    glow=.2+.31*power;
  }else if(metal.w>2.5&&metal.w<3.5){
    float v=st.y,u=st.x*18.;
    vec3 alloy=mix(vec3(.179,.091,.021),vec3(.009,.089,.081),smoothstep(.27,.64,patina.r+.23*(etch.g-.5)));
    float fret=stroke(v-.185-.046*sin(u*6.283),.012)+stroke(v-.81-.029*cos(u*6.283),.009);
    float bands=max(stroke(v-.08,.021),max(stroke(v-.265,.02),stroke(v-.738,.022)));
    float motif=stroke(abs(v-.48)-.15*abs(sin(u*1.57)),.009);
    color=mix(alloy,vec3(.52,.255,.052),clamp(bands+fret+motif,0.,1.));
    glow=power*(.2*bands+.16*fret);
  }else if(metal.w>3.5){
    // Staggered crescent scales follow the actual arc length of the spine.
    vec2 r=st*vec2(12.,31.);
    vec2 x=2.*fract(r.xx+vec2(0.,.5))-1.;
    vec2 shell=fract(r.yy+vec2(.0,.5)+.39*sqrt(1.-x*x));
    float arc=2.*min(shell.x,shell.y);
    float edge=stroke(arc-.127,.054);
    float tip=stroke(arc-.231,.032);
    float belly=smoothstep(.391,.424,abs(st.x-.5));
    vec3 lacquer=mix(vec3(.004,.057,.052),vec3(.023,.234,.162),.48*patina.g+.38*arc);
    color=mix(lacquer,vec3(.28,.11,.027),belly);
    color*=.47+.86*arc;
    color=mix(color,vec3(.003,.019,.014),edge);
    color+=vec3(.25,.116,.024)*tip;
    color+=vec3(.38,.203,.048)*stroke(abs(st.x-.5)-.403,.009);
    glow=.48*power*max(0.,cos(st.y*21.-tick*2.))*tip;
  }
  n=normalize(n+(etch.bgr-.5)*.059);
  float facing=clamp(dot(n,view),0.,1.);
  float fresnel=pow(1.-facing,3.);
  vec3 refl=reflect(-view,n);
  float key=max(0.,dot(n,normalize(vec3(-.45,.76,.47))));
  float back=max(0.,dot(n,normalize(vec3(.26,.74,-.68))));
  float window=pow(max(0.,dot(refl,normalize(vec3(-.34,.7,.57)))),23.);
  float side=pow(max(0.,dot(refl,normalize(vec3(.89,.39,.21)))),14.);
  float strip=pow(max(0.,1.-abs(refl.y-.43)),33.);
  float a=clamp(.54*color.r+.33*color.g,0.,1.);
  vec3 gloss=mix(vec3(.064,.089,.104),sqrt(max(color,vec3(.0))),.29+.71*a);
  vec3 lit=color*grain*(vec3(.154,.229,.341)+key*vec3(1.27,.94,.55)+back*vec3(.31,.66,.76));
  lit+=gloss*(window*1.39+vec3(.93,.46,.18)*side+.44*strip+.27*fresnel);
  lit+=color*glow+vec3(.034,.119,.125)*fresnel*(.36+.69*power);
  lit*=.71+.29*smoothstep(0.,.57,P.y);
  gl_FragColor=vec4(lit,1.);
}`

function hammered(){
  const n=128,pixels=new Uint8Array(n*n*4)
  let seed=882104
  const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  for(let c=0;c<3;c++){
    const k=[7,29,128][c],a=Float32Array.from({length:k*k},rnd)
    for(let i=0;i<n*n;i++){
      const x=i%n*k/n,y=(i/n|0)*k/n,j=x|0,l=y|0,s=x-j,t=y-l
      const f=(u,v)=>a[(u%k)+k*(v%k)]
      pixels[4*i+c]=255*((1-t)*((1-s)*f(j,l)+s*f(j+1,l))+t*((1-s)*f(j,l+1)+s*f(j+1,l+1)))
      pixels[4*i+3]=255
    }
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

// All opaque pieces of a relic share one indexed mesh. Each moving part
// names a local transform, so no draw calls are added for moving bells.
function artisan(root,pos,rotation,lite,age){
  const mount=new T.Group()
  mount.position.set(...pos);mount.rotation.y=rotation;root.add(mount)
  const verts=[],st=[],alloy=[],joint=[],tri=[]
  const poses=Array.from({length:16},()=>new T.Matrix4())
  const uniforms={poses:{value:poses},eye:{value:vec()},tick:{value:0},power:{value:0},age:{value:age}}
  const high=lite?32:56,low=lite?6:8
  let part=0
  function patch(rows,cols,color,sample){
    const start=verts.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,p=sample(u,v,i,j)
      verts.push(p.x??p[0],p.y??p[1],p.z??p[2])
      st.push(u,v);alloy.push(...color);joint.push(part)
      if(j===rows||i===cols)continue
      const a=start+j*(cols+1)+i
      tri.push(a,a+1,a+1+cols,a+1,a+2+cols,a+1+cols)
    }
  }
  function orb(p,s,color,m=low){
    const o=point(p),[x,y,z]=Array.isArray(s)?s:[s,s,s]
    patch(max(4,m>>1),m,color,(u,v)=>{
      const a=u*TAU,b=PI*v
      return [o.x+x*cos(a)*sin(b),o.y-y*cos(b),o.z+z*sin(a)*sin(b)]
    })
  }
  function lathe(p,profile,color,m=high){
    const o=point(p)
    patch(profile.length-1,m,color,(u,v,i,j)=>{
      const [h,r]=profile[j]
      return [o.x+r*sin(TAU*u),o.y+h,o.z+r*cos(TAU*u)]
    })
  }
  function band(y,r,h,color,m=high){
    lathe([0,y,0],[[0,0],[0,r],[h,r],[h,0]],color,m)
  }
  function tube(path,r,color,m=low,segments=0){
    const curve=path.map(point)
    const spine=segments?new T.CatmullRomCurve3(curve).getPoints(segments):curve
    const last=spine.length-1
    let axis
    const bases=spine.map((p,i)=>{
      const d=spine[min(i+1,last)].clone().sub(spine[max(0,i-1)]).normalize()
      if(!axis)axis=abs(d.y)>.92?Z:Y
      const b=d.clone().cross(axis).normalize()
      axis=b.clone().cross(d).normalize()
      return [axis,b,typeof r==='function'?r(i/last):r]
    })
    patch(last,m,color,(u,v,i,j)=>{
      const [a,b,radius]=bases[j]
      return spine[j].clone().addScaledVector(a,cos(TAU*u)*radius).addScaledVector(b,sin(TAU*u)*radius)
    })
    return spine
  }
  const rod=(a,b,r,c,m)=>tube([a,b],r,c,m)
  function hoop(origin,r,s,c,x=X,y=Y,f=TAU,m=high){
    const o=point(origin)
    patch(m,low,c,(u,v)=>{
      const a=v*f,d=r+s*cos(u*TAU)
      return o.clone().addScaledVector(x,d*cos(a)).addScaledVector(y,d*sin(a)).addScaledVector(vec().crossVectors(x,y),s*sin(TAU*u))
    })
  }
  function pivot(j,o,rx,ry,rz){
    const p=point(o)
    poses[j].makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    poses[j].setPosition(p.clone().sub(p.applyMatrix4(poses[j])))
  }
  function finish(name,focus,color,animate){
    const geo=new T.BufferGeometry()
    geo.setIndex(tri)
    for(const [key,data,n] of [['position',verts,3],['uv',st,2],['alloy',alloy,4],['joint',joint,1]]){
      geo.setAttribute(key,new T.Float32BufferAttribute(data,n))
    }
    // Geometry now owns typed copies. Drop construction buffers retained by the pose closures.
    verts.length=st.length=alloy.length=joint.length=tri.length=0
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({fog:false,uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
    mount.name=name;mount.add(mesh)
    const pg=new T.BufferGeometry(),stars=[]
    for(let j=0;j<(lite?54:109);j++)stars.push(j*.618%1,j*.381912%1,j*.14142136%1)
    pg.setAttribute('position',new T.Float32BufferAttribute(stars,3))
    uniforms.hue={value:vec(...color.slice(0,3))}
    uniforms.center={value:vec(...focus)}
    uniforms.drift={value:0}
    const dust=new T.Points(pg,new T.ShaderMaterial({
      uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,
      vertexShader:`uniform vec3 center;uniform float power,tick,drift;varying float mist;
      void main(){
        float phase=fract(position.z+tick*(.041+.037*position.y)+drift);
        float angle=position.y*149.+tick*.25+phase*(2.1+2.4*power);
        float r=.43+1.42*position.x+.29*power;
        vec3 p=center+vec3(r*cos(angle),4.6*(phase-.5),r*sin(angle));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        mist=(.16+.77*power)*sin(phase*3.14159);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((19.+29.*position.x)/max(-mv.z,1.),1.,20.);
      }`,
      fragmentShader:`uniform vec3 hue;varying float mist;
      void main(){
        float q=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(hue,mist*q*q);
      }`}))
    dust.frustumCulled=false;mount.add(dust)
    mount.visible=false
    return (camera,t,dt,power)=>{
      const eye=uniforms.eye.value.copy(camera.position).sub(mount.position)
      mount.visible=eye.lengthSq()<(lite?26**2:36**2)
      if(!mount.visible)return
      eye.applyAxisAngle(Y,-rotation)
      uniforms.tick.value=t;uniforms.power.value=power
      uniforms.drift.value=(uniforms.drift.value+.12*power*dt)%1
      animate(t,dt,power)
    }
  }
  return {patch,orb,lathe,band,tube,rod,hoop,pivot,finish,poses,high,low,lite,bind:j=>part=j}
}


function pedestal({band,orb,rod,hoop},tint,r){
  band(.018,r,.118,ink,12)
  band(.136,r*.98,.044,gold,12)
  band(.18,r*.92,.286,tint,12)
  band(.466,r*.96,.046,antique,12)
  band(.512,r*.91,.128,ink,12)
  hoop([0,.63,0],r*.875,.037,gold,X,Z)
  hoop([0,.63,0],r*.67,.015,edge,X,Z)
  hoop([0,.638,0],r*.51,.012,gold,X,Z)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    rod(ring(r*.51,.64,a),ring(r*.665,.64,a+.21),.012,gold,4)
    rod(ring(r*.51,.64,a),ring(r*.665,.64,a-.21),.012,gold,4)
    orb(ring(r*.579,.64,a),[.033,.021,.033],turquoise,6)
    orb(ring(r*.91,.322,a),.079,gold)
    const f=b=>ring(r*.908,.328+.105*sin(12*b),b)
    for(let k=0;k<6;k++)rod(f(a+k*PI/36),f(a+(k+1)*PI/36),.013,edge,4)
  }
}

function astrolabe(a){
  const {hoop,orb,rod,tube,lathe,pivot,bind,finish,high,lite}=a
  pedestal(a,lapis,1.72)
  lathe([0,.59,0],[[0,1.08],[.23,.83],[.31,.78],[.51,.42],[.88,.31],[1.06,.6],[1.14,.58],[1.33,.15]],gold)
  lathe([0,.61,0],[[.18,.86],[.29,.82],[.53,.47],[.83,.36]],jade)
  for(const d of [-1,1]){
    const arc=[[d*.87,.65,0],[d*1.37,1.18,0],[d*2.26,2,0],[d*2.38,3.04,0],[d*2.32,4,0]]
    tube(arc,u=>.16-.07*u,antique,9,21)
    tube(arc.map(([x,y,z])=>[x,y,z+.112]),.035,gold,6,21)
    tube([[d*1.3,1.21,0],[d*1.18,1.74,0],[d*1.53,1.96,0],[d*1.75,1.72,0],[d*1.56,1.56,0]],u=>.119-.084*u,gold,7,17)
    orb([d*2.32,4,0],.173,gold,14)
    orb([d*2.32,4,.134],.097,pearl,12)
    rod([d*2.3,4,0],[d*1.94,4,0],.068,antique)
  }
  const center=[0,4,0]
  hoop(center,2.21,.075,gold)
  hoop(center,2.115,.038,antique)
  for(let i=0;i<96;i++){
    const k=i*PI/48,x=sin(k),y=cos(k)
    const p=r=>[r*x,4+r*y,.045]
    rod(p(i%4?2.128:2.011),p(2.186),i%4?.012:.023,i%4?gold:edge,5)
    if(i%8===0){
      orb(p(2.202),.121,gold)
      orb([2.202*x,4+2.202*y,.129],.081,fire)
    }
  }
  tube([[0,6.14,0],[0,6.47,0],[0,6.94,0]],u=>.128*(1-u),gold)
  orb([0,6.53,0],.122,pearl,16)
  for(let j=1;j<=4;j++){
    bind(j)
    const r=2.16-.227*j
    hoop(center,r,j===1?.064:.038,j===3?turquoise:gold)
    hoop(center,r-.123,.016,j===3?jade:edge)
    for(let k=0;k<24;k++){
      const b=k*PI/12
      const p=s=>[s*cos(b),4+s*sin(b),0]
      rod(p(r-.13),p(r),.013,edge,4)
      if(k%6===0)orb(p(r),k?.098:.135,k?(j%2?pearl:fire):sun,10)
    }
  }
  bind(5)
  orb(center,.858,enamel,high)
  for(let i=-1;i<=1;i++)hoop([0,4+i*.428,0],i?.744:.86,.013,gold,X,Z)
  const stars=[[-.51,.193],[-.33,.327],[-.141,.31],[.025,.128],[.279,.136],[.42,-.118],[.119,-.244],[.025,.128]]
  for(let i=0;i<stars.length;i++){
    const p=([x,y])=>[x,4+y,sqrt(.926**2-x*x-y*y)]
    orb(p(stars[i]),.041,sun)
    if(i)rod(p(stars[i]),p(stars[i-1]),.013,edge)
  }
  for(let i=0;i<(lite?42:83);i++){
    const y=-1+2*(i*.3283%1),r=sqrt(1-y*y)
    orb([r*.864*cos(i*2.4),4+y*.864,r*.864*sin(i*2.4)],.012+.012*(i%3),i%2?pearl:sun,5)
  }
  let phase=0
  return finish('浑天星晷',center,pearl,(t,dt,w)=>{
    phase+=dt*(.081+w*.36)
    for(let j=1;j<=4;j++)pivot(j,center,.43*j+.29*sin(phase*1.72+j),j*.66+(j%2?1:-1)*phase,phase*.49*j+w*PI)
    pivot(5,center,.19*sin(.3*t),.41*sin(.26*t)+w*TAU,.159)
  })
}

function chimes(a){
  const {hoop,orb,rod,tube,lathe,bind,pivot,patch,finish,lite}=a
  pedestal(a,lacquer,2.21)
  const levels=[5.81,3.85]
  for(const d of [-1,1]){
    const x=d*2.049
    rod([x,.59,0],[x,6.23,0],.151,lacquer,12)
    lathe([x,.6,0],[[0,.37],[.236,.32],[.35,.17],[.68,.166]],antique,12)
    rod([x,.94,.134],[x,6.1,.134],.017,gold)
    for(const y of [1.13,3.65,4.07,5.5,6.03])lathe([x,y,0],[[0,.164],[.056,.195],[.104,.168]],gold,14)
    tube([[x,6.03,0],[x-.38*d,6.27,0],[x-.61*d,6.64,0],[x-.36*d,6.84,0],[x-.24*d,6.55,0]],t=>.139*(1-.82*t),gold,8,19)
    for(const y of levels){
      tube([[x,y-.61,0],[d*1.78,y-.29,0],[d*1.44,y,0]],.072,antique,8,9)
      tube([[x,y,0],[2.29*d,y+.085,0],[d*2.42,y+.34,0]],t=>.137-t*.122,gold,8,9)
      orb([2.31*d,y-.03,0],.086,sun)
      rod([2.31*d,y-.05,0],[2.31*d,y-.53,0],.016,gold)
      tube([[2.31*d,y-.51,0],[2.31*d,y-.94,0]],u=>.036+.041*u,cinnabar)
    }
  }
  tube([[-1.83,6.04,0],[-.92,6.27,0],[0,6.73,0],[.92,6.27,0],[1.83,6.04,0]],.121,lacquer,8,23)
  hoop([0,6.57,0],.462,.053,gold)
  hoop([0,6.57,0],.31,.029,edge)
  orb([0,6.57,.082],.216,fire,22)
  const anchors=[]
  for(const [row,y] of levels.entries()){
    bind(0)
    rod([-2.28,y,0],[2.28,y,0],.158,lacquer,10)
    for(const v of [-.077,.077])rod([-2.17,y+v,.137],[2.17,y+v,.137],.023,gold)
    const count=row?5:7,step=row?.69:.49
    for(let i=0;i<count;i++){
      const x=step*(i-(count-1)/2),h=(row?1.43:.91)*(1+.17*cos(i*PI/(count-1)))
      const r=(row?.328:.222)*(1+.079*cos(i*PI/(count-1)))
      const anchor=[x,y-.24,0]
      anchors.push(anchor)
      hoop([x,y-.189,0],.096,.023,gold,X,Y,TAU,14)
      bind(anchors.length)
      rod(anchor,[x,y-.485,0],.049,gold)
      const zhong=(u,v,inflate=0)=>{
        const angle=TAU*u,w=r*(.74+.26*(1-v)**3-.46*(v**9))+inflate
        return [x+sin(angle)*w,y-.43-h*(1-v)+.073*cos(2*angle)*(1-v)**5,.78*cos(angle)*w]
      }
      patch(lite?10:17,lite?18:28,bronze,(u,v)=>zhong(u,v))
      for(const v of [0,.272,.72,.931])tube(Array.from({length:25},(_,j)=>zhong(j/24,v,.005)),.016,gold,5)
      orb([x,y-.494,0],[r*.618,.133,r*.477],antique,12)
      for(const d of [1,-1]){
        for(const k of [-1,1])for(let m=0;m<3;m++)for(let n=0;n<3;n++){
          const p=zhong((d===1?0:.5)+k*(.068+n*.043),.374+.117*m,.014)
          orb(p,r*.087,gold,lite?4:6)
        }
        const front=zhong(d===1?0:.5,.475,.013)
        orb(front,[r*.149,h*.087,r*.13],gold)
        front[2]+=.024*d;orb(front,[r*.094,h*.054,r*.108],pearl)
      }
      rod([x,y-.51,0],[x,y-.49-h,0],.022,antique)
      orb([x,y-.46-h,0],r*.26,gold)
      if(row){
        rod([x,y-.49-h,0],[x,y-.74-h,0],.016,gold)
        orb([x,y-.75-h,0],.052,pearl)
        tube([[x,y-.79-h,0],[x,y-1.146-h,0]],v=>.026+.029*v,cinnabar)
      }
    }
  }
  lathe([-1.54,.6,.83],[[0,.196],[.103,.195],[.177,.083],[.48,.069],[.59,.113]],gold,12)
  orb([-1.54,1.16,.83],.13,antique,14)
  bind(13)
  const pivotPoint=[-1.54,1.16,.83]
  rod(pivotPoint,[.02,2.52,.83],.061,lacquer)
  rod([-.34,2.208,.83],[-.19,2.332,.83],.077,gold)
  orb([.02,2.52,.83],[.136,.134,.25],antique,16)
  hoop([.02,2.52,.83],.138,.025,gold,X,Y,TAU,18)
  let age=10,last=0
  return finish('潮生编钟',[0,3.79,0],sun,(t,dt,w)=>{
    if(w>.012&&last<=.012)age=0
    last=w;age+=dt
    anchors.forEach((p,i)=>{
      const time=max(0,age-.243-.104*abs(i-9))
      const swing=.39*sin(time*7.1)*Math.exp(-time*.91)
      pivot(i+1,p,swing+.032*sin(t*1.8+i*1.66)*w,0,.013*sin(1.17*t+i))
    })
    pivot(13,pivotPoint,-.37*Math.exp(-((age-.23)**2)*61),.037*sin(1.32*t),.086*w)
  })
}


function guardian(a){
  const {hoop,orb,rod,tube,lathe,bind,pivot,finish,lite,poses}=a
  pedestal(a,jade,1.99)
  const gem=[.03,3.51,1.16]
  lathe([0,.61,0],[[0,1.29],[.19,1.11],[.38,.72],[.71,.31]],antique)
  for(let j=0;j<14;j++){
    const b=j*TAU/14
    tube([ring(.51,.71,b),ring(.98,.86,b),ring(1.43,1.23+.13*cos(b*7),b)],u=>.194*sin(PI*u)**.64, j%2?gold:jade,7,9)
  }
  for(const d of [-1,1]){
    const scroll=[[0,.86,0],[1.46*d,1.21,0],[1.85*d,1.85,0],[1.48*d,2.15,0],[1.24*d,1.81,0],[1.48*d,1.68,0]]
    tube(scroll,u=>.194*(1-u*.85),turquoise,9,25)
    tube(scroll.map(([x,y,z])=>[x,y,z+.065]),.027,edge,6,25)
  }
  const body=[[1.91,1.66,.47],[1.08,1.51,.88],[.07,1.28,.89],[-1.47,1.69,.41],
    [-1.81,2.59,-.33],[-1.08,3.04,-.94],[.54,2.57,-1.1],[1.62,2.88,-.6],[1.92,3.97,-.16],
    [1.71,5.22,-.57],[.72,5.96,-.91],[-.59,6.14,-.83],[-1.52,5.65,-.39],[-1.49,5.12,.11],[-.99,5.14,.48]]
  const width=u=>.043+.409*(1-(1-u)**5)+.046*sin(3*PI*u)
  const spine=tube(body,width,scales,lite?22:38,lite?86:162)
  for(let i=-1;i<=1;i++){
    tube([[1.29,1.56,.78],[1.74,1.699,.611],[1.977,.191*i+1.86,.569],[2.209,.29*i+1.972,.427]],
      u=>.119*(1-u**1.42),i?gold:turquoise,7,13)
  }
  const ridge=[]
  for(let i=0;i<=40;i++){
    const u=.05+.87*i/40,p=spine[Math.round(u*(spine.length-1))]
    const dir=vec(p.x,p.y-3.89,p.z*.26).normalize()
    const b=p.clone().addScaledVector(dir,width(u)*.9)
    ridge.push(b)
    const tip=b.clone().addScaledVector(dir,.15+.17*u).addScaledVector(vec(-dir.y,dir.x,0),-.19)
    tube([b,tip],t=>.122*(1-t),i%3?gold:edge,6)
  }
  tube(ridge,.057,gold,6)
  // The forelegs curve in front of the coil, reaching towards the pearl.
  for(const d of [-1,1]){
    const yy=d<0?2.91:3.38
    const arm=[d<0?[-1.81,2.59,-.33]:[1.89,3.71,-.18],[d*1.66,yy-.183,.46],[d*1.22,yy-.32,.74],[d*.91,yy,1.13]]
    tube(arm,u=>.236-.124*u,jade,12,16)
    orb(arm[3],[.217,.146,.177],antique,14)
    for(let j=0;j<4;j++){
      const p=point(arm[2]).lerp(point(arm[3]),.11+.144*j)
      const dir=vec(-.31*d,.32,.39).normalize(),up=dir.clone().cross(Y).normalize()
      hoop(p,.151-.009*j,j%3?.014:.027,j%3?gold:edge,up,dir.cross(up),TAU,14)
    }
    for(const k of [-1,0,1]){
      const joint=[.726*d,yy+.19+k*.051,1.08+k*.201]
      tube([arm[3],joint,[d*.604,yy+.21,1.11+k*.257]],u=>.084-.043*u,antique,7,7)
      tube([[d*.672,yy+.22,1.11+k*.245],[d*.512,yy+.24,1.11+k*.264],[d*.493,yy+.36,1.11+k*.254]],u=>.066*(1-u),edge,7,7)
    }
  }
  // The muzzle looks down and inwards, the branching antlers sweep back.
  bind(1)
  const head=[-.95,5.14,.518],yaw=.53
  const H=(x,y,z)=>[head[0]+x*cos(yaw)+z*sin(yaw),head[1]+y-.234*z,head[2]-x*sin(yaw)+z*cos(yaw)]
  orb(head,[.599,.559,.592],jade,26)
  tube([H(0,0,-.2),H(0,.03,.46),H(0,.004,.93)],u=>.414-.179*u,jade,17,13)
  tube([H(0,-.23,.23),H(0,-.381,.74),H(0,-.38,1.09)],u=>.217-.101*u,antique,12,9)
  orb(H(0,.012,.98),[.31,.189,.249],antique,21)
  for(let j=0;j<3;j++){
    tube([H(0,.37,-.03),H(.16*(j-1),.56,-.19),H(.195*(j-1),.73,-.56)],u=>.1*(1-u),gold,7,11)
  }
  for(const d of [-1,1]){
    const chain=(p,r,c,m=8,k=13)=>tube(p.map(([x,y,z])=>H(x*d,y,z)),r,c,m,k)
    const horn=[[.27,.29,-.05],[.47,.77,-.22],[.33,1.24,-.43],[.44,1.56,-.36],[.36,1.84,-.43]]
    chain(horn,u=>.152*(1-u)**.76,gold,11,22)
    chain([[.393,.93,-.30],[.66,1.11,-.34],[.80,1.38,-.18]],u=>.084*(1-u),edge)
    chain([[.37,1.32,-.41],[.253,1.61,-.66],[.291,1.66,-.79]],u=>.068*(1-u),gold)
    for(let j=0;j<8;j++){
      const y=.353-.106*j
      chain([[.407,y,.076],[.823-.028*j,1.6*y,-.12],[.917-.04*j,2.05*y,-.54],[.74-.04*j,2.46*y,-.913]],
        u=>.162*(1-u)**.85,j%2?gold:antique,7,15)
    }
    orb(H(d*.424,.189,.429),[.181,.152,.156],ink,17)
    orb(H(d*.446,.194,.506),[.142,.111,.13],fire,17)
    orb(H(d*.449,.187,.602),[.051,.084,.054],ink,13)
    orb(H(d*.465,.236,.643),.029,sun,10)
    chain([[.159,.196,.587],[.387,.241,.563],[.652,.389,.368],[.823,.641,.037]],u=>.092*(1-u*.91),gold)
    chain([[.178,.125,.489],[.413,.073,.571],[.569,.133,.437],[.624,.197,.264]],u=>.032*(1-u*.6),gold)
    chain([[.097,.267,.407],[.217,.452,.316],[.437,.456,.041],[.497,.562,-.13]],u=>.037*(1-u*.81),antique)
    chain([[.218,-.066,.78],[.487,-.091,.41],[.712,.015,.073]],u=>.086-.065*u,gold)
    orb(H(d*.129,.084,1.162),[.054,.038,.064],ink,13)
    for(let j=0;j<3;j++){
      const z=.58+j*.154
      chain([[.207,-.104,z],[.22,-.193,z+.012],[.191,-(j===2?.328:.253),z-.037]],u=>.052*(1-u),edge,7,5)
    }
    chain([[.161,-.34,.803],[.108,-.53,1.093],[.206,-.77,1.23],[.077,-1.03,1.14]],u=>.061*(1-u),gold)
    chain([[.219,-.021,1.11],[.533,-.133,1.24],[.89,.211,1.03],[1.24,.182,.613],[1.379,-.213,.525],
      [1.26,-.413,.588],[1.179,-.266,.632]],u=>.036-.03*u,edge,6,37)
  }
  bind(2)
  orb(gem,.457,pearl,lite?24:42)
  hoop(gem,.548,.027,gold)
  hoop(gem,.601,.011,edge)
  for(let i=0;i<8;i++){
    const p=[gem[0]+.55*cos(i*PI/4),gem[1]+.55*sin(i*PI/4),gem[2]]
    orb(p,i%2?.026:.047,sun)
  }
  bind(3)
  const halo=[0,4,-.9]
  hoop(halo,2.17,.038,gold)
  hoop(halo,2.243,.014,edge)
  for(let i=0;i<36;i++){
    const f=r=>[r*cos(i*PI/18),4+r*sin(i*PI/18),-.904]
    rod(f(i%3===0?1.993:2.089),f(2.247),.018,gold,5)
    if(i%3===0)orb(f(2.171),.064,pearl)
  }
  return finish('苍龙护珠',[.03,3.51,.31],pearl,(t,dt,w)=>{
    pivot(1,head,.062-.094*w+.037*sin(t*1.082),.062*sin(t*.694)*w,.05*w)
    pivot(2,gem,.56*sin(t*.77),.37*sin(t*.38)+w*TAU,t*.41)
    poses[2].elements[13]+=.07*sin(1.61*t)+.113*w
    pivot(3,halo,0,0,t*.051+w*PI)
  })
}

export function makeRelics(group,api){
  const age=hammered()
  const make=(x,z,angle)=>artisan(group,[x,206,z],angle,!!api.mobile,age)
  const westDial=astrolabe(make(-20,-18,PI/2))
  const eastBells=chimes(make(20,-18,-PI/2))
  const northDragon=guardian(make(0,-40,0))
  return {
    update(t,dt,west=0,east=0,finale=0){
      westDial(api.camera,t,dt,west)
      eastBells(api.camera,t,dt,east)
      northDragon(api.camera,t,dt,finale)
    }
  }
}
