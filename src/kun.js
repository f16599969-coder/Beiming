import * as T from 'three';

const {sin, cos, exp, abs, PI, sqrt, pow, min, max} = Math;
const TAU = PI*2, sat = x => max(0,min(1,x)), bell = x => exp(-x*x);
function smooth(a,b,x) {
  const t = sat((x-a)/(b-a));
  return t*t*(3-2*t);
}

// Cross-sections through the rostrum, descending mandible, back and caudal peduncle.
// Distance from nose, crown, keel, half-beam, commissure of the mouth.
const stations = [
  [0,2.6,2.6,0,2.6],[.26,3.46,1.47,2.2,2.95],
  [1.5,4.37,.12,4.54,3.12],[4,5.06,-1.95,6.52,3.0],
  [9,5.83,-5.24,8.2,2.27],[15,6.44,-7.66,9.17,.66],
  [21,7.5,-8.95,9.66,-1.92],[25.5,8.56,-9.68,9.68,-2.61],
  [31,9.4,-10.4,9.38,-2.14],[38,9.78,-10.64,8.99,-2.2],
  [46,9,-10.02,8.24,-2.75],[56,7.69,-8.35,6.99,-3.01],
  [63,6.47,-6.49,5.76,-2.72],[71,5.41,-4.54,4.29,-2.4],
  [79,4.02,-2.95,2.54,-1.6],[86,3.1,-1.27,1.48,-1.12],
  [89,2.29,-.38,1.39,0],[91.6,1.15,.96,.13,0],[91.7,1.04,1.04,0,0]
];
export function crossSection(x) {
  const d = 50-x;
  let i=0;
  while(i<stations.length-2 && stations[i+1][0]<d) i++;
  const a=stations[max(0,i-1)], b=stations[i], c=stations[i+1], f=stations[min(i+2,stations.length-1)];
  const k=c[0]-b[0], u=sat((d-b[0])/k);
  const at=j=>b[j]+(c[j]-b[j])*u*u*(3-2*u)+u*(1-u)*k*
    ((1-u)*(c[j]-a[j])/(c[0]-a[0])-u*(f[j]-b[j])/(f[0]-b[0]));
  return [at(1),at(2),at(3),at(4)];
}

