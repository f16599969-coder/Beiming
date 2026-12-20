import * as T from 'three'
import {scans} from './scans'
import {seal} from './lunarSeal'

const common=`
 attribute vec4 cue;
 varying vec4 sig;
 varying vec2 chart;
 varying float depth;
 void main(){
   chart=uv;sig=cue;
   vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);
   depth=-q.z;gl_Position=projectionMatrix*q;
 }`
const pigment=`
 varying vec4 sig;
 varying vec2 chart;
 varying float depth;
 uniform sampler2D runes,patina;
 uniform float clockSea;
 vec3 colour(float index,float blue){
   if(index<.5)return mix(vec3(2.48,1.27,.354),vec3(.15,1.75,1.85),blue);
   if(index<1.5)return mix(vec3(2.7,.184,.054),vec3(2.94,1.04,.254),blue);
   if(index<2.5)return mix(vec3(.57,.13,2.23),vec3(2.3,.125,.485),blue);
   if(index>3.5)return mix(vec3(.057,.98,1.32),vec3(.31,1.77,1.59),blue);
   return mix(vec3(2.58,1.33,.269),vec3(2.86,2.4,1.59),blue);
 }
 float spike(float r,float sharpness){return 1./(1.+r*r*sharpness*sharpness);}
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 float nearEye(){return smoothstep(.42,2.76,depth);}
`
const circle=pigment+`
 void main(){
   vec2 p=chart*2.-1.;
   float r=length(p);
   if(r>.998)discard;
   float t=sig.x,angle=atan(p.y,p.x);
   float pass=r<.18?-.91:r<.46?.63:r<.67?-.43:r<.81?.22:r<.91?-.3:.16;
   float phase=t*pass;
   vec2 uv=(turn(phase)*p)*.5+.5;
   vec4 line=texture2D(runes,uv);
   vec3 metal=texture2D(patina,p*.56+vec2(.39,.44)).rgb;
   float cool=smoothstep(-.25,.23,line.g-line.r);
   float edge=spike(r-.953,186.)+spike(r-.449,132.)*.56+spike(r-.66,180.)*.37;
   float dots=spike((r-.813)*.8,87.)*pow(max(0.,cos(angle*12.-t*2.2)),8.);
   float light=mix(.52,1.21,smoothstep(-.84,1.,sin(angle*5.+t*3.6+12.*r)));
   float ink=pow(max(line.a,0.),.78)*light;
   float trace=spike(r-.952,18.)*.094;
   float opacity=nearEye()*sig.y;
   float shade=1.;
   if(sig.w>.5)shade=smoothstep(.59,.81,r);
   vec3 c=colour(sig.z,cool)*ink*mix(.69,1.12,metal.r*2.);
   c+=colour(sig.z,.38)*(trace+.45*edge+.84*dots);
   if(sig.w>1.5){
     // Hostile pulses converge at the last safe instant for a blink.
     float left=clamp(t,0.,1.);
     float sweep=spike(r-left*.91,71.);
     c=c*shade+colour(sig.z,.06)*(sweep*.82+.012+(.026+.14*smoothstep(.66,.98,r))*(1.-left));
     shade=1.;
   }
   gl_FragColor=vec4(c,opacity*shade*(1.-smoothstep(.967,.998,r)));
 }`
const column=pigment+`
 void main(){
   float t=sig.x,y=chart.y;
   float x=chart.x+t*.064;
   float a=x*6.283185;
   float side=sin(12.*a+3.2*y+t*1.7);
   float flow=fract(y+.059*sin(9.*a-t)-t*.35);
   vec2 v=vec2(cos(a),sin(a))*(.41+.05*fract(y*2.-.15*t))+.5;
   vec4 glyph=texture2D(runes,v);
   float plinth=spike(y-.028,95.)+spike(y-.941,120.)*.66;
   float w=pow(max(0.,cos(48.*a+2.*y)),42.)*(.29+.31*sin(a*5.-t));
   float silk=pow(max(0.,side),18.)*spike(flow-.5,6.);
   float beam=spike(flow-.24,43.)*.12;
   float mask=smoothstep(.0,.03,y)*(1.-smoothstep(.91,1.,y));
   vec3 color=colour(sig.z,.46+.36*cos(a*4.));
   color*=plinth*.76+w+silk*.52+beam+.022;
   color+=colour(sig.z,1.)*glyph.a*(.37*spike(y-.26,9.)+.4*spike(y-.759,8.));
   gl_FragColor=vec4(color,mask*sig.y*nearEye());
 }`
// One batch per primitive. A city-wide spell costs the same two draws as one seal.
export function ritual(root,api,env,limit=48){
 const o=new T.Object3D(),half=-Math.PI*.5
 function bank(geometry,fragment,name){
   const glyphs=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage)
   geometry.setAttribute('cue',glyphs)
   const m=new T.ShaderMaterial({
     uniforms:{runes:{value:seal(api.mobile)},patina:{value:scans.bronze.map},clockSea:env.fields.clockSea},
     vertexShader:common,fragmentShader:fragment,transparent:true,depthWrite:false,side:T.DoubleSide,
     forceSinglePass:true,blending:T.AdditiveBlending
   })
   const mesh=new T.InstancedMesh(geometry,m,limit)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=16;mesh.name=name;root.add(mesh)
   return {mesh,glyphs}
 }
 const floor=bank(new T.PlaneGeometry(2,2),circle,'太微 · 二十八宿')
 const wall=bank(new T.CylinderGeometry(1,1,1,api.mobile?40:88,1,true).translate(0,.5,0),column,'金篆 · 垂帷')
 function add(slot,x,y,z,w,h,phase,alpha,palette,band,tilt,ry,rz){
   const {mesh,glyphs}=slot
   if(mesh.count>=limit||alpha<.005)return
   o.position.set(x,y,z);o.rotation.set(tilt,ry,rz,'YXZ');o.scale.set(w,h,w)
   o.updateMatrix();mesh.setMatrixAt(mesh.count,o.matrix)
   glyphs.setXYZW(mesh.count++,phase,alpha,palette,band)
 }
 const all=[floor,wall]
 return {
   clear(){for(const {mesh} of all){mesh.count=0;mesh.visible=false}},
   dial(x,y,z,r,time,alpha,palette=0,band=0,tilt=half,yaw=0,spin=0){
     add(floor,x,y,z,r,r,time,alpha,palette,band,tilt,yaw,spin)
   },
   shaft(x,y,z,r,h,time,alpha,palette=0){add(wall,x,y,z,r,h,time,alpha,palette,0,0,0,0)},
   show(){
     for(const {mesh,glyphs} of all)if(mesh.count){
       mesh.visible=true;mesh.instanceMatrix.needsUpdate=glyphs.needsUpdate=true
     }
   }
 }
}
