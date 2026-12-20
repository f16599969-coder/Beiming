const assert=require('node:assert/strict')
await ev(()=>{
 const orig=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...a){
   if(dest instanceof AudioDestinationNode){
     const m=this.context.createAnalyser()
     m.fftSize=4096
     orig.call(this,m)
     window.readLevel=()=>{const signal=new Float32Array(4096);m.getFloatTimeDomainData(signal);return Math.sqrt(signal.reduce((n,s)=>n+s*s,0)/signal.length)}
   }
   return orig.call(this,dest,...a)
 }
})
await play()
await p.waitForTimeout(590)
const level=()=>ev(()=>readLevel())
const a=await level()
await p.keyboard.press('n');await p.waitForTimeout(495);const m=await level()
await p.keyboard.press('n');await p.keyboard.press('m')
await p.locator('[data-port="sea"]').click()
await p.keyboard.press('Shift');await p.keyboard.down('w');await p.waitForTimeout(1050);const surf=await level()
await p.keyboard.up('w')
console.log('Output RMS',a,m,surf);assert(a>.0001&&m<.0001&&surf>.001)
await p.keyboard.press('Escape')
for(const quality of ['low','medium','ultra','auto']){
 await p.locator('#quality').selectOption(quality)
 await p.locator('#resume').click()
 await p.waitForTimeout(345)
 let q=await ev(()=>[qa.status.scale,qa.renderer.shadowMap.enabled,qa.status.info.calls])
 console.log('Quality',quality,...q)
 assert(q[1]===(quality!=='low')&&q[2]>0)
 await p.keyboard.press('Escape')
}
console.log('PASS: WebAudio and quality settings')

