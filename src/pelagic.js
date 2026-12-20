import * as T from 'three'

const {sin,cos,exp,pow,sqrt,abs,max,PI}=Math, TAU=PI*2

// Stitch the cross-sections of each species into a single instanced surface.
// A patch carries its material index, UV coordinates and a deformation weight.
function body(){
  const pos=[],tag=[],index=[]
  function patch(rows,cols,id,sample){
    const base=pos.length/3, stride=cols+1
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const u=i/rows,v=j/cols,[x,y,z,k=0]=sample(u,v)
      pos.push(x,y,z);tag.push(u,v,id,k)
      if(i<rows&&j<cols){
        const a=base+i*stride+j
        index.push(a,a+1,a+stride,a+1,a+1+stride,a+stride)
      }
    }
  }
  function mesh(data,uniforms,vertex,fragment,options={}){
    const geo=new T.InstancedBufferGeometry()
    geo.setIndex(index)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('part',new T.Float32BufferAttribute(tag,4))
    for(const [name,ar] of Object.entries(data)){
      geo.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(ar),4))
      geo.instanceCount=ar.length/4
    }
    const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:vertex,
      fragmentShader:fragment,forceSinglePass:true,...options})
    const shape=new T.Mesh(geo,mat)
    shape.frustumCulled=false
    return shape
  }
  return {mesh,patch}
}

const common=`
uniform float tide,dusk;
varying vec3 wp;
varying vec4 v;
const float TAU=6.28318531;
`
const vertex=common+`
attribute vec4 part;
void place(vec3 p){
  wp=p;v=part;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const shade=common+`
float sat(float x){return clamp(x,0.,1.);}
float band(float x,float width){return 1.-smoothstep(width*.45,width,abs(x));}
float sq(float x){return x*x;}
float glint(float x,float n){return pow(sat(x),n);}

