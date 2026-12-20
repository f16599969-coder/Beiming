import * as T from 'three';
import {LEVEL} from './tide';

const { sin, cos, abs, PI, max, min, pow } = Math;
const TAU=2*PI, v=(x,y,z)=>new T.Vector3(x,y,z), up=v(0,1,0);
const walnut=0x59301c, dark=0x371f19, gold=0xe2a753, brass=0xb57630,
      lacquer=0x982416, cinnabar=0xc5371c, jade=0x236563, tar=0x1a2428, flax=0xca9e64;

function surface(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=4;
  t.colorSpace=T.SRGBColorSpace;
  return t;
}
function paint(random) {
  const grain=surface(512,512,(c,w,h)=>{
    c.fillStyle='#efe1cf'; c.fillRect(0,0,w,h);
    for(let i=0;i<3800;i++) {
      const x=random()*w,y=random()*h,r=2+random()*6;
      c.lineWidth=random()*3;
      c.strokeStyle=random()>.25?'#19090027':'#ffffd766';
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+r,y+40,x-r,y+90,x,y+5+random()*170);
      c.stroke();
    }
    for(let i=0;i<16000;i++){
      c.fillStyle=random()<.3?'#32110336':'#ffffef32';c.fillRect(random()*w,random()*h,1,random()*4);
    }
  });
  const silk=surface(512,768,(c,w,h)=>{
    const wash=c.createLinearGradient(0,0,w,0);
    ['#731409','#b4250c','#e44019','#c1270d','#7e130a'].forEach((s,i)=>wash.addColorStop(i/4,s));
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.strokeStyle='#ffc167'; c.lineWidth=5;
    for(const margin of [14,24])c.strokeRect(margin,margin,w-2*margin,h-2*margin);
    c.save();c.translate(256,367);c.scale(1,.8);
    for(const r of [145,153,178]){
      c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
    }
    c.fillStyle='#ffce7b';c.beginPath();c.arc(0,-18,94,-PI-.32,.32);c.fill();
    for(let i=0;i<4;i++){
      c.beginPath();c.moveTo(-122+i*11,28+i*21);
      c.bezierCurveTo(-43,78+i*21,-8,-12+i*21,122-i*11,29+i*21);c.stroke();
    }
    c.restore();
    for(let i=0;i<24;i++){
      c.strokeStyle='#ffd17485';c.lineWidth=1.8;
      c.beginPath();c.arc(256,940,231+i*5,PI,TAU);c.stroke();
    }
    for(let i=0;i<1200;i++){
      c.fillStyle=i%2?'#25000014':'#ffe8b31c';c.fillRect(random()*w,random()*h,.75,85);
    }
  });
  return {
    timber:new T.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.81,side:T.DoubleSide}),
    hardware:new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.39,side:T.DoubleSide}),
    paper:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
    silk:new T.MeshStandardMaterial({map:silk,emissiveMap:silk,emissive:0xffae67,emissiveIntensity:.49,side:T.DoubleSide})
  };
}

