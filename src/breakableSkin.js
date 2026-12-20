import * as T from 'three'
import {palaceArts} from './lacquer'
const {PI,sin,cos,abs}=Math

function paint(w,h,fn){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 fn(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.anisotropy=4
 return tex
}
function roof(peak,mobile,worn=false){
 const p=[],uv=[],ix=[],n=mobile?10:16,m=mobile?4:6
 for(let j=-2;j<=m;j++){
  const t=Math.max(0,j/m),r=j===-2?.315:.5-(peak?.496:.228)*t
  for(let i=0;i<=n;i++){
   const u=i*2/n-1
   const y=j===-2?-.18:.47*t+.53*t*t+.252*u**4*(1-t)**2-(j<0?.086:0)
   p.push(r*u,y,r)
   uv.push(u*r+.5,j<0?.018:.992*t+.001)
   const k=(j+2)*(n+1)+i
   if(worn&&j<(i>=n*.43&&i<=n*.56?2:i>=n*.3&&i<=n*.72?1:-2))continue
   if(i<n&&j<m)ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(ix);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals();return geo
}
function finial(){
 const s=new T.Shape()
 s.moveTo(-.44,0);s.lineTo(.23,0);s.bezierCurveTo(.69,.43,.2,.64,.45,1.34)
 s.bezierCurveTo(.2,1.22,-.18,1.04,-.34,1.13)
 s.lineTo(.015,.65);s.lineTo(-.298,.789);s.lineTo(-.12,.37);s.lineTo(-.476,.48)
 s.lineTo(-.289,.21);s.lineTo(-.5,.14)
 s.closePath()
 return new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,curveSegments:3}).translate(0,0,-.08)
}
// The weathered finish is part of the existing surface shader. A stress
// channel per instance drives scorch marks and the lattice light dying out.
function ageSurfaces(kit,map,stain){
 for(const m of [kit.panel,kit.lattice,kit.wood,kit.tile,kit.ruin]){
   m.userData.scorch=true
   m.customProgramCacheKey=()=>'broken-lacquer-v1'
   m.onBeforeCompile=shader=>{
     shader.uniforms.cracks={value:map};shader.uniforms.stain={value:stain}
     shader.vertexShader='attribute float ruinStress; varying float fracture;varying vec2 wearUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       fracture=ruinStress;
       vec3 surface=(instanceMatrix*vec4(position,1.)).xyz;
       wearUV=vec2(surface.x+.78*surface.z,surface.y+.214*surface.x+.31*surface.z);
     `)
     shader.fragmentShader='varying float fracture;varying vec2 wearUV;uniform sampler2D cracks,stain;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       #ifdef USE_INSTANCING_COLOR
         outgoingLight-=totalEmissiveRadiance*(1.-min(1.,vColor.r*.74));
       #endif
       vec2 erosion=vec2(texture2D(stain,wearUV*.17).r,texture2D(stain,wearUV*vec2(.875,.451)).g);
       float salt=smoothstep(.572,.67,erosion.x*.72+erosion.y*.28);
       outgoingLight*=clamp(.17+.86*erosion.x+.68*erosion.y,.33,1.38);
       outgoingLight=mix(outgoingLight,vec3(.162,.129,.088),salt*.36);
       if(fracture>.01){
         vec2 scar=texture2D(cracks,vMapUv).rg;
         float charring=fracture*(.32+scar.x*1.12);
         outgoingLight*=1.-min(.97,charring);
         outgoingLight+=max(scar.g-.47,0.)*vec3(1.37,.22,.014)*min(1.,fracture*2.);
       }
       #include <opaque_fragment>
     `)
   }
 }
}
export function templeKit(mobile){
 let seed=92312
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const wear=(c,w,h,strokes,l)=>{
   for(let i=0;i<strokes;i++){
     c.fillStyle=r()<.44?'#00081830':'#ffefb91b'
     c.fillRect(w*r(),h*r(),.55+r()*2,.5+l*r()**3)
   }
 }
 const tile=paint(1024,512,(c,w,h)=>{
  for(let x=0;x<w;x+=24){
   const g=c.createLinearGradient(x,0,x+24,0)
   ;['#13212a','#465c62','#536766','#172b35','#385463','#98a999','#27414a'].forEach((v,i)=>g.addColorStop(i/6,v))
   c.fillStyle=g;c.fillRect(x,0,24,h)
   for(let y=0;y<h;y+=28){
    c.fillStyle='rgba(13,16,23,'+r()*.34+')';c.fillRect(x,y,24,28)
    c.fillStyle='#100e1b';c.fillRect(x,y,24,2);c.fillStyle='#e9d39477';c.fillRect(x,y+25,24,2)
   }
   c.strokeStyle='#ecc374';c.lineWidth=2;c.beginPath();c.arc(x+12,500,8,0,PI*2);c.stroke()
  }
  wear(c,w,h,10600,5)
 })
 const timber=paint(256,768,(c,w,h)=>{
   c.fillStyle='#d3bda9';c.fillRect(0,0,w,h)
   for(let i=0;i<400;i++){
    c.strokeStyle=i%3?'#44251923':'#ffebb951'
    c.lineWidth=r()*2.9
    const x=r()*w,y=r()*h
    c.beginPath();c.moveTo(x,y-370);c.bezierCurveTo(x+5,y-176,x-10,y,x+r()*7,y+410);c.stroke()
   }
   wear(c,w,h,3100,68)
 })
 const stone=paint(512,256,(c,w,h)=>{
   c.fillStyle='#4b4843';c.fillRect(0,0,w,h)
   for(let j=0;j<4;j++)for(let i=-1;i<4;i++){
     const u=i*128+j%2*64
     c.fillStyle=['#b3a991','#ada08e','#938f85','#797975'][Math.floor(r()*4)]
     c.fillRect(u+1,j*64+1,125,62)
     c.fillStyle='#ffedb981';c.fillRect(u+1,j*64+1,126,3)
   }
   wear(c,w,h,10600,3)
 })
 const screen=paint(512,640,(c,w,h)=>{
   c.fillStyle='#2b1718';c.fillRect(0,0,w,h)
   for(let j=0;j<4;j++){
     const x=j*128
     const g=c.createRadialGradient(x+54,302,0,x+54,302,270)
     g.addColorStop(0,j===1||j===2?'#ffda81':'#d98740')
     g.addColorStop(.6,'#b74818');g.addColorStop(1,'#371a1a')
     c.fillStyle=g;c.fillRect(x+9,76,110,394)
     c.save()
     c.beginPath();c.rect(x+9,76,110,394);c.clip();c.lineWidth=4;c.strokeStyle='#361516'
     for(let y=101;y<482;y+=54){
       for(let u=10;u<130;u+=36){
         c.beginPath();c.moveTo(x+u-18,y);c.lineTo(x+u,y-14);c.lineTo(x+u+18,y)
         c.lineTo(x+u,y+14);c.closePath();c.moveTo(x+u,y+14);c.lineTo(x+u,y+40);c.stroke()
       }
     }
     c.restore()
     c.strokeStyle='#b68142';c.lineWidth=2
     for(let k of [4,8,13]){
       c.strokeRect(x+k,63+k,128-2*k,418-2*k)
       c.strokeRect(x+k,481+k,128-2*k,134-2*k)
     }
     for(let y of [38,548])for(let j=0;j<4;j++){
       c.beginPath();c.arc(x+64,y,9+j*5,0,PI*2);c.stroke()
     }
   }
   wear(c,w,h,12700,10)
 })
 const m=(map,props={})=>new T.MeshStandardMaterial({map,roughness:.79,...props})
 const arts=palaceArts()
 const patina=paint(512,512,(c,w,h)=>{
   const a=document.createElement('canvas'),b=a.getContext('2d')
   c.fillStyle='#7c7c7c';c.fillRect(0,0,w,h)
   for(let n of [8,16,64,128,512]){
     a.width=a.height=n
     const image=b.createImageData(n,n)
     for(let i=0;i<image.data.length;i+=4){
       const v=r()*255
       image.data.set([v,v,v,255],i)
     }
     b.putImageData(image,0,0)
     c.globalAlpha=n===8?.91:.36;c.drawImage(a,0,0,w,h)
   }
 })
 patina.colorSpace=T.NoColorSpace
 // Torn waxed paper exposes dark recesses and the last fragments of the lattice.
 const ruin=paint(512,640,(c,w,h)=>{
   c.drawImage(screen.image,0,0)
   for(let i=0;i<58;i++){
     const x=1+r()*487,y=13+r()*617
     c.fillStyle=i%2?'#13191e4c':'#22181457';c.fillRect(x,y,1+r()*18,20+r()*138)
   }
   for(let [x,y,radius] of [[61,251,47],[190,167,41],[191,338,67],[318,286,79],[450,341,38],[451,169,31]]){
     c.beginPath()
     for(let a=0;a<PI*2;a+=.145){
       const t=radius*(.59+.42*r())
       c.lineTo(x+t*cos(a),y+1.27*t*sin(a))
     }
     c.closePath()
     c.strokeStyle='#1c1515';c.lineWidth=14;c.stroke()
     c.strokeStyle='#804c2e';c.lineWidth=5;c.stroke()
     c.globalCompositeOperation='destination-out';c.fill()
     c.globalCompositeOperation='source-over'
     c.strokeStyle='#1e1214';c.lineWidth=5
     for(let j=0;j<3;j++){
       const u=x+(r()-.5)*radius
       c.beginPath();c.moveTo(u,y-radius*1.22);c.lineTo(u+r()*7,y-(r()-.26)*radius);c.stroke()
     }
   }
   c.fillStyle='#210f0a';for(let j=0;j<3;j++)c.fillRect(124+j*128,0,8,h)
 })
 const ribbons=new T.PlaneGeometry(1,1,6,14).translate(0,-.5,0)
 const fabric=ribbons.attributes.position
 for(let i=0;i<fabric.count;i++){
   const x=fabric.getX(i),y=fabric.getY(i)
   fabric.setXYZ(i,x*(1+y*.24),y+(y===-1?(i%2?.09:.017)*r():0),.092*cos(x*21))
 }
 ribbons.computeVertexNormals()
 const tick={value:0}
 const banner=m(arts.textile,{side:T.DoubleSide,emissiveMap:arts.textile,emissive:0xff350a,emissiveIntensity:.49})
 banner.customProgramCacheKey=()=>'vermillion-battle-standard'
 banner.onBeforeCompile=shader=>{
   shader.uniforms.flagTime=tick
   shader.vertexShader='uniform float flagTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float v=-position.y;
      float fade=clamp(instanceMatrix[1].y*.528,0.,1.);
      float a=flagTime*3.53-v*7.53+dot(instanceMatrix[3].xz,vec2(.162,.318));
      transformed.z+=fade*v*(.47+.28*sin(a)+.145*sin(a*1.71));
      transformed.y+=fade*v*v*(.094+.085*cos(a*.83)+.062*cos(position.x*9.));
      transformed.x+=fade*v*(.57+.487*sin(a*.67)+.22*cos(a*1.21));
   `)
 }

 const scars=paint(512,512,(c,w,h)=>{
   const g=c.createRadialGradient(235,267,0,245,259,288)
   g.addColorStop(0,'#fc0500');g.addColorStop(.34,'#ad0000');g.addColorStop(.69,'#360000');g.addColorStop(1,'#000')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<34;i++){
     let x=248+(r()-.5)*72,y=248+(r()-.5)*62,a=i*2.4
     for(let j=0;j<19;j++){
       const u=x+(10+r()*14)*cos(a),v=y+(10+r()*14)*sin(a)
       c.strokeStyle='#230000';c.lineWidth=11-j*.48
       c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
       c.lineWidth=2.6-j*.108;c.strokeStyle=r()>.18?'#ffcf00':'#ee6400';c.stroke()
       x=u;y=v;a+=(r()-.5)*1.37
     }
   }
 })
 const signs=['镇岳殿','望云阁','归元堂','听风院','星河楼'].map(name=>{
   const tx=arts.plaque(name)
   return m(tx,{emissiveMap:tx,emissive:0xffbc40,emissiveIntensity:.65})
 })
 const kit={
   tick,banner,ribbons,
   ruin:m(ruin,{alphaTest:.55,emissiveMap:ruin,emissive:0xf59a4e,emissiveIntensity:.33}),
   chipped:roof(false,mobile,true),broken:roof(true,mobile,true),
   cube:new T.BoxGeometry(),pole:new T.CylinderGeometry(.5,.5,1,mobile?6:8),
   band:new T.CylinderGeometry(.5,.5,1,mobile?6:8,1,true),
   plane:new T.PlaneGeometry(), globe:new T.SphereGeometry(.5,8,5),
   roof:roof(false,mobile),spire:roof(true,mobile),ridge:finial(),
   plain:m(null),wood:m(timber,{bumpMap:timber,bumpScale:.011}),
   gilt:m(timber,{metalness:.49,roughness:.4}),
   granite:m(stone,{bumpMap:stone,bumpScale:.019}),
   lamp:new T.MeshBasicMaterial({color:new T.Color(2.93,.611,.082)}),
   jade:new T.MeshBasicMaterial({color:new T.Color(.13,2.28,1.76)}),
   tile:m(tile,{side:T.DoubleSide,bumpMap:tile,bumpScale:.037,roughness:.54}),
   silk:m(arts.textile,{side:T.DoubleSide}),
   panel:m(arts.panels[1],{emissiveMap:arts.panels[1],emissive:0xff9639,emissiveIntensity:.32}),
   signs,
   lattice:m(screen,{emissiveMap:screen,emissive:0xffbe72,emissiveIntensity:.73}),
 }
 ageSurfaces(kit,scars,patina)
 return kit
}
