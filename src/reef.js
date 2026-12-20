import * as T from 'three'
import {cliffMaps,rockLight} from './scans'
import {shroud} from './zenith'
import {roofMesh} from './city'
import {clamp} from './ocean'
import {reefRuin} from './reefRuin'

const {sin,cos,abs,pow,exp,PI,max,min,sqrt}=Math,TAU=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const color=h=>new T.Color(h)
const eased=x=>(x=clamp(x),x*x*(3-2*x))
const spires=[
 // principal temple, satellites, east and west faces
 [0,-17,46,29],[-41,-18,54,17],[43,-22,64,18],[-46,18,57,13],
 [-32,61,83,14],[35,56,89,15],[73,22,81,22],[65,79,75,18],
 [-106,12,84,26],[-85,84,69,21],[4,-96,84,20],[-47,-83,71,18],
 [107,-64,76,27],[-132,-101,84,25],[134,25,70,26],[11,144,89,26],
 [-28,167,69,27],[-91,167,86,21],[119,137,82,25]
]
function relief(root,api,fields,rand){
 const n=api.mobile?240:334,span=740,k=span/n
 const cliff=spires.slice()
 for(let i=0;i<128;i++){
   const a=i*2.4,r=158+rand()*234
   cliff.push([r*sin(a),r*cos(a),rand()*72+14,12+rand()*32])
 }
 // Use the same triangle interpolation in the flight bounds and the reef.
 const g=new T.PlaneGeometry(span,span,n,n).rotateX(Math.PI*.5)
 const attr=g.attributes.position
 for(let j=0;j<attr.count;j++){
   const x=attr.getX(j),z=attr.getZ(j)
   let f=sin(.129*x+.74*cos(.092*z))*4+cos(.081*z-.38*x)*1.5+sin(.071*z-.044*x)*5
   let a=0
   for(const [u,v,h,r] of cliff){
    let dx=(x-u),dz=(z-v)
    if(abs(dx)>r*2||abs(dz)>r*2)continue
    let d=Math.hypot(dx+2.8*sin(z*.18),dz+1.6*cos(x*.196))/r
    let slope=eased((1.51-d)*.84)
    a=max(a,h*slope*(.945+.055*sin(dx*.84+dz*.5)))
   }
   let y=291-a+f+1.4*sin(z*.64-.93*x)+1.18*(rand()-.5)
   y=max(183,y,237-1.5*max(0,abs(x)-28,abs(z+23)-28));attr.setY(j,y)
 }
 g.computeVertexNormals()
 const basalt=new T.ShaderMaterial({uniforms:{...fields,...cliffMaps},side:T.DoubleSide,
 vertexShader:`varying vec3 p,N;
 void main(){
   p=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:rockLight+`varying vec3 p,N;uniform sampler2D foam;uniform float clockSea;
 void main(){
   if(p.y>=256.)discard;
   vec2 uv=(p.xz*.66+p.y*vec2(.43,.34))*.017;
   vec4 a=texture2D(foam,uv*.27),b=texture2D(foam,uv*1.32+a.gb*.083),c=texture2D(foam,uv*6.5+b.ab*.037);
   float row=sin(p.y*2.3+a.g*13.+b.g*5.);
   vec3 n=normalize(N+.19*(b.rgb+c.gba-1.));
   vec3 bedrock=scannedCrag(p,n,.71);
   float v=pow(clamp(.22+.76*dot(n,vec3(-.52,-.58,.6)),0.,1.),2.);
   vec3 rock=mix(vec3(.005,.012,.029),vec3(.066,.179,.173),.19+a.g*.68);
   float algae=smoothstep(.52,.73,b.g+c.g*.3)*smoothstep(.09,.58,-n.y);
   rock=mix(rock,vec3(.095,.34,.221),algae)*(.5+2.45*bedrock);
   vec3 col=rock*(.6+.9*v)*(.54+.95*c.g+.35*row)*(.47+.59*b.b);
   col+=vec3(.012,.16,.27)*v;
   col+=vec3(.019,.39,.59)*pow(c.r,14.)*smoothstep(.54,.71,a.g);
   gl_FragColor=vec4(col,1.);
 }`})
 // Two sides of the same indexed reef. Limit the index to triangles which
 // touch solid rock. The vertex deformation above the tide matches physics.
 const base=[],idx=g.index.array
 for(let i=0;i<idx.length;i+=3){
   if(Math.min(attr.getY(idx[i]),attr.getY(idx[i+1]),attr.getY(idx[i+2]))<256)base.push(idx[i],idx[i+1],idx[i+2])
 }
 g.setIndex(base)
 const shelf=new T.Mesh(g,basalt);root.add(shelf);shelf.name='倒悬礁壁'
 const rim=new T.Mesh(g,new T.ShaderMaterial({
   uniforms:{...fields,...cliffMaps},side:T.DoubleSide,
   vertexShader:`varying vec3 wp,normalW;
   void main(){
     wp=position;wp.y=256.+(256.-position.y)*.106;
     normalW=normalize(vec3(normal.x,-9.434*normal.y,normal.z));
     gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:rockLight+`varying vec3 wp,normalW;uniform vec3 sunDir;uniform float clockSea,ascension,eclipse;uniform sampler2D foam;`+shroud+`
   void main(){
     if(wp.y<256.)discard;
     vec3 N=normalize(normalW);
     vec3 rock=scannedCrag(wp*1.68,N,.38);
     float moss=smoothstep(.46,.94,N.y)*smoothstep(.64,1.86,wp.y-256.);
     vec3 c=mix(rock*vec3(.53,.59,.74),vec3(.051,.151,.119)*(.65+2.*rock),moss);
     c*=vec3(.49,.51,.77)+vec3(1.29,.84,.51)*max(0.,dot(N,sunDir));
     float fringe=wp.y-256.-.11*sin(clockSea*2.+wp.x*.64+wp.z*.23);
     c+=vec3(.56,1.34,1.47)*(1.-smoothstep(.02,.34,fringe));
     float dist=distance(cameraPosition,wp);
     c=mix(c,vec3(.35,.41,.62),1.-exp(-.0035*dist));
     if(cameraPosition.y>268.){
       vec3 haze=astralClouds(normalize(wp-cameraPosition));
       c=mix(c,haze,max(.94*smoothstep(273.,410.,cameraPosition.y),smoothstep(223.,595.,dist)));
     }
     gl_FragColor=vec4(c,1.);
   }`}))
 root.add(rim);rim.name='天镜礁岸'
 api.reefVis=y=>{rim.visible=y>239;shelf.visible=y<256.16}
 function yAt(x,z){
  let u=(x+span/2)/k,v=(span/2-z)/k
  if(u<0||v<0||u>=n||v>=n)return 290
  const i=Math.floor(v)*(n+1)+Math.floor(u)
  u%=1;v%=1
  const b=attr.getY(i+n+1),c=attr.getY(i+1)
  return u+v<=1?attr.getY(i)*(1-u-v)+b*v+c*u:attr.getY(i+n+2)*(u+v-1)+b*(1-u)+c*(1-v)
 }
 return {yAt,rim}
}

