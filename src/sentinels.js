import * as T from 'three'

const {PI,sin,cos,min,max,abs,sqrt}=Math,TAU=2*PI
const vec=(...p)=>new T.Vector3(...p)
const point=p=>p.isVector3?p.clone():vec(...p)
const X=vec(1,0,0),Y=vec(0,1,0),Z=vec(0,0,1)
const coal=[.013,.018,.025,0],slate=[.067,.093,.104,0],jade=[.032,.148,.149,0]
const gold=[.518,.23,.047,1],edge=[.86,.49,.146,1],copper=[.266,.104,.036,1],steel=[.34,.41,.45,1]
const fire=[1,.041,.013,2],blaze=[1,.24,.027,2],cloth=[.36,.013,.016,3],wine=[.13,.012,.016,0]

const vertex=`
attribute vec4 alloy;
attribute float joint,piece;
uniform mat4 bones[12];
uniform float clock,dead,charge;
varying vec3 N,P,Q;
varying vec2 st;
varying vec4 metal;
varying float ember;
void main(){
  mat4 bone=bones[int(joint+.5)];
  vec4 local=bone*vec4(position,1.);
  if(alloy.w>2.5){
    float wave=7.*uv.y-4.2*clock;
    local.x+=.176*sin(wave+position.x)*uv.y;
    local.z+=.39*cos(wave+position.x*1.77)*uv.y;
  }
  ember=fract(piece*.6180339);
  float t=max(0.,dead-.23*ember);
  if(t>.0){
    float k=t*(1.37-.5*ember);
    vec3 axis=normalize(vec3(sin(piece*121.),sin(piece*31.7),cos(piece*33.)));
    local.xyz*=1.-smoothstep(.3,1.63,t);
    local.xyz+=k*(3.27*axis+vec3(0.,2.9,0.));
    local.y-=4.71*k*k;
  }
  local.y+=.082*sin(clock*1.73);
  N=normalize(mat3(modelMatrix)*mat3(bone)*normal);
  P=(modelMatrix*local).xyz;
  Q=position;
  metal=alloy;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragment=`
