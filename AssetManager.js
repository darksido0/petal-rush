import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export const assets={}
export async function preload(){
 const files=['alpine.webp','mill.webp','asphalt.jpg','ruins.webp','valley.webp','snow.webp','swift.glb']
 let n=0
 await Promise.all(files.map(async file=>{
  try{
   if(file.endsWith('.glb'))assets.bird=await new GLTFLoader().loadAsync('./'+file)
   else{const image=new Image();image.src='./'+file;await image.decode();assets[file]=image.src}
  }catch{
   const c=document.createElement('canvas');c.width=512;c.height=256
   const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256)
   g.addColorStop(0,'#508fcf');g.addColorStop(1,'#ffe5ab');ctx.fillStyle=file.endsWith('jpg')?'#777':g;ctx.fillRect(0,0,512,256)
   assets[file]=c.toDataURL()
  }
  document.querySelector('progress').value=++n/files.length
 }))
}
