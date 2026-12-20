// The sun-eater. Coordinates match Mint's CC0 Armored Demon Lord in its
// original local space (Y up). No DOM, image loaders or scene globals here:
// the very same meshes and poses are available to the Blender handoff.
import * as T from 'three'

const {cos,sin,PI,min,max,abs}=Math,tau=PI*2,V=T.Vector3
const sat=x=>max(0,min(1,x))
const ease=(a,b,x)=>(x=sat((x-a)/(b-a)),x*x*(3-2*x))

// The membrane is behind both arm guards. Segment it by depth as well
// as radius, so the tips of the gauntlets never get a wing influence.
export function vertexWeights(positions){
 const w=new Float32Array(positions.length/3*4)
 for(let i=0,j=0;i<positions.length;i+=3,j+=4){
   const x=positions[i],y=positions[i+1],z=positions[i+2],a=abs(x)
   const head=ease(.398,.535,y)*(1-ease(.202,.257,a))*ease(-.094,.006,z)
   // The lower tasset flares out to x=.278 beside the claw. A single
   // shoulder-to-wrist falloff would drag it forward when raising a hand.
   const cut=.2+.052*(1-ease(-.035,.024,y))+.03*(1-ease(-.205,-.136,y))
   const arm=ease(cut,cut+.011+.064*ease(.071,.219,y),a)*ease(-.069,-.04,z)*(1-ease(.104,.324,y))*ease(-.354,-.319,y)
   const wing=ease(.19,.41,a)*(1-ease(-.097,-.019,z))*ease(-.59,-.12,y)
   w[j]=head;w[j+(x<0?1:2)]=min(1-head,arm);w[j+3]=max(0,min(1-head-arm,wing))
 }
 return w
}

const ink=0x193345,iron=0x39495b,edge=0x8cb1bd,gold=0xe7a456,pale=0xffdf9d,
      brass=0x9e4d20,bronze=0x713925,oxblood=0x6e1522,red=0xb7251b,ember=0xff7930,coral=0xffbd6a,
      enamel=0x125958,gem=0x65dfc9,coal=0x1e1623

// [centre x,y,z, half width, half thickness]. Parallel sections along a
// curved spine preserve a solid cross-section from both sides. A separate
// material channel holds emissive inlays and the woven parts of the costume.
function forge(lite){
 const pos=[],uv=[],idx=[],colors=[],inlay=[]
 const tint=new T.Color()
 const a=new V(),b=new V(),axis=new V(),side=new V(),up=new V()
 const ridged=[[1,0],[.89,.36],[.77,.48],[.52,.68],[.16,.85],[0,1],[-.16,.85],[-.52,.68],[-.77,.48],[-.89,.36],[-1,0],
               [-.84,-.4],[-.5,-.72],[0,-1],[.5,-.72],[.84,-.4]]
 function shell(path,palette,hot=0,sections=0,face=[0,0,1],clothing=0){
   const count=sections||ridged.length,first=pos.length/3
   const guide=new V(...face)
   let length=0
   for(let i=0;i<path.length;i++){
     const p=path[i],start=path[max(i-1,0)],end=path[min(path.length-1,i+1)]
     axis.subVectors(a.fromArray(end),b.fromArray(start)).normalize()
     side.crossVectors(axis,guide)
     if(side.lengthSq()<1e-7)side.set(1,0,0).cross(axis)
     side.normalize()
     up.crossVectors(side,axis)
     if(sections)guide.copy(up)
     if(i)length+=a.fromArray(p).distanceTo(b)
     for(let k=0;k<count;k++){
       const u=sections?cos(tau*k/count):ridged[k][0],v=sections?sin(tau*k/count):ridged[k][1]
       a.fromArray(p).addScaledVector(side,p[3]*u).addScaledVector(up,(p[4]??p[3])*v)
       const col=Array.isArray(palette)?palette[k]:palette
       tint.setHex(col)
       colors.push(tint.r,tint.g,tint.b)
       pos.push(a.x,a.y,a.z)
       uv.push(k/count,length*2.3)
       inlay.push(Array.isArray(hot)?hot[k]||0:hot,clothing)
       if(i){
         const p0=first+(i-1)*count+k,p1=first+(i-1)*count+(k+1)%count
         idx.push(p0,p0+count,p1,p1,p0+count,p1+count)
       }
     }
   }
   const last=first+(path.length-1)*count
   for(let j=1;j<count-1;j++){
     idx.push(first,first+j,first+j+1,last,last+j+1,last+j)
   }
 }
 function cord(path,col,light=0,n=lite?4:6){
   shell(path,col,light,n)
 }
 function stone(x,y,z,rx,ry,rz,col,light=0,n=lite?6:9){
   const rows=[]
   for(let i=0;i<=5;i++){
     const t=PI*i/5,q=max(.006,sin(t))
     rows.push([x,y-ry*cos(t),z,rx*q,rz*q])
   }
   shell(rows,col,light,n)
 }
 function toMesh(){
   const g=new T.BufferGeometry()
   for(const [key,data,n] of [['position',pos,3],['uv',uv,2],['color',colors,3],['inlay',inlay,2]]){
     if(data.length)g.setAttribute(key,new T.Float32BufferAttribute(data,n))
   }
   g.setIndex(idx)
   g.computeVertexNormals();g.computeBoundingSphere()
   return g
 }
 return {shell,stone,cord,toMesh}
}

