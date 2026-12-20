// Loaded before the cover keyboard guard and before the WebGL bundle.
// Use the current click/key gesture on the document root, even while the
// network entry page is waiting for assets. Never wait for a loading promise.
;(function(){
 const doc=document,root=doc.documentElement,byId=id=>doc.getElementById(id)
 const active=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement)
 let pending=false,timeout=0
 function buttons(){return [byId('wxfull'),byId('fullscreen'),byId('wide')].filter(Boolean)}
 function sync(){
   const on=active(),label=on?'退出全屏':'全屏'
   for(const el of buttons()){
     const name=el.querySelector('[data-screen-label]')
     if(name)name.textContent=label
     el.title=label+' (L)'
     el.setAttribute('aria-label',label)
     el.setAttribute('aria-pressed',String(on))
     el.classList.toggle('active',on)
   }
   byId('fsError').hidden=true
   clearTimeout(timeout)
 }
 function explain(){
   const note=byId('fsError'),link=byId('fsOpen')
   const desktop=matchMedia('(pointer:fine)').matches
   byId('fsReason').textContent=desktop?'当前窗口限制了网页全屏，电脑可按 F11 切换浏览器全屏。':'当前窗口不支持网页全屏。请横屏游玩，或在系统浏览器中打开。'
   link.hidden=window.self===window.top||!/^https?:$/.test(location.protocol)
   if(!link.hidden)link.href=location.href
   note.hidden=false
   clearTimeout(timeout)
   timeout=setTimeout(()=>{note.hidden=true},8400)
 }
 async function toggle(){
   if(pending)return
   const exiting=active(),owner=exiting?doc:root
   const call=exiting?doc.exitFullscreen||doc.webkitExitFullscreen:root.requestFullscreen||root.webkitRequestFullscreen
   if(!call||!exiting&&(doc.fullscreenEnabled===false||doc.webkitFullscreenEnabled===false&& !root.requestFullscreen)){explain();return}
   pending=true
   try{
     const task=call.call(owner)
     if(task&&typeof task.then==='function')await task
     if(active()!==exiting)sync()
   }catch{explain()}
   finally{pending=false}
 }
 // The cover, guide and map may intercept keys later. Handle L exactly once.
 doc.addEventListener('keydown',e=>{
   if(e.code!=='KeyL'&&e.key!=='l'&&e.key!=='L')return
   if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.defaultPrevented||doc.hidden||!doc.hasFocus())return
   if(e.target.isContentEditable||e.target.matches?.('textarea,input[type="text"],input[type="search"]'))return
   e.preventDefault()
   if(!e.repeat)toggle()
 },true)
 doc.addEventListener('fullscreenchange',sync)
 doc.addEventListener('webkitfullscreenchange',sync)
 doc.addEventListener('fullscreenerror',explain)
 doc.addEventListener('webkitfullscreenerror',explain)
 doc.addEventListener('DOMContentLoaded',()=>{
   for(const el of buttons())el.addEventListener('click',toggle)
   const cover=byId('wxfull')
   if(cover&&!root.requestFullscreen&&!root.webkitRequestFullscreen&&matchMedia('(pointer:coarse)').matches)cover.hidden=true
   sync()
 },{once:true})
})()
