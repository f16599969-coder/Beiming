import * as T from 'three'

// Modular timber assemblies in metres. The individual members are merged
// once, then reused as a single instance per bay. There are no camera planes.
export function timberKit(mobile) {
  const frame=new T.Object3D(),norm=new T.Matrix3(),p=new T.Vector3(),c=new T.Color()
  const block=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,mobile?5:7)
  const red=0xdf603a,turquoise=0x6dd1be,gold=0xffd182,black=0x694742,teal=0x408076
  const H=Math.PI/2
  function build(name,make) {
    const P=[],N=[],I=[],C=[],UV=[]
    function put(g,tint,x,y,z,w,h,d,yaw=0,rx=0,roll=0) {
      frame.position.set(x,y,z)
      frame.rotation.set(rx,yaw,roll,'YXZ')
      frame.scale.set(w,h,d);frame.updateMatrix()
      norm.getNormalMatrix(frame.matrix)
      const {position,normal,uv}=g.attributes,start=P.length/3
      c.setHex(tint)
      for(let i=0;i<position.count;i++){
        p.fromBufferAttribute(position,i).applyMatrix4(frame.matrix)
        P.push(p.x,p.y,p.z)
        p.fromBufferAttribute(normal,i).applyMatrix3(norm).normalize()
        N.push(p.x,p.y,p.z)
        // Contact stain on the undersides, including low-shadow modes.
        const shade=.83+.17*p.y
        C.push(c.r*shade,c.g*shade,c.b*shade)
        UV.push(uv.getX(i),uv.getY(i))
      }
      const ix=g.index
      const n=ix?ix.count:position.count
      for(let i=0;i<n;i++)I.push(start+(ix?ix.getX(i):i))
    }
    const cube=(...args)=>put(block,...args)
    make(cube,(...args)=>put(rod,...args),put)
    const g=new T.BufferGeometry()
    for(const [key,a,width] of [['position',P,3],['normal',N,3],['uv',UV,2],['color',C,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(a,width))
    g.setIndex(I)
    g.name=name
    return g
  }

  // The seat transfers the load to the red column. The angled tail
  // passes under the paired lateral arms and projects beyond the purlin.
  const bracket=build('斗栱 · 坐斗与斜昂',b=>{
    b(black,0,-1.03,0,.52,.23,.53)
    b(red,0,-.89,.03,.74,.14,.31)
    b(teal,0,-.756,.37,.27,.19,1.32)
    b(gold,0,-.805,1.04,.22,.126,.365,0,.32)
    b(turquoise,0,-.602,.47,1.09,.17,.28)
    b(red,0,-.49,.71,.24,.164,1.67,0,.175)
    for(const j of [-1,1]){
      b(gold,j*.466,-.488,.47,.223,.146,.32)
      b(red,j*.533,-.363,.68,.206,.148,.89)
      b(teal,j*.55,-.281,1.07,.37,.179,.257)
      if(!mobile)b(gold,j*.604,-.172,1.12,.228,.067,.31)
    }
    b(turquoise,0,-.15,1.07,1.926,.177,.267)
    if(!mobile){
      b(black,0,-.43,1.13,.21,.13,.92,0,.26)
      b(gold,0,-.558,1.6,.195,.136,.2,0,.26)
      b(gold,0,-.14,1.24,.345,.19,.094,0,0,.34)
    }
  })
  // Each bay is an open, two-sided balcony with individual balusters.
  const rail=build('廊栏 · 望柱与寻杖',b=>{
    b(red,0,.92,0,2.5,.13,.13)
    b(gold,0,1.003,0,2.52,.053,.116)
    b(black,0,.188,0,2.5,.143,.162)
    b(red,0,.648,0,2.5,.086,.093)
    b(gold,-1.248,.593,0,.142,1.196,.142)
    for(const k of [-.82,-.41,0,.41,.82])b(teal,k,.442,0,.074,.41,.078)
    if(!mobile)for(const k of [-.82,0,.82])b(gold,k,.79,0,.18,.18,.079,0,0,.7854)
  })
  const shutter=build('棂窗 · 步步锦',b=>{
    for(const side of [-1,1]) {
      b(black,side*1.29,0,0,.127,3.66,.168)
      b(gold,side*1.21,0,.021,.028,3.62,.096)
      b(teal,0,side*1.77,0,2.61,.11,.14)
      b(red,0,side*1.41,0,2.61,.08,.1)
      for(let j=-1;j<=1;j++){
        b(black,side*(.596+j*.395),0,0,.062,2.86,.092)
        b(red,j*.78,side*1.13,.062,.822,.073,.11)
      }
      if(!mobile)for(let i=-1;i<=1;i++){
        b(gold,side*.212+i*.783,.21,.073,.053,.615,.043,0,0,side*.78)
        b(gold,side*.212+i*.783,-.21,.073,.053,.615,.043,0,0,-side*.78)
      }
    }
    b(red,0,-.91,0,2.63,.15,.173)
  })
  // A row of eave-end tiles and projecting rafter tails under a swept
  // fascia. Unit span: 10 m. Rise follows roofMesh's fourth-order curve.
  function hem(name,rise,depth) {
    // The channel is open where it beds into the roof. The end plate
    // closes the front only, so there are no hidden internal caps.
    const tile=new T.CylinderGeometry(.5,.5,1,4,1,true,H,Math.PI)
    const band=new T.CylinderGeometry(.5,.5,1,6,1,true)
    const disc=new T.CircleGeometry(.5,6)
    return build(name,(b,d,put)=>{
      const n=mobile?14:24
      const y=x=>rise*(x/5)**4
      for(let i=0;i<n;i++){
        const l=10*(i/n-.5),r=l+10/n,x=(l+r)*.5
        const v=y(x),a=Math.atan2(y(r)-y(l),r-l)
        const h=Math.hypot(y(r)-y(l),r-l)
        b(0xd3af74,x,(y(l)+y(r))*.5-.045,.018,h+.013,.093,.086,0,0,a)
        if(i%2===1)b(0x96533b,x,v-.116,-.228,h*.31,.084,.51,0,-.053,a)
        if(!mobile){
          put(tile,0xa1a89c,x,v+.013,-.119,.122,depth,.132,0,H+.105)
          put(band,gold,x,v-.008,.086,.139,.052,.139,0,H)
          put(disc,gold,x,v-.008,.112,.139,.139,.139,0,0,H)
        }
      }
    })
  }
  const eave=hem('飞檐 · 筒瓦与椽尾',.47,.384)
  // Paired inward-facing fish tails, a shaped solid rather than flat decals.
  const fin=new T.Shape()
  fin.moveTo(-.48,0)
  fin.bezierCurveTo(-.66,.24,-.29,.34,-.369,.63)
  fin.lineTo(-.161,.5)
  fin.bezierCurveTo(.41,.53,-.22,.95,-.187,1.26)
  fin.bezierCurveTo(.037,1.03,.235,1.19,.39,1.35)
  fin.bezierCurveTo(.404,.868,.639,.693,.459,.331)
  fin.lineTo(.544,.215);fin.lineTo(.271,.188);fin.lineTo(.325,0);fin.closePath()
  const figure=new T.ExtrudeGeometry(fin,{depth:.21,bevelEnabled:true,bevelThickness:.027,bevelSize:.037,bevelSegments:1,curveSegments:mobile?2:4}).translate(0,0,-.105)
  const kiss=build('正脊 · 双尾鸱吻',(b,d,put)=>{
    put(figure,0xdbac65,0,0,0,1,1,1)
    d(0x8ad0bc,-.06,.36,0,.103,.33,.103,0,H)
    b(gold,-.05,.044,0,.984,.133,.417)
  })
  const fascia=build('宝殿 · 隆起正脊',(b,d)=>{
    b(teal,0,.104,0,1,.215,.493)
    b(gold,0,.248,0,1.005,.086,.46)
    b(red,0,.322,0,1,.107,.3)
    b(gold,0,.391,0,1,.036,.362)
  })
  return {bracket,rail,shutter,eave,kiss,fascia}
}
