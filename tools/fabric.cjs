// Prepare only the layers used in the game. Keep the original ZIPs on the work volume.
// node tools/fabric.cjs   (SEA_WORK is the folder containing silk-*.zip)
const fs=require('node:fs'),path=require('node:path'),hash=require('node:crypto'),sharp=require('sharp')
const {execFileSync}=require('node:child_process')
const work=process.env.SEA_WORK||'./work'
const src={
 iris:'3B81DC4438294A259C875D627C0B3209DA3C1EAB8BA786A7796A242A4C97E321',
 skin:'3F19A7EAA791F8AF87F4CE589511AC2D9DCBA7B67D8B14B30989EC30783D7711',
 hair:'30A5D56D41EDCD038F00C084DB162B3F66287B812D4BA8FE9673DC30A28026B2',
 red:'84E3EB6125088B2F8357729124434C1C9661FBDDFA034D059D9CFC31999AABFF',
 ivory:'E39F6C196D2B2CA4A9B816099297E0CDDA33DD1CCBACA08216D3AC599F271A8A',
 wave:'C5596DD7F04EE24D05F517CF613B91E210EBB423E2F010D54DC026C1FEA1B3F0'
}
const dest=name=>path.join('assets/avatar',name+'.webp')
function layer(key,name){
  const z=path.join(work,'silk-'+key+'.zip')
  const view=execFileSync('python',['-B','-c','import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); sys.stdout.buffer.write(z.read(next(f for f in z.namelist() if f.endswith("_"+sys.argv[2]+".png"))))',z,name],{windowsHide:true,maxBuffer:8*1024*1024})
  return sharp(view)
}
async function write(name,pipeline,quality){
 const image=await pipeline.webp({quality,alphaQuality:96,effort:5,smartSubsample:true}).toBuffer()
 if(!fs.existsSync(dest(name))||!fs.readFileSync(dest(name)).equals(image))fs.writeFileSync(dest(name),image)
 console.log(name,image.length)
}
async function main(){
 for(const [id,sha] of Object.entries(src)){
  const z=path.join(work,'silk-'+id+'.zip')
  if(hash.createHash('sha256').update(fs.readFileSync(z)).digest('hex').toUpperCase()!==sha)throw Error('Unknown source '+z)
 }
 for(const [key,name,width] of [['ivory','lingluo',1024],['wave','yunjin',1024],['red','crimson',768]]){
   await write(name,layer(key,'BaseColor').removeAlpha().resize(width),92)
 }
 await write('chestnut',layer('iris','BaseColor').removeAlpha().resize(448),94)
 await write('complexion',layer('skin','NormalGL').removeAlpha().resize(512),88)
 const len=1024
 const alpha=await layer('hair','Opacity').greyscale().raw().toBuffer()
 const rgb=await layer('hair','BaseColor').removeAlpha().raw().toBuffer()
 const rgba=Buffer.alloc(len*len*4)
 for(let i=0;i<len*len;i++){
  rgba[i*4]=rgb[3*i];rgba[i*4+1]=rgb[3*i+1];rgba[i*4+2]=rgb[3*i+2];rgba[i*4+3]=alpha[i]
 }
 await write('strands',sharp(rgba,{raw:{width:len,height:len,channels:4}}),91)
 if(!(await sharp(dest('strands')).metadata()).hasAlpha)throw Error('Missing strand opacity')
 const ids=await layer('hair','HairID').greyscale().raw().toBuffer()
 const norm=await layer('hair','NormalGL').removeAlpha().raw().toBuffer()
 const pixels=Buffer.alloc(len*len*3)
 for(let i=0;i<len*len;i++){
  pixels[3*i]=norm[3*i]
  pixels[3*i+1]=norm[3*i+1]
  pixels[3*i+2]=ids[i]
 }
 await write('fibre',sharp(pixels,{raw:{width:len,height:len,channels:3}}),89)
 await write('warp',layer('ivory','NormalGL').removeAlpha().resize(768),87)
}
main().catch(e=>{console.error(e);process.exitCode=1})
