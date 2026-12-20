import * as T from 'three'
const {sin,cos,PI,min,max}=Math
const v=()=>new T.Vector3()
let turbulence
// Tileable smoke octaves computed once. All nearby blasts sample the same
// small mipmapped field instead of evaluating three noise octaves per pixel.
function smokeNoise(){
 if(turbulence)return turbulence
 const n=128,data=new Uint8Array(n*n)
 let seed=1711
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const fields=[8,16,32,64].map(k=>Float32Array.from({length:k*k},random))
 const smooth=x=>x*x*(3-2*x)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   let f=0
   for(let i=0;i<4;i++){
     const k=8<<i,u=x*k/n,w=y*k/n,a=u|0,b=w|0,xx=smooth(u-a),yy=smooth(w-b)
     const L=fields[i],row=b*k,next=(b+1)%k*k,j=(a+1)%k
     f+=((L[row+a]*(1-xx)+L[row+j]*xx)*(1-yy)+(L[next+a]*(1-xx)+L[next+j]*xx)*yy)*(1/(1<<i))
   }
   data[y*n+x]=min(255,max(0,(f-.36)*223))
 }
 turbulence=new T.DataTexture(data,n,n,T.RedFormat)
 turbulence.wrapS=turbulence.wrapT=T.RepeatWrapping
 turbulence.magFilter=T.LinearFilter;turbulence.minFilter=T.LinearMipmapLinearFilter
 turbulence.generateMipmaps=true;turbulence.needsUpdate=true
 return turbulence
}