// Bake shipwright's pieces into a handful of indexed meshes. Curved strakes
// and the deck use continuous wood-grain coordinates from bow to stern.
function kit() {
  const bins=new Map(), block=new T.BoxGeometry(), pole=new T.CylinderGeometry(.5,.5,1,10);
  const ball=new T.SphereGeometry(.5,10,7);
  const q=new T.Quaternion(),m=new T.Matrix4(),n=new T.Matrix3(),pt=v(),norm=v();
  const tint=new T.Color();
  function bin(material) {
    if(!bins.has(material)) bins.set(material,{p:[],n:[],uv:[],c:[],i:[]});
    return bins.get(material);
  }
  function put(g,mat,color,pos,scale,rotation) {
    const b=bin(mat),start=b.p.length/3;
    m.compose(pos,rotation||q.identity(),scale); n.getNormalMatrix(m);
    const {position,normal,uv}=g.attributes;
    tint.set(color);
    for(let i=0;i<position.count;i++){
      pt.fromBufferAttribute(position,i).applyMatrix4(m);
      norm.fromBufferAttribute(normal,i).applyMatrix3(n).normalize();
      b.p.push(pt.x,pt.y,pt.z); b.n.push(norm.x,norm.y,norm.z);
      b.uv.push(uv.getX(i),uv.getY(i)); b.c.push(tint.r,tint.g,tint.b);
    }
    if(g.index) for(const i of g.index.array)b.i.push(start+i);
    else for(let i=0;i<position.count;i++)b.i.push(start+i);
  }
  function box(mat,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    put(block,mat,color,v(x,y,z),v(w,h,d),q.setFromEuler(new T.Euler(rx,ry,rz,'YXZ')));
  }
  function poleAt(mat,color,x,y,z,d,h) {
    put(pole,mat,color,v(x,y,z),v(d,h,d));
  }
  function orb(mat,color,x,y,z,w,h=w,d=w) {
    put(ball,mat,color,v(x,y,z),v(w,h,d));
  }
  function rod(mat,color,a,b,w,d=w,round=false) {
    const axis=b.clone().sub(a), h=axis.length();
    put(round?pole:block,mat,color,a.clone().lerp(b,.5),v(w,h+.008,d),q.setFromUnitVectors(up,axis.normalize()));
  }
  function quad(mat,color,a,b,c,d,s=0,t=1,width=1){
    const bucket=bin(mat), start=bucket.p.length/3;
    norm.crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize();
    tint.set(color);
    for(const p of [a,b,c,d]){
      bucket.p.push(p.x,p.y,p.z);bucket.n.push(norm.x,norm.y,norm.z);
      bucket.c.push(tint.r,tint.g,tint.b);
    }
    bucket.uv.push(0,s,width,s,width,t,0,t);
    bucket.i.push(start,start+1,start+2,start,start+2,start+3);
  }
  function finish(group) {
    for(const [mat,b] of bins) {
      const g=new T.BufferGeometry();
      g.setIndex(b.i);
      for(const [name,arr,l] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.c,3]])
        g.setAttribute(name,new T.Float32BufferAttribute(arr,l));
      const mesh=new T.Mesh(g,mat);
      mesh.castShadow=mesh.receiveShadow=!mat.isMeshBasicMaterial;
      group.add(mesh);
    }
  }
  return {put,box,poleAt,rod,orb,quad,finish};
}

const sheer=z=>pow(abs(z)/7,3)*.71;
const half=z=>2.5-pow(max(0,(abs(z)-1.7)/5.3),1.87)*(z<0?2.42:1.83);
function buildHull(k,s,rnd,wreck) {
  const {timber:w,hardware:m}=s;
  const zAt=i=>(i-16)*7/16;
  const shell=(side,z,n)=>{
    const f=n/11;
    return v(side*half(z)*(1-.96*pow(f,2.12)),sheer(z)-f*(2.76-.6*sheer(z)),z);
  };
  for(const side of [-1,1]) {
    for(let j=0;j<11;j++){
      for(let i=0;i<32;i++){
        const z=zAt(i),zz=zAt(i+1);
        const split=wreck&&side>0&&((i-19)**2*.37+(j-5)**2*1.4<8+rnd()*22);
        if(split)continue;
        const a=shell(side,z,j),b=shell(side,z,j+1),c=shell(side,zz,j+1),d=shell(side,zz,j);
        const color=wreck?[0x947360,0x74503b,0x5e3926][(i>>3)+j>9?2:j%3]:
                    j===1?jade:j===3||j===4?lacquer:j%2?walnut:0x793b21;
        k.quad(w,color,a,b,c,d,z/3,zz/3,.39);
        if(j<6||wreck)k.rod(j===2||j===5?m:w,j===2||j===5?brass:dark,a,d,j===0?.138:.034);
      }
    }
    for(let i=0;i<=32;i+=3){
      const z=zAt(i);
      for(let j=0;j<11;j++){
        const a=shell(side,z,j),b=shell(side,z,j+1);
        a.x*=.98;b.x*=.98;
        k.rod(w,dark,a,b,.122,.113);
      }
    }
  }
  // Solid cap boards meet the shaped bow at a raised gilt gunwale.
  for(let i=0;i<32;i++){
    const z=zAt(i),zz=zAt(i+1);
    for(const side of [-1,1]) {
      const a=shell(side,z,0),b=shell(side,zz,0);
      k.quad(w,walnut,a,b,v(b.x,0,zz),v(a.x,0,z));
      k.rod(m,brass,a,b,.073);
    }
    for(let j=-8;j<8;j++){
      const fx=(j+.022)/8,xx=(j+.979)/8;
      if(wreck&&abs(z-1.3)<1.63+.54*sin(j*3.6)&&j>-4&&j<3)continue;
      const color=wreck?0x875d43:[0xa06234,0xb8804f,0xbd8650,0xa97740,0xa76f42][(j+8)%5];
      k.quad(w,color,v(fx*half(z),0,z),v(xx*half(z),0,z),v(xx*half(zz),0,zz),v(fx*half(zz),0,zz),z/4+j*.23,zz/4+j*.23);
      if(!wreck&&i%8===0) {
        for(const x of [fx+.027,xx-.027])k.poleAt(m,dark,x*half(z),.002,z+.043,.032,.006);
      }
    }
    if(!wreck)k.quad(w,dark,v(-half(z),-.018,z),v(half(z),-.018,z),v(half(zz),-.018,zz),v(-half(zz),-.018,zz));
    k.rod(w,dark,shell(1,z,11),shell(1,zz,11),.224);
  }
  for(const z of [-7,7]){
    for(let j=0;j<11;j++){
      k.quad(w,j===0?jade:j%2?walnut:0x753b21,shell(-1,z,j),shell(1,z,j),shell(1,z,j+1),shell(-1,z,j+1));
    }
    k.rod(m,brass,shell(-1,z,0),shell(1,z,0),.068);
  }
}

