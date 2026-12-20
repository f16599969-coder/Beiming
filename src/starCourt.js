import * as T from 'three'
import {sculpture} from './sculpture'
import spiral from '../assets/stone/xuanzi.webp'
import cinnabar from '../assets/stone/vermilion.webp'

const {PI,cos,sin,atan2,hypot}=Math,H=PI*.5
const lacquer=0xbd3a24,brass=0xffd17e,white=0xffebbf,dark=0x62352a
const pale=0xdce9d5

// The two opaque WebPs store linear surface roughness in A. In the
// painted bands the lowest roughness belongs to raised gold leaf.
function finish(url,key,label,gold){
 const map=new T.TextureLoader().load(url)
 map.name=key;map.colorSpace=T.SRGBColorSpace;map.anisotropy=6
 map.wrapS=map.wrapT=T.RepeatWrapping
 const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:gold?.096:.245,
   roughness:gold?.57:.38,metalness:gold?.48:0})
 mat.name='星阙 · '+label
 mat.customProgramCacheKey=()=>'star-timber-roughness-1'
 mat.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     roughnessFactor=clamp(sampledDiffuseColor.a,.28,.88);
     metalnessFactor*=1.-smoothstep(.38,.50,roughnessFactor);
     diffuseColor.a=1.;`)
 }
 return mat
}
const spiralPaint=finish(spiral,'xuanzi','旋子彩画',true)
const redLacquer=finish(cinnabar,'vermilion','朱漆木柱',false)

// A shared signboard atlas keeps both names readable from the ground.
function plaques(fallback){
 let map=fallback
 if(typeof document!=='undefined'){
   const board=document.createElement('canvas')
   board.width=512;board.height=256
   const ctx=board.getContext('2d')
   for(const name of ['天外星阙','星衡殿']){
     const glaze=ctx.createLinearGradient(0,0,0,128)
     glaze.addColorStop(0,'#152328');glaze.addColorStop(.5,'#184448');glaze.addColorStop(1,'#0d181d')
     ctx.fillStyle=glaze;ctx.fillRect(0,0,512,128)
     const gild=ctx.createLinearGradient(0,0,0,128)
     gild.addColorStop(0,'#aa5e29');gild.addColorStop(.24,'#fff7ba')
     gild.addColorStop(.61,'#ffdd88');gild.addColorStop(.97,'#e29949')
     ctx.strokeStyle=gild;ctx.lineWidth=5;ctx.strokeRect(4,4,504,120)
     ctx.lineWidth=2;ctx.strokeRect(11,11,490,106)
     for(const x of [29,483]){
       ctx.beginPath()
       ctx.moveTo(x,37);ctx.lineTo(x+8,64);ctx.lineTo(x,91);ctx.lineTo(x-8,64)
       ctx.closePath();ctx.stroke()
     }
     ctx.font='bold 92px KaiTi,STKaiti,SimSun,serif'
     ctx.textAlign='center';ctx.textBaseline='middle'
     Array.from(name).forEach((ch,i)=>{
       const x=256+(i-(name.length-1)*.5)*(name.length===4?105:128)
       ctx.fillStyle='#562812';ctx.fillText(ch,x+2,71)
       ctx.fillStyle=gild;ctx.fillText(ch,x,68)
     })
     ctx.translate(0,128)
   }
   map=new T.CanvasTexture(board)
   map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
   map.name='金漆 · 天外星阙 · 星衡殿'
 }
 const mat=new T.MeshStandardMaterial({map,roughness:.46,emissive:0xffdb97,emissiveMap:map,emissiveIntensity:.77})
 mat.name='星阙 · 金漆匾额'
 return [0,1].map(i=>{
   const g=new T.PlaneGeometry(1,1)
   const uv=g.attributes.uv
   for(let j=0;j<4;j++)uv.setY(j,.5*((1-i)+.96*uv.getY(j)+.02))
   g.name=i?'星衡殿 · 题字':'登天门 · 题字'
   return [g,mat,0xffffff]
 })
}

// Materials are shared with the terraces. The roofs sit on a separate
// collapse level, and none of these batches lives outside cityRuin's runs.
export function starCourt(k) {
 const {api,env,ruin,item,kit,body,edge,roof,box,drum,round,paint,wood,bronze,jade,tile,lamp,screen,block}=k
 const [gateSign,hallSign]=plaques(api.cityTex.paintwork)
 const timber=(c,...args)=>item(box,wood,c,...args)
 const metal=(...args)=>item(box,bronze,brass,...args)
 const slab=(...args)=>item(box,jade,white,...args)
 const tube=(...args)=>item(drum,bronze,brass,...args)
 function brace(mat,c,x,y,z,X,Y,Z,w,h=w){
   const dx=X-x,dy=Y-y,dz=Z-z
   item(box,mat,c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,h,hypot(dx,dy,dz)+.015,atan2(dx,dz),-atan2(dy,hypot(dx,dz)))
 }
 const banner=new T.PlaneGeometry(1,1,3,api.mobile?7:13)
 banner.name='山门 · 云海幡'
 const cloth=new T.MeshStandardMaterial({map:api.cityTex.silk,side:T.DoubleSide,roughness:.68,
    emissive:0xff4e0c,emissiveMap:api.cityTex.silk,emissiveIntensity:.21})
 cloth.name='朱缯 · 金缕'
 cloth.customProgramCacheKey=()=>'heaven-silk-v1'
 cloth.onBeforeCompile=s=>{
   s.uniforms.skyClock=env.fields.clockSea
   s.vertexShader='uniform float skyClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     float h=1.-uv.y,p=skyClock*2.37-5.71*h+instanceMatrix[3].x*.53;
     float fold=sin(p+uv.x*2.98);
     vec3 transformed=position;
     transformed.x+=h*h*(.16+.154*sin(p));
     transformed.z+=h*(.29+.154*fold+.066*sin(17.*uv.x+p));
     transformed.y+=h*.026*abs(fold);`)
 }
 function silk(x,y,z,w,h,yaw=0){
   metal(x,y,z,w+.31,.086,.089,yaw)
   item(banner,cloth,0xffddbf,x,y-.5*h,z,w,h,1,yaw)
 }
 const ring=new T.TorusGeometry(.5,.073,5,18)
 ring.name='门扉 · 衔环'
 function lampAt(x,y,z,s,reach=0){
   tube(x,y-.26*s+reach*.5,z,.048*s,.53*s+reach,.048*s)
   item(round,lamp,0xffd5ad,x,y-.94*s,z,.81*s,1.15*s,.81*s)
   for(const v of [.442,1.443])tube(x,y-v*s,z,.53*s,.097*s,.53*s)
   item(drum,wood,lacquer,x,y-1.63*s,z,.135*s,.41*s,.135*s)
 }

 // The stone footing in the licensed scan rises .032 of the width.
 // Sink it to the walkable grade and split the columns from the lintel,
 // leaving the axial walk open and the two shoulder rails jumpable.
 function arch(){
   const {geometry:g,material:m}=sculpture('paifang')
   g.name='登天门 · 四柱三间牌坊'
   const w=15.6,y=365.41,z=37,bottom=y-w*.032
   const beam=bottom+.393*w,top=bottom+.726*w
   ruin.begin('登天门',0,z,w,w*.155,0,[top],220,1,beam,bottom)
   item(g,m,0xfff6ef,0,bottom,z,w,w,w)
   block(0,z,w*.432,w*.064,beam,bottom+.56*w)
   block(0,z,w*.524,w*.15,bottom+.55*w,bottom+.681*w)
   for(const s of [-1,1]){
     const panel=z+(s>0?.017:-.022)*w
     timber(0x594329,0,bottom+w*.516,panel,3.276,.851,.163)
     item(...gateSign,0,bottom+w*.516,panel+s*.088,3.237,.822,1,s>0?0:PI)
     for(const step of [.185,.39]){
       const x=s*w*step,d=w*.053
       block(x,z,d,w*.05,y,beam)
       if(step<.2){
         // The carved stone drum extends fore and aft of its column.
         block(x,z,.846,4.51,y,y+1.083)
         for(const side of [-1,1]){
           block(x,z+side*2.054,.823,.788,y,y+1.966)
           block(s*5.435,z+side*2.152,4.193,.142,y,y+.651)
         }
       }else block(x,z,d*1.48,1.093,y,bottom+.137*w)
       ruin.part(x,z,d*1.2,w*.093,y,beam)
     }
     block(s*w*.329,z,w*.285,w*.04,bottom+.33*w,bottom+.44*w)
     block(s*w*.329,z,w*.321,w*.148,bottom+.438*w,bottom+.529*w)
     ruin.part(s*w*.329,z,w*.31,w*.09,bottom+.326*w,beam)
     // Exterior standards face away from the clear path to the stair.
     timber(dark,s*6.39,y+4.72,z+.16,.89,.108,.427)
     silk(s*6.71,y+4.72,z+.33,.86,3.91)
     timber(dark,s*3.71,y+5.72,z,.154,.151,2.083)
     for(const side of [-1,1])lampAt(s*3.71,y+5.72,z+.91*side,.78)
   }
   ruin.end()
 }

 function hall(){
   const z=-70,base=382.07,floor=base+1.12,lower=floor+5.95,upper=lower+4.29
   const post=new T.CylinderGeometry(.5,.5,1,api.mobile?10:16,1,true).rotateY(PI)
   post.name='星衡殿 · 朱漆明柱'
   for(let i=0,uv=post.attributes.uv;i<uv.count;i++)uv.setY(i,uv.getY(i)*3)
   const band=new T.BoxGeometry()
   band.name='星衡殿 · 旋子额枋'
   // Three complete spirals on the long sides. Turn one flower around
   // each short return so the corner has no flattened/truncated ornament.
   for(let i=0,{uv,normal}=band.attributes;i<uv.count;i++){
     if(Math.abs(normal.getX(i))>.5)uv.setX(i,uv.getX(i)/3)
     // Keep the red fillet and its fine gold line on the underside.
     // A second row of flowers here competes with the main frieze.
     if(Math.abs(normal.getY(i))>.5)uv.setY(i,.011+.053*uv.getY(i))
   }
   ruin.begin('星衡殿',0,z,24.3,12.62,0,[lower+.62,upper+6.94],238,.87,0,base)
   // The platform has a real front flight and two sloped parapets.
   for(let i=0;i<3;i++){
     const w=25.48-.52*i,d=14.18-.47*i
     slab(0,base+.185+.372*i,z,w,.379,d)
     metal(0,base+.315+i*.372,z,w+.046,.075,d+.04)
   }
   block(0,z,24.49,13.28,base,floor)
   for(let i=0;i<5;i++){
     const y=base+(i+1)*.224,pz=z+9.297-i*.579
     slab(0,y-.16,pz,7.35,.32,.607)
     block(0,pz,7.35,.597,base-.1,y)
     metal(0,y-.052,pz+.305,7.324,.046,.037)
     for(const side of [-1,1]){
       slab(side*3.487,y+.29,pz,.35,.77,.37)
       item(round,jade,pale,side*3.487,y+.721,pz,.38,.339,.38)
     }
   }
   for(const side of [-1,1])
     brace(jade,white,side*3.487,base+.69,z+9.55,side*3.487,floor+.636,z+6.56,.247,.182)
   // Seven bays across, three deep. The window wall sits behind the
   // colonnade, leaving a covered gallery along the front and rear.
   const w=21.7,d=10.8
   item(box,screen,0xe1b085,0,floor+2.395,z,w-1.86,4.8,d-2.46)
   block(0,z,w-1.86,d-2.46,floor,lower)
   timber(dark,0,lower-.083,z,w+3.2,.44,d+2.97)
   block(0,z,w+3.2,d+2.97,lower-.29,lower+.1)
   function hipped(y,a,b,rise,color,top){
     item(roof,tile,color,0,y,z,a,rise,b)
     // Follow the same power curve and taper as the roof mesh.
     for(const i of [-1,1])for(const j of [-1,1]){
       let x=a*.5*i,p=z+b*.5*j,level=y+.293*rise
       for(let n=1;n<=9;n++){
         const t=n/9
         const X=a*i*(.5-.194*t),Z=z+b*j*(.5-.495*t)
         const h=y+rise*(.44*t+.56*t*t+.295*(1-t)**2+.08*t)
         brace(bronze,brass,x,level,p,X,h,Z,.196,.186)
         if(n%2===1&&n<=5){
           item(round,bronze,brass,X,h+.103,Z,.316,.426,.24)
           item(round,bronze,brass,X+i*.092,h+.29,Z+j*.076,.193,.249,.193)
         }
         x=X;p=Z;level=h
       }
       // At this station the hip rises roughly .16 of the storey
       // above the datum. Anchor the chain inside the swept soffit.
       lampAt(i*a*.437,y+.017,z+j*b*.43,top?.78:1.05,.18*rise)
     }
     for(let j=0;j<4;j++){
       const side=j*H,span=j%2?b:a,depth=(j%2?a:b)*.5
       item(kit.eave,edge,0xffe6c1,sin(side)*depth,y,z+cos(side)*depth,span/10,rise*.295/.47,1.19,side)
     }
     if(top){
       item(kit.fascia,body,0xfff0c2,0,y+rise,z,a*.635,1.23,1.06)
       for(const j of [-1,1]){
         item(kit.kiss,edge,0xffe4ac,a*.305*j,y+rise+.275,z,1.36,1.38,1.55,j>0?0:PI)
         item(kit.kiss,edge,0xffedc3,a*.493*j,y+rise*.281,z+b*.49,.86,.79,.87,j>0?.48:PI-.48)
         item(kit.kiss,edge,0xffedc3,a*.493*j,y+rise*.281,z-b*.49,.86,.79,.87,j>0?-.48:PI+.48)
       }
     }
     // Walkable stepped approximation of the roof inclines.
     const steps=top?10:6
     for(let i=0;i<steps;i++){
       const t=i/steps,T=(i+1)/steps
       block(0,z,a*(1-.388*t),b*(1-.99*t),y+rise*(.44*t+.56*t*t)-.17,y+rise*(.44*T+.56*T*T))
     }
   }
   function facade(level,roofY,W,D,n,m,top){
     const height=roofY-level
     const strut=top?.88:1.48
     for(let j=0;j<4;j++){
       const yaw=j*H,c=cos(yaw),s=sin(yaw),span=j%2?D:W,depth=(j%2?W:D)*.5
       const bays=j%2?m:n,step=span/bays
       const at=(g,mat,tint,u,y,v,w,h,d,tilt=0)=>item(g,mat,tint,c*u+s*v,y,z+c*v-s*u,w,h,d,yaw,0,tilt)
       const decorated=(y,v,width,h,d)=>{
         const count=Math.round(width/(3*h)),pitch=width/count
         for(let i=0;i<count;i++)
           at(band,spiralPaint,0xffffff,(i+.5-count/2)*pitch,y,v,pitch,h,d)
       }
       if(top&&j%2===0){
         // Continuous bearing sill under the second-storey plinths.
         at(box,wood,dark,0,level-.236,depth,span+.868,.506,1.059)
         at(box,bronze,brass,0,level-.035,depth+.533,span+.86,.057,.076)
       }
       // Finish just below the overhanging soffit, which obscured the
       // top quarter of the old fascia. The plaque stays in front of it.
       const exposed=top?.543:.591
       decorated(roofY-.888+exposed*.5,depth+.395,span+.72,exposed,.782)
       at(box,wood,dark,0,roofY-.087,depth+.93,span+2.34,.27,.273)
       at(box,bronze,brass,0,roofY-.231,depth+.994,span+2.34,.077,.262)
       for(let i=0;i<bays;i++){
         const u=-span*.5+i*step,mid=u+.5*step
         at(post,redLacquer,0xffffff,u,level+height*.486,depth,top?.39:.49,height*.974,top?.39:.49)
         at(drum,jade,pale,u,level+.2,depth,.792,.404,.792)
         for(const t of [.096,.715,.91])
           at(drum,bronze,brass,u,level+height*t,depth,.535,.116,.535)
         block(c*u+s*depth,z+c*depth-s*u,.53,.53,level,roofY)
         at(kit.bracket,body,0xfff5cf,u,roofY,depth,strut,strut,strut)
         if(!top) {
           const entrance=(j===0||j===2)&&i===Math.floor(n/2)
           if(!entrance){
             const v=depth-(j%2?.935:1.226)
             at(kit.shutter,body,0xffca8e,mid,level+2.46,v+.078,step/2.75,1.084,1)
             if(j%2===0&&Math.abs(mid)>4.2)
               at(kit.rail,body,0xf4ce98,mid,level,depth+.604,step/2.5,1.07,1.08)
           }else{
             for(const sign of [-1,1]){
               at(box,wood,0xbd371b,.778*sign,level+2.206,depth-1.06,1.53,4.39,.28)
               for(let a=-1;a<=1;a++)for(let b=0;b<5;b++)
                 at(round,bronze,brass,(.785+a*.415)*sign,level+.53+b*.814,depth-.908,.097,.097,.11)
               at(round,bronze,brass,.31*sign,level+2.223,depth-.903,.421,.43,.162)
               at(ring,bronze,brass,.31*sign,level+2.108,depth-.812,.291,.291,.291)
               at(box,wood,dark,sign*1.521,level+2.275,depth-.906,.197,4.51,.347)
             }
             decorated(level+4.55,depth-.667,3.07,.346,.313)
             at(box,wood,0x2c3124,0,roofY-.947,depth+.86,3.6,1.343,.17)
             for(let sign of [-1,1]){
               at(box,bronze,brass,0,roofY-.947+sign*.654,depth+.95,3.66,.073,.063)
               at(box,bronze,brass,sign*1.766,roofY-.947,depth+.95,.082,1.31,.06)
             }
             at(...hallSign,0,roofY-.94,depth+.963,3.28,.935,1)
           }
           if(j%2===0&&i%2===0){
             at(box,wood,dark,mid,roofY-.127,depth+1.378,.148,.193,1.076)
             lampAt(c*mid+s*(depth+1.85),roofY-.13,z+c*(depth+1.85)-s*mid,.824,.173)
           }
           if(j%2===0&&(i===1||i===bays-2))silk(c*mid+s*(depth+1.4),roofY-.44,z+c*(depth+1.4)-s*mid,1.05,4.208,yaw)
         }
       }
     }
   }
   facade(floor,lower,w,d,7,3,false)
   hipped(lower,29.8,16.42,3.93,0x90b3b5,false)
   ruin.level(1)
   item(box,screen,0xffc587,0,lower+2.31,z,17.56,7.32,7.38)
   block(0,z,17.56,7.38,lower+1.37,upper)
   timber(0x8c351e,0,upper-.139,z,21.47,.422,10.76)
   facade(lower+1.47,upper,18.9,8.6,5,3,true)
   hipped(upper,25.53,13.55,5.78,0xb0af93,true)
   ruin.roof(upper+8.03)
   ruin.end()
 }

 function cloister(sign){
   // Freestanding covered walks. Rays pass between columns and the gallery
   // stays open to the flank paths after the central hall is brought down.
   const x=sign*16.68,z=-63.64,floor=382.25,top=floor+3.96
   ruin.begin('回星廊',x,z,5.73,10.88,0,[top+2.2],116,1,top-.53,floor-.18)
   slab(x,floor-.146,z,4.61,.292,10.762)
   block(x,z,4.61,10.762,floor-.286,floor)
   timber(dark,x,top-.11,z,4.37,.296,10.54)
   item(roof,tile,0x85b0ad,x,top,z,11.123,2.04,6.025,H)
   block(x,z,5.79,10.87,top-.275,top+.43)
   block(x,z,2.82,8.52,top+.425,top+1.36)
   metal(x,top+2.058,z,.23,.133,7.17)
   for(const side of [-1,1]){
     const X=x+side*1.79
     item(box,paint,white,X,top-.362,z,.386,.518,10.79)
     for(let i=-2;i<=2;i++){
       const Z=z+i*2.362
       item(drum,wood,lacquer,X,floor+1.94,Z,.314,3.9,.314)
       tube(X,floor+.203,Z,.415,.417,.415)
       block(X,Z,.322,.322,floor,top)
       ruin.part(X,Z,.352,.352,floor,top)
       item(kit.bracket,body,white,X,top,Z,.785,.815,.789,side*H)
       if(i===0)lampAt(X+.49*side,top-.48,Z,.72,.099)
     }
   }
   ruin.end()
 }
 arch()
 hall()
 for(const side of [-1,1])cloister(side)
}
