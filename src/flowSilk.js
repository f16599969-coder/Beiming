// Hinged silk shoulder streamers. Local forward -Z, lengths in metres.
// Crepe Satin by colormass / Rico Cilliers, CC0, assets/avatar/crepe.webp.
// https://polyhaven.com/a/crepe_satin
// Crimson Gold Lotus Hanfu Brocade, LivePBR, CC0, assets/avatar/crimson.webp.
// https://livepbr.com/textures/crimson-gold-lotus-hanfu-brocade/
// The paired arcs and change of silhouette from rest to flight take their cue
// from 王宏伟, 敦煌唐代飞天帔帛造型审美分析, 2009. No image from the paper is used.
// https://journal.bit.edu.cn/sk/cn/article/id/20090425
import * as T from 'three'
import {drapeNormals} from './drapeNormals'

const {min,max,sin,cos,PI,abs,sqrt,exp}=Math
const cap=(x,a,b)=>max(a,min(b,x)),sat=x=>cap(x,0,1)
const mix=(a,b,v)=>a+(b-a)*v
const ease=v=>(v=sat(v),v*v*(3-2*v))
const tau=2*PI
let damask
// One compact mipmapped mask for gilt piping, repeating ruyi knots, the
// indigo-dyed hem and the terminal lotus. Never redraw it on pose changes.
function pattern(){
 if(damask)return damask
 const w=96,h=768,data=new Uint8Array(w*h*4)
 const line=(a,thick=1)=>sat(.55+thick-abs(a))
 for(let j=0;j<h;j++){
   const v=(j+.5)/h,phase=v*5*tau,cloud=cos(phase+.54*sin(phase))
   const slip=(v-.865)*h
   for(let i=0;i<w;i++){
     const u=(i+.5)/w*2-1,d=abs(u),k=(j*w+i)*4
     const pipes=max(line(48*d-45,.95),line(48*d-41,.54),line(48*d-37,.4)*.78)
     const spine=line(d*48-32+3.6*sin(phase*2),.59)
     const radius=sqrt((u*38)**2+slip*slip)
     const lotus=line(radius-19-5.7*cos(8*Math.atan2(slip,u*38)),.7)
     const seal=max(lotus,line(radius-8,.87),line(radius-5,.5),line(radius-29,.44))
     const tracing=line((u-.39*cloud)*44,.57)
     const thread=line((u+.36*cloud)*44,.34)
     const leaf=line(abs(u*48)-6-16*cos(phase),.47)
     const woven=(.52+.31*sin(phase*3.6+u*9)+.17*cos(u*12-sin(phase)*4))
     const motif=max(.51*spine,.59*tracing,.41*thread,.67*leaf)*(1-ease((v-.76)/.042))
     const tip=max(line((v-.975)*h,1),line((v-.961)*h,.56),
       line((v-.935)*h-7*d,.56),line((v-.927)*h-7*d,.72))
     data[k]=255*max(motif,pipes,seal,tip)
     data[k+1]=255*sat(woven*.58+.34*ease((d-.56)*3.1))
     data[k+2]=255*ease((v-.62+.021*sin(3.4*u+v*31))/.313)
     data[k+3]=255
   }
 }
 const map=damask=new T.DataTexture(data,w,h)
 map.name='如意结与莲瓣 · 金线刺绣'
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;map.generateMipmaps=map.needsUpdate=true
 return map
}