function lamp(k,s,x,z,y) {
  const {timber:w,hardware:m,paper:l}=s;
  k.poleAt(w,lacquer,x,y+.82,z,.134,1.64);
  for(const u of [0,.15,.92,1.21,1.44,1.54])k.poleAt(m,gold,x,y+u,z,.187,.057);
  const top=y+2.14;
  for(let i=0;i<6;i++) {
    const p=(j,d,h)=>v(x+d*sin(TAU*j/6),top+h,z+d*cos(TAU*j/6));
    const a=p(i,.25,-.52), b=p(i+1,.25,-.52), c=p(i+1,.28,.1), d=p(i,.28,.1);
    k.quad(l,new T.Color(3.8,1.26,.21),a,b,c,d);
    k.rod(w,walnut,a,d,.035);
    for(const r of [.08,.18,.86,.93])k.rod(m,r===.08||r===.93?dark:brass,a.clone().lerp(d,r),b.clone().lerp(c,r),.017);
    k.rod(m,gold,p(i,.43,.15),p(i+1,.43,.15),.046);
    k.quad(w,jade,p(i,.43,.15),p(i+1,.43,.15),p(i+1,.083,.37),p(i,.083,.37));
    k.rod(m,brass,p(i,.43,.15),p(i,.083,.37),.032);
    k.rod(m,gold,p(i,.43,.15),p(i,.49,.23),.035);
    k.rod(m,brass,p(i,.42,.15),p(i,.42,.005),.013);
    k.orb(m,gold,...p(i,.42,-.019).toArray(),.053);
    k.rod(w,cinnabar,p(i,.42,-.04),p(i,.42,-.31),.035);
  }
  k.poleAt(m,brass,x,top-.547,z,.57,.069);
  k.poleAt(w,walnut,x,top+.103,z,.67,.06);
  k.orb(m,gold,x,top+.411,z,.146,.204,.146);
}

