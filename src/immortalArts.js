import * as T from 'three'

const {sin,cos,PI,max,min,pow}=Math,TAU=PI*2
const vec=()=>new T.Vector3()
const clamp=x=>min(1,max(0,x)),sm=x=>(x=clamp(x),x*x*(3-2*x))
const lightning=[.48,.97,1.52]

// Shared procedural geometry and GPU batches for the companion melee moves.
export {sequence,shape,batch,grainMap}

function sequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Two seamless bands of noise shared by the cloud, ink and dust shaders.
let cachedInk
function grainMap(){
  if(cachedInk)return cachedInk
  const size=128,rnd=sequence(512414)
  const bytes=new Uint8ClampedArray(size*size*4),field=new Float32Array(size*size)
  for(let n=4;n<=size;n*=2){
    const grid=Float32Array.from({length:n*n},()=>rnd()-.5)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const xx=x*n/size,yy=y*n/size,i=xx|0,j=yy|0,a=sm(xx-i),b=sm(yy-j)
      const l=(i+1)%n,u=((j+1)%n)*n,k=y*size+x
      const v=(grid[j*n+i]*(1-a)+grid[j*n+l]*a)*(1-b)+(grid[u+i]*(1-a)+grid[u+l]*a)*b
      field[k]+=v*pow(4/n,.71)
      if(n===16)bytes[k*4+1]=128+field[k]*177
      if(n===32)bytes[k*4+2]=128+v*255
      if(n===size){bytes[k*4]=128+field[k]*192;bytes[k*4+3]=rnd()*255}
    }
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return cachedInk=map
}

function shape(){
  const vertices=[],attrs=[],index=[]
  function grid(n,m,fn){
    const base=vertices.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [pos,a]=fn(i/n,j/m,i,j)
      vertices.push(...pos);attrs.push(...a)
      if(i<n&&j<m){
        const l=base+i*(m+1)+j,r=l+m+1
        index.push(l,r,l+1,l+1,r,r+1)
      }
    }
  }
  function quad(p,q,r,s,color){
    const a=vertices.length/3
    vertices.push(...p,...q,...r,...s);attrs.push(...color,...color,...color,...color)
    index.push(a,a+1,a+2,a,a+2,a+3)
  }
  function geo(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('info',new T.Float32BufferAttribute(attrs,4))
    g.setIndex(index)
    return g
  }
  return {grid,quad,geo}
}

const common=`
uniform float clockFX;
uniform float pileup;
uniform sampler2D ink;
const float TAU=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float glow(float x,float s){return 1./(1.+sq(s*x));}
varying vec4 v;
varying vec4 state;
`
const vs=common+`
attribute vec4 info,fx;
vec3 wp(vec3 p){return (instanceMatrix*vec4(p,1.)).xyz;}
vec3 face(vec2 offset){return vec3(vec4(offset,0.,0.)*viewMatrix);}
void place(vec3 p,vec4 a){
  state=fx;v=a;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`
const fs=common+`
// Light emission and pigment are independent. Only the latter attenuates
// the bright background. Fade very close geometry before crossing the eye.
void paint(vec3 pigment,float opacity,vec3 light,float fade){
  float w=sat(fade)*smoothstep(.76,2.68,1./gl_FragCoord.w);
  gl_FragColor=vec4((pigment*sat(opacity)+light*pileup)*w,sat(opacity)*w);
}
vec3 fire(float type){
  if(type>5.5)return vec3(2.,.042,.023);
  if(type>4.5)return vec3(1.85,.71,.043);
  if(type>3.5)return vec3(.21,.92,1.65);
  return vec3(.036,1.18,.946);
}
`

