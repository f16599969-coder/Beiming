import * as T from 'three'
const {sin,cos,PI}=Math,TAU=PI*2
const V=T.Vector3
// Build villagers as joint-labelled shells. At runtime a single set of instance
// attributes drives all limbs, cloth, head ornament and the prop in each hand.
// Local +Z is forward. The colour channel tagged "dye" takes a resident's livery.
function costume(role,close){
 const lady=role===0,vendor=role===1,watch=role===2,scribe=role===3
 const P=[],C=[],J=[],I=[],tint=new T.Color()
 const hair=0x141117,sole=0x281e20,silk=0xf6eddd,skin=0xde9c7c,
       ink=0x263444,gilt=0xd59e4c,straw=0xbe8447,leather=0x713d23,
       light=0xffdc82,rope=0x935937,red=0xce3821,jade=0x48c2a7
 // Positive tags select a set of accessories. Negative tags replace the
 // standard kit for that variant, without splitting the instance batch.
 let slot=0
 const n=close?18:8
 function vertex(x,y,z,c,joint,dye,k){
   P.push(x,y,z);J.push(joint,dye,slot)
   tint.setHex(c)
   C.push(tint.r*k,tint.g*k,tint.b*k)
 }
 // Elliptical contours, from the lowest ring to the highest. Last field
 // controls fluting of silk folds or hat pleats.
 function shell(j,c,rows,count=n,dye=0,flutes=12){
   const start=P.length/3
   for(let r=0;r<rows.length;r++){
     const [y,w,d,x=0,z=0,f=0,shade=1]=rows[r]
     for(let i=0;i<count;i++){
       const a=TAU*i/count,wrinkle=sin(a*flutes+3*y)+.3*cos(4*a+6*y),k=1+f*wrinkle
       vertex(x+w*sin(a)*k,y,z+d*cos(a)*k,c,j,dye,shade*(1+f*wrinkle*1.8))
       if(!r)continue
       const l=start+r*count+i,b=start+r*count+(i+1)%count
       I.push(l-count,b-count,l,l,b-count,b)
     }
   }
 }
 function bead(j,c,x,y,z,w,h,d=w,dye=0,s=close?10:6,r=close?6:4){
   const rows=[]
   for(let a=0;a<=r;a++){
     const t=PI*a/r,b=Math.max(.004,sin(t))
     rows.push([y-h*cos(t),w*b,d*b,x,z,0,.76+.24*a/r])
   }
   shell(j,c,rows,s,dye)
 }
 function band(j,c,y,w,d,h,x=0,z=0,k=n,dye=0){
   shell(j,c,[[y-h/2,w,d,x,z],[y+h/2,w,d,x,z]],k,dye)
 }
 const a=new V(),b=new V(),v=new V(),u=new V(),w=new V()
 function rod(j,c,from,to,r,top=r,k=close?6:4,dye=0){
   const start=P.length/3
   a.fromArray(from);b.fromArray(to)
   v.subVectors(b,a).normalize()
   u.set(0,1,0);if(Math.abs(v.y)>.95)u.set(1,0,0)
   w.crossVectors(u,v).normalize()
   u.crossVectors(v,w)
   for(let h=0;h<2;h++){
     const o=h?b:a
     for(let i=0;i<k;i++){
       const t=TAU*i/k,s=sin(t)*(h?top:r),d=cos(t)*(h?top:r)
       vertex(o.x+w.x*s+u.x*d,o.y+w.y*s+u.y*d,o.z+w.z*s+u.z*d,c,j,dye,h?1:.8)
       if(h){
         const p=start+i,q=start+(i+1)%k
         I.push(p,p+k,q,p+k,q+k,q)
       }
     }
   }
 }
 function box(j,c,x,y,z,r,h,d,dye=0){
   const start=P.length/3
   for(let dz of [-1,1])for(let dy of [-1,1])for(let dx of [-1,1]){
     vertex(x+dx*r,y+dy*h,z+dz*d,c,j,dye,dy<0?.75:1)
   }
   for(const idx of [0,2,1,1,2,3,4,5,6,6,5,7,0,1,5,0,5,4,2,7,3,2,6,7,0,6,2,0,4,6,1,3,7,1,7,5])I.push(start+idx)
 }
 // Boots and trousers. The shorter guard's coat clears the moving knee.
 for(const s of [-1,1]){
   const x=s*.098,j=s*2
   shell(j,ink,[[.089,.059,.059,x,0],[.47,.078,.083,x,.004],[.902,.09,.107,x]],close?10:6)
   shell(j,sole,[[.017,.066,.126,x,.052],[.089,.069,.137,x,.052],[.128,.057,.067,x],[.315,.063,.065,x]],close?10:6)
   if(close){
     band(j,silk,.034,.068,.132,.02,x,.052,10)
     band(j,straw,.31,.065,.067,.021,x,0,10)
   }
 }
 const hem=lady?.146:watch?.48:.32,width=lady?.319:.283
 const layers=close?30:10
 const skirt=(h,r,k=1)=>[h,width*r,width*r*.78,0,-.012,.057,k]
 shell(3,0xf5e1d6,[skirt(hem,.96,.5),skirt(hem+.043,1),skirt(.65,.823),skirt(.978,.525,.53)],layers,1,11)
 band(3,watch?gilt:0xf1bd71,hem+.023,width*.994,width*.773,.029,0,-.013,layers)
 if(close){
   shell(3,0xffdc91,[skirt(hem+.09,.986),skirt(hem+.099,.981)],layers,.1,11)
   // A second split overskirt sits in front of the pleats.
   const apron=watch?0x49464e:vendor?0x886040:lady?0xd59171:0x537a86
   const start=P.length/3
   for(let i=0;i<8;i++){
     const t=i/7,y=hem+.108+(.97-hem-.108)*t
     for(let k=0;k<7;k++){
       const a=(k-3)*.209-.17
       const radius=width*(1.102-.44*t)
       vertex(sin(a)*radius,y,cos(a)*radius*.8+.005,k===0||k===6?gilt:apron,3,lady?.56:.23,k===0||k===6?.63:1-.11*t)
       if(i*k){const q=start+i*7+k;I.push(q-8,q-7,q,q-8,q,q-1)}
     }
   }
 }
 // Chest, folded silk collar, sash and fastening.
 shell(0,watch?ink:0xfffafa,[[.882,.158,.11,0,0,0,.61],[1,.144,.104],[1.17,.178,.132],[1.307,.211,.124],[1.35,.174,.092],[1.39,.063,.061]],n,watch?.18:1)
 band(0,watch?leather:0x422c31,.954,.162,.135,.112)
 band(0,gilt,.934,.166,.14,.019)
 band(0,lady?red:gilt,1.001,.162,.132,.011)
 box(0,gilt,0,.975,.137,.047,.034,.008)
 band(0,skin,1.415,.063,.065,.146)
 for(const s of [-1,1]){
   const collar=watch?0xac6351:vendor?0xc9b69d:lady?0xffdcb9:0xc2d2cd
   const upper=[s*.065,1.389,.059],bend=[s*.074,1.321,.111]
   const lower=s===1?[-.128,1.109,.105]:[.029,1.215,.137]
   rod(0,collar,upper,bend,.021,.025)
   rod(0,collar,bend,[s*.008,1.234,.139],.025,.023)
   rod(0,collar,[s*.008,1.234,.139],lower,.023,.016)
   bead(0,collar,...lower,.015,.015,.015,0,6,4)
   if(close){
      bead(0,collar,...bend,.024,.025,.024,0,6,5)
      rod(0,gilt,[s*.09,1.331,.124],[s*.016,1.22,.155],.003)
      for(let i=0;i<5;i++){
        const ang=1.78+.183*i
        const center=[s*.152*cos(ang),1.175-i*.031,.143*sin(ang)]
        bead(0,gilt,...center,.006,.005,.005,0,5,4)
      }
      bead(0,jade,.006,.979,.151,.022,.022,.009)
      rod(0,gilt,[s*.125,.951,.082],[s*.166,.727,.127],.004)
      bead(0,jade,s*.166,.719,.127,.022,.024,.018)
      rod(0,red,[s*.168,.71,.128],[s*.186,.604,.145],.008,.018)
   }
   const x=s*.261
   shell(s,0xfffcfa,[[.861,.103,.094,x,0,.03,.54],[.92,.113,.106,x,0,.045],[.993,.121,.12,s*.263,-.036,.048],[1.091,.119,.103,s*.245,-.05,.053],[1.174,.083,.088,s*.233,-.024],[1.277,.091,.088,s*.204],[1.325,.066,.072,s*.188],[1.343,.017,.013,s*.176]],close?14:7,1,6)
   band(s,watch?leather:ink,.892,.12,.106,.083,x)
   band(s,gilt,.854,.119,.108,.014,x)
   bead(s,skin,x,.807,.012,.039,.077,.043)
   if(close){
     bead(s,skin,x-s*.034,.817,.043,.024,.052,.022)
     for(let i=0;i<3;i++)band(s,light,.909+i*.021,.12,.108,.006,x,0,14)
     if(watch){
       shell(s,0x393439,[[1.156,.141,.119,s*.218],[1.267,.117,.113,s*.216],[1.36,.057,.066,s*.19]],12)
       for(let i=0;i<3;i++)band(s,gilt,1.163+i*.05,.14-i*.009,.123-i*.003,.012,s*.219,0,12)
     }
   }
 }
 // Jaw, cheeks, ears, nose and side locks. Side locks meet a swept cap,
 // bun, comb and a distinct headdress for each occupation.
 shell(4,skin,[[1.428,.018,.028,0,.058,0,.76],[1.453,.052,.056,0,.047,0,.79],[1.477,.072,.083,0,.023,0,.9],[1.503,.085,.094,0,.013],[1.525,.092,.103,0,.01],[1.541,.092,.098,0,.011,0,.88],[1.568,.095,.101,0,.01],[1.614,.095,.094,0,.015],[1.685,.061,.057,0,.008],[1.694,.009,.017]],n)
 shell(4,hair,[[1.423,.05,.06,0,-.066],[1.491,.102,.077,0,-.044],[1.576,.109,.089,0,-.022],[1.622,.114,.117,0,-.004],[1.677,.104,.111,0,-.01],[1.721,.051,.06,0,-.018],[1.729,.001,.001]],n)
 if(close){
   bead(4,0xe4a682,0,1.514,.11,.014,.029,.016);bead(4,0xe0a180,0,1.503,.117,.016,.011,.015)
   bead(4,0xac483c,0,1.473,.107,.026,.006,.006)
   for(let s of [-1,1]){
     bead(4,skin,s*.094,1.522,-.002,.018,.035,.021)
     bead(4,0x3d2320,s*.037,1.541,.103,.016,.004,.005);bead(4,0x181621,s*.036,1.539,.106,.006,.005,.006)
     bead(4,0xfffbee,s*.037,1.543,.111,.0016,.0016,.0016,0,4,3)
     rod(4,0x3c2b23,[s*.02,1.559,.111],[s*.062,1.565,.088],.004,.002)
     rod(4,hair,[s*.074,1.618,.084],[s*.097,1.519,.035],.029,.009)
     for(let i=0;i<4;i++){
        rod(4,hair,[s*(.08-.002*i),1.63-.007*i,.077+.005*i],[s*(.091-.002*i),1.482-.02*i,.049+.006*i],.005,.001)
      }
      rod(4,hair,[s*.064,1.623,.089],[s*.004,1.591,.113],.021,.002)
      if(!lady&&vendor){rod(4,hair,[0,1.49,.116],[s*.044,1.471,.093],.006,.004)}
      if(lady){
       rod(4,gilt,[s*.102,1.515,.008],[s*.105,1.455,.009],.003)
       bead(4,jade,s*.105,1.454,.009,.01,.018,.01)
     }
   }
 }
 if(vendor){
   shell(4,straw,[[1.634,.282,.282],[1.657,.278,.273],[1.814,.043,.04],[1.822,.001,.001]],close?32:10)
   band(4,leather,1.646,.284,.282,.014,0,0,close?32:10)
   if(close){
     for(let j=0;j<22;j++){
       const a=TAU*j/22
       rod(4,j%2?rope:gilt,[sin(a)*.274,1.659,cos(a)*.274],[sin(a)*.04,1.815,cos(a)*.04],.004)
     }
   }
   // Lantern keeper on the night watch.
   slot=3
   rod(1,leather,[.266,.81,.014],[.388,.686,.058],.013)
   shell(1,0xff6b27,[[.387,.082,.082,.388,.058],[.426,.144,.144,.388,.058],[.532,.168,.168,.388,.058],[.652,.135,.135,.388,.058],[.686,.083,.083,.388,.058]],close?16:8)
   for(let y of [.389,.683])band(1,gilt,y,.098,.098,.036,.388,.058,10)
   rod(1,red,[.388,.41,.058],[.388,.232,.058],.011,.026)
   if(close)for(let i=0;i<9;i++)band(1,red,.429+i*.025,.171-.031*((i-4)/4)**2,.171-.031*((i-4)/4)**2,.006,.388,.058,16)
   slot=-3
   // Reed basket with a rigid, arched handle.
   shell(1,0x9b5c29,[[.36,.008,.008,.31],[.371,.154,.143,.31],[.58,.211,.174,.31],[.588,.185,.156,.31]],close?16:8)
   band(1,gilt,.558,.21,.177,.03,.31)
   for(const s of [-1,1])rod(1,rope,[.308,.579,s*.167],[.28,.84,0],.015)
   if(close){
     for(let i=0;i<5;i++){
       bead(1,i%2?0xefa934:0xa74223,.31+.089*sin(i*5),.586+.018*i,.074*cos(i*5),.061,.057)
       band(1,leather,.401+.03*i,.166+.009*i,.151+.006*i,.009,.31)
     }
   }
 }else{
   band(4,watch?red:ink,1.658,.115,.121,.047)
   bead(4,hair,0,1.74,-.04,.072,.088,.071)
   band(4,gilt,1.712,.065,.076,.023,0,-.038)
   if(close)rod(4,gilt,[-.118,1.756,-.044],[.121,1.734,-.044],.007)
 }
 slot=0
 if(lady){
   shell(0,hair,[[.798,.009,.019,.05,-.185],[1.193,.076,.053,.025,-.155],[1.451,.084,.074,0,-.084],[1.617,.09,.08,0,-.068]],close?16:7)
   // Brocade fan with a jade pendant.
   slot=3
   rod(1,gilt,[.241,.838,.021],[.406,.589,.073],.013)
   bead(1,gilt,.402,.59,.074,.158,.162,.012,0,close?16:7,close?12:5)
   bead(1,silk,.402,.59,.074,.148,.15,.015,0,close?16:7,close?12:5)
   if(close){
     rod(1,ink,[.343,.46,.089],[.435,.691,.089],.008,.002)
     for(let i=0;i<7;i++)bead(1,i%2?red:0xf68870,.414+.066*sin(i*1.8),.636+.071*cos(i*1.8),.09,.016,.017,.005,0,6,4)
   }
   rod(1,jade,[.4,.445,.073],[.4,.292,.073],.006,.014)
   slot=-3
   // Oil-paper parasol. The grip and shaft rotate as one piece with the arm.
   rod(1,rope,[.26,.724,.02],[.454,2.147,.171],.012,.015)
   shell(1,0xffc8bc,[[1.929,.646,.646,.432,.15],[2.004,.561,.561,.435,.158],[2.145,.087,.087,.45,.163],[2.149,.001,.002,.45,.163]],close?24:12,.74)
   band(1,gilt,1.929,.648,.646,.018,.432,.15,close?24:12)
   if(close){
     for(let i=0;i<18;i++){
       const angle=TAU*i/18
       rod(1,0x8c4930,[.439,2.124,.162],[.432+sin(angle)*.643,1.918,.15+cos(angle)*.643],.005,.004,4)
       if(i%3===1)rod(1,red,[.432+sin(angle)*.643,1.918,.15+cos(angle)*.643],[.432+sin(angle)*.643,1.842,.15+cos(angle)*.643],.005,.009)
     }
     for(let i=0;i<5;i++)bead(4,i%2?0xca2931:0xffdd89,.069+.035*sin(i*3),1.754+.039*cos(i*3),-.015,.026,.022)
   }
 }else if(watch){
   band(4,ink,1.689,.124,.125,.1)
   band(4,gilt,1.642,.124,.126,.012)
   shell(4,ink,[[1.735,.124,.125],[1.81,.044,.064],[1.819,.006,.007]],n)
   bead(4,gilt,0,1.68,.126,.021,.033,.014)
   rod(4,red,[0,1.807,0],[0,1.879,-.166],.027,.045)
   rod(4,red,[0,1.879,-.166],[0,1.716,-.253],.045,.007)
   // Sabre patrols use a short, forward-pointing steel blade.
   slot=3
   rod(1,leather,[.266,.834,-.107],[.293,.775,.152],.021)
   rod(1,gilt,[.274,.895,.152],[.312,.656,.152],.019)
   rod(1,0xcad9df,[.293,.775,.152],[.392,.639,.812],.053,.043,4)
   rod(1,0xf2fcff,[.392,.639,.812],[.428,.683,1.037],.043,.001,4)
   slot=-3
   // Steel spear with a chased socket and scarlet horse-hair.
   rod(1,leather,[.269,.101,.06],[.269,1.994,.019],.017)
   rod(1,0xdeb982,[.269,1.773,.021],[.269,1.913,.02],.023)
   rod(1,red,[.269,1.937,.021],[.303,1.686,.012],.019,.058)
   rod(1,0xc5d7d8,[.269,1.944,.019],[.269,2.235,.019],.047,.001,4)
   slot=0
   if(close)for(let i=0;i<7;i++){
     band(0,0x745740,1.018+i*.035,.159+i*.005,.123+i*.005,.013)
   }
 }else if(scribe){
   // A pilgrim with a forked bronze staff.
   slot=3
   rod(1,leather,[.27,.098,.026],[.27,1.743,.026],.018)
   rod(1,gilt,[.27,1.61,.026],[.27,1.796,.026],.026)
   bead(1,jade,.27,1.819,.026,.04,.05,.04,0,8,5)
   for(const s of [-1,1]){
     rod(1,gilt,[.27,1.695,.026],[.27+s*.093,1.824,.026],.023,.018)
     rod(1,gilt,[.27+s*.093,1.824,.026],[.27+s*.059,1.942,.026],.018,.005)
     rod(1,red,[.27+s*.093,1.824,.026],[.27+s*.105,1.615,.026],.007,.016)
   }
   slot=-3
   box(0,rope,0,1.157,-.224,.197,.239,.096)
   for(let i=0;i<3;i++){
     const x=(i-1)*.115
     band(0,silk,1.39,.054,.054,.231+i*.033,x,-.226)
     band(0,leather,1.502+i*.016,.048,.048,.016,x,-.226)
     box(0,straw,0,.966+i*.192,-.224,.207,.019,.106)
   }
   for(const s of [-1,1])rod(0,leather,[s*.109,1.348,-.248],[s*.125,1.316,.113],.022,.021)
 }
 // Festival masks are curved to the cheeks. Gilded brows and a pointed
 // nose echo the two colours of the temple's guardian figures.
 slot=2
 const mask=lady||scribe?0xf1e3d8:0x242027,paint=lady||scribe?red:gilt
 shell(4,mask,[[1.48,.025,.028,0,.112],[1.51,.089,.049,0,.078],[1.551,.105,.066,0,.074],[1.591,.093,.052,0,.072],[1.605,.053,.036,0,.081]],close?16:8)
 for(const s of [-1,1]){
   rod(4,mask,[s*.071,1.563,.087],[s*.136,vendor?1.616:1.696,.071],.037,.003)
   if(close){
     rod(4,paint,[s*.077,1.578,.111],[s*.128,vendor?1.61:1.675,.086],.012,.001)
     rod(4,0x120e10,[s*.019,1.535,.137],[s*.079,1.561,.119],.013,.003)
     rod(4,paint,[s*.02,1.561,.137],[s*.081,1.58,.115],.006,.001)
     rod(4,paint,[s*.027,1.519,.133],[s*.091,1.54,.11],.005,.001)
     bead(4,light,s*.039,1.544,.144,.005,.005,.003,0,6,4)
   }
 }
 if(close){
   bead(4,gilt,0,1.583,.127,.008,.02,.007,0,6,4)
   bead(4,paint,0,1.495,.142,.016,.01,.006,0,6,4)
 }
 // Cloud collar and long embroidered shoulder streamers.
 slot=3
 shell(0,lady||scribe?silk:ink,[[1.222,.277,.155,0,0,.05],[1.292,.269,.153],[1.381,.127,.089],[1.396,.069,.075]],close?18:8,.22)
 band(0,gilt,1.23,.278,.16,.018)
 for(let s of [-1,1]){
   rod(0,red,[s*.139,1.34,-.087],[s*.148,.573,-.229],.028,.052,4,.53)
   rod(0,gilt,[s*.148,.573,-.229],[s*.148,.535,-.23],.053,.055,4)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3))
 g.setAttribute('color',new T.Float32BufferAttribute(C,3))
 g.setAttribute('garment',new T.Float32BufferAttribute(J,3))
 g.setIndex(I);g.computeVertexNormals()
 return g
}

