// Optional import of Poly Haven 1k CC0 scans. The game ships with the
// prepared maps. To regenerate, put each asset's official JPGs and
// /files/{slug} response in a local source directory. See SOURCES.md.
const fs=require('node:fs'),sharp=require('sharp'),path=require('path'),crypto=require('node:crypto')
const src=process.argv[2],dst='assets/stone'
const entries=[
 ['timber','rough_wood',768,[173,145,119],1.19],
 ['tile','grey_roof_01',1024,[73,84,88],1.36],
 ['wall','worn_mossy_plasterwall',640,[164,156,135],1.05],
 ['ashlar','seaworn_stone_tiles',896,[140,142,138],1.43],
 ['granite','rock_face_03',768,[141,141,135],1.35],
 ['cliff','marble_cliff_04',1024,[151,150,145],1.31],
 ['basalt','dark_rock',768,[98,96,102],1.39],
 ['moss','mossy_rock',640,[114,122,91],1.49],
 ['bronze','metal_plate_02',768,[179,141,86],1.26]]
async function processOne([id,slug,size,mean,contrast]){
 const data=JSON.parse(fs.readFileSync(path.join(src,slug+'.json')))
 const [a,n,arm]=await Promise.all(['Diffuse','nor_gl','arm'].map(async k=>{
    const file=fs.readFileSync(path.join(src,slug+'-'+k+'.jpg'))
    if(crypto.createHash('md5').update(file).digest('hex')!==data[k]['1k'].jpg.md5)throw Error('source mismatch: '+slug)
    return sharp(file).resize(size,size).toColourspace('srgb').removeAlpha().raw().toBuffer()
 }))
 const average=[0,0,0]
 for(let i=0;i<a.length;i+=3)for(let j=0;j<3;j++)average[j]+=a[i+j]/(size*size)
 for(let i=0;i<a.length;i+=3){
    const ao=.53+.47*arm[i]/255
    const delta=(a[i]-average[0])*.31+(a[i+1]-average[1])*.59+(a[i+2]-average[2])*.1
    for(let j=0;j<3;j++)a[i+j]=Math.max(2,Math.min(255,(mean[j]+contrast*(.54*delta+.46*(a[i+j]-average[j])))*ao))
    n[i+2]=arm[i+1]
 }
 for(const [buf,k,dim,q] of [[a,id,size,84],[n,id+'-nr',Math.min(640,size),78]]){
    const t=await sharp(buf,{raw:{width:size,height:size,channels:3}}).resize(dim).webp({quality:q,effort:5}).toFile(dst+'/'+k+'.webp')
    console.log(k,dim,t.size)
 }
}
// Trim the photographed pine spray from Poly Haven's 1k UV sheet, with
// its own alpha cutout. Keep both channels for animated, instanced twigs.
async function pine(){
 const slug='pine_tree_01',meta=JSON.parse(fs.readFileSync(path.join(src,slug+'.json')))
 const [rgb,alpha]=await Promise.all(['twig_diff','twig_alpha'].map(async (kind,i)=>{
   const file=fs.readFileSync(path.join(src,slug+'-'+kind+'.jpg'))
   if(crypto.createHash('md5').update(file).digest('hex')!==meta[kind]['1k'].jpg.md5)throw Error('pine sheet')
   const im=sharp(file).extract({left:23,top:31,width:198,height:412})
   return (i?im.greyscale():im.toColourspace('srgb').removeAlpha()).raw().toBuffer()
 }))
 for(let i=0;i<alpha.length;i++){
   const x=i%198
   if(x<3||x>193||i<198*3||i>198*406||i>198*281&&(x<42||x>148))alpha[i]=0
   else alpha[i]=Math.max(0,Math.min(255,(alpha[i]-15)*1.23))
 }
 const t=await sharp(rgb,{raw:{width:198,height:412,channels:3}}).joinChannel(alpha,{raw:{width:198,height:412,channels:1}})
   .webp({quality:87,alphaQuality:82,effort:5}).toFile(dst+'/pine.webp')
 console.log('pine',t.size)
}
;(async()=>{if(!process.argv[3]||process.argv.slice(3).includes('pine'))await pine();for(const row of entries)if(!process.argv[3]||process.argv.slice(3).includes(row[0]))await processOne(row)})().catch(e=>{console.error(e);process.exitCode=1})
