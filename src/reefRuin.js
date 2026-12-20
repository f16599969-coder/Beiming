import * as T from 'three'

const V=()=>new T.Vector3(),{PI,sin,cos,exp,min,max,abs}=Math
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x))

// Each ruin owns its original instanced timbers, tiles and windows. Store
// ranges into the shared architecture bins, and snapshot only a struck tower.
export function reefRuin(root,api){
  const targets=[],moving=new Set(),wounded=new Set(),dirty=new Set()
  const matrix=new T.Matrix4(),source=new T.Matrix4(),product=new T.Matrix4()
  const q=new T.Quaternion(),position=V(),delta=V(),scale=V()
  let seed=427661
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function tower(x,z,y,s,n,theta,box){
    const hp=105+n*28
    const width=s*(6.2+.91*sin(theta))
    const height=s*(5.1*n+9.51)
    const h={
      name:'海月灯塔',center:new T.Vector3(x,y-height*.5+s*.45,z),
      half:new T.Vector3(width,height*.5+s*.45,width),
      active:true,hp,maxHp:hp,box,lo:box?.min,hi:box?.max,
      index:targets.length,base:y,stories:n,scale:s,parts:[],direction:V(),point:V(),age:0
    }
    h.volume=new T.Box3().setFromCenterAndSize(h.center,h.half.clone().multiplyScalar(2))
    targets.push(h)
    return h
  }
  function section(h,layer,weight){
    const part={layer,weight,runs:[],pivot:V(),velocity:V(),axis:V(),spin:0,lag:0}
    h.parts.push(part)
    return part
  }
  function track(part,bin,j){
    if(!part)return
    const list=part.runs,last=list[list.length-1]
    if(last&&last.bin===bin&&last.end===j)last.end++
    else list.push({bin,start:j,end:j+1,colors:null,matrices:null})
  }
  function capture(h){
    for(const piece of h.parts){
      let n=0
      const pivot=piece.pivot.setScalar(0)
      for(const run of piece.runs){
        const mesh=run.bin.mesh
        run.colors=mesh.instanceColor.array.slice(run.start*3,run.end*3)
        const data=run.matrices=mesh.instanceMatrix.array.slice(run.start*16,run.end*16)
        for(let j=0;j<data.length;j+=16){
          pivot.x+=data[j+12];pivot.y+=data[j+13];pivot.z+=data[j+14];n++
        }
      }
      pivot.divideScalar(max(1,n))
    }
    wounded.add(h)
  }
  // A non-lethal hit sends a short pulse down the eaves. Once broken,
  // extinguish the lanterns and let the remaining metal catch the water light.
  function light(h,pulse,restore=false){
    for(const piece of h.parts){
      const strength=pulse*max(.14,1.-piece.pivot.distanceTo(h.point)/21)
      for(const run of piece.runs){
        const {mesh,bloom}=run.bin,src=run.colors
        const out=mesh.instanceColor.array
        let k=restore?1.:h.active?.39+.61*h.hp/h.maxHp:bloom?.048:.65
        for(let i=0,j=run.start*3;i<src.length;i+=3,j+=3){
          out[j]=src[i]*k+strength*.56
          out[j+1]=src[i+1]*k+strength*.28
          out[j+2]=src[i+2]*k+strength*.061
        }
        dirty.add(mesh.instanceColor)
      }
    }
  }
  function commit(){
    for(const attrib of dirty)attrib.needsUpdate=true
    dirty.clear()
  }
  function burst(h){
    if(h.box){h.box.min=Infinity;h.box.max=-Infinity}
    const layer=(h.base-h.point.y)/(5.1*h.scale)
    for(const piece of h.parts){
      const {pivot,velocity,axis,weight}=piece
      const a=rnd()*2*PI
      velocity.copy(pivot).sub(h.center)
      velocity.y=0
      velocity.normalize().multiplyScalar(2.8+rnd()*5.4)
      velocity.x+=cos(a)*(1.5+rnd()*3.4)
      velocity.z+=sin(a)*(1.5+rnd()*3.4)
      velocity.y=-1.3-rnd()*4.1
      velocity.addScaledVector(h.direction,4.2)
      axis.set(rnd()-.5,(rnd()-.5)*.7,rnd()-.5).normalize()
      piece.spin=(.95+rnd()*2.72)/weight
      piece.lag=.069*abs(piece.layer-layer)+rnd()*.083
      piece.sway=rnd()*2*PI
      piece.life=3.48+rnd()*1.36
    }
  }
  function strike(hit,damage,direction,point){
    if(api.rewinding||!hit?.active||targets[hit.index]!==hit||!(damage>0))return 0
    if(!wounded.has(hit))capture(hit)
    hit.point.copy(point||hit.center)
    hit.direction.copy(direction||delta.set(0,-1,0)).normalize()
    hit.age=0;hit.hp=max(0,hit.hp-damage);hit.active=hit.hp>0
    moving.add(hit)
    if(!hit.active)burst(hit)
    light(hit,1);commit()
    return hit.active?0:hit.stories
  }
  function transform(piece,age){
    const t=max(0,age-piece.lag)
    // Keep the 27 m buried pier inside the reef while its exposed foot breaks away.
    const k=piece.layer<0?1-smooth(t/.68):1-smooth((t-piece.life+.96)/.96)
    const drag=(1-exp(-t*.96))/.96
    // The inverted water surface is below these suspended structures.
    // Heavy floors descend faster, light wood spins out in the current.
    position.copy(piece.pivot).addScaledVector(piece.velocity,drag)
    position.y-=piece.weight*5.3*(t-drag)
    if(position.y<182)position.y=174+8*exp((position.y-182)/8)
    position.x+=sin(t*1.67+piece.sway)*drag*.82
    position.z+=cos(t*1.3-piece.sway)*drag*.57
    q.setFromAxisAngle(piece.axis,piece.spin*(drag+t*.21))
    scale.setScalar(k)
    matrix.compose(position,q,scale)
    delta.copy(piece.pivot).multiplyScalar(k).applyQuaternion(q)
    matrix.setPosition(position.sub(delta))
    for(const run of piece.runs){
      const attr=run.bin.mesh.instanceMatrix
      for(let i=run.start,j=0;i<run.end;i++,j+=16){
        source.fromArray(run.matrices,j)
        product.multiplyMatrices(matrix,source).toArray(attr.array,i*16)
      }
      dirty.add(attr)
    }
    return k>0
  }
  let spray
  function finish(){
    spray=bubbles(root,targets,api.mobile,rnd)
  }
  function update(t,dt){
    if(api.rewinding||!moving.size)return
    let wet=false
    for(const h of moving){
      const previous=h.age
      h.age+=dt
      if(previous<.32)light(h,1-smooth(h.age/.32))
      if(h.active){
        if(h.age>=.32)moving.delete(h)
      }else{
        spray.ages[h.index]=h.age
        wet=wet||h.age<3.
        let count=0
        for(const piece of h.parts)if(transform(piece,h.age))count++
        if(!count)moving.delete(h)
      }
    }
    spray.points.visible=wet
    commit()
  }
  function rewind(u){
    if(!wounded.size)return
    const f=1-(1-u)*(1-u)*(1+u)
    for(const h of wounded){
      if(!h.active){
        for(const piece of h.parts)transform(piece,min(piece.life+piece.lag,h.age)*(1-f))
        spray.ages[h.index]=min(3.4,h.age)*(1-f)
      }
      light(h,.4*sin(PI*u))
    }
    spray.points.visible=u<.99
    commit()
  }
  function reset(){
    for(const h of wounded){
      h.active=true;h.hp=h.maxHp;h.age=0
      if(h.box){h.box.min=h.lo;h.box.max=h.hi}
      light(h,0,true)
      for(const piece of h.parts)for(const run of piece.runs){
        const attr=run.bin.mesh.instanceMatrix
        attr.array.set(run.matrices,run.start*16)
        dirty.add(attr)
        run.matrices=run.colors=null
      }
    }
    moving.clear();wounded.clear()
    if(spray){spray.ages.fill(-1);spray.points.visible=false}
    commit()
  }
  return {targets,strike,update,reset,rewind,tower,section,track,finish}
}

