import {dragonArts} from './azureDragon'
import * as T from 'three'
import {seal as emblem} from './bladeArts'
import {shape,batch,grainMap,sequence,makeInvocation} from './immortalArts'

const {max,min,sin,cos,PI,atan2}=Math,TAU=2*PI
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),up=new T.Vector3(0,1,0)
const sat=x=>max(0,min(1,x)),sm=x=>(x=sat(x),x*x*(3-2*x))
const windowFX=(x,a,b,c,d)=>sm((x-a)/(b-a))*(1-sm((x-c)/(d-c)))
const contact=[0,.1,.125,.18]

export function makeCelestial(group,api){
  const root=new T.Group()
  root.name='归墟 · 天书';group.add(root)
  const lite=api.mobile,u={clockFX:{value:0},ink:{value:grainMap()}}
  const seal=makeShield(root,u,lite),cut=makeCut(root,u,lite),step=makeStep(root,u,lite)
  const armada=makeArmada(root,u,lite),vault=makeVault(root,u,lite)
  const cascade=makeCascade(root,u,lite),inferno=makeInferno(root,u,lite)
  const creatures=dragonArts(root,u,lite),signal=makeInvocation(root,u,lite)
  const groups=[seal,cut,step,armada,vault,cascade,inferno,signal,...creatures.all]
  const high=V(),temp=Q(),basis=new T.Matrix4(),live=[],pool=[]
  const shield={center:V(),rot:Q(),amount:0,parry:0}
  function start(a,b,move){
    // Keep a high-rate series from retiring the oldest cast before its hit.
    let count=0
    for(const f of live)if(f.move===move&&f.show)count++
    if(live.length>=48){
      const i=live.findIndex(f=>!f.show)
      pool.push(live.splice(i<0?0:i,1)[0])
    }
    const e=pool.pop()||{a:V(),b:V(),axis:Q(),flat:Q()}
    e.show=move===6||move===7?count<(lite?1:2):count<5
    e.seed=(live.length*2.391)%TAU
    e.a.copy(a);e.b.copy(b)
    basis.lookAt(a,b,up)
    e.axis.setFromRotationMatrix(basis)
    e.flat.setFromAxisAngle(up,atan2(a.x-b.x,a.z-b.z))
    e.length=a.distanceTo(b);e.age=-1;e.move=move
    e.serial=(e.serial||0)+1;e.cancelled=false
    live.push(e);return e
  }
  function ultimate(origin,goal){start(origin,goal,6)}
  function dragon(origin,goal){start(origin,goal,7)}
  function enemyStorm(origin,goal,archonRadius=0){
    const e=start(origin,goal,8),id=e.serial
    e.archonRadius=archonRadius
    // An old cancellation handle must never cancel a reused effect.
    return ()=>{if(e.serial===id)e.cancelled=true}
  }
  function blink(from,to,dodge=false){start(from,to,dodge?5:4)}
  function slash(origin,goal,combo){start(origin,goal,combo||1)}
  function guard(p,yaw,amount,parry){
    shield.amount=sat(amount);shield.parry=sat(parry)
    shield.center.copy(p);shield.rot.setFromAxisAngle(up,yaw)
  }
  function apocalypse(e,a){
    const charge=windowFX(a,0,.44,2.86,3.67),flash=1/(1+((a-1.15)*9)**2)
    const radius=92*(1-(1-sat(a/.87))**3)
    const f=sat((a-1.15)/2.15),bloom=windowFX(a,1.15,1.28,3.32,4.52)
    // Keep the vault and falling ranks on the same side of the suspended
    // sea as the caster, without shrinking the horizontal damage footprint.
    const underwater=e.b.y>164
    const stretch=underwater?min(1,(268-e.b.y)/58):max(.19,min(1,(163-e.b.y)/58))
    if(charge>.001){
      high.copy(e.b);high.y+=44*stretch
      vault.put(high,e.flat,1,a,radius,charge,flash,stretch)
      cascade.put(e.b,e.flat,1,a,f,radius,charge,stretch)
    }
    if(a<3.8)armada.put(e.b,e.flat,1,a,0,0,0,stretch)
    if(bloom>.001){
      inferno.put(e.b,e.flat,1,a,88*f,bloom,sm((a-3.3)/1.2))
      // Aerial strikes also break structures at street level. Mark the
      // footprint with an additional low shock front, without more draws.
      if(!underwater&&e.b.y>12){
        high.copy(e.b);high.y=.19
        inferno.put(high,e.flat,1,a,88*f,bloom*.78*sm((e.b.y-12)/6),-1)
      }
    }
    const fan=windowFX(a,0,.18,.89,1.46)
    if(fan>0){
      high.copy(e.a);high.y-=1.06
      temp.setFromAxisAngle(up,a*.98)
      seal.put(high,temp,2.44+sm(a)*1.4,a,fan,.39,1)
    }
  }
  function update(t,dt){
    if(!live.length&&shield.amount+shield.parry<.003){root.visible=false;return}
    root.visible=true;u.clockFX.value=t
    for(const g of groups)g.clear()
    creatures.prepare()
    signal.clear(lite?4:7)
    let echoes=0
    if(shield.amount+shield.parry>.003)
      seal.put(shield.center,shield.rot,1,t,shield.amount,shield.parry,0)
    for(let i=live.length-1;i>=0;i--){
      const e=live[i],a=e.age=e.age<0?0:e.age+dt,m=e.move
      if(e.cancelled||a>(m===7?2.65:m===8?2.48:m===6?4.56:m>=4?.61:contact[m]+.34)){
        pool.push(e);live.splice(i,1);continue
      }
      if(m>=7)creatures.render(e,a)
      else if(m===6){
        // Link each successive cast to its own landing, including the ones
        // that omit the overhead vault. Follow the exact expanding hit radius.
        if(a<1.32)signal.put(e.a,e.axis,1,a*.37,5,e.length,e.seed)
        if(e.show)apocalypse(e,a)
        else if(a<.62){
          high.copy(e.a);high.y-=1.04
          seal.put(high,e.flat,.91+sm(a/.62)*3.12,a,windowFX(a,0,.14,.24,.62),.41,1)
        }else if(a>1.15&&a<3.74&&echoes++<(lite?3:6)){
          inferno.put(e.b,e.flat,1,a,88*sat((a-1.15)/2.15),.71*windowFX(a,1.15,1.27,3.23,3.74),-1)
        }
        if(a>=1.15&&a<2.38)creatures.impact.put(e.b,e.flat,e.show?40:21,(a-1.15)/1.23,1,e.seed,e.show?.91:.53)
      }else if(m>=4){
        if(e.show)step.put(e.a,e.axis,1,a,e.length,m-4,0)
        if(a<.42)creatures.impact.put(e.b,e.flat,m===5?1.62:2.36,a/.42,0,e.seed,.59)
      }else{
        cut.put(e.a,e.axis,1,a,a/contact[m],m,min(4.38,max(2.76,e.length)))
        if(a>=contact[m]&&e.length<8)creatures.impact.put(e.b,e.flat,m===3?3.32:1.86,(a-contact[m])/.34,m===3?1:0,e.seed,.87)
      }
    }
    for(const g of groups)g.finish()
  }
  function reset(){
    while(live.length)pool.push(live.pop())
    for(const g of groups)g.clear()
    shield.amount=shield.parry=0
    root.visible=false
  }
  reset()
  return {ultimate,dragon,enemyStorm,blink,slash,guard,update,reset}
}