// Local coordinates are passed BEFORE skinning, so barnacle marks and light
// organs remain attached even as the tail bends. The same noise volume is
// sampled at several scales from a compact 2-channel slice atlas.
const surface = `
varying vec3 kP;
varying vec4 kV;
uniform sampler2D kAtlas;
uniform float kTime;
float sea(vec3 p) {
  vec3 c=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec2 uv=(c.xy+vec2(37.,17.)*c.z+f.xy+.5)/256.;
  vec2 n=texture2D(kAtlas,uv).rg;
  return mix(n.x,n.y,f.z);
}
`;
const pigment = `
  vec3 p=kP;
  float cloud=sea(p*vec3(.21,.36,.37));
  vec3 q=p+vec3(.51,.35,.51)*(sea(p*.77)-.5);
  float grain=sea(q*1.7);
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float grit=mix(sea(p*6.3),.5,.82*smoothstep(.066,.28,footprint));
  float micro=mix(sea(p*23.),.5,smoothstep(.022,.088,footprint));
  float bloomPig=cloud*.45+grain*.29+grit*.17+micro*.09;
  float milk=smoothstep(.47,.55,kV.z+.78*(bloomPig-.5));
  vec3 deep=mix(vec3(.005,.013,.024),vec3(.032,.094,.135),smoothstep(.24,.77,bloomPig));
  vec3 pearl=mix(vec3(.071,.155,.18),vec3(.42,.54,.53),smoothstep(.25,.78,bloomPig));
  vec3 col=mix(deep,pearl,milk);
  float stain=smoothstep(.633,.683,bloomPig);
  float broken=abs(bloomPig-.535);
  float salt=(1.-smoothstep(.002,.017,broken))*.08*pow(grain,2.);
  col+=vec3(.54,.72,.74)*(stain*.23+salt);
  col*=.75+.27*grit+.23*micro;
  // Old, partially healed parallel cuts, curved around the right shoulder.
  vec2 s=vec2(p.x-13.,p.y-1.);
  float scarS=s.x+.52*s.y+.046*s.y*s.y+.22*(grain-.5)+.08*(grit-.5);
  float scarD=min(abs(scarS),min(abs(scarS-.84),abs(scarS+1.14)));
  float scars=(1.-smoothstep(.013,.087,scarD))*(1.-smoothstep(2.4,5.,abs(s.y+.66*s.x)))*
              smoothstep(4.,7.,p.z)*smoothstep(.31,.55,bloomPig);
  col+=scars*vec3(.27,.31,.28);
  float relief=kV.x, occlusion=kV.y;
  col*=1.-.55*relief;
  col*=1.-.96*occlusion;
  // Sparse fields of tiny photophores in the natural markings on the flank.
  float latitude=p.y+1.4*sin(.184*p.x)+.55*sin(p.x*.51+.6*p.z)+.7*(grain-.5);
  float band=exp(-.34*latitude*latitude);
  float specks=smoothstep(.8,.925,grit)*smoothstep(.44,.63,grain);
  float fire=pow(max(0.,.5+.5*cos(latitude*4.+2.3*cloud)),12.)*band*
             smoothstep(.47,.7,bloomPig);
  float tremor=.84+.16*sin(p.x*.32+cloud*5.+kTime*.63);
  vec3 living=(vec3(.053,.65,.74)*(.64*fire+specks*(.28+1.6*band))+
    vec3(1.,.56,.17)*kV.w*1.73)*tremor*(1.-occlusion);
  float caustic=pow(max(0.,1.-abs(sea(p*.32+vec3(.02*kTime,.06*kTime,0.))-.5)*6.),3.);
  col*=1.+.38*caustic;
  diffuseColor.rgb=col;
  totalEmissiveRadiance+=living+col*vec3(.19,.32,.39);
  float hideHeight=.18*grain+.11*grit+.039*micro+.16*stain+.17*scars-.25*relief;
`;
const hideNormal = `
  vec3 dpX=normalize(dFdx(-vViewPosition)), dpY=normalize(dFdy(-vViewPosition));
  vec3 rX=cross(dpY,normal), rY=cross(normal,dpX);
  float det=dot(dpX,rX);
  vec3 grad=rX*dFdx(hideHeight)+rY*dFdy(hideHeight);
  normal=normalize(max(.06,abs(det))*normal-sign(det)*grad*1.94);
  float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
  totalEmissiveRadiance+=vec3(.046,.18,.23)*rim*(.36+.85*cloud)*(1.-occlusion);
`;

function hideMaterial(random, clock) {
  const tex=new Uint8Array(256*256*2);
  for(let i=0;i<tex.length;i+=2) tex[i]=random()*256;
  for(let y=0;y<256;y++) for(let x=0;x<256;x++)
    tex[(x+y*256)*2+1]=tex[(((x+37)&255)+((y+17)&255)*256)*2];
  const atlas=new T.DataTexture(tex,256,256,T.RGFormat);
  atlas.minFilter=atlas.magFilter=T.LinearFilter;
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
  atlas.needsUpdate=true;
  const skin=new T.MeshStandardMaterial({roughness:.53,metalness:.09});
  skin.onBeforeCompile=shader=>{
    shader.uniforms.kAtlas={value:atlas};
    shader.uniforms.kTime=clock;
    shader.vertexShader='varying vec3 kP; varying vec4 kV; attribute vec4 hide;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n kP=position; kV=hide;');
    shader.fragmentShader=surface+shader.fragmentShader
      .replace('#include <color_fragment>',pigment)
      .replace('#include <normal_fragment_maps>',hideNormal);
  };
  skin.customProgramCacheKey=()=> 'kun-hide';
  return skin;
}

