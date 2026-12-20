import * as T from 'three'

const {PI,sin,cos,abs}=Math, H=PI*.5

// Two old waterways divide the city into the quay, the market and the outer
// wards. Lots are fitted between the temples instead of repeating a city tile.
export function buildQuarters(api,kit){
  const {box,solid,frame,item,beam,ao,shop,cover,plain,stone,plaster,shutter,screen,inlay,
    lamp,brass,timber,slate,flat,beads,farRoof,awning,fabric,signGeos,label}=kit
  let seed=644272
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=list=>list[Math.floor(rnd()*list.length)]
  const pale=0xa99982,red=0xa63720,dark=0x522916,coin=0xe7ac56
  const ruin=api.ruin
  const gates=[-86,-33,0,51,109,168]
  const paper=new T.SphereGeometry(.5,api.mobile?5:6,4)
  const lots=[]
  function reserve(x,z,rx,rz){lots.push({x,z,rx,rz})}
  const overlaps=(x,z,rx,rz)=>lots.some(b=>abs(b.x-x)<b.rx+rx&&abs(b.z-z)<b.rz+rz)
  reserve(0,0,47,25.5) // stairs, merchandisers, fountain and the open east-west walk
  reserve(0,-57,22,44)
  reserve(0,63,26,36)
  reserve(65,0,14,15)
  reserve(-65,0,10,14)
  for(let sx of [-1,1])for(let sz of [-1,1]){
    reserve(39*sx,41*sz,10.7,10.7)
    reserve(157*sx,156*sz,13.3,13.3)
  }
  for(let [x,z] of [[-112,-66],[113,71],[-121,87],[88,-123],[-36,-139],[35,140]])reserve(x,z,11,11)
  function lantern(x,y,z,k=1){
    item(paper,lamp,0xffe8c9,x,y,z,.62*k,.92*k,.62*k)
    box(timber,dark,x,y+.45*k,z,.27*k,.22*k,.27*k)
    box(brass,coin,x,y-.421*k,z,.26*k,.095*k,.26*k)
    box(plain,red,x,y-.665*k,z,.076*k,.41*k,.076*k)
  }
  function bridge(x,z){
    frame(x,z)
    const width=z===0?6.9:4.2
    ruin?.begin('飞虹木桥',x,z,12.52,width+.17,0,[2.55],94)
    for(let s of [-1,1]){
      let rail=width*.5*s
      for(let i=-6;i<=6;i++){
        const y=.29+1.26*(1-(i/6)**2)
        const prev=.29+1.26*(1-((i-1)/6)**2)
        if(i> -6){
          solid(i-.5,rail,1,.148,Math.min(y,prev),.5*(y+prev)+1.118)
          for(let k of [.27,1.05])beam(timber,red,i-1,prev+k,rail,i,y+k,rail,.122)
          beam(plain,coin,i-1,prev+1.109,rail,i,y+1.109,rail,.05)
          beam(stone,pale,i-1,prev-.14,rail,i,y-.14,rail,.324)
        }
        if(i%2===0){
          box(timber,dark,i,y+.507,rail,.21,1.34,.21)
          item(beads,brass,coin,i,y+1.235,rail,.303,.335,.303)
          solid(i,rail,.215,.215,y,y+1.17)
          if(abs(i)===6){
            box(timber,red,i,2.11,rail,.172,3.69,.172)
            box(plain,dark,i,3.87,rail,1.756,.107,.111)
            lantern(i-Math.sign(i)*.69,3.29,rail,1.15)
          }
        }
      }
    }
    for(let i=-12;i<=12;i++){
      const y=.29+1.26*(1-(i/12)**2)
      box(timber,i%2?0x995535:0x805130,i*.5,y-.157,0,.498,.314,width+.11)
      solid(i*.5,0,.5,width,y-.315,y)
    }
    ruin?.end()
  }
  // Shallow rain basins above the former riverbed. Keep the bed walkable.
  const water=new T.MeshPhongMaterial({color:0x15484d,shininess:91,specular:0x397378})
  water.customProgramCacheKey=()=>'quay-water-1'
  water.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 flow=pointW.xz*vec2(.31,.22);
      vec4 eddy=texture2D(foam,flow*.16+vec2(0.,clockSea*.014));
      vec4 ripple=texture2D(foam,flow.yx+eddy.ag*.28-clockSea*.035);
      float ridge=pow(max(0.,1.-abs(.54-ripple.g)*4.),6.);
      float bank=smoothstep(2.71,4.1,abs(abs(pointW.x)-92.));
      vec3 eye=normalize(cameraPosition-pointW);
      vec3 reflected=reflect(-eye,normalize(vec3((eddy.g-.5)*.28,1.,(ripple.g-.5)*.42)));
      outgoingLight*=vec3(.23,.63,.7)*(.34+.77*eddy.b);
      outgoingLight+=mix(vec3(.003,.046,.051),vec3(.066,.218,.27),pow(1.-abs(eye.y),2.));
      outgoingLight+=vec3(.38,.72,.68)*ridge*(bank*.38+.13)*ripple.a;
      outgoingLight+=vec3(.91,.66,.34)*pow(max(0.,dot(sunDir,reflected)),114.)*(1.-.925*eclipse);
      outgoingLight*=(1.-.48*bank)*(1.-.47*eclipse);
      outgoingLight+=vec3(.025,.049,.069)*ridge*eclipse;
      #include <opaque_fragment>
    `)
  }
  for(let side of [-1,1]){
    const x=92*side,a=side===1?-102:-194,b=194,depth=b-a
    reserve(x,(b+a)*.5,8.3,depth*.5+1.5)
    frame(x,0)
    item(flat,water,0xffffff,0,.085,(b+a)*.5,8.18,depth,1,0,-H)
    for(let s of [-1,1]){
      for(let z=a;z<b;z+=4){
        box(stone,pale,4.42*s,.155,z+2,.74,.31,3.988)
        box(plain,0xc4b399,4.09*s,.334,z+2,.128,.055,3.996)
        if((z-a)%16===0&&gates.every(k=>abs(k-z)>4)){
          box(stone,pale,4.4*s,.55,z,.49,.948,.46)
          box(plain,0xddc79d,4.4*s,1.05,z,.67,.139,.65)
          solid(4.4*s,z,.49,.46,.33,1.12)
        }
      }
      solid(4.42*s,(a+b)*.5,.74,depth,0,.318)
      box(stone,pale,0,.16,s<0?a:b,8.23,.32,.62)
    }
    for(const z of gates)bridge(x,z)
    if(side<0)bridge(x,-147)
  }
  // Double-eaved tea houses and small gable-front warehouses share the same
  // timber, screens, roof tile and ornament instance buffers as the main street.
  function house(x,z,w,d,a,floors,style){
    frame(x,z,a)
    api.imprint(x,z,a,w,d,floors*3.63)
    const h=3.12+rnd()*.88,base=.32,dz=d*.5,coat=pick([0x9b3927,0x74402d,0x803520,0x553229])
    const rich=style>.68,brick=style<.38
    ruin?.begin(rich?'临风茶楼':brick?'白墙别院':'坊巷民居',x,z,w+.27,d+.27,a,Array.from({length:floors},(_,i)=>base+h*(i+1)),rich?119:101)
    ao(0,0,w*2.25,d*2.3,.022)
    box(stone,pale,0,.16,0,w+.76,.32,d+.78)
    solid(0,0,w+.76,d+.78,0,base)
    solid(0,0,w,d,0,h*floors+base)
    for(let i=0;i<floors;i++){
      ruin?.level(i)
      const y=base+h*i
      const panel=brick&&(i>0||floors===1)
      box(panel?plaster:rnd()>.51?screen:shutter,panel?0xe6d4b5:0xd7b189,0,y+h/2,0,w,h,d)
      box(timber,coat,0,y+h-.286,0,w+.58,.435,d+.6)
      if(panel)for(let s of [-1,1]){
        box(shutter,0xe2ac7b,0,y+h*.53,s*dz,w*.739,h*.592,.14)
        box(timber,dark,0,y+h*.24,s*dz,w*.81,.118,.337)
      }
      if(i===0||rich){
        for(let s of [-1,1])box(timber,coat,w*.475*s,y+h/2,dz+.16,.26,h,.29)
      }
      if(x*x+z*z<8400){
        // Project the sill and door casings beyond the plaster. Their angled
        // brackets cast broken shadows on the otherwise flush street wall.
        const e=y+h-.51
        box(timber,dark,0,e,dz+.21,w+.17,.134,.55)
        for(const s of [-1,1]){
          const u=s*(w*.5-.38)
          box(timber,coat,u,e-.21,dz+.312,.21,.41,.31)
          box(brass,coin,u,e-.084,dz+.36,.26,.068,.39)
          beam(timber,dark,u,e-.63,dz+.02,u,e-.18,dz+.5,.152)
        }
        if(!i&&!brick){
          const side=style<.55?-1:1,door=side*w*.166
          box(timber,dark,door,1.685,dz+.076,2.14,2.72,.22)
          for(const s of [-1,1]){
            box(timber,coat,door+.491*s,1.65,dz+.193,.933,2.52,.091)
            box(brass,coin,door+.143*s,1.51,dz+.274,.075,.164,.102)
          }
        }
      }
      if(rich&&i>0){
        box(inlay,0xe1c685,0,y-.37,0,w+.642,.247,d+.632)
        box(timber,red,0,y+.71,dz+.659,w+.61,.135,.166)
        for(let j=-2;j<=2;j++)box(timber,coat,j*w*.24,y+.361,dz+.659,.12,.78,.135)
      }
      if(i<floors-1){
        if(rich||i===0&&style>.29){
          item(farRoof,slate,0xb8c6b2,0,y+h-.153,0,w+2.09,1.46,d+2.52)
          solid(0,0,w+2.09,d+2.52,y+h-.23,y+h+.028)
        }
      }
    }
    ruin?.level(0)
    const top=h*floors+base
    if(rich||rnd()<.35){
      for(let s of [-1,1])lantern((w*.5-.68)*s,base+h-.995,dz+.769,.78+rnd()*.43)
      box(timber,dark,0,h-.33,dz+.43,w+.36,.186,.948)
      item(signGeos[Math.floor(rnd()*8)],label,0xffe4aa,0,h-.54,dz+.914,Math.min(3.415,w*.53),.702,1)
    }
    if(brick&&rnd()>.4){
      box(timber,coat,0,1.48,dz+.073,2.16,2.87,.217)
      item(awning,fabric,pick([0xbd4434,0xc8823e,0x2a6561]),0,h-.287,dz+.06,3.31,.81,1.52)
    }
    ruin?.level(floors-1)
    cover(top,w+2.34,d+2.57,1.21+Math.min(w,d)*.095+rnd()*.71,false)
    ruin?.end()
  }
  // Low restaurants and trees follow the plaza arc, leaving the promenades
  // unobstructed all the way to the ferry and the spiral stairs.
  for(let sx of [-1,1]){
    for(let sz of [-1,1]){
      house(39*sx,13.5*sz,15.24,7.9,sz<0?0:PI,2+(sx===sz?0:1),.877)
      house(20*sx,16*sz,9.61,7.44,Math.atan2(-sx,-sz),sx*sz===1?1:2,.879)
    }
    house(11*sx,-36,11.76,6.87,-sx*H,2,.72)
    house(13*sx,-54,13.19,7.52,-sx*H,1,.267)
  }
  // Seed irregular rows along each quay and along four branching avenues.
  // Offset the row heads and rotate whole groups together so the eaves run
  // parallel locally without repeating the same grid across the entire island.
  let n=0
  function lot(x,z,w,d,a,levels,style){
    const rx=(w*abs(cos(a))+d*abs(sin(a)))*.5+1.477
    const rz=(w*abs(sin(a))+d*abs(cos(a)))*.5+1.489
    if(abs(x)-rx<5.2||abs(z)-rz<5.16||abs(x)+rx>201||abs(z)+rz>201||overlaps(x,z,rx,rz))return false
    reserve(x,z,rx,rz)
    if(n%8===0&&w>10.84&&d>7.52){
      frame(x,z,a);shop(w,d,levels,n%6,false,true)
    }else house(x,z,w,d,a,levels,style)
    n++;return true
  }
  for(let side of [-1,1]){
    for(let offset of [-1,1]){
      const x=side*(92+offset*14.4),yaw=-side*offset*H
      let z=side<0?-190:-98
      while(z<188){
        const w=9.8+rnd()*6.94,d=7.6+rnd()*1.4
        lot(x,z+w*.5,w,d,yaw,1+Math.floor(rnd()*2.94),.38+rnd()*.62)
        z+=w+3.6+rnd()*2
      }
    }
  }
  for(let sx of [-1,1])for(let sz of [-1,1]){
    for(let k=0;k<11;k++){
      const direction=sz===1?PI:0
      for(let u=8+rnd()*5;u<197;){
        const w=9+rnd()*7.84,d=7.78+rnd()*4.74
        const x=sx*(u+w*.5),z=sz*(14.18+k*17.16)+3.9*sin(x*.042+sz*1.19)+.73*rnd()
        const a=direction-.156*cos(x*.042+sz*1.19)+(rnd()-.5)*.06
        lot(x,z,w,d,a,1+Math.floor(rnd()**1.37*3.72),rnd())
        u+=w+4.93+rnd()*1.87
      }
    }
  }
  // Smaller service buildings occupy the gaps left by the larger compounds.
  for(let i=0;i<4100;i++){
    const x=(rnd()-.5)*390,z=(rnd()-.5)*390
    const a=(abs(x)>abs(z)?(x<0?H:-H):(z>0?PI:0))+.147*sin(x*.032+z*.025)
    lot(x,z,6.65+rnd()*5.68,5.21+rnd()*3.48,a,1+Math.floor(rnd()**1.97*2.75),rnd())
  }
  gardens(api,kit,lots,rnd)
}

function gardens(api,kit,lots,rnd){
  const {frame,item,solid,beam,box,stone,ao,plain}=kit
  // The canopy is built from overlapping, tilted branch sprays. All crowns
  // share a cutout texture so that the skyline and their shadows stay porous.
  const leaves=document.createElement('canvas')
  leaves.width=leaves.height=512
  const ctx=leaves.getContext('2d')
  for(let i=0;i<105;i++){
    const angle=i*2.4,r=175*Math.sqrt(i/105)
    const x=256+r*cos(angle),y=253+r*sin(angle)
    const tone=.75-.23*sin(angle)+rnd()*.26
    for(let j=0;j<82;j++){
      const a=rnd()*PI*2,b=rnd()**.71*(58+71*rnd()**3)
      const px=x+b*cos(a),py=y+b*sin(a)*.79
      const k=Math.floor((97+rnd()*108)*tone+.66*(y-py))
      ctx.fillStyle='rgb('+k+','+k+','+k+')'
      ctx.beginPath();ctx.ellipse(px,py,4+rnd()*7,2.8+rnd()*4,a*.71+angle,0,PI*2);ctx.fill()
    }
  }
  const texture=new T.CanvasTexture(leaves)
  texture.colorSpace=T.SRGBColorSpace
  const crown=new T.MeshLambertMaterial({map:texture,side:T.DoubleSide,alphaTest:.31})
  const spray=new T.PlaneGeometry(1,1,2,2)
  for(let i=0;i<spray.attributes.position.count;i++){
    const p=spray.attributes.position
    const x=p.getX(i),y=p.getY(i)
    p.setZ(i,(.31-x*x-y*y)*.42)
  }
  spray.computeVertexNormals()
  const branch=new T.CylinderGeometry(.34,.55,1,api.mobile?4:5,1,true)
  const litter=new T.BufferGeometry(),verts=[],colors=[]
  const c=new T.Color()
  for(let j=0;j<38;j++){
    const a=j*2.4,r=rnd()**.54*.55,x=r*cos(a),z=r*sin(a)
    const theta=rnd()*PI*2
    const tint=.18+.57*rnd(),u=(rnd()+.61)*.0076
    const points=[[-1,0],[.06,-.51],[.71,-.36],[1.32,0],[.71,.36],[.06,.51]]
    for(const i of [0,1,5,5,1,2,5,2,4,2,3,4]){
      const [a,b]=points[i]
      verts.push(x+u*(a*cos(theta)-b*sin(theta)),.002+abs(b)*.012,z+u*(a*sin(theta)+b*cos(theta)))
      const k=(b<0?.62:1)*tint
      colors.push(k*.96,k*.71,k*.46)
    }
  }
  litter.userData.closeDetail=true
  litter.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  litter.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const leafMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const treetops=[]
  function tree(x,z,h,color,court=false){
    frame(x,z,rnd()*PI*2)
    const trunk=.049*h,bark=0x473227
    if(court){
      box(stone,0x84775d,0,.16,0,2.9,.32,2.9)
      box(plain,0x605036,0,.337,0,2.77,.04,2.77)
      for(let j of [-1,1]){
        box(stone,0xc5b595,1.417*j,.361,0,.172,.166,2.98)
        box(stone,0xc5b595,0,.361,1.417*j,2.82,.166,.172)
      }
      solid(0,0,2.98,2.98,0,.39)
    }
    ao(0,0,1.3*h,h,.017)
    api.imprint(x,z,0,h*.43,h*.36,h*.61)
    beam(plain,bark,0,0,0,.046*h,.349*h,0,trunk,branch)
    beam(plain,bark,.046*h,.349*h,0,-.026*h,.736*h,.032*h,trunk*.77,branch)
    solid(0,0,trunk,trunk,0,h*.38)
    const count=api.mobile?8:11
    for(let i=0;i<count;i++){
      const a=i*2.4,r=(.23+.15*rnd())*(1-(i/count)**2)*h
      const u=r*cos(a),v=r*sin(a),y=h*(.514+.408*(i/count)+rnd()*.082)
      const f=.06*i/count
      if(i%2===0){
        beam(plain,bark,h*(.041-f),y-.203*h,0,u*.59,y-h*.106,v*.66,trunk*.47,branch)
        beam(plain,bark,u*.59,y-h*.106,v*.66,u,y,v,trunk*.22,branch)
      }
      const size=h*(.374+.187*rnd())
      c.set(color).multiplyScalar(.83+1.4*(i/count)+.33*rnd())
      const tint=c.getHex()
      item(spray,crown,tint,u,y,v,size*1.11,size*.76,size*.77,a,-1.01+(rnd()-.5)*.67,.19*rnd())
      item(spray,crown,tint,u,y,v,size*.97,size*.81,size*.61,a+.74,-.27-rnd()*.39,.31-rnd()*.64)
      if(!api.mobile&&i%2===0)item(spray,crown,tint,u,y,v,size*.88,size*.76,size*.53,a+H,-.77,.31*rnd())
    }
    item(litter,leafMaterial,color,0,.027,0,.93*h,1,h)
    treetops.push([x,z])
  }
  const amber=0xffb735,maple=0xf74820,pine=0x529566,olive=0xacb335
  for(let sx of [-1,1]){
    for(let sz of [-1,1]){
      tree(12.9*sx,19.12*sz,8.4+rnd()*2.27,sx*sz===1?maple:amber,true)
      tree(29.3*sx,11.63*sz,7.65+rnd()*2.76,sx*sz===1?pine:maple,true)
      tree(48.16*sx,22.11*sz,7.83+rnd()*3.4,sx*sz===1?amber:maple)
    }
    tree(11.6*sx,-25.73,7.84,sx===1?maple:amber,true)
    tree(11*sx,32.8,6.88,sx>0?pine:amber,true)
    for(let s of [-1,1])for(let z=sx<0?-177:-86;z<192;z+=12+rnd()*16){
      if([-147,-86,-33,0,51,109,168].every(k=>abs(z-k)>5)){
        const x=sx*92+s*6.26
        tree(x,z,5.63+3.76*rnd(),rnd()>.56?amber:rnd()>.3?pine:maple)
      }
    }
  }
  const limit=api.mobile?166:213
  for(let i=0; i<1800&&treetops.length<limit;i++){
    const x=(rnd()-.5)*392,z=(rnd()-.5)*392
    if(abs(x)<6||abs(z)<6||lots.some(b=>abs(b.x-x)<b.rx+.66&&abs(b.z-z)<b.rz+.66))continue
    if(treetops.some(([u,v])=>(x-u)**2+(z-v)**2<18))continue
    const side=sin(.031*x+.05*z)+rnd()*.71
    tree(x,z,4.74+rnd()*6.2,side>.88?maple:side>.17?pine:side>-.37?amber:olive)
  }
}
