import * as T from 'three';

const {PI,abs,sin,cos,max,min,pow,exp}=Math, tau=PI*2;
const sat=x=>max(0,min(1,x));
const V=(x,y,z)=>new T.Vector3(x,y,z);

// A collection of interlocked seal motifs. The same cuts are engraved along
// the spine of the sword and around the summoning circle.
const seals=[
  'M0 -16V16 M-12 -5Q0 -18 12 -5 M-10 5H10 M-12 13Q-12 4 -5 4 M12 13Q12 4 5 4',
  'M-12 -12H12 M0 -12V15 M-12 -4H12V5H-12Z M-8 5V12H8V5',
  'M0 15V-16 M-5 -8L0 -14L5 -8 M-12 -9V2Q-12 8 -4 8 M12 -9V2Q12 8 4 8 M-5 1H5',
  'M-12 -9H12 M-6 -14V5L0 10L6 5V-14 M-12 13V0H12V13 M-12 10H12',
  'M0 -16V15 M-9 -11Q0 -3 9 -11 M-12 1H12 M-12 11Q-4 12 -4 3 M12 11Q4 12 4 3',
  'M-12 -10H12 M-7 -15V-4H7V-15 M-10 12V2H10V12H-10 M0 -4V15',
  'M-11 -12H11V-5H-11V-12 M0 -16V1 M-12 1H12V11Q0 17 -12 11Z M-6 7H6',
  'M-11 0Q0 -6 11 0 M-11 -10H11 M0 -15V11 M-10 5V11H10V5 M-6 -10V-5 M6 -10V-5'
];
function inscriptions(circle){
  const c=document.createElement('canvas');c.width=circle?1024:128;c.height=circle?1024:1536;
  const g=c.getContext('2d');
  const jade='#89ffed', gold='#ffe29b';
  const arc=(r,w,a=0,b=tau,col=gold)=>{
    g.strokeStyle=col;g.lineWidth=w;
    g.beginPath();g.arc(0,0,r,a,b);g.stroke();
  };
  function path(d,col,w){
    g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.stroke(new Path2D(d));
  }
  if(circle) {
    g.translate(512,512);
    for(const r of [477,469,405,393,302,295,165,156])arc(r,r===469?4:2,0,tau,r<440?jade:gold);
    for(let i=0;i<32;i++){
      g.rotate(tau/32);
      g.save();g.translate(0,-437);g.scale(1.19,1.19);
      path(seals[i%8],i%4?gold:jade,2.8);g.restore();
      for(let j=0;j<5;j++){
        g.rotate(tau/160);
        g.fillStyle=gold;g.fillRect(-1,475,2,j===4?19:8);
      }
      g.rotate(-tau/32);
      if(i%4===0){
        arc(374,4,-.28,.28);arc(367,1.8,-.28,.28);
        path('M0 -405L29 -347L0 -306L-29 -347Z M0 -379L12 -347L0 -325L-12 -347Z',gold,3);
        path('M0 -294 Q-72 -189 -114 -114 Q-38 -140 0 -157 Q38 -140 114 -114 Q72 -189 0 -294 M0 -271L-25 -213L0 -165L25 -213Z',jade,2.1);
        g.save();g.translate(0,-345);arc(39,2);arc(48,1.6);g.restore();
      }
    }
    for(let i=0;i<6;i++){
      path('M0 -120Q-70 -37 0 49Q70 -37 0 -120',gold,2.5);g.rotate(PI/3);
    }
  } else {
    g.translate(64,69);g.scale(2.8,3.12);
    for(let i=0;i<11;i++){
      path(seals[i%8],i%3?gold:jade,2.1);
      g.translate(0,44);
    }
  }
  const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex;
}

