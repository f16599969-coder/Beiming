import * as T from 'three'
import {scans,grain} from './scans'

// A double-sided cut in world space. Looking through either side reveals
// a second star field. The sky inside has parallax independent of the rim.
export function riftGlass(parent,api,env){
 const root=new T.Group(),v=new T.Vector4(),tau=Math.PI*2
 root.name='虚空 · 裂口';root.visible=false;parent.add(root)
 root.userData.primeLighting=true
 const shader=new T.ShaderMaterial({
   uniforms:{foam:env.fields.foam,chasm:{value:v},stone:{value:scans.basalt.map}},
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`
     varying vec2 st;varying vec3 w;
     void main(){
       st=uv*2.-1.;w=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
     }`,
   fragmentShader:`
     uniform sampler2D foam,stone;uniform vec4 chasm;
     varying vec2 st;varying vec3 w;
     mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
     float foil(float x,float k){return 1./(1.+x*x*k*k);}
     float stars(vec2 uv){
       vec2 a=floor(uv);vec2 b=fract(uv)-.5;
       float h=fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);
       return smoothstep(.926,.985,h)*pow(max(0.,1.-length(b)*4.),4.);
     }
     void main(){
       float t=chasm.x,open=chasm.y,chief=chasm.z;
       vec2 p=st;
       p.x-=.123*p.y+.053*sin(6.1*p.y)+.029*sin(p.y*17.);
       float beach=abs(p.y);
       float curl=texture2D(foam,vec2(p.y*.59-.017*t,p.x*.45)).g-.5;
       float grain=texture2D(foam,p*vec2(1.4,2.5)-vec2(.0,.036*t)).b-.48;
       float splinter=abs(fract(p.y*7.+.28*curl)-.5)-.25;
       float width=smoothstep(.0,.72,open)*pow(max(0.,1.-beach*1.28),1.33);
       float scar=abs(p.x+curl*.14+grain*.04+splinter*.096)-width*(.328+.181*curl+grain*.048);
       float edge=length(vec2(min(scar,0.)-scar,max(0.,beach-.754)));
       float fade=(1.-smoothstep(.59,.978,max(abs(st.x),beach)))*smoothstep(.0,.1,open);
       // A blink through the cut should never fill the camera with lightning.
       fade*=smoothstep(1.8,12.,distance(cameraPosition,w));
       if(fade<.004)discard;
       vec3 viewDir=normalize(w-cameraPosition);
       vec2 q=vec2(p.x,st.y*1.26)-.073*viewDir.xy;
       float radius=length(q);
       vec2 starsP=rot(.52*t+1.36/(radius+.193))*q;
       float n1=texture2D(foam,starsP*.731+vec2(.0,-.09*t)).r;
       float n2=texture2D(foam,starsP*2.63+.076*n1).g;
       float n3=texture2D(stone,st*1.6+grain*.06).r;
       vec3 hot=mix(vec3(.48,.056,.94),vec3(.32,.045,.03),chief);
       vec3 sun=mix(vec3(1.11,.38,1.77),vec3(1.04,.323,.102),chief);
       vec3 interior=vec3(.002,.001,.016)+hot*pow(max(0.,n1*n2),2.)*.61;
       interior+=stars((q-vec2(t*.006,-t*.009))*76.)*2.6;
       float radial=radius-.139-.046*curl;
       interior+=sun*foil(radial,79.)*(.41+.94*n2);
       interior*=smoothstep(.078,.14,radius);
       interior+=hot*foil(length(q*vec2(1.,.84))-.093,109.)*.29;
       float cracks=0.;
       for(int i=0;i<8;i++){
         float k=float(i);
         vec2 a=rot(.785398*k+.17)*vec2(p.x,1.16*p.y);
         float x=max(a.x,0.);
         float bend=sin((5.+k)*x)*.184+splinter*.47+grain*.337;
         float dy=a.y+x*bend;
         float branch=foil(dy,283.)+foil(abs(dy)-max(.0,x-.37)*.74,391.)*.24;
         cracks+=branch*smoothstep(.06,.25,x)*(1.-smoothstep(.25,.98,x));
       }
       float vein=foil(scar,184.)*(1.-smoothstep(.67,.84,beach));
       float rim=foil(scar,21.)*(.4+2.13*n3)*(.52+.879*n2);
       float voidMask=1.-smoothstep(-.012,.008,scar);
       vec3 outside=hot*(.08+rim+cracks*1.2)+sun*(cracks*.52);
       vec3 color=mix(outside,interior,voidMask);
       vec3 filigree=mix(vec3(1.23,1.12,.97),vec3(.4,.23,.12),chief);
       color+=hot*rim+sun*vein*(1.38-.67*chief)+filigree*vein*vein;
       float alpha=max(voidMask,clamp(2.3*cracks+2.9*rim+vein+.16*foil(edge,5.),.0,1.));
       gl_FragColor=vec4(color,alpha*fade*chasm.w);
     }`
 })
 const portal=new T.Mesh(new T.PlaneGeometry(78,94),shader);root.add(portal);portal.renderOrder=5
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),grain(new T.MeshStandardMaterial({
    ...scans.basalt,normalScale:new T.Vector2(.42,.42),roughness:.43,metalness:.28,emissive:0x3a0a41,emissiveIntensity:.67
 })),api.mobile?38:89)
 const hand=new T.Object3D()
 shards.frustumCulled=false;shards.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(shards)
 const count=api.mobile?310:960
 const g=new T.BufferGeometry(),points=[]
 for(let i=0;i<count;i++)points.push(i*2.399963,(i*.071359)%1,(i*.375669)%1)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const sparks=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{chasm:{value:v}},
   vertexShader:`
    uniform vec4 chasm;varying vec3 color;varying float op;
    void main(){
     float a=position.x,seed=position.y,t=chasm.x;
     float u=fract(position.z-t*(.079+seed*.148));
     float r=1.+u*31.;
     float h=a+t*(.5+seed)+3.*u;
     vec3 at=vec3(cos(h)*r,sin(h)*r*1.27,sin(a)*r*.61+1.);
     at.x+=.16*at.y;
     vec4 q=modelViewMatrix*vec4(at,1.);
     gl_Position=projectionMatrix*q;
     op=sin(u*3.14159)*chasm.w*(.65+.35*cos(t*9.+a))*smoothstep(2.,9.,-q.z);
     color=mix(vec3(.43,.28,1.72),vec3(2.28,.52,.17),max(chasm.z,seed))*(1.-.42*chasm.z);
     gl_PointSize=clamp((38.+385.*seed*seed)/max(.1,-q.z),1.2,19.);
    }`,
   fragmentShader:`varying vec3 color;varying float op;
    void main(){vec2 p=gl_PointCoord-.5;float q=1.-smoothstep(.025,.48,length(p));
     gl_FragColor=vec4(color,op*q*q);}
   `
 }))
 sparks.frustumCulled=false;sparks.renderOrder=14;root.add(sparks)
 function update(port,yaw,age,alpha,chief){
   root.visible=alpha>.002
   if(!root.visible)return
   root.position.copy(port);root.rotation.y=yaw
   const grow=Math.min(1,.075+age*.59)
   // The host draws power out of the rift. Contract behind the silhouette
   // and leave room for the golden wings to read against the cold sky.
   root.scale.set(grow*(1-.22*chief),(.07+grow*.93)*(1-.27*chief),grow)
   v.set(age,grow,chief,alpha)
   for(let i=0;i<shards.count;i++){
     const k=i*.61803399%1,a=i*2.39996+age*(.13+.16*k),r=(12+10*k)*(.96+.12*Math.cos(1.2*age+i))
     hand.position.set(r*Math.cos(a),1.67*r*Math.sin(a),Math.cos(i*.331-age)*4.9+1)
     hand.position.x+=.155*hand.position.y
     hand.rotation.set(i*.14+age*.35,age*.63+k,-a+1.65)
     const size=(.13+1.49*k**5)*alpha
     hand.scale.set(size*.5,size*(.7+2.3*(1-k)),size*.74)
     hand.updateMatrix();shards.setMatrixAt(i,hand.matrix)
   }
   shards.instanceMatrix.needsUpdate=true
 }
 return {root,update}
}
