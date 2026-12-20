import * as T from 'three'
import {roofMesh} from './city'

// 归墟 · beneath the city, a second city grows from the stone around a concentric astrolabe.
const PI=Math.PI,TAU=2*PI,H=PI/2
export function buildAbyss(scene,api){
  const surface=new T.Group(),well=new T.Group(),depth=new T.Group(),rings=new T.Group()
  surface.name='归墟 · 水关';well.name='沉城';depth.name='城阙倒影';rings.name='天仪'
  well.userData.primeLighting=true
  scene.add(surface,well);well.add(depth,rings);rings.position.set(0,-29,-82)
  let seed=991
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const canvas=(w,h,paint)=>{
    const cv=document.createElement('canvas');cv.width=w;cv.height=h
    paint(cv.getContext('2d'),w,h)
    const tx=new T.CanvasTexture(cv);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
    return tx
  }
  const rock=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#263439';c.fillRect(0,0,w,h)
    for(let y=0;y<7;y++)for(let x=-1;x<4;x++){
      const u=128*x+(y%2)*64,v=y*h/7,k=130+rand()*80
      c.fillStyle='rgb('+k+','+k+','+k+')';c.fillRect(u,v,126,71.2)
      c.fillStyle='#fff8';c.fillRect(u+2,v,122,2);c.fillStyle='#0007';c.fillRect(u,v+68.4,126,2)
    }
    for(let i=0;i<18040;i++){
      c.fillStyle=rand()<.5?'#24171235':'#d6c6a92f';c.fillRect(rand()*w,rand()*h,rand()*6,rand()*4)
    }
  })
  const archive=canvas(512,256,c=>{
    c.fillStyle='#0a1c24';c.fillRect(0,0,512,256)
    for(let i=0;i<12;i++){
      const x=i*42.66
      c.fillStyle=['#402e1f','#ed9f46','#ffdb74','#2b5d65','#0d5462','#ac6d3c'][Math.floor(rand()*6)]
      c.fillRect(x+7,56,31,129)
      c.fillStyle='#35211e';c.fillRect(x+20,54,5,135);c.fillRect(x+4,83,37,4);c.fillRect(x+4,149,37,5)
      c.fillStyle='#724731';c.fillRect(x,0,5,256)
    }
    for(let y of [11,18,217,226]){c.fillStyle='#dea862';c.fillRect(0,y,512,3)}
  })
  const nameboard=canvas(512,208,c=>{
    c.fillStyle='#142327';c.fillRect(0,0,512,208);c.strokeStyle='#e6b776';c.lineWidth=5
    c.strokeRect(5,5,502,198);c.lineWidth=2;c.strokeRect(17,17,478,174)
    c.font='bold 141px KaiTi,STKaiti,serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#ffdd98';c.fillText('归 墟',256,113)
  })
  const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.5,.5,1,9),plane=new T.PlaneGeometry(),orb=new T.OctahedronGeometry(.5),roof=roofMesh(10,4),vault=roofMesh(5,2,true)
  const dark=0x273943,black=0x141f28,gold=0xe3aa55,blue=0x408488,ivory=0xe9d190,red=0x862819
  const stone=new T.MeshStandardMaterial({map:rock,roughness:.84})
  const solid=new T.MeshStandardMaterial({roughness:.76}),metal=new T.MeshStandardMaterial({metalness:.31,roughness:.42})
  const ink=new T.MeshBasicMaterial({map:nameboard})
  const glow=new T.MeshBasicMaterial({fog:false,toneMapped:false})
  const hidden=new T.MeshBasicMaterial({map:archive,fog:false})
  const glass=new T.MeshBasicMaterial({transparent:true,opacity:.055,color:0x49c4e2,depthWrite:false,side:T.DoubleSide,fog:false})
  const jewel=new T.MeshBasicMaterial({color:0x6deeff,transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false,fog:false})
  const batches=new Map(),mx=new T.Matrix4(),p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),euler=new T.Euler()
  const ruin=api.ruin
  function solidBox(...args){
    const b=api.box(...args)
    if(b)ruin?.block(b)
  }
  let group=surface
  function put(g,m,c,x,y,z,w,h,d,ax=0,ay=0,az=0){
    const key=group.id+'_'+g.id+'_'+m.id
    let b=batches.get(key)
    if(!b){b={g,m,group,data:[]};batches.set(key,b)}
    p.set(x,y,z);scale.set(w,h,d);q.setFromEuler(euler.set(ax,ay,az,'YXZ'))
    if(group===surface)ruin?.track(b,b.data.length/2)
    b.data.push(mx.compose(p,q,scale).clone(),c)
  }
  const box=(m,c,x,y,z,w,h,d,ay=0)=>put(cube,m,c,x,y,z,w,h,d,0,ay)
  const col=(m,c,x,y,z,w,h)=>put(pole,m,c,x,y,z,w,h,w)
  const gem=(x,y,z,r)=>put(orb,glow,0x8efff8,x,y,z,r,r*1.82,r)
  // A brass compass around the mouth of the well reads from above the roofs.
  // Its centre stays open to both the submerged passage and the flight path.
  const rim=new T.RingGeometry(11.8,17.04,96,1)
  const edge=rim.attributes.position
  for(let i=97;i<edge.count;i++){
    const x=edge.getX(i),y=edge.getY(i),k=17.04/Math.max(Math.abs(x),Math.abs(y))
    edge.setXY(i,x*k,y*k)
    rim.attributes.uv.setXY(i,x*k*.097,y*k*.097)
  }
  for(let i=0;i<97;i++)rim.attributes.uv.setXY(i,edge.getX(i)*.097,edge.getY(i)*.097)
  const capMat=new T.MeshStandardMaterial({map:rock,color:0x38616b,side:T.DoubleSide})
  put(rim,capMat,0xffffff,0,-.061,-82,1,1,1,-H)
  for(let j=0;j<68;j++){
    const z=j*.5-16.75,x=Math.sqrt(Math.max(0,11.8**2-z*z))
    for(const side of [-1,1])api.box(side*(x+17)/2,z-82,17-x,.5,-.18,-.06)
  }
  for(let i=0;i<96;i++){
    let a=i*TAU/96,u=Math.sin(a),v=Math.cos(a)
    const mark=i%12===0,minor=i%3===0
    box(metal,gold,u*13,.08,v*13-82,mark?.24:.105,.09,mark?1.29:minor?.74:.38,a)
    if(mark)gem(u*14.1,.41,v*14.1-82,.68)
    if(i%24!==0)box(solid,dark,u*11.85,-.34,v*11.85-82,.818,.75,.46,a)
  }
  for(let r of [11.75,12.1,13.64,14.71,15.22]){
    put(new T.TorusGeometry(r,r===11.75?.19:.067,7,96),metal,gold,0,.065,-82,1,1,1,-H)
  }
  for(let sx of [-1,1])for(let sz of [-1,1]){
    const x=sx*13.33,z=-82+sz*13.33
    ruin?.begin('归墟角亭',x,z,3.63,3.63,0,[7.5],129)
    box(stone,ivory,x,.28,z,4.28,.61,4.28)
    box(solid,dark,x,1.02,z,3.42,1.01,3.42)
    for(let side of [-1,1])for(let j of [-1,1])col(solid,red,x+side*1.34,3.36,z+j*1.34,.34,4.22)
    put(vault,solid,dark,x,5.04,z,6.13,2.52,6.13)
    put(vault,metal,gold,x,4.9,z,6.2,2.54,6.2)
    gem(x,3.65,z,.88);gem(x,7.59,z,.31)
    ruin?.glow(x,3.66,z)
    api.glow(x,3.66,z,3.46,0x5cecff,.47)
    solidBox(x,z,3.33,3.33,-.1,5.64)
    ruin?.end()
  }
  function railing(x,z,n,axis=0) {
    const w=axis?.193:n,d=axis?n:.193
    ruin?.begin('归墟围栏',x,z,w+.16,d+.16,0,[1.31],66)
    for(let y of [.19,.75,1.04])box(solid,0x624739,x,y,z,w,.119,d)
    box(metal,gold,x,1.113,z,w+.018,.04,d+.018)
    const k=Math.ceil(n/2.75)
    for(let i=0;i<=k;i++){
      const l=n*(i/k-.5),xx=axis?x:x+l,zz=axis?z+l:z
      box(stone,0x8f9189,xx,.629,zz,.347,1.258,.347)
      box(metal,gold,xx,1.26,zz,.42,.111,.42)
      if(i%2===0)gem(xx,1.548,zz,.25)
    }
    solidBox(x,z,w,d,-.12,1.246)
    ruin?.end()
  }
  for(let a of [-1,1]){
    railing(a*17.112,-82,34,1)
    railing(a*10,-64.928,13.95)
    railing(a*3.11,-49.02,8.12,1)
    // Handrail continues along the sealed passage so the street above is walkable.
    railing(a*3.11,-58.97,11.91,1)
  }
  railing(0,-99.122,34)
  ruin?.begin('归墟牌楼',0,-44.61,10.2,1.78,0,[8.75],138,1,5.16)
  for(let a of [-1,1]){
    ruin?.part(a*3.655,-44.61,1.011,1.02,0,6.94)
    col(solid,red,a*3.655,3.469,-44.61,.697,6.938)
    for(let h of [.76,1.01,4.9,5.297,6.7])col(metal,gold,a*3.655,h,-44.61,.774,.146)
    box(stone,0x829498,a*3.655,.342,-44.61,1.176,.684,1.233)
    box(solid,black,a*3.655,6.321,-44.61,1.735,.368,2.014)
    box(metal,gold,a*3.655,6.14,-44.61,1.324,.127,1.388)
    solidBox(a*3.655,-44.61,1.011,1.02,0,6.938)
    const x=a*2.75
    col(metal,gold,x,4.785,-44.42,.05,.898)
    put(orb,glow,0xb3fcff,x,4.004,-44.42,.597,.881,.597)
    for(let h of [3.613,4.395])col(metal,gold,x,h,-44.42,.399,.127)
    ruin?.glow(x,4,-44.42)
    api.glow(x,4,-44.42,2.86,0x72fffe,.7)
  }
  box(solid,dark,0,5.862,-44.61,9.81,1.083,1.089)
  for(let y of [5.28,6.443])box(metal,gold,0,y,-44.61,9.99,.141,1.23)
  put(roof,solid,dark,0,6.78,-44.61,10.68,1.93,3.56)
  box(metal,gold,0,8.747,-44.61,6.8,.149,.19)
  put(plane,ink,0xffffff,0,5.857,-44.05,3.59,1.41,1)
  solidBox(0,-44.61,9.9,1.7,5.16,8.75)
  ruin?.end()
  // The tread centres, rather than their edges, sit exactly on the controller's ramp.
  for(let j=0;j<52;j++){
    const run=20/52,z=-45-(j+.5)*run,y=(z+45)*.55
    box(stone,0xa39985,0,y-.147,z,6,.294,run+.005)
    box(solid,0x4e5a58,0,y-.03,z+.163,6,.06,.062)
    for(let s of [-1,1])box(glow,0x64d6da,s*2.33,y+.002,z,.05,.014,run)
  }
  for(let s of [-1,1]) {
    for(let k=0;k<4;k++){
      box(stone,0x506679,3.201*s,-5.595,-47.5-k*5,.404,11.19,5)
    }
    for(let k=0;k<5;k++){
      const z=-47-k*4,low=(z+45)*.55,top=k<2?.095:low+4
      box(solid,dark,s*2.906,(top+low-.3)/2,z,.192,top-low+.3,.454)
      for(let h of [.13,.934]){
        box(metal,gold,s*2.85,low+h,z,.241,.076,.495)
      }
      col(metal,gold,s*2.718,low+1.043,z,.329,.223)
      gem(s*2.718,low+1.402,z,.33)
    }
  }
  box(stone,0x837762,0,-.169,-59,6,.338,12)
  api.box(0,-59,6,12,-.338,0)
  for(let k=0;k<4;k++){
    const z=-53.8-k*3.488,y=(z+45)*.55+3.986
    box(solid,dark,0,y,z,6,.376,.4)
    box(stone,0x394855,0,(y-.25)*.5,z,6,-y-.25,.232)
    box(metal,gold,0,y-.145,z,6,.066,.443)
    for(let a of [-1,1])box(solid,dark,2.913*a,y-2,z,.154,4,.4)
    api.box(0,z,6,.41,y-.19,y+.19)
  }
  group=well
  // Chamber retaining walls and the perimeter footpath. The south side has a six metre gate.
  for(let s of [-1,1]){
    box(stone,0x506a74,s*17.18,-5.63,-82,.43,11.26,34)
    box(stone,0x506a74,s*10,-5.63,-64.792,14,11.26,.418)
    box(stone,0xb4a996,s*14.5,-11.293,-82,5,.586,34)
    box(stone,0xb4a996,0,-11.293,-82+s*14.5,24,.586,5)
    for(let j of [12.176,12.447,16.43]){
      box(metal,gold,s*j,-10.995,-82,.09,.02,2*j)
      box(metal,gold,0,-10.995,-82+s*j,2*j,.02,.09)
    }
  }
  box(stone,0x506a74,0,-5.63,-99.18,34,11.26,.425)
  for(let a=0;a<4;a++){
    const theta=a*H,dx=Math.sin(theta),dz=Math.cos(theta)
    for(let i=-3;i<=3;i++) {
      if(!a&&!i)continue
      const x=i*4.7*dz+16.63*dx,z=-82+16.63*dz-i*4.7*dx
      col(solid,dark,x,-5.62,z,.644,11.24)
      for(let h of [-.422,-2.022,-8.928,-10.728]){
        col(metal,gold,x,h,z,.891,.176)
      }
      gem(x-.46*dx,-7.838,z-.46*dz,.451)
      api.glow(x-.6*dx,-7.838,z-.6*dz,3.3,0x31d1ee,.43)
      box(glow,0x36a4b4,x-.32*dx,-5.11,z-.32*dz,.061,3.9,.052,theta)
    }
    // Hanging houses are cantilevered from the underside of the walkway.
    for(let i=-2;i<=2;i++){
      const shift=i*4.86,towerHeight=3+Math.floor(rand()*4)
      const x=shift*dz+11.945*dx,z=-82+11.945*dz-shift*dx
      box(solid,black,x,-11.625,z,4.059,.313,4.059,theta)
      box(metal,gold,x,-11.788,z,4.13,.079,4.13,theta)
      for(let j=0;j<towerHeight;j++){
        const y=-11.54-j*2.936,w=3.76-j*.225
        put(cube,hidden,i%2===0?0x9ea49a:0xb8996f,x,y-1.403,z,w,2.806,w,PI,theta)
        put(vault,solid,blue,x,y-2.49,z,w+1.29,1.903,w+1.29,PI,theta)
        box(metal,gold,x,y-2.289,z,w+.653,.172,w+.653,theta)
        for(let s of [-1,1]){
          const xx=x+(w*.51)*s*dz-w*.508*dx,zz=z-w*.508*dz-w*.51*s*dx
          col(solid,red,xx,y-1.336,zz,.153,2.729)
          if(j%2===0)gem(xx,y-2.81,zz,.223)
        }
      }
      box(metal,gold,x,-13.43-towerHeight*2.936,z,.139,4.117,.139)
      gem(x,-15.568-towerHeight*2.936,z,.384)
    }
  }
  // A clear glass causeway leaves the city in sight.
  box(glass,0xffffff,0,-11.057,-82,3.789,.099,24.1)
  for(let s of [-1,1]){
    box(metal,gold,1.828*s,-11.029,-82,.15,.093,24.2)
    box(jewel,0xffffff,1.678*s,-10.988,-82,.074,.014,24.2)
    for(let i=-6;i<=6;i++){
      const z=-82+i*1.839
      if(Math.abs(i)>1)gem(2.043*s,-10.64,z,.164)
      box(glow,0x3b8586,1.617*s,-10.989,z,.309,.011,.021)
    }
  }
  // Depth layers beyond the hanging pagodas fade into a circular turquoise chasm.
  group=depth
  for(let i=0;i<88;i++){
    const th=i*.728,r=13+rand()*26,x=Math.sin(th)*r,z=-82+Math.cos(th)*r
    const y=-34-rand()*32,w=2+rand()*5
    for(let j=0;j<4;j++) {
      put(cube,hidden,j%2?0x698485:0xa36b46,x,y-j*5,z,w,5,w,PI,th)
      put(vault,solid,blue,x,y-j*5-2.219,z,w+2.18,2.34,w+2.18,PI,th)
    }
    col(glow,0x258099,x,y-33,z,.08,31)
  }
  const pit=new T.Mesh(new T.CylinderGeometry(41,44,118,56,1,true),new T.ShaderMaterial({
    side:T.BackSide,uniforms:{lit:{value:0}},
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;uniform float lit;void main(){
      vec3 col=mix(vec3(.008,.028,.045),vec3(.01,.27,.34),pow(1.-st.y,1.51));
      float streak=pow(abs(sin(st.x*241.4+.12)*cos(st.x*471.)),8.);
      gl_FragColor=vec4(col*(1.+streak+lit*.75),1.);
    }`
  }))
  pit.position.set(0,-71,-82);well.add(pit)
  const horizon=new T.Mesh(new T.CircleGeometry(45,64),new T.ShaderMaterial({
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 st;void main(){float d=length(st-.5);
      vec3 glow=vec3(.5,.97,.96)*exp(-18.*d)+vec3(.002,.062,.094);
      gl_FragColor=vec4(glow,1.);
    }`
  }))
  horizon.rotation.x=-H;horizon.position.set(0,-126,-82);well.add(horizon)
  group=rings
  const ring=new T.TorusGeometry(1,.0065,5,96)
  for(let i=0;i<4;i++){
    const r=[2.6,5.6,6.05,7.97][i]
    put(ring,i%2?glow:jewel,i%2?ivory:0xffffff,0,-i*.75,0,r,r,r,H)
  }
  for(let i=0;i<96;i++){
    const a=i*TAU/96,x=Math.sin(a),z=Math.cos(a)
    box(glow,i%4===0?ivory:0x4c949c,x*6.773,-1.52,z*6.773,.061,.055,i%4===0?1.496:.445,a)
    if(i%8===0)put(orb,glow,0xffbb68,x*4.61,-.948,z*4.61,.347,.33,1.502,0,a)
  }
  for(const b of batches.values()){
    const m=b.mesh=new T.InstancedMesh(b.g,b.m,b.data.length/2)
    for(let i=0;i<b.data.length;i+=2){m.setMatrixAt(i/2,b.data[i]);m.setColorAt(i/2,new T.Color(b.data[i+1]))}
    m.receiveShadow=b.group===surface&&[metal,solid,stone].includes(b.m)
    m.castShadow=m.receiveShadow&&b.m!==metal
    m.computeBoundingSphere();b.group.add(m)
  }
  const clock={value:0},force={value:0}
  const count=api.mobile?1200:2800,attr=new Float32Array(count*3)
  for(let i=0;i<attr.length;i++)attr[i]=rand()
  const motes=new T.BufferGeometry()
  motes.setAttribute('position',new T.BufferAttribute(attr,3))
  const stars=new T.Points(motes,new T.ShaderMaterial({
    uniforms:{clock,force},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float clock,force; varying vec3 tint;
      void main(){
        float h=fract(position.x+clock*(.021+position.z*.021)+force*.23);
        float y=-62.+h*(54.+force*28.);
        float a=position.y*6.28318+clock*.26+h*(4.+4.*force);
        float r=(2.4+7.*position.z)*(.94+.18*sin(a*5.+clock));
        vec4 v=modelViewMatrix*vec4(cos(a)*r,y,-82.+sin(a)*r,1.);
        tint=mix(vec3(.05,.82,1.),vec3(1.,.61,.25),step(.81,position.z))*(.7+force*1.4)*smoothstep(.0,.14,h)*(1.-smoothstep(.88,1.,h));
        gl_PointSize=clamp((63.+64.*force)/max(1.,-v.z),1.,10.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec3 tint;void main(){float r=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(tint,1.-smoothstep(.0,.48,r));}`
  }))
  stars.frustumCulled=false;well.add(stars)
  // Six filaments lift out of the orrery into the sky. Each has a hot core
  // plus a feathered veil, all sharing one shader and a continuous timebase.
  const filaments=new T.BufferGeometry(),coords=[],faces=[]
  for(let i=0;i<6;i++){
    const start=coords.length/3
    for(let j=0;j<=128;j++){
      coords.push(-1,j/128,i,1,j/128,i)
      if(j<128){
        let k=start+j*2; faces.push(k,k+1,k+2,k+1,k+3,k+2)
      }
    }
  }
  filaments.setAttribute('position',new T.Float32BufferAttribute(coords,3));filaments.setIndex(faces)
  const current=new T.Mesh(filaments,new T.ShaderMaterial({
    uniforms:{clock,force},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`uniform float clock,force;varying vec3 v;
      void main(){
        v=position;
        float u=position.y,phi=position.z*1.04719755;
        float a=clock*.46+phi+u*5.61+sin(u*6.-clock*.8)*.26;
        float r=4.31+u*4.1+sin(u*9.+phi*3.-clock*.69)*.93;
        float w=position.x*(.28+.26*sin(u*3.14))/r;
        vec3 p=vec3(r*cos(a+w),-31.+u*41.,-82.+r*sin(a+w));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float clock,force;varying vec3 v;
      void main(){
        float d=abs(v.x);
        float fil=exp(-22.*d)+.12*exp(-d*4.)+.33*exp(-31.*abs(v.x-.45));
        float wave=pow(.5+.5*sin(v.y*29.-clock*4.+v.z*7.),3.);
        vec3 tint=mix(vec3(.07,.73,1.),vec3(1.,.61,.16),mod(v.z,2.));
        float att=force*smoothstep(.0,.1,v.y)*(1.-smoothstep(.65,.98,v.y+(.95-force)*.63));
        gl_FragColor=vec4(tint*fil*(1.12+wave),att);
      }`
  }))
  current.frustumCulled=false;well.add(current)
  return {update(t,energy=0){
    const eye=api.camera?.position
    well.visible=!eye||Math.hypot(eye.x,eye.z+82)<48||eye.y>5
    if(!well.visible)return
    clock.value=t;force.value=energy
    rings.rotation.y=.126*t+energy*1.23
    rings.position.y=-29+energy*12+Math.sin(t*.63)*.48
    rings.rotation.x=.122*Math.sin(t*.27);rings.rotation.z=.17*Math.sin(t*.42)
    jewel.opacity=.51+.318*energy+.101*Math.sin(t*2.77)
    pit.material.uniforms.lit.value=energy
    current.visible=energy>.002
    depth.position.y=energy*2.22
  }}
}