function fabric(satin,gauze,crimson){
 const m=new T.MeshStandardMaterial({map:satin,roughness:.5,side:T.DoubleSide,
   transparent:gauze,depthWrite:!gauze,forceSinglePass:true})
 m.name=gauze?'月白青黛 · 透罗':'绛绡 · 暗花缎'
 const tex=pattern(),lotus=!gauze&&!!crimson
 if(gauze)m.defines.SILK_GAUZE=1
 if(lotus)m.defines.SILK_LOTUS=1
 m.customProgramCacheKey=()=>gauze?'pibo17-light':lotus?'pibo17-lotus':'pibo17-dark'
 m.onBeforeCompile=shader=>{
   shader.uniforms.silkBrocade={value:tex}
   if(lotus)shader.uniforms.silkLotus={value:crimson}
   shader.fragmentShader=`
     uniform sampler2D silkBrocade;
     #ifdef SILK_LOTUS
       uniform sampler2D silkLotus;
     #endif
   `+shader.fragmentShader
    .replace('#include <map_fragment>',`
      vec2 stSilk=vMapUv;
      vec3 needle=texture2D(silkBrocade,stSilk).rgb;
      float thread=needle.r;
      vec3 twill=texture2D(map,stSilk*vec2(.79,6.84)).rgb;
      float fogDye=needle.b;
      float selvage=smoothstep(.363,.431,abs(stSilk.x-.5));
      #ifdef SILK_GAUZE
      vec3 base=mix(vec3(.424,.604,.585),vec3(.019,.068,.125),fogDye);
      base*=mix(vec3(1.),vec3(.062,.208,.291),selvage*.91);
      base*=.74+.33*smoothstep(.0,.22,stSilk.y);
      diffuseColor.a=min(1.,.713+.153*selvage+.15*thread+.114*needle.b);
      const float silkTransmission=.082;
      #else
      const float silkTransmission=.037;
      vec3 base=mix(vec3(.216,.014,.028),vec3(.065,.004,.016),fogDye);
      base*=mix(.87,1.18,selvage);
      #ifdef SILK_LOTUS
      vec3 ruby=texture2D(silkLotus,stSilk*vec2(.216,3.24)+vec2(.517,.062)).rgb;
      base=mix(base,ruby*vec3(.89,.65,.6),.57-.28*fogDye);
      thread*=.26+.74*max(selvage,smoothstep(.764,.804,stSilk.y));
      #endif
      #endif
      base*=.56+.31*needle.g+.62*twill.b;
      diffuseColor.rgb=mix(base,vec3(.795,.448,.136)*(.75+.64*twill.b),thread);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 tangentX=dFdx(-vViewPosition),tangentY=dFdy(-vViewPosition);
      vec2 uvSX=dFdx(stSilk),uvSY=dFdy(stSilk);
      vec3 warp=normalize(tangentY*uvSX.x-tangentX*uvSY.x+vec3(1.e-10));
      vec3 weft=normalize(tangentX*uvSY.y-tangentY*uvSX.y+vec3(1.e-10));
      normal=normalize(normal+.23*((twill.r-.5)*weft+(twill.g-.5)*warp));
      roughnessFactor=clamp(.581+.27*(twill.b-.52)-.169*thread,.29,.74);
      metalnessFactor=.016+.53*thread;
    `).replace('#include <opaque_fragment>',`
      vec3 silkEye=normalize(vViewPosition);
      float silkRim=pow(1.-clamp(abs(dot(normal,silkEye)),0.,1.),3.);
      float silkGlance=pow(1.-clamp(abs(dot(warp,silkEye)),0.,1.),4.);
      outgoingLight*=1.+.37*silkRim*silkGlance;
      #if NUM_DIR_LIGHTS > 0
        vec3 source=directionalLights[0].direction;
        float transmit=max(0.,-dot(source,normal))*(1.-thread*.72);
        float gloss=pow(1.-min(1.,abs(dot(normalize(silkEye+source),warp))),12.);
        vec3 radiation=directionalLights[0].color;
        outgoingLight+=radiation*diffuseColor.rgb*transmit*silkTransmission;
        outgoingLight+=radiation*mix(diffuseColor.rgb,vec3(.7,.54,.32),.27)*gloss*(.021+.049*silkRim);
      #endif
      #include <opaque_fragment>
    `)
 }
 return m
}

