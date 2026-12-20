import * as T from 'three'
import {gateOrigin} from './longmenMesh'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const chain=[
  V(-3.22,386.43,-64.14),V(-3.02,385.11,-64.12),V(-1.44,385.28,-64.08),
  V(-1.19,386.43,-64.08),V(.36,386.76,-63.97),V(1.71,386.57,-63.83),V(3.17,387.01,-63.63)
]
const lead=.217,launch=1.71,duration=38
const goal=gateOrigin.clone().add(V(0,1.14,53))

// Enamel lanterns with a bronze foot, a fluted glass belly and a brass cap.
// Colour is linear HDR: the core lights the existing bloom pass.
function lantern(small){
 const profile=[
   [.003,-.494,0],[.026,-.423,1],[.011,-.237,0],[.105,-.22,1],[.157,-.18,0],
   [.161,-.16,1],[.116,-.147,0],[.175,-.084,2],[.19,.02,3],[.151,.138,2],
   [.088,.155,0],[.21,.161,1],[.173,.194,0],[.079,.221,1],[.038,.284,0],[0,.339,1]
 ]
 const count=small?8:12
 const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),count)
 const colors=[[.048,.065,.082],[2.07,1.13,.21],[.078,2.31,2.87],[1.03,5.17,4.42]]
 const tint=[]
 for(let side=0;side<=count;side++){
   for(const row of profile){
     const shade=side%2?.65:1
     for(const c of colors[row[2]])tint.push(c*shade)
   }
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 return g
}