function makeShield(root,u,lite){
  const s=shape()
  s.grid(lite?54:96,5,(x,y)=>[[x*TAU,y,0],[0,0,0,0]])
  for(let i=0;i<16;i++)s.grid(4,1,(x,y)=>[[x,y*2-1,1],[i*TAU/16,i%2,0,0]])
  for(let i=0;i<(lite?28:56);i++)s.grid(1,1,(x,y)=>[[x,y*2-1,2],[i*2.4,.62+.38*sin(i*16.),0,0]])
  return batch(root,'护心 · 金刚印',s.geo(),{...u,sigil:{value:emblem(lite)}},7,`
    void main(){
      float r=position.y,a=position.x,t=fx.x,block=fx.z,j=position.z;
      if(j>.5&&j<1.5){
        r=.984+.031*r+.183*sin(a*3.14159)+.067*block;
        a=info.x+(a-.5)*.32+t*.72;
      }else if(j>1.5){
        r=.79+(1.-a*.31)*info.y*(1.-block)*1.46;
        a=info.x+r*.029+t*.05;
        a+=position.y*.013*(.61+info.y);
      }
      vec2 xy=vec2(cos(a),sin(a))*r;
      vec3 p=fx.w>.5?vec3(xy.x,.12,xy.y):vec3(xy*1.56,-1.58+.61*min(1.,r*r)-block*.19);
      float fade=1.;
      if(j>1.5&&fx.w>.5){
        float f=fract(t*(.61+.32*info.y)+info.x);
        float radius=.78-.29*f;
        float phi=info.x+f*.87+position.y*.008*(1.-position.x*.76);
        p=vec3(radius*cos(phi),.81*f-.123*position.x,radius*sin(phi));
        fade=sin(3.14159*f)*(1.-position.x*.77)*fx.y;
      }
      place(wp(p),vec4(xy,j>1.5?fade:r,j));
    }`,`
    uniform sampler2D sigil;
    void main(){
      float j=v.w,r=v.z,t=state.x,h=state.z;
      vec3 jade=vec3(.037,1.19,1.32),gold=vec3(1.93,.88,.17);
      if(j<.5){
        float angle=t*(r>.677?.57:-.89);
        vec2 uv=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v.xy*.5+.5;
        vec4 mark=texture2D(sigil,uv);
        float k=glow(r-.93,58.)+.51*glow(r-.632,39.);
        float ink=smoothstep(.04,.73,mark.a);
        float hit=glow(r-1.+h,16.)*h;
        float life=max(h,state.y);
        vec3 c=mix(gold,jade,sat((mark.g-mark.r)*2.28));
        float edge=smoothstep(.41,.84,r);
        paint(vec3(.003,.044,.076),.12*r+ink*.48+.21*k,c*ink*(.39+.57*h)+jade*.39*k+gold*hit,life*(.09+.91*edge+.46*h));
      }else{
        float k=j>1.5?(state.w>.5?v.z:h):max(h,state.y);
        paint(vec3(.011,.085,.123),.29,(j>1.5?gold:jade)*(.38+.57*h),k);
      }
    }`)
}

