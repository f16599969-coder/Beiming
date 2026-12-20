// Two independent channels for dragon skin, compressed once from the CC0 original.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process')
const original=path.join(process.env.SEA_WORK||'./work','shrine-scaled.zip')
if(createHash('sha256').update(fs.readFileSync(original)).digest('hex')!=='e6485965e160e06db800d1c76cdfedfe19df60e8b05dd406ef2b36e9921992dd')throw Error('Unexpected dragon scale material')
const read=key=>sharp(execFileSync('python',['-B','-c','import zipfile,sys;src=zipfile.ZipFile(sys.argv[1]);sys.stdout.buffer.write(src.read(next(i for i in src.namelist() if i.endswith("_"+sys.argv[2]+".png"))))',original,key],{maxBuffer:5*1024*1024,windowsHide:true}))
async function make(){
 const size=768
 const rgb=await read('BaseColor').removeAlpha().resize(size).raw().toBuffer()
 const eye=await read('Height').greyscale().resize(size).raw().toBuffer()
 const normal=await read('NormalGL').removeAlpha().resize(size).raw().toBuffer()
 const out=Buffer.alloc(size*size*4)
 for(let k=0;k<size*size;k++){
   out[4*k]=normal[3*k];out[4*k+1]=normal[3*k+1];out[4*k+2]=rgb[3*k];out[4*k+3]=eye[k]
 }
 const b=await sharp(out,{raw:{width:size,height:size,channels:4}}).webp({quality:84,alphaQuality:75,effort:5}).toBuffer()
 const file='assets/stone/dawnscale.webp'
 if(!fs.existsSync(file)||!fs.readFileSync(file).equals(b))fs.writeFileSync(file,b)
 console.log(b.length,'bytes')
 await read('BaseColor').resize(310).jpeg().toFile(path.join(path.dirname(original),'dragonskin.jpg'))
}
make().catch(e=>{console.error(e);process.exitCode=1})
