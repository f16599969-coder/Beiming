import * as T from 'three'
import {makeShatter} from './breakableFX'

const V=()=>new T.Vector3()
const {abs,cos,sin,min,max}=Math
const Y=new T.Vector3(0,1,0)
const glowKey=(x,y,z)=>[x,y,z].map(n=>Math.round(n*100)).join('/')

// Each storey owns runs of the regular city draw buffers, not additional
// meshes. No copies of their matrices or colours are needed until first hit.
export function createCityRuin(scene,api){
  const targets=[],wounded=new Set(),falling=new Set(),lamps=new Map()
  let current,stack,bellHit,sun,fx,nextShadow=0,activeTime=0,age=0,seed=6391
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  let frame=0,busy=false,starts=0,impact=0
  const dirty=new Set(),spare=[]
  const root=new T.Group()
  root.name='瓦木与烟尘'
  root.visible=false
  scene.add(root)
  // City and court use the same structural solver. Only the visible region
  // spends particle credits. Settled wreckage must survive travelling away,
  // and a citywide blast must not evict the court from the street's pool.
  const street={shown:true},court={shown:false}
  const region=h=>h.center.y>307?court:street
  function regions(low,high){
    const enterStreet=low&&!street.shown,enterCourt=high&&!court.shown
    if(street.shown&&!low||court.shown&&!high){
      if(activeTime>0)fx.reset()
      activeTime=impact=0
    }
    street.shown=low;court.shown=high
    if((enterStreet||enterCourt)&&falling.size&&!api.rewinding){
      // A teleport can expose a mid-collapse storey after the combat tick.
      // Sample it once before the first render, without replaying impacts.
      busy=true
      for(const h of falling)if(h.bodies&&(region(h)===court?enterCourt:enterStreet))move(h,0,true)
      flush()
      shadow()
    }
    const lower=street.settled.show(low),upper=court.settled.show(high)
    root.visible=lower||upper||activeTime>0
  }
  function effects(h){
    if(!region(h).shown)return null
    activeTime=4.55;root.visible=true
    return fx
  }
  function begin(name,x,z,w,d,a,tops,hp,taper=1,opening=0,platform=0){
    stack=[]
    let low=platform
    const c=abs(cos(a)),s=abs(sin(a))
    for(const top of tops){
      const i=stack.length,k=taper**i
      const maxHp=Math.round(hp*(i===0?1:.84))
      const bottom=max(low,opening)
      const h={name,serial:targets.length,center:new T.Vector3(x,(bottom+top)*.5,z),
        half:new T.Vector3((w*c+d*s)*k*.5,(top-bottom)*.5,(d*c+w*s)*k*.5),
        hp:maxHp,maxHp,active:true,low,top,i,stack,boxes:[],runs:new Map(),lights:[]}
      stack.push(h);targets.push(h)
      low=top
    }
    level(0)
  }
  function level(i){current=stack[i]}
  function roof(top){
    if(!current||current.i!==stack.length-1)return
    current.top=max(current.top,top)
    current.half.y=(current.top-current.low)*.5
    current.center.y=current.low+current.half.y
  }
  // Open galleries use separate ray volumes above and below their walkways.
  // Their load-bearing frames still take damage together.
  function part(x,z,w,d,low,top){
    const h=current
    const alias={name:h.name,parent:h,center:new T.Vector3(x,(low+top)*.5,z),
      half:new T.Vector3(w*.5,(top-low)*.5,d*.5),maxHp:h.maxHp,
      get hp(){return h.hp},get active(){return h.active}}
    targets.push(alias)
  }
  function end(){current=stack=null}
  function track(b,i){
    if(!current)return
    let runs=current.runs.get(b)
    if(!runs)current.runs.set(b,runs=[])
    const last=runs[runs.length-1]
    if(last&&last.end===i)last.end++
    else runs.push({first:i,end:i+1})
  }
  function block(b){
    if(current&&b){
      current.boxes.push({b,lo:b.min,hi:b.max})
      if(b.trialTwin)block(b.trialTwin)
    }
  }
  // Floating island pagodas share indexed terrain geometry. Keep the draw
  // call intact and move only vertices owned by the fractured storey.
  function vertices(g,first,end){current.raw={g,first,end}}
  function glow(x,y,z){if(current)lamps.set(glowKey(x,y,z),current)}
  function bell(obj){bellHit=current;current.tower=obj;current.base=obj.position.clone()}
  function finish(){
    scene.traverse(o=>{
      if(o.isDirectionalLight&&o.castShadow)sun=o
      const c=o.geometry?.attributes?.center4
      if(c)for(let i=0;i<c.count;i++){
        const h=lamps.get(glowKey(c.getX(i),c.getY(i),c.getZ(i)))
        if(h)h.lights.push({c,i,size:c.getW(i)})
      }
    })
    lamps.clear()
    if(bellHit)for(const mesh of bellHit.tower.children){
      if(mesh.isInstancedMesh)bellHit.runs.set({mesh},[{first:0,end:mesh.count}])
    }
    for(const h of targets)h.volume=new T.Box3().setFromCenterAndSize(h.center,h.half.clone().multiplyScalar(2))
    fx=makeShatter(root,api.mobile)
    const debris=rubble(root,api.mobile,rnd)
    street.settled=debris('古街 · 残瓦')
    court.settled=debris('星阙 · 残瓦')
  }
  function shadow(){if(sun)sun.shadow.needsUpdate=true}
  function lights(h,factor){
    for(const {i,c,size} of h.lights){c.setW(i,size*factor);c.needsUpdate=true}
  }
  // During a large blast coalesce hundreds of disjoint writes per GPU buffer.
  // Avoid sorting update ranges or issuing a bufferSubData for each plank.
  function changed(attr,first,end){
    if(busy){
      if(!dirty.has(attr)){
        dirty.add(attr);attr._cityLo=first;attr._cityHi=end
      }else{
        attr._cityLo=min(attr._cityLo,first);attr._cityHi=max(attr._cityHi,end)
      }
      return
    }
    if(attr.usage!==T.DynamicDrawUsage&&attr.updateRanges?.length<128)
      attr.addUpdateRange(first*attr.itemSize,(end-first)*attr.itemSize)
    else if(attr.usage!==T.DynamicDrawUsage&&attr.updateRanges?.length===128){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,attr.array.length)
    }
    attr.needsUpdate=true
  }
  function stain(h,point){
    const dark=.25+.75*(h.hp/h.maxHp)
    for(const [b,runs] of h.runs){
      const c=b.mesh.instanceColor
      for(const r of runs){
        if(b.damage){
          for(let i=r.first;i<r.end;i++)b.damage.setXYZW(i,point.x,point.y,point.z,1.12+1.43*(1-h.hp/h.maxHp))
          changed(b.damage,r.first,r.end)
        }
        const lo=r.first*3,hi=r.end*3
        r.color??=c.array.slice(lo,hi)
        for(let i=lo;i<hi;i++)c.array[i]=r.color[i-lo]*dark
        changed(c,r.first,r.end)
      }
    }
    lights(h,dark)
    wounded.add(h)
  }
  function removeCollision(h){
    for(const {b} of h.boxes)b.min=b.max=-1000
    // A single solid backs the entire shop. Shorten that solid in lockstep
    // with its visible facade, retaining the storeys below the break.
    const base=h.stack[0]
    if(h.i&&base.active)for(const {b,hi} of base.boxes){
      if(hi>base.top+.5&&b.max>h.low)b.max=h.low
    }
  }

  const blast=V()
  function flush(){
    busy=false
    for(const a of dirty)changed(a,a._cityLo,a._cityHi)
    dirty.clear()
  }
  function release(h){
    if(h.bodies){
      for(const b of h.bodies)if(spare.length<1024)spare.push(b)
      h.bodies=null
    }
  }
  const rot=new T.Quaternion(),scale=V(),p=V(),offset=V(),impulse=V()
  // Collision, HP, targeting and lamps change atomically. The visible shock
  // front unpacks each affected frame only when it reaches the structure.
  function fracture(h,dir,delay,land,point,force){
    h.active=false;h.hp=0
    wounded.add(h);falling.add(h)
    removeCollision(h);lights(h,0)
    h.land=land;h.elapsed=-delay;h.impacted=false;h.bodies=null
    h.dir=dir.clone();h.force=force;h.point=point?.clone()
    h.duration=Math.sqrt(max(.78,h.center.y-land)/11.4)+.12
    if(h.tower)h.duration=1.62
  }
  function prepare(h){
    const range=h.center.distanceTo(api.camera.position),dir=h.dir
    h.lod=h.tower?0:range>(api.mobile?56:81)?2:range>(api.mobile?25:42)?1:0
    const bodies=h.lod===2?3:h.lod===1?5:api.mobile?7:11
    h.bodies=[]
    h.origin=h.center.clone()
    if(h.tower)h.origin.set(0,h.center.y,0)
    if(h.point){
      const gain=h.lod===2?.22:h.lod===1?.56:1
      effects(h)?.burst(h.point,dir,gain*(1.17+.29*h.force),h.point.y>h.center.y,h.land)
    }else if(h.lod===0&&h.i>0){
      p.set(h.center.x-h.half.x*dir.x,h.top-.34,h.center.z-h.half.z*dir.z)
      effects(h)?.burst(p,dir,.48,true,h.land)
    }
    // Separate load-bearing shell, eaves and the surrounding posts/ornaments.
    for(let i=0;i<bodies;i++){
      const large=i<2
      const a=(i-2)*Math.PI*2/(bodies-2)
      const speed=(large?.22+rnd():1.64+3.8*rnd())*(1+.42*h.force)
      const body=spare.pop()||{v:V(),axis:V(),matrix:new T.Matrix4()}
      body.axis.set(dir.z+rnd()-.5,rnd()*.26-.13,-dir.x+rnd()-.5).normalize()
      const push=1.52+h.force*1.94
      body.v.set(cos(a)*speed+dir.x*push,large?.36:.86+rnd()*3.46,sin(a)*speed+dir.z*push)
      body.speedRot=(large?.28+rnd()*.24:1.45+rnd()*2.17)*(i%2?-1:1)
      h.bodies.push(body)
    }
    for(const [b,runs] of h.runs){
      const attr=b.mesh.instanceMatrix
      for(const r of runs){
        const arr=r.matrix=attr.array.slice(16*r.first,16*r.end)
        r.groups=new Uint8Array(r.end-r.first)
        for(let i=0;i<arr.length;i+=16){
          const dx=arr[i+12]-(h.tower?0:h.center.x),dz=arr[i+14]-(h.tower?0:h.center.z)
          if(h.lod===2){r.groups[i/16]=arr[i+13]>h.center.y?1:0;continue}
          const broad=arr[i]**2+arr[i+1]**2+arr[i+2]**2>h.half.x**2&&arr[i+8]**2+arr[i+9]**2+arr[i+10]**2>h.half.z**2
          r.groups[i/16]=broad?(arr[i+13]>h.center.y?1:0):
            2+Math.floor((Math.atan2(dz,dx)/6.28319+.5)*(bodies-2))%(bodies-2)
        }
      }
    }
    if(h.raw){
      const r=h.raw,positions=r.g.attributes.position.array
      const arr=r.matrix=positions.slice(r.first*3,r.end*3)
      r.groups=new Uint8Array(r.end-r.first)
      for(let j=0;j<arr.length;j+=3){
        const sector=Math.atan2(arr[j+2]-h.center.z,arr[j]-h.center.x)
        r.groups[j/3]=Math.floor(4*(sector/6.28319+.5))%min(4,bodies)
      }
    }
    if(age>=nextShadow){shadow();nextShadow=age+.14}
  }
  function strike(hit,damage,direction,point){
    const h=hit.parent||hit
    if(api.rewinding||!h.active||damage<=0)return 0
    if(h.lastPoint===point&&h.lastPart!==hit&&h.lastAge===age)return 0
    h.lastPoint=point;h.lastAge=age;h.lastPart=hit
    h.hp=max(0,h.hp-damage)
    impulse.copy(direction||Y).normalize()
    const area=point&&hit.volume.distanceToPoint(point)>.35
    if(area){
      hit.volume.clampPoint(point,blast)
      blast.y=max(blast.y,hit.center.y-hit.half.y+.44)
      impulse.subVectors(hit.center,point).normalize()
    }else blast.copy(point||hit.center)
    if(h.hp){
      effects(h)?.burst(blast,impulse,.46,blast.y>h.center.y,h.low)
      stain(h,blast);return 0
    }
    const force=min(1,damage/390)
    const delay=area&&damage>=300?min(.84,point.distanceTo(blast)/132):0
    let count=0
    for(let i=h.i;i<h.stack.length;i++){
      const part=h.stack[i]
      if(!part.active){
        // A second blow can remove the supporting floor mid-collapse.
        // Let the upper debris carry on to the new landing level.
        if(falling.has(part)&&!part.impacted&&part.land>h.low){
          part.land=h.low
          part.duration=Math.sqrt(max(.78,part.center.y-h.low)/11.4)+.12
        }
        continue
      }
      fracture(part,impulse,delay+.084*count,h.low,count?null:blast,force)
      count++
    }
    return count
  }
  function move(h,dt,back=false){
    h.elapsed+=dt
    if(h.elapsed<0)return
    if(!h.bodies){
      if(starts<=0&&h.elapsed<.29)return
      prepare(h);starts--
    }
    const t=h.elapsed,step=max(0,t-h.duration),done=step>.48
    if(!back&&busy&&!done&&h.lod&&t>dt&&(frame+h.serial)%(h.lod===2&&falling.size>100?(api.mobile?8:6):h.lod+1)&&(!step||h.impacted))return
    if(!back&&!h.impacted&&step>0){
      h.impacted=true
      if(effects(h)){
        const strength=min(1.65,.58+.048*(h.center.y-h.land)+.32*h.force)
        const range=api.camera.position.distanceTo(h.center)
        impact=max(impact,min(.74,strength)*min(1,17/max(1,range)))
        if(h.i===0||h.center.y-h.land>12&&!busy)fx.plume(h.center,h.land,max(h.half.x,h.half.z),h.dir)
        const n=h.lod===2?2:h.lod===1?4:api.mobile?6:10
        for(let i=0;i<n;i++){
          const a=i*6.283/n
          p.set(h.center.x+cos(a)*h.half.x*.86,h.land+.09,h.center.z+sin(a)*h.half.z*.86)
          fx.ground(p,i%3===0,strength,cos(a),sin(a),h.lod)
          if(h.lod===0&&i%3===0)fx.burst(p,h.dir,.53,true,h.land)
        }
      }
      if(!busy||h.i===0||h.lod===0)region(h).settled.place(h)
    }
    // All irreversible state changes happen above. Hidden structures need
    // only their final parked pose, not a new GPU buffer at every timestep.
    if(!back&&!done&&!region(h).shown)return
    for(let i=0;i<h.bodies.length;i++){
      const {v,axis,speedRot,matrix}=h.bodies[i]
      const a=t*speedRot*(h.tower?.46:1)
      rot.setFromAxisAngle(axis,a)
      offset.copy(v).multiplyScalar(t)
      offset.y-=t*t*11.4
      if(h.tower)offset.y=t*v.y
      else if(i>1)offset.y=max(offset.y,h.land-h.center.y+.1+.16*abs(sin(15*t)))
      // Dense wall panels buckle vertically, then sink into the dust front.
      const k=max(.005,1-step*(i<2?2.49:2.1))
      scale.set(k,k*(i===0?1-.46*min(1,t/h.duration):1),k)
      p.copy(h.origin).multiply(scale).applyQuaternion(rot)
      offset.add(h.origin).sub(p)
      matrix.compose(offset,rot,scale)
    }
    for(const [b,runs] of h.runs){
      const mesh=b.mesh
      for(const r of runs){
        const dst=mesh.instanceMatrix.array,src=r.matrix
        if(done){
          for(let i=r.first;i<r.end;i++)dst[16*i+13]=-5000
        }else for(let i=r.first;i<r.end;i++){
          const j=i-r.first,A=h.bodies[r.groups[j]].matrix.elements
          // Affine transforms have a constant homogeneous row.
          for(let c=0;c<16;c+=4){
            const k=16*j+c,l=16*i+c,x=src[k],y=src[k+1],z=src[k+2]
            dst[l]=A[0]*x+A[4]*y+A[8]*z+(c===12?A[12]:0)
            dst[l+1]=A[1]*x+A[5]*y+A[9]*z+(c===12?A[13]:0)
            dst[l+2]=A[2]*x+A[6]*y+A[10]*z+(c===12?A[14]:0)
          }
        }
        changed(mesh.instanceMatrix,r.first,r.end)
      }
    }
    if(h.raw){
      const r=h.raw,attr=r.g.attributes.position
      for(let i=r.first;i<r.end;i++){
        if(done)attr.setY(i,-5000)
        else {
          p.fromArray(r.matrix,3*(i-r.first)).applyMatrix4(h.bodies[r.groups[i-r.first]].matrix)
          attr.setXYZ(i,p.x,p.y,p.z)
        }
      }
      changed(attr,r.first,r.end)
    }
    if(h.tower){
      const b=h.bodies[0]
      h.tower.position.copy(h.base).addScaledVector(b.v,t)
      h.tower.position.y-=11.4*t*t
      h.tower.quaternion.setFromAxisAngle(b.axis,t*.224)
      h.tower.scale.y=max(.08,1-.39*min(1,t/h.duration))
      h.tower.visible=!done
    }
    if(done){
      // Remember just the seven launch scalars per chunk. Re-evaluating the
      // same ballistic transform backwards is exact even after the pool is reused.
      h.flight=new Float32Array(h.bodies.length*7)
      h.bodies.forEach((b,i)=>{b.v.toArray(h.flight,i*7);b.axis.toArray(h.flight,i*7+3);h.flight[i*7+6]=b.speedRot})
      falling.delete(h);release(h)
      if(!falling.size)shadow()
    }
  }
  function update(t,dt){
    if(api.rewinding)return
    age+=dt;frame++
    impact=max(0,impact-dt*3.55)
    if(activeTime<=0&&!falling.size)return
    busy=falling.size>(api.mobile?9:20)
    starts=api.mobile?12:22
    if(falling.size&&age>=nextShadow){shadow();nextShadow=age+(busy?.17:.12)}
    for(const h of falling)move(h,dt)
    if(busy)flush()
    if(activeTime>0){
      fx.update(t,dt)
      activeTime=max(0,activeTime-dt)
      if(!activeTime)fx.reset()
    }
  }
  function restore(h){
    if(!wounded.has(h))return
    falling.delete(h);wounded.delete(h)
    release(h)
    h.flight=h.undo=null;h.point=null;h.active=true;h.hp=h.maxHp;h.lastPoint=null
    for(const {b,lo,hi} of h.boxes){b.min=lo;b.max=hi}
    lights(h,1)
    for(const [b,runs] of h.runs){
      const mesh=b.mesh
      for(const r of runs){
        if(r.matrix){
          mesh.instanceMatrix.array.set(r.matrix,r.first*16)
          changed(mesh.instanceMatrix,r.first,r.end)
          r.matrix=r.groups=null
        }
        if(b.damage){
          b.damage.array.fill(0,r.first*4,r.end*4)
          changed(b.damage,r.first,r.end)
        }
        if(r.color){
          mesh.instanceColor.array.set(r.color,r.first*3)
          changed(mesh.instanceColor,r.first,r.end)
          r.color=null
        }
      }
    }
    if(h.raw?.matrix){
      const r=h.raw,attr=r.g.attributes.position
      attr.array.set(r.matrix,3*r.first)
      changed(attr,r.first,r.end)
      r.matrix=r.groups=null
    }
    if(h.tower){
      h.tower.position.copy(h.base)
      h.tower.visible=true;h.tower.scale.setScalar(1);h.tower.quaternion.identity()
    }
    shadow()
  }
  // Distance and storey index offset the same rewind clock so the posts
  // seat before the eaves. Nothing solid is re-enabled during the flight.
  function rewind(progress){
    if(!wounded.size)return
    impact=0;frame++
    if(!progress){activeTime=0;fx.reset();falling.clear()}
    busy=wounded.size>10
    for(const h of wounded){
      if(!h.undo){
        const range=h.center.distanceTo(api.camera.position)
        h.undo={start:h.active?0:max(0,min(h.duration+.479,h.elapsed)),delay:min(.31,.032*h.i+min(.17,range*.0011)+(h.serial%5)*.009),far:range>(api.mobile?61:115)}
        if(h.flight){
          h.bodies=[]
          for(let j=0;j<h.flight.length;j+=7){
            const body=spare.pop()||{v:V(),axis:V(),matrix:new T.Matrix4()}
            body.v.fromArray(h.flight,j);body.axis.fromArray(h.flight,j+3);body.speedRot=h.flight[j+6]
            h.bodies.push(body)
          }
          h.flight=null
        }
      }
      const {start,delay,far}=h.undo
      const u=max(0,min(1,(progress-delay)/.68))
      if(!u||h.undo.done||busy&&far&&u<1&&(frame+h.serial)%(wounded.size>150?7:3))continue
      const f=u*(1.34+.32*u-.66*u*u)
      if(h.bodies){h.elapsed=max(0,start*(1-f));move(h,0,true)}
      if(h.undo.prev==null||h.undo.prev<.36)if(u>=.36)region(h).settled.remove(h)
      h.undo.prev=u
      if(u>.66)lights(h,(u-.66)/.34)
      if(h.active||u>.75){
        const q=h.active?f:(u-.75)*4
        for(const [b,runs] of h.runs)for(const r of runs)if(r.color){
          const attr=b.mesh.instanceColor,k=1-(1-q)*(.75-.75*h.hp/h.maxHp)
          for(let j=0;j<r.color.length;j++)attr.array[r.first*3+j]=r.color[j]*k
          changed(attr,r.first,r.end)
          if(b.damage){
            for(let i=r.first;i<r.end;i++)b.damage.setW(i,(1-q)*(1.12+1.43*(1-h.hp/h.maxHp)))
            changed(b.damage,r.first,r.end)
          }
        }
      }
      h.undo.done=u>=1
    }
    if(busy)flush()
  }
  function restoreBell(){
    if(bellHit){restore(bellHit);street.settled?.remove(bellHit)}
  }
  function reset(){
    busy=wounded.size>18
    for(const h of wounded)restore(h)
    if(busy)flush()
    impact=0
    street.settled?.reset();court.settled?.reset();fx?.reset();activeTime=0;root.visible=false
  }
  return {targets,strike,update,reset,rewind,regions,begin,level,roof,track,block,glow,bell,part,end,finish,vertices,
    get impact(){return impact},get owner(){return current},get bellActive(){return !bellHit||bellHit.active},restoreBell}
}

