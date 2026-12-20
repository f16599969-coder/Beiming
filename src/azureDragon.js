import * as T from 'three'
import {shape,batch,sequence,makeRupture} from './immortalArts'
import {seal} from './bladeArts'

const V=(x,y,z)=>new T.Vector3(x,y,z),{sin,cos,min,max,pow,PI}=Math,TAU=2*PI

// Form three converging arcs around the actual direction of the cast.
// The outer dragons fly in from opposing gates, not copies on the same axis.
const path=`
vec3 traceDragon(float s){
  float t=sat(s),d=fx.y,sz=fx.z;
  float direction=fx.w;
  float beyond=max(0.,s-1.)*(41.+.4*d);
  vec3 target=vec3(0.);
  if(abs(direction)>.5){
    float air=smoothstep(6.,21.,instanceMatrix[3].y);
    float blue=step(.0,direction);
    float a=TAU*t+direction*.19;
    float span=1.-smoothstep(.57,1.,t);
    float reach=(9.5+4.1*sin(3.92*t+.48)+.93*sin(8.*t)-.6*direction);
    reach-=blue*(3.19*smoothstep(.18,.5,t));
    float r=reach*sz*span;
    float h=3.34+3.12*cos(a)+.56*sin(2.*a)-air*(5.08+2.41*direction);
    h+=blue*(1.-air)*.153;
    float y=h*sz*span;
    float z=(.42+.51*t)*d+sz*(3.11+3.27*sin(t*3.14159));
    z-=blue*4.13*sz*smoothstep(.09,.38,t);
    z=mix(z,d,smoothstep(.69,1.,t));
    target=vec3(direction*r,y,-z-beyond);
  }else{
    float a=.07+5.97*t+.13*sin(4.7*t);
    float r=sz*(1.-smoothstep(.67,1.,t))*(.57+.43*smoothstep(.0,.58,t));
    float z=(.21+.59*t+.063*sin(6.28*t))*d;
    z=mix(z,d,smoothstep(.68,1.,t));
    z+=5.12*sz*sin(3.14159*t);
    target=vec3(sin(a)*10.8*r,(2.31-3.26*cos(a)+.64*sin(a*2.))*r,-z-beyond);
  }
  return target;
}
void coords(float s,out vec3 c,out mat3 basis){
  c=traceDragon(s);
  vec3 f=normalize(traceDragon(s+.009)-traceDragon(s-.009)+vec3(0.,0.,-.0001));
  float a=.07+5.97*s+.13*sin(4.7*s);
  vec3 n=vec3(sin(a),-cos(a),0.);
  n=mix(n,vec3(-.7,1.,0.),smoothstep(.67,1.,s));
  if(abs(fx.w)>.5)n=vec3(.64*fx.w*sin(a*1.44),1.,.38*cos(a)+.51);
  vec3 side=normalize(cross(f,n)+vec3(.00001));
  basis=mat3(side,cross(side,f),-f);
}
float thickness(float u){
  return (1.05+.18*sin(4.8*u))*(1.-.92*smoothstep(.31,1.,u));
}
`
function wyrm(root,u,lite,wing=false){
  const s=shape(),rng=sequence(47415)
  const dark=1,jade=2,ivory=3,brass=4,amber=5,eye=6,coal=7,mane=8,water=9,fire=10
  // The same local frame supports the antler branches, jaw, teeth and claws.
  function orb(c,r,m,tilt=0,t=0){
    const n=wing?(lite?4:6):lite?5:8
    s.grid(n,n*2,(a,b)=>{
      const x=sin(a*PI)*cos(b*TAU),y=cos(a*PI),z=sin(a*PI)*sin(b*TAU)
      const p=[x*r[0]+c[0],c[1]+y*r[1]*cos(tilt)+z*r[2]*sin(tilt),c[2]+z*r[2]*cos(tilt)-y*r[1]*sin(tilt)]
      return [p,[t,m,.6+.29*y-.19*z+.09*x,0]]
    })
  }
  function sweep(points,r,m,t=0,wave=0){
    const curve=new T.CatmullRomCurve3(points.map(v=>V(...v)))
    const n=points.length*(wing?1:2),sides=wing?(lite?3:4):lite?4:5
    const fr=curve.computeFrenetFrames(n,false)
    s.grid(n,sides,(a,b,i)=>{
      const p=curve.getPoint(a),dir=fr.normals[i].clone().multiplyScalar(cos(TAU*b)).addScaledVector(fr.binormals[i],sin(TAU*b))
      p.addScaledVector(dir,r*pow(1-a,wave?.62:.81))
      return [p.toArray(),[t,m,.45+.32*dir.y-.19*dir.z+.25*a,wave*a*a]]
    })
  }
  // Head and lip bands. Nose points down the negative z axis.
  orb([0,.09,-.62],[1.42,1.12,1.84],jade)
  orb([0,.23,-1],[1.29,.99,1.56],dark)
  orb([0,-.51,-2.13],[.84,.19,1.38],coal)
  orb([0,-.56,-3.11],[.255,.243,.255],eye)
  orb([0,-.88,-2.02],[.72,.23,1.44],ivory,.19)
  orb([0,-.27,-2.21],[.94,.19,1.51],brass)
  orb([0,.023,-2.17],[.9,.46,1.48],jade)
  orb([0,.13,-3.26],[.85,.48,.56],dark)
  sweep([[0,-.99,-2.97],[0,-1.61,-2.49],[0,-1.84,-1.5],[0,-2.31,-.63]],.32,mane,0,.12)
  for(const k of [-1,1]){
    const line=(pts,r,m,t=0,wave=0)=>sweep(pts.map(([x,y,z])=>[x*k,y,z]),r,m,t,wave)
    orb([.47*k,.38,-3.58],[.22,.16,.25],coal)
    orb([1.08*k,.25,-1.59],[.39,.31,.59],brass)
    orb([1.19*k,.24,-1.65],[.36,.275,.49],eye)
    orb([1.44*k,.24,-1.87],[.063,.19,.074],coal)
    orb([1.24*k,.27,-1.99],[.105,.105,.105],fire)
    line([[.54,.29,-2.21],[1.14,.69,-1.68],[1.75,.93,-1.02],[2.25,1.42,-.14]],.35,brass)
    line([[.88,.35,-2.15],[1.31,.59,-1.52],[1.95,.68,-.26],[2.4,.97,.1]],.17,amber)
    line([[.77,.58,-1.49],[.9,1.51,-.54],[1.32,2.28,.17],[1.37,2.42,1.44],[1.89,4.,2.55]],.36,brass)
    line([[1.2,2.03,-.13],[1.79,2.2,-.2],[2.52,3.46,.56]],.26,amber)
    line([[1.3,2.35,.76],[1.12,2.83,.89],[1.12,3.89,1.43]],.167,amber)
    line([[1.01,.21,-.71],[1.95,.3,.1],[2.48,1.18,.76]],.44,jade)
    line([[.62,-.32,-3.13],[.68,-.73,-3.06],[.66,-1,-2.93]],.155,ivory)
    for(let i=0;i<4;i++)line([[.73,-.32,-2.7+i*.32],[.72,-.57,-2.67+i*.32]],.083,ivory)
    // Heavy brows, swept cheek lines, and wind-blown beard.
    line([[.29,.66,-2.35],[.75,.87,-1.86],[1.49,1.08,-1.45],[1.98,1.55,-.81]],.127,water)
    line([[.63,.1,-2.76],[.92,.12,-2.31],[1.39,-.011,-1.88],[1.69,.12,-1.54]],.11,brass)
    for(let i=0;i<(wing?2:6);i++){
      line([[.36,-.87,-2.88],[.56+i*.14,-1.49,-2.27],[.39+.31*i,-1.76,-1.24],[.5+i*.33,-1.86-.16*i,.46+i*.47]],.145,i%2?brass:mane,0,.45)
    }
    // Two flexible streams on each cheek catch specular glints in the curl.
    for(let i=0;i<2;i++)line([[.68,.02,-3.24],[1.37,-.12,-3.41],[2.36,-.08,-2.69],[3.25,-.61-i*.49,-.47],[3.92,-.42-i*.83,1.55],[3.84,.33-i*1.26,3.36],[4.38,1.07-i*1.86,4.21]],.091-i*.042,i?water:amber,0,.42)
    const locks=wing?(lite?6:10):lite?9:16
    for(let i=0;i<locks;i++){
      const a=i/locks*2.24-.75,x=cos(a),y=sin(a),w=1.76+rng()*.76
      line([[1.14*x,y,-.64],[1.59*x,1.42*y,-.26],[w*x,w*y,1.12],[(w-.36)*x,(w-.36)*y,2.42],[(w+.32)*x,(w+.42)*y,2.86+2.1*rng()]],.22+rng()*.23,[mane,jade,brass,mane,water,dark][i%6],0,.43)
      if(!lite&&!wing)line([[1.34*x,y*1.34,-.92],[1.92*x,1.87*y,-.16],[w*x*1.14,w*y*1.16,1.07],[(w-.14)*x,(w-.14)*y,2.75],[(w+.98)*x,(w+.82)*y,4.14+rng()*1.58]],.102,i%2?amber:water,0,.67)
    }
    if(!wing||!lite)for(const t of [.14,.52]){
      line([[.56,.1,0],[1.59,-.22,.36],[2.49,-.71,.83],[2.75,-1.05,-.18],[3.4,-1.54,-.49]],.52,jade,t)
      line([[2.24,-.52,.65],[2.79,-.54,1.32],[3.55,-.36,1.56]],.19,brass,t)
      for(let i=-1;i<=1;i++)line([[3.21,-1.44,-.4],[3.63+i*.31,-1.54,-.68],[3.64+i*.46,-1.98,-.79]],.163,amber,t)
    }
  }
  // Repeated surface panels share the space between the jaws and tail.
  s.grid(wing?(lite?47:66):(lite?64:98),wing?(lite?7:10):lite?11:17,(a,b)=>[[sin(b*TAU),cos(b*TAU),b],[a,0,0,0]])
  const ridges=wing?(lite?19:29):lite?34:58
  for(let i=0;i<ridges;i++){
    const t=(i+.5)/ridges,h=1-t
    sweep([[0,.76,0],[0,1.23+.13*cos(i),.28],[0,1.62+.25*cos(i),.76],[0,1.65+.46*h,1.28]],.223,i%3?brass:amber,t,.12)
  }
  for(let i=0;i<11;i++){
    const a=i*2.39996
    sweep([[0,0,0],[sin(a)*2,cos(a)*2,4],[sin(a)*5,cos(a)*5,8],[sin(a)*4,cos(a)*4,15],[sin(a)*7,cos(a)*7,21]],1.3,i%2?water:amber,.946,.83)
  }
  return batch(root,wing?'苍龙 · 双翼':'苍龙 · 逆鳞',s.geo(),u,6,path+`
    varying float sunSide;varying vec3 coord,local;
    void main(){
      float h=info.x,a=fx.x/1.3-mix(.826,.63,abs(fx.w))*h;
      a=clamp(a,-.024,1.047);
      mat3 basis;vec3 c;coords(a,c,basis);
      float size=fx.z*mix(.81,1.,smoothstep(.0,.19,a))*smoothstep(-.024,.064,a)*(1.-smoothstep(.96,1.047,a))*thickness(h);
      vec3 p=position.xyz;
      p.y+=info.w*sin(fx.x*11.+p.z*1.7+p.x*.7);
      if(info.y<.5)p.z=0.;
      // Gaze back along the coil before aiming the snout down the dive.
      if(h<.0001&&info.y>.5){
        float swing=mix(.86,.63*fx.w,abs(fx.w))*smoothstep(.12,.49,a)*(1.-smoothstep(.52,.79,a));
        p.xz=mat2(cos(swing),-sin(swing),sin(swing),cos(swing))*p.xz;
      }
      vec3 d=normalize(mat3(instanceMatrix)*(basis*vec3(position.xy,.0))+.00001);
      sunSide=dot(d,normalize(vec3(-.37,.77,-.46)))*.5+.5;
      coord=wp(c+basis*p*size);local=p;place(coord,vec4(h,position.z,info.y,info.z));
    }`,`
    varying float sunSide;varying vec3 coord,local;
    void main(){
      float m=v.z;
      vec3 jade=vec3(.004,.174,.166),gold=vec3(.816,.34,.038);
      vec3 normal=normalize(cross(dFdx(coord),dFdy(coord))+vec3(.000000001));
      vec3 eye=normalize(cameraPosition-coord);
      vec3 sun=normalize(vec3(-.49,.62,-.56));

      float light=sat(.47+.64*dot(normal,sun));
      float spec=pow(max(0.,dot(normal,normalize(eye+sun))),17.);
      float rim=pow(1.-sat(dot(eye,normal)),2.33);
      float l=.33+.56*sunSide;
      vec2 st=local.xy*vec2(.39,.28)+local.z*vec2(.081,.16);
      vec4 grain=texture2D(ink,st);
      float relief=.72+.44*grain.r+.13*grain.b;
      vec3 c;
      if(m<.5){
        float angle=v.y*TAU;
        vec2 uv=vec2(v.x*65.,v.y*18.);
        vec2 f=fract(uv)-.5;f.x=fract(uv.x+.5*mod(floor(uv.y),2.))-.5;
        float scallop=abs(f.x+.28-1.97*f.y*f.y);
        float outline=glow(scallop,14.)*(1.-smoothstep(.4,.5,abs(f.y)));
        float shimmer=glow(fract(v.x*3.-state.x*3.)-.5,9.);
        c=mix(vec3(.001,.024,.052),jade,.5+.41*sin(angle*3.)+.23*shimmer);
        c*=.71+.71*sat(f.x+.5);
        c+=outline*mix(vec3(.11,.68,.51),gold,sat(.4+.5*cos(angle*4.)))*(.62+.63*shimmer);
        float belly=1.-smoothstep(-.78,-.61,cos(angle));
        c=mix(c,vec3(.49,.346,.171)*(.37+.68*smoothstep(.0,.33,fract(v.x*59.))),belly);
        c+=gold*(glow(cos(angle)+.68,36.)+.45*glow(cos(angle)-.43,29.));
        c+=vec3(.024,.56,.47)*glow(cos(angle)-.49,21.);
        float bevel=glow(f.x+.19-1.97*f.y*f.y,11.);
        c*=l*(.72+.32*light);
        c+=vec3(.08,.55,.41)*bevel*(.17+.9*shimmer)+vec3(.46,.89,.7)*spec*outline;
        c*=.68+.37*smoothstep(.79,.99,cos(angle*3.))+.31*outline;
      }else{
        c=m<1.5?vec3(.003,.044,.067):m<2.5?jade:m<3.5?vec3(.982,.806,.453):m<4.5?gold:
          m<5.5?vec3(1.64,.71,.14):m<6.5?vec3(4.,1.86,.113):m<7.5?vec3(.013,.004,.004):
          m<8.5?vec3(.006,.259,.223):m<9.5?vec3(.051,.723,.58):vec3(4.);
        c*=(.19+1.19*v.w*v.w)*(.35+.69*light);
        c+=vec3(.93,.51,.17)*spec*.41;
        if(m>5.5&&m<6.5)c+=vec3(2.66,.91,.061);
        if(m>7.5){
          float stripe=.5+.5*cos((length(local.xy)+local.z*.13+.21*grain.b)*82.);
          c*=.56+.43*stripe;
          c+=vec3(.081,.41,.384)*glow(fract(.37*local.z+state.x*1.73)-.5,18.);
        }
      }
      c*=relief;
      c+=mix(vec3(.048,.71,.62),vec3(1.42,.72,.11),sat(c.r*1.9))*rim*(.61+.35*grain.r);
      float rimLight=glow(fract(v.x*1.6-1.21*state.x)-.5,17.);
      c+=rimLight*rim*vec3(.24,1.38,1.16);
      if(state.w<-.5){
        c=mix(c,vec3(1.52*c.g+.49*c.r,.69*c.g+.39*c.r,.38*c.b+.16*c.r),.89);
      }else if(state.w>.5)c=mix(c,vec3(.39*c.g+.63*c.r,.67*c.g,1.43*c.b+.29*c.g),.87);
      float z=1./gl_FragCoord.w;
      if(z<1.33||length(coord-cameraPosition)<1.9)discard;
      paint(c,.996,vec3(.002,.007,.012),smoothstep(1.45,3.44,z));
    }`,true)
}