// One geometry per family, one instance for an entire attack. No draw
// calls from inactive spells and no live shader compilation on each cast.
function batch(root,name,geo,uniforms,order,vertex,fragment,solid=false){
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,pileup:{value:1}},vertexShader:vs+vertex,fragmentShader:fs+fragment,
    transparent:true,depthWrite:solid,forceSinglePass:true,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor
  })
  const mesh=new T.InstancedMesh(geo,material,64)
  const fx=new T.InstancedBufferAttribute(new Float32Array(64*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('fx',fx)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
  mesh.visible=false;mesh.name=name;mesh.renderOrder=order
  root.add(mesh)
  const matrix=new T.Matrix4(),scale=vec()
  let ceiling=64
  return {
    clear(limit=64){mesh.count=0;mesh.visible=false;ceiling=limit},
    put(pos,q,size,x,y,z,w,height=size){
      if(mesh.count>=ceiling)return
      matrix.compose(pos,q,scale.set(size,height,size))
      mesh.setMatrixAt(mesh.count,matrix)
      fx.setXYZW(mesh.count++,x,y,z,w)
    },
    finish(){
      mesh.visible=mesh.count>0
      if(mesh.visible){
        // The brightest filaments may overlap during a held input. The
        // silhouette's pigment remains dense while light falls off by batch.
        material.uniforms.pileup.value=solid?1:1/Math.pow(1+.48*(mesh.count-1),.93)
        mesh.instanceMatrix.needsUpdate=fx.needsUpdate=true
      }
    }
  }
}

export function makeImmortalArts(group,api){
  const root=new T.Group()
  root.name='天书 · 四式';group.add(root)
  const lite=api.mobile,uniforms={clockFX:{value:0},ink:{value:grainMap()}}
  const slash=makeSlash(root,uniforms,lite),ribbon=makeRibbon(root,uniforms,lite)
  const storm=makeStorm(root,uniforms,lite),thunder=makeBolt(root,uniforms,lite)
  const blade=makeBlade(root,uniforms,lite),sigil=makeGate(root,uniforms,lite)
  const burst=makeBurst(root,uniforms,lite),wave=makeWave(root,uniforms,lite)
  const flare=makeFlare(root,uniforms,lite),crown=makeCrown(root,uniforms,lite)
  const channel=makeInvocation(root,uniforms,lite),burst2=makeRupture(root,uniforms,lite)
  const groups=[slash,ribbon,storm,thunder,blade,sigil,burst,wave,flare,crown,channel,burst2]
  const live=[],pool=[],up=new T.Vector3(0,1,0)
  const trailAxis=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2)
  const at=vec(),wing=vec(),rot=new T.Quaternion(),basis=new T.Matrix4(),rnd=sequence(93827)
  function reset(){
    while(live.length)pool.push(live.pop())
    for(const g of groups)g.clear()
    root.visible=false
  }
  function cast(type,origin,dest,duration){
    if(type<3||type>6)return
    // Bound sustained full-auto overdraw without interrupting release,
    // impact, or the red telegraph on incoming attacks.
    let active=0
    for(const entry of live)if(entry.type===type&&entry.show)active++
    const over=live.length>=48
    if(over){
      const recycle=live.findIndex(x=>!x.show)
      pool.push(live.splice(recycle<0?0:recycle,1)[0])
    }
    const e=pool.pop()||{
      a:vec(),b:vec(),axis:new T.Quaternion(),vertical:new T.Quaternion()
    }
    e.show=type===6||active<(lite?2:3)
    e.a.copy(origin);e.b.copy(dest)
    e.length=origin.distanceTo(dest)
    e.type=type;e.d=max(.01,duration);e.age=-1;e.phase=rnd()*TAU
    basis.lookAt(e.a,e.b,up)
    e.axis.setFromRotationMatrix(basis)
    e.vertical.setFromAxisAngle(up,Math.atan2(origin.x-dest.x,origin.z-dest.z))
    live.push(e)
  }
  function hit(e,age,size,index){
    if(age<0||age>.84)return
    rot.setFromAxisAngle(up,e.phase+index*2.4)
    const type=e.type
    if(type!==6&&age<.68)
      burst2.put(e.b,rot,size*(type===3?3.8:type===4?5.27:5.78),age/.68,type===3?0:type===4?2:1,e.phase,e.show?.81:.46)
    if(!e.show)return
    wave.put(e.b,rot,size,type,age,e.phase,index)
    burst.put(e.b,rot,size,type,age,e.phase,index)
    if(type!==6)flare.put(e.b,rot,size*1.24,type,age,e.phase,index)
  }
  function update(t,dt){
    if(!live.length){root.visible=false;return}
    uniforms.clockFX.value=t;root.visible=true
    for(const g of groups)g.clear(lite?4:7)
    ribbon.clear();channel.clear(lite?3:6)
    for(let i=live.length-1;i>=0;i--){
      const e=live[i]
      const a=e.age=e.age<0?0:e.age+dt,d=e.d
      let end=d+.84
      if(a<.49&&e.type!==6&&e.length>1.68)channel.put(e.a,e.axis,1,a,e.type,e.length,e.phase)
      if(e.type===3||e.type===6){
        const f=min(1,a/d),fade=1-sm((a-d)/.21)
        at.lerpVectors(e.a,e.b,f)
        if(a<d+.21){
          const span=min(e.length*f+.22,e.type===3?5.6:11.8)
          if(e.type===3){
            slash.put(at,e.axis,1,span,sm(f*5),e.phase,fade)
            // Spray thrown from the two ends of the crescent.
            if(e.show&&a<d){
              const width=(1.33+5.32*sm(f*5))*min(1,span*.57+.21)
              rot.copy(e.axis).multiply(trailAxis)
              for(let sign=-1;sign<=1;sign+=2){
                wing.set(sign*width*.89,(sign*1.03+.33)*min(1,span*.57),span*.55).applyQuaternion(e.axis).add(at)
                flare.put(wing,rot,.39*sm(f*6),3,.098+.071*f,e.phase,1)
              }
            }
          }
          else ribbon.put(at,e.axis,1,span,a,e.phase,fade)
        }
        hit(e,a-d,e.type===3?.87:.46,0)
      }else if(e.type===4){
        const life=sm(a/.34)*(1-sm((a-1.53)/.49))
        const height=12.2+4.1*sm(e.length/41)
        let flash=0
        for(let k=0;k<3;k++){
          const when=a-lightning[k]
          if((e.show||k===0)&&when>=-.093&&when<.365){
            const intensity=(1-sm((when-.024)/.304))*(.66+.34*sqCos(when*33))
            flash=max(flash,intensity*sm((when+.09)/.09))
            rot.setFromAxisAngle(up,e.phase+k*2.42)
            thunder.put(e.b,rot,1,when,height,k,intensity)
          }
          hit(e,when,1.61,k)
        }
        if(e.show&&life>.001){
          storm.put(e.b,e.vertical,1,height,a,flash,life)
          crown.put(e.b,e.vertical,1,4,a,height,life*(.54+.43*flash))
          sigil.put(e.b,e.vertical,1,4,a,flash,life)
        }
        end=2.36
      }else{
        const height=9.8+8.6*sm(e.length/45)
        const charge=sm(a/.38),drop=pow(clamp((a-.82)/.43),2.95)
        const fade=1-sm((a-1.49)/.38)
        const lift=height*(.52+.49*(1-charge)+.12*sm((a-.35)/.52))*(1-drop)
        at.copy(e.b);at.y+=lift
        const size=height*(.64+.36*charge)
        if(e.show&&fade>.001){
          blade.put(at,e.vertical,size,charge,drop,a,fade)
          crown.put(e.b,e.vertical,1,5,a,height,fade*charge)
          sigil.put(e.b,e.vertical,1,5,a,height,fade*charge)
        }
        hit(e,a-1.25,2.47,3)
        end=2.09
      }
      if(a>end){pool.push(e);live.splice(i,1)}
    }
    for(const g of groups)g.finish()
  }
  reset()
  return {cast,update,reset,cancelEnemy(){
    for(let i=live.length-1;i>=0;i--)if(live[i].type===6)pool.push(live.splice(i,1)[0])
  }}
}
function sqCos(t){const a=cos(t);return a*a}

// The leading arc is a wide, tilted sheet. Smaller cuts follow its outer
// curve, breaking up into ink flecks at the dry end of the brush stroke.
function makeSlash(root,u,lite){
  const s=shape(),rng=sequence(509)
  for(let j=0;j<(lite?4:7);j++){
    s.grid(lite?40:74,j?1:6,(x,y)=>[[2*x-1,y,j],[0,0,0,0]])
  }
  for(let j=0;j<(lite?61:121);j++){
    const seed=[2*rng()-1,rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,8],seed])
  }
  return batch(root,'横江 · 弦月墨锋',s.geo(),u,7,`
    void main(){
      float span=fx.x,width=(1.33+5.32*fx.y)*min(1.,span*.57+.21);
      float j=position.z,x=j>7.?info.x:position.x,h=position.y;
      float edge=sqrt(sat(1.-x*x));
      float bow=(1.-edge)*.97;
      float y=x*(.31+.82*fx.y)+.86*x*x-.07;
      float z=bow;
      if(j<.5){
        z+=edge*h*.59;
        y-=edge*h*(.47+.79*fx.y);
        y+=.042*h*sin(17.*x+clockFX*6.);
      }else if(j<7.5){
        float a=fx.z+10.*x+j*4.57+clockFX*7.;
        z+=edge*(.074*j+.069*sin(a));
        y+=edge*((.22+.061*j)*sin(3.25*x+j*2.5)-.12*j+(.043+.059*sin(a))*h);
      }else{
        float phase=fract(info.y+clockFX*.93);
        z+=edge*phase*.83+.038;
        y+=edge*((info.w-.5)*phase*3.52-.26)+h*.042;
        y-=position.x*.18*info.z;
        z+=position.x*.208*info.z;
        x+=position.x*(info.w-.5)*.082;
      }
      place(wp(vec3(x*width,y*min(1.,span*.57),z*span)),vec4(x,h,j,j>7.?position.x:edge));
    }`,`
    void main(){
      float x=v.x,h=v.y,j=v.z,edge=sat(1.-x*x);
      vec3 jade=vec3(.029,1.61,1.16),gold=vec3(2.51,1.19,.207),night=vec3(.001,.018,.021);
      float a=state.w*smoothstep(0.,.138,state.x);
      if(j<.5){
        vec2 st=vec2(x*.92-clockFX*.61,h*.49);
        vec4 pulp=texture2D(ink,st);
        float fringe=texture2D(ink,st*vec2(2.,5.3)+pulp.bg*.059).b;
        float thin=glow(h-.067,28.);
        float surge=glow(fract(x*3.+clockFX*3.)-.5,8.);
        thin+=.64*glow(h-.025,13.)*surge;
        float rim=glow(h-.165,17.);
        float bristle=(.29+.76*pulp.r)*(.33+.67*fringe);
        float dark=1.-smoothstep(.53,.97,h+.48*(.5-pulp.r));
        float glint=pow(sat(.5+.5*sin(h*88.+7.*pulp.g)),8.)*bristle;
        float end=smoothstep(.058,.95,edge);
        vec3 light=(gold*thin+vec3(.65,1.5,1.23)*rim+(.024+glint)*jade*dark);
        light+=jade*.43*glow(h-.27,9.)*bristle;
        paint(night,clamp(dark*1.07,0.,1.),light,a*end);
      }else if(j<7.5){
        float mask=sat(1.-sq(2.*h-1.));
        float light=.57+.43*sin(x*17.+j*3.+clockFX*12.);
        paint(night,.72*mask,mix(jade,gold,step(4.5,j))*mask*light,a*sqrt(edge));
      }else{
        float w=sat(1.-h*h)*(1.-v.w);
        paint(night,w,mix(gold,jade,step(.25,fract(12.*x)))*w*.92,a*edge);
      }
    }`)
}