function deck(k,s) {
  const {timber:w,hardware:m,paper:l}=s;
  for(const side of [-1,1]){
    const points=[-6.23,-5.15,-4.05,-2.9,-1.68,1.68,2.9,4.05,5.15,6.23];
    if(side<0) points.splice(5,0,-.55,.55);
    const P=(z,h)=>v(side*(half(z)-.11),h+sheer(z)*.42,z);
    for(let i=0;i<points.length;i++){
      const z=points[i],a=P(z,0),lampPost=abs(z)===4.05;
      if(lampPost) lamp(k,s,a.x,z,a.y);
      else {
        k.box(w,lacquer,a.x,a.y+.435,z,.135,.912,.135);
        k.box(m,gold,a.x,a.y+.916,z,.171,.062,.171);
        k.orb(m,gold,a.x,a.y+1,z,.117,.17,.117);
      }
      k.box(w,dark,a.x,a.y+.1,z,.196,.25,.196);
      k.box(m,brass,a.x,a.y+.25,z,.212,.055,.212);
      if(!i||z===1.68&&side===1)continue;
      const prev=points[i-1];
      for(const h of [.24,.66,.8,.854])k.rod(h>.82?m:w,h>.82?gold:h>.7?lacquer:walnut,P(prev,h),P(z,h),h>.82?.025:.076);
      for(const h of [.25,.75]) {
        const a=P(prev,.45).lerp(P(z,.45),h);
        const pts=[P(prev,.45).lerp(P(z,.45),h-.20),a.clone().add(v(0,.214,0)),P(prev,.45).lerp(P(z,.45),h+.20),a.clone().sub(v(0,.214,0))];
        for(let j=0;j<4;j++)k.rod(w,0xaa4e27,pts[j],pts[(j+1)%4],.033);
        k.orb(m,brass,...a.toArray(),.074);
      }
    }
    for(let i=0;i<18;i++){
      const a=i/18,b=(i+1)/18;
      const prow=u=>v(side*(half(-5.1-1.88*u)-.051),.28+.74*u*u,-5.1-1.88*u);
      k.rod(m,gold,prow(a),prow(b),.067);
    }
  }
  // Gilt compass inlay and paired decorative stringers in the walking deck.
  for(const z of [-2.5,2.5]){
    const P=(a,r)=>v(sin(a)*r,.009,z+cos(a)*r);
    for(let i=0;i<64;i++) {
      const a=i*PI/32,b=a+PI/32;
      for(let r of [.82,.68,.23])k.quad(m,r===.68?jade:gold,P(a,r),P(b,r),P(b,r+.052),P(a,r+.052));
      if(i%4===0)k.quad(m,i%8?brass:gold,P(a,.14),P(a-.17,.29),P(a,i%8?.47:.65),P(a+.17,.29));
    }
  }
  for(const x of [-1.58,-1.52,1.52,1.58])k.box(m,brass,x,.002,0,.023,.005,9.7);
  k.box(m,brass,2.44,.028,0,.113,.063,3.32);
  // The crest of the bow rises just above the gunwale. Curved gilt
  // feathers flank a suspended sea-glass bead.
  k.box(w,lacquer,0,.43,-6.84,.24,.91,.24);
  k.box(m,gold,0,.78,-6.84,.29,.104,.29);
  for(const side of [-1,1]) {
    for(let j=0;j<3;j++) {
      const twig=u=>v(side*((.54-j*.11)*u),.8+.26*u+.098*j*u-.12*sin(PI*u),-6.84+.45*u);
      for(let i=0;i<8;i++)k.rod(m,gold,twig(i/8),twig((i+1)/8),.047-.003*i);
    }
  }
  k.orb(l,new T.Color(.18,1.69,1.87),0,1.034,-6.84,.238);
  k.put(new T.TorusGeometry(.169,.024,6,24),m,gold,v(0,1.034,-6.84),v(1,1,1));
  // Mainmast, stays and the bamboo battens of the junk sail.
  k.poleAt(w,walnut,0,4.82,4.25,.33,9.64);
  for(let y of [.12,.34,.45,2.66,3.12,7,8.68,9.14,9.32])k.poleAt(m,y<.4?dark:brass,0,y,4.25,y<.4?.61:.392,.129);
  k.orb(m,gold,0,9.65,4.25,.26,.43,.26);
  for(let x of [-1,1]) {
    for(let z of [2.88,5.69]){
      const foot=x*(half(z)-.26);
      k.poleAt(m,brass,foot,.16,z,.109,.33);
      k.poleAt(w,walnut,foot,.04,z,.18,.08);
      k.rod(w,flax,v(foot,.27,z),v(0,8.74,4.25),.029);
    }
    k.box(w,walnut,x*.68,.095,5.4,.47,.196,.192);
    for(let k2=0;k2<3;k2++){
      const foot=x*(.48+k2*.2);
      k.poleAt(m,gold,foot,.24,5.4,.06,.162);
      k.rod(w,flax,v(foot,.27,5.4),v(x*.08,6.88,4.25),.018);
    }
  }
  for(let j=0;j<9;j++) for(let i=0;i<8;i++){
    const u=j/8;
    k.rod(w,walnut,sailAt(i/8,u),sailAt((i+1)/8,u),j%4?.055:.11);
  }
  for(const side of [-1,1]) {
    for(let i=0;i<9;i++)k.rod(l,new T.Color(.28,1.87,1.97),v(side*(half(i*.5-2)+.015),-.64,i*.5-2),v(side*(half(i*.5-1.5)+.015),-.64,i*.5-1.5),.029);
  }
}
function sailAt(t,u){
  const f=t-.5;
  return v(f*(5.95-u*1.86)+1.1*u*u,3+5.69*u+f*(.43+u*.75),4.04-.67*sin(PI*t)*(.72+.28*sin(PI*u))+.47*f);
}

