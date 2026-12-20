// Extract game-authored paintings as lossless embedded Blender textures.
await play()
const files=await ev(()=>{
 const maps={'星阙 · 金漆匾额':'sign','星阙 · 青绿彩绘':'paint','星阙 · 窗扇':'facade','星阙 · 纱灯':'lamp','朱缯 · 金缕':'silk'}
 let result={},names=new Set()
 qa.beyond.root.traverse(o=>{
   const m=o.material
   if(m?.map && m.map.image?.toDataURL){
     names.add(m.name)
     let key=maps[m.name]
     if(key&&!result[key])result[key]=m.map.image.toDataURL('image/png').split(',')[1]
   }
 })
 return {result,names:[...names]}
})
const dest=process.env.SEA_WORK||'./work'
for(const [name,tex] of Object.entries(files.result))require('fs').writeFileSync(require('path').join(dest,name+'.png'),Buffer.from(tex,'base64'))
console.log(Object.keys(files.result),files.names)
require('node:assert/strict').equal(Object.keys(files.result).length,5)