function makeRibbon(root,u,lite){
  const s=shape()
  for(let j=0;j<(lite?3:5);j++)
    s.grid(lite?22:42,1,(x,y)=>[[x,y*2-1,j],[0,0,0,0]])
  s.grid(1,1,(x,y)=>[[2*x-1,2*y-1,6],[0,0,0,0]])
  return batch(root,'赤练 · 斩魄',s.geo(),u,7,`
    void main(){
      float f=position.x,h=position.y,j=position.z;
      vec3 p=wp(vec3(0.,0.,f*fx.x));
      if(j>5.)p=wp(vec3(0.))+face(position.xy*1.14);
      else{
        float a=fx.z+fx.y*11.+f*(6.9+j*.61)+j*2.44;
        float turn=smoothstep(.0,.21,f)*(1.-.69*f);
        float r=step(.5,j)*(.374+.143*j)*turn;
        vec2 wing=vec2(cos(a),sin(a))*r;
        float thickness=(j<.5?.21:.124)*(1.-.87*f);
        vec3 axis=instanceMatrix[2].xyz;
        vec3 side=normalize(cross(axis,cameraPosition-p)+.00001);
        p=wp(vec3(wing,f*fx.x))+side*h*thickness;
      }
      place(p,vec4(position,0.));
    }`,`
    void main(){
      float f=v.x,h=v.y;
      float a=state.w;
      vec3 red=vec3(1.8,.011,.013);
      if(v.z>5.){
        float r=length(v.xy);
        float core=glow(r,13.);
        float crossfire=glow(h+.19*f,53.)+.48*glow(f-.17*h,61.);
        vec3 light=red*(.57*glow(r,3.7)+1.49*crossfire)+vec3(3.89,1.45,.47)*core;
        paint(vec3(.091,.001,.006),.8*glow(r,4.),light,a*(1.-smoothstep(.12,1.,r)));
      }else{
        float edge=sat(1.-h*h);
        float rim=glow(h+.45,6.);
        float fireLine=glow(h-.23,7.);
        vec3 light=v.z<.5?red*(.28+rim)+vec3(2.6,1.1,.18)*fireLine:
          red*(.29+.68*rim)*(.76+.24*sin(42.*f+v.z));
        paint(vec3(.036,.001,.012),edge*.94,light*edge,a*pow(sat(1.-f),.87));
      }
    }`)
}

// The storm is a rotating, scalloped funnel above the target. A few soft
// lobes around its edge break up the silhouette when viewed horizontally.
function makeStorm(root,u,lite){
  const s=shape()
  s.grid(lite?12:18,lite?42:72,(r,x)=>{
    const a=x*TAU
    return [[r*cos(a),r,r*sin(a)],[0,r,x,0]]
  })
  const count=lite?9:15
  for(let j=0;j<count;j++){
    const a=j*TAU/count
    s.grid(1,1,(x,y)=>[[2*x-1,2*y-1,0],[1,a,cos(13*a),sin(a*4)]])
  }
  return batch(root,'九霄 · 雷眼',s.geo(),u,5,`
    void main(){
      float time=fx.y,h=fx.x;
      float scale=.4+.6*smoothstep(0.,.45,time);
      float k=.36*time;
      if(info.x<.5){
        float r=position.y,a=info.z*TAU;
        float f=sin(a*5.+k+r*5.)+.68*cos(9.*a-k-r*2.);
        float y=h-.46-2.67*(1.-r)*(1.-r)+f*r*.72;
        vec2 xz=position.xz*(10.61+.87*f)*scale;
        place(wp(vec3(xz.x,y,xz.y)),vec4(position.xz,r,0.));
      }else{
        float a=info.y+k*.63;
        float radius=(7.4+info.z*1.65)*scale;
        vec3 c=wp(vec3(radius*cos(a),h+info.w*.83,radius*sin(a)));
        vec2 uv=position.xy;
        place(c+face(uv*vec2(5.54,3.18)*(1.+info.w*.25)*scale),vec4(uv,info.y,1.));
      }
    }`,`
    void main(){
      float t=state.y;
      float l=length(v.xy);
      vec2 q=v.xy;
      float spin=t*.47-2.16*l+.16*sin(6.*l-t);
      if(v.w<.5)q=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q;
      else q=q*.81+v.z*.31;
      vec4 first=texture2D(ink,q*.53+vec2(t*.074,-t*.04));
      vec4 fine=texture2D(ink,q*1.18+.13*first.gb+vec2(-.047*t,0.));
      float vapor=.54*first.g+.35*fine.r+.11*first.b;
      float edge=(1.-smoothstep(.45,1.,l+.43*(.5-vapor)))*(1.-smoothstep(.84,.993,l));
      float a=edge*(.91+.09*smoothstep(.05,.66,vapor));
      float fold=glow(vapor-.47,16.);
      vec3 cold=mix(vec3(.001,.003,.018),vec3(.035,.071,.099),smoothstep(.31,.78,vapor));
      vec3 sky=vec3(.031,.14,.2)*max(0.,vapor-.39);
      float glowCloud=state.z*(.04+.43*fold);
      if(v.w<.5){
        float rim=glow(v.z-.25-.095*first.g,24.);
        sky+=vec3(.054,.51,.72)*(rim*.73+.36*fold+.32*glow(l,6.));
        sky+=vec3(1.56,.67,.081)*rim*glow(vapor-.41,9.);
        glowCloud+=state.z*glow(l,4.)*2.4;
      }else {a*=.88;glowCloud*=.36+sq(vapor);sky*=.57;}
      vec3 light=sky+vec3(.13,.59,.94)*glowCloud;
      paint(cold,a,light*a,state.w);
    }`)
}