const trim=[pale,gold,brass,ink,iron,edge,iron,ink,brass,gold,pale,bronze,ink,iron,ink,bronze]
const plate=[gold,brass,ink,iron,brass,pale,brass,iron,ink,brass,gold,bronze,coal,iron,coal,bronze]
const fire=[coral,ember,oxblood,ink,gold,pale,gold,ink,oxblood,ember,coral,bronze,iron,gold,iron,bronze]
const band=[gold,brass,oxblood,red,oxblood,red,red,oxblood,red,brass,gold,bronze,red,oxblood,red,bronze]
const hotEdge=[.58,.09,0,0,0,.16,0,0,0,.1,.55,0,0,.17]

function mask(g,lite){
 // The brow and cheek blades leave the mesh's two eye slots open.
 const {shell,stone,cord}=g
 for(const s of [-1,1]){
   shell([[s*.004,.592,.189,.009,.007],[s*.039,.603,.182,.018,.009],
          [s*.082,.624,.162,.02,.008],[s*.121,.637,.149,.012,.006],
          [s*.166,.669,.153,.001,.001]],plate)
   shell([[s*.032,.556,.182,.008,.007],[s*.059,.565,.161,.013,.007],
          [s*.074,.583,.139,.011,.006],[s*.115,.602,.145,.001,.001]],trim)
   shell([[s*.013,.491,.186,.005,.005],[s*.034,.529,.182,.014,.008],
          [s*.049,.557,.17,.01,.007],[s*.072,.57,.147,.001,.001]],plate)
   // Each swept horn has a cut gold inner ridge and a red enamel recess.
   shell([[s*.055,.638,.168,.025,.025],[s*.097,.696,.205,.036,.015],
          [s*.153,.725,.194,.031,.016],[s*.207,.764,.153,.022,.015],
          [s*.25,.835,.089,.012,.009],[s*.246,.917,.036,.0005,.0005]],trim)
   cord([[s*.072,.644,.177,.005],[s*.116,.684,.213,.007],[s*.183,.717,.191,.006],
         [s*.22,.775,.146,.003],[s*.25,.835,.093,.001]],gold,.14)
   stone(s*.09,.628,.174,.014,.017,.013,pale,.07)
   cord([[s*.087,.618,.151,.0045],[s*.098,.577,.157,.004],[s*.092,.511,.155,.0025]],gold)
   stone(s*.092,.512,.155,.009,.013,.008,gem,.18)
   if(!lite){
     for(let k=0;k<3;k++)stone(s*(.088+.003*k),.605-k*.019,.159,.005,.007,.005,brass)
     shell([[s*.092,.501,.156,.004,.003],[s*.1,.485,.157,.006,.003],[s*.111,.439,.136,.001,.001]],band)
   }
 }
 shell([[0,.542,.193,.001,.003],[0,.59,.199,.01,.007],[0,.635,.189,.026,.013],
        [0,.665,.195,.037,.017],[0,.729,.191,.028,.015],[0,.803,.163,.01,.009],
        [0,.872,.154,.001,.001]],plate)
 stone(0,.666,.214,.016,.033,.009,ember,1.7,7)
 stone(0,.666,.223,.005,.021,.004,pale,2,6)
}