function makeCut(root,u,lite){
  const s=shape(),rng=sequence(7803)
  for(let j=0;j<6;j++)s.grid(lite?32:61,j?1:5,(x,y)=>[[x,y,j],[0,0,0,0]])
  for(let i=0;i<(lite?43:84);i++){
    const seed=[rng(),rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,6],seed])
  }
  return batch(root,'玉魄 · 连斩',s.geo(),u,8,`
    void main(){
      float t=fx.y,j=position.z,x=position.x,y=position.y;
      float heavy=step(2.5,fx.z),reverse=1.-step(1.5,fx.z)*2.+heavy*2.;
      float u=j>5.5?info.x:x;
      float front=min(1.12+heavy,1.21*(t-1.));
      float theta=(front-u*(.94+.51*heavy))*1.89;
      float r=fx.w*(.51+.49*smoothstep(.13,1.,t))*(1.+heavy*.28);
      float width=sin(3.1415926*u);
      float tilt=fx.z<1.5?.49:fx.z<2.5?.47:-.11;
      float y1=0.;
      float fade=1.;
      if(j<.5){
        r*=1.-y*.39*(.32+.68*width);
        y1=-y*(.11+.5*width)+.12*sin(theta*3.);
      }else if(j<5.5){
        float phase=7.*u+2.33*j+fx.z*1.13;
        r*=1.+(.036*j-.13+.061*cos(phase))*(.26+.74*width);
        y1=.13*sin(3.*theta)+(.14+.091*j)*sin(phase)*width+(y-.5)*.09;
        if(j>4.5){tilt=-tilt-.21;fade=heavy;}
      }else{
        theta-=x*(.033+.069*info.z);
        float lag=info.w*max(0.,t-.43);
        r+=lag*1.12;
        y1=(.12+.88*lag)*(info.y-.42)+y*(.021+.043*info.z);
        fade=.15+.85*info.z;
      }
      float z=-cos(theta);
      vec3 p=vec3(reverse*cos(tilt)*sin(theta),sin(tilt)*sin(theta),z)*r;
      p.y+=y1;
      fade*=smoothstep(.03,.62,t)*(1.-smoothstep(1.19+heavy*.42,2.26+heavy*.78,t));
      place(wp(p),vec4(u,y,j,fade));
    }`,`
    void main(){
      float u=v.x,h=v.y,j=v.z;
      float fade=(1.-smoothstep(.33,1.,u))*v.w;
      vec3 aqua=vec3(.022,1.29,1.45),gold=vec3(2.61,1.25,.21),dark=vec3(.002,.014,.021);
      vec3 c=state.z<1.5?aqua:state.z<2.5?mix(gold,aqua,.39):gold;
      if(j<.5){
        vec4 n=texture2D(ink,vec2(3.*u+state.x*2.,h*.46));
        float fiber=.64+.36*sin(67.*h+n.z*3.);
        float edge=glow(h-.067,18.)+.57*glow(h,5.);
        vec3 thread=c*edge+gold*glow(h-.194,54.);
        float body=(1.-smoothstep(.0,1.,h))*(.38+n.r)*fiber;
        paint(dark,.21*(1.-h)+.77*body,thread+body*c*.34,fade);
      }else if(j<5.5){
        float a=1.-sq(h*2.-1.);
        paint(dark,.51,(j<2.5?gold:aqua)*a,fade*.85);
      }else{
        paint(dark,.54,gold*(1.-sq(h)),fade*.93);
      }
    }`)
}

