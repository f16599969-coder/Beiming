import * as T from 'three'

const {min,max,abs,sqrt,cos,sin,floor}=Math
const V=T.Vector3
const sat=x=>max(0,min(1,x))

// The terrain mesh includes pagoda roofs and lanterns. Index only natural
// material, in small strips of the original grid. Their XZ footprint never
// expands and their altitude only decreases, so this BVH survives every cut.
function terrainIndex(g,regions,sections){
  const p=g.attributes.position.array,idx=g.index.array
  const a=new V(),b=new V(),c=new V(),point=new V(),ray=new T.Ray()
  const leaves=[]
  for(const reg of regions)reg.box=new T.Box3()
  for(const {first,cols,rows,region} of sections){
    for(let r=0;r<rows;r+=5)for(let j=0;j<cols;j+=6){
      const box=new T.Box3(),start=first+(r*cols+j)*6
      const count=min(6,cols-j)*6,step=cols*6,end=start+step*min(5,rows-r)
      for(let l=start;l<end;l+=step){
        for(let k=l;k<l+count;k++)box.expandByPoint(point.fromArray(p,idx[k]*3))
      }
      if(box.max.y<=0)continue
      if(region.island)region.baseY=region.bed=min(region.bed??Infinity,box.min.y)
      box.min.y=min(0,box.min.y)
      region.box.union(box)
      leaves.push({box,start,count,step,end,region})
    }
  }
  function split(nodes){
    if(nodes.length===1)return nodes[0]
    const box=new T.Box3()
    for(const node of nodes)box.union(node.box)
    const axis=box.max.x-box.min.x>box.max.z-box.min.z?'x':'z'
    nodes.sort((a,b)=>a.box.max[axis]+a.box.min[axis]-b.box.max[axis]-b.box.min[axis])
    const i=nodes.length>>1
    return {box,left:split(nodes.slice(0,i)),right:split(nodes.slice(i))}
  }
  const root=split(leaves)
  let distance,best,region
  function search(node){
    if(!node.box.containsPoint(ray.origin)){
      if(!ray.intersectBox(node.box,point)||point.distanceToSquared(ray.origin)>distance*distance)return
    }
    if(node.left){search(node.left);search(node.right);return}
    for(let k=node.start;k<node.end;k+=node.step){
      for(let i=k;i<k+node.count;i+=3){
        a.fromArray(p,idx[i]*3);b.fromArray(p,idx[i+1]*3);c.fromArray(p,idx[i+2]*3)
        if(max(a.y,b.y,c.y)<=0||!ray.intersectTriangle(a,b,c,false,point)||point.y<.01)continue
        const s=point.distanceToSquared(ray.origin)
        if(s>.000004&&s<distance*distance){
          best=i;region=node.region;distance=sqrt(s)
        }
      }
    }
  }
  const normal=new V()
  function trace(from,dir,limit){
    if(limit<=0||from.y>148&&from.y+dir.y*limit>148)return null
    // There is no rock in the central 140 m square.
    if(abs(from.x)+abs(dir.x)*limit<70&&abs(from.z)+abs(dir.z)*limit<70)return null
    ray.set(from,dir);distance=limit;best=-1
    search(root)
    if(best<0)return null
    a.fromArray(p,idx[best]*3);b.fromArray(p,idx[best+1]*3);c.fromArray(p,idx[best+2]*3)
    T.Triangle.getNormal(a,b,c,normal)
    if(normal.dot(dir)>0)normal.negate()
    const hit={mountain:true,active:true,name:region.island?'悬岛岩脉':'山体'}
    return {hit,point:ray.at(distance,new V()),normal:normal.clone(),dist:distance}
  }
  return trace
}

function changed(attr,start,end){
  const size=attr.itemSize
  if(attr.updateRanges.length<110)attr.addUpdateRange(start*size,(end-start)*size)
  else if(attr.updateRanges.length===110)attr.addUpdateRange(0,attr.array.length)
  attr.needsUpdate=true
}

