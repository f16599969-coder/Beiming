// node tools/temple-finish.cjs [xuanzi|vermilion] from the game root.
// Keep the two source 1K PBR ZIPs in SEA_WORK, not in the game bundle.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const sharp=require('sharp')
const work=process.env.SEA_WORK||'./work'
const sources={
  xuanzi:'ffb4ad649466d0f2f837bebddb2999f11e8690d6e3e9a1024d3da41f5b4875fc',
  vermilion:'c65c94bd0cbf15d37e355cec510a1d1ea5b0be9f4880ef83521901161871f49d'
}
const output=k=>path.join(__dirname,'../assets/stone',k+'.webp')
const clip=x=>Math.max(0,Math.min(255,Math.round(x)))
async function texture(k){
  const file=path.join(work,k+'.zip'),paint=k==='xuanzi'
  if(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==sources[k])
    throw Error('Unrecognised LivePBR archive '+file)
  async function read(layer){
    const raw=execFileSync('python',['-B','-c',
      'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); sys.stdout.buffer.write(z.read(next(n for n in z.namelist() if n.endswith("_"+sys.argv[2]+".png"))))',
      file,layer],{windowsHide:true,maxBuffer:4*1024*1024})
    const im=sharp(raw)
    const {data,info}=await (layer==='BaseColor'?im.removeAlpha():im.greyscale()).raw().toBuffer({resolveWithObject:true})
    if(info.width!==1024||info.height!==1024||info.channels!==(layer==='BaseColor'?3:1))throw Error('Invalid '+k+' '+layer)
    return data
  }
  const rgb=await read('BaseColor'),ao=await read('AO'),height=await read('Height')
  const rough=await read('Roughness'),leaf=paint?await read('Metallic'):null
  const pixels=Buffer.alloc(4*1024*1024)
  for(let i=0;i<1024*1024;i++){
    const raised=height[i]-(paint?153:149)
    const shade=1-(255-ao[i])*(paint?.0012:.0023)+raised*(paint?.0009:.0054)
    const metal=paint?leaf[i]/255:0
    // Retain the cinnabar colour and faint grain even in deep shadow.
    const r=rgb[3*i],g=rgb[3*i+1],b=rgb[3*i+2]
    pixels[4*i]=clip((paint?r*.953:124+(r-112)*2.35)*shade)
    pixels[4*i+1]=clip((paint?g*1.018:33+(g-23.5)*3.8)*shade)
    pixels[4*i+2]=clip((paint?b*1.075:25+(b-20)*3.3)*shade)
    // Linear A stores roughness. Reserve its polished end for gilding.
    pixels[4*i+3]=clip(paint?Math.max(129,rough[i])*(1-metal)+Math.min(95,rough[i])*metal:rough[i]*.87+30)
    if(paint){
      // The underside samples the lower red fillet. Neutral primer along
      // the leaf appears as a white streak at grazing angles. Bring just
      // this transition back towards red ochre, retaining the metal mask.
      const row=682-Math.floor(i/1024)
      if(row>=16&&row<=24){
        const t=Math.max(0,Math.min(1,(row-18)/6))
        const w=t*t*(3-2*t),ochre=[136+71*w,38+139*w,28+53*w]
        const strength=Math.min(1,(row-15)/2,(25-row)/2)
        for(let c=0;c<3;c++){
          const index=4*i+c
          pixels[index]=clip(pixels[index]*(1-strength)+ochre[c]*shade*strength)
        }
      }
    }
  }
  // The atlas repeats its three rosettes on three rows. Keep just the
  // central row, including the border, at full horizontal resolution.
  const image=sharp(pixels,{raw:{width:1024,height:1024,channels:4}})
  const data=await (paint?image.extract({left:0,top:341,width:1024,height:342}):image.resize(512))
    .webp({quality:92,alphaQuality:84,smartSubsample:true,effort:5}).toBuffer()
  if(!(await sharp(data).metadata()).hasAlpha)throw Error('Missing roughness '+k)
  return data
}
async function run(){
  const only=process.argv[2],result=new Map()
  if(only&&!Object.hasOwn(sources,only))throw Error('Unknown temple finish')
  let bytes=0
  for(const key of Object.keys(sources)){
    if(!only||key===only)result.set(key,await texture(key))
    bytes+=result.get(key)?.length??(fs.existsSync(output(key))?fs.statSync(output(key)).size:0)
  }
  if(bytes>=1024*1024)throw Error('Temple textures exceed 1 MiB')
  for(const [k,data] of result){
    const dest=output(k)
    if(!fs.existsSync(dest)||!fs.readFileSync(dest).equals(data))fs.writeFileSync(dest,data)
    console.log(k,data.length,crypto.createHash('sha256').update(data).digest('hex'))
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