function chest(g,lite){
 const {shell,stone,cord}=g
 for(const s of [-1,1]){
   // Nested shoulder lames flow up into the pointed mantle.
   for(let i=0;i<(lite?2:3);i++){
     const y=.265+.046*i,z=.166-.006*i
     shell([[s*.125,y+.032,z+.027,.018,.008],[s*.208,y+.026,z+.025,.05,.015],
       [s*.27,y,z+.007,.048,.013],[s*.34,y-.009,z-.017,.034,.009],
       [s*(.405+i*.017),y+.022+i*.025,z-.051,.002,.001]],i===2?trim:plate)
     for(let k=0;k<3;k++)stone(s*(.195+.056*k),y+.032-.015*k,z+.046-.019*k,.006,.006,.004,pale)
   }
   shell([[s*.138,.392,.189,.011,.01],[s*.196,.402,.188,.039,.022],
     [s*.28,.429,.164,.039,.017],[s*.37,.488,.114,.021,.012],
     [s*.424,.565,.041,.001,.001]],trim)
   // Collar crescents, breastplates and belt inlays.
   cord([[s*.014,.291,.225,.006],[s*.066,.327,.21,.012],[s*.119,.382,.199,.01],
         [s*.148,.447,.172,.007],[s*.144,.509,.075,.003]],gold,.09)
   shell([[s*.007,.216,.235,.014,.007],[s*.075,.242,.223,.032,.011],
      [s*.137,.297,.205,.037,.012],[s*.181,.339,.214,.013,.007],
      [s*.18,.395,.2,.001,.001]],trim)
   for(let i=0;i<3;i++){
     const h=.072+i*.046
     shell([[s*.008,h,.199,.006,.006],[s*.059,h+.013,.194,.021,.008],
       [s*.127,h+.046,.158,.025,.009],[s*.152,h+.066,.121,.003,.001]],i===2?plate:trim)
   }
   // Side tassets have finished fronts, backs and cut metal edging.
   for(let i=0;i<(lite?2:3);i++){
     const x=.099+.046*i,z=.19-.029*i
     shell([[s*x,.025,z,.018,.012],[s*(x+.017),-.053,z+.006,.036,.012],
       [s*(x+.049),-.196,z-.014,.044,.017],[s*(x+.056),-.26+i*.024,z-.016,.025,.01],
       [s*(x+.049),-.313+i*.024,z-.017,.001,.001]],plate)
   }
   cord([[0,.031,.219,.014],[s*.092,.029,.191,.016],[s*.17,.034,.15,.015],
       [s*.192,.034,.052,.016],[s*.169,.036,-.1,.014],[0,.046,-.148,.01]],gold,.02,8)
   for(let i=0;i<4;i++){
     const y=.02-i*.034,x=s*(.043+i*.002)
     stone(x,y,.214-i*.001,.012,.012,.009,i%2?gold:enamel,.04)
   }
   // A pair of cast wing sockets reaches back from the scapulae to the
   // hinges. Faceted guards below the knees balance the silhouette.
   stone(s*.228,.26,-.246,.132,.158,.128,ink,0,10)
   stone(s*.225,.259,-.326,.095,.118,.061,brass,.03,10)
   stone(s*.22,.259,-.372,.056,.076,.027,enamel,.07,9)
   cord([[0,.349,-.146,.015],[s*.109,.321,-.19,.024],
      [s*.2,.285,-.334,.022],[s*.23,.256,-.384,.008]],gold,.045,8)
   shell([[s*.199,-.81,.145,.012,.009],[s*.187,-.714,.144,.052,.017],
      [s*.169,-.543,.169,.063,.017],[s*.152,-.465,.19,.069,.023],
      [s*.161,-.386,.188,.004,.003]],plate)
   stone(s*.16,-.49,.209,.019,.031,.009,brass)
 }
 // Reverse of the breastplate, visible when the player flies past.
 for(let k=0;k<3;k++){
   const y=.31-.087*k
   for(const s of [-1,1]){
      shell([[0,y,-.206,.013,.01],[s*.079,y+.033,-.208,.046,.019],
             [s*.159,y+.094,-.244,.022,.013],[s*.19,y+.126,-.308,.002,.001]],trim,0,0,[0,0,-1])
   }
 }
 stone(0,.26,-.218,.056,.119,.026,bronze,.025,7)
 stone(0,.264,-.246,.029,.084,.015,ember,.67,6)
 // Gold bezel around an actual convex molten eye, visible even unlit.
 stone(0,.3,.222,.056,.074,.023,brass,.04,10)
 stone(0,.3,.238,.041,.056,.019,ink,.04,10)
 stone(0,.3,.251,.027,.042,.01,ember,1.32,10)
 stone(0,.3,.261,.008,.035,.005,coal,.02)
 stone(0,.036,.218,.054,.038,.023,bronze)
 stone(0,.036,.234,.039,.027,.017,gem,.22)
 shell([[0,.021,.22,.043,.006],[0,-.05,.211,.047,.009],[0,-.249,.208,.067,.011],
    [0,-.358,.211,.072,.007],[0,-.422,.209,.001,.001]],band,0,0,[0,0,1],1)
 for(let k=0;k<3;k++)stone(0,-.104-.055*k,.224,.012,.022,.004,gold,.025,5)
}

