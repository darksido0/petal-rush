import * as three from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const T={...three,TextureLoader:class{load(){return new three.Texture()}},WebGLRenderer:class{domElement={};capabilities={getMaxAnisotropy:()=>1};setSize(){}setPixelRatio(){}render(scene,camera){globalThis.lens=camera;camera.updateMatrixWorld()}}};
let elements={},callbacks={};
function el(id){return elements[id]??={style:{},hidden:false,classList:{add(){},remove(){},toggle(){}},appendChild(){},addEventListener(){},setAttribute(){},getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})}),querySelectorAll:()=>[],parentElement:{appendChild(){}},querySelector:el}}
globalThis.document={fullscreenEnabled:false,body:el('body'),getElementById:el,createElement:el,querySelector:el,querySelectorAll:()=>[],addEventListener(){}};
Object.assign(globalThis,{window:{addEventListener:(k,v)=>callbacks[k]=v},innerWidth:1300,innerHeight:780,devicePixelRatio:1,matchMedia:()=>({matches:false}),requestAnimationFrame(){}})

globalThis.Image=class{};globalThis.localStorage={setItem(){},getItem(){},removeItem(){}};
let src=fs.readFileSync('./game.js','utf8').split('\n').slice(1).join('\n').replace("import {adventure} from './quest.js';",'');
let q=fs.readFileSync('./quest.js','utf8').replace("export function","function").replace("return {begin}",'return {begin,debug:()=>({tick,p,keys,press,pl,checkpoint,paint,deep,loop,prev,done,data,targets,world,shock,t,enemies,coins,mill,turns,victory})}');
const {CameraController}=await import('./CameraController.js'),{settings}=await import('./UIManager.js'),{fixedClock}=await import('./Physics.js')
const assets={},present=(r,s,c)=>r.render(s,c),flock=()=>()=>{}
src=src.replace(/^import .*$/gm,'')
q=q.replace(/^import .*$/gm,'')
eval(q+'\n'+src+`
frame(previous+16);
start();
for(let i=0;i<4500&&state!=='quest';i++){frame(previous+17)}
assert.equal(state,'quest');let inspect=story.debug;
let j=inspect();assert.equal(j.data.coins,total);j.loop(j.prev+17);console.log('race',total,j.data);
for(let act of [2,3]){
 let a=inspect();assert.equal(a.data.act,act);
 for(let i=1;i<a.pl.length;i++){
  let l=a.pl[i-1],b=a.pl[i];let v=inspect();
  // Verify jump using real acceleration and gravity, starting from a running takeoff.
  Object.assign(v.p,{x:l.x+l.w/2-.45,y:l.y,z:l.z,vx:7.5,vz:0,ground:l,v:0});
  v.keys.right=true;v.keys.jump=false;v.press('jump');
  for(let n=0;n<320;n++){
   let z=b.z-v.p.z;v.keys.down=z>.25;v.keys.up=z<-.25;
   v.keys.right=v.p.x<b.x+.6;
   v.tick(.008);
   if(inspect().data.act!==act||v.p.ground===b)break;
  }
  if(inspect().data.act!==act)break;
  if(v.p.ground!==b)assert.fail('miss',act,i,v.p.x-b.x,v.p.y-b.y,v.p.z-b.z);
  if(i===a.pl.length-1&&act===2){v.p.x=b.x;v.p.y=b.y;v.p.ground=b;v.tick(.01)}
 }
 console.log('completed course',act,inspect().data);
 if(act===3){
  let end=a.pl.at(-1);
  for(let pad of a.targets){
   let v=inspect();Object.assign(v.p,{x:pad.x,y:end.y+.05,z:pad.z,v:-7,vx:0,vz:0,ground:null});v.tick(.01);
   v.world.draw(renderer,v.p,v.t,v.p.x,v.shock,0,v.pl)
  }
  for(let [w,h] of [[1440,900],[844,390],[390,844]])for(let angle=0;angle<3;angle++){
   innerWidth=w;innerHeight=h;let v=inspect();
   for(let i=1;i<=24;i++)v.world.draw(renderer,v.p,v.t+(angle+3*(w===1440?0:w===844?1:2))*30+i*.095,v.p.x,1,0,v.pl,0,angle,v.mill);
   for(let x of [-7.5,7.5])for(let z of [-6,6])for(let y of [0,4.8]){
    let point=new three.Vector3(end.x+x,end.y+y,z).project(lens);
    assert.ok(Math.abs(point.x)<.94&&Math.abs(point.y)<.83&&point.z<1)
   }
   assert.ok(new three.Vector3(end.x,end.y+6.5,-5).project(lens).y<.8)
  }
  console.log("9 angle/viewport checks passed");
  assert.ok(inspect().mill.duel);assert.equal(a.pl.length,31);let m=inspect().mill;m.hp=2;for(let k=0;k<2000&&m.hp===2;k++)inspect().tick(.01);assert.equal(m.hp,4);assert.equal(m.armor,3);console.log("retry ok");for(let n=0;n<3000&&!inspect().victory;n++){let v=inspect();v.keys.right=v.keys.up=v.keys.down=false;if(v.mill.shot?.age>=.78)v.press("hook");v.tick(.01);if(n%50===0)v.world.draw(renderer,v.p,v.t,v.p.x,v.shock,0,v.pl,0,0,v.mill)}
  for(let i=0;i<190;i++)inspect().tick(.01);assert.ok(inspect().done);console.log('finale ok');
 }
}
`)
