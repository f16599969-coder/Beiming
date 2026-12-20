import * as T from 'three'
import {clamp,lerp} from './ocean'
// Crossing the astronomical ring changes both the sky and the light carried by the mist.
export function mystic(scene,api,env){
 const seed=api.rng,night=env.fields.eclipse,gate=new T.Group(),arc=Math.PI*2
 gate.position.set(0,61,-166);scene.add(gate)
 const fade={value:0}
 const ticks=document.createElement('canvas');ticks.width=ticks.height=1024
 const ctx=ticks.getContext('2d');ctx.translate(512,512);ctx.lineWidth=1.8;ctx.strokeStyle='#ffe7ac';ctx.fillStyle='#fbe4a3'
 for(let r of [381,385,447,452,462,486,496]){ctx.beginPath();ctx.arc(0,0,r,0,arc);ctx.stroke()}
 const text='天地玄黄宇宙洪荒日月盈昃辰宿列张寒来暑往秋收冬藏闰余成岁律吕调阳'
 for(let i=0;i<192;i++){
    ctx.save();ctx.rotate(arc*i/192);ctx.fillRect(-1,-484,2,i%6?9:20)
    if(i%6===0){
      ctx.font='40px Ink,KaiTi,serif';ctx.textAlign='center';ctx.fillText(text[i/6],0,-402)
      ctx.beginPath();ctx.moveTo(0,-343);ctx.lineTo(6,-368);ctx.lineTo(-6,-368);ctx.closePath();ctx.stroke()
    }ctx.restore()
 }
 const marks=new T.CanvasTexture(ticks)
 const wheel=new T.Mesh(new T.PlaneGeometry(64,64),new T.MeshBasicMaterial({transparent:true,map:marks,depthWrite:false,color:new T.Color(2.6,1.4,.41),side:T.DoubleSide,blending:T.AdditiveBlending,fog:false}));gate.add(wheel)
 const patina=new T.MeshPhongMaterial({color:0x443629,emissive:0x281209,specular:0xfadb86,shininess:30}),runes=new T.MeshBasicMaterial({color:new T.Color(3.9,1.72,.38),fog:false})
 for(let [r,w,m] of [[23.7,.26,patina],[29,.56,patina],[29.57,.076,runes],[23.38,.052,runes]]){
  let rim=new T.Mesh(new T.TorusGeometry(r,w,8,154),m);gate.add(rim)
 }
 let shattered=new T.InstancedMesh(new T.OctahedronGeometry(),patina,92),o=new T.Object3D()
 for(let i=0;i<92;i++){let a=i*arc/92,r=32+seed()*3;o.position.set(Math.cos(a)*r,Math.sin(a)*r,(seed()-.5)*4);o.scale.set(.48+seed(),i%4?.5:3.45,.68);o.rotation.set(0,.41,a-Math.PI/2);o.updateMatrix();shattered.setMatrixAt(i,o.matrix)}
 gate.add(shattered)
 const veil=new T.Mesh(new T.PlaneGeometry(68,68),new T.ShaderMaterial({uniforms:{...env.fields,fade},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 uniform float clockSea,fade;uniform sampler2D foam;varying vec2 u;void main(){
 float r=length(u),a=atan(u.y,u.x),t=clockSea*.052;
 vec2 v=vec2(cos(a+t-r*5.),sin(a+t-r*5.))*r;
 vec4 f=texture2D(foam,v*1.47-t*.17);
 vec3 col=mix(vec3(.11,.81,.92),vec3(1.,.68,.21),f.g);
 float glimmer=pow(f.r,37.)*pow(f.a,7.)*.74;
 float g=exp(-abs(.342-r)*38.);
 float op=(.24+.54*f.a+.22*sin(a*8.+t*2.))*g+(.46+fade*.27)*max(0.,f.g-.36)+glimmer;
 gl_FragColor=vec4(col,op*(1.-smoothstep(.342,.5,r)));
 }`}))
 gate.add(veil)
 const smoke=new T.Group();scene.add(smoke)
 // Small warm paper lamps drift on varying currents, like a constellation coming loose.
 const lights=new T.InstancedMesh(new T.CylinderGeometry(.26,.19,.52,6),new T.MeshBasicMaterial({color:new T.Color(3.6,1.03,.15),fog:false}),364)
 const rim=new T.InstancedMesh(new T.CylinderGeometry(.22,.17,.13,6),patina,lights.count)
 const lamps=[]
 for(let i=0;i<lights.count;i++){
   let a=seed()*arc,r=41+145*seed();lamps.push([Math.cos(a)*r,9+100*seed(),Math.sin(a)*r,seed()])
 }
 const flameGeo=new T.InstancedBufferGeometry(),sq=new T.PlaneGeometry()
 flameGeo.index=sq.index;flameGeo.attributes=sq.attributes
 const haloP=new T.InstancedBufferAttribute(new Float32Array(lights.count*4),4)
 flameGeo.setAttribute('lamp4',haloP);flameGeo.instanceCount=lights.count
 const glow=new T.Mesh(flameGeo,new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexShader:`
 attribute vec4 lamp4;varying vec2 pt;
 void main(){pt=uv-.5;vec4 eye=viewMatrix*vec4(lamp4.xyz,1.);eye.xy+=position.xy*lamp4.w*5.;gl_Position=projectionMatrix*eye;}`,
 fragmentShader:'varying vec2 pt;void main(){gl_FragColor=vec4(1.,.41,.069,.54*pow(max(0.,1.-length(pt)*2.),3.));}'}))
 lights.frustumCulled=rim.frustumCulled=glow.frustumCulled=false
 smoke.add(lights,rim,glow)
 let dark=false,prev=76,stamp=-10,showed=false
 return {reset(){dark=showed=false;prev=76},update(t,dt,p,say,play){

  let r=Math.hypot(p.x,p.y-61),d=Math.hypot(r,p.z+166)
  if(d<85&&p.y>22&&!showed){say('穿过天门，日夜轮转',3.5);showed=true}
  if(r<23.3&&(p.z+166)*(prev+166)<=0&&Math.abs(prev-p.z)<3&&t-stamp>2.5){
    dark=!dark;stamp=t;play('bell',gate.position);play('fish',p);say(dark?'长夜初临　万灯归海':'破晓　天海复明',3)
  }
  prev=p.z;fade.value=clamp(1-d/65)
  night.value=lerp(night.value,dark?1:0,1-Math.exp(-dt*1.2))
  smoke.visible=night.value>.005
  wheel.rotation.z=.042*t;shattered.rotation.z=-.028*t
  if(!smoke.visible)return
  for(let i=0;i<lights.count;i++){
   const [x,y,z,j]=lamps[i],s=night.value*(.45+j*.84)
   o.position.set(x+Math.sin(y+t*.22)*4,(y+t*(j+.2))%134,z+Math.cos(y*.2+t*.12)*3)
   o.rotation.set(Math.sin(t+y)*.14,j,Math.cos(t+z)*.16);o.scale.setScalar(s);o.updateMatrix();lights.setMatrixAt(i,o.matrix)
   haloP.setXYZW(i,o.position.x,o.position.y,o.position.z,s)
   o.position.y-=s*.27;o.updateMatrix();rim.setMatrixAt(i,o.matrix)
  }
  haloP.needsUpdate=rim.instanceMatrix.needsUpdate=lights.instanceMatrix.needsUpdate=true
 }}
}