function makeBolt(root,u,lite){
  const s=shape(),random=sequence(35211)
  function arc(start,end,n,bend,width,kind){
    const points=[start]
    points[n]=end
    function split(i,j,r){
      if(i+1>=j)return
      const m=(i+j)>>1,a=points[i],b=points[j]
      points[m]=[(a[0]+b[0])*.5+(random()-.5)*r,
        (a[1]+b[1])*.5+(random()-.5)*r*.018,(a[2]+b[2])*.5+(random()-.5)*r]
      split(i,m,r*.62);split(m,j,r*.62)
    }
    split(0,n,bend)
    const seed=TAU*random()
    s.grid(n,1,(f,y,i)=>[points[i],[2*y-1,width*(kind===0?1:.25+.75*(1-f)),kind,seed]])
    return points
  }
  const n=lite?32:64
  const spine=arc([0,0,0],[.78,1.01,-.62],n,3.26,.88,0)
  arc([0,0,0],[-.64,.91,.62],n,3.53,.38,1)
  for(let i=0;i<(lite?9:16);i++){
    const j=Math.floor(n*(.18+.74*random()))
    const a=spine[j],theta=i*2.4,len=2.05+random()*4.8
    const b=[a[0]+cos(theta)*len,max(.01,a[1]-.42*random()),a[2]+sin(theta)*len]
    const branch=arc(a,b,16,1.63+random(),.27+random()*.21,2)
    for(let k=0;k<(lite?1:2);k++){
      const base=branch[4+k*5]
      arc(base,[base[0]+cos(theta+k+1)*1.84,max(.007,base[1]-.122),base[2]+sin(theta-k-.73)*1.57],8,1.24,.17,3)
    }
  }
  return batch(root,'九霄 · 分霆',s.geo(),u,8,`
    void main(){
      float h=position.y,stage=fx.z;
      vec3 p=position;
      p.y=h*fx.y;
      vec2 shift=vec2(sin(h*12.+stage*3.),cos(h*14.+stage));
      p.xz+=shift*sin(h*3.14159)*.74;
      float w=info.y*(1.11+.56*fx.w)*(.9+.16*stage)*(.75+.25*sat(4.*(1.-h)));
      p=wp(p)+face(vec2(w*info.x,0.));
      place(p,vec4(info.x,h,info.z,info.w));
    }`,`
    void main(){
      float age=state.x,stage=state.z;
      float fall=smoothstep(-.086,-.005,age);
      float born=smoothstep(.955,1.01,v.y+fall);
      float a=state.w*born*(.76+.24*sin(v.w+clockFX*43.))*(1.-smoothstep(.84,1.016,v.y));
      if(v.z>1.5)a*=.41+.59*state.w;
      float edge=1.-smoothstep(.49,1.,abs(v.x));
      float core=glow(v.x,12.);
      vec3 rim=mix(vec3(.029,.51,1.94),vec3(2.37,.79,.041),step(.5,stage)*step(stage,1.5));
      if(stage>1.5&&v.z>1.)rim=vec3(1.69,.87,.118);
      vec3 light=rim*(.13*edge+glow(v.x,5.))+vec3(3.84,3.69,2.31)*core;
      paint(vec3(.001,.021,.086),.93*edge,light,a*edge);
    }`)
}

// Diamond-section blade, gilded swallow guard, suspended jade seal and
// raised metal collars. The entire descending sword is a single mesh.
function makeBlade(root,u,lite){
  const {quad,geo}=shape()
  const dark=[.001,.016,.023,.0],jade=[.005,.123,.139,.08],aqua=[.117,.83,.71,.56]
  const bronze=[.36,.105,.009,0],gold=[1.34,.6,.086,.24],silver=[.48,.63,.63,.082]
  const edge=[1.43,.87,.28,.84],green=[.039,.67,.58,-1]
  const row=[[0,0,0],[.173,.061,.017],[.568,.069,.022],[.632,.079,.025],[.706,.063,.024]]
  const facet=[[0,1,dark],[.24,.95,gold],[.285,.91,jade],[.54,.71,aqua],[.595,.68,silver],[.84,.37,edge],[1,0]]
  for(let side of [-1,1])for(let face of [-1,1]){
    const pt=(i,j)=>[side*row[i][1]*facet[j][0],row[i][0],face*row[i][2]*facet[j][1]]
    for(let i=0;i<row.length-1;i++)for(let j=0;j<facet.length-1;j++){
      quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),facet[j][2])
    }
    function wing(form){
      const point=(i,f)=>[side*form[i][0],form[i][1]+form[i][2]*f,face*(.012+.013*(1-Math.abs(f)))]
      for(let j=1;j<form.length;j++){
        const stripe=(a,b,col)=>quad(point(j-1,a),point(j,a),point(j,b),point(j-1,b),col)
        stripe(-1,-.61,edge);stripe(-.61,.15,jade);stripe(.15,.78,bronze);stripe(.78,1,gold)
        const reverse=i=>[side*form[i][0],form[i][1]+face*form[i][2],-face*.012]
        quad(point(j-1,face),point(j,face),reverse(j),reverse(j-1),gold)
      }
    }
    wing([[0,.691,.048],[.064,.697,.041],[.127,.713,.036],[.174,.708,.022],[.221,.674,.01],[.24,.637,0]])
    wing([[.043,.658,.021],[.104,.654,.019],[.143,.631,.014],[.176,.581,0]])
    wing([[.036,.734,.02],[.103,.747,.017],[.144,.784,.013],[.16,.829,0]])
    if(face>0){
      // Gold-edged streamers attached to the wing tips.
      const ribbon=(k,b)=>[side*(.196+.13*k+.014*b),.68-.367*k,0.]
      const steps=lite?11:23
      for(let i=0;i<steps;i++){
        const x=i/steps,y=(i+1)/steps
        quad(ribbon(x,-1),ribbon(x,.68),ribbon(y,.68),ribbon(y,-1),[.52,.013,.004,-2])
        quad(ribbon(x,.68),ribbon(x,1),ribbon(y,1),ribbon(y,.68),[1.3,.51,.032,-2])
      }
    }
    const q=(x,y,z)=>[x*side,y,z*face]
    quad(q(0,.529,.028),q(.072,.685,.03),q(0,.811,.03),q(0,.68,.081),gold)
    quad(q(0,.584,.051),q(.051,.683,.054),q(0,.773,.055),q(0,.684,.096),green)
    for(let i=0;i<7;i++){
      const y=.241+.041*i
      quad(q(.025,y,.018),q(.037,y+.021,.016),q(.036,y+.028,.016),q(.025,y+.009,.018),gold)
    }
  }
  const rings=[[.716,.046,gold],[.774,.026,bronze],[.789,.037,edge],[.804,.024,jade]]
  for(let i=0;i<8;i++){
    const y=.814+i*.018
    rings.push([y,.023,dark],[y+.005,.024,gold],[y+.012,.023,jade])
  }
  rings.push([.967,.028,gold],[.987,.043,bronze],[1.004,.036,gold],[1.035,.018,aqua],[1.051,0,gold])
  const n=lite?8:14
  const point=(j,i)=>[cos(TAU*i/n)*rings[j][1],rings[j][0],sin(TAU*i/n)*rings[j][1]]
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++)
    quad(point(j-1,i),point(j,i),point(j,i+1),point(j-1,i+1),rings[j-1][2])
  const g=geo();g.computeVertexNormals()
  return batch(root,'镇岳 · 天阙重剑',g,u,6,`
    varying vec3 localPoint,N,world;
    void main(){
      vec3 p=position;
      if(info.w< -1.5){
        float h=(.68-p.y)/.367;
        float turn=fx.z*6.-h*9.+p.x*4.;
        p.x+=h*(.081*sin(turn)+.11*sin(.61*turn));
        p.z+=h*.14*cos(turn);
        p.y+=h*(.062*cos(turn*.71)+fx.y*.39);
      }
      world=wp(p);localPoint=position;
      N=normalize(mat3(instanceMatrix)*normal+.000001);
      place(world,info);
    }`,`
    varying vec3 localPoint,N,world;
    void main(){
      float age=state.z,drop=state.y;
      vec3 p=localPoint;
      vec3 eye=normalize(cameraPosition-world);
      vec3 sun=normalize(vec3(-.37,.72,.59));
      vec3 n=normalize(N+.000001);
      float rim=pow(sat(1.-abs(dot(eye,n))),3.);
      float spec=pow(sat(abs(dot(normalize(eye+sun),n))),24.);
      vec4 grain=texture2D(ink,p.xy*vec2(7.,1.13));
      float lines=abs(fract(p.y*23.)-.5);
      float x=abs(p.x)*32.;
      float seal=glow(lines+.91*x-.37,27.)+glow(x-.048,83.)*.68;
      seal*=smoothstep(.146,.21,p.y)*(1.-smoothstep(.51,.58,p.y));
      float streak=glow(p.y-fract(age*.86),12.);
      vec3 shine=vec3(2.31,1.04,.153);
      vec3 col=v.rgb*(.51+.32*grain.r+.41*abs(dot(sun,n)))+spec*vec3(1.25,.87,.47);
      vec3 light=shine*(max(0.,v.w)*(.45+.79*streak)+.14*rim+1.57*seal);
      if(v.w<0.)light=vec3(.009,.54,.51)*(.41+.41*grain.b+1.15*streak);
      if(v.w< -1.5)light=v.rgb*.27;
      float sweep=sat(1.26*state.x-.19*(1.-p.y));
      float dis=state.w*1.32-.49*grain.r-.21*p.y;
      float fade=sweep*smoothstep(.02,.19,dis);
      if(fade<.06||1./gl_FragCoord.w<.83)discard;
      light+=shine*(glow(dis-.14,28.)+glow(age-1.25,23.)*.51);
      paint(col,1.,light,fade);
    }`,true)
}