const glowBase={transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide};
function effect(root,geometry,material){
  const m=new T.Mesh(geometry,material);
  m.frustumCulled=false;m.renderOrder=4;m.forceSinglePass=true;root.add(m);return m;
}
function forge(sword,uniforms){
  const P=[],C=[],I=[],N=[];
  const gold=0xf6bd57,bronze=0x88542b,jade=0x02675f,dark=0x0a2a30,pale=0xcafffa;
  const light=new T.Color(.17,3.4,2.89),amber=new T.Color(2.3,1.61,.46);
  const color=new T.Color();
  function add(g,tint,x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
    const k=P.length/3, {position,normal}=g.attributes;
    P.push(...position.array);N.push(...normal.array);
    color.set(tint);for(let i=0;i<position.count;i++)C.push(color.r,color.g,color.b);
    if(g.index)for(const i of g.index.array)I.push(k+i);
    else for(let i=0;i<position.count;i++)I.push(k+i);
  }
  function panel(a,b,c,d,tint){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));
    g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();add(g,tint);
  }
  function gem(x,y,z,r,tint){
    add(new T.OctahedronGeometry(r,1).scale(1,.6,1.27),tint,x,y,z);
  }
  function wire(tint,r,pts){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),24,r,6,false),tint);
  }
  const steel=[[-1.84,.001,.01],[-1.58,.085,.76],[-1.32,.139,.95],[-.93,.161,1],[.64,.184,1],[.84,.17,1],[.98,.128,1]];
  const bevel=[[0,.026,dark],[.195,.028,amber],[.218,.029,jade],[.40,.032,gold],[.45,.031,0x357f81],[.765,.025,light],[.79,.025,pale],[1,0,0]];
  for(const side of [-1,1])for(const face of [-1,1]){
    for(let j=1;j<steel.length;j++)for(let i=1;i<bevel.length;i++){
      const p=(a,b)=>[side*bevel[b][0]*steel[a][1],face*bevel[b][1]*steel[a][2],steel[a][0]];
      panel(p(j-1,i-1),p(j,i-1),p(j,i),p(j-1,i),bevel[i-1][2]);
    }
    for(const z of [-1.06,.63]) {
      const s=z<0?1:-1;
      wire(gold,.005,[[side*.123,face*.031,z],[side*.056,face*.033,z+s*.11],[side*.10,face*.033,z+s*.218],[side*.057,face*.03,z+s*.31]]);
      gem(side*.10,face*.035,z+s*.14,.021,light);
    }
  }
  for(const side of [-1,1]) {
    // Paired gilded swallow wings, relieved with dark jade and bright edges.
    const shape=new T.Shape();
    shape.moveTo(0,.934);shape.bezierCurveTo(.073,.94,.20,.81,.29,.66);
    shape.bezierCurveTo(.293,.84,.21,.996,.093,1.036);shape.lineTo(0,1.114);shape.closePath();
    const wing=new T.ExtrudeGeometry(shape,{depth:.048,bevelThickness:.011,bevelSize:.009,bevelSegments:2});
    wing.scale(side*.769,1,1);
    add(wing,bronze,0,.024,0,PI/2);
    for(const face of [-1,1]){
      const q=(x,z)=>[side*x*.769,face*.041,z];
      wire(gold,.015,[q(.019,.91),q(.16,.848),q(.248,.735),q(.291,.64)]);
      wire(gold,.012,[q(.045,1.076),q(.18,.951),q(.257,.825),q(.291,.64)]);
      wire(light,.007,[q(.047,1.021),q(.107,.939),q(.19,.89),q(.235,.801)]);
      gem(side*.111,face*.046,.902,.032,jade);
    }
  }
  function hilt(tint,z,r,length,r2=r) {
    add(new T.CylinderGeometry(r2,r,length,12),tint,0,0,z,PI/2);
  }
  hilt(jade,1.243,.051,.48,.046);
  hilt(gold,1.05,.061,.097,.082);
  for(let i=0;i<15;i++)hilt(i%3?dark:gold,1.104+i*.026,.054,.012);
  hilt(bronze,1.485,.069,.092,.058);
  for(const z of [.95,1.568]) {
    const r=z<1?.089:.076;
    add(new T.TorusGeometry(r,.015,7,28),gold,0,0,z,PI/2);
    add(new T.TorusGeometry(r*.77,.0074,6,24),light,0,0,z,PI/2);
    gem(0,0,z,r*.773,jade);gem(0,.036,z,r*.45,light);
  }
  // Hand-wrapped sharkskin grip. Two opposed helixes form raised lozenges,
  // with a thin gilded throat and small rivets between the chevrons.
  for(let face of [-1,1])for(let side of [-1,1]){
    const pts=[];
    for(let i=0;i<=70;i++){
      const u=i/70,ang=side*3.5*tau*u+face*PI/2;
      pts.push([sin(ang)*.055,cos(ang)*.055,1.092+.356*u]);
    }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),104,.006,5,false),side<0?0xdb9541:0xa03527);
    for(let i=0;i<7;i++)gem(side*.031,face*.042,1.114+i*.051,.0067,gold);
    // Gilded, raised feather barbs on the guard, tucked beneath a jade crest.
    for(let i=0;i<4;i++){
      const a=i*.021;
      const path=[[.098+a,.932-a],[.18+a,.852-a*2.2],[.224+a,.817-a*2.4],[.279+a,.72-a*3.3]].map(([x,z])=>[side*x,face*.043,z]);
      const pts=path.map(p=>V(...p));
      const curve=new T.CatmullRomCurve3(pts);
      const positions=[],ids=[];
      for(let j=0;j<=12;j++){
        const u=j/12,v=curve.getPointAt(u),width=.019*sin(PI*u)**.7;
        for(let k=-1;k<=1;k++){
          positions.push(v.x+side*width*k,v.y+face*width*(1-abs(k)),v.z+width*.61*k);
          if(j&&k>=0){const l=positions.length/3-1;ids.push(l-4,l-1,l,l-4,l,l-3)}
        }
      }
      const wing=new T.BufferGeometry();
      wing.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      wing.setIndex(ids);wing.computeVertexNormals();add(wing,i===1?0x086657:i%2?bronze:gold);
      wire(gold,.003,path.map(([x,y,z])=>[x,y+face*.014,z]));
    }
    for(let j=0;j<4;j++){
      const r=.012+j*.0011,steps=26,pts=[];
      const z=.91-j*.046;
      for(let i=0;i<=steps;i++){
        const a=i*.32;
        const w=r*(1-i/(steps+1));
        pts.push([side*(.132+j*.027+w*sin(a)),face*.066,z+w*cos(a)]);
      }
      wire(j===3?light:amber,.0027,pts);
    }
    // A chased, serpentine inlay, flanked by tiny scored accents.
    for(let j=0;j<9;j++){
      const z=-1.34+j*.237;
      const p=(x,d)=>[side*x,face*.0315,z+d];
      wire(j%3?bronze:gold,.0026,[p(.048,.004),p(.078,.065),p(.072,.119),p(.052,.161),p(.048,.229)]);
      if(j%3===0)gem(side*.069,face*.035,z+.119,.0088,gold);
      wire(light,.0015,[p(.084,.152),p(.064,.184),p(.054,.228)]);
    }
    // Double fluted pommel and protective cage around the cut crystal.
    wire(bronze,.009,[[side*.021,face*.044,1.456],[side*.078,face*.052,1.527],[side*.063,face*.047,1.604],[0,face*.012,1.655]]);
    gem(side*.061,face*.058,1.573,.017,amber);
  }
  for(let side of [-1,1]){
    const chain=[],jewel=[];
    for(let j=0;j<45;j++){
      const u=j/44, r=.036+.016*sin(u*PI);
      chain.push([side*(.122+u*.052+r*.63*sin(10*u)),.061-.014*sin(PI*u),.85-u*.26]);
      jewel.push([side*(.156+u*.046+r*.63*sin(10*u)),.052-.017*sin(PI*u),.85-u*.26])
    }
    wire(gold,.006,chain);wire(jade,.006,jewel);
  }
  const g=new T.BufferGeometry();
  g.setIndex(I);g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`varying vec3 c,n,w,local;varying float coord;
      void main(){w=(modelMatrix*vec4(position,1.)).xyz;c=color;n=normalize(mat3(modelMatrix)*normal);
      local=position;coord=position.z;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec3 c,n,w,local;varying float coord;uniform float time,charge,power;
      void main(){
        vec3 V=normalize(cameraPosition-w);vec3 N=normalize(n);N*=dot(N,V)>0.?1.:-1.;
        vec3 R=reflect(-V,N);
        float shine=.19+.64*abs(R.y)+.55*smoothstep(.2,1.,R.x);
        float glint=pow(max(0.,1.-abs(R.x+.24)),8.);
        float run=pow(.5+.5*cos(coord*2.41+time*4.),7.);
        float lead=local.z*14.+time*(9.+power*17.);
        float reflectWave=.4+.28*sin(coord*8.+local.x*14.)+.095*sin(coord*15.+local.x*237.);
        float edge=step(-1.84,coord)*step(coord,.83)*step(.061,abs(local.x))*step(abs(local.y),.034);
        float temper=sin(290.*abs(local.x)+9.*reflectWave+4.*cos(12.*coord+.7*R.x)-14.*local.y);
        float gliss=pow(.5+.5*cos(lead*.4+temper*.11),12.);
        vec3 sky=mix(vec3(.014,.078,.13),vec3(.45,.86,.96),smoothstep(-.3,.8,R.y));
        float glade=pow(.5+.5*sin(6.*R.y+reflectWave*2.2+coord*1.7),14.);
        vec3 col=c*(.69*shine+.21+glint*.81+run*.25)+sky*(.041+.21*glade);
        col*=1.+edge*(.125*temper-.17);
        col+=edge*(.37+.53*gliss)*(sky*.47+glade*vec3(1.,.75,.47));
        col+=vec3(.57,.92,1.)*(.23+charge*.32)*gliss*edge;
        col+=vec3(.39,.79,.91)*pow(1.-abs(dot(N,V)),4.)*.51;
        if(max(c.r,c.g)>1.5)col=c*(.55+run*.82+gliss*.55+charge*.47);
        col+=pow(max(0.,dot(R,normalize(vec3(-.4,.72,-.6)))),48.)*vec3(2.3,1.78,.97);
        gl_FragColor=vec4(col,1.);
      }`});
  sword.add(new T.Mesh(g,mat));
  const etching=inscriptions(false);
  for(const side of [-1,1]){
    const mark=effect(sword,new T.PlaneGeometry(.066,2.09),new T.MeshBasicMaterial({
      ...glowBase,map:etching,color:new T.Color(2.9,2.3,1.39),fog:false}));
    mark.rotation.x=-PI/2;mark.position.set(0,side*.033,-.243);
  }
  // Two silk cords are knotted to the pommel. With speed the hanging silk
  // straightens and lifts in the slipstream, then sags again over the ring.
  for(const sign of [-1,1]) {
    const cord=new T.PlaneGeometry(1,1,1,22);
    sword.add(new T.Mesh(cord,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
      vertexShader:`uniform float power,time;varying vec2 st;
        void main(){
          float s=${sign}.;
          float u=1.-uv.y, phase=7.6*u-5.5*time+s;
          vec3 p=vec3(.02*s,-.012,1.626);
          p.x+=s*u*(.11+.084*sin(phase));
          p.y-=u*(.57-.52*power)+.057*u*cos(phase);
          p.z+=u*(.16+.57*power+.03*s);
          p+=vec3(cos(phase*.38),sin(phase*.38),0.)*position.x*.046*(1.-.57*u);
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying vec2 st;
        void main(){
          vec3 tone=mix(vec3(.48,.009,.017),vec3(1.,.076,.034),st.x);
          gl_FragColor=vec4(mix(tone,vec3(1.42,.66,.14),max(step(.41,abs(st.x-.5)),.82*step(st.y,.13))),1.);
        }`})));
  }
}