function brokenJunk(scene,s,rnd,api) {
  const group=new T.Group(), k=kit(), {timber:w,hardware:m}=s;
  buildHull(k,s,rnd,true);
  for(const side of [-1,1]){
    for(let i=0;i<14;i++){
      const z=-6.25+i*.91;
      const x=side*(half(z)-.12);
      const h=.35+rnd()*.83;
      k.rod(w,lacquer,v(x,-.03,z),v(x,h,z+.26*rnd()),.124);
      if(rnd()<.54) k.rod(w,walnut,v(x,h,z),v(x,h*.79,z+.64+rnd()*.62),.112);
    }
  }
  for(let i=0;i<22;i++){
    const sign=i%2===0?1:-1;
    const x=(rnd()-.5)*2.53,z=1.3+sign*(1.78+rnd()*.66);
    const a=v(x,-.12,z),b=v(x+(rnd()-.5)*1.16,rnd()*.58,z-sign*(1+rnd()*1.72));
    k.rod(w,i%3?walnut:0xa16d42,a,b,.098,.18);
    for(let j=0;j<3;j++){
      k.rod(w,0xc3955d,b,b.clone().add(v(.083*j-.093,.085*rnd(),-sign*(.06+rnd()*.23))),.024+rnd()*.023);
    }
  }
  // Snapped spar, bound mast foot and decaying coiled rope.
  k.poleAt(w,walnut,0,.97,-1.7,.42,2.04);
  for(let i=0;i<11;i++) {
    const a=i*TAU/11;
    k.rod(w,0xa76b36,v(.15*sin(a),1.88,-1.7+.15*cos(a)),v(.19*sin(a),2.08+rnd()*.46,-1.7+.19*cos(a)),.054);
    k.poleAt(w,flax,0,.15+.049*i,-1.7,.47+rnd()*.044,.045);
  }
  for(let i=0;i<65;i++){
    const rope=t=>v(1.11+(.41+.003*t)*sin(.51*t),.07+.002*t,-2.81+(.47+.002*t)*cos(.51*t));
    k.rod(w,flax,rope(i),rope(i+1),.049);
  }
  k.poleAt(m,brass,1.57,.124,-2.8,.12,.25);
  k.rod(w,flax,v(1.55,.17,-2.84),v(0,.39,-1.73),.045);
  // Shredded kelp wraps the deck and broken cap rail.
  for(let j=0;j<27;j++) {
    const x=(rnd()-.47)*3.09,z=-4.48+rnd()*4.15, len=.32+1.32*rnd(), f=rnd()*TAU;
    const blade=(a,sign)=>v(x-len*a,.068+.017*cos(f+a*6)+.11*a,
      z+.11*sin(f+a*6)+sign*(.053+.02*sin(a*PI*7))*(1-a*a));
    for(let i=0;i<8;i++){
      k.quad(w,[0x20524a,0x807d3e,0x566941][j%3],blade(i/8,-1),blade(i/8,1),blade((i+1)/8,1),blade((i+1)/8,-1));
    }
  }
  k.box(w,jade,.9,.15,3.79,1.31,.18,1.9);
  for(let x of [.34,1.46])k.box(m,brass,x,.25,3.79,.042,.038,1.83);
  for(let z of [2.96,4.62])k.box(m,brass,.88,.25,z,1.14,.038,.042);
  k.put(new T.TorusGeometry(.389,.043,6,22),m,brass,v(.91,.261,3.81),v(1,1,1),new T.Quaternion().setFromAxisAngle(v(1,0,0),PI/2));
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    k.rod(m,brass,v(.91,.261,3.81),v(.91+.36*cos(a),.261,3.81+.36*sin(a)),.035);
  }
  k.finish(group);
  group.position.set(3.9,1.48,51);
  group.rotation.set(.073,-.083,1.88,'YXZ');
  group.scale.setScalar(10/14);
  group.name='倾覆的乌篷船';
  scene.add(group);
  api.box(4.41,51,3.14,9.94,-.1,3.34,-.083);
  api.box(2.81,49.8,1.59,.63,0,1.61,-.083);
}