function glaive(g,lite){
 const {shell,stone,cord}=g
 // Shaft at the grip. The crescent cutting edge and the reverse hook are
 // solid and have a deliberately different profile from a sword trail.
 cord([[0,-.878,0,.012],[0,-.83,0,.029],[0,-.77,0,.018],[0,.02,0,.017],
       [0,.69,0,.021],[0,.749,0,.037],[0,.86,0,.03]],ink,0,10)
 shell([[0,-1.109,0,.001,.001],[0,-.908,0,.049,.019],[0,-.844,0,.032,.017]],trim)
 for(const h of [-.871,-.821,-.475,-.452,-.197,.211,.245,.46,.699,.734,.771,.825]){
   const w=h>=.69?.041:.025
   cord([[0,h-.009,0,w*.8],[0,h,0,w],[0,h+.009,0,w*.84]],gold,.07,lite?6:10)
 }
 shell([[0,.784,0,.036,.023],[-.019,.924,0,.114,.042],[-.053,1.047,0,.147,.039],
     [-.064,1.22,0,.166,.034],[-.046,1.328,0,.142,.027],[.005,1.463,0,.105,.018],
     [.093,1.571,0,.049,.011],[.217,1.659,0,.0003,.0003]],
     [pale,coral,brass,ink,iron,edge,ink,iron,iron,brass,gold,bronze,ink,iron,ink,brass],hotEdge)
 shell([[.017,.833,0,.038,.024],[.094,.934,0,.042,.023],[.119,1.004,0,.024,.013],[.184,.978,0,.001,.001]],plate)
 shell([[-.017,.797,0,.029,.022],[-.099,.876,0,.033,.014],[-.167,.881,0,.022,.01],[-.227,.829,0,.001,.001]],trim)
 stone(0,.805,0,.079,.074,.052,brass)
 for(const s of [-1,1]){
   stone(0,.805,.054*s,.041,.043,.015,gem,.26)
   cord([[-.064,.881,.035*s,.004],[.007,.978,.041*s,.009],[-.023,1.045,.045*s,.012],
         [-.087,1.145,.038*s,.01],[-.089,1.274,.032*s,.008],[.057,1.536,.013*s,.002]],gold,.12)
   if(!lite)cord([[-.013,1.045,.047*s,.003],[-.059,1.126,.044*s,.005],
         [-.03,1.204,.04*s,.004],[.006,1.234,.034*s,.002]],pale,.09)
 }
 for(let j=0;j<3;j++){
   const x=.032*j-.016
   shell([[x,.749,.008,.009,.007],[x-.023,.697,.016,.015,.007],
        [x-.082-j*.033,.569,.035,.018,.004],[x-.107-j*.038,.428-.053*j,.048,.001,.001]],
        band,0,0,[0,0,1],1)
 }
}

