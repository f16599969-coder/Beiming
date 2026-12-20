const assert=require('node:assert/strict')
await play()
const fails=[]
for(const [width,height] of [[320,568],[360,720],[390,844],[568,320],[667,375],[844,390],[800,600],[768,1024],[1024,768],[1280,720],[1920,1080]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(85)
  if(mobile)await p.tap('#location')
  else await p.keyboard.press('KeyM')
  await p.waitForSelector('#atlas',{timeout:1200})
  await p.waitForTimeout(207)
  const log=await ev(()=>{
   const dest=[...document.querySelectorAll('.port')],err=[]
   for(const [i,d] of dest.entries()){
    const a=d.getBoundingClientRect()
    if(a.bottom>innerHeight||a.right>innerWidth||a.top<0||a.left<0||!d.contains(document.elementFromPoint(a.left+.5*a.width,a.top+.5*a.height)))err.push(d.dataset.port+' out')
    const s=d.querySelector('span'),b=s.getBoundingClientRect()
    if(b.right>a.right+.51||b.bottom>a.bottom+.51||b.left<a.left-.51||s.scrollWidth>s.clientWidth+1)err.push(d.dataset.port+' text')
    for(const e of dest.slice(i+1)){const b=e.getBoundingClientRect();if(a.bottom>b.top&&a.top<b.bottom&&a.left<b.right&&a.right>b.left)err.push(d.dataset.port+'/'+e.dataset.port)}
   }
   return {places:dest.length,err}
  })
  if(log.err.length||log.places!==16)fails.push([width,log])
  console.log(width,log.places,log.err.join(' '))
  if(process.env.SEA_PROOF&&[320,390,568,1280].includes(width))await p.screenshot({path:require('path').join(process.env.SEA_PROOF,'atlas17-'+(mobile?'m':'d')+width+'.jpg'),quality:93})
  await p.locator('#closeChart').click()
}
assert.deepEqual(fails,[])
console.log('PASS map 16 independent accessible locations, port hit and overlap')
