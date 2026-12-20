import {oldGrove,leafDrift} from './grove'
import * as T from 'three'
const PI=Math.PI,TAU=2*PI,{sin,cos}=Math
function engrave(api){
 const cv=document.createElement('canvas');cv.width=cv.height=api.mobile?1536:3072
 const c=cv.getContext('2d'),r=api.rng
 const gold='#f1b564',dark='#272e32',sand='#907058',aqua='#41747b'
 c.translate(cv.width/2,cv.width/2);c.scale(cv.width/160,cv.height/160)
 function ring(radius,width,col){c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke()}
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 rect(-85,-85,170,170,'#6a6b68')
 for(let j=0;j<4;j++){
  c.rotate(PI/2);rect(-5,0,10,81,'#958d7e')
  for(let s of [-1,1]){
    rect(5*s-.55,0,1.1,80,dark);rect(5*s-.22,0,.44,80,sand)
    rect(5*s-.1,0,.2,80,gold)
    for(let h=0;h<80;h+=.66)rect(5*s-.31,h,.62,.08,dark)
  }
 }
 for(let [d,w,k] of [[14,27,'#b5a798'],[29,.7,dark],[28.75,.12,gold],[29.22,.16,gold],[25,3.8,dark],[25,3.1,aqua],[25,2.82,'#615242'],[26.1,.13,gold],[23.8,.13,gold],[19,.61,dark],[19,.15,gold],[17.5,.1,dark],[12,5,'#4e4842'],[12,4.7,sand],[12,4.4,dark],[10.4,.18,gold],[13.6,.18,gold],[8.5,.86,aqua],[8.5,.12,gold],[3.6,7.1,dark],[6.7,.46,gold],[5.77,.15,sand]])ring(d,w,k)
 for(let j=0;j<128;j++){
  c.rotate(TAU/128)
  rect(-.043,23.9,.086,j%4===0?2.1:.66,gold)
  rect(-.052,26.56,.104,j%2?1:2.4,dark)
  rect(-.03,10.4,.06,3.2,sand)
  if(j%4)continue
  c.strokeStyle=gold;c.lineWidth=.12;c.beginPath();c.moveTo(0,25.94);c.lineTo(-1.58,24.91);c.lineTo(0,24.09);c.lineTo(1.58,24.91);c.closePath();c.stroke()
  c.beginPath();c.moveTo(0,13.6);c.bezierCurveTo(1.4,14.45,1.38,16.7,0,18.7);c.bezierCurveTo(-1.38,16.7,-1.4,14.45,0,13.6)
  c.fillStyle='#75716a';c.fill();c.stroke()
 }
 for(let i=0;i<8;i++){
  c.rotate(TAU/8);rect(-.088,6.2,.176,17.4,dark)
  for(let j=0;j<3;j++){
   rect(-2.2,10.95+j*.89,4.4,.41,gold)
   if((i>>j)&1)rect(-.23,10.9+j*.89,.46,.51,dark)
  }
  c.beginPath();c.moveTo(0,6.51);c.lineTo(-1.34,2.82);c.lineTo(0,0);c.lineTo(1.34,2.82);c.closePath();c.stroke()
 }
 for(let i=0;i<540;i++){
   const x=r()*140-70,y=r()*140-70
   c.beginPath();c.moveTo(x,y)
   for(let j=1;j<11;j++)c.lineTo(x+.23*j+.36*r(),y+sin(x)*.31*j+.26*r())
   c.lineWidth=.014+r()*.066;c.strokeStyle='#0e161887';c.stroke()
 }
 const tex=new T.CanvasTexture(cv);tex.anisotropy=6;return tex
}
export function court(root,api,env,world,open=false){
 if(!open){oldGrove(root,api,env,world);api.trialFloor(root,engrave(api))}
 const current=leafDrift(root,api,env,open)
 const scorchMarks=[],ground=new T.PlaneGeometry(1,1)
 const charTex=document.createElement('canvas');charTex.width=charTex.height=256
 const c=charTex.getContext('2d'),rng=api.rng
 c.translate(128,128)
 let s=c.createRadialGradient(0,0,1,0,0,126)
 s.addColorStop(0,'#0d0803fe');s.addColorStop(.39,'#1d120bb6');s.addColorStop(1,'#20140c00')
 c.fillStyle=s;c.fillRect(-128,-128,256,256)
 for(let i=0;i<54;i++){
   c.rotate(rng()*TAU);c.beginPath();c.moveTo(0,0)
   for(let j=1;j<7;j++)c.lineTo(rng()*10,j*(6+rng()*12))
   c.lineWidth=1+rng()*3;c.strokeStyle=i%5?'#0c090658':'#d74f178c';c.stroke()
 }
 const mark=new T.MeshBasicMaterial({map:new T.CanvasTexture(charTex),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 for(let i=0;i<24;i++){const m=new T.Mesh(ground,mark);m.rotation.x=-PI/2;m.visible=false;root.add(m);scorchMarks.push(m)}
 let slot=0
 return {blast(p){current.set(p.x,p.y,p.z,env.fields.clockSea.value+.82)},scorch(p){
   if(open&&(p.y<-.2||Math.abs(p.x)>201||Math.abs(p.z)>201||world.terrain(p.x,p.z)<-.25))return
   const m=scorchMarks[slot++%24];m.position.set(p.x,.025,p.z);m.visible=true;m.rotation.z=rng()*TAU;m.scale.setScalar(5+rng()*5)
 },reset(){current.w=-100;slot=0;for(const m of scorchMarks)m.visible=false},update(t,dt,p,stage,casting){}}
}

