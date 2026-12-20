// Clip each view ray to the flooded portion of the scene. In particular,
// the long flight up to the underside of the ocean is entirely in air.
export const immersion = `
uniform mat4 waterInv,waterCam;
uniform float soak,breakThrough,litPearl,interior;
uniform sampler2D patterns,caustics;
vec3 oceanLight(vec3 base,vec2 uv,float z){
  vec3 ray=(waterInv*vec4(uv*2.-1.,1.,1.)).xyz;
  vec3 dir=normalize(mat3(waterCam)*ray);
  vec3 eye=waterCam[3].xyz;
  float len=min(510.,z*length(ray)/max(.001,-ray.z));
  float inverseY=1./(abs(dir.y)<.00001?.00001:dir.y);
  float lower=(164.-eye.y)*inverseY,upper=(256.-eye.y)*inverseY;
  float enter=max(0.,min(lower,upper));
  float leave=min(len,max(lower,upper));
  float reach=max(0.,min(leave,len)-enter);
  if(reach<.002)return base;
  float strength=max(soak,.84*smoothstep(141.,162.5,eye.y));
  float sky=1.-.58*eclipse;
  vec3 start=eye+dir*enter;
  vec3 sun=normalize(vec3(-.33,.79,-.54));
  vec2 slope=sun.xz/sun.y;
  vec2 origin=start.xz-slope*(start.y-164.);
  vec2 axis=dir.xz-dir.y*slope;
  float t=tick*.017;
  vec2 drift=vec2(.28,-.16)*t;

  // A field of refracted wave fronts is advected at two different scales.
  // Evaluate on the visible world-space receiver, never on the sky dome.
  vec2 hit=origin+axis*reach;
  vec4 warp=texture2D(patterns,hit*.012+drift);
  vec2 cell=hit*.048+.13*(warp.gb-.5);
  vec4 ca=texture2D(caustics,cell+drift*.73);
  vec4 cb=texture2D(caustics,cell.yx*1.41+.093*ca.ba-drift*.84);
  float lens=ca.r*.85+cb.r*.57+.16*(ca.g+cb.g);
  float receiver=(1.-smoothstep(78.,147.,reach))*smoothstep(1.,5.,len)*step(len,leave+.02);
  float flux=receiver*sky*mix(1.,.68,interior);
  vec3 wet=base*mix(vec3(.82,.9,.948),vec3(1.,.97,.945),interior);
  wet*=1.+flux*vec3(.94,1.62,1.36)*(lens-.137);
  wet+=vec3(.016,.083,.081)*flux*max(0.,lens-.155);

  // Sample the projected gaps between swells along the submerged segment.
  // The receiver's own depth terminates the integral in front of obstructions.
  float mu=clamp(dot(dir,sun),0.,1.);
  float forward=pow(mu,6.);
  float aperture=0.;
  float travel=min(107.,reach);
  int steps=quality>.5?5:3;
  for(int j=0;j<5;j++){
    if(j>=steps)break;
    float f=(float(j)+.49)/float(steps);
    vec2 q=origin+axis*(travel*f);
    vec4 cloud=texture2D(patterns,q*.0068+drift*.84);
    float mask=dot(cloud.gba,vec3(.48,.37,.15));
    aperture+=smoothstep(.358,.736,mask)*(1.31-.62*f);
  }
  aperture/=float(steps);
  // Fine rays converge on the refracted sun. Parallax of the broad shafts
  // comes from the volume above, while swell motion closes the narrow gaps.
  float az=atan(axis.x,axis.y+.00001)*.159154943;
  vec4 fan=texture2D(patterns,vec2(az*2.,-.123+t*.098+.00148*origin.y));
  vec4 comb=texture2D(patterns,vec2(az*5.,.233-t*.14+.00173*origin.x));
  float flecks=pow(smoothstep(.27,.95,.52*fan.a+.48*comb.a),2.);
  float visibility=smoothstep(28.,99.,reach);
  float sunward=smoothstep(.05,.76,mu);
  float gate=aperture*(.47+.81*fan.b)+.15*fan.g;
  float bands=gate*(.27+sunward*(.62*flecks+.23*comb.g+.15*fan.g));
  float phase=.18+.82*forward;
  float scatter=(1.-exp(-.015*reach))*sky*(1.-.89*interior)*(.72+.28*visibility);
  float elevate=smoothstep(-.32,.82,dir.y);
  vec3 ocean=mix(vec3(.0015,.012,.049),vec3(.003,.071,.119),elevate)*sky;
  vec3 haze=ocean+vec3(.002,.026,.036)*aperture;
  // The longer wavelengths die away first. Preserve warm nearby lacquer
  // and lanterns, especially while moving from the open sea into the palace.
  vec3 transmission=exp(-vec3(.022,.0116,.0096)*max(reach-2.3,0.)*(1.-.33*interior));
  vec3 col=mix(haze,wet,transmission);
  col+=max(vec3(0.),base-.43)*.061*(1.-transmission)*(1.-smoothstep(83.,160.,reach));
  col+=vec3(.037,.352,.395)*scatter*(bands*(.42+1.61*phase)+.18*forward);
  col+=vec3(.27,.66,.63)*pow(mu,38.)*scatter*(.12+.48*bands)*(.21+.79*visibility);
  col+=vec3(.94,.96,.69)*pow(mu,385.)*scatter*(.23+.63*gate)*visibility;
  col+=vec3(.31,.212,.046)*litPearl*(.19+bands)*smoothstep(1.,35.,reach);
  return mix(base,col,strength);
}
`
export const refractScreen=`
  if(soak+breakThrough>.001||waterCam[3].y>141.){
    float tt=tick*.042;
    vec4 lens=texture2D(patterns,uv*.54+vec2(.17*tt,-tt));
    vec2 r=uv-.5;
    vec3 viewRay=mat3(waterCam)*(waterInv*vec4(uv*2.-1.,1.,1.)).xyz;
    float opening=smoothstep(.0,.58,normalize(viewRay).y)*smoothstep(141.,161.,waterCam[3].y)*(1.-soak)*(1.-smoothstep(167.,176.,waterCam[3].y));
    uv=clamp(uv+(lens.ga-.5)*(.0021*soak+.013*opening+.033*breakThrough)
      +r*(.02*breakThrough*sin(length(r)*41.-tick*12.)),.001,.999);
  }
`

