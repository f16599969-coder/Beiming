import * as T from 'three'

// A jump owns one breath. No refill on key repeats or after walking off a roof.
export function cloudStep(scene,play){
 const uniforms={age:{value:0},wind:{value:new T.Vector3()},strength:{value:0}}
 const g=new T.PlaneGeometry(1,1,56,1),bands=7
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:T.AdditiveBlending,
  vertexShader:`
   uniform float age,strength;uniform vec3 wind;
   varying vec2 v;varying float fire;
   void main(){
    v=uv;float i=float(gl_InstanceID),k=uv.x,w=uv.y-.5;
    float t=age*4.1+6.283185*(i/7.);
    float a=t-5.9*k, radius=.22+.33*k+.09*cos(i*6.+age*2.);
    float speed=length(wind);
    vec3 side=vec3(cos(a),0.,sin(a));
    vec3 p=radius*side-.19*k*k*wind;
    p.y+=.08+.12*sin(a+age)-.45*k*k+.08*sin(a*2.)+.12*speed*k;
    p+=(.073+w*.02)*w*(vec3(0.,1.,0.)+side*.76)*(1.+sin(k*3.14)*1.45);
    fire=mod(i,3.)<.5?1.:0.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`uniform float strength,age;varying vec2 v;varying float fire;
   void main(){
     float q=abs(v.y-.5)*2.;
     float crest=sin(v.x*3.14159);
     float alpha=max(0.,.43+strength*.41)*strength*pow(max(0.,crest),.72);
     vec3 c=mix(vec3(.17,1.85,2.57),vec3(2.9,1.38,.35),fire);
     gl_FragColor=vec4(c*(.15*pow(1.-q,2.)+1.13*exp(-q*5.)),alpha);
   }`})
 const ribbons=new T.InstancedMesh(g,mat,bands)
 ribbons.name='踏云 · 飞绡';ribbons.frustumCulled=false;ribbons.visible=false;scene.add(ribbons)
 const N=96,pts=new T.BufferGeometry(),seeds=new Float32Array(N*3)
 for(let i=0;i<N*3;i++)seeds[i]=(i*.6180339887*.27+i*i*.00313)%1
 pts.setAttribute('position',new T.BufferAttribute(seeds,3))
 const spark=new T.Points(pts,new T.ShaderMaterial({...{uniforms},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform vec3 wind;uniform float age,strength;varying float hot;
  void main(){
    float u=fract(age*(.59+.52*position.x)+position.y),a=6.283*position.z+2.*u;
    vec3 p=vec3(cos(a),0.,sin(a))*(.21+u*position.x*.93)-wind*u*u*.32;
    p.y+=u*(position.y*1.8-.95)+.08;
    vec4 q=modelViewMatrix*vec4(p,1.);
    hot=strength*sin(3.14159*u);
    gl_Position=projectionMatrix*q;gl_PointSize=clamp((20.+position.z*37.)*hot/max(1.,-q.z),1.,17.);
  }`,fragmentShader:`varying float hot;void main(){
    vec2 d=abs(gl_PointCoord-.5);
    gl_FragColor=vec4(2.1,2.32,1.06,hot*pow(max(0.,1.-(d.x+d.y)*1.96),2.));
  }`}))
 spark.frustumCulled=false;ribbons.add(spark)
 let start=-10,energy=0,active=false,voice=false
 function cancel(){start=-10;active=false}
 function reset(){cancel();energy=0;ribbons.visible=false}
 return {cancel,reset,get lift(){return active},get blend(){return energy},
   launch(t){start=t;voice=false},
   step(t,dt,pressed){
    const age=t-start
    if(!pressed||age>=2.05)cancel()
    active=start>=0&&age>=.21
    if(active&&!voice){play('stepWind');voice=true}
    energy+=((active?Math.min(1,(2.05-age)*4):0)-energy)*(1-Math.exp(-dt*13))
   },
   rise(t,dt,vy){return active?vy+(Math.max(-.45,4.6-(t-start)*2.8)-vy)*(1-Math.exp(-dt*7)):Math.max(-22,vy-20*dt)},
   show(t,p,v,y){
    ribbons.visible=energy>.012
    if(!ribbons.visible)return
    ribbons.position.copy(p);uniforms.age.value=t;uniforms.strength.value=energy
    uniforms.wind.value.set(v.x,y*.71,v.z)
   }}
}