// Metal bosses sit in the shoulder yoke. The first vertex row tucks beneath
// them, leaving the collar clear when either arm comes forward.
const pinX=.133,pinY=.465,pinZ=.121
function rosettes(parent){
 const geo=new T.BufferGeometry(),vertices=[],col=[],tr=[],steps=35
 const profile=[
   [.032,-.032,0x44301a], [.033,.002,0x815725], [.030,.006,0xffda88],
   [.028,.008,0x904e25], [.025,.009,0xf0c470], [.023,.008,0x543119],
   [.020,.009,0x284339], [.017,.013,0xffdf9a], [.014,.012,0x643718],
   [.012,.011,0x214537], [.010,.017,0x238779], [.006,.020,0x92dfcc]
 ]
 function vert(x,y,z,c){
   vertices.push(x,y,z)
   col.push(...new T.Color(c).toArray())
   return vertices.length/3-1
 }
 for(const s of [-1,1]){
   const x=s*pinX
   const bottom=vert(x,pinY,pinZ-.039,0x29170f),top=vert(x,pinY,pinZ+.022,0xd9f0db)
   for(let j=0;j<profile.length;j++){
     const [r,d,hue]=profile[j]
     for(let i=0;i<steps;i++){
       const a=PI*.5+tau*i/steps,petal=cos(5*(a-PI*.5))
       const knot=r*(1+(j<6?.179:j===6?.143:j===7?.074:0)*petal)
       const dx=knot*cos(a),dy=knot*sin(a),relief=j<7?.0028*petal:0
       const ix=vert(x+dx,pinY+dy,pinZ+d-s*dx*.51-dy*.43+relief,hue)
       const next=i===steps-1?ix-steps+1:ix+1
       if(j)tr.push(ix-steps,next-steps,ix,ix,next-steps,next)
       else tr.push(next,ix,bottom)
       if(j===profile.length-1)tr.push(ix,next,top)
     }
   }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(tr);geo.computeVertexNormals()
 const item=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.34}))
 item.name='玉扣 · 金梅镶翡';parent.add(item)
}

function cloth(parent,satin,gauze,lite,crimson){
 const rows=gauze?(lite?26:42):(lite?18:32),cols=gauze?(lite?6:10):(lite?4:6)
 const stride=cols+1,sideN=(rows+1)*stride
 const g=new T.BufferGeometry(),uv=[],indices=[]
 for(let n=0;n<2;n++)for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const ix=n*sideN+i*stride+j,k=ix-stride
   uv.push(n?j/cols:1-j/cols,i/rows)
   if(i&&j)indices.push(k-1,ix-1,k,k,ix-1,ix)
 }
 const p=new T.BufferAttribute(new Float32Array(sideN*6),3)
 g.setAttribute('position',p.setUsage(T.DynamicDrawUsage))
 g.setAttribute('normal',new T.BufferAttribute(new Float32Array(sideN*6),3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices)
 const m=new T.Mesh(g,fabric(satin,gauze,crimson))
 m.name=gauze?'霁月 · 长披帛':'绛红 · 结绶'
 m.frustumCulled=false
 parent.add(m)
 return {g,p,rows,cols,stride,sideN,gauze,angles:new Float32Array((rows+1)*12)}
}