// Reuse the city's atmospheric lighting and shadow receiver. Four channels
// each for gait, response and appearance keep the instance layout compact.
function silk(){
 const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:23,specular:0x201813})
 m.customProgramCacheKey=()=> 'bei-min-crowd-4'
 m.onBeforeCompile=s=>{
   s.vertexShader=`
   attribute vec3 garment;
   attribute vec4 gait, mood, livery;
   varying vec4 cloth;
   varying vec3 spirit;
   mat2 revolve(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   `+s.vertexShader.replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     float part=garment.x;
     float side=sign(part);
     float id=abs(part);
     float phase=gait.x, pace=gait.y, idle=gait.z, nod=gait.w;
     float invoke=mood.x, stagger=mood.y, cower=mood.z, tense=mood.w;
     float sw=sin(phase)*pace;
     vec3 q=position;
     float breathe=idle*.012+.028*pace*abs(cos(phase));
     float lean=.08*pace+.21*invoke-.33*stagger+.69*cower;
     
     float speed=smoothstep(.2,1.,pace);
     float prop=mod(livery.w,4.), variant=floor(livery.w*.25);
     if(id==1.){
       bool freeHand=side<0.;
       float h=freeHand?.61*sw-.15-.36*nod-.40*tense-1.47*invoke: -sw*(prop>1.5?.25:.084);
       if(freeHand&&q.y<1.11){
         mat2 bend=revolve(-.34-.36*nod-.49*tense+.68*invoke);
         q.y-=1.11;q.yz=bend*q.yz;q.y+=1.11;
         objectNormal.yz=bend*objectNormal.yz;
       }
       mat2 r=revolve(h);
       q.y-=1.286;
       q.yz=r*q.yz;q.y+=1.286;
       objectNormal.yz=r*objectNormal.yz;
       q.x+=side*(.013+.083*invoke+.072*cower)*(1.-smoothstep(.72,1.32,q.y));
     }
     if(id==2.){
       float swing=side*sw;
       float amount=swing*(.50+.25*speed);
       float lift=max(0.,-cos(phase)*side)*pace;
       float knee=(.45+.24*speed)*lift+.48*cower;
       float leg=-amount-.4*knee-.3*cower;
       if(q.y<.455){
         mat2 b=revolve(knee);
         q.y-=.46;
         q.yz=b*q.yz;q.y+=.46;
         objectNormal.yz=b*objectNormal.yz;
       }
       mat2 r=revolve(leg);
       q.y-=.86;
       q.yz=r*q.yz;q.y+=.86;
       objectNormal.yz=r*objectNormal.yz;
       q.y=max(.006,q.y-(1.-smoothstep(.09,.47,position.y))*.41*leg*leg);
     }else if(id==3.){
       float flutter=(1.-smoothstep(.12,.98,q.y));
       q.z-=flutter*(pace*.076+.045*idle+.051);
       q.z+=.17*sw*flutter*sin(12.*q.x);
       q.z+=sign(position.z)*.212*flutter*pace;
       q.x+=flutter*(.028*nod+.045*sw);
     }
     if(id==4.){
       mat2 r=revolve(.24*nod-.11*sw);
       q.xz=r*q.xz;
       objectNormal.xz=r*objectNormal.xz;
     }
     if(id!=2.&&id!=3.){
       mat2 r=revolve(lean);
       q.y-=.954;q.yz=r*q.yz;q.y+=.954;
       objectNormal.yz=r*objectNormal.yz;
       mat2 l=revolve(-.125*sw-.36*invoke+.14*cower);
       q.xz=l*q.xz;objectNormal.xz=l*objectNormal.xz;
       q.y+=breathe;
     }
     q.x+=.012*sw;
     q.y=max(.006,q.y-.211*cower*smoothstep(.12,.78,q.y));
     if((garment.z>.5&&abs(garment.z-variant)>.4)||(garment.z<-.5&&abs(garment.z+variant)<.4))q=vec3(0.,1.,0.);
     vColor.rgb*=mix(vec3(1.),livery.rgb,garment.y);
     vColor.rgb*=.46+.43*smoothstep(.02,.92,q.y);
     cloth=vec4(position,garment.y);
     spirit=vec3(stagger,invoke,tense);
   `).replace('#include <begin_vertex>', 'vec3 transformed=q;')
   s.fragmentShader='varying vec4 cloth;varying vec3 spirit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float k=cloth.w;
     vec2 weave=vec2(cloth.x+.54*cloth.z,cloth.y)*271.;
     float thread=cos(weave.x)*cos(weave.y);
     float fibers=1.-smoothstep(.35,6.,length(fwidth(weave)));
     float curl=sin(weave.y*.239+1.8*cos(weave.x*.354)) +cos(weave.x*.419);
     float flow=sin(76.*cloth.x+3.*sin(10.*cloth.y)+14.*cloth.z);
     diffuseColor.rgb*=1.-k*(.12+.17*flow+.097*sin(163.*cloth.x+18.*cloth.y));
     diffuseColor.rgb*=1.+k*fibers*(thread*.16+.092*curl);
     float trim=(1.-smoothstep(.026,.11,abs(curl-.96)))*smoothstep(.16,.31,k);
     diffuseColor.rgb+=vec3(.2,.093,.025)*trim*fibers;
     totalEmissiveRadiance+=vec3(1.47,.24,.035)*spirit.x+
        vec3(.26,.069,.016)*spirit.y*max(.2,cloth.y)+vec3(.035,.003,.001)*spirit.z;
   `)
 }
 return m
}