// The wood splinters and curved roof chips share one tapered wedge. The
// particles use a fixed ring buffer, so an entire tower can fall at once.
export function makeShatter(root,mobile){
 let seed=73004,age=0
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const shard=new T.BoxGeometry(1,1,1,2,1,1),p=shard.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   p.setXYZ(i,x*(.83+.21*z),y*(.81+.354*z)+x*x*.69,z+.173*y+.22*x)
 }
 shard.computeVertexNormals()
 const capacity=mobile?196:524,geom=new T.InstancedMesh(shard,new T.MeshStandardMaterial({roughness:.78}),capacity)
 const chips=Array.from({length:capacity},()=>({pos:v(),vel:v(),axis:v(),size:v(),life:0}))
 const tmp=new T.Object3D(),color=new T.Color()
 let at=0
 geom.setColorAt(0,new T.Color(0xffffff));geom.count=0;geom.frustumCulled=false;geom.visible=false;root.add(geom)
 const clock={value:0},noise={value:smokeNoise()}
 // Ring capacities bound memory; the token buckets additionally cap fragment
 // overdraw and emission work when scores of roofs hit on the same frame.
 const allowance=mobile?51:132
 let credit=allowance,dustCredit=mobile?30:84,hotCredit=mobile?51:166
 function sprites(dust,N){
   const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry()
   g.setIndex(quad.index)
   g.setAttribute('position',quad.attributes.position)
   g.setAttribute('uv',quad.attributes.uv)
   const make=name=>{const a=new T.InstancedBufferAttribute(new Float32Array(4*N),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a}
   const src=make('src'),drift=make('drift'),form=make('form')
   const mat=new T.ShaderMaterial({
     defines:dust?{DUST:1}:{},transparent:true,depthWrite:false,
     blending:dust?T.NormalBlending:T.AdditiveBlending,
     uniforms:{clock,turbulence:noise},
     vertexShader:`attribute vec4 src,drift,form;
       uniform float clock;
       varying vec2 st;varying vec4 info;
       void main(){
        float t=clock-src.w,f=t/max(.0001,drift.w);
        if(t<0.||f>=1.||drift.w<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
        st=uv*2.-1.;
        info=vec4(f,form.yzw);
        vec3 p=src.xyz;
        float a=form.z*13.;
        vec2 size=vec2(form.x);
        #ifdef DUST
          p+=drift.xyz*t*(1.-.43*f);
          p.x+=.29*sin(t*1.7+a)*f;
          size*=.24+1.12*sqrt(f);
          a+=.495*t;
          if(form.y>2.5){
            size*=vec2(1.21,1.1);
            a*=.18;
          }else if(form.y>1.5){
            size.x*=1.46;size.y*=.44+.33*f;
            a=.09*sin(a);
          }else if(form.y>.5){
            size.y*=1.27;p.y+=.48*t;
          }
        #else
          if(form.y<.5){
            p+=drift.xyz*t;p.y-=6.92*t*t;
            size.y*=1.+5.8*(1.-f);
            vec2 d=(viewMatrix*vec4(drift.xyz-vec3(0.,13.84*t,0.),0.)).xy;
            a=atan(-d.x,d.y);
          }else if(form.y>2.5){
            size*=.73+.67*f;
          }else{
            p+=drift.xyz*t;p.x+=.21*sin(6.*t+a)*f;
            if(form.y<1.5){
              p.x+=.39*t*t;
              size.y*=2.37;
            }else{
              size.y*=2.19-.49*f;
              size.x*=1.-.46*f;
              p.y+=size.y*.24;
            }
            a=.18*sin(4.*t+a);
          }
        #endif
        vec4 eye=viewMatrix*vec4(p,1.);
        eye.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(size*position.xy);
        info.w*=smoothstep(.6,2.+.41*form.x,-eye.z);
        #ifdef DUST
          if(form.y>2.5)info.w*=smoothstep(form.x*.74,form.x*2.,-eye.z);
        #endif
        gl_Position=projectionMatrix*eye;
       }`,
     fragmentShader:`varying vec2 st;varying vec4 info;uniform float clock;
       uniform sampler2D turbulence;
       float noise(vec2 p){return texture2D(turbulence,p*.125).r;}
       void main(){
         float f=info.x,r=dot(st,st);
         if(r>1.)discard;
         vec3 c;float strength;
         #ifdef DUST
           vec2 p=st*2.88+info.z*7.+vec2(.41*f,-1.09*f);
           float swirl=noise(p);
           float clump=.67*swirl+.33*noise(p*2.27+vec2(swirl,-1.1*f));
           float alpha=smoothstep(.06,.76,clump+.18-r*.68);
           bool smoke=info.y>.5&&info.y<1.5;
           bool plume=info.y>2.5;
           vec3 dark=smoke?vec3(.014,.014,.018):vec3(.066,.051,.045);
           vec3 lit=smoke?vec3(.184,.166,.143):vec3(.76,.597,.406);
           c=mix(dark,lit,clamp(clump*.76+st.y*.28+.02,0.,1.));
           if(plume)c=mix(vec3(.055,.044,.038),vec3(.43,.38,.34),clump+.21*st.y);
           c+=vec3(.35,.19,.061)*pow(max(0.,1.-2.*f),2.)*alpha;
           strength=alpha*pow(1.-r,.51)*smoothstep(0.,.07,f)*(1.-smoothstep(.13,1.,f));
         #else
           if(info.y<1.5){
             c=mix(vec3(3.3,.48,.053),vec3(4.6,2.2,.44),info.z);
             strength=pow(1.-r,2.)*(1.-f);
           }else if(info.y>2.5){
             c=vec3(4.,1.33,.19);
             strength=pow(1.-r,3.)*(1.-f)*(1.-f);
           }else{
             vec2 p=st*vec2(2.8,2.52)+vec2(info.z*21.,-clock*4.7);
             float curl=noise(p);
             float heat=1.-r+.63*curl+.39*noise(p*2.3+vec2(curl,-clock*1.8))-.42*st.y;
             c=mix(vec3(1.42,.051,.003),vec3(2.96,.821,.069),smoothstep(.96,1.52,heat));
             c+=vec3(1.57,1.35,.54)*smoothstep(1.61,2.,heat);
             strength=smoothstep(1.,1.73,heat)*pow(1.-r,.89)*sin(f*3.14159);
           }
         #endif
         gl_FragColor=vec4(c,strength*info.w);
       }`
   })
   const reserve=dust?(mobile?24:62):0
   let next=0,column=0,expiry=0,dirty=false
   const mesh=new T.Mesh(g,mat)
   mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=dust?5:6;root.add(mesh)
   function emit(point,dx,dy,dz,lifetime,width,kind,opacity,delay=0){
     const plume=dust&&kind>2.5
     if(dust){if(!plume){if(dustCredit<1)return;dustCredit--}}
     else if(kind>=1.5){if(hotCredit<1)return;hotCredit--}
     const i=plume?N-reserve+column:next
     src.setXYZW(i,point.x,point.y,point.z,age+delay)
     drift.setXYZW(i,dx,dy,dz,lifetime)
     form.setXYZW(i,width,kind,r(),opacity)
     if(plume)column=(column+1)%reserve
     else next=(next+1)%(N-reserve)
     dirty=true
     expiry=max(expiry,age+lifetime+delay)
   }
   function update(){
     mesh.visible=age<expiry
     if(dirty){src.needsUpdate=drift.needsUpdate=form.needsUpdate=true;dirty=false}
   }
   function clear(){
     next=column=expiry=0;drift.array.fill(0);mesh.visible=false;dirty=true
   }
   g.instanceCount=N
   return {emit,update,clear}
 }
 const haze=sprites(true,mobile?98:267),sparks=sprites(false,mobile?246:766)
 const origin=v()
 const tile=[0x1b383d,0x345251,0x728586,0x996f4a],wood=[0x85361c,0x4c231c,0xb16e32,0x502819]
 function burst(point,dir,power,rock=false,floor=0){
   const amount=Math.floor(min(credit,power*(mobile?15:32)))
   if(!amount)return
   credit-=amount
   if(power>.36)sparks.emit(point,0,0,0,.14+power*.081,2.93*power,3,.77)
   for(let j=0;j<amount;j++){
     const a=r()*PI*2,k=1.93+r()*7.7,size=.114+r()*.27
     const chip=chips[at]
     chip.pos.copy(point);chip.pos.y+=r()*.46
     chip.vel.set(cos(a)*k+2.5*dir.x,2.47+r()*8.7+dir.y*2.7,sin(a)*k+dir.z*2.5)
     const tilePiece=rock?j%6!==0:j%5===0,long=!tilePiece&&j%7===1
     chip.size.set(size*(tilePiece?.98:long?.73:.31),size*(.13+r()*.25),size*(tilePiece?1.02+r()*.42:long?4.46:1.46+1.48*r()))
     chip.floor=floor+chip.size.y*.61
     chip.long=long;chip.bounced=false
     chip.axis.set(r()-.5,r()-.5,r()-.5).normalize()
     chip.life=2.1+r()*2;chip.omega=r()*23-11;chip.angle=r()*6
     chip.tone=(tilePiece?tile:wood)[Math.floor(r()*4)]
     at=(at+1)%capacity
   }
   for(let i=0;i<amount*1.75;i++){
     const a=r()*PI*2,w=2.31+12*r()
     sparks.emit(point,w*cos(a),r()*10.6-1.72,w*sin(a),.34+.61*r(),.049+r()*.106,0,.96)
   }
   for(let i=0;i<max(2,amount*.24)&&dustCredit>=1;i++){
     const a=r()*PI*2,k=1.7+r()*3.74
     haze.emit(point,cos(a)*k,.65+r()*2.12,sin(a)*k,1.18+r(),power*(2.36+r()*2.9),0,.46)
   }
 }
 function plume(center,floor,radius,dir){
   origin.copy(center);origin.y=floor+1.
   const w=min(19,max(8,radius*2.92))
   haze.emit(origin,1.+dir.x*2,3.81+r()*3.6,dir.z*2,2.69+r()*1.02,w,3,.85)
 }
 function ground(pos,hot,energy=1,nx=0,nz=0,lod=0){
   if(dustCredit<1&&hotCredit<1)return
   const a=r()*PI*2,k=min(1.6,max(.56,energy)),speed=(3+r()*2.76)*k
   if(!nx&&!nz){nx=cos(a);nz=sin(a)}
   origin.copy(pos)
   haze.emit(origin,nx*speed,.37+r(),nz*speed,1.07+r()*.86,3.64+k*2.34,2,.52)
   if(lod<2)haze.emit(origin,nx*1.87,1.47+r(),nz*1.87,1.65+r(),3.89+r()*2.51,0,.41,.07)
   if(!hot||hotCredit<1)return
   if(lod===0)haze.emit(origin,.67+nx*.34,1.89,.46*nz,2.24+r(),3.97,1,.58,.13)
   sparks.emit(origin,0,0,0,.27,3.64*k,3,.86)
   for(let j=0;j<(lod===2?3:lod?7:13);j++){
     origin.copy(pos);origin.x+=(r()-.5)*1.34;origin.z+=(r()-.5)*1.34
     if(j%2){
       sparks.emit(origin,.34*r()+nx*.22,.79+r()*.73,nz*.17,.71+r()*.77,(.86+r()*1.19)*k,2,1.1,j*.178)
       sparks.emit(origin,.24*r(),1.64+r()*2.57,nz*.49,.68+r()*1.69,.046+r()*.082,1,1.,j*.172)
     }else sparks.emit(pos,4*cos(a+j),r()*6+1.49,4*sin(a+j),.77+r()*.52,.089,0,.94)
   }
 }
 function update(t,dt){
   credit=min(allowance,credit+dt*allowance*2.46)
   dustCredit=min(mobile?30:84,dustCredit+dt*(mobile?39:97))
   hotCredit=min(mobile?51:166,hotCredit+dt*(mobile?49:134))
   age+=dt;clock.value=age
   haze.update();sparks.update()
   let n=0
   for(const chip of chips){
     if(chip.life<=0)continue
     chip.life-=dt
     const {vel,pos}=chip
     vel.y-=20*dt;pos.addScaledVector(vel,dt);chip.angle+=chip.omega*dt
     if(pos.y<chip.floor){
       pos.y=chip.floor
       if(!chip.bounced&&chip.long&&vel.y< -6&&dustCredit>5){
         haze.emit(pos,vel.x*.26,.58,vel.z*.26,.78,1.24,2,.35)
       }
       chip.bounced=true
       vel.y*=-.24;vel.x*=.58;vel.z*=.58;chip.omega*=.51
     }
     if(chip.bounced&&pos.y<chip.floor+.19)chip.angle*=max(0,1-dt*11.4)
     tmp.position.copy(pos)
     tmp.quaternion.setFromAxisAngle(chip.axis,chip.angle)
     tmp.scale.copy(chip.size).multiplyScalar(min(1,max(0,chip.life*2.1)))
     tmp.updateMatrix()
     geom.setMatrixAt(n,tmp.matrix);geom.setColorAt(n,color.setHex(chip.tone));n++
   }
   geom.visible=n>0;geom.count=n
   if(n){geom.instanceMatrix.needsUpdate=true;geom.instanceColor.needsUpdate=true}
 }
 function reset(){
   age=at=clock.value=0
   credit=allowance;dustCredit=mobile?30:84;hotCredit=mobile?51:166
   for(const chip of chips)chip.life=0
   geom.visible=false;geom.count=0;haze.clear();sparks.clear()
 }
 return {burst,ground,plume,update,reset}
}
