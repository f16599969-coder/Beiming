import * as T from 'three'
import {conifer,weatheredStone} from './skyDetail'
import {roofMesh} from './city'
import {scans,grain,rockLight,cliffMaps} from './scans'
import {timberKit} from './starTimber'
import {starCourt} from './starCourt'

const {sin,cos,PI}=Math,H=PI*.5,TAU=PI*2

// Mountain silhouettes, and their walkable surfaces, are generated together.
// All decorated buildings share draw buffers with per-storey restoration runs.
export function starIsles(root,api,env,world){
 let seed=923056
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let seedOfSpruce=41553
 const landscape=()=>((seedOfSpruce=Math.imul(seedOfSpruce,22695477)+1>>>0)/4294967296)
 const tex=api.cityTex,ruin=api.ruin,bin=new Map(),o=new T.Object3D(),tint=new T.Color()
 const box=new T.BoxGeometry(),drum=new T.CylinderGeometry(.5,.5,1,api.mobile?5:8,1,true),disc=new T.CylinderGeometry(.5,.5,1,48)
 const spike=new T.ConeGeometry(.5,1,7),round=new T.SphereGeometry(.5,api.mobile?6:9,api.mobile?4:7),gem=new T.OctahedronGeometry(.5)
 const roof=roofMesh(api.mobile?8:16,api.mobile?4:6,true),small=roofMesh(api.mobile?4:6,3,true)
 const hallRoof=roofMesh(api.mobile?12:22,api.mobile?5:9,false),farRoof=roofMesh(6,3,false),kit=timberKit(api.mobile)
 farRoof.name='远阁 · 庑殿顶'
 roof.name='凌星阁 · 攒尖顶';small.name='远阁 · 攒尖顶';hallRoof.name='星衡殿 · 庑殿顶'
 const stonePatio=disc.clone()
 for(let i=0,a=stonePatio.attributes.uv;i<a.count;i++)a.setXY(i,a.getX(i)*6,a.getY(i)*6)
 stonePatio.name='星台 · 青石地面'
 const mk=(q={})=>new T.MeshStandardMaterial({roughness:.68,...q})
 const paint=mk({map:tex.paintwork,emissive:0xc6430d,emissiveMap:tex.paintwork,emissiveIntensity:.28})
 const wood=grain(mk({...scans.timber,normalScale:new T.Vector2(.65,.65)}))
 const tile=grain(mk({...scans.tile,normalScale:new T.Vector2(.69,.69),roughness:.54}))
 const jade=grain(mk({...scans.ashlar,normalScale:new T.Vector2(.38,.38),roughness:.58}))
 const bronze=grain(mk({...scans.bronze,normalScale:new T.Vector2(.4,.4),metalness:.34,roughness:.36,emissive:0x542e0c,emissiveIntensity:.31}))
 const brokenRock=grain(mk({...scans.basalt,normalScale:new T.Vector2(.74,.74),roughness:.84}))
 const body=grain(mk({...scans.timber,vertexColors:true,normalScale:new T.Vector2(.33,.33),roughness:.58,
   emissive:0x4a2915,emissiveIntensity:.17}))
 const edge=grain(mk({...scans.bronze,vertexColors:true,normalScale:new T.Vector2(.34,.34),metalness:.26,roughness:.46,
   emissive:0x6a381b,emissiveIntensity:.28}))
 const screen=mk({map:tex.facade,emissiveMap:tex.facade,emissive:0xffa452,emissiveIntensity:.66})
 const lamp=mk({map:tex.lantern,emissive:0xff8a34,emissiveMap:tex.lantern,emissiveIntensity:1.93})
 const aura=new T.MeshBasicMaterial({color:new T.Color(2.81,2.66,1.45)})
 const {m:needle,g:sprig}=conifer(env,api.mobile)
 const lichen=grain(mk({...scans.moss,normalScale:new T.Vector2(.79,.79),roughness:.96}))
 const scree=weatheredStone()
 // Broaden the toes into columnar joints. The same volcanic scan wraps
 // the massifs and their smaller outcrops at a comparable texel scale.
 for(let i=0,v=scree.attributes.position,uv=scree.attributes.uv;i<v.count;i++){
   const y=v.getY(i),f=1.05+.49*Math.abs(y)
   v.setXYZ(i,v.getX(i)*f,.468*Math.tanh(3.58*y),v.getZ(i)*f)
   uv.setXY(i,uv.getX(i)*2.6,uv.getY(i)*3.8)
 }
 scree.computeVertexNormals()
 const white=0xffffff
 for(const [m,name] of [[wood,'朱漆木'],[paint,'青绿彩绘'],[tile,'青瓦'],[jade,'灰石'],[bronze,'铜饰'],
   [screen,'窗扇'],[body,'彩绘木构'],[edge,'鎏金铜饰'],[lamp,'纱灯'],[needle,'松枝'],[lichen,'苔岩'],
   [aura,'星光'],[brokenRock,'玄武岩']])m.name='星阙 · '+name
 function item(g,m,c,x,y,z,w,h,d,a=0,rx=0,rz=0){
  const id=g.id+'-'+m.id
  let b=bin.get(id)
  if(!b){b={g,m,data:[]};bin.set(id,b)}
  o.position.set(x,y,z);o.rotation.set(rx,a,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
  ruin.track(b,b.data.length/2);b.data.push(o.matrix.clone(),c)
 }
 const gilt=0xffc672,red=0xc64731,ivory=0xffebbf,night=0x618995
 const G=(...args)=>item(box,bronze,gilt,...args)
 const cut=(...args)=>item(box,jade,ivory,...args)
 const post=(...args)=>item(drum,wood,red,...args)
 const lume=(...args)=>item(gem,aura,0xaafffc,...args)
 const block=(...args)=>ruin.block(world.box(...args))
 function pagoda(x,y,z,width,n,far=false,central=false){
   const h=width*.44,k=.932
   let a=y
   const tops=Array.from({length:n},(_,j)=>a+=h*k**j)
   ruin.begin('凌星阁',x,z,width,width,0,tops,148,k,0,y)
   for(let i=0;i<n;i++){
    ruin.level(i)
    const w=width*k**i,b=h*k**i,base=i?tops[i-1]:y
    const radius=w*.78,height=base+b*.71,curved=b*(i===n-1?.82:.565)
    const tone=central?i%2?0xffc795:0xffe2ba:(i+x)%3===0?0xd7ae85:0xfdd5a3
    item(box,screen,tone,x,base+.385*b,z,w*.87,b*.69,w*.87)
    item(box,jade,ivory,x,base+.05*b,z,w*1.12,b*.117,w*1.12)
    item(box,paint,0xffe7ba,x,height-.074*b,z,w*1.08,b*.153,w*1.08)
    item(box,wood,red,x,height-.007*b,z,w*1.23,.12*b,w*1.23)
    block(x,z,w,w,base,height)
    block(x,z,w*1.47,w*1.47,height-.054*b,height+.062*b)
    block(x,z,w*.88,w*.88,height,height+curved*.498)
    const crown=i===n-1,hipped=!central&&crown&&n%3===0
    item(hipped?(far?farRoof:hallRoof):far?small:roof,tile,central?0x85a4ac:n%2?0x6a939b:0x939288,x,height,z,radius*2,curved,2*radius)
    if(crown){
      for(let j=0;j<5;j++){
        const t=j/5,f=(j+1)/5
        block(x,z,2*radius*(1-(hipped?.388:.99)*t),2*radius*(1-.99*t),height+curved*(.44*t+.56*t*t)-.07,height+curved*(.44*f+.56*f*f))
      }
    }
    for(let j=0;j<4;j++){
     const a=j*H,s=sin(a),c=cos(a),side=w*.49
     const sideItem=(g,m,col,u,v,d,ww,hh,dd,turn=0)=>item(g,m,col,x+c*u+s*d,v,z+c*d-s*u,ww,hh,dd,a,0,turn)
     for(let l=0;l<(far?1:4);l++){
       const u=(l*.5-1)*side
       sideItem(drum,wood,red,u,base+.421*b,side,.036*w,.69*b,.036*w)
       if(far)continue
       sideItem(drum,bronze,gilt,u,base+.153*b,side,.048*w,.093*b,.048*w)
       if(central){
         sideItem(kit.bracket,body,0xffecc7,u,height-.006*w,side,w*.105,w*.094,w*.132)
         if(i!==0&&i%2===1)
           sideItem(kit.rail,body,0xf9cd88,u+.25*side,base+.113*b,.545*w,w*.098,w*.068,w*.09)
       }else sideItem(box,paint,ivory,u,height-.102*b,side*1.123,.115*w,.108*b,.17*w)
       sideItem(box,bronze,gilt,u,height-.024*b,side*1.2,.14*w,.035*b,.165*w)
     }
     const t=1.38*side
     if(central){
       sideItem(kit.eave,edge,white,0,height,radius,radius*.2,curved*.295/.47,w*.126)
       for(const v of [-1,1]){
         sideItem(box,wood,0x6e311c,v*w*.125,base+.391*b,w*.442,.012*w,b*.52,.021*w)
         sideItem(box,bronze,gilt,v*w*.125,base+.211*b,w*.447,.199*w,b*.035,.014*w)
       }
     }
     sideItem(box,bronze,gilt,0,height-.018*b,radius,.986*w,.039*b,.013*w)
     sideItem(spike,bronze,gilt,radius*.983,height+.35*curved,radius*.983,.045*w,curved*.43,.045*w,-.12)
     if(!far){
       for(let v of [-1,1]){
         sideItem(box,bronze,gilt,v*w*.587,height+.055*curved,radius,.21*w,.029*b,.024*w,.15*v)
         sideItem(box,bronze,gilt,v*w*.723,height+.166*curved,radius,.12*w,.03*b,.023*w,.56*v)
       }
       sideItem(drum,bronze,gilt,t,height+(crown?-.013:-.044)*b,t,.012*w,(crown?.402:.34)*b,.012*w)
       sideItem(round,lamp,0xffc4ab,t,height-.238*b,t,.078*w,.277*b,.078*w)
       sideItem(drum,wood,0xff4d25,t,height-.422*b,t,.014*w,.135*b,.014*w)
     }
    }
    if(hipped){
      const top=height+curved
      item(kit.fascia,body,ivory,x,top,z,w,.072*w,.07*w)
      for(const q of [-1,1])item(kit.kiss,edge,ivory,x+q*w*.473,top+.018*w,z,w*.08,w*.09,w*.107,q>0?0:PI)
      ruin.roof(top+w*.15)
    }else if(crown){
      const high=height+curved
      item(spike,bronze,gilt,x,high+.21*w,z,w*.098,w*.58,w*.098)
      item(round,bronze,gilt,x,high+.123*w,z,w*.12,.15*w,w*.12)
      for(let q=0;q<4;q++)item(drum,bronze,gilt,x,high+(.16+q*.058)*w,z,(.16-.024*q)*w,.018*w,(.16-.024*q)*w)
      lume(x,high+.5*w,z,w*.073,w*.11,w*.073)
      ruin.roof(high+.5*w)
    }
   }
   ruin.end()
 }
 function lampPost(x,y,z,h){
   const w=h*.142
   cut(x,y+.084*h,z,w*1.45,h*.168,w*1.45)
   post(x,y+.46*h,z,w,h*.613,w)
   G(x,y+.76*h,z,w*1.71,w*.32,w*1.71)
   item(drum,lamp,0xffca9a,x,y+.884*h,z,w*1.26,w*1.49,w*1.26)
   item(small,tile,night,x,y+.984*h,z,w*2.32,w*.8,w*2.32)
   lume(x,y+1.105*h,z,w*.49,w*.94,w*.49)
   world.box(x,z,w,w,y,y+h)
 }
 // Groups of branch sprays on a leaning pine. Transparent cutouts are
 // reserved for the tips, avoiding hundreds of independent leaf draws.
 function pine(x,y,z,h,ochre,far=false){
   const a=landscape()*TAU,c=cos(a),s=sin(a)
   const col=ochre?0xffae54:0x85b695
   const reach=.06+.13*landscape()
   item(drum,wood,0x755347,x+reach*.48*h*c,y+h*.29,z-reach*.48*h*s,h*.087,h*.67,h*.098,a,0,-reach*1.61)
   item(drum,wood,0x55302a,x+.78*h*reach*c,y+.702*h,z-h*.78*reach*s,h*.056,h*.41,h*.045,a,0,reach*1.19)
   const tiers=far?4:7
   for(let j=0;j<tiers;j++){
     const f=j/tiers,b=a+2.4*j,len=(.49-.476*f)*h,yy=y+h*(.452+.484*f)
     const xx=x+h*reach*c,zz=z-h*reach*s,l=cos(b)*len,r=-sin(b)*len
     item(drum,wood,0x51382a,xx+.5*l,yy-.03*h,zz+.5*r,h*.019,len*1.16,h*.025,b,0,-1.39)
     const w=h*(.232+landscape()*.15),tone=ochre?(j%2?0xdf8b39:0xff5b1c):(j%2?0x165247:0x294839)
     item(gem,wood,tone,xx+l,yy,zz+r,w*1.23,h*.116,w*1.02,b,.09,-.08)
     for(let q=0;q<(far?2:4);q++){
       item(sprig,needle,q%2?col:tone,xx+l,yy+h*.015,zz+r,w*1.49,h*.32,w*1.31,b+q*1.54,-.052+.13*landscape(),-.16)
     }
   }
 }
 const pos=[],tri=[],fade=[]
 const crags=new T.BufferGeometry()
 const footpaths=[[-24.6,-40.6,382.07,-63.75,-5.25,359],[24.9,-61,382.07,68.64,-78.75,399]]
 function crossing(x,z){
   for(const [ax,az,,bx,bz] of footpaths){
    const u=bx-ax,v=bz-az,s=Math.min(1,Math.max(0,((x-ax)*u+(z-az)*v)/(u*u+v*v)))
    if(Math.hypot(x-ax-s*u,z-az-s*v)<5.25)return true
   }
   return false
 }
 const rivers=api.starWater=[]
 const lips=new Map([[0,[-.81,.84]],[-76,[-.68,.61]],[87,[-.63]],[-105,[.65]],[-56,[1.04]],[136,[-.8]],[-183,[.94]]])
 function island(x,y,z,r,d,far=false,wild=false){
   const phase=rnd()*TAU
   const stretch=far?.18:.091
   const rim=a=>Math.min(1.34,1+stretch*cos(2*a-phase)+.058*sin(5*a+phase)+.048*sin(7*a+phase*2)+.046*sin(11*a+phase)+.03*sin(17*a+phase)+.026*sin(27*a))
   // Exposed foot tapers to a keel with asymmetric striations. Both the
   // physics and the visual surface use this continuous radial profile.
   const plateau=.5+.5*cos(phase*2.31+x*.054-z*.042)
   const taper=.74-.351*plateau,power=.83+plateau*.97
   const axis=phase*.78+.37
   const shape=(a,u)=>{
     if(u>=1)return 0
     if(u<=0)return 1
     const b=a-axis
     const shelf=.5+.5*sin(4*b+1.57*u)
     const joint=.12*cos(b)+.132*sin(3*b+.71*u)+.083*sin(7*a-phase+.49*u)+.039*cos(15*b)
     const contour=Math.pow(1-u**power,taper)
     // A slanted spine, several short basalt lobes and a recessed ledge.
     // Displacements vanish at both endpoints so the underside stays closed.
     const fracture=.182*shelf**5-.085+.039*cos(22*u+3*phase+.51*sin(9*a))
     return Math.min(1,contour*(1+sin(PI*u)*(joint+fracture)))
   }
   const crest=wild?r*(1.12+.79*(1+cos(3.2*phase))):0
   const crown=wild?(a,u)=>{
     // Eroded limestone towers on a connected shoulder. Vary the high
     // point and its saddle so the outlying islands aren't a row of cones.
     const dx=u*cos(a-axis),dz=u*sin(a-axis)
     const first=((dx+.17)/(.24+.14*plateau))**2+((dz-.076)/.315)**2
     const second=((dx-.356)/.271)**2+((dz+.145)/(.17+.173*plateau))**2
     const spur=((dx+.046)/.246)**2+((dz+.493)/.174)**2
     const ridge=Math.max(.925/(1+first**2),(.41+.41*plateau)/(1+second**2),.35/(1+spur**2))
     const crinkle=.068*sin(7*a+phase+u)+.106*cos(13*a+u)+.054*sin(36*u)
     const skirt=(1-u)**.57*(1+.21*ridge)
     return crest*Math.min(1,Math.max(0,skirt*(.112+ridge+u*crinkle)))
   }:null
   world.island(x,z,r,y,d,rim,shape,crown,crest)
   const n=far?api.mobile?42:66:api.mobile?79:138,k=far?api.mobile?9:15:api.mobile?16:26
   const build=(top)=>{
     const rows=top&&!wild?1:k
     for(let j=0;j<=rows;j++){
       const t=j/rows,s=1-(1-t)**1.51
       for(let i=0;i<n;i++){
         const a=i/n*TAU
         const u=r*rim(a)*s,yy=top?y+(crown?crown(a,s):0):y-d*shape(a,s)
         let id=pos.length/3
         pos.push(x+u*cos(a),yy,z+u*sin(a));fade.push(top?1+s*.24:1.-(y-yy)/d)
         const b=i===n-1?id+1-n:id+1
         if(j>0){
           if(top)tri.push(id-n,b,id,b-n,b,id-n)
           else tri.push(id-n,id,b,b,b-n,id-n)
         }
       }
     }
   }
   const start=pos.length/3,offset=tri.length
   build(false);build(true)
   if(x===0)api.templeSource?.ground(z,pos,tri,start,offset)
   const COUNT=far?12:Math.min(56,Math.floor(r*1.71)+11)
   const thick=.092+.06*landscape()
   const channels=[]
   if(!far&&(x!==0||y===382))for(const az of lips.get(x)||[]){
     const angle=H-az,rad=r*rim(angle),w=r*(x===0?.113:.175)
     const px=x+rad*Math.sin(az),pz=z+rad*Math.cos(az)
     rivers.push([px,y,pz,w,Math.min(134,y-267),az])
     channels.push([px,pz,w])
     for(let side of [-1,1])for(let i=0;i<3;i++){
       const t=.36+i*.26,wid=w*(.41+i*.08)
       const k=side*w*t
       item(scree,lichen,0xc6ca99,px+k*cos(az)-w*.16*sin(az),y-.59*wid,pz-k*sin(az)-w*.16*cos(az),wid*1.61,wid*1.77,wid*1.56,az,.04,side*.3)
     }
   }
   for(let j=0;j<COUNT;j++){
     const a=TAU*(j+.27*landscape())/COUNT,c=cos(a),s=sin(a),rr=r*rim(a)
     const span=.104+landscape()*.174,root=.76+.226*landscape()
     const top=y+(crown?crown(a,root):0)
     const dh=d*(.067+.21*landscape())*(1.17-.37*root)
     const rise=r*(.016+landscape()**2*(wild?.14:.064))
     const X=x+rr*root*c,Z=z+rr*root*s
     const clear=crossing(X,Z)||x===0&&(r<14||Math.abs(X)<9.8&&Z>z||Math.hypot(X,Z+52)<27.9)
     const river=channels.some(([xx,zz,w])=>Math.hypot(X-xx,Z-zz)<w*1.67)
     const stone=j%3===0?0x8faac0:j%3===1?0x879c95:0x869fa4
     if(!clear&&!river)item(scree,j%3?lichen:brokenRock,stone,X,top-dh*.381+rise,Z,r*span*1.07,dh*.836,r*span,-a,landscape()*.15-.081,-.054-.112*landscape())
     // A second layer of joints breaks up the silhouette below the rim.
     if(!far&&j%2===0){
       const q=.196+landscape()*.552,len=.129+.229*landscape()
       const h=y-d*shape(a,q)
       item(scree,brokenRock,0x809aaa,x+c*rr*q,Math.min(h+d*len*.19,y-d*len*.51),z+s*rr*q,r*thick*1.49,d*len,r*thick,-a,.06,-.039-landscape()*.137)
     }
     if(clear||river)continue
     if(!far||wild){
       const spread=r*(.085+.23*landscape())
       item(scree,lichen,0x8eae7c,X,top-.038*r,Z,spread*1.49,.057*r+rise,spread,-a,-.06,-.1)
       // Long, dark needles and small ledge shrubs catch the rim light.
       if(j%2===0){
         const len=r*(.054+.133*landscape())
         for(let p=0;p<(far?2:4);p++){
           item(sprig,needle,p===0?0xfab26b:0x669b76,X+rr*.049*c,top-p*len*.68,Z+rr*.049*s,len*1.45,len*1.1,len,1.571-a,1.9+.37*p,.09*sin(a+p))
         }
       }
     }
     if(j%3===0&&r>9){
       const dist=.79+.15*landscape(),px=x+c*rr*dist,pz=z+s*rr*dist
       const py=y+(crown?crown(a,dist):0)
       if(!far||wild||j%2===0)pine(px,py-.08,pz,Math.min(r*.52,4.5+landscape()*10.56),landscape()>.71,far)
     }
   }
 }
 // The central terrace has a clear approach on the south side. The
 // stairway is navigable on foot in both directions, even when misty.
 island(0,382,-52,36,76)
 api.templeSource?.group('星台 · 石栏与庭灯')
 item(stonePatio,jade,ivory,0,381.82,-52,54,.5,54)
 for(let i=0;i<3;i++){
   const w=24-i*1.39,yy=382.07+(i+.5)*.262
   item(stonePatio,jade,ivory,0,yy,-46,w,.262,w)
   item(disc,bronze,gilt,0,yy+.072,-46,w+.026,.055,w+.026)

 }
 // Collision on the circular terraces follows their actual radius.
 for(let i=0;i<3;i++)world.island(0,-46,12-i*.695,382.332+i*.262,.34,()=>1)
 world.island(0,-52,27,382.07,.45,()=>1)
 for(let q of [-1,1]){
   pagoda(q*19,382.07,-49,10.2,6,false,true)
   for(let j=0;j<4;j++)lampPost(q*6.97,382.07,-30-j*8,3.79)
   for(let j=0;j<14;j++){
     const a=.283+j*.183,v=q*26.14*sin(a),w=-52+26.14*cos(a)
     cut(v,382.87,w,.438,1.61,.438)
     G(v,383.59,w,.51,.13,.51)
     item(gem,bronze,gilt,v,383.918,w,.485,.66,.485)
     if(j<13)for(let h of [.39,1.08]){
       cut(q*26.03*sin(a+.0915),382.07+h,-52+26.03*cos(a+.0915),4.679,.17,.186,q*(a+.0915))
     }
   }
 }
 starCourt({api,env,ruin,item,kit,body,edge,roof:hallRoof,box,drum,round,paint,wood,bronze,jade,tile,lamp,screen,block})
 api.templeSource?.group('天梯 · 望柱与踏步')
 const stairY=i=>382-(16.59/41)*Math.max(0,41-i)
 const tread=box.clone()
 tread.name='天梯 · 长阶铺石'
 for(let i=0,a=tread.attributes.uv;i<a.count;i++)a.setXY(i,a.getX(i)*3.875,a.getY(i)*.51)
 for(let i=0;i<54;i++){
   const top=stairY(i),z=33-i*1.08
   item(tread,jade,i%3===0?0xffebbf:0xfbeac9,0,top-.386,z,9.4,.772,1.08)
   G(0,top-.079,z+.532,9.41,.065,.04)
   world.box(0,z,9.4,1.08,top-.772,top)
   for(let q of [-1,1]){
     item(box,paint,ivory,q*4.65,top-.49,z,.285,1.36,1.08)
     if(i%6===0)lampPost(q*4.47,top,z,i%12===0?4.14:2.55)
     else if(i%3===0){
      cut(q*4.54,top+.54,z,.39,1.079,.39)
      G(q*4.54,top+1.07,z,.51,.18,.51)
      item(gem,bronze,gilt,q*4.54,top+1.335,z,.353,.459,.353)
     }
     if(i%3===0&&i<51){
       const dy=stairY(i+3)-top,h=top+dy*.5,len=Math.hypot(3.24,dy)+.053
       const pitch=Math.atan2(dy,3.24)
       cut(q*4.54,h+.859,z-1.62,.192,.18,len,0,pitch)
       G(q*4.54,h+.956,z-1.62,.139,.061,len,0,pitch)
       cut(q*4.54,h+.29,z-1.62,.118,.097,len,0,pitch)
       for(let v=1;v<=3;v++)cut(q*4.54,top+.564+dy*v*.25,z-v*.81,.092,.54,.103)
     }
   }
 }
 api.templeSource?.group(null)
 island(0,365.41,37,9.4,22)
 api.templeSource?.group('登天门')
 item(stonePatio,jade,ivory,0,365.29,37,14.41,.266,14.41)
 api.templeSource?.group(null)
 for(let [x,y,z,r,h,n] of [[-76,359,7,22,57,5],[87,399,-78,25,58,7],[59,346,47,13,54,3],[-105,409,-108,21,59,3],[-36,400,-133,12,44,4],[41,429,-145,10,58,4],[-56,359,126,19,53,5],[136,368,99,36,83,6],[-183,376,35,27,77,6]]){
   island(x,y,z,r,h)
   pagoda(x,y,z,Math.min(13,r*.641),n)
   if(r>20)for(let s of [-1,1])pagoda(x+s*r*.535,y,z+.31*r,r*.254,n-2,true)
 }
 for(let i=0;i<26;i++){
   const a=i*2.4,r=183+rnd()*206,ySeed=rnd(),d=6+rnd()*26
   // Preserve an open ascent between the east bridge and the dragon gate.
   const distance=Math.hypot(cos(a)*r-115,sin(a)*r+140)
   const orbit=distance<60+d*1.38?r+60+d*1.38-distance+19:r
   const x=cos(a)*orbit,z=sin(a)*orbit-18,y=328+ySeed*119
   island(x,y,z,d,Math.min(y-267,36+d*2.78),true,i%4===0)
   if(i%4!==0)pagoda(x,y,z,Math.min(14,d*.71),3+(i%5),true)
 }
 // Curved cedar walks connect the main star dial to the two branch courts.
 // Each tread shares its transform with the matching collision surface.
 function link(x,z,y,X,Z,Y){
   const theta=Math.atan2(X-x,Z-z),s=sin(theta),c=cos(theta)
   const len=Math.hypot(X-x,Z-z),sag=2.31
   // Do not sink into a cliff. Find both sides of the actual shoreline
   // across the whole width, then fit the incline only over the void.
   const width=3.94,upper=Math.max(y,Y)
   let start=0,finish=len
   for(let i=0;i<len;i+=.32){
     for(let side of [-1.96,0,1.96]){
       const h=world.floor(x+s*i+side*c,z+c*i-side*s,upper+.01)
       if(h<upper-.15)continue
       if(y>Y)start=Math.max(start,i+.9)
       else finish=Math.min(finish,i-.9)
     }
   }
   const span=Math.max(8,finish-start)
   const n=Math.ceil(Math.max(len/.68,(Math.abs(Y-y)+PI*sag)*len/(span*.353))),d=len/n
   const level=u=>{
     const f=Math.min(1,Math.max(0,(u*len-start)/span))
     return y+(Y-y)*f-sag*sin(f*PI)+.019
   }
   for(let i=0;i<n;i++){
     const u=(i+.5)/n,px=x+(X-x)*u,pz=z+(Z-z)*u,py=level(u)
     item(box,wood,i%2?0xdeae77:0xe3b57c,px,py-.18,pz,width,.36,d*.98,theta)
     world.box(px,pz,width,d+.015,py-.36,py,theta)
     for(let side of [-1,1]){
       const l=side*(width*.5-.12),A=px+l*c,B=pz-l*s
       if(i%6===0){
         post(A,py+.24,B,.168,2.11,.168,theta)
         G(A,py+1.27,B,.22,.092,.22,theta)
         G(A,py+.263,B,.218,.127,.218,theta)
         // Capped crossbeams and braces are continuous across the two
         // inclined walks, including the shorter last bay at each end.
         const step=Math.min(n-i-1,6),span=step*d,rise=level((i+step+.5)/n)-py
         if(side===1)item(box,wood,0x813d25,px,py-.635,pz,width+.56,.257,.267,theta)
         if(step>0){
           item(box,wood,0x974421,A+s*span*.5,py+rise*.5+.275,B+c*span*.5,.064,.117,Math.hypot(span,rise)+.015,theta,-Math.atan2(rise,span))
           item(box,wood,0x632d24,A+s*span*.5,py+rise*.5-.616,B+c*span*.5,.182,.183,Math.hypot(span,rise)+.015,theta,-Math.atan2(rise,span))
         }
         if(i%12===0){
           item(round,lamp,0xffb988,A,py+1.56,B,.36,.51,.36)
           G(A,py+1.83,B,.35,.1,.35,theta)
         }
       }
       const b=level((i+1)/n)-level(i/n),pitch=-Math.atan2(b,d)
       for(const h of [-.42,.945]){
         const size=h<0?.197:.063
         item(box,wood,h<0?0x7a3d23:0x9c4f23,A,py+h,B,size,size,Math.hypot(b,d)+.036,theta,pitch)
       }
     }
   }
 }
 for(const path of footpaths)link(...path)
 crags.setAttribute('position',new T.Float32BufferAttribute(pos,3));crags.setIndex(tri)
 crags.setAttribute('hollow',new T.Float32BufferAttribute(fade,1));crags.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:{...env.fields,...cliffMaps,moss:{value:scans.moss.map},slate:{value:scans.basalt.map}},side:T.DoubleSide,
 vertexShader:`varying vec3 point,N;varying float q;attribute float hollow;
 void main(){point=position;N=normal;q=hollow;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 point,N;varying float q;
 uniform float ascension;uniform vec3 sunDir;uniform sampler2D moss,slate;
 ${rockLight}
 void main(){
   vec3 n=normalize(N);
   n=gl_FrontFacing?n:-n;
   float face=n.y;
   vec3 col=scannedCrag(point,n,.58+.29*q);
   vec2 course=point.xz*vec2(.065,.082)+point.y*vec2(.059,.014);
   vec3 dark=texture2D(slate,course*.52).rgb;
   vec3 rug=texture2D(moss,course*.37).rgb;
   float grain=texture2D(moss,course*1.17).g;
   col*=.57+1.34*dark;
   vec3 V=cameraPosition-point;
   float light=max(0.,dot(n,sunDir));
   float edge=pow(1.-abs(dot(n,normalize(V))),3.);
   vec3 day=vec3(.67,.66,.98)*(.12+.39*q)+vec3(1.79,1.05,.47)*light;
   vec3 moon=vec3(.15,.37,.59)*(.46+.6*light);
   float wet=smoothstep(.72,.95,q+.047*sin(point.y*.81+point.x*.41));
   float grow=smoothstep(.51,1.09,q+.147*face+(grain-.23)*.87+sin(.68*point.y)*.046);
   col=mix(col,vec3(.47,.88,.49)*rug*vec3(1.1,.92,1.07),grow*(.41+.48*max(0.,face)));
   col+=vec3(.022,.034,.006)*grow*wet;
   float schist=sin(.63*point.y+.18*point.z+sin(.44*point.x))+.47*cos(2.33*point.y+.54*point.z);
   col*=mix(day,moon,ascension)*(.38+.62*q)*(.94+.13*schist);
   col+=vec3(.071,.38,.34)*pow(max(0.,1.-abs(.63-q+.031*schist)*16.),4.)*pow(max(0.,schist*.762),3.);
   col+=edge*mix(vec3(.672,.366,.081),vec3(.029,.285,.46),ascension)*(.13+.61*light);
   col=mix(col,mix(vec3(.213,.291,.331),vec3(.045,.114,.203),ascension),1.-exp(-.00111*max(0.,length(V)-18.)));
   gl_FragColor=vec4(col,1.);
 }`})
 const hillside=new T.Mesh(crags,mat);hillside.name='星洲 · 斑岩';hillside.castShadow=!api.mobile
 root.add(hillside)
 // The load-bearing hint rails stay visible. Fine eave courses, brackets
 // and window mullions drop as a group beyond the central court.
 const lod=new T.LOD(),detail=new T.Group()
 lod.position.set(0,393,-46);detail.position.copy(lod.position).negate()
 lod.name='主院 · 近景细木作';detail.name='斗栱 · 栏杆 · 椽尾'
 lod.addLevel(detail,0);lod.addLevel(new T.Group(),api.mobile?93:153,.095);root.add(lod)
 for(const b of bin.values()){
   const n=b.data.length/2,m=b.mesh=new T.InstancedMesh(b.g,b.m,n)
   for(let i=0;i<n;i++){
     m.setMatrixAt(i,b.data[2*i])
     m.setColorAt(i,tint.set(b.data[2*i+1]))
   }
   const local=b.g===kit.eave||b.g===kit.bracket||b.g===kit.rail||b.g===kit.shutter
   m.castShadow=!local&&b.m!==aura&&b.m!==lamp&&b.m!==needle&&(!api.mobile||b.g===roof||b.g===hallRoof||b.m===screen)
   m.receiveShadow=b.m!==lamp&&b.m!==aura
   // Include the full batch even when the shader warm-up draws one instance.
   m.computeBoundingSphere()
   m.boundingSphere.radius+=8
   m.name='星阙 · '+(b.g.name||(b.m.name.replace('星阙 · ','')+' · '+b.g.type))
   b.data=null;(local?detail:root).add(m)
 }
}