function rebuildFaceNormals(g,chunk){
  const {first,last,index,endIndex}=chunk
  const p=g.attributes.position.array,n=g.attributes.normal.array,idx=g.index.array
  n.fill(0,3*first,3*last)
  for(let i=index;i<endIndex;i+=3){
    const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2]
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
  }
  for(let i=3*first;i<3*last;i+=3){
    const l=sqrt(n[i]*n[i]+n[i+1]*n[i+1]+n[i+2]*n[i+2])
    if(l>.000001){n[i]/=l;n[i+1]/=l;n[i+2]/=l}
    else n[i+1]=1
  }
  for(const attr of [g.attributes.normal,g.attributes.position,g.attributes.wound])changed(attr,first,last)
}

export function erodible(scene,api,uniforms,g,sprig,sheet,spray,regions,sections){
  const trace=terrainIndex(g,regions,sections)
  const fall=avalanche(scene,api,uniforms)
  const {position,normal}=g.attributes,heights=position.array,rest=new Float32Array(position.count)
  for(let i=0;i<position.count;i++)rest[i]=heights[i*3+1]
  const wound=new T.BufferAttribute(new Float32Array(position.count*2),2);g.setAttribute('wound',wound)
  const trees=sprig.attributes.base,water=sheet.attributes.crest,haze=spray.attributes.origin
  const canopy=trees.array.slice(),crests=water.array.slice(),mist=haze.array.slice()
  const altered=new Set(),pending=new Set(),near=new V(),fragment=new V()
  let hits=0,broken=0,toppled=0,retired=0,changedVertices=0,lastTime=0

  function clearDecorations(reg,point,radius,lowY,highY){
    let dirty=false
    for(let i=reg.trees;i<reg.endTrees;i++){
      const y=trees.getY(i)
      if(y<lowY-5||y>highY+7||y< -90)continue
      const dx=trees.getX(i)-point.x,dz=trees.getZ(i)-point.z
      if(dx*dx+dz*dz>radius*radius)continue
      trees.setY(i,-1500);toppled++;dirty=true
    }
    if(dirty)changed(trees,reg.trees,reg.endTrees)
    if(!reg.island)return
    for(let i=0;i<water.count;i++){
      const x=water.getX(i),y=water.getY(i),z=water.getZ(i)
      if(y<lowY-3||y>highY+8||y< -90)continue
      if((x-point.x)**2+(z-point.z)**2>radius*radius)continue
      water.setY(i,-1500);retired++;changed(water,i,i+1)
      // The spray originates a short way downstream from the lip.
      for(let j=0;j<haze.count;j++){
        if((haze.getX(j)-x)**2+(haze.getZ(j)-z)**2<22*22){
          haze.setY(j,-1500);changed(haze,j,j+1)
        }
      }
    }
  }
  function strike(point,power,dir,radius=0,column=false,one=null){
    if(api.rewinding||!point||!(power>0)||point.y>162||point.y< -10)return 0
    const r=column?max(9,radius):max(10.5+min(25,power*.035),radius*1.32)
    if(max(abs(point.x),abs(point.z))+r<70)return 0
    const drop=column?240:min(198,9+power*.18)
    const r2=r*r,top=column?180:point.y+r*1.5,low=column?-20:point.y-drop*.88
    let count=0,pieces=0
    for(const reg of one?[one]:regions){
      reg.box.clampPoint(point,near)
      if((near.x-point.x)**2+(near.z-point.z)**2>r2||near.y<low)continue
      const island=reg.island
      // A low flying slash must pass under an intact floating island.
      if(island&&top<reg.bed)continue
      let cuts=0,local=0
      for(let i=reg.first;i<reg.last;i++){
        const id=i*3,x=heights[id],y=heights[id+1],z=heights[id+2]
        if(y<.025)continue
        const d=(x-point.x)**2+(z-point.z)**2
        if(d>=r2)continue
        const depth=column?1:sat((y-low)/max(2,point.y-low)*1.5)
        if(!depth)continue
        // Shear off the cliff directly above the wound too. Keep a tapered
        // spine below an intact temple. The final judgement removes both.
        const shield=!one&&island?.levels?sat((sqrt((x-island.x)**2+(z-island.z)**2*1.32)/island.r-.34)*4):1
        if(shield===0)continue
        const attenuation=1-d/r2
        const strata=1+.113*sin(x*1.56+z*.67)+.083*cos(z*.86-x*.39)
        const above=column?0:max(0,y-top)
        const fallBy=(drop*strata+above*.87)*attenuation*depth*shield
        if(fallBy<.08)continue
        const dest=max(-5,y-fallBy),delta=y-dest
        heights[id+1]=dest
        if(island)reg.bed=min(reg.bed,dest)
        wound.setXY(i,min(1,(rest[i]-dest)*.129+.18),uniforms.now.value)
        if(local<delta){fragment.set(x,y,z);local=delta}
        if(rest[i]===y)changedVertices++
        cuts++
      }
      if(!cuts)continue
      count++;altered.add(reg);pending.add(reg)
      clearDecorations(reg,point,r,low,200)
      if(pieces<4&&local>1&&column){
        fall.erupt(fragment,dir,1.2);pieces++
      }
    }
    if(count){
      hits++;broken+=count
      if(!column)fall.erupt(point,dir,min(1.5,.53+power/630))
    }
    return count
  }
  // Only heights deform. Store one scalar per vertex and build a short
  // rewind track for damaged regions only, shared with the collision grid.
  let backward=0
  function rewind(u){
    if(u<.024)return
    backward++
    let slot=0
    for(const reg of altered){
      if(reg.closed)continue
      if(altered.size>36&&(backward+slot++)%(api.mobile?7:5)&&u<.971)continue
      if(!reg.back){
        const from=reg.back=new Float32Array((reg.last-reg.first)*2)
        for(let i=reg.first,j=0;i<reg.last;i++,j+=2){from[j]=heights[i*3+1];from[j+1]=wound.getX(i)}
      }
      const k=sat((u-.025)/.85),rise=k*k*(3-2*k)
      for(let i=reg.first,j=0;i<reg.last;i++,j+=2){
        const y=reg.back[j]
        if(rest[i]===y)continue
        heights[3*i+1]=y+(rest[i]-y)*rise
        wound.setX(i,reg.back[j+1]*(1-rise))
      }
      changed(position,reg.first,reg.last);changed(wound,reg.first,reg.last)
      pending.add(reg);reg.closed=u>=.875
    }
    if(u>.88&&altered.size)for(const [attr,values] of [[trees,canopy],[water,crests],[haze,mist]]){
      if(attr.array._back)continue
      attr.array.set(values);attr.array._back=true;changed(attr,0,attr.count)
    }
  }
  function reset(){
    for(const reg of altered){
      reg.closed=false;reg.back=null
      if(reg.island)reg.bed=reg.baseY
      for(let i=reg.first;i<reg.last;i++)heights[i*3+1]=rest[i]
      rebuildFaceNormals(g,reg)
      wound.array.fill(0,reg.first*2,reg.last*2)
      for(const attr of [position,normal,wound])changed(attr,reg.first,reg.last)
    }
    for(const [attr,values] of [[trees,canopy],[water,crests],[haze,mist]]){
      attr.array._back=false;attr.array.set(values);changed(attr,0,attr.count)
    }
    altered.clear();pending.clear()
    hits=broken=toppled=retired=changedVertices=0;fall.reset()
  }
  function update(t){
    for(const reg of pending)rebuildFaceNormals(g,reg)
    pending.clear()
    fall.update(t,min(.08,max(0,t-lastTime)));lastTime=t
  }
  // The catastrophe marches through the real terrain ranges once. Limit
  // the work per frame rather than scanning the entire mesh for each hit.
  const faults=regions.filter(r=>!r.box.isEmpty()).map(reg=>{
    const core=reg.box.getCenter(new V()),size=reg.box.getSize(new V())
    core.y=min(110,max(1,core.y))
    return {core,reg,r:Math.hypot(size.x,size.z)*.91+6}
  })
  function shear(fault,dir){return strike(fault.core,2400,dir,fault.r,true,fault.reg)}
  return {trace,strike,reset,rewind,update,faults,shear,get status(){
    return {regions:regions.length,damaged:altered.size,hits,broken,toppled,retired,changedVertices,rocks:fall.rocks}
  }}
}

