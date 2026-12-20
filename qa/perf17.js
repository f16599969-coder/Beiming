// Headless play-mode, real elapsed frame times bracketed by GPU readbacks.
// 2133 x 1200 viewport, 1.2x (ultra) produces a 2560 x 1440 drawing buffer.
const fs=require('node:fs'),assert=require('node:assert/strict'),errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,195))})
await play()
const tag=process.env.PERF_TAG||'new'
if(!mobile)await p.setViewportSize({width:2133,height:1200})
const settings=await ev(()=>{
 const q=document.querySelector('#quality'),c=qa.renderer.domElement,gl=qa.renderer.getContext(),gpu=gl.getExtension('WEBGL_debug_renderer_info')
 q.value=matchMedia('(pointer:coarse)').matches?'low':'ultra';q.dispatchEvent(new Event('change'))
 return {w:c.width,h:c.height,quality:q.value,device:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL)}
})
const records=[];console.log(JSON.stringify(settings))
const scenarios=['home','fish','stars','dragon','cloud','cast']
for(const id of process.env.PERF_CASES?process.env.PERF_CASES.split(','):scenarios){
 assert(scenarios.includes(id))
 if(id==='dragon'&&!(await p.locator('[data-port="dragon"]').count()))continue
 const r=await p.evaluate(async id=>{
   const q=qa,gl=q.renderer.getContext(),canvas=q.renderer.domElement
   const keys={home:[0,0,76,0,.252,false],fish:[0,24,44,0,-.42,true],stars:[0,385,61,0,.081,true],
     dragon:[115,459,-105,0,.25,false],cloud:[0,102,106,0,-.055,true],cast:[0,102,106,0,-.055,true]}
   q.travel([id,'测量',...keys[id]])
   const next=()=>new Promise(r=>requestAnimationFrame(r))
   for(let i=0;i<26;i++)await next()
   let readback=new Uint8Array(4)
   const fence=()=>gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,readback)
   fence()
   const gameStart=q.status.time
   let start=performance.now(),last=start,samples=[],n=0,worst=0,tri=[],calls=[],stalls=[]
   const card=()=>[q.renderer.info.programs.length,q.renderer.info.memory.geometries,q.renderer.info.memory.textures]
   const boot=card()
   while(last-start<3000){
     if(id==='cast'&&last-start>n*376&&n<8){q.arena.invoke(8);n++}
     await next()
     let now=performance.now(),diff=now-last
     if(diff>=28&&stalls.length<15)stalls.push([Math.round(now-start),+diff.toFixed(1),n,...card()])
     samples.push(diff);worst=Math.max(worst,diff)
     last=now
     const stats=q.status.info;tri.push(stats.triangles);calls.push(stats.calls)
   }
   fence()
   const duration=performance.now()-start
   const percentile=(a,u)=>a.sort((x,y)=>x-y)[Math.floor(u*a.length)]
   return {id,boot,final:card(),stalls,casts:n,gameSecs:+(q.status.time-gameStart).toFixed(3),fired:q.status.adventure?.calamity?.casts||0,fps:+(samples.length*1000/duration).toFixed(1),p95:+percentile(samples,.95).toFixed(1),
     worst:+worst.toFixed(1),over50:samples.filter(t=>t>50).length,calls:percentile(calls,.5),tri:percentile(tri,.5),gl:gl.getError()}
 },id)
 console.log(JSON.stringify(r));records.push(r);assert.equal(r.gl,0);assert(r.gameSecs>1.2)
 if(id==='cast')assert(r.fired>=7)
}
assert.deepEqual(errors,[])
if(process.env.SEA_PROOF)fs.writeFileSync(path.join(process.env.SEA_PROOF,'perf-'+tag+'.json'),JSON.stringify({settings,records},null,2))
