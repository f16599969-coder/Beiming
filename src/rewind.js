import * as T from 'three'
import {ritual} from './ritual'

// The rings, moving threads and sparks are driven by the very same
// time parameter as the returning floors and roof fragments.
export function timeTide(scene,api,env){
 const group=new T.Group()
 group.name='岁逆 · 檐铃归位';scene.add(group);group.visible=false
 const step={value:0},limit=api.mobile?32:90
 const rite=ritual(group,api,env,api.mobile?15:36)
 const anchors=[]
 function tableau(t){
   rite.clear()
   const ramp=x=>Math.max(0,Math.min(1,x))
   for(let i=0;i<anchors.length;i++){
     const h=anchors[i],{x,y,z,r,high}=h
     const u=ramp((t-h.delay)/(1-h.delay)),s=u*u*(3-2*u)
     const enter=ramp(u/.13),leave=ramp((1-u)/.165)
     const a=enter*leave*(i<2?.57:i<7?.32:.174)
     const breath=.91+.104*enter+.025*Math.sin(15*u)
     const age=5.82*(1-s)+i*.52
     const rise=y+.14+high*s
     rite.dial(x,y+.125,z,r*breath*1.31,age,a*.78,4)
     rite.dial(x,rise,z,r*breath*(1.27-.26*s),-age,a*.81,3,1)
     rite.shaft(x,y,z,r*(1.19-.2*s),Math.max(.6,high*.18+high*s),age,a*.62,4)
     if(i<3){
       const pulse=ramp((u-.68)/.32)
       rite.dial(x,y+high+.24,z,r*(.25+1.12*pulse),-age,.45*Math.sin(pulse*Math.PI),3)
       rite.dial(x,y+.62,z,r*(1.41+.32*s),-age,a*.54,0,1)
     }
   }
   rite.show()
 }
 const rings=new T.InstancedBufferGeometry(),streaks=[]
 for(let i=0;i<192;i++){
   const a=i*Math.PI/96,b=a+.030
   for(const r of [1,1.038]){
     streaks.push(a,r,.94,b,r,.94)
   }
   if(i%2===0)streaks.push(a,1,.87,a,i%16?.965:.87,.78)
 }
 for(let i=0;i<24;i++){
   let a=i*Math.PI/12
   streaks.push(a,1,.44,a,1,-.15)
 }
 // Short arcs of paired gold & jade thread wind around the returning
 // timber. Pack into the same instanced line draw as the arc graduations.
 const turns=api.mobile?3:5,steps=api.mobile?22:36
 for(let k=0;k<turns;k++)for(let strand of [2,3]){
   const theta=k*Math.PI*2/turns
   for(let i=0;i<steps;i++){
     streaks.push(theta,strand,i/steps,theta,strand,(i+1)/steps)
   }
 }
 rings.setAttribute('position',new T.Float32BufferAttribute(streaks,3))
 const events=new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
 const bounds=new T.InstancedBufferAttribute(new Float32Array(limit*2),2)
 rings.setAttribute('event',events);rings.setAttribute('limits',bounds)
 const common={blending:T.AdditiveBlending,transparent:true,depthWrite:false,uniforms:{phase:step}}
 const prefix=`
 uniform float phase;
 varying float opacity;
 varying vec3 hue;
 float ease(float x){return smoothstep(0.,1.,x);}
 `
 const lines=new T.LineSegments(rings,new T.ShaderMaterial({...common,
   vertexShader:prefix+`
   attribute vec4 event;attribute vec2 limits;
   void main(){
     float t=clamp((phase-limits.y)*1.21,0.,1.);
     if(position.y>1.5){
       float v=position.z;
       float k=position.y-2.;
       float tail=smoothstep(.0,.42,v)*(1.-smoothstep(.71,1.,v));
       float u=ease(t+.31*(v-.5));
       float a=position.x+6.97*(1.-u)+.32*tail*cos(v*4.7+t*4.)+.12*k;
       float d=event.w*(1.25-.28*u-.12*sin(6.28*v+t*8.)+.042*k);
       vec3 q=event.xyz+vec3(cos(a)*d,.33+limits.x*u,sin(a)*d);
       vec4 eye=viewMatrix*vec4(q,1.);
       hue=mix(vec3(.065,1.76,2.14),vec3(3.,1.19,.185),k);
       float lead=1.-smoothstep(0.,.08,abs(v-.865));
       opacity=(.39*tail+1.09*lead)*smoothstep(.42,4.,-eye.z)*sin(3.141593*t);
       gl_Position=projectionMatrix*eye;
       return;
     }
     float rad=position.x-3.7*t;
     float r=event.w*position.y*(1.1-.15*t);
     float band=ease(t);
     vec3 q=event.xyz+vec3(cos(rad)*r,band*limits.x+.34-(.94-position.z)*2.55,sin(rad)*r);
     vec4 eye=viewMatrix*vec4(q,1.);
     hue=mix(vec3(.41,1.31,1.41),vec3(2.8,1.48,.43),t);
     opacity=sin(3.14159*t)*max(0.,position.z)*smoothstep(.6,3.,-eye.z)*.53;
     gl_Position=projectionMatrix*eye;
   }`,
   fragmentShader:`varying float opacity;varying vec3 hue;void main(){gl_FragColor=vec4(hue,opacity);}`}))
 const motes=new T.BufferGeometry(),n=api.mobile?34:82,seed=[]
 for(let i=0;i<limit*n;i++)seed.push((i*17.3313)%6.2832,(i*13.7731)%1,(i*.3717)%1)
 const pointEvents=new T.BufferAttribute(new Float32Array(limit*n*4),4)
 motes.setAttribute('position',new T.Float32BufferAttribute(seed,3))
 motes.setAttribute('event',pointEvents)
 const stars=new T.Points(motes,new T.ShaderMaterial({...common,
   vertexShader:prefix+`
   attribute vec4 event;
   void main(){
     float t=ease((phase-position.z*.33)*1.51);
     float a=position.x+4.7*(1.-t)+.42*cos(3.14*t+position.y*6.28);
     vec3 q=event.xyz;
     float r=(.52+.54*position.y)*event.w*(1.+.68*(1.-t));
     q+=vec3(cos(a)*r,(.14+position.z+1.5*position.y)*event.w*t+.23,sin(a)*r);
     vec4 eye=viewMatrix*vec4(q,1.);
     opacity=sin(3.14159*t)*smoothstep(1.,3.,-eye.z)*(.6+.4*cos(46.*t+position.y*46.));
     hue=mix(vec3(.36,1.28,1.51),vec3(3.9,1.76,.36),position.y);
     gl_PointSize=clamp((72.+120.*position.z)/max(.1,-eye.z),1.5,20.);
     gl_Position=projectionMatrix*eye;
   }`,
   fragmentShader:`varying float opacity;varying vec3 hue;void main(){
     vec2 p=gl_PointCoord-.5;
     float f=length(p);
     float flare=pow(max(0.,1.-abs(p.x)*5.),6.)+pow(max(0.,1.-abs(p.y)*8.),8.);
     gl_FragColor=vec4(hue,opacity*((1.-smoothstep(.0,.15,f))+(.26+.55*flare)*(1.-smoothstep(.01,.5,f))));
   }`}))
 for(const o of [lines,stars]){o.frustumCulled=false;o.renderOrder=11;group.add(o)}
 let elapsed=0,shade=0
 function start(){
   if(api.rewinding)return true
   const hits=api.ruin.targets.filter(h=>!h.parent&&(!h.active||h.hp<h.maxHp))
   if(!hits.length&&!api.peaks.status.damaged)return false
   hits.sort((a,b)=>a.center.distanceToSquared(api.camera.position)-b.center.distanceToSquared(api.camera.position))
   let j=0;anchors.length=0
   for(const h of hits){
     if(h.i>0&&h.stack&&!h.stack[h.i-1].active)continue
     let {x,y,z}=h.center,rad=Math.hypot(h.half.x,h.half.z)
     y-=h.half.y
     events.setXYZW(j,x,y,z,rad)
     const top=h.stack?h.stack[h.stack.length-1].top-y:h.half.y*2
     const delay=Math.min(.164,h.center.distanceTo(api.camera.position)*.0011)
     bounds.setXY(j,top,delay)
     if(anchors.length<(api.mobile?6:14)&&!anchors.some(a=>Math.hypot(x-a.x,z-a.z)<Math.max(4,a.r*.74))){
       anchors.push({x,y,z,r:Math.max(2.7,rad),high:top,delay})
     }
     for(let i=0;i<n;i++)pointEvents.setXYZW(j*n+i,x,y,z,rad)
     if(++j>=limit)break
   }
   rings.instanceCount=j;motes.setDrawRange(0,n*j)
   pointEvents.needsUpdate=events.needsUpdate=bounds.needsUpdate=true
   elapsed=shade=step.value=0;group.visible=j>0;api.rewinding=true
   tableau(0);api.ruin.rewind(0);api.peaks.rewind(0)
   return true
 }
 function finish(){
   if(!api.rewinding)return
   api.ruin.reset();api.peaks.reset()
   api.rewinding=false;group.visible=false;env.sun.shadow.needsUpdate=true
 }
 function update(dt){
   if(!api.rewinding)return false
   elapsed+=dt
   if(elapsed>=4.15){finish();return true}
   const f=step.value=elapsed/4.15
   tableau(f);api.peaks.rewind(f);api.ruin.rewind(f)
   if(elapsed>=shade){env.sun.shadow.needsUpdate=true;shade=elapsed+(api.mobile?.23:.125)}
   return false
 }
 return {start,finish,update,get progress(){return api.rewinding?step.value:0}}
}
