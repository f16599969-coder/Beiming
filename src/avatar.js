import * as T from 'three'
import film from '../assets/avatar/portrait.webp'
import twill from '../assets/avatar/crepe.webp'
import bytes from '../assets/avatar/features.bin'

// A shared portrait atlas for the skinned rig. Only the neck and head are
// retained from the MakeHuman base. Both eye meshes and hair use its fit.
const texture=new T.TextureLoader().load(film)
texture.anisotropy=4
export const satin=new T.TextureLoader().load(twill)
satin.anisotropy=4;satin.wrapS=satin.wrapT=T.RepeatWrapping
const packed=new Uint16Array(Uint8Array.from(atob(bytes.slice(bytes.indexOf(',')+1)),x=>x.charCodeAt(0)).buffer)
export function features(parts,head){
 const dst={v:[],n:[],i:[],c:[],d:[]}
 parts.set(head,dst)
 let k=0
 while(k<packed.length){
  const slot=packed[k++],v=packed[k++],n=packed[k++],base=dst.v.length/3
  for(let j=0;j<v;j++){
    let x=packed[k++]/24000-1,y=packed[k++]/24000+5.8,z=packed[k++]/24000-1.07
    const u=packed[k++]/65536,w=packed[k++]/65536
    const taper=Math.exp(-((y-6.39)**2)/.22)
    const wide=Math.exp(-((y-7.04)**2)/.17-((Math.abs(x)-.29)**2)/.09)
    let px=-x*.101*(1-.110*taper+.046*wide)
    let py=(y-6.04)*.105
    let pz=(.405-z)*.099+.0048*taper
    if(slot===1&&py<0&&z<.87){pz+=-.4*py;py*=2.85;px*=1.+py*6.4}
    if(slot===5){
      py-=.009*Math.max(0,z);pz-=.0028
      if(pz>.1){py=Math.max(.185,py);pz=.1+(pz-.1)*.12}
    }
    if(slot===4)py+=.09*(.1062-py)
    if(slot===2)pz+=.00035
    const lips=Math.exp(-((y-6.425)**2)/.0047-(x*x)/.045)
    py+=.0011*lips
    const temple=Math.abs(x)
    if(slot===1&&z>.86){
      // Lower lip volume and deepen the malar plane, retaining the atlas UVs.
      const mouth=Math.exp(-((y-6.42)**2)/.019-(x*x)/.06)
      py-=mouth*(py-.041)*.405
      pz+=mouth*.0023
      px*=1-.092*Math.exp(-((y-6.41)**2)/.028-((temple-.357)**2)/.067)
      const bridge=Math.exp(-((y-6.97)**2)/.085-(x*x)/.0078)
      pz-=.0044*bridge
      py-=.0039*Math.exp(-((y-6.167)**2)/.044)
    }
    const jaw=Math.exp(-((y-6.06)**2)/.073)
    py+=.0094*jaw+.001*Math.exp(-((y-6.39)**2)/.15)
    const forehead=Math.exp(-((y-7.377)**2)/.075)
    if(slot===1)pz+=.0026*Math.max(0,z-1.04)*forehead
    if(slot===3)py+=.0016-.0038*Math.exp(-((Math.abs(x)-.31)**2)/.049)
    if(y<6.86){
      const lift=Math.min(.94,(6.86-y)/.91)
      py+=.0066*lift
      px*=1.+lift*.14
    }
    
    const orbit=Math.exp(-((Math.abs(x)-.294)**2)/.034-((y-7.055)**2)/.009)*Math.min(1,Math.max(0,(z-1.08)*5.9))
    const brow=Math.exp(-((Math.abs(x)-.345)**2)/.091-((y-7.192)**2)/.012)
    const val=slot===1?1-.53*brow-.237*orbit-.59*Math.exp(-((y-7.62)**2)/.094)-.27*Math.min(1,Math.abs(x)**2)-.35*taper*(z<1.185?1:0):1
    const squint=slot===4?1:slot===1?Math.min(1,1.45*orbit):0
    dst.v.push(px,py,pz)
    dst.d.push(u,w,squint,-1-slot)
    // Warm cheekbones and a subtle cool half-tone beneath the lower lid.
    const cheeks=slot===1?Math.exp(-((Math.abs(x)-.423)**2)/.050-((y-6.86)**2)/.017)*Math.min(1,Math.max(0,(z-.82)*6)):0
    dst.c.push(val*(1+.046*lips+.035*cheeks),val*(1-.385*lips-.13*cheeks),val*(1-.327*lips-.084*cheeks))
  }
  for(let j=0;j<n;j++)dst.i.push(base+packed[k++])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(dst.v,3));g.setIndex(dst.i);g.computeVertexNormals()
 dst.n=Array.from(g.getAttribute('normal').array)
}

