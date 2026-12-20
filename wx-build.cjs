// Same engine and geometry encoder as the full offline game. An initial
// HTML preview remains usable on a slow connection before starting WebGL.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {bundle,digest,mime}=require('./tools/bundle.cjs')
const read=n=>fs.readFileSync(n),text=n=>read(n).toString()
const out=process.env.SEA_WEB_OUT||'wx-site',shots='分享/星海剑鸣实机/'
const gallery=['01-天外星阙','02-龙门悬瀑','03-七曜天倾','04-蚀曜魔君']
fs.mkdirSync(out,{recursive:true})
function emit(name,data){
  const dest=path.join(out,name)
  if(!fs.existsSync(dest)||!read(dest).equals(Buffer.from(data)))fs.writeFileSync(dest,data)
}
;(async()=>{
 const {app,order}=await bundle(true),assets=[],slots=new Set()
 const entry=(file,data,parts)=>{
   emit(file,data)
   const hash=digest(data)
   assets.push({file,bytes:data.length,v:hash.slice(0,12),hash,parts})
 }
 // Keep the original content paths for unchanged sound and mesh.
 const paths={head:'head-81e3c6f1.bin',voice:'voice-8a241717.mp3',ocean:'ocean-0ac3c354.mp3'}
 const pack=(file,list)=>{
   const parts=[],buffers=[]
   for(const o of list){
     const i=order.indexOf(o)
     if(i<0||slots.has(i))throw Error('duplicate file: '+file)
     slots.add(i);parts.push([i,o.data.length,mime[o.type]]);buffers.push(o.data)
   }
   entry(file,Buffer.concat(buffers),parts)
 }
 const atlas=order.filter(o=>o.type==='webp'&&o.name!=='portrait')
 pack('materials.bin',atlas)
 pack('fiends.bin',order.filter(o=>['archon','wraith'].includes(o.name)))
 // The two halves of the protagonist are always requested together.
 pack('regent.bin',order.filter(o=>['regent','youth'].includes(o.name)))
 for(const [i,o] of order.entries()){
   if(!slots.has(i))pack(paths[o.name]||o.name+'.'+o.type,[o])
 }
 if(slots.size!==order.length||app.includes('__AUDIO__')||app.includes('__BM_RESOURCE_')||app.length>2100000)throw Error('bad mobile bundle')
 const ink='(()=>{const el=document.createElement("style");el.textContent='+JSON.stringify(text('assets/type/ink.css'))+';document.head.appendChild(el)})();\n'
 const js=Buffer.from(ink+app)
 entry('starfall.js',js,[[order.length,js.length,mime.js]])
 const cover=await sharp(read('assets/title.webp')).jpeg({quality:91,mozjpeg:true}).toBuffer()
 emit('cover.jpg',cover)
 const mini=(await sharp(cover).resize(90).jpeg({quality:50}).toBuffer()).toString('base64')
 const tag=digest(cover).slice(0,10)
 const site='https://f16599969-coder.github.io/Beiming/'
 const page=require('./tools/page.cjs')
 const screen=page(true,'cover.jpg?v='+tag,mini)
 let en=page(true,'cover.jpg?v='+tag,mini,'en').replace('</title>',
  '</title><meta property="og:title" content="The Inverted Sea · Starfall"><meta property="og:image" content="'+site+'cover.jpg?v='+tag+'"><meta property="og:description" content="Ride a flying sword through an ocean in the sky. Wake a dragon, then face the Eclipse Lord.">')
 let html=screen.replace('<title>倒悬之海 · 星海剑鸣</title>',
  '<title>倒悬之海 · 星海剑鸣</title><meta property="og:title" content="倒悬之海 · 星海剑鸣"><meta property="og:image" content="'+site+'cover.jpg?v='+tag+'"><meta property="og:description" content="御剑穿过天海，踏云登上星阙，穿瀑唤龙，七剑照天。">')
 const pictures=[]
 for(const name of gallery)pictures.push(await sharp(read(shots+name+'.jpg')).resize(1160).jpeg({quality:84,mozjpeg:true}).toBuffer())
 const albumHash=digest(Buffer.concat(pictures)).slice(0,12)
 html=html.replace('__MANIFEST__',()=>JSON.stringify(assets)).replaceAll('__IMAGE_TAG__',albumHash)
 if(!html.includes('id="wxplay"')||html.includes('__GAME__')||html.includes('__FONTS__'))throw Error('game bootstrap')
 en=en.replace('__MANIFEST__',()=>JSON.stringify(assets)).replaceAll('__IMAGE_TAG__',albumHash)
 if(!en.includes('lang="en"')||!en.includes('class="language"')||!en.includes('Enter the City')||en.includes('__MANIFEST__'))throw Error('English bootstrap')
 emit('en.html',en)
 emit('index.html',html);emit('credits.txt',read('dist/credits.txt'));emit('.nojekyll','')
 for(const [i,picture] of pictures.entries())emit('screen'+i+'.jpg',picture)
 console.log(assets.map(({file,bytes})=>[file,bytes]),'game',assets.reduce((v,x)=>v+x.bytes,0),'entry',Buffer.byteLength(html),'cover',cover.length)
})().catch(e=>{console.error(e);process.exitCode=1})