// Low fragments remain in the footprint. The ring buffer bounds memory and
// draw cost even if the player destroys every house without resetting.
function rubble(root,mobile,rnd){
  const slots=mobile?30:62,num=mobile?26:48
  const g=new T.BoxGeometry(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    p.setXYZ(i,x+.19*y*z,y-.37*x*z,z-.42*x+.18*y)
  }
  g.computeVertexNormals()
  const material=new T.MeshStandardMaterial({roughness:.91})
  material.customProgramCacheKey=()=>'split-timber'
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 shard;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shard=position+vec3(instanceMatrix[3].x,0.,instanceMatrix[3].z);
    `)
    s.fragmentShader='varying vec3 shard;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float fibre=shard.x*46.+shard.y*17.+sin(shard.z*4.5);
      float grain=.87+.22*sin(fibre*3.)+.15*sin(fibre*1.34);
      vec3 cell=floor(shard*vec3(18.,15.,4.));
      float fleck=fract(sin(dot(cell,vec3(14.7,39.1,26.4)))*512.);
      diffuseColor.rgb*=grain*(.57+.61*fleck)*(.74+.38*shard.y);
      diffuseColor.rgb+=vec3(.048,.016,.003)*smoothstep(.944,1.,fleck);
    `)
  }
  return name=>pool(root,g,material,slots,num,rnd,name)
}
function pool(root,g,material,slots,num,rnd,name){
  const mesh=new T.InstancedMesh(g,material,slots*num)
  mesh.name=name;mesh.visible=false;mesh.boundingSphere=new T.Sphere()
  mesh.setColorAt(0,new T.Color(0xffffff));mesh.receiveShadow=true;mesh.count=0
  root.add(mesh)
  const o=new T.Object3D(),color=new T.Color(),used=[]
  const palette=[0x40352e,0x512318,0x90572e,0x36281e,0x3a4e4c,0x37403e,0x736757,0x292a28]
  const coverage=new T.Sphere()
  let at=0,changed=false
  function show(enabled){
    if(enabled&&changed){
      // Skip retired slots at -5000. Expand the support footprint by the
      // longest half-plank plus its resting height, once per changed frame.
      mesh.boundingSphere.makeEmpty()
      for(const h of used)if(h){
        coverage.center.set(h.center.x,h.land,h.center.z)
        coverage.radius=max(h.half.x,h.half.z)+3
        mesh.boundingSphere.union(coverage)
      }
      changed=false
    }
    mesh.visible=enabled&&mesh.count>0&&!mesh.boundingSphere.isEmpty()
    return mesh.visible
  }
  function remove(h){
    const i=used.indexOf(h)
    if(i<0)return
    used[i]=null;changed=true
    for(let k=i*num;k<(i+1)*num;k++)mesh.instanceMatrix.array[16*k+13]=-5000
    mesh.instanceMatrix.needsUpdate=true
  }
  function place(h){
    for(const old of used)if(old?.stack===h.stack&&old.land>h.land)remove(old)
    used[at]=h;changed=true
    for(let j=0;j<num;j++){
      const plank=j<num*.22,k=at*num+j
      const a=rnd()*6.283,r=Math.sqrt(rnd()),sz=plank?.18+rnd()*.22:.16+rnd()*.54
      o.position.set(h.center.x+cos(a)*r*h.half.x,h.land+sz*.18+.16*(1-r),h.center.z+sin(a)*r*h.half.z)
      o.rotation.set(.34*rnd()-.17,rnd()*6.283,.87*rnd()-.35,'YXZ')
      o.scale.set(sz,sz*(plank?.68:.39),plank?min(4,h.half.z)*(.32+.59*rnd()):sz*(.67+rnd()))
      o.updateMatrix();mesh.setMatrixAt(k,o.matrix)
      mesh.setColorAt(k,color.setHex(palette[Math.floor(rnd()*4)+(plank?0:4)]))
    }
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    mesh.count=max(mesh.count,(at+1)*num)
    at=(at+1)%slots
  }
  function reset(){
    at=mesh.count=used.length=0;mesh.visible=changed=false;mesh.boundingSphere.makeEmpty()
  }
  return {remove,place,reset,show}
}
