import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const body=new T.Group(),tracks=[]
function feather(parent,x,y,z,a,b,c,color){
 const m=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({color}))
 m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m
}
feather(body,0,0,0,.19,.18,.48,0xfff2cf)
feather(body,0,.115,-.34,.19,.17,.18,0x164456)
feather(body,0,.08,-.52,.085,.054,.12,0xffad32)
for(const s of [-1,1]){
 const w=new T.Group();w.name=s===1?'east':'west';body.add(w)
 feather(body,.164*s,.15,-.41,.027,.03,.026,0xffffff)
 feather(body,.12*s,0,.5,.08,.04,.35,0x143145).rotation.y=s*.27
 for(let i=0;i<6;i++)feather(w,s*(.6-.06*i),0,i*.071-.14,.62-i*.049,.052,.09,[0x164456,0x167e93,0x36c3be,0x8be7cb,0xffe4a1,0xef7d65][i]).rotation.y=-s*(.17+i*.056)
 tracks.push(new T.QuaternionKeyframeTrack(w.name+'.quaternion',[0,.24,.5],[.52,-.63,.52].flatMap(a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a*s).toArray())))
}
writeFileSync('swift.glb',Buffer.from(await new GLTFExporter().parseAsync(body,{binary:true,animations:[new T.AnimationClip('Flight',.5,tracks)]})))