function pinion(g,lite){
 const {shell,cord,stone}=g
 shell([[0,0,0,.02,.018],[.002,.185,.027,.078,.036],[.019,.377,.055,.119,.039],
       [.037,.572,.073,.122,.03],[.039,.715,.089,.101,.022],
       [-.001,.876,.122,.06,.013],[-.119,1.067,.15,.0003,.0003]],
       [pale,brass,oxblood,ink,iron,gold,iron,ink,ink,brass,pale,brass,iron,gold,iron,brass],
       [.35,.06,0,0,0,.14,0,0,0,.05,.34,0,0,.04])
 // The second vane peels off the outer edge like a hooked bird feather.
 shell([[.038,.265,.044,.022,.011],[.102,.469,.064,.041,.023],[.171,.59,.074,.027,.013],
        [.177,.699,.064,.001,.001]],fire,hotEdge)
 cord([[.021,.248,.077,.004],[.043,.365,.097,.009],[.077,.499,.107,.005],
       [.071,.634,.103,.003],[.027,.789,.114,.0008]],ember,.58)
 if(!lite){
   stone(.023,.319,.092,.019,.049,.007,brass)
   stone(.027,.318,.102,.008,.028,.004,coral,.87,6)
   cord([[.026,.381,.095,.007],[-.034,.513,.092,.004],[-.034,.57,.098,.002]],gold,.15)
 }
}

function arm(g,s){
 const {shell,cord,stone}=g
 const x=s*.35
 for(let k=0;k<3;k++){
   const y=.031-.05*k
   shell([[x-s*.075,y,.094,.009,.01],[x-s*.026,y-.032,.14,.025,.011],
     [x+s*.028,y-.037,.137,.03,.016],[x+s*.076,y,.095,.023,.007],
     [x+s*(.135+.019*k),y+.099,.021,.001,.001]],trim)
 }
 cord([[x,-.171,.088,.059],[x,-.155,.085,.077],[x,-.147,.085,.064]],gold,0,10)
 stone(x,-.121,.158,.022,.023,.009,ember,.49)
 if(s<0){
   stone(x,-.222,.107,.061,.064,.048,ink)
   for(let i=0;i<4;i++){
     const y=-.187-i*.018
     cord([[x-.033,y,.124,.011],[x-.019,y,.16,.012],[x+.007,y,.172,.011],[x+.02,y-.007,.156,.008]],i===1?gold:iron)
   }
 }
}

