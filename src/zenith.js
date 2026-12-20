// Above the upper waterline, the same sun lights a suspended observatory.
// A distant pearl moon has a shaded limb and a tilted ring with a real
// front/back occultation test. No external panorama or skybox is needed.
// Project the same cloud banks onto the horizon, the sea and the far reef.
// Rays are independent of camera orientation and meet the same world layer.
export const shroud=`
vec3 astralClouds(vec3 ray){
  float h=clamp(cameraPosition.y-282.,12.,836.);
  float t=clockSea*.0017;
  float nightMix=clamp(ascension+eclipse,0.,1.);
  float away=smoothstep(.012,.29,-ray.y);
  vec2 xz=ray.xz*h/max(.053,-ray.y+.017)+cameraPosition.xz;
  vec2 field=xz*vec2(.00081,.00143)+vec2(t,0.);
  vec4 bank=texture2D(foam,field);
  vec4 roll=texture2D(foam,field*2.73+bank.bg*.17-vec2(t*.67,.0));
  vec4 fine=texture2D(foam,field*9.13+roll.gb*.115+vec2(.0,t*.73));
  float curve=.54*bank.g+.34*roll.g+.12*fine.g;
  float swell=smoothstep(.195,.779,curve);
  float glint=pow(max(0.,1.-abs(curve-.546)*9.7),2.85);
  float light=max(0.,dot(normalize(vec3(ray.x,.13,ray.z)),sunDir));
  vec3 dawn=mix(vec3(.307,.238,.335),vec3(.962,.647,.447),swell);
  dawn+=vec3(1.06,.49,.198)*pow(light,7.)*(.32+swell+glint);
  dawn+=vec3(.326,.232,.139)*glint*(.35+fine.g);
  vec3 moon=mix(vec3(.007,.025,.077),vec3(.088,.213,.323),swell);
  moon+=glint*vec3(.072,.175,.211);
  vec3 air=mix(vec3(.53,.32,.295)+pow(light,4.)*vec3(.31,.19,.11),vec3(.044,.104,.229),nightMix);
  return mix(air,mix(dawn,moon,nightMix),away);
}`
export const firmament=shroud+`
float starHash(vec2 i){
  vec3 p=fract(i.xyx*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 highHeaven(vec3 d){
  float h=max(.001,d.y),age=clockSea*.0024;
  float light=max(.0,dot(d,sunDir));
  float uplift=smoothstep(254.,426.,cameraPosition.y);
  float turn=clamp(eclipse+ascension,0.,1.);
  float dawn=pow(light,7.);
  vec3 twilight=mix(vec3(.862,.364,.225),vec3(.51,.274,.294),uplift);
  twilight=mix(twilight,vec3(.043,.112,.238),turn);
  vec3 space=mix(vec3(.036,.063,.215),vec3(.006,.015,.081),.38+.62*uplift);
  space=mix(space,vec3(.001,.012,.032),turn);
  vec3 c=mix(twilight,space,1.-exp(-h*(4.1+uplift)));
  c+=vec3(.34,.054,.065)*exp(-18.*abs(h-.118))*(1.-turn);
  c+=vec3(.055,.071,.208)*exp(-7.*abs(h-.385));
  vec2 uv=d.xz/(.93+h)*1.7;
  vec4 dust=texture2D(foam,uv*.49+vec2(-age*.42,0.));
  float seam=abs(d.y-.61-.22*d.x+.14*d.z+.16*(dust.g-.5));
  float nebula=pow(max(.0,1.-seam),12.)*smoothstep(.18,.74,dust.g);
  c+=vec3(.017,.125,.188)*nebula;
  vec2 cell=uv*218.;
  float rnd=starHash(floor(cell));
  vec2 center=.22+.56*vec2(fract(rnd*141.),fract(rnd*87.));
  float f=length(fract(cell)-center);
  float sparkle=(1.-smoothstep(.005,.052+.029*fract(431.*rnd),f))*smoothstep(.956,.993,rnd);
  c+=vec3(1.06,1.84,2.31)*sparkle*smoothstep(.08,.35,h)*(.87+.33*sin(clockSea*2.+rnd*1222.));
  vec3 lune=normalize(vec3(-.746,.57,-1.));
  vec3 X=normalize(cross(lune,vec3(0.,1.,0.))),Y=cross(X,lune);
  vec2 q=vec2(dot(d,X),dot(d,Y))/.254;
  float r=length(q);
  if(dot(d,lune)>.59){
    vec2 belt=mat2(.943,.333,-.333,.943)*q;
    float k=length(belt*vec2(1.,4.14));
    float grain=texture2D(foam,vec2(k*.083,age)).a;
    float fine=.56+.16*cos(k*131.)+.13*sin(k*289.)+.15*cos(k*45.);
    float band=smoothstep(1.17,1.34,k)*(1.-smoothstep(1.82,2.37,k));
    float hollow=1.-smoothstep(.013,.035,abs(k-1.73));
    vec3 ring=mix(vec3(.33,.21,.11),vec3(1.24,.8,.45),fine)*band*(.65+.43*grain)*(1.-hollow);
    float z=sqrt(max(.0,1.-r*r));
    vec3 v=vec3(q,z);
    float edge=pow(1.-z,2.);
    vec4 field=texture2D(foam,q*.215+vec2(age*.7,-.05));
    vec4 veins=texture2D(foam,q*.53+.12*field.ga+vec2(.0,age*.13));
    float land=smoothstep(.4,.65,field.g*.48+veins.g*.47+.13*veins.b);
    float crystalline=pow(max(.0,1.-abs(.48-field.g*.71-veins.g*.29)*4.),6.);
    vec3 marble=mix(vec3(.072,.13,.23),vec3(1.16,.711,.39),land);
    marble+=vec3(.49,.41,.193)*crystalline;
    float lit=dot(v,normalize(vec3(.79,.36,.17)));
    vec3 moon=marble*(.14+.86*smoothstep(-.27,.85,lit));
    moon+=vec3(.74,.65,.51)*edge*(.53+max(.0,lit));
    moon=mix(moon,c,.34);
    c+=vec3(.48,.39,.29)*exp(-abs(r-1.)*9.);
    c+=ring*step(0.,belt.y);
    c=mix(c,moon,1.-smoothstep(.996,1.002,r));
    c+=ring*(1.-step(0.,belt.y));
    c+=vec3(.93,.713,.441)*exp(-abs(r-1.)*168.);
  }
  // Two cloud strata have separate parallax and a bright, sunlit contour.
  vec2 p=d.xz/(.087+h)*vec2(.058,.091)+cameraPosition.xz*.00047+vec2(age,0.);
  vec4 a=texture2D(foam,p),b=texture2D(foam,p*2.86+.06*a.gb+age*.53);
  vec4 detail=texture2D(foam,p*vec2(4.8,13.)+.05*b.gb-age*.73);
  float mask=.52*a.g+.28*b.g+.20*detail.g;
  float wisps=smoothstep(.444,.701,mask)*(1.-smoothstep(.14,.57,h));
  vec3 bank=mix(vec3(.24,.165,.307),vec3(1.37,.685,.335),smoothstep(.33,.69,b.g+.12*detail.b));
  bank+=vec3(1.24,.86,.51)*pow(1.-min(1.,abs(mask-.58)*9.),3.)*(.14+dawn*.78);
  c=mix(c,bank*mix(1.,.19,turn),wisps*.77);
  c+=vec3(1.27,.565,.206)*(dawn*.41+pow(light,92.)*.63+6.*pow(light,1370.))*(1.-turn);
  c+=vec3(.18,.718,.82)*turn*(.37+nebula)*pow(max(0.,1.-abs(.464-h+.182*(dust.g-.5))),13.);
  c+=vec3(.146,.334,.416)*ascension*(.33+.67*pow(h,3.));
  if(d.y<.125){
    float distanceBand=smoothstep(284.,366.,cameraPosition.y);
    vec2 ridgeUV=normalize(d.xz+vec2(.00001))+cameraPosition.xz*.000086;
    float m=texture2D(foam,ridgeUV*vec2(.66,.91)).g;
    float n=texture2D(foam,ridgeUV*3.23+vec2(.05)).g;
    float f=texture2D(foam,ridgeUV*16.56).g;
    float profile=.032*m+.054*m*m+.037*n+.016*f-.032;
    float low=profile*.71-.013+.024*texture2D(foam,ridgeUV*2.8).g;
    float edge=1.-smoothstep(profile-.0016,profile+.0022,d.y);
    float nearer=1.-smoothstep(low-.009,low+.003,d.y);
    vec3 mountains=mix(vec3(.365,.213,.27),vec3(.017,.055,.134),turn);
    c=mix(c,mountains,.51*edge*distanceBand);
    c=mix(c,mountains*.74,.67*nearer*distanceBand);
    c=mix(c,astralClouds(d),smoothstep(-.036,.079,-d.y));
  }
  return c;
}
`
