import * as T from 'three';
import {scans,grain} from './scans'
import {buildQuarters} from './quarters';

// 檐下海市 · Architectural kit. Shared maps are painted here at startup.
const PI = Math.PI, TAU = PI*2, H = PI/2;
const sin = Math.sin, cos = Math.cos;
function surfaces(random) {
  function paint(w,h,fn) {
    let canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
    const c=canvas.getContext('2d');
    fn(c,w,h);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace; tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.anisotropy=4;
    return tex;
  }
  function fleck(c,w,h,count=3500,l=2) {
    for(let i=0;i<count;i++){
      c.fillStyle=random()>.34?'rgba(18,15,11,.18)':'rgba(255,223,173,.19)';
      c.fillRect(random()*w,random()*h,.3+random()*l,random()*3+.35);
    }
  }
  function gradient(c,x,y,w,h,stops,vertical=false) {
    let g=c.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    c.fillStyle=g; c.fillRect(x,y,w,h);
  }
  function frames(c,w,h,p,color,l=3){
    c.strokeStyle=color; c.lineWidth=l;
    c.strokeRect(p,p,w-2*p,h-2*p);
  }
  function coin(c,x,y,r,color) {
    c.save(); c.translate(x,y); c.strokeStyle=color;
    for(const rr of [1,.93,.7]) {
      c.lineWidth=rr*r*.028; c.beginPath(); c.arc(0,0,r*rr,0,TAU);c.stroke();
    }
    c.lineWidth=r*.04;
    for(let i=0;i<6;i++) {
      c.rotate(PI/3); c.beginPath(); c.moveTo(0,0);
      c.bezierCurveTo(-r*.8,-r*.63,r*.8,-r*.63,0,0);c.stroke();
    }
    c.restore();
  }
  function label(c,t,x,y,size,color){
    c.textAlign='center'; c.textBaseline='middle';
    c.font='bold '+size+'px KaiTi, STKaiti, FangSong, serif';
    c.fillStyle=color; c.fillText(t,x,y);
  }
  // Multi-scale salt deposits, wind abrasion and water stains. The same noise
  // field becomes a height/roughness cue on lacquer, stone and roof tiles.
  const erosion=paint(512,512,(c,w,h)=>{
    const cv=document.createElement('canvas'),a=cv.getContext('2d');
    c.fillStyle='#787878'; c.fillRect(0,0,w,h);
    for(let i=3;i<=9;i++){
      const n=2**i;cv.width=cv.height=n;
      const raw=a.createImageData(n,n);
      for(let j=0;j<n*n;j++){
        let r=random();r=Math.round(255*(r<.11?0:r>.91?1:r));
        raw.data.set([r,r,r,255],j*4);
      }
      a.putImageData(raw,0,0);c.globalAlpha=i===3?.92:.203;
      c.drawImage(cv,0,0,w,h);
    }
    c.globalAlpha=1;
    const raw=c.getImageData(0,0,w,h);
    for(let j=0;j<raw.data.length;j+=4){
      const v=(raw.data[j]-125)*1.97+119;
      raw.data[j]=raw.data[j+1]=raw.data[j+2]=v;
    }
    c.putImageData(raw,0,0);
  });
  erosion.colorSpace=T.NoColorSpace;
  function age(c,w,h,amount=.45){
    c.save();c.globalCompositeOperation='overlay';c.globalAlpha=amount;
    c.drawImage(erosion.image,0,0,w,h);
    c.drawImage(erosion.image,-w*.35,-h*.28,w*1.54,h*2);
    c.restore();
  }
  const wood=scans.timber.map,brick=scans.ashlar.map,tile=scans.tile.map
  const facade=paint(2048,1024,(c,w,h)=>{
    c.save();c.scale(2,2);
    c.fillStyle='#271712'; c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      let x=i*128;
      gradient(c,x+4,4,120,504,['#130c0a','#99613d','#351f18','#673c2d','#160d0b']);
      for(let j=0;j<2;j++){
        const u=x+7+58*j;
        let halo=c.createRadialGradient(u+24,242,0,u+30,249,172);
        const dim=i===5;
        halo.addColorStop(0,dim?'#b07b52':'#ffdc8f');
        halo.addColorStop(.56,dim?'#895f42':'#d68b42');
        halo.addColorStop(.84,'#543827');halo.addColorStop(1,'#241611');
        c.fillStyle=halo;c.fillRect(u,43,54,286);
        c.fillStyle='#42261ac7';c.lineWidth=2;
        for(let l=0;l<7;l++){
          let v=54+l*39;
          c.save(); c.beginPath();c.rect(u,44,54,284);c.clip();
          for(let k=0;k<=2;k++){
            c.beginPath();
            c.moveTo(u+27*k-13.5,v);c.lineTo(u+27*k,v-13.5);
            c.lineTo(u+27*k+13.5,v);c.lineTo(u+27*k,v+13.5);c.closePath();
            c.moveTo(u+27*k,v+13.5);c.lineTo(u+27*k,v+25.5);
            c.strokeStyle='#341b10';c.stroke();
          }
          c.restore();
        }
        for(let line of [5,49])c.fillRect(u+line-1,44,2,284);
        for(let line of [63,71,289,299])c.fillRect(u,line,54,3);
        for(let line of [0,3]){c.strokeStyle=line?'#412819':'#966042'; c.strokeRect(u+line,43+line,54-2*line,286-2*line);}
        gradient(c,u,344,54,152,['#100c09','#492c20','#251811'],true);
        c.strokeStyle='#9d6545';c.strokeRect(u+4,350,47,137);
        coin(c,u+27,390,17,'#ac804b');
        for(let side of [-1,1]){
          c.beginPath();c.moveTo(u+27,407);c.bezierCurveTo(u+27+side*31,431,u+27-side*15,441,u+27,465);c.stroke();
        }
      }
      for(let y of [29,333,338,499]){c.fillStyle='#b89964';c.fillRect(x+4,y,120,1.2);}
    }
    c.restore();
    gradient(c,0,0,w,h,['#160c0afa','#150b0522','#13090400','#0b070500','#0e0803d9'],true);
    age(c,w,h,.5);fleck(c,w,h,30000);
  });
  const paintwork=paint(1024,128,(c,w,h)=>{
    gradient(c,0,0,w,h,['#120d0d','#42412e','#367373','#254844','#1b3436','#652b20','#2a1714'],true);
    for(let j=0;j<4;j++){
      let x=128+j*256;
      c.fillStyle='#821f14';c.beginPath();c.arc(x,64,42,0,TAU);c.fill();
      coin(c,x,64,46,'#f0c37b');
      for(let d of [-1,1])for(let t of [-1,1]){
        c.beginPath(); c.moveTo(x+43*d,64);c.bezierCurveTo(x+140*d,64+64*t,x+140*d,64-50*t,x+77*d,64);
        c.strokeStyle='#cfac63';c.lineWidth=4;c.stroke();
        c.strokeStyle='#d6e3ca';c.lineWidth=2;c.beginPath();c.arc(x+98*d,64+12*t,8,0,TAU);c.stroke();
      }
    }
    for(let y of [6,12,115,121]){c.fillStyle='#ddaf63';c.fillRect(0,y,w,2);}
    age(c,w,h,.79);fleck(c,w,h,8500,3);
  });
  const render=scans.wall.map
  const lantern=paint(512,512,(c,w,h)=>{
    gradient(c,0,0,w,h,['#8d2715','#e94615','#ffaf49','#ff9631','#f23b12','#801701'],true);
    for(let x=0;x<w;x+=32) {
      c.fillStyle='#6f170687'; c.fillRect(x,0,3,h);
    }
    for(let y=0;y<h;y+=12){ c.fillStyle='#990d0047'; c.fillRect(0,y,w,3); }
    for(let y of [52,60,72,440,452,460]){c.fillStyle='#ffcd69'; c.fillRect(0,y,w,4);}
    for(let x=128;x<512;x+=256){coin(c,x,256,96,'#b23e0d');coin(c,x,256,91,'#ffdb79');}
    fleck(c,w,h,5000);
  });
  const signs=paint(1024,1024,(c,w,h)=>{
    for(const t of ['潮生阁','听澜客栈','浮生记','云水坊','望潮楼','山海行','长风酒肆','归帆']){
      c.fillStyle='#3f1c12'; c.fillRect(0,0,w,128);
      gradient(c,10,7,w-20,114,['#0e151a','#263639','#121c20'],true);
      c.save();c.scale(2,1);
      for(let p of [10,15]) frames(c,512,128,p,'#d1a162',1.6);
      c.restore(); coin(c,90,64,35,'#c99551');coin(c,934,64,35,'#c99551');
      const len=t.length;
      [...t].forEach((a,i)=>{let x=512+(i-(len-1)/2)*157;
        label(c,a,x+3,71,95,'#130e0c');label(c,a,x,67,95,'#ffe1a0');
      });
      c.translate(0,128);
    }
    c.resetTransform();age(c,w,h,.58);fleck(c,w,h,30000);
  });
  const silk=paint(256,1024,(c,w,h)=>{
    gradient(c,0,0,w,h,['#701610','#ad1c12','#e43c17','#bb2116','#7a1510']);
    for(let p of [7,14,22]) frames(c,w,h,p,'#e4ae55',p===14?5:2);
    coin(c,128,185,83,'#ffd684'); coin(c,128,867,53,'#ffa556');
    label(c,'雲',128,432,166,'#ffe1a3');label(c,'海',128,620,166,'#ffd580');
    for(let i=0;i<10;i++) {
      c.beginPath(); c.arc(128,1160,190+i*9,PI,TAU);c.strokeStyle='#efa34d';c.lineWidth=3;c.stroke();
    }
    for(let i=0;i<w;i+=3){c.fillStyle='#54160c3a';c.fillRect(i,0,1,h);}
    age(c,w,h,.54);fleck(c,w,h,12000,4);
  });
  const shadow=paint(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffffb0');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const grass=paint(256,256,(c,w,h)=>{
    for(let i=0;i<127;i++){
      const x=123+(random()-.5)*168,y=248-random()**1.9*201,dx=(x-128)*.68+63*(random()-.5);
      const k=58+random()*80;
      c.fillStyle='rgb('+k*.89+','+k+','+k*.52+')';
      c.beginPath();c.moveTo(x,260);c.quadraticCurveTo(x+dx*.27,y-11,x+dx,y);
      c.quadraticCurveTo(x+dx*.41,y-5,x+4+random()*4,260);c.fill();
      if(i%4===0){
        c.fillStyle='#cbab61';c.beginPath();c.ellipse(x+dx,y,1.77,7,dx/75,0,TAU);c.fill();
      }
    }
  });
  const straw=paint(256,256,(c,w,h)=>{
    c.fillStyle='#462b1b';c.fillRect(0,0,w,h);
    for(let i=0;i<16;i++)for(let j=0;j<32;j++){
      const v=(i+j)%2===0;
      gradient(c,i*16,j*8,16,8,['#41200e','#c1a078',v?'#e6bd84':'#aa7443','#582e19'],v);
    }
    age(c,w,h,.74);
  });
  return {wood,tile,facade,lantern,signs,silk,shadow,brick,erosion,paintwork,render,grass,straw};
}

