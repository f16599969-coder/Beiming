import * as T from 'three'
import {clamp} from './ocean'
export function collisions(plain=false){
 const cells=new Map(),all=[],key=(x,z)=>Math.floor(x/8)+Math.floor(z/8)*1024
 function box(x,z,w,d,min,max,angle=0){
   let c=Math.cos(angle),s=Math.sin(angle),id={x,z,w:w/2,d:d/2,c,s,min,max}
   all.push(id)
   let dx=Math.abs(c*w/2)+Math.abs(s*d/2)+.8,dz=Math.abs(s*w/2)+Math.abs(c*d/2)+.8
   for(let i=Math.floor((x-dx)/8);i<=Math.floor((x+dx)/8);i++)
   for(let j=Math.floor((z-dz)/8);j<=Math.floor((z+dz)/8);j++){
    let k=i+j*1024;if(!cells.has(k))cells.set(k,[])
    cells.get(k).push(id)
   }
   return id
 }
 function hit(b,x,z,r){
  let u=x-b.x,v=z-b.z,a=Math.max(0,Math.abs(u*b.c-v*b.s)-b.w),d=Math.max(0,Math.abs(v*b.c+u*b.s)-b.d)
  return a*a+d*d<r*r
 }
 // Only the recessed masonry walls collide. Air above the city, bridge edges
 // and the harbour are open. Crossing the chasm calls the sword.
 const gap=(x,z)=>!plain&&Math.abs(z+82)<11.97&&Math.abs(x)<11.97&&Math.abs(x)>1.88
 function terrain(x,z){
   if(plain)return 0
   if(gap(x,z))return -51
   if(Math.abs(x)<3&&z<=-45&&z> -65)return .55*(z+45)
   if(Math.abs(x)<17&&Math.abs(z+82)<=17)return -11
   return 0
 }
 // A reef is solid only between its hanging underside and its exposed
 // summit. Where the shelf tapers into open water there is no collision.
 // Islands use the very same angular rim and tapered cross section as
 // their visible stone. Below a spire the sky remains completely open.
 const isles=[]
 let baseMin=Infinity,maxTop=-Infinity
 function island(x,z,r,top,depth,rim,profile,crown,crest=0){
   isles.push({x,z,r,top,depth,rim,profile,crown,limit:top+crest})
   baseMin=Math.min(baseMin,top-depth);maxTop=Math.max(maxTop,top+crest)
 }
 function keel(i,x,z){
   let dx=x-i.x,dz=z-i.z
   if(Math.abs(dx)>i.r*1.39||Math.abs(dz)>i.r*1.39)return Infinity
   const angle=Math.atan2(dz,dx),v=Math.hypot(dx,dz)/(i.r*i.rim(angle))
   return v<1?i.top-i.depth*(i.profile?i.profile(angle,v):1):Infinity
 }
 function summit(i,x,z){
   if(!i.crown)return i.top
   const dx=x-i.x,dz=z-i.z,a=Math.atan2(dz,dx)
   return i.top+i.crown(a,Math.hypot(dx,dz)/(i.r*i.rim(a)))
 }
 let bed
 function setShelf(yAt){bed=yAt}
 const upper=h=>256+(256-h)*.106
 function test(x,z,y,h=1.72,r=.31,step=.47){
   if(bed&&y>176&&y<266){
     const b=bed(x,z)
     if(b<256&&y+h>b&&y+step<upper(b))return true
   }
   if(y+h>baseMin&&y<maxTop)for(const i of isles)if(y+step<i.limit&&y+h>keel(i,x,z)&&y+step<summit(i,x,z))return true
   if(surface(x,z,y)>y+step)return true
   for(let b of cells.get(key(x,z))||[])if(b.max>y+step&&b.min<y+h&&hit(b,x,z,r))return true
   return false
 }
 const tris=new Map(),landscapes=[]
 // Bucket real mountain and sky island faces so an airborne rider can touch down.
 function land(points,idx,start,floating,dynamic=null){
   // A landslide changes elevation but keeps the plan of the mesh fixed.
   // Retain the original vertex offsets so the 8 m index survives deformation.
   const source=dynamic?landscapes.push(dynamic):0
   for(let i=start;i<idx.length;i+=3){
     let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
     let x=points[a],z=points[a+2],y=points[a+1]
     let ux=points[b]-x,uz=points[b+2]-z,uy=points[b+1]-y
     let vx=points[c]-x,vz=points[c+2]-z,vy=points[c+1]-y,det=ux*vz-vx*uz
     if(Math.abs(det)<1e-4||Math.max(y,y+uy,y+vy)<0)continue
     const face=[x,z,source?a+1:y,vz/det,-vx/det,-uz/det,ux/det,source?b+1:uy,source?c+1:vy,+floating,source]
     for(let px=Math.floor(Math.min(x,x+ux,x+vx)/8);px<=Math.floor(Math.max(x,x+ux,x+vx)/8);px++)
     for(let pz=Math.floor(Math.min(z,z+uz,z+vz)/8);pz<=Math.floor(Math.max(z,z+uz,z+vz)/8);pz++){
       let k=px+pz*1024;if(!tris.has(k))tris.set(k,[]);tris.get(k).push(face)
     }
   }
 }
 function surface(x,z,y){
   let best=terrain(x,z)
   const faces=tris.get(key(x,z));if(!faces)return best
   for(const f of faces){
     const dx=x-f[0],dz=z-f[1],u=dx*f[3]+dz*f[4],v=dx*f[5]+dz*f[6]
     if(u<0||v<0||u+v>1)continue
     let h
     if(f[10]){
       const p=landscapes[f[10]-1].points
       h=(1-u-v)*p[f[2]]+u*p[f[7]]+v*p[f[8]]
     }else h=f[2]+u*f[7]+v*f[8]
     if(h>best&&(!f[9]||h<=y+.78))best=h
   }
   return best
 }
 function floor(x,z,y){
   let level=surface(x,z,y)
   if(y+.48>baseMin)for(const i of isles)if(y+.48>=i.top&&i.limit>level&&keel(i,x,z)<Infinity){const edge=summit(i,x,z);if(y+.48>=edge&&edge>level)level=edge}
   if(bed&&y>=255.48){const b=bed(x,z);if(b<256&&upper(b)<y+.5)level=Math.max(level,upper(b))}
   for(let b of cells.get(key(x,z))||[])if(b.max>level&&b.max<y+.48&&hit(b,x,z,.3))level=b.max
   return level
 }
 function ceiling(x,z,y){
   let top=Infinity
   if(y<maxTop&&y>221)for(const i of isles){const base=keel(i,x,z);if(y<base)top=Math.min(top,base-1.72)}
   if(bed&&y>176&&y<256){const b=bed(x,z);if(b<256&&y<b)top=b-1.88}
   for(let b of cells.get(key(x,z))||[])if(b.min>=y+1.7&&hit(b,x,z,.3))top=Math.min(top,b.min-1.72)
   return top
 }
 function occluded(x,y,z){
  if(y>baseMin-.23&&y<maxTop+.23)for(const i of isles)if(y<i.limit+.19&&y>keel(i,x,z)-.2&&y<summit(i,x,z)+.19)return true
  if(y<surface(x,z,y)+.18)return true
  if(bed&&y>176&&y<266){const b=bed(x,z);if(b<256&&y>b-.22&&y<upper(b)+.12)return true}
  for(let b of cells.get(key(x,z))||[])if(b.min-.17<y&&b.max+.17>y&&hit(b,x,z,.21))return true
  return false
 }
 return {box,land,island,setShelf,gap,terrain,test,floor,ceiling,occluded,all}
}
