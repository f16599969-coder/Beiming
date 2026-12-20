// CPU only. From the game root, run node qa/hands17.cjs.
const assert=require('node:assert/strict')
const T=require('three')
const mod={exports:{}}
const noop=new Proxy(()=>noop,{get:()=>noop})
globalThis.document={createElement:()=>({getContext:()=>noop})}
globalThis.Path2D=function(){}
globalThis.matchMedia=()=>({matches:false})
T.TextureLoader.prototype.load=()=>new T.Texture()
const code=require('esbuild').buildSync({entryPoints:['src/traveler.js'],bundle:true,
  format:'cjs',platform:'node',external:['three'],write:false,
  loader:{'.glb':'dataurl','.bin':'dataurl','.webp':'dataurl','.png':'dataurl','.jpg':'dataurl'}})
Function('module','exports','require',code.outputFiles[0].text)(mod,mod.exports,require)
const hero=mod.exports.makeTraveler()
const [left,right]=hero.hands
assert(hero.head?.isBone)
const skin=hero.root.children.find(o=>o.isSkinnedMesh)
const {bones}=skin.skeleton
const {position,normal,skinIndex}=skin.geometry.attributes
assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
const blade=right.getObjectByName('Blade')
const map=new Map()
for(const i of skin.geometry.index.array){
  const b=bones[skinIndex.getX(i)]
  map.set(b,Math.max(map.get(b)||0,-position.getY(i)))
}
const names=['Index','Middle','Ring','Little','Thumb']
for(const h of [left,right])for(const digit of names)for(let i=1;i<=3;i++){
  const b=h.getObjectByName(digit+i)
  assert(b?.isBone&&map.get(b)>.01,'missing visible finger surface '+digit+i)
  assert.equal(b.parent,i===1?h:h.getObjectByName(digit+(i-1)))
}
let t=0
function motion(n,{speed=0,fly=0,water=0,type=0,guard=0,frame=0}={}){
  for(let i=0;i<n;i++){
    hero.update(t+=1/60,1/60,speed,!(fly||water),0,0,fly,fly,0,water,0,water,0,0,0,type,(frame+i)/60,0,
      {speed,forward:speed,boost:speed>40,guard})
  }
  hero.root.updateMatrixWorld(true)
}
function digitLine(h,name){
  const chain=[1,2,3].map(n=>h.getObjectByName(name+n))
  const tip=chain[2]
  return [...chain.map(b=>new T.Vector3().setFromMatrixPosition(b.matrixWorld)),
    new T.Vector3(0,-map.get(tip),0).applyMatrix4(tip.matrixWorld)]
}
function span(h,name){
  const line=digitLine(h,name)
  return line[0].distanceTo(line.at(-1))*1000
}
function seal(h){
  assert(span(h,'Index')>77&&span(h,'Middle')>84,'seal needs two straight fingers')
  assert(span(h,'Ring')<40&&span(h,'Little')<34&&span(h,'Thumb')<74,'open seal')
  const gap=digitLine(h,'Index').at(-1).distanceTo(digitLine(h,'Middle').at(-1))
  assert(gap>.015&&gap<.023,'sword fingers crossing or splayed')
}
motion(8)
assert(span(right,'Ring')>72)
motion(26,{speed:10})
const strides=[]
for(let i=0;i<36;i++){motion(1,{speed:10});strides.push(span(right,'Index'))}
assert(Math.max(...strides)<72&&Math.max(...strides)-Math.min(...strides)>8,'frozen running hands')
motion(19,{speed:35,fly:1})
seal(right)
assert(span(left,'Ring')>72)
function tips(){
  const inv=right.matrixWorld.clone().invert()
  return names.map(name=>digitLine(right,name).at(-1).applyMatrix4(inv))
}
let last=tips(),maxStep=0
for(let frame=0;frame<9;frame++){
  motion(1,{type:8,speed:35,fly:1,frame})
  const next=tips()
  next.forEach((point,i)=>{maxStep=Math.max(maxStep,last[i].distanceTo(point))})
  last=next
}
assert(maxStep<.055,'finger snap on an aerial spin')
motion(22,{water:1})
assert(span(right,'Ring')>72&&span(left,'Little')>60,'swimming with fists')
motion(28,{type:11})
seal(left);seal(right)
const clearance=[]
for(const [type,n] of [[3,19],[6,8],[7,9],[0,24]]){
  motion(n,{type,guard:type?0:1})
  assert(blade.scale.x>.9)
  const inverse=blade.matrixWorld.clone().invert()
  for(const name of names.slice(0,4)){
    const q=digitLine(right,name).map(p=>p.applyMatrix4(inverse).setY(0))
    for(let i=1;i<q.length;i++){
      const line=new T.Line3(q[i-1],q[i])
      const r=line.closestPointToPoint(new T.Vector3(),true,new T.Vector3()).length()*1000
      assert(r>18&&r<26,'grip misses the 14 mm radius hilt on '+name)
      clearance.push(r)
    }
  }
}
const npc=mod.exports.makeTraveler({rival:1})
assert.equal(npc.hands[0].children.filter(b=>b.isBone).length,4)
assert(!npc.hands[1].getObjectByName('Thumb1'))
console.log('Hand gestures OK', {bones:bones.length,triangles:skin.geometry.index.count/3,maxStepMm:maxStep*1000,
  runSpanMm:[Math.min(...strides),Math.max(...strides)],gripRadiusMm:[Math.min(...clearance),Math.max(...clearance)]})