// One additive batch carries the seven aureoles, the links and the route.
// The stream is pinned to a world-space spline. It climbs in front of the
// first eave, passes behind the east tower, and ends at the landing stone.
function threads(age,env,small){
 const path=new T.CatmullRomCurve3([
   chain[6],V(5.45,387.4,-61.01),V(8.39,392.4,-59.75),V(12.63,399.31,-62.67),
   V(20,411.31,-67.41),V(37,429.7,-70.85),V(66,447.12,-84.28),
   V(93,463.19,-96.84),V(108.4,464.3,-100.91),goal
 ])
 const p=[],direction=[],uv=[],data=[],index=[]
 function append(point,axis,x,y,time,w,mode){
   p.push(...point.toArray());direction.push(...axis.toArray())
   uv.push(x,y);data.push(time,w,mode)
 }
 function join(){
   const i=p.length/3-4
   index.push(i,i+1,i+2,i+1,i+3,i+2)
 }
 for(const [from,to] of [[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]]){
   const tangent=chain[to].clone().sub(chain[from]).normalize()
   for(let i=0;i<2;i++)for(const y of [-1,1])
     append(chain[i?to:from],tangent,i,y,lead*Math.max(from,to)+i*.161,.116,0)
   join()
 }
 const n=small?96:188
 for(let i=0;i<=n;i++){
   const t=i/n,point=path.getPointAt(t),tangent=path.getTangentAt(t)
   const w=.25+1.43*Math.sin(Math.PI*t)**.63
   for(const y of [-1,1])append(point,tangent,t,y,launch+3.87*t,w,1)
   if(i)join()
 }
 for(let i=0;i<=7;i++){
   for(const x of [-1,1])for(const y of [-1,1])
     append(i===7?goal:chain[i],V(0,1,0),x,y,i===7?launch+3.87:lead*i,i===7?2.42:.936,2)
   join()
 }
 const geometry=new T.BufferGeometry()
 for(const [key,array,size] of [['position',p,3],['axis',direction,3],['uv',uv,2],['detail',data,3]])
   geometry.setAttribute(key,new T.Float32BufferAttribute(array,size))
 geometry.setIndex(index)
 geometry.computeBoundingSphere()
 geometry.boundingSphere.radius+=2.5
 const material=new T.ShaderMaterial({
   uniforms:{age,ascension:env.fields.ascension},transparent:true,depthWrite:false,
   side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 axis,detail;
     varying vec2 st;varying vec3 link;
     void main(){
       st=uv;link=detail;
       vec4 pos=modelViewMatrix*vec4(position,1.);
       vec3 d=mat3(modelViewMatrix)*axis;
       vec2 n=normalize(vec2(d.y*pos.z-d.z*pos.y,d.z*pos.x-d.x*pos.z)+vec2(.0001));
       vec2 off=detail.z>1.5?uv:n*uv.y;
       pos.xy+=off*detail.y;
       gl_Position=projectionMatrix*pos;
     }`,
   fragmentShader:`uniform float age,ascension;varying vec2 st;varying vec3 link;
     void main(){
       float delay=age-link.x;
       float light=smoothstep(-.028,.14,delay)*(1.-smoothstep(36.,38.,age));
       float head=exp(-abs(delay-.118)*5.);
       vec3 ice=mix(vec3(.074,1.93,2.17),vec3(.21,1.14,2.56),ascension);
       vec3 brass=vec3(2.53,1.45,.352);
       vec3 c;
       if(link.z>1.5){
         float r=length(st);
         float rays=exp(-31.*min(abs(st.x),abs(st.y)))*max(0.,1.-r);
         float rim=exp(-abs(r-.38)*69.);
         c=ice*(.67*exp(-r*4.9)+rays*.19)+brass*(rim*.103+rays*.25);
       }else if(link.z>.5){
         float u=st.x,v=st.y;
         float wave=sin(74.*u-age*3.7)+.41*sin(151.*u+age*2.3);
         float crest=pow(.5+.5*cos(u*71.-age*6.9),17.);
         float seed=pow(.5+.5*cos(u*31.-age*5.),36.);
         float thread=exp(-abs(v-.395*wave)*32.)+exp(-abs(v+.31*wave)*28.);
         float beat=.58+.51*crest+.39*sin(91.*u-age*7.9);
         c=ice*(.21*exp(-abs(v)*3.1)+.72*exp(-abs(v)*18.)+crest*.28*exp(-abs(v)*2.7));
         c+=brass*((.09+.82*beat)*thread+1.43*seed*exp(-abs(v)*7.5));
       }else{
         c=.74*brass*exp(-abs(st.y)*9.)+.18*ice*exp(-abs(st.y)*3.);
       }
       gl_FragColor=vec4(c,light*(.75+1.13*head));
     }`
 })
 return new T.Mesh(geometry,material)
}

export function starGuide(root,api,env){
 const age={value:0},group=new T.Group(),hand=new T.Object3D()
 const lamps=new T.InstancedMesh(lantern(api.mobile),new T.MeshBasicMaterial({vertexColors:true}),7)
 const light=threads(age,env,api.mobile)
 group.name='星衡殿 · 七星引渡';lamps.name='七曜 · 琉璃灯';light.name='七曜 · 引路金丝'
 lamps.count=0;lamps.frustumCulled=false;light.renderOrder=4
 group.add(lamps,light);group.visible=false;root.add(group)
 let hall,active=false
 function reset(){age.value=0;lamps.count=0;active=group.visible=false}
 function update(t,dt,p,say,play){
   hall??=api.ruin.targets.find(h=>h.name==='星衡殿'&&!h.parent&&h.i===0)
   if(!hall?.active||api.rewinding){reset();return}
   if(active){
     const a=age.value+dt
     if(a>=duration||p.distanceToSquared(goal)<64){
       if(a<duration){play('chime',goal);say('星灯已渡　循瀑入龙门',2.7)}
       reset();return
     }
     if(age.value<launch&&a>=launch)play('chime',chain[6])
     age.value=a
     lamps.count=Math.min(7,Math.floor(a/lead)+1)
     const fade=1-T.MathUtils.smoothstep(a,36,duration)
     for(let i=0;i<lamps.count;i++){
       const k=T.MathUtils.smoothstep(a,lead*i,lead*i+.373)
       hand.position.copy(chain[i])
       hand.position.y+=.053*Math.sin(a*2.61-i*.93)-.69*(1-k)
       hand.rotation.set(.057*Math.cos(a*1.46+i),a*.44+i,.082*Math.sin(a*1.59-i))
       hand.scale.setScalar(Math.max(.001,k*fade))
       hand.updateMatrix();lamps.setMatrixAt(i,hand.matrix)
     }
     lamps.instanceMatrix.needsUpdate=true
   }
   if(Math.abs(p.y-383.2)>3.5||p.z< -65.8||Math.hypot(p.x,p.z+62.15)>3.63)return
   return {label:active?'收起引路星灯':'点亮七星灯',action(){
     if(active){reset();play('dial',chain[3]);return}
     if(!hall?.active||api.rewinding)return
     age.value=0;active=group.visible=true
     play('clearTrial',chain[3])
   }}
 }
 update.reset=reset
 return update
}
