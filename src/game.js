import {tr} from './enEvents.js'
import * as T from 'three'
import {primeSpells,primeLighting} from './prime'
import {desktopLook} from './look'
import {cloudStep} from './qinggong'
import {buildCity} from './city'
import {makeTraveler} from './traveler'
import {makeKun} from './kun'
import {makeAudio} from './sound'
import {atmosphere,cinema,clamp,lerp} from './ocean'
import {collisions} from './physics'
import {horizon} from './horizon'
import {ground,halos} from './ground'
import {mystic} from './mystic'
import {makeSword} from './sword'
import {combineRuin} from './hallRuin'
import {timeTide} from './rewind'
import {makeAstral} from './astral'
import {createCityRuin} from './cityRuin'
import {makeCombat} from './combat'
import {makeAtlas,stops} from './atlas'
import {makeSurf} from './surf'
import {makeClouds} from './clouds'
import {whaleJourney} from './whale'
import {journey} from './journey'
import {tide,LEVEL,TOP,submerged} from './tide'
import {palace} from './palace'
import {makeReef} from './reef'
import {makePelagic} from './pelagic'
const $=id=>document.getElementById(id),canvas=$('world')
const failure=e=>{console.error(e);$('curtain').hidden=false;$('curtain').style.opacity='1';$('status').textContent=tr('天海未能开启，请使用支持 WebGL 2 的浏览器，并开启硬件加速。')}
window.addEventListener('error',ev=>{if(!$('curtain').hidden)failure(ev.message)})
async function start(){
 const mobile=matchMedia('(pointer:coarse)').matches||(!matchMedia('(any-pointer:fine)').matches&&navigator.maxTouchPoints>1&&innerWidth<1100)
 let seed=83029
 const scene=new T.Scene(),renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false}),camera=new T.PerspectiveCamera(65,1,.075,900)
 renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.info.autoReset=false
 document.body.classList.toggle('touchscreen',mobile)
 let resolution=mobile?.87:1,quality='auto',scale=1,portrait=null
 const photoTouches=new Map()
 function resize(){
   const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,mobile?1.6:1.35),v=quality==='auto'?resolution:({ultra:1.2,low:.61,medium:.86})[quality]
   scale=Math.min(dpr*v,Math.sqrt((mobile?1700000:5400000)/w/h))
   renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
   camera.aspect=w/h;camera.fov=w/h<.8?81:65
   if(portrait){portrait.fov=camera.fov;camera.fov=camera.aspect<.85?55:42}
   camera.updateProjectionMatrix()
   renderer.shadowMap.enabled=quality!=='low';renderer.shadowMap.needsUpdate=true
 }
 resize();window.addEventListener('resize',resize)
 const cityWorld=collisions(),trialWorld=collisions(true)
 let world=cityWorld,arena,mainFight,trialFight,trial=false,savedEclipse=0
 const lights=halos(),sound=makeAudio('__AUDIO__'),api={scene,camera,mobile,box:world.box,land:world.land,glow:lights.glow,rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 renderer.shadowMap.autoUpdate=true
 const env=atmosphere(scene,api),draw=cinema(renderer,camera,scene,env,api)
 api.eclipse=env.fields.eclipse;env.sun.shadow.autoUpdate=false;env.sun.shadow.needsUpdate=true
 const player=makeTraveler(),kun=makeKun(mobile)
 const cityDamage=api.ruin=createCityRuin(scene,api)
 scene.add(player.root,kun.root);const mountains=new T.Group();scene.add(mountains);const lower=new T.Group();scene.add(lower);const reflect=ground(scene,api,env)
 const city=buildCity(scene,api), trip=journey(scene,api),peaks=horizon(mountains,{...api,get rewinding(){return api.rewinding},land(...a){cityWorld.land(...a);trialWorld.land(...a)},box(...a){const b=cityWorld.box(...a);b.trialTwin=trialWorld.box(...a);return b}}),skyGate=mystic(scene,api,env)
 api.peaks=peaks
 const lowCount=scene.children.length-scene.children.indexOf(lower)-1
 const beyond=makeAstral(scene,api,env,cityWorld)
 const blade=makeSword(scene,api)
 camera.layers.enable(1)
 const surface=makeSurf(scene,api,env),clouds=makeClouds(scene,api,env),whale=whaleJourney(scene,kun,api)
 lights.finish(lower);api.ruin.finish?.()
 player.root.traverse(m=>{if(m.isMesh)m.castShadow=false})
 kun.root.traverse(m=>{if(m.isMesh)m.castShadow=false})
 let blob=new T.Mesh(new T.PlaneGeometry(2.4,1.6),new T.ShaderMaterial({depthWrite:false,transparent:true,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.01,.013,.021,.72*pow(max(0.,1.-length(q-.5)*2.),2.));}'}))
 blob.rotation.x=-Math.PI*.5;scene.add(blob)
 scene.traverse(env.shade)
 // Keep the aerial world for downward views through the water window.
 for(const obj of [...scene.children].slice(scene.children.indexOf(lower)+1,scene.children.indexOf(lower)+1+lowCount))lower.add(obj)
 const boundary=tide(scene,api,env),reef=makeReef(scene,api,env,trip.boat)
 cityWorld.setShelf(reef.yAt)
 const waterFauna=new T.Group();reef.root.add(waterFauna)
 const animals=makePelagic(waterFauna,api)
 const hall=palace(reef.root,api,env)
 api.ruin=combineRuin(api.ruin,hall.ruin,reef.ruin)
 const reassembly=timeTide(scene,api,env)
 let lastStroke=0,wet=false,swimming=false,swim=0,stroke=0,swimPitch=0,strafe=0
 function waterMode(value,instant=false){
   // Water is an environment, swimming is a deliberate F/ride action.
   // Keep the sword, throttle and momentum across either surface.
   wet=value;swimming=false
   if(instant){swim=stroke=swimPitch=strafe=0;fly=+soaring;api.interior=0}
   if(instant||!value)blade.reset()
   lifting=0
   liftOffUI()
 }
 const keys=new Set(),p=player.root.position,dir=new T.Vector3(),pivot=new T.Vector3(),goal=new T.Vector3(),vel=new T.Vector3()
 let yaw=0,pitch=.262,third=true,zoom=1,rot=0,vy=0,grounded=true,land=0,step=0,time=0,state='title',mute=false,show=true,stickX=0,stickY=0,cur=0,frames=0,countTime=0,fps=0,storm=0,action=null,theme='',tipEnd=0,lastJump=-10,lastGround=0,drag=null,joystick=null,wishLock=false,unlocking=false
 let rendezvous=false,fast=false,freeMouse=false,shock=0,turn=0,prevYaw=0,bank=0,rideAir=0
 const velocity=new T.Vector3()
 const qi=cloudStep(scene,play)
 let pressJump=false
 api.now=()=>time
 let flowing=false
 function rideCurrent(){
   if(!soaring)takeoff()
   flowing=true;grounded=false;lifting=0;vy=11;shock=1;swimming=false;liftOffUI()
 }
 let soaring=false,fly=0,boost=false,lifting=0,touchY=0,rangeCam=5.25,inLock=false
 const focused=()=>!document.hidden&&document.hasFocus()
 const looking=()=>state==='play'&&!mobile&&!freeMouse&&focused()
 const mouse=desktopLook(canvas,look,looking)
 let lockRequest=0,altResume=false,tryRawPointer=true,lockWatch=0,legacyLock=false,manualLock=false
 const releasedHint='鼠标已释放　点画面恢复视角　L 切换全屏'
 let orbitX=0,orbitY=0,turnIntent=0,lastIntent=-Infinity
 api.canBlink=q=>!(world.test(q.x,q.z,q.y)||!trial&&(whale.inside(q.x,q.y+.6,q.z)||hall.blocksLens(q.x,q.y+1.25,q.z)))
 api.stepTo=q=>{
   p.copy(q);sy=q.y;vy=rideAir=lifting=land=0
   velocity.setScalar(0);vel.setScalar(0)
   flowing=rendezvous=false
   if(whale.on){whale.detach();soaring=true;fly=1;liftOffUI()}
   if(!soaring)grounded=world.floor(p.x,p.z,p.y)>p.y-.19
   blade.reset();surface.reset();clouds.reset();shock=.72
   env.sun.shadow.needsUpdate=true
 }
 api.blinkTo=(q,focus)=>{
   whale.detach();trip.resetBoat();blade.reset();surface.reset();clouds.reset()
   flowing=false;p.copy(q);sy=q.y;vy=rideAir=lifting=land=turn=bank=orbitX=orbitY=0
   if(!trial&&wet!==submerged(p.y))waterMode(submerged(p.y),true)
   soaring=true;swimming=rendezvous=grounded=boost=false;fly=1;swim=0
   velocity.setScalar(0);vel.setScalar(0);setFast(false)
   rot=prevYaw=yaw=Math.atan2(p.x-focus.x,p.z-focus.z)
   pitch=aimPitch(focus)
   env.sun.shadow.needsUpdate=true;liftOffUI()
 }
 function aimPitch(f){
   const dx=p.x-f.x,dz=p.z-f.z
   return Math.atan2(f.y-p.y-lerp(1.63,2.33,zoom),Math.max(.2,Math.hypot(dx,dz)))
 }
 function track(dt){
   if(freeMouse||!focused())return
   const f=arena?.duel.follow(p,dt)
   if(!f){orbitX=orbitY=turnIntent=0;return}
   const heading=Math.atan2(p.x-f.x,p.z-f.z)+orbitX
   const delta=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))
   const ease=1-Math.exp(-dt*13.5)
   yaw+=delta*ease
   pitch=lerp(pitch,clamp(aimPitch(f)+orbitY,-1.46,1.49),ease)
   orbitX*=Math.exp(-dt*4);orbitY*=Math.exp(-dt*4)
 }
 p.set(0,0,76)
 const map=makeAtlas(world,travel,closeMap)
 function openMap(){
   if(state!=='play'&&state!=='pause')return
   change('map');map(p,yaw,theme);$('closeChart').focus()
 }
 function closeMap(){if(state==='map')run()}
 function releaseCursor(){
    clearTimeout(lockWatch);legacyLock=false
    $('retryLook').hidden=state!=='play'||$('pointerHint').hidden
    heldActions.clear();freeMouse=true;wishLock=false;lockRequest++;inLock=false;mouse.reset();arena?.release()
    if(document.pointerLockElement===canvas){unlocking=true;document.exitPointerLock()}
 }
 function setFast(active){fast=active;$('gear').hidden=!active}
 function clearWake(){
   surface.reset();clouds.reset();blade.reset?.();whale.detach();boundary.reset();reef.reset()
   velocity.setScalar(0);shock=bank=turn=rideAir=api.rush=api.shock=0
   rendezvous=false;land=vy=step=touchY=0;lastJump=lastGround=-10;waterMode(false,true)
 }
 const enterTrial=()=>travel(stops.find(s=>s[0]==='trial'))
 function revive(){
   clear();clearWake();setFast(false)
   p.set(0,0,35);sy=yaw=prevYaw=rot=0;pitch=.053
   soaring=boost=false;grounded=true;liftOffUI()
 }
 function switchWorld(active){
   reassembly.finish();flowing=false;beyond.reset()
   if(arena){arena.idle();arena.root.visible=false}
   if(active){
    if(!trial)savedEclipse=env.fields.eclipse.value
    if(!trialFight)trialFight=makeCombat(api,env,trialWorld,play,say,revive)
    arena=trialFight
    arena.reset();hall.update(time,0,new T.Vector3(),say,play);reef.root.visible=false
    env.fields.eclipse.value=.21;storm=0
    boundary.reset();api.soak=0
   }else if(trial){env.fields.eclipse.value=savedEclipse;storm=0}
   trial=api.trial=active
   if(!active){
     if(!mainFight){mainFight=makeCombat(api,env,cityWorld,play,say,revive,true);mainFight.reset()}
     arena=mainFight;api.tempest=0
   }
   arena.root.visible=true
   world=active?trialWorld:cityWorld
   kun.root.visible=!active
   $('trialHud').hidden=$('retry').hidden=false
   $('retry').textContent=tr(active?'重启问剑试炼':'修复山河')
   $('summon').hidden=active
   document.body.classList.add('armed')

   document.body.classList.toggle('inTrial',active)
   env.sun.shadow.needsUpdate=true
 }
 function travel([id,label,x,y,z,angle,pit,air]){
   trip.resetBoat();clearWake();clear();setFast(false);switchWorld(id==='trial')
   if(id==='bell'&&api.ruin.bellActive===false)api.ruin.restoreBell()
   soaring=air;fly=air?1:0;boost=false;grounded=!air;lifting=0;show=true
   p.set(x,y,z);yaw=angle;pitch=pit;rot=yaw
   if(submerged(y)&&air)waterMode(true,true)
   if(id==='whale'){rendezvous=whale.place(p,true);rot=yaw=whale.angle}
   if(!air)p.y=Math.max(!trial&&y>=TOP?TOP:-1e4,world.floor(p.x,p.z,y))
   // Region culling runs before the new orbit is solved. Never start a
   // sky frame with the previous street camera's underwater visibility.
   camera.position.copy(p);camera.position.y+=1.62
   prevYaw=yaw;sy=p.y;camDist=third?rangeCam:0;action=null;tipEnd=0
   env.sun.shadow.needsUpdate=true
   liftOffUI();run();play('sword')
   if(id==='duel'){arena.challenge(p,yaw);return}
   say(({dragon:'走过长桥，穿越水帘，触碰金台上的明珠',mirror:mobile?'点乘风上九霄，或自行向上飞':'按 E 乘风上九霄　F 踏水　御剑按 C 可下潜',stars:mobile?'飞向中央的金色浑天仪，靠近后点拨动':'穿过云阶　靠近浑天仪按 E 观星',trial:mobile?'拖动瞄准　按住飞剑连发':'瞄准剑傀或楼阁　左键出剑　右键落阵',palace:'穿过金匾下的宫门，靠近两侧画屏',deep:mobile?'御剑入海　点游泳可收剑':'御剑入海　F 切换游泳　空格上浮　C 下潜',sea:mobile?'推满摇杆，贴海掀浪':'按 Shift 开启疾速，按 W 破浪',cloud:'向前飞，冲开云层',whale:mobile?'轻点登上鲲背':'按 E 登上鲲背',gate:'穿过天门，日夜轮转'})[id]||label,2.6)
 }
 $('location').onclick=$('mapBtn').onclick=openMap
 const distance=(x,z)=>Math.hypot(p.x-x,p.z-z)
 function say(text,d=3){$('tip').textContent=tr(text);$('tip').style.opacity='1';tipEnd=time+d}
 const heldActions=new Map()
 function clear(){heldActions.clear()
   // Touch users pass through Pause to reach the album, desktop uses P.
   if(state==='photo'||state==='pause')qi.cancel()
   else qi.reset()
   photoTouches.clear();pressJump=false;lastJump=-10
   for(const el of document.querySelectorAll('.pressed'))el.classList.remove('pressed')
   keys.clear();arena?.release();touchY=0;stickX=stickY=0;drag=joystick=null;$('stick').style.transform='none';vel.set(0,0,0)}
 function change(s){
  if(s!=='photo'&&portrait)portraitMode()
  document.body.dataset.mode=s;state=s;clear();$('atlas').hidden=s!=='map'
  if(s==='play')freeMouse=false
  mouse.reset()
  $('veil').hidden=s!=='title';$('pause').hidden=s!=='pause';$('photo').hidden=s!=='photo'
  $('hud').hidden=s!=='play'||!show;$('view').hidden=s!=='play';$('tools').hidden=!(s==='title'||s==='play'&&show)
  $('touch').hidden=!mobile;$('comeBack').hidden=!mobile||show||s!=='play'
  sound.suspend(s==='pause'||s==='photo'||s==='map')
  if(s!=='play')releaseCursor()
  if(s==='play'&&!mobile){
   if(focused()){canvas.focus({preventScroll:true});captureLook()}
  }
 }
 function setVolume(){sound.setVolume(mute?0:+$('volume').value/100);$('sound').classList.toggle('off',mute||+$('volume').value===0)}
 function run(){if(!arena)switchWorld(false);sound.start();setVolume();change('play');if(!cur){cur=time||.01;say(mobile?'左手移动　右手滑动环顾':'沿古街前行，抬头看海',4)}}
 function pause(){if(state==='map')return closeMap();if(state==='photo')return change('pause');if(state==='pause')run();else change('pause')}
 function flip(){third=!third;say(third?'第三人称':'第一人称',1.2)}
 function portraitMode(){
   if(portrait){
     camera.fov=portrait.fov;camera.updateProjectionMatrix()
     ;({yaw,pitch,third,zoom,rangeCam,camDist}=portrait)
     portrait=null;$('portrait').textContent=tr('人物特写')
     cameraStep(0);return
   }
   portrait={yaw,pitch,third,zoom,rangeCam,camDist,fov:camera.fov}
   player.openEyes();camera.fov=camera.aspect<.85?55:42;camera.updateProjectionMatrix()
   yaw=rot+Math.PI+.42;pitch=-.046;zoom=1;third=true;rangeCam=1.13;camDist=rangeCam
   $('portrait').textContent=tr('恢复取景');cameraStep(0)
 }
 $('portrait').onclick=portraitMode
 function attire(){const white=player.wardrobe.toggle();if(state==='play')say(white?'沧溟 · 流云法衣':'金缕 · 沧澜甲',1.2)}
 $('attire').onclick=attire
 function changeMask(){const mask=player.wardrobe.mask;mask.visible=!mask.visible;if(state==='play')say(mask.visible?'佩戴云纹面具':'摘下面具',1)}
 $('maskStyle').onclick=changeMask
 function photo(){if(state==='photo')run();else change('photo')}
 function hide(){show=!show;if(state==='play'){ $('hud').hidden=$('tools').hidden=!show;$('comeBack').hidden=show||!mobile }else run()}
 function play(name,pos=p){sound.play(name,pos.x,pos.y,pos.z)}
 function home(){switchWorld(false);arena.reset();clearWake();hall.reset();whale.reset();setFast(false);prevYaw=0;p.set(0,0,76);trip.reset();skyGate.reset();soaring=boost=false;liftOffUI();lifting=fly=0;rangeCam=5.25;vy=rot=yaw=0;pitch=.262;third=grounded=show=true;run()}
 function interact(){if(action&&state==='play'){action();action=null}}
 function jump(){if(state==='play'&&!trip.flying&&!soaring)lastJump=time}
 function liftOffUI(){
   $('ride').classList.toggle('active',soaring&&!swimming);$('ride').querySelector('small').textContent=tr(wet?(swimming?'御剑':'游泳'):soaring?'收剑':'御剑')
   $('jump').ariaLabel=tr(soaring?'上升':'跳跃');$('drop').hidden=!soaring
   const hint=wet?'<kbd>空格</kbd>上浮　<kbd>C</kbd>下潜　<kbd>Shift</kbd>疾速　<kbd>F</kbd>'+(swimming?'御剑':'游泳'):soaring?'<kbd>空格</kbd>上升　<kbd>C</kbd>下降　<kbd>Shift</kbd>切换疾速　<kbd>F</kbd>收剑':'<kbd>F</kbd>御剑飞行'
   $('flightLabel').innerHTML=hint.split('　').map(line=>'<span>'+tr(line)+'</span>').join('')
 }
 function board(){
   rendezvous=false;if(!whale.place(p))return
   soaring=boost=false;fly=lifting=vy=land=rideAir=0;grounded=true
   vel.setScalar(0);velocity.setScalar(0);blade.reset?.();surface.reset();clouds.reset()
   sy=p.y;prevYaw=rot=yaw=whale.angle;pitch=-.13;lastJump=-10
   keys.clear();setFast(false);liftOffUI()
 }
 function takeoff(rescue=false){
   if(state!=='play')return
   flowing=false
   if(wet&&soaring){
     swimming=!swimming;boost=false;blade.reset();lifting=0
     if(swimming){vel.clampLength(0,8);vy=clamp(vy,-7,7)}
     say(swimming?'收剑洄游':'御剑潜行',1.36);play(swimming?'paddle':'sword');liftOffUI();return
   }
   rendezvous=false;if(trip.flying)trip.resetBoat()
   if(!trial&&soaring&&whale.near(p)){
     const hit=whale.at(p.x,p.z)
     if(hit&&Math.abs(hit.y-p.y)<12){
       whale.set(hit);p.y=sy=hit.y;soaring=boost=false;grounded=true;fly=lifting=vy=land=0;vel.setScalar(0);blade.reset?.();setFast(false);liftOffUI();return
     }
   }
   if(whale.on)whale.detach()
   if(soaring&&p.y<TOP&&world.gap(p.x,p.z)){say('飞回光桥或石台上方即可落地',2.5);return}
   soaring=!soaring;touchY=0;lastJump=-10;boost=false;qi.reset();pressJump=false
   if(soaring){
     lifting=rescue?0:.64;vy=rescue?2:6.85;grounded=false;play('sword')
     say(rescue?'灵剑护身':mobile?'滑动瞄准方向　按住升降键调整高度':'御剑　朝视线方向飞行',2.4)
   }else {vy=Math.min(0,vy);lifting=0;vel.clampLength(0,8);say('收剑',1)}
   liftOffUI()
 }
 liftOffUI()
 function lockFeedback(value){
   clearTimeout(lockWatch)
   inLock=false;legacyLock=false
   wishLock=value==='locked'
   mouse.status(value)
 }
 function denyLook(){
   if(!looking()||document.pointerLockElement||!inLock)return
   const manual=manualLock
   lockFeedback('denied')
   if(manual)say('窗口未允许锁定　按 Esc 查看独立窗口入口',3)
 }
 async function captureLook(manual=false){
   if(!focused()||state!=='play'||mobile)return
   if(freeMouse&&$('tip').textContent===tr(releasedHint)){tipEnd=0;$('tip').style.opacity='0'}
   freeMouse=false
   if(inLock||document.pointerLockElement)return
   mouse.reset()
   if(!$('captureMouse').checked){lockFeedback('window');return}
   manualLock=manual
   const request=++lockRequest
   inLock=true;legacyLock=false
   if(!canvas.requestPointerLock){denyLook();return}
   mouse.status('request')
   // Ask synchronously inside the input gesture. No requests on pointer
   // motion, focus, timers or weapon presses. A manual retry always uses
   // the standard API so a host rejecting raw input can still lock.
   const ask=raw=>{
     const task=raw?canvas.requestPointerLock({unadjustedMovement:true}):canvas.requestPointerLock()
     legacyLock=!task||typeof task.then!=='function'
     return task
   }
   lockWatch=setTimeout(()=>{if(request===lockRequest)denyLook()},1500)
   try{
     if(!tryRawPointer||manual)await ask(false)
     else try{await ask(true)}
     catch(err){
       if(request!==lockRequest||!inLock||!looking())return
       tryRawPointer=false
       if(!['NotSupportedError','TypeError','NotAllowedError','OperationError'].includes(err?.name))throw err
       await ask(false)
     }
     if(document.pointerLockElement!==canvas)return // Legacy browsers signal via pointerlockchange.
     if(!looking()||!$('captureMouse').checked){releaseCursor();return}
     if(request===lockRequest&&inLock)lockFeedback('locked')
   }catch{if(request===lockRequest)denyLook()}
 }
 $('retryLook').onclick=()=>{
   if(!focused()||mobile||state!=='play')return
   canvas.focus({preventScroll:true})
   captureLook(true)
 }
 $('captureMouse').onchange=()=>{
   if(!mobile)mouse.status($('captureMouse').checked?'idle':'window')
 }
 const external=$('edgeApp')
 if(!mobile&&/Win/.test(navigator.platform||navigator.userAgent)){
   external.href='microsoft-edge:https://f16599969-coder.github.io/Beiming/'+(document.documentElement.lang==='en'?'en.html':'')+'?v=starfall17b'
   external.hidden=false
 }
 const refreshSound=()=>{$('volText').value=$('volume').value;$('sensText').value=$('sens').value}
 $('volume').addEventListener('input',refreshSound);$('sens').addEventListener('input',refreshSound)
 $('readMore').onclick=()=>$('chapter').click()
 $('dismissPause').onclick=()=>{if(!$('veil').hidden||!arena)change('title');else run()}
 refreshSound()
 $('pointerPref').hidden=mobile
 function safeAfterReturn(){
   if(world.test(p.x,p.z,p.y)){
     // Rejoin the nearest open height before the first solid physics tick.
     const floor=world.floor(p.x,p.z,p.y)
     if(floor>p.y)p.y=floor+(soaring?.31:.02)
     for(let i=0;i<320&&world.test(p.x,p.z,p.y);i++)p.y+=.45
     sy=p.y;grounded=false;vel.setScalar(0);vy=0
   }
 }
 function repair(){
   if(trial){enterTrial();return}
   if(state==='pause')run()
   if(api.rewinding)return
   const reversing=reassembly.start()
   arena.repair(reversing)
   if(reversing){play('retrace');say('岁逆　·　瓦木归位',3.65)}
   else{safeAfterReturn();play('chime');say('山河已复原',2)}
   env.sun.shadow.needsUpdate=true
 }
 $('summon').onclick=()=>{if(!trial&&state==='play')arena.challenge(p,yaw)}
 function evade(){
   const x=+keys.has('KeyD')+keys.has('ArrowRight')-keys.has('KeyA')-keys.has('ArrowLeft')+stickX
   const z=+keys.has('KeyW')+keys.has('ArrowUp')-keys.has('KeyS')-keys.has('ArrowDown')+stickY
   if(!trip.flying)arena.duel.dodge(p,yaw,x,z)
 }
 function actionDown(id,fn,gap){
   if(heldActions.has(id))return
   fn();heldActions.set(id,{fn,gap,next:time+gap})
 }
 function actionUp(id){
   heldActions.delete(id);arena?.stop(id)
 }
 function bindHold(el,type){
   const id=el.id
   const trigger=()=>{
     if(type==='blink')actionDown(id,()=>arena.duel.blink(p,yaw),.47)
     else if(type==='evade')actionDown(id,evade,.63)
     else arena.sustain(type,id)
   }
   function end(){actionUp(id);el.classList.remove('pressed')}
   el.onpointerdown=e=>{
     if(state!=='play'||e.button!==0)return
     el.setPointerCapture(e.pointerId);trigger();el.classList.add('pressed')
   }
   el.onpointermove=e=>{
     if(e.pointerType==='touch'&&el.hasPointerCapture(e.pointerId)&&state==='play')look(e.movementX,e.movementY,true)
   }
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=end
   el.onclick=e=>{if(!e.detail&&state==='play'){trigger();end()}}
 }
 bindHold($('evade'),'evade');bindHold($('blink'),'blink')
 $('lock').onclick=()=>arena.duel.lock(p)
 $('guard').onpointerdown=e=>{$('guard').setPointerCapture(e.pointerId);arena.duel.guardInput(true)}
 $('guard').onlostpointercapture=$('guard').onpointercancel=()=>arena?.duel.guardInput(false)
 for(let i=3;i<=8;i++)bindHold($('skill'+i),i)
 $('trial').onclick=()=>travel(stops.find(s=>s[0]==='duel'));$('retry').onclick=repair
 const shoot=$('shoot'),array=$('array')
 shoot.onpointerdown=e=>{if(state==='play'){shoot.setPointerCapture(e.pointerId);arena.press(false)}}
 shoot.onpointermove=e=>{if(shoot.hasPointerCapture(e.pointerId))look(e.movementX,e.movementY,true)}
 shoot.onlostpointercapture=shoot.onpointercancel=()=>arena?.up()
 bindHold(array,2)
 $('enter').onclick=run;$('menu').onclick=pause;$('view').onclick=flip;$('sound').onclick=()=>{mute=!mute;sound.start();setVolume()}
 $('resume').onclick=run;$('home').onclick=home;$('snap').onclick=photo;$('return').onclick=run;$('hide').onclick=hide;$('comeBack').onclick=hide
 $('volume').oninput=()=>{mute=false;setVolume()}
 $('quality').onchange=e=>{
   const shadow=renderer.shadowMap.enabled
   quality=e.target.value;resize()
   if(shadow!==renderer.shadowMap.enabled)primeLighting(renderer,camera,scene)
 }
 $('ride').onclick=()=>takeoff();$('event').onclick=interact
 for(let id of ['jump','drop']){
    const el=$(id);el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(soaring)touchY=id==='jump'?1:-1;else if(id==='jump'){pressJump=true;jump()}}
    el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{touchY=0;if(id==='jump'){pressJump=false;qi.cancel()}}
 }
 function photoZoom(distance){
   rangeCam=portrait?clamp(distance,.59,4.25):clamp(distance,2.6,9.5)
 }
 canvas.onwheel=e=>{if(state==='play'||state==='photo'){
   e.preventDefault()
   const step=Math.sign(e.deltaY)
   photoZoom(portrait?rangeCam*1.115**step:rangeCam+step*.48)
 }};
 const reflectFrame=()=>reflect(renderer,camera,quality==='ultra'||(!mobile&&quality==='auto'&&resolution>.84),time)
 const render=()=>{
   renderer.info.reset()
   api.still=state==='photo'
   api.outfit=(player.wardrobe.silk?1:0)+(player.wardrobe.mask.visible?2:0)
   draw(quality!=='low'&&(!mobile||resolution>.7||quality==='ultra'),time,reflectFrame)
 }
 let lastSave=-2000
 // After a pinch or an orientation change, a browser may send the first
 // pointerup without a compatibility click. Dispatch the action once on
 // release, ignoring only the browser's follow-up tap on the same button.
 const photoTap=new WeakMap()
 $('photo').addEventListener('pointerup',e=>{
   const button=e.target.closest('button')
   if(e.pointerType!=='touch'||!button||!button.contains(document.elementFromPoint(e.clientX,e.clientY)))return
   e.preventDefault();photoTap.set(button,performance.now());button.click()
 })
 $('photo').addEventListener('click',e=>{
   if(e.isTrusted&&e.detail&&e.pointerType!=='mouse'&&performance.now()-photoTap.get(e.target.closest('button'))<480){
     e.preventDefault();e.stopImmediatePropagation()
   }
 },true)
 $('save').onclick=()=>{if(performance.now()-lastSave<750)return;lastSave=performance.now();render();const link=document.createElement('a');link.href=canvas.toDataURL('image/png');link.download=tr('倒悬之海')+'-'+$('district').textContent+'.png';link.click()}
 document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){
    if(!looking()||!$('captureMouse').checked||!inLock&&!wishLock){releaseCursor();return}
    unlocking=false;lockFeedback('locked');drag=null
  }
  else if(unlocking)unlocking=false
  else if(state==='play'&&wishLock&&!freeMouse)change('pause')
 })
 document.addEventListener('pointerlockerror',()=>{if(legacyLock)denyLook()})
 function suspendInput(){
   altResume=false
   if(state==='play')change('pause')
   else{clear();releaseCursor()}
   for(const [id,el] of captured){if(el.hasPointerCapture(id))el.releasePointerCapture(id)}
   captured.clear()
 }
 const captured=new Map()
 document.addEventListener('gotpointercapture',e=>captured.set(e.pointerId,e.target))
 document.addEventListener('lostpointercapture',e=>captured.delete(e.pointerId))
 window.addEventListener('blur',suspendInput)
 window.addEventListener('pagehide',suspendInput)
 document.addEventListener('freeze',suspendInput)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendInput()})
 function showCursor(){
   releaseCursor()
   if(show)say(releasedHint,2.2)
 }
 document.addEventListener('keydown',e=>{
  if(!focused()||e.isComposing||e.defaultPrevented)return
  if(e.code==='AltLeft'||e.code==='AltRight'){
    // Windows browsers may focus the toolbar on a bare Alt. Cancel both
    // halves, never the Tab shortcut itself. A real blur always suspends.
    if(state==='play'&&!mobile&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault()
      if(!e.repeat){
        altResume=freeMouse
        if(!freeMouse)showCursor()
      }
    }
    return
  }
  altResume=false
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyI'&&state==='play'&&!mobile){
    e.preventDefault()
    if(!e.repeat){if(freeMouse)captureLook();else showCursor()}
    return
  }
  if(e.code==='Tab'&&state==='play'&&arena?.duel.target){e.preventDefault();if(!e.repeat)arena.duel.lock(p,true);return}
  if(e.code==='KeyM'||e.code==='Tab'){if(state!=='title'&&state!=='photo'){e.preventDefault();if(!e.repeat){if(state==='map')closeMap();else openMap()}}return}
  if(e.code==='Escape'){if(!e.repeat&&state!=='title')pause();return}
  if(state==='title'&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();return run()}
  if(state==='pause'||state==='title'||state==='map')return
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code);if(e.repeat)return
  if(e.code==='KeyY')return changeMask()
  if(e.code==='KeyU')return attire()
  if(e.code==='KeyP')return photo()
  if(state==='photo')return
  if(e.code==='KeyT')return repair()
  if(!trial&&e.code==='KeyG')return arena.challenge(p,yaw)
  if(e.code==='KeyX')arena.duel.lock(p)
  if(e.code==='KeyQ')actionDown(e.code,()=>arena.duel.blink(p,yaw),.47)
  if(e.code==='KeyZ')actionDown(e.code,evade,.63)
  if(e.code==='KeyB')arena.duel.guardInput(true)
  if(/^(Digit|Numpad)[1-6]$/.test(e.code))arena.sustain(+e.code.slice(-1)+2,e.code)
  if(e.code==='KeyK')arena.sustain(2,e.code)
  if(e.code==='KeyJ')arena.press(false)
  if(e.code==='KeyV')flip()
  if(e.code==='KeyF')takeoff()
  if(e.code==='KeyH')hide()
  if(e.code==='Space')jump()
  if(e.code==='KeyE')interact()
  if(e.code==='KeyN')$('sound').click()
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){
    setFast(!fast)
    if(fast){shock=1;play(swimming?'paddle':soaring?'dash':'jump')}
    say(fast?'疾速开启':'疾速关闭',1.1)
  }
  if(e.code==='KeyR')home()
 })
 document.addEventListener('keyup',e=>{
   if(e.code==='AltLeft'||e.code==='AltRight'){
     const held=altResume
     altResume=false
     if(state==='play'&&!mobile&&!e.ctrlKey&&!e.metaKey&&focused()){
       e.preventDefault()
       if(held&&freeMouse)captureLook()
     }
   }
   keys.delete(e.code);if(e.code==='Space')qi.cancel();actionUp(e.code);if(e.code==='KeyB')arena?.duel.guardInput(false);if(e.code==='KeyJ')arena?.up()})
 function look(dx,dy,touch=false){
   if(!focused()||!Number.isFinite(dx+dy))return
   const windowed=!touch&&state==='play'&&!document.pointerLockElement
   const k=(touch?.0046:windowed?clamp(6.95/innerWidth,.0021,.007):.0021)*Number($('sens').value)/100
   if(state==='play'&&arena?.duel.target){
     // Small corrections keep the lock. A continuous turn through ~38°
     // should never hit an invisible yaw stop or be pulled back to the foe.
     if(time-lastIntent>.28||dx*turnIntent<0)turnIntent=0
     turnIntent+=dx*k;lastIntent=time
     if(Math.abs(turnIntent)<.66&&Math.abs(dy*k-orbitY)<.62){
       orbitX=clamp(orbitX-dx*k,-.64,.64);orbitY=clamp(orbitY-dy*k,-.56,.56);return
     }
     arena.duel.lock(p);dx=(dx*k-orbitX)/k;dy-=orbitY/k
     turnIntent=orbitX=orbitY=0;say('已解除锁定',.9)
   }
   const oldYaw=yaw,oldPitch=pitch
   yaw-=dx*k;pitch=clamp(pitch-dy*k,-1.48,1.555)
   if(soaring&&state==='play'&&(keys.has('KeyW')||keys.has('KeyS')||Math.abs(stickY)>.1)){
     // Turn the current flight vector with the aim. Throttle still eases with input.
     const ca=Math.cos(oldYaw),sa=Math.sin(oldYaw),side=vel.x*ca-vel.z*sa
     let forward=-vel.x*sa-vel.z*ca
     if(!lifting&&!touchY&&!keys.has('Space')&&!keys.has('KeyC')){
       const da=pitch-oldPitch,f=forward*Math.cos(da)-vy*Math.sin(da)
       vy=forward*Math.sin(da)+vy*Math.cos(da);forward=f
     }
     vel.set(side*Math.cos(yaw)-forward*Math.sin(yaw),0,-side*Math.sin(yaw)-forward*Math.cos(yaw))
   }
 }
 canvas.oncontextmenu=e=>{if(state==='play')e.preventDefault()}
 canvas.onmousedown=e=>{
   if(state==='play'&&e.button===2&&!freeMouse)arena.sustain(2,'right')
 }
 canvas.onpointerdown=e=>{
  if(!focused()||state!=='play'&&state!=='photo')return
  if(state==='play'&&e.pointerType==='mouse'){
    if(freeMouse){captureLook();return}
    if(e.button===0)arena.press(false)
    if(e.button===1){e.preventDefault();arena.duel.lock(p)}
    return
  }
  if(state==='photo'&&e.pointerType==='touch'){
    if(photoTouches.size>=2)return
    photoTouches.set(e.pointerId,{id:e.pointerId,x:e.clientX,y:e.clientY})
    drag=photoTouches.size===1?photoTouches.get(e.pointerId):null
  }else drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(state==='photo'&&photoTouches.size===2&&photoTouches.has(e.pointerId)){
    const [a,b]=photoTouches.values()
    const prev=Math.hypot(a.x-b.x,a.y-b.y)
    const point=photoTouches.get(e.pointerId)
    point.x=e.clientX;point.y=e.clientY
    const next=Math.hypot(a.x-b.x,a.y-b.y)
    if(prev>16&&next>16)photoZoom(rangeCam*prev/next)
    return
  }
  if(drag?.id!==e.pointerId||document.pointerLockElement)return
  look(e.clientX-drag.x,e.clientY-drag.y,e.pointerType==='touch');drag.x=e.clientX;drag.y=e.clientY
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(photoTouches.delete(e.pointerId))drag=photoTouches.values().next().value||null
   else if(drag?.id===e.pointerId)drag=null
   if(e.pointerType==='mouse'&&e.type!=='lostpointercapture')arena?.up()
 }
 window.addEventListener('mouseup',e=>{if(e.button===0)arena?.up();if(e.button===2)arena?.stop('right')})
 function stick(e){
   if(joystick!==e.pointerId)return
   let a=$('joy').getBoundingClientRect(),x=e.clientX-a.left-a.width/2,z=e.clientY-a.top-a.height/2,n=Math.max(40,Math.hypot(x,z))
   stickX=x/n;stickY=-z/n;$('stick').style.transform='translate('+stickX*36+'px,'+(-stickY*36)+'px)'
 }
 $('joy').onpointerdown=e=>{joystick=e.pointerId;$('joy').setPointerCapture(e.pointerId);stick(e)}
 $('joy').onpointermove=stick
 $('joy').onlostpointercapture=$('joy').onpointercancel=()=>{joystick=null;stickX=stickY=0;$('stick').style.transform='none'}
 function resolveWhale(falling){
   if(trial)return false
   if(p.y<kun.root.position.y-35||p.y>kun.root.position.y+32)return false
   const e=whale.extent(p.x,p.y,p.z)
   if(!e)return false
   if(e.h<0){
    if(e.bottom<p.y+1.96){p.y=e.bottom-1.96;vy=Math.min(0,vy)}
    return false
   }
   const top=whale.at(p.x,p.z)
   if(!top||p.y>top.y+(falling?.07:.32))return false
   if(falling&&vy<=0){
    whale.set(top);rideAir=vy=0;grounded=true;p.y=top.y
    vel.clampLength(0,3);play('land');return true
   }
   p.y=top.y+.32;vy=Math.max(vy,0);return false
 }
 function move(dt){
  qi.step(time,dt,!soaring&&!trip.flying&&!grounded&&(keys.has('Space')||pressJump))
  let x=+keys.has('KeyD')+keys.has('ArrowRight')-keys.has('KeyA')-keys.has('ArrowLeft')+stickX
  let z=+keys.has('KeyW')+keys.has('ArrowUp')-keys.has('KeyS')-keys.has('ArrowDown')+stickY,l=Math.hypot(x,z)
  const sprint=fast||Math.hypot(stickX,stickY)>.87
  if(!trial&&soaring&&!wet&&p.y>LEVEL+.72&&p.y<TOP-.42)waterMode(true)
  else if(wet&&(p.y<LEVEL-.86||p.y>=TOP+.05))waterMode(false)
  const close=wet&&Math.abs(p.x)<30&&p.y>202&&p.y<224&&p.z<4&&p.z> -50
  const wasBoost=boost;boost=soaring&&!swimming&&sprint&&l>.2
  if(boost&&!wasBoost&&shock<.52){shock=1;play('dash')}
  const driveSpeed=swimming?(close?(sprint?7.8:4.75):(sprint?15.3:8.4)):close?(sprint?13:7.35):sprint?64:23
  let rate=(soaring?driveSpeed:sprint?10:4.8)/Math.max(1,l)
  if(arena?.duel.guarding||arena?.duel.busy)rate*=.37
  let a=Math.cos(yaw),b=Math.sin(yaw)
  if(soaring){
    // The pull and kick accelerate the swimmer, then the body glides.
    if(swimming&&l>.02){
     const phase=player.swimmingCycle*Math.PI*2
     rate*=1+Math.min(1,stroke)*(.124*Math.sin(phase*2-2.1)+.038*Math.cos(phase))
    }
    let drive=z*Math.cos(pitch), vertical=touchY+keys.has('Space')-keys.has('KeyC')
    let up=vertical?clamp(vertical,-1,1)*(wet?(swimming||close?Math.min(11.4,driveSpeed*.91):sprint?33:15):(sprint?33:15)):z*Math.sin(pitch)*rate
    if(rendezvous){
      if(l>.05||vertical)rendezvous=false
      else{whale.place(p,true);return}
    }
    if(flowing){
      if(vertical<0||p.y>=384||Math.hypot(p.x,p.z-77)>37)flowing=false
      else up=Math.max(up,Math.min(41,9+(384-p.y)*2.3))
    }
    if(lifting>0){lifting=Math.max(0,lifting-dt);up=Math.max(up,7)}
    if(p.y<.35&&vertical===0&&up<0&&Math.abs(pitch)<.06)up=0
    vy=lerp(vy,up,1-Math.exp(-dt*(swimming?7.3:10)))
    dir.set((x*a-drive*b)*rate,0,(-x*b-drive*a)*rate)
    vel.lerp(dir,1-Math.exp(-dt*(swimming?(l>.02?6.1:6.9):l>.02?9:13)))
    if(swimming){
      strafe=lerp(strafe,x/Math.max(1,l),1-Math.exp(-dt*9))
      const incline=Math.atan2(vy,Math.max(.22,vel.length()))
      swimPitch=lerp(swimPitch,incline,1-Math.exp(-dt*6))
    }
    const face=swimming&&l>.2?yaw-Math.atan2(x,z):yaw
    rot+=Math.atan2(Math.sin(face-rot),Math.cos(face-rot))*(1-Math.exp(-dt*(swimming?7:17)))
    let cap=world.ceiling(p.x,p.z,p.y)-.06
    let next=p.y+vy*dt
    let level=world.floor(p.x,p.z,p.y)
    if(next>cap)flowing=false
    if(next>cap||next<level+.22)vy=0
    p.y=clamp(next,level+.22,cap)
    for(const axis of ['x','z']){
      let was=p[axis];p[axis]+=vel[axis]*dt
      if(world.test(p.x,p.z,p.y,1.72,wet?.68:.29,.32)){
        p[axis]=was;vel[axis]=0
      }
    }
    let floor=world.floor(p.x,p.z,p.y)
    if(p.y<floor+.18){p.y=floor+.18;vy=Math.max(0,vy)}

    resolveWhale(false)
    grounded=false;land=0;return
  }
  if(qi.lift)rate*=sprint?1.33:1.92
  dir.set((x*a-z*b)*rate,0,(-x*b-z*a)*rate)
  vel.lerp(dir,1-Math.exp(-dt*(grounded?21:7)))
  if(l>.06||!mobile){
    const facing=l>.06&&!arena?.duel.target&&(!arena||arena.pose<.07)?yaw-Math.atan2(x,z):yaw
    rot+=Math.atan2(Math.sin(facing-rot),Math.cos(facing-rot))*(1-Math.exp(-dt*(l>.06?17:12)))
  }
  if(trip.flying){vel.setScalar(0);vy=0;grounded=true;return}
  if(world.gap(p.x,p.z)&&p.y< -10.85){takeoff(true);return}
  if(whale.on){
    if(time-lastJump<.16&&grounded){lastJump=-10;vy=6.2;grounded=false;play('jump');qi.launch(time)}
    p.x+=vel.x*dt;p.z+=vel.z*dt
    const hit=whale.at(p.x,p.z)
    if(!hit){whale.detach();grounded=false;takeoff(true);return}
    whale.set(hit);vy=qi.rise(time,dt,vy);rideAir=Math.max(0,rideAir+vy*dt)
    if(rideAir<=0){if(vy< -3)play('land');grounded=true;vy=0}
    p.y=hit.y+rideAir
    if(grounded&&(step+=dt*vel.length())>2.15){step=0;play('wood')}
    return
  }
  if(grounded)lastGround=time
  if(time-lastJump<.16&&time-lastGround<.1&&vy<=0){vy=7.3;grounded=false;lastJump=lastGround=-1;play('jump');qi.launch(time)}
  for(const axis of ['x','z']){
    let was=p[axis];p[axis]+=vel[axis]*dt
    if(world.test(p.x,p.z,p.y)){p[axis]=was;vel[axis]=0}
  }
  let floor=world.floor(p.x,p.z,p.y),cap=world.ceiling(p.x,p.z,p.y)
  if(!trial&&p.y>=TOP-.26)floor=Math.max(TOP,floor)
  vy=qi.rise(time,dt,vy);p.y+=vy*dt
  if(p.y>cap&&vy>0){p.y=cap;vy=0;qi.cancel()}
  if(resolveWhale(true))return
  if(p.y<=floor||grounded&&p.y-floor<.48&&vy<=0){
    if(vy< -4){land=clamp(-vy/10);play('land')}
    vy=0;grounded=true;p.y=floor
  }else grounded=false
  airGap=Math.max(0,p.y-floor)
  land=Math.max(0,land-dt*4.9)
  if(grounded){step+=vel.length()*dt
   if(step>1.55+.10*vel.length()){step-=1.55+.10*vel.length();if(Math.abs(p.y-TOP)<.15)surface.walk(p,time,vel.length());play(Math.abs(p.y-TOP)<.15?'paddle':p.y>1||distance(-65,0)<7?'wood':'stone')}
  }
 }
 let sy=0,camDist=4,shoulder=0,duelPan=0,airGap=0
 function cameraStep(dt,title=false){
   api.portraitFocus=0
   if(portrait){
     camera.rotation.set(pitch,yaw,0,'YXZ')
     camera.getWorldDirection(dir)
     let len=rangeCam
     // Aim at the current skull, including knee bend, bank and the swim
     // pose. A fixed altitude misses the eyes when freezing a leap.
     if(player.head)player.head.localToWorld(pivot.set(0,.093,-.065))
     else pivot.set(p.x,p.y+1.592-.11*fly-.27*swim,p.z)
     // A tight shot orbits the eyes. Pull back to the axis between the
     // skull and the soles, including when the character banks or crouches.
     const body=clamp((rangeCam-1.14)/1.68)
     pivot.lerp(p,.41*body*body*(3-2*body))
     for(let s=.15;s<len;s+=.06){
       goal.copy(pivot).addScaledVector(dir,-s)
       if(world.occluded(goal.x,goal.y,goal.z)){len=Math.max(.27,s-.08);break}
     }
     player.root.visible=true;camDist=len;camera.position.copy(pivot).addScaledVector(dir,-len)
     api.portraitFocus=len
     return
   }
   const still=state==='photo',follow=still?0:dt
   zoom=lerp(zoom,third?1:0,1-Math.exp(-follow*11))
   let h=1.63+zoom*(.12-.44*fly)-.09*land-swim*(.27+.13*(1-zoom))
   sy=grounded&&Math.abs(sy-p.y)<.65?lerp(sy,p.y,1-Math.exp(-follow*21)):p.y
   pivot.set(p.x,sy+h,p.z)
   // Keep both silhouettes in frame. Offset only the view, never the sword aim.
   const lock=arena?.duel.target,span=lock?Math.hypot(p.x-lock.pos.x,p.z-lock.pos.z):80
   const near=zoom*clamp((12-span)/7)*(camera.aspect<.78?.73:1)
   const ease=1-Math.exp(-follow*18)
   shoulder=lerp(shoulder,Math.min(1.05,span*.31)*near,ease)
   duelPan=lerp(duelPan,Math.asin(Math.min(.75,1.97/Math.max(2.1,span)))*near,ease)
   camera.rotation.set(pitch,yaw+duelPan,bank,'YXZ')
   camera.getWorldDirection(dir)
   let max=zoom*(trip.flying?3.36:(title?5.8:rangeCam+fly*1.1-swim*(hall.active?.77:.18)))
   let delta=goal.copy(dir).multiplyScalar(-max)
   delta.x+=Math.cos(yaw+duelPan)*shoulder
   delta.z-=Math.sin(yaw+duelPan)*shoulder
   delta.y+=(trip.flying?.21:.55+fly*.4+swim*.29)*zoom
   if(dir.y>0)delta.y+=max*dir.y*(.36+.46*clamp((dir.y-.28)*2.8))*(1-fly)*(1-swim)
   let len=delta.length();delta.normalize()
   for(let s=.15;s<len+.12;s+=.12){
    if(!trial&&hall.blocksLens(pivot.x+delta.x*s,pivot.y+delta.y*s,pivot.z+delta.z*s)||world.occluded(pivot.x+delta.x*s,pivot.y+delta.y*s,pivot.z+delta.z*s)||!trial&&whale.inside(pivot.x+delta.x*s,pivot.y+delta.y*s,pivot.z+delta.z*s)){len=Math.max(0,s-.22);break}
   }
   camDist=Math.min(len,lerp(camDist,len,1-Math.exp(-dt*9)))
   if(still&&len-camDist<.002)camDist=len
   camera.position.copy(pivot).addScaledVector(delta,camDist)
   player.root.visible=camDist>1.06+swim*.56&&zoom>.22
   blob.position.set(p.x,Math.max(!trial&&p.y>=TOP?TOP:-300,world.floor(p.x,p.z,p.y))+.024,p.z);blob.visible=!trip.flying&&!soaring&&p.y>=-.5
   if(whale.on)blob.position.y=p.y-rideAir+.054
 }
 let under=0,nextAccent=0,accentEnd=0
 const absent=new T.Vector3(3000,0,3000)
 function update(dt){
   const title=state==='title'
   if(state==='play'||title){
    if(!title){
      for(const hold of heldActions.values())if(time>=hold.next){hold.fn();hold.next=time+hold.gap}
      if(looking()&&!document.pointerLockElement){
        const side=Number(keys.has('BracketRight'))-Number(keys.has('BracketLeft'))
        const angle=side?side*dt*3.1:mouse.panAngle(dt)
        if(angle)look(angle/clamp(6.95/innerWidth,.0021,.007),0)
      }
      track(dt)
      // A flood of independent impacts should never trap movement in hit-stop.
      if(arena?.kick>.082&&!arena.barrage&&time>=nextAccent){
         accentEnd=time+.026;nextAccent=time+.275
      }
      if(time<accentEnd&&!arena?.barrage)dt*=.78
    }
    time+=dt
    if(!title&&reassembly.update(dt)){
      safeAfterReturn();play('chime');say('山河已复原',1.65)
    }
    const darkness=trial?.08:whale.update(time,dt,p,trip.call,trip.target,title,play,say)
    if(whale.on)p.y+=rideAir
    storm=lerp(storm,darkness,1-Math.exp(-dt*3))
    shock=Math.max(0,shock-dt*2.4)
    turn=lerp(turn,clamp(Math.atan2(Math.sin(yaw-prevYaw),Math.cos(yaw-prevYaw))/(3*Math.max(.001,dt)),-1,1),1-Math.exp(-dt*16))
    prevYaw=yaw
    if(!title){for(let i=0,n=Math.ceil(dt/.009);i<n;i++)move(dt/n)}
    let response
    if(trial){
      if(Math.hypot(p.x,p.z)>193||p.y>138){revive();say('剑心牵引，重返问剑台',2)}
    }else{
    response=trip.step(time,dt,p,play,say,rot)
    const relic=reef.update(time,dt,p,say,play)
    if(p.y>140&&p.y<263)animals.update(time,dt,p)
    if(relic)response=relic
    const trigger=hall.update(time,dt,p,say,play)
    if(trigger)response=trigger
    const astral=beyond.update(time,dt,p,say,play,flowing,rideCurrent)
    if(astral)response=astral
    waterFauna.visible=p.y<259&&!hall.active&&!(p.z<4&&p.z> -5&&Math.abs(p.x)<14&&p.y>204&&p.y<227)
    if(soaring&&whale.near(p))response={label:'登上鲲背',action:board}
    whale.egg(time,p,play,say,yaw)
    if(response?.turn!=null){rot=yaw=response.turn;pitch=-.115}
    if(response?.turnDelta){rot+=response.turnDelta;yaw+=response.turnDelta}
    if(whale.on)response=null
    if(soaring&&response?.label==='乘舟入云')response=null
    }
    if(response?.action!==action)action=response?.action||null
    $('tip').hidden=!!action&&!hall.active&&!beyond.gate.where(p);$('event').hidden=!action;$('event').textContent=tr(action?(mobile?'':'E　')+response.label:'')
    swim=lerp(swim,swimming?1:0,1-Math.exp(-dt*7))
    stroke=lerp(stroke,swimming?clamp(Math.hypot(vel.length(),vy)/(hall.active?4.75:8.4),0,1.6):0,1-Math.exp(-dt*7.5))
    fly=lerp(fly,soaring&&!swimming?1:0,1-Math.exp(-dt*10))
    qi.show(time,p,vel,vy)
    player.root.rotation.y=rot;player.update(time,dt,vel.length(),grounded,vy,land,Math.max(fly,storm,qi.blend),Math.max(fly,.44*qi.blend),turn,swim,swimPitch,stroke,strafe,arena?.pose||0,arena?.raise||0,arena?.strike||0,arena?.age??100,arena?.hurt||0,{
      qi:qi.blend,gap:soaring||swimming?undefined:whale.on?rideAir:airGap,speed:Math.hypot(vel.length(),vy),forward:-vel.x*Math.sin(rot)-vel.z*Math.cos(rot),side:vel.x*Math.cos(rot)-vel.z*Math.sin(rot),vertical:vy,pitch,bank:turn,boost,guard:arena?.duel.guard||0
    })
    if(swimming&&stroke>.33&&lastStroke<.38&&player.swimmingCycle>=.38)play('paddle')
    lastStroke=player.swimmingCycle
    $('flightLabel').hidden=trial||mobile||!!arena?.duel.target||trip.flying||!soaring&&(time-cur<6||time-cur>23)||soaring&&time>tipEnd+8
    velocity.copy(vel);velocity.y=vy
    api.rush=lerp(api.rush||0,clamp((velocity.length()-19)/45)*fly,1-Math.exp(-dt*8))
    api.shock=Math.max(shock*fly,arena?arena.flash*.26:0)
    bank=lerp(bank,fly*turn*.082*clamp(vel.length()/21)*(third?1:.37),1-Math.exp(-dt*7))
    const lens=(camera.aspect<.8?81:65)+(arena?.kick||0)*19+fly*3+api.rush*14+api.shock*5
    if(Math.abs(lens-camera.fov)>.015){camera.fov=lerp(camera.fov,lens,1-Math.exp(-dt*6));camera.updateProjectionMatrix()}
    peaks.update(time,trial?1+(api.tempest||0)*.86:1.33*(api.tempest||0));if(!trial)skyGate.update(time,dt,p,say,play)
    if(title)pitch=innerWidth<innerHeight?.36:.28
    let name=trial?'问剑台':beyond.gate.where(p)?'龙门悬瀑':p.y>=330?'天外星阙':p.y>=TOP-.04?'天镜海面':p.y>LEVEL?hall.district(p)||reef.district(p):whale.on?'鲲背':rendezvous?'寻鲲':Math.max(Math.abs(p.x),Math.abs(p.z))>205?'逐浪海峡':p.y>89?'云海长空':distance(0,-166)<65&&p.y>26?'昼夜天门':p.y>43&&!trip.flying?'云上':trip.flying?'云上渡口':distance(65,0)<23?'鲲鸣钟楼':distance(-65,0)<24?'云上渡口':p.z< -43&&Math.abs(p.x)<18?'归墟深井':distance(0,0)<34?'万鲤广场':'沉舟古街'
    if(name!==theme){theme=name;$('district').textContent=tr(name)}
    $('reticle').classList.toggle('air',soaring);$('reticle').hidden=title||!!arena?.duel.target
    $('dial').style.transform='rotate('+yaw+'rad)'
    if(time>tipEnd)$('tip').style.opacity='0'
    $('keys').hidden=trial||soaring||!!action||!!arena?.pose;$('keys').style.opacity=time-cur<6&&vel.length()<.5?'1':'0'
    under=clamp(-p.y/10)
   }
   cameraStep(dt,title)
   if(state!=='photo')blade.update(time,dt,p,rot,pitch,Math.hypot(vel.length(),vy),fly,boost,!third)
   if(arena&&state==='play'){
     camera.updateMatrixWorld();arena.update(time,dt,p,yaw)
     if(quality!=='low'&&arena.moving&&time-(api.lastShade||-1)>.081){env.sun.shadow.needsUpdate=true;api.lastShade=time}
   }
   env.update(time,camera,trial?absent:kun.root.position,storm,under)
   api.swim=swim;api.swimSpeed=stroke
   api.interior=lerp(api.interior||0,hall.within(...camera.position.toArray())?1:0,1-Math.exp(-dt*9))
   boundary.update(time,p,camera,say,play)
   lower.visible=!trial&&(camera.position.y<170||camera.position.y<233&&!hall.active&&pitch<.035)
   cityDamage.regions(lower.visible,!trial&&beyond.root.visible)
   mountains.visible=trial||camera.position.y<231
   kun.root.visible=!trial&&camera.position.y<248
   if(!trial){
     city.update(time,storm,lower.visible)
     trip.present(time,p,lower.visible,reef.root.visible&&camera.position.y<260)
   }
   if(state==='play'||title){
    surface.update(time,dt,p,velocity,fly,boost,!third);clouds.update(time,dt,p,velocity,fly,boost,!third)
    if(!title){camera.updateMatrixWorld();sound.update(time,camera,p.y< -2,kun.root.position,api.rush,surface.intensity,clouds.intensity,api.soak)}
   }
 }
 let before=performance.now(),ready=false
 function loop(now){
  const gap=(now-before)/1000;before=now;const dt=clamp(gap,.0001,.079)
  if(state==='play'&&!focused())suspendInput()
  if(!document.hidden&&state!=='pause'&&state!=='map'){
    update(dt);render();frames++;countTime+=gap
    if(countTime>1.45){
     fps=frames/countTime
     if(quality==='auto'&&ready&&frames>3&&state!=='photo'){let v=resolution
      if(fps<(mobile?25:46))v-=.09;else if(fps>(mobile?42:58))v+=.04
      v=clamp(v,mobile?.52:.58,mobile?.98:1)
      if(v!==resolution){resolution=v;resize()}
     }
     frames=countTime=0
    }
    if(!ready){ready=true;$('curtain').style.opacity='0';setTimeout(()=>$('curtain').hidden=true,520);before=performance.now();frames=countTime=0}
  }
  requestAnimationFrame(loop)
 }
 // The title covers GPU warm-up. Keep the trial scene lazy and reuse the
 // ordinary world's effect programs for its shared combat system.
 mainFight=makeCombat(api,env,cityWorld,play,say,revive,true)
 mainFight.reset();mainFight.root.visible=false
 await primeSpells(renderer,camera,scene,api,mainFight.root,beyond.root,blade.root,reef.rim)
 if(location.hash==='#test'){
   window.qa={beyond,player,sound,peaks,p,hall,get world(){return world},get arena(){return arena},scene,env,camera,kun,trip,whale,reef,surface,clouds,travel,setFast,renderer,keys,change,run,interact,get status(){return {adventure:!trial&&arena?arena.status:null,combat:trial?arena.status:null,time,third,fast,flowing,rewind:reassembly.progress,wet,seaDepth:api.soak,splash:api.splash,pearl:api.pearl,onWhale:whale.on,calf:whale.unlocked,water:surface.intensity,mist:clouds.intensity,speed:velocity.length(),sword:soaring&&!swimming,swimming,swim,stroke,palace:hall.status,fly,boost,vy,state,p:p.toArray(),pitch,yaw,grounded,theme,camDist,fps,scale,storm,action:$('event').textContent,info:{...renderer.info.render}}},place(x,y,z,angle=0,pit=.11,body=true){clear();clearWake();setFast(false);soaring=boost=false;fly=0;liftOffUI();p.set(x,y,z);sy=y;vy=0;rot=yaw=angle;pitch=pit;third=body;zoom=body?1:0;camDist=5;grounded=true},sim(n){for(let i=0;i<n;i++)update(1/60);render()}}
 }
 requestAnimationFrame(loop)
}
start().catch(failure)