// Batches for hand laid architectural details, lanterns and colonies of sea fans.
function workshop(parent,ruin=null){
 let piece=null
 const bins=new Map(),o=new T.Object3D(),yAxis=V(0,1,0)
 const shapes={
  beam:new T.BoxGeometry(),post:new T.CylinderGeometry(.49,.5,1,12),
  pearl:new T.SphereGeometry(.5,12,9),spire:new T.ConeGeometry(.5,1,10),
  roof:roofMesh(15,8,true),tile:roofMesh(12,7),
  branch:new T.CylinderGeometry(.30,.49,1,5,1,true),bud:new T.IcosahedronGeometry(.5,0),
  stone:new T.IcosahedronGeometry(.5,1),boulder:new T.IcosahedronGeometry(.5,2),rim:new T.TorusGeometry(.5,.021,6,76)
 }
 const bulk=shapes.boulder,rock=bulk.attributes.position
 for(let i=0;i<rock.count;i++){
   const x=rock.getX(i),y=rock.getY(i),z=rock.getZ(i),k=.93+.13*sin(x*11+z*9)+.09*sin(17*y+11*z)+.07*sin(33*y-7*x)
   rock.setXYZ(i,x*k,y*(.99+.11*cos(11*z+21*x)),z*k)
 }
 bulk.computeVertexNormals()
 const normal=new T.MeshStandardMaterial({roughness:.66,metalness:.24,side:T.DoubleSide,fog:false})
 const scales=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`varying vec2 q; varying vec3 tint;
   void main(){q=uv;tint=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 q; varying vec3 tint;
   void main(){
    float x=q.x*22.,y=q.y*17.;
    float roll=abs(fract(x)-.5);
    float grain=fract(sin(dot(floor(vec2(x,y)),vec2(15.38,7.11)))*383.53);
    float lip=smoothstep(.7,1.,fract(y+.1*cos(6.283*x)));
    float line=abs(cos(x*3.1415));
    float base=.58+.33*grain+.58*roll+.26*lip+.46*line*line;
    vec3 col=tint*(.46+.42*base)+vec3(.017,.04,.07)*base;
    col+=vec3(.16,.31,.32)*(1.-smoothstep(.01,.14,roll));
    col=mix(col,vec3(.88,.38,.093),.8*(1.-smoothstep(.023,.032,q.y)));
    gl_FragColor=vec4(col,1.);
   }`})
 const gravel=new T.ShaderMaterial({
  vertexShader:`varying vec3 pos,norm,shade;
   void main(){pos=vec3(instanceMatrix*vec4(position,1.));shade=instanceColor;norm=normalize(mat3(instanceMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`,
  fragmentShader:`varying vec3 pos,norm,shade;
   void main(){
    float p=sin(pos.x*3.+sin(pos.y*2.))*sin(pos.z*1.7+cos(pos.y*.81)*2.4);
    float cr=abs(sin(pos.y*3.51+sin(pos.x*2.)*1.02+p*.8));
    float lit=max(0.,dot(normalize(norm),vec3(.31,-.72,.56)));
    float fleck=smoothstep(.47,1.,p+.16*sin(pos.z*54.+pos.x*29.));
    gl_FragColor=vec4(shade*(.19+.24*cr+.16*p+.18*lit)+vec3(.17,.27,.14)*fleck,1.);
   }`})
 const glow=new T.MeshBasicMaterial({fog:false,side:T.DoubleSide})
 function add(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,bloom=0){
  const id=shape+(bloom?'*':'')
  if(!bins.has(id))bins.set(id,{shape,bloom,rows:[]})
  const bin=bins.get(id),rows=bin.rows
  if(piece)ruin.track(piece,bin,rows.length/2)
  o.position.set(x,y,z);o.scale.set(w,h,d)
  if(rx?.isQuaternion)o.quaternion.copy(rx);else o.rotation.set(rx,ry,rz,'YXZ')
  o.updateMatrix()
  rows.push(o.matrix.clone(),color(c).multiplyScalar(bloom||1))
 }
 function beam(a,b,w,c,shape='post',bloom=0){
   const d=b.clone().sub(a),h=d.length(),center=a.clone().lerp(b,.5)
   const q=new T.Quaternion().setFromUnitVectors(yAxis,d.normalize())
   add(shape,c,center.x,center.y,center.z,w,h+.04,w,q,0,0,bloom)
 }
 function build(){
  for(const bin of bins.values()){
    const {shape,bloom,rows}=bin
    const m=new T.InstancedMesh(shapes[shape],shape==='boulder'?gravel:shape==='roof'||shape==='tile'?scales:bloom?glow:normal,rows.length/2)
    for(let j=0;j<rows.length;j+=2){m.setMatrixAt(j/2,rows[j]);m.setColorAt(j/2,rows[j+1])}
    parent.add(m);bin.mesh=m;bin.rows=null
  }
  bins.clear()
 }
 return {add,beam,build,own(part){piece=part}}
}