export function portraitProgram(m,rival){
 const prev=m.onBeforeCompile
 const express={value:new T.Vector4()},flutter={value:new T.Vector4()}
 m.onBeforeCompile=s=>{
   prev(s)
   s.uniforms.satin={value:satin}
   s.uniforms.portrait={value:texture}
   s.uniforms.express=express;s.uniforms.flick=flutter
   s.vertexShader='uniform vec4 express; uniform vec4 flick;\n'+s.vertexShader.replace('weaveMat=detail;',`
    weaveMat=detail;
    if(detail.w< -1.5){
      if(detail.w< -6.5&&abs(position.x)>.036&&position.y<.106){
        float slack=1.-smoothstep(-.075,.103,position.y);
        transformed.z+=slack*(.14*flick.z+.016*cos(flick.x+position.x*16.-position.y*21.));
        transformed.x+=slack*(.022*flick.y+.011*sin(flick.x*.83+position.y*17.+sign(position.x)));
        transformed.y+=slack*(.06*flick.z+.004*cos(flick.x+position.x*16.));
      }else if(detail.w< -2.5&&detail.w> -3.5){
        weaveMat.xy+=express.yz;
        transformed.z+=express.x*.012;
      }else if(detail.w> -5.5){
        float move=detail.z*express.x;
        transformed.y=mix(transformed.y,.10565,move);
        transformed.z-=move*.0027;
        if(detail.w< -3.5&&detail.w> -4.5)transformed.y-=express.w*.0036;
        if(detail.w> -2.5){
          float breath=1.-smoothstep(.036,.053,position.y);
          transformed.y-=breath*(.00005+.0009*express.w+.00009*sin(flick.x));
          transformed.x*=1.+flick.w*(1.-smoothstep(.011,.107,position.y))*.088;
        }
      }
    }`)
   s.fragmentShader='uniform sampler2D portrait;uniform sampler2D satin;\n'+s.fragmentShader
   .replace('float fabric=max(0.,weaveMat.w)',`float tag=-weaveMat.w;
    float fabric=max(0.,weaveMat.w)`)
   .replace('#include <roughnessmap_fragment>',`
    vec4 atlas=texture2D(portrait,weaveMat.xy);
    bool face=tag>1.5&&tag<2.5;
    bool cornea=tag>2.5&&tag<3.5;
    bool hairline=tag>5.5&&tag<6.5;
    if(tag>1.5&&tag<6.5){
      if(tag>3.5&&atlas.a<(tag>4.5&&tag<5.5?.49:.20))discard;
      if(face)diffuseColor.rgb=pow(atlas.rgb,vec3(2.12))*vec3(1.08,1.085,1.12)*vColor.rgb;
      if(cornea){
        float iris=1.-smoothstep(.09,.34,atlas.g);
        diffuseColor.rgb=mix(pow(atlas.rgb,vec3(1.79))*vec3(.58,.59,.62),pow(atlas.rrr,vec3(2.24))*vec3(.46,.22,.091),iris);
      }
      if(tag>3.5)diffuseColor.rgb=hairline?vec3(.002,.003,.005)+vec3(.061,.059,.081)*pow(atlas.r,1.56):mix(vec3(.078,.038,.027),vec3(.009,.006,.008),smoothstep(.11,.87,atlas.a));
      metal=0.;jewel=0.;
    }
    if(fabric>.1)diffuseColor.rgb*=.83+.36*texture2D(satin,weaveMat.xy).b;
    #include <roughnessmap_fragment>`)
   .replace('#include <metalnessmap_fragment>',`
     if(tag>1.5)roughnessFactor=cornea?.18:hairline?.41:.62;
     #include <metalnessmap_fragment>`)
   .replace('if(weaveMat.w<-.5){',`
     if(face){
       float soft=texture2D(fibre,weaveMat.xy*14.14).g;
       outgoingLight*=vec3(.499,.51,.587)*(.946+.073*soft);
       outgoingLight+=vec3(.075,.026,.018)*rim;
     }
     if(cornea){
       vec2 stIris=(weaveMat.xy-vec2(815.,496.)/2048.)*4.;
       vec2 centre=(stIris.x>.5)?vec2(.708,.704):vec2(.293,.294);
       vec2 spot=stIris-centre-vec2(.028,.05);
       outgoingLight+=vec3(.98,.88,.79)*exp(-dot(spot,spot)*2890.);
       outgoingLight+=vec3(.17,.09,.04)*exp(-dot(spot+vec2(.05,.124),spot+vec2(.05,.124))*600.);
     }
     if(tag>6.5)outgoingLight=outgoingLight*vec3(.53,.63,.72)+vec3(.007,.008,.011)*twill.r;
     if(tag>3.5&&tag<5.5)outgoingLight*=.72;
     if(hairline)outgoingLight*=vec3(.69,.83,.97);
     if(weaveMat.w<-.5&&weaveMat.w> -1.5){`)
 }
 function update(t,blink,tilt,hurt,action,flow){
   flutter.value.set(t*2.32,tilt+flow.cross,flow.wind,rival?(rival%3)-1:0)
   const look=.47*Math.tanh(4.2*Math.sin(.61*t))+.23*Math.sin(t*1.73)+.49*tilt
   express.value.set(blink,look*.0031,.0011*Math.sin(t*.73),Math.min(1,hurt+action))
 }
 update.openEyes=()=>{express.value.x=0}
 return update
}

