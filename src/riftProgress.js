// Only the defeat of the world boss is persistent. A repair, an abandoned
// battle and the independent training arena cannot write this marker.
export const victoryKey='beiming.world.eclipseSlain.v1'
export function riftProgress(world,scope=globalThis){
 let mode=''
 function accept(name){
   mode=name
   scope.removeEventListener?.('storage',notice)
   return true
 }
 function notice(e){
   // The same browser can have two worlds open. A victory is monotonic,
   // so an older tab must not invalidate the marker on repair or travel.
   if(e.key===victoryKey&&e.newValue==='1')read()
 }
 function read(){
   if(!world||mode)return !!mode
   for(const name of ['localStorage','sessionStorage']){
     try{if(scope[name]?.getItem(victoryKey)==='1')return accept(name)}catch{}
   }
   return false
 }
 function close(){
   if(!world||mode)return
   for(const name of ['localStorage','sessionStorage']){
     try{
       const storage=scope[name]
       if(!storage)continue
       storage.setItem(victoryKey,'1')
       if(storage.getItem(victoryKey)==='1'){accept(name);return}
     }catch{}
   }
   // Storage is forbidden in some file and embedded contexts. The current
   // play session still keeps its victory even when travelling or repairing.
   accept('memory')
 }
 if(world&&!read())scope.addEventListener?.('storage',notice)
 return {read,close,get sealed(){return !!mode},get mode(){return mode}}
}