// These are moving 3D cloth surfaces. Every vertex lives in local space;
// anchors, cross-folds, gold borders, and the painted back follow one wind.
function pennants(mat,lite){
 const n=lite?14:22,rows=n+1,cols=lite?5:7,ncloth=lite?4:6
 const p=new Float32Array(ncloth*rows*cols*3),uv=[],idx=[],color=[],inlay=[]
 const g=new T.BufferGeometry(),attr=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage),c=new T.Color()
 for(let k=0;k<ncloth;k++)for(let j=0;j<=n;j++)for(let i=0;i<cols;i++){
   const u=i/(cols-1),v=j/n,side=min(i,cols-i-1)
   const col=side===0?gold:side===1?oxblood:j===n-2?gold:k<2?red:0x96222b
   c.setHex(col);color.push(c.r,c.g,c.b)
   inlay.push(side===0?.065:0,1)
   uv.push(u,v*2.4)
   if(i&&j){
     const d=(k*rows+j)*cols+i
     idx.push(d-cols-1,d-cols,d-1,d-1,d-cols,d)
   }
 }
 g.setIndex(idx)
 g.setAttribute('position',attr)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setAttribute('inlay',new T.Float32BufferAttribute(inlay,2))
 const cloth=mat.clone()
 cloth.side=T.DoubleSide
 const mesh=new T.Mesh(g,cloth)
 mesh.name='蚀曜 · 绛纱披帛';mesh.frustumCulled=false
 function pose(t,rage,cast){
   for(let k=0;k<ncloth;k++){
     const s=k%2?1:-1,upper=k<2,train=k>=4
     const a=t*(upper?2.11:2.8)+k*.73
     for(let j=0;j<=n;j++){
       const r=j/n,p=a-r*8.2
       const theta=(upper?.48:-.2)+sin(p)*.91+cos(p*1.7)*.12
       const w=(upper?.041:train?.112:.058)*(1-.21*r)
       const curl=(.045+.072*r)*sin(p)
       const x=s*((upper?.211:.137)+r*(upper?.883:train?.13:.35)+curl*r+rage*r*.14)
       const y=(upper?.421:.02)-r*(upper?.82:train?1.05:.85)+r*(.103*cos(p*.87)+cast*.17)+.074*sin(r*5.2)
       const z=(upper?.055:train?-.145:.105)-r*(upper?.481:train?.43:.226)+.13*sin(p+2.1)*r-cast*r*.42
       for(let i=0;i<cols;i++){
         const u=2*i/(cols-1)-1,offset=u*w
         attr.setXYZ((k*rows+j)*cols+i,x+offset*cos(theta),y+offset*.31*sin(p)+max(0,r-.9)*.43*(1-abs(u)),
            z+offset*sin(theta)+w*(.23*cos(u*5.+p)+.31*u*u))
       }
     }
   }
   attr.needsUpdate=true;g.computeVertexNormals()
 }
 return {mesh,pose}
}