// Advect a pair of silk wakes along a short history of real world positions.
// Separate thin side filaments catch the light where the ribbons curl.
function wakes(scene,uniforms,mobile){
  const segments=mobile?39:64, strands=mobile?6:10;
  const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array((segments+1)*strands*6),3);
  const params=[],ids=[];
  for(let j=0;j<strands;j++)for(let i=0;i<=segments;i++){
    const a=(j*(segments+1)+i)*2,u=i/segments;
    params.push(u,-1,j>>1,u,1,j>>1);
    if(i<segments)ids.push(a,a+1,a+2,a+1,a+3,a+2);
  }
  geo.setIndex(ids);geo.setAttribute('position',p);p.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('param',new T.Float32BufferAttribute(params,3));
  const mesh=effect(scene,geo,new T.ShaderMaterial({...glowBase,uniforms,
    vertexShader:`attribute vec3 param;varying vec3 st;varying float dist;
      void main(){st=param;dist=length(position-cameraPosition);
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time,charge,power,energy;varying vec3 st;varying float dist;
      void main(){
        float t=st.x,d=abs(st.y),i=st.z;
        float alpha=smoothstep(.0,.09,t)*(1.-smoothstep(.36,1.,t))*smoothstep(1.,2.72,dist);
        float core=exp(-d*d*119.),mist=pow(1.-d,2.);
        float ripple=.7+.28*sin(25.*t-time*8.+i*3.);
        vec3 jade=vec3(.13,1.33,1.09),gold=vec3(1.71,.79,.20);
        vec3 rgb=mix(jade,gold,mod(i,2.));
        float l=i<.5?.77:(i<1.5?.59:(i<2.5?.36:.46*charge));
        // Advect flame tongues down the actual path, including banks and dives.
        float life=t*119.-time*22.+i*2.791;
        float folds=sin(life*.47+st.y*2.8)+.48*sin(life+st.y*5.4)+.26*sin(life*2.34+st.y*9.7);
        float hot=charge*power*smoothstep(.015,.15,t)*(1.-smoothstep(.36,.91,t));
        float width=.48+.45*folds-.2*t;
        float tongue=(1.-smoothstep(width-.27,width+.28,d))*(.65+.33*cos(life*.36));
        vec3 blaze=mix(vec3(2.31,.12,.008),vec3(3.06,.79,.074),clamp(.67*(1.-d)+.36*folds,.0,1.));
        vec3 cold=vec3(.29,2.1,1.87);
        vec3 flame=mix(cold,blaze,step(.5,i));
        gl_FragColor=vec4(rgb*(mist*.43+core*.93)*ripple*(1.-.31*hot)+hot*flame*(tongue*.53+.14*mist),l*energy*alpha*(.52+.46*power+.34*charge));
      }`}));
  const history=[],spare=[];
  const forward=V(),right=V(),center=V();
  function update(t,pos,yaw,pitch,fly){
    mesh.visible=fly>.01;
    if(!mesh.visible||history.length&&history[0].p.distanceToSquared(pos)>64){
      while(history.length)spare.push(history.pop());
      if(!mesh.visible)return;
    }
    if(!history.length||history[0].t!==t){
      const obj=spare.pop()||{p:V()};obj.p.copy(pos);obj.t=t;history.unshift(obj);
    }
    while(history.length>2&&(t-history[history.length-2].t>.49||history.length>125))spare.push(history.pop());
    right.set(cos(yaw),0,-sin(yaw));forward.set(sin(yaw),0,cos(yaw));
    const velocity=uniforms.power.value;
    let idx=0;
    for(let i=0;i<=segments;i++){
      const f=i/segments,age=f*(.43-.11*velocity+.042*uniforms.charge.value),at=t-age;
      while(idx<history.length-2&&history[idx+1].t>at)idx++;
      const a=history[idx],b=history[idx+1]||a;
      center.copy(a.p).lerp(b.p,sat((a.t-at)/max(.00001,a.t-b.t)));
      center.addScaledVector(forward,f*(1.51+.4*(1-velocity))-.73*(1-f));
      center.y-=.07+.16*f+.11*sin(pitch)*f;
      for(let j=0;j<strands;j++){
        const k=j>>1,side=j%2?1:-1;
        const phase=f*(7.3+1.48*k)+velocity*3.8*(1-exp(-9*f))-t*(2.47+.31*k)+k*.88+side*.68;
        const spread=(f+.12*velocity*sin(min(PI,f*6.42)))*(1.43+velocity*.56)*(.65+.48*sin(phase));
        const shift=side*(.124+.042*k+.59*spread+.05*sin(t*3+k)+.14*f*k);
        const h=f*(.25+.116*k)*sin(phase+1.56)+.05*cos(phase+.94);
        const radius=(k===0?.268:k===1?.136:.069)*(1-.6*f)*(.68+velocity*.51)*(1+uniforms.charge.value*(k===0?.19:1.69));
        const offset=2*(j*(segments+1)+i);
        for(let edge=0;edge<2;edge++){
          const d=radius*(edge*2-1),x=shift+d*cos(phase*.24);
          p.setXYZ(offset+edge,center.x+right.x*x,center.y+h+d*sin(phase*.24),center.z+right.z*x);
        }
      }
    }
    p.needsUpdate=true;
  }
  update.reset=()=>{
    while(history.length)spare.push(history.pop());
    mesh.visible=false;
  };
  return update;
}

