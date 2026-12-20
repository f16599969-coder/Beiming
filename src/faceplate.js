import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Lacquer fitted around the cheekbones. Use the same attachment as the head,
// so gilded lines stay on the surface at every turn and during hit reactions.
export function faceplate(head,id){
 const {sin,cos,abs,pow,PI}=Math
 const black=[0x071f27,0xe8e0ca,0x420f0a,0x17172c,0xc1d1c9,0x09312a,0x111721][id]
 const gold=[0xce9952,0x95653c,0xd39b4c,0xb39186,0x766452,0xc18c4f,0xa5b4bd][id]
 const jade=[0x1ce2ca,0x79cff2,0xfb5a2d,0xa399ff,0x37aabc,0x9deab4,0xe13a48][id]
 const shape=[.89,.7,1,.92,.67,.86,1][id]
 const parts=[],V=T.Vector3
 function part(g,color){
   const o=g.index?g.toNonIndexed():g
   o.deleteAttribute('uv')
   const array=new Float32Array(o.attributes.position.count*3),c=new T.Color(color)
   for(let i=0;i<array.length;i+=3)c.toArray(array,i)
   o.setAttribute('color',new T.BufferAttribute(array,3));parts.push(o)
 }
 function rim(points,r=.00086,c=gold){
   part(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(10,points.length*2),r,5,false),c)
 }
 function gem(pos,size,c){
   const g=new T.OctahedronGeometry(1)
   g.scale(...size);g.translate(...pos.toArray());part(g,c)
 }
 function at(u,v,lift=0){
   const a=u*1.38,flank=abs(u),fold=Math.exp(-u*u*105)
   const y0=.085+.008*fold+.017*flank**3-.004*sin(PI*flank)
   const y1=.016-.02*shape+flank**2*.055-.003*fold
   const z=.109+.009*fold+.0033*sin(PI*v)-.012*v*v+.0018*cos(6*PI*u+v*3.4)
   return new V(sin(a)*(.077-.022*v+.003*fold+lift),y0*(1-v)+y1*v,-cos(a)*(z+lift))
 }
 const W=44,H=18,points=[],indices=[]
 for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
   points.push(at(i*2/W-1,j/H))
   if(j&&i){const k=j*(W+1)+i;indices.push(k-W-2,k-1,k,k-W-2,k,k-W-1)}
 }
 const surface=new T.BufferGeometry().setFromPoints(points);surface.setIndex(indices);surface.computeVertexNormals()
 part(surface,black)
 const line=(fn,r,c)=>rim(Array.from({length:22},(_,i)=>fn(i/21)),r,c)
 for(const v of [0,.074,.948,1])line(t=>at(t*2-1,v,.00055),v===0||v===1?.00134:.00043,gold)
 for(const sign of [-1,1]){
   for(let i=0;i<(id%2?3:5);i++){
     line(t=>at(sign*(.032+.62*t),.26+i*.108-(.14+.037*i)*t+.052*sin(6.3*t+i*.56),.001),i===0?.00084:.00042,i===1?jade:gold)
   }
   for(let i=0;i<5;i++){
     const u=.08+.117*i
     gem(at(sign*u,.14+.012*sin(i*2),.0015),[.001,.0015,.001],gold)
   }
   rim([at(sign,.08),new V(sign*.08,.107,.005),new V(sign*.067,.129,.067)],.0028,black)
   if(id===2||id===6)for(let i=0;i<3;i++){
      const a=at(sign*(.48+i*.13),.36-i*.04,.001)
      rim([a,new V(a.x*1.2,a.y+.008,a.z-.005),new V(sign*(.07+.007*i),.115+.007*i,-.057+.008*i)],.0016)
   }
   if(id===3||id===4){
     line(t=>new V(sign*(.006+.071*t),.126+.026*t-.006*sin(t*5),-.102+.053*t*t),.004,black)
     line(t=>new V(sign*(.008+.071*t),.129+.026*t-.006*sin(t*5),-.106+.053*t*t),.001,gold)
   }
 }
 rim([at(0,.08,.001),at(0,.54,.002),at(0,.97,.001)],.00085)
 gem(at(0,.36,.003),[.0062,.013,.0042],gold);gem(at(0,.36,.0055),[.0038,.009,.0033],jade)
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.36,roughness:.38})
 const mesh=new T.Mesh(mergeGeometries(parts),mat)
 mesh.name='云纹覆面';mesh.visible=id>1;head.add(mesh);return mesh
}
