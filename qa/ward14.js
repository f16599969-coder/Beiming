const fs=require('fs'),assert=require('assert/strict')
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await play()
const s=await ev(()=>{
 const status=()=>qa.status.adventure,ward=()=>status().calamity.ward
 const left=()=>qa.arena.ruin.targets.filter(h=>h.center.y>310&&h.active&&!h.parent).length
 const log=[],snaps={}
 const tap=code=>{for(const type of ['keydown','keyup'])document.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))}
 const record=(k,n=0)=>{
   qa.sim(n)
   log.push([k,status().hp,ward().hits,ward().on,ward().charges,ward().avoided,+ward().remaining.toFixed(2),ward().seals,left(),qa.renderer.getContext().getError()])
   snaps[k]=qa.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]
 }
 qa.travel(['stars','sky',19,391,-20,0,.018,true])
 qa.sim(15);record('aim')
 for(let i=0;i<7;i++){tap('KeyJ');qa.sim(13)}
 record('warning',24)
 if(!ward().on)return {snaps,log,targets:status().targets}
 qa.sim(Math.max(0,Math.round(ward().remaining*60)-22));record('aimed')
 const hp=status().hp;record('hurt',34)
 const injury=hp-status().hp
 qa.sim(Math.max(0,Math.round(ward().remaining*60)-13));tap('KeyZ');record('blink',21)
 const passed=ward().avoided
 tap('Digit6');record('seal',78)
 const shielded=left()>0&&ward().on&&ward().seals===1
 tap('Digit6');record('split',83)
 record('fallen',215)
 const shattered=ward().spent&&!ward().on&&!left()
 tap('KeyT');qa.sim(275);record('reset')
 return {snaps,log,injury,passed,shielded,shattered}
})
for(const [key,v] of Object.entries(s.snaps))fs.writeFileSync(path.join(process.env.SEA_PROOF||'qa','ward14-'+key+'.jpg'),Buffer.from(v,'base64'))
delete s.snaps
console.log(s)
assert.deepEqual(errors,[]);assert(s.log.every(x=>!x.at(-1)))
assert(s.injury>0&&s.passed===1&&s.shielded&&s.shattered)
assert(s.log.at(-1)[8]===s.log[0][8])
console.log('PASS sect offensive, charge timing, evasion, two seals, restoration')