function sparks(root,uniforms,random,mobile){
  const geometry=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(1,1);
  geometry.index=plane.index;geometry.attributes={...plane.attributes};
  geometry.instanceCount=mobile?126:268;
  const seeds=Float32Array.from({length:geometry.instanceCount*4},random);
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
  effect(root,geometry,new T.ShaderMaterial({...glowBase,uniforms,
    vertexShader:`attribute vec4 seed;uniform float time,power,charge,flow,fp;varying vec2 st;varying float warm,alpha,ember;
      void main(){
        float a=6.2831853*seed.y;
        float t=fract(seed.x+time*(.29+.5*seed.z)+flow*(.39+.28*seed.w));
        vec3 p;float size=.016+.079*seed.w*seed.w;
        float wind=step(.8,seed.z);
        ember=step(.35,seed.z)*(1.-wind)*charge;
        if(wind>.5){
          float r=1.42+1.91*seed.w;
          p=vec3(sin(a)*r,cos(a)*r*.68+.66,-6.7+10.2*t);
        }else{
          float r=(.14+t*.91)*(.54+seed.w);
          p=vec3(r*sin(a+3.2*t),r*.55*cos(a+3.2*t)+t*.58-.1,-1.62+t*(3.82+4.55*power));
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        alpha=sin(t*3.141592)*smoothstep(.52,1.8,length(mv.xyz))*
          mix(1.,power*(.22+.61*charge),wind)*mix(1.,.54,fp);
        warm=seed.y;st=uv*2.-1.;
        if(wind>.5){
          mv.xyz+=mat3(modelViewMatrix)*vec3(0.,0.,position.y*(.29+1.83*power));
          mv.xy+=normalize(mv.yx*vec2(1.,-1.)+.0001)*position.x*.018;
        }else{
          mv.xy+=position.xy*size*(1.+.26*charge);
          mv.xyz+=mat3(modelViewMatrix)*vec3(position.y*(p.x*.12),position.y*.06,position.y*(.15+.67*seed.y))*ember;
        }
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`varying vec2 st;varying float warm,alpha,ember;
      void main(){float r=length(st);float star=exp(-r*r*7.)+.42*exp(-abs(st.x*st.y)*42.)*(1.-smoothstep(.15,1.,r));
        gl_FragColor=vec4(mix(vec3(2.4,1.29,.34),vec3(.45,2.18,1.97),step(.47,warm)),alpha*star);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(3.1,.59,.071),ember);gl_FragColor.a*=1.+ember*.71;}`}));
}

// Brief expanding bow shock, fixed to the world once the blade cuts through it.
function sonicWake(scene){
  const opacity={value:0},facing=V();
  const m=effect(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({...glowBase,uniforms:{opacity},
    vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform float opacity;
    void main(){
      float a=atan(st.y,st.x),r=length(st);
      float d=r-.81+.011*sin(17.*a)+.016*cos(a*7.);
      float shimmer=.57+.3*sin(a*11.+r*7.)+.13*cos(a*27.);
      float inner=exp(-abs(d)*17.)*.45+exp(-abs(d)*123.);
      float outer=exp(-abs(d-.078)*185.)*.56;
      gl_FragColor=vec4(vec3(.48,1.16,1.02),opacity*shimmer*(inner+outer));
    }`}));
  let triggered=false,start=-20;
  m.visible=false;
  function burst(t,p,yaw,pitch,on,first) {
    if(on&&!triggered&&t-start>.6) {
      m.rotation.set(pitch,yaw,0,'YXZ');
      m.position.copy(p).add(facing.set(0,0,-5).applyQuaternion(m.quaternion));
      m.position.y+=1.1;
      start=t;
    }
    triggered=on;
    const u=sat((t-start)/.38);
    m.visible=u<1;
    if(m.visible){
      m.scale.setScalar(.53+6.8*(1-(1-u)**2));
      opacity.value=(first?.4:.74)*(1-u)*sin(PI*Math.sqrt(u));
    }
  }
  burst.reset=()=>{triggered=false;start=-20;m.visible=false};
  return burst;
}

