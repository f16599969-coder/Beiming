import {features,portraitProgram,silkProgram,hairProgram,satin} from './avatar'
import {crimson} from './heroFabric'
import {drapeNormals} from './drapeNormals'
import {flowSilk} from './flowSilk'
import {silkHair} from './immortalHair'
import {finery} from './regalia'
import * as T from 'three';
import {momentum,ribbon,swordForms} from './travelerMotion'

// Every rigid part is a single draw. The radius tables describe the cut of
// each garment from foot to neck. Local forward is -Z.
const TAU = Math.PI * 2, {sin, cos, max, min, abs, pow} = Math;
function tapestry(redSilk=false){
  const el=document.createElement('canvas'); el.width=1024; el.height=1536;
  const c=el.getContext('2d'), gold=redSilk?'#edbc67':'#dfb76a', pale='#ffefc8', red=redSilk?'#811628':'#326568';
  c.scale(2,2);
  let wash=c.createLinearGradient(0,0,0,768);
  ;(redSilk?[[0,'#580e1d'],[.18,'#ae1723'],[.42,'#cb2027'],[.78,'#8e1524'],[1,'#340e20']]:
    [[0,'#36656a'],[.08,'#9fd8c9'],[.3,'#e5f5ec'],[.52,'#c5e3de'],[.748,'#67aea8'],[.9,'#1b5962'],[1,'#162945']]).forEach(([p,v])=>wash.addColorStop(p,v));
  c.fillStyle=wash;c.fillRect(0,0,512,768);
  function line(p,color=gold,w=2,fill){
    const path=new Path2D(p);
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke(path)}
  }
  function arc(x,y,r,color,w,start=0,end=TAU){
    c.beginPath(); c.arc(x,y,r,start,end); c.lineWidth=w; c.strokeStyle=color; c.stroke();
  }
  // Brocade, twin piping and the receding wave border.
  for(let y=0;y<820;y+=22)for(let x=y%44?-22:0;x<550;x+=44){
    for(let r=8;r<=24;r+=5)arc(x,y,r,redSilk?'#ffb4752a':'#d7f5e947',1,Math.PI,TAU);
  }
  for(let s of [1,-1]){
    c.save();c.translate(s===1?0:512,0); c.scale(s,1);
    for(let x of [5,14,25]){c.fillStyle=x===14?'#9d622a':gold;c.fillRect(x,0,x===5?6:2,768)}
    for(let i=0;i<8;i++){
      c.save();c.translate(26,72*i+62);
      line('M0 0 C1 26 39 39 37 10 C35 -5 16 -1 17 10 C19 20 29 15 25 10 M0 14 C10 39 33 26 30 53 C23 38 7 44 0 55',gold,3);
      c.restore();
    }
    line('M0 681 C55 663 35 548 123 550 C176 551 179 620 119 608 C95 604 104 573 126 586 Q115 565 95 584 C86 642 78 660 187 707 Q230 729 256 719 V768 H0 Z',gold,4,redSilk?'#370c20':'#133449');
    line('M0 703 C80 657 65 517 153 568 M0 724 C70 671 79 583 100 557 M151 559 Q182 574 167 597 Q195 567 151 559 M112 633 C178 657 156 584 211 610 Q165 602 205 541 C177 557 160 574 163 598 Q173 620 112 633',gold,3);
    for(let i=0;i<6;i++)line('M'+(0+i*15)+' 768 Q114 '+(644-i*2)+' 255 '+(730+i*7),'#f2c67c',2);
    c.restore();
  }
  if(!redSilk){
    // Six ridges of blue-green hills dissolve into the sea of cloud.
    for(let j=0;j<6;j++){
      c.beginPath();c.moveTo(0,712)
      for(let x=0;x<=512;x+=2){
        const y=489+31*j+44*sin(.019*x+j*1.98)+21*cos(.047*x+1.8*j)+7*sin(.165*x+j*.36)+5*cos(.41*x)
        c.lineTo(x,y)
      }
      c.lineTo(512,750);c.lineTo(0,750);c.fillStyle='rgba(15,57,76,'+(.079+j*.034)+')';c.fill()
      c.lineWidth=1.14;c.strokeStyle='#f5ce8d89';c.stroke()
    }
    for(let j=0;j<142;j++){
      const x=51+(j*241.021)%411,y=413+(j*129.521)%262
      c.fillStyle='#f7d787b8';c.fillRect(x,y,1.11+j%9,1.11)
    }
  }
  // Sun disc, a crane in flight, tail feathers curling into a cloud.
  c.save(); c.translate(256,244);
  if(!redSilk){
    c.beginPath();c.arc(0,0,104,0,TAU)
    const moon=c.createLinearGradient(0,-104,0,110)
    moon.addColorStop(0,'#17354c');moon.addColorStop(1,'#206c71')
    c.fillStyle=moon;c.fill()
  }
  for(const [r,w] of [[115,2],[107,5],[96,1]])arc(0,0,r,gold,w);
  for(let i=0;i<24;i++){c.rotate(TAU/24);c.fillStyle=gold;c.fillRect(-1.5,96,3,6)}
  line('M-6 34 Q-27 5 -10 -24 C-3 -35 -23 -34 -16 -53 C-11 -66 1 -67 13 -63 L42 -55 L11 -55 Q-6 -55 -4 -47 C13 -20 3 -10 17 11 L5 38 Z',pale,1,pale);
  for(let s of [1,-1]){
    c.save();c.scale(s,1);
    for(let i=0;i<9;i++){
      c.save(); c.translate(4,16);c.rotate(i*.127);
      line('M-4 5 Q34 -64 139 -111 Q85 -49 27 -5 Q19 5 -4 5',red,2,i<3?pale:gold);
      c.restore()
    }
    line('M0 21 Q48 14 70 89 C41 51 15 68 4 46 Q10 102 47 147 Q10 128 0 89',gold,2,gold);
    c.restore();
  }
  line('M0 15 C-48 141 86 179 5 271 C58 245 79 181 41 126 M0 53 C-12 105 -105 146 -35 253 C-40 181 35 177 0 85 M1 77 Q42 150 0 191 C-28 218 -6 276 0 285',gold,4);
  c.restore();
  c.save();c.globalCompositeOperation='overlay';
  for(let i=0;i<1024;i++){
    c.fillStyle=i%2?'#380d0c55':'#ffc28666';c.fillRect(i*.5,0,.45,768);
  }
  for(let i=0;i<1536;i++){
    c.fillStyle=i%2?'#fff8ca44':'#31090566';c.fillRect(0,i*.5,512,.47);
  }
  c.restore();c.setLineDash([1,2]);c.strokeStyle='#ffe6b3';c.lineWidth=.65;c.strokeRect(3,2,506,763);
  const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// The inner robe follows the hip, knee and ankle. The hanging portion of
// each wide sleeve is carried by the elbow with a gravity-biased free hem.
function wideSilk(parent,material,cols,rows){
  const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((cols+1)*(rows+1)*6),3)
  const uv=[],indices=[],colors=[]
  for(const side of [-1,1])for(let k=0;k<=rows;k++)for(let j=0;j<=cols;j++){
    const i=uv.length/2,u=j/cols,v=k/rows
    const rim=cols===27&&rows===18?.26:.237
    uv.push(side>0?u*rim:1-u*rim,1-v)
    const l=.69+.106*sin(41*u+.56*sin(v*8))
    colors.push(l,l,l)
    if(k&&j)indices.push(i-cols-2,i-cols-1,i-1,i-cols-1,i,i-1)
  }
  geo.setAttribute('position',p);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false;parent.add(mesh)
  return {p,cols,rows,finish(){p.needsUpdate=true;drapeNormals(geo)}}
}

function createRobes(torso,pelvis,limbs,material,lite){
  const sleeve=wideSilk(torso,material,lite?12:27,lite?9:18)
  const robe=wideSilk(pelvis,material,lite?11:27,lite?10:19)
  const pose=new T.Quaternion(),fore=new T.Quaternion(),centre=new T.Vector3(),bend=new T.Vector3(),vtx=new T.Vector3()
  function sleeves(t,walk,fly,wind,water,action,flow){
    const {p,cols,rows}=sleeve
    let n=0
    for(const {s,arm,elbow} of limbs){
      const a=arm.quaternion
      const pressure=flow.cross*.222+flow.twist*.134*action
      bend.copy(elbow.position).applyQuaternion(a)
      fore.multiplyQuaternions(a,elbow.quaternion)
      for(let k=0;k<=rows;k++){
        const v=k/rows,q=max(0,min(1,(v-.32)*3.21))
        pose.copy(a).slerp(fore,q)
        if(v<.5)centre.set(0,-.578*v,0).applyQuaternion(a)
        else centre.set(0,-.452*(v-.5),0).applyQuaternion(fore).add(bend)
        centre.add(arm.position)
        for(let j=0;j<=cols;j++){
          const u=j/cols,b=TAU*u,w=.62*sin(7*b+v*2.85+t*.17)+.38*cos(12*b-v*4.2)
          const c=.94+.06*cos(b),radius=(.088+.042*v+.018*v*v)*(1+.103*w)
          const back=(cos(b)+1)*.5
          const tail=v*v*back*(1-water*.74)*(1-.27*flow.guard)
          vtx.set(sin(b)*radius*c*.97,0,cos(b)*radius*1.21).applyQuaternion(pose)
          const sway=sin(t*.68-2.46*v+s)
          const foldY=flow.lift*.126+flow.luff*.059
          const depth=.113+.22*wind+.054*sin(t*.82-v*5.51+s)+.073*walk+.062*fly
          const bias=(1-water)*flow.speed*.051
          p.setXYZ(n++,centre.x+vtx.x+s*(.02*v+.071*tail+.042*tail*sway)+tail*(pressure-bias),
            centre.y+vtx.y-tail*(.191+.039*action+.041*sway+foldY-.113*wind)-.016*v*w,
            centre.z+vtx.z+tail*depth)
        }
      }
    }
    sleeve.finish()
  }
  function skirt(t,walk,fly,wind,water,turn,flow){
    const {p,cols,rows}=robe
    let n=0
    for(const {s,thigh,shin} of limbs){
      fore.multiplyQuaternions(thigh.quaternion,shin.quaternion)
      for(let k=0;k<=rows;k++){
        const v=k/rows,d=.852*v-.062
        // A continuous fold bridges the knee, instead of gluing silk
        // to the abrupt change between the thigh and the shin.
        const foldDist=Math.max(0,Math.min(.3,d-.26))
        const shinLength=foldDist*foldDist/.6+Math.max(0,d-.56)
        centre.set(0,shinLength-d,0).applyQuaternion(thigh.quaternion)
        if(shinLength)centre.add(vtx.set(0,-shinLength,0).applyQuaternion(fore))
        const shape=Math.min(1,3.51*v)
        for(let j=0;j<=cols;j++){
          const u=j/cols,b=Math.PI*u
          const fold=.011*sin(39*u+1.7*v+.45*sin(t-4*v+s))+.006*sin(77*u-1.43*v)
          const flutter=v*v*(.027+.069*wind)*sin(t*.83+u*4-v*5)
          const widen=(.173+.05*shape+.051*v*v+fold)*sin(b)
          const x=s*(-.009+.007*v+.041*v*v+widen+.064*wind*v)+centre.x*(.89-.27*u)*v
          const y=centre.y+.043*v*u+.037*v*cos(6*u)*v+flutter*.281
          const z=-(.124+.085*shape+.029*v+fold)*cos(b)+centre.z*(.829+.13*cos(b)-.17*v*u)+flutter
          // Air presses the rear hem backwards. The front edge follows the
          // shin, remaining outside the leading knee when the hips turn.
          const drag=v*v*(.18+.82*u)
          const depth=.047+.063*walk+.137*wind+.164*fly+.093*water
          const bias=drag*fly*(.134+.084*wind)
          p.setXYZ(n++,x+drag*(.163*flow.cross+.071*turn+.111*flow.twist)-bias,
            y+drag*(.037+.103*wind+.033*fly+.069*water-.041*flow.lift),
            z+drag*depth)
        }
      }
    }
    robe.finish()
  }
  return (t,walk,fly,wind,water,turn,action,flow)=>{
    sleeves(t,walk,fly,wind,water,action,flow);skirt(t,walk,fly,wind,water,turn,flow)
  }
}