export function archonRig({mobile=false}={}){
 const root=new T.Group(),joints={}
 root.name='蚀曜魔君 · 玄冥天王甲'
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.58,roughness:.415})
 mat.name='蚀曜 · 鎏金错银'
 const group=(name,owner)=>{
   const o=new T.Group();o.name=name;owner.add(o);return o
 }
 function mesh(name,owner,build,count=0){
   const geom=forge(mobile)
   build(geom,mobile)
   const geo=geom.toMesh()
   const obj=count?new T.InstancedMesh(geo,mat,count):new T.Mesh(geo,mat)
   obj.name=name
   obj.frustumCulled=false
   if(count)obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
   owner.add(obj)
   return obj
 }
 function pivot(name,key,x,y,z){
   const joint=group(name,root)
   joint.userData.hinge=new V(x,y,z)
   joint.matrixAutoUpdate=false
   joints[key]=joint
   return joint
 }
 // Matrices are evaluated once for both the real weapon geometry and GLB
 // vertex skinning. The held blade never uses a camera-facing anchor.
 const v=new V(),unit=new V(1,1,1)
 function hinge(node,pitch,yaw,roll){
   const h=node.userData.hinge
   node.rotation.set(pitch,yaw,roll,'YXZ')
   v.copy(h).applyQuaternion(node.quaternion).negate().add(h)
   node.position.copy(v)
   node.matrix.compose(v,node.quaternion,unit)
   node.matrixWorldNeedsUpdate=true
 }
 const head=pivot('冠骨','head',0,.453,.066)
 const sword=pivot('执刃','sword',-.239,.321,.065)
 const palm=pivot('捏诀','palm',.239,.321,.065)
 mesh('日曜 · 吞焰面冠',head,mask)
 mesh('明光甲 · 护心吞口',root,chest)
 mesh('右臂 · 吞金',sword,g=>arm(g,-1))
 mesh('左臂 · 摄魂',palm,g=>arm(g,1))
 const blade=mesh('断岳 · 偃月长钺',root,glaive)
 const primary=mobile?6:8,secondary=mobile?3:5,fan=primary+secondary
 // Flip geometry once (with corrected winding) rather than using a negative
 // instance scale. Both wings keep the engraved face to the front.
 const right=mesh('金乌 · 刃翎右',root,pinion,fan)
 const reflected=right.geometry.clone()
 reflected.scale(-1,1,1)
 const index=reflected.index.array
 for(let i=0;i<index.length;i+=3){
   const n=index[i];index[i]=index[i+1];index[i+1]=n
 }
 const left=new T.InstancedMesh(reflected,mat,fan)
 left.name='金乌 · 刃翎左';left.frustumCulled=false
 left.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(left)
 const plume=new T.Object3D()
 const cloth=pennants(mat,mobile)
 root.add(cloth.mesh)
 const grip=new V(-.349,-.222,.154)
 const pose=(time=0,rage=0,kind='rest',wind=0,recover=0,hurt=0)=>{
   const still=kind==='rest',k=still?0:1
   const cleave=kind==='cleave',spears=kind==='spears',solar=kind==='eclipse'
   const raise=ease(.02,.59,wind),thrust=ease(.84,1,wind),swing=ease(.89,.992,wind)
   const after=1-ease(.06,1,recover)
   const strike=max(swing,recover>0?after:0)
   const stop=1-strike,cast=raise*stop
   const t=time,breath=sin(t*2.4)
   const motion=k*(.83+.17*sin(t*2.5))
   hinge(head,k*(.23+.07*sin(t*1.81)-.31*cast+.16*strike-.12*hurt),.13*sin(t*.81)*k,-.07*cast)
   hinge(sword,k*(-.368-.06*breath)-(cleave?.996:spears?.53:.39)*cast-(cleave?.31:.49)*strike,.09*cast,
      -.15*k-.29*cast+strike*(cleave?.27:.04))
   hinge(palm,-.27*k+.073*breath*k-(solar?1.27:.57)*cast-.77*strike,.156*cast,
         .15*k+.45*cast+.08*motion)
   blade.position.copy(grip).applyMatrix4(sword.matrix)
   blade.rotation.set((still?-.185:.095)+.072*breath*k-(cleave?.895:.256)*cast+(cleave?2.046:.843)*strike,
      -.21*k+(cleave?.21:.08)*cast+.31*strike,
      .664+.042*sin(t*1.56)*k+.13*cast-(cleave?1.037:.353)*strike,'YXZ')
   for(let i=0;i<fan;i++){
     const outer=i<primary,index=outer?i:i-primary
     const p=index/(outer?primary-1:secondary-1)
     const pulse=sin(t*2.71-p*2.61)*motion
     const length=outer?(.973-.377*p+.13*sin(p*PI)):(.687-.265*p)
     const span=(outer?1:.81)+rage*.353+.094*pulse+.205*cast-.09*strike
     const len=length*span
     for(let j=0;j<2;j++){
       const s=j===0?-1:1
       const spread=(outer?.49:.667)+p*(outer?1.98:1.69)+.092*pulse-(.139+.107*p)*cast+.11*strike
       plume.position.set(s*(.2+.013*index),.305-.117*p,(outer?-.302:-.218)-.087*p)
       plume.rotation.set(-.317-.094*p+.144*pulse-.145*cast+.18*thrust,0,-s*spread,'ZXY')
       plume.scale.set(len*(outer?1.07:1.41),len,len)
       plume.updateMatrix()
       const wing=s<0?left:right
       wing.setMatrixAt(i,plume.matrix)
     }
   }
   left.instanceMatrix.needsUpdate=right.instanceMatrix.needsUpdate=true
   cloth.pose(time,rage,cast+strike*.53)
 }
 pose()
 return {root,joints,pose,blade,metal:mat,silk:cloth.mesh.material}
}
