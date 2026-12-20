import * as T from 'three'
import {makeFlare,makeCrown,makeRupture,makeInvocation,grainMap} from './immortalArts'

const {sin,cos,PI,exp,min,max,pow}=Math,TAU=2*PI
const up=new T.Vector3(0,1,0)
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const sat=n=>max(0,min(1,n)),ease=n=>{n=sat(n);return n*n*(3-2*n)}
const envelope=(x,a,b,c,d)=>ease((x-a)/(b-a))*(1-ease((x-c)/(d-c)))

// Three swords per beat, skipping around the eight trigrams. The battle
// controller and the visible formation use exactly the same launch points.
const incline=PI/15
export function rainSource(goal,i,caster){
  const inner=i%3===2,sector=(Math.floor(i/3)*3)%8
  const a=sector*PI/4+(inner?0:i%3===0?-.198:.198)
  const r=inner?6.7:11
  const heading=caster?Math.atan2(goal.x-caster.x,goal.z-caster.z):PI
  const dy=-r*Math.tan(incline)*cos(a-heading)
  return vec(goal.x+r*sin(a),goal.y+dy+(inner?18.73:18.19),goal.z+r*cos(a))
}

const shared=`
uniform float now,flood;
const float TAU=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
float flare(float v,float s){float a=abs(v)*s;return 1./(1.+a*a);}
`
const translucent={transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}
const additive={...translucent,blending:T.AdditiveBlending}
// A thin pigmented sheath in front of the light keeps swords legible even
// when seen directly against the sun. RGB is emitted light, alpha extinction.
const radiance={...translucent,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
function batch(group,name,geo,uniforms,count,vert,frag,opts=additive){
  const mat=new T.ShaderMaterial({...opts,uniforms:{...uniforms,flood:{value:1}},vertexShader:shared+vert,fragmentShader:shared+frag})
  const m=new T.InstancedMesh(geo,mat,count)
  m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const fx=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('fx',fx)
  m.renderOrder=opts===radiance?7:opts.blending===T.AdditiveBlending?8:6
  m.visible=false;group.add(m)
  const pose=new T.Object3D()
  return {
    clear(){m.count=0;m.visible=false},
    push(pos,rot,x,y,z,a,b,c,d){
      pose.position.copy(pos);pose.quaternion.copy(rot);pose.scale.set(x,y,z);pose.updateMatrix()
      if(m.count>=count)return
      m.setMatrixAt(m.count,pose.matrix)
      fx.setXYZW(m.count++,a,b,c,d)
    },
    done(){
      m.visible=m.count!==0
      mat.uniforms.flood.value=1/Math.sqrt(1+Math.max(0,m.count-2)*.43)
      if(m.visible){fx.needsUpdate=true;m.instanceMatrix.needsUpdate=true}
    }
  }
}

export function makeBladeArts(group,api){
  const uniforms={now:{value:0}}
  const root=new T.Group();root.name='玉阙 · 剑术';group.add(root)
  const caster=vec(),target=vec(),at=vec(),axis=vec(),q=new T.Quaternion(),twist=q.clone()
  const pending=[],flights=[],strikes=[]
  const channelAxis=new T.Quaternion(),view=new T.Matrix4(),source=vec()
  let summoning=false,elapsed=0,spent=0,heading=0
  // The formation stays anchored after the player moves.
  for(let i=0;i<24;i++)pending.push(vec())
  const features=buildEffects(root,api,uniforms)
  const {blades,trails,discs,columns,breaks,sparks}=features
  const all=Object.values(features)
  const u={clockFX:uniforms.now,ink:{value:grainMap()}}
  const flare=makeFlare(root,u,api.mobile),crown=makeCrown(root,u,api.mobile)
  const pulseFX=makeRupture(root,u,api.mobile),channel=makeInvocation(root,u,api.mobile)
  function cast(p,goal){
    caster.copy(p);target.copy(goal)
    elapsed=summoning?min(elapsed,.54):0;summoning=true;spent=0
    source.copy(p);source.y+=1.26
    channelAxis.setFromRotationMatrix(view.lookAt(source,target,up))
    heading=Math.atan2(goal.x-p.x,goal.z-p.z)
    for(let i=0;i<24;i++)pending[i].copy(rainSource(target,i,caster))
  }
  function fire(origin,dest,duration,heavy=false){
    if(flights.length>=32)flights.shift()
    const span=origin.distanceTo(dest)
    if(heavy&&summoning)spent=min(24,spent+1)
    if(span<.001)return
    const dir=origin.clone().sub(dest).divideScalar(span)
    const rot=new T.Quaternion().setFromUnitVectors(up,dir)
    const roll=(heavy?spent:flights.length)*2.4
    flights.push({o:origin.clone(),d:dest.clone(),dir,rot,span,time:-1,duration:max(.01,duration),heavy:+heavy,roll})
  }
  function impact(point,normal,heavy=false){
    if(strikes.length>=24)strikes.shift()
    const n=normal.clone()
    if(n.lengthSq()<.0001)n.copy(up)
    n.normalize()
    strikes.push({p:point.clone().addScaledVector(n,.036),rot:new T.Quaternion().setFromUnitVectors(up,n),time:0,heavy:+heavy,seed:api.rng()*TAU})
  }
  function reset(){
    summoning=false;spent=elapsed=flights.length=strikes.length=0
    root.visible=false
    for(const m of all)m.clear()
    flare.clear();crown.clear();channel.clear();pulseFX.clear()
  }
  function update(t,dt,p,yaw,casting){
    if(!summoning&&!flights.length&&!strikes.length){root.visible=false;return}
    uniforms.now.value=t;root.visible=true
    for(const m of all)m.clear()
    flare.clear();crown.clear();channel.clear();pulseFX.clear()
    if(summoning){
      elapsed=casting>0?max(elapsed+dt,3.5-casting):elapsed+dt
      const age=elapsed
      if(age<.49)channel.put(source,channelAxis,1,age,1,source.distanceTo(target),heading)
      const a=envelope(age,0,.41,2.38,3.42),pulse=exp(-((age-.49)**2)*48)
      const size=(1-pow(1-sat(age/.56),3))*(1+.067*pulse)
      const turn=.28*age-.52*exp(-age*6)
      if(a>.001){
        at.copy(target);at.y+=19.7
        axis.set(sin(heading)*sin(incline),cos(incline),cos(heading)*sin(incline))
        q.setFromUnitVectors(up,axis).multiply(twist.setFromAxisAngle(up,turn))
        discs.push(at,q,16.9*size,1,16.9*size,a,0,age,pulse)
        q.setFromAxisAngle(up,turn)
        columns.push(target,q,12*size,19.7,12*size,a,0,age,heading-turn)
        crown.put(target,q,1,1,age,19.7*size,a*.73)
        at.copy(target);at.y=max(.083,at.y+.083)
        discs.push(at,q,5.6*size,1,5.6*size,.58*a,1,age,pulse)
        at.copy(caster);at.y+=.088
        discs.push(at,q,2.69*size,1,2.69*size,.93*a,2,age,pulse)
        columns.push(caster,q,2.33*size,2.96,2.33*size,a,1,age,pulse)
      }
      for(let i=spent;i<24;i++){
        const start=.045+.012*(i%13)
        const ready=ease((age-start)/.355)*(1-ease((age-2.48)/.31))
        if(ready<.01)continue
        at.copy(pending[i])
        at.y+=1.16*(1-ready)+.14*sin(age*5+i*.7)
        axis.copy(at).sub(target).normalize()
        q.setFromUnitVectors(up,axis).multiply(twist.setFromAxisAngle(up,i*2.4+.7*age))
        const k=ready*(i%3===2?1.28:1.04)
        blades.push(at,q,k*1.24,k,k*1.24,1,ready,i,0)
      }
      // A short rising fan frames the caster, so close-range casts can also
      // be read when the sky formation is outside the player's field of view.
      const fan=envelope(age,0,.17,.52,.92)
      if(fan>.001){
        const rightX=cos(heading),rightZ=-sin(heading),arc=ease((age-.38)/.56)
        for(let i=0;i<6;i++){
          const sign=i%2?1:-1,u=Math.floor(i/2)
          const off=(.84+u*.46+1.7*arc)*sign,along=.36+.31*u
          at.set(caster.x+rightX*off+sin(heading)*along,caster.y+.59+.21*(2-u)+arc*9,caster.z+rightZ*off+cos(heading)*along)
          axis.set(-rightX*sign*(.3+.26*u),-1,-rightZ*sign*(.3+.26*u)).normalize()
          at.addScaledVector(axis,-(1.71-.24*u)*fan)
          q.setFromUnitVectors(up,axis).multiply(twist.setFromAxisAngle(up,-heading+PI))
          const k=(.59-.077*u)*fan
          blades.push(at,q,k,k,k,1,fan,i,1)
        }
      }
      if(age>=3.5)summoning=false
    }
    for(let i=flights.length-1;i>=0;i--){
      const f=flights[i]
      f.time=f.time<0?0:f.time+dt
      const u=f.time/f.duration
      if(f.time>f.duration+.19){flights.splice(i,1);continue}
      const fade=1-ease((f.time-f.duration)/.19),k=f.heavy?1.21:.82
      if(!f.heavy&&f.time<.248){
        const r=.29+.41*ease(f.time/.19)
        q.copy(f.rot).multiply(twist.setFromAxisAngle(up,5.3*f.time))
        discs.push(f.o,q,r,r,r,(1-ease((f.time-.053)/.195))*.93,3,f.time,.45)
        // The forward-moving mouth of the seal closes around the shot.
        const bloom=envelope(f.time,0,.052,.107,.235)
        if(bloom>.01){
          at.copy(f.o).addScaledVector(f.dir,-.17-1.41*ease(f.time/.21))
          const rim=r*(.54+.9*ease(f.time/.21))
          discs.push(at,q,rim,rim,rim,.73*bloom,4,f.time,.6)
        }
      }
      at.lerpVectors(f.o,f.d,sat(u))
      const roll=f.roll+u*(f.heavy?2.1:4.2)
      q.copy(f.rot).multiply(twist.setFromAxisAngle(up,roll))
      if(u<1){
        const alive=min(1,.49+ease(f.time/.049),.38+ease((1-u)*8))
        blades.push(at,q,k*alive*1.21,k*alive,k*alive*1.21,f.heavy,alive,f.roll,0)
      }
      const length=min(f.heavy?20:17.1,f.span*sat(u)+.31)*fade
      trails.push(at,q,k,Math.max(.001,length),k,f.heavy,fade,roll,f.time)
    }
    for(let i=strikes.length-1;i>=0;i--){
      const s=strikes[i]
      s.time+=dt
      if(s.time>.81){strikes.splice(i,1);continue}
      const k=s.heavy?1.66:1
      q.copy(s.rot).multiply(twist.setFromAxisAngle(up,s.seed))
      breaks.push(s.p,q,k,k,k,s.heavy,s.time,s.seed,0)
      sparks.push(s.p,q,k,k,k,s.heavy,s.time,s.seed,0)
      flare.put(s.p,q,k*.92,s.heavy,s.time,s.seed,0)
      if(s.time<.43&&i>=strikes.length-(api.mobile?4:7))pulseFX.put(s.p,q,k*2.72,s.time/.43,s.heavy,s.seed,.79)
    }
    for(const m of all)m.done()
    flare.finish();crown.finish();channel.finish();pulseFX.finish()
  }
  reset()
  return {update,cast,fire,impact,reset}
}

// Procedural panel builder. The auxiliary attribute carries a metal tint,
// filament parameters or a shard velocity, depending on the batch.
function surface(){
  const p=[],v=[],ix=[]
  const vertex=(a,b)=>{p.push(...a);v.push(...b)}
  function quad(a,b,c,d,data){
    const k=p.length/3
    vertex(a,data);vertex(b,data);vertex(c,data);vertex(d,data)
    ix.push(k,k+1,k+2,k,k+2,k+3)
  }
  function grid(n,m,fn){
    const k=p.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [point,extra]=fn(i/n,j/m,i,j);vertex(point,extra)
      if(i<n&&j<m){
        const a=k+i*(m+1)+j,b=a+m+1
        ix.push(a,b,a+1,a+1,b,b+1)
      }
    }
  }
  function geo(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('data',new T.Float32BufferAttribute(v,4))
    g.setIndex(ix)
    return g
  }
  return {geo,quad,grid}
}