// Hip roofs with a concave profile, horn-shaped corners and a returned underside.
export function roofMesh(n,k,temple=false) {
  let p=[],uv=[],ix=[],profile=[];
  for(let s=0;s<4;s++){
    const si=sin(s*H),co=cos(s*H),start=p.length/3;
    for(let j=-2;j<=k;j++) {
      const t=Math.max(0,j/k),rx=.5-(temple?.495:.194)*t,rz=.5-.495*t;
      for(let i=0;i<=n;i++) {
        const u=i*2/n-1, edge=Math.pow(Math.abs(u),4);
        let x=(s%2?rz:rx)*u,z=s%2?rx:rz;
        let y=.44*t+.56*t*t+.295*edge*Math.pow(1-t,2)+.08*edge*t;
        if(j<0) { y-=.068; if(j===-2){x*=.07;z*=.07;y=-.13;} }
        p.push(x*co+z*si,y,z*co-x*si);
        uv.push((x+.5)*(s%2?1.5:2),j<0?.008:.001+t*.997);
        profile.push(u,j<0?-.15:t)
        let id=start+(j+2)*(n+1)+i;
        if(i<n && j<k)ix.push(id,id+1,id+n+1,id+1,id+n+2,id+n+1);
      }
    }
  }
  let g=new T.BufferGeometry();
  g.setIndex(ix); g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('roofProfile',new T.Float32BufferAttribute(profile,2));
  g.computeVertexNormals();return g;
}
function instancePlane(base,i){
  const g=base.clone(), uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setY(j,(7-i+uv.getY(j))/8);
  return g;
}
// Curved chiwen finial, with an open mouth and a split fin.
function ridgeBeast(){
  const s=new T.Shape();
  s.moveTo(-.58,-.08);s.lineTo(.35,-.08);s.bezierCurveTo(.13,.29,.59,.34,.55,1.16);
  s.bezierCurveTo(.37,.76,.12,.96,-.137,1.3);
  s.bezierCurveTo(-.091,1.02,.34,.66,.25,.62);
  s.lineTo(-.08,.766);s.lineTo(.017,.495);s.lineTo(-.17,.424);
  s.bezierCurveTo(-.44,.62,-.371,.3,-.71,.374);s.lineTo(-.63,.198);
  s.lineTo(-.33,.24);s.lineTo(-.23,.137);s.lineTo(-.67,.136);s.closePath();
  return new T.ExtrudeGeometry(s,{depth:.176,bevelEnabled:true,bevelThickness:.025,bevelSize:.021,bevelSegments:1,curveSegments:3}).translate(0,0,-.088);
}
function carvedKnee(){
  const s=new T.Shape();
  s.moveTo(-.043,-.19);s.lineTo(.979,-.19);s.lineTo(.86,-.34);
  s.bezierCurveTo(.95,-.58,.52,-.57,.67,-.39);
  s.bezierCurveTo(.436,-.415,.45,-.815,.263,-.733);
  s.bezierCurveTo(.413,-.539,.13,-.571,.129,-.918);
  s.lineTo(-.05,-.99);s.closePath();
  return new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false,curveSegments:5}).translate(0,0,-.06);
}
function awningMesh(){
  const g=new T.PlaneGeometry(1,1,20,5);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),u=.5-p.getY(i),wave=.05*Math.cos(x*25);
    p.setXYZ(i,x,-.48*u-.24*Math.sin(PI*u)+wave-.093*Math.cos(PI*x),u);
  }
  g.computeVertexNormals();return g;
}
export function buildCity(scene,api) {
  // A local seed keeps the roofline consistent even if other districts change.
  let seed=14489;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const tex=surfaces(rnd);api.cityTex=tex;
  // Material imports must not move a shop or re-roll a street.
  seed=4042939754;
  const mat=(map,extra={})=>new T.MeshStandardMaterial({roughness:.83,map,...extra});
  const plain=mat(null),timber=mat(tex.wood,{normalMap:scans.timber.normalMap,normalScale:new T.Vector2(.67,.67)}),slate=mat(tex.tile,{normalMap:scans.tile.normalMap,normalScale:new T.Vector2(.89,.89),roughness:.63});
  const stone=mat(tex.brick,{normalMap:scans.ashlar.normalMap,normalScale:new T.Vector2(.78,.78)}),brass=mat(tex.render,{roughness:.46,metalness:.49});
  const screen=mat(tex.facade,{bumpMap:tex.facade,bumpScale:api.mobile?.009:.022,emissiveMap:tex.facade,emissive:0xffbb79,emissiveIntensity:.57});
  const shutter=screen.clone();shutter.emissiveIntensity=.047;
  const plaster=mat(tex.render,{normalMap:scans.wall.normalMap,normalScale:new T.Vector2(.79,.79)});
  const inlay=mat(tex.paintwork,{emissiveMap:tex.paintwork,emissive:0xffbc61,emissiveIntensity:.185});
  const fabric=mat(tex.wood,{side:T.DoubleSide,roughness:.96});
  const tufts=mat(tex.grass,{side:T.DoubleSide,alphaTest:.37});
  const wicker=mat(tex.straw,{bumpMap:tex.straw,bumpScale:.006});
  const label=mat(tex.signs,{emissiveMap:tex.signs,emissive:0xf99a38,emissiveIntensity:.4});
  const lamp=mat(tex.lantern,{emissiveMap:tex.lantern,emissive:0xff9145,emissiveIntensity:1.69});
  const silk=mat(tex.silk,{side:T.DoubleSide,emissiveMap:tex.silk,emissive:0xfe5011,emissiveIntensity:.29});
  const shadow=new T.MeshBasicMaterial({color:0x0a1016,map:tex.shadow,transparent:true,opacity:.64,depthWrite:false});
  const cube=new T.BoxGeometry(),flat=new T.PlaneGeometry(),cylinder=new T.CylinderGeometry(.5,.5,1,api.mobile?6:7),roof=roofMesh(16,6),farRoof=roofMesh(6,3),pagodaRoof=roofMesh(8,4,true);
  const beast=ridgeBeast(),knee=carvedKnee(),awning=awningMesh();
  const knob=new T.TorusGeometry(.107,.022,5,14);
  const beads=new T.OctahedronGeometry(.5,0);
  const basket=new T.CylinderGeometry(.52,.41,1,16);
  const rope=new T.TorusGeometry(.5,.021,4,15);
  const tileEnd=new T.CylinderGeometry(.5,.47,1,7,1,true,0,PI);
  const cap=new T.CylinderGeometry(.5,.5,1,6);
  const signGeos=Array.from({length:8},(_,i)=>instancePlane(flat,i));
  const pot=new T.LatheGeometry([[.01,0],[.29,.03],[.47,.42],[.5,.68],[.435,.83],[.246,.94],[.27,.98],[.26,1],[.19,.985],[.19,.85],[.01,.83]].map(([x,y])=>new T.Vector2(x,y)),12);
  const paper=new T.LatheGeometry([[.22,-.5],[.37,-.405],[.477,-.24],[.5,0],[.477,.24],[.37,.405],[.22,.5]].map(([x,y])=>new T.Vector2(x,y)),api.mobile?10:12);
  const cloth=new T.PlaneGeometry(1,1,12,20).translate(0,-.5,0);
  for(let i=0;i<cloth.attributes.position.count;i++){
    const p=cloth.attributes.position,x=p.getX(i),y=p.getY(i);
    p.setXYZ(i,x,y+(y===-1?.009*Math.sin(x*54):0)+.01*Math.cos(x*19),.038*Math.cos(x*27+1.57*y));
  }
  cloth.computeVertexNormals();
  const batches=new Map(), animated=[], matrix=new T.Matrix4(),pos=new T.Vector3(),size=new T.Vector3(),quat=new T.Quaternion(),euler=new T.Euler();
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),ori=new T.Quaternion();
  const h1=0x5f2b21,h2=0x412419,red=0x982719,gold=0xeab15c,coal=0x303535,plinth=0x817562;
  let X=0,Z=0,A=0,C=1,S=0;
  function frame(x,z,a=0){X=x;Z=z;A=a;C=cos(a);S=sin(a);}
  const wx=(x,z)=>X+x*C+z*S,wz=(x,z)=>Z+z*C-x*S;
  const ruin=api.ruin;
  function solid(x,z,w,d,y,top){
    const b=api.box(wx(x,z),wz(x,z),w,d,y,top,A);
    if(b)ruin?.block(b);
    return b;
  }
  function batch(g,m,color) {
    const id=g.id+'_'+m.id;
    let b=batches.get(id);
    if(!b){ b={g,m,data:[]};batches.set(id,b); }
    ruin?.track(b,b.data.length/2);
    b.data.push(matrix.clone(),color);
    return b;
  }
  function item(g,m,color,x,y,z,w,h,d,a=0,rx=0,rz=0){
    pos.set(wx(x,z),y,wz(x,z)); size.set(w,h,d);
    quat.setFromEuler(euler.set(rx,A+a,rz,'YXZ')); matrix.compose(pos,quat,size);
    return batch(g,m,color);
  }
  const box=(m,c,x,y,z,w,h,d,a,rx,rz)=>item(cube,m,c,x,y,z,w,h,d,a,rx,rz);
  const pole=(m,c,x,y,z,d,h)=>item(cylinder,m,c,x,y,z,d,h,d);
  const ao=(x,z,w,d,y=.025)=>item(flat,shadow,0xffffff,x,y,z,w,d,1,0,-H);
  function beam(m,color,x,y,z,xx,yy,zz,r,shape=cube){
    dir.set((xx-x)*C+(zz-z)*S,yy-y,(zz-z)*C-(xx-x)*S);
    size.set(r,dir.length()+.012,r);
    pos.set(wx((x+xx)/2,(z+zz)/2),(y+yy)/2,wz((x+xx)/2,(z+zz)/2));
    ori.setFromUnitVectors(up,dir.normalize()); matrix.compose(pos,ori,size);
    batch(shape,m,color);
  }
  function cover(y,w,d,h,near,tower=false) {
    ruin?.roof(y+h);
    let tint=[0x9fc4bb,0x70afbc,0x7c8285,0xe4ac7a,0x5f9281][Math.floor(rnd()*5)];
    item(tower?pagodaRoof:near?roof:farRoof,slate,tint,0,y,0,w,h,d);
    box(timber,h2,0,y-.23,0,w*.82,.36,d*.81);
    box(inlay,0xd6d1b6,0,y-.23,0,w*.828,.277,d*.816);
    box(plain,0x83623a,0,y-.12,0,w*.844,.061,d*.831);
    // Sloped top, with a hollow underside below the overhang.
    let bottom=y-.156;
    const bands=near?Math.ceil(h/.34):Math.ceil(h/.49);
    for(let i=0;i<=bands;i++){
      const t=i/bands,top=y+h*(.44*t+.56*t*t)+.063;
      solid(0,0,w*(1-(tower?.99:.388)*t),d*(1-.99*t),bottom,top);
      bottom=top-.03;
    }
    if(!tower){
      item(cylinder,plain,coal,0,y+h+.04,0,.315,w*.63,.315,0,0,H);
      box(timber,0x5d5847,0,y+h-.13,0,w*.615,.264,.237);
      if(near){
        item(cylinder,brass,gold,0,y+h+.204,0,.066,w*.63,.066,0,0,H);
        for(let a of [-1,1]){
          const r=w*.306*a;
          item(beast,plain,0x56554b,r,y+h+.08,0,.93,.87,.96,a>0?0:PI);
          item(beads,brass,gold,r-a*.13,y+h+.324,.119,.105,.105,.09);
        }
      } else {
        for(let a of [-1,1])item(beads,plain,0x6c745d,w*.308*a,y+h+.178,0,.41,.729,.479);
      }
    }
    if(near&&!tower){
      // Projecting clay eaves, with circular branded ends and timber rafters.
      const nv=api.mobile?32:49;
      for(let j=0;j<=nv;j++){
        const u=j/nv-.5,x=w*u,edge=y+.295*h*(u*2)**4;
        item(tileEnd,plain,0x445353,x,edge+.011,d*.5-.16,.158,.49,.158,PI,H,0);
        item(cap,plain,j%4?0x35484b:0x4e5d5a,x,edge-.013,d*.5+.069,.159,.071,.159,0,H);
        if(j%2===0){
          item(beads,brass,0xdbb775,x,edge-.013,d*.5+.118,.064,.064,.048);
          beam(timber,h1,x*.857,y-.271,d*.391,x,edge-.149,d*.487,.093);
        }
      }
    }
    if(near)for(let ax of [-1,1])for(let az of [-1,1]){
      let px=ax*w*.5,pz=az*d*.5,py=y+.305*h;
      if(!tower||h>4){
        item(beast,plain,0x566157,px,py,pz,.49,.54,.668,Math.atan2(-az,ax));
        const sx=px*.973,sz=pz*.974;
        pole(brass,gold,sx,py-.38,sz,.025,.49);
        item(cap,brass,gold,sx,py-.639,sz,.196,.174,.196);
        item(beads,brass,gold,sx,py-.78,sz,.088,.124,.088);
      }else item(beads,brass,gold,px,py+.083,pz,.209,.57,.209);
      for(let j=1;j<=4;j++){
        let f=j/4,nx=ax*w*(.5-(tower?.495:.194)*f),nz=az*d*(.5-.495*f);
        let ny=y+h*(.44*f+.56*f*f+.295*(1-f)**2+.08*f)+.05;
        beam(plain,0x68675a,px,py,pz,nx,ny,nz,.212,cylinder);
        if(!api.mobile&&(!tower||h>4)){
          beam(brass,0xbd935a,px,py+.099,pz,nx,ny+.099,nz,.049);
          if(j<4)item(beads,brass,0xbe905b,nx,ny+.051,nz,.239,.181,.227);
        }
        px=nx;pz=nz;py=ny;
      }
      // Carved, swept fascia tapering toward the lifted corner.
      let x0=0,y0=y-.055;
      for(let n=1;n<=5;n++){
        let x1=ax*w*.5*n/5,y1=y-.055+.295*h*(n/5)**4;
        if(az>0 || tower) beam(brass,0xc18e4a,x0,y0,az*d*.5,x1,y1,az*d*.5,.061);
        if(!tower)beam(timber,0x8f4931,x0,y0-.107,az*d*.493,x1,y1-.107,az*d*.493,.108);
        if(tower) beam(brass,0xc18e4a,ax*w*.5,y0,x0*d/w,ax*w*.5,y1,x1*d/w,.092);
        x0=x1;y0=y1;
      }
    }
  }
  function hang(x,y,z,k=1,l=.36,halo=true) {
    let phase=rnd()*TAU;
    const add=(g,m,c,dy,w,h,d)=>{
      let b=item(g,m,c,x,y+dy,z,w,h,d);
      animated.push([b,b.data.length/2-1,wx(x,z),y,wz(x,z),A,dy,w,h,d,phase,ruin?.owner]);
    };
    const bottom=-l-1.02*k;
    add(cylinder,plain,h2,-l*.5,.027,l,.027);
    let radius=k*(.759+.184*rnd());
    add(paper,lamp,0xffffff,-l-.51*k,radius,k,radius);
    for(let dy of [-l,bottom]){
      add(cylinder,timber,h2,dy,.508*k,.119*k,.508*k);
      add(cylinder,brass,gold,dy-.012*k,.532*k,.051*k,.532*k);
    }
    add(cylinder,brass,gold,bottom-.114*k,.056*k,.186*k,.056*k);
    add(beads,plain,0xe89b2c,bottom-.18*k,.132*k,.146*k,.132*k);
    add(cylinder,plain,0x932319,bottom-.39*k,.089*k,.369*k,.089*k);
    add(cylinder,brass,gold,bottom-.263*k,.126*k,.037*k,.126*k);
    if(halo)ruin?.glow(wx(x,z),y-l-.51*k,wz(x,z));
    if(halo)api.glow(wx(x,z),y-l-.51*k,wz(x,z),k*2.65,0xff6426,.32);
  }
  function flag(x,y,z,w,h,a=0){
    item(cloth,silk,0xffffff,x,y,z,w,h,1,a);
    box(brass,gold,x,y+.045,z,w+.28,.075,.077,a);
  }
  function parapet(w,y,d,near) {
    box(timber,h2,0,y,0,w,.235,d);
    for(let a of [-1,1]){
      box(timber,red,0,y+.94,a*(d/2-.12),w,.117,.214);
      box(brass,gold,0,y+1.008,a*(d/2-.12),w+.14,.047,.24);
      box(timber,red,a*(w/2-.12),y+.94,0,.214,.117,d-.22);
    }
    if(near){
      // Open out the slab above with real rails on the public facade.
      for(let s of [-1,1])for(let i=0;i<=32;i++){
        const x=(i/32-.5)*(w-.32),z=(d*.5-.13)*s;
        if(i%8===0){
          box(timber,red,x,y+.55,z,.158,1.2,.158);
          box(brass,gold,x,y+1.155,z,.177,.1,.177);
          item(beads,brass,gold,x,y+1.244,z,.117,.183,.117);
        } else {
          box(timber,h1,x,y+.503,z,.056,.84,.056);
          if(i%2===1)box(timber,0x91603d,x,y+.574,z,.188,.188,.082,0,0,.785);
        }
      }
      box(timber,h1,0,y+.267,d*.5-.13,w-.22,.115,.088);
      box(timber,0x743322,0,y+.719,d*.5-.13,w-.22,.051,.081);
    }
  }
  function bracket(ax,y,az,coat,rich){
    pole(timber,h1,ax,y-.683,az,.384,.134);
    pole(brass,gold,ax,y-.74,az,.392,.029);
    for(let i=0;i<3;i++){
      const sy=y-.577+.174*i,sz=az+.095*i;
      box(timber,i===1?coat:0x3a5a51,ax,sy,sz,.524+.372*i,.138,.386+.037*i);
      box(timber,0xab5531,ax,sy+.052,sz,.214,.116,.674+i*.219);
      for(let sign of [-1,1]){
        const sx=ax+sign*(.185+i*.187);
        box(timber,0x804634,sx,sy+.094,sz,.149,.132,.437);
        box(brass,gold,sx,sy+.087,sz+.226,.086,.074,.021);
        if(rich&&i<2)beam(timber,coat,sx,sy,sz+.143,sx+sign*.244,sy+.207,sz+.21,.086);
      }
    }
    if(rich)for(let sign of [-1,1]){
      item(knee,timber,0xaa6235,ax,y-.333,az+.122,.99,.918,.818,sign===1?0:PI);
      item(beads,brass,gold,ax+sign*.283,y-.823,az+.179,.115,.115,.054);
    }
  }
  function shade(x,y,z,w,color){
    item(awning,fabric,color,x,y,z,w,.72,1.879);
    for(let i=0;i<14;i++){
      const dx=(i/13-.5)*w;
      const h=.18+Math.cos(PI*i/13)*.024;
      box(fabric,color,x+dx,y-.39-h*.5,z+1.855,w/13-.007,h,.025,0,-.17);
      box(fabric,0xdebc79,x+dx,y-.36-h,z+1.879,w/13-.007,.017,.028,0,-.17);
    }
    beam(timber,0x613e2a,x-w*.568,y-.38,z+1.87,x+w*.568,y-.38,z+1.87,.063,cylinder);
    for(let s of [-1,1]){
      beam(timber,h1,x+s*w*.447,y-1.095,z+.49,x+s*w*.447,y-.37,z+1.882,.081,cylinder);
      beam(plain,0x705b40,x+s*w*.538,y-.369,z+1.87,x+s*w*.48,y+.56,z+.19,.019);
    }
  }
  function scatter(x,z,scale=.54){
    for(let k=0;k<3;k++){
      const h=(.35+.8*rnd())*scale;
      item(flat,tufts,0xcdb784,x+rnd()*.18,h*.46,z+rnd()*.12,h*1.26,h,1,rnd()*PI);
    }
    for(let j=0;j<9;j++){
      const q=.024+.088*rnd();
      item(beads,plain,j%3?0x736c58:0x4a4f49,x+(rnd()-.5)*1.34,.017,z+.71*rnd(),q*1.4,q*.55,q*.89,rnd()*TAU);
    }
    ao(x,z,1.1,.86);
  }
  function basketry(x,y,z,w,h){
    item(basket,wicker,0xd7ae82,x,y+h/2,z,w,h,w);
    for(let k of [.06,.937,1])item(rope,timber,0x9c6e42,x,y+k*h,z,(.828+.22*k)*w,w,(.828+.22*k)*w,0,H);
    item(cylinder,timber,0x452a19,x,y+h+.002,z,.938*w,.012,.938*w);
    for(let j=0;j<18;j++){
      const a=j*TAU*.618,f=Math.sqrt(j/18)*.39;
      item(beads,plain,[0xa0471f,0xb56f29,0x936524,0xb65c39][j%4],x+w*f*cos(a),y+h+.12*(1-f*2),z+w*f*sin(a),.174,.163,.176,a);
    }
  }
  function shop(w,d,num,id,near=false,mid=false) {
    const h=near?3.44+.66*rnd():3.13+rnd()*.88,base=.437;
    const dx=d*.5,hw=w*.5,coat=[0x854b36,0x864232,0x634137,0x52615a,0x672a1e,0x7b5037][id%6];
    let end=base+h*num;
    ruin?.begin(near?'沉舟行铺':'沿街商铺',X,Z,w+.35,d+.45,A,Array.from({length:num},(_,i)=>base+h*(i+1)),112);
    api.imprint(X,Z,A,w,d,end)
    box(stone,plinth,0,base*.5,0,w+.6,base,d+.84);
    box(plain,0x655b54,0,base,0,w+.69,.126,d+.93);
    solid(0,0,w,d,-.1,end+.1);
    solid(0,0,w+.685,d+.93,0,.455);
    ao(0,0,w*1.84,d*1.84,.03);
    for(let n=0;n<num;n++) {
      ruin?.level(n);
      const y=n*h+base, yy=y+h*.5;
      // Paneled wooden facades.
      let tint=n===0||rnd()>.5?0xf8c894:0x71665d;
      if(!near)tint=n%2===0?0x93826a:0x645146;
      let exposed=n>0&&((id+n)%4===1||(!near&&id%3===1));
      box(exposed?plaster:(near?(id+n)%4===0:(id+n)%3!==0)?shutter:screen,exposed?0xd1c5ae:tint,0,yy,0,w,h,d);
      box(timber,coat,0,y+h-.44,0,w+.65,.61,d+.54);
      if(n>0&&(near||mid)){
        parapet(w+1.61,y-.055,d+1.71,near);
        solid(0,0,w+1.6,d+1.71,y-.177,y+.068);
      }
      if(exposed){
        for(let s of [-1,1]){
          box(shutter,0xb99873,0,yy,dx*s,w*.71,h*.614,.153);
          box(timber,coat,0,y+h*.192,dx*s,w*.79,.141,.398);
          box(shutter,0xb09171,hw*s,yy,0,.153,h*.615,d*.557);
        }
      }
      if(mid&&!near){
        box(inlay,0xdebc9c,0,y+h-.376,0,w+.71,.235,d+.613);
        for(let k of [-1,0,1])pole(timber,coat,hw*.65*k,yy,dx+.33,.23,h);
        if(n===0){
          const shift=(id%2?1:-1)*hw*.59;
          box(timber,h1,0,yy-.31,dx+.15,2.15,h-.64,.219);
          item(signGeos[id%8],label,0xffdfaf,0,y+h-.716,dx+.336,3.32,.675,1);
          if(id%3)hang(shift,y+h-.189,dx+.68,.61,.341,false);
        }
      }
      for(let a of [-1,1])for(let b of [-1,1]) {
        if(near||mid) box(timber,coat,a*hw,yy,b*dx,.42,h,.423);
      }
      if(near){
        let x=hw-.59;
        box(inlay,0xffe4ba,0,y+h-.443,dx+.984,w+.24,.236,.094);
        for(let i=0;i<9;i++){
          const px=(i/8-.5)*w;
          box(timber,coat,px,yy,dx+.036,.075,h,.147);
          for(let k of [.669,.894])box(timber,h1,px,y+k,dx+.068,.13,.058,.142);
          if(i<8&&n===0){
            box(plain,0x52443b,px+w/16,y+.009,dx+.214,w/8-.022,.169,.417);
          }
        }
        for(let h0 of [.109,.89,1.241,2.888]){
          box(timber,coat,0,y+h0,dx+.054,w,.062,.133);
          if(h0===1.241)box(inlay,0xdfbc87,0,y+h0-.073,dx+.052,w,.076,.147);
        }
        for(let s of [-1,1]){
          box(timber,h1,s*(hw+.025),yy,0,.15,h,.27);
          for(let b of [.34,1]){
            const ax=s*b*x,az=dx+.677;
            pole(timber,b===1?red:coat,ax,yy,az,.295,h);
            pole(stone,0x7b7264,ax,y+.146,az,.42,.279);
            pole(stone,0x6c706c,ax,y+.041,az,.561,.092);
            pole(plain,0x675954,ax,y+.283,az,.485,.062);
            pole(stone,0xb8a686,ax,y+.324,az,.392,.068);
            for(let f of [.104,.74,.781])pole(brass,gold,ax,y+h*f,az,.318,.048);
            bracket(ax,y+h,az,coat,n===0);
          }
          box(timber,coat,s*hw,yy,dx+.12,.15,h,.27);
        }
        box(timber,coat,0,y+h-.38,dx+.84,w+.33,.35,.23);
        box(brass,gold,0,y+h-.552,dx+.86,w+.2,.042,.22);
        if(n===0) {
          if(id%3!==0)shade((id%2?1:-1)*3.513,y+h-.774,dx+.153,3.107,[0x927048,0x29524d,0x833728,0x747351][id%4]);
          for(let j=0;j<4;j++){
            const uz=dx+.804+j*.16;
            box(stone,0x8c856e,0,.044,uz,w+.15,.088,.158);
          }
          box(timber,h2,0,yy-.29,dx+.1,2.52,h-.57,.177);
          for(let a of [-1,1]){
            box(timber,0x552417,.667*a,yy-.3,dx+.212,1.27,h-.62,.1);
            for(let shift of [-1,1])box(plain,h1,.667*a+.533*shift,yy-.3,dx+.28,.08,h-.663,.083);
            for(let shift of [.41,1.2,2.63])box(timber,h1,.667*a,y+shift,dx+.28,1.159,.12,.082);
            for(let column=0;column<7;column++)box(timber,column%3?0x854733:0x693421,.667*a+.134*(column-3),yy-.295,dx+.275,.126,h-.764,.053);
            for(let j=0;j<4;j++)for(let k=0;k<3;k++){
              item(beads,brass,gold,.667*a+.268*(j-1.5),y+.638+.806*k,dx+.344,.073,.073,.061);
            }
            for(let k of [.572,2.442])box(brass,0xb58742,a*1.181,y+k,dx+.343,.315,.106,.048);
            item(cylinder,brass,gold,a*.26,y+1.36,dx+.346,.306,.083,.306,0,H);
            item(beads,brass,gold,a*.26,y+1.36,dx+.424,.138,.118,.162);
            item(knob,brass,gold,a*.26,y+1.249,dx+.461,1,1,1,0,-.24);
          }
          const plaqueWidth=3.88+.437*rnd();
          box(timber,h2,0,y+h-.711,dx+1.07,plaqueWidth,1.005,.145);
          item(signGeos[id%8],label,0xffdfa2,0,y+h-.701,dx+1.147,plaqueWidth-.073,.943,1);
          for(let s of [-1,1]){
            box(timber,0x995a38,0,y+h-.707+s*.497,dx+1.12,plaqueWidth+.072,.064,.111);
            box(brass,0xe2af77,s*(plaqueWidth*.5-.053),y+h-.707,dx+1.156,.047,.933,.043);
            if(id%3===0||s===(id%2?-1:1))hang((hw-.65-.648*rnd())*s,y+h-.183,dx+1.285,.58+id%3*.078,.154+.426*rnd());
          }
          for(let s of [-1,1]){
            let wallX=s*(hw*.68);
            if((id+(s+1)/2)%3===0){
              // The outer bays of closed shops use weathered timber shutters.
              for(let j=0;j<8;j++){
                let ax=wallX+(j-3.5)*.403;
                box(timber,(j+id)%3===0?0x785846:0x65412e,ax,y+1.549,dx+.06,.383,2.991,.12);
              }
              for(let dy of [.45,2.49])box(timber,0x442619,wallX,y+dy,dx+.146,3.25,.123,.064);
              beam(timber,0x563c26,wallX-1.4,y+.57,dx+.16,wallX+1.4,y+2.43,dx+.16,.151);
            }
          }
          for(let j=0;j<3;j++){
            box(stone,0xa99e8b,0,(j+1)*.079,dx+1.2-j*.269,3.61-j*.17,(j+1)*.158,1.08);
            solid(0,dx+1.2-j*.269,3.61-j*.17,1.08,0,(j+1)*.158);
          }
          solid(0,dx+.155,2.552,.316,y,y+h-.34);
          for(let x of [-1,1])for(let a of [.34,1])solid(x*a*(hw-.59),dx+.677,.3,.3,0,h);
        } else if(n===1) {
          const offset=(id%2?1:-1);
          if(id%3===1)for(let j=0;j<3;j++)hang(offset*(2.434+.731*j),y+h-.16,dx+1.15,.546-.061*j,.56-.179*j,false);
          else if(id%3===0)hang(-offset*2.144,y+h-.16,dx+1.15,.91,.37,false);
          if(id%2===0)flag(offset*4.141,y+h-.756,dx+1.12,1.092,2.895,.18);
        }
        if(n<num-1)cover(y+h-.16,w+2.77,d+2.8,1.34,true);
      }
    }
    ruin?.level(0);
    if(near) {
      const s=1,xx=(hw-.2)*s;
      pole(timber,h1,xx,2.62,dx+1.39,.121,5.3);
      box(plain,coal,xx,.217,dx+1.39,.453,.43,.5);
      if(id%3!==1)flag(xx,5.16,dx+1.819,.741+.206*rnd(),2.955+.726*rnd(),H*.85);
      else for(let k=0;k<3;k++)hang(xx,5.29-.866*k,dx+1.964,.674,.16,k===0);
      box(brass,gold,xx,5.21,dx+1.432,.066,.073,1.34);
      const x=-s*(hw-1.533);
      for(let a=0;a<3;a++){
        let k=.54+rnd()*.398;
        if(id%2){
          const tz=dx+1.315,tx=x+.62*a;
          for(let q=0;q<(a===0?2:1);q++){
            const ty=.331+q*.654;
            box(timber,0x8c6743,tx,ty,tz,.608,.626,.672);
            for(let b of [-1,1]){
              box(timber,0xa2835d,tx,ty+b*.254,tz,.622,.081,.724);
              box(plain,0x3b332a,tx+b*.189,ty,tz,.041,.638,.736);
            }
            beam(timber,0x9b784f,tx-.26,ty-.24,tz+.356,tx+.26,ty+.24,tz+.356,.079);
          }
        }else{
          let xx=x+a*.63*s,zz=dx+1.379+(a%2)*.34;
          item(pot,plain,a%2?0x76533c:0x3b5b5f,xx,.006,zz,k*.87,k,k*.87);
          for(let f of [.481,.606,.824])item(rope,timber,0xba8b58,xx,k*f,zz,k*(f>.75?.741:.849),k,k*(f>.75?.741:.849),0,H);
          item(cylinder,plain,0x211714,xx,k*.97,zz,.357*k,.006,.357*k);
        }
        ao(x+a*.63*s,dx+1.33+(a%2)*.34,1.69,1.58);
      }
      solid(x+.63*s,dx+1.43,1.74,.91,0,id%2?.66:.696);
      if(id%2)solid(x,dx+1.31,.61,.64,.66,1.32);
      solid(xx,dx+1.39,.35,.35,0,5.25);
      if(id%3!==0){
        const u=3.151+.587*rnd(),v=dx+1.351;
        basketry(u,.005,v,.769,.521);
        basketry(u-.68,.006,v+.238,.52,.4);
        solid(u-.217,v+.12,1.406,.829,.002,.539);
        ao(u,v,2.16,1.69);
      }
      for(let a of [-1,1]){
        scatter((hw-1.01)*a,dx+1.479);
        scatter((2.15+rnd())*a,dx+.967,.34);
      }
    }
    ruin?.level(num-1);
    cover(end,w+2.8,d+2.9,near?2.24+.689*rnd():1.39+h*.19+rnd()*.82,near);
    ruin?.end();
  }
  function tower(x,z,w,count,a=0) {
    frame(x,z,a); let y=.8;
    ruin?.begin('凌霄宝塔',x,z,w+.35,w+.35,a,Array.from({length:count},(_,i)=>6+i*4.2),156,.94);
    api.imprint(x,z,a,w,w,count*4.5)
    box(stone,plinth,0,.4,0,w+2,.8,w+2);
    ao(0,0,w*2.1,w*2.1);
    solid(0,0,w+2,w+2,0,.8);
    for(let i=0;i<count;i++) {
      ruin?.level(i);
      const h=i===0?5.2:4.2;
      solid(0,0,w,w,y,y+h);
      box(i%3?shutter:screen,i%3===0?0xdba760:0x9f7764,0,y+h/2,0,w,h,w);
      box(inlay,0xccb48d,0,y+h-.739,0,w+.69,.418,w+.69);
      box(timber,h1,0,y+h-.976,0,w+.597,.153,w+.597);
      if(i)parapet(w+1.27,y-.1,w+1.27,false);
      for(let a of [-1,1])for(let b of [-1,1]){
        pole(timber,red,a*w*.49,y+h*.5,b*w*.49,.52,h);
        box(timber,0x723422,a*w*.199,y+h*.5,b*w*.506,.25,h,.257);
        box(timber,0x723422,a*w*.506,y+h*.5,b*w*.199,.257,h,.25);
        if(i%2===1&&Math.abs(x)<50)hang(a*(w*.5+1.062),y+h-.191,b*(w*.5+1.062),.665,.449,false);
      }
      cover(y+h,w+4,w+4,i===count-1?4.87:2.8,Math.hypot(x,z)<78||i===count-1,true);
      y+=h;w*=.94;
    }
    pole(brass,gold,0,y+5,0,.305,9.5);
    for(let i=0;i<7;i++)pole(brass,gold,0,y+5.39+i*.439,0,1.27-i*.13,.192);
    ruin?.end();
  }
  // The first two rows approach the square from the south.
  for(let side of [-1,1])for(let j=0;j<5;j++){
    let z=43.5+j*11.75+(side===1?.51:0);
    let d=8.25+rnd()*.74;
    frame(side*(7.34+d/2+rnd()*.71),z,-side*H);
    shop(10.8+rnd()*.44,d,(side<0?[3,2,2,2,3]:[2,3,2,1,2])[j],j+(side<0?4:0),true);
  }
  for(let x of [-1,1])for(let z of [-1,1]){
    tower(39*x,41*z,11.8,z<0?6:4,PI*.25);
    tower(157*x,156*z,16,z*x===1?7:5,PI*.25);
  }
  for(const [x,z,n] of [[-112,-66,5],[113,71,6],[-121,87,4],[88,-123,4],[-36,-139,7],[35,140,5]])tower(x,z,12.7,n,PI*.25);
  buildQuarters(api,{box,solid,frame,item,beam,ao,shop,cover,plain,stone,plaster,shutter,screen,inlay,
    lamp,brass,timber,slate,flat,beads,farRoof,awning,fabric,signGeos,label})
  // Along both sides of the avenue, walk over the roofs of the warehouses.
  // The bridge in each gap can also be traversed from below.
  for(let side of [-1,1]) {
    frame(side*22.72,0);
    const floor=4.5, start=27.6, run=11.4;
    ruin?.begin('廊仓',X,47,6.1,16.2,0,[5.5],122);
    ruin?.part(X,78,6.1,16.2,0,5.5);
    ruin?.part(X,62.5,3.7,15.4,4,5.5);
    for(let j=0;j<5;j++)ruin?.part(X,start+(j+.5)*run/5,3.5,run/5,0,(j+1)*floor/5);
    function baluster(x,y,z){
      box(timber,red,x,y+.554,z,.168,1.151,.168);
      box(brass,gold,x,y+1.136,z,.203,.107,.203);
      box(plain,coal,x,y+.102,z,.244,.18,.244);
    }
    for(let i=0;i<25;i++){
      const top=(i+1)*floor/25,z=start+run*(i+.5)/25;
      box(stone,0xa59986,0,top*.5,z,3.5,top,run/25);
      box(plain,0x74685c,0,top-.039,z,3.625,.078,run/25+.014);
      solid(0,z,3.5,run/25,0,top);
    }
    for(let s of [-1,1]){
      let x=s*1.68;
      for(let i=0;i<=5;i++)baluster(x,.08+floor*i/5,start+run*i/5);
      for(let k of [.27,1.01])beam(timber,red,x,k+.08,start,x,floor+k+.08,start+run,.134);
      beam(brass,gold,x,1.157,start,x,floor+1.157,start+run,.061);
      box(timber,red,x,5.531,45.35,.12,.11,12.62);
      box(timber,red,x,5.531,79.65,.12,.11,12.62);
      box(timber,red,x,5.531,62.5,.12,.11,21.8);
      for(let m of [.23,.62])box(timber,h1,x,floor+m,62.5,.095,.084,47.12);
      for(let i=0;i<24;i++)baluster(x,floor,39.0+47.0*i/23);
      solid(x,62.5,.14,47,floor,floor+1);
      for(let z of [43,56,70,82]){
        pole(timber,h2,s*2.18,5.782,z,.134,2.918);
        box(brass,gold,s*2.18,7.232,z,1.39,.1,.1);
        hang(s*1.65,7.17,z,.652,.266,false);
      }
      for(let z of [39.4,54.52,70.52,85.63]){
        pole(timber,h2,x,2.25,z,.293,4.5);
        pole(plain,plinth,x,.324,z,.53,.653);
        if(z>50&&z<78)beam(timber,h1,x,1.932,z,x,4.277,z+(z<60?3:-3),.282);
      }
    }
    for(let z of [47,78]){
      box(stone,plinth,0,.334,z,6.05,.669,16.2);
      box(shutter,0x867064,0,2.294,z,5.35,3.51,15.64);
      box(timber,h1,0,3.872,z,6.158,.329,16.22);
      box(plain,0x324344,0,4.07,z,6.384,.277,16.36);
      box(brass,gold,0,4.199,z,6.55,.076,16.41);
      box(timber,h2,0,4.322,z,5.18,.203,16.12);
      solid(0,z,6.05,16.2,0,.669);
      solid(0,z,5.35,15.64,.669,floor);
      ao(0,z,11,27);
      for(let s of [-1,1])for(let j=-2;j<=2;j++)pole(timber,h1,s*2.745,2.268,z+j*3.85,.263,3.51);
    }
    box(timber,h1,0,4.18,62.5,3.647,.284,16.23);
    solid(0,62.5,3.68,15.41,4,floor);
    for(let i=0;i<112;i++)box(timber,i%2?0x946344:0x895e42,0,4.437,39+47*(i+.5)/112,3.79,.126,47/112-.011);
    ruin?.end();
  }
  // The old exchanges frame the four corners of the plaza. Carts, salt jars,
  // incense towers and shaded stalls leave the two principal axes open.
  const brazier=new T.LatheGeometry([[.08,0],[.25,.02],[.33,.14],[.414,.21],[.441,.39],[.35,.46],[.37,.52],[.47,.55],[.34,.61],[.29,.73],[.22,.79],[.041,.88],[.121,.909],[.042,1]].map(([x,y])=>new T.Vector2(x,y)),16);
  const wheel=new T.TorusGeometry(.435,.045,5,20);
  function exchange(coat,index){
    ruin?.begin('海市摊车',X,Z,5.55,2.46,A,[3.52],80);
    let base=.593;
    ao(0,0,9.2,5.35);
    box(timber,h2,0,base,0,5.28,.229,2.28);
    box(brass,gold,0,base+.068,0,5.3,.035,2.321);
    box(timber,coat,0,base+.34,0,5.19,.423,2.181);
    box(timber,0x8e6c43,0,base+.601,0,5.36,.117,2.37);
    solid(0,0,5.3,2.33,0,1.254);
    for(let s of [-1,1]){
      solid(s*2.434,0,.147,2.309,1.23,3.253);
      for(let k of [-1,1]){
        let x=s*2.434,d=.984*k;
        pole(timber,h2,x,1.953,d,.14,2.751);
        pole(brass,gold,x,2.855,d,.181,.15);
        item(wheel,plain,h2,s*1.859,.442,k*1.158,1,1,1);
        for(let i=0;i<4;i++)box(timber,h1,s*1.859,.442,k*1.145,.07,.913,.097,0,0,i*PI*.25);
        item(cylinder,brass,gold,s*1.859,.442,k*1.185,.176,.198,.176,0,H);
        beam(timber,h1,x,2.667,d,x,3.295,k*1.582,.117);
      }
      box(fabric,coat,0,3.34,.83*s,5.933,.046,1.916,0,s*.273);
      box(fabric,coat,0,3.011,1.748*s,5.9,.261,.041);
      box(brass,0xf0bf79,0,2.934,1.748*s,5.93,.023,.052);
      box(timber,h2,0,3.184,s*1.522,5.992,.131,.148);
      hang(s*2.322,3.09,1.44,.54,.255,true);
      for(let i=0;i<4;i++){
        let x=(.317+i*.541)*s;
        let k=.26+.17*rnd();
        item(pot,plain,[0x485349,0x967657,0x674834,0x668489][(i+index)%4],x,1.254,.48,k,k*1.324,k);
        pole(timber,0x75502d,x,1.254+k*1.337,.48,k*.61,.049);
        box(timber,0x663f2b,x,1.343,-.474,.49,.198,.76);
        for(let n=0;n<3;n++)pole(plain,0xb49566,x,1.512,-.761+n*.247,.192,.193);
      }
    }
    box(timber,h1,0,3.614,0,6.296,.136,.148);
    for(let i=0;i<9;i++)box(fabric,coat,(i-4)*.64,2.801,1.743,.559,.334,.038);
    box(timber,h2,0,3.105,1.793,2.417,.591,.145);
    item(signGeos[index],label,0xffdfa2,0,3.104,1.874,2.363,.518,1);
    ruin?.end();
  }
  for(let a of [-1,1])for(let b of [-1,1]){
    let yaw=Math.atan2(-a*30,-b*21);
    frame(a*30,b*21,yaw);
    exchange(a*b<0?0x236068:0x9d3827,a<0?b<0?3:4:b<0?5:6);
    frame(a*20,b*30,yaw);
    if(b>0)frame(a*16,b*32.25,yaw);
    ruin?.begin('青铜熏炉',X,Z,2.34,2.34,0,[4.1],101);
    ao(0,0,6.6,6.6);
    box(stone,0x888a82,0,.156,0,3.053,.312,3.053);
    box(plain,coal,0,.417,0,2.749,.281,2.749);
    box(brass,gold,0,.58,0,2.643,.073,2.643);
    solid(0,0,3.053,3.053,0,.598);
    solid(0,0,1.906,1.906,.5,4.146);
    item(brazier,plain,0x3a504b,0,.61,0,2.447,3.599,2.447);
    for(let h of [1.143,1.257,1.968,2.571])pole(brass,gold,0,h,0,h<1.5?2.061:2.259,.059);
    pole(brass,gold,0,4.13,0,.31,.166);
    for(let i=0;i<16;i++){
      const yaw=i*TAU/16;
      box(brass,gold,sin(yaw)*1.058,1.617,cos(yaw)*1.058,.13,.084,.137,yaw,0,.79);
    }
    for(let s of [-1,1]){
      beam(brass,0x987443,s*.91,2.18,0,s*1.362,2.238,0,.136);
      beam(brass,0x987443,s*1.362,2.238,0,s*1.425,2.817,0,.146);
      box(brass,gold,s*1.19,2.838,0,.584,.13,.18);
    }
    ruin?.end();
  }
  const time={value:0},surge={value:0};
  // World-space streaking crosses plank seams and breaks up repeated props.
  for(const m of [timber,plain,stone,brass,plaster,fabric]){
    m.customProgramCacheKey=()=>'sea-salt-v1';
    m.onBeforeCompile=s=>{
      s.uniforms.uWear={value:tex.erosion};
      s.vertexShader='varying vec3 saltW;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        saltW=(instanceMatrix*vec4(position,1.)).xyz;
      `);
      s.fragmentShader='uniform sampler2D uWear; varying vec3 saltW;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 wash=vec2(saltW.x+saltW.z*.741,saltW.y+.183*saltW.z);
        float grime=texture2D(uWear,wash*vec2(.21,.118)).r;
        float salt=texture2D(uWear,wash*vec2(.93,.57)).r;
        float spray=texture2D(uWear,wash*vec2(.064,2.46)).g;
        float ground=(1.-smoothstep(.06,.78,saltW.y+.5*grime-.173));
        float chip=smoothstep(.618,.857,grime*.49+salt*.368+spray*.242);
        diffuseColor.rgb*=.596+grime*.58+salt*.248;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.218,.144,.075),chip*.67);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.37,.42,.36),ground*.866);
        float tideLine=smoothstep(.49,.85,grime+.18*spray)*(1.-smoothstep(.16,1.32,saltW.y+salt*.54));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.058,.033)*(.53+salt),tideLine*.72);
      `);
    };
  }
  // Each room has a different light source behind its silk lattice. Keep the
  // pattern tied to the instance so it travels with a falling wall section.
  const walls=new Set([screen,shutter,plaster,timber,stone])
  for(const m of walls){
    const lattice=m===screen||m===shutter
    const previous=m.onBeforeCompile
    m.customProgramCacheKey=()=>lattice?'city-lattice':'city-render'
    m.onBeforeCompile=function(s,ren){
      previous.call(this,s,ren)
      s.uniforms.uWallTime=time
      s.uniforms.uWallWash={value:tex.erosion}
      const shared='varying vec4 facadeHit; varying vec4 wallPoint;\n'
      s.vertexShader=shared+'attribute vec4 damageSpot;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        facadeHit=damageSpot;
        wallPoint=vec4((instanceMatrix*vec4(position,1.)).xyz,float(gl_InstanceID)*3.79+normal.x*2.7+normal.z*5.4);
      `)
      s.fragmentShader=shared+'uniform float uWallTime; uniform sampler2D uWallWash;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 rainUv=vec2(wallPoint.x+.78*wallPoint.z,wallPoint.y);
        ${lattice?`
        vec2 washStain=texture2D(uWallWash,rainUv*vec2(.294,.12)).rg;
        float damp=(1.-smoothstep(.08,1.42,wallPoint.y-.79*washStain.r));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.26,.43,.36),.81*damp);
        float cell=floor(vMapUv.x*8.);
        float seed=fract(sin(wallPoint.w+cell*4.317)*695.289);
        float paper=fract(vMapUv.x*8.);
        float lamp=sin(uWallTime*1.27+63.*seed)*.035+sin(uWallTime*3.7+11.*seed)*.022;
        float lit=smoothstep(.10,.40,seed);
        float shade=1.-.61*smoothstep(.33,.48,abs(paper-.5));
        float pool=1.-.40*smoothstep(.01,.55,abs(paper-.25-seed*.5));
        vec3 candle=mix(vec3(.39,.70,.77),vec3(1.07,.92+.22*seed,.8+.27*seed),lit);
        float glowPower=(.046+lit*(.67+.59*seed+lamp))*shade*pool;
        totalEmissiveRadiance*=candle*glowPower*(.8+.44*washStain.r);
        diffuseColor.rgb*=candle*(.42+.55*lit)*(.64+.41*shade);
        `:''}
        if(facadeHit.w>.01){
          float patchiness=texture2D(uWallWash,rainUv*vec2(.294,.12)).r;
          vec3 rel=wallPoint.xyz-facadeHit.xyz;
          float angle=atan(rel.y,rel.x+.77*rel.z);
          float noise=texture2D(uWallWash,rainUv*vec2(1.26,1.63)).g;
          vec2 crack=vec2(rel.x+.83*rel.z,rel.y);
          float rough=.71*sin(dot(crack,vec2(14.2,18.6)))+.34*sin(dot(crack,vec2(31.,-28.)))+.20*sin(dot(crack,vec2(99.,73.)))+noise*1.6;
          float ray=sin(8.*angle+.86*sin(3.*angle)+.44*sin(4.*angle)+rough);
          float scar=length(rel)/facadeHit.w+.43*noise+.21*patchiness;
          float ash=1.-smoothstep(.43,1.19,scar+.117*rough);
          float cut=abs(dot(crack,vec2(-.645,.76))+.041*(rough-.84));
          float tear=smoothstep(.89,1.,ray)*(1.-smoothstep(.54,1.41,scar));
          float heart=(1.-smoothstep(.003,.041,cut))*(1.-smoothstep(.62,1.24,scar));
          float charred=clamp(ash+tear,0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.009,.005),charred);
          totalEmissiveRadiance*=1.-charred;
          totalEmissiveRadiance+=vec3(1.,.166,.018)*(heart*1.75+tear*ash*.17)*(.69+.27*sin(4.3*uWallTime+angle*6.));
        }
      `)
    }
  }
  slate.onBeforeCompile=shader=>{
    shader.uniforms.uTileTime=time;shader.uniforms.uShake=surge;
    shader.uniforms.uLichen={value:tex.erosion}
    shader.vertexShader='attribute vec2 roofProfile; varying vec2 eave; varying vec3 slateW; uniform float uTileTime, uShake;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      eave=roofProfile;
      slateW=(instanceMatrix*vec4(position,1.)).xyz;
      float beat=uTileTime*32.+position.x*17.+position.z*23.+instanceMatrix[3].x;
      transformed.y+=uShake*(sin(beat)*.009+sin(beat*.72)*.007);
    `);
    // A continuous oxidized-bronze cap and raised barge boards along the four
    // hips keep the swept silhouette legible from high over the rooftops.
    shader.fragmentShader='uniform sampler2D uLichen; varying vec2 eave; varying vec3 slateW;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float seam=1.-abs(eave.x);
      float lip=min(seam*2.1,min(eave.y,1.-eave.y));
      float aa=min(.04,fwidth(lip));
      float trim=1.-smoothstep(.021-aa,.04+aa,lip);
      float flute=pow(.5+.5*cos(lip*118.),2.);
      float ringing=.48+.23*sin(vMapUv.x*389.)+.34*flute;
      vec3 patina=mix(vec3(.101,.084,.062),vec3(.5,.294,.105),ringing);
      vec2 glaze=slateW.xz+vec2(.15,-.4)*slateW.y;
      float patinaNoise=texture2D(uLichen,glaze*.049).r;
      float grit=texture2D(uLichen,glaze*.218).r;
      float lichen=smoothstep(.59,.92,patinaNoise*.79+.21*grit+.08*(1.-eave.y));
      float wet=smoothstep(.22,.69,patinaNoise*.77+.23*grit);
      float gutter=1.-smoothstep(.0,.26,lip);
      diffuseColor.rgb*=.71+.48*smoothstep(.0,.37,eave.y);
      diffuseColor.rgb*=.84+.32*patinaNoise+.15*grit;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.047,.074,.033)*(.53+grit),lichen*.74);
      diffuseColor.rgb*=1.-.28*gutter;
      diffuseColor.rgb+=vec3(.013,.022,.023)*wet;
      diffuseColor.rgb=mix(diffuseColor.rgb,patina,trim*(.64+.19*flute)*step(-.054,eave.y));
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.79-.155*wet+.075*lichen-.15*trim,.33,.95);
    `);
  };
  slate.customProgramCacheKey=()=>'city-tile';
  for(const m of [slate,timber,stone,plaster])grain(m)
  silk.customProgramCacheKey=()=>'city-silk';
  silk.onBeforeCompile=shader=>{
    shader.uniforms.uWindTime=time; shader.uniforms.uGust=surge;
    shader.vertexShader='uniform float uWindTime, uGust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float h=-position.y;
      float phase=instanceMatrix[3].z*.48+instanceMatrix[3].x;
      float a=uWindTime*2.5+phase;
      transformed.z+=h*(.29*sin(6.*h-a)+.2*sin(11.*h-a*1.7)+.35+uGust*.55);
      transformed.x+=h*(.14*sin(a+4.*h)+.11+uGust*.21);
      transformed.y+=h*h*(.025*sin(5.*position.x-a)+.035+uGust*.053);
    `);
  };
  // Small fittings are sub-pixel in aerial views. Retain the complete geometry
  // near the traveller and swap whole instance batches at altitude; the
  // footprint, tile profile attributes, UVs and physics remain identical.
  const fine=new Set([cap,tileEnd,knob,knee,rope,beads])
  const skyRoof=roofMesh(4,2),skyTower=roofMesh(6,3,true)
  const replacements=new Map([[roof,farRoof],[farRoof,skyRoof],[pagodaRoof,skyTower]])
  const swappable=[],details=[],swinging=new Set(animated.map(a=>a[0]))
  let distant=false,paintedAt=-Infinity
  const root=new T.Group();root.name='沉舟古街 · 海市';scene.add(root);
  for(const b of batches.values()){
    const wall=walls.has(b.m)
    const geometry=wall?b.g.clone():b.g
    if(wall){
      b.damage=new T.InstancedBufferAttribute(new Float32Array(b.data.length*2),4)
      geometry.setAttribute('damageSpot',b.damage)
    }
    let m=b.mesh=new T.InstancedMesh(geometry,b.m,b.data.length/2);
    for(let j=0;j<b.data.length;j+=2){m.setMatrixAt(j/2,b.data[j]);m.setColorAt(j/2,new T.Color(b.data[j+1]));}
    m.castShadow=b.m!==shadow&&b.m!==brass&&b.m!==lamp&&b.m!==label;
    m.receiveShadow=b.m!==shadow&&b.m!==lamp;
    m.computeBoundingSphere(); root.add(m);b.data.length=0;
    if(fine.has(b.g)||b.g.userData.closeDetail)details.push(m)
    if(replacements.has(b.g))swappable.push([m,b.g,replacements.get(b.g)])
    if(swinging.has(b))m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  function update(t,shock=0,visible=true){
    // Keep the instance buffers untouched while a different realm is shown.
    // Re-entry evaluates wind at the current world time in this same frame.
    if(!visible)return
    const high=api.camera.position.y>(distant?53:64)
    if(paintedAt===t&&surge.value===shock&&distant===high)return
    paintedAt=time.value=t;surge.value=shock;
    if(distant!==high){
      distant=high
      for(const m of details)m.visible=!high
      for(const [m,near,far] of swappable)m.geometry=high?far:near
    }
    for(let [b,i,x,y,z,a,dy,w,h,d,phase,owner] of animated){
      if(!b.mesh.visible||owner&&!owner.active)continue;
      const ang=.056*sin(1.81*t+phase)+shock*.22*sin(5.2*t+phase);
      pos.set(x-dy*sin(ang)*cos(a),y+dy*cos(ang),z+dy*sin(ang)*sin(a));
      quat.setFromEuler(euler.set(0,a,ang,'YXZ'));size.set(w,h,d);
      b.mesh.setMatrixAt(i,matrix.compose(pos,quat,size));
    }
    for(const b of swinging)if(b.mesh.visible)b.mesh.instanceMatrix.needsUpdate=true;
  }
  return {update};
}
