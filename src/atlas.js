import {tr} from './enEvents.js'
// Northern Sea chart. Static relief is drawn once. Markers show current positions.
// Small labels are always available on touch screens. A mouse or keyboard
// focus adds the full description under the chart without delaying travel.
const details={
 dragon:['瀑后寻龙','直行穿瀑，叩珠唤龙。右转登悬阶，在听雨亭鸣钟，让金鲤逆流而上。','M2 21h20M5 19V11a7 7 0 1 1 14 0v8M8 15l4-7 4 7-4 4-4-4ZM12 2v3'],
 mirror:['踏水乘风','收剑踏水，靠近金色风环可直上九霄。御剑下降就能潜回倒悬海。','M12 3v13M7 9l5-6 5 6M3 14q5-3 9 1t9-1M3 19q5-3 9 1t9-1'],
 stars:['观星护阵','拨动浑天仪切换昼夜。殿前七星灯可指引龙门。攻击宗门三次触发护山大阵。','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z'],
 home:['沉船商铺','沿街向北可到万鲤广场。破坏商铺会引来沿街居民反击。','M3 10 12 3 21 10M5 11v9h14v-9M10 20v-6h4v6'],
 gate:['昼夜轮转','面朝北御剑穿过天门，夜空与夕照会交替出现。','M12 2v3m0 14v3M2 12h3m14 0h3M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0'],
 cloud:['破云疾飞','疾速御剑冲开云层，继续上升可以进入倒悬海。','M5 16a4 4 0 0 1 0-8 6 6 0 0 1 11 1 4 4 0 1 1 1 7ZM6 20h10'],
 sea:['御剑掀浪','顺着海面向前疾飞，看剑气在身后掀起两道巨浪。','M2 8q4-4 10 0t10 0M2 13q4-4 10 0t10 0M2 18q4-4 10 0t10 0'],
 well:['倒立古城','沿暗道向北下行，走到井沿，低头望向深渊。','M3 5h18L12 20ZM8 9h8l-4 6Z'],
 dock:['悬空古船','登上渡船启动航行，从屋顶上方穿过古城。','M2 14h20l-4 6H6zM11 14V3l8 8h-8M8 7l-3 4h3'],
 fish:['千鲤升空','走近广场中央的鱼泉，唤醒围绕旅人的发光鱼群。','M2 12q7-11 15 0l5-4v8l-5-4Q9 23 2 12ZM7 11h1'],
 bell:['敲钟引鲲','靠近古钟与它互动。钟楼若已倒塌，传送时会重建。','M4 17l2-2V9a6 6 0 0 1 12 0v6l2 2ZM10 20q2 3 4 0'],
 whale:['登鲲寻幼','靠近鲲背即可登上。稍停片刻，听一听远处传来的回应。','M3 5q7-1 9 6 3-6 10-6-1 6-7 8l-3 7-3-7Q3 11 3 5Z'],
 deep:['潮珠珊瑚','唤醒悬浮潮珠，向东游入珊瑚谷，向西寻访沉船。','M12 2Q4 11 5 15a7 7 0 0 0 14 0Q20 11 12 2ZM9 15l2 2'],
 palace:['双印密室','游进金匾下的正门。两侧藏有星晷、潮钟与通往龙珠的线索。','M3 9q6 1 9-6 3 7 9 6l-2 3H5ZM6 13v7m12-7v7m-8 0v-5h4v5M3 21h18'],
 duel:['御剑斗法','直接飞抵古城上空，与六名剑修交锋。留心红阵与瞬身突袭。','M4 4l4 1 12 14m-6-1 5-5M20 4l-4 1L4 19m6-1-5-5'],
 trial:['剑傀试炼','独立演武场。击破三具剑傀唤醒镇山剑尊，再次进入会重置试炼。','M12 2 9 7l2 9h2l2-9ZM6 15l6 2 6-2m-6 2v5']
}
export const stops=[
 ['sea','逐浪海峡',-135,.72,218,-Math.PI/2,0,true,18,88],
 ['gate','昼夜天门',0,61,-104,0,-.01,true,50,25],
 ['cloud','云海长空',0,102,106,0,-.055,true,80,82],
 ['well','归墟深井',0,-11,-73,0,-.33,false,50,40],
 ['dock','云上渡口',-61.4,3.1,0,Math.PI/2,.06,false,22,57],
 ['fish','万鲤广场',0,0,15,0,.12,false,50,58],
 ['bell','鲲鸣钟楼',65,28.8,-6,Math.PI,.14,false,78,57],
 ['home','沉舟古街',0,0,76,0,.252,false,50,77],
 ['whale','寻鲲',0,0,0,0,-.25,true,18,26],
 ['deep','倒悬海',0,187,92,0,.222,true,81,25],
 ['palace','海月宫',0,209,11,0,.008,true,38,9],
 ['trial','问剑台',0,0,35,0,.053,false,18,41],
 ['duel','凌霄剑会',24,103,62,0,.024,true,81,41],
 ['mirror','天镜海面',0,257.4,92,0,.219,true,14,9],
 ['stars','天外星阙',0,385,61,0,.081,true,62,9],
 ['dragon','龙门悬瀑',115,459,-105,0,.358,false,86,9]
]
export function makeAtlas(world,travel,cancel){
 const $=id=>document.getElementById(id),chart=$('chart'),paper=$('relief'),ctx=paper.getContext('2d')
 const w=paper.width,h=paper.height
 let s=1778
 const rng=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
 ctx.fillStyle='#062938';ctx.fillRect(0,0,w,h)
 const project=(x,z)=>[w*(.5+.405*Math.asinh(x/53)/2.02),h*(.555+.422*Math.asinh(z/66)/1.97)]
 for(let j=0;j<300;j++){
  ctx.beginPath();const f=rng(),k=rng()*h
  for(let x=0;x<w;x+=3)ctx.lineTo(x,k+11*Math.sin(.014*x+f*4)+6*Math.sin(.032*x+f*.73)+1.8*Math.sin(.072*x+f*3.1))
  ctx.strokeStyle='rgba(76,183,173,'+(.025+.11*f)+')';ctx.stroke()
 }
 const island=new Path2D()
 for(let i=0;i<=390;i++){let a=i*Math.PI*2/390,r=.405-.058*Math.sin(7*a)+.019*Math.sin(21*a)+rng()*.014
  island.lineTo(w*(.5+Math.cos(a)*r*1.04),h*(.565+Math.sin(a)*r*.873))}
 island.closePath()
 ctx.save();ctx.clip(island);ctx.fillStyle='#174148';ctx.fillRect(0,0,w,h)
 for(let j=0;j<85;j++){
   let x=rng()*w,y=rng()*h,r=30+rng()*100,g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'rgba(118,164,143,.32)');g.addColorStop(1,'rgba(15,64,65,0)')
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let b of world.all){
   if(b.w<1||b.d<1||b.max<1.1||b.min>150)continue
   const [x,y]=project(b.x,b.z),[l,t]=project(b.x-b.w,b.z-b.d),[r,u]=project(b.x+b.w,b.z+b.d)
   ctx.save();ctx.translate(x,y);ctx.rotate(-Math.atan2(b.s,b.c))
   let bw=(r-l)*.75,bh=(u-t)*.75
   ctx.fillStyle='rgba(5,28,33,.54)';ctx.fillRect(-bw/2,-bh/2,bw,bh);ctx.strokeStyle='#bfa3709e';ctx.strokeRect(-bw/2,-bh/2,bw,bh)
   ctx.restore()
 }
 ctx.restore();ctx.strokeStyle='#c7b57895';ctx.lineWidth=1.8;ctx.stroke(island)
 ctx.save();ctx.setLineDash([6,9]);ctx.strokeStyle='#ffe4a785'
 for(let path of [[1,3,5,7],[4,5,6],[0,7,2],[4,8,1,9,6],[9,10],[8,11,4],[9,12,6],[8,13,10,14,15,9]]){
   ctx.beginPath();for(let i of path){let a=stops[i];ctx.lineTo(w*a[8]/100,h*a[9]/100)}ctx.stroke()
 }
 ctx.restore()
 // Ink-wash peripheral mountains, winding roads and compass graduations.
 for(let j=0;j<60;j++){
   const x=rng()*w,y=(rng()>.58?.05:.94)*h+(rng()-.5)*100,a=36+rng()*92
   const wash=ctx.createLinearGradient(x,y-a,x,y+13)
   wash.addColorStop(0,'#7dbaac9c');wash.addColorStop(.55,'#54918a48');wash.addColorStop(1,'#213d4000')
   ctx.beginPath();ctx.moveTo(x-a,y)
   for(let k=-1;k<=1;k+=.05)ctx.lineTo(x+k*a,y-a*(1-Math.sqrt(Math.abs(k)))*(.76+rng()*.22))
   ctx.fillStyle=wash;ctx.fill();ctx.strokeStyle='#a2cdc862';ctx.stroke()
 }
 ctx.save();ctx.translate(w*.5,h*.56)
 for(let i=0;i<144;i++){
   ctx.rotate(Math.PI/72);ctx.fillStyle=i%6?'#f5cc7d58':'#f3d297ab';ctx.fillRect(-1,h*.359,2,i%6?5:14)
 }
 ctx.restore()
 ctx.lineWidth=2.6;ctx.strokeStyle='#f4d4a369'
 for(let r of [.23,.249,.364,.414]){ctx.beginPath();ctx.ellipse(w/2,h*.56,w*r,h*r,0,0,Math.PI*2);ctx.stroke()}
 for(let i=0;i<11000;i++){ctx.fillStyle=rng()>.5?'#f7dfbd12':'#00000014';ctx.fillRect(rng()*w,rng()*h,1.2,1.2)}
 // Compass rose and inked shoreline hatching. The marker remains an
 // independent DOM element so opening the map never redraws the relief.
 function compass(x,y,scale){
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
   for(let j=0;j<16;j++){
     ctx.beginPath();ctx.moveTo(0,-(j%4?j%2?20:36:51));ctx.lineTo(4,-7);ctx.lineTo(0,-2);ctx.lineTo(-4,-7);ctx.closePath()
     ctx.fillStyle=j===0?'#f48a64':j%4?'#dbcb9194':'#f6d998';ctx.fill();ctx.rotate(Math.PI/8)
   }
   for(const r of [6,29,34,45]){ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.strokeStyle='#eedaa088';ctx.lineWidth=1;ctx.stroke()}
   ctx.fillStyle='#f9e4b4';ctx.textAlign='center';ctx.font='bold 20px "Songti SC",SimSun,serif';ctx.fillText(tr('北'),0,-58)
   ctx.restore()
 }
 compass(78,113,1.03)
 const info=$('exploreHint'),label=$('here')
 function showInfo(id){info.textContent=tr(details[id][1])}
 function defaultInfo(){info.textContent=tr('点任一地名瞬移　·　赤色箭头指示当前位置与朝向')}
 const compact=['mirror','palace','stars','dragon','whale','gate','deep','duel','trial','well','dock','bell','sea','fish','home','cloud']
 for(const stop of stops){
   const [id,name]=stop,[intro,infoText,path]=details[id]
   const b=document.createElement('button')
   b.className='port';b.dataset.port=id;b.dataset.name=name
   b.setAttribute('aria-label',tr('瞬移至'+name+'，'+intro))
   b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg><span>'+tr(name)+'<small>'+tr(intro)+'</small></span>'
   b.style.left=stop[8]+'%';b.style.top=stop[9]+'%'
   const cell=compact.indexOf(id)
   b.style.setProperty('--col',(13.1+24.6*(cell%4))+'%')
   b.style.setProperty('--row',(13+24.7*Math.floor(cell/4))+'%')
   b.onfocus=()=>showInfo(id)
   b.onmouseenter=()=>{if(matchMedia('(hover:hover)').matches)showInfo(id)}
   b.onmouseleave=b.onblur=defaultInfo
   b.onclick=()=>travel(stop);chart.appendChild(b)
 }
 $('closeChart').onclick=cancel
 $('atlas').onclick=e=>{if(e.target===$('atlas'))cancel()}
 return (p,yaw,name)=>{
   defaultInfo()
   const [x,y]=project(p.x,p.z),p0=$('pin')
   let px=clamp(x/w*100),py=clamp(y/h*100)
   const alias=['星晷阁','听潮阁','藏龙殿'].includes(name)?'海月宫':name==='鲲背'?'寻鲲':name
   if(name==='问剑台'){px=18;py=41}
   const box=chart.getBoundingClientRect()
   for(const b of chart.querySelectorAll('.port')){
     const rect=b.getBoundingClientRect(),x=box.left+px*box.width/100,y=box.top+py*box.height/100
     if(x>rect.left-9&&x<rect.right+9&&y>rect.top-10&&y<rect.bottom+10)
       px=clamp(((x>rect.left+rect.width*.5?rect.right+12:rect.left-12)-box.left)/box.width*100)
     b.classList.toggle('here',b.dataset.name===alias)
     if(b.dataset.name===alias)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')
   }
   p0.style.cssText='left:'+px+'%;top:'+py+'%;transform:translate(-50%,-50%) rotate('+(-yaw)+'rad)'
   label.textContent=tr('当前位置 · '+name)
 }
}
function clamp(x){return Math.min(97,Math.max(3,x))}

