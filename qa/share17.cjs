// Produce and independently decode each localized WeChat sharing code.
const fs=require('node:fs'),path=require('node:path'),QR=require('qrcode'),decode=require('jsqr'),sharp=require('sharp')
const dir=process.env.SEA_QR||'分享/微信试玩'
async function run(){
 fs.mkdirSync(dir,{recursive:true})
 for(const [file,screen] of [['星海剑鸣-中文试玩',''],['Starfall-English','en.html']]){
  const url='https://f16599969-coder.github.io/Beiming/'+screen+'?v=starfall17b'
  const target=path.join(dir,file+'.png')
  const image=await QR.toBuffer(url,{width:900,errorCorrectionLevel:'Q',margin:5,color:{dark:'#072d36',light:'#ffffff'}})
  for(const dim of [900,256]){
   const {data,info}=await sharp(image).resize(dim).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   if(decode(new Uint8ClampedArray(data),info.width,info.height)?.data!==url)throw Error('Mismatch: '+target+' '+dim)
  }
  if(!fs.existsSync(target)||!fs.readFileSync(target).equals(image))fs.writeFileSync(target,image)
  console.log('Decoded at 900 and 256',file,url)
 }
}
run().catch(err=>{console.error(err);process.exitCode=1})