// Five fading, wind-leaning silhouettes stay upright on sloping dashes.
function makeStep(root,u,lite){
  const s=shape(),rng=sequence(174),steps=lite?4:7
  for(let i=0;i<(lite?12:22);i++)s.grid(lite?11:18,1,(x,y)=>[[x,y*2-1,i],[i*2.4,rng(),0,0]])
  const profile=[[.45,.06,.46],[.32,.41,.31],[.19,.87,.146],[.164,1.09,.082],[.261,1.38,0],[.189,1.47,-.017],[.072,1.48,-.031],[.123,1.57,-.057],[.116,1.72,-.096],[.061,1.77,-.11],[.04,1.842,-.073],[0,1.87,-.072]]
  for(let i=0;i<steps;i++){
    s.grid(8,profile.length-1,(x,y,m,n)=>{
      const [r,h,z]=profile[n]
      return [[x*TAU,r,24],[i/steps,h,z,0]]
    })
    for(const sign of [-1,1])s.grid(6,1,(x,y)=>[[x,y*2-1,25],[i/steps,sign,0,0]])
  }
  for(let i=0;i<(lite?44:93);i++){
    const seed=[rng(),rng(),rng(),rng()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,26],seed])
  }
  return batch(root,'流光 · 瞬行',s.geo(),u,8,`
    void main(){
      float x=position.x,y=position.y,j=position.z,t=fx.x;
      float shortStep=fx.z;
      float phase=x;
      vec3 p;
      float fade=1.;
      if(j<23.5){
        float phi=info.x+x*(2.+1.4*info.y)+t*3.6;
        float r=(.28+fract(info.x)*.62+t*.73)*(1.-shortStep*.22)+y*.041;
        p=wp(vec3(cos(phi)*r,sin(phi)*r,-x*fx.y));
        p.y+=.97+sin(x*3.14159)*.12;
      }else if(j<25.5){
        phase=info.x;
        vec3 forward=-normalize(instanceMatrix[2].xyz);
        vec3 side=normalize(cross(forward,vec3(.0,1.,.0))+.00001);
        vec3 back=vec3(-side.z,0.,side.x);
        p=wp(vec3(0.,0.,-phase*fx.y));
        if(j<24.5){
          p+=side*cos(x)*y+back*(sin(x)*y*.72+info.z+t*.49);
          p.y+=info.y;
        }else{
          p+=side*(info.y*(.19+.28*x)+y*.071)+back*(x*.94+t*.49);
          p.y+=1.43-x*.34+x*.111*sin(9.*x+info.y+t*5.);
        }
        fade=.72-.34*shortStep;
      }else{
        phase=info.x;
        float angle=info.y*TAU;
        float r=.32+(.46+t)*info.z;
        p=wp(vec3(cos(angle)*r+y*.03,sin(angle)*r+y*.032,-phase*fx.y+x*(.09+.5*info.z)));
        p.y+=.96+t*.6;
      }
      fade*=1.-smoothstep(.015+.22*phase,.32+.28*phase,t*(1.+shortStep*.44));
      place(p,vec4(phase,y,j,fade));
    }`,`
    void main(){
      float j=v.z;
      vec3 blue=vec3(.037,.96,1.67),gold=vec3(2.1,1.21,.29);
      if(j>23.5&&j<25.5){
        float n=texture2D(ink,vec2(v.x+clockFX*.32,v.y*.81)).r;
        paint(vec3(.012,.17,.27),.79,(j<24.5?blue:gold)*n*.54,v.w);
      }else{
        float edge=1.-sq(v.y);
        vec3 c=mix(blue,gold,step(.57,sin(j)));
        paint(vec3(.01,.045,.052),.42,c*edge*.94,v.w);
      }
    }`)
}