// Build a back-facing envelope around both upper arms and cuffs in torso
// space. Transforming just four joints keeps the renderer's matrix pass intact.
function armEnvelope(limbs){
 const arms=limbs.map(limb=>({limb,root:limb.arm.position,mid:new T.Vector3(),tip:new T.Vector3()}))
 function sample(){
   for(const {limb:{arm,elbow,hand},root,mid,tip} of arms){
     mid.copy(elbow.position).applyQuaternion(arm.quaternion).add(root)
     tip.copy(hand.position).applyQuaternion(elbow.quaternion)
       .applyQuaternion(arm.quaternion).add(mid)
   }
 }
 function clear(a,b,r,x,y,z){
   const dx=b.x-a.x,dy=b.y-a.y
   const f=sat(((x-a.x)*dx+(y-a.y)*dy)/max(1.e-7,dx*dx+dy*dy))
   const u=x-a.x-f*dx,v=y-a.y-f*dy,d=1-(u*u+v*v)/(r*r)
   if(d<=0)return z
   return z+max(0,mix(a.z,b.z,f)+r*sqrt(d)-z)*ease(d*3.5)
 }
 function back(x,y,w){
   const r=abs(x),spine=1-ease((r-.196)/.197)
   let z=(.136+.116*ease((.463-y)/.83)+w)*spine
   if(y>-.33)for(const {root,mid,tip} of arms){
     z=clear(root,mid,.106+w,x,y,z)
     z=clear(mid,tip,.143+w,x,y,z)
   }
   return z
 }
 return {sample,back}
}

// Angles in a material frame, integrated analytically for a held load. The
// natural frequency drops along the cloth, so the hem carries momentum when
// the shoulders brake. No frame-length dependent interpolation or reset.
function spring(q,k,target,w2,a,b,c,first){
 const err=q[k]-target,velocity=q[k+3]
 q[k]=first?target:target+a*err+b*velocity
 q[k+3]=first?0:c*velocity-w2*b*err
}

