const fs=require('fs'),{bundle}=require('./tools/bundle.cjs')
const read=f=>fs.readFileSync(f,'utf8')
const dir='node_modules/@fontsource/ma-shan-zheng/'
const css=read('assets/type/masthead.css')+read('assets/type/ink.css'),total=Buffer.byteLength(css)
; (async()=>{
const {app,order}=await bundle()
fs.mkdirSync('dist',{recursive:true})
const lang=process.argv.includes('--english')?'en':'zh'
const credits='The Inverted Sea · Starfall / '+'倒悬之海 · 星海剑鸣\n\n本作沿用了《北冥》的独立鲲鸣音轨，相关录音资料见下文。\n'+read('assets/SOURCES.md')+(fs.existsSync('assets/avatar/SOURCES.md')?'\n\n'+read('assets/avatar/SOURCES.md'):'')+ '\n\n'+read('assets/immortal/SOURCES.md')+'\n\n'+read('assets/stone/SOURCES.md')+'\n\n'+read('assets/motion/SOURCES.md')+'\n\nThree.js\n'+read('node_modules/three/LICENSE')+'\n'+read(dir+'LICENSE')
const escaped=credits.replaceAll('&','&amp;').replaceAll('<','&lt;')
const html=require('./tools/page.cjs')(false,'data:image/webp;base64,'+fs.readFileSync('assets/title.webp').toString('base64'),'',lang)
 .replace('</body>',()=>'<template id="asset-credits">'+escaped+'</template></body>')
 .replace('__GAME__',()=>app.replace(/<\/script/gi,'<\\/script'))
// Both entry names point to one offline payload on filesystems supporting
// hardlinks. Do not remove existing files when building on another drive.
const entry=lang==='en'?(process.env.SEA_EN_HTML||'dist/The-Inverted-Sea.html'):'倒悬之海.html',web='dist/index.html'
fs.writeFileSync(entry,html)
if(lang==='zh'&&!fs.existsSync(web)){try{fs.linkSync(entry,web)}catch{fs.writeFileSync(web,html)}}
else if(lang==='zh'&&(fs.statSync(web).ino!==fs.statSync(entry).ino||fs.statSync(web).dev!==fs.statSync(entry).dev))fs.writeFileSync(web,html)
fs.writeFileSync('dist/credits.txt',credits)
console.log('Ink:',total,'Assets:',order.reduce((n,v)=>n+v.data.length,0),'HTML:',Buffer.byteLength(html))
})().catch(e=>{console.error(e);process.exitCode=1})
