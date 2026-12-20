const assert=require('node:assert/strict'),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await play()
const report=await ev(()=>{
 const btn=(code,held=1)=>{document.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code,bubbles:true}))}
 const tap=k=>{btn(k);btn(k,0)},state=()=>qa.arena.status,c=()=>state().calamity
 const timeline=[],log=name=>timeline.push([name,c().stage,c().alive,c().kills,c().boss,state().hp,state().hits,state().blocked,state().evaded,c().assaults])
 const check=()=>qa.renderer.getContext().getError()
 // Start at the street using normal keys. Defeat the entire incursion
 // without a second cast of the map-wide power.
 tap('Digit6');qa.sim(331);log('street')
 tap('KeyX');qa.sim(20);const target=qa.arena.duel.target,first=target?.model.name
 tap('KeyQ');qa.sim(23);log('cut')
 const cut=state().hits
 btn('KeyB');qa.sim(383);btn('KeyB',0);log('guard')
 const blocks=state().blocked
 const names=new Set()
 let blink=false,switched=false,gotBoss=false,angry=false,living=false
 for(let n=0;n<90;n++){
   if(c().phase==='closing'||c().phase==='clear')break
   if(!c().alive){qa.sim(24);continue}
   if(!qa.arena.duel.target?.active)tap('KeyX')
   qa.sim(3)
   let f=qa.arena.duel.target
   if(f?.active)names.add(f.model.name)
   if(f&&f.boss){
     if(!gotBoss){
       gotBoss=true;log('lord')
       qa.sim(95)
       for(let j=0;j<100&&!(f.wind>.9);j++)qa.sim(3)
       const prev=state().evaded
       tap('KeyZ');qa.sim(24)
       blink=state().evaded>prev
       log('nova-dodge')
       tap('KeyQ');qa.sim(24)
       log('boss-cut')
     }
     if(f.hp<.5*f.maxHp&&!angry){angry=true;log('enraged');qa.sim(267);log('red strike')}
   }
   if(!switched&&c().stage===2){
     switched=true;qa.sim(115);log('second')
     qa.travel(['stars','天外星阙',0,388,37,0,-.04,true])
     qa.sim(85);log('teleport')
     living=c().alive>0&&qa.arena.event.band.filter(k=>k.active).every(k=>k.pos.y>306)
   }
   if(n%5===0)tap('KeyQ')
   if(n%4===1)tap('Digit4')
   if(n%3===0)tap('Digit5')
   tap(n%2?'Digit1':'KeyJ');qa.sim(27)
 }
 qa.sim(278);log('end')
 const result={timeline,first,cut,blink,blocks,names:[...names],angry,living,single:c().casts,
   kills:c().kills,phase:c().phase,shown:c().showing,err:check()}
 tap('Digit6');tap('Digit6');qa.sim(172)
 result.repeat=[c().casts,c().era,c().alive,c().showing,c().sealed]
 result.save=c().saveMode
 tap('KeyT');qa.sim(272)
 result.reset=[c().phase,qa.arena.ruin.targets.every(b=>b.active),check(),c().sealed]
 qa.travel(['trial','问剑台',0,0,35,0,.053,false])
 tap('Digit6');qa.sim(288)
 result.practice=[c().sealed,c().era,c().alive>0]
 qa.travel(['home','沉舟古街',0,0,76,0,.19,false]);qa.sim(12)
 tap('Digit6');qa.sim(288)
 result.after=[c().casts,c().era,c().alive,c().sealed,c().showing,state().broken>0,check()]
 return result
})
console.log(JSON.stringify(report))
assert.deepEqual(errors,[])
assert.equal(report.single,1);assert.equal(report.kills,20);assert.equal(report.phase,'clear')
assert(!report.shown&&report.angry&&report.living)
assert.deepEqual(report.names,['吞星魇','冥火魇','蚀曜魔君'])
assert(report.blink&&report.blocks>0&&report.cut>0)
assert.deepEqual(report.repeat,[3,1,0,false,true])
assert.deepEqual(report.reset,['quiet',true,0,true]);assert.equal(report.err,0)
assert.deepEqual(report.practice,[false,1,true])
assert.deepEqual(report.after,[1,0,0,true,false,true,0])
if(report.save!=='memory'){
 await p.reload()
 await ev(()=>document.getElementById('wxplay')?.click())
 await p.waitForFunction(()=>window.qa&&document.getElementById('curtain').hidden&&!document.getElementById('wxplay')?.disabled,null,{timeout:155000})
 await play()
 const restored=await ev(()=>{
   qa.arena.invoke(8);qa.sim(258)
   const c=qa.arena.status.calamity
   return [c.sealed,c.era,c.alive,c.showing,qa.arena.status.broken>0]
 })
 assert.deepEqual(restored,[true,0,0,false,true])
}
assert.deepEqual(errors,[])
console.log('PASS counterplay, wave transfer, melee, skill 1/4/5 kills, persistent world seal and trial isolation')
