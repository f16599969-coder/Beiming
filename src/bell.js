import * as T from 'three';

// 方形盘道，八跑共 96 级。台阶平面和碰撞取自同一组落点。
const PI=Math.PI, TAU=2*PI;
function painted(w,h,draw){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d'),w,h);
  const tx=new T.CanvasTexture(el);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  tx.wrapS=tx.wrapT=T.RepeatWrapping;return tx;
}
function ornaments(rng){
  return painted(1536,768,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,0,h);
    ['#172b2d','#785939','#255154','#384d41','#756439','#364130','#153b41','#775637','#19282c'].forEach((s,i)=>bg.addColorStop(i/8,s));
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    for(let i=0;i<28000;i++){
      c.fillStyle=rng()>.45?'#0b1a246c':'#73dab344';
      c.fillRect(rng()*w,rng()*h,1+rng()*6,rng()*5);
    }
    const gold='#dfb363';
    c.strokeStyle=gold;c.lineWidth=4;
    for(let y of [23,34,99,109,204,218,560,572,664,673,720,737])c.strokeRect(-8,y,w+16,2);
    function circle(x,y,r,col,w){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
    }
    for(let x=0;x<w;x+=48){
      for(let y of [66,695]){
        c.save();c.translate(x,y);c.scale(1,y===66?1.1:.7);
        c.strokeStyle='#e7b467';c.lineWidth=4;
        c.stroke(new Path2D('M0 -19 L45 -19 L45 19 L4 19 L4 -9 L34 -9 L34 9 L15 9 L15 0 L24 0'));
        c.restore();
      }
      for(let y of [160,619]){
        circle(x,y,11,'#442c1e',8);circle(x-2,y-2,10,gold,5);
      }
    }
    for(let i=0;i<8;i++){
      c.save();c.translate(96+i*192,388);
      for(let j of [85,73,67])circle(0,0,j,gold,3);
      c.strokeStyle='#8fcca5';c.lineWidth=2;
      for(let k=0;k<8;k++){
        c.rotate(PI/4);
        c.stroke(new Path2D('M0 2 C-24 -8 -29 -36 0 -62 C26 -34 19 -9 0 2'));
      }
      c.strokeStyle=gold;c.lineWidth=3;
      for(let sign of [1,-1]){
        c.save();c.scale(1,sign);
        c.stroke(new Path2D('M-96 148 Q0 156 31 123 C48 96 3 94 4 116 C3 129 23 128 19 115 M-96 124 Q-54 90 -8 107 Q-30 143 -62 122 Q-53 112 -40 123 M31 123 Q61 93 96 100 M-96 100 Q-75 64 -78 31 Q-45 88 -18 96 M54 144 Q62 114 96 114 M96 132 Q93 160 70 142 Q70 127 89 124'));
        c.restore();
      }
      c.restore();
    }
  });
}
function lattice(rng){
  return painted(1024,512,(c,w,h)=>{
    c.fillStyle='#331e19';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=128){
      let wash=c.createLinearGradient(0,16,0,482);
      ['#381510',rng()>.42?'#fdb95d':'#aa4623','#722616','#35150e'].forEach((color,i)=>wash.addColorStop(i/3,color));
      c.fillStyle=wash;c.fillRect(x+11,25,106,340);
      c.strokeStyle='#55291e';c.lineWidth=5;
      for(let j=0;j<4;j++){
        const r=x+10+27*j;
        for(let i=0;i<8;i++)c.strokeRect(r,25+i*42,27,42);
      }
      c.lineWidth=4;c.strokeStyle='#b4773a';c.strokeRect(x+7,17,114,355);
      c.strokeStyle='#5f2919';c.strokeRect(x+11,382,106,110);
      c.save();c.translate(x+64,434);c.rotate(.785);c.strokeStyle='#996638';c.strokeRect(-28,-28,56,56);c.restore();
    }
  });
}
export function buildBell(scene,api){
  const X=65, deck=28.8, C=new T.Group();scene.add(C);C.position.x=X;
  C.name='鲲鸣钟楼';
  C.userData.primeLighting=true;
  const ruin=api.ruin;
  ruin?.begin(C.name,X,0,13.72,13.72,0,[40.6],196);
  ruin?.bell(C);
  ruin?.part(X,0,23.22,23.22,deck-.37,deck+.16);
  ruin?.part(X-13.4,0,1.4,7.35,4,5.64);
  for(const side of [-1,1])ruin?.part(X-13.4,side*2.43,.49,.49,0,5.6);
  const red=0x8c271a, brown=0x48251e, brass=0xd79a48, bronze=0x986139, jade=0x225057, stone=0x8e8171;
  const batches=[], O=new T.Object3D(), axis=new T.Vector3(0,1,0);
  const plain=new T.MeshStandardMaterial({roughness:.79});
  const gold=new T.MeshStandardMaterial({color:0xe8ac57,metalness:.31,roughness:.4,emissive:0x5b3208,emissiveIntensity:.48});
  function batch(geo,mat=plain){
    const items=[];batches.push({geo,mat,items});
    return (col,x,y,z,w,h,d,rotation)=>{
      O.position.set(x,y,z);O.scale.set(w,h,d);O.rotation.set(0,0,0);
      if(rotation?.isQuaternion)O.quaternion.copy(rotation);
      else if(rotation)O.rotation.y=rotation;
      O.updateMatrix();items.push({color:new T.Color(col),matrix:O.matrix.clone()});
    };
  }
  const cube=new T.BoxGeometry(), block=batch(cube), post=batch(new T.CylinderGeometry(.5,.5,1,12));
  const lamp=batch(new T.SphereGeometry(.5,12,9),new T.MeshBasicMaterial({color:0xffb241}));
  const screen=lattice(api.rng);
  const panel=batch(cube,new T.MeshStandardMaterial({map:screen,emissiveMap:screen,emissive:0xf38d48,emissiveIntensity:.6}));
  const pavement=painted(1024,1024,(c,w,h)=>{
    const r=api.rng;
    c.fillStyle='#312923';c.fillRect(0,0,w,h);
    for(let y=0;y<1024;y+=128)for(let x=y%256?-128:0;x<1024;x+=256){
      const grad=c.createLinearGradient(0,y,0,y+128), base=75+11*r();
      grad.addColorStop(0,'#dec99e');grad.addColorStop(.035,'hsl(29 12% '+base+'%)');
      grad.addColorStop(.956,'hsl(31 9% '+(base-9)+'%)');grad.addColorStop(1,'#524842');
      c.fillStyle=grad;c.fillRect(x+1,y+1,254,126);
    }
    for(let i=0;i<39000;i++){
      c.fillStyle=r()>.45?'#2b221728':'#ffffff4c';c.fillRect(r()*w,r()*h,.7+r()*6,r()*4);
    }
  });
  const floor=batch(cube,new T.MeshStandardMaterial({map:pavement,roughness:.8}));
  function bar(col,a,b,w){
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length();
    block(col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,len,w,new T.Quaternion().setFromUnitVectors(axis,d.normalize()));
  }
  function solid(x,z,w,d,y,top){const b=api.box(x+X,z,w,d,y,top);if(b)ruin?.block(b)}
  function slab(x,z,w,d,top,h,col){
    (top===deck&&h===.38?floor:block)(col,x,top-h*.5,z,w,h,d);solid(x,z,w,d,top-h,top);
  }
  function lantern(x,y,z,s){
    post(brown,x,y+s*.93,z,.042,s*.72,.042);
    lamp(0xff9757,x,y,z,.86*s,1.21*s,.86*s);
    for(let k of [-1,1])post(brass,x,y+k*.53*s,z,.53*s,.12*s,.53*s);
    post(red,x,y-s*.99,z,.093*s,.89*s,.093*s);
    ruin?.glow(x+X,y,z);
    api.glow(x+X,y,z,s*3.7,0xff6217,.34);
  }
  function rail(x,z,y,u,v,end,steps=3){
    for(let i=0;i<=steps;i++){
      let s=i/steps,px=x+(u-x)*s,pz=z+(v-z)*s,py=y+(end-y)*s;
      block(brown,px,py+.42,pz,.16,1.17,.16);
      block(brass,px,py+.98,pz,.194,.11,.194);
    }
    for(let h of [.33,.88])bar(h>.4?red:bronze,[x,y+h,z],[u,end+h,v],.12);
    // A continuous low rail, split into steps to preserve headroom below it.
    for(let i=0;i<steps;i++){
      let s=(i+.5)/steps,px=x+(u-x)*s,pz=z+(v-z)*s,py=y+(end-y)*s;
      solid(px,pz,Math.abs(u-x)/steps+.1,Math.abs(v-z)/steps+.1,py-.23,py+.94);
    }
  }
  // West gate and the open turn at the entrance.
  for(let z of [-2.43,2.43]){
    post(red,-13.4,2.8,z,.43,5.6,.43);solid(-13.4,z,.47,.47,0,5.6);
    for(let y of [.29,4.9,5.45])post(brass,-13.4,y,z,.59,.17,.59);
    lantern(-13.6,3.42,z,.8);
  }
  block(brown,-13.4,5.25,0,1.3,.38,7.35);
  block(brass,-13.4,5.51,0,1.72,.105,7.63);
  const plaque=painted(512,164,(c,w,h)=>{
    c.fillStyle='#1e3032';c.fillRect(0,0,w,h);
    c.strokeStyle='#d49545';c.lineWidth=5;c.strokeRect(8,8,w-16,h-16);c.strokeRect(17,17,w-34,h-34);
    c.fillStyle='#ffe0a3';c.font='bold 101px KaiTi, STKaiti, serif';c.textAlign='center';c.textBaseline='middle';c.fillText('鲲鸣钟楼',w*.5,h*.51);
  });
  const sign=new T.Mesh(new T.PlaneGeometry(3.86,1.25),new T.MeshBasicMaterial({map:plaque}));
  sign.rotation.y=-PI/2;sign.position.set(-14.11,4.47,0);C.add(sign);
  // Brass-bound threshold turns along the first rise.
  block(stone,-13,.035,.58,6.17,.07,3.8);
  for(let z of [-1.14,2.28])block(brass,-13,.078,z,6.16,.016,.058);
  for(let x of [-11.6,-10.4,-9.2])for(let d of [-1,1]){
    const z=x===-9.2?.1:.49;
    if(x===-9.2)bar(brass,[x,.097,z],[x+d*.31,.097,z+.38],.071);
    else bar(brass,[x,.097,z],[x-.36,.097,z+d*.32],.071);
  }
  // The outer staircase rises exactly 14.4 m on each complete revolution.
  const corners=[[-9.5,-9.5],[9.5,-9.5],[9.5,9.5],[-9.5,9.5]];
  for(let lap=0;lap<2;lap++)for(let side=0;side<4;side++){
    const [x,z]=corners[side],[u,v]=corners[(side+1)%4];
    const dx=(u-x)/19,dz=(v-z)/19;
    const y=1.8+lap*14.4+side*3.6;
    ruin?.part(X+x,z,4.2,4.2,y-.44,y+.17);
    slab(x,z,4.2,4.2,y,.44,stone);
    rail(x+Math.sign(x)*2,z-2.03,y,x+Math.sign(x)*2,z+2.03,y,2);
    rail(x-2.03,z+Math.sign(z)*2,y,x+2.03,z+Math.sign(z)*2,y,2);
    const kx=x+Math.sign(x)*1.94,kz=z+Math.sign(z)*1.94;
    // Single continuous column per corner, shared between both flights.
    if(lap===1){
      const top=side===3?y+2.92:deck+.39;
      post(red,kx,.5*top,kz,.38,top,.38);
      if(side!==3){
        const ix=Math.sign(x),iz=Math.sign(z);
        for(let h of [1.02,3.3]){
          bar(brown,[kx,deck-h,kz],[kx-ix*(h+.58),deck-.39,kz],.25);
          bar(brown,[kx,deck-h,kz],[kx,deck-.39,kz-iz*(h+.58)],.25);
        }
        post(brass,kx,deck-1.2,kz,.46,.13,.46);
      }
    }
    if(y>3){
      bar(brown,[kx,y-3.15,kz],[kx+dx*3.76,y-.37,kz+dz*3.76],.27);
      bar(brown,[kx,y-3.15,kz],[kx-dz*3.76,y-.45,kz+dx*3.76],.27);
    }
    for(const h of [.4,1,2.9])if(y>h)post(brass,kx,y-h,kz,.46,.12,.46);
    for(let i=0;i<2;i++){
      const xx=x+dx*2.1+dz*(i?1.7:-1.7), zz=z+dz*2.1-dx*(i?1.7:-1.7);
      if(lap===1&&side===3)bar(red,[xx,y-.3,zz],[xx+dx*7.4,y+1.45,zz+dz*7.4],.25);
      else bar(red,[xx,y-.3,zz],[xx+dx*14.8,y+3.3,zz+dz*14.8],.25);
    }
    bar(brown,[kx,y+2.84,kz],[kx,y+2.84,kz-Math.sign(z)*.83],.097);
    lantern(kx,y+1.91,kz-Math.sign(z)*.72,.67);
    for(let i=0;i<12;i++){
      const f=2.1+(i+.5)*14.8/12,off=(lap===1&&side===3&&i>=6)?-28.8:0;
      const py=y+(i+1)*.3+off;
      const px=x+dx*f,pz=z+dz*f;
      const w=dx?14.8/12+.001:4.2,d=dz?14.8/12+.001:4.2;
      if(i%3===1)ruin?.part(X+px,pz,dx?3*w:w,dz?3*d:d,py-.79,py+.31);
      slab(px,pz,w,d,py,.49,i%2?0x877668:0x9c8673);
      block(bronze,px-dx*.571,py+.008,pz-dz*.571,dx?.082:4.2,.018,dz?.082:4.2);
      for(let a of [-1,1])block(brass,px+a*dz*1.44,py+.009,pz+a*dx*1.44,dx?w:.057,.022,dz?d:.057);
    }
    const a=x+dx*2.1+2*dz,b=z+dz*2.1-2*dx;
    if(side===3&&lap===1){
      rail(a,b,y,a+dx*7.4,b+dz*7.4,y+1.8,4);
      rail(a,b+dz*10.1,.66,a,b+dz*14.8,1.8,3);
    }else rail(a,b,y,a+dx*14.8,b+dz*14.8,y+3.6,7);
  }
  // A five-section pavilion. Swept corner curves share endpoints between
  // neighbouring roof faces; brass ridge lines meet at the raised finials.
  const rv=[],ri=[],rt=[];
  function eave(y,r,cap,height){
    for(let f=0;f<4;f++){
      const A=f*PI/2,s=Math.round(Math.sin(A)),c=Math.round(Math.cos(A));
      const pos=(u,t)=>{
        let w=cap+(r-cap)*t;
        return [w*(c*u+s),y+height*Math.pow(1-t,1.87)+Math.pow(Math.abs(u),3.75)*t*t*r*.178,w*(c-s*u)];
      };
      for(let j=0;j<=14;j++)for(let i=0;i<=24;i++){
        let id=rv.length/3;rv.push(...pos(i/12-1,j/14));rt.push(i*2,j/3.5);
        if(i&&j)ri.push(id-26,id-25,id,id-26,id,id-1);
      }
      for(let j=0;j<12;j++)bar(brass,pos(1,j/12),pos(1,(j+1)/12),.171);
      for(let i=0;i<24;i++){
        const a=pos(i/12-1,1),b=pos((i+1)/12-1,1);
        bar(brass,a,b,.131);a[1]-=.16;b[1]-=.16;bar(red,a,b,.202);
      }
      const [x,h,z]=pos(1,1);
      post(brass,x,h+.184,z,.218,.72,.218);
      if(y>26||y<8)lantern(x,h-1.31,z,.67);
    }
  }
  solid(0,0,13.66,13.66,0,deck);
  for(let k=0;k<4;k++){
    let y=k*7.2;
    block(0x433f36,0,y+.4,0,13.7,.8,13.7);
    panel(0xffffff,0,y+3.58,0,12.38,5.88,12.38);
    for(let h of [.79,5.18,5.73]){
      block(red,0,y+h,0,13.48,.34,13.48);
      block(brass,0,y+h+.13,0,13.7,.081,13.7);
    }
    for(let f=0;f<4;f++){
      let a=f*PI/2,s=Math.round(Math.sin(a)),c=Math.round(Math.cos(a));
      for(let i=-2;i<2;i++){
        let x=(i*c+s)*3.18+s*3.18,z=(c-i*s)*3.18+c*3.18;
        post(red,x,y+3.21,z,.48,6,.48);
        for(let h of [1.09,4.85])post(brass,x,y+h,z,.55,.13,.55);
        block(jade,x,y+5.4,z,1.32,.56,1.32);
      }
    }
    eave(y+5.8,7.36,5.9,1.4);
  }
  // Open stairwell on the southwest corner, leaving >2 m at the head.
  slab(2.1,-2.1,19,19,deck,.38,stone);
  slab(-9.5,-5.8,4.2,11.6,deck,.38,stone);
  slab(3.95,9.5,15.3,4.2,deck,.38,stone);
  rail(-11.46,0,deck,-11.46,-11.46,deck,5);
  rail(-11.46,-11.46,deck,11.46,-11.46,deck,9);
  rail(11.46,-11.46,deck,11.46,11.46,deck,9);
  rail(11.46,11.46,deck,-3.7,11.46,deck,7);
  rail(-7.31,.31,deck,-7.31,7.32,deck,3);
  rail(-7.31,7.32,deck,-3.75,7.32,deck,2);
  rail(-3.68,7.32,deck,-3.68,11.45,deck,2);
  for(let x of [-5.54,5.54])for(let z of [-4.12,4.12]){
    post(red,x,deck+3.91,z,.55,7.82,.55);solid(x,z,.56,.56,deck,deck+7.82);
    for(let y of [.26,.68,6.4,7.05])post(brass,x,deck+y,z,.77,.19,.77);
    block(jade,x,deck+7.21,z,1.7,.45,1.84);
    lantern(x,deck+5.03,z+.58,.94);
  }
  for(let z of [-4.12,4.12])block(red,0,deck+7.05,z,12.55,.61,.74);
  for(let x of [-5.54,0,5.54])block(brown,x,deck+7.01,0,.78,.67,11.46);
  eave(deck+7.4,8.07,.71,4.87);
  post(brass,0,deck+12.5,0,.37,3.5,.37);
  for(let j=0;j<5;j++)post(brass,0,deck+12.34+j*.375,0,1.48-.24*j,.208,1.48-.24*j);
  lamp(0xffab41,0,deck+14.23,0,.42,.42,.42);
  const roofGeo=new T.BufferGeometry();
  roofGeo.setAttribute('position',new T.Float32BufferAttribute(rv,3));
  roofGeo.setAttribute('uv',new T.Float32BufferAttribute(rt,2));roofGeo.setIndex(ri);roofGeo.computeVertexNormals();
  const tile=painted(64,128,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    ['#12282e','#41555a','#364345','#162526','#668790','#174040'].forEach((v,i)=>g.addColorStop(i/5,v));
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#728685';c.fillRect(0,2,w,4);c.fillStyle='#09161b';c.fillRect(0,118,w,10);
  });
  const roof=new T.Mesh(roofGeo,new T.MeshStandardMaterial({map:tile,side:T.DoubleSide,roughness:.6}));
  roof.castShadow=roof.receiveShadow=true;C.add(roof);
  // Bell and striking log have independent pendulum pivots.
  const bell=new T.Group(),hammer=new T.Group();bell.position.set(0,deck+6.5,-.3);hammer.position.set(3.87,deck+6.78,-.3);C.add(bell,hammer);
  const skin=ornaments(api.rng);
  const metal=new T.MeshStandardMaterial({map:skin,roughness:.48,metalness:.48,emissiveMap:skin,emissive:0xf2a755,emissiveIntensity:.4,side:T.DoubleSide});
  const curve=[[1.72,-5.54],[1.9,-5.55],[1.93,-5.43],[1.79,-5.21],[1.68,-4.86],[1.59,-4.47],[1.53,-3.99],[1.49,-3.51],[1.45,-3.02],[1.41,-2.54],[1.35,-2.14],[1.28,-1.91],[1.21,-1.73],[1.08,-1.57],[.96,-1.44],[.77,-1.33],[.46,-1.29],[0,-1.29]];
  const shell=new T.Mesh(new T.LatheGeometry(curve.map(([r,y])=>new T.Vector2(r,y)),80),metal);
  shell.castShadow=true;bell.add(shell);
  for(let [y,r] of [[-5.5,1.92],[-5.31,1.89],[-4.76,1.68],[-4.59,1.64],[-2.19,1.38],[-2.03,1.34],[-1.42,.965]]){
    let hoop=new T.Mesh(new T.TorusGeometry(r,.039,6,64),gold);hoop.position.y=y;hoop.rotation.x=PI/2;bell.add(hoop);
  }
  for(let i=0;i<2;i++){
    const loop=new T.Mesh(new T.TorusGeometry(.45,.117,8,32),gold);
    loop.rotation.y=i*PI/2;loop.position.y=-.392-i*.54;bell.add(loop);
  }
  solid(0,-.3,3.57,3.57,deck,deck+5.3);
  const log=new T.Mesh(new T.CylinderGeometry(.336,.336,3.88,22),new T.MeshStandardMaterial({color:0x713723}));
  log.rotation.z=PI/2;log.position.y=-4.79;hammer.add(log);
  const rope=new T.MeshStandardMaterial({color:0x886440});
  for(let s of [-1,1]){
    for(let x of [1.29,1.55,1.84]){
      const trim=new T.Mesh(new T.CylinderGeometry(.351,.351,.1,24),gold);
      trim.position.set(x*s,-4.79,0);trim.rotation.z=PI/2;hammer.add(trim);
    }
    const cord=new T.Mesh(new T.CylinderGeometry(.046,.046,4.7,8),rope);
    cord.position.set(1.3*s,-2.35,0);hammer.add(cord);
  }
  solid(3.87,-.3,3.93,.68,deck+1.6,deck+2.33);
  for(let r of [2.21,2.45,3.33,3.46]){
    const ring=new T.Mesh(new T.RingGeometry(r-.033,r+.034,72),gold);ring.rotation.x=-PI/2;ring.position.set(0,deck+.023,-.3);C.add(ring);
  }
  ruin?.glow(X,deck+1.6,-.3);
  ruin?.end();
  api.glow(X,deck+1.6,-.3,5.85,0xff9b32,.28);
  for(const {geo,mat,items} of batches){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    mesh.receiveShadow=true;mesh.castShadow=!mat.isMeshBasicMaterial;C.add(mesh);
  }
  return {
    target:new T.Vector3(X,deck,-6),
    update(t,ring=0){
      bell.rotation.z=ring*Math.sin(5.72*t)*.092;
      hammer.rotation.z=ring*Math.cos(5.72*t)*.131;
      metal.emissiveIntensity=.42+.09*Math.sin(t*1.52)+ring*2.1;
      gold.emissiveIntensity=.41+ring*3.1;
    }
  };
}