// A convex, wet cornea. Polar fibres radiate from the deep pupil, with two
// reflected patches of sky and a dark limbal ring at the edge.
function eyeMaterial(clock) {
  const mat=new T.MeshStandardMaterial({roughness:.18,metalness:.12});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.kTime=clock;
    shader.vertexShader='varying vec3 eyeP;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n eyeP=position;');
    shader.fragmentShader='varying vec3 eyeP; uniform float kTime;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        {
        vec2 e=eyeP.xy*vec2(1.,.90)+vec2(-.035,.085);
        e+=.018*vec2(sin(kTime*.51),sin(kTime*.4));
        float a=atan(e.y,e.x);
        float r=length(e);
        float pupil=.235+.017*sin(.49*kTime);
        float f=sin(a*72.+sin(37.*a+r*19.)+r*3.9);
        float w=.48+.17*f+.12*sin(a*169.+4.*f)+.13*sin(43.*a-r*18.)+.1*cos(13.*a);
        float edge=1.-smoothstep(.41,.565,r+.04*(w-.5));
        float iris=edge*smoothstep(pupil-.013,pupil+.011,r);
        vec3 bronze=mix(vec3(.23,.06,.009),vec3(1.,.61,.117),w);
        vec3 irisCol=bronze*iris*(.47+1.4*w)+vec3(1.,.61,.17)*.52*exp(-abs(r-pupil-.024)*96.);
        vec2 hi=(e-vec2(-.19,.195))*vec2(.7,1.6);
        float sky=exp(-dot(hi,hi)*98.)+.72*exp(-420.*dot(e-vec2(.125,.14),e-vec2(.125,.14)));
        diffuseColor.rgb=vec3(.003,.008,.013)+irisCol;
        totalEmissiveRadiance+=irisCol*.89+vec3(.8,1.,1.14)*sky*1.54+
          vec3(.007,.043,.062)*smoothstep(.0,.31,e.y);
        }
      `);
  };
  mat.customProgramCacheKey=()=> 'kun-iris';
  return mat;
}

export function makeKun(lite=false) {
  const root=new T.Group(), clock={value:0};
  let seed=761293;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const vertices=[], traits=[], indices=[], weights=[], joints=[], bones=[];
  function bone(parent,x,y,z) {
    const b=new T.Bone();
    b.position.set(x,y,z);
    if(parent) parent.add(b);
    bones.push(b);
    return b;
  }
  const head=bone(null,0,0,0), spine=[head], arms=[];
  for(let i=1;i<=15;i++) spine.push(bone(spine[i-1],i===1?17:-4,0,0));
  // All moving surfaces share one skeleton. The head and eye sockets are rigid.
  let chain=0, last=15;
  function point(x,y,z,relief=0,shadow=0,white=0,light=0,at=(21-x)/4) {
    vertices.push(x,y,z); traits.push(relief,shadow,white,light);
    const t=max(0,min(last-.0001,at)), i=Math.floor(t);
    joints.push(chain+i,chain+i+1,0,0);
    weights.push(1-t+i,t-i,0,0);
  }
  let hullRows,hullCols
  function rings(n,m,reverse,build) {
    if(lite){n=Math.max(3,Math.round(n*.62));m=Math.max(6,Math.round(m*.64))}
    const base=vertices.length/3;
    if(!base){hullRows=n;hullCols=m}
    for(let i=0;i<=n;i++) {
      for(let j=0;j<m;j++) {
        build(i/n,TAU*j/m);
        if(i===n) continue;
        const a=base+i*m+j,b=base+i*m+(j+1)%m;
        if(reverse) indices.push(a,b,a+m,b,b+m,a+m);
        else indices.push(a,a+m,b,b,a+m,b+m);
      }
    }
  }
  function hull(x,a) {
    const [top,bottom,width,lip]=crossSection(x);
    const h=(top-bottom)*.5, y=(top+bottom)*.5+h*sin(a);
    const dist=y-lip, mouth=smooth(20,27,x)*smooth(50,49.4,x);
    const aperture=mouth*bell(dist/.205);
    const under=Math.acos(max(-1,min(1,-sin(a))));
    const taper=smooth(20,-13,x);
    const throat=smooth(1.55,1.12,under+taper*.71)*smooth(49.7,43,x)*smooth(-14,1,x);
    const wave=under*(24+12*taper)+.17*sin(.37*x+under*6);
    const groove=throat*pow(.5-.5*cos(wave),3);
    const folds=mouth*(.16*bell((dist+.48)/.32)+.13*bell((dist-.46)/.31));
    const d=folds-.26*aperture-.164*groove+.045*throat;
    const beam=width*(1-.055*sin(a)*smooth(4,29,x));
    const white=.19+.53*smooth(1.37,.69,under)*smooth(-14,20,x)+.087*cos(.38*x+under*8.);
    return [x,y+d*sin(a),(beam+d)*cos(a),groove,aperture,white];
  }
  rings(208,176,true,(u,a)=>{
    const x=50-91.7*u*(.17+.83*u);
    point(...hull(x,a));
  });

  // Low, backward-swept falcate dorsal fin.
  rings(26,32,false,(u,a)=>{
    const x=-12-8*u-1.1*sin(PI*u)+(7.1*pow(1-u,1.82)+.5*(1-u))*cos(a);
    const y=crossSection(x)[0]-.56+4.92*u;
    point(x,y,sin(a)*1.52*pow(1-u,1.23),0,.12*(1-u),.08);
  });
  // The paired flukes share a notch. Thin curled tips, serrated trailing edge.
  for(const side of [-1,1]) {
    rings(68,44,side===1,(u,a)=>{
      const z=side*18.6*u, c=cos(a);
      const rear=-41.3-8.7*u-2.65*sin(PI*pow(u,.59))+.35*sin(14*PI*u)*sin(PI*u);
      const front=-33.4-16.6*u*u+1.66*sin(PI*u);
      const x=(rear+front)*.5+c*(front-rear)*.5;
      const y=1.05+1.86*u*u-.93*sin(PI*u)+.13*(x-(rear+front)*.5)*u+
              sin(a)*(1.06+.44*sin(PI*u))*pow(1-u,.68);
      point(x,y,z,0,0,.24-.24*sin(a)+.1*c+.12*u);
    });
  }
  // Rostral tubercles, small colonies around the chin and pearl-like organs
  // are part of the animated mesh to avoid a draw call for every nodule.
  function bead(x,y,z,r,col,glow,shape=1) {
    rings(r>.13?6:4,r>.13?9:6,true,(u,a)=>{
      const k=sin(PI*u)*r*(1+.08*sin(3*a+u*4));
      point(min(50,x+k*cos(a)*shape),y+r*cos(PI*u),z+k*sin(a),0,.09,col,glow);
    });
  }
  for(const side of [-1,1]) {
    for(let i=0;i<53;i++) {
      const x=49.85-18*pow(rnd(),1.45), a=i<29?.26+rnd()*.82:-.56-rnd()*.68;
      const [px,y,z]=hull(x,a);
      const r=.084+rnd()*.245;
      bead(px,y,side*z,r,.23+rnd()*.31,0,1.17);
      if(i%3===0) for(let j=0;j<5;j++){
        const [bx,by,bz]=hull(min(49.98,x+.9*(rnd()-.5)),a+.14*(rnd()-.5));
        bead(bx,by,side*bz,.039+.106*rnd(),.55+rnd()*.22,0);
      }
    }
    for(let i=0;i<177;i++){
      const x=46-rnd()*79;
      const a=-.13+.14*sin(.25*x)+.076*sin(.36*x)+(rnd()-.5)*(.08+.71*pow(rnd(),3));
      const [px,y,z]=hull(x,a);
      if(x>20&&x<29) continue;
      bead(px,y,side*z,.018+.093*pow(rnd(),3),.5,.36+.67*rnd(),1.52);
    }
  }

  const eyes=eyeMaterial(clock), sphere=new T.SphereGeometry(1,lite?32:64,lite?20:40);
  let eye;
  for(const side of [-1,1]) {
    const globe=new T.Mesh(sphere,eyes);
    globe.position.set(24,-.15,9.63*side);
    globe.scale.set(1.22,1.04,.82);
    globe.rotation.y=side===1?0:PI;
    root.add(globe);
    if(side===1) eye=globe;
    // Concentric folds close around the globe. The last ring sinks below
    // the surface of the cheek, including at the tapered corners of the lid.
    rings(37,88,side===-1,(u,a)=>{
      const dx=cos(a)*(1.01+3.92*u);
      const dy=sin(a)*(.635+2.28*u)*(.84+.16*abs(sin(a)))+.08*dx+.08*sin(2*dx)*u;
      const x=24+dx, y=-.15+dy;
      const [top,btm]=crossSection(x);
      const flank=hull(x,Math.asin((2*y-top-btm)/(top-btm)))[2];
      const cornea=.82*sqrt(max(0,1-(dx/1.22)**2-(dy/1.04)**2));
      const fold=pow(.5+.5*cos(u*TAU*5.7+.61*sin(3*a)+.44*sin(8*a)+u*sin(11*a)),2);
      const z=max(flank+.12+.33*bell((u-.15)/.2)+(.19*fold)*(1-u)-.26*u,
        9.63+cornea+.022-.8*smooth(.1,.5,u))-.1*smooth(.86,1,u);
      point(x,y,side*z,.77*(1-fold),.74*bell(u/.046),.16+.13*fold);
    });
  }
  // Long scalloped pectorals taper and twist like hydrofoils. Bone paths
  // follow the centre line so they roll and flex independently of the spine.
  function wing(u) {
    return new T.Vector3(16-21.8*u+2.15*sin(PI*u),-3.57-14*u-2.2*sin(PI*u),7.26+20.4*u+.74*sin(PI*u));
  }
  for(const side of [-1,1]) {
    chain=bones.length; last=6;
    const arm=[];
    let prev=new T.Vector3();
    for(let i=0;i<=last;i++) {
      const pos=wing(i/last); pos.z*=side;
      const delta=pos.clone().sub(prev);
      arm.push(bone(i?arm[i-1]:head,delta.x,delta.y,delta.z));
      prev=pos;
    }
    arms.push(arm);
    rings(98,48,side===1,(u,a)=>{
      const p=wing(u), c=cos(a), scallop=pow(.5+.5*cos(18*PI*u+1.4*sin(9*u)),3);
      const radius=(4.81+1.58*sin(PI*u)+.44*scallop*max(c,0))*pow(1-u,.55);
      const h=sin(a)*(1.76+.33*cos(2*PI*u))*pow(1-u,.95), dx=c*radius;
      const x=p.x+dx, y=p.y+h+dx*(.39-.76*u), z=side*(p.z+.55*h+.35*dx);
      const white=.36-.21*sin(a)+.21*c+.095*sin(11*u+4*a);
      point(x,y,z,0,.34*smooth(.14,0,u),white,scallop*pow(max(0,c),15)*.45,u*last);
    });
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('hide',new T.Float32BufferAttribute(traits,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh=new T.SkinnedMesh(geo,hideMaterial(rnd,clock));
  root.add(mesh);
  mesh.add(head);
  mesh.bind(new T.Skeleton(bones));
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),60);
  mesh.name='北冥·须鲸';
  function update(t) {
    clock.value=t;
    const phase=t*.812;
    for(let i=1;i<spine.length;i++){
      const f=i/15;
      spine[i].rotation.z=(.008+.104*f*f)*sin(phase-4.66*f)+.009*f*sin(phase*2-4*f);
      spine[i].rotation.y=.013*sin(phase*.51-3.6*f);
      spine[i].rotation.x=.012*f*cos(phase*.7-3*f);
    }
    // A counterstroke pitches the flukes into the returning water.
    spine[15].rotation.z+=.33*sin(phase-5.63);
    arms.forEach((arm,i)=>{
      const sign=i?1:-1;
      for(let j=0;j<arm.length;j++){
        const p=phase*.57+.4*sign-.31*j;
        arm[j].rotation.x=sign*(j?.037:.132)*sin(p);
        arm[j].rotation.y=sign*(j?.017:.061)*cos(p+.6);
        arm[j].rotation.z=.024*cos(p-.35);
      }
    });
  }
  update(0);
  return {root,update,eye,mesh,hullRows,hullCols};
}