function makeGate(root,u,lite){
  const s=shape()
  // Lattice, concentric seals, then narrow ascending streaks.
  s.grid(1,1,(x,y)=>[[x*2-1,y*2-1,2],[0,0,0,0]])
  s.grid(1,1,(x,y)=>[[x*2-1,y*2-1,0],[0,0,0,0]])
  const count=lite?18:36
  for(let i=0;i<count;i++){
    const a=TAU*i/count
    s.grid(4,1,(x,y)=>[[x,y*2-1,1],[a,sin(27.*a),cos(7.*a),0]])
  }
  return batch(root,'天枢 · 引灵',s.geo(),u,7,`
    void main(){
      float t=fx.y,giant=step(4.5,fx.x),form=smoothstep(0.,.38,t);
      if(position.z>1.5){
        if(giant<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        float f=pow(sat((t-.82)/.43),2.95);
        float height=fx.z;
        float base=(.52+.49*(1.-form)+.12*smoothstep(.35,.87,t))*(1.-f);
        vec2 dial=position.xy*(.078+.282*form);
        place(wp(vec3(dial.x,base+.685+dial.y,-.126)*height),vec4(position.xy,0.,2.));
      }else if(position.z<.5){
        vec2 p=position.xy*(3.4+giant*2.62)*(.49+.51*form);
        place(wp(vec3(p.x,.083,p.y)),vec4(position.xy,0.,0.));
      }else{
        float h=position.x;
        float phase=fract(t*(.43+.17*info.z)+info.x/TAU*5.+info.y*.24);
        float f=h*.19+phase*.81;
        float a=info.x+f*.54+t*.34;
        float r=(1.+info.y*.52)*mix(1.71,2.77,giant);
        vec3 p=vec3(sin(a)*r,15.*f,cos(a)*r);
        vec3 world=wp(p)+face(vec2(position.y*(.026+.031*giant),0.));
        place(world,vec4(h,position.y,f,1.));
      }
    }`,`
    void main(){
      float radius=length(v.xy),a=atan(v.y,v.x)+state.y*.92;
      vec3 color=fire(state.x);
      float power=state.x>4.5?smoothstep(.81,1.25,state.y):state.z;
      if(v.w>1.5){
        float r=radius;
        float f=abs(fract((a-state.y*.37)*12./TAU)-.5);
        float petal=glow(r-.579-.149*cos(12.*a-state.y*4.44),69.);
        float wing=glow(abs(r-.787)+f*.29-.103,98.);
        float circle=glow(r-.898,88.)+.47*glow(r-.93,119.)+glow(r-.381,97.);
        float star=glow(r-.271-.081*cos(6.*a),126.);
        float tick=pow(sat(.5+.5*cos(72.*a)),5.)*glow(r-.839,37.);
        float a1=.79*wing+.72*circle+.64*tick;
        vec3 light=vec3(.029,.96,.81)*(star+.76*petal)+color*a1;
        float fade=state.w*(1.-smoothstep(.94,1.,r))*(1.-smoothstep(1.09,1.38,state.y));
        paint(vec3(.002,.018,.028),.84+sat(.15*a1),light,fade);
      }else if(v.w<.5){
        float r=radius;
        float arc=glow(r-.831,98.)+glow(r-.864,159.);
        float d=abs(fract(a*8./TAU)-.5);
        float points=glow(d*.37+abs(r-.681)-.12,134.);
        float rays=pow(sat(.5+.5*cos(96.*a)),7.)*glow(r-.914,46.);
        float knot=glow(r-.47-.137*sin(4.*a),91.)+glow(r-.47+.137*sin(4.*a),91.);
        float mark=arc+points+.58*rays+.82*knot;
        paint(vec3(.004,.024,.033),sat(.12+mark),color*(mark+.31*power*glow(r-.69,5.)),
          state.w*(1.-smoothstep(.923,.983,r)));
      }else{
        float a=sin(v.x*3.14159)*sq(sin(v.z*3.14159))*(1.-sq(v.y));
        paint(vec3(.012,.027,.032),a*.47,color*a*(.48+power*.39),state.w);
      }
    }`)
}

