import {rockLight,cliffMaps} from './scans'
import * as T from 'three';
import {erodible} from './rockfall';

const {sin,cos,PI,abs,floor,pow,max,min} = Math, TAU=PI*2;
const sat=n=>min(1,max(0,n)), mix=(a,b,u)=>a+u*(b-a);
const ease=u=>sat(u)**2*(3-2*sat(u));

// The rock face, distant forests and spindrift share a tileable noise field.
function atlas(rng){
  const n=256, data=new Uint8Array(n*n*4), buf=new Float32Array(n*n);
  for(let k=4;k<=n;k*=2) {
    const f=Float32Array.from({length:k*k},()=>rng()-.5);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++) {
      const u=x*k/n,v=y*k/n,i=floor(u),j=floor(v),l=(i+1)%k,r=(j+1)%k;
      const s=ease(u-i),t=ease(v-j),p=x+y*n;
      const value=mix(mix(f[i+k*j],f[l+k*j],s),mix(f[i+k*r],f[l+k*r],s),t);
      buf[p]+=value*pow(4/k,.62);
      data[p*4]=255*sat(.5+buf[p]*.78);
      if(k===8)data[p*4+1]=(value+.5)*255;
      if(k===64)data[p*4+2]=(value+.5)*255;
      if(k===256)data[p*4+3]=(value+.5)*255;
    }
  }
  const tex=new T.DataTexture(data,n,n);
  tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
  return tex;
}