// Thrown scales and a braided plume swim behind the spine. Their helical
// oscillation derives from travelled distance, independently of frame rate.
function silk(root,u,lite){
  const s=shape(),rng=sequence(32891)
  const strips=lite?7:13
  for(let i=0;i<strips;i++){
    const k=[i*TAU/strips,rng(),rng(),rng()]
    s.grid(lite?47:83,2,(x,y)=>[[x,y*2-1,0],k])
  }
  for(let i=0;i<(lite?98:262);i++){
    const k=[rng()*TAU,rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,1],k])
  }
  for(let i=2;i<=4;i++)s.grid(i===2?1:94,1,(x,y)=>[[2*x-1,y*2-1,i],[0,0,0,0]])
  return batch(root,'苍龙 · 飞鳞',s.geo(),{...u,rune:{value:seal(lite)}},7,path+`
    void main(){
      float a=fx.x/1.3,x=position.x,y=position.y,j=position.z;
      vec3 p;
      float life;
      if(j<1.5){
        float h=j<.5?x:info.w;
        float lag=mix(1.17,.85,abs(fx.w))*h+(j<.5?.0:.08*info.z);
        float t=a-lag;
        float theta=info.x+(.9+info.y)*h*6.1-4.2*a+.41*sin(h*16.-a*7.+info.x);
        float d=(.91+info.w*.56+info.z*.42+.8*h)*(1.-.61*h*h);
        float r=d*fx.z;
        mat3 basis;vec3 c;coords(t,c,basis);
        if(j<.5){
          float w=.055+.23*info.y*info.y;
          theta+=y*w;
          p=wp(c+basis*vec3(r*sin(theta),r*cos(theta),.0));
        }else{
          float k=1.+h*2.1*info.w;
          p=wp(c+basis*vec3(r*k*sin(theta),r*k*cos(theta),(.5-x)*(1.2+info.z*.87)));
          p+=face(vec2(y,-.63*y))*(.022+.057*info.z);
        }
        life=smoothstep(-.05,.04,t)*(1.-smoothstep(.93,1.015,t))*(1.-smoothstep(.43,1.,h));
      }else{
        float r=.3+fx.z*3.46*(1.-pow(1.-sat(a*3.8),3.));
        life=smoothstep(.0,.13,a)*(1.-smoothstep(.24,.59,a));
        if(j<2.5)p=vec3(x*r,y*r,-.19*fx.y-1.);
        else{
          float theta=x*3.14159+a*(j<3.5?2.1:-2.6);
          float d=r*(.76+.087*(j-3.)+.026*y+.061*cos(theta*6.+a*7.));
          p=vec3(d*cos(theta),d*sin(theta),-.19*fx.y-1.-.39*sin(theta*4.));
        }
        if(abs(fx.w)>.5)p+=traceDragon(.0)-vec3(.0,.0,-.19*fx.y-1.);
        p=wp(p);
      }
      place(p,vec4(x,y,j,life));
    }`,`
    uniform sampler2D rune;
    void main(){
      vec3 jade=vec3(.033,1.46,1.18),gold=vec3(2.43,.89,.147),tint=vec3(.006,.068,.082);
      if(state.w<-.5)jade=vec3(2.51,.49,.053);
      if(state.w>.5)jade=vec3(.24,.62,2.14);
      float x=v.x,y=v.y,j=v.z,fade=v.w;
      if(j<.5){
        float line=glow(y+.26*sin(25.*x-18.*state.x),6.);
        float n=texture2D(ink,vec2(x*2.4-state.x*.62,y*.32)).r;
        float smoke=(1.-sq(y))*(.14+.56*n);
        vec3 color=mix(jade,gold,smoothstep(.72,.94,n));
        paint(tint,.43*smoke+.13*line,color*(.38*smoke+.61*n*line),fade);
      }else if(j<1.5){
        paint(tint,.49,gold*(1.-sq(y)),fade*(1.-x*.85));
      }else if(j<2.5){
        float angle=state.x*2.1;
        vec4 g=texture2D(rune,(mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v.xy)*.5+.5);
        float r=length(v.xy),m=smoothstep(.09,.51,g.a);
        float k=glow(r-.78,11.);
        paint(tint,.51*m+.32*k,jade*m*.57+gold*k*.24,fade*smoothstep(.37,.78,r)*(1.-smoothstep(.88,.99,r)));
      }else{
        paint(tint,.34,(j>3.5?gold:jade)*glow(y,4.)*.7,fade);
      }
    }`)
}