uniform float clock,dead,charge,hurt;
uniform sampler2D age;
varying vec3 N,P,Q;
varying vec2 st;
varying vec4 metal;
varying float ember;
void main(){
  if(dead>1.05+.71*ember)discard;
  vec3 view=normalize(cameraPosition-P);
  vec3 n=normalize(N);
  if(dot(n,view)<0.)n=-n;
  vec2 q=vec2(Q.x+.57*Q.z,Q.y-.31*Q.x+.53*Q.z);
  vec3 rust=texture2D(age,q*1.37).rgb;
  vec3 chips=texture2D(age,q*5.15+.023*rust.rg).rgb;
  float grain=.4+.45*rust.r+.32*chips.g+.217*chips.b;
  vec3 base=metal.rgb;
  float glow=0.;
  if(metal.w>2.5){
    float seam=min(st.x,1.-st.x);
    base=mix(vec3(.63,.23,.036),base,smoothstep(.028,.054,seam));
    base*=.82+.17*cos(st.x*17.+st.y*5.-clock*3.);
  }else if(metal.w>1.5){
    glow=1.1+charge*3.11+.27*sin(clock*5.3+Q.y*2.);
  }else if(metal.w>.5){
    float ox=smoothstep(.67,.98,rust.r+.21*chips.g);
    base=mix(base,vec3(.018,.113,.094),.7*ox);
  }else{
    float crack=smoothstep(.18,.61,rust.r+.21*chips.g);
    base*=.63+.42*crack;
    base+=vec3(.028,.052,.049)*smoothstep(.68,.95,rust.r+.1*chips.b);
  }
  float groove=smoothstep(.25,.64,abs(rust.g-.34)+.163*chips.r);
  base*=.84+groove*.27;
  n=normalize(n+(chips.bgr-.5)*.153);
  float rim=pow(1.-clamp(dot(view,n),0.,1.),3.);
  vec3 refl=reflect(-view,n),key=normalize(vec3(-.48,.81,.46));
  float diff=max(0.,dot(n,key));
  float spec=pow(max(0.,dot(refl,key)),18.);
  float strip=pow(max(0.,1.-abs(refl.y-.47)),27.);
  vec3 light=base*grain*(vec3(.206,.321,.405)+diff*vec3(1.64,1.31,.84));
  light+=mix(vec3(.041,.079,.096),sqrt(base),metal.w>.5?.51:.115)*(.96*spec+.29*strip+.41*rim);
  float heat=charge*(.27+.062*sin(12.*clock)+.21*charge);
  light+=base*glow+vec3(.96,.028,.009)*heat*(rim+.28+.49*smoothstep(.31,.83,rust.g));
  if(dead>=0.)light+=vec3(1.52,.17,.021)*max(.0,1.-dead*2.2);
  // Keep engraved plates and joints legible during rapid hits.
  light*=1.+vec3(.94,.6,.14)*hurt;
  light+=vec3(1.76,.59,.153)*hurt*(.046+rim*.81+spec*.45+.19*grain);
  float fog=smoothstep(47.,146.,length(P-cameraPosition));
  gl_FragColor=vec4(mix(light,vec3(.095,.217,.225),fog*.84),1.);
}`

function hammered(){
  const n=128,pixels=new Uint8Array(n*n*4)
  let seed=882104
  const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  for(let c=0;c<3;c++){
    const k=[7,29,128][c],a=Float32Array.from({length:k*k},rnd)
    for(let i=0;i<n*n;i++){
      const x=i%n*k/n,y=(i/n|0)*k/n,j=x|0,l=y|0,s=x-j,t=y-l
      const f=(u,v)=>a[(u%k)+k*(v%k)]
      pixels[4*i+c]=255*((1-t)*((1-s)*f(j,l)+s*f(j+1,l))+t*((1-s)*f(j,l+1)+s*f(j+1,l+1)))
      pixels[4*i+3]=255
    }
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

// Each piece is repeated across all its vertices, so it can split off as
// one solid fragment. Rigid groups are animated in a single draw call.
function forge(lite,boss){
  const verts=[],st=[],alloy=[],joint=[],tri=[],shards=[]
  const high=lite?26:42,low=lite?5:7
  let part=0,id=0
  function patch(rows,cols,color,sample){
    const start=verts.length/3
    id++
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows,p=sample(u,v,i,j)
      verts.push(p.x??p[0],p.y??p[1],p.z??p[2])
      st.push(u,v);alloy.push(...color);joint.push(part);shards.push(id)
      if(j===rows||i===cols)continue
      const a=start+j*(cols+1)+i
      tri.push(a,a+1,a+1+cols,a+1,a+2+cols,a+1+cols)
    }
  }
  function orb(p,s,color,m=low){
    const o=point(p),[x,y,z]=Array.isArray(s)?s:[s,s,s]
    patch(max(4,m>>1),m,color,(u,v)=>{
      const a=u*TAU,b=PI*v
      return [o.x+x*cos(a)*sin(b),o.y-y*cos(b),o.z+z*sin(a)*sin(b)]
    })
  }
  function tube(path,r,color,m=low,segments=0){
    const curve=path.map(point)
    const spine=segments?new T.CatmullRomCurve3(curve).getPoints(segments):curve
    const last=spine.length-1
    let axis
    const bases=spine.map((p,i)=>{
      const d=spine[min(i+1,last)].clone().sub(spine[max(0,i-1)]).normalize()
      if(!axis)axis=abs(d.y)>.92?Z:Y
      const b=d.clone().cross(axis).normalize()
      axis=b.clone().cross(d).normalize()
      return [axis,b,typeof r==='function'?r(i/last):r]
    })
    patch(last,m,color,(u,v,i,j)=>{
      const [a,b,radius]=bases[j]
      return spine[j].clone().addScaledVector(a,cos(TAU*u)*radius).addScaledVector(b,sin(TAU*u)*radius)
    })
    return spine
  }
  const rod=(a,b,r,c,m)=>tube([a,b],r,c,m)
  function hoop(origin,r,s,c,x=X,y=Y,f=TAU,m=high){
    const o=point(origin)
    patch(m,low,c,(u,v)=>{
      const a=v*f,d=r+s*cos(u*TAU)
      return o.clone().addScaledVector(x,d*cos(a)).addScaledVector(y,d*sin(a)).addScaledVector(vec().crossVectors(x,y),s*sin(TAU*u))
    })
  }

  function plate(shape,z,h,c,d=1,trim=0){
    const n=shape.length
    const center=shape.reduce(([x,y],[a,b])=>[x+a/n,y+b/n],[0,0])
    const ring=(j,scale,depth)=>{
      const [x,y]=shape[j%n]
      return [d*(center[0]+scale*(x-center[0])),center[1]+scale*(y-center[1]),z+depth*h]
    }
    const profile=[[0,-.59],[.92,-.5],[1,.023],[.88,.35],[0,.65]]
    patch(4,n,c,(u,v,i,j)=>ring(i,...profile[j]))
    if(trim)tube([...shape,shape[0]].map(([x,y])=>[x*d,y,z+h*.212]),trim,gold,5)
  }
  const skin=boss?wine:jade
  function line(points,d,width=.012,c=gold,m=5){
    tube(points.map(([x,y,z])=>[x*d,y,z]),width,c,m)
  }
  function sigil(x,y,z,s,d=1,c=gold){
    const p=[[0,-1],[.72,-.21],[0,.84],[-.72,-.21],[0,-1],[0,-.29],[.27,-.03],[0,.35],[-.27,-.03],[0,-.29]]
    line(p.map(([a,b])=>[x+a*s,y+b*s,z]),d,s*.075,c)
  }
  function bossGuard(d){
    tube([[d*.649,1.74,.048],[d*.949,1.861,.042],[d*1.253,2.207,-.11],[d*1.203,2.462,-.291]],u=>.141*(1-u)**.662,copper,9,13)
    tube([[d*.747,1.94,.007],[d*.48,2.159,-.079],[d*.53,2.423,-.192]],u=>.096*(1-u),edge,8,12)
    plate([[.194,1.517],[.497,1.879],[.396,2.276],[.066,1.857]],.194,.227,slate,d,.019)
    line([[.192,1.631,.316],[.383,1.909,.322],[.391,2.207,.26]],d,.018,fire)
  }
  function emboss(d){
    line([[.087,.653,.511],[.588,.855,.487],[.824,.667,.498],[.732,.417,.518],[.5,.336,.526]],d,.018)
    line([[.231,.594,.554],[.578,.744,.547],[.683,.629,.543],[.585,.491,.555],[.43,.493,.56],[.453,.592,.567],[.55,.644,.561],[.589,.575,.551]],d,.016,copper)
    line([[.413,.337,.542],[.697,.488,.548],[.752,.645,.521]],d,.009,edge)
    for(let a=0;a<3;a++)orb([d*(.738+.037*a),.421+.1*a,.507],.023,edge,6)
    for(let i=0;i<4;i++){
      const y=-.58-.214*i
      line([[.173,y-.347,.351],[.685+i*.068,y-.224,.334],[.579+i*.072,y-.077,.346]],d,.012)
      for(let j=0;j<3;j++)orb([d*(.237+j*.137),y-.298+j*.034,.369],.021,copper,5)
      // The rider can orbit the enemy. The armour continues over its back.
      plate([[.029,y-.02],[.674+.071*i,y+.14],[.818+.076*i,y-.239],[.025,y-.435]],-.218,-.288,i%2?slate:coal,d,.014)
    }
    for(let i=0;i<5;i++){
      const y=.74-.22*i
      plate([[0,y],[.661,y+.061],[.824,y-.158],[.067,y-.336]],-.313,-.34,skin,d,.019)
      line([[.155,y-.226,-.518],[.428,y-.092,-.519],[.626,y-.106,-.478]],d,.012,copper)
    }
    line([[.248,-1.579,.294],[.504,-1.65,.332],[.514,-1.913,.319],[.461,-2.157,.289]],d,.017)
    sigil(.393,-1.787,.36,.123,d)
  }
  function mask(d){
    plate([[.014,1.409],[.113,1.377],[.175,1.119],[.058,.987],[0,1.092]],.462,.198,slate,d,.009)
    line([[.064,1.193,.561],[.096,1.069,.568],[.038,1.017,.545]],d,.014,copper)
    plate([[.171,1.068],[.393,.984],[.286,.69],[.066,.579],[.11,.858]],.323,.228,skin,d,.013)
    line([[.129,1.019,.491],[.247,1.01,.523],[.209,.929,.534],[.124,.914,.52]],d,.026,copper)
    for(let i=0;i<3;i++){
      const x=.044+i*.061
      rod([d*x,1.019+.016*i,.502],[d*(x+.024),.846+.018*i,.475],.017,edge,5)
    }
    line([[.107,1.392,.536],[.317,1.467,.555],[.428,1.539,.523]],d,.012,edge)
    plate([[.143,1.543],[.467,1.646],[.503,1.861],[.284,1.798]],.212,.188,copper,d,.011)
    for(let i=0;i<3;i++){
      const y=1.47-i*.161
      plate([[.342,y+.026],[.593,y+.155],[.719,y+.084],[.566,y-.171],[.353,y-.219]],.024,.311,i===1?coal:skin,d,.016)
    }
    line([[.413,1.512,.107],[.65,1.769,.168],[.792,2.028,-.079],[.797,2.26,-.165]],d,.019,edge)
    hoop([d*.54,.931,.17],.092,.017,copper,X,Y,TAU,11)
    tube([[.545*d,.847,.176],[.536*d,.704,.177],[.597*d,.513,.121]],u=>.025+.026*u,wine,6,6)
    if(boss)bossGuard(d)
  }
  function vambrace(d){
    // Fierce beast masks guard the two shoulder pivots.
    plate([[.814,.721],[1.151,.945],[1.435,.911],[1.383,.588],[1.159,.346],[.958,.46]],.438,.246,coal,d,.024)
    plate([[.905,.731],[1.173,.707],[1.369,.787],[1.211,.493],[1.08,.491]],.537,.106,copper,d,.011)
    for(const s of [-1,1]){
      line([[1.131+.041*s,.692,.624],[1.136+.165*s,.769,.614]],d,.022,fire)
      tube([[d*(1.129+.097*s),.581,.612],[d*(1.13+.136*s),.475,.614],[d*(1.125+.086*s),.387,.59]],u=>.039*(1-u),edge,5,5)
    }
    tube([[1.136*d,.759,.511],[1.422*d,.952,.422],[1.696*d,1.111,.336],[1.876*d,1.367,.182]],u=>.118*(1-u)**.72,gold,8,12)
    plate([[1.019,.71],[1.349,.923],[1.635,.965],[1.848,1.016],[1.67,.647],[1.289,.438]],.037,.476,coal,d,.025)
    sigil(1.13,-.25,.451,.183,d)
    line([[.919,-.119,.357],[.961,-.324,.419],[1.106,-.49,.393],[1.307,-.347,.426],[1.337,-.07,.393]],d,.024)
    for(let i=0;i<4;i++){
      const y=-.434-.074*i
      line([[1.329,y,.33],[1.234,y,.466],[1.101,y,.461],[1.047,y,.398]],d,.039,i===0?gold:slate,7)
      orb([1.231*d,y,.477],.038,copper,6)
    }
    line([[1.006,-.429,.248],[1.037,-.426,.453],[1.16,-.584,.503]],d,.066,copper,7)
  }
  function blade(d){
    plate([[.724,-.803],[1.179,-.953],[1.644,-.803],[1.411,-1.081],[.941,-1.081]],.335,.138,slate,d,.016)
    sigil(1.178,-.968,.464,.164,d,edge)
    orb([1.178*d,-.97,.467],.058,fire)
    for(const s of [-1,1]){
      line([[1.18+.189*s,-1.17,.378],[1.18+.117*s,-1.871,.37],[1.18,-2.353,.314]],d,.017,edge)
      line([[1.18+.077*s,-1.181,.447],[1.18+.045*s,-1.716,.412],[1.18,-2.153,.394]],d,.011,fire)
    }
    plate([[1.18,-1.004],[1.275,-1.205],[1.174,-2.243],[1.076,-1.205]],.384,.093,coal,d)
    line([[1.18,-1.143,.464],[1.18,-1.723,.438],[1.18,-2.176,.414]],d,.016,fire)
    orb([d*1.18,-.212,.273],.097,gold)
  }
  function royalSwords(){
    for(const d of [-1,1])for(let i=0;i<3;i++){
      part=(d>0?5:8)+i
      const theta=.65-i*.596
      const f=(u,v)=>[d*(u*cos(theta)-v*sin(theta)),.261+u*sin(theta)+v*cos(theta)]
      const p=(u,v,z)=>[...f(u,v),z]
      const bladeColor=i===1?steel:slate
      rod(p(1.34,0,-.649),p(1.916,0,-.649),.073,wine)
      plate([f(1.861,.33),f(1.713,.0),f(1.861,-.33),f(2.029,-.209),f(2.031,.203)],-.644,.193,copper,1,.022)
      plate([f(1.863,0),f(2.23,.201),f(3.067,.132),f(3.639,0),f(3.067,-.132),f(2.23,-.201)],-.639,.216,bladeColor,1,.017)
      rod(p(2.066,0,-.474),p(3.34,0,-.546),.032,fire)
      for(const s of [-1,1]){
        tube([p(2.012,.196*s,-.67),p(2.351,.34*s,-.716),p(2.764,.31*s,-.73)],u=>.066*(1-u),gold,6,9)
      }
      orb(p(1.918,0,-.53),.079,fire)
    }
  }
  for(const d of [-1,1])emboss(d)
  sigil(0,-1.061,.486,.214)
  orb([0,-.556,.41],[.141,.117,.108],copper,12)
  orb([0,-.553,.498],.052,fire)
  hoop([0,.193,-.508],.313,.042,gold)
  orb([0,.193,-.537],[.171,.173,.15],fire,14)
  // Heart chamber and the segmented breastplate.
  orb([0,.18,0],[.85,.891,.443],coal,16)
  orb([0,-.484,0],[.548,.394,.369],slate,12)
  for(const d of [-1,1]){
    plate([[0,.74],[.63,.952],[1,.677],[.771,.247],[.303,.063],[0,.36]],.333,.332,skin,d,.028)
    for(let i=0;i<3;i++)plate([[.116,.283-i*.191],[.77,.391-i*.19],[.635,.102-i*.197],[.24,-.126-i*.18]],.283,.197,i%2?slate:coal,d,.017)
    for(let i=0;i<4;i++){
      const h=-.584-.214*i
      plate([[.094,h],[.543+.072*i,h+.128],[.83+.066*i,h-.271],[.173,h-.445]],.198,.32,i%2?slate:skin,d,.015)
    }
    rod([.353*d,-1.102,0],[.402*d,-1.869,.074],.249,coal)
    plate([[.147,-1.563],[.573,-1.411],[.68,-1.83],[.5,-2.302],[.26,-2.138]],.164,.314,slate,d,.021)
  }
  plate([[-.237,-.496],[0,-.741],[.237,-.496],[.202,-1.397],[0,-1.782],[-.202,-1.397]],.382,.149,wine,1,.018)
  hoop([0,.186,.565],.369,.063,copper)
  hoop([0,.186,.612],.323,.022,edge)
  for(let j=0;j<12;j++){
    const f=(r,z)=>[r*cos(j*PI/6),.186+r*sin(j*PI/6),z]
    orb(f(.374,.613),.038,j%3?gold:edge,7)
    if(j%2===0)tube([f(.397,.621),f(.27,.679),f(.216,.71)],u=>.055*(1-u),gold,6)
  }
  orb([0,.186,.587],[.249,.251,.164],fire,18)
  orb([0,.186,.723],.082,blaze,12)
  part=1
  plate([[0,1.981],[.167,1.614],[0,1.352],[-.167,1.614]],.36,.153,copper,1,.016)
  sigil(0,1.625,.479,.141,1,edge)
  orb([0,1.602,.489],[.035,.092,.033],fire,9)
  plate([[-.268,.982],[.262,.982],[.14,.722],[0,.6],[-.151,.738]],.383,.147,slate,1,.016)
  orb([0,1.213,0],[.527,.565,.416],slate,17)
  for(let k=0;k<3;k++){
    const y=1.646-.174*k,w=.456+.055*k
    plate([[-w,y-.103],[0,y],[w,y-.103],[w,y-.274],[0,y-.381],[-w,y-.274]],-.26,-.38,k===0?skin:coal,1,.015)
  }
  sigil(0,1.239,-.535,.182)
  tube([[0,1.68,-.228],[0,1.521,-.433],[0,1.338,-.491]],.069,wine,9,7)
  plate([[-.492,1.342],[-.317,1.68],[0,1.886],[.317,1.68],[.492,1.342],[0,1.254]],.198,.371,skin,1,.018)
  plate([[-.319,1.301],[.319,1.301],[.261,.845],[0,.688],[-.261,.845]],.331,.199,coal,1,.017)
  for(const d of [-1,1]){
    plate([[.017,1.362],[.51,1.566],[.46,1.392],[.064,1.205]],.439,.163,gold,d)
    rod([d*.09,1.201,.47],[d*.342,1.286,.451],.046,fire,6)
    plate([[.413,1.31],[.531,1.146],[.365,.792],[.161,1.012]],.402,.184,copper,d,.019)
    tube([[d*.314,1.529,0],[d*.642,1.746,.017],[d*.819,2.083,-.146],[d*.754,2.441,-.259]],u=>.181*(1-u)**.776,gold,9,14)
    tube([[d*.263,.963,.478],[d*.302,1.033,.544],[d*.338,1.143,.542]],u=>.079*(1-u),edge,7,7)
    mask(d)
    part=d===1?2:3
    vambrace(d)
    rod([.942*d,.643,0],[1.174*d,-.417,.152],.239,coal)
    plate([[.599,.796],[1.222,1.081],[1.646,1.242],[1.48,.689],[1.247,.39],[.864,.42]],.112,.633,skin,d,.045)
    for(let i=0;i<3;i++){
      const y=.57-.184*i
      plate([[.829,y],[1.313,y+.241],[1.536,y-.19],[.865,y-.253]],.088,.514,i%2?coal:slate,d,.017)
    }
    plate([[.874,-.029],[1.4,.029],[1.397,-.386],[1.103,-.655],[.875,-.319]],.151,.49,skin,d,.021)
    orb([d*1.18,-.562,.276],[.211,.251,.204],copper,11)
    if(d===-1||boss){
      blade(d)
      rod([d*1.179,-.21,.27],[d*1.179,-.991,.27],.079,wine)
      plate([[.68,-.778],[1.18,-.891],[1.667,-.778],[1.439,-1.032],[.874,-1.032]],.278,.181,gold,d,.017)
      plate([[1.18,-.926],[1.428,-1.178],[1.337,-2.129],[1.179,-2.51],[1.02,-2.129],[.932,-1.178]],.278,.218,steel,d)
      rod([1.18*d,-1.081,.39],[1.18*d,-2.213,.368],.024,fire)
    }
    part=0
    if(boss)patch(22,3,cloth,(u,v)=>[d*(1.22+1.496*v+.137*(u-.5)),.799-2.297*v-.25*u+.344*sin(9.37*v),-.513-.66*v])
    patch(19,3,cloth,(u,v)=>[d*(1.18+.821*sin(v*2.82)+.192*(u-.5)),.787-2.883*v-.19*u,-.287-.52*v])
    part=1
  }
  part=4
  const halo=[0,.586,-.634],r=boss?1.916:1.495
  hoop(halo,r,.045,gold)
  hoop(halo,r-.123,.014,fire)
  for(let i=0;i<24;i++){
    const a=i*PI/12
    const f=s=>[s*cos(a),.586+s*sin(a),-.634]
    rod(f(r-.113),f(r+(i%3?.047:.189)),i%3?.022:.042,copper,5)
    if(i%3===0)orb(f(r+.063),.073,fire)
  }
  if(boss)royalSwords()
  const geo=new T.BufferGeometry()
  geo.setIndex(tri)
  for(const [name,data,n] of [['position',verts,3],['uv',st,2],['alloy',alloy,4],['joint',joint,1],['piece',shards,1]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
  }
  geo.computeVertexNormals()
  return geo
}



// A seal condenses in front of the heart chamber during the attack wind-up.
function seal(uniforms,boss){
  const g=new T.PlaneGeometry(1,1)
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,fog:false,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`uniform float charge,clock;varying vec2 st;
    void main(){
      st=position.xy*2.;
      float radius=.57+1.033*charge;
      vec3 p=vec3(st*radius+vec2(0.,.186+.082*sin(clock*1.73)),.862+.11*charge);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform float charge,clock;varying vec2 st;
    float arc(float v,float width){
      float aa=max(.001,fwidth(v));
      return 1.-smoothstep(width-aa*.47,width+aa*.53,abs(v));
    }
    void main(){
      float r=length(st);
      float t=.84*clock+1.93*charge;
      float a=atan(st.y,st.x);
      float c=arc(r-.822,.009)+arc(r-.944,.0038);
      float glyph=step(.1,fract((a+t)*1.90986))*step(.316,fract((a+t)*7.6394));
      c+=glyph*arc(r-.88,.021);
      float wedge=(fract((a-.47*t)*.95493)-.5)*1.047198;
      float polygon=cos(wedge)*r;
      c+=arc(polygon-.62,.0061)+arc(polygon-.58,.0023);
      float glyph2=r-.752;
      c+=arc(abs(glyph2)+abs(wedge)*.26-.079,.007);
      c+=arc(r-.45,.008)*step(.33,sin(5.*a-3.*t));
      float flare=pow(max(0.,1.-r),4.);
      float opacity=clamp(c+flare*1.74+arc(r-.854,.082)*.19,.0,1.);
      vec3 color=mix(vec3(.49,.002,.005),vec3(2.61,.133,.011),min(c,1.));
      color+=vec3(1.7,.27,.021)*flare;
      gl_FragColor=vec4(color,opacity*smoothstep(.01,.31,charge)*(.74+.24*charge));
    }`})
  const mesh=new T.Mesh(g,m)
  mesh.scale.setScalar(boss?2:1)
  mesh.frustumCulled=false;mesh.renderOrder=15;mesh.visible=false
  return mesh
}

// The projectile head and its three winding contrails use one instanced
// mesh. The head travels linearly so the visible contact agrees with combat.
function trails(group,mobile){
  const geo=new T.InstancedBufferGeometry(),pos=[],indices=[]
  function strip(type,parts){
    for(let k=0;k<=parts;k++){
      const p=pos.length/3
      pos.push(k/parts,-1,type,k/parts,1,type)
      if(k<parts)indices.push(p,p+1,p+2,p+1,p+2,p+3)
    }
  }
  for(let j=1;j<=(mobile?2:3);j++)strip(j,mobile?12:23)
  strip(0,1)
  geo.setIndex(indices)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const cap=24
  const starts=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
  const ends=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
  geo.setAttribute('startTime',starts)
  geo.setAttribute('endTime',ends)
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,fog:false,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:`attribute vec4 startTime,endTime;varying vec3 q;
    void main(){
      float t=startTime.w,span=endTime.w,lag=position.z>.5?position.x*.211:0.;
      vec3 p=mix(startTime.xyz,endTime.xyz,max(0.,(t-lag)/span));
      vec3 dir=endTime.xyz-startTime.xyz;
      dir=normalize(dir+vec3(.00001));
      vec3 side=normalize(cross(dir,abs(dir.y)<.91?vec3(0.,1.,0.):vec3(1.,0.,0.)));
      vec3 up=cross(side,dir);
      float a=position.z*2.0943951+position.x*6.41-t*27.;
      vec4 v=modelViewMatrix*vec4(p,1.);
      q=position;
      if(position.z>.5){
        vec3 offset=(side*cos(a)+up*sin(a))*(sin(position.x*3.14159)*.16+.035);
        v.xyz+=mat3(modelViewMatrix)*offset;
        vec2 axis=(mat3(modelViewMatrix)*dir).xy;
        axis=normalize(axis+vec2(.0001));
        v.xy+=vec2(-axis.y,axis.x)*(1.-position.x)*position.y*.133;
      }else{
        q.x=q.x*2.-1.;
        v.xy+=q.xy*.462;
      }
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`varying vec3 q;
    void main(){
      float r=length(q.xy);
      if(q.z<.5){
        float feather=1.-smoothstep(.25,.99,r);
        float core=1.-smoothstep(.03,.48,r);
        gl_FragColor=vec4(vec3(.39,.003,.009)+vec3(2.53,1.01,.086)*core,feather);
      }else{
        float s=1.-abs(q.y);
        vec3 streak=mix(vec3(.37,.001,.002),vec3(1.87,.063,.008),s*s);
        gl_FragColor=vec4(streak,(1.-q.x)*(1.-q.x)*s);
      }
    }`}))
  mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=22;group.add(mesh)
  return shots=>{
    const n=min(shots.length,cap)
    mesh.visible=n>0;geo.instanceCount=n
    for(let i=0;i<n;i++){
      const {start,end,age,life}=shots[i]
      starts.setXYZW(i,start.x,start.y,start.z,age)
      ends.setXYZW(i,end.x,end.y,end.z,life)
    }
    if(n)starts.needsUpdate=ends.needsUpdate=true
  }
}