const vapor=`
uniform sampler2D rock;
uniform float now;
uniform float eclipse,duel;
vec3 aerial(vec3 color,vec3 p,float stratum){
  vec3 ray=p-cameraPosition;
  float z=length(ray);
  vec3 look=ray/z;
  float sun=max(0.,dot(look,normalize(vec3(-.255,.43,-.87))));
  float light=pow(sun,5.);
  float distanceFog=smoothstep(79.,616.,z);
  vec2 st=vec2(p.x*.0037+p.z*.0054-now*.004,p.y*.022);
  float cloud=texture2D(rock,st).r;
  float belt=exp(-pow(abs((p.y-38.+27.*(cloud-.5))/11.),2.));
  float low=1.-smoothstep(6.,72.,p.y+32.*(cloud-.5));
  float back=smoothstep(.56,1.,stratum);
  vec3 mist=mix(vec3(.061,.235,.275),vec3(.442,.73,.79),distanceFog*.72+.27*low);
  mist=mix(mist,vec3(1.19,.76,.383),light*.85);
  float depth=clamp(.009+distanceFog*.66+(.38*low+.33*belt+.12*back+.24*light)*smoothstep(12.,225.,z),0.,.94);
  color=mix(color,mist,depth);
  color+=vec3(.74,.46,.22)*pow(sun,17.)*(.11+.72*distanceFog);
  if(duel>.0){
    vec3 gloom=mix(vec3(.043,.139,.189),vec3(.51,.174,.073),light);
    vec3 veil=mix(color*vec3(.42,.61,.68),gloom,.42*distanceFog+.24*belt);
    color=mix(color,veil,min(1.,duel));
    color*=1.-.68*max(0.,duel-1.);
  }
  float abyss=1.-smoothstep(-16.,-.5,cameraPosition.y);
  return mix(color*mix(vec3(1.),vec3(.032,.074,.165),eclipse),vec3(.008,.044,.055),abyss);
}
`;
const cliff=rockLight+`
varying vec3 p,n,shade;
varying vec2 injury;
varying vec2 h;
`+vapor+`
void main(){
  vec3 N=normalize(n);
  vec3 C=shade;
  if(h.y>=0.) {
    // Separate the slow bedding planes, vertical joints and smaller chips.
    // Weighting along the three axes avoids seams on diagonally facing cliffs.
    vec3 w=N*N;w*=w;w/=max(.00001,w.x+w.y+w.z);
    vec4 large=texture2D(rock,p.xz*.007+vec2(.0012,.0035)*p.y);
    vec3 q=p*vec3(.042,.0093,.042)+.027*large.rgb;
    vec4 cuts=texture2D(rock,q.zy)*w.x+texture2D(rock,q.xy)*w.z+texture2D(rock,q.xz)*w.y;
    vec2 st=vec2(p.x*.79-p.z*.57,p.y+.29*p.z);
    vec4 chips=texture2D(rock,st*.099+.065*cuts.rg);
    vec4 detail=texture2D(rock,vec2(.7*p.x+.71*p.z,p.y-.16*p.x)*.42+.26*chips.rg);
    float ledge=.35*p.y-.038*p.x+.018*p.z+2.7*large.r+.45*cuts.r+.06*chips.r;
    float shelf=smoothstep(.27,.46,abs(fract(ledge)-.5));
    float crack=smoothstep(.32,.84,.53*cuts.r+.31*cuts.g+.11*chips.g+.14*cuts.b);
    float grain=clamp(.44*crack+.26*large.r+.11*cuts.b+.19*chips.r+.19*detail.r-.10*shelf,.0,1.);
    vec3 stone=mix(vec3(.009,.022,.033),vec3(.32,.302,.249),grain*grain);
    stone*=.68+.39*crack+.25*detail.r;
    float buds=.23*detail.r+.34*chips.r+.16*chips.b+.2*cuts.r+.14*large.g;
    float grow=smoothstep(.476,.72,.39*max(0.,N.y)+buds*.32+large.r*.28+.29*h.x+.19*cuts.r-.11*shelf);
    vec3 leaves=mix(vec3(.004,.027,.022),vec3(.143,.28,.068),smoothstep(.34,.75,buds));
    leaves=mix(leaves,vec3(.17,.13,.029),smoothstep(.74,.89,large.g)*buds);
    // Sloping sediment beds, dark joint faces and a thin mineral lip where
    // the beds fracture. Work in metres so the detail survives a fly-by.
    float scaleFade=1.-smoothstep(.13,1.1,length(fwidth(p)));
    vec2 fold=vec2(p.x+.61*p.z,p.y-.065*p.x+.12*p.z);
    vec4 fissures=texture2D(rock,fold*vec2(.105,.019)+.023*large.rg+.016*chips.rg);
    float seam=abs(fissures.r-.50+.065*(cuts.g-.5));
    float split=1.-smoothstep(.007,.058+fwidth(seam)*.6,seam);
    float bed=.76*fold.y+2.3*large.r+.27*cuts.r+.069*chips.b;
    float cap=abs(fract(bed)-.5);
    float bedding=(1.-smoothstep(.0,.113,cap))*(1.-smoothstep(.12,.56,fwidth(bed)));
    float wet=smoothstep(.4,.74,large.b*.23+cuts.g*.39+fissures.r*.39+.13*(1.-smoothstep(1.,38.,p.y)));
    float kaolin=smoothstep(.58,.81,.39*chips.g+.28*cuts.b+.42*large.g);
    stone=mix(stone,vec3(.34,.293,.199)*(.65+chips.r),kaolin*.42);
    float strata=clamp(.66*grain+.28*fissures.r+.14*detail.b-.11*split-.087*bedding,0.,1.);
    stone*=(1.-.52*split-.31*bedding)*(.89+.23*strata)*(1.-.22*wet);
    stone+=vec3(.068,.063,.041)*smoothstep(.038,.079,seam)*(1.-smoothstep(.083,.12,seam))*smoothstep(.44,.68,chips.g);
    grow=clamp(grow+.22*split*wet+.12*bedding*smoothstep(.0,.35,N.y),.0,1.);
    vec3 actual=scannedCrag(p,N,.49+.36*large.g);
    stone=mix(stone,actual*(.49+.54*strata),.73);
    C=mix(stone,leaves*(.57+1.36*actual),grow*.89);
    // Perturb the surface in screen-space with a true world-space gradient.
    vec3 dpdx=dFdx(p),dpdy=dFdy(p),rx=cross(dpdy,N),ry=cross(N,dpdx);
    float denom=dot(dpdx,rx);
    vec3 slope=sign(denom)*(dFdx(strata)*rx+dFdy(strata)*ry)/max(.000001,abs(denom));
    N=normalize(N-clamp(slope,vec3(-2.),vec3(2.))*(.29+.24*scaleFade)*(1.-grow*.7));
    vec3 v=normalize(cameraPosition-p);
    float glint=pow(max(0.,dot(N,normalize(v+normalize(vec3(-.53,.51,-.77))))),21.);
    C+=vec3(.22,.18,.12)*glint*wet*(1.-grow);
    float sun=dot(N,normalize(vec3(-.53,.51,-.77)));
    float occlusion=(.64+.29*crack+.23*chips.r)*(.68+.32*smoothstep(-.31,.62,N.y));
    C*=occlusion*(vec3(.55,.76,.89)+vec3(1.57,1.29,.82)*max(0.,sun+.19*chips.r-.1));
    C+=vec3(.125,.10,.049)*max(0.,sun)*smoothstep(.69,.87,grain);
    if(injury.x>0.){
      float fracture=smoothstep(.02,.8,injury.x);
      float fresh=exp(-max(.0,now-injury.y)*1.64);
      float vein=smoothstep(.61,.85,split+.22*chips.b);
      vec3 core=mix(vec3(.046,.045,.045),vec3(.31,.259,.187),strata);
      core*=.55+max(.0,sun)*1.18;
      C=mix(C,core*(1.-.63*vein),fracture);
      C+=vec3(2.8,.37,.032)*fresh*fracture*(.028+vein);
    }
    C*=.49+.51*smoothstep(.1,5.8,p.y+1.7*large.r);
  }else{
    vec2 uv=vec2(h.x,-1.-h.y);
    float sun=max(.0,dot(N,normalize(vec3(-.46,.43,-.76))));
    vec4 paint=texture2D(rock,vec2(p.x+.8*p.z,p.y)*.27);
    C*=vec3(.46,.62,.79)+sun*vec3(1.32,1.11,.85);
    C*=.46+.83*paint.r+.33*paint.b;
    if(shade.r>1.){
      vec2 cell=vec2(uv.x*6.,uv.y);
      vec2 edge=abs(fract(cell)-.5);
      float frame=step(.091,edge.x)*step(edge.x,.45)*step(edge.y,.37);
      float lattice=step(.13,fract(uv.x*33.))*step(.09,fract(uv.y*7.));
      float light=mix(frame*lattice*(.34+.62*uv.y),.228,smoothstep(.11,.68,fwidth(cell.x)));
      vec3 wood=vec3(.153,.026,.007)*(.34+paint.r)*(.45+sun);
      C=uv.x==0.?vec3(2.8,.94,.21):mix(wood,vec3(1.39,.48,.092),light);
    }else if(shade.r<.05){
      float rib=.5+.5*cos(uv.x*182.)*(1.-smoothstep(.008,.046,fwidth(uv.x)));
      C*=.63+.72*rib+.28*fract(uv.y*12.);
      C+=vec3(.052,.072,.069)*rib*sun;
      C+=vec3(.23,.109,.026)*smoothstep(.484,.498,abs(uv.x-.5));
    }else if(shade.r<.2){
      C*=.54+.56*step(.15,fract(uv.x*21.));
      C+=vec3(.134,.061,.009)*step(.39,abs(uv.y-.5));
    }
  }
  vec3 result=aerial(C,p,h.y);
  if(h.y<0.&&shade.r>1.)result+=C*eclipse*.63*(1.-smoothstep(100.,490.,length(p-cameraPosition)));
  gl_FragColor=vec4(result,1.);
}`;