// A red wheel at foot level marks the true 10 m danger area. The second
// ring collapses into its centre exactly when the opposing hit resolves.
function crimson(root,u,lite){
  const s=shape()
  s.grid(1,1,(x,y)=>[[x*2-1,y*2-1,0],[0,0,0,0]])
  for(let j=1;j<=4;j++)s.grid(lite?72:129,1,(x,y)=>[[x*TAU,y*2-1,j],[0,0,0,0]])
  for(let k=0;k<8;k++){
    const a=[k*TAU/8,0,0,0]
    s.grid(1,1,(x,y)=>[[x,y*2-1,5],a])
    s.grid(4,2,(x,y)=>[[x,y*2-1,6],a])
    s.grid(7,1,(x,y)=>[[x,y*2-1,7],a])
    s.grid(12,1,(x,y)=>[[x,y*2-1,8],a])
  }
  return batch(root,'魔刃 · 赤锁天狱',s.geo(),{...u,rune:{value:seal(lite)}},9,`
    void main(){
      float x=position.x,y=position.y,j=position.z;
      float t=fx.x,a=t/1.65;
      float f=smoothstep(.0,.18,a)*(1.-smoothstep(1.,1.16,a));
      vec3 p;
      if(j<.5){
        p=vec3(x*10.,-1.03,y*10.);
      }else if(j<4.5){
        float radius=j<1.5?10.:j<2.5?9.58:j<3.5?9.92:10.*(1.-sat(a));
        float h=j<2.5?-1.:j<3.5?1.-.76*cos(x*3.+t*2.):-.89;
        radius+=y*(j<3.5?.124:.222);
        p=vec3(radius*cos(x),h,radius*sin(x));
      }else{
        float phi=info.x;
        vec3 radial=vec3(cos(phi),0.,sin(phi)),side=vec3(-sin(phi),0.,cos(phi));
        float drop=pow(sat((t-1.176)/.474),2.81);
        if(j<5.5){
          p=radial*(6.91+1.81*x)+side*y*x*.67;
          p.y=-1.02;
        }else if(j<7.5){
          float h=(1.-drop)*(7.54+1.56*cos(info.x*3.+t*1.41))+x*6.8;
          float r=1.4+8.2*(1.-drop)+1.56*x;
          float w=j<6.5?.54*min(1.,x*4.)*(1.-.24*x):1.26;
          p=radial*r+side*y*w;
          if(j>6.5){h+=(1.+12.*drop)*x;p+=radial*.19;}
          p.y=h-.93;
          f*=smoothstep(.07,.49,a);
        }else{
          phi+=t*.86+2.4*x;
          float r=10.1+.5*sin(16.*x+phi*3.);
          float h=-1.+x*14.;
          p=vec3(r*cos(phi),h+.092*y,r*sin(phi));
          f*=smoothstep(.12,.8,a);
        }
      }
        if(fx.y>.5){
          // The archon commits to a different radius in its second phase.
          // Let the blades land at the edge, leaving the escape lane readable.
          p.xz*=fx.y*.1;
          if(j>5.5&&j<7.5){
            float fall=pow(sat((t-1.176)/.474),2.81);
            p.xz+=normalize(p.xz)*fall*fx.y*.69;
          }
          f*=j<.5?.34:j<4.5?.61:j<6.5?.94:j<7.5?.37:.48;
        }
      place(wp(p),vec4(x,y,j,f));
    }`,`
    uniform sampler2D rune;
    void main(){
      float j=v.z,t=state.x;
      float pulse=.51+.49*sin(12.*t+5.*t*t);
      vec3 tint=vec3(.09,.003,.013),red=vec3(1.91,.025,.017),orange=vec3(2.24,.451,.061);
        if(state.y>.5){
          tint=vec3(.031,.011,.036);
          red=vec3(1.58,.216,.037);
          orange=vec3(2.34,1.02,.215);
        }
      if(j<.5){
        float r=length(v.xy);
        float angle=t*.47;
        vec2 uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v.xy*.5+.5;
        float mark=texture2D(rune,uv).a;
        float d=glow(r-.96,8.)+glow(r-.07,12.);
        paint(tint,.11+.39*mark+.27*d,red*(.09+mark*.38+.24*d),v.w*(.52+.39*pulse)*(1.-smoothstep(.97,1.,r)));
      }else if(j<4.5){
        float k=glow(v.y,2.);
        paint(tint,.27+.6*k,mix(red,orange,pulse*.54)*k,v.w);
      }else if(j<5.5){
        paint(tint,.81,red,v.w*(.42+.57*pulse));
      }else if(j<6.5){
        float k=abs(v.y);
        float glyph=glow(fract(v.x*11.)-.48,7.)*glow(v.y,4.);
        paint(tint,.91,.17*red+orange*glow(k-.87,8.)+.65*red*glow(k,13.)+vec3(1.44,.81,.35)*glyph,v.w);
      }else if(j<7.5){
        float n=texture2D(ink,vec2(v.x*2.+t*3.,v.y*.33)).r;
        paint(tint,.23,red*n*.54,v.w*(1.-sq(v.y))*(1.-v.x));
      }else{
        paint(tint,.35,red*glow(v.y,3.),v.w*.97*(1.-v.x));
      }
    }`)
}

