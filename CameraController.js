import {Vector3,Quaternion,Raycaster} from 'three'
import {settings} from './UIManager.js'
export class CameraController{
 position=new Vector3()
 velocity=new Vector3()
 delta=new Vector3()
 rotation=new Quaternion()
 ray=new Raycaster()
 hits=[]
 update(camera,dt,focus,solids,frequency=14){
  const {position:x,velocity:v,delta:d,rotation:r}=this
  if(!this.ready||x.distanceToSquared(camera.position)>900||settings.reduced){
   x.copy(camera.position);v.setScalar(0);r.copy(camera.quaternion);this.ready=true
  }
  const decay=Math.exp(-dt*frequency)
  d.subVectors(x,camera.position)
  v.addScaledVector(d,frequency)
  x.copy(camera.position).addScaledVector(d,decay).addScaledVector(v,dt*decay)
  v.multiplyScalar(decay*(1-dt*frequency)).addScaledVector(d,-frequency*decay)
  camera.position.copy(x)
  r.slerp(camera.quaternion,1-Math.exp(-dt*frequency))
  camera.quaternion.copy(r)
  if(!solids?.length)return
  const length=d.subVectors(x,focus).length()
  this.ray.set(focus,d.normalize());this.ray.near=.45;this.ray.far=length+.25
  this.hits.length=0
  this.ray.intersectObjects(solids,true,this.hits)
  const hit=this.hits[0]
  if(hit)camera.position.copy(focus).addScaledVector(d,Math.max(.35,hit.distance-.35))
 }
}
