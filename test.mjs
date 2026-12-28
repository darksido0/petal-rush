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
let q=fs.readFileSync('./quest.js','utf8').replace("export function","function").replace("return {begin}",'return {begin,debug:()=>({water,air,vents,tick,p,keys,press,pl,checkpoint,paint,deep,loop,prev,done,data,targets,world,shock,t,enemies,coins,mill,turns,victory})}');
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
for(let course of [1,2,3,4]){
 const act=course===4?3:2
 let a=inspect();assert.equal(a.data.act,act);
 if(course===2){
  assert.equal(a.water,true);assert.equal(saved.stage,2)
  const startCoins=a.data.coins,entry={...saved}
  a.paint()
  a.press('jump')
  for(let n=0;n<100;n++)a.tick(.01)
  assert.ok(a.p.y>3)
  a.keys.jump=false;a.press('down')
  for(let n=0;n<70;n++)a.tick(.01)
  assert.ok(a.p.v<0&&a.p.v>-6)
  a.keys.down=false
  Object.assign(a.p,{x:a.vents[0].x,y:a.vents[0].y-.8,ground:null})
  a.tick(.01);assert.equal(inspect().air,16)
  Object.assign(a.p,{x:a.pl[5].x,y:5,ground:null})
  a.tick(.01);assert.equal(inspect().checkpoint,5)
  for(let n=0;n<1610;n++)inspect().tick(.01)
  assert.ok(inspect().air>15)
  assert.equal(inspect().p.x,a.pl[5].x-1)
  let mine=a.enemies[2];Object.assign(inspect().p,{x:mine.x,y:mine.y-.82,ground:null})
  a.tick(.01);assert.equal(inspect().p.x,a.pl[5].x-1)
  $('restartAct').onclick()
  assert.equal(inspect().checkpoint,0);assert.equal(inspect().data.coins,startCoins)
  story.begin(entry)
  const dive=inspect()
  dive.keys.right=true
  for(let n=0;n<4000&&inspect().water;n++){
   const x=dive.p.x
   const vent=dive.vents[1]
   if(x>vent.x-1&&x<vent.x+1&&inspect().air<12){
    dive.keys.right=false;dive.keys.left=x>vent.x+.45
    dive.keys.jump=false;dive.keys.down=true
   }else{
    dive.keys.right=true;dive.keys.left=false;dive.keys.down=false;dive.keys.jump=true
   }
   dive.tick(.01)
  }
  assert.equal(inspect().data.stage,3)
  assert.equal(saved.stage,3)
  console.log('swim route, hazards, oxygen, checkpoint, restart and resume ok')
  continue
 }
 if(course===3){
  assert.equal(a.water,false);assert.equal(a.air,0);assert.equal(a.p.v,0)
  assert.equal($('jump').textContent,'Jump');assert.ok(!$('task').textContent.includes('O₂'))
  a.paint();a.press('jump');a.tick(.01);assert.ok(a.p.v>11)
  $('restartAct').onclick();a=inspect();assert.equal(a.data.stage,3)
 }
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
 console.log('completed course',course,inspect().data);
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
  const originalSave=saved
  story.begin({act:2,practice:true,coins:0})
  for(let stage=1;stage<=3;stage++){
   const run=inspect(),gate=run.pl.at(-1)
   assert.equal(run.data.stage??1,stage)
   Object.assign(run.p,{x:gate.x,y:gate.y,ground:gate})
   run.tick(.01)
   assert.equal(saved,originalSave)
  }
  assert.ok(inspect().done&&!inspect().deep)
  console.log('practice ends on land without writing progress')
 }
}
`)