function shrines(root,kit,yAt,api,rand,ruin){
 const {add,beam}=kit,brass=0xffbc66,cedar=0x672b28,stone=0x134454,tile=0x12404c
 function shrine(x,z,y,scale,n,theta){
  const end=5.1*n+3.92
  const box=api.box(x,z,11*scale,11*scale,y-end*scale,y+17*scale,theta)
  const h=ruin.tower(x,z,y,scale,n,theta,box)
  const part=(layer,weight)=>kit.own(ruin.section(h,layer,weight))
  part(-1,1.83)
  const place=(kind,c,dx,dy,dz,w,h,d,ry=0,b=0)=>add(kind,c,x+scale*(dx*cos(theta)+dz*sin(theta)),y-scale*dy,z+scale*(dz*cos(theta)-dx*sin(theta)),w*scale,h*scale,d*scale,PI,theta+ry,0,b)
  place('post',0x244655,0,-12,0,16,27,16)
  part(0,1.38)
  place('beam',stone,0,0,0,17,1.2,17)
  for(let layer=0;layer<n;layer++){
    let level=layer*5.1,s=1-.079*layer,a=6.4*s
    part(layer,1.19)
    place('beam',cedar,0,level+2,0,2*a-1,4.75,2*a-1)
    for(let side=0;side<4;side++){
     part(layer,.73)
     let angle=side*PI/2,si=sin(angle),co=cos(angle)
     const wall=(shape,hue,r,t,b,w,h,d,glow=0)=>place(shape,hue,co*r+si*b,level+t,co*b-si*r,w,h,d,angle,glow)
     wall('beam',0xf5a34a,0,2.3,a-.39,2*a-.64,2.44,.12,1.74)
     for(let j=0;j<=6;j++){
       let off=a*(j/3-1)
       wall('post',cedar,off,2.24,a,.38,4.53,.38)
       wall('post',brass,off,3.92,a,.49,.23,.49)
       wall('beam',0x0b2424,off,3.71,a+.24,.86,.29,1.13)
       if(j<6){
         for(let l=1;l<=3;l++)wall('beam',0x301b1d,off+a*l/12,2.3,a-.24,.074,2.54,.06)
       }
     }
     for(let t of [.91,1.54,3.31])wall('beam',0x332329,0,t,a-.21,2*a,.145,.09)
     wall('beam',stone,0,3.99,a,2*a+1,.28,1.53)
     wall('beam',brass,0,4.15,a+.65,2*a+1,.15,.12)
     wall('beam',brass,0,.34,a+1.07,a*2+2.42,.13,.15)
     part(layer,.51)
     const h=1.7+rand()*.9
     wall('post',brass,a+1.46,4.92+h*.5,a+1.49,.038,h,.038)
     wall('pearl',0xff6b26,a+1.46,5+h,a+1.49,.61,.93,.61,2.6)
     wall('post',brass,a+1.46,5.67+h,a+1.49,.061,.49,.061,1.52)
    }
    part(layer,1.25)
    place('beam',stone,0,level,0,a*2+2,.43,a*2+2)
    for(let j=0;j<2;j++){
      const r=2*a+3.7-j*.17
      place('roof',j?tile:brass,0,level+4.08+j*.16,0,r,layer===n-1?5.2:2.45,r)
    }
    for(let j=0;j<4;j++){
     part(layer,.74)
     let sx=j%2?1:-1,sz=j>1?1:-1
     const reach=a+1.78,rise=layer===n-1?5.2:2.45
     const ridge=(u)=>{const off=reach*(1.-u)
      return V(x+scale*off*(sx*cos(theta)+sz*sin(theta)),
        y-scale*(4.28+rise*(.44*u+.56*u*u+.295*(1.-u)**2+.08*u)),
        z+scale*off*(sz*cos(theta)-sx*sin(theta)))}
     for(let t=0;t<8;t++)beam(ridge(t/8),ridge((t+1)/8),scale*.17,brass,'post',.84)
     place('spire',brass,sx*(a+1.63),level+5.56,sz*(a+1.63),.43,1.43,.43)
    }
  }
  part(n,.86)
  place('spire',brass,0,end+2,0,1.3,5.97,1.3)
  for(let i=0;i<5;i++)place('pearl',brass,0,end+.76*i,0,1.73-i*.23,.46,1.73-i*.23)
  place('pearl',0xffc68c,0,end+4.91,0,.83,1.1,.83,0,2)
  kit.own(null)
 }
 // The central pavilion is built as a hollow, navigable palace in palace.js.
 for(let [x,z,s,n] of [[-42,-18,.86,3],[43,-22,.9,3],[-47,-85,1,4],[102,-61,.86,4],[-121,-104,1,4],[3,144,.72,2],[-74,159,.87,3]]){
   shrine(x,z,yAt(x,z)-1.48,s,n,rand()*.64)
 }
 for(let i=0;i<2;i++){
   const sign=i?1:-1
   for(let j=0;j<8;j++){
    const x=sign*(11+j*3.2),z=-16-2*sin(j*.5),y=239+2.7*sin(j/7*PI)
    add('beam',0x193538,x,y,z,3.64,1.2,5.2)
    add('tile',tile,x,y-4.86,z,4.27,2.46,7.87,PI,0,0)
    add('beam',brass,x,y-4.82,z,3.44,.17,7.86)
    for(let k of [-1,1]){
     add('post',cedar,x,y-2.27,z+k*2.23,.38,4.81,.38)
     add('beam',brass,x,y-1.42,z+k*2.23,3.66,.105,.11)
     for(let l=-2;l<=2;l++)add('post',cedar,x+l*.62,y-.95,z+k*2.23,.079,.85,.079)
     if(j%2)add('pearl',0xffaf51,x,y-4.3,z+k*2.65,.51,.98,.51,0,0,0,2.25)
     add('post',brass,x,y-.72,z+k*2.23,.47,.25,.47)
    }
   }
 }
}