export function dragonArts(root,u,lite){
  const model=wyrm(root,u,lite),wings=wyrm(root,u,lite,true),wake=silk(root,u,lite),ward=crimson(root,u,lite),impact=makeRupture(root,u,lite)
  const splash=plume(root,u,lite),shards=stoneShower(root,u,lite),breakers=tidalFront(root,u,lite)
  const all=[model,wings,wake,ward,impact,splash,shards,breakers]
  function prepare(){
    // Limit only secondary filaments and distant volleys; nearby casts
    // continue to show their own travelling spine and exact landing site.
    wings.clear(lite?7:11)
    wake.clear(lite?6:10)
    impact.clear(lite?6:11)
    breakers.clear(lite?4:8)
    shards.clear(lite?3:5)
  }
  function render(e,t){
    const d=e.length
    const s=min(6.25,.52+.0263*min(d,32)+.0174*min(d,148)+.007*max(d-148,0))
    if(e.move===7){
      if(t<2.45){
        const main=e.show?model:wings
        main.put(e.a,e.axis,1,t,d,s,0)
        wake.put(e.a,e.axis,1,t,d,s,0)
        if(e.show&&t<2.16){
          for(const sign of [-1,1]){
            const delay=sign>0?.0:.076
            const age=max(0,t-delay)*1.3/(1.3-delay)
            if(age<=0)continue
            const size=(sign>0?.832:.816)*s
            wings.put(e.a,e.axis,1,age,d,size,sign)
            wake.put(e.a,e.axis,1,age,d,size,sign)
          }
        }
      }
      if(t>=1.3){
        const a=t-1.3
        if(a<1.1){
          if(e.show)splash.put(e.b,e.flat,1.41,a,0,e.seed,0)
          impact.put(e.b,e.flat,24,a/1.12,0,e.seed,e.show?.93:.46)
        }
        breakers.put(e.b,e.flat,1,a,e.seed,0,e.show?1:.69)
        shards.put(e.b,e.flat,1,a,e.seed,e.b.y>164?1:0,e.show?1:.73)
      }
    }else{
        const r=e.archonRadius||0
        if(t<1.92)ward.put(e.b,e.flat,1,t,r,0,0)
        if(t>=1.65)impact.put(e.b,e.flat,r||10,(t-1.65)/.83,r?1:3,0,r?.58:1)
    }
  }
  return {all,render,impact,prepare}
}
// The snout breaks into a crown of liquid jade. Gravity curls the tips
// back against the first ring and a luminous inner shell briefly expands.
function plume(root,u,lite){
  const s=shape(),rng=sequence(17563)
  const n=lite?21:47
  for(let i=0;i<n;i++){
    const k=[i*TAU/n,rng(),rng(),rng()]
    s.grid(lite?11:18,2,(x,y)=>[[x,y*2-1,0],k])
  }
  s.grid(lite?37:73,8,(x,y)=>[[x*TAU,y,1],[0,0,0,0]])
  for(let i=0;i<(lite?34:79);i++){
    const k=[rng()*TAU,rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,2],k])
  }
  return batch(root,'苍龙 · 潮眼',s.geo(),u,8,`
    void main(){
      float x=position.x,y=position.y,j=position.z,t=fx.x;
      vec3 p;
      float fade=1.-smoothstep(.34,1.11,t);
      float phase=info.x;
      if(j<.5){
        float age=max(.0,t-info.w*.101-(1.-x)*(.31+.08*info.w));
        float energy=1.-exp(-age*5.74);
        float r=energy*(6.3+10.4*info.w);
        float phi=phase+.76*energy+y*(.049+.147*info.y)*(1.-.76*x);
        float h=energy*(5.2+9.6*info.z)-18.2*age*age;
        r+=.38*sin(29.*x+8.*t+phase);
        p=wp(vec3(cos(phi)*r,h*.93,sin(phi)*r));
        fade*=smoothstep(.0,.08,age)*(1.-smoothstep(.5,.91,age));
      }else if(j<1.5){
        float r=9.8*(1.-exp(-t*6.77));
        float h=1.6*y-.31;
        p=wp(vec3(cos(x)*cos(h),sin(h)*.83,sin(x)*cos(h))*r);
        fade=1.-smoothstep(.036,.61,t);
      }else{
        float phi=phase+.87*t;
        float age=max(0.,t-.18*info.z-.037*x);
        float r=(3.2+19.*info.y)*(1.-exp(-age*3.81));
        float h=age*(5.1+26.*info.w)-21.4*age*age;
        p=wp(vec3(cos(phi)*r,h,sin(phi)*r));
        p+=face(vec2(y,.76*y))*(.031+.117*info.z);
      }
      place(p,vec4(x,y,j,fade));
    }`,`
    void main(){
      float x=v.x,y=v.y,j=v.z,t=state.x;
      vec3 blue=vec3(.018,.817,.934),jade=vec3(.041,1.45,1.18),gold=vec3(2.48,1.18,.15);
      vec3 dark=vec3(.001,.021,.051);
      float fade=v.w*smoothstep(1.98,7.1,1./gl_FragCoord.w);
      if(j<.5){
        vec4 n=texture2D(ink,vec2(x*1.63-t*1.81,y*.42+state.z));
        float z=y+.39*(n.r-.48);
        float line=glow(z-.13,4.48)+.66*glow(z+.49,9.);
        float froth=(.25+.84*n.r)*glow(z,1.93);
        float edge=glow(x-.91,19.)*(.24+n.b);
        vec3 c=mix(blue,jade,n.r)*(.77*froth+.63*line)+gold*.91*edge;
        paint(dark,.72+.19*froth,c,fade*(1.-sq(y)));
      }else if(j<1.5){
        vec4 n=texture2D(ink,vec2(x*.318,y*.48-t*.91));
        float arc=glow(y-.94+n.g*.277,14.);
        float thread=glow(fract(2.61*y-.92*n.r)-.5,11.);
        float opacity=.52+.41*arc;
        paint(dark,opacity,jade*arc+.76*blue*thread+.13*gold,fade*(1.-smoothstep(.56,.997,y)));
      }else paint(dark,.46,gold*(1.-sq(y)),fade*(1.-x*.76));
    }`)
}

