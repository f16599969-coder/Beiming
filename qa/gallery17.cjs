// Select real WebGL frames. No retouching or compositing. Preserve the
// high-resolution test captures in SEA_PROOF and keep small copies here.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const root=path.join(__dirname,'..','分享','星海剑鸣实机')
const source=process.env.SEA_PROOF
assert.ok(source&&path.isAbsolute(source)&&fs.statSync(source).isDirectory(),'SEA_PROOF should point to the local test captures')
const picks=[
 ['天外星阙','sect-roof'],['龙门悬瀑','chime-bridge'],['七曜天倾','spell-41'],['蚀曜魔君','boss-face'],
 ['剑仙近照','final-close'],['御剑疾行','pose-blade'],['背影与披帛','pose-back'],['听雨亭','chime-ribbon'],
 ['叩珠唤龙','journey-wake3'],['魔君斩击','boss-strike'],['七剑齐落','spell-69'],['踏云','jump'],
 ['星衡殿','sect-porch'],['七星引路','journey-lights5'],['驰步','final-run1'],
 ['流云法衣','pose-full'],['踏云定格','pose-step']
]
;(async()=>{
 const files=[]
 for(const [i,[title,key]] of picks.entries()){
  const file=path.join(source,key+'.jpg'),data=await sharp(file).metadata()
  assert.ok(data.width>=1150&&data.width>data.height&&data.format==='jpeg','Expected a desktop capture for '+key)
  files.push([String(i+1).padStart(2,'0')+'-'+title+'.jpg',file])
 }
 fs.mkdirSync(root,{recursive:true})
 let total=0
 for(const [name,file] of files){
  const dest=path.join(root,name)
  const buf=await sharp(file).resize({width:1520,withoutEnlargement:true}).jpeg({quality:92,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer()
  if(!fs.existsSync(dest)||!fs.readFileSync(dest).equals(buf))fs.writeFileSync(dest,buf)
  total+=buf.length
 }
 console.log(files.length,'reviewed game frames',total,'bytes')
})().catch(e=>{console.error(e);process.exitCode=1})