const fireColors=`
  const vec3 rust=vec3(.024,.002,.002),ash=vec3(.006,.019,.031);
  const vec3 gold=vec3(2.34,1.19,.23),ivory=vec3(2.79,2.04,.87);
  const vec3 hot=vec3(2.07,.174,.014),ice=vec3(.043,1.17,1.26);
`
// Each rank follows the damage front. Blade, flame and flare share a radial
// clock so they also meet at the right point when the target is in mid-air.
function makeArmada(root,u,lite){
  const s=shape(),rnd=sequence(230972),ranks=lite?8:12
  for(let rank=0;rank<=ranks;rank++){
    const count=rank===0?1:rank*(lite?3:4)+5
    for(let i=0;i<count;i++){
      const rho=rank===0?0:(rank-.18*rnd())/ranks
      const angle=TAU*i/count+2.4*rank,k=rnd()
      const attr=kind=>[rho,angle,k,kind]
      function strip(a,b,c,d,kind){s.quad(a,b,c,d,attr(kind))}
      for(let side=0;side<(rank===0?2:1);side++){
        for(const sign of [-1,1]){
          const v=(x,y,z)=>side?[z,y,x*sign]:[x*sign,y,z]
          const rim=v(.079,.68,0),base=v(.054,.12,0),tip=v(0,0,0)
          const crest=v(0,.737,.032),ridge=v(0,.142,.021)
          strip(tip,base,ridge,tip,0)
          strip(base,rim,crest,ridge,sign>0?1:2)
          strip(base,v(.062,.12,0),v(.094,.715,0),rim,0)
          strip(crest,v(.103,.66,0),v(.211,.638,0),v(.146,.721,.009),3)
          strip(v(.211,.638,0),v(.319,.522,0),v(.287,.612,0),v(.146,.721,.009),0)
          strip(v(0,.57,.04),v(.075,.709,.038),v(0,.815,.031),v(0,.695,.049),3)
          strip(v(.022,.775,0),v(0,.77,0),v(0,.974,0),v(.019,.946,0),2)
          strip(v(0,.9,0),v(.047,.94,.021),v(0,1.,.014),v(0,.937,.045),0)
          if(!rank){
            strip(v(0,.019,.012),v(.011,.171,.034),v(.011,.662,.042),v(0,.596,.043),0)
            strip(v(.104,.68,0),v(.239,.561,0),v(.157,.588,0),v(.067,.654,0),2)
            for(let j=0;j<9;j++){
              let y=.17+.041*j
              strip(v(0,y,.041),v(.044,y+.06,.037),v(.011,y+.044,.038),v(0,y+.009,.041),3)
            }
          }
        }
      }
      s.grid(lite?3:6,1,(x,y)=>[[2*y-1,x,0],attr(4)])
      s.grid(1,1,(x,y)=>[[2*x-1,2*y-1,0],attr(5)])
    }
  }
  return batch(root,'归墟 · 天剑列阵',s.geo(),u,8,`
    void main(){
      float age=fx.x,rho=info.x,k=info.z,j=info.w;
      float central=1.-step(.001,rho);
      float eta=age-(1.15+2.15*rho);
      float emerge=smoothstep(.021,.4,age-.49*rho-.11*k);
      float drop=pow(sat(1.+eta/(.59+.14*k)),2.52);
      float a=info.y+(age-max(0.,eta+.17))*(.241+.41*(1.-rho))*(1.-2.*mod(floor(rho*${ranks}.+.41),2.));
      float spin=info.y+age*(1.53+k*.95);
      vec3 radial=vec3(sin(a),0.,cos(a));
      float l=(.78+.38*emerge)*mix(6.+5.1*k,26.,central);
      float height=mix(22.+rho*12.+7.5*k,16.,central)+1.1*sin(age*3.+info.y);
      vec3 base=radial*(rho*88.+(1.-drop)*4.7*(1.-central));
      base.y=height*(1.-drop)-min(.23,max(0.,eta)*1.92)*l;
      float tilt=(.034+.22*(1.-drop))*(1.-central);
      vec3 dir=vec3(radial.x*tilt,1.,radial.z*tilt);
      vec3 p;
      float fade=emerge*(1.-smoothstep(.026,.47,eta));
      if(fade<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
      if(j<3.5){
        vec2 xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xz;
        p=wp(base+(vec3(xz.x,0.,xz.y)+position.y*dir)*l);
      }else if(j<4.5){
        float h=position.y;
        float trail=1.-(1.-drop)*(1.-drop);
        float r=(.094+.11*trail)*l;
        vec3 w=wp(base+dir*h*(l*.96+trail*height));
        vec3 axis=mat3(instanceMatrix)*dir;
        p=w+normalize(cross(axis,cameraPosition-w)+.00001)*r*(position.x+.21*h*sin(7.*h+k*13.+age*5.));
        fade*=.43+.57*trail;
      }else{
        p=wp(base)+face(position.xy)*l*(.21+.25*drop);
        fade*=.51+1.26*drop;
      }
      place(p,vec4(position.xy,j,fade));
    }`,fireColors+`
    void main(){
      float j=v.z,age=state.x;
      float fade=v.w*smoothstep(3.2,14.,1./gl_FragCoord.w);
      if(j<3.5){
        vec3 c=j<.5?ivory:j<1.5?ash:j<2.5?vec3(.33,.041,.006):gold;
        float glint=glow(v.y-fract(age*1.9),28.);
        c+=glint*vec3(.64,.37,.051);
        paint(c*.71,1.,vec3(.024,.009,.003),fade);
      }else if(j<4.5){
        float n=texture2D(ink,vec2(v.x*.23,v.y*.61-age*1.7)).r;
        float x=v.x+.21*(n-.5);
        float core=glow(x,11.)*(1.-v.y);
        float flame=(.13+n)*glow(x,1.51)*(1.-smoothstep(.2,.99,abs(v.x)));
        flame*=1.-smoothstep(.14,1.,v.y);
        paint(rust,.67*flame,hot*flame*.89+gold*core*.85,fade);
      }else{
        float r=length(v.xy);
        float flare=glow(r,7.)+.43*glow(v.y,58.)+.38*glow(v.x,36.);
        paint(rust,0.,gold*.58*flare*(1.-smoothstep(.03,.98,r)),fade);
      }
    }`)
}