`

// Eagle-like pectorals, paired rolled feeding lobes, deep mouth, eyes, dorsal
// fin and whip tail. The leading and trailing edges describe different arcs.
function mantas(group,uniforms,lite){
  const {mesh,patch}=body()
  patch(lite?48:84,lite?18:30,0,(u,v)=>{
    const x=2*u-1,a=abs(x),s=v*TAU
    const bow=-.34+.59*pow(a,1.55)-.032*exp(-sq((a-.165)/.08))
    const stern=.49-.26*(1-exp(-a*6))+.032*sin(a*5)+.046*a*a
    const h=(.121*exp(-sq(x*5.45))+.071)*(1-pow(a,1.55))
    const z=bow+(stern-bow)*(.5-.5*cos(s))
    const y=sin(s)*h*(.86+.31*cos(s))+.025*cos(s)*(1-a)+.015*a
    return [x,y,z,sin(s)]
  })
  function sq(x){return x*x}
  for(const sign of [-1,1]){
    patch(lite?10:19,lite?8:16,1,(u,v)=>{
      const twist=(v-.44)*PI*(1.36+.41*u)
      const width=.079*(1-.72*u)
      return [sign*(.137+.052*sin(PI*u)+.05*u+width*sin(twist)),
        .019-.105*sin(u*2.25)+width*(.9*cos(twist)-.28),-.22-.31*u+.026*sq(2*v-1),sign]
    })
    patch(lite?6:10,lite?9:14,2,(u,v)=>{
      const k=sin(PI*u)
      return [sign*(.154+.03*cos(PI*u)),.009+.026*k*sin(TAU*v),-.284+.034*k*cos(TAU*v),sign]
    })
  }
  patch(6,14,3,(u,v)=>[(u-.5)*.259,-.025+.046*(v-.5)*sin(PI*u),-.344+.04*sq(2*u-1)+.014*cos(PI*v)])
  patch(9,8,4,(u,v)=>[.024*sin(v*TAU)*(1-u),.046+.165*u,.326+.137*u+.097*cos(v*TAU)*sq(1-u)])
  patch(lite?26:48,6,5,(u,v)=>{
    const r=.0024+.03*pow(1-u,6)
    return [cos(v*TAU)*r,sin(v*TAU)*r,.361+1.38*u]
  })

  // x,z centre, path radii, starting angle, height, span radius, angular rate
  const paths=[
    [15,11,47,45,-.49,201.7,18.8,.091],
    [12,6,54,49,-1.07,205,7.6,.099],
    [8,10,49,46,-1.33,194,5.9,.103],
    [-39,-40,72,53,1.72,218,15,-.076],
    [44,-9,58,71,2.83,194,11,.091],
    [22,9,116,113,1.81,229,22,-.061],
    [-32,16,75,103,.36,212,12.5,.079],
    [-20,-24,65,63,4.41,191,10.5,-.073]
  ]
  if(lite)paths.length=6
  const centre=new Float32Array(paths.length*4),pose=centre.slice()
  const rays=mesh({centre,pose},uniforms,vertex+`
  attribute vec4 centre,pose;
  varying vec3 skin;
  varying float stage;
  void main(){
    skin=position;
    vec3 p=skin;
    float a=abs(p.x),h=pose.z;
    float beat=h-a*1.84-p.z*2.47;
    float fold=sin(beat);
    // Span contracts as a wing rises or falls, preserving its arc length.
    p.x*=1.-.175*a*fold*fold;
    p.y+=.52*a*a*fold+.086*a*sin(beat+.75)+.063*a*a;
    p.z+=.073*a*a*cos(beat);
    if(part.z==5.){
      p.x+=.142*part.x*sin(.77*h-4.3*part.x);
      p.y+=.098*part.x*sin(h-4.1*part.x)-.108*part.x;
    }
    float b=pose.y;
    p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;
    float c=pose.x;
    p.xz=mat2(cos(c),-sin(c),sin(c),cos(c))*p.xz;
    stage=h;
    place(centre.xyz+p*centre.w);
  }`,shade+`
  varying vec3 skin;
  varying float stage;
  vec2 hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.xx+p3.yz)*p3.zy);
  }
  float freckles(vec2 p){
    vec2 t=floor(p),q=hash(t);
    float r=length(fract(p)-.25-.5*q);
    return band(r,.055+.159*q.x)*smoothstep(.056,.36,q.y);
  }
  void main(){
    vec3 view=cameraPosition-wp;
    
    view=normalize(view);
    vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
    vec3 sun=normalize(vec3(-.4,-.9,.29));
    float rim=glint(1.-abs(dot(n,view)),2.3);
    float a=abs(skin.x),z=skin.z;
    float edge=1.-smoothstep(.006,.14,abs(v.w));
    float belly=1.-smoothstep(-.55,.01,v.w);
    float r=z+.15*sin(a*8.)-.2*a;
    float grain=sin(a*72.+sin(z*20.)*4.)*sin(z*121.+a*13.);
    float mottling=.5+.16*grain+.19*sin(23.*r+1.91*sin(a*41.))+.13*cos(38.*a-7.*z);
    float shoulder=band(z+.156-.59*a*a,.108)*smoothstep(.1,.36,a);
    vec3 col=mix(vec3(.003,.012,.043),vec3(.011,.087,.135),mottling);
    col=mix(col,vec3(.075,.199,.278)*(.42+mottling*.7),belly*(1.-smoothstep(.09,.83,a))+.3*shoulder);
    float flicker=.65+.35*sin(stage*1.66-a*10.+r*8.);
    vec3 pearl=mix(vec3(.032,.94,1.32),vec3(.41,.4,1.36),smoothstep(.41,.95,a));
    if(v.z<.5){
      // Fields of photophores, broken arcs and paired rows of gill slits.
      float ridge=z+.312-.595*pow(a,1.54);
      vec2 st=vec2(a+.095*z,ridge);
      float spots=freckles(st*vec2(31.,26.))*(.33+.65*mottling)+.42*freckles(st*75.);
      float ribbons=band(ridge-.066-.02*sin(21.*a),.008)+.48*band(ridge-.114-.012*sin(24.*a),.004);
      float veins=glint(.46+.54*cos(169.*a+26.*r+sin(24.*r)),13.)*smoothstep(.16,.74,a);
      col+=pearl*(spots*(.4+1.8*shoulder)+ribbons*smoothstep(.06,.52,a)+.57*edge+veins*.131)*(.45+flicker);
      float g=z+.225+.064*sin(a*17.);
      float gills=band(fract(g*21.)-.5,.154)*smoothstep(.027,.074,a)*(1.-smoothstep(.16,.205,a))*
        smoothstep(.0,.017,g)*(1.-smoothstep(.219,.24,g))*belly;
      col=mix(col,vec3(.001,.009,.021),.94*gills);
      col+=vec3(1.4,.59,.13)*band(ridge-.017,.0042)*(.35+flicker);
    }else if(v.z<1.5){
      col+=pearl*(band(v.y,.052)+band(1.-v.y,.052)+.063);
    }else if(v.z<2.5){
      col=vec3(.002,.01,.018)+vec3(2.5,1.29,.33)*band(v.x-.282,.096);
      col+=glint(dot(n,normalize(sun+view)),38.)*2.;
    }else if(v.z<3.5){
      col=vec3(.001,.004,.011)+pearl*.24*band(v.y,.11);
    }else{
      col+=pearl*(.14+glint(.5+.5*cos(39.*v.x-stage*3.),12.)+.91*smoothstep(.9,.99,v.x));
    }
    col+=pearl*.19*rim+glint(dot(n,normalize(sun+view)),21.)*vec3(.08,.21,.23);
    col*=.77+.38*abs(dot(n,sun))-.13*dusk;
    gl_FragColor=vec4(col,1.);
  }`)
  rays.name='星鳐 · 星脉与银翼'
  group.add(rays)
  const c=rays.geometry.attributes.centre,b=rays.geometry.attributes.pose
  c.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage)
  return t=>{
    for(let i=0;i<paths.length;i++){
      const [x,z,rx,rz,start,y,size,rate]=paths[i]
      const a=start+rate*t,h=t*(1.01+5/size)+i*4.1-.88
      c.setXYZW(i,x+rx*sin(a),y+3*sin(2*a+i)+.58*sin(h),z+rz*cos(a),size)
      b.setXYZW(i,Math.atan2(-rx*cos(a)*rate,rz*sin(a)*rate),.27*cos(2*a+i)+.055*sin(h)+.085,h,0)
    }
    c.needsUpdate=b.needsUpdate=true
  }
}

// One set of stroke parameters drives the bell, the internal organs and the
// delayed motion of each tentacle. The thin filaments are extruded toward the
// viewer so their diameter survives a change of viewing angle.
function medusae(group,uniforms,lite,rnd){
  const bodies=body(),core=body(),glow=body()
  const {patch}=bodies
  const rings=lite?32:48
  patch(lite?9:14,rings,0,(u,v)=>{
    const phi=TAU*v,h=u*1.87,r=sin(h)*(1+.028*u*cos(8*phi)+.017*u*u*sin(16*phi))
    return [r*cos(phi),.92*cos(h)+u*u*u*(.07*cos(8*phi)+.039*sin(16*phi)),r*sin(phi),0]
  })
  // Scalloped double hem, with folds suspended beneath the main exumbrella.
  patch(lite?3:6,rings,1,(u,v)=>{
    const phi=TAU*v,r=.93-.196*u+.086*sin(u*PI)*cos(16*phi)+.047*u*cos(24*phi)
    return [r*cos(phi),-.254-.227*u+.072*cos(8*phi)+.03*sin(16*phi+4*u),r*sin(phi),0]
  })
  for(let i=0;i<4;i++){
    const offset=i*PI*.5
    core.patch(lite?6:11,lite?5:8,2,(u,v)=>{
      const a=u*5.37+.457
      const r=.184+.224*(1-cos(a))+.062*cos(v*TAU)
      const dx=(.155+.053*cos(v*TAU))*sin(a)
      return [r*cos(offset)-dx*sin(offset),.283+.07*sin(v*TAU)-.101*cos(a),r*sin(offset)+dx*cos(offset),0]
    })
    // Frilled, twisted oral arms that taper away into the current.
    patch(lite?14:28,lite?3:5,3,(u,v)=>{
      const a=offset+u*4.21+.16*sin(17*u)
      const w=(v-.5)*.483*(1-u*.82)*(1+.34*cos(u*48+i))
      const r=.236+.191*sin(u*6+i)*u+.097*sin(34*u+i+5*v)+w*sin(u*23)
      return [r*cos(a)-w*sin(a),.16-u*(2.19+.28*i)+.061*cos(31*u+4*v),r*sin(a)+w*cos(a),i]
    })
  }
  const count=lite?12:19
  for(let j=0;j<count;j++){
    const a=j*TAU/count,l=1.83+3.23*rnd(),s=.94*rnd()
    patch(lite?12:21,1,4,(u,v)=>{
      const r=(.795+.093*s)*(1-.24*u)+.223*u*cos(9*u+j)
      return [r*cos(a),-.27-u*l+.061*cos(a*8),r*sin(a),j*.51]
    })
  }
  glow.patch(1,1,5,(u,v)=>[2*u-1,2*v-1,0])
  const homes=[],bio=[]
  function spawn(x,y,z,size,species){
    homes.push(x,y,z,size)
    bio.push(rnd()*TAU,species,rnd()*.42+.78,.86+rnd()*.31)
  }
  spawn(-11.7,193.1,74.9,2.14,.08)
  spawn(-14.8,191.7,77.5,.92,.41)
  spawn(-13.3,197.8,71.6,.82,.12)
  spawn(16.6,194.6,72.8,2.75,.84)
  spawn(11.5,189.6,70.5,1.03,.61)
  spawn(19.7,192.3,75.1,1.38,.94)
  spawn(7.2,188.5,57,1.42,.55)
  spawn(4.7,186.8,60,.66,.48)
  const gardens=[[40,204,31],[-29,192,16],[11,213,-24],[-51,192,-63],[64,200,-54],
    [-102,194,18],[-27,191,118],[3,196,-113],[97,187,78],[-43,216,19],[10,226,69]]
  for(const [x,y,z] of gardens){
    const m=rnd()
    for(let i=0;i<(lite?2:4);i++)spawn(x+23*rnd()-11,y+14*rnd()-7,z+18*rnd()-9,
      i===0?2.2+1.75*rnd():.57+1.51*rnd(),(m+rnd()*.319)%1)
  }
  const vs=vertex+`
  attribute vec4 homes,bio;
  varying vec4 life;
  void main(){
    float t=tide*bio.z,phi=bio.x;
    float beat=1.98*t+phi;
    float pulse=.5+.5*cos(beat);
    float species=bio.y;
    vec3 c=homes.xyz+vec3(1.23*cos(phi+.24*t),
      1.85*sin(phi+.32*t)+.19*sin(beat),1.46*sin(phi+.201*t));
    vec3 p=position;
    float u=part.x;
    if(part.z>4.5){
      p=vec3(vec4(p.xy*2.34,0.,0.)*viewMatrix);
    }else{
      float phase=beat-max(0.,-p.y)*1.22;
      float spread=.95+.132*sin(phase+.74)+.036*sin(phase*2.);
      p.xz*=spread;
      float depth=max(0.,-p.y);
      p.y*=mix(.69,1.18,species)+.118*cos(phase);
      p.y+=.077*p.y;
      float angle=.49*phi+.18*t;
      p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
      if(part.z>2.5){
        float a=part.w+phi;
        float s=t*2.1+a-2.92*depth;
        p.xz+=depth*vec2(.18*cos(t*.52+phi-.81*depth)+.063*sin(s),
              .136*sin(phi+.63*t-.72*depth)+.076*cos(s));
        p.y*=bio.w;
        if(part.z>3.5){
          vec3 side=normalize(vec3(vec4(1.,0.,0.,0.)*viewMatrix));
          float width=max(.007,.00091*distance(cameraPosition,c)/homes.w);
          p+=side*(part.y*2.-1.)*width*(1.-.61*u);
        }
      }
      float tilt=.13*sin(phi+t*.72);
      p.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*p.xy;
    }
    life=vec4(species,beat,pulse,distance(cameraPosition,c));
    place(c+p*homes.w);
  }`
  const fs=shade+`
  varying vec4 life;
  void main(){
    float s=life.x,beat=life.y,pulse=life.z;
    float u=v.x,a=v.y*TAU;
    vec3 shell=mix(vec3(.013,.339,.84),vec3(.366,.103,.846),smoothstep(.08,.63,s));
    shell=mix(shell,vec3(1.26,.106,.209),smoothstep(.58,.92,s));
    vec3 heart=mix(vec3(.61,1.36,1.25),vec3(1.51,.79,.26),smoothstep(.13,.82,s));
    float alpha=0.;
    vec3 col=shell;
    if(v.z>4.5){
      float r=length(v.xy*2.-1.);
      alpha=.092*sq(1.-smoothstep(.12,1.,r))*(.58+pulse*.78);
      col=shell;
    }else if(v.z>3.5){
      float fire=glint(.5+.5*sin(beat*2.-u*23.+v.w),7.);
      alpha=.48*(1.-u*.86)+.45*fire;
      col=mix(shell,heart,.34+fire*.64)*(.96+1.25*fire);
    }else{
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      vec3 view=normalize(cameraPosition-wp);
      float rim=glint(1.-abs(dot(n,view)),2.);
      float prismatic=glint(dot(n,normalize(view+vec3(-.34,-.88,.32))),27.);
      if(v.z<.5){
        float spine=glint(.5+.5*cos(a*8.),12.);
        float vein=glint(.5+.5*cos(a*32.+1.57*sin(18.*u+8.*a)),10.);
        float edge=band(u-.972,.022)+.35*band(u-.918,.015);
        float dots=glint(cos(a*48.+u*13.),9.)*band(u-.805,.047);
        float wave=glint(.5+.5*cos(1.81*beat-9.*u),8.);
        float lace=(.78*spine+.41*vein)*smoothstep(.09,.65,u);
        alpha=.319+rim*.29+.31*lace+.36*edge+.22*dots+.065*wave;
        col=mix(shell,heart,.17+edge*.65+dots*.48+rim*.3);
        col*=.19+rim*.57+.73*lace+edge*1.23+1.81*dots+.59*wave;
        col+=prismatic*1.18;
      }else if(v.z<1.5){
        alpha=.209+rim*.292+band(u-.94,.095)*.43;
        col=mix(shell,heart,u)*(.45+u*.72+rim*.53);
      }else if(v.z<2.5){
        alpha=1.;
        col=mix(shell,heart,.58+.35*cos(a+beat))*(.37+.62*pulse+.95*rim);
      }else{
        float curl=glint(.5+.5*cos(a*3.+sin(49.*u)),5.);
        float strip=band(v.y-.92,.078)+band(v.y-.08,.078);
        alpha=(.34+.36*rim+.31*strip)*(1.-.63*u);
        col=mix(shell,heart,.24+curl*.48)*(.45+.32*pulse+.41*rim+strip*.42);
      }
    }
    float fade=1.-smoothstep(67.,116.,life.w);
    if(fade<.001)discard;
    gl_FragColor=vec4(col*(.88+.29*pulse),alpha*fade);
  }`
  const data={homes,bio}
  const film={transparent:true,depthWrite:true}
  const pearls=core.mesh(data,uniforms,vs,fs)
  const bell=bodies.mesh(data,uniforms,vs,fs,film)
  const halo=glow.mesh(data,uniforms,vs,fs,{...film,depthWrite:false,blending:T.AdditiveBlending})
  pearls.name='月水母 · 四叶光腺'
  bell.name='月水母 · 伞膜与飘纱'
  halo.name='月水母 · 荧光'
  bell.renderOrder=9.2;halo.renderOrder=9.3
  group.add(pearls,bell,halo)
  // A compact instance list is shared by all three passes. It only changes
  // when a colony enters or leaves the reach of the underwater light.
  const list=[pearls.geometry,bell.geometry,halo.geometry]
  const h=list[0].attributes.homes,b=list[0].attributes.bio
  h.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage)
  for(const g of list){g.setAttribute('homes',h);g.setAttribute('bio',b)}
  let lastX=1e4,lastY=1e4,lastZ=1e4
  return pos=>{
    if((pos.x-lastX)**2+(pos.y-lastY)**2+(pos.z-lastZ)**2<16)return
    lastX=pos.x;lastY=pos.y;lastZ=pos.z
    let count=0
    for(let i=0;i<homes.length;i+=4){
      const d=(pos.x-homes[i])**2+(pos.y-homes[i+1])**2+(pos.z-homes[i+2])**2
      if(d>124*124)continue
      h.setXYZW(count,homes[i],homes[i+1],homes[i+2],homes[i+3])
      b.setXYZW(count,bio[i],bio[i+1],bio[i+2],bio[i+3])
      count++
    }
    h.needsUpdate=b.needsUpdate=true
    for(const g of list)g.instanceCount=count
  }
}

// Both the reef and the waterfall use the same three-dimensional fish.
const carpShapes=[]
const carpResolution=lite=>lite?5:8
export function carpBody(lite){
  const slot=lite?0:1
  if(carpShapes[slot])return carpShapes[slot]
  const {patch,mesh}=body()
  const rows=carpResolution(lite),cols=rows
  patch(rows,cols,0,(u,v)=>{
    const a=TAU*v,k=pow(max(0,sin(PI*pow(u,.81))),.89)
    return [cos(a)*(.015*u+.085*k),sin(a)*(.026*u+.139*k)-.016*k,-.5+.823*u,sin(a)]
  })
  patch(1,4,1,(u,v)=>[0,(2*v-1)*(.029+.132*u),.29+u*(.086+.166*abs(v*2-1)),0])
  patch(1,2,2,(u,v)=>[0,.112+u*(.084-.053*v)-v*.059,-.202+.384*v+.079*u,0])
  for(const sign of [-1,1]){
    patch(1,1,3,(u,v)=>[sign*(.076+.106*u),-.038-.066*u+.045*v*(1-u),-.248+.188*u+.105*v,0])
  }
  carpShapes[slot]=mesh
  return mesh
}
// Shoals are distributed along elliptical streamlines. The derivative of the
// same streamline gives each fish its heading through the ascending turns.
function shoals(group,uniforms,lite,rnd){
  const mesh=carpBody(lite),rows=carpResolution(lite),cols=rows
  const reach=[],course=[],school=[]
  function arc(n,x,y,z,rx,rz,phase,width,rate,size,tilt,tone){
    n=Math.round(n*(lite?.47:1))
    const normal=()=>rnd()+rnd()+rnd()-1.5
    for(let i=0;i<n;i++){
      const u=i/n,breadth=.68+.88*sin(u*PI),off=normal()*breadth
      const radius=3.86*off
      reach.push(x,y+normal()*2.42*breadth,z,tilt)
      course.push(rx+radius,rz+radius,phase+u*width,rate)
      school.push(rnd()*TAU,size*(.53+.77*rnd()),tone+(rnd()-.5)*.29,rnd()*.54+.78)
    }
  }
  arc(213,-12,189,42,44,22,-.22,1.09,.117,.73,3.8,.82)
  arc(163,-11,196,3,21,38,1.66,2.42,.146,.57,8,.1)
  arc(202,45,198,-23,23,24,.49,4,.203,.82,12,.29)
  arc(193,-48,210,12,26,31,-.65,3.67,-.154,.68,6,.74)
  arc(129,-60,193,-42,39,43,-2.3,2.1,.095,.94,6,.42)
  arc(196,13,214,-53,62,41,-1.3,2.5,.118,.79,11,.86)
  arc(114,-3,184,89,32,28,-.16,2.13,-.163,.82,5,.23)
  arc(162,86,206,28,28,32,.88,3.2,.208,.72,4,.12)
  arc(125,-4,226,2,78,58,-.45,1.71,.077,.91,10,.63)
  const fish=mesh({reach,course,school},uniforms,vertex+`
    attribute vec4 reach,course,school;
    varying vec4 fin;
    uniform vec3 swimmer;
    void main(){
      float a=course.z+tide*course.w;
      float f=school.x;
      float wobble=tide*1.1+f;
      vec3 path=vec3(course.x*sin(a),reach.w*sin(a*2.)+.57*sin(wobble),course.y*cos(a));
      vec3 velocity=vec3(course.x*cos(a),2.*reach.w*cos(a*2.),-course.y*sin(a))*course.w;
      velocity.y+=.62*cos(wobble);
      vec3 c=reach.xyz+path;
      vec3 toFish=c-swimmer;
      float near=1.-smoothstep(.2,6.,length(toFish));
      vec3 turn=normalize(toFish+vec3(.003,0.,0.))*near;
      c+=turn*3.64;
      vec3 ahead=normalize(velocity+turn*6.);
      vec3 right=normalize(cross(ahead,vec3(0.,1.,0.)));
      vec3 up=cross(right,ahead);
      float yaw=tide*(8.1+school.w*4.)+f;
      vec3 p=position;
      float bend=sin(yaw-p.z*6.);
      p.x+=bend*(.016+.51*p.z*p.z*smoothstep(-.36,.32,p.z));
      if(part.z>2.5)p.y+=.044*part.x*sin(yaw*.67);
      p.y*=school.w;
      vec3 q=p.x*right+p.y*up-p.z*ahead;
      vec3 w=c+q*school.y;
      vec3 eye=normalize(cameraPosition-c);
      float flash=abs(dot(right,eye)+.21*sin(yaw-.31));
      fin=vec4(school.z,flash,position.y,position.z);
      place(w);
    }`,shade+`
    varying vec4 fin;
    void main(){
      vec3 cold=vec3(.089,.51,.74);
      vec3 gold=vec3(1.16,.48,.044);
      vec3 col=mix(cold,gold,smoothstep(.26,.7,fin.x));
      float fire=glint(fin.y,6.);
      if(v.z<.5){
        float rib=glint(cos(v.x*104.+sin(v.y*TAU)),6.);
        float scale=glint(cos(v.x*204.+sin(v.y*2.*TAU)*1.5+cos(113.*v.y)*1.43),9.);
        float stripe=band(v.w-.16,.134);
        col*=.23+.31*(1.-v.w)+.26*fire+.105*rib+.128*scale;
        col+=vec3(.5,.66,.68)*fire*(.72+stripe);
        col+=stripe*vec3(1.24,.89,.39);
        col*=1.-.48*band(v.x+.053*v.w*v.w-.306,.015);
        float e=length(vec2(fin.w+.354,fin.z-.021));
        col=mix(col,vec3(.002,.008,.012),band(e,.032));
        col+=vec3(1.25,.82,.31)*band(e-.034,.006);
        col*=1.-.87*smoothstep(.22,1.,v.w);
      }else{
        col*=.38+.66*v.x+.17*cos(v.y*63.);
      }
      gl_FragColor=vec4(col*(1.-.24*dusk),1.);
    }`)
  fish.name='洄游 · 金鳞银梭'
  group.add(fish)

  // Reuse the swimming shader and the exact fin geometry. Only the number
  // of rings and angular samples is halved on distant, sub-pixel bodies.
  const near=fish.geometry
  let far=null
  if(!lite){
    far=new T.InstancedBufferGeometry()
    const index=[]
    for(let u=0;u<rows;u+=2)for(let v=0;v<cols;v+=2){
      const a=u*(cols+1)+v,b=a+2*(cols+1)
      index.push(a,a+2,b,a+2,b+2,b)
    }
    index.push(...near.index.array.subarray(rows*cols*6))
    far.setIndex(index)
    for(const key of ['position','part'])far.setAttribute(key,near.attributes[key])
    for(const key of ['reach','course','school'])far.setAttribute(key,near.attributes[key].clone())
    const distant=new T.Mesh(far,fish.material)
    distant.frustumCulled=false;distant.name='洄游 · 远群'
    group.add(distant)
  }
  function dirty(g){
    g.attributes.reach.needsUpdate=g.attributes.course.needsUpdate=g.attributes.school.needsUpdate=true
  }
  const previous=new T.Vector3()
  let last=-100
  return (t,pos)=>{
    if(Math.abs(t-last)<.125&&previous.distanceToSquared(pos)<9)return
    last=t;previous.copy(pos)
    near.instanceCount=0
    if(far)far.instanceCount=0
    for(let i=0;i<course.length;i+=4){
      const a=course[i+2]+t*course[i+3]
      const dx=reach[i]+course[i]*sin(a)-pos.x
      const dy=reach[i+1]+reach[i+3]*sin(2*a)-pos.y
      const dz=reach[i+2]+course[i+1]*cos(a)-pos.z
      const d=dx*dx+dy*dy+dz*dz
      if(d>(lite?148*148:188*188))continue
      const g=far&&d>46*46?far:near,n=g.instanceCount++
      g.attributes.reach.setXYZW(n,reach[i],reach[i+1],reach[i+2],reach[i+3])
      g.attributes.course.setXYZW(n,course[i],course[i+1],course[i+2],course[i+3])
      g.attributes.school.setXYZW(n,school[i],school[i+1],school[i+2],school[i+3])
    }
    dirty(near)
    if(far)dirty(far)
  }
}

export function makePelagic(group,api){
  // Keep this population independent of random draws for the city below.
  let seed=58122
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const uniforms={tide:{value:0},swimmer:{value:new T.Vector3()},dusk:api.eclipse||{value:0}}
  const move=mantas(group,uniforms,api.mobile)
  const colonies=medusae(group,uniforms,api.mobile,rnd)
  const currents=shoals(group,uniforms,api.mobile,rnd)
  let start=null
  move(0)
  return {update(t,dt,p){
    if(!group.visible){start=null;return}
    if(start===null)start=t
    uniforms.tide.value=t-start
    uniforms.swimmer.value.copy(p)
    colonies(api.camera.position)
    currents(t-start,api.camera.position)
    move(t-start)
  }}
}