function missiles(group,mobile){
  const trail=trails(group,mobile)
  const cap=mobile?320:660
  const geo=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(cap*3),3),info=new T.BufferAttribute(new Float32Array(cap*3),3)
  geo.setAttribute('position',coords);geo.setAttribute('flare',info)
  geo.setDrawRange(0,0)
  const fx=new T.Points(geo,new T.ShaderMaterial({
    fog:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 flare;varying vec2 f;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      f=flare.yz;gl_PointSize=clamp(flare.x*619./max(1.,-p.z),1.,172.);
    }`,
    fragmentShader:`varying vec2 f;
    void main(){
      float r=2.*length(gl_PointCoord-.5);
      float q=max(.0,1.-r);
      gl_FragColor=vec4(mix(vec3(1.3,.023,.003),vec3(1.97,.837,.075),f.y*q),q*q*f.x);
    }`}))
  fx.frustumCulled=false;fx.visible=false;fx.renderOrder=21;group.add(fx)
  const shots=[],sparks=[]
  function bolt(origin,target,duration){
    shots.push({start:origin.clone(),end:target.clone(),life:max(.04,duration),age:0})
  }
  function burst(pos,heavy=false){
    const n=(mobile?16:31)*(heavy?2:1)
    for(let i=0;i<n;i++){
      const a=i*2.399,u=(i+.5)/n,y=2*u-1,x=sqrt(1-y*y)
      const v=vec(x*sin(a),y+.24,x*cos(a)).multiplyScalar((heavy?9:4.1)*(.51+.5*abs(sin(i*1.17))))
      sparks.push({p:pos.clone(),v,age:0,life:(.41+.29*abs(sin(i)))*(heavy?1.47:1),heavy})
    }
  }
  const p=vec()
  function update(t,dt){
    let n=0
    const add=(v,r,o,c)=>{
      if(n>=cap)return
      coords.setXYZ(n,v.x,v.y,v.z);info.setXYZ(n++,r,o,c)
    }
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i];s.age+=dt
      if(s.age>=s.life){shots.splice(i,1);continue}
      const len=mobile?14:25
      for(let j=0;j<len;j++){
        const u=j/len,f=1-u
        p.lerpVectors(s.start,s.end,max(0,(s.age-u*.173)/s.life))
        if(!j)add(p,1.886,.74,.04)
        p.x+=sin(t*19+u*8)*u*.132;p.z+=cos(t*19+u*8)*u*.132
        add(p,.13+f*.533,.451*f,.31*f)
      }
    }
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];s.age+=dt
      if(s.age>=s.life){sparks.splice(i,1);continue}
      const a=s.age,f=1-a/s.life
      p.copy(s.p).addScaledVector(s.v,a*(1-.41*a));p.y-=2.71*a*a
      add(p,(s.heavy?.396:.238)*f,f*2.77,.63+.28*sin(i))
      if(a<.23 && i%8===0)add(s.p,(s.heavy?4.22:2.41)*f,1-a/.23,.19)
    }
    if(n)coords.needsUpdate=info.needsUpdate=true
    geo.setDrawRange(0,n);fx.visible=n>0;trail(shots)
  }
  return {bolt,burst,update,reset(){shots.length=sparks.length=0;fx.visible=false;trail(shots)}}
}

export function makeSentinels(group,api){
  const age=hammered(),geometries=[],effects=missiles(group,api.mobile)
  const units=[]
  function create(index,boss=false){
    const root=new T.Group()
    root.name=boss?'镇岳天王':'镇山剑傀'
    group.add(root)
    const bones=Array.from({length:12},()=>new T.Matrix4())
    const uniforms={bones:{value:bones},age:{value:age},hurt:{value:0},charge:{value:0},dead:{value:-1},clock:{value:0}}
    const geometry=geometries[Number(boss)]??=forge(api.mobile,boss)
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({fog:false,uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide}))
    mesh.scale.setScalar(boss?2:1)
    const warning=seal(uniforms,boss)
    root.add(mesh,warning)
    let previous=0,recoilAge=2
    const m=new T.Vector3(),pivot=new T.Vector3(),e=new T.Euler()
    function rotate(j,x,y,z,a,b,c){
      const mat=bones[j]
      mat.makeRotationFromEuler(e.set(a,b,c,'YXZ'))
      pivot.set(x,y,z);m.copy(pivot).applyMatrix4(mat)
      mat.setPosition(pivot.sub(m))
    }
    function update(t,dt,hurt=0,charge=0,deadAge=-1){
      const clock=t+index*1.437
      if(previous>.72&&charge<.1&&deadAge<0)recoilAge=0
      previous=charge
      recoilAge+=dt
      const kick=Math.exp(-recoilAge*6.31)*Math.cos(recoilAge*8.47)
      const reach=charge+kick
      warning.visible=charge>.014&&deadAge<0
      uniforms.clock.value=clock;uniforms.charge.value=charge
      uniforms.hurt.value=hurt;uniforms.dead.value=deadAge
      rotate(1,0,1.16,0,.071*sin(clock*1.33)-.26*hurt+.149*charge-.149*kick,.093*sin(clock*.93),.021*sin(clock))
      for(const d of [-1,1]){
        rotate(d>0?2:3,d*.96,.619,.013,-.129-.077*sin(2.13*clock+d)-1.37*reach+.173*hurt,.031*d,d*(.123+.052*cos(1.81*clock)+.192*reach))
      }
      rotate(4,0,.586,-.634,0,0,.196*clock+reach*1.58)
      if(boss)for(let i=0;i<6;i++){
        const d=i<3?1:-1
        rotate(5+i,0,.261,-.634,0,-d*(.048*sin(clock*2.1+(i%3))+.432*reach),d*.063*cos(clock*1.43+(i%3)*1.4))
      }
    }
    function reset(){root.visible=true;previous=0;recoilAge=2;update(0,0)}
    const unit={root,update,reset}
    units.push(unit)
    reset()
    return unit
  }
  return {create,bolt:effects.bolt,burst:effects.burst,update:effects.update,
    reset(){effects.reset();for(const unit of units)unit.reset()}}
}