function makeVault(root,u,lite){
  const s=shape()
  s.grid(1,1,(x,y)=>[[x*2-1,y*2-1,0],[0,0,0,0]])
  for(let j=1;j<5;j++)s.grid(lite?84:164,1,(x,y)=>[[x*TAU,y*2-1,j],[0,0,0,0]])
  // A 24-petal halo suspended under the outer dial.
  for(let i=0;i<24;i++)s.grid(lite?12:24,1,(x,y)=>[[x,y*2-1,5],[TAU*i/24,0,0,0]])
  return batch(root,'归墟 · 万象重轮',s.geo(),{...u,sigil:{value:emblem(lite)}},5,`
    void main(){
      float age=fx.x,h=position.y,j=position.z;
      float r=fx.y,a=position.x;
      vec3 p;
      if(j<.5)p=vec3(position.x,0.,position.y)*r;
      else if(j<4.5){
        float speed=(mod(j,2.)*2.-1.)*.26*age;
        float b=a+speed;
        float w=j<1.5?.016:j<2.5?.026:.008;
        float radius=j<1.5?.978:j<2.5?.63:j<3.5?.83:.749;
        float lift=j<1.5?-.069:j<2.5?-.097:.04*cos(2.*b+age*.7+j)-.031;
        p=vec3(sin(b)*(radius+w*h),lift,cos(b)*(radius+w*h))*r;
      }else{
        float b=info.x+(a-.5)*.475+.24*age;
        float radius=.99-.37*sin(a*3.14159)+h*.007;
        p=vec3(sin(b)*radius,-.064-.133*sin(3.14159*a),cos(b)*radius)*r;
      }
      p.y+=.145*p.z;
      place(wp(p),vec4(position,0.));
    }`,fireColors+`
    uniform sampler2D sigil;
    void main(){
      float j=v.z,t=state.x,w=state.z,flare=state.w;
      if(j<.5){
        float r=length(v.xy);
        float spin=t*(r<.28?1.41:r<.62?-.76:r<.77?.57:-.22);
        vec2 st=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*v.xy;
        vec4 mark=texture2D(sigil,st*.5+.5);
        float n=texture2D(ink,st*.77+t*.06).r;
        float a=smoothstep(.025,.68,mark.a);
        float aura=glow(r-.92,56.)+.56*glow(r-.641,33.)+glow(r-.286,28.);
        float sun=glow(r,7.);
        vec3 enamel=mix(vec3(.002,.009,.013),vec3(.006,.071,.085),n*n)+ice*.048*sun;
        vec3 line=mix(gold*.64,ice*.93,sat((mark.g-mark.r)*2.3));
        vec3 c=line*a*(.72+.18*n+.36*flare)+ice*(aura*.27+sun*(.52+.63*flare));
        paint(enamel,.84+.16*n,c,w*(1.-smoothstep(.92,.972,r)));
      }else{
        float spike=pow(max(0.,cos(96.*v.x)),7.);
        float edge=glow(v.y,3.86);
        if(j<2.5)edge+=.58*spike*(1.-abs(v.y))+.43*glow(abs(v.y)-.79,9.);
        vec3 c=(j<4.5?gold:ice)*edge*.76+hot*.11;
        paint(rust,.42,c,(1.-sq(v.y))*.88*w);
      }
    }`)
}

