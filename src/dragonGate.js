import * as T from 'three'
import {scans} from './scans'
import {grove,gateOrigin} from './longmenMesh'
import {carpBody} from './pelagic'
const {sin,cos,PI,abs,hypot}=Math,tau=PI*2
const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const here=new T.Vector3()
const center=gateOrigin.clone().add(new T.Vector3(0,10,-18))
const portal=gateOrigin.clone().add(new T.Vector3(0,4,4))
const chimeAt=gateOrigin.clone().add(new T.Vector3(26.5,11.4,31.5))

// Three actual curtains. Strewn filaments tumble faster near the base. A
// disturbance travels up the nearest one when the player crosses the water.
function curtains(root,water,uni,small){
 const m=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,
   vertexShader:`uniform float clockSea,awake,part,waterTime;
   uniform vec3 visitor;
   varying vec3 world;varying vec2 st;varying float veil;
   void main(){
      vec3 pt=position;
      float t=waterTime,f=1.-uv.y;
      veil=float(gl_InstanceID==2);
      float wave=sin(pt.x*13.+f*4.-t*2.)+.63*sin(pt.x*34.-t*3.8+f*6.2);
      pt.x+=.009*wave*f;
      vec4 local=instanceMatrix*vec4(pt,1.);
      local.z+=.25*wave*(.19+f*f)+sin(t+pt.x*4.)*.06;
      vec3 delta=local.xyz-visitor;
      float open=veil*part*exp(-.19*dot(delta.zy,delta.zy));
      local.z-=open*.68;
      local.x+=.83*open*sign(delta.x)*exp(-.43*abs(delta.x));
      world=local.xyz;
      st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*local;
   }`,
   fragmentShader:`uniform sampler2D foam;uniform float clockSea,awake,part,ascension,eclipse,returning,waterTime;
   uniform vec3 visitor;
   varying vec2 st;varying vec3 world;varying float veil;
   void main(){
     float t=waterTime,f=1.-st.y,x=st.x;
     float fall=sqrt(f+.02);
     float breadth=.42+veil*.65;
     vec2 uv=vec2(x*breadth,fall*.37-t*.18);
     vec4 f0=texture2D(foam,vec2(x*breadth*.46,st.y*.025+t*.013));
     vec4 f1=texture2D(foam,uv*vec2(1.93,.79)+.034*f0.bg);
     vec4 f2=texture2D(foam,uv*vec2(5.6,1.9)+f1.gb*.032-vec2(0.,t*.081));
     vec4 f3=texture2D(foam,uv*vec2(13.,2.6)+f1.gb*.06);
     float air=smoothstep(.46,.93,f1.g*.55+f2.g*.43+.19*f3.a);
     float fine=pow(max(0.,f3.g*.55+f2.g*.57),4.);
     float edge=1.-smoothstep(.29,.53,abs(x-.5)+.2*(.48-f0.g));
     float front=mix(smoothstep(0.,.28,st.y),1.,veil);
     float spark=pow(f2.a,6.)*smoothstep(.57,.85,f3.g);
     float water=edge*front*clamp(.26+.67*f0.g+.15*air+.23*f1.g,0.,.93);
     float slot=1.-smoothstep(.01,.23,abs(st.x-.5)+.065*f2.g);
     float neck=length((world-visitor)*vec3(.61,.47,.89));
     float hold=max(awake*slot,part*(1.-smoothstep(.4,1.72,neck)));
     water*=1.-.94*veil*hold;
     vec3 col=mix(vec3(.032,.223,.284),vec3(.47,.903,.88),clamp(.74*air+.60*fine+.16*f1.g,0.,1.));
     col+=vec3(.81,1.,1.)*(fine*.24+spark+.29*smoothstep(.85,1.,f));
     vec3 current=mix(vec3(.022,.171,.288),vec3(.055,.63,.916),.67*air+.45*fine);
     // Separate strands travel at different phases. Keep the upward
     // material motion legible across a wide fall without bright zigzags.
     float eddy=7.5*f0.r+5.7*f1.b+4.*f2.g+2.1*sin(31.*x+3.*fall+t*.57);
     float rising=pow(max(0.,.5+.5*sin(52.*fall-16.8*t+eddy)),5.);
     float thread=smoothstep(.49,.84,.41*f3.g+.36*f2.a+.44*f1.g);
     current+=vec3(1.,.64,.26)*((.062+.43*thread+.31*fine)*rising+spark+.39*pow(f2.r,4.));
     col=mix(col,current,returning);
     col*=1.-.46*max(ascension,eclipse);
     gl_FragColor=vec4(col,water);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`})
 const g=new T.PlaneGeometry(1,1,small?18:40,small?21:52)
 const o=new T.InstancedMesh(g,m,water.length)
 const mat=new T.Matrix4()
 water.forEach(({x,y,z,w,h},i)=>{mat.makeScale(w,h,1);mat.setPosition(x,y,z);o.setMatrixAt(i,mat)})
 o.renderOrder=2;o.name='飞练 · 水帘';o.computeBoundingSphere();root.add(o)
 const pool=new T.Mesh(new T.PlaneGeometry(23.2,30,1,1),new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,uniforms:uni,
   vertexShader:`varying vec2 at;void main(){at=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D foam;uniform float clockSea,awake;
     varying vec2 at;
     void main(){
       vec2 q=vec2(at.x,at.y-7.);
       vec4 r=texture2D(foam,q*.043+clockSea*vec2(.012,.029));
       vec4 k=texture2D(foam,q*.143+r.gb*.31-clockSea*.025);
       float dist=abs(q.y+19.)+.26*k.g;
       float spray=(1.-smoothstep(.26,2.73,dist))*(1.-smoothstep(5.,8.,abs(q.x)));
       float ripple=pow(.5+.5*cos(length(q)*6.8-clockSea*4.5+r.a*1.3),8.);
       vec3 c=mix(vec3(.025,.19,.2),vec3(.06,.53,.42),k.g);
       c+=vec3(.4,.83,1.)*(.14*ripple+pow(r.a,7.)*.4+spray*.45);
       c+=vec3(.91,.36,.077)*awake*ripple;
       gl_FragColor=vec4(c,.79+.1*r.g);
     }`}))
 pool.rotation.x=-PI/2;pool.position.set(0,1.923,-11);pool.name='碧潭';root.add(pool)
}
function incense(root,uni,lights,small){
 const a=[],centers=[],g=new T.BufferGeometry()
 // Sparsely sampled lantern glow, droplets, molten pollen, then dragon wisps.
 const count=small?255:737
 for(const [x,y,z,s] of lights){a.push(0,0,0,s);centers.push(x,y,z)}
 for(let i=0;i<count;i++){
   const n=(i*.6713)%1,u=(i*.754877667)%1,j=i%5
   a.push(j<2?1:j<4?2:3,n,u,(i*.30478)%1)
   centers.push(0,0,0)
 }
 g.setAttribute('spec',new T.Float32BufferAttribute(a,4))
 g.setAttribute('position',new T.Float32BufferAttribute(centers,3))
 const material=new T.ShaderMaterial({...add,uniforms:uni,
   vertexShader:`uniform float clockSea,awake,part,scaleGate,returning,waterTime;uniform vec3 visitor;
    attribute vec4 spec;varying vec4 glow;varying float halo;
    void main(){
      float t=clockSea,u=spec.y,v=spec.z,c=spec.w;
      float radius=c*.75;
      vec3 p=position;
      halo=0.;
      glow=vec4(1.,.38,.085,.39);
      if(spec.x<.5){halo=1.;radius=c*1.58;glow.a*=.93+.07*cos(t*4.+dot(position,vec3(2.4)));}
      else if(spec.x<1.5){
        float k=fract(u+waterTime*.69);
        p=vec3((v-.5)*12.,2.22+(c+.41)*k*(1.-k)*5.2,4.+(sin(u*311.21)*.68+cos(v*176.)*k)*1.5);
        p.x+=sin(k+c*56.)*.76;
        glow=vec4(.4,1.,1.,.31*(1.-k));
        p.y+=returning*k*16.;
        glow=mix(glow,vec4(1.5,.83,.24,1.-k),returning);
        radius=.092+.52*c;
        halo=step(.57,c);
        if(part>.0)p.z+=part*k*1.84*sin(66.*v);
      }else if(spec.x<2.5){
        float k=fract(u+t*(.036+.018*v));
        p=vec3(6.9*sin(88.*u+t*.31)+v,k*18.,-7.+cos(u*34.)*25.+4.*sin(t*.1+v));
        radius=.081+.082*c;
        glow=vec4(mix(vec3(.28,1.,.95),vec3(1.,.53,.17),v),sin(3.14*k)*(.28+.6*v));
      }else{
        float k=fract(u+t*.141);
        float r=3.6+3.68*sin(k*3.14159)+.51*v;
        float theta=k*12.57+v*4.32-t*1.5;
        p=vec3(cos(theta)*r,3.64+19.*k,-18.+r*sin(theta));
        radius=.093+c*.22;glow=vec4(1.6,.61,.145,awake*sin(k*3.14));
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(radius*scaleGate/max(.17,-mv.z),1.,192.);
      gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`varying vec4 glow;varying float halo;
    void main(){float d=length(gl_PointCoord-.5)*2.;
      float m=pow(max(0.,1.-d),2.);
      float a=mix(.26*m+exp(-12.*d*d),m*m*1.52,halo);
      gl_FragColor=vec4(glow.rgb,glow.a*a);
    }`})
 const points=new T.Points(g,material)
 points.name='飞珠与流萤';points.frustumCulled=false;points.renderOrder=4
 points.onBeforeRender=renderer=>uni.scaleGate.value=renderer.domElement.height*1.02
 root.add(points)
}
// A small inverted sea, inside the pearl. Fresnel and apparent depth follow
// the viewing ray, while the swirls are anchored to the object in 3D.
function seaPearl(orb,uni){
 orb.material=new T.ShaderMaterial({uniforms:uni,
  vertexShader:`varying vec3 unitN,albedo,eyeRay;void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    unitN=normalMatrix*normal;albedo=normalize(position);eyeRay=-p.xyz;
    gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`uniform float awake,clockSea;uniform sampler2D foam;
    varying vec3 unitN,albedo,eyeRay;
    void main(){
     vec3 n=normalize(unitN),v=normalize(eyeRay),q=normalize(albedo);
     float facing=clamp(dot(n,v),0.,1.),t=clockSea*.068;
     vec2 uv=vec2(q.x+q.z*.36,q.y+q.z*.32)*.37;
     vec3 swirl=texture2D(foam,uv+vec2(t*.57,-t*.33)).rgb;
     vec3 wave=texture2D(foam,uv*2.32+swirl.gr*.36+t*vec2(-.61,.75)).rgb;
     float line=pow(1.-abs(fract(7.*wave.g+4.*swirl.g)*2.-1.),7.);
     float sparkle=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.46,.61,.72)))),48.);
     float corona=pow(1.-facing,2.);
     float core=pow(facing,8.)*(.34+wave.r)+.56*corona;
     vec3 cool=vec3(.005,.041,.068)+vec3(.009,.35,.419)*(.11+.73*swirl.g+.6*wave.r);
     vec3 warm=vec3(.17,.019,.002)+vec3(.87,.26,.036)*(.07+.5*swirl.g+.71*wave.r);
     vec3 ink=mix(cool,warm,awake)+mix(vec3(.06,.61,.8),vec3(1.,.4,.08),awake)*core;
     ink+=vec3(.38,.86,.96)*line*.32+1.7*sparkle+pow(corona,2.)*vec3(.74,.93,1.);
     gl_FragColor=vec4(ink,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`})
}
function respondDragon(dragon,heart,uni,small){
 // The lower coils are anchored; the head, mane and floating pearl turn as one.
 const m=dragon.material,awake=uni.awake
 m.customProgramCacheKey=()=> 'loong-veil-17'
 m.roughness=.85;m.normalScale.set(.67,.67);m.metalness=.23
 m.onBeforeCompile=function(s){
   s.uniforms.wakeLoong=awake;s.uniforms.breath=uni.clockSea;s.uniforms.etchLoong={value:scans.bronze.map}
   s.uniforms.loongSkin={value:scans.dawnscale}
   s.vertexShader='uniform float wakeLoong,breath;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     float hi=smoothstep(.12,1.04,position.y);
     float a=hi*(wakeLoong*(-.961+.058*sin(breath*1.54))+.024*sin(breath*.91));
     mat2 twist=mat2(cos(a),sin(a),-sin(a),cos(a));
     float nod=(.058+wakeLoong*(.633+.052*sin(breath*1.61)))*smoothstep(.805,1.128,position.y);
     mat2 incline=mat2(cos(nod),sin(nod),-sin(nod),cos(nod));
     objectNormal.xz=twist*objectNormal.xz;
     objectNormal.yz=incline*objectNormal.yz;
   `).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     transformed.xz=twist*position.xz;
     transformed.yz=incline*(transformed.yz-vec2(1.054,.023))+vec2(1.054,.023);
     float bow=smoothstep(.203,1.022,position.y)*wakeLoong;
     transformed.y+=hi*.009*sin(breath*1.42)-.189*bow;
     transformed.z+=.027*bow;
   `)
   s.fragmentShader='uniform sampler2D etchLoong,loongSkin;uniform float wakeLoong,breath;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 pigment=diffuseColor.rgb;
     float val=dot(pigment,vec3(.34,.58,.08));
     vec3 gild=texture2D(etchLoong,vMapUv*11.).rgb;
     float white=smoothstep(.03,.44,min(pigment.r,min(pigment.b,pigment.g)));
     vec3 bronze=vec3(.52,.34,.147)*(val+.42*max(0.,pigment.r-pigment.b));
     vec2 tile=vMapUv*vec2(243.,220.);
     tile.x+=.5*mod(floor(tile.y),2.);
     vec2 scale=fract(tile)-.5;
     float ridge=abs(length(vec2(scale.x*.99,scale.y*.72-.21))-.457);
     float fillet=1.-smoothstep(.011,.071,ridge);
     float sharp=1.-smoothstep(.30,.64,length(fwidth(tile)));
     float pattern=fillet*sharp*(1.-white);
     diffuseColor.rgb=mix(mix(bronze*1.02,pigment*1.17,wakeLoong),vec3(.57,.77,.79)*val,white)*(.86+.36*gild);
     vec4 scales=texture2D(loongSkin,vMapUv*vec2(8.45,-8.45));
     float dermis=smoothstep(.024,.19,pigment.r-pigment.g*1.22)*(1.-white);
     float undercoat=smoothstep(.18,.48,pigment.g)*(1.-white);
     float etching=clamp((scales.b-.47)*1.46+(scales.a-.38)*.55,-.7,.56);
     diffuseColor.rgb*=1.+(etching-.151)*dermis*(1.-undercoat);
     diffuseColor.rgb+=vec3(.061,.029,.007)*pattern+vec3(.086,.03,.014)*dermis*max(0.,etching);

   `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec2 grain=(scales.rg*2.-1.)*vec2(.5,-.5)*dermis;
     normal=normalize(normal+tbn[0]*grain.x+tbn[1]*grain.y);
   `).replace('#include <opaque_fragment>',`
     float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
     outgoingLight+=vec3(1.,.32,.053)*(.13+.63*wakeLoong)*rim;
     vec3 back=normalize(vec3(-.6,.3,.81));
     float key=.24+.71*max(0.,dot(normal,back))+.16*max(0.,normal.y);
     outgoingLight+=key*diffuseColor.rgb*vec3(.99,.88,.65);
     outgoingLight+=wakeLoong*(.23+.088*sin(breath*1.45))*diffuseColor.rgb;
     outgoingLight+=vec3(.86,.39,.086)*rim*(.05+pattern*.62);
     outgoingLight=outgoingLight/(1.+(.296+.19*undercoat)*outgoingLight);
     #include <opaque_fragment>
   `)
 }
 const helix=new T.ShaderMaterial({...add,uniforms:uni,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`varying vec2 st;uniform float clockSea;
    void main(){
      st=uv;float a=uv.x*10.39+float(gl_InstanceID)*2.0944-clockSea*1.45;
      float r=4.84+1.82*sin(uv.x*3.14159)+1.3*(uv.y-.5);
      vec3 p=vec3(cos(a)*r,3.7+uv.x*17.+.42*cos(a),-18.+sin(a)*r);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec2 st;uniform sampler2D foam;uniform float awake,clockSea;
    void main(){
      vec2 q=st;
      float edge=abs(q.y-.5)*2.;
      float a=sin(q.x*3.14159)*awake;
      float w=texture2D(foam,q*vec2(1.,.04)+vec2(-clockSea*.46,.13)).g;
      vec3 col=vec3(1.53,.58,.105)*(.069+.86*exp(-edge*12.)+.42*exp(-abs(edge-.53)*44.));
      col+=vec3(1.,.76,.31)*exp(-edge*40.);
      gl_FragColor=vec4(col,max(0.,a)*(.21+w)*max(0.,1.-edge));
    }`})
 const stream=new T.InstancedMesh(new T.PlaneGeometry(1,1,small?68:128,1),helix,3)
 stream.frustumCulled=false;stream.name='烛照 · 回流';heart.add(stream)
 const lens=new T.Mesh(new T.SphereGeometry(.7,32,18),new T.ShaderMaterial({...add,uniforms:uni,side:T.BackSide,
   vertexShader:`varying vec3 N,v;
   void main(){N=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec3 N,v;uniform float awake;void main(){
     float l=abs(dot(normalize(N),normalize(v)));
     gl_FragColor=vec4(mix(vec3(.12,1.,.71),vec3(1.,.46,.061),awake),.31*pow(l,1.7));
   }`}))
 heart.add(lens)
 return(point)=>{stream.visible=awake.value>.015;lens.position.copy(point)}
}
// A chime calls a school out of the pavilion. It wheels around the bell,
// follows the stair down and rises through the arch against the current.
function upstream(parent,uni,small){
 const inlet=[]
 for(let j=0;j<(small?62:136);j++)inlet.push((j*.7548776)%1,(j*.641085)%1,(j*.381966)%1,j%4)
 const school=carpBody(small)({inlet},uni,`
   attribute vec4 part,inlet;
   uniform float clockSea,returning,chimeAge;
   uniform vec3 visitor;
   varying vec4 ink,fin;
   vec3 follow(float t,float w,float phase){
     float wave=clockSea*2.17+phase;
     vec3 bed=vec3(26.50,11.16,31.5);
     float a=t*21.+phase;
     float r=.64+1.18*w;
     vec3 swirl=bed+vec3(cos(a)*r,.47*sin(phase+.74*a),sin(a)*r);
     float k=smoothstep(.19,.715,t);
     vec3 destination=vec3(3.84*cos(phase),5.77+w*3.21,12.64+2.*sin(phase));
     vec3 ribbon=mix(bed,destination,k);
     ribbon.y+=sin(3.142*k)*(1.06+3.46*w);
     ribbon.z+=7.21*sin(k*3.14)+.48*sin(phase+wave*.71);
     vec3 p=mix(swirl,ribbon,smoothstep(.135,.398,t));
     float up=smoothstep(.673,1.047,t);
     float arc=up*5.22;
     p+=vec3(2.1*cos(phase+arc),22.*up,2.1*sin(phase+arc))*smoothstep(.635,.784,t);
     // Steer around the traveller's head and shoulders. Evaluate on
     // neighbouring samples too, so the fins follow the new tangent.
     vec3 fromHead=p-visitor;
     float steer=1.-smoothstep(.12,1.26,length(fromHead*vec3(1.,.68,1.)));
     return p+steer*normalize(fromHead+vec3(.003,.018,.004))*.82;
   }
   void main(){
     float phase=inlet.z*6.283185,time=chimeAge-inlet.x*3.34;
     float t=fract(max(time,0.)*(.114+.033*inlet.y));
     vec3 origin=follow(t,inlet.y,phase);
     vec3 front=normalize(follow(t+.002,inlet.y,phase)-follow(t-.002,inlet.y,phase)+vec3(.00001,0.,0.));
     vec3 side=normalize(cross(front,vec3(0.,1.,0.)));
     vec3 axis=cross(side,front);
     vec3 toEye=cameraPosition-(modelMatrix*vec4(origin,1.)).xyz;
     float clearance=smoothstep(.75,1.96,length(toEye))*smoothstep(.47,.82,distance(visitor,origin));
     float life=returning*smoothstep(.0,.091,t)*(1.-smoothstep(.891,1.,t))*clearance;
     float flicker=sin(clockSea*9.1+phase+position.z*8.7);
     float size=(.19+.38*inlet.y)*life*(.8+.77*smoothstep(.25,.59,t));
     vec3 p=origin+size*(side*(position.x+.093*flicker*smoothstep(-.09,.54,position.z))+axis*position.y-front*position.z);
     float gold=step(.89,inlet.w);
     float silver=abs(dot(side,normalize(toEye)));
     vec3 color=mix(vec3(.013,.47,.753),vec3(1.046,.275,.014),gold);
     color+=vec3(.428,.314,.19)*pow(silver,6.);
     fin=part;
     ink=vec4(color,life);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,`
   varying vec4 ink,fin;
   void main(){
     vec3 color=ink.rgb;float alpha=ink.a;
     if(fin.z<.5){
       float stripe=pow(1.-abs(fin.w),6.);
       float scale=abs(cos(93.*fin.x+sin(47.*fin.y))+cos(71.*fin.y));
       color*=.51-.327*fin.w+.24*stripe+.19*smoothstep(.9,1.63,scale);
       color+=vec3(.54,.463,.28)*stripe;
       color*=1.-.62*(1.-smoothstep(.013,.048,abs(fin.x-.276+fin.w*fin.w*.073)));
       vec2 eye=vec2(fin.x-.142,(fin.w-.219)*.154);
       float dotEye=length(eye);
       color=mix(color,vec3(1.26,.85,.24),1.-smoothstep(.039,.052,dotEye));
       color=mix(color,vec3(.009,.032,.03),1.-smoothstep(.022,.036,dotEye));
       color+=vec3(.91,.96,.92)*(1.-smoothstep(.002,.013,length(eye+vec2(.005,-.009))));
     }else{
       float ray=.72+.27*cos(51.*fin.y+4.*fin.x);
       color*=.39+.57*ray;
       alpha*=1.-.61*fin.x+.19*ray;
     }
     gl_FragColor=vec4(color,alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,{transparent:true,depthWrite:false})
 school.name='逆流 · 金鲤登天';parent.add(school)
 const echo=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...add,uniforms:uni,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`uniform float chimeAge;varying vec2 st;
     void main(){
       st=position.xy*2.;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*(1.34+chimeAge*10.61),0.,1.);
     }`,
   fragmentShader:`uniform float chimeAge;varying vec2 st;
     void main(){
       float t=chimeAge,r=length(st),a=atan(st.y,st.x);
       float edge=.75+r*.07+.013*sin(a*14.+t*3.);
       float ring=exp(-74.*abs(r-edge))+.38*exp(-81.*abs(r-edge+.13))+.23*exp(-61.*abs(r-edge+.37));
       float glyph=pow(max(0.,cos(a*48.+t)),7.)*exp(-19.*abs(r-edge+.067));
       float nearFade=smoothstep(.34,1.54,1./gl_FragCoord.w);
       float alpha=nearFade*(1.-smoothstep(.86,.998,r))*(1.-smoothstep(.27,2.3,t));
       gl_FragColor=vec4(vec3(1.,.67,.302)*(ring+glyph),alpha);
     }`}))
 echo.position.set(26.5,10.99,31.5);echo.rotation.x=-PI/2;echo.frustumCulled=false
 echo.name='听雨 · 回声';parent.add(echo)
 return ()=>{echo.visible=uni.chimeAge.value<2.3;school.visible=uni.returning.value>.008}
}
export function dragonGate(parent,api,env,world){
 const gate=new T.Group(),heart=new T.Group()
 gate.position.copy(gateOrigin);gate.name='龙门悬瀑';heart.name='伏龙殿'
 gate.add(heart);parent.add(gate)
 const uni={...env.fields,part:{value:0},awake:{value:0},visitor:{value:new T.Vector3()},scaleGate:{value:720}}
 uni.returning={value:0};uni.chimeAge={value:100};uni.waterTime={value:0}
 const {water,dragon,pearl,lights,detail,bell}=grove(gate,world,api,env,heart,uni)
 const summon=upstream(detail,uni,api.mobile)
 seaPearl(pearl,uni)
 curtains(gate,water,uni,api.mobile)
 incense(detail,uni,lights,api.mobile)
 const animate=respondDragon(dragon,heart,uni,api.mobile)
 let awake=false,splashed=false,last=-10,visited=false,reversed=false,struck=-64
 function update(t,dt,p,say,play){
   here.copy(p).sub(gateOrigin)
   const far=here.length()
   gate.visible=far<490
   if(!gate.visible)return
   heart.visible=detail.visible=far<(api.mobile?100:153)
   if(!heart.visible){splashed=false;return}
   const age=t-struck
   uni.chimeAge.value=age
   uni.returning.value+=((reversed?1:0)-uni.returning.value)*(1-Math.exp(-dt*3.87))
   uni.waterTime.value+=dt*(1.-2.15*uni.returning.value)
   bell.rotation.z=.122*Math.exp(-age*1.52)*sin(age*6.3)
   summon()
   const reach=hypot(here.z-4,here.y-2.45)
   const crossing=abs(here.x)<6.2&&reach<2.02
   if(crossing&&!splashed&&t-last>1.3){
     play('paddle',portal);last=t
     if(!visited&&here.z>=3.3){say('瀑后有光　循灯寻珠',2.6);visited=true}
   }
   splashed=crossing
   uni.visitor.value.copy(here);uni.visitor.value.y+=1.4
   uni.part.value+=((crossing?1:0)-uni.part.value)*(1-Math.exp(-dt*5.25))
   uni.awake.value+=((awake?1:0)-uni.awake.value)*(1-Math.exp(-dt*1.77))
   const flame=uni.awake.value
   pearl.position.y=4.12+sin(t*1.92)*.103+.62*flame
   dragon.position.y=3.65+flame*(.181+.142*sin(1.41*t));dragon.rotation.y=.10+.035*sin(t*.56)*flame
   animate(pearl.position)
   if(hypot(here.x-26.5,here.z-31.5,here.y-9.41)<3.65){
     return {label:reversed?'再鸣 · 落瀑':'鸣钟 · 逆瀑',action(){
       if(t-struck<.45)return
       reversed=!reversed;struck=t
       play('bell',chimeAt)
       if(reversed)play('fish',chimeAt)
       say(reversed?'回望龙门　金鲤逆水登天':'钟声渐息　飞瀑重落',3.3)
     }}
   }
   if(hypot(here.x-pearl.position.x,here.z-pearl.position.z,here.y-2.64)<4.3){
     return {label:awake?'归珠息龙':'叩珠唤龙',action(){
       awake=!awake
       play(awake?'roarCast':'chime',center)
       if(awake)play('dragon',center)
       say(awake?'珠光照夜　赤龙苏醒':'珠归玉座　水帘重落',3.1)
     }}
   }
 }
 return {update,where(p){return abs(p.y-464)<51&&hypot(p.x-115,p.z+152)<68},
   get status(){return {awake,visited,reversed,flow:uni.waterTime.value,school:uni.returning.value,crossing:splashed,light:uni.awake.value,shown:gate.visible,close:heart.visible}}}
}
