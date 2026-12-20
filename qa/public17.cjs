// Exercise the public site as an anonymous visitor. No #test flag or native cursor lock.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const base='https://f16599969-coder.github.io/Beiming/',lang=process.argv[2]||'en',mode=process.argv[3]||'desktop'
const en=lang==='en',touch=mode!=='desktop',wk=mode==='webkit'
const opt=wk?{headless:true}:{channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']}
if(process.env.WX_PROXY)opt.proxy={server:process.env.WX_PROXY}
const dest=base+(en?'en.html':'')+'?v=starfall17b'
;(async()=>{
 const b=await (wk?webkit:chromium).launch(opt)
 try{
  const p=await b.newPage(touch?{viewport:{width:390,height:844},deviceScaleFactor:wk?2:1,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.64(0x18004032) NetType/WIFI Language/zh_CN'}:{viewport:{width:1456,height:819}})
  await require('./input-sandbox.cjs')(p)
  const errors=[],failed=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)failed.push([r.status(),r.url()])})
  p.on('requestfailed',r=>console.log('network',r.url(),r.failure().errorText))
  const action=id=>touch?p.tap(id):p.click(id)
  const shot=async key=>{
   if(process.env.SEA_PROOF)await p.screenshot({path:path.join(process.env.SEA_PROOF,'online-'+lang+'-'+mode+'-'+key+'.jpg'),quality:90,timeout:43000})
   const t=await p.evaluate(()=>document.body.innerText)
   if(en)assert.ok(!/[\u4e00-\u9fff]/.test(t),'untranslated label in '+key+' '+t.slice(0,510))
  }
  p.setDefaultTimeout(28000)
  const go=await p.goto(dest,{waitUntil:'domcontentloaded',timeout:54000})
  assert.equal(go.status(),200)
  assert.equal(await p.getAttribute('html','lang'),en?'en':'zh-CN')
  if(!touch){
    await action('.language')
    await p.waitForFunction(expected=>document.documentElement.lang===expected,en?'zh-CN':'en')
    await action('.language')
    await p.waitForFunction(expected=>document.documentElement.lang===expected,en?'en':'zh-CN')
    assert.equal(p.url(),dest)
  }
  console.log(p.url(),await p.title(),await p.locator('#wxplay').textContent())
  await action('#wxplay')
  await p.waitForFunction(()=>document.getElementById('curtain').hidden&&!document.getElementById('wxplay').disabled||document.getElementById('wxinfo').textContent.match(/failed|unavailable|未能|3D 加速|当前浏览器|3D failed/),null,{timeout:114000}).catch(async e=>{console.log('stalled',await p.locator('#wxinfo').textContent(),errors,failed);throw e})
  const info=await p.locator('#wxinfo').textContent()
  console.log('status',info)
  assert.ok(!/failed|unavailable|未能|3D 加速|当前浏览器/.test(info),info)
  if(!touch)await action('#wxplay')
  await p.waitForFunction(()=>document.getElementById('wx').hidden&&document.body.dataset.mode==='play')
  assert.equal(await p.evaluate(()=>!!window.qa),false)
  await shot('play')
  const map=async id=>{
    if(touch)await action('#location')
    else await p.keyboard.press('KeyM')
    await p.waitForSelector('#atlas')
    assert.equal(await p.locator('.port').count(),16)
    await action('[data-port="'+id+'"]')
    await p.waitForFunction(()=>document.body.dataset.mode==='play')
  }
  await map('dragon')
  await p.waitForFunction(name=>document.getElementById('district').textContent===name,en?'Dragonfall':'龙门悬瀑')
  await p.waitForTimeout(470);await shot('dragon')
  await map('cloud')
  if(touch)await action('#skill8')
  else await p.keyboard.press('Digit6')
  await p.waitForSelector('#eclipseHud',{timeout:35000})
  await p.waitForFunction(en=>{
   const label=document.getElementById('hostTitle').textContent.replace(/\s/g,'')
   return label===(en?'Outsiders':'域外邪魔')
  },en,{timeout:45000})
  await shot('rift')
  if(touch)await action('#evade')
  else await p.keyboard.press('KeyZ')
  if(touch)await action('#menu')
  else await p.keyboard.press('Escape')
  await shot('menu')
  await action('#retry')
  await p.waitForSelector('#eclipseHud',{state:'hidden',timeout:10000})
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[])
  const report=await p.evaluate(()=>{const gl=document.getElementById('world').getContext('webgl2');return [gl.isContextLost(),gl.getError()]})
  assert.deepEqual(report,[false,0])
  console.log('PASS',lang,mode,'anonymous, Dragonfall, Heavenfall, dodge, menu and restore')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