// Fractured jade prisms fly along short ballistic paths. The fragments are
// thick near the core, then taper into glints instead of leaving solid walls.
function stoneShower(root,u,lite){
  const s=shape(),rng=sequence(6272)
  for(let i=0,n=lite?108:241;i<n;i++){
    const tag=[i*TAU/n,rng(),rng(),rng()]
    const w=.31+rng()*.51,d=.29+.42*rng(),h=.67+rng()*.84
    const a=[0,h,0],b=[-w,-h*.26,d],c=[w*.62,-h*.67,d*.46],g=[0,-h*.35,-d]
    // Four faces, independently spun by the shader.
    s.quad(a,b,c,a,tag);s.quad(a,g,b,a,tag)
    s.quad(a,c,g,a,tag);s.quad(b,g,c,b,tag)
  }
  return batch(root,'苍龙 · 裂石飞砂',s.geo(),u,8,`
    varying vec3 delta;
    void main(){
      float t=max(.0,fx.x-.039-.21*info.w);
      float a=info.x+fx.y+.21*sin(info.y*33.);
      float size=.21+1.35*pow(info.z,3.);
      float attack=1.-exp(-t*4.77);
      float r=(1.86+41.2*info.y)*attack;
      float h=(8.6+37.4*info.w)*t-29.5*t*t;
      vec3 center=vec3(cos(a)*r,h,sin(a)*r);
      float spin=info.x*7.+t*(5.1+14.5*info.z);
      float tilt=info.y*11.+t*7.3;
      vec3 p=position;
      p.yz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.yz;
      p.xz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*p.xz;
      float fade=smoothstep(.0,.091,t)*(1.-smoothstep(.54,1.16,t));
      vec3 q=p*size*fade;
      delta=mat3(instanceMatrix)*q;
      place(wp(center+q),vec4(position.y,fade,info.z,info.w));
    }`,`
    varying vec3 delta;
    void main(){
      vec3 n=normalize(cross(dFdx(delta),dFdy(delta))+vec3(.000000001));
      float shade=dot(n,normalize(vec3(-.5,.61,-.7)))*.49+.5;
      float glint=glow(v.x-.38+.26*sin(v.w*27.),12.);
      vec3 stone=mix(vec3(.002,.016,.026),vec3(.16,.219,.201),shade);
      vec3 hot=state.z>.5?vec3(.12,.77,1.69):vec3(2.35,.96,.267);
      float age=state.x;
      vec3 light=mix(vec3(.031,.93,.86),hot,smoothstep(.52,.84,v.w))*(glint+.33*shade);
      float fade=v.y*state.w*smoothstep(2.3,6.,1./gl_FragCoord.w);
      paint(stone,.95,light*(.66-.59*smoothstep(.13,1.23,age)),fade);
    }`)
}

