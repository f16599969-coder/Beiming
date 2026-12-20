const {chromium}=require('playwright'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
let b=await chromium.launch({...(process.env.WITH_CHROME==='1'?{executablePath:process.env.PW_GOOGLE}:{channel:'msedge'}),...(process.env.WEB&&process.env.WX_PROXY?{proxy:{server:process.env.WX_PROXY}}:{}),headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling']})
try{
let mobile=process.env.MOBILE==='1'
const p=await b.newPage({viewport:mobile?{width:412,height:860}:{width:+process.env.VW||1440,height:+process.env.VH||810},isMobile:mobile,hasTouch:mobile,acceptDownloads:true})
// Shader compilation happens before the individual test script runs.
// A post-load listener alone misses broken materials after GPU warm-up.
const bootErrors=[]
p.on('pageerror',e=>{bootErrors.push(e.message);console.log(e)})
p.on('console',msg=>{
 if(msg.type()!=='error'&&msg.type()!=='warning')return
 const line=msg.text().slice(0,2200)
 if(/Shader Error|VALIDATE_STATUS false|WebGL: INVALID_|CONTEXT_LOST_WEBGL|GL_OUT_OF_MEMORY/.test(line)){
   if(bootErrors.length>2)return
   bootErrors.push(line.slice(0,206))
 }
 console.log(line)
})
p.setDefaultTimeout(12500)
if(process.env.WEB)p.setDefaultNavigationTimeout(90000)
const shot=async(name)=>{await p.waitForTimeout(250);console.log(name,await p.evaluate(()=>qa.status));await p.screenshot({path:path.join(process.env.SEA_PROOF||'qa',name+'.jpg'),quality:92,timeout:9000})}
await require('./input-sandbox.cjs')(p)
// Optional rate limit for contact sheets on a shared GPU. Does not alter
// qa.sim's fixed time steps or the game build. Never use for timings.
if(process.env.SEA_STILLS==='1'){
 if(process.argv[2]?.includes('perf'))throw Error('Disable SEA_STILLS for performance measurements')
 await p.addInitScript(()=>{
   const next=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>setTimeout(()=>next(fn),39)
 })
}
 await p.goto((process.env.WEB||pathToFileURL(path.resolve('倒悬之海.html')).href)+'#test')
if(!await p.evaluate(()=>Object.hasOwn(HTMLCanvasElement.prototype,'requestPointerLock')&&!!Object.getOwnPropertyDescriptor(document,'pointerLockElement')?.get))throw Error('Pointer fixture is required')
const portal=await p.evaluate(()=>!!document.getElementById('wxplay'))
if(portal){
  await p.evaluate(()=>document.getElementById('wxplay').click())
  await p.waitForFunction(()=>window.qa&&!document.getElementById('wxplay').disabled&&document.getElementById('curtain').hidden,null,{timeout:155000})
}
await p.waitForFunction(()=>window.qa&&document.querySelector('#curtain').hidden)
const cam=async(name,...args)=>{await p.evaluate(a=>{qa.place(...a);qa.sim(20)},args);await shot(name)}
const ev=(fn)=>p.evaluate(fn)
const play=async()=>{await p.locator(portal?'#wxplay':'#enter').click();await p.waitForTimeout(300)}
const sim=(n)=>p.evaluate(n=>qa.sim(n),n)
if(process.argv[2])await eval('(async()=>{'+require('fs').readFileSync(process.argv[2],'utf8')+'})()')
else{await shot('title');await play();await p.waitForTimeout(1350);await shot('intro');await cam('first',0,0,56,0,.29,false);await cam('encounter',0,0,37,0,.62,true)}
if(bootErrors.length)throw Error('Page or WebGL initialization failed: '+bootErrors.join(' / '))
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

