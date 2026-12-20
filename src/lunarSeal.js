import * as T from 'three'

// A single two-colour atlas. The shader can rotate the brass plates against
// one another, rekindle the jade parts, or read just the strokes as a mask.
const cache=[]
export function seal(lite=false){
 const id=+!!lite
 if(cache[id])return cache[id]
 const c=document.createElement('canvas'),n=c.width=c.height=lite?1024:2048
 const g=c.getContext('2d'),tau=Math.PI*2
 g.translate(n/2,n/2);g.scale(n/1024,n/1024)
 g.lineJoin=g.lineCap='round'
 const gold='#ffac37',jade='#37f6ec',white='#fff0b1'
 function path(d,c=gold,w=1.45,fill=false){
   const p=new Path2D(d)
   g.strokeStyle=g.fillStyle=c;g.lineWidth=w
   if(fill)g.fill(p);else g.stroke(p)
 }
 function ring(r,w=1.3,c=gold,l=0,h=tau){
   g.beginPath();g.arc(0,0,r,l,h);g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function dot(x,y,r,c=white){
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill()
 }
 function repeats(k,fn){
   g.save()
   for(let i=0;i<k;i++){g.save();fn(i);g.restore();g.rotate(tau/k)}
   g.restore()
 }
 // The calendrical order is clockwise from the southern meridian.
 const sky='角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸'
 const trigrams=[7,3,5,1,0,4,2,6]
 for(let r of [493,487,469,463,422,416,408,388,344,339,332,303,297,253,235,228,153,146,94,87,73,68,32]){
   ring(r,[487,416,339,228,94,68].includes(r)?3.65:1.3, [469,408,332,297,235,146,87].includes(r)?jade:gold)
 }
 repeats(256,i=>{
   const h=i%16?i%4?5:11:19
   path('M0 -485v'+h,i%16?gold:white,i%4?1.3:2.8)
 })
 g.textAlign='center';g.textBaseline='middle';g.font='600 24px "STKaiti","KaiTi","Songti SC","SimSun",serif'
 repeats(28,i=>{
   g.fillStyle=i%7?white:jade;g.fillText(sky[i],0,-441)
   g.rotate(Math.PI/28)
   path('M0 -465l4 8-4 11-4-11ZM0 -420l4-8-4-11-4 11Z',gold,1.5)
   dot(0,-442,2.3)
   if(i%7===6){
     path('M0 -511L7 -490 0 -474 -7 -490Z',white,1.8)
     path('M0 -508L3 -490 0 -480 -3 -490Z',jade,1,true)
   }
 })
 repeats(64,i=>{
   const h=i^(i>>1)
   for(let j=0;j<6;j++){
     g.fillStyle=i%8?gold:jade
     if(h&1<<j)g.fillRect(-13,-383+j*6.4,26,2.7)
     else{g.fillRect(-13,-383+j*6.4,10,2.7);g.fillRect(3,-383+j*6.4,10,2.7)}
   }
   dot(0,-398,i%4?1.7:3.1)
 })
 repeats(8,i=>{
   const t=trigrams[i]
   for(let j=0;j<3;j++){
     g.fillStyle=white
     if(t&1<<j)g.fillRect(-33,-290+j*12,66,5.9)
     else{g.fillRect(-33,-290+j*12,27,5.9);g.fillRect(6,-290+j*12,27,5.9)}
   }
   path('M0 -331L9 -317 0 -305 -9 -317Z M-12 -317H-81L-87 -309 M12 -317H81L87 -309',jade,2.1)
   dot(0,-317,3.2)
   for(const side of [-1,1]){
     g.save();g.scale(side,1)
     path('M0 -229C18 -190 82 -214 76 -264 Q46 -278 43 -253 Q41 -241 52 -241 C64 -241 62 -256 53 -252 M42 -259Q28 -241 17 -238',gold,2.7)
     path('M0 -223Q29 -192 42 -159L0 -86 Q60 -130 70 -184 Q38 -174 0 -223Z',white,1.8)
     path('M0 -178Q14 -159 0 -103 Q23 -131 24 -162 L0 -202Z',jade,1.8)
     path('M0 -95C0 -112 38 -129 33 -169M25 -150L0 -66',gold,1.2)
     path('M0 -45Q7 -61 24 -65Q13 -43 0 -31',white,2.5)
     g.restore()
   }
   g.rotate(Math.PI/8)
   path('M0 -334L6 -321L0 -271L-6 -321ZM0 -266L10 -230L0 -167L-10 -230Z',gold,2.5)
   path('M0 -253L4 -231L0 -189L-4 -231Z',jade,1,true)
   dot(0,-228,3.2)
 })
 for(const [x,y] of [[-19,-11],[7,-19],[17,3],[4,19],[-16,12]])dot(x,y,2.8)
 path('M-19 -11L7 -19 17 3 4 19 -16 12',jade,1.3)
 // radial constellation marks in the outer gnomon
 repeats(12,i=>{
   const a=i%2?1:-1
   g.scale(a,1)
   path('M-59 -393H-47L-39 -401H-20L-9 -396H14L29 -402H46L58 -397',jade,1.25)
   for(const [x,y] of [[-47,-393],[-20,-401],[14,-396],[46,-402]])dot(x,y,2)
 })
 const tex=new T.CanvasTexture(c);tex.anisotropy=lite?2:8
 cache[id]=tex
 return tex
}