export function makeSword(scene,api){
  const group=new T.Group(),sword=new T.Group();
  group.name='沧溟 · 御剑';group.add(sword);scene.add(group);
  const uniforms={time:{value:0},energy:{value:0},charge:{value:0},power:{value:0},fp:{value:0},flow:{value:0}};
  forge(sword,uniforms);
  const wake=wakes(scene,uniforms,api.mobile);
  const burst=sonicWake(scene,uniforms);
  sparks(group,uniforms,api.rng,api.mobile);
  const halo=effect(sword,new T.PlaneGeometry(1.78,4.83),new T.ShaderMaterial({...glowBase,uniforms,
    vertexShader:`varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;uniform float time,charge;
      void main(){
        float x=abs(st.x),y=st.y;
        float l=exp(-x*x*11.)*(1.-smoothstep(.43,1.,abs(y)));
        float gleam=exp(-pow(abs(x-.17-.036*sin(y*8.+time*2.))*34.,2.))*(1.-smoothstep(.4,.73,abs(y)));
        gl_FragColor=vec4(vec3(.081,1.17,.956),l*(.164+.18*charge)+gleam*.21);
      }`}));
  halo.rotation.x=-PI/2;halo.position.y=-.016;
  const glyphs=inscriptions(true);
  function sigil(parent,tint){
    const m=effect(parent,new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({...glowBase,map:glyphs,color:tint,fog:false}));
    m.rotation.order='YXZ';m.rotation.x=-PI/2;return m;
  }
  const near=sigil(group,new T.Color(.78,2.05,1.69));
  const launch=sigil(scene,new T.Color(1.97,1.53,.61)),echo=sigil(scene,new T.Color(.36,1.91,1.72));
  group.visible=launch.visible=echo.visible=false;
  let previous=0,start=-10,descending=false,lastTime=-10;
  function update(t,dt,position,yaw,pitch,speed,fly,boost,first){
    const active=fly>.01;
    if(active&&(previous<=.01||descending&&fly>previous)){
      start=t;launch.position.copy(position);launch.position.y+=.069;
    }
    if(fly!==previous)descending=fly<previous;
    previous=fly;
    const f=sat((t-start)/1.73);
    launch.visible=echo.visible=f<1&&active;
    if(launch.visible){
      const k=1-pow(1-f,3);
      launch.rotation.y=t*.52;launch.scale.setScalar(.34+7*k);
      echo.position.copy(position);echo.position.y-=.072+f*.66;
      echo.rotation.y=-t*.39;echo.scale.setScalar(.32+4.26*k);
      launch.material.opacity=sin(PI*pow(f,.55))*(first?.48:.92);
      echo.material.opacity=launch.material.opacity*.68;
    }
    group.visible=active;
    uniforms.time.value=t;uniforms.energy.value=fly;uniforms.fp.value=first?1:0;
    if(t===lastTime)dt=0;lastTime=t;
    uniforms.power.value=sat(speed/57);uniforms.flow.value+=dt*speed*.096;
    burst(t,position,yaw,pitch,active&&boost&&speed>31,first);
    uniforms.charge.value+=((boost?1:0)-uniforms.charge.value)*(1-exp(-dt*6));
    wake(t,position,yaw,pitch,fly);
    if(!active)return;
    group.position.copy(position);group.position.y-=.054;
    group.rotation.y=yaw;group.scale.setScalar(1-pow(1-fly,3));
    sword.rotation.x=.031*sin(pitch)*uniforms.power.value;
    near.position.y=-.081;
    near.rotation.y=-t*.66;near.scale.setScalar(1.25+.26*cos(t*1.27)+.46*uniforms.charge.value);
    near.material.opacity=(.39-.25*uniforms.power.value)*(.73+.17*sin(t*2.3))*(first?.56:1);
  }
  function reset(){
    previous=0;start=lastTime=-100;descending=false;
    wake.reset();
    group.visible=launch.visible=echo.visible=false;
    uniforms.flow.value=uniforms.charge.value=uniforms.power.value=0;
    burst.reset();
  }
  return {root:group,update,reset};
}
