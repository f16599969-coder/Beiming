const fs=require('node:fs'),esbuild=require('esbuild'),path=require('node:path')
const sharp=require('sharp'),crypto=require('node:crypto')
const read=f=>fs.readFileSync(f),digest=b=>crypto.createHash('sha256').update(b).digest('hex')
const webp=(a,size,q)=>sharp(a).resize({width:size,withoutEnlargement:true}).webp({quality:q,effort:4}).toBuffer()
const mime={mp3:'audio/mpeg',webp:'image/webp',bin:'application/octet-stream',js:'text/javascript'}
// Lay out low bytes and high bytes separately so the static host can
// compress predictable streams. Delta values wrap at the attribute width.
// Triangle order, UV seams and all texture bytes survive an exact round trip.
function transport(src){
 const count=src.readUInt32LE(4),indices=src.readUInt32LE(8)
 const out=Buffer.alloc(src.length+indices)
 src.copy(out,0,0,24);out.writeUInt32LE(0x34315753)
 let pos=24
 for(const [dim,w] of [[3,2],[2,2],[3,1]]){
   const bits=32-8*w
   for(let c=0;c<dim;c++){
     let last=0
     for(let i=0;i<count;i++){
       const x=src.readUIntLE(pos+(dim*i+c)*w,w)
       const delta=(x-last)<<bits>>bits
       const q=(delta<<1)^(delta>>31)
       last=x
       out[pos+c*count+i]=q
       if(w===2)out[pos+(c+dim)*count+i]=q>>8
     }
   }
   pos+=dim*w*count
 }
 pos+=pos%2
 let k=pos,last=0
 for(let i=0;i<indices;i++){
   const x=src.readUInt16LE(pos+i*2),d=(x-last)<<16>>16
   let u=(d<<1)^(d>>31)
   last=x
   while(u>=128){out[k++]=(u&127)|128;u>>>=7}
   out[k++]=u
 }
 k+=src.copy(out,k,pos+indices*2)
 const packed=out.subarray(0,k)
 if(!src.equals(require('../src/meshWire.js')(packed)))throw Error('Vertex packing mismatch')
 return packed
}
// SW13: vertex count, index count, three WebP lengths, position snorm16,
// normal snorm8, UV unorm16, compact indices. Preserve each UV seam.
// Sources stay untouched. Clips include a small guard band for rig weights.
async function pack(buf,name,small){
 const L=buf.readUInt32LE(12),g=JSON.parse(buf.subarray(20,20+L))
 const views=g.bufferViews.map(v=>buf.subarray(28+L+(v.byteOffset||0),28+L+(v.byteOffset||0)+v.byteLength))
 const attr=(i,Type)=>{const a=g.accessors[i],v=views[a.bufferView];return new Type(v.buffer,v.byteOffset+(a.byteOffset||0),v.length/Type.BYTES_PER_ELEMENT)}
 const p=attr(0,Float32Array),n=attr(1,Float32Array),uv=attr(2,Float32Array),idx=attr(3,g.accessors[3].componentType===5125?Uint32Array:Uint16Array)
 const keep=new Map(),tri=[]
 for(let j=0;j<idx.length;j+=3){
    const a=idx[j],b=idx[j+1],c=idx[j+2]
    const y=(p[3*a+1]+p[3*b+1]+p[3*c+1])/3
    if(name==='general'&&y<.525)continue
    if(name==='regent'&&(y>.613||y<.05||Math.abs(p[3*a]+p[3*b]+p[3*c])>.726))continue
    for(const v of [a,b,c]){if(!keep.has(v))keep.set(v,keep.size);tri.push(keep.get(v))}
 }
 if(keep.size>65535)throw Error(name+' index range')
 const count=keep.size,P=new Int16Array(count*3),N=new Int8Array((count*3+1)&~1),U=new Uint16Array(count*2)
 for(const [v,i] of keep){
   for(let a=0;a<3;a++){
     P[i*3+a]=Math.round(Math.max(-1,Math.min(1,p[v*3+a]))*32767)
     N[i*3+a]=Math.round(n[v*3+a]*127)
   }
   for(let a=0;a<2;a++)U[i*2+a]=Math.round(Math.max(0,Math.min(1,uv[v*2+a]))*65535)
 }
 const [size,detail]=({general:[768,448],wuxia:[1344,736],regent:[1536,896],youth:[1536,896],archon:[1344,896],wraith:[896,512],loong:[1664,1024],paifang:[1536,896],ting:[1344,736]})[name]||[896,512]
 const d=small?(name==='general'?.55:.56):1
 const imgs=await Promise.all(g.images.map(({bufferView},i)=>webp(views[bufferView],Math.round((!i?size:i===1?detail/2:detail)*d),!i?(small?83:91):i===1?72:82)))
 const header=new Uint32Array([0x33315753,count,tri.length,...imgs.map(b=>b.length)])
 return transport(Buffer.concat([...[header,P,U,N,new Uint16Array(tri)].map(a=>Buffer.from(a.buffer)),...imgs]))
}
const names={portrait:'portrait',crepe:'silk',features:'head',wuxia:'swordsman',general:'plume',regent:'regent',youth:'youth',roar:'voice',kun:'ocean'}
async function prepare(f,small){
 const src=read(f),ext=path.extname(f).slice(1),name=path.basename(f,'.'+ext)
 let data=src
 if(ext==='glb')data=await pack(src,name,small)
 if(name==='portrait')data=await webp(src,small?1056:1440,small?82:89)
 if(name==='crepe')data=await webp(src,small?384:768,85)
 if(small&&['crimson','lingluo','yunjin','strands','fibre','warp','xuanzi','vermilion'].includes(name))data=await webp(src,name==='strands'?768:512,83)
 if(small&&f.includes('stone')&&ext==='webp')data=await webp(src,name.endsWith('-nr')?320:480,76)
 return {data,type:ext==='glb'?'bin':ext,name:names[name]||name}
}
async function bundle(small=false){
 const files=[],list=[]
 const plugin={name:'sea-assets',setup(build){
   build.onLoad({filter:/\.(glb|mp3|webp|bin)$/},async({path:f})=>{
     const i=files.length;files.push(f)
     list[i]=await prepare(f,small)
     return {contents:"export default '__BM_RESOURCE_"+i+"__'",loader:'js'}
   })
 }}
 let src=read('src/game.js').toString()
 if(small)src=src.replace("resolution=mobile?.87:1,quality='auto'", "resolution=mobile?.67:1,quality=mobile?'low':'auto'").replace(' resize();window.addEventListener', " if(mobile)$('quality').value='low';resize();window.addEventListener")
   .replace(' requestAnimationFrame(loop)\n}'," window.__seaResume=()=>{if(state==='play'&&!mute)sound.start()};requestAnimationFrame(loop)\n}")
 let app=(await esbuild.build({stdin:{contents:src,resolveDir:path.resolve('src')},plugins:[plugin],bundle:true,write:false,minify:true,target:['es2020'],format:'iife',legalComments:'inline'})).outputFiles[0].text
 const audio=list.push(await prepare('assets/kun.mp3',small))-1
 app=app.replace('__AUDIO__','__BM_RESOURCE_'+audio+'__')
 const order=list.map((v,i)=>({...v,index:i})).sort((a,b)=>a.name.localeCompare(b.name,'en'))
 const indices=[]
 order.forEach(({index},j)=>indices[index]=j)
 let used=new Set()
 app=app.replace(/["']__BM_RESOURCE_(\d+)__["']/g,(_,num)=>{
    const i=indices[Number(num)],v=order[i]
    used.add(i)
    return small?'window.__sea['+i+']':'"data:'+mime[v.type]+';base64,'+v.data.toString('base64')+'"'
 })
 if(app.includes('__BM_RESOURCE')||used.size!==order.length)throw Error('invalid resource references')
 return {app,order}
}
module.exports={bundle,digest,mime}