// A curved trunk, overlapping tufts and fine hanging roots share one atlas.
function pineTexture(rng) {
  const c=document.createElement('canvas');
  c.width=1024;c.height=256;
  const ctx=c.getContext('2d');
  ctx.lineCap='round';
  function ink(v){ctx.strokeStyle=ctx.fillStyle='rgb('+[v,v,v]+')'}
  function branch(x,y,xx,yy,width){
    ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
  }
  for(let j=0;j<8;j++) {
    ctx.save();ctx.translate(64+j*128,252);
    ctx.beginPath();ctx.rect(-61,-248,122,248);ctx.clip();
    const bend=rng()*22-11, top=207+rng()*20;
    if(j<6){
      const broad=j>2;
      ink(59);branch(0,0,bend*.38,-top*.47,4.1);branch(bend*.38,-top*.47,bend,-top,2.7);
      for(let i=0;i<23;i++){
        const t=i/23,x=(1-t)*bend,y=-top*(1-(broad?.46:.7)*t);
        const xx=x+(i%2?1:-1)*(broad?14+22*sin(t*PI):7+34*t)*(rng()*.51+.5),yy=y+11*rng()-4;
        ink(47);branch(x,y+11,xx,yy,2.3);
        const tone=84+93*rng();
        for(let l=0;l<55;l++) {
          const a=rng()*TAU,r=rng()**.58;
          ink(floor(tone+44*rng()-23*sin(a)));
          ctx.beginPath();ctx.arc(xx+r*17*cos(a),yy+r*(broad?20:10)*sin(a),1+6*rng(),0,TAU);ctx.fill();
        }
      }
    }else{
      for(let k=0;k<14;k++){
        let x=rng()*89-44,y=0;const len=45+194*rng();
        for(let i=0;i<len;i+=4){
          const xx=x+rng()*3-1.38;
          ink(floor(44+rng()*111));branch(x,y,xx,y-5,1+rng()*1.7);
          if(rng()<.56)branch(x,y,x+rng()*10-5,y-7,2.7+rng()*2);
          x=xx;y-=4;
        }
      }
    }
    ctx.restore();
  }
  const t=new T.CanvasTexture(c);t.needsUpdate=true;return t;
}

