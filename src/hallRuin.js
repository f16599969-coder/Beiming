import * as T from 'three'
const V=T.Vector3
// Author the hit volumes alongside the actual wall, floor and pillar pieces.
// Puzzle mechanisms remain independent, including their own moving collision.
export function hallRuin(api){
 const targets=[],dismantled=new Set(),wings=[]
 let current=null
 function start(name,x,y,z,w,h,d,maxHp=122,angle=0){
   const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
   const block={name,hp:maxHp,maxHp,center:new V(x,y,z),half:new V((w*c+d*s)/2,h/2,(w*s+d*c)/2),active:true,
      pieces:[],colliders:[],extras:[],lights:[],children:[]}
   targets.push(block);current=block;return block
 }
 function select(x,y,z){
   if(current?.ceiling)return y>208?current.ceiling:current
   if(current)return current
   const wing=wings.find(a=>Math.abs(x-a.center.x)<=a.half.x+1&&Math.abs(z-a.center.z)<=a.half.z+2)
   if(!wing)return null
   return y<207?wing:wing.ceiling
 }
 function box(...args){
   const b=api.box(...args)
   if(current)select(b.x,(b.min+b.max)*.5,b.z).colliders.push([b,b.min,b.max])
   return b
 }
 function chamber(x,z,w,d,h){
   const floor=start('月宫地台',x,205.4,z,w+1,1.45,d+1,238)
   const ceiling=start('月宫飞檐',x,207.2+h,z,w+2.75,3.52,d+2.75,196)
   floor.ceiling=ceiling;floor.children.push(ceiling)
   wings.push(floor);current=floor
 }
 function track(h,mesh,i,matrix){
   if(h)h.pieces.push({mesh,i,matrix})
 }
 function finish(){
   // Felling the supports opens a wing to the ocean.
   for(const h of wings){
     h.columns=targets.filter(a=>a.name==='朱漆柱'&&Math.abs(h.center.x-a.center.x)<=h.half.x&&Math.abs(h.center.z-a.center.z)<=h.half.z)
   }
 }
 const q=new T.Quaternion(),p=new V(),axis=new V(),scale=new V(),tmp=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0)
 function breakOff(h,dir){
   if(!h.active)return 0
   h.active=false;h.hp=0;h.time=0;h.dir=dir.clone()
   for(const [b] of h.colliders)b.max=b.min=-1000
   for(const obj of h.extras)obj.visible=false
   for(const [attr,i] of h.lights){attr.setXYZ(i,0,0,0);attr.needsUpdate=true}
   for(const piece of h.pieces){
     const i=piece.i
     piece.speed=new V(Math.sin(13*i),.62+Math.sin(27*i)*.5,Math.cos(19*i)).addScaledVector(h.dir,.61)
     piece.pivot=new V(Math.sin(23*i),Math.cos(11*i),.54).normalize()
     piece.angle=Math.sin(i*271.83)*1.4
   }
   dismantled.add(h)
   let count=1
   for(const next of h.children)count+=breakOff(next,dir)
   return count
 }
 function strike(h,damage,dir){
   if(api.rewinding||!h.active)return 0
   h.hp=Math.max(0,h.hp-damage)
   if(h.hp)return 0
   let broken=breakOff(h,dir)
   for(const w of wings){
     if(w.ceiling.active&&w.columns.length&&w.columns.filter(h=>h.active).length*2<w.columns.length)broken+=breakOff(w.ceiling,dir)
   }
   return broken
 }
 function update(t,dt,progress){
   if(api.rewinding&&progress==null)return
   for(const h of dismantled){
     if(progress!=null){
       h.back??=Math.min(h.time,3.4)
       const u=Math.min(1,Math.max(0,(progress-(h.name==='月宫飞檐'?.19:.035))/.78))
       h.time=h.back*(1-u)*(1-u)*(1+u)
     }else{
       if(h.time>=3.4)continue
       h.time+=dt
     }
     for(const el of h.pieces){
       const {mesh,i,matrix}=el,k=h.time,f=Math.max(0,Math.min(1,(3.4-k)/1.8))
       matrix.decompose(p,q,scale)
       axis.copy(el.speed).multiplyScalar(2.6*(1-Math.exp(-1.5*k)))
       p.add(axis);p.y+=k*k*.74
       q.premultiply(spin.setFromAxisAngle(el.pivot,el.angle*k))
       mesh.setMatrixAt(i,f>0?tmp.compose(p,q,scale.multiplyScalar(f)):zero)
       mesh.instanceMatrix.needsUpdate=true
     }
   }
 }
 const spin=new T.Quaternion()
 function reset(){
   for(const h of targets){
     h.hp=h.maxHp
     if(h.active)continue
     h.back=null;h.active=true
     for(const [b,lo,hi] of h.colliders){b.min=lo;b.max=hi}
     for(const obj of h.extras)obj.visible=true
     for(const [attr,i,r,g,b] of h.lights){attr.setXYZ(i,r,g,b);attr.needsUpdate=true}
     for(const el of h.pieces){el.mesh.setMatrixAt(el.i,el.matrix);el.mesh.instanceMatrix.needsUpdate=true}
   }
   dismantled.clear()
 }
 return {rewind:u=>update(0,0,u),start,box,chamber,track,finish,strike,update,reset,targets,select,stop(){current=null},
   use(h){current=h},ceiling(){return wings[0].ceiling}}
}

export function combineRuin(city,...parts){
 const groups=[city,...parts.filter(Boolean)],owner=new Map(),targets=[]
 for(const g of groups)for(const b of g.targets){owner.set(b,g);targets.push(b)}
 return {targets,get impact(){return city.impact||0},strike(b,...args){return owner.get(b).strike(b,...args)},
   update(t,dt){for(const g of groups)g.update(t,dt)},
   rewind(u){for(const g of groups)g.rewind(u)},
   reset(){for(const g of groups)g.reset()},
   restoreBell:city.restoreBell,get bellActive(){return city.bellActive}}
}