export function silkProgram(m){
 const prev=m.onBeforeCompile
 m.onBeforeCompile=s=>{
  prev(s)
  s.uniforms.satin={value:satin}
  s.fragmentShader='uniform sampler2D satin;\n'+s.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec4 silks=texture2D(satin,vMapUv*vec2(2.,3.));
    float gilt=smoothstep(.1,.47,diffuseColor.r-diffuseColor.b);
    diffuseColor.rgb*=.82+.36*silks.b;
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 silkX=dFdx(-vViewPosition),silkY=dFdy(-vViewPosition);
    vec2 uvX=dFdx(vMapUv),uvY=dFdy(vMapUv);
    vec3 yarn=normalize(silkX*uvY.y-silkY*uvX.y+vec3(1e-9));
    vec3 warp=normalize(silkY*uvX.x-silkX*uvY.x+vec3(1e-9));
    normal=normalize(normal+.28*((silks.r-.5)*yarn+(silks.g-.5)*warp));
    roughnessFactor=.54-.14*gilt+.16*(silks.b-.5);
    metalnessFactor=.025+.39*gilt;
  `).replace('#include <opaque_fragment>',`
    vec3 glance=normalize(vViewPosition);
    float edge=pow(1.-abs(dot(glance,normal)),2.);
    float gloss=pow(1.-abs(dot(glance,warp)),7.);
    outgoingLight*=vec3(.81,.87,.92);outgoingLight+=edge*(.31+gloss*.24)*mix(vec3(.21,.31,.39),vec3(.49,.32,.12),gilt)+.078*gloss*diffuseColor.rgb;
    #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>m.transparent?'thin silk':'lined silk'
}

// Comb the hair glint along the animated centreline, fading fine threads
// at minification. The source noise here is an isolated lock in the atlas.
export function hairProgram(material){
 material.onBeforeCompile=s=>{
  s.uniforms.portrait={value:texture}
  s.vertexShader='varying vec2 streak;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstreak=uv;')
  s.fragmentShader='varying vec2 streak;uniform sampler2D portrait;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 rootUV=(vec2(815.,1024.)+vec2(138.+streak.x*35.,streak.y*249.+45.))/2048.;
    vec3 lockColour=texture2D(portrait,rootUV).rgb;
    float floss=.78+.24*lockColour.r+.11*cos(streak.x*31.+streak.y*19.);
    diffuseColor.rgb*=vec3(.7,.85,1.03)*floss;
  `).replace('#include <opaque_fragment>',`
    vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);
    vec3 tangent=normalize(dpx*dFdy(streak.x)-dpy*dFdx(streak.x)+vec3(1e-8));
    vec3 halfLight=normalize(normalize(vViewPosition)+vec3(-.42,.76,.57));
    float silkGlint=pow(max(0.,1.-pow(abs(dot(tangent,halfLight)),2.)),8.);
    float falloff=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    outgoingLight*=vec3(.67,.77,.84);
    outgoingLight+=vec3(.019,.022,.029)*silkGlint*floss*(1.1-streak.y)+vec3(.012,.017,.031)*falloff*lockColour.r;
    #include <opaque_fragment>`)
 }
}