// Coordinates are expressed in each bone's local frame. The inverse bind
// matrices are identities, allowing rigid details, fingers and costume armour
// to share a single draw without allocating new geometry for each rival.
const patterns=new Map(),templates=new Map()
let fiberMap
export function makeTraveler({rival=0}={}){
  const lite=!!rival
  const root=new T.Group()
  root.name=lite?'御风剑客':'渡海人'
  const bones=[]
  function joint(parent,x=0,y=0,z=0){
    const g=new T.Bone()
    g.position.set(x,y,z);parent.add(g);bones.push(g)
    return g
  }
  const pivot=joint(root,0,1.04),waterOrigin=joint(pivot,0,-1.04)
  const pelvis=joint(waterOrigin,0,.91), torso=joint(pelvis), head=joint(torso,0,.60)
  const crown=joint(head,0,.228,.052),sword=joint(pelvis,-.198,.104,.012)
  const charm=joint(torso,.154,.117,-.065)
  const eyes=joint(head,0,.104,0),limbs=[],fingers=[]
  for(const s of [-1,1]){
    const thigh=joint(pelvis,s*.085),shin=joint(thigh,0,-.41),foot=joint(shin,0,-.411)
    const arm=joint(torso,s*.177,.45),elbow=joint(arm,0,-.289),hand=joint(elbow,0,-.265)
    const limb={s,thigh,shin,foot,arm,elbow,hand}
    limbs.push(limb)
    if(lite)for(let j=0;j<4;j++)fingers.push({s,j,knuckle:joint(hand,0,-.06,-.031+.0205*j)})
    else {
      // Each digit has three editable pivots. Millimetre measurements from
      // the wrist, +X on the right dorsum, -Z on the thumb side of both hands.
      const digit=(name,x,y,z,l1,l2,l3,r)=>{
        const base=joint(hand,s*x*.001,-y*.001,z*.001)
        const middle=joint(base,0,-l1*.001),tip=joint(middle,0,-l2*.001)
        base.name=name+'1';middle.name=name+'2';tip.name=name+'3'
        return {base,middle,tip,l1:l1*.001,l2:l2*.001,l3:l3*.001,r:r*.001}
      }
      limb.digits=[
        digit('Index',  2,79,-29,37,23,19,10.1),
        digit('Middle', 4,82, -9,40,26,20,10.4),
        digit('Ring',   3,79, 11,37,24,19, 9.8),
        digit('Little', 0,71, 29,30,19,17, 8.5),
        digit('Thumb', -8,17,-19,34,30,23,13.2)
      ]
      limb.sign=limb.clasp=0
    }
  }
  const handBlade=joint(limbs[1].hand,0,-.068,-.019)
  if(!lite){
    handBlade.name='Blade'
    handBlade.position.set(-.027,-.068,0)
  }
  crown.rotation.x=lite?.32:.21;crown.scale.setScalar(lite?.852:.982)
  if(!lite)crown.position.set(0,.224,.062)
  const coal=0x172635, blue=0xaec6c9, silk=0x60a49e, ink=0x142434, hair=0x11141e,
    bone=0xe4d5b4, russet=0x681a32, vermilion=0x9d2235, bronze=0xae743b, gold=0xf0c075,
    light=0xffe4a6, jade=0x5bddc0, skin=0xc8826a
  const hues=[[1,1,1],[.27,.81,.98],[1,.423,.35],[.673,.401,1],[.63,.69,.82],[.19,.51,.32],[.87,.17,.126]]
  const dye=new T.Vector3(...(hues[rival]||hues[0]))
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.11,side:T.DoubleSide})
  let seed=4312777
  const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  if(!fiberMap){
  // Channel 0 is the twill, channel 1 the stitching, channel 2 the hammered metal.
  const weave=new Uint8Array(256*256*4);
  for(let x=0;x<256;x++)for(let y=0;y<256;y++){
    let p=(y*256+x)*4;
    let a=(x+y)%4,b=(x-y+256)%8;
    const jacquard=(.5+.5*cos(TAU*x/64)*cos(TAU*y/64))*.42+.58*Math.pow(cos(TAU*(x+y)/32),6);
    weave[p]=min(255,175+14*a+16*jacquard+21*rng());
    weave[p+1]=min(255,155+60*jacquard+23*(b<3)+12*rng());
    weave[p+2]=min(255,187+36*rng()+29*sin(x*.098+sin(y*.2)));
    weave[p+3]=255;
  }
  const micro=new T.DataTexture(weave,256,256);micro.wrapS=micro.wrapT=T.RepeatWrapping;
  micro.generateMipmaps=true;micro.magFilter=T.LinearFilter;micro.minFilter=T.LinearMipMapLinearFilter;
  micro.needsUpdate=true;
  fiberMap=micro
  }
  m.onBeforeCompile=s=>{
    s.uniforms.fibre={value:fiberMap}
    s.uniforms.dye={value:dye}
    s.vertexShader='attribute vec4 detail; varying vec4 weaveMat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n weaveMat=detail;')
    s.fragmentShader='varying vec4 weaveMat;uniform sampler2D fibre;uniform vec3 dye;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 twill=texture2D(fibre,weaveMat.xy).rgb;
        float fabric=max(0.,weaveMat.w),jewel=step(.4,weaveMat.z)*(1.-step(.6,weaveMat.z));
        float metal=step(.61,weaveMat.z);
        float lightness=mix(1.,twill.x*twill.y*1.23,fabric);
        diffuseColor.rgb*=mix(lightness,twill.z*1.04,metal)*mix(vec3(1.),dye,fabric);
        bool handSurface=weaveMat.w<-.04&&weaveMat.w>-.49;
        float nail=handSurface?smoothstep(.155,.326,-weaveMat.w):0.;
        if(handSurface)diffuseColor.rgb*=vec3(.968,.959,.997)*(.872+.129*twill.z);
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(.477+.158*fabric,.27,metal)+.105*(twill.y-.65);
        if(handSurface)roughnessFactor=mix(.648,.326,nail)+.058*(twill.x-.8);
      `)
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
        metalnessFactor=.024+.51*metal;
      `)
      .replace('#include <opaque_fragment>',`
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.9);
        outgoingLight+=vec3(.038,.178,.159)*jewel*(.82+rim*1.28);
        outgoingLight+=vec3(.047,.108,.126)*rim*(.31+.62*fabric);
        outgoingLight+=vec3(.084,.039,.013)*metal*rim;
        if(weaveMat.w<-.5){
          float peach=texture2D(fibre,weaveMat.xy*.38).g;
          float velvet=.841+.104*peach+.026*twill.b;
          outgoingLight*=vec3(.793,.746,.779)*velvet;
          outgoingLight+=vec3(.19,.065,.052)*rim;
        }
        #include <opaque_fragment>`)
  }
  const expression=portraitProgram(m,rival)
  const hairTones=[0x151923,0x222631,0x201c29,0x10131c,0x282837,0x151929]
  const tress=()=>hairTones[Math.floor(rng()*hairTones.length)]
  if(!templates.has(lite)){
  const parts=new Map();
  function add(g,geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(!parts.has(g))parts.set(g,{v:[],n:[],i:[],c:[],d:[]});
    const a=parts.get(g);let offset=a.v.length/3;
    geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y-(g===eyes?.104:0),z);
    const {position:p,normal:n,color:tint}=geo.attributes;
    a.v.push(...p.array);a.n.push(...n.array);
    const c=new T.Color(col);
    const metal=[bronze,gold,light,0x878988,0x623813].includes(col)?1:col===jade?.45:0;
    const cloth=[blue,silk,coal,ink,bone,vermilion,russet,0x1b303d,0x204453].includes(col)?1:0;
    for(let k=0;k<p.count;k++){
      let px=p.getX(k),py=p.getY(k),pz=p.getZ(k);
      let crease=1+.10*cloth*cos(127*py+sin(47*px)+sin(50*pz));
      const w=crease*(metal?.96+.18*sin(125*py+53*px+127*pz):1);
      a.c.push(c.r*w*(tint?tint.getX(k):1),c.g*w*(tint?tint.getY(k):1),c.b*w*(tint?tint.getZ(k):1));
      a.d.push((px+.611*pz)*3.7,(py+.27*pz)*3.7,metal,(col===0xffd0ae||col===skin)?-1:hairTones.includes(col)||col===hair?-7:cloth);
    }
    if(geo.index)for(const idx of geo.index.array)a.i.push(idx+offset);
    else for(let j=0;j<p.count;j++)a.i.push(offset+j);
    geo.dispose();
  }
  function surface(g,col,w,h,point,reverse=false){
    if(lite){w=max(3,Math.round(w*.49));h=max(2,Math.round(h*.48))}
    const p=[],c=[],ids=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const [x,y,z,r=1,green=r,b=r]=point(i/w,j/h);
      p.push(x,y,z);c.push(r,green,b);
      if(i&&j){const k=(w+1)*j+i,a=k-w-2,b=k-w-1;
        if(reverse)ids.push(a,k-1,b,b,k-1,k);else ids.push(a,b,k-1,b,k,k-1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.setIndex(ids);geo.computeVertexNormals();add(g,geo,col);
  }
  // Swept lock, leather strip, piping or carved crescent. Radius tapers
  // toward the tip, with an elliptic cross section and a satin highlight.
  function taper(g,col,width,depth,pts,n=13,taperPower=.85,ring=6){
    if(lite){n=max(4,Math.round(n*.46));ring=4}
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    const frames=path.computeFrenetFrames(n,false);
    const v=[],tint=[],ids=[];
    for(let j=0;j<=n;j++){
      let t=j/n,r=.021+.979*pow(1-t,taperPower)*min(1,t*7.1),p=path.getPointAt(t);
      for(let i=0;i<ring;i++){
        let a=TAU*i/ring, q=p.clone().addScaledVector(frames.normals[j],r*width*cos(a)).addScaledVector(frames.binormals[j],r*depth*sin(a));
        v.push(q.x,q.y,q.z);
        let l=.78+.26*cos(2*a)+.19*sin(t*5);tint.push(l,l,l);
        if(j){let k=j*ring+i,h=j*ring+(i+1)%ring;ids.push(k-ring,h-ring,k,h-ring,h,k)}
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.setIndex(ids);geo.computeVertexNormals();add(g,geo,col);
  }
  // Elliptic loft. Optional displacement of each ring gives soft fabric folds.
  function form(g,col,rows,fold=0,count=20){
    if(lite)count=min(count,10)
    let v=[],i=[];rows.forEach(([y,w,d=w,z=0,x=0],j)=>{
      for(let k=0;k<count;k++){
        let u=TAU*k/count, f=1+fold*(.68*sin(7*u+j*.24)+.32*cos(9*u-j*.32));
        v.push(x+w*f*sin(u),y,z+d*f*cos(u));
        if(j){let a=(j-1)*count+k,b=(j-1)*count+(k+1)%count;i.push(a,b,a+count,b,b+count,a+count)}
      }
    });
    let last=(rows.length-1)*count;
    for(let k=1;k<count-1;k++)i.push(0,k+1,k,last,last+k,last+k+1);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(i);geo.computeVertexNormals();add(g,geo,col);
  }
  function oval(g,col,x,y,z,w,h,d,rz=0){
    const size=max(w,h,d)
    if(lite&&size<.006&&g!==eyes)return
    const n=lite?size>.05?10:6:size<.011?6:size<.027?10:16
    add(g,new T.SphereGeometry(1,n,max(4,Math.round(n*.687))).scale(w,h,d),col,x,y,z,0,0,rz)
  }
  // Build one continuous surface for each moving finger in the straight
  // rest pose. Compute smooth normals there, then return each ring to its
  // joint's local coordinates for the identity-bind costume draw.
  function fingerSkin({base,middle,tip,l1,l2,l3,r},s,flesh){
    const vertices=[],tint=[],indices=[],offsets=[],jointIds=[],nails=[]
    const count=12,b0=bones.indexOf(base.parent),b1=bones.indexOf(base),b2=bones.indexOf(middle),b3=bones.indexOf(tip)
    function row(id,y,w,d,x,shade,nail=0){
      const offset=id===b2?l1:id===b3?l1+l2:0
      for(let k=0;k<count;k++){
        const u=k*TAU/count,back=cos(u),z=sin(u)
        const k1=vertices.length/3,k2=k1+(k+1===count?1-count:1)
        const enamel=back>.82?nail:0
        vertices.push(s*(x+r*w*back+.00048*enamel),-offset-y,r*d*z)
        const tone=shade*(.897+.103*back*back-.068*z*z)
        tint.push(tone+.262*enamel,tone*(1-.54*(1-shade))+.462*enamel,tone*(1-.59*(1-shade))+.507*enamel)
        offsets.push(offset);jointIds.push(id);nails.push(enamel)
        if(k1>=count){
          const i=k1-count,j=k2-count
          if(s>0)indices.push(i,j,k1,j,k2,k1)
          else indices.push(i,k1,j,j,k1,k2)
        }
      }
    }
    // The first two rings stay with the palm to round the knuckle
    // instead of exposing the cut end when the fist closes.
    row(b0,-1.08*r,.754,.754,0,.94)
    row(b0,-.23*r,1.043,1.014,0,.982)
    row(b1,.13*r,1.041,1.012,0,.951)
    row(b1,.87*r,.967,.988,0,.97)
    row(b1,l1*.54,.885,.862,-.048*r,.975)
    row(b1,l1-.60*r,.904,.878,0,.969)
    row(b1,l1-.077*r,.927,.9,0,.934)
    row(b2,.077*r,.919,.899,0,.922)
    row(b2,.43*r,.898,.863,0,.967)
    row(b2,l2*.55,.784,.799,-.052*r,.99)
    row(b2,l2-.39*r,.788,.79,0,.97)
    row(b2,l2-.065*r,.807,.79,0,.92)
    row(b3,.065*r,.801,.783,0,.93)
    row(b3,l3*.22,.761,.75,0,.927)
    row(b3,l3*.315,.737,.745,-.028*r,.938,.82)
    row(b3,l3*.428,.738,.75,-.053*r,1,1)
    row(b3,l3*.744,.686,.715,-.048*r,1,1)
    row(b3,l3*.831,.636,.652,-.068*r,1,1.53)
    row(b3,l3*.90,.51,.56,-.113*r,.963)
    row(b3,l3*.971,.302,.323,-.145*r,.936)
    row(b3,l3,.092,.102,-.14*r,.924)
    const last=vertices.length/3-count
    for(let k=1;k<count-1;k++){
      if(s>0)indices.push(0,k+1,k,last,last+k,last+k+1)
      else indices.push(0,k,k+1,last,last+k+1,last+k)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
    g.setIndex(indices);g.computeVertexNormals()
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      if(jointIds[i]===b0)p.setXYZ(i,p.getX(i)+base.position.x,p.getY(i)+base.position.y,p.getZ(i)+base.position.z)
      else p.setY(i,p.getY(i)+offsets[i])
    }
    add(base,g,flesh)
    const part=parts.get(base)
    part.jointIds=jointIds
    for(let i=0;i<nails.length;i++)part.d[i*4+3]=-.104-.245*nails[i]
  }
  function band(g,col,y,h,w,d=w,z=0,x=0){form(g,col,[[y-h/2,w,d,z,x],[y+h/2,w,d,z,x]])}
  function cord(g,col,r,...p){
    if(lite&&r<.003)return
    let path=new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a)));
    add(g,new T.TubeGeometry(path,p.length*(lite?1:2),r,lite?4:5,false),col);
  }
  function lapel(side){
    const geo=new T.PlaneGeometry(.045,.36,2,16);
    const a=geo.attributes.position;
    const path=new T.CatmullRomCurve3([[.062,.537,-.08],[.112,.466,-.105],[.086,.411,-.118],[-.09,.251,-.086],[-.126,.163,-.044]].map(([x,y,z])=>new T.Vector3(side*x,y,z)));
    for(let k=0;k<=16;k++){
      const t=k/16, p=path.getPoint(t), d=path.getTangent(t);
      for(let j=0;j<=2;j++){
        const width=(j-1)*.031;
        a.setXYZ(3*k+j,p.x-d.y*width,p.y+d.x*width,p.z+(j===1?-.012:0)-(side===1?.022:.009));
      }
    }
    geo.computeVertexNormals();add(torso,geo,side===1?bone:silk);
  }
  // Crossed lapels with the buckle and a suspended jade bead.
  form(torso,blue,[[-.09,.18,.118],[.08,.125,.085],[.16,.128,.091],[.31,.172,.113],[.43,.19,.118],[.495,.195,.108],[.548,.104,.086],[.55,.061,.07]],.065,30);
  lapel(-1);lapel(1);
  band(torso,ink,.112,.108,.147,.107);
  for(let y of [.062,.15])band(torso,bronze,y,.012,.149,.109);
  oval(torso,gold,0,.11,-.112,.044,.035,.012);
  oval(torso,jade,0,.11,-.122,.027,.023,.008);
  form(torso,0x93665c,[[.498,.069,.059,.002],[.542,.054,.049,.004],[.61,.043,.043,.012],[.652,.044,.046,.013]],0,26);
  form(torso,ink,[[.436,.156,.126],[.505,.191,.124],[.559,.124,.111],[.584,.086,.078],[.599,.069,.065],[.605,.063,.063]],.087,28);
  for(let k=0;k<3;k++)cord(torso,k===1?gold:jade,.008,[-.14,.52+.018*k,-.061],[0,.457+.032*k,-.137],[.14,.51+.015*k,-.065]);

  // Ribbed silk standing collar with a second gold binding.
  for(let i=0;i<4;i++){
    const k=i*.005
    cord(torso,i===1?gold:i===2?0x395664:ink,.0039,
      [-.072,.592-k,.022],[-.069,.592-k,-.049],[0,.54-k,-.125],[.069,.592-k,-.049],[.072,.592-k,.022])
  }
  if(lite)features(parts,head)
  if(lite){
    // Sweep the hairline up to meet the base of the crown. The outer locks
    // follow splines with the thin side of the section against the temples.
    oval(head,hair,0,.201,.042,.072,.047,.066)
    oval(head,hair,0,.212,.079,.051,.039,.055)
    oval(head,hair,0,.184,.101,.05,.04,.038)
    for(const s of [-1,1]){
      taper(head,0x9c1b29,.0006,.00067,[[0,.126,-.101],[s*.0016,.132,-.10162],[s*.0028,.136,-.10257],[s*.0016,.141,-.102]],9,.48,5)
      oval(head,bronze,s*.075,.062,.006,.004,.004,.004);
      if(s<0){
        cord(head,gold,.0013,[-.075,.063,.006],[-.08,.041,.001],[-.081,.02,-.002]);
        oval(head,jade,-.081,.019,-.002,.0047,.011,.0047);
      }
      // Densely textured sweep. Vary the root spacing over each temple,
      // tucking both meshes below the topknot and into the scalp.
      const crest=(b,t,jitter=0)=>{
        const front=.157+.0075*sin(b*4.32)-.025*b**3+.00054*cos(16*b)+.00056*sin(22*b)+s*.002*b
        const p=[[.064*b,front,-.098+.039*b*b],
          [.067*b,.186-.041*b*b,-.095+.042*b*b],
          [.075*b,.214-.052*b*b,-.072+.046*b*b],
          [.073*b,.231-.046*b*b,-.004+.019*b*b],
          [.04*b,.23-.02*b,.061]]
        const d=Math.min(3,Math.floor(t*4)),m=t*4-d
        const a=p[Math.max(0,d-1)],x=p[d],y=p[d+1],z=p[Math.min(4,d+2)]
        const co=i=>x[i]+(y[i]-x[i])*m*m*(3-2*m)+.5*m*(1-m)*((y[i]-a[i])*(1-m)-(z[i]-x[i])*m)
        const curl=(.004+.010*sin(t*5.9))*(1-b)
        return [curl+s*(co(0)+jitter*b-.0004),co(1)+jitter*b,co(2)-jitter*b]
      }
      surface(head,hair,47,16,(u,v)=>{
        const f=.63+.29*sin(184*u+.18*sin(12*v))+.14*sin(43*u+v)+.23*sin(4*v)
        return [...crest(u,v,.00056*sin(43*u+v)),f,f,f]
      },s===1)
      for(let i=0;i<7;i++){
        const u=(i+.41+.28*sin(i*13.56))/7
        const pts=Array.from({length:6},(_,k)=>crest(u,k/5,.00065+.0005*sin(7*k+i)))
        taper(head,tress(),i%4?.00048:.00129,.00044,pts,15,.35,5)
      }
      for(let j=0;j<7;j++){
        const q=pow((j+.74*sin(j*3.8))/6,.48),k=.031*sin(j*2.64),off=.012*cos(j*.43)
        const pts=[[s*(.009+q*.039),.184,-.083+q*.019],[s*(.032+q*.037),.162,-.102+q*.031],[s*(.058+q*.018),.125,-.086+q*.033],[s*(.068+q*.008+k*.26),.082,-.075+.031*q+off],[s*(.069+q*.016),.029+k,-.061+q*.035],[s*(.057+q*.035+off),-.048-k+.014*s,-.083+.076*q]];
        taper(head,tress(),j%4?.00113:.00246,j%4?.00091:.00192,pts,18,.62,5)
      }
      for(let i=0;i<4;i++){
        const u=i/8
        taper(head,tress(),.0038,.0021,[[s*.05,.19,.025],[s*.078,.141,-.01+u*.025],[s*.074,.069,-.026+u*.018],[s*.085,.018,.01+u*.027],[s*.115,-.103,.055+u*.059]],18,.62,5)
      }
    }
    // Fine broken locks sweep across the painted parting and curl below the ear.
    // Each lock shares the head transform but tapers and ripples independently.
    for(const s of [-1,1]){
      const count=10
      for(let i=0;i<count;i++){
        const k=(i+.25)/count,q=sin(17*i+2*s),r=cos(3.82*i-s)
        const width=i%9===0?.00216:i%4?.00078:.00122
        const a=.016+.013*k,b=.043+.022*k,c=.049+.024*k
        const pts=[[s*a,.226-.01*k,-.047+.013*k],[s*(a-.007),.195+.009*q,-.091+.012*k],
         [s*(b-.018+.008*q),.164+.006*r,-.11+.013*k],
         [s*b,.146+.009*r+.013*k,-.105+.028*k],
         [s*c,.117+.016*r,-.088+.037*k],
         [s*(c+.006+.004*q),.070+.015*r,-.083+.038*k],
         [s*(c+.007+.006*q),.017+.034*r,-.078+.055*k],
         [s*(c+.012+.010*r),-.026+.032*q+.014*s,-.081+.051*k+.015*q]]
        if(i%3===1)pts.splice(5,3)
        taper(head,hairTones[(i+2)%6],width,width*.71,pts,23,.59,4)
      }
      for(let i=0;i<7;i++){
        const k=(i+.3)/7,x=.041*k,y=.153+.009*sin(k*2.9)-.002*cos(k*23)
        const length=.008+.009*sin(i*9)*sin(i*9)
        taper(head,hairTones[i%6],.00064,.00043,[[s*x,.225,-.054],[s*(x-.005),.185,-.097+.011*k],[s*x,y+.007,-.107+.016*k*k],[s*(x+.004),y,-.102+.014*k*k],[s*(x+.0045),y-length*.32,-.098+.018*k*k]],13,.64,4)
      }
    }
    oval(head,gold,0,.132,-.1025,.001,.00178,.00067)
    oval(head,0x311f23,0,.04,-.089,.018,.0035,.006)
    oval(crown,hair,0,.042,0,.049,.055,.048);
    for(let j=0;j<3;j++)band(crown,j===1?russet:gold,.006+j*.009,.009,.052,.053);
    for(let i=0;i<12;i++){
      const a=TAU*i/12, r=.053;
      const pt=(rr,y)=>[sin(a)*rr,y,cos(a)*rr];
      taper(crown,i%2?bronze:light,.0065,.0097,[pt(r,.018),pt(.052,.039),pt(.038,.063),pt(.054,.076+.015*(i%2))],10,.74);
      oval(crown,i%2?jade:gold,sin(a)*.053,.027,cos(a)*.053,.004,.004,.004);
    }
    cord(crown,bronze,.004,[-.11,.024,.02],[0,.041,.006],[.123,.058,-.012]);
    for(let s of [-1,1])oval(crown,jade,s*.112,.041+s*.016,-s*.014,.013,.008,.009);
    // Open-work jade tiara. The two lacquered combs fan out from the bun.
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const q=.021*i
        const curve=[[s*.021,.023,-.012],[s*.049,.038,.023],[s*(.069+q),.071-q,.012],
          [s*(.059+q),.103-q,-.009],[s*(.08+q),.141-q*1.22,-.029]]
        taper(crown,i===0?jade:gold,.011,.007,curve,15,.54)
        cord(crown,light,.0019,...curve)
        oval(crown,jade,s*(.074+q),.126-q*1.22,-.024,.0035,.008,.0035,-s*.52)
      }
      cord(crown,bronze,.0021,[s*.089,.047,.009],[s*.119,.014,.037],[s*.112,-.057,.051])
      for(let i=0;i<4;i++)oval(crown,i%2?gold:jade,s*.113,-.01-i*.016,.055,.003,.004,.003)
      oval(crown,jade,s*.113,-.076,.055,.005,.013,.005)
      for(let i=0;i<5;i++){
        const q=i*.003
        taper(head,tress(),i%2?.0014:.0026,.0024,
          [[s*.063,.153,-.044],[s*(.082+q),.118,-.036],[s*(.086+q),.056,-.002],
          [s*(.107+q),-.04,.025],[s*(.093+q),-.148,.13]],15,.84,5)
      }
      // A fine swept lock softens the temple.
      taper(head,tress(),.0021,.0023,[[s*.012,.189,-.08],[s*.041,.156,-.095],
        [s*.058,.108,-.09],[s*.063,.072,-.079],[s*.076,.052,-.05]],14,.58)
      for(const n of [-1,1]){
        const z=n*.048
        cord(crown,gold,.0035,[0,.005,z],[s*.027,.036,z*1.11],[s*.021,.073,z],[0,.114,z*.71])
        oval(crown,light,s*.023,.036,z*1.2,.004,.004,.004)
      }
      // Layered, scalloped collar and a pale sea-green shoulder ribbon.
      for(let i=0;i<4;i++){
        const d=.025*i
        const ridge=[[s*.029,.539,.079],[s*.079,.501,.109],[s*(.115+d),.477,.091],[s*(.153+d),.484+d*.38,.016],[s*(.182+d),.511,-.042]]
        taper(torso,i%2?gold:jade,.007,.011,ridge,14,.73)
      }
      cord(torso,gold,.0027,[s*.146,.128,.04],[s*.13,.081,.11],[s*.07,.052,.128],[s*.01,.114,.123])
    }
    for(const s of [-1,1])oval(crown,jade,0,.061,.055*s,.012,.03,.008)
  }else{
    // A gilt silver hairpin through a wrapped topknot. A paired ridge of
    // kingfisher feathers embraces the nephrite seal on each face.
    const silver=0xbeb9aa,stone=0x396a67,pearl=0xafe6d3,bronze=0x99713e
    oval(crown,hair,0,.035,.002,.037,.042,.034)
    for(let j=0;j<7;j++)band(crown,[bronze,ink,bronze,stone,stone,ink,bronze][j],.003+j*.0042,.0045,.0435+.00055*cos(j*3.105),.042,.001)
    for(const n of [-1,1]){
      oval(crown,bronze,0,.036,n*.042,.0158,.024,.006)
      oval(crown,stone,0,.037,n*.046,.0123,.02,.005)
      oval(crown,pearl,0,.039,n*.051,.0048,.0101,.0022)
      for(const s of [-1,1]){
        for(let j=0;j<3;j++){
          const d=.0072*j
          const stem=[[s*(.036-d),.01,n*(.023+d)],[s*(.03-d),.035,n*(.027+d)],[s*(.023-d),.044,n*(.033+d*.65)],[s*(.04-1.28*d),.061+d,n*(.024+d*.67)]]
          taper(crown,j===2?silver:stone,.006,.0046,stem,13,.38,6)
          cord(crown,bronze,.00148,...stem.map(([x,y,z])=>[x,y,z+n*.0038]))
        }
        cord(crown,silver,.0017,[0,.013,n*.05],[s*.019,.039,n*.042],[s*.012,.063,n*.039],[0,.09,n*.027])
      }
    }
    taper(crown,bronze,.0038,.0038,[[-.099,.016,.003],[0,.042,.003],[.132,.077,.003]],16,.32)
    oval(crown,stone,.108,.071,.003,.015,.006,.006,.28)
    oval(crown,bronze,.12,.074,.003,.004,.0064,.0064,.28)
    for(let j=0;j<2;j++){
      let u=.095+j*.012,v=.006-j*.022
      cord(crown,silver,.001,[u,.068,.004],[u+.006,.043,.008],[u+.004,v,.022])
      oval(crown,bronze,u+.004,v+.004,.022,.0028,.0033,.0028)
      oval(crown,pearl,u+.004,v-.008,.022,.0035,.009,.0035)
    }
    // One fine earring. Its offset clears the lower edge of the scanned ear.
    oval(head,bronze,-.0705,.064,-.0008,.0032,.0032,.0032)
    cord(head,silver,.00083,[-.0705,.064,0],[-.074,.046,.001],[-.074,.033,-.001])
    oval(head,stone,-.074,.033,-.001,.0039,.006,.0039)
    oval(head,pearl,-.074,.026,-.001,.0026,.0037,.0026)
  }
  // Belt pendant with a pierced bi, two knots and long cord ends.
  cord(charm,russet,.004,[0,0,0],[.025,-.059,-.061],[.043,-.126,-.096])
  for(const [r,t,c] of [[.041,.007,gold],[.032,.011,jade],[.017,.003,light]]){
    add(charm,new T.TorusGeometry(r,t,lite?4:7,lite?12:25),c,.043,-.157,-.101)
  }
  for(const s of [-1,1]){
    cord(charm,bronze,.002,[.043,-.191,-.101],[.043+s*.017,-.226,-.115],[.036+s*.022,-.276,-.125])
    oval(charm,jade,.036+s*.022,-.276,-.125,.008,.013,.008)
    for(let i=0;i<(lite?2:7);i++){
      const x=.036+s*.022
      taper(charm,i===2?gold:russet,.003,.0025,[[x,-.278,-.126],[x+.002*i,-.301,-.124],
        [x+.005*i-.01,-.345,-.118],[x+.007*i-.023,-.411+.007*i,-.113]],8,.46,4)
    }
  }
  // Sides of the silken sash trail from the engraved back clasp.
  for(const s of [-1,1]){
    cord(torso,bronze,.0041,[s*.091,.122,.09],[s*.132,.123,.048],[s*.151,.097,.003],[s*.139,.071,-.068])
    oval(torso,jade,s*.142,.095,.023,.012,.019,.016)
  }
  // Raised cloud clasp and front knot.
  for(let s of [-1,1]){
    cord(torso,gold,.003,[s*.018,.452,-.125],[s*.055,.448,-.135],[s*.066,.466,-.135],[s*.042,.468,-.138],[s*.057,.451,-.143]);
    oval(torso,bronze,s*.145,.469,-.096,.025,.022,.012);
    oval(torso,jade,s*.145,.469,-.106,.014,.014,.006);
    for(let j=0;j<16;j++){
      let a=j*TAU/16;
      oval(torso,gold,s*.145+.018*cos(a),.469+.018*sin(a),-.108,.0026,.0026,.0022);
    }
    for(let k=0;k<2;k++)cord(torso,k?bronze:gold,.0024,[s*.078,.16,-.089],[s*.116,.096,-.101],[s*.162,.042,-.084],[s*.167,.048,.014]);
  }

  // Sword is tied to the hip, handle forward, scabbard behind the waist.

  sword.rotation.x=2.05;
  form(sword,0x11282e,[[0,.022,.033],[.74,.019,.03],[.878,.013,.02]]);
  for(const u of [.014,.065,.159,.181,.72,.84,.876])band(sword,gold,u,.018,.024,.034);
  band(sword,bronze,-.01,.025,.068,.065);band(sword,light,-.008,.009,.071,.068);
  band(sword,ink,-.17,.288,.021);
  for(let i=0;i<12;i++)band(sword,i%2?bronze:vermilion,-.05-i*.021,.009,.023);
  band(sword,gold,-.317,.035,.025);oval(sword,jade,0,-.34,0,.021,.018,.021);

  // Pleats overlap the short under-robe. Brocade seams, frog closures,
  // articulated silvered scales and leather wrist bindings.
  for(let s of [-1,1]){
    for(let i=0;i<3;i++){
      const path=[[.058,.53,-.103],[.119,.456,-.128],[.087,.401,-.141],[-.085,.244,-.101],[-.128,.165,-.052]].map(([x,y,z])=>[s*(x+i*.005),y,z-(s===1?.018:.005)]);
      cord(torso,[bronze,gold,0x1b303d][i],i===2?.0036:.0018,...path);
    }
    for(let i=0;i<4;i++){
      let y=.192+i*.044, w=.118+i*.009;
      cord(torso,i%2?0x204453:blue,.006,[s*w,.163+i*.037,-.023],[s*w*.77,y,-.083],[s*w*.22,y+.017,-.11]);
    }
    // A knotted collar fastener and a small suspended jade drop.
    if(!lite){
      const cordpath=[[s*.138,.512,-.118],[s*.116,.535,-.126],[s*.074,.552,-.131],[s*.035,.536,-.147],[s*.014,.521,-.152]]
      cord(torso,bronze,.0029,...cordpath)
      const loop=Array.from({length:15},(_,i)=>{
        const a=i/14*Math.PI*2
        return [s*(.021+.017*cos(a)),.506+.0085*sin(a)+.006*cos(a),-.154-.002*sin(2*a)]
      })
      cord(torso,gold,.002,...loop)
      cord(torso,russet,.0017,[s*.015,.50,-.152],[s*.022,.487,-.163],[s*.021,.474,-.164])
      oval(torso,bronze,s*.022,.477,-.166,.0054,.0074,.0042)
      oval(torso,jade,s*.022,.467,-.166,.0048,.0097,.0058)
    }
    // high silk collar, under the clasped mantle
    for(let i=0;i<5;i++){
      let k=.005*i;
      cord(torso,i===2?bronze:russet,.0059,[s*.157,.491+k,-.084],[s*.122,.523+k,-.099],[s*.069,.54+k,-.108],[s*.008,.497+k,-.139]);
    }
    for(let j=0;j<7;j++){
      const a=.38+j*.35;
      oval(torso,bronze,s*.148*sin(a),.102,-.109*cos(a),.0065,.0065,.0065);
    }
    const edge=(i,t)=>[s*(.159+.031*t+.007*i),.088-.14*t+.011*i,-.074+.012*sin(3*t+i)];
    for(let j=0;j<3;j++)cord(torso,j===0?bronze:ink,.005,edge(j,0),edge(j,.47),edge(j,1));
  }
  if(!lite){
    oval(torso,bronze,0,.511,-.153,.015,.017,.006)
    oval(torso,gold,0,.511,-.158,.012,.014,.004)
    oval(torso,jade,0,.511,-.161,.009,.011,.004)
  }
  for(let n=0;n<26;n++){
    let a=n*.24166;
    oval(torso,light,.035*cos(a),.11+.027*sin(a),-.123,.0021,.0021,.0019);
  }
  for(let i=0;i<3;i++)cord(torso,i===1?gold:russet,.0029,[-.132,.146+i*.004,-.049],[-.065,.125+i*.004,-.107],[.029,.122+i*.004,-.112],[.13,.106+i*.004,-.062]);
  for(let s of [-1,1]){
    cord(sword,bronze,.0018,[s*.021,.057,.005],[s*.021,.283,.009],[s*.019,.616,.007],[s*.016,.845,.008]);
    for(let i=0;i<6;i++)cord(sword,gold,.0017,[s*.023,.055+i*.052,.004],[s*.023,.074+i*.052,-.013],[s*.023,.091+i*.052,.004],[s*.023,.108+i*.052,.013]);
    taper(sword,bronze,.016,.014,[[0,.008,0],[s*.052,.016,0],[s*.076,.041,0],[s*.099,.022,0]],10,.73);
  }
  for(let j=0;j<16;j++){
    const a=j*TAU/16;
    oval(sword,bronze,.063*sin(a),-.023,.063*cos(a),.004,.004,.004);
  }
  for(let i=0;i<13;i++){
    let y=-.052-.019*i;
    cord(sword,bronze,.0029,[-.021,y,-.012],[0,y-.01,-.022],[.021,y-.015,-.012]);
    cord(sword,light,.0019,[-.021,y-.015,-.011],[0,y-.01,-.023],[.021,y,-.012]);
  }
  for(const {s,thigh,shin,foot,arm,elbow,hand,digits} of limbs){
    form(thigh,coal,[[-.45,.061,.063],[-.35,.078,.084],[-.25,.093,.1],[-.03,.087,.116],[.08,.078,.091]],.06,24);
    form(thigh,blue,[[-.335,.121,.142,.016,s*.011],[-.181,.103,.135,.008],[-.032,.092,.119],[.06,.081,.108]],.092,32);
    form(thigh,bronze,[[-.329,.123,.146,.015,s*.011],[-.313,.122,.145,.015,s*.011]],.092,32);
    cord(thigh,silk,.013,[s*.087,.015,-.024],[s*.105,-.122,-.032],[s*.128,-.333,-.05]);
    form(shin,ink,[[-.421,.048,.07],[-.343,.048,.065],[-.289,.046,.059],[-.155,.061,.076],[-.081,.063,.07],[.04,.055,.069]],.046);
    for(let i=0;i<5;i++)band(shin,i===0?bronze:blue,-.094-.045*i,.019,.067-i*.004,.078-i*.004);
    oval(foot,ink,0,-.033,-.049,.064,.047,.126);
    oval(foot,coal,0,-.031,-.117,.067,.047,.076);
    band(foot,0x473533,-.074,.028,.07,.134,-.055);
    band(foot,ink,-.083,.014,.071,.135,-.056);
    form(arm,blue,[[-.356,.079,.096],[-.28,.082,.095],[-.142,.069,.085],[-.03,.073,.083],[.037,.054,.074],[.065,.019,.035]],.093,26);
    form(arm,coal,[[-.117,.088,.096],[-.033,.082,.096],[.063,.057,.07],[.077,.023,.052]],.026);
    for(let j=0;j<3;j++)band(arm,j===0?gold:bronze,-.111+j*.034,.012,.091-.004*j,.098-j*.003);
    form(elbow,ink,[[-.275,.036,.036],[-.23,.039,.04],[-.08,.056,.064],[.025,.053,.063]]);
    for(let j=0;j<4;j++)band(elbow,j===3?bronze:blue,-.114-.045*j,.021,.056-j*.005,.062-j*.006);

    // Cloud-shaped shoulder scales and inlaid running seams.
    for(let tier=0;tier<2;tier++){
      const at=(u,v)=>{
        let a=(u-.5)*3.05, width=.089+tier*.006+.009*v;
        let y=.053-.036*tier-.062*v-.025*v*sin(u*Math.PI);
        return [s*width*cos(a),y,.093*sin(a)];
      };
      surface(arm,tier%2?0x204453:coal,14,3,at,s<0);
      for(let v of [.8,1])cord(arm,v===1?gold:bronze,v===1?.0025:.0016,...Array.from({length:9},(_,i)=>at(i/8,v)));
      for(let j=1;j<=7;j++){
        let [x,y,z]=at(j/8,.56);
        oval(arm,bronze,x+s*.003,y,z,.003,.004,.004);
      }
    }
    for(let i=0;i<6;i++){
      const y=-.143-i*.031;
      const r=.07+.007*i/5;
      const path=[[s*(r-.013),y-.031,-.043],[s*(r+.006),y,.006],[s*(r-.01),y+.006,.066],[s*.02,y+.015,.09]];
      taper(arm,i%2?0x1b303d:0x204453,.009,.007,path,10,.47);
    }
    for(let j=0;j<2;j++){
      let y=-.313-j*.026;
      band(arm,j===0?bronze:0x204453,y,.014,.091,.106);
      for(let i=0;i<10;i++){
        let a=i*.32;
        oval(arm,light,s*.092*sin(a),y,.105*cos(a),.0025,.0025,.0025);
      }
    }
    for(let k=0;k<3;k++){
      let y=-.116-.041*k,r=.061-.004*k;
      cord(elbow,k===2?bronze:0x4a3124,.006,[s*r*.89,y,-.033],[s*r,y-.011,0],[s*r*.83,y-.034,.039]);
      cord(elbow,k===2?light:bronze,.0021,[s*r*.89,y+.003,-.033],[s*r,y-.008,0],[s*r*.83,y-.031,.039]);
    }
    band(elbow,bronze,-.254,.013,.041,.048);
    band(elbow,gold,-.248,.004,.043,.049);
    if(lite){
      oval(hand,0x291e1d,0,-.03,-.003,.026,.049,.043)
      for(let j=0;j<4;j++){
        const {knuckle}=fingers[j+(s>0?4:0)]
        const length=[.078,.082,.075,.065][j]
        form(knuckle,skin,[[-length,.005,.006,0,-s*.014],[-length+.004,.0076,.0078,0,-s*.012],[-length*.59,.0084,.009,0,-s*.005],[-length*.31,.0098,.0096,0,-s*.003],[.009,.009,.009]])
        band(knuckle,ink,-.009,.021,.011,.0104)
      }
      oval(hand,skin,-s*.015,-.044,-.041,.013,.032,.014,-s*.35)
    }else{
      const flesh=0xb98b80
      // Curved metacarpal line and an inset thenar pad, fitted to both cuffs.
      form(hand,flesh,[[-.084,.006,.018,-.008,.003*s],[-.078,.012,.035,-.004,.002*s],
        [-.069,.014,.04,0,.001*s],[-.054,.016,.041],[-.035,.018,.038,-.002],
        [-.022,.019,.035,-.001],[.004,.022,.031],[.01,.013,.018]],0,32)
      const palm=parts.get(hand)
      // Gentle height and colour change over the extensor tendons.
      for(let i=0;i<palm.v.length;i+=3){
        const x=s*palm.v[i],y=palm.v[i+1],z=palm.v[i+2]
        const ridge=cos(307*z-.35)
        const amount=max(0,x/.016)*max(0,1-abs(y+.059)*21)
        palm.v[i]+=s*amount*(.00095-.00073*ridge)
        palm.n[i+2]-=amount*.224*sin(307*z-.35)
        const d=Math.hypot(palm.n[i],palm.n[i+1],palm.n[i+2])
        const tone=.935+.036*amount*(1-ridge)+.036*sin(157*y)
        for(let k=i;k<i+3;k++){palm.n[k]/=d;palm.c[k]*=tone}
      }
      oval(hand,flesh,-s*.009,-.036,-.018,.014,.027,.019,-s*.16)
      for(let i=3;i<palm.d.length;i+=4)palm.d[i]=-.104
      form(hand,ink,[[-.014,.025,.034],[-.012,.026,.036],[.005,.026,.036],[.019,.021,.029]],0,24)
      band(hand,bronze,-.011,.0027,.027,.037)
      band(hand,bronze,-.005,.001,.0267,.0365)
      for(let j=0;j<5;j++){
        fingerSkin(digits[j],s,flesh)
        if(j===2&&s<0)band(digits[j].base,bronze,-.015,.0048,.0098,.0098)
      }
    }
    // Shin and shoe bindings, half sole, heel and brass toe ornament.
    for(let k=0;k<4;k++){
      let r=.067-.005*k, y=-.103-.049*k;
      for(let h of [-1,1])
        cord(shin,k===1?bronze:0x563728,.0042,[-r,y+.018*h,-.012],[0,y,-r-.011],[r,y-.018*h,-.012]);
      oval(shin,gold,0,y,-r-.012,.0048,.005,.005);
    }
    band(shin,0x442a23,-.366,.014,.054,.07);
    band(shin,bronze,-.373,.006,.055,.073);
    for(let j=0;j<7;j++){
      let r=.052+.002*cos(j);
      taper(shin,j%2?0x201f24:coal,.007,.004,[[s*r,-.385+.012*j,-.025],[s*(r+.004),-.372+.012*j,0],[s*r,-.349+.012*j,.029]],8,.53);
    }
    for(let k=0;k<4;k++){
      let z=-.062-.017*k;
      cord(foot,k===0?bronze:0x553934,.0048,[-.052,-.012,z+.012],[0,.019,z],[.052,-.012,z-.012]);
    }
    cord(foot,bronze,.0028,[-.061,-.041,-.122],[-.054,-.033,-.156],[0,-.021,-.189],[.054,-.033,-.156],[.061,-.041,-.122]);
    for(let j=0;j<22;j++){
      let a=j*TAU/22;
      oval(foot,0x8e603e,.07*sin(a),-.071,-.055+.134*cos(a),.0019,.0019,.0019);
    }
    for(let j=0;j<4;j++){
      const z=-.09+.062*j;
      const pts=[[s*.091,.053,z*.4],[s*.126,-.094,z*.88],[s*.13,-.217,z],[s*.12,-.342-.046*(j%2),z]];
      taper(thigh,j%2?silk:blue,.013,.021,pts,14,.31);
      if(j===2)cord(thigh,bronze,.0027,...pts);
    }
    // Domed enamel caps cover the open ends of the overlapping shoulder scales.
    // The raised feather ribs and their inset stone follow the upper arm.
    // Gilt wave ribs follow the cap surface, with dark recessed channels.
    oval(arm,0x1c4c4e,s*.026,.04,0,.080,.048,.094);
    const enamel=(a,b,bias=1)=>[
      s*(.026+.080*bias*cos(a)*cos(b)),.04+.048*bias*sin(b),.094*bias*sin(a)*cos(b)
    ]
    for(let n=0;n<2;n++){
      const rim=Array.from({length:20},(_,k)=>{
        let a=(k/19-.5)*4.4
        return enamel(a,.10+.14*n+.09*cos(a*6),1.026)
      })
      cord(arm,n===0?bronze:gold,n===0?.0033:.0014,...rim)
    }
    if(!lite)for(let i=-4;i<=4;i++){
      const mid=i*.455
      for(let j of [-1,1]){
        const rib=Array.from({length:7},(_,k)=>{
          const u=k/6
          return enamel(mid+j*(.018+.225*sin(u*Math.PI))+.15*sin(2.1*u),.22+.91*u,1.038)
        })
        cord(arm,j<0?0xb58445:0x92c8b1,.0016,...rib)
      }
      oval(arm,gold,...enamel(mid+.07,.46,1.052),.0034,.0048,.0038)
    }
    for(let j=-2;j<=2;j++){
      const z=.035*j,h=.093-.008*j*j;
      const feather=[[-s*.024,h-.021,z*.73],[s*.026,h,z],
        [s*.076,h-.019,z*1.06],[s*(.107-.006*j*j),h-.077,z*1.02]];
      taper(arm,j===0?gold:bronze,.009,.005,feather,12,.61);
      cord(arm,j%2?gold:light,.0017,...feather);
    }
    oval(arm,bronze,s*.107,.013,0,.012,.035,.026);
    oval(arm,gold,s*.113,.013,0,.009,.030,.022);
    oval(arm,jade,s*.117,.013,0,.009,.023,.016);

  }
  form(handBlade,ink,lite?[[-.08,.019,.018],[.179,.017,.017]]:
    [[-.08,.014,.014],[.052,.014,.014],[.179,.016,.016]],0,10)
  for(let i=0;i<4;i++)band(handBlade,gold,.065+.025*i,.009,lite?.02:.017)
  band(handBlade,bronze,-.101,.031,.089,.048)
  band(handBlade,light,-.113,.014,.095,.046)
  for(let s of [-1,1])taper(handBlade,gold,.026,.014,[[0,-.12,0],[s*.041,-.102,0],[s*.086,-.066,0],[s*.107,-.09,0]],9,.61)
  form(handBlade,0xcad8dd,[[-1.23,.0002,.0002],[-1.032,.024,.006],[-.293,.046,.012],[-.122,.053,.013]],0,4)
  for(const s of [-1,1]){
    cord(handBlade,jade,.005,[0,-.134,.014*s],[0,-.621,.01*s],[0,-1.106,.004*s])
    cord(handBlade,gold,.002,[s*.038,-.158,0],[s*.034,-.371,0],[s*.018,-1.044,0])
  }
  const geo=new T.BufferGeometry(),v=[],n=[],c=[],d=[],i=[],idx=[],wt=[]
  for(const [g,a] of parts){
    const id=bones.indexOf(g),offset=v.length/3
    for(let j=0;j<a.v.length;j+=3){
      v.push(a.v[j],a.v[j+1],a.v[j+2])
      n.push(a.n[j],a.n[j+1],a.n[j+2])
      c.push(a.c[j],a.c[j+1],a.c[j+2])
      idx.push(a.jointIds?.[j/3]??id,0,0,0);wt.push(1,0,0,0)
    }
    for(const x of a.d)d.push(x)
    for(const k of a.i)i.push(offset+k)
  }
  for(const [label,arr] of [['position',v],['normal',n],['color',c]])geo.setAttribute(label,new T.Float32BufferAttribute(arr,3))
  geo.setAttribute('detail',new T.Float32BufferAttribute(d,4))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
  geo.setIndex(i)
  templates.set(lite,geo)
  }
  const skinMesh=new T.SkinnedMesh(templates.get(lite),m)
  skinMesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4())
  skinMesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.4)
  skinMesh.name='金线青玉 · 衣冠'
  skinMesh.userData.primeLighting=true
  root.add(skinMesh)
  seed=33166
  if(!patterns.has(0))patterns.set(0,tapestry())
  if(!patterns.has(1))patterns.set(1,tapestry(true))
  const embroidery=patterns.get(0)
  const cloth=new T.MeshStandardMaterial({
    map:embroidery,side:T.DoubleSide,color:new T.Color(...dye.toArray()),roughness:.572,metalness:.068,
    bumpMap:embroidery,bumpScale:.0045,vertexColors:true
  });
  const brocade=cloth.clone()
  brocade.map=brocade.bumpMap=patterns.get(1)
  brocade.color.setHex(0xffe6de)
  const organza=cloth.clone()
  organza.transparent=true;organza.opacity=.684;organza.depthWrite=false;organza.forceSinglePass=true
  organza.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float sheen=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
      outgoingLight+=vec3(.064,.143,.152)*(.57+sheen);
      diffuseColor.a*=.67+.31*smoothstep(.0,.65,vMapUv.y)+.22*sheen;
      #include <opaque_fragment>`)
  }
  for(const layer of [cloth,brocade,organza])silkProgram(layer)
  const robeStep=createRobes(torso,pelvis,limbs,cloth,lite)
  const veil=[];
  function drape(kind,cols,rows,col){
    if(lite){cols=max(3,Math.round(cols*.39));rows=max(8,Math.round(rows*.48))}
    const geo=new T.PlaneGeometry(1,1,cols,rows),count=(cols+1)*(rows+1), v=[];
    for(let k=0;k<=rows;k++)for(let j=0;j<=cols;j++){
      const u=j/cols,vv=k/rows;
      let lum=.47+.37*Math.sqrt(Math.min(.7,vv+.16))+.08*cos(36*u);
      if(kind===3)lum*=.95;
      if(abs(kind)===4)lum*=.95;
      if(abs(kind)===1)lum*=.97;
      v.push(lum,lum,lum);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(v,3));
    const uv=geo.attributes.uv;
    for(let i=0;i<count;i++){
      const u=uv.getX(i),v=uv.getY(i);
      if(abs(kind)===1)uv.setXY(i,kind>0?u*.128:1-u*.128,v);
      if(abs(kind)===4)uv.setXY(i,kind>0?u:1-u,.85*v);
      if(abs(kind)===5)uv.setXY(i,kind>0?u*.143:1-u*.143,v);
      if(kind===3)uv.setXY(i,u,v);
    }
    const mesh=new T.Mesh(geo,col);mesh.castShadow=true;mesh.frustumCulled=false;
    torso.add(mesh);veil.push({kind,cols,rows,geo,path:kind?ribbon(rows):null});
  }
  drape(0,32,15,cloth)
  drape(3,31,26,cloth)
  if(lite)for(const s of [-1,1]){
    drape(s,4,24,brocade)
    drape(5*s,6,34,organza)
  }
  // Ponytail comprised of independently bent bundles. The tie sits on the
  // moving head and the free ends follow at progressively different phases.
  const flowing=[],hairGuide=ribbon(17)
  const hairCos=Array.from({length:5},(_,j)=>cos(TAU*j/5))
  const hairSin=Array.from({length:5},(_,j)=>sin(TAU*j/5))
  const hairGeo=new T.BufferGeometry(), hp=[],hc=[],hi=[],hu=[];
  for(let j=0;j<(lite?12:20);j++){
    const az=rng()*TAU,breadth=.02+rng()*.024,side=cos(az),long=.632+rng()*.454;
    let c=new T.Color(tress());
    const f={x:side*breadth,y:sin(az)*breadth,w:j<16?.012+rng()*.011:j<54?.0023+rng()*.0042:.00064+rng()*.0013,l:long,phase:rng()*3,j};
    if(!lite){f.w*=.89;f.l=.845*f.l;f.x*=.78;f.y*=.83}
    flowing.push(f);
    for(let k=0;k<=17;k++)for(let i=0;i<5;i++){
      hp.push(0,0,0);
      const l=.87+.51*cos(i*TAU/5)+.38*sin(k*.4);
      hc.push(c.r*l,c.g*l,c.b*l);hu.push(i*.24,k/17);
      if(k){
        const a=j*90+k*5+i,b=j*90+k*5+(i+1)%5;
        hi.push(a-5,b-5,a,b-5,b,a);
      }
    }
  }
  hairGeo.setAttribute('position',new T.Float32BufferAttribute(hp,3));
  hairGeo.setAttribute('color',new T.Float32BufferAttribute(hc,3));hairGeo.setIndex(hi);
  hairGeo.setAttribute("uv",new T.Float32BufferAttribute(hu,2))
  const tail=new T.Mesh(hairGeo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38}));
  hairProgram(tail.material)
  tail.frustumCulled=false;head.add(tail);
  const q=new T.Quaternion(),vertical=new T.Vector3(0,1,0),groundQ=new T.Quaternion();
  const footYaw=[new T.Quaternion().setFromAxisAngle(vertical,.37),new T.Quaternion().setFromAxisAngle(vertical,-.65)];
  const sat=x=>max(0,min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x)),mix=(a,b,t)=>a+(b-a)*t;
  const wardrobe=finery({root,head,torso,pelvis,limbs,skinMesh,veil,tail,rival,crown,bones})
  const scarf=lite?null:flowSilk(torso,limbs,satin,crimson)
  const locks=lite?null:silkHair(head,tail,crown)
  // Recovery arc between toe-off and touchdown, in the sagittal plane.
  // Time, forward reach, ankle lift, boot angle.
  const steps=[
    [0,-.394,0,0],[.10,-.485,.123,-.66],[.274,-.369,.267,-1.15],
    [.457,-.063,.215,-.77],[.635,.228,.146,-.29],[.796,.427,.085,.033],
    [.925,.481,.038,.102],[1,.394,0,0]
  ];
  function curve(u,col){
    let k=0;while(k<steps.length-2&&u>steps[k+1][0])k++;
    const a=steps[max(0,k-1)],b=steps[k],c=steps[k+1],d=steps[min(steps.length-1,k+2)];
    const t=(u-b[0])/(c[0]-b[0]);
    return mix(b[col],c[col],smooth(t))+t*(1-t)*(c[0]-b[0])*
      ((1-t)*(c[col]-a[col])/(c[0]-a[0])-t*(d[col]-b[col])/(d[0]-b[0]));
  }
  let phase=0,moving=0,run=0,air=0,gust=0,flutter=0,lean=0,inertia=0,lag=0,effort=0,brake=0;
  // Submerged motion uses a separate pivot so the root remains the feet and
  // the camera, collision volume and yaw can be driven independently.
  const poseAngles=new T.Euler(),upper=new T.Quaternion(),fore=new T.Quaternion()
  const destination=new T.Quaternion(),guide=new T.Quaternion(),lowerWorld=new T.Quaternion()
  // Keeping the elbow outside the ribcage also avoids a shortest-arc flip
  // when leaving the water halfway through a fully extended stroke.
  function blendArm(joint,target,s,w,lower){
    if(w>=1)return joint.copy(target)
    guide.setFromEuler(poseAngles.set(lower?.59:.36,s*.25,s*(lower?1.81:1.24),'ZXY'))
    destination.copy(guide).slerp(target,w)
    return joint.slerp(guide,w).slerp(destination,w)
  }
  function pose(bone,x,y,z,weight,order='ZXY'){
    destination.setFromEuler(poseAngles.set(x,y,z,order))
    bone.quaternion.slerp(destination,weight)
  }
  // The underwater pull is a continuous loop. Angles describe upper and
  // forearm directions in the chest frame, plus wrist feathering on recovery.
  // t, upper sweep, upper depth, lower sweep, lower depth, pronation
  const pull=[
    [0,3.063,.096,3.534,.083,.12],
    [.141,2.97,.071,3.429,.09,.21],
    [.286,2.47,.014,2.478,.184,.86],
    [.422,1.556,.096,1.578,.49,1.41],
    [.538,.754,.263,1.159,.986,1.22],
    [.606,.551,.584,2.514,1.47,.84],
    [.682,.67,.956,3.833,.182,.21],
    [.755,1.499,1.277,3.852,-.113,-.17],
    [.832,2.879,.886,3.644,-.131,-.27],
    [.925,3.071,.214,3.542,.072,.007],
    [1,3.063,.096,3.534,.083,.12]
  ]
  // The feet recover during the in-sweep. Drive from the hips, then extend
  // the knees and point the ankles to finish the glide.
  const kick=[
    [0,.012,.077,.047,-1.028],
    [.259,-.04,.096,.05,-1.083],
    [.432,.074,.352,.106,-.757],
    [.616,.462,1.27,.256,-.318],
    [.722,.621,1.536,.53,.19],
    [.819,.194,.619,.751,-.17],
    [.905,-.09,.17,.423,-.85],
    [1,.012,.077,.047,-1.028]
  ]
  const sample=new Float32Array(6)
  function sampleLoop(keys,u){
    const n=keys.length-1
    let i=0
    while(i<n-1&&keys[i+1][0]<u)i++
    const a=keys[i===0?n-1:i-1],b=keys[i],c=keys[i+1],d=keys[i===n-1?1:i+2]
    const dt=c[0]-b[0],f=(u-b[0])/dt,k=f*f*(3-2*f)
    const prev=dt*(1-f)/(c[0]-a[0]+(i===0?1:0))
    const next=dt*f/(d[0]-b[0]+(i===n-1?1:0))
    for(let j=1;j<b.length;j++){
      sample[j]=mix(b[j],c[j],k)+f*(1-f)*((c[j]-a[j])*prev-(d[j]-b[j])*next)
    }
    return sample
  }
  let cycle=0,strokeSpeed=0,waterAngle=0,lateral=0,swell=0,wake=0,drift=0
  let neckLift=0,prone=0,waterBank=0
  function swimPose(t,dt,W,pitch,stroke,strafe){
    if(W<=0){
      cycle=strokeSpeed=waterAngle=lateral=wake=drift=0
      pivot.rotation.set(0,0,0)
      pivot.position.y=1.04
      return
    }
    const k=1-Math.exp(-dt*7.5)
    strokeSpeed=mix(strokeSpeed,max(0,min(1.6,stroke)),k)
    lateral=mix(lateral,max(-1,min(1,strafe)),k)
    waterAngle=mix(waterAngle,max(-1.57,min(1.57,pitch)),1-Math.exp(-dt*9))
    const drive=smooth(strokeSpeed),fast=smooth((strokeSpeed-1)/.6)
    const relax=1-drive
    cycle=(cycle+dt*(.32+.38*drive+.435*fast))%1
    swell+=dt*(1.88+.58*drive+1.07*fast)
    wake=mix(wake,drive,1-Math.exp(-dt*3.48))
    drift=mix(drift,lateral,1-Math.exp(-dt*3.1))
    const pulse=sin(cycle*TAU),roll=cos(cycle*TAU),catchWater=sin((cycle-.13)*TAU)
    const lift=sin(swell),breathing=cos(swell*.69)
    prone=drive*(1.34+.116*fast-waterAngle)+relax*(.165+.055*lift)
    waterBank=.108*relax*sin(swell*.72)+drive*(.08*pulse+.28*lean-.23*lateral)
    pivot.rotation.set(-W*prone,-W*.46*lateral,W*waterBank,'YXZ')
    // At steep dives leave clearance for the fingertips at full extension.
    pivot.position.y=1.04+W*(relax*(.163+.048*lift)+drive*(.024*roll+.094*smooth((prone-2.32)/.65)+.157*smooth(1-prone*1.27)))
    pelvis.position.set(mix(pelvis.position.x,.026*breathing*relax,W),mix(pelvis.position.y,.912+.011*pulse,W),0)
    pelvis.rotation.y=mix(pelvis.rotation.y,.11*relax*cos(swell)+.051*pulse+.089*lateral,W)
    const arch=relax*(-.053+.023*breathing)+drive*(.055+.107*catchWater+.033*fast)
    neckLift=relax*(.17+.073*breathing)+drive*(.674-.14*fast+.13*catchWater)
    pose(torso,arch,-.13*relax*cos(swell)-.061*pulse-.18*lateral,.043*breathing-.09*lean,W)
    pose(head,neckLift,.11*relax*sin(t*.7)+.14*lean+.092*lateral,-.53*waterBank,W)
    sword.rotation.x=mix(sword.rotation.x,2.67+drive*.199+.041*lift,W)
    sword.rotation.z=mix(sword.rotation.z,-.087-.05*roll,W)
    for(const {s,arm,elbow,hand,thigh,shin,foot} of limbs){
      const scull=sin(swell*1.449+s*.75),gather=cos(swell*1.449+s*.75)
      const armPhase=(cycle+1+s*(.012+.026*lateral+.018*fast))%1
      const p=sampleLoop(pull,armPhase)
      const sweep=mix(1.056+.271*scull,p[1],drive)
      const depth=mix(.257+.211*gather,p[2],drive)
      const lower=mix(1.28+.57*scull,p[3],drive)
      const sink=mix(.565+.42*gather,p[4],drive)
      const turn=mix(.67+.422*gather,p[5],drive)
      upper.setFromEuler(poseAngles.set(depth,s*.36*turn,s*sweep,'ZXY'))
      fore.setFromEuler(poseAngles.set(sink,s*turn,s*lower,'ZXY'))
      lowerWorld.multiplyQuaternions(arm.quaternion,elbow.quaternion)
      blendArm(arm.quaternion,upper,s,W,false)
      blendArm(lowerWorld,fore,s,W,true)
      elbow.quaternion.copy(arm.quaternion).invert().multiply(lowerWorld)
      pose(hand,.14+.139*scull*relax+.14*drive*catchWater,s*(.22+.16*turn),-s*(.08+.12*catchWater),W)

      const b=sampleLoop(kick,(cycle+1+s*(.016+.022*fast))%1)
      const paddle=sin(2.46*swell+.41)*s,flutter=sin(6*TAU*cycle+.48)*s*fast
      const thighLift=mix(.25+.27*paddle,b[1]+.14*flutter,drive)
      const fold=mix(.56+.35*sin(2.46*swell-.41)*s,b[2]+.128*abs(flutter),drive)
      const open=mix(.194+.17*gather,b[3],drive)
      const ankle=mix(-.522-.147*paddle,b[4],drive)
      pose(thigh,thighLift,-s*open*.37,s*open+.096*lateral,W)
      shin.rotation.x=mix(shin.rotation.x,-fold,W)
      pose(foot,ankle,s*open*.43,.077*s*paddle,W)
    }
    for(const {s,j,knuckle} of fingers){
      knuckle.rotation.z=mix(knuckle.rotation.z,-s*(.13+.078*catchWater),W)
      knuckle.rotation.x=mix(knuckle.rotation.x,(j-1.5)*(.033+.064*relax+.017*roll),W)
    }
  }
  // Wind-up, transfer of weight, contact and recovery use separate curves.
  // The drawing hand leads. Chest, off-hand and head have different delays.
  const flow=momentum(),forms=swordForms({pelvis,torso,head,limbs,fingers,blade:handBlade})
  // Per-digit flexion solved around the 28 mm grip. Each row follows
  // one finger in local order from the knuckle to the nail.
  const fist=[[.878,1.378,.59],[1.178,1.266,.862],[1.214,1.142,.87],[1.022,1.03,.75]]
  let castWind=0,bruise=0,seal=0
  // Resolve gestures after the arm and swimming layers. The visible blade
  // drives contact, including a guard interrupted by a cut. Only the hero
  // pays for individual proximal, intermediate and distal phalanges.
  function gesture(dt,walk,beat,breath,F,W,cast,type,qi){
    const grip=smooth((handBlade.scale.x-.002)/.61)
    const signWind=type===11?forms.wind:seal
    const current=sin((cycle-.13)*TAU)
    const pull=smooth(strokeSpeed),lift=air*(.57+.43*qi)
    const follow=dt>0?1-Math.exp(-dt*27):1
    for(const side of limbs){
      const {s,digits,hand}=side,right=s===1
      const sealBoth=type===2||type===5||type===11
      const forming=type!==3&&(right||sealBoth)?signWind:0
      const extend=right?max(F*(1-forms.wind),cast,forming):forming
      const target=sat(extend)*(1-W)
      // Relax the small fingers just after the forward wrist swing.
      const swing=s*sin(beat-.28)
      const clutch=right?grip:0
      // A fast cut may spawn with half its blade already showing. Close
      // over ~65 ms even then, keeping full contact by the strike frame.
      side.clasp=clutch>side.clasp?min(clutch,side.clasp+(dt>0?15*dt:1)):mix(side.clasp,clutch,follow)
      side.sign=mix(side.sign,target,follow)
      const hold=side.clasp,sign=side.sign*(1-hold)
      const balance=max(lift,F*.73,forms.wind*.9,cast)
      const opposition=mix(.13+.54*run+.094*run*swing,.021,balance)*(1-W)
      // The hilt crosses the cupped palm from index to little finger,
      // rather than emerging lengthwise through the ends of the fingers.
      if(right){
        handBlade.rotation.set(1.38,1.078,0)
        hand.rotateX(.143*sign-.761*hold)
      }
      for(let j=0;j<4;j++){
        const {base,middle,tip}=digits[j]
        const tight=.11+.042*j+.018*breath+walk*(.033+.024*swing)+run*(.558+.128*swing-.017*j)
        const wind=.052+.033*j+.019*breath+.036*abs(flow.turn)
        const cup=.046+.048*pull*(1+current)+.016*j
        const curl=mix(mix(tight,wind,balance),cup,W)
        let a=.98*curl,b=1.46*curl,c=.79*curl
        let spread=(1.29-j)*mix(.028+.058*balance,.081-.062*pull+.019*current,W)*(1-.87*curl)
        if(sign>.0001){
          const straight=j<2
          a=mix(a,straight?-.046+.007*j:1.205,sign)
          b=mix(b,straight?.058:1.685,sign)
          c=mix(c,straight?.014:1.035,sign)
          spread=mix(spread,straight?-.029+.056*j:0,sign)
        }
        if(hold>.0001){
          a=mix(a,fist[j][0],hold)
          b=mix(b,fist[j][1],hold)
          c=mix(c,fist[j][2],hold)
          spread=mix(spread,(j-1.5)*.03,hold)
        }
        base.rotation.set(spread,0,-s*a,'XZY')
        middle.rotation.z=-s*b
        tip.rotation.z=-s*c
      }
      // Thumb opposition crosses the curled ring finger during a seal.
      // Sculling releases the thumb and cups the palm on the power stroke.
      const {base,middle,tip}=digits[4]
      const open=mix(.392+.177*balance,.49-.213*pull+.096*current,W)
      const tuck=opposition*(1-sign-hold)+sign+hold
      base.rotation.set(mix(open,.23,tuck)+.19*hold,0,-s*(mix(.34,1.03,tuck)+.03*hold-.053*sign),'ZXY')
      middle.rotation.set(mix(-.102,-.91,tuck)+.14*hold,0,s*(mix(.09,.39,tuck)-.2*hold),'ZXY')
      tip.rotation.set(-.142-.308*tuck-.05*hold,0,s*(.036+.346*tuck-.132*hold),'ZXY')
    }
  }
  function martial(t,dt,type,age,hurt,fly,water){
    const on=(start,end)=>smooth((age-start)/(end-start))
    const pulse=(a,b,c,d)=>on(a,b)*(1-on(c,d))
    const freely=1-water
    let weight=0,focus=0,yaw=0,pitch=0,roll=0,strike=0,blade=0,drop=0
    let rx=0,ry=0,rz=0,re=0,lx=0,ly=0,lz=0,le=0,look=0
    if(type===1){
      weight=pulse(-.07,.047,.127,.322)
      strike=pulse(.005,.083,.106,.279)
      yaw=.167-.503*strike;pitch=.082-.214*strike;roll=-.074*strike
      rx=.82+.736*strike;ry=.153*strike-.092;rz=.411-.238*strike;re=1.31-1.204*strike
      lx=.37-.77*strike;ly=-.1;lz=-.74-.43*strike;le=.59
      drop=.032*strike;focus=1
    }else if(type===2){
      weight=pulse(0,.25,1.37,2.13)
      const open=on(.21,.62),rain=on(.91,1.21)
      pitch=.16*open-.273*rain;roll=-.063*open
      rx=.573+open*2.177-1.216*rain;ry=.33-.373*open;rz=.35+.657*sin(Math.PI*open)-.103*rain
      lx=.514+1.56*open-1.62*rain;ly=.29*open;lz=-.59-.951*open+.47*rain
      re=1.72-1.579*open;le=1.73-1.58*open;strike=rain;focus=1
      look=.254*open*(1-rain);drop=.08*(1-open)+.059*rain
    }else if(type===3){
      weight=pulse(-.043,.193,.506,1.012)
      const windup=on(0,.221),arc=on(.193,.437)
      strike=pulse(.235,.397,.415,.714)
      yaw=-.907*windup+1.69*arc;pitch=.11-.284*arc;roll=.181-.31*arc
      rx=1.296+.37*sin(Math.PI*arc);ry=-1.233+2.27*arc;rz=.26
      re=.496-.33*sin(Math.PI*arc);lx=.963-1.264*arc;ly=-.23;lz=-.489-.815*arc;le=.56
      drop=.076+.079*strike;blade=pulse(-.04,.094,.679,.918)
    }else if(type===4||type===5){
      weight=pulse(-.022,.241,type===5?1.26:.941,type===5?1.938:1.56)
      const summon=on(.031,.433),down=type===5?on(.711,1.013):on(.602,.834)
      strike=down
      yaw=(type===5?.119:.36)-.487*down;pitch=.203*summon-.556*down;roll=-.121+.15*down
      rx=1.096+1.776*summon-1.97*down;ry=.124;rz=.216+.271*sin(Math.PI*down)
      re=1.25-1.133*summon;focus=1
      lx=type===5?rx-.07:.16+.363*summon-.55*down;ly=.015;lz=type===5?-rz:-1.283
      le=type===5?re+.09:.421;look=.293*summon*(1-down);drop=.136*down
    }
    weight*=freely
    seal=mix(seal,weight,1-Math.exp(-dt*33))
    castWind=mix(castWind,Math.max(strike*weight,seal*.41,blade),1-Math.exp(-dt*17))
    bruise=max(sat(hurt),bruise*Math.exp(-dt*7.91))
    let flinch=bruise*freely,beat=Math.sin(bruise*4.46)
    const facing=fly*.396
    if(weight>0){
      torso.rotation.y+=weight*(yaw-facing*.69)
      torso.rotation.x+=weight*pitch
      torso.rotation.z+=weight*roll
      head.rotation.y-=weight*(yaw*.594-facing*.27)
      head.rotation.x+=weight*(look-pitch*.62)
      head.rotation.z-=weight*roll*.52
      for(const {s,arm,elbow,hand} of limbs){
        const r=s===1
        pose(arm,r?rx:lx,r?ry:ly,r?rz:lz,weight,'YXZ')
        pose(elbow,r?re:le,r?-.08:.11,r?-.07:.08,weight,'YXZ')
        pose(hand,r?.156*strike:-.25,r?(type===3?-.622:-1.231):.61,s*(.089-.123*strike),weight,'YXZ')
      }
      for(const {s,j,knuckle} of fingers){
        const point=focus&&j<2&&(s===1||type===5||type===2)
        knuckle.rotation.z=mix(knuckle.rotation.z,-s*(point?.032:(type===3?1.17:.83)),weight)
        knuckle.rotation.x=mix(knuckle.rotation.x,(j-1.5)*(point?.012:.081),weight)
      }
    }
    handBlade.scale.setScalar(max(.0001,blade*freely))
    handBlade.rotation.set(.048,1.078,.021)
    if(flinch>.001){
      torso.rotation.x+=flinch*(.381+.08*beat)
      torso.rotation.z-=flinch*.239
      head.rotation.x+=flinch*.126;head.rotation.y-=flinch*.25
      for(const {s,arm,elbow} of limbs){
        arm.rotation.x-=flinch*(.473+.186*s)
        arm.rotation.z+=s*flinch*.477;elbow.rotation.x+=.451*flinch
      }
    }
    // Flexing the knees preserves shoe contact on a planted stance.
    const crouch=(drop*weight+.077*flinch)*(1-.78*fly)*(1-air)*(.92-.53*moving)
    if(crouch>.0001){
      pelvis.position.y-=crouch
      for(const {thigh,shin,foot} of limbs){
        const knee=-shin.rotation.x*.5
        const hinge=Math.acos(sat(cos(knee)-crouch/.82))-knee
        thigh.rotation.x+=hinge;shin.rotation.x-=2*hinge;foot.rotation.x+=hinge
      }
    }
  }

  function update(t,dt,speed=0,grounded=true,vy=0,land=0,wind=0,fly=0,turn=0,swim=0,swimPitch=0,stroke=0,strafe=0,cast=0,raise=0,attackType=0,attackTime=0,hurt=0,motion=null){
    const W=swim<.001?0:sat(swim)
    const F=sat(fly),G=1-F, speedGround=min(10,speed)*G*(1-W);
    flow.update(dt,F,moving,W,speed,turn,motion)
    const k=1-Math.exp(-dt*18),fade=1-Math.exp(-dt*8);
    moving=mix(moving,sat(speedGround/3.4),k);
    run=mix(run,smooth((speedGround-4.5)/5.5),k);
    air=mix(air,grounded||W>.01?0:G,k);
    effort=flow.sprint;
    lean=mix(lean,max(-1,min(1,motion?.bank??turn)),1-Math.exp(-dt*10));
    lag=mix(lag,lean,1-Math.exp(-dt*5));
    const shift=(speedGround/10-inertia)*(grounded?G:0);
    brake=mix(brake,max(0,-shift),1-Math.exp(-dt*17));
    inertia=mix(inertia,speedGround/10,1-Math.exp(-dt*6));
    gust=mix(gust,sat(.28*moving+.4*run+.34*air+.23*wind*G+.91*flow.wind+.13*max(flow.drive,0)),fade);
    // Integrate a single material phase. Blending two accumulated clocks would
    // make the fabric whip through many cycles when surfacing after a dive.
    flutter+=dt*mix(2.83+2.71*gust+F*.83+effort*1.153,1.89+.83*strokeSpeed,W);
    const stride=1.65+.73*run, stance=.394/stride;
    phase=(phase+speedGround*dt*(1-.71*air)/(stride*2))%1;
    const beat=(phase-.5*stance)*TAU, step=-sin(beat),breath=sin(t*2.35),walk=moving*(1-air)*G;
    const beat2=cos(2*beat),tuck=(.047+.035*run)*walk;
    const decel=max(-.1,min(.1,shift*.24));
    // In flight the stance is staggered fore and aft along the sword.
    // Move the hips over the feet, rather than sliding the shoes with them.
    const balance=sin(1.56*t+.16*sin(.87*t)),sway=cos(t*.983)
    const bank=lean*.13*walk+.245*flow.turn-.255*flow.side
    const settle=.023*abs(flow.jump)+.03*abs(flow.luff)
    const leanSide=.025*flow.side-.019*flow.turn
    pelvis.position.y=.904+.004*breath+walk*(-.058+.004*run)-beat2*tuck-.118*land*G-.105*brake
      -F*(.033+.013*balance+.043*flow.speed+.042*effort+settle+.025*abs(flow.side))
    pelvis.position.x=.025*cos(beat)*walk+F*(.009*sway+leanSide)
    pelvis.position.z=F*(.013*balance-.032*flow.thrust-.043*flow.drive-.025*effort)
    pelvis.rotation.y=step*.137*walk+air*.14+(.749+.048*sway-.129*effort+.123*flow.turn-.13*flow.side)*F
    const leanIn=-.014-.068*moving-.194*run-.19*land-.13*air-.07*tuck*beat2-decel
      -F*(.041+.149*flow.thrust+.179*effort+.021*breath+.148*flow.drive-.101*flow.heave-.043*flow.jump)
    const counter=-step*(.24+.16*run)*walk
    torso.rotation.set(leanIn+.0046*sin(t*2.35+.48)*(1-F),counter+.051*sin(t*1.15)-.22*air-F*(.431+.071*flow.speed)+.137*lean,
      .049*walk*cos(beat)+F*(-.053+.034*balance)+bank,'YXZ')
    head.rotation.set(-leanIn*.69+.014*breath+.311*flow.pitch+.087*flow.heave,
      .093*sin(.73*t)*G-counter*.73-F*(.321+.057*sway)+.169*lean+.081*flow.side,
      .024*sin(t)+.052*F-.558*bank,'YXZ')
    sword.rotation.x=2.55-.14*run+.058*step*walk+.032*breath-.33*F-.12*brake;
    sword.rotation.z=.092*F+.077*walk;
    for(const {s,thigh,shin,foot,arm,elbow,hand} of limbs){
      const u=(phase+(s===1?0:.5))%1;
      const planted=u<stance;
      const v=planted?0:(u-stance)/(1-stance);
      const swing=s*step;
      const liftShoulder=F*(.005*balance+.006*flow.speed+.008*flow.heave)+G*(.0036*breath+.014*walk*swing)+.017*flow.guard
      arm.position.y=.45+liftShoulder;arm.position.z=.014*walk*step*s-.018*flow.guard
      let reach=planted?.394-2*u*stride:curve(v,1);
      let altitude=curve(v,2)*(.67+.68*run);
      let footPitch=curve(v,3)*(.73+.26*run);
      // During stance the ankle moves backward at the ground speed.
      // A heel roll keeps the toe anchored as the knee recovers.
      const roll=planted?smooth((u/stance-.68)/.32):1-smooth(v/.095);
      footPitch-=roll*(.13+.21*run);
      altitude+=roll*(.019+.032*run);
      const hipYaw=pelvis.rotation.y,shoeX=s*.037-pelvis.position.x,shoeZ=-s*.254-pelvis.position.z
      const footZ=sin(hipYaw)*shoeX+cos(hipYaw)*shoeZ
      const footX=cos(hipYaw)*shoeX-sin(hipYaw)*shoeZ
      reach=reach*walk-footZ*F
      const down=pelvis.position.y-.089-altitude*walk-.006*F
      const dx=G*(s*.013-pelvis.position.x*.84)+(footX-s*.085)*F
      const kneeHalf=Math.acos(min(.999997,Math.hypot(reach,down,dx)/.821));
      const lift=max(-1,min(1,vy/7));
      const bend=(Math.atan2(reach,Math.hypot(down,dx))+kneeHalf)*(1-air)+air*(s===1?1.08+.15*lift:.08-.13*lift);
      thigh.rotation.set(bend,0,s*.064*air+Math.atan2(dx,down),'ZXY');
      shin.rotation.x=-2*kneeHalf*(1-air)-air*(s===1?.98:1.2);
      q.copy(thigh.quaternion).multiply(shin.quaternion).invert();
      groundQ.setFromAxisAngle(vertical,(-pelvis.rotation.y-.066*s)*G);
      footYaw[s>0?1:0].setFromAxisAngle(vertical,-pelvis.rotation.y+(s>0?.041:.646))
      groundQ.slerp(footYaw[s>0?1:0],F);
      foot.quaternion.copy(q).multiply(groundQ);foot.rotateX(footPitch*walk-.51*air);
      const draw=s===1,drive=s*sin(beat+.24);
      const ax=(-.13+drive*walk*(.56+.15*run)-.09*run+air*s*.44-.22*brake)*G;
      const az=s*(.175+.026*breath+.074*run+air*(.67+.14*sin(t*4))+.24*brake)*G;
      const sweep=sin(t*1.53+s*.63)+.43*sin(t*2.781+s)+.19*sin(t*3.06-s*1.44)
      const lead=flow.thrust+.29*effort
      const reachArm=draw?.486+.102*sweep+.332*lead-.183*flow.heave:-.287-.446*lead+.086*sweep
      const spread=draw?.431-.182*lead+.095*sweep:.653+.188*sweep-.219*effort
      arm.rotation.set(ax+F*(reachArm-.263*flow.drive+.204*s*flow.side),
        F*(draw?.311-.237*lead:-.261+.114*sway)+.13*s*run,
        az+F*s*(spread+.219*abs(flow.side)+.16*abs(flow.jump))-bank*.724,'YXZ')
      elbow.rotation.set((.29+(.28-.12*swing)*walk+.79*run+.049*breath+.22*air)*G+
        (draw?.863-.347*lead+.072*balance:.324+.096*sway)*F,
        (draw?.094:-.038)*F,(draw?-.246+.112*lead:-.11)*F)
      hand.rotation.set((draw?.326+.116*balance:-.244+.1*sway)*F,
        .095*s*run+(draw?-1.05+.149*lead:-.73+.103*balance)*F,(draw?.198:-.161)*F)
      // Sword fingers aim ahead on a volley and lift to call the rain.
      if(cast>0){
        const weight=cast*(draw?1:.76)
        arm.rotation.x+=((draw?1.28+raise*1.15:.26+raise*.4)-arm.rotation.x)*weight
        arm.rotation.z+=((draw?.17:-.96-raise*.6)-arm.rotation.z)*weight
        elbow.rotation.x+=((draw?.29:.64)-elbow.rotation.x)*weight
        hand.rotation.y+=((draw?-1.18:-.66)-hand.rotation.y)*weight
      }
    }
    for(const {s,j,knuckle} of fingers){
      const point=s===1&&j<2;
      knuckle.rotation.z=-s*(G*(.166+.078*j+.46*run+.045*breath)+F*(point?.024:s===1?1.15:.137+.056*j));
      knuckle.rotation.x=F*(1.5-j)*(point?.043:.11)+G*(j-1.5)*.044;
      if(s===1&&cast>0)knuckle.rotation.z+=((point?-.016:-1.19)-knuckle.rotation.z)*cast;
    }
    forms.locomotion?.(phase,walk,run,cast,land,hurt,air,attackType,attackTime,dt,speed,grounded,vy,F,W,flow,root.rotation.y,motion)
    martial(t,dt,attackType,attackTime,hurt,F,W)
    forms.update(attackType,attackTime,flow,W,F,air)
    swimPose(t,dt,W,swimPitch,stroke,strafe)
    if(!lite)gesture(dt,walk,beat,breath,F,W,cast,attackType,sat(motion?.qi||0))
    flow.orient(dt,pelvis.rotation.y+torso.rotation.y,forms.spin,root.rotation.y,torso.rotation.x,pelvis.position.y)
    charm.rotation.set(-.098+.47*gust+.089*sin(2.86*t),.189*sin(t*2.65),-.067*sin(2.65*t)-.08*walk*step-.31*lean)
    const blink=(t+.32*sin(t*.731)+.783*rival)%4.91
    eyes.scale.y=max(.073,1-.967*Math.exp(-((blink-2.061)**2)/.0028)-.743*bruise)
    expression(t,1-eyes.scale.y,lean,bruise,forms.wind,flow)
    // Flow follows the swimmer with a lag. At rest the ends curl upward with
    // buoyancy, while in motion the fabric folds into a narrow trailing wake.
    const windAction=max(castWind,forms.wind,forms.braced*.53)
    wardrobe.step(t,flow,windAction,1-eyes.scale.y,walk,F,W,air)
    if(!wardrobe.silk)robeStep(flutter,walk,F,gust,W,lag,max(cast,windAction),flow)
    const buoyancy=(1-wake)*.883+.105*wake
    const chestYaw=pelvis.rotation.y+torso.rotation.y-TAU*forms.spin
    scarf?.update(t,dt,flow,walk,F,W,wake,windAction,chestYaw,air,land,run,vy)
    for(const {kind,cols,rows,geo,path} of veil){
      const p=geo.attributes.position
      if(kind===0){
        // The short shoulder mantle stays fitted even while the arms are raised.
        for(let k=0;k<=rows;k++)for(let j=0;j<=cols;j++){
          const u=2*j/cols-1,v=k/rows,pleat=cos(18*u+2.7*v)+.31*cos(31*u-1.51*v)
          p.setXYZ(k*(cols+1)+j,u*(.193-.065*v),.532-.365*v-.073*u*u*(1-v),
            .145-.073*u*u-.025*v+.0068*pleat+.006*breath*v)
        }
      }else{
        const kindId=abs(kind),side=kind===3?0:Math.sign(kind)
        const train=kind===3,scarf=kindId===5
        path.update(dt,flutter,flow,side,kindId,W,buoyancy,wake,lag,windAction,chestYaw,forms.spin)
        const curve=path.a
        for(let k=0;k<=rows;k++){
          const v=k/rows,row=k*(cols+1),q=k*5
          const a=flutter*.73-v*(5.28+flow.speed)+side*.77
          const twist=(scarf?.621:train?.152:.474)*sin(a)+.182*sin(a*1.76)
          const h=curve[q],sweep=curve[q+1]
          const riseX=cos(sweep),riseY=sin(sweep)*cos(h),riseZ=-sin(sweep)*sin(h)
          const scale=cos(twist),tilt=sin(twist)
          const wx=riseX*scale,wy=riseY*scale+sin(h)*tilt,wz=riseZ*scale+cos(h)*tilt
          const ox=(scarf?.186:train?0:.082)*side
          const oz=scarf?.108:train?.133:.142
          const oy=scarf?.519:train?.078:.528
          const span=train?.108+.092*v:scarf?.044+.019*cos(a*.82):.019
          const lift=F*torso.rotation.x*v*(scarf?.54:.31)+.018*v*v*sin(flutter*1.06-v*3.8+side)
          for(let j=0;j<=cols;j++){
            const u=2*j/cols-1,f=u*span
            const flut=(.63*sin(u*16.+v*4.1+sin(a))+.37*cos(u*24.-v*3.1-.39*sin(a)))
            const fold=train?(.011+.009*v)*flut:.007*cos(3.14*u)*sin(2*a)
            const tip=(scarf?.092*u+.048:train?.069*u*u:.04*(.3+side*u))*v*v*v
            const x=ox+curve[q+2]+f*wx+.031*walk*v*v*sin(beat-v*6.41)
            const y=oy+curve[q+3]+f*wy+tip+lift+sin(h)*fold
            const z=oz+curve[q+4]+f*wz+fold*cos(h)-.047*v*v*tip
            p.setXYZ(row+j,x,y,z)
          }
        }
      }
      p.needsUpdate=true
      drapeNormals(geo)
    }
    // Each lock is wrapped around a common inextensible centreline. Finer
    // strands fan out farther and respond later at the end of a hard turn.
    const hp=hairGeo.attributes.position
    hairGuide.update(dt,flutter,flow,0,7,W,buoyancy,wake,lag,windAction,
      chestYaw+head.rotation.y,forms.spin)
    const guide=hairGuide.a
    locks?.update(flutter,flow,windAction,guide,walk,beat,W,neckLift)
    for(const lock of flowing){
      for(let i=0;i<=17;i++){
        const v=i/17,j=i*5,delay=v*v
        const tumble=flutter*.711-v*(5.6+lock.phase*.54)+lock.phase*.79+v*.44*sin(.39*flutter+lock.j*.76)
        const a=guide[j],sweep=guide[j+1]
        const rad=lock.w*max(.015,1-v**1.417)
        const breadth=.79+v*(1.27+.76*flow.speed)
        const splay=(.016+.017*flow.wind)*v*sin(tumble+lock.phase*.33)
        const rootX=lock.x*breadth+guide[j+2]*lock.l
        const spread=lock.y*breadth*.76+(.022+.022*flow.wind)*v*cos(tumble)
        let x=rootX+.029*v*sin(tumble)+.046*delay*walk*sin(beat-7*v)
        let y=.208+guide[j+3]*lock.l+spread*sin(a)+.017*delay*sin(tumble*1.493)
        let z=.104+.013*v+guide[j+4]*lock.l+spread*cos(a)+.011*delay*cos(tumble)
        if(W)y+=W*v*(.33*neckLift+.097*cos(tumble))
        const slip=min(1,max(0,(.13-y)/.137))
        z+=slip*slip*(3-2*slip)*max(0,.167+abs(spread)*.5-z)
        const nx=cos(sweep),ny=sin(sweep)*cos(a),nz=-sin(sweep)*sin(a)
        for(let j=0;j<5;j++){
          const width=rad*hairCos[j]+splay,depth=rad*hairSin[j]
          hp.setXYZ(lock.j*90+i*5+j,x+width*nx,y+width*ny+depth*sin(a),z+width*nz+depth*cos(a))
        }
      }
    }
    hp.needsUpdate=true;drapeNormals(hairGeo);
  }
  update(0,0);
  return {root,head,update,wardrobe,openEyes(){expression.openEyes();wardrobe.openEyes()},hands:limbs.map(l=>l.hand),get swimmingCycle(){return cycle}};
}