// Rock fragments rotate about their individual axes, while sparks stretch
// along short sections of the same ballistic path.
function makeBurst(root,u,lite){
  const s=shape(),rng=sequence(71388)
  for(let i=0;i<(lite?37:72);i++){
    const params=[TAU*rng(),.17+rng()*.83,rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,2*y-1,4],params])
  }
  const rock=new T.OctahedronGeometry(1)
  const a=rock.attributes.position
  for(let i=0;i<(lite?13:27);i++){
    const params=[TAU*rng(),.09+rng()*.89,rng(),rng()]
    for(let j=0;j<a.count;j+=3){
      const p=k=>[a.getX(k),a.getY(k),a.getZ(k)]
      s.quad(p(j),p(j+1),p(j+2),p(j+2),params)
    }
  }
  return batch(root,'崩岩 · 流火',s.geo(),u,9,`
    varying vec3 world;
    void main(){
      float angle=info.x+fx.z;
      float rock=1.-step(2.,position.z);
      vec3 speed=vec3(cos(angle)*(.22+info.y),.21+.87*info.z,sin(angle)*(.22+info.y));
      speed*=mix(13.,6.36,rock);
      float age=max(.001,fx.y-position.x*(1.-rock)*(.032+.046*info.w));
      vec3 p=speed*(1.-exp(-age*2.63))*.38;
      p.y-=age*age*6.91;
      if(rock>.5){
        float phase=info.x+fx.y*(7.+14.*info.w);
        vec3 q=position*vec3(.87,.33+.66*info.z,.62);
        q.xy=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*q.xy;
        float k=(.055+.161*info.w)*(1.-smoothstep(.46,.82,age));
        k*=fx.x>4.5&&fx.x<5.5?1.:.38;
        p+=q*k*1.31;
        world=wp(p);
      }else{
        vec3 w=wp(p);
        vec3 side=normalize(cross(mat3(instanceMatrix)*(speed-vec3(0.,age*13.,0.)),cameraPosition-w)+.00001);
        world=w+side*position.y*(.019+.054*info.w)*(1.-position.x*.94);
      }
      place(world,vec4(position.xy,info.w,rock));
    }`,`
    varying vec3 world;
    void main(){
      float age=state.y;
      float fade=1.-smoothstep(.067,.36+.45*v.z,age);
      vec3 color=fire(state.x);
      if(v.w>.5){
        vec3 n=normalize(cross(dFdx(world),dFdy(world))+.00001);
        float k=max(0.,dot(n,normalize(vec3(.27,.86,.51))));
        vec3 col=vec3(.019,.026,.039)+vec3(.24,.161,.072)*k;
        paint(col,.99,color*(.02+exp(-age*9.))*(.25+k),fade);
      }else{
        float a=(1.-sq(v.y))*(1.-v.x*.69);
        vec3 light=mix(color,vec3(1.96,1.4,.51),.71*v.z);
        paint(vec3(.036,.019,.013),a,light*1.66*a,fade);
      }
    }`)
}

function makeWave(root,u,lite){
  const s=shape()
  for(let j=0;j<3;j++)
    s.grid(1,1,(x,y)=>[[2*x-1,2*y-1,j],[0,0,0,0]])
  const count=lite?9:14
  for(let i=0;i<count;i++){
    const a=i/count*TAU
    s.grid(1,1,(x,y)=>[[2*x-1,2*y-1,3],[a,.51+.44*sin(29.*a),cos(a*13.),0]])
  }
  return batch(root,'破空 · 金石震波',s.geo(),u,8,`
    void main(){
      float age=fx.y,layer=position.z;
      vec2 xy=position.xy;
      float scale=length(instanceMatrix[1].xyz);
      float f=1.-exp(-6.*age);
      vec3 p;
      if(layer<.5){
        vec2 extent=xy*(.51+5.15*f);
        p=wp(vec3(extent.x,.073,extent.y));
      }else if(layer<1.5){
        p=wp(vec3(0.))+face(xy)*(.71+2.77*f)*scale;
      }else if(layer<2.5){
        p=wp(vec3(0.))+face(xy)*(1.59+2.11*f)*scale;
      }else{
        float r=f*(2.69+info.y*1.68);
        float a=info.x+age*.41;
        p=wp(vec3(cos(a)*r,.24+f*.39,sin(a)*r));
        p+=face(xy*vec2(1.5,.87))*scale*(.26+f)*(.66+info.y*.36);
      }
      place(p,vec4(xy,layer,info.x));
    }`,`
    void main(){
      float r=length(v.xy),age=state.y;
      float a=atan(v.y,v.x),layer=v.z;
      vec3 color=fire(state.x);
      if(layer<1.5){
        float wave=layer<.5?.834:.76;
        float edge=r-wave+.011*sin(11.*a-state.z)+.007*cos(29.*a+age*7.);
        float light=glow(edge,69.)+.28*glow(edge+.06,51.)+.18*glow(edge,8.);
        float fade=exp(-age*5.6)*(layer<.5?1.:.68);
        paint(vec3(.018,.041,.047),.76*glow(edge,31.),color*1.62*light,fade*(1.-smoothstep(.88,.99,r)));
      }else if(layer<2.5){
        float flash=glow(r,5.)+.41*glow(v.x,47.)+.61*glow(v.y,56.);
        vec3 core=mix(color,vec3(3.21,2.79,1.63),exp(-age*12.));
        paint(vec3(0.),0.,core*1.67*flash,(1.-smoothstep(.016,.21,age))*(1.-smoothstep(.04,1.,r)));
      }else{
        vec4 noise=texture2D(ink,v.xy*.53+v.w+age*.32);
        float fog=(1.-smoothstep(.19,.87,r+.42*(noise.r-.5)))*(.23+.73*noise.r)*(1.-smoothstep(.77,.976,r));
        vec3 smoke=mix(vec3(.026,.061,.069),vec3(.296,.217,.152),step(4.5,state.x));
        paint(smoke,fog,color*fog*(.057+exp(-age*12.)*.66),.62*(1.-smoothstep(.041,.63,age)));
      }
    }`)
}

// A second, slower beat after the spark flash. Hot, jagged tongues grow
// out along the impact plane, then turn into curling smoke and embers.
export function makeFlare(root,u,lite){
  const s=shape(),rnd=sequence(53922),n=lite?7:13
  for(let i=0;i<n;i++){
    const seed=[i*TAU/n,rnd(),rnd(),rnd()]
    s.grid(lite?5:8,2,(x,y)=>[[x,y*2-1,0],seed])
    s.grid(1,1,(x,y)=>[[x*2-1,y*2-1,1],seed])
  }
  for(let i=0;i<(lite?21:49);i++){
    const seed=[rnd()*TAU,rnd(),rnd(),rnd()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,2],seed])
  }
  s.grid(lite?45:78,2,(x,y)=>[[x*TAU,y,3],[0,0,0,0]])
  return batch(root,'裂帛 · 星焰飞溅',s.geo(),u,9,`
    void main(){
      float h=position.x,side=position.y,j=position.z;
      bool wake=fx.x==3.&&fx.w>0.;
      if(wake&&j>2.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      float age=max(0.,fx.y-.034*info.w),f=1.-exp(-age*7.);
      float size=length(instanceMatrix[1].xyz);
      float a=info.x+age*(.14+.57*info.z);
      vec3 dir=vec3(cos(a),0.,sin(a)),p;
      if(j<.5){
        float r=(.44+info.y*2.29)*f*(.24+.76*h);
        float y=(.53+1.39*info.w)*f*(h+sin(h*3.14)*.34)+.29*h;
        vec3 w=dir*r+vec3(0.,wake?y*3.:y,0.);
        vec3 across=vec3(-dir.z,.0,dir.x);
        float width=(.23+.49*info.z)*(.34+.66*sin(h*3.14));
        p=wp(w+across*width*(side+.29*sin(h*8.+age*13.)));
      }else if(j<1.5){
        vec3 w=dir*(.73+info.y*1.79)*f;
        w.y=(.41+.71*info.y)*f+age*1.53;
        p=wp(w)+face(position.xy)*(.79+age)*size*(.39+.59*info.w);
      }else if(j<2.5){
        vec3 vel=dir*(4.+12.*info.y);
        vel.y=1.33+info.z*7.41;
        float t=max(0.,age-h*(.021+.027*info.z));
        vec3 w=vel*(1.-exp(-t*2.56))*.39;
        w.y-=t*t*5.14;
        p=wp(w)+face(vec2(side,side))*(.013+.03*info.w)*size;
      }else{
        float rad=(1.-exp(-age*5.3))*(3.65+.17*sin(14.*h));
        float y=.06+side*(.27+.16*cos(h*29.+age*6.));
        p=wp(vec3(cos(h)*rad,y,sin(h)*rad));
      }
      place(p,vec4(h,side,j,info.z));
    }`,`
    void main(){
      float t=state.y,h=v.x,x=v.y,j=v.z;
      float fade=(1.-smoothstep(.091,.62+.17*v.w,t))*smoothstep(.0,.067,t)*smoothstep(.76,4.6,1./gl_FragCoord.w);
      vec3 amber=vec3(2.14,.83,.091);
      vec3 color=state.x<.5?vec3(.042,.82,1.16):state.x<1.5?amber:fire(state.x);
      vec3 coals=vec3(.016,.011,.013);
      if(j<.5){
        vec4 n=texture2D(ink,vec2(x*.42+v.w,h*.53-t*1.81));
        float z=x+.51*(n.g-.5);
        float a=(1.-smoothstep(.39,.98,abs(x)))*(1.-smoothstep(.38,1.,h+.43*(n.g-.42)+t*.29));
        float tip=glow(z+.13,8.)+.53*glow(z-.34,13.);
        vec3 c=color*(.16+n.r)*glow(z,2.12)+amber*tip;
        paint(coals,.76,c,fade*a);
      }else if(j<1.5){
        vec4 n=texture2D(ink,v.xy*.32+vec2(v.w,t*.56));
        float r=length(v.xy)-.37*(n.r-.52);
        float cloud=(1.-smoothstep(.11,.912,r))*(1.-smoothstep(.63,.96,length(v.xy)));
        vec3 lit=mix(coals,vec3(.34,.17,.089),sq(n.g));
        vec3 fireLine=color*glow(r-.68,11.)*(n.b+.16)*.92;
        paint(lit,.75,fireLine,fade*cloud);
      }else if(j<2.5){
        paint(coals,.58,mix(color,amber,v.w)*(1.-sq(x)),fade*(1.-h*.89));
      }else{
        float f=glow(x-.19,11.)+.27*glow(x-.4,4.);
        paint(coals,f,color*f,fade*(1.-x));
      }
    }`)
}

