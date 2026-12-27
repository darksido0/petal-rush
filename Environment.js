import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {assets} from './AssetManager.js'
import {settings} from './UIManager.js'
let environment
export function light(renderer,scene){
 if(!environment){
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  environment=pmrem.fromScene(room,.035).texture
  room.dispose();pmrem.dispose()
 }
 scene.environment=environment;scene.environmentIntensity=.34
}
export function flock(scene){
 const birds=[]
 for(let i=0;i<5;i++){
  const bird=assets.bird?.scene.clone()||new T.Group()
  if(!assets.bird)for(const side of [-1,1]){
   const wing=new T.Mesh(new T.ConeGeometry(.14,1,5),new T.MeshStandardMaterial({color:0x266884}))
   wing.rotation.z=side*1.25;wing.position.x=-side*.45;bird.add(wing)
  }
  const mixer=new T.AnimationMixer(bird)
  if(assets.bird)mixer.clipAction(assets.bird.animations[0]).play()
  mixer.setTime(i*.19);scene.add(bird);birds.push({bird,mixer})
 }
 return (dt,t,car)=>{
  for(let i=0;i<birds.length;i++){
   const {bird,mixer}=birds[i],phase=t*.37+i*.32
   bird.visible=settings.quality>0||i<2
   if(!bird.visible)continue
   mixer.update(dt*(.76+.13*Math.cos(phase)))
   bird.position.set(car.x+13*Math.sin(phase)+i*1.4,car.y+5+i*.86+Math.sin(t+i),car.z-29-i*4+10*Math.cos(phase))
   bird.rotation.set(.1,-.31*Math.cos(phase),.31*Math.sin(phase))
  }
 }
}
