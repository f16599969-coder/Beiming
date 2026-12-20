// Canvas only in offline authoring processes. Never shim the gameplay DOM.
import canvas from '@napi-rs/canvas'
globalThis.Path2D=canvas.Path2D
globalThis.document={createElement(type){
  if(type==='canvas')return canvas.createCanvas(1,1)
  throw Error('Unexpected element '+type)
}}
