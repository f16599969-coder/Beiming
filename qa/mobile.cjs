const {chromium}=require('playwright')
const sharp=require('sharp')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const arg=process.argv[2]||process.env.WEB||path.join(__dirname,'..','dist','index.html')
const url=/^(?:https?|file):/i.test(arg)?new URL(arg):pathToFileURL(path.resolve(arg))
url.hash='test'
const dims=[{width:412,height:860},{width:860,height:412}]
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
 const problems=[],errors=[]
 const ok=(condition,desc,evidence='')=>{
   console.log(condition?'PASS':'FAIL',desc,evidence)
   if(!condition)problems.push(desc)
 }
 try{
  // A fresh browsing context per orientation keeps the OS download prompt
  // for successive files from masking the save action in headless Edge.
  for(const mode of [0,1]){
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:dims[mode],deviceScaleFactor:2,acceptDownloads:true})
  p.setDefaultTimeout(24000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  const s=await p.context().newCDPSession(p)
  const shot=n=>p.screenshot({path:path.join(process.env.SEA_PROOF||__dirname,'mobile-'+n+'.jpg'),quality:91})
  const tap=id=>p.locator('#'+id).tap()
  const visible=id=>p.locator('#'+id).isVisible()
  const rect=id=>p.locator('#'+id).boundingBox()
  const send=(type,...touchPoints)=>s.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  const status=()=>p.evaluate(()=>qa.status)
  const sim=n=>p.evaluate(N=>{qa.sim(N);return qa.status},n)
  const center=async id=>{const b=await rect(id);return {x:b.x+b.width/2,y:b.y+b.height/2}}
  const pause=async()=>{
    await tap('menu')
    const a=await status()
    await p.waitForTimeout(120)
    const b=await status()
    ok(a.state==='pause'&&a.time===b.time,'暂停时游戏时间停止')
  }
  const swipe=async(x,y,dx,dy)=>{
    await send('Start',{id:1,x,y})
    await send('Move',{id:1,x:x+dx/2,y:y+dy/2})
    await send('Move',{id:1,x:x+dx,y:y+dy})
    await send('End')
  }
  async function exercise(dimension,label){
    const W=dimension.width,H=dimension.height
    const dom=await p.evaluate(()=>[innerWidth,innerHeight,document.body.scrollWidth,document.body.scrollHeight])
    ok(dom[0]===W&&dom[1]===H&&dom[2]<=W&&dom[3]<=H,label+' viewport',dom)
    ok(await visible('joy')&&await visible('jump')&&!(await visible('keys')),label+' 移动端控件')
    const stick={...await center('joy'),id:1}
    const right={x:Math.round(W*.73),y:Math.round(H*.49),id:2}
    let a=await status()
    await send('Start',stick)
    await send('Move',{...stick,y:stick.y-25})
    let b=await sim(20)
    await send('End')
    const walk=Math.hypot(b.p[0]-a.p[0],b.p[2]-a.p[2])
    ok(walk>.4,label+' 左侧摇杆行走',walk.toFixed(3))
    const settled=await sim(24),stop=await sim(12)
    ok(Math.hypot(stop.p[0]-settled.p[0],stop.p[2]-settled.p[2])<.03,label+' 松手停止')
    a=stop
    await swipe(right.x,right.y,-48,-22);b=await status()
    ok(b.yaw-a.yaw>.12&&b.pitch-a.pitch>.051,label+' 右侧拖动视角',[b.yaw,b.pitch])
    a=b
    const run={...stick,y:stick.y-46}
    await send('Start',stick)
    await send('Move',run)
    await send('Start',run,right)
    await send('Move',run,{...right,x:right.x+23,y:right.y+11})
    await send('Move',run,{...right,x:right.x+48,y:right.y+22})
    // Chromium coalesces successive pointermove events before the next frame.
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    b=await sim(20)
    await send('End')
    const moved=Math.hypot(b.p[0]-a.p[0],b.p[2]-a.p[2])
    ok(moved>2.4&&a.yaw-b.yaw>.12&&a.pitch-b.pitch>.05,label+' 双指同步奔跑与转向',[moved,b.yaw,b.pitch])
    await sim(20)
    await tap('jump')
    a=await sim(8)
    b=await sim(54)
    ok(a.p[1]>.07&&!a.grounded&&b.grounded,label+' 跳跃落地',[a.p[1],b.p[1]])
    await tap('view')
    a=await sim(15)
    await tap('view')
    b=await sim(18)
    ok(!a.third&&a.camDist<.55&&b.third&&b.camDist>1,label+' 双视角切换',[a.camDist,b.camDist])
    await sim(78)
    await p.waitForFunction(()=>getComputedStyle(document.getElementById('tip')).opacity==='0')
    await shot(label==='竖屏'?'game':'landscape')
    await pause()
    await shot(label==='竖屏'?'settings':'landscape-settings')
    const resume=await rect('resume')
    ok(resume.y+resume.height<=H&&resume.y>=0,label+' 继续按钮未被遮挡',resume)
    const vol=await rect('volume'),newLevel=label==='竖屏'?.29:.77
    await p.touchscreen.tap(vol.x+vol.width*newLevel,vol.y+vol.height/2)
    const value=Number(await p.locator('#volume').inputValue())
    ok(Math.abs(value-newLevel*100)<7,label+' 触摸改变音量',value)
    const quality=label==='竖屏'?'low':'medium'
    // Native picker UI is not available in headless mode.
    await p.locator('#quality').selectOption(quality)
    const q=await p.evaluate(()=>[document.querySelector('#quality').value,qa.renderer.shadowMap.enabled,qa.status.scale])
    ok(q[0]===quality&&q[1]===(quality!=='low'),label+' 画质/阴影切换',q)
    await tap('resume')
    ok((await status()).state==='play',label+' 恢复探索')
    await tap('sound')
    const muted=await p.locator('#sound').evaluate(el=>el.classList.contains('off'))
    await tap('sound')
    ok(muted&&!await p.locator('#sound').evaluate(el=>el.classList.contains('off')),label+' 静音和恢复')
    await pause();await tap('hide')
    ok(!await visible('hud')&&!await visible('tools')&&await visible('comeBack'),label+' 隐藏界面')
    await tap('comeBack')
    ok(await visible('hud')&&await visible('tools'),label+' 恢复界面')
    await tap('ride');await sim(50)
    a=await status()
    ok(a.sword&&a.p[1]>3&&await visible('drop'),label+' 起剑')
    await send('Start',{...await center('jump'),id:2});await sim(35);await send('End')
    b=await status();ok(b.p[1]>a.p[1]+3,label+' 御剑上升')
    await send('Start',{...await center('drop'),id:2});await sim(34);await send('End')
    a=await status();ok(a.p[1]<b.p[1]-2,label+' 御剑下降')
    await tap('ride');await sim(100);ok((await status()).grounded,label+' 轻触收剑落地')
    await pause();await tap('snap')
    a=await status();await swipe(right.x,right.y,22,16);b=await status()
    ok(a.state==='photo'&&a.time===b.time&&a.yaw!==b.yaw&&!await visible('hud'),label+' 拍照冻结、调整镜头')
    await shot(label==='竖屏'?'photo':'landscape-photo')
    await p.evaluate(()=>{
      window.photoClick=0
      document.getElementById('save').addEventListener('click',()=>window.photoClick++)
    })
    await p.waitForTimeout(400)
    const [download]=await Promise.all([p.waitForEvent('download',{timeout:4000}).catch(()=>null),tap('save')])
    ok(await p.evaluate(()=>window.photoClick)>0,label+' 保存按钮触发点击')
    if(!download)ok(false,label+' 保存图片未触发下载')
    else {
    const png=sharp(await download.path())
    const meta=await png.metadata(),stats=await png.stats()
    ok(meta.format==='png'&&meta.width>300&&meta.height>300&&stats.channels[0].stdev>10,label+' 保存非空 PNG',[meta.width,meta.height,stats.channels[0].stdev])
    }
    await tap('return')
    ok((await status()).state==='play',label+' 退出拍照')
    await tap('location')
    a=await status()
    await p.waitForTimeout(120)
    b=await status()
    ok(a.state==='map'&&a.time===b.time&&await visible('atlas'),label+' 左上角地图暂停世界')
    const ports=await p.locator('#chart [data-port]').evaluateAll(buttons=>buttons.filter(el=>{
      const b=el.getBoundingClientRect()
      return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&
        document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===el
    }).map(el=>el.dataset.port))
    ok(ports.length===16&&ports.includes('dragon'),label+' 全部传送点可见且可点击',ports)
    await p.locator('[data-port="sea"]').tap()
    a=await sim(2)
    ok(a.state==='play'&&a.sword&&a.theme==='逐浪海峡'&&Math.abs(a.p[2]-218)<.05,label+' 从地图传送至海面',a.p)
    await send('Start',stick)
    await send('Move',run)
    b=await sim(28)
    await send('End')
    ok(b.boost&&b.speed>55&&b.p[0]-a.p[0]>17,label+' 摇杆推至外圈可疾飞',b.speed)
    b=await sim(35)
    ok(!b.boost&&b.speed<.15,label+' 松开摇杆结束疾飞',b.speed)
    await pause();await tap('mapBtn')
    await p.locator('[data-port="home"]').tap()
    b=await sim(2)
    ok(b.state==='play'&&b.grounded&&!b.sword&&!b.fast&&Math.abs(b.p[2]-76)<.05,label+' 地图返回古街并收剑',b.p)

  }
  console.log('Edge touch emulation:',url.href)
  await require('./input-sandbox.cjs')(p)
 await p.goto(url.href,{timeout:45000})
  await p.waitForFunction(()=>window.qa&&document.querySelector('#curtain').hidden)
  await shot(mode?'landscape-start':'start')
  await tap('enter')
  const label=mode?'横屏':'竖屏'
  ok((await status()).state==='play',label+'入城')
  await exercise(dims[mode],label)
  await p.setViewportSize(dims[1-mode])
  await p.waitForFunction(()=>Math.abs(qa.camera.aspect-innerWidth/innerHeight)<.01)
  ok(await visible('joy')&&await visible('jump'),label+'转屏后控件可用')
  await pause();await tap('home')
  ok((await status()).p[2]===76,label+'返回古街')
  await p.close()
  }
  ok(!errors.length,'无浏览器或脚本错误',errors)
 }finally{
  console.log('Failures',problems,'Browser errors',errors)
  if(problems.length||errors.length)process.exitCode=1
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