// Helical, tapering banners give the distant thunder head, heavy sword and
// sword array a common scale reference even in a level ground camera.
export function makeCrown(root,u,lite){
  const s=shape(),rnd=sequence(573),n=lite?10:19
  for(let i=0;i<n;i++){
    const seed=[i*TAU/n,rnd(),rnd(),rnd()]
    s.grid(lite?16:29,2,(x,y)=>[[x,y*2-1,0],seed])
  }
  for(let j=1;j<=3;j++)s.grid(lite?42:76,1,(x,y)=>[[x,y*2-1,j],[0,0,0,0]])
  return batch(root,'纵横 · 游龙',s.geo(),u,7,`
    void main(){
      float t=fx.y,h=position.x,x=position.y,j=position.z;
      float thunder=step(3.5,fx.x)*step(fx.x,4.5);
      float giant=step(4.5,fx.x);
      float fall=giant*pow(sat((t-.82)/.43),2.95);
      float a,lift,w,r;
      if(j<.5){
        a=info.x+h*(1.74+1.61*info.w)+t*(1.39+.84*thunder);
        float twist=.41*cos(h*9.+t*8.+info.y*21.);
        lift=h*(1.+.34*giant);
        r=(.62+.41*info.z)*mix(.13,.512,h);
        r+=.083*sin(h*TAU+info.y*TAU+t*3.6);
        r*=1.-.47*fall;
        w=(.009+.027*info.w)*(.19+.81*sin(3.14*h));
        a+=x*w*3.1+twist*w;
      }else{
        a=h*TAU+t*(.91+.41*j);
        lift=.93+.057*j+giant*.24-.51*fall-.18*thunder+.078*sin(2.*a+t+j*2.3);
        r=.314+.069*j+x*.0057;
      }
      vec3 p=vec3(r*cos(a),lift,r*sin(a))*fx.z;
      place(wp(p),vec4(h,x,j,info.y));
    }`,`
    void main(){
      float h=v.x,x=v.y,j=v.z,age=state.y;
      vec3 gold=vec3(2.36,.94,.21),c=state.x<1.5?gold:fire(state.x);
      float fade=state.w*smoothstep(1.,6.,1./gl_FragCoord.w);
      if(j<.5){
        float f=fract(h*1.36+age*(.74+v.w*.69)+v.w);
        float n=texture2D(ink,vec2(x*.16+v.w,h*.81+age*.41)).r;
        float highlight=glow(f-.43,8.);
        float k=glow(x+n*.61-.29,6.)+.26*glow(x,2.);
        float opacity=(1.-sq(x))*smoothstep(0.,.15,h)*(1.-smoothstep(.83,1.,h));
        vec3 light=c*(.34+highlight*1.49)*k+gold*.29*glow(x-.57,12.);
        paint(vec3(.004,.028,.029),.24+.45*k,light,fade*opacity);
      }else{
        float d=glow(x,2.);
        vec3 light=(j<1.5?c:gold)*d*(.51+.41*cos(h*TAU*7.+age*6.));
        paint(vec3(.006,.032,.041),d,light,fade);
      }
    }`)
}
// A split-second cross flash, radial currents of energy and flying chips.
// The same burst scales from a blade contact up to the blue dragon tide.
export function makeRupture(root,u,lite){
  const s=shape(),rng=sequence(84712)
  for(let j=0;j<=2;j++)s.grid(j?lite?52:96:1,1,(x,y)=>[[x,y*2-1,j],[0,0,0,0]])
  for(let i=0,n=lite?17:33;i<n;i++){
    const k=[TAU*i/n,rng(),rng(),rng()]
    s.grid(lite?13:24,1,(x,y)=>[[x,y*2-1,3],k])
    s.grid(lite?10:17,1,(x,y)=>[[x,y*2-1,4],k])
  }
  for(let i=0;i<(lite?38:91);i++){
    const k=[rng()*TAU,rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,5],k])
  }
  return batch(root,'震海 · 破阵潮',s.geo(),u,9,`
    void main(){
      float x=position.x,y=position.y,j=position.z;
      float t=fx.x,a=fx.y;
      vec3 p;
      float f=1.-smoothstep(.08,.97,t);
      if(j<.5){
        float size=(.54+.32*t);
        p=wp(vec3(0.))+face(vec2(x*2.-1.,y*.67))*size*length(instanceMatrix[0].xyz);
        f=1.-smoothstep(.013,.276,t);
      }else if(j<2.5){
        float phi=x*TAU;
        float r=1.-pow(1.-sat(t*2.42),2.82);
        r*=j<1.5?1.:.82;
        r+=.026*y+.021*sin(16.*phi+.7*t)+.012*sin(22.*phi-1.4*t);
        p=wp(vec3(r*cos(phi),.046+r*.129*sin(3.*phi+t)*step(1.5,j),r*sin(phi)));
        f*=smoothstep(.0,.12,t);
      }else{
        float age=max(.0,t-.093*info.z-x*(j>4.5?.028+.048*info.w:.09+.21*info.w));
        float fwd=1.-exp(-age*4.17);
        float r=fwd*(.38+.74*info.w);
        float phi=info.x+fx.z+1.44*fwd*(.32+info.z);
        float h=age*(.64+1.27*info.y)-2.18*age*age+.008;
        float width=.026*(.42+info.w)*(1.-x*.71);
        if(j<3.5){
          float zig=fract(sin(floor(x*13.)*12.17+info.y*21.+fx.z)*213.32);
          phi+=.162*(zig-.5);
          h*=.28;
          h+=.09*zig;
          width*=.34;
        }else if(j<4.5){
          phi+=.14*sin(11.*x+6.*t+info.y*8.);
          h+=.077*cos(x*4.+info.x);
          width*=1.55;
        }else{
          h=age*(1.+info.y*2.03)-3.45*age*age;
          width*=.24*(1.-x*.73);
        }
        p=wp(vec3(cos(phi)*r,h,sin(phi)*r));
        p+=face(vec2(-sin(phi),cos(phi)))*width*y*length(instanceMatrix[0].xyz);
        f*=smoothstep(.0,.061,age)*(1.-.88*x);
      }
      place(p,vec4(x,y,j,f));
    }`,`
    void main(){
      float x=v.x,y=v.y,j=v.z,t=state.x;
      float type=state.y;
      vec3 color=type<.5?vec3(.054,1.31,1.21):type<1.5?vec3(2.,.58,.048):type<2.5?vec3(.32,.67,2.):vec3(1.86,.034,.046);
      vec3 tip=type>2.5?vec3(2.39,.71,.12):vec3(2.38,1.57,.39);
      vec3 tint=type>2.5?vec3(.064,.003,.023):vec3(.001,.018,.04);
      float f=v.w*state.w;
      if(j<.5){
        vec2 st=vec2(2.*x-1.,y);
        float r=length(st);
        float light=glow(st.y,44.)+.72*glow(st.x,61.);
        paint(tint,.0,tip*glow(r,8.)*1.21+color*(light+.27*glow(r,2.6)),f*(1.-smoothstep(.11,1.,r)));
      }else if(j<2.5){
        vec3 c=j<1.5?color:tip;
        paint(tint,.44,c*glow(y,3.12),f);
      }else if(j<3.5){
        paint(tint,.39,(.84*color+.26*tip)*glow(y,3.),f*(1.-smoothstep(.16,.42,t)));
      }else if(j<4.5){
        float n=texture2D(ink,vec2(1.72*x-t*2.,.42*y+state.z)).r;
        float edge=glow(y+.42*(n-.5),4.)+.32*glow(y-.67,9.);
        paint(tint,.63,edge*(color+tip*.24)+color*.52*n,f*(1.-sq(y)));
      }else{
        paint(tint,.46,tip*glow(y,1.2),f);
      }
    }`)
}


