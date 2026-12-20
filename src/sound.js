// Tide music: D pentatonic, a bowed drone and a plucked string. The score
// advances on the audio clock so that pauses never catch up in a burst.
import roarUrl from '../assets/immortal/roar.mp3'
export function makeAudio(kunUrl) {
  let dragonVoice,roarNext=0,roarCount=0
  let submerged,voice=null, ctx, main, mix, spatial, music, wet, noise, whale, room, scoreLP, wind;
  let volume=.78, muted=false, sleepTimer=0, below=false, nextBeat=0, beat=0;
  let nextChime=0, nextStep=0, nextWhale=0, stepSign=1;
  const up=[0,1,0], front=[0,0,-1];
  const pitch=midi=>440*Math.pow(2,(midi-69)/12);
  const pick=arr=>arr[Math.floor(Math.random()*arr.length)];
  function gain(dest,v=1){const g=ctx.createGain();g.gain.value=v;g.connect(dest);return g}
  function filter(dest,type,f,q=.707){
    const g=ctx.createBiquadFilter();g.type=type;g.frequency.value=f;g.Q.value=q;g.connect(dest);return g;
  }
  function stereo(dest,pan){
    if(!ctx.createStereoPanner)return dest;
    const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(dest);return p;
  }
  function at(x,y,z,d=7){
    const p=ctx.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';
    p.refDistance=d;p.maxDistance=1200;p.rolloffFactor=.64;
    p.setPosition(x,y,z);p.connect(spatial);return p;
  }
  function envelope(dest,t,attack,decay,level){
    const g=gain(dest,0);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(level,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);
    return g;
  }
  function tone(dest,t,f,a,len,amp,end=f,type='sine'){
    const o=ctx.createOscillator();o.type=type;
    o.frequency.setValueAtTime(f,t);
    if(end!==f)o.frequency.exponentialRampToValueAtTime(end,t+a+len*.57);
    o.connect(envelope(dest,t,a,len,amp));o.start(t);o.stop(t+a+len+.02);return o;
  }
  function hiss(dest,t,f,q,a,len,amp,mode='bandpass'){
    const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;
    s.connect(filter(envelope(dest,t,a,len,amp),mode,f,q));
    s.start(t,Math.random()*2);s.stop(t+a+len+.01);
  }
  function prepareRoom(){
    const sr=ctx.sampleRate;
    noise=ctx.createBuffer(1,sr*4,sr);
    const n=noise.getChannelData(0);
    for(let i=0;i<n.length;i++)n[i]=Math.random()*2-1;
    const ir=ctx.createBuffer(2,Math.floor(sr*2.6),sr);
    for(let ch=0;ch<2;ch++){
      const a=ir.getChannelData(ch);
      let prev=0;
      for(let i=Math.floor(sr*.025);i<a.length;i++){
        prev=prev*.65+(Math.random()*2-1)*.35;
        a[i]=prev*Math.exp(-i*2.95/sr);
      }
      for(const t of [.041,.079,.117,.173])a[Math.floor(sr*(t+ch*.0036))]+=.8;
    }
    const reverb=ctx.createConvolver();reverb.buffer=ir;reverb.connect(mix);
    wet=gain(reverb,.36);spatial.connect(wet);music.connect(gain(reverb,.65));
    // Broad, discrete wall returns become audible inside the well.
    const delay=ctx.createDelay(.42); delay.delayTime.value=.253;
    room=gain(delay,0);spatial.connect(room);
    const damping=filter(mix,'lowpass',1750);delay.connect(damping);damping.connect(gain(delay,.39));
    const echo=ctx.createDelay(1.2);echo.delayTime.value=.9375;
    music.connect(gain(echo,.19));echo.connect(reverb);
    echo.connect(gain(echo,.205));
  }
  function atmosphere(){
    wind=[];
    for(let i=0;i<3;i++){
      const dest=stereo(mix,[-.68,.63,.02][i]);
      const f=filter(dest,i===2?'lowpass':'bandpass',[455,760,175][i],[.51,.8,.6][i]);
      const a=gain(f,.001);
      const s=ctx.createBufferSource();s.loop=true;s.buffer=noise;s.playbackRate.value=.78+.14*i;s.connect(a);
      s.start(ctx.currentTime,i*1.175);
      wind.push({a:a.gain,f:f.frequency});
    }
  }
  // One damped string with a stiff, slightly inharmonic upper register.
  function zither(dest,t,n,level,pan=0){
    const f=pitch(n),d=stereo(dest,pan);
    for(const [r,w,l] of [[1,1,5.8],[1.998,.33,3.2],[3.009,.24,2.1],[4.018,.128,1.35],[5.03,.049,.69]]){
      tone(d,t,f*r*1.004,.006,l,level*w,f*r);
    }
    hiss(d,t,1790,.74,.002,.086,level*.79);
    tone(d,t,f*.5,.006,.27,level*.33);
  }
  function chord(t,n){
    for(const [midi,pan,amp] of [[n,-.14,.051],[n+12,.13,.037],[n+19,-.51,.022],[n+24,.51,.012]]){
      const f=pitch(midi),d=stereo(music,pan);
      const o=tone(d,t,f,2.6,13.5,amp,f*.999,'triangle');
      const depth=gain(o.detune,3.6);
      const lfo=ctx.createOscillator();lfo.frequency.value=.19+Math.random()*.11;
      lfo.connect(depth);lfo.start(t);lfo.stop(t+17);
      tone(d,t+.06,f*1.0017,2.7,14,amp*.69,f*1.0024);
    }
  }
  function flute(t,n){
    const d=stereo(music,.28),f=pitch(n);
    const o=tone(d,t,f*.973,.48,6,.031,f);
    o.frequency.setTargetAtTime(f,t+.12,.106);
    const l=ctx.createOscillator();l.frequency.value=4.7;
    const g=envelope(o.detune,t,.69,6,10);l.connect(g);l.start(t);l.stop(t+7);
    tone(d,t,f*2,.59,4.3,.005);
    hiss(d,t,1150,1.8,.29,4.5,.032);
  }
  const motifs=[
    [[0,50],[2.5,57],[3,62],[5,64],[6,69],[9,66],[11.5,64],[12,62]],
    [[0,47],[2,54],[4,59],[5.5,62],[7,64],[10,69],[10.5,71],[13,66]],
    [[0,43],[1.5,50],[3,57],[5.5,62],[6,66],[8,69],[10,74],[13,71]],
    [[0,45],[1,52],[2,57],[6,64],[7,62],[9.5,59],[10,57],[12,50]],
  ];
  function score(now){
    if(nextBeat<now-.3)nextBeat=now+.03;
    while(nextBeat<now+.35){
      const bar=Math.floor(beat/32)%4, b=(beat%32)*.5;
      if(b===0||b===8)chord(nextBeat,[38,35,31,33][bar]);
      if(b===8&&bar===1)flute(nextBeat,76);
      if(b===4&&bar===3)flute(nextBeat,69);
      for(const [when,n] of motifs[bar])if(b===when){
        const high=beat>127&&Math.floor(beat/128)%2===1&&b>4&&n<=64;
        zither(music,nextBeat,n+(high?12:0),.045+Math.random()*.023,Math.sin(beat*1.489)*.42);
      }
      nextBeat+=.46875;beat++;
    }
    if(now>=nextChime){
      const d=stereo(spatial,Math.random()*1.6-.8);
      let f=pitch(pick([81,83,86,88]));
      for(let i=0;i<3;i++){
        const t=now+i*.25+Math.random()*.18;
        tone(d,t,f,.009,3.1,.011/(1+i));
        tone(d,t,f*2.78,.01,1.32,.002);
        f*=1.5;
      }
      nextChime=now+15+Math.random()*18;
    }
  }
  function start(){
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine)return;
    if(!ctx){
      try{ctx=new Engine({latencyHint:'interactive'})}catch{return}
      main=gain(ctx.destination,0);
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-13;limiter.knee.value=8;limiter.ratio.value=6;
      limiter.attack.value=.003;limiter.release.value=.25;limiter.connect(main);
      submerged=filter(limiter,'lowpass',19800,.65);mix=filter(submerged,'highpass',26,.55);
      spatial=gain(mix,1);scoreLP=filter(mix,'lowpass',6800);music=gain(scoreLP,.94);
      prepareRoom();atmosphere();nextBeat=ctx.currentTime+.09;nextChime=ctx.currentTime+8;
      fetch(roarUrl).then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)).then(b=>{dragonVoice=b}).catch(()=>{})
      if(kunUrl)fetch(kunUrl).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
        .then(b=>{whale=b}).catch(()=>{ /* The synthesized vocal remains available offline. */ });
    }
    suspend(false);
  }
  function suspend(paused){
    muted=paused;clearTimeout(sleepTimer);
    if(!ctx)return;
    if(paused){
      main.gain.setTargetAtTime(0,ctx.currentTime,.018);
      sleepTimer=setTimeout(()=>{if(muted)ctx.suspend().catch(()=>{})},105);
    }else{
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
      main.gain.setTargetAtTime(volume,ctx.currentTime,.07);
    }
  }
  function setVolume(value){
    volume=Math.max(0,Math.min(1,value));
    if(main&&!muted)main.gain.setTargetAtTime(volume,ctx.currentTime,.021);
  }
  function update(t,camera,underground=false,whalePosition,rush=0,wake=0,cloud=0,sea=0){
    if(!ctx||muted||ctx.state!=='running')return;
    const now=ctx.currentTime,listener=ctx.listener;
    submerged.frequency.setTargetAtTime(19800*Math.exp(-sea*2.71),now,.094);
    if(voice&&whalePosition){
      if(now>nextWhale+7)voice=null;
      else voice.setPosition(whalePosition.x+18,whalePosition.y,whalePosition.z)
    }
    const e=camera.matrixWorld.elements;
    front[0]=-e[8];front[1]=-e[9];front[2]=-e[10];
    up[0]=e[4];up[1]=e[5];up[2]=e[6];
    if(listener.positionX){
      listener.positionX.value=e[12];listener.positionY.value=e[13];listener.positionZ.value=e[14];
      listener.forwardX.value=front[0];listener.forwardY.value=front[1];listener.forwardZ.value=front[2];
      listener.upX.value=up[0];listener.upY.value=up[1];listener.upZ.value=up[2];
    }else{
      listener.setPosition(e[12],e[13],e[14]);listener.setOrientation(...front,...up);
    }
    if(below!==!!underground){
      below=!!underground;
      wet.gain.setTargetAtTime(below?.89:.36,now,.45);
      room.gain.setTargetAtTime(below?.38:0,now,.4);
      scoreLP.frequency.setTargetAtTime(below?550:6800,now,.67);
      music.gain.setTargetAtTime(below?.65:.94,now,.59);
    }
    for(let i=0;i<3;i++){
      const wave=.5+.5*Math.sin(t*.37+i*1.3+Math.sin(i*3+t*.581));
      const v=below?(i===2?.21:.016):[.106+rush*.17+wake*.22,.076+wake*.21+cloud*.16,.17+.31*rush+cloud*.09][i];
      wind[i].a.setTargetAtTime(v*(.43+.72*wave)*(1.-sea*.56)+(i===2?.25*sea:0),now,.22);
      wind[i].f.setTargetAtTime([420+rush*500,760+2450*wake+cloud*700,146+cloud*190][i]*(.7+wave*.58),now,.14);
    }
    score(now);
  }
  const accents={roarCast:0,dragonHit:0,ascend:0,rupture:0,stormCast:0,impactHeavy:0,boltHit:0,shatter:0,venom:0,invoke:0,stepWind:0}
  function play(name,x=0,y=0,z=0){
    if(!ctx||muted)return;
    const t=ctx.currentTime+.008;
    // Keep repeated casts articulate even when several keys are held.
    if(name in accents){
      if(t<accents[name])return
      accents[name]=t+(name==='rupture'?.43:name==='ascend'?.37:.145)
    }
    if(name==='lastHeaven'||name==='wardRise'||name==='fractureSky'){
      const d=at(x,y,z,87),tear=name==='fractureSky',ward=name==='wardRise'
      if(tear){
        tone(d,t,121,.018,2.52,.165,26,'triangle')
        hiss(d,t,320,.73,.008,1.76,.25)
        for(let j=0;j<9;j++){
           const a=t+j*.056+.036*Math.sin(8.66*j)
           tone(d,a,1083+127*j,.004,.4+j*.15,.035,530+94*j)
           hiss(d,a,1750+467*j,1.26,.002,.171,.072)
        }
      }else{
        const dt=ward?.13:.066
        for(let j=0;j<7;j++){
          const f=[146.83,220,293.66,329.63,440,587.33,880][j]
          tone(d,t+dt*j,f,.016,1.94,.051,ward?f:f*1.7)
          tone(d,t+dt*j,f*2.017,.007,.93,.016,f*2.006)
        }
        hiss(d,t,ward?895:550,.62,.49,1.72,.23)
        tone(d,t,ward?110:41,.13,2.09,.18,ward?82:79)
        if(!ward)tone(d,t+.96,106,.01,2.97,.17,26)
      }
      return
    }
    if(name==='warning'){
      const d=at(x,y,z,32)
      for(let j=0;j<3;j++){
        const u=t+j*.43
        tone(d,u,181-j*13,.008,.51,.137,84,'triangle')
        tone(d,u,542-j*38,.004,.44,.08,513-j*32)
        hiss(d,u,704,.85,.033,.36,.168)
      }
      return
    }
    if(name==='roarCast'){
      const d=at(x,y,z,49)
      if(dragonVoice&&t>=roarNext){
        // Place the throat at the launch point. Let the descending tail pan
        // past the listener as the flanking dragons enter the circle.
        roarNext=t+.87
        const source=ctx.createBufferSource(),g=gain(d,0)
        const rate=[1.16,.94,1.075][roarCount++%3],v=rate===.94?.62:.76
        source.buffer=dragonVoice
        source.playbackRate.setValueAtTime(rate*.83,t)
        source.playbackRate.exponentialRampToValueAtTime(rate*1.18,t+.46)
        source.playbackRate.exponentialRampToValueAtTime(rate*.77,t+1.62)
        g.gain.setValueAtTime(0,t)
        g.gain.linearRampToValueAtTime(v,t+.10)
        g.gain.linearRampToValueAtTime(v*.76,t+.89)
        g.gain.exponentialRampToValueAtTime(.002,t+3.65)
        source.connect(g);source.start(t+.052,.03);source.stop(t+3.75)
        const tail=ctx.createBufferSource()
        tail.buffer=dragonVoice;tail.playbackRate.value=rate*1.42
        const echo=stereo(spatial,-.83)
        echo.pan?.linearRampToValueAtTime(.83,t+1.65)
        tail.connect(envelope(echo,t+.36,.13,1.34,.26));tail.start(t+.36,.04);tail.stop(t+2)
      }
      hiss(d,t,352,.57,.17,.85,.35)
      tone(d,t,46,.16,1.09,.21,115,'triangle')
      // A pitched roar climbs into a stereo arc, then dives on contact.
      for(let j=0;j<5;j++){
        const a=stereo(d,Math.sin(j*1.24)*.75)
        const o=tone(a,t+.11,71*(j+1),.23,1.04,.134/(1+j*.39),249*(j+1),'triangle')
        o.frequency.exponentialRampToValueAtTime(43*(j+1),t+1.27)
        hiss(a,t+.14*j,542+j*307,.91,.066,.49,.136)
      }
      for(let j=0;j<3;j++)tone(d,t+.78+j*.09,1180-j*179,.014,.39,.048,182)
      return
    }
    if(name==='dragonHit'){
      const d=at(x,y,z,52)
      hiss(d,t,1640,.69,.002,.4,.68)
      tone(d,t,198,.004,1.16,.32,27,'triangle')
      tone(d,t+.044,66,.017,1.88,.27,31)
      hiss(d,t+.035,207,.58,.025,1.79,.6)
      for(let j=0;j<6;j++){
        const l=stereo(d,Math.cos(j*2.90)*.83),s=t+.12+j*.08
        hiss(l,s,3564-j*289,.58,.004,.53,.141)
        tone(l,s,1550-j*105,.04,.87,.019,1190-j*90)
      }
      return
    }
    if(name==='focus'||name==='guard'||name==='riposte'){
      const d=at(x,y,z,10),guard=name!=='focus',sharp=name==='riposte'
      const f=sharp?933:guard?433:774
      for(const [r,a] of [[1,.073],[1.503,.045],[2.61,.032],[3.81,.012]]){
        tone(d,t,f*r,.004,sharp?.99:guard?.42:.21,a,f*r*.987)
      }
      if(guard){
        hiss(d,t,2320,1,.002,.18,.31)
        tone(d,t,177,.003,.22,.18,52,'triangle')
        if(sharp)tone(d,t+.042,81,.024,.61,.22,36)
      }
      return
    }
    if(name.startsWith('swing')||name==='stepWind'){
      const blink=name==='stepWind',k=blink?4:+name.slice(-1)
      const d=at(x,y,z,12),sign=k===2?-1:1
      for(let i=0;i<3;i++){
        const a=stereo(d,sign*(i-1)*.68),atime=t+i*.024
        hiss(a,atime,(4-i)*342+k*119,.79,.024,.13+k*.023,.155)
        tone(a,atime,640+72*k,.018,.14+k*.027,.042,159,'triangle')
      }
      if(blink)tone(d,t,115,.008,.29,.19,34)
      return
    }
    if(name==='slice'||name==='finish'){
      const d=at(x,y,z,13),big=name==='finish'
      hiss(d,t,4000,.82,.002,.077,.51)
      hiss(d,t+.015,big?416:674,.57,.004,big?.56:.17,.48)
      tone(d,t,210,.003,big?.46:.22,.295,38,'triangle')
      tone(d,t+.034,1267,.002,.28,.05,962)
      if(big){tone(d,t+.037,79,.014,.56,.28,33);hiss(d,t+.074,227,.68,.02,.54,.35)}
      return
    }
    if(name==='ascend'||name==='rupture'){
      const rise=name==='ascend',d=at(x,y,z,rise?16:105)
      if(rise){
        tone(d,t,53,.1,1.04,.21,114)
        for(let i=0;i<7;i++){
          const a=stereo(d,Math.sin(i*2.5)*.75)
          const f=[220,330,440,495,660,880,1320][i]
          tone(a,t+i*.112,f,.11,.69,.067,f*1.022)
          hiss(a,t+i*.112,410+i*311,.85,.09,.39,.116)
        }
      }else{
        tone(d,t,187,.008,.86,.36,31,'triangle')
        tone(d,t+.05,87,.056,2.88,.34,30)
        hiss(d,t,950,.4,.006,.39,.69)
        hiss(d,t+.075,183,.53,.08,2.75,.64)
        for(let i=0;i<14;i++){
          const a=stereo(d,.82*Math.cos(i*1.41)),s=t+.08+i*.132
          tone(a,s,422+i*37,.014,.28,.052,129,'triangle')
          hiss(a,s+.032,1410-i*67,.83,.013,.31,.18)
        }
      }
      return
    }
    if(name==='crescent'){
      const d=at(x,y,z,10)
      for(let i=0;i<3;i++){
        const ch=stereo(d,-.84+.84*i),a=t+i*.045
        hiss(ch,a,2700-i*850,.68,.023,.36,.35)
        tone(ch,a,880-i*91,.007,.42,.061,131,'triangle')
      }
      tone(d,t+.039,111,.007,.51,.195,38)
      tone(d,t+.129,1328,.006,1.15,.036,1398)
      return
    }
    if(name==='stormCast'){
      const d=at(x,y,z,13)
      hiss(d,t,600,.54,.18,.72,.22)
      for(let i=0;i<6;i++)tone(d,t+.024*i,220*(i+1),.12,.54,.036,310*(i+1),'sine')
      return
    }
    if(name==='boltHit'||name==='impactHeavy'){
      const bolt=name==='boltHit',d=at(x,y,z,35)
      hiss(d,t,bolt?1620:530,.64,.003,.24,.61)
      hiss(d,t+.03,bolt?313:165,.51,.061,bolt?1:2.3,.58)
      tone(d,t,bolt?143:187,.006,bolt?.72:2.15,.3,31,'triangle')
      tone(d,t+.092,bolt?67:89,.058,bolt?1.42:2.76,.286,33)
      if(!bolt)for(let i=0;i<4;i++)tone(d,t+.024*i,189*(i+2),.008,1.88,.071,184*(i+2))
      else for(let i=0;i<5;i++)hiss(d,t+.017*i,3600-i*430,1.07,.002,.066,.31)
      return
    }
    if(name==='blade'){
      const d=at(x,y,z,6),f=pitch(pick([74,76,81,86]))
      hiss(d,t,2100,1.2,.016,.21,.27)
      tone(d,t,f*1.98,.007,.23,.043,f*.98)
      tone(d,t,f,.014,.31,.043,f*.51,'triangle')
      tone(d,t,173,.004,.17,.126,41)
      return
    }
    if(name==='invoke'||name==='clearTrial'){
      const d=at(x,y,z,12),clear=name==='clearTrial'
      const run=clear?[62,69,76,78,81,86]:[50,57,62,69,74,76,81,86]
      for(let [i,n] of run.entries())zither(d,t+i*(clear?.165:.064),n,.083,Math.sin(i*1.5)*.56)
      hiss(d,t,810,.67,.49,1.24,.21)
      tone(d,t,39,.24,1.7,.179,clear?78:68)
      if(!clear)tone(d,t+.56,117,.034,1.9,.31,32)
      return
    }
    if(name==='thunder'||name==='shatter'||name==='impact'||name==='wound'){
      const heavy=name==='shatter',lite=name==='impact',d=at(x,y,z,heavy?34:24)
      const f=78+Math.random()*42
      tone(d,t,f,.005,lite?.21:.81,lite?.173:.27,34)
      hiss(d,t,lite?860:heavy?245:113,.68,.005,heavy?1.14:.38,.47)
      if(!lite)hiss(d,t+.022,465,.9,.02,.79,.36)
      if(heavy)for(let i=0;i<8;i++){
        const when=t+.07+i*.077+Math.random()*.09
        hiss(d,when,320+Math.random()*920,2,.002,.26,.165)
        tone(d,when,150+Math.random()*156,.003,.11,.056,55,'triangle')
      }
      if(lite){tone(d,t,1490+Math.random()*210,.002,.31,.074);hiss(d,t,2840,2.3,.002,.19,.176)}
      return
    }
    if(name==='charge'||name==='venom'||name==='awaken'){
      const d=at(x,y,z,20),wake=name==='awaken',go=name==='venom'
      tone(d,t,go?270:66,go?.013:.35,wake?3.14:.88,.158,go?55:wake?42:226,'triangle')
      if(wake)tone(d,t,51,.15,2.9,.24,37)
      hiss(d,t,go?525:141,.77,go?.021:.53,.94,.24)
      return
    }
    if(name==='paddle'){
      const d=at(x,y,z)
      hiss(d,t,336,.54,.11,.51,.135)
      for(let i=0;i<4;i++){
        const b=167+Math.random()*370
        tone(d,t+i*.038,b,.022,.094,.013,b*1.7)
      }
      return
    }
    if(name==='slide'||name==='gate'){
      const d=at(x,y,z,11)
      hiss(d,t,170,.85,.14,1.22,.42);tone(d,t,86,.14,1.55,.14,46)
      for(let i=0;i<8;i++)tone(d,t+.074*i,85+Math.random()*22,.013,.11,.061,51)
      tone(d,t+.87,131,.008,.48,.15,57)
      return
    }
    if(name==='retrace'){
      // Bowed harmonics swell backwards into each seating click.
      const d=stereo(mix,0)
      for(let i=0;i<9;i++){
        const v=i/8,a=t+v*2.75,f=[146.83,196,220,293.66,392,440,587.33,784,880][i]
        tone(d,a,f*.94,.68,.105,.033,f)
        tone(d,a+.18,f*2.01,.52,.085,.017,f*2)
        hiss(d,a+.26,650+v*1700,1.8,.43,.052,.044)
        hiss(d,a+.72,1400,2,.002,.071,.055)
      }
      tone(d,t,52,2.32,1.3,.072,98);return
    }
    if(name==='chime'||name==='dial'){
      const d=at(x,y,z,10),clock=name==='dial'
      const notes=clock?[587,740,881,988,1175]:[196,293.66,391.99,493.88,587.33]
      notes.forEach((f,i)=>{
        const at=t+(clock?.05:.23)+i*(clock?.13:.21)
        tone(d,at,f,.006,2.8,.096)
        tone(d,at,f*2.76,.004,1.92,.054)
        tone(d,at,f*1.005,.014,2.65,.068)
        hiss(d,at,1230,1.6,.003,.065,.113)
      })
      return
    }
    if(name==='dragon'){
      tone(spatial,t,49,.19,4.6,.15,77)
      tone(spatial,t+.46,196,.52,5.1,.12,293.66)
      for(let i=0;i<9;i++)zither(music,t+.24*i,[50,62,64,66,69,74,81,86,90][i],.17,Math.cos(i)*.57)
      return
    }
    if(name==='stone'||name==='wood'){
      if(t<nextStep)return;nextStep=t+.09;stepSign*=-1;
      const wood=name==='wood',d=at(x+.155*stepSign,y,z);
      tone(d,t,wood?139:113,.004,.168,.105,62);
      hiss(d,t,wood?623:1290,.47,.004,.158,.169);
      hiss(d,t+.051,wood?1130:2650,1,.019,.144,.104);
      if(wood){
        const f=pick([201,206,210,192]);tone(d,t,f,.002,.25,.074,f*.88,'triangle');
        tone(d,t+.009,354,.002,.17,.034);
      }else{
        for(let i=0;i<4;i++)hiss(d,t+Math.random()*.062,1760+Math.random()*2250,2,.002,.049,.083);
      }
      return;
    }
    if(name==='breach'){
      tone(spatial,t,95,.017,1.17,.26,32)
      hiss(spatial,t,670,.48,.041,1.8,.42)
      for(let i=0;i<34;i++){
        const delay=Math.random()*1.22,frequency=110+Math.random()*690
        tone(stereo(spatial,Math.random()*1.8-.9),t+delay,frequency,.016,.13,.043,frequency*1.78)
      }
      return
    }
    if(name==='pearl'){
      for(let i=0;i<9;i++)zither(music,t+i*.19,[50,57,62,64,69,74,76,81,86][i],.15,Math.sin(i)*.62)
      tone(spatial,t,72,.35,4.8,.15,147)
      tone(spatial,t+.29,588,.58,3.7,.074,294)
      return
    }
    if(name==='dash'){
      tone(spatial,t,140,.025,.64,.19,43)
      for(const s of [-1,1]){
        const d=stereo(spatial,s*.84)
        hiss(d,t+.019*s+.02,540,.75,.08,.63,.35)
        hiss(d,t+.072,2550,.81,.056,.58,.12)
        tone(d,t+.075,220+s*3,.055,.77,.027,660)
      }
      return
    }
    if(name==='calf'){
      const d=at(x,y,z,35)
      tone(d,t,328,.32,1.08,.105,587)
      tone(d,t+.54,578,.17,2.4,.088,246)
      for(let i=0;i<4;i++)zither(music,t+.45+i*.19,[74,81,86,88][i],.058,i*.37-.64)
      return
    }
    if(name==='sword'){
      const d=gain(spatial,.67)
      hiss(d,t,940,.68,.15,.82,.22);hiss(d,t+.11,2800,.95,.23,1.2,.12)
      for(const [i,hz] of [146.83,440,879.6,1320,1764,2960].entries()){
        tone(d,t+i*.023,hz*.91,.051,2.5-i*.23,.052/(i*.22+1),hz)
      }
      return
    }
    if(name==='kun'&&t<nextWhale)return;
    const d=at(x,y,z,({kun:105,bell:42,fish:28,ship:28,abyss:52})[name]||8);
    if(name==='kun'){
      nextWhale=t+4;voice=d;
      if(whale){
        const s=ctx.createBufferSource();s.buffer=whale;s.connect(gain(d,.96));s.start(t);
      }else{
        for(let i=0;i<3;i++){
          const o=tone(d,t,67*(i+1),1.45,9,.155/(i+1));
          o.frequency.exponentialRampToValueAtTime(103*(i+1),t+2.7);
          o.frequency.exponentialRampToValueAtTime(51*(i+1),t+7);
        }
      }
      hiss(d,t,173,.58,1.9,7.8,.55,'lowpass');
      tone(d,t,56,1.3,8,.127,34);
    }else if(name==='bell'){
      for(const [r,w,len] of [[1,.33,16],[1.007,.13,17],[1.486,.135,13],[2.017,.14,11],[2.72,.13,10],[3.92,.09,7],[5.89,.06,6],[8.14,.043,4],[11.2,.03,2]]){
        tone(d,t,73.416*r,.012,len,w);
      }
      hiss(d,t,750,.57,.006,.47,.34);tone(d,t,120,.004,.76,.23,46);
    }else if(name==='fish'){
      hiss(d,t,2400,.46,1.64,6,.18);
      for(let i=0;i<24;i++){
        const f=pitch([62,64,66,69,71][i%5]+12*Math.floor(i/5));
        const u=t+i*(.079+.006*i)+Math.random()*.08;
        tone(d,u,f,.031,2.3,.047/(1+i*.1));tone(d,u,f*2.017,.019,1.2,.017/(1+i*.19));
      }
    }else if(name==='ship'){
      hiss(d,t,425,.48,1.5,7,.41);
      tone(d,t,51,.43,6,.137,74,'triangle');
      for(let i=0;i<5;i++)tone(d,t+i*.125,124+i*9,.01,.66,.052,184+i*23,'triangle');
    }else if(name==='abyss'){
      for(let i=0;i<5;i++)tone(d,t+i*.22,[147,110,73.4,55,36.7][i],.24,9,.09);
      hiss(d,t,342,.62,1.5,7,.33);
      zither(d,t+1.5,62,.085);zither(d,t+2.75,50,.11);
    }else if(name==='jump'){
      hiss(d,t,910,.59,.073,.41,.18);tone(d,t,98,.01,.187,.08,77);
    }else if(name==='land'){
      tone(d,t,129,.005,.39,.201,48);hiss(d,t,810,.58,.003,.32,.34);
      hiss(d,t+.088,1710,.43,.013,.23,.113);
    }
  }
  return {start,setVolume,update,play,suspend,get roars(){return roarCount},get recorded(){return !!dragonVoice}};
}