// A twelve-spoked crest races across the ground and breaks at forty-eight
// metres. A second higher arc keeps the radius legible from a level camera.
function tidalFront(root,u,lite){
  const s=shape(),rng=sequence(6724)
  for(let i=0;i<4;i++)s.grid(lite?106:188,i?1:4,(x,y)=>[[x*TAU,y,i],[0,0,0,0]])
  for(let i=0,n=lite?22:45;i<n;i++){
    const k=[i*TAU/n,rng(),rng(),rng()]
    s.grid(lite?9:15,2,(x,y)=>[[x,y,4],k])
  }
  for(let i=0,n=lite?53:131;i<n;i++){
    const k=[i*TAU/n,rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y,5],k])
  }
  return batch(root,'苍龙 · 八荒叠浪',s.geo(),u,8,`
    void main(){
      float a=position.x,y=position.y,j=position.z;
      float t=fx.x,rot=fx.y;
      float u=sat(t/.48);
      float edge=48.*(1.-pow(1.-u,2.36));
      float fade=smoothstep(.0,.071,t)*(1.-smoothstep(.42,1.34,t));
      float k=sin(12.*a+t*6.1);
      float r=edge,h=.16;
      vec3 p;
      if(j<.5){
        r-=y*(4.3+2.1*k)*u;
        h+=sin(y*3.14)*(1.9+sin(31.*a)*.59)*u;
        h+=.21*k;
      }else if(j<3.5){
        float lag=j-1.;
        r*=1.-.083*lag;
        r+=(y-.5)*(.72+.21*k)*u;
        h+=.48+lag*(.62+.73*cos(a*3.+3.*t));
        h+=sin(a*13.+t*5.)*.52;
      }else if(j<4.5){
        float x=a;
        a=info.x+.074*cos(x*8.+t*6.)*x+.45*t;
        float w=x*(.081+.041*info.z);
        a+=(y-.5)*w;
        r=edge*(.87-.41*x-.13*info.w);
        h+=u*(1.41+(5.+12.3*info.z)*sin(3.14*x));
        h-=pow(max(t-.34,0.),2.)*15.;
        fade*=sin(x*3.14);
      }else{
        float age=max(0.,t-info.y*.27);
        r=(16.+30.*info.z)*(1.-exp(-age*5.5));
        h+=age*(4.71+24.*info.w)-18.*age*age;
        r-=a*(1.11+info.w);
        a=info.x+.31*t;
        h+=(y-.5)*(.081+.28*info.y);
        fade*=smoothstep(.0,.118,age);
      }
      p=wp(vec3(r*cos(a+rot),h,r*sin(a+rot)));
      place(p,vec4(position.xy,j,fade));
    }`,`
    void main(){
      float x=v.x,y=v.y,j=v.z,t=state.x;
      float fade=v.w*state.w*smoothstep(3.7,11.,1./gl_FragCoord.w);
      vec3 dark=vec3(.002,.028,.049),foam=vec3(.073,1.42,1.24),amber=vec3(2.44,1.16,.38);
      if(j<.5){
        vec4 n=texture2D(ink,vec2(x*1.59,y*.38-t*.87));
        float rim=glow(y-.083+(n.r-.49)*.21,11.);
        float fleck=glow(y-n.g,9.)*smoothstep(.38,.77,n.b);
        paint(dark,.62,(rim*foam+.83*amber*fleck)*(.68+n.r),fade*(1.-y));
      }else if(j<3.5){
        float twinkle=.61+.39*sin(21.*x+t*17.);
        paint(dark,.39,mix(foam,amber,twinkle)*glow(y-.5,7.),fade);
      }else if(j<4.5){
        float n=texture2D(ink,vec2(.92*x+state.y,.33*y-t)).r;
        float line=glow(y-.63+.38*(n-.5),11.)+.59*glow(y-.32,14.);
        float sweep=glow(x-.48-(t-.41)*.9,6.);
        paint(dark,.35,(line*foam+.76*amber*sweep)*(n+.06),fade*(1.-sq(y*2.-1.)));
      }else{
        paint(dark,.59,amber*glow(y-.5,3.1),fade*(1.-x*.71));
      }
    }`)
}