function ironwork(scene,s,rnd,api) {
  const k=kit(),{hardware:m,timber:w}=s;
  const stem=0x41454a, patina=0x517575;
  // The shank passes through a bound wooden stock. Chisel tips on the
  // recurved arms face upwards, ready to dig into the inverted seabed.
  k.poleAt(m,stem,0,4,0,.77,8.3);
  for(const y of [.19,.59,1.12,5.74,6.91,7.8])k.poleAt(m,y===6.91?brass:patina,0,y,0,1.01,.191);
  k.box(w,walnut,0,6.37,0,6.18,.71,.83);
  for(const x of [-2.93,-2.17,-.65,.65,2.17,2.93])k.box(m,brass,x,6.37,0,.19,.8,.93);
  for(const side of [-1,1]){
    const P=t=>v(side*3.39*t,.09+t*t*2.55,0);
    for(let i=0;i<11;i++){
      k.rod(m,stem,P(i/11),P((i+1)/11),.856-i*.046,.74,true);
      if(i%2===0)k.orb(m,brass,...P(i/11).add(v(0,0,.33-.01*i)).toArray(),.153);
    }
    const shape=new T.Shape();
    shape.moveTo(0,2.02);shape.lineTo(-.88,0);shape.lineTo(.77,0);shape.closePath();
    const blade=new T.ExtrudeGeometry(shape,{depth:.34,bevelSegments:1,bevelSize:.114,bevelThickness:.13});
    k.put(blade,m,patina,v(side*3.21,2.07,-.17),v(1,1,1),new T.Quaternion().setFromAxisAngle(v(0,0,1),-.38*side));
  }
  k.put(new T.TorusGeometry(.77,.221,8,28),m,patina,v(0,8.69,0),v(1,1,1));
  // A torn fishing net caught on the stock, with a few surviving floats.
  const net=(i,j)=>v(-2.86+.32*i+.14*sin(j*.55),6.18-.28*j-.66*sin(i*.24),.49+.26*sin(.43*j+.59*i));
  for(let i=0;i<14;i++) for(let j=0;j<15-3*sin(i*.57)+rnd()*2;j++) {
    if((i-5)**2+(j-8)**2<6+rnd()*4||rnd()<.095)continue;
    const offset=i+(j%2)*.5;
    for(const a of [-1,1])k.rod(w,flax,net(offset,j),net(offset+a*.5,j+1),.023);
    if(j===0&&i%3===0)k.orb(m,gold,...net(i,j).toArray(),.16);
  }
  const anchor=new T.Group();k.finish(anchor);
  const rig=[[-6,8.5,30,1,-.44],[-53,25,-54,1.7,.62],[67,19,7,1.32,-.72],[104,39,-87,1.22,-.25],[-94,24,57,1.76,.31]];
  const link=new T.TorusGeometry(.454,.113,api.mobile?4:6,api.mobile?11:20);
  const p=link.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)*1.63);
  link.computeVertexNormals();
  const pieces=[];
  for(const [x,y,z,a,rot] of rig) {
    // Bury the final links in the overhead tide, including the shortest
    // chain and the trough of a wave. Keep the original spacing at the stock.
    const base=y+a*9.91,step=a*1.19,count=Math.ceil((LEVEL+5-base)/step);
    for(let i=0;i<=count;i++) {
      const h=base+i*step,u=i/count;
      const at=v(x+u*u*9,h,z+u*u*6);
      const tangent=v(18*u,count*step,12*u).normalize();
      const q=new T.Quaternion().setFromUnitVectors(up,tangent)
        .multiply(new T.Quaternion().setFromAxisAngle(up,rot+(i+1)*PI*.5+i*.043));
      pieces.push(new T.Matrix4().compose(at,q,v(a,a,a)));
      if(i%7===2)api.glow(at.x,at.y,at.z,1.54*a,0x8be2df,.19);
    }
  }
  for(const part of anchor.children){
    const group=new T.InstancedMesh(part.geometry,part.material,rig.length);
    rig.forEach(([x,y,z,a,rot],i)=>group.setMatrixAt(i,new T.Matrix4().compose(v(x,y,z),
      new T.Quaternion().setFromAxisAngle(up,rot),v(a,a,a))));
    group.computeBoundingSphere();scene.add(group);
  }
  const chain=new T.InstancedMesh(link,new T.MeshStandardMaterial({color:0x414646,roughness:.61,metalness:.45}),pieces.length);
  chain.name='沉舟 · 贯海锚链';
  pieces.forEach((m,i)=>chain.setMatrixAt(i,m));
  chain.computeBoundingSphere();scene.add(chain);
}