export function flowSilk(torso,limbs,satin,crimson){
 const group=new T.Group()
 group.name='肩帛 · 霁月与绛绡'
 torso.add(group)
 const lite=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches
 const layers=[cloth(group,satin,false,lite,crimson),cloth(group,satin,true,lite)]
 rosettes(group)
 const body=armEnvelope(limbs)
 let phase=0,first=true
 function update(t,dt,flow,walk,F,W,wake,action,chestYaw,air,land,run=0,vy=0){
   const h=cap(dt,0,.12),drag=flow.drag,brake=flow.luff
   const stride=walk*(.48+.52*run),rise=air*cap(vy/7,-1,1)
   phase+=h*mix(2.14+3.65*stride+4.71*drag+1.1*F+1.86*air+1.28*action,1.49+1.16*wake,W)
   body.sample()
   const pressure=flow.wind,stress=sat(pressure+.36*action+.32*air)
   const bank=.48*flow.cross-.6*sin(chestYaw)*pressure
   // A jump can have vertical velocity even if the sword is stowed. Air
   // drags the loose ends down on takeoff, then catches them on the descent.
   const lift=.661*stride+.375*F+.742*drag+.18*action+.513*air+.11*run*air
     -.25*flow.heave+.22*flow.drive-.24*brake+.21*land+.49*torso.rotation.x
     -rise*(rise>0?.34:.64)
   const vertical=mix(lift,1.49-1.13*wake,W)
   const buoyant=W*(1-wake),gust=sin(phase*.49+.58*cos(phase*.281))
   for(const layer of layers){
     const {g,p,rows,cols,stride,sideN,gauze,angles:q}=layer
     const damping=(gauze?.624:.656)+.19*W,osc=sqrt(1-damping*damping)
     for(let n=0;n<2;n++){
       const s=n?1:-1,ds=(gauze?1.236+.041*s:1.036-.044*s)/rows
       let x=s*(pinX+(gauze?.012:-.01)),y=pinY-.009,z=pinZ+(gauze?-.01:.005)
       let lastContact=-1
       for(let i=0;i<=rows;i++){
         const v=i/rows,k=((rows+1)*n+i)*6
         const root=exp(-v*6.4),loose=1-root
         const wave=phase*(gauze?.918:1.042)+(gauze?.98:1.72)*s-v*(5.8+2.05*drag)
         const ripple=sin(wave)+.41*sin(wave*1.62+.8*s-.67)
         const flutter=cos(1.97*wave+1.67*s-.34)
         const bend=(gauze?.161:.096)+root*(gauze?.479:.37)+vertical
           +(.049+v*(.211+.129*stress))*ripple+.096*stress*v*flutter
           +loose*(.38*buoyant-.15*flow.rebound+.051*gust)
           +v*(.13*flow.jump-.155*flow.lift+.49*brake-.31*land-.109*rise)
         const spread=gauze?.35*root+.183+.057*stress-.154*v:.17*root+.084+.031*stress-.117*v
         const lateral=s*spread+loose*(bank+.19*flow.twist+.12*gust)
           +(.045+v*(.13+.2*stress))*cos(.939*wave-.7*s)
           +v*(.4*flow.tailYaw+.153*flow.reaction+.053*flutter)
         const roll=-.394*s*root+loose*(.35*flow.twist+.24*gust
           +(.61+.615*v)*sin(.724*wave-.78*s)+.34*flutter*v+.118*s*ripple)
         const omega=26-17*v+(gauze?0:2.33)+5.31*drag
         const fade=exp(-h*omega*damping),oscillate=h*omega*osc
         const b=fade*sin(oscillate)/(omega*osc),d=fade*cos(oscillate)
         const a=d+omega*damping*b,c=d-omega*damping*b,w2=omega*omega
         spring(q,k,bend,w2,a,b,c,first)
         spring(q,k+1,lateral,w2,a,b,c,first)
         spring(q,k+2,roll,w2,a,b,c,first)

         // Reconstruct a fixed-length centreline and its perpendicular frame.
         const alpha=cap(q[k+1],-1.12,1.12),beta=cap(q[k],-.51,2.58)
         let tx=sin(alpha),ty=-cos(alpha)*cos(beta),tz=cos(alpha)*sin(beta)
         const hem=ease((v-.823)/.182)
         const width=(gauze?.054:.027)*(1-.701*root-.146*root**6)*(1+.143*sin(3.8*v+.86*s))
           *(1-.37*hem)
         if(i){
           const clearance=body.back(x+tx*ds,y+ty*ds,width*.77)
           // Sample 6–18 cm ahead to round the bend as the elbow sweeps back.
           // Release pressure gradually instead of kinking at the next row.
           let limit=max((clearance-z)/ds,lastContact-3.42*ds)
           if(y>-.4&&z<.65&&tz<.88){
             for(let j=1;j<=3;j++){
               const d=.061*j
               const ahead=body.back(x+tx*d,y+ty*d,width*.84)
               limit=max(limit,(ahead-z)/d-.012*(2*j-1))
             }
           }
           limit=min(.862,limit)
           lastContact=-1
           if(tz<limit){
             const l=sqrt((1-limit*limit)/max(1.e-7,1-tz*tz))
             tx*=l;ty*=l;tz=lastContact=limit
           }
           x+=ds*tx;y+=ds*ty;z+=ds*tz
         }
         const len=sqrt(ty*ty+tz*tz),ny=tz/len,nz=-ty/len
         const wx=len,wy=tx*nz,wz=-tx*ny,cs=cos(q[k+2]),sn=sin(q[k+2])
         const along=sin(wave*.69+v*1.42)
         const skew=(gauze?.039:.027)*s*ease((v-.853)/.147)
         for(let j=0;j<=cols;j++){
           const u=2*j/cols-1
           const fold=width*((.18+.063*along)*u*u+.101*along*(1-cos(5.83*u))
             +.073*sin(10.67*u+along*u)*(.67+v*.33))
           const cut=skew*(u+.42*s*u*u)
           const f=u*width*cs-fold*sn,r=u*width*sn+fold*cs
           p.setXYZ(n*sideN+i*stride+j,x+f*wx-cut*tx,
             y+f*wy+r*ny-cut*ty,z+f*wz+r*nz-cut*tz)
         }
       }
     }
     p.needsUpdate=true
     drapeNormals(g)
   }
   first=false
 }
 return {update}
}