function coral(kit,yAt,rand,api){
 const {add,beam}=kit,reds=[0xff442d,0xfa6d55,0xff9239,0xd63452,0xff6a55],blues=[0x23ffd1,0x61c3ff,0xb2a8ff,0xff8fcb]
 function fan(x,y,z,h,angle,rare,depth){
  let pigment=color((rare?blues:reds)[Math.floor(rand()*(rare?4:5))])
  const dir=V(cos(angle),0,-sin(angle)),side=V(-dir.z,0,dir.x)
  function shoot(a,n,c,len,thick){
   let b=a.clone().addScaledVector(dir,len*sin(c)).addScaledVector(side,len*(rand()-.5)*.63)
   b.y-=len*cos(c)
   const shade=pigment.clone().lerp(color(0xffedb2),n<=1?.19*rand():0)
   beam(a,b,thick,shade,'branch',rare?1.38:1.24)
   if(n===0){
    if(rand()>.39)add('bud',rare?0x91ffff:0xffc276,b.x,b.y,b.z,.172,.31,.172,0,c,0,1.56)
    return
   }
   shoot(b,n-1,c*.89+.17+rand()*.69,len*(.64+rand()*.19),thick*.67)
   shoot(b,n-1,c*.89-.18-rand()*.66,len*(.71+rand()*.21),thick*.71)
  }
  shoot(V(x,y,z),depth,(rand()-.5)*1.6,h*.33,h*.083)
 }
 let row=0
 for(const [x,z,h,r] of spires){
  if(row++===0)continue
  const detail=abs(x)<92&&abs(z)<92
  for(let j=0;j<(detail?22:7);j++){
   const a=j*2.39,r0=r*(.13+.59*rand()),xx=x+r0*sin(a),zz=z+r0*cos(a)
   const y=yAt(xx,zz),w=2.1+rand()*4
   add('boulder',rand()>.5?0x4b9f89:0x336572,xx,y+.72,zz,w*1.44,w*1.2,w,.8*a,rand(),a)
   if(j%2){
     const size=2.8+rand()*5.6,rare=rand()<.41
     fan(xx,y-.68,zz,size,a,rare,detail&&!api.mobile?5:4)
     if(detail)for(let k of [-1,1])fan(xx+k*.4,y-.64,zz,size*(.66+rand()*.23),a+k*.48,rare,api.mobile?3:4)
   }
   for(let i=0;i<(detail?6:2);i++){
    let phi=TAU*rand(),rad=rand()*1.92+.4,ww=.43+1.47*rand()
    let u=xx+rad*cos(phi),v=zz+rad*sin(phi),yy=yAt(u,v)
    const hue=[0x26a28a,0xeb6756,0xff9143,0xc552a8,0x38bcd3][i%5]
    add('stone',hue,u,yy-1.34,v,ww,ww*.41,ww,.26*rand(),rand(),.37,rand()*.38+.37)
    for(let k=0;k<3;k++){
      add('branch',k?0x46c493:hue,u+.17*k,yy-1.59,v,ww*.17,1.16*rand()+.72,ww*.19,PI+.3*rand(),phi,(k-1)*.46,.54)
    }
   }
  }
 }
}
function orb(root,kit,env,api,rand){
 const heart=V(0,195,-12),stamp={value:-100},u={...env.fields,started:stamp}
 const body=new T.Group();body.position.copy(heart);root.add(body)
 const bead=new T.Mesh(new T.SphereGeometry(2.18,64,40),new T.ShaderMaterial({
  uniforms:u,vertexShader:`varying vec3 world,nm;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;nm=normal;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
  fragmentShader:`uniform sampler2D foam; uniform float clockSea,started; varying vec3 world,nm;
    void main(){
     vec3 v=normalize(cameraPosition-world);
     float edge=pow(1.-max(0.,dot(nm,v)),2.);
     float t=clockSea*.023;
     vec2 q=nm.xy*.5+nm.z*.13;
     vec4 s=texture2D(foam,q*.29+t);
     float wave=texture2D(foam,q*.61+s.ag*.07-t).g;
     float bright=pow(1.-abs(.52-wave),8.);
     vec3 col=vec3(.018,.56,1.11)*(.29+.6*s.g+wave)+vec3(.65,1.19,1.21)*bright;
     col+=vec3(2.1,2.7,1.6)*edge+vec3(.14,.46,.33)*pow(max(0.,dot(v,nm)),7.);
     gl_FragColor=vec4(col+vec3(4.,2.,.3)*(1.-smoothstep(0.,12.,clockSea-started)),1.);
    }`}))
 body.add(bead)
 const ornament=new T.Group();body.add(ornament)
 const gems=workshop(ornament)
 for(let j=0;j<4;j++){
   const R=3.67+j*.276
   gems.add('rim',0xffc16d,0,0,0,2*R,2*R,1,j<2?0:.6,j<3?0:-.56,0,j%2?.88:1.93)
 }
 for(let i=0;i<84;i++){
   const a=i/84*TAU,w=i%7?.069:.204
   gems.add('beam',0xffdb8b,4.6*sin(a),4.6*cos(a),0,w,i%7?.27:.86,.091,0,0,-a,1.72)
   if(!(i%7))gems.add('bud',0x3dffe1,5.43*sin(a),5.43*cos(a),0,.46,.46,.46,0,0,a,2.4)
 }
 gems.build()
 // A shoal of gold lights radiates from the pearl when touched.
 const dust=new T.BufferGeometry()
 const coords=new Float32Array((api.mobile?1420:3150)*3)
 for(let j=0;j<coords.length;j++)coords[j]=rand()
 dust.setAttribute('position',new T.BufferAttribute(coords,3))
 const sparks=new T.Points(dust,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float clockSea,started; varying float fade;
  void main(){
    float age=clockSea-started,motion=1.-smoothstep(5.,12.,age);
    float a=position.x*6.283+clockSea*.24;
    float phase=fract(position.z+clockSea*.044);
    float spread=smoothstep(0.,5.,age)*motion;
    float r=2.39+pow(phase,3.)*4.83+spread*position.y*46.;
    vec3 q=vec3(r*sin(a),(phase-.5)*(11.+54.*spread),r*cos(a));
    q.y+=sin(a*3.+phase*8.+clockSea*.56)*motion*3.;
    vec4 p=modelViewMatrix*vec4(q,1.);
    fade=(.23+motion)*sin(phase*3.1415)*(.64+.36*sin(24.*position.y+clockSea*3.));
    gl_PointSize=clamp((2.+position.y*3.)*37./max(.1,-p.z),1.,24.);
    gl_Position=projectionMatrix*p;
  }`,
 fragmentShader:`varying float fade;
  void main(){float r=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(3.3,1.9,.51,r*r*fade);}`}))
 sparks.frustumCulled=false;body.add(sparks)
 return {heart,reset(){api.pearl=0;stamp.value=-100},get active(){return api.pearl>.025},update(t,p,say,play){
   ornament.rotation.z=.15*t;ornament.rotation.y=.43*sin(.32*t)
   body.position.y=heart.y+.65*sin(t*.94)
   api.pearl=1-eased((t-stamp.value-3)/10)
   if((p.z> -4.2||p.y<205)&&p.distanceTo(heart)<21&&t-stamp.value>13)
    return {label:'唤醒潮珠',action(){stamp.value=t;play('pearl',heart);say('潮珠亮起，向上游入海月宫',4.2)}}
 }}
}

