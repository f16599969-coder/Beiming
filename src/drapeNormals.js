// Area-weighted indexed normals for CPU-deformed, packed Float32 meshes.
// Same orientation, sum order and zero-area handling as BufferGeometry.
// No per-triangle object operations, no per-frame allocation.
export function drapeNormals(g){
 const {position,normal}=g.attributes
 if(!g.index||!normal||position.isInterleavedBufferAttribute||normal.isInterleavedBufferAttribute||
    position.itemSize!==3||normal.itemSize!==3||normal.normalized||position.normalized){
   g.computeVertexNormals()
   return
 }
 const v=position.array,n=normal.array,ix=g.index.array
 n.fill(0)
 for(let j=0;j<ix.length;j+=3){
   const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3
   const ax=v[a]-v[b],ay=v[a+1]-v[b+1],az=v[a+2]-v[b+2]
   const cx=v[c]-v[b],cy=v[c+1]-v[b+1],cz=v[c+2]-v[b+2]
   const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax
   n[a]+=x;n[a+1]+=y;n[a+2]+=z
   n[b]+=x;n[b+1]+=y;n[b+2]+=z
   n[c]+=x;n[c+1]+=y;n[c+2]+=z
 }
 for(let j=0;j<n.length;j+=3){
   const x=n[j],y=n[j+1],z=n[j+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1)
   n[j]=x*s;n[j+1]=y*s;n[j+2]=z*s
 }
 normal.needsUpdate=true
}
