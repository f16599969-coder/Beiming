const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const page=require('../tools/page.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu']})
 try{
   const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
   const html=page(true,'data:image/webp;base64,'+fs.readFileSync('assets/title.webp').toString('base64')).replace('__MANIFEST__','[]')
   await p.setContent(html,{waitUntil:'load'})
   await p.evaluate(()=>document.fonts.ready)
   const issues=[]
   for(const [width,height] of [[320,568],[390,844],[568,320],[667,375],[844,390],[1024,768],[1440,810]]){
     await p.setViewportSize({width,height})
     for(let i=0;i<2;i++){
       const data=await p.evaluate(n=>{
         const $=s=>document.querySelector(s)
         $('#wxinfo').textContent=n?'网络中断，已保留 9 / 10 份资源。恢复网络后可继续。':'已就绪 9 / 10　·　载入中 107 秒'
         $('#wxplay').textContent=n?'继续载入':'载入 89%'
         $('#wxbar').hidden=false;$('#wxbar i').style.width='89%'
         const hint=$('#wxinfo').getBoundingClientRect(),links=$('#wx .links').getBoundingClientRect()
         const win=$('#wxplay').getBoundingClientRect()
         return [Math.round(hint.bottom),Math.round(hint.top-links.bottom),Math.round(win.bottom)]
       },i)
       if(data[0]>height+1||data[1]<-1||data[2]>=height)issues.push([width,i,data])
       if(process.env.SEA_PROOF)await p.screenshot({path:require('node:path').join(process.env.SEA_PROOF,'load14-'+width+'-'+i+'.jpg'),quality:86})
     }
   }
   console.log(issues)
   assert.deepEqual(issues,[])
   console.log('PASS loading progress and retry text fit')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