export function makeReef(scene,api,env,vessel){
 const root=new T.Group();scene.add(root);root.name='瀚海 · 倒悬宫'
 let s=713526
 const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 const ruin=reefRuin(root,api)
 const {yAt,rim}=relief(root,api,env.fields,rand),kit=workshop(root,ruin)
 const garden=(x,z)=>Math.min(248,yAt(x,z))
 shrines(root,kit,garden,api,rand,ruin);coral(kit,garden,rand,api)
 const ruins=vessel.clone()
 ruins.traverse(m=>{
   if(m.isMesh){
     m.material=m.material.clone()
     m.material.fog=false;m.material.onBeforeCompile=()=>{}
     m.material.color?.multiply(new T.Color(.57,.85,.88))
     m.castShadow=m.receiveShadow=false
   }
 })
 ruins.scale.setScalar(2.54)
 ruins.position.set(-77,201,31);ruins.rotation.set(.31,1.28,-.43,'YXZ')
 root.add(ruins)
 const chainMat=new T.MeshStandardMaterial({color:0x857a53,metalness:.68,roughness:.46,fog:false})
 const links=new T.InstancedMesh(new T.TorusGeometry(.23,.056,5,10),chainMat,266)
 const link=new T.Object3D()
 let nLinks=0
 for(let k of [-1,1]){
   const start=V(-77+17*k,201-5*k,31+3*k)
   for(let j=0;j<133;j++){
     const r=j/132,d=sin(PI*r)
     link.position.copy(start).add(V(-9*d+11*r,j*.715,10*d-15*r))
     link.scale.set(1,1.98,1);link.rotation.set(.24*(1-r),j%2*PI*.5,.15*cos(r*6))
     if(link.position.y>Math.min(255,yAt(link.position.x,link.position.z)+1))break
     link.updateMatrix();links.setMatrixAt(nLinks++,link.matrix)
   }
 }
 links.count=nLinks;root.add(links)
 const pearl=orb(root,kit,env,api,rand)
 kit.build();ruin.finish();root.visible=false
 const deep=new T.Group();deep.name='月窟潮下'
 for(const obj of root.children.slice(2))deep.add(obj)
 root.add(deep)
 return {root,rim,yAt,pearl,ruin,reset:pearl.reset,
  district(p){return Math.hypot(p.x+77,p.z-31)<26?'沉帆冢':Math.hypot(p.x-73,p.z-22)<32?'珊瑚谷':Math.hypot(p.x,p.z+17)<42?'海月宫':'倒悬海'},
  update(t,dt,p,say,play){
    root.visible=p.y>140&&p.y<775
    api.reefVis(api.camera.position.y);deep.visible=api.camera.position.y<256
    if(!root.visible){api.pearl=0;return null}
    ruins.position.y=201+.29*sin(.43*t);ruins.rotation.z=-.43+.013*sin(.29*t)
    return pearl.update(t,p,say,play)
  }}
}
