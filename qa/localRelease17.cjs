// Verify the exact exported web files over HTTP without deploying a site.
// Each browser gets fresh storage and an isolated in-page pointer lock.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {createHash}=require('node:crypto'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const sharp=require('sharp')
const folder=path.resolve(process.env.SEA_WEB_OUT||'wx-site')
const bytes=file=>fs.readFileSync(path.join(folder,file))
const hash=data=>createHash('sha256').update(data).digest('hex')
const en=process.env.SEA_LANG==='en',entry=en?'en.html':'index.html'
const html=bytes(entry).toString('utf8')
assert.ok(html.includes('<meta property="og:title" content="'+(en?'The Inverted Sea · Starfall':'倒悬之海 · 星海剑鸣')+'">')&&!/__MANIFEST__|__IMAGE_TAG__|__BM_RESOURCE_/.test(html))
const files=JSON.parse(html.match(/var files=(.*?),sum=0/)[1])
const types={js:'text/javascript',html:'text/html; charset=utf-8',jpg:'image/jpeg',txt:'text/plain; charset=utf-8',bin:'application/octet-stream',mp3:'audio/mpeg',webp:'image/webp'}
const allowed=new Set(['index.html','en.html','cover.jpg','credits.txt',...Array.from({length:4},(_,i)=>'screen'+i+'.jpg')])
const slots=new Set()
let size=0
for(const f of files){
 assert.ok(/^[a-zA-Z0-9_-]+\.(?:js|bin|mp3|webp)$/.test(f.file)&&!allowed.has(f.file),f.file)
 const buf=bytes(f.file)
 assert.equal(buf.length,f.bytes,f.file)
 assert.equal(hash(buf),f.hash,f.file)
 assert.equal(f.v,f.hash.slice(0,12))
 let sum=0
 for(const [index,n,type] of f.parts){
  assert.ok(Number.isInteger(index)&&index>=0&&!slots.has(index)&&Number.isInteger(n)&&n>0&&Object.values(types).includes(type),JSON.stringify([index,n,type]))
  slots.add(index);sum+=n
 }
 assert.equal(sum,f.bytes)
 size+=f.bytes;allowed.add(f.file)
}
assert.equal(Math.max(...slots)+1,slots.size)
assert.equal(files.at(-1).file,'starfall.js')
assert.equal(files.at(-1).parts[0][0],slots.size-1)
assert.ok(allowed.has('materials.bin'))
for(const file of allowed)assert.ok(fs.statSync(path.join(folder,file)).size>0,file)
console.log('Local web manifest',files.length,'requests',slots.size,'slots',size,'bytes')
let counts=new Map(),fault=''
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1')
 if(u.pathname==='/favicon.ico')return res.writeHead(204).end()
 const file=u.pathname==='/'?'index.html':u.pathname.slice(1)
 if(!allowed.has(file)||req.method!=='GET')return res.writeHead(404).end()
 const attempt=(counts.get(file)||0)+1;counts.set(file,attempt)
 let buf=bytes(file)
 // A short body and a wrong digest are distinct failure modes. Neither
 // is allowed to advance progress or require redownloading healthy files.
 if(file==='materials.bin'&&attempt===1){
  if(fault==='short')buf=buf.subarray(0,buf.length-1)
  if(fault==='checksum')buf[0]^=1
 }
 res.writeHead(200,{'Content-Type':types[file.split('.').pop()],'Content-Length':buf.length,'Cache-Control':'no-store'})
 res.end(buf)
})
async function visit(browser,mobile){
 counts=new Map();fault=mobile?'short':'checksum'
 const debug=!mobile&&process.env.SEA_PUBLIC_VIEW!=='1'
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1340,height:750},hasTouch:mobile,isMobile:mobile})
 const errors=[]
 await require('./input-sandbox.cjs')(page)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||/Shader Error|VALIDATE_STATUS false|WebGL: INVALID_|CONTEXT_LOST_WEBGL|GL_OUT_OF_MEMORY/.test(m.text()))errors.push(m.text().slice(0,240))})
 const action=s=>mobile?page.locator(s).tap():page.locator(s).click()
 try{
  await page.goto('http://127.0.0.1:'+server.address().port+'/'+entry+(debug?'#test':''))
  const capture=async name=>{
   const buffer=await page.screenshot({type:'jpeg',quality:90})
   if(process.env.SEA_PROOF)fs.writeFileSync(path.join(process.env.SEA_PROOF,'release-'+(en?'en-':'zh-')+(mobile?'touch-':'desktop-')+name+'.jpg'),buffer)
   const {width,height}=page.viewportSize()
   const cut=await sharp(buffer).extract({left:Math.floor(width*.2),top:Math.floor(height*.24),width:Math.floor(width*.6),height:Math.floor(height*.5)}).png().toBuffer()
   assert.ok((await sharp(cut).stats()).channels.some(c=>c.stdev>10),'flat center in '+name)
  }
  await page.evaluate(()=>document.fonts.ready)
  await capture('title')
  await action('#wxview')
  await page.waitForFunction(()=>[...document.querySelectorAll('#wxscreens img')].filter(i=>i.complete&&i.naturalWidth>600).length===4)
  assert.deepEqual(await page.locator('#wxscreens figcaption').allTextContents(),en?['Celestial Sect','Dragonfall','Heavenfall','Eclipse Lord']:['天外星阙','龙门悬瀑','七曜天倾','蚀曜魔君'])
  await action('#wxback')
  await action('#chapter')
  assert.ok(await page.locator('#folioStory').isVisible())
  assert.equal(await page.locator('#folioHeading').textContent(),en?'Starfall':'星海剑鸣')
  await capture('book')
  await action('#closeBook')
  assert.equal(counts.has(files.at(-1).file),false)
  await action('#wxplay')
  await page.waitForFunction(()=>!document.getElementById('wxplay').disabled&&document.getElementById('curtain').hidden&&document.getElementById('wxplay').textContent===(document.documentElement.lang==='en'?'Enter the City':'进入古城'),null,{timeout:120000})
  if(!mobile)await action('#wxplay')
  await page.waitForFunction(()=>document.getElementById('wx').hidden&&document.body.dataset.mode==='play')
  assert.equal(await page.evaluate(()=>!!window.qa),debug)
  if(mobile)await action('#location')
  else await page.keyboard.press('KeyM')
  await capture('chart')
  await action('[data-port="dragon"]')
  await page.waitForFunction(()=>document.getElementById('district').textContent===(document.documentElement.lang==='en'?'Dragonfall':'龙门悬瀑')&&document.body.dataset.mode==='play')
  await page.waitForTimeout(650)
  await capture('bridge')
  const stage=await page.evaluate(()=>{
   const gl=document.getElementById('world').getContext('webgl2')
   const proof={name:document.getElementById('district').textContent,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],gl:gl.getError(),lost:gl.isContextLost()}
   if(window.qa)proof.triangles=window.qa.renderer.info.render.triangles
   return proof
  })
  assert.equal(stage.gl,0)
  assert.ok(!stage.lost&&(!debug||stage.triangles>0))
  for(const {file} of files)assert.equal(counts.get(file),file==='materials.bin'?2:1,'unexpected request count '+file)
  assert.deepEqual(errors,[])
  console.log(mobile?'touch':'desktop',fault,'first response rejected, only one retry',stage)
 }catch(e){
  console.error('page errors',errors,'status',await page.locator('#wxinfo').textContent({timeout:2000}).catch(()=>''),Object.fromEntries(counts))
  throw e
 }finally{await page.close()}
}
;(async()=>{
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
 let browser
 try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
  for(const touch of [false,true])await visit(browser,touch)
 }finally{
  await browser?.close()
  server.close()
 }
})().catch(error=>{console.error(error);process.exitCode=1})