function jian(lite){
  const {quad,geo}=surface()
  const jade=[.002,.088,.084,.05],gold=[1.15,.51,.059,.23],ink=[.003,.017,.026,0],
    silver=[.48,.76,.84,.17],light=[.22,.98,.96,1],star=[1.1,.62,.123,.94],brass=[.314,.118,.026,0]
  const stations=[[0,0,0],[.46,.124,.034],[1.24,.156,.054],[2.49,.173,.057],[2.82,.192,.061],[3,.129,.05]]
  const facets=[[0,1,light],[.071,1,ink],[.18,.93,gold],[.219,.89,jade],[.57,.72,silver],[.85,.321,light],[1,0]]
  for(const s of [-1,1])for(const f of [-1,1]){
    function point(i,j){
      const [y,w,h]=stations[i],[u,b]=facets[j]
      return [s*u*w,y,b*h*f]
    }
    for(let i=0;i<stations.length-1;i++)for(let j=0;j<facets.length-1;j++){
      quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),facets[j][2])
    }
    const guard=[[0,2.76,.07],[.173,2.91,.123],[.345,2.895,.082],[.493,2.788,.061],[.602,2.56,0]]
    for(let j=1;j<guard.length;j++){
      const edge=(i,a)=>[s*guard[i][0],guard[i][1]+guard[i][2]*a,f*(.026+.058*(1-Math.abs(a)))]
      quad(edge(j-1,-1),edge(j,-1),edge(j,0),edge(j-1,0),gold)
      quad(edge(j-1,0),edge(j,0),edge(j,.66),edge(j-1,.66),jade)
      quad(edge(j-1,.66),edge(j,.66),edge(j,1),edge(j-1,1),star)
      const mirror=i=>[s*guard[i][0],guard[i][1]+guard[i][2]*f,-.026*f]
      quad(edge(j-1,f),edge(j,f),mirror(j),mirror(j-1),brass)
    }
    const jewel=(x,y,z)=>[s*x,y,z*f]
    quad(jewel(0,2.492,.067),jewel(.183,2.915,.092),jewel(0,3.178,.088),jewel(0,2.901,.162),gold)
    quad(jewel(0,2.652,.113),jewel(.111,2.908,.126),jewel(0,3.079,.102),jewel(0,2.901,.203),jade)
    quad(jewel(0,2.795,.168),jewel(.052,2.90,.167),jewel(0,2.987,.16),jewel(0,2.901,.228),light)
    for(let j=0;j<4;j++){
      const y=1.83+j*.146
      quad(jewel(.03,y,.056),jewel(.086,y+.094,.049),jewel(.079,y+.11,.049),jewel(.03,y+.036,.056),gold)
    }
  }
  const rings=[[2.97,.14,gold],[3.13,.11,ink],[3.17,.107,gold],[3.21,.081,jade]]
  for(let j=0;j<(lite?3:6);j++){
    const y=3.26+j*(lite?.21:.106)
    rings.push([y,.079,brass],[y+.023,.084,gold],[y+.041,.078,ink])
  }
  rings.push([3.89,.089,gold],[3.94,.121,jade],[4,.174,star],[4.053,.142,jade],[4.21,.048,light],[4.267,0,gold])
  const n=lite?6:8
  const pole=(a,j)=>[rings[j][1]*cos(a),rings[j][0],rings[j][1]*sin(a)]
  for(let i=0;i<n;i++)for(let j=1;j<rings.length;j++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    quad(pole(a,j-1),pole(b,j-1),pole(b,j),pole(a,j),rings[j-1][2])
  }
  // Red silk sword knots and narrow gold selvedges. The flowing ends bend
  // independently while the silk nearest the pommel remains attached.
  for(let braid=0;braid<2;braid++){
    const s=braid===0?1:-1
    const node=(u,w)=>[s*(.029+.11*u)+w*(.92-.36*u),4.12+u*(braid?.86:1.13),.012*s]
    const steps=lite?6:11
    for(let i=0;i<steps;i++){
      const u=i/steps,b=(i+1)/steps
      quad(node(u,-.047),node(u,.037),node(b,.037),node(b,-.047),[.51,.011,.004,-1-braid])
      quad(node(u,.037),node(u,.049),node(b,.049),node(b,.037),[1.,.42,.052,-1-braid])
    }
  }
  const g=geo()
  g.computeVertexNormals()
  return g
}
function buildEffects(root,api,u){
  const lite=api.mobile
  const blades=batch(root,'凤翎剑 · 分光',jian(lite),u,64,`
    attribute vec4 data,fx;
    varying vec4 tint,state;
    varying vec3 wp,n;
    void main(){
      vec3 p=position;
      if(data.w<0.){
        float u=p.y-4.12;
        float h=now*8.+fx.z+u*6.26+data.w*2.;
        p.x+=u*(.113*sin(h)-.22);
        p.z+=u*.126*cos(h*.74);
      }
      wp=(instanceMatrix*vec4(p,1.)).xyz;
      n=normalize(mat3(instanceMatrix)*normal+vec3(.00001));
      tint=data;state=fx;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,`
    varying vec4 tint,state;
    varying vec3 wp,n;
    void main(){
      vec3 eye=cameraPosition-wp;
      float dist=length(eye);
      eye=normalize(eye);
      vec3 N=normalize(n);
      vec3 sun=normalize(vec3(-.43,.82,-.51));
      float rim=pow(sat(1.-abs(dot(eye,N))),3.);
      float spec=pow(sat(abs(dot(normalize(eye+sun),N))),29.);
      vec3 spirit=mix(vec3(.071,1.24,1.58),vec3(2.15,1.05,.095),state.x);
      vec3 c=tint.rgb*(.53+.64*abs(dot(N,sun)))+spec*vec3(1.84,1.49,.94);
      c+=spirit*(.07*rim+max(0.,tint.w)*(.93+.24*sin(state.z+now*8.)));
      if(tint.w<0.)c=tint.rgb*(.84+.31*abs(dot(N,sun)))+rim*vec3(.17,.024,.002);
      float a=smoothstep(.7,1.83,min(dist,1./gl_FragCoord.w))*state.y;
      if(a<.05)discard;
      gl_FragColor=vec4(c,a);
    }`,{...translucent,depthWrite:true})
  const trails=makeTrails(root,u,lite)
  const discs=makeDiscs(root,u,lite)
  const columns=makeColumns(root,u,lite)
  const breaks=makeShock(root,u)
  const sparks=makeSparks(root,u,lite)
  return {blades,trails,discs,columns,breaks,sparks}
}

const effectVert=`
attribute vec4 fx,data;
varying vec4 state;
varying vec3 v;
varying float dist;
void place(vec3 p,vec3 uvw){
  state=fx;v=uvw;dist=distance(cameraPosition,p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
vec3 local(vec3 p){return (instanceMatrix*vec4(p,1.)).xyz;}
vec3 cameraOffset(vec2 p){return vec3(vec4(p,0.,0.)*viewMatrix);}
`
const effectFrag=`
varying vec4 state;
varying vec3 v;
varying float dist;
vec3 hue(float hot){return mix(vec3(.036,1.14,1.49),vec3(1.7,.77,.078),hot);}
void put(vec3 c,float a){gl_FragColor=vec4(c*flood,sat(a)*smoothstep(.82,2.65,min(dist,1./gl_FragCoord.w)));}
`
function makeTrails(root,u,lite){
  const s=surface()
  for(let k=0;k<(lite?4:6);k++)s.grid(lite?22:44,1,(a,b)=>[[a,2*b-1,k],[0,0,0,0]])
  s.grid(1,1,(a,b)=>[[2*a-1,2*b-1,7],[0,0,0,0]])
  // Fine, spinning metal filings trail the cutting edge. Give every spark
  // a stable phase so bursts do not flicker on low frame rates.
  for(let i=0;i<(lite?18:36);i++){
    const seed=[i*2.4,.5+.5*sin(i*19.71),.5+.5*cos(i*71.13),i*.618]
    s.grid(1,1,(a,b)=>[[a,b*2-1,9],seed])
  }
  for(let i=0;i<3;i++)
    s.grid(lite?24:42,1,(a,b)=>[[a,b*2-1,10],[i*TAU/3,0,0,0]])
  return batch(root,'剑炁 · 水火流光',s.geo(),u,32,effectVert+`
    void main(){
      float t=position.x,side=position.y,j=position.z;
      vec3 p=local(vec3(0.,t,0.));
      vec3 axis=normalize(instanceMatrix[1].xyz);
      vec3 crossEye=cross(axis,cameraPosition-p);
      vec3 perp=normalize(crossEye+.00001);
      float k=.72+.46*fx.x;
      if(j>9.5){
        float r=(.25+.72*sin(t*3.14159))*(.49+.18*fx.x);
        float a=data.x+t*TAU*.67+fx.w*7.;
        float h=(.11+.18*t+.045*side)*length(instanceMatrix[1].xyz);
        p=local(vec3(cos(a)*r,0.,sin(a)*r))+axis*h;
      }else if(j>8.5){
        float age=fract(data.w+fx.w*(1.6+data.y));
        float r=(.14+.68*age)*(1.+data.z*.61);
        float h=age*.83+t*(.019+.068*data.y);
        float theta=data.x+fx.w*1.21;
        p=local(vec3(cos(theta)*r,h,sin(theta)*r))+perp*side*(.02+.028*data.z);
        p.y-=age*age*.59;
        place(p,vec3(t,side,9.+age*.5));
        return;
      }else if(j>6.){
        p=local(vec3(0.)) + cameraOffset(position.xy)*1.43*k;
      }else if(j>1.5){
        float phase=fx.z*.69+j*2.42+t*(3.8+.78*j)+now*2.;
        vec2 radius=vec2(cos(phase),sin(phase))*(.45+.121*j)*sin(t*3.1415926);
        p=local(vec3(radius.x,t,radius.y))+perp*(.053+.012*fx.x)*side;
      }else{
        float width=mix(.261,1.42,j)*k*(1.-.67*t);
        p+=perp*side*width;
        if(j<.5)p+=normalize(instanceMatrix[0].xyz)*sin(3.14159*t)*.089;
      }
      place(p,position);
    }`,effectFrag+`
    void main(){
      vec3 color=hue(state.x);
      float a,coat=0.;
      if(v.z>9.86){
        a=(1.-v.y*v.y)*sin(v.x*3.14159)*.71;
        coat=a*.87;
        color=mix(color,vec3(2.13,1.06,.239),smoothstep(.29,.74,v.x));
      }else if(v.z>8.5){
        float age=2.*(v.z-9.);
        a=(1.-v.x*.78)*(1.-age)*(1.-v.y*v.y);
        color=mix(color,vec3(2.71,1.43,.26),.72);
        coat=a;
      }else if(v.z>6.){
        float r=length(v.xy);
        a=flare(r,8.)+.39*flare(v.x,41.)+.57*flare(v.y,42.);
        a*=1.-smoothstep(.06,.96,r);
      }else{
        float life=pow(sat(1.-v.x),1.3);
        if(v.z<.5){
          a=life*flare(v.y,4.1);color+=.54;
          coat=life*(1.-smoothstep(.54,.92,abs(v.y)));
        }
        else if(v.z<1.5){
          float surge=sin(v.x*54.-state.w*41.)+.49*sin(v.x*111.+v.y*3.-state.w*55.);
          float fold=v.y+.112*surge;
          float width=2.44+.46*surge;
          a=.41*life*flare(fold,width)*(1.-smoothstep(.57,.96,abs(v.y)));
          color=mix(color,vec3(2.56,.24,.036),state.x*.57+.18);
          coat=.53*life*flare(fold,3.12);
        }
        else {
          float border=sat(1.-v.y*v.y);
          a=life*(.74+.26*sin(v.x*47.-state.z+v.z))*border*border;
          coat=.74*life*border;
        }
      }
      float fade=state.y*smoothstep(.94,2.84,min(dist,1./gl_FragCoord.w));
      gl_FragColor=vec4(color*1.37*a*fade*max(.47,flood),coat*fade);
    }`,radiance)
}

function makeColumns(root,u,lite){
  const s=surface()
  const count=lite?16:24
  for(let i=0;i<count;i++){
    const a=i*TAU/count
    s.grid(lite?8:13,1,(t,b)=>[[t,2*b-1,i],[a,sin(i*9.44),cos(i*18.13),0]])
  }
  return batch(root,'剑阵 · 织金光幕',s.geo(),u,2,effectVert+`
    void main(){
      float t=position.x,hero=fx.y;
      float angle=data.x+fx.z*(.56+hero)+(.39+.65*hero)*t;
      float span=(.91+data.y*.091)*mix(.38+.62*t,1.,hero);
      float side=position.y*(.011+.033*(.5+.5*data.z));
      float r=angle+side;
      float top=1.-.129*(1.-hero)*cos(r-fx.w)*span;
      vec3 p=vec3(sin(r)*span,t*top,cos(r)*span);
      place(local(p),vec3(t,position.y,data.z));
    }`,effectFrag+`
    void main(){
      float hero=state.y;
      float p=v.x;
      float sweep=fract(p*(1.4+.42*v.z)+now*(.96-hero*2.)+v.z);
      float power=pow(sweep,6.)*(.52+.41*v.z)+.055;
      power*=1.-smoothstep(.91,.999,sweep);
      float fade=mix(.21+.71*p*p,pow(sat(1.-p),1.74),hero);
      float f=fade*state.x*smoothstep(.84,2.54,min(dist,1./gl_FragCoord.w));
      gl_FragColor=vec4(hue(step(-.55,v.z))*1.73*power*f*flare(v.y,3.4),(.13+power)*f*flare(v.y,1.82));
    }`,radiance)
}

function makeShock(root,u){
  const s=surface()
  for(let i=0;i<2;i++)s.grid(1,1,(a,b)=>[[a*2-1,b*2-1,i],[0,0,0,0]])
  return batch(root,'破阵 · 震波',s.geo(),u,24,effectVert+`
    void main(){
      float age=fx.y;
      float width=3.32*(1.-exp(-6.*age));
      vec2 xy=position.xy;
      vec3 p=position.z<.5?local(vec3(xy.x*width,.025,xy.y*width)):
        local(vec3(0.))+cameraOffset(xy)*(1.92+fx.x)*(1.+age);
      place(p,position);
    }`,effectFrag+`
    void main(){
      float age=state.y,r=length(v.xy);
      vec3 color=hue(state.x);
      float a,phase=atan(v.y,v.x)+state.z;
      if(v.z<.5){
        float wave=r-.854+.019*cos(17.*phase+age*6.)+.013*sin(29.*phase);
        a=(flare(wave,43.)+.34*flare(wave+.13,17.)+.17*flare(wave,7.))*exp(-age*5.1);
        a*=.78+.22*sin(phase*9.+age*9.);
      }else{
        float flash=1.-smoothstep(.038,.264,age);
        float glint=flare(v.y,45.)+flare(v.x,48.)*.58;
        a=(1.7*flare(r,5.)+glint)*flash*(1.-smoothstep(.0,1.,r));
        color+=exp(-age*15.)*1.79;
      }
      put(color*1.51,a);
    }`)
}
function makeSparks(root,u,lite){
  const s=surface()
  let seed=14489
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<(lite?23:47);i++){
    const a=rnd()*TAU,h=.09+.92*rnd(),v=.23+rnd()*.87
    s.grid(1,1,(x,y)=>[[x,y*2-1,0],[cos(a)*v,h,sin(a)*v,rndSeed(i)]])
  }
  function rndSeed(i){return .5+.5*sin(i*39.14)}
  return batch(root,'碎金 · 剑火',s.geo(),u,24,effectVert+`
    void main(){
      float age=fx.y;
      vec3 velocity=data.xyz*(5.+8.*data.w);
      float t=max(0.,age-position.x*(.019+.048*data.w));
      vec3 p=velocity*(1.-exp(-t*3.))*.333;
      p.y-=t*t*6.7;
      vec3 w=local(p);
      vec3 n=normalize(cross(mat3(instanceMatrix)*(velocity-vec3(0.,12.*t,0.)),cameraPosition-w)+.00001);
      w+=n*position.y*(.013+.038*data.w)*(1.+fx.x*.56)*(1.-position.x*.87);
      place(w,vec3(position.xy,data.w));
    }`,effectFrag+`
    void main(){
      float fade=1.-smoothstep(.048,.27+.51*v.z,state.y);
      vec3 c=mix(hue(state.x),vec3(1.91,1.49,.67),v.z*.91);
      put(c*1.76,fade*(1.-v.x*.76)*(1.-v.y*v.y));
    }`)
}

// Carve three concentric zones on a transparent seal. Each zone can spin at
// its own speed in the fragment shader, without redrawing the canvas.
import {seal} from './lunarSeal'
export {seal}
function makeDiscs(root,u,lite){
  const s=surface()
  s.grid(1,1,(a,b)=>[[2*a-1,0,2*b-1],[0,0,0,0]])
  return batch(root,'敕令 · 金玉八卦',s.geo(),{...u,seal:{value:seal(lite)}},35,effectVert+`
    void main(){place(local(position),position);}
    `,effectFrag+`
    uniform sampler2D seal;
    void main(){
      vec2 q=v.xz;
      float r=length(q),age=state.z,sky=1.-step(.5,state.y);
      float angle=age*(r<.28?.88:r<.62?-.61:r<.77?.22:-.54);
      vec2 st=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q*.5+.5;
      vec4 rune=texture2D(seal,st);
      float halo=flare(r-.92,29.)+.71*flare(r-.641,29.)+.68*flare(r-.286,29.);
      float pulse=flare(r-fract(age*.87),16.);
      float line=smoothstep(.02,.65,rune.a);
      vec3 metal=mix(vec3(3.42,1.73,.214),vec3(.083,2.04,1.75),sat((rune.g-rune.r)*1.87));
      vec3 ink=vec3(.001,.018,.029)+vec3(.014,.091,.089)*pulse;
      float shade=(1.-smoothstep(.86,.969,r))*(.17+.77*sky);
      float a=max(shade,max(line,.45*halo))*state.x;
      if(state.y>2.5)metal=vec3(.024,1.59,2.);
      if(state.y>3.5){
        metal=vec3(2.31,1.29,.27);
        a*=smoothstep(.68,.87,r)*smoothstep(1.38,3.1,1./gl_FragCoord.w);
      }
      vec3 c=mix(ink,metal,line)*(.67+.42*state.w+.36*pulse);
      c+=mix(vec3(.61,.292,.019),vec3(.021,.57,.76),step(2.5,state.y))*halo+.07*vec3(.23,1.,.86)*pulse;
      put(c,a*(1.-smoothstep(.967,.995,r)));
    }`,translucent)
}