// Streams of burning silk hang from the seal and sweep outwards ahead of
// the swords. Faces are narrow curved strips rather than full-screen fog.
function makeCascade(root,u,lite){
  const s=shape(),rnd=sequence(4831),n=lite?26:48
  for(let i=0;i<n;i++){
    const seed=[TAU*i/n,rnd(),rnd(),rnd()]
    s.grid(lite?12:21,2,(x,y)=>[[x,y*2-1,i],seed])
  }
  return batch(root,'归墟 · 火瀑',s.geo(),u,6,`
    void main(){
      float t=fx.x,f=fx.y,h=position.x,side=position.y;
      float reach=smoothstep(.13,1.23,t+.14*info.y);
      float angle=info.x+(1.-h)*(.75+info.z)*1.56+t*.69;
      float top=(.41+.56*info.z)*fx.z;
      float foot=(.063+.29*info.w)*(1.-f)*23.+88.*f;
      float radius=mix(foot,top,h*h);
      float y=h*(44.+.11*top*cos(angle))+(1.-reach)*(1.-h)*31.;
      vec3 p=wp(vec3(sin(angle)*radius,y,cos(angle)*radius));
      vec3 tangent=mat3(instanceMatrix)*vec3(cos(angle),0.,-sin(angle));
      float width=(.49+1.82*info.y)*(.49+.51*h);
      p+=tangent*width*(side+.18*sin(h*14.+info.y*31.+t*6.));
      place(p,vec4(side,h,info.z,info.w));
    }`,fireColors+`
    void main(){
      float t=state.x,h=v.y;
      vec2 uv=vec2(v.x*.21+v.z*5.,h*1.67+t*1.32+v.w);
      vec4 n=texture2D(ink,uv);
      float x=v.x+.31*(n.r-.5);
      float dash=fract(h+v.w+t*(1.53+v.z));
      float key=glow(dash-.34,7.);
      float fire=(.19+key)*(.37+n.r)*glow(x,2.13);
      float filament=glow(x+.17*n.b,16.)*(.14+key);
      float alpha=(1.-smoothstep(.42,.98,abs(v.x)))*smoothstep(.0,.13,h)*(1.-smoothstep(.84,1.,h));
      paint(rust,.33+fire,hot*.85*fire+gold*.8*filament,state.w*alpha*smoothstep(3.,14.,1./gl_FragCoord.w));
    }`)
}

