import * as T from 'three'
const TAU=Math.PI*2
// Lacquer, engraved disks and the gilt silk panels are painted at startup.
function canvas(w,h,paint){
 const paper=document.createElement('canvas');paper.width=w;paper.height=h
 const c=paper.getContext('2d')
 let seed=38843
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 paint(c,w,h,rng)
 const tx=new T.CanvasTexture(paper);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4
 return tx
}
const arc=(c,x,y,r,a=0,b=TAU)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()}
const bar=(c,x,y,u,v)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function border(c,x,y,w,h){
 c.strokeStyle='#ad7742';c.lineWidth=4;c.strokeRect(x,y,w,h)
 c.lineWidth=1.6;c.strokeStyle='#ffdc8b';c.strokeRect(x+9,y+9,w-18,h-18)
 for(let i=0;i<4;i++){
  c.save();c.translate(x+(i%2?w:0),y+(i>=2?h:0));c.scale(i%2?-1:1,i>=2?-1:1)
  c.lineWidth=3;c.strokeRect(17,17,48,48);c.strokeRect(26,26,29,29)
  c.strokeRect(39,8,13,99);c.strokeRect(8,39,99,13);c.restore()
 }
}
function disk(c,x,y,r,tint,mode=0){
 c.save();c.translate(x,y);c.scale(r/300,r/300)
 const g=c.createRadialGradient(0,0,0,0,0,300)
 g.addColorStop(0,'#216176');g.addColorStop(.75,'#102d3a');g.addColorStop(1,'#111923')
 c.fillStyle=g;c.beginPath();c.arc(0,0,300,0,TAU);c.fill()
 for(let a of [22,41,118,174,186,224,229,269,288,298]){
  c.strokeStyle=a===269||a===41?tint:'#d0a458';c.lineWidth=a===288||a===174?5:2;arc(c,0,0,a)
 }
 c.save()
 for(let i=0;i<144;i++){
  c.rotate(TAU/144);c.lineWidth=i%6?2:4;c.strokeStyle=i%12?'#d7ac62':tint
  bar(c,0,270,0,i%12?i%3?277:284:290)
  if(i%12===0){
    c.strokeRect(-14,237,28,22);bar(c,-10,248,10,248)
    c.save();c.translate(0,206);c.rotate(Math.PI/4);c.fillStyle=tint;c.fillRect(-7,-7,14,14);c.restore()
  }
  if(i%6===0){
   c.save();c.rotate(TAU/48)
   c.beginPath();c.moveTo(0,44);c.quadraticCurveTo(-50,105,0,171);c.quadraticCurveTo(50,105,0,44);c.stroke();c.restore()
  }
 }
 c.restore()
 c.fillStyle='#102735';c.beginPath();c.arc(0,0,106,0,TAU);c.fill()
 c.strokeStyle=tint;c.lineWidth=4;arc(c,0,0,107)
 c.fillStyle=tint
 if(mode===1){
   const pts=[[-72,-22],[-52,9],[-15,1],[11,-25],[34,-48],[63,-19],[41,12],[11,-25]]
   c.strokeStyle='#ffdda8';c.lineWidth=2
   pts.forEach(([u,v],i)=>{if(i)bar(c,...pts[i-1],u,v);c.beginPath();c.arc(u,v,6,0,TAU);c.fill()})
   for(let i=0;i<20;i++)c.fillRect(73*Math.cos(i*3.52),69*Math.sin(i*3.52),3,3)
 }else if(mode===2){
   for(let i=-2;i<=2;i++){
    c.beginPath();c.moveTo(-74,15*i);c.bezierCurveTo(-9,15*i-50,13,15*i+50,74,15*i);c.stroke()
   }
 }else{
  c.beginPath();c.arc(0,0,76,0,TAU);c.fill()
  c.fillStyle='#134460';c.beginPath();c.arc(23,-15,59,0,TAU);c.fill()
  for(let i=0;i<8;i++){c.rotate(TAU/8);c.fillStyle='#ffdf9c';c.fillRect(0,87,5,5)}
 }
 c.restore()
}
export function palaceArts(){
 const panels=[0,1,2].map(i=>canvas(768,896,(c,w,h,rng)=>{
   c.fillStyle='#1e1218';c.fillRect(0,0,w,h)
   for(let n=0;n<12;n++){
     c.fillStyle=n%2?'#6e2321':'#682020';c.fillRect(n*64,0,63,h)
     c.fillStyle='#370e14';c.fillRect(n*64+59,0,3,h)
     c.fillStyle='#a64623';c.fillRect(n*64+4,0,2,h)
   }
   for(let n=0;n<4300;n++){c.fillStyle=rng()<.48?'#ffc96a0e':'#130c1e0e';c.fillRect(rng()*w,rng()*h,1+3*rng(),rng()*111)}
   border(c,12,12,w-24,h-24)
   for(let n=0;n<13;n++){
    c.strokeStyle='#c9894480';c.lineWidth=2
    for(let p=0;p<7;p++)arc(c,24+n*60,797,7*p,Math.PI,TAU)
   }
   disk(c,w/2,h*.47,304,i===1?'#adfaff':i===2?'#ffbb64':'#fff2aa',i)
   for(let j=0;j<=8;j++)for(let v of [52,h-52]){
    c.fillStyle='#dfb678';c.beginPath();c.arc(132+63*j,v,7,0,TAU);c.fill()
   }
   c.fillStyle='#592214';c.fillRect(w/2-2,0,4,h)
 }))
 const carpet=canvas(1024,1024,(c,w,h)=>{
    disk(c,512,512,503,'#66f1e2')
 })
 const plaque=msg=>canvas(640,190,(c,w,h)=>{
   c.fillStyle='#111b22';c.fillRect(0,0,w,h)
   c.save();c.scale(1,.63);border(c,6,8,w-12,h/.63-16);c.restore()
   c.shadowColor='#ea8a36';c.shadowBlur=11;c.fillStyle='#ffe2a1';c.font='bold 105px KaiTi,STKaiti,serif';c.textAlign='center';c.textBaseline='middle'
   c.fillText(msg,320,102,456)
 })
 const textile=canvas(256,1024,(c,w,h,rng)=>{
  const g=c.createLinearGradient(0,0,w,0)
  for(let j=0;j<=16;j++)g.addColorStop(j/16,j%2?'#8c1b19':'#b8321d')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.save();c.scale(.51,1);border(c,12,6,478,h-12);c.restore()
  for(let i=0;i<6;i++)disk(c,128,117+158*i,65,'#ffe0a0',i%3)
  for(let i=0;i<660;i++){c.fillStyle='#26040911';c.fillRect(w*rng(),0,1,h)}
 })
 const glow=canvas(128,128,(c)=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   for(let [r,a] of [[0,1],[.12,.62],[.38,.24],[.71,.054],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 return {panels,carpet,plaque,textile,glow}
}

