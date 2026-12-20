import * as T from 'three'
import {grain,scans} from './scans'
import {clamp} from './ocean'
// A world-space paving plan sits under the repeated slab texture. Red sandstone
// thresholds, bronze gutter strips and the old lotus court are worn through by
// the same noise as the wet stone. Footprint occlusion persists past the sun's
// shadow frustum when the traveller flies over the roofs.
function pavingPlan(api){
  const cv=document.createElement('canvas')
  const n=cv.width=cv.height=api.mobile?1536:2560
  const c=cv.getContext('2d'),tau=Math.PI*2
  c.scale(n/410,n/410);c.translate(205,205)
  c.fillStyle='#87817b';c.fillRect(-205,-205,410,410)
  const band=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  function lane(x,width,start,end){
    const r=width/2
    band(x-r,start,width,end-start,'#b4ada0')
    for(let s of [-1,1]){
      const at=x+s*r
      band(at-.66,start,1.32,end-start,'#53585b')
      band(at-.39,start,.78,end-start,'#998876')
      band(at-.29,start,.58,end-start,'#404247')
      for(let y=start;y<end-.74;y+=.84){
        band(at-.26,y,.52,.733,'#8c8178')
        band(at-.18,y+.111,.36,.116,'#343330')
        band(at-.18,y+.382,.36,.133,'#343330')
      }
      band(at-1.16*s,start,.245,end-start,'#dbc08e')
    }
  }
  lane(0,9.18,-204,-99)
  lane(0,8.48,-45,204)
  c.save();c.rotate(tau/4)
  lane(0,8.46,-203,203)
  c.restore()
  for(let s of [-1,1]){
    const start=s===1?-102:-194
    for(let j of [-1,1])lane(92*s+j*6.67,2.81,start,194)
  }
  function circle(r,ink,l){
    c.lineWidth=l;c.strokeStyle=ink;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  c.beginPath();c.arc(0,0,15.25,0,tau);c.fillStyle='#ac9f8d';c.fill()
  for(let [r,ink,w] of [[14.82,'#313d42',1.27],[14.82,'#ceb084',.76],[14.82,'#685740',.44],
    [12.82,'#605248',.26],[11.55,'#474b4a',1.16],[11.55,'#c9b68e',.3],[9.2,'#596164',3.07],
    [7.58,'#deb477',.245],[10.76,'#c5a56c',.23]])circle(r,ink,w)
  for(let j=0;j<48;j++){
    c.rotate(tau/48)
    band(-.065,10.76,.13,3.54,'#605850')
    band(-.084,14.2,.168,1.25,'#242931')
    if(j%2===0){
      c.beginPath();c.moveTo(0,7.72);c.quadraticCurveTo(1.87,8.68,0,10.51)
      c.quadraticCurveTo(-1.87,8.68,0,7.72)
      c.fillStyle='#776551';c.fill()
      c.strokeStyle='#d9b578';c.lineWidth=.184;c.stroke()
    }
  }
  c.globalCompositeOperation='multiply'
  api.imprint=(x,z,a,w,d,h)=>{
    c.save()
    c.translate(x,z);c.rotate(-a)
    const shade=Math.min(h*.47,6)
    c.scale((w+4.88)*.76,(d+4.26)*.79)
    const ao=c.createRadialGradient(0,0,0,0,0,1)
    ao.addColorStop(0,'#15141d');ao.addColorStop(.52,'#292731')
    ao.addColorStop(.72,'#747278');ao.addColorStop(1,'#fff')
    band(-1,-1,2,2,ao)
    c.restore()
    c.save()
    c.translate(x+shade*.34,z+shade);c.rotate(-a)
    c.scale(w*.82+2,d*.87+3)
    const soft=c.createRadialGradient(0,0,0,0,0,1)
    soft.addColorStop(0,'#706977');soft.addColorStop(.5,'#868491');soft.addColorStop(1,'#fff')
    band(-1,-1,2,2,soft)
    c.restore()
  }
  const tex=new T.CanvasTexture(cv)
  tex.anisotropy=4
  return tex
}
export function ground(scene,api,env){
 const paving=pavingPlan(api),activePlan={value:paving},trial={value:0};let arenaGround,arenaPlan
 const rand=api.rng,map=scans.ashlar.map
 const mirror=new T.WebGLRenderTarget(680,384,{type:T.HalfFloatType}),echo=new T.PerspectiveCamera(),reflect=new T.Matrix4()
 const reflected={value:0}
 env.waterMirror={texture:mirror.texture,matrix:reflect,level:reflected}
 const mat=new T.MeshPhongMaterial({map,normalMap:scans.ashlar.normalMap,normalScale:new T.Vector2(.72,.72),color:0x838d91,shininess:47,specular:0x686356})
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{paving:activePlan,trialPaving:trial,mirrors:{value:mirror.texture},reflectCam:{value:reflect},wetLevel:reflected})
  s.fragmentShader='uniform mat4 reflectCam;uniform sampler2D mirrors,paving;uniform float wetLevel,trialPaving;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 pp=pointW.xz;
  vec4 wet=texture2D(foam,pp*.035);
  vec3 pattern=texture2D(paving,vec2(.5)+pp*vec2(1.,-1.)/mix(410.,160.,trialPaving)).rgb;
  vec4 salt=texture2D(foam,pp*.24);
  vec4 fleck=texture2D(foam,pp*.92);
  float wear=smoothstep(.21,.78,salt.g*.71+fleck.a*.29);
  float film=smoothstep(.26,.65,wet.g+.08*wet.a+.06*salt.g)*(1.12-.29*scanTexel.z);
  float grit=1.-smoothstep(.03,.29,salt.a*.58+fleck.g*.42);
  vec3 abrasion=mix(vec3(.74,.65,.44),vec3(.37,.46,.23),salt.b);
  outgoingLight*=mix(vec3(1.),pattern*1.92,1.-.23*wear);
  outgoingLight*=.82+.14*salt.b+.26*fleck.g;
  // Weathered flagstones collect water along chipped joints.
  vec2 tile=vec2(pp.x/1.625,pp.y/.8125);
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 beveled=abs(fract(tile)-.5);
  float rimNoise=.005*(fleck.a-.5)+.014*(salt.g-.5);
  float chipMask=smoothstep(.476,.498,max(beveled.x,beveled.y)+rimNoise);
  float nearChips=1.-smoothstep(13.,34.,length(pointW-cameraPosition));
  outgoingLight*=1.-chipMask*.49*nearChips;
  film=clamp(film+.18*chipMask*nearChips,0.,1.);
  outgoingLight*=mix(.86,1.1,texture2D(foam,pp*.64+vec2(0.,.03*salt.g)).a);
  outgoingLight=mix(outgoingLight,outgoingLight*abrasion,grit);
  // Bronze edging on the axis is scored finely in world units for close views.
  vec2 dist=abs(pp);
  float channel=(pp.y> -45.&&dist.x<6.)?dist.x:dist.y;
  float border=abs(channel-3.032);
  float edgeAA=clamp(fwidth(border),.001,.06);
  float axis=(pp.y> -45.&&dist.x<6.)?pp.y:pp.x;
  float unit=abs(mod(axis+.38,.76)-.38);
  float outer=smoothstep(15.1,16.4,length(pp));
  float rim=1.-smoothstep(.017,.019+edgeAA,abs(border-.156));
  float loop=1.-smoothstep(.015,.019+edgeAA,abs(max(border,unit)-.11));
  float rivet=1.-smoothstep(.03,.04+edgeAA,length(vec2(border,unit)));
  float line=max(rim*.47,loop*.82+rivet);
  outgoingLight*=1.-.37*(1.-smoothstep(.16,.23,border))*outer;
  outgoingLight+=vec3(.176,.092,.029)*line*outer*(.34+.6*wear);
  float gilt=smoothstep(.22,.49,pattern.r-pattern.b)*trialPaving;
  outgoingLight+=gilt*vec3(.41,.20,.035)*(.7+.3*salt.b);
  vec3 ray=normalize(pointW-cameraPosition);
  vec3 refl=reflect(ray,normalize(vec3((wet.r-.5)*.045,1.,(wet.a-.5)*.075)));
  float fres=pow(max(0.,1.+ray.y),4.);
  outgoingLight*=1.-.38*film;
  outgoingLight+=fres*film*(vec3(.033,.17,.178)*(.28+wet.a)+vec3(1.,.52,.16)*pow(max(0.,dot(refl,sunDir)),29.)*.86);
  if(wetLevel>.01){
    vec4 hUV=reflectCam*vec4(pointW,1.);
    vec2 uvReflect=hUV.xy/hUV.w*.5+.5;
    vec2 weave=scanXY*.025+vec2(wet.r-.5,wet.a-.5)*.012+vec2(sin(pointW.z*126.),wet.b-.5)*.003;
    vec3 gloss=texture2D(mirrors,clamp(uvReflect+weave,.001,.999)).rgb;
    float edge=min(min(uvReflect.x,uvReflect.y),min(1.-uvReflect.x,1.-uvReflect.y));
    outgoingLight=mix(outgoingLight,min(vec3(2.5),gloss),wetLevel*smoothstep(0.,.075,edge)*film*(.16+.22*fres));
  }
  #include <opaque_fragment>`)
 }
 grain(mat)
 let shape=new T.Shape();shape.moveTo(-205,-205);shape.lineTo(205,-205);shape.lineTo(205,205);shape.lineTo(-205,205);shape.closePath()
 let path=new T.Path();path.moveTo(-3,45);for(let [x,z] of [[-3,65],[-17,65],[-17,99],[17,99],[17,65],[3,65],[3,45]])path.lineTo(x,z)
 path.closePath();shape.holes.push(path)
 let geo=new T.ShapeGeometry(shape);let uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/13,uv.getY(i)/13)
 let m=new T.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.receiveShadow=true;scene.add(m)
 const o=new T.Object3D()
 let shell=new T.SphereGeometry(1,api.mobile?6:10,api.mobile?3:5,0,Math.PI*2,0,Math.PI*.54),sp=shell.attributes.position
 for(let k=0;k<sp.count;k++){
   let x=sp.getX(k),z=sp.getZ(k)
   sp.setXYZ(k,x*(.72+z*.32),sp.getY(k)*.31*(.81+.19*Math.cos(x*28/(1.68+z))),z)
 }
 shell.computeVertexNormals()
 const debris=new T.InstancedMesh(shell,new T.MeshPhongMaterial({shininess:32,side:T.DoubleSide}),api.mobile?288:570)
 for(let i=0;i<debris.count;i++){
   let z=rand()*101,x=(rand()>.5?1:-1)*(rand()**.32*7),q=.021+rand()**3*.18
   o.position.set(x,.008,z);o.rotation.set(0,rand()*6.28,0);o.scale.setScalar(q);o.updateMatrix()
   debris.setMatrixAt(i,o.matrix);debris.setColorAt(i,new T.Color([0xe9c592,0xc6ac9a,0xa9987e,0x997153,0x686c68][i%5]))
 }scene.add(debris)
 const count=3600,parts=new Float32Array(count*3)
 for(let j=0;j<count;j++){parts[3*j]=(rand()-.5)*95;parts[3*j+1]=rand()*43;parts[3*j+2]=(rand()-.5)*95}
 let dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(parts,3))
 let motes=new T.Points(dust,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:env.fields,vertexShader:`
 uniform float clockSea;varying float a;
 void main(){vec3 p=position;p.x+=sin(clockSea+p.y)*.68;p.y+=clockSea*(.13+.22*sin(p.z));
 p=mod(p-cameraPosition+vec3(47.5,11.,47.5),vec3(95.,43.,95.))-vec3(47.5,11.,47.5);
 a=(.28+.22*sin(position.x*16.+clockSea*2.))*(1.-smoothstep(14.,44.,length(p)));
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
 gl_PointSize=clamp(50./gl_Position.w,1.,8.);}`,fragmentShader:`
 varying float a;void main(){gl_FragColor=vec4(1.,.76,.38,a*(1.-smoothstep(.08,.48,length(gl_PointCoord-.5))));}`}))
 motes.frustumCulled=false;scene.add(motes)
 api.trialFloor=(group,plan)=>{
   arenaPlan=plan
   const g=new T.PlaneGeometry(410,410),a=g.attributes.uv
   for(let i=0;i<a.count;i++)a.setXY(i,(a.getX(i)-.5)*410/13,(a.getY(i)-.5)*410/13)
   arenaGround=new T.Mesh(g,mat);arenaGround.rotation.x=-Math.PI/2;arenaGround.receiveShadow=true;group.add(arenaGround)
 }
 let stamp=-1
 return function reflectStreet(renderer,camera,high,t){
  activePlan.value=api.trial?arenaPlan:paving;trial.value=api.trial?1:0
  let surface=!api.trial&&camera.position.y>248?256:0,y=camera.position.y-surface
  reflected.value=high&&y>.2&&y<14&&renderer.extensions.has('EXT_color_buffer_float')?clamp((14-y)/8):0
  if(!reflected.value||!api.still&&Math.abs(t-stamp)<.036)return
  stamp=t;echo.projectionMatrix.copy(camera.projectionMatrix)
  echo.position.copy(camera.position);echo.position.y=surface-y
  echo.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
  echo.updateMatrixWorld();reflect.multiplyMatrices(echo.projectionMatrix,echo.matrixWorldInverse)
  m.visible=false;if(arenaGround)arenaGround.visible=false
  renderer.setRenderTarget(mirror);renderer.render(scene,echo);renderer.setRenderTarget(null);m.visible=true;if(arenaGround)arenaGround.visible=true
 }
}
export function halos(){
 const circles=[]
 function glow(x,y,z,size,color,opacity){circles.push({x,y,z,size,color,opacity})}
 function finish(scene){
  const geo=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
  geo.index=plane.index;geo.attributes=plane.attributes
  const c=[],v=[]
  for(let {x,y,z,size,color,opacity} of circles){c.push(x,y,z,size);v.push(...new T.Color(color).toArray(),opacity)}
  geo.setAttribute('center4',new T.InstancedBufferAttribute(new Float32Array(c),4))
  geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(v),4));geo.instanceCount=circles.length
  const m=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
  attribute vec4 center4,tint;varying vec4 v;varying vec2 uvv;
  void main(){vec4 p=viewMatrix*vec4(center4.xyz,1.);p.xy+=position.xy*center4.w;p.z+=min(.75,center4.w*.27);v=tint;uvv=uv;gl_Position=projectionMatrix*p;}`,
  fragmentShader:'varying vec4 v;varying vec2 uvv;void main(){float l=length(uvv-.5)*2.;gl_FragColor=vec4(v.rgb,v.a*pow(max(0.,1.-l),2.5));}'}))
  m.frustumCulled=false;scene.add(m)
 }
 return {glow,finish}
}