function makeInferno(root,u,lite){
  const s=shape(),rnd=sequence(71518)
  for(let j=0;j<4;j++)s.grid(lite?84:172,j?1:4,(x,y)=>[[x*TAU,y,j],[0,0,0,0]])
  const clouds=lite?63:115
  for(let i=0;i<clouds;i++){
    const seed=[TAU*i/clouds,rnd(),rnd(),rnd()]
    s.grid(1,1,(x,y)=>[[x*2-1,y*2-1,4],seed])
  }
  for(let i=0;i<(lite?273:660);i++){
    const seed=[TAU*rnd(),rnd(),rnd(),rnd()]
    s.grid(1,1,(x,y)=>[[x,y*2-1,5],seed])
  }
  return batch(root,'归墟 · 激焰尘浪',s.geo(),u,9,`
    void main(){
      float t=fx.x,r=fx.y,x=position.x,h=position.y,j=position.z;
      if(fx.w<0.&&j>3.5){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 p;
      vec4 uv;
      if(j<3.5){
        float phi=x;
        float y=j<.5?h*(6.5+1.68*cos(x*19.+t*7.)+1.65*sin(29.*x-t*8.)):j<1.5?.13:.26;
        float stretch=j<.5?-h*3.43:j<1.5?8.*h-4.:j<2.5?3.*h-9.:-1.+h*1.7;
        float rad=max(.0,r+stretch+.6*cos(13.*x+t*2.));
        p=wp(vec3(cos(phi)*rad,y,sin(phi)*rad));
        uv=vec4(x,h,j,0.);
      }else{
        vec3 dir=vec3(cos(info.x),0.,sin(info.x));
        if(j<4.5){
          float extent=(3.34+5.49*info.y)*smoothstep(0.,15.,r);
          float dist=max(0.,r-(1.13+6.4*info.z));
          vec3 pos=dir*dist;
          pos.y=extent*(.31+.73*info.w)+fx.w*6.5;
          p=wp(pos)+face(position.xy)*extent;
          uv=vec4(x,h,j,info.w);
        }else{
          float jump=fract(info.y+t*1.37);
          vec3 start=dir*max(0.,r-jump*(6.+7.*info.z));
          float speed=4.+info.w*17.;
          vec3 vel=dir*(3.+info.z*13.);
          vel.y=speed;
          float lag=x*(.032+.045*info.w);
          start+=vel*(jump-lag);
          start.y-=7.*jump*jump;
          p=wp(start);
          p+=normalize(cross(mat3(instanceMatrix)*vel,cameraPosition-p)+.00001)*(.037+.114*info.z)*h*(1.-x*.78);
          uv=vec4(x,h,j,jump);
        }
      }
      place(p,uv);
    }`,fireColors+`
    void main(){
      float t=state.x,j=v.z,a=state.z*smoothstep(4.61,18.93,1./gl_FragCoord.w);
      if(j<.5){
        vec2 uv=vec2(v.x*6.3662+t*.5,v.y*.77-t*1.5);
        vec4 n=texture2D(ink,uv);
        float ht=v.y+.51*(n.r-.45);
        float energy=glow(ht-.14,4.2)+.22*n.z;
        float blade=glow(ht-.16,23.);
        vec3 light=hot*energy*1.55+gold*blade+gold*.32*pow(n.z,4.);
        paint(rust,.25+.73*energy,.71*light,a*(1.-smoothstep(.0,.87,ht))*(1.-smoothstep(.66,1.,v.y)));
      }else if(j<3.5){
        float h=v.y-.5;
        float core=glow(h,21.);
        float wave=glow(h,4.);
        vec3 c=(ivory*core+hot*wave)*(.87+.25*cos(v.x*29.+7.*t));
        paint(rust,.59*wave,c,a*(1.-4.*sq(h)));
      }else if(j<4.5){
        vec4 n=texture2D(ink,v.xy*.38+vec2(v.w*7.,v.w-t*.62));
        float r=length(v.xy)+.55*(.57-n.r);
        float edge=glow(r-.76,9.);
        float cloud=(1.-smoothstep(.25,.93,r))*(.19+.75*n.r);
        vec3 lit=mix(vec3(.009,.007,.008),vec3(.14,.054,.017),n.r*n.r);
        vec3 fire=hot*edge*(.18+.81*pow(n.b,3.))+.31*gold*glow(r-.66,19.);
        paint(lit,.83*cloud,fire*.43,a*(1.-smoothstep(.51,.97,length(v.xy))));
      }else{
        float hit=(1.-v.x*.81)*(1.-v.y*v.y);
        paint(rust,.31,ivory*hit*.69,a*(1.-v.w*v.w));
      }
    }`)
}
