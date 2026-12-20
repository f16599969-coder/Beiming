import * as T from 'three'
import {chestnut} from './heroFabric'

// Measurements are in head space. A small lookup of the actual imported face
// keeps the lash root and the rim of each eyelid on the moving skin.
function projection(g){
  const p=g.attributes.position.array,ids=g.index.array,tri=[]
  for(let i=0;i<ids.length;i+=3){
    const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2]
    if(p[a+1]<.082||p[a+1]>.15||p[a+2]>-.034)continue
    const x=p[a],y=p[a+1],z=p[a+2],u=p[b]-x,v=p[b+1]-y,w=p[c]-x,r=p[c+1]-y
    const det=u*r-v*w
    if(Math.abs(det)<1e-11)continue
    tri.push([x,y,z,r/det,-w/det,-v/det,u/det,p[b+2]-z,p[c+2]-z])
  }
  return (x,y)=>{
    let z=1
    for(let k=0;k<tri.length;k++){
      const f=tri[k],dx=x-f[0],dy=y-f[1]
      if(Math.abs(dx)>.019||Math.abs(dy)>.017)continue
      const u=dx*f[3]+dy*f[4],v=dx*f[5]+dy*f[6]
      if(u>=-.00001&&v>=-.00001&&u+v<1.00001)z=Math.min(z,f[2]+u*f[7]+v*f[8])
    }
    return z<0?z:-.071
  }
}
export function gaze(head,face,eyes,wind){
 const at=projection(face)
 const {abs,sin,cos,pow,PI}=Math,columns=32
 const vs=[],uv=[],ns=[],ids=[],shut=[],hair=[],tint=[],hover=[],triangles=[]
 let seed=182
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function rim(s,f){
   const t=f*2-1,x=(.03065+.01538*t)*s
   const y=.1057+.00109*t+.00058*cos(t*2.6)+s*.00024
   const peak=pow(Math.max(.00001,sin(f*PI)),.847)
   // The highest point of the lid is nasal to the pupil, the lowest
   // point of the waterline is temporal. Keep both corners on the face.
   const top=y+peak*(.00427-.00153*t),bottom=y-peak*(.00347+.00199*t)
   return [x,y,top,bottom,peak]
 }
 function stroke(a,b,c,w,col,change=0){
   const first=hair.length/3,rate=4
   for(let k=0;k<=rate;k++){
     const t=k/rate,l=1-t
     const x=l*l*a[0]+2*t*l*b[0]+t*t*c[0],y=l*l*a[1]+2*t*l*b[1]+t*t*c[1]
     const dx=l*(b[0]-a[0])+t*(c[0]-b[0]),dy=l*(b[1]-a[1])+t*(c[1]-b[1])
     const radius=w*(.19+.81*pow(l,.63))/Math.max(.00003,Math.hypot(dx,dy)),depth=at(x,y)-.00032-change*t*.0037
     for(const side of [-1,1]){
       hair.push(x+side*dy*radius,y-side*dx*radius,depth)
       tint.push(col*.98,col*.81,col*.84);hover.push(change)
     }
     if(k){const i=first+2*k;triangles.push(i-2,i-1,i,i,i-1,i+1)}
   }
 }
 for(const s of [-1,1]){
   const first=vs.length/3
   for(let i=0;i<=columns;i++){
     const f=i/columns,[x,y,top,bottom,peak]=rim(s,f)
     for(let j=0;j<=8;j++){
       const t=j/8,height=bottom+(top-bottom)*t
       const z=at(x,height)-.00028-.00153*peak*sin(PI*t)
       vs.push(x,height,z)
       ns.push(s*((f-.5)*1.12+.145),(t-.5)*.78,-.92)
       shut.push(bottom+.0007*peak,at(x,bottom+.0007*peak)-.00028)
       uv.push(f,t)
       const k=first+9*i+j
       if(i&&j){
         if(s>0)ids.push(k-10,k-9,k,k-10,k,k-1)
         else ids.push(k-10,k,k-9,k-10,k-1,k)
       }
     }
   }
   for(let i=0;i<49;i++){
     const f=.067+.918*(i+random()*.6)/49,[x,y,top,bot,peak]=rim(s,f)
     const len=.00062+.0016*f+.00085*random()
     stroke([x,top-.00014],[x+.00086*s,top+.00032],[x+s*(.0004+f*.00165),top+len*.64],.000155,.009,peak)
   }
   // Individual angled eyebrow fibres blend into the underlying painted brow.
   for(let j=0;j<168;j++){
     const f=random(),x=.0122+f*.0386
     const center=.1197+.0039*sin(2.54*f)+.00195*f+.00026*s
     const base=center+(random()-.63)*.0057*(1-f**3)
     const len=.0011+.0037*random()
     stroke([s*x,base],[s*(x+len*.46),base+.0011*(1-f)],[s*(x+len),base+.0034*(1-f)-.00277*f],.000097+.00010*random(),.006+random()*.022)
   }
 }
 function add(attr,indices,name,m){
    const g=new T.BufferGeometry()
    for(const [name,values,n] of attr)g.setAttribute(name,new T.Float32BufferAttribute(values,n))
    g.setIndex(indices)
    if(!g.attributes.normal)g.computeVertexNormals()
    const mesh=new T.Mesh(g,m);mesh.name=name;head.add(mesh);return mesh
 }
 const ink=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide})
 ink.customProgramCacheKey=()=>'brow-17'
 ink.onBeforeCompile=s=>{
   s.uniforms.eyePulse=eyes
   s.vertexShader='attribute float rootHeight; uniform float eyePulse;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.y-=.00687*rootHeight*eyePulse;
    transformed.z+=.00075*rootHeight*eyePulse;
   `)
 }
 add([['position',hair,3],['color',tint,3],['rootHeight',hover,1]],triangles,'黛眉 · 眼睫',ink)
 const cornea=new T.MeshStandardMaterial({map:chestnut,side:T.DoubleSide,roughness:.52})
 cornea.customProgramCacheKey=()=>'cornea-17'
 cornea.onBeforeCompile=s=>{
   s.uniforms.eyePulse=eyes;s.uniforms.gazeTime=wind
   s.vertexShader='attribute vec2 shut; varying vec3 initial;uniform float eyePulse;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    initial=position;
    transformed.yz=mix(position.yz,shut,eyePulse);
   `)
   s.fragmentShader='varying vec3 initial; uniform vec4 gazeTime; uniform float eyePulse;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     float u=vMapUv.x,v=vMapUv.y,t=gazeTime.x;
     if(eyePulse>.85)discard;
     float blink=1.-eyePulse;
     vec2 slip=vec2(.00057*sin(t*1.61)+.00054*tanh(8.*sin(t*.87))+.00165*gazeTime.z,.00033*sin(.78*t)+.00067*gazeTime.w);
     vec2 pupil=(initial.xy-vec2(.0304*sign(initial.x),.10664)-slip)/.01805;
     pupil.y-=.308*eyePulse*v;
     float pupilR=length(pupil);
     float iris=1.-smoothstep(.289,.335,pupilR);
     vec3 wet=texture2D(map,clamp(pupil*(.617+.355*smoothstep(.067,.306,pupilR))+.5,.003,.997)).rgb;
     float ao=(.35+.47*sin(v*3.14159))*(.47+.53*sin(u*3.14159));
     float edge=smoothstep(.028,.135,v)*(1.-smoothstep(.775,.948-.047*u,v));
     float corners=1.-smoothstep(.005,.186,min(u,1.-u));
     vec3 sclera=mix(vec3(.285,.291,.333),vec3(.33,.113,.085),corners);
     float amber=smoothstep(.093,.166,pupilR)*(1.-smoothstep(.238,.3,pupilR));
     vec3 irisColor=wet*vec3(.787,.739,.684)*(.842-.48*pupil.y)+amber*vec3(.032,.014,.006);
     vec3 pigment=mix(sclera,irisColor,iris);
     pigment*=ao*(1.-.78*smoothstep(.37,.93,v));
     float limbus=1.-smoothstep(.001,.051,abs(.29-pupilR));
     pigment*=1.-.51*limbus;
     vec3 margin=mix(vec3(.245,.115,.087),vec3(.014,.004,.005),smoothstep(.12,.67,v));
     diffuseColor.rgb=mix(margin,pigment,edge);
     vec2 pin=pupil+vec2(.119,-.092);
     float glint=(1.-smoothstep(.006,.047,length(pin)))*blink;
     glint+=.14*(1.-smoothstep(.002,.018,length(pin+vec2(-.192,.144))))*blink;
     glint+=.086*(1.-smoothstep(.0,.056,abs(v-.082)))*sin(u*3.14159)*blink;
    `).replace('#include <opaque_fragment>',`
      outgoingLight=mix(.68*outgoingLight,.33*outgoingLight+diffuseColor.rgb*.5,iris);
      outgoingLight+=vec3(.012,.013,.017)*edge*(1.-iris);
      outgoingLight*=vec3(.95,.966,1.025)/(1.+outgoingLight*.64);
      outgoingLight+=vec3(.91,1.,1.08)*glint*.91;
      #include <opaque_fragment>
    `)
 }
 add([['position',vs,3],['uv',uv,2],['normal',ns,3],['shut',shut,2]],ids,'眸光 · 栗色角膜',cornea)
}