// Bounded debris and dust pools. The first stones ricochet, smaller chips
// disperse before contact. A second dust plume follows the landing.
function avalanche(scene,api,uniforms){
  const root=new T.Group();root.name='山崩 · 飞岩';scene.add(root)
  const maxR=api.mobile?116:330,maxD=api.mobile?54:144
  const geometry=new T.DodecahedronGeometry(1,0)
  const rock=new T.InstancedMesh(geometry,new T.MeshPhongMaterial({
    color:0xffffff,flatShading:true,shininess:9,specular:0x201915
  }),maxR)
  const shade=new T.Color()
  let seed=113719
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<maxR;i++){
    const hue=rnd()
    shade.setRGB(.09+.21*hue,.088+.18*hue,.081+.17*hue)
    rock.setColorAt(i,shade)
  }
  rock.frustumCulled=false;rock.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rock.count=0;root.add(rock)
  const plane=new T.PlaneGeometry(1,1)
  const life=new T.InstancedBufferAttribute(new Float32Array(maxD*3),3)
  life.setUsage(T.DynamicDrawUsage);plane.setAttribute('life',life)
  const dust=new T.InstancedMesh(plane,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 life;
      varying vec3 blob;
      varying float range;
      void main(){
        vec4 p=viewMatrix*instanceMatrix[3];
        range=length(p.xyz);
        float a=life.z+.53*life.x;
        p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*life.y;
        gl_Position=projectionMatrix*p;
        blob=vec3(uv,life.x);
      }`,
    fragmentShader:`
      varying vec3 blob;
      varying float range;
      uniform sampler2D rock;
      uniform float eclipse;
      void main(){
        vec2 p=blob.xy-.5;
        float age=blob.z;
        float mist=texture2D(rock,blob.xy*.72+vec2(.044*age,-.31*age)).r;
        float fine=texture2D(rock,p*1.33+mist*.18-.107*age).r;
        float r=length(p)+.26*(mist-.52)+.13*(fine-.5);
        float density=(1.-smoothstep(.15,.46,r))*smoothstep(.0,.15,age)*(1.-smoothstep(.21,1.,age));
        density*=smoothstep(.15,.77,.46*mist+.63*fine)*smoothstep(2.,13.,range);
        vec3 c=mix(vec3(.115,.097,.087),vec3(.88,.747,.555),mist*.67+fine*.37+p.y*.46);
        c+=vec3(.92,.195,.012)*pow(1.-age,8.);
        c=mix(c,vec3(.26,.42,.51),smoothstep(67.,391.,range));
        gl_FragColor=vec4(c*(1.-.69*eclipse),density*.96);
      }`
  }),maxD)
  dust.frustumCulled=false;dust.instanceMatrix.setUsage(T.DynamicDrawUsage)
  dust.count=0;root.add(dust);root.visible=false
  const boulders=Array.from({length:maxR},()=>({p:new V(),v:new V(),size:new V(),age:-1,axis:new V()}))
  const smoke=Array.from({length:maxD},()=>({p:new V(),v:new V(),age:-1}))
  const obj=new T.Object3D(),matrix=new T.Matrix4()
  let ri=0,di=0
  function puff(p,power,ground=false){
    const e=smoke[di++%maxD]
    e.p.copy(p);e.age=0;e.wait=0;e.span=1.28+1.96*rnd()
    e.w=power*(8.5+10.5*rnd());e.angle=6.28*rnd()
    const a=rnd()*6.283,r=(ground?3:1)+3.75*rnd()
    e.v.set(sin(a)*r,1.6+3*rnd(),cos(a)*r)
    return e
  }
  function erupt(p,dir,factor){
    root.visible=true
    const n=api.mobile?16:41
    for(let i=0;i<n;i++){
      const rock=boulders[ri++%maxR],a=rnd()*6.283
      const speed=(2.9+9.2*rnd())*factor,r=powerSize(rnd())*factor
      rock.p.copy(p);rock.age=0;rock.span=2.45+rnd()*2.41
      rock.p.x+=sin(a)*(1+4.1*rnd()*factor);rock.p.z+=cos(a)*(1+4.1*rnd()*factor)
      rock.p.y=max(.1,rock.p.y+(6*rnd()-1)*factor)
      rock.v.set(sin(a)*speed,(3+8.1*rnd())*factor,cos(a)*speed)
      if(dir)rock.v.addScaledVector(dir,-5.32)
      rock.axis.set(rnd()-.5,rnd()-.5,rnd()-.5).normalize()
      rock.size.set(r,r*(.46+.69*rnd()),r*(.53+.78*rnd()))
      rock.turn=(2+rnd()*4.46)/(1+r*.33)
      rock.bounces=0
      rock.trailing=r>1&&i%2===0
      rock.trail=.32
      if(i%3===0)puff(rock.p,factor)
    }
    // Dense sheets of dust detach from the fault in stages. Chunks push
    // through the faster shock front, leaving thinner trails behind them.
    const count=api.mobile?5:13
    for(let i=0;i<count;i++){
      const e=puff(p,factor*(1.11+.51*rnd())),a=6.283*i/count
      e.wait=.04+.33*rnd()
      e.p.y=max(.25,e.p.y+(rnd()*15-9)*factor)
      e.p.x+=factor*6.9*sin(a);e.p.z+=factor*6.9*cos(a)
      e.v.set(11*sin(a),-2-15*rnd(),11*cos(a))
      if(dir)e.v.addScaledVector(dir,-9.7)
    }
  }
  function powerSize(t){return .115+1.65*t**4}
  function update(time,dt){
    if(!root.visible)return
    rock.count=0;dust.count=0
    for(const e of boulders){
      if(e.age<0)continue
      e.age+=dt
      if(e.age>=e.span){e.age=-1;continue}
      e.v.y-=19.62*dt
      e.p.addScaledVector(e.v,dt)
      if(e.trailing&&e.age>e.trail&&e.p.y>3){
        e.trail+=.46
        const tail=puff(e.p,.36)
        tail.v.copy(e.v).multiplyScalar(.28)
        tail.span=.89
      }
      if(e.p.y<=e.size.y*.7){
        if(!e.bounces&&e.size.x>.67)puff(e.p,.66,true)
        if(e.bounces>1){e.age=-1;continue}
        e.p.y=e.size.y*.7;e.v.y*=-.28;e.v.multiplyScalar(.71);e.bounces++
      }
      obj.position.copy(e.p)
      obj.quaternion.setFromAxisAngle(e.axis,e.turn*e.age)
      obj.scale.copy(e.size).multiplyScalar(sat((e.span-e.age)*2.15))
      obj.updateMatrix();rock.setMatrixAt(rock.count++,obj.matrix)
    }
    for(const e of smoke){
      if(e.age<0)continue
      if(e.wait>0){e.wait-=dt;continue}
      e.age+=dt
      if(e.age>=e.span){e.age=-1;continue}
      e.p.addScaledVector(e.v,dt)
      if(e.p.y<.46){e.p.y=.46;e.v.y=1.65}
      e.v.multiplyScalar(Math.exp(-dt*.64))
      matrix.makeTranslation(e.p.x,e.p.y,e.p.z)
      const q=e.age/e.span
      life.setXYZ(dust.count,q,e.w*(.22+sqrt(q)*1.24),e.angle)
      dust.setMatrixAt(dust.count++,matrix)
    }
    root.visible=!!(dust.count||rock.count)
    if(dust.count){life.needsUpdate=true;dust.instanceMatrix.needsUpdate=true}
    if(rock.count)rock.instanceMatrix.needsUpdate=true
  }
  function reset(){
    for(const e of boulders)e.age=-1
    for(const e of smoke)e.age=-1
    rock.count=dust.count=di=ri=0;root.visible=false
  }
  return {update,erupt,reset,get rocks(){return rock.count}}
}
