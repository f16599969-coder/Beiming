// Simulate the browser's pointer-lock lifecycle in this isolated page. A
// background regression run must never move or capture the user's OS pointer.
module.exports=async page=>page.addInitScript(()=>{
 let owner=null
 Object.defineProperty(document,'pointerLockElement',{get(){return owner},configurable:true})
 const change=()=>document.dispatchEvent(new Event('pointerlockchange'))
 // Do not rely on headless mode for isolation. Native pointer lock in a
 // headless shell can leave the desktop cursor clipped after process exit.
 const request=async function(){owner=this;queueMicrotask(change)}
 Element.prototype.requestPointerLock=request
 HTMLCanvasElement.prototype.requestPointerLock=request
 document.exitPointerLock=()=>{if(owner){owner=null;queueMicrotask(change)}}
})