function bubbles(root,targets,lite,rnd){
  const count=lite?103:237,centers=[],seeds=[]
  for(const h of targets)for(let i=0;i<count;i++){
    centers.push(h.center.x,h.center.y+(rnd()-.5)*h.half.y*1.32,h.center.z)
    seeds.push(rnd(),rnd(),rnd(),h.index)
  }
  const ages=new Float32Array(targets.length).fill(-1),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(centers,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  const points=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{age:{value:ages}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    attribute vec4 seed;uniform float age[${targets.length}];
    varying float a;
    void main(){
      float t=age[int(seed.w)]-.37*seed.z;
      if(t<0.||t>2.63){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;a=0.;return;}
      float phase=6.283*seed.x;
      float radius=(.28+.72*seed.y)*(5.+7.*(1.-exp(-t*1.91)));
      vec3 p=position+vec3(cos(phase)*radius,-t*(1.8+seed.z*4.6),sin(phase)*radius);
      p.xz+=vec2(.43*sin(6.*t+phase),.35*cos(4.*t+phase*2.));
      vec4 view=viewMatrix*vec4(p,1.);
      a=smoothstep(.0,.11,t)*(1.-smoothstep(.55,2.63,t))*smoothstep(.65,2.8,-view.z);
      gl_PointSize=clamp((28.+135.*seed.y*seed.y)/max(.1,-view.z),1.,21.);
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader:`
    varying float a;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float edge=smoothstep(.23,.416,length(p))*(1.-smoothstep(.413,.5,length(p)));
      float spec=1.-smoothstep(.0,.128,length(p+vec2(.17,.21)));
      gl_FragColor=vec4(.45,1.23,1.51,a*(edge*.42+spec));
    }`
  }))
  points.name='海月灯塔 · 断梁涌沫';points.visible=false;points.frustumCulled=false;points.renderOrder=10
  root.add(points)
  return {points,ages}
}
