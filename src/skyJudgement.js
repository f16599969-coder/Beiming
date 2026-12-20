import * as T from 'three'
import {ritual} from './ritual'
import {solarJudgement} from './solarJudgement'

const tau=Math.PI*2,sat=x=>Math.min(1,Math.max(0,x))
const smooth=x=>(x=sat(x),x*x*(3-2*x))
const additive={transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}
function fallingRanks(root,env,api){
 // Birth delays, height and speed are all evaluated on the GPU. Each falling
 // blade has a real cross guard, tapered edge and two crossed trails.
 const pos=[],parts=[]
 function face(a,b,c,d,type){
   for(const v of [a,b,c,a,c,d]){pos.push(...v);parts.push(type)}
 }
 for(const angle of [0,Math.PI/2]){
   const v=(x,y)=>[x*Math.cos(angle),y,x*Math.sin(angle)]
   face(v(-.052,.118),v(-.037,.66),v(.037,.66),v(.052,.118),0)
   face(v(0,0),v(-.052,.12),v(.052,.12),v(0,0),0)
   face(v(-.164,.613),v(-.117,.692),v(.117,.692),v(.164,.613),1)
   face(v(-.018,.675),v(-.018,.802),v(.018,.802),v(.018,.675),0)
   face(v(-.074,.11),v(-.216,2.61),v(.216,2.61),v(.074,.11),2)
 }
 const N=api.mobile?356:891
 const g=new T.InstancedBufferGeometry(),seeds=[]
 for(let i=0;i<N;i++){
   const k=i/N
   seeds.push(i*2.399963,(i*.6191)%1,Math.pow(k,1.61),(i*.71783)%1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('part',new T.Float32BufferAttribute(parts,1))
 g.setAttribute('birth',new T.InstancedBufferAttribute(new Float32Array(seeds),4));g.instanceCount=N
 const at=new T.Vector4()
 const m=new T.ShaderMaterial({...additive,uniforms:{eventPos:{value:at},mist:env.fields.foam},
  vertexShader:`
    attribute float part;attribute vec4 birth;
    uniform vec4 eventPos;varying float glow,width;varying vec3 edge;
    void main(){
      float t=eventPos.w;
      float reach=9.+birth.z*365.;
      float a=birth.x;
      float impact=1.14+.61*birth.w+2.28*birth.z;
      float alive=clamp(1.+(t-impact)/.84,0.,1.);
      float progress=pow(alive,2.71);
      float h=eventPos.y;
      float target=h>300.?367.:h>255.?256.:h>164.?191.:.12;
      float base=mix(target,h-2.,.42*birth.y);
      float rise=clamp(173.-.46*h,27.,193.);
      if(h>253.)rise=186.;
      float y=mix(max(h,base)+rise*(.44+.53*birth.y),base,progress);
      float s=4.7+10.2*birth.w;
      vec3 v=position;
      v.xz*=part>1.5?1.14:.54;
      vec3 offset=vec3(cos(a),0.,sin(a))*reach;
      vec3 q=eventPos.xyz+offset;q.y=y;
      q+=s*v+vec3(.049,0.,.061)*(y-base+v.y*s);
      float attenuation=smoothstep(9.,35.,length(q-cameraPosition));
      float life=smoothstep(0.,.163,alive)*(1.-smoothstep(impact+.02,impact+.52,t));
      edge=mix(vec3(1.47,.506,.059),vec3(.21,1.38,2.16),step(.66,birth.y));
      edge+=vec3(1.71,1.18,.59)*step(part,.5);
      width=part>1.5?(position.x+position.z)/(.074+position.y*.054):0.;
      glow=life*attenuation*(part>1.5?.285*(1.-v.y/2.61):.73);
      gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    }`,
  fragmentShader:`varying vec3 edge;varying float glow,width;
  void main(){float w=1.-smoothstep(.0,1.,abs(width));gl_FragColor=vec4(edge,glow*w*w);}`
 })
 const mesh=new T.Mesh(g,m);mesh.renderOrder=13;mesh.frustumCulled=false;mesh.visible=false;root.add(mesh)
 return (p,t=0)=>{mesh.visible=!!p&&t<4.66;if(mesh.visible)at.set(p.x,p.y,p.z,t)}
}
function dome(root,env,api){
 const life=new T.Vector3(),sphere=new T.Mesh(new T.SphereGeometry(1,api.mobile?56:104,36,0,tau,0,Math.PI*.6),new T.ShaderMaterial({
   ...additive,uniforms:{life:{value:life},foam:env.fields.foam},
   vertexShader:`varying vec3 w;varying vec2 st;
   void main(){st=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec2 st;varying vec3 w;uniform vec3 life;uniform sampler2D foam;
   float arc(float f,float k){return 1./(1.+k*k*f*f);}
   void main(){
     float a=st.x*6.28318,t=life.x,h=w.y;
     float meridian=pow(abs(sin(12.*a+t*.22+.53*cos(h*2.7))),148.);
     float petals=cos(h*12.+1.4*cos(8.*a-.28*t));
     float band=arc(petals,56.)+arc(h-.14,131.)+.47*arc(h-.48,121.);
     float n=texture2D(foam,st*vec2(8.,5.)-.02*t).g;
     float glint=pow(max(0.,sin(a*3.+t*2.2+h*9.)),8.);
     vec3 c=mix(vec3(.123,1.236,1.49),vec3(2.,.27,.069),life.y);
     float flare=(meridian*.37+band*.74)*(.43+.57*glint)+.032+.07*n;
     gl_FragColor=vec4(c,flare*life.z*smoothstep(-.3,.08,h)*(1.-smoothstep(.963,1.,h)));
   }`
 }))
 sphere.position.set(0,338,-31);sphere.scale.set(271,151,263);sphere.frustumCulled=false;sphere.visible=false;sphere.renderOrder=7;root.add(sphere)
 return (t,x,a)=>{sphere.visible=a>.01;life.set(t,x,a)}
}
export function skyJudgement(parent,api,env){
 const root=new T.Group();parent.add(root)
 const sigils=ritual(root,api,env,36),rain=fallingRanks(root,env,api),canopy=dome(root,env,api)
 const sun=solarJudgement(root,api,env,sigils)
 let lead=null,front=null
 const lightning=[]
 function mark(q,r,k=0,archon=null){
   const s=lightning.length>26?lightning.shift():{}
   s.x=q.x;s.y=q.y;s.z=q.z;s.r=r;s.w=k;s.archon=archon;s.t=0;lightning.push(s)
 }
 function judgement(w){
   const {from}=w,t=w.age,x=from.x,z=from.z
   const rise=smooth(t/.51),end=1.-smooth((t-1.15)/1.38)
   const y=from.y>300?380:from.y>=255?256:from.y>164?188:Math.min(from.y,0)
   const h=Math.min(from.y+38,y===188?248:y===0?158:from.y+68)
   const base=from.y+(from.y-y<1?.12:-.34)
   sigils.dial(x,base,z,2.5+rise*4.2,t*2.03,.218*end,0)
   sigils.dial(x,base+.06,z,5+rise*5.9,-t*1.9,.175*end,3,1)
   sigils.shaft(x,base,z,6.3+rise*3.5,4*rise,t,rise*.12*(1.-smooth((t-.83)/.66)),0)
   sigils.dial(x,h,z,16+rise*58,t*.97,rise*.144*end,3,1)
   if(t>.97){
     const a=(1.-smooth((t-2.41)/1.88))*smooth((t-.97)/.31)
     const r=8+Math.min(415,(t-.97)*151)
     sigils.dial(x,y+.76,z,r,t,.35*a,3,1)
   }
 }
 function shield(w,now,p){
   const charge=w.on&&w.remaining
   if(!w.on&&!w.fade){canopy(0,0,0);return}
   const alarm=w.on?smooth(1.57-charge):0
   const opacity=w.on?Math.min(1,w.age*1.8):w.fade
   canopy(now,alarm,opacity)
   sigils.dial(0,462,-44,244,now*.48,.72*opacity,alarm>.5?1:0)
   sigils.dial(0,362,-44,206,-now*.6,.43*opacity,3,1)
   sigils.shaft(0,347,-44,195,103,now*.59,.74*opacity,0)
   if(charge>0&&charge<1.89&&w.near){
     sigils.dial(p.x,p.y+.18,p.z,6.45,charge/1.89,.86,1,2)
     sigils.dial(p.x,p.y+11,p.z,7.1,now*2.2,.8,1)
     sigils.shaft(p.x,p.y-1,p.z,5.55,12.,-now,alarm*.49,1)
   }
 }
 return {root,mark,
   reset(){lead=front=null;lightning.length=0;sigils.clear();rain(null);sun(null);canopy(0,0,0)},
   draw(t,dt,p,waves,ward,band){
     sigils.clear();shield(ward,t,p)
     // Keep the impact legible under repeated input. Damage remains per press.
     // The expanding rain outlives its sword volley. Both stay single-batch.
     const last=waves[waves.length-1]
     // Applied strikes can leave the bounded combat queue before their
     // visual wave ends. Keep their local clocks moving in that case.
     if(lead&&!waves.includes(lead))lead.age+=dt
     if(front&&front!==lead&&!waves.includes(front))front.age+=dt
     if(!lead||lead.age>=1.57||lead.from.distanceToSquared(p)>170*170)lead=last
     if(!front||front.age>=2.85||front.from.distanceToSquared(p)>170*170)front=last
     rain(front?.from,front?.age)
     sun(lead)
     if(lead)judgement(lead)
     for(const f of band)if(f.active&&f.aim&&f.wind>.001){
       const q=f.aim,r=f.range
       const cleave=f.act?.kind==='cleave'
       sigils.dial(q.x,q.y-.87,q.z,r,1.-f.wind,.85,f.boss&&!cleave?2:1,2)
       if(cleave){
         sigils.shaft(q.x,q.y-.92,q.z,r,2.5+f.wind*3,t,.34+.26*f.wind,1)
         sigils.dial(q.x,q.y-.83,q.z,r*1.11,t*1.42,.4*f.wind,3,1)
       }else if(f.boss){
         sigils.shaft(q.x,q.y-1,q.z,r*.98,4.2,t,.21*f.wind,2)
         sigils.dial(f.pos.x,f.pos.y+13.4,f.pos.z,14,t,.25*f.wind,3,1)
       }
     }
     for(let i=lightning.length-1;i>=0;i--){
       const v=lightning[i]
       if((v.t+=dt)>.66){lightning.splice(i,1);continue}
       const s=v.t/.66,fade=1-s*s
       if(v.archon){
         // Keep the redirection ring violet. Impacts vent out along the
         // ground instead of building an opaque column across both actors.
         const wide=v.archon==='rage'||v.archon==='wake'||v.archon==='ash'
         const erupt=wide||v.archon==='nova'
         const y=v.y-(wide?8.16:.95)
         const span=1-(1-s)**3
         const size=v.r*(.24+.86*span)
         const opacity=fade*(wide?.39:erupt?.56:.46)
         sigils.shaft(v.x,y,v.z,size,(wide?4.1:2.7)*(1.-.69*s),s*3,opacity,1)
         sigils.dial(v.x,y+.078,v.z,size*1.12,s*2.8,opacity,3,1)
         if(erupt)sigils.dial(v.x,y+.31,v.z,size*.81,-s*3.5,.32*fade,1,1)
         continue
       }
       sigils.shaft(v.x,v.y-.34,v.z,v.r*(.13+.86*s),13+v.r*5.9,s*6,fade*.79,v.w)
       sigils.dial(v.x,v.y+.14,v.z,v.r*(.53+.67*s),s*4,.8*fade,v.w)
     }
     sigils.show()
   }}
}