// Each cast draws three branching arcs between the hand and the spell,
// with a short, tilted crown of embers at the point of release.
export function makeInvocation(root,u,lite){
  const s=shape(),rng=sequence(7244)
  for(let i=0;i<(lite?4:8);i++){
    const seed=[i*2.39996,rng(),rng(),rng()]
    s.grid(lite?26:52,2,(x,y)=>[[x,y*2-1,i%3===0?0:1],seed])
  }
  for(let i=0;i<(lite?35:69);i++){
    const seed=[i*2.39996,rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,2],seed])
  }
  for(let i=0;i<3;i++)s.grid(lite?34:57,1,(x,y)=>[[x,y*2-1,i+3],[0,0,0,0]])
  return batch(root,'天书 · 脉络',s.geo(),u,8,`
    void main(){
      float x=position.x,y=position.y,j=position.z,t=fx.x;
      float type=fx.y,span=fx.z,phase=fx.w;
      float f=1.-smoothstep(.23,.49,t);
      float rise=1.-pow(1.-sat(t*3.68),2.);
      float thunder=step(3.5,type)*step(type,4.5);
      float giant=step(4.5,type);
      float hot=step(type,1.5)+giant;
      vec3 p;
      float seed=info.y;
      if(j<1.5){
        float h=x*rise;
        float a=info.x+phase+5.28*h-5.7*t;
        float ripple=sin(21.*h+info.x+17.*t)*.126;
        float width=.46+min(2.,span*.089)*(1.-smoothstep(.07,.17,h));
        float base=pow(sat(sin(3.141592*h)),.68);
        float r=(1.+info.w*1.49+giant*.51)*base;
        float k=fract(sin(h*41.+info.y*13.7+floor(t*29.))*1471.5)-.5;
        float zig=thunder*k*1.34;
        r+=(ripple+zig)*base;
        float z=-min(span,82.)*h;
        float height=sin(3.141592*h)*(1.48+giant*2.+thunder*1.26)*seed;
        height+=h*h*(thunder*7.24+giant*4.2+step(type,1.5)*13.);
        vec3 dir=vec3(cos(a),sin(a),0.);
        p=wp(vec3(dir.xy*r,z));
        p.y+=height;
        p+=face(vec2(-sin(a),cos(a)))*(.062+.126*info.z)*width*y;
        f*=smoothstep(.05,.32,h)*(1.-smoothstep(.73,1.,x))*(.42+.58*info.w);
        f*=smoothstep(.0,.04,t);
        if(abs(type-3.)<.1){f*=1.-smoothstep(.04,.28,t);p.y-=height*.79;}
      }else if(j<2.5){
        float a=info.x+1.91*t;
        float h=t*1.69-x*.072;
        float r=(.42+3.41*h)*(1.+.56*info.z);
        p=wp(vec3(cos(a)*r,sin(a)*r*.79,(-3.24-4.41*info.y)*h));
        p+=face(vec2(-sin(a),cos(a)))*(.018+.031*info.z)*y;
        f*=1.-x*.88;
      }else{
        float a=x*TAU+(j-4.)*3.6*t;
        float r=(1.-pow(1.-sat(t*4.7),3.))*(1.43+(j-3.)*.39+.13*sin(5.*a+phase))+.086*y;
        p=wp(vec3(r*cos(a),r*sin(a),-.46-r*(.53+t*1.58)+.21*sin(3.*a+phase)));
        f*=1.-smoothstep(.16,.36,t);
      }
      place(p,vec4(x,y,j,f));
    }`,`
    void main(){
      vec3 amber=vec3(2.36,1.19,.32);
      vec3 c=state.y<1.5?amber:fire(state.y);
      vec3 tint=vec3(.019,.014,.033);
      float x=v.x,y=v.y,j=v.z;
      float n=texture2D(ink,vec2(x*1.87-state.x*3.21,y*.34+state.w)).r;
      float glint=glow(fract(x*3.2-state.x*5.)-.5,9.);
      float halo=glow(y+(n-.5)*.53,4.6);
      if(j<1.5){
        vec3 core=mix(c,j<.5?vec3(.83,1.05,1.43):amber,glint);
        paint(tint,.49,.34*halo*(.86+n)*core+glow(y,2.4)*c*.42,v.w);
      }else if(j<2.5){
        paint(tint,.54,amber*(1.-sq(y)),v.w);
      }else{
        paint(tint,.34,mix(c,amber,glint)*glow(y,3.9),v.w);
      }
    }`)
}