export function crowd(root,degrees){
 const shared=silk(),models=[]
 for(let i=0;i<8;i++){
   const g=costume(i%4,i<4)
   const m=new T.InstancedMesh(g,shared,degrees)
   for(const n of ['gait','mood','livery']){
     g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(degrees*4),4).setUsage(T.DynamicDrawUsage))
   }
   m.count=0;m.frustumCulled=false;m.receiveShadow=i<4
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.name=['执伞客','行商','巡城卫','负笈客'][i%4]
   models.push(m);root.add(m)
 }
 const plane=new T.PlaneGeometry(2.5,2.5)
 plane.rotateX(-PI/2)
 plane.setAttribute('signal',new T.InstancedBufferAttribute(new Float32Array(degrees*2),2).setUsage(T.DynamicDrawUsage))
 const shadow=new T.InstancedMesh(plane,new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`attribute vec2 signal;varying vec2 v,ring;
     void main(){v=uv*2.-1.;ring=signal;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v,ring;
   void main(){
     float d=length(v);
     float ink=pow(1.-smoothstep(.025,.69,d),1.72);
     float red=exp(-abs(d-(.65-.19*ring.y))*56.)*ring.x;
     float glow=exp(-abs(d-(.65-.19*ring.y))*8.)*ring.x;
     float danger=clamp((.53+.47*ring.y)*(red+.27*glow),.0,1.);
     gl_FragColor=vec4(mix(vec3(.005,.006,.014),vec3(2.8,.2,.016),danger),max(.9*ink,danger));
   }`
 }),degrees)
 shadow.renderOrder=4;shadow.frustumCulled=false;shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
 shadow.name='护城 · 烽色';root.add(shadow)
 const obj=new T.Object3D()
 function append(v,t,detail){
   const mesh=models[v.role+(detail?0:4)],i=mesh.count++
   const {gait,mood,livery}=mesh.geometry.attributes
   const tempo=t+v.seed,accent=v.tint
   gait.setXYZW(i,v.cycle,v.gait,sin(tempo*2.2),sin(tempo*1.17)*(.51+cos(tempo*.47)*.47))
   mood.setXYZW(i,v.cast,v.stagger,v.cower,v.ready?1:0)
   livery.setXYZW(i,accent.r,accent.g,accent.b,v.role+4*(1+Math.floor(v.seed*29)%3))
   obj.position.copy(v.pos)
   obj.rotation.y=v.yaw
   obj.scale.set(v.breadth,v.height,v.breadth)
   obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
   const j=shadow.count++
   obj.matrix.elements[13]+=.024
   shadow.setMatrixAt(j,obj.matrix)
   shadow.geometry.attributes.signal.setXY(j,v.ready?1:0,v.cast)
 }
 function begin(){
   for(const m of models)m.count=0
   shadow.count=0
 }
 function upload(attr,count){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,count*attr.itemSize)
   attr.needsUpdate=true
 }
 function commit(){
   for(const m of models){
     m.visible=m.count>0
     if(!m.count)continue
     upload(m.instanceMatrix,m.count)
     for(const n of ['gait','mood','livery'])upload(m.geometry.attributes[n],m.count)
   }
   shadow.visible=shadow.count>0
   if(shadow.count){
     upload(shadow.instanceMatrix,shadow.count)
     upload(shadow.geometry.attributes.signal,shadow.count)
   }
 }
 return {begin,append,commit}
}
