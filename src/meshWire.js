// SW14 keeps adjacent, quantized vertices close in the wire format. The
// original SW13 memory layout is restored once, before materials are bound.
module.exports=function restoreStream(bytes){
 const h=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(h.getUint32(0,true)!==0x34315753)return bytes
 const n=h.getUint32(4,true),total=h.getUint32(8,true)
 const imageBytes=h.getUint32(12,true)+h.getUint32(16,true)+h.getUint32(20,true)
 const limit=bytes.length-imageBytes
 const end=24+13*n+(n&1)
 if(n>65535||end+total>limit)throw Error('Invalid geometry header')
 const out=new Uint8Array(end+2*total+imageBytes)
 out.set(bytes.subarray(0,24));out[3]=51
 let pos=24
 function attribute(components,size){
   for(let c=0;c<components;c++){
     let last=0,at=pos+c*size
     const base=pos+n*c
     for(let k=0;k<n;k++){
       const q=bytes[base+k]|(size===2?bytes[base+n*components+k]<<8:0)
       last+=(q>>>1)^-(q&1)
       out[at]=last
       if(size===2)out[at+1]=last>>>8
       at+=components*size
     }
   }
   pos+=n*components*size
 }
 attribute(3,2);attribute(2,2);attribute(3,1)
 let at=end,last=0
 for(let i=0;i<total;i++){
   let q=bytes[at++]
   if(q>=128){
     q=(q&127)|(bytes[at++]<<7)
     if(q>=16384)q=(q&16383)|(bytes[at++]<<14)
   }
   last=(last+((q>>>1)^-(q&1)))&65535
   if(last>=n)throw Error('Invalid mesh index')
   out[end+2*i]=last;out[end+2*i+1]=last>>>8
 }
 if(at!==limit)throw Error('Incomplete geometry')
 out.set(bytes.subarray(at),end+2*total)
 return out
}
