import * as T from 'three'
const {sin,cos,PI}=Math,TAU=PI*2,V=T.Vector3
// Rocks use their actual sloped faces as walkable terrain, including ledges.
function crags(root,world,random,mobile){
 const points=[],indices=[],colors=[]
 function rock(x,z,w,d,h){
   // The entrance is seen from several metres behind the traveller.
   // Keep the whole camera approach clear, including the backs of tilted rocks.
   const radius=Math.hypot(x,z),dist=(z>0?48:51)+Math.max(w,d)*1.72
   if(radius<dist){x*=dist/radius;z*=dist/radius}
   const start=points.length/3,n=mobile?8:12,layers=mobile?6:8,a=random()*TAU
   const c=new T.Color(0x435355).lerp(new T.Color(0x86725c),random()*.68),seeds=[]
   for(let i=0;i<n;i++)seeds.push(.69+.52*random())
   const dx=(random()-.5)*.88*w,dz=(random()-.5)*.9*d
   for(let j=0;j<=layers;j++){
     const t=j/layers,fac=j===layers?.001:Math.pow(1-t,.39)*(.96+.16*cos(j*.5+a)+.12*sin(j*2.5))
     for(let i=0;i<n;i++){
       const r=seeds[i]*fac*(.9+random()*.25+sin(i*7+x+j*4+z)*.121),y=h*(t-.05+(random()-.5)*.133)
       const p=i/n*TAU+a
       points.push(x+dx*t+r*cos(p)*w,y,z+dz*t+r*sin(p)*d)
       const color=c.clone().lerp(new T.Color(0x534825),j===layers-1?.47:0)
       color.multiplyScalar((.61+random()*.58)*(.44+t*.83))
       if(t>.64&&sin(i+x+j)>-.29)color.lerp(new T.Color(0x344438),.48)
       if(j>2&&j%3===0)color.multiplyScalar(.73)
       colors.push(...color.toArray())
       let b=start+j*n+i,k=start+j*n+(i+1)%n
       if(j)indices.push(b-n,b,k-n,b,k,k-n)
     }
   }
 }
 for(let j=0;j<220;j++){
   const a=j*2.39996,l=61+random()**1.4*95,w=6+random()**2*23
   rock(l*cos(a),l*sin(a),w,w*(.72+random()*.58),w*(.32+random()**2*(l>100?1.97:1.2)))
 }
 for(let j=0;j<154;j++){
   const a=random()*TAU,l=41+random()*28,w=.57+random()**2*6.8
   rock(l*cos(a),l*sin(a),w,w*.85,.42+w*random()*.76)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals()
 const m=new T.MeshPhongMaterial({vertexColors:true,shininess:4,specular:0x111115})
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 strata=vec2(pointW.x*.069+pointW.z*.031,pointW.y*.18+.004*pointW.x);
   float wash=texture2D(foam,strata*vec2(1.,1.3)).g;
   float vein=texture2D(foam,strata*vec2(.71,.54)).a;
   vec3 salt=texture2D(foam,strata*4.5).rgb;
   diffuseColor.rgb*=.31+.56*salt.r+.77*salt.g+.69*vein+.35*wash;
   float cracks=texture2D(foam,strata*.38+wash*.033).g;
   diffuseColor.rgb*=.66+.4*smoothstep(.3,.76,cracks);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.71,.63),smoothstep(.31,.76,wash));
 `)}
 const cliffs=new T.Mesh(g,m);cliffs.castShadow=cliffs.receiveShadow=true;root.add(cliffs)
 world.land(points,indices,0,false)
}
function leafTexture(rng){
 const cv=document.createElement('canvas');cv.width=cv.height=256
 const c=cv.getContext('2d')
 for(let i=0;i<670;i++){
   let a=rng()*TAU,r=rng()**.64*112
   const l=1.25+rng()*7.2,v=86+Math.floor(rng()*162)
   c.save();c.translate(128+r*cos(a),124+r*sin(a)*.79+6*sin(5*a));c.rotate(a+rng()*3)
   c.fillStyle='rgb('+v+','+Math.round(.87*v)+','+Math.round(.63*v)+')'
   c.beginPath();c.moveTo(0,-l);c.lineTo(l*.3,-l*.38);c.lineTo(l*.87,-l*.4);c.lineTo(l*.45,.09*l);c.lineTo(l*.7,.55*l);c.lineTo(-l*.6,.4*l);c.lineTo(-l*.5,-l*.33);c.closePath();c.fill()
   c.restore()
 }
 const tex=new T.CanvasTexture(cv);return tex
}
export function oldGrove(root,api,env,world){
 const {mobile,rng}=api
 crags(root,world,rng,mobile)
 const groups=new Map(),o=new T.Object3D(),up=new V(0,1,0),normal=new V(),color=new T.Color()
 const bark=new T.CylinderGeometry(.69,1,1,7,1,true),boulder=new T.IcosahedronGeometry(1,0),card=new T.PlaneGeometry(),steel=new T.BoxGeometry()
 function piece(g,c){
   o.updateMatrix()
   if(!groups.has(g))groups.set(g,[])
   groups.get(g).push([o.matrix.clone(),color.set(c).clone()])
 }
 const ruby=[0xaf190a,0xde3512,0xf1500c,0xd32203,0xf87311,0xfb9825,0x961509]
 function branch(v,yaw,size,r,deep){
   const end=v.clone().add(new V(cos(yaw)*size,size*(.3+rng()*.71),sin(yaw)*size))
   normal.subVectors(end,v)
   o.position.lerpVectors(v,end,.5);o.scale.set(r,normal.length()*1.13,r)
   o.quaternion.setFromUnitVectors(up,normal.normalize());piece(bark,0x6e4831)
   if(deep){
     for(let j=0;j<2;j++)branch(end,yaw+(j?-1:1)*(.23+rng()*1.5),size*(.64+.27*rng()),r*.6,deep-1)
   }
   if(deep<=1){
     for(let j=0;j<(mobile?5:11);j++){
       o.position.copy(end);o.position.x+=(rng()-.5)*size*2.5;o.position.z+=(rng()-.5)*size*2.5;o.position.y+=(rng()-.5)*size*1.4
       o.rotation.set(-1.4+rng()*1.67,rng()*TAU,rng()*.77-.385,'YXZ')
       o.scale.set(size*2.15,size*(1.1+rng()),1)
       piece(card,ruby[(rng()*ruby.length)|0])
     }
   }
 }
 function tree(x,z,h){
   const y=world.floor(x,z,0),q=new V(x,y-.15,z)
   const tilt=new V(.2*h*(rng()-.5),h*.47,.17*h*(rng()-.5))
   const top=q.clone().add(tilt)
   let joint=q
   function limb(a,b,width,tint){
     normal.subVectors(b,a)
     o.position.lerpVectors(a,b,.5);o.scale.set(width,normal.length()*1.24,width);o.quaternion.setFromUnitVectors(up,normal.normalize());piece(bark,tint)
   }
   for(let j=1;j<=5;j++){
     let k=j/5
     const joint2=q.clone().lerp(top,k)
     joint2.x+=sin(k*PI)*.069*h*cos(z);joint2.z+=sin(k*PI)*.04*h
     limb(joint,joint2,h*(.058-.03*k),0x6d5140)
     joint=joint2
   }
   for(let j=0;j<14;j++){
     const a=j*2.4,s=sin(a),c=cos(a)
     const mid=new V(x+s*.06*h,y+.085*h*rng(),z+c*.06*h),end=new V(x+s*.13*h,y-.14,z+c*.14*h)
     limb(new V(x,y+h*.12,z),mid,h*.028,0x543828);limb(mid,end,h*.018,0x583728)
     o.position.set(x+s*h*.151,y-.01,z+c*h*.151);o.scale.set(h*.061,.21+rng()*.19,h*.035);o.rotation.set(.12,-a,.09)
     piece(boulder,[0x635445,0x807057,0x4c514b,0x373635][j%4])
   }
   for(let i=0;i<6;i++){
     const from=i===0?top:q.clone().lerp(top,.63+.37*rng())
     branch(from,i*TAU/6+rng()*.48,h*(.13+rng()*.13),h*.029,2)
   }
   world.box(x,z,h*.065,h*.065,y,y+h*.38)
 }
 for(let side of [-1,1]){
   tree(side*13,26,side<0?9.7:8.1)
   tree(side*27.5,-2.5,9.52)
   tree(side*14.76,-29.7,side>0?12.7:8.23)
 }
 for(let i=0;i<(mobile?21:38);i++){let a=TAU*rng(),r=55+rng()*38;tree(r*cos(a),r*sin(a),6+rng()*10.7)}
 // Swords at the edge of the terrace. Narrow, faceted blades and bronze quillons.
 for(let i=0;i<246;i++){
   let a=TAU*rng(),r=51+rng()**1.2*37,x=cos(a)*r,z=sin(a)*r,y=world.floor(x,z,0)-.24
   let h=i%17?1.1+rng()*3.2:11+rng()*17
   const origin=new V(x,y,z),rot=new T.Quaternion().setFromEuler(new T.Euler((rng()-.5)*.83,a,(rng()-.5)*.62))
   function part(d,w,b,f,c,angle=0,j=0){
    o.position.set(j*h,d*h,0).applyQuaternion(rot).add(origin)
    o.quaternion.copy(rot);o.rotateZ(angle);o.scale.set(w*h,b*h,f*h);piece(steel,c)
   }
   part(.3,.056,.95,.016,0x6b8280)
   part(.31,.015,.95,.022,0x283238)
   part(.773,.21,.034,.039,0xc6974e)
   for(let j of [-1,1])part(.756,.074,.024,.03,0xaf7c38,-j*.5,j*.115)
   part(.871,.032,.18,.028,0x341f18)
   part(.967,.049,.035,.038,0xfaac51,PI/4)
   if(h>6){
    for (let dir of [-1,1]){
      part(.773,.08,.019,.055,0xffcf69,-dir*.86,dir*.036)
      part(.64,.135,.012,.048,0xd28b3c,-dir*.43,0)
      part(.714,.084,.023,.053,0xad622c,dir*.98,dir*.02)
      part(.62,.016,.241,.024,0xdaa345,dir*.092,dir*.018)
      part(.74,.135,.014,.037,0x978350,-dir*.34,dir*.082)
    }
    part(.763,.042,.042,.057,0x58cfcb,PI/4)
    part(.38,.004,.45,.024,0xcc9c4e)
    for(let j=0;j<6;j++)part(.82+j*.023,.038,.009,.036,0xae7238)
   }
 }
 for(const [g,batch] of groups){
   const m=g===card?new T.MeshLambertMaterial({side:T.DoubleSide,map:leafTexture(rng),alphaTest:.49,emissive:0x240400}):new T.MeshPhongMaterial({shininess:g===steel?39:3,specular:g===steel?0xb8adb0:0x111111})
   if(g===bark||g===boulder)m.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 strips=pointW.xz*vec2(.31,.34)+pointW.y*vec2(.035,-.022);
       float fibre=texture2D(foam,strips*.81).g;
       float ridge=texture2D(foam,strips+fibre*.023).g;
       vec3 grain=texture2D(foam,strips*2.3).rgb;
       diffuseColor.rgb*=.24+.56*grain.r+1.47*smoothstep(.27,.76,ridge);
       diffuseColor.rgb+=vec3(.027,.035,.015)*smoothstep(.37,.88,fibre);
     `)
   }
   if(g===card)m.onBeforeCompile=s=>{
     s.uniforms.gust=env.fields.clockSea
     s.vertexShader='uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.x+=(.1*sin(gust*1.6+instanceMatrix[3].x)+.048*sin(4.3*gust+instanceMatrix[3].y))*(position.y+.56);
     `)
   }
   let mesh=new T.InstancedMesh(g,m,batch.length)
   mesh.castShadow=true;mesh.receiveShadow=g!==card
   batch.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c)})
   root.add(mesh)
 }
}


// A layer of fallen leaves is lifted by the pressure wave from a barrage.
export function leafDrift(root,api,env,open=false){
 const r=api.rng,count=api.mobile?1120:2580
 const g=new T.InstancedBufferGeometry()
 const shap=[0,0,.1,-.12,0,.38,-.63,.01,.31,-.38,0,.06,-.79,.01,-.3,-.24,0,-.28,-.05,0,-.89,.15,.01,-.38,.7,.007,-.51,.44,0,.02,.7,0,.34,.1,0,.31,.02,0,.91,-.05,0,.91]
 const idx=[]
 for(let i=1;i<13;i++)idx.push(0,i+1,i)
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(shap,3))
 const centers=[],tint=[]
 for(let i=0;i<count;i++){
   const air=i<count*.23
   let x=(r()-.5)*69,z=(r()-.4)*73
   if(!air&&i%3===0){
     const a=TAU*r(),d=1+r()**1.5*13
     x=(i%2?13:-13)+d*cos(a);z=26+d*sin(a)
   }
   if(open){
     if(i%3===0){x=(r()-.5)*13;z=12+r()*84}
     else if(i%3===1){x=(r()-.5)*182;z=(r()-.5)*14}
     else {x=(r()-.5)*136;z=-40+r()*125}
     if(x>-20&&x<20&&z< -42)z=14
   }
   centers.push(x,air?1+r()*16:.03+r()*.009,z,r())
   tint.push(...new T.Color([0xc51d06,0xd55210,0xf58111,0xb91d08,0x8b1309,0xf2591c][i%6]).toArray())
 }
 g.setAttribute('base',new T.InstancedBufferAttribute(new Float32Array(centers),4))
 g.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(tint),3));g.instanceCount=count
 const wave={value:new T.Vector4(0,0,0,-100)}
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{timer:env.fields.clockSea,wave},vertexShader:`
  uniform float timer;uniform vec4 wave;
  attribute vec4 base;attribute vec3 hue;varying vec3 c;
  mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    vec3 anchor=base.xyz;
    float t=timer*(.8+base.w*.4);
    vec2 offset=anchor.xz-wave.xz;
    float dist=length(offset),age=timer-wave.w-dist*.043;
    float lift=(1.-smoothstep(4.,30.,dist))*smoothstep(0.,.54,age)*(1.-smoothstep(.46,2.62,age));
    float air=step(1.,base.y);
    if(air>.5){
      anchor.y=mod(base.y-t*(.65+.36*base.w),16.);
      anchor.x+=sin(t*.51+base.y)*7.+sin(t*2.1)*.52;
      anchor.z+=cos(t+base.x)*1.37;
    }
    anchor.xz+=lift*normalize(offset+vec2(.0001))*(2.+5.*base.w);
    anchor.y+=lift*(1.+5.3*base.w);
    float swirl=lift*age+air;
    vec3 pos=position*(.046+base.w*.098+air*.041);
    pos.xy=spin(swirl*t*1.9)*pos.xy;
    pos.xz=spin(base.w*123.+swirl*t*2.9)*pos.xz;
    c=hue*(.56+.72*base.w+air*.66+lift*1.62);
    gl_Position=projectionMatrix*viewMatrix*vec4(anchor+pos,1.);
  }`,fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}'})
 const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;root.add(mesh)
 return wave.value
}

