const assert=require('assert/strict')
await play()
const ports=await ev(()=>Array.from(document.querySelectorAll('.port'),e=>e.dataset.port))
for(const id of ports){
 await p.keyboard.press("m");await p.locator('[data-port="'+id+'"]').click();await sim(45)
 const d=await ev(()=>{let {theme,p,action,grounded,sword,camDist,yaw}=qa.status;return [theme,p,action,grounded,sword,camDist.toFixed(1),yaw,qa.status.swimming]})
 console.log(id,...d);assert(['deep','palace'].includes(id)?!d[7]&&d[4]:d[3]||d[4])
 if(['bell','well','dock','fish','home','gate'].includes(id))await p.screenshot({path:'qa/site'+id+'.jpg',quality:94})
}
console.log(await ev(()=>{
const result=[]
for(let i=0;i<4;i++)for(let d=210;d<=252;d+=4){let start=-210,best=-1,span
for(let x=-210;x<=210;x++){
 let s=(i%2?1:-1)*d,m=i<2?[x,s]:[s,x]
 if(qa.world.floor(m[0],m[1],.6)>1||qa.world.test(m[0],m[1],.6,1.72,.29,.32)||x===210){if(x-start>best){best=x-start;span=[start,x]}start=x+1}
}
result.push([best,i,d,span])}
return result.sort((a,b)=>b[0]-a[0]).slice(0,9)
}))