export function horizon(scene,api) {
  let seed=853128;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const uniforms={...cliffMaps,duel:{value:0},eclipse:api.eclipse,rock:{value:atlas(rnd)},now:{value:0},pine:{value:pineTexture(rnd)}};
  const positions=[],uv=[],indices=[],shades=[],forest=[],falls=[];
  const terrain={points:positions},sections=[],regions=[];
  let region=null;
  function openRock(island){
    region={island,first:positions.length/3,index:indices.length,trees:forest.length};
  }
  function closeRock(){
    region.last=positions.length/3;region.endIndex=indices.length;region.endTrees=forest.length;
    regions.push(region);region=null;
  }
  function add(x,y,z,f=0,layer=0,color=[1,1,1]){
    const id=positions.length/3;
    positions.push(x,y,z);uv.push(f,layer);shades.push(...color);
    return id;
  }
  function grid(rows,cols,point){
    const start=positions.length/3;
    if(region)sections.push({first:indices.length,cols,rows,region});
    for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++) {
      point(i/rows,j*TAU/cols,j,i);
      if(i===rows)continue;
      const a=start+i*cols+j,b=start+i*cols+(j+1)%cols;
      indices.push(a,a+cols,b,b,a+cols,b+cols);
    }
  }
  function tree(x,y,z,h,down=false) {
    if(!down)h=min(h,144.95-y);
    const id=down?6+floor(2*rnd()):floor(6*rnd());
    const aspect=down?.23+rnd()*.25:id<3?.43+rnd()*.4:.8+rnd()*.77;
    if(h>1)forest.push([x,y-h*(down?-.11:.115),z,h*aspect,h*(down?-1:1),id,.41+rnd()*.59]);
  }
  // Complete both flanks of each ridge. From the air, the sunlit saddles
  // frame a lower, open valley facing the sunset to the north.
  const valley=a=>.28+.72*ease((1-cos(a+.133))/.23);
  const mobile=api.mobile;
  const outcrops=[];
  for(let layer=0;layer<2;layer++){
    const count=mobile?380:655;
    const shape=[];
    for(let i=0;i<count;i++) {
      const a=i*TAU/count;
      const h=92+16*sin(a*7+layer*2.5)+16*sin(19*a+layer)+10*sin(37*a)+7*sin(61*a+layer)+4*sin(103*a);
      shape.push([min(140,valley(a)*h*(layer?.81:1.1)),21*sin(9*a)+16*sin(19*a)+9*sin(35*a+layer)]);
    }
    openRock();
    grid(mobile?9:14,count,(t,a,j)=>{
      const [height,w]=shape[j];
      const r=580-126*layer+w+221*(.5-t)+21*sin(9*a+3*t);
      const f=sin(t*PI),s=.71+.23*sin(13*a)+.12*sin(67*a+4*t);
      const y=-32+(height+32)*pow(f,s+.27)+f*(4*cos(42*a+t)+3*sin(97*a+4*t)+4*rnd()-2);
      add(sin(a)*r,min(142,y),-cos(a)*r,f*.59,layer?.71:1);
    });
    closeRock();
  }
  // Eroded karst cliffs. A shared vertical profile keeps fissures continuous
  // as they wrap around each peak. The toe broadens into a wooded apron.
  function bluff(x,z,w,height,aspect,rows,cols,seed,layer=0){
    if(z>157 && x>-155-1.54*w && x<186+1.54*w){
      z=max(z,237+1.67*w*aspect);
    }
    height=min(129+4*cos(seed),height);
    if(!mobile){
      rows+=layer===0?6:2;
      cols+=layer===0?19:5;
    }
    const dx=(rnd()-.5)*w*.61,dz=(rnd()-.5)*w*.54,soft=.16+rnd()*.36;
    const flutes=Array.from({length:cols},(_,j)=>{
      const a=TAU*j/cols;
      return .12*sin(a*3+seed)+.074*cos(a*7+seed*.54)+.052*sin(a*11)+.13*rnd()-.065;
    });
    if(layer===0){
      // Shorter satellite spurs break the regular dome silhouette.
      for(let k=0;k<(mobile?2:4);k++){
        const a=seed+2.4*k,spine=.83+.26*sin(k*5.9+seed);
        outcrops.push([x+sin(a)*w*spine,z-cos(a)*w*spine,.26*w+.082*w*cos(seed+k),height*(.46+.23*cos(k*3.9+seed)),seed+k])
      }
    }
    openRock();
    grid(rows,cols,(v,a,j,i)=>{
      const t=1-(1-v)**1.49, f=flutes[j];
      const u=t+.021*sin(17*t+seed+a*2)*sin(t*PI);
      const slope=pow(max(0,1-u**3.84),soft);
      const mass=slope*(.66+.96*(1-u)**3.14+.17*(1-u));
      const ridges=1+f+.047*sin(14*t+7*a)+.042*cos(27*t+3*a)+.065*rnd();
      const bench=.5+.5*sin(46*u+seed+1.3*sin(a*2+seed)+.4*cos(a*4));
      const joint=.5+.5*sin(9*a+seed+.3*sin(3*t+seed));
      const r=w*mass*ridges*(1+.053*bench**4-.094*joint**5*(.8+.2*t));
      const yy=-17+(height+17)*t+min(11,w*.27)*(2.14*f+.38*sin(2*a+seed)+.28*cos(5*a+t)+.24*rnd())*sin(PI*v);
      const px=x+dx*(t-1)+sin(a)*r,pz=z+dz*(t-1)-cos(a)*r*aspect;
      add(px,yy,pz,.12+t**4*.83+.25*(1-t)**2+.17*sin(a*4+t+seed),layer);
      if(i>0&&i<rows&&yy>1.4&&rnd()<(mobile?.126:.204)*(i<rows*.37?1.7:1)){
        tree(px,yy-.14,pz,2.3+4.6*rnd());
      }
      if(i===rows-1&&rnd()<.54){
        const inset=rnd()*.92;
        tree(mix(px,x,inset),mix(yy,height,inset)-.2,mix(pz,z,inset),3.6+6.6*rnd());
      }
    });
    closeRock();
  }
  for(let i=0;i<50;i++){
    const a=TAU*(i+.88*rnd())/50;
    const r=313+rnd()*81;
    const w=22+28*rnd(),h=(68+69*rnd()+25*sin(a*5))*valley(a);
    const x=sin(a)*r,z=-cos(a)*r;
    bluff(x,z,w,h,.68+.46*rnd(),12,22,i*2.137,.32);
    if(i%3!==0) {
      const s=(.55+rnd()*.38)*w;
      bluff(x+s*cos(a),z+s*sin(a),w*.51,h*(.63+.39*rnd()),1.17,8,14,i*.721,.27);
    }
  }
  for(const [x,z,r,h] of [
    [171,-181,24,81],[195,-154,21,119],[216,-145,19,101],[217,-198,26,133],
    [-189,-204,19,99],[-170,-235,29,73],[-214,-172,25,146],[-240,-120,24,118],
    [88,-238,15,64],[110,-232,22,78],[-111,-236,18,69],
    [261,11,36,119],[-248,34,27,93],[98,288,28,120],[-223,192,29,107],
    [-23,262,20,65],[-38,266,16,54],[161,266,15,47],[-127,278,21,75]
  ])bluff(x,z,r,h,.93,14,21,h*.164);
  for(let j=0;j<42;j++) {
    const a=(j+.45*rnd())*TAU/42,r=259+39*rnd();
    bluff(r*sin(a),-r*cos(a),16+rnd()*26,(27+rnd()*39)*valley(a),.88,8,13,j*.79,.29);
  }
  const keep=seed;
  for(const [x,z,w,h,k] of outcrops){
    bluff(x,z,w,h,.77+.22*cos(k),10,13,k,.12);
  }
  seed=keep;
  api.land?.(positions,indices,0,false,terrain);
  const ruin=api.ruin,g=new T.BufferGeometry();
  const slate=[.019,.039,.047],coral=[.156,.032,.009],lamp=[1.94,.65,.147],gold=[.51,.24,.059];
  function pagoda(x,y,z,size,floors,box){
    const offset=rnd()*.9;
    const tops=Array.from({length:floors},(_,i)=>y+size*.976*(1-.868**(i+1))/(1-.868));
    ruin?.begin('悬岛云塔',x,z,size*1.41,size*1.41,0,tops,146,.868,0,y+.6);
    if(box)ruin?.block(box);
    // Separate faces give the wood lattice and roof tile shader stable UVs.
    function tier(base,top,a,b,c,horn0=0,horn1=0){
      const count=horn0||horn1?(mobile?6:10):1;
      for(let face=0;face<4;face++){
        const angle=offset+face*PI*.5,s=sin(angle),d=cos(angle);
        const start=positions.length/3;
        for(let j=0;j<=count;j++){
          const u=2*j/count-1,curve=abs(u)**2.64;
          add(x+a*(s+u*d),y+base+curve*horn0,z+a*(u*s-d),j/count,-1,c);
          add(x+b*(s+u*d),y+top+curve*horn1,z+b*(u*s-d),j/count,-2,c);
          if(j<count){
            const k=start+j*2;
            indices.push(k,k+1,k+2,k+2,k+1,k+3);
          }
        }
      }
    }
    let level=0,w=size,first;
    for(let i=0;i<floors;i++){
      first=positions.length/3;
      ruin?.level(i);
      const band=(a,b,r,s,c,lo=0,hi=0)=>tier(level+a*w,level+b*w,r*w,s*w,c,lo*w,hi*w);
      band(-.05,.082,.67,.67,slate);
      band(.082,.15,.67,.56,coral);
      band(.15,.52,.56,.56,lamp);
      band(.52,.59,.61,.64,coral);
      band(.59,.6,.64,1,coral,0,.217);
      band(.6,.635,1,1,gold,.217,.217);
      band(.635,.711,1,.78,slate,.217,.088);
      band(.711,1.013,.78,i===floors-1?.043:.47,slate,.088,0);
      for(let side=0;side<4;side++){
        const a=offset+PI*(.25+side*.5);
        const px=x+1.29*w*sin(a),pz=z-1.29*w*cos(a);
        grid(3,6,(u,b)=>{
          const r=w*(u>0&&u<1?.036:.009);
          add(px+r*sin(b),y+level+w*(.55+.22*u),pz-r*cos(b),0,-1,u>0&&u<1?lamp:gold);
        });
        ruin?.glow(px,y+level+w*.66,pz);
        api.glow?.(px,y+level+w*.66,pz,w*.56,0xffaf57,.36);
      }
      if(i<floors-1)ruin?.vertices(g,first,positions.length/3);
      level+=.976*w;w*=.868;
    }
    grid(12,8,(t,a,j,i)=>{
      const r=w*(i%2===1?.19:.083)*(1-t);
      add(x+r*sin(a),y+level+w*1.22*t,z-r*cos(a),0,-1,gold);
    });
    ruin?.vertices(g,first,positions.length/3);
    ruin?.end();
  }
  function island(x,top,z,r,h,levels,water) {
    const firstIndex=indices.length;
    openRock({x,z,r,top,levels});
    const phase=rnd()*TAU;
    const cols=mobile?28:47;
    const edges=Array.from({length:cols},(_,j)=>{
      const a=TAU*j/cols;
      return .92+.10*sin(3*a+phase)+.07*sin(5*a)+.053*sin(11*a)+rnd()*.097;
    });
    const crest=[];
    // Inward lips at the crown, shallow ledges and buttresses at the base.
    grid(17,cols,(u,a,j,i)=>{
      const t=min(1,i/13),e=edges[j];
      const shelf=.086*sin(t*14+a*2)+.048*cos(3*t+a*9);
      const radius=i>13?(17-i)*.25:pow(t,.73)*(1+shelf*(1-t**6)+.075*rnd()*(1-t));
      const px=x+r*sin(a)*e*radius+(1-t)*.19*r,pz=z-.78*r*cos(a)*e*radius;
      const y=top-h*(1-t)-min(3.6,h*.088)*radius**2*(1+.48*sin(4*a+t*2)+.21*rnd());
      add(px,y,pz,.085+t**5*.95,0);
      if(i===13){
        crest.push([px,y,pz]);
        if(rnd()<.63)tree(px,y,pz,r*(.17+.53*rnd()),true);
        if(rnd()<.61)tree(px,y-.24,pz,2.5+3.8*rnd());
      }else if(i>13 && i<(levels?16:17) && rnd()<.53){
        tree(px,y-.13,pz,3.1+rnd()*6.4);
      }
    });
    // Root spurs grow into the island instead of hanging beneath it.
    for(let k=0;k<12;k++){
      const a=TAU*k/12, w=r*(.066+.14*rnd());
      const [bx,by,bz]=crest[floor(k*cols/12)];
      const length=h*(.34+.33*rnd());
      grid(6,9,(t,f)=>{
        const v=.69+.09*t,rad=w*(.15+.99*pow(sin(PI*t),.68))*(.71+.52*rnd());
        add(mix(x,bx,v)+sin(f)*rad,by-1-length*(1-t),mix(z,bz,v)-cos(f)*rad,.08+.39*t**4,0);
      });
    }
    api.land?.(positions,indices,firstIndex,true,terrain);
    closeRock();
    if(levels){
      const solid=api.box(x,z,r*.36,r*.36,top-1,top+r*(.31*levels-.17));
      pagoda(x,top-.671,z,r*.32,levels,solid);
    }
    if(water) {
      const cut=(Math.round(Math.atan2(-x,z)*cols/TAU)+cols)%cols;
      for(let k=-1;k<=2;k++){
        const [wx,wy,wz]=crest[(cut+k+cols)%cols];
        falls.push([wx,wy,wz,k===0?r*.31:1+rnd()*1.92,min(wy+.3,h*(k===0?2.95:1.6+.97*rnd())),phase+k*1.11]);
      }
    }
  }
  island(114,107,-147,24,36,5,true);
  island(71,83,-154,9,16,0,false);
  island(-171,111,-93,26,42,4,true);
  island(158,84,121,19,29,0,true);
  island(-70,103,214,24,43,6,true);
  island(-193,93,105,15,21,0,false);
  island(-191,126,-136,9,11,0,false);
  island(239,117,12,13,17,3,false);
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('tint',new T.Float32BufferAttribute(shades,3));
  g.computeVertexNormals();
  terrain.points=g.attributes.position.array;
  const land=new T.Mesh(g,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`attribute vec3 tint;attribute vec2 wound;varying vec3 p,n,shade;varying vec2 h,injury;
    void main(){p=position;n=normal;h=uv;shade=tint;injury=wound;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:cliff}));
  land.name='群峰 · 云上三山';
  scene.add(land);
  const sprig=new T.InstancedBufferGeometry();
  const plane=new T.PlaneGeometry(1,1);
  sprig.index=plane.index;sprig.attributes={...plane.attributes};
  sprig.setAttribute('base',new T.InstancedBufferAttribute(new Float32Array(forest.flatMap(d=>d.slice(0,3))),3));
  sprig.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(forest.flatMap(d=>d.slice(3))),4));
  sprig.instanceCount=forest.length;
  const pines=new T.Mesh(sprig,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`attribute vec3 base;attribute vec4 shape;varying vec2 st;varying vec3 p;varying float tint;
    void main(){
      vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
      st=vec2((shape.z+uv.x)*.125,uv.y);tint=shape.w;
      float pitch=abs(viewMatrix[1][2]);
      vec3 spread=vec3(viewMatrix[0][1],0.,viewMatrix[2][1])*.54*max(shape.y,.0)*pitch;
      vec3 tilt=spread*(uv.y-.5);
      p=base+tilt+right*shape.x*position.x+vec3(0.,shape.y*uv.y,0.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:vapor+`varying vec2 st;varying vec3 p;varying float tint;uniform sampler2D pine;
    void main(){
      vec4 pineMask=texture2D(pine,st);
      if(pineMask.a<.38)discard;
      float hue=clamp(tint*pineMask.r*(.44+st.y),.0,1.);
      float leaf=texture2D(rock,st*vec2(11.2,2.3)).r;
      vec3 c=mix(vec3(.002,.014,.018),vec3(.082,.19,.042),hue*hue)*(.49+.92*leaf);
      gl_FragColor=vec4(aerial(c,p,.0),1.);
    }`}));
  pines.frustumCulled=false;scene.add(pines);
  const sheet=new T.InstancedBufferGeometry(),gridFall=new T.PlaneGeometry(1,1,4,23);
  sheet.index=gridFall.index;sheet.attributes={...gridFall.attributes};sheet.instanceCount=falls.length;
  sheet.setAttribute('crest',new T.InstancedBufferAttribute(new Float32Array(falls.flatMap(d=>d.slice(0,3))),3));
  sheet.setAttribute('run',new T.InstancedBufferAttribute(new Float32Array(falls.flatMap(d=>d.slice(3))),3));
  const water=new T.Mesh(sheet,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`attribute vec3 crest,run;uniform float now;varying vec2 st;varying vec3 p;
    void main(){
      vec3 radial=normalize(vec3(-crest.x,0.,-crest.z));
      vec3 right=vec3(-radial.z,0.,radial.x);
      float k=1.-uv.y;st=uv;
      p=crest+right*run.x*position.x*(1.+k*k*1.42)+vec3(0.,-k*run.y,0.);
      p+=radial*(sqrt(k)*13.5-.37);
      p.x+=k*(k*6.+1.37*sin(4.*k-now*.57+run.z));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:vapor+`varying vec2 st;varying vec3 p;
    void main(){
      vec4 r=texture2D(rock,st*vec2(.91,.86)+vec2(0.,now*.246));
      vec4 jet=texture2D(rock,vec2(st.x*.233,st.y*.34+now*.147)+r.r*.021);
      float t=1.-st.y;
      float stream=smoothstep(.22,.72,jet.b*.45+r.r*.32+jet.r*.43);
      float alpha=smoothstep(0.,.13,st.y)*(1.-smoothstep(.42,.97,t+.17*(jet.r-.5)))*
        (1.-smoothstep(.1,.5,abs(st.x-.5)+.37*(r.r-.5)))*(.13+.75*stream);
      vec3 c=mix(vec3(.16,.55,.51),vec3(.89,1.35,1.31),stream);
      gl_FragColor=vec4(aerial(c,p,0.),alpha*(.74+.24*r.r));
    }`}));
  water.frustumCulled=false;water.forceSinglePass=true;scene.add(water);
  // Clouds of spray drift out of the streams as they evaporate above the city.
  const spray=new T.InstancedBufferGeometry(),size=mobile?5:12,origins=[],wind=[];
  for(const [x,y,z,w,length,phase] of falls)if(w>=4){
    for(let i=0;i<size;i++){
      const t=(i+rnd())/size, k=.29+.58*t;
      const d=Math.hypot(x,z),drift=13.5*Math.sqrt(k);
      origins.push(x-x/d*drift+6*k*k+(rnd()-.5)*w,y-length*k,z-z/d*drift+(rnd()-.5)*w);
      wind.push((7+25*t)*(.72+.51*rnd()),phase+16*rnd(),.02+.43*t);
    }
  }
  spray.index=plane.index;spray.attributes={...plane.attributes};spray.instanceCount=origins.length/3;
  spray.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),3));
  spray.setAttribute('gust',new T.InstancedBufferAttribute(new Float32Array(wind),3));
  const haze=new T.Mesh(spray,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 origin,gust;uniform float now;varying vec3 p,st;varying float tint;
      void main(){
        p=origin+vec3(2.7*sin(gust.y+now*.37),1.5*sin(gust.y+now*.63),1.1*cos(gust.y+now*.18));
        st=vec3(uv,gust.y);
        tint=gust.z*smoothstep(1.,13.,length(p-cameraPosition));
        vec4 v=viewMatrix*vec4(p,1.);
        v.xy+=position.xy*gust.x*vec2(1.6,.87);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:vapor+`varying vec3 p,st;varying float tint;
      void main(){
        vec2 q=st.xy+st.z;
        float n=texture2D(rock,q*.38+vec2(-.017,.006)*now).r;
        float s=texture2D(rock,q*.62+vec2(-.021,.028)*now+n*.17).r;
        float fade=1.-smoothstep(.06,.5,length(st.xy-.5));
        gl_FragColor=vec4(aerial(vec3(.77,1.03,1.07),p,.0),tint*fade*smoothstep(.14,.72,.51*n+.49*s));
      }`}));
  haze.frustumCulled=false;scene.add(haze);
  const veil=new T.PlaneGeometry(1,1,115,18), pos=veil.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=veil.attributes.uv.getX(i),r=veil.attributes.uv.getY(i);
    const a=u*TAU;
    const dist=117+r*278+16*sin(7*a)+11*cos(19*a);
    pos.setXYZ(i,dist*sin(a),.85+12*r+1.2*sin(a*13)+.7*sin(31*a),-dist*cos(a));
  }
  const mist=new T.Mesh(veil,new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 p; varying float d;
    void main(){p=position;d=uv.y;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:vapor+`varying vec3 p;varying float d;
    void main(){
      vec2 st=p.xz*.007+now*.002;
      float curl=texture2D(rock,st).r;
      float f=texture2D(rock,st*1.71+curl*.21).r;
      float opacity=smoothstep(.08,.52,d+.21*(f-.5))*(1.-smoothstep(.8,1.,d));
      float sight=abs(normalize(p-cameraPosition).y);
      opacity*=smoothstep(0.,.19,sight)*smoothstep(13.,90.,length(p-cameraPosition));
      vec3 c=aerial(vec3(.075,.265,.281),p,.41);
      gl_FragColor=vec4(c+vec3(.19,.16,.12)*f*(1.-eclipse),opacity*(.24+.58*curl));
    }`}));
  mist.forceSinglePass=true;scene.add(mist);
  const damage=erodible(scene,api,uniforms,g,sprig,sheet,spray,regions,sections);
  return {faults:damage.faults,shear:damage.shear,trace:damage.trace,strike:damage.strike,reset:damage.reset,rewind:damage.rewind,
    get status(){return damage.status},
    update(t,trial=0){uniforms.now.value=t;uniforms.duel.value=trial;damage.update(t)}
  };
}
