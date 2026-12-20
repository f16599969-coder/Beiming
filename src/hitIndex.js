// The destructible hulls have fixed bounds even while their visual shards move.
// Query this tree before narrow-phase tests. Two buffers keep sweeps and ray
// tests independent when a hit starts a resident's counterattack.
import * as T from 'three'
export function hitIndex(targets){
 const rays=[],areas=[],tmp=new T.Vector3(),N=10
 function build(items){
   const bounds=new T.Box3()
   for(const b of items)bounds.union(b.volume)
   if(items.length<=N)return {bounds,items}
   const d=bounds.getSize(tmp),axis=d.x>d.z?(d.y>d.x?'y':'x'):d.y>d.z?'y':'z'
   items.sort((a,b)=>a.center[axis]-b.center[axis])
   const mid=items.length>>1
   return {bounds,a:build(items.slice(0,mid)),b:build(items.slice(mid))}
 }
 const tree=build(targets.slice())
 let ray,dist,p,rad
 function beam(node){
   const box=node.bounds
   if(!box.containsPoint(ray.origin)&&(!ray.intersectBox(box,tmp)||tmp.distanceToSquared(ray.origin)>dist))return
   if(node.items){for(const b of node.items)if(b.active)rays.push(b)}
   else{beam(node.a);beam(node.b)}
 }
 function sphere(node){
   if(node.bounds.clampPoint(p,tmp).distanceToSquared(p)>rad)return
   if(node.items){
     for(const b of node.items)if(b.active&&b.volume.clampPoint(p,tmp).distanceToSquared(p)<=rad)areas.push(b)
   }else{sphere(node.a);sphere(node.b)}
 }
 return {
   beam(line,d){ray=line;dist=d*d;rays.length=0;beam(tree);return rays},
   near(point,r){p=point;rad=r*r;areas.length=0;sphere(tree);return areas}
 }
}
