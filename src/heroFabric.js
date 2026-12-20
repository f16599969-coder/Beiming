// Shared silk and fibre samples. Normal and ID maps stay linear.
import * as T from 'three'
import scarlet from '../assets/avatar/crimson.webp'
import damask from '../assets/avatar/lingluo.webp'
import tidal from '../assets/avatar/yunjin.webp'
import cards from '../assets/avatar/strands.webp'
import detail from '../assets/avatar/fibre.webp'
import weave from '../assets/avatar/warp.webp'
import iris from '../assets/avatar/chestnut.webp'
import skin from '../assets/avatar/complexion.webp'
const loader=new T.TextureLoader()
function fabric(source,color=true,repeat=true){
  const m=loader.load(source)
  if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping
  if(color)m.colorSpace=T.SRGBColorSpace
  m.anisotropy=4
  return m
}
export const crimson=fabric(scarlet),lingluo=fabric(damask),yunjin=fabric(tidal)
export const strands=fabric(cards,true,false),fibre=fabric(detail,false,false),warp=fabric(weave,false)
export const chestnut=fabric(iris,true,false),complexion=fabric(skin,false)