export function buildShips(scene,api) {
  let seed=346013;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const s=paint(rnd),boat=new T.Group();
  boat.name='云渡 · 丹帆';
  const k=kit();
  buildHull(k,s,rnd,false);deck(k,s);k.finish(boat);
  brokenJunk(scene,s,rnd,api);
  ironwork(scene,s,rnd,api);
  const sail=new T.PlaneGeometry(1,1,22,32), pano=new T.Mesh(sail,s.silk);
  boat.add(pano);
  const silk=sail.attributes.position, uv=sail.attributes.uv, wind=[];
  // The hull shape, batten curvature and luff never change. Only move Z.
  // Keep the undeformed data in doubles so resuming matches a continuous sail.
  const rest=new Float64Array(silk.count*2);
  for(let i=0;i<silk.count;i++){
    const u=uv.getY(i),p=sailAt(uv.getX(i),u);
    silk.setXYZ(i,p.x,p.y,p.z);
    rest[i*2]=p.z;rest[i*2+1]=abs(sin(PI*8*u));
  }
  // The largest Z deflection is .185 m. Use a conservative fixed bound
  // instead of recomputing it per frame, including on the wreck clone.
  sail.computeBoundingSphere();sail.boundingSphere.radius+=.2;
  for(const [owner,x,y,z,sx,sy,sz,len] of [
    [boat,0,9.32,4.25,.69,-.12,.61,3.82],[boat,0,9.02,4.25,.53,-.24,.66,3.16],
    [scene,-8.63,14.78,28.9,1.18,-.42,.05,7.62],[scene,-8.59,14.68,28.98,.96,-.63,.1,6.05],
    [scene,2.87,2.69,54.22,-.68,-.23,-.62,3.14]
  ]){
    const geo=new T.PlaneGeometry(1,1,1,36),mesh=new T.Mesh(geo,s.silk);
    // The full wave and both hems stay within 1.1 m of the straight span.
    const mid=v(sx,sy,sz).multiplyScalar(len*.5);
    geo.boundingSphere=new T.Sphere(mid,mid.length()+1.1);
    mesh.position.set(x,y,z);owner.add(mesh);
    wind.push({geo,sx,sy,sz,len,owner});
  }
  function update(t,flight=0,shore=true){
    const swell=.085+.10*flight;
    for(let i=0;i<silk.count;i++){
      const sway=.7+.3*sin(t*3.5+uv.getX(i)*6+uv.getY(i)*10);
      silk.setZ(i,rest[i*2]-swell*rest[i*2+1]*sway);
    }
    silk.needsUpdate=true;sail.computeVertexNormals();
    for(const {geo,sx,sy,sz,len,owner} of wind){
      // The underwater wreck shares only the sail and two mast pennants.
      if(!shore&&owner!==boat)continue;
      const p=geo.attributes.position;
      for(let i=0;i<=36;i++){
        const u=i/36,d=u*len, a=u*10-t*(2.3+(owner===boat?flight*2:0))+len;
        const r=sin(a)*.43*u, width=(.044+.02*len)*(1-u*.59);
        for(let j=0;j<2;j++){
          const b=width*(j*2-1);
          p.setXYZ(i*2+j,sx*d+r*.68,sy*d+u*.52*cos(a)+b*cos(a*.46),d*sz+r+b*sin(a*.46));
        }
      }
      p.needsUpdate=true;geo.computeVertexNormals();
    }
  }
  update(0);
  return {boat,update};
}
