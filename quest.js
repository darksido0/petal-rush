import {settings} from './UIManager.js'
import {assets} from './AssetManager.js'
import {draw as present} from './PostProcessing.js'
import {CameraController} from './CameraController.js'
import {fixedClock} from './Physics.js'
export function adventure(T,renderer,fx,save,home){
const $=id=>document.getElementById(id),root=$('quest'),canvas=$('paint'),c=canvas.getContext('2d'),bg=new Image();bg.src=assets['valley.webp'];
const regions=['Windmill Valley','Sunspun Ruins','Frostpeak Pass'];
const landscapes=[bg,new Image(),new Image()];
function loadRegions(){
 if(!landscapes[1].src){landscapes[1].src=assets['ruins.webp'];landscapes[2].src=assets['snow.webp']}
}
let zone=-1;
const clamp=T.MathUtils.clamp,keys={},map={KeyF:'hook',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'jump',KeyJ:'jump'};
const angles=['Side','Three-quarter','Overhead','Forward'];
let view=0;
function cycleCamera(){
 if(!running||!deep||paused||victory)return;
 if(checkpoint===arena.i){
  view=(view+1)%3;message(['Front','Angled','Overhead'][view]+' view',.75);return
 }
 view=(view+1)%angles.length;
 message(view===3?(touch?'Forward · ▲ to advance':'Forward · W / ↑ to advance · A / D to steer'):angles[view]+' view',view===3?2.4:1.1);
}
$('view').onclick=cycleCamera;
let victory=0,runId=0;let running=false,paused=false,done=false,data,deep,pl,coins,enemies,p,checkpoint,t,notice,prev,buffer,grace,cam,world,modeTime,arena,shock,targets,flash,turns;
const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
function message(s,delay=2){$('info').textContent=s;notice=delay;$('info').hidden=false}
function clear(){for(let key in keys)keys[key]=false;buffer=0}
function press(key){if(key==="hook"){hook();return}if(!paused&&!keys[key]&&key==='jump')buffer=.16;
 if(!paused&&!deep&&!water&&key==='down'&&!p.ground&&!smashing){
  smashing=true;p.v=-18;p.vx*=.28;buffer=grace=0;fx(400,110,.18)
 }keys[key]=true}
function begin(d){
 running=true;paused=done=false;root.hidden=false;document.body.classList.add('journey');$('dialog').hidden=true;document.activeElement?.blur();
 level({...d});prev=performance.now();const id=++runId;function update(now){if(!running||id!==runId)return;loop(now);if(running)requestAnimationFrame(update)}requestAnimationFrame(update)
}
let mill;
function rigMill(){
 mill={hp:4,armor:3,duel:false,anchors:[],pull:null,shot:null,next:2.8,burst:null,hit:-1,parry:0,step:0,stop:0};
 if(!deep)return;
 const boat=pl[6];boat.boat=true;boat.origin=boat.x;
 for(const q of coins)if(q.a===boat)q.local=q.x-boat.x;
 for(const [from,to] of [[0,2],[4,5],[8,10],[11,13],[15,17],[19,20],[22,24],[26,28]]){
  const a=pl[from],b=pl[to];
  mill.anchors.push({a,b,x:(a.x+b.x)/2,y:Math.max(a.h,b.h)+5.35,z:(a.z+b.z)/2,used:false})
 }
}
function available(){
 return mill.anchors.find(q=>p.x>=q.a.x-q.a.w/2-.6&&p.x<q.b.x-2.25&&Math.abs(p.z-q.z)<4.7&&p.y>q.a.y-2.6)
}
function spray(x,y,z,color){
 mill.burst={x,y,z,color,start:t}
}
function hook(){
 if(!deep||!running||paused||victory||mill.pull)return;
 if(checkpoint===arena.i){
  if(mill.shot&&!mill.shot.back&&mill.shot.age>=.74){
   mill.shot.returnFrom=mill.shot.age/1.48;mill.shot.back=true;mill.shot.age=0;mill.parry=.49;
   fx(460,1280,.26);message('Deflected!',.7)
  }else if(!mill.shot)message('Deflect when the circle turns gold',1);
  else if(!mill.shot.back)message('Wait for gold',.5);
  return
 }
 const q=available();
 if(!q){message('Move closer to a turquoise hook',1);return}
 mill.pull={q,x:p.x,y:p.y,z:p.z,age:0,duration:.58+.043*(q.b.x-p.x)};
 p.v=p.vx=p.vz=buffer=grace=0;p.ground=null;p.face=1;
 fx(215,1100,.34,.045,'triangle')
}
function millTick(dt){
 const boat=pl[6],oldX=boat.x,oldZ=boat.z;
 const phase=.5-.5*Math.cos(t*1.36);
 boat.x=boat.origin+phase*3;boat.z=-.55+phase*1.75;boat.y=boat.h+.11*Math.sin(t*2.72);
 if(p.ground===boat){p.x+=boat.x-oldX;p.z+=boat.z-oldZ}
 for(const q of coins)if(q.a===boat){q.x=boat.x+q.local;q.z=boat.z}
 mill.parry=Math.max(0,mill.parry-dt);
 const pull=mill.pull;
 if(pull){
  pull.age+=dt;
  const u=Math.min(1,pull.age/pull.duration),v=u*u*(3-2*u),q=pull.q,b=q.b;
  p.x=T.MathUtils.lerp(pull.x,b.x,v);p.z=T.MathUtils.lerp(pull.z,b.z,v);
  p.y=T.MathUtils.lerp(pull.y,b.y,v)+Math.sin(Math.PI*u)*3.1;
  buffer=0;
  if(u>=1){
   mill.pull=null;p.ground=b;p.land=t;
   if(!q.used){q.used=true;data.coins+=3;message('Sky hook  +3 coins',.95)}
   fx(740,1240,.19);spray(p.x,p.y,p.z,0x5effeb)
  }
 }
 if(checkpoint!==arena.i){
  const ready=available(),text=pull?'Swinging':ready?(touch?'Tap Hook to swing':'F · Swing to the next deck'):p.ground===boat?'Ride to the far end':p.ground===pl[5]?'Board the cable ferry':'Follow the coins';
  if($('task').textContent!==text)$('task').textContent=text
 }
 const cue=mill.shot&&!mill.shot.back&&mill.shot.age>=.74;
 $('hook').classList.toggle('charged',!!(checkpoint===arena.i?cue:available()&&!pull));
 const label=checkpoint===arena.i?'Deflect':'Hook';
 if($('hook').textContent!==label)$('hook').textContent=label;
 return !!mill.pull
}
function hitGuardian(){
 if(flash>0)return;
 if(mill.duel&&--mill.armor===0){
  mill.armor=3;mill.hp=4;respawn();flash=2;fx(220,55,.6);
  message('Armor restored · Retry the duel',1.6);return
 }
 flash=1.25;p.v=6;p.ground=null;p.vx=-3;data.coins=Math.max(0,data.coins-2);
 fx(170,45);message('Hit · −2 coins',.86)
}
function fight(dt){
 if(!mill.shot&&(mill.next-=dt)<=0){
  mill.shot={x:p.x,z:p.z,age:0,back:false};fx(150,510,.73,.038,'triangle');
  message(touch?'Dodge or tap Deflect on gold':'Dodge or press F on gold',1.14)
 }
 const shot=mill.shot;if(!shot)return;
 shot.age+=dt;
 if(shot.back&&shot.age>=.48){
  mill.hit=t;data.coins+=5;shock=0;
  if(mill.duel){
   mill.hp--;flash=1.25;
   if(!mill.hp){
    mill.shot=null;victory=.01;data.coins+=25;clear();
    spray(arena.x,arena.y+2,-5,0x42ffcb);message('Guardian freed!  +25 coins',1.6);fx(430,1460,1.1);return
   }
  }
  spray(arena.x,arena.y+2,-5,0xffc446);fx(1200,130,.4);message(mill.duel?'Counterstrike · Shield up!':'Guardian stunned · +5 coins',.85)
 }else if(!shot.back&&shot.age>=1.48){
  spray(shot.x,arena.y+.2,shot.z,0xff6d31);
  if(Math.hypot(shot.x-p.x,shot.z-p.z)<1.58&&p.y<arena.y+1.12)hitGuardian()
 }else return;
 mill.shot=null;mill.next=mill.duel?.55+.2*mill.hp:2.9-.45*turns
}

// Only the 2D journey uses stage numbers. Legacy Act II saves start at the valley.
const stages=[
 {name:'Windmill Valley',heights:[0,.65,1.3,.75,1.15,2.05,1.5,1,1.7,2.45,1.7,2.3,2.9,2.2,1.6,2.5,3.1,2.5,3,3.75,3.2,4,4.45],foes:[3,6,9,13,16,19]},
 {name:'Coral Sound',water:true,heights:[0,-1,1,2,0,-1,1,2,0,-1,1,2,1,-1,0,2,1,3,4],foes:[2,4,7,9,12,14,16],
  help:'Hold Jump or Space to swim up. Use S or Dive to descend. Collect blue air bubbles and avoid the spiny urchins. Swim up through the last gate.'},
 {name:'Sunset Cliffs',heights:[0,.7,1.6,.9,1.7,2.4,1.5,.6,1.4,2.3,1.7,2.4,3.2,2.4,1.5,2.2,3,3.6,2.8,3.5],foes:[2,6,9,13,16,18],
  help:'Run and jump between the cliffs. Hold Jump to glide. Bounce on the sentries and ride the lifts to the last gate.'}
]
const lung=16
let stage,water=false,air=0,vents=[],flow=0
function waterTick(dt){
 air-=dt
 if(air<=0){fall();message('Out of air · Tank refilled',1.5);return false}
 for(const v of vents)if(Math.hypot(p.x-v.x,p.y+.8-v.y)<1.32){
  if(air<lung-1){burst2(v.x,v.y,'#99ffff');fx(390,1120,.32);message('Air restored',.8)}
  air=lung
 }
 const stream=pl.find(a=>a.current&&Math.abs(p.x-a.x)<3)
 flow=stream?.current||0
 const label='O₂ '+Math.ceil(air)+'s  ·  '+(p.x>arena.x-6?'Swim up ↑':air<5?'Find air!':flow?'Current '+(flow>0?'→':'←'):'Find the surface')
 if($('task').textContent!==label)$('task').textContent=label
 return true
}
function advanceTrail(){
 if(stage===stages[0]){if(stars===6)data.coins+=20;data.stars=stars}
 const next=stages.indexOf(stage)+1
 if(next<stages.length){level({...data,stage:next+1});return}
 if(data.practice)dialog(true)
 else{const result={...data,act:3};delete result.stage;level(result)}
}
let initial,simulate=fixedClock(120)
$('restartAct').onclick=()=>begin({...initial})
function level(d){
 stage=d.act===2?(stages[d.stage-1]||stages[0]):null
 water=!!stage?.water;vents=[];flow=air=0
 initial={...d};simulate=fixedClock(120)
 if(d.act===2)loadRegions();zone=-1;
 $('info').style.cssText='';
 victory=0;data=d;if(!d.practice)save({...d});deep=d.act===3;view=0;$('view').hidden=!deep;$('view').textContent=touch?'Camera':'Camera · C';t=0;checkpoint=0;cam=0;clear();shock=-1;flash=0;turns=0;modeTime=0;
 const heights=deep?[0,.5,1,1,1.6,2,1.3,1.8,2.2,2.8,2.2,2.8,3,3.6,3.6,3,2.5,1.7,1,1.6,2,2.7,3.2,2.4,1.8,2.2,2.9,3.4,4,4.4,4.4]:stage.heights;
 const zs=[0,0,-1.6,-3,-3,-1.5,0,2,3,1.5,0,-1.6,-3,-1.5,0,1,2.5,4,3,1.5,0,-1.5,-3,-4,-2.5,-1,1,2.5,3,1.5,0];
 pl=[];coins=[];enemies=[];
 heights.forEach((h,i)=>{
 const end=i===heights.length-1,w=!i?7:end?(deep?15:7):i%5===0?6:3.6+(i%3)*.48;
 let last=pl[i-1],x=i?last.x+(last.w+w)/2+1.45+i%3*.31:0;
 const a={i,x,w,h,y:h,z:deep?zs[i]:0,depth:end?12:4.7,lift:i>0&&i%4===3&&!end&&!(deep&&i%5===0),flag:i%5===0&&!end};
 if(deep&&i===7){x+=3;a.x=x}
 if(water){
  a.lift=false
  if([3,8,13,17].includes(i))vents.push({x,y:h+2.2})
  if([4,6,10,14,16].includes(i))a.current=i%4===2?-1.65:1.75
 }
 pl.push(a);
 if(i&&!end)for(let j=-1;j<=1;j++)if(stage!==stages[0]||![17,21].includes(i))coins.push({a,x:x+j*.91,z:a.z,y:1.05+(1-Math.abs(j))*.4});
 if((deep?[3,8,12,16,18,21,24,27,29]:stage.foes).includes(i))enemies.push({a,x,z:a.z});
 });
 arena=pl.at(-1);targets=[[-3,-3],[3,2.8],[3,-2.8]].map(([dx,z])=>({x:arena.x+dx,z}));
 rigMill();
 if(deep&&!world)world=makeWorld(T,pl,coins,enemies,targets);
 if(deep)world.reset(coins,enemies,targets);
 startTrail();respawn();canvas.hidden=deep;root.classList.toggle('valley',!deep);$('chapter').textContent=deep?'III  ·  Sky Citadel':'II  ·  '+stage.name;
 $('task').textContent=deep?'Follow the coins to the guardian':'Reach the sun gate';if(!deep)updateGoal();
 $('pad').hidden=!touch;for(let b of $('pad').querySelectorAll('button'))b.hidden=!deep&&['up','hook'].includes(b.dataset.m);
 const down=$('pad').querySelector('[data-m=down]');$('jump').textContent=water?'Swim':'Jump';$('restartAct').textContent=deep?'Restart act':'Restart level'
 down.textContent=deep?'▼':water?'Dive':'Slam';down.style.fontSize=deep?'21px':'14px';
 if(water)message(touch?'Hold Swim to rise · Dive to sink · Collect air':'Hold Space to rise · S to dive · Collect blue air bubbles',3)
 else if(stage===stages[2])message('Back on land · Jump and hold to glide',2.5)
 else message(deep?(touch?'Use ▲ and ▼ to move in depth':'W/S for depth · A/D to move · Space to jump'):(d.practice?'':d.rank+' in the race!  ')+(touch?'Hold Jump to glide':'A/D to run · Hold Space to glide'),4);
 fx(330,990,.55);
}
let features=[],sparks=[],smashing=false,stars=0,glide=false;
function startTrail(){
 stars=0;features=[];sparks=[];smashing=glide=false;
 if(stage!==stages[0])return;
 for(const i of [1,4,8,12,17,21]){
  const a=pl[i],next=pl[i+1],type=i<8?'flower':i<15?'switch':'ice';
  const x=a.x+.28,edge=a.x+a.w/2,gap=next.x-next.w/2-edge;
  const bridge={i:-1,x:edge+gap/2,w:gap,y:a.y,h:a.y,z:0,slope:(next.y-a.y)/gap};
  features.push({type,a,x,next,bridge,active:false,got:false,stamp:-10,raised:0,starX:type==='flower'?x+2.85:type==='switch'?bridge.x:x})
 }
}
function updateGoal(){
 if(stage!==stages[0]){$('task').textContent=water?'O₂ 16s · Find the surface':'Reach the cliff gate';return}
 $('task').textContent='★ '+stars+'/6  ·  '+(stars===6?'Sun gate bonus ready':'Reach the sun gate')
}
function burst2(x,y,color,n=14){
 for(let i=0;i<n;i++){
  const a=i*2.4,v=2+i%5;
  sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,life:.48,color})
 }
}
function award(f){
 if(f.got)return;
 f.got=true;stars++;data.coins+=5;updateGoal();burst2(p.x,p.y+1,'#ffec67',22);
 fx(660,1620,.38);message(stars===6?'All six stars!  +20 at the gate':'★ '+stars+'/6   ·   +5 coins',1.15)
}
function impact(a){
 const f=features.find(q=>q.a===a&&Math.abs(q.x-p.x)<1.04);
 burst2(p.x,p.y+.2,'#fff4cc',10);
 if(!f||f.active||f.type==='flower'){fx(140,49,.12);return}
 f.active=true;f.stamp=t;
 if(f.type==='ice'){burst2(f.x,a.y+.8,'#95f0ff',25);award(f)}
 else{fx(180,680,.45);message('Bridge unlocked!',1.15)}
}
function animateTrail(dt){
 sparks=sparks.filter(s=>s.life>0);
 for(const s of sparks){s.life-=dt;s.x+=dt*s.vx;s.y+=dt*s.vy;s.vy-=dt*14}
 for(const f of features){
  const b=f.bridge;
  if(f.active&&f.type==='switch'){
   f.raised=Math.min(1,(t-f.stamp)*3.8);
   b.y=(f.a.y+f.next.y)/2-2.6*(1-f.raised)**2;
   if(!f.got&&f.raised>.8&&Math.hypot(p.x-b.x,p.y-b.y-.38)<1.15)award(f)
  }
  if(f.type==='flower'&&!f.got&&t-f.stamp<1.6&&Math.hypot(p.x-f.starX,p.y+.94-f.a.y-5.1)<1.05)award(f)
 }
}

function floorAt(a,x){
 return a.y+(a.slope||0)*clamp(x-a.x,-a.w/2,a.w/2)
}
function respawn(){
 if(water){air=lung;flow=0}
 if(deep){mill.shot=mill.pull=null;mill.next=2.8;mill.hit=-1;mill.step=0}
 smashing=glide=false;
 const a=pl[checkpoint];p={x:a.x-1,z:a.z,y:a.y,v:0,vx:0,vz:0,face:1,ground:a,walk:0};grace=.13;buffer=0;flash=0;shock=-1;cam=p.x;
}
function fall(){respawn();fx(340,70,.3);message('Back at the flag',1)}
function dialog(end=false){
 clear();paused=true;done=end;$('dialog').hidden=false;$('pad').hidden=true;$('info').hidden=true;
 $('tag').textContent=end?(data.practice?'PRACTICE COMPLETE':'ALL THREE ACTS COMPLETE'):$('chapter').textContent;
 $('heading').textContent=end?(!deep?'Gate reached!':'Sky restored!'):'Paused';
 $('details').textContent=end?(data.practice?'':data.rank+' in the race · '+data.time+' · ')+data.coins+' coins collected'+(data.stars!=null?' · '+data.stars+'/6 stars':''):deep?'Swing from turquoise hooks with F or Hook. Ride the ferry, then jump on three gold seals. Dodge the guardian’s shots or deflect them when the target turns gold.':stage.help||'Hold jump to glide. Jump from flowers for extra height. Press S or ↓ in midair to slam switches and ice. All six stars earn 20 bonus coins at the gate.';
 $('keep').textContent=end?'Play again':'Resume';if(end){if(!data.practice)save(null);fx(420,1550,.88)}
}
function leave(){if(renderer.shadowMap)renderer.shadowMap.enabled=false;running=false;root.hidden=true;document.body.classList.remove('journey');home()}
$('leave').onclick=leave;
$('keep').onclick=()=>{if(done){leave();$(data.practice?(deep?'practice':'practice2'):'start').click();return}paused=false;$('dialog').hidden=true;$('pad').hidden=!touch;prev=performance.now()};
$('qPause').onclick=()=>{if(!paused)dialog()};
window.addEventListener('blur',()=>{if(running&&!paused)dialog()});
window.addEventListener('keydown',e=>{
 if(!running)return;
 if(e.code==='KeyC'&&deep&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey)cycleCamera();
 if(e.code==='Escape'&&!e.repeat&&!done){if(paused)$('keep').onclick();else dialog()}
 if(map[e.code]&&!paused){e.preventDefault();if(!e.repeat)press(map[e.code])}
});
window.addEventListener('keyup',e=>{if(map[e.code])keys[map[e.code]]=false});
for(let b of $('pad').querySelectorAll('button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.m)};
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys[b.dataset.m]=false;
}
function tick(dt){
 t+=dt;if(victory>0){victory+=dt;shock=-2;if(victory>1.65)dialog(true);return}notice-=dt;flash=Math.max(0,flash-dt);if(notice<=0)$('info').hidden=true;
 for(let a of pl)if(a.lift)a.y=a.h+.58*Math.sin(t*2+a.i);
 if(water&&!waterTick(dt))return;
 if(deep&&millTick(dt)){cam+=(p.x-cam)*(1-Math.exp(-dt*9));return}
 let dx=+!!keys.right-!!keys.left,dz=deep?+!!keys.down-!!keys.up:0,rate=7.5/Math.max(1,Math.hypot(dx,dz));
 if(deep&&view===3)[dx,dz]=[-dz,dx];
 if(dx)p.face=dx;
 if(smashing)dx=0;
 const s=1-Math.exp(-dt*(water?4.2:p.ground?27:17));p.vx+=(dx*(water?5.5:rate)+flow-p.vx)*s;p.vz+=(dz*rate-p.vz)*s;
 if(p.ground){p.y=floorAt(p.ground,p.x);grace=.12}else grace-=dt;
 if(!deep)animateTrail(dt);
 if(water){
  // Linear drag with a small downward force and swim thrust.
  const thrust=keys.down?-15:keys.jump||keys.up?25.4:0
  p.v+=((thrust-5)/4-p.v)*(1-Math.exp(-dt*4))
  if(buffer>0){fx(250,510,.13);buffer=0}
 }else if(buffer>0&&grace>0){
 const flower=!deep&&features.find(f=>f.type==='flower'&&f.a===p.ground&&Math.abs(p.x-f.x)<.94);
 if(flower){flower.stamp=t;burst2(flower.x,p.y+.25,'#ff86ad');fx(480,1200,.4)}
 p.v=flower?15.7:11.4;p.ground=null;grace=0;buffer=0;fx(270,680,.16)}
 buffer-=dt;
 p.x=clamp(p.x+p.vx*dt,-3,arena.x+arena.w/2-.2);p.z+=p.vz*dt;
 p.walk+=Math.hypot(p.vx,p.vz)*dt*1.65;
 if(deep&&p.ground&&p.walk-mill.step>Math.PI){mill.step=p.walk;fx(p.ground.boat||p.ground.flag?98:207,54,.072,.024,'triangle')}
 const prior=p.ground,old=p.y;
 if(!water)p.v-=26*dt;
 glide=!water&&!deep&&!smashing&&keys.jump&&p.v< -4.9&&!p.ground;
 if(glide)p.v=-4.9;p.y+=p.v*dt;p.ground=null;
 if(water){
  if(p.y>5.6){p.y=5.6;p.v=0}
  if(p.y< -2){p.y=-2;p.v=0}
  for(const a of pl)if(a.flag&&a.i>checkpoint&&p.x>=a.x){
   checkpoint=a.i;fx(560,950,.23);message('Reef checkpoint',1)
  }
 }
 const decks=deep?pl:pl.concat(features.filter(f=>f.type==='switch'&&f.raised>=.99).map(f=>f.bridge));
 for(let a of decks){
  if(p.v>0||(deep?!onDeck(a,p.x,p.z):Math.abs(p.x-a.x)>a.w/2+(a.slope?0:.12)))continue;
  const floor=floorAt(a,p.x);
  const walking=!deep&&prior&&(prior.slope||a.slope)&&Math.abs(old-floor)<.16;
  if(!walking&&(old<floor-.025||p.y>floor))continue;
  if(deep&&!prior&&p.v< -4){
   p.land=t;fx(a.flag||a.boat?118:190,58,.105,.057,'triangle');
   spray(p.x,floor+.035,p.z,0xffefd1)
  }
  p.ground=a;p.y=floor;p.v=0;glide=false;
  if(smashing){impact(a);smashing=false}
  if((a.flag||deep&&a===arena)&&checkpoint<a.i){checkpoint=a.i;
   if(deep&&a===arena){
    view=0;
    $('info').style.cssText='top:auto;bottom:clamp(3%,calc(35vh - 32vw),24%);padding:6px 10px;font-size:clamp(11px,1.7vw,16px);max-width:40%;pointer-events:none';
   }
   fx(640,1250,.4);message('Checkpoint saved',1.4)}
  break
 }
 if(!deep&&smashing){
  const ice=features.find(f=>f.type==='ice'&&!f.active&&Math.abs(p.x-f.x)<.82&&p.y<=f.a.y+1.28&&old>=f.a.y);
  if(ice){impact(ice.a);smashing=false;p.v=-10}
 }
 if(p.y< -4){fall();return}
 for(let q of coins)if(!q.got&&Math.hypot(p.x-q.x,p.y+.7-q.a.y-q.y,p.z-q.z)<1.08){
  if(deep)spray(q.x,q.a.y+q.y,q.z,0xffce38);
  q.got=true;data.coins++;fx(800,1260)
 }
 for(let e of enemies){
  if(water){
   e.y=e.a.y+1.55+.86*Math.sin(t*1.9+e.a.i)
   if(Math.hypot(p.x-e.x,p.y+.82-e.y)<1.03){fall();message('Urchin sting · Back at the flag',1);return}
   continue
  }
  const crossing=!deep&&features.some(f=>f.active&&f.type==='switch'&&f.next===e.a);
  e.x=e.a.x+(crossing?.64:0)+Math.sin(t*2+e.a.i)*(crossing?.48:1.1);
  if(e.dead||Math.hypot(p.x-e.x,p.z-e.z)>.78||p.y>e.a.y+1.02||p.y<e.a.y-.25)continue;
  if(p.v<0&&old>e.a.y+.56){e.dead=true;if(!deep){smashing=false;glide=false;burst2(e.x,e.a.y+.55,'#ffd049')}p.v=10;data.coins+=3;fx(190,910,.25);message('Bounce!  +3 coins',.8)}else{fall();return}
 }
 if(!deep)for(const f of features)if(!f.hint&&p.x>=f.x-5.2&&p.x<f.x+1){
  f.hint=true;message(f.type==='flower'?'Jump from the flower to reach the star':(touch?'Tap Slam':'Press S or ↓')+' in midair over the '+(f.type==='ice'?'ice':'switch'),2)
 }
 cam+=(p.x-cam)*(1-Math.exp(-dt*7));
 if(!deep&&p.x>=arena.x&&(water?p.y>=arena.y:p.ground===arena)){advanceTrail();return}
 if(deep&&checkpoint===arena.i){
  modeTime+=dt;
  if(shock<0){shock=0;if(!mill.duel)message('Jump onto the gold seals. Leap over red waves!',3)}
  fight(dt);if(victory)return;
  if(mill.hit<0||t-mill.hit>1.65)shock+=dt*(mill.duel?9-mill.hp*.7:3.7+turns*.75);if(shock>15)shock=0;
  const dist=Math.hypot(p.x-arena.x,p.z+5);
  if(flash<=0&&Math.abs(dist-shock)<.26&&p.y<arena.y+.45)hitGuardian();
  if(mill.duel){
   $('task').textContent='Guardian '+ '◆'.repeat(mill.hp)+' · You '+'♥'.repeat(mill.armor);
   if(mill.shot&&!mill.shot.back&&mill.shot.age>=.74)message(touch?'DEFLECT NOW!':'F · DEFLECT NOW!',.08);
   return
  }
  for(let q of targets)if(!q.lit&&p.ground===arena&&Math.hypot(p.x-q.x,p.z-q.z)<1.22&&old>arena.y+.001){
   q.lit=true;turns++;spray(q.x,arena.y+.1,q.z,0x42ffcb);fx(330,1450,.48);message('Seal awakened!',1);
  }
  $('task').textContent='Jump onto gold seals · '+turns+'/3';
  if(turns===3){mill.duel=true;mill.shot=null;mill.next=3;shock=0;mill.hit=t;flash=2;
   message(touch?'Shield broken! Tap Deflect on gold':'Shield broken! Press F on gold',2.9);fx(140,960,.65)}
 }
}
function loop(now){
 if(!running)return;
 let dt=Math.max(0,Math.min(.08,(now-prev)/1000));prev=now;
 if(!paused){
  simulate(dt,h=>{const before=data;tick(h);return !paused&&before===data})
  $('bank').textContent='●  '+data.coins;
  if(deep)world.draw(renderer,p,t,cam,shock,flash,pl,victory,view,mill);else paint();
 }
 
}
function paint(){
 const w=innerWidth,h=innerHeight,d=Math.min(1.6,devicePixelRatio);
 if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){canvas.width=w*d;canvas.height=h*d}
 c.setTransform(d,0,0,d,0,0);c.fillStyle='#92cfee';c.fillRect(0,0,w,h);
 const first=(pl[7].x+pl[8].x)/2,last=(pl[14].x+pl[15].x)/2;
 function fade(at){const f=clamp((cam-at+5)/10,0,1);return f*f*(3-2*f)}
 const original=stage===stages[0],desert=original?fade(first):0,ice=original?fade(last):0,sand=desert-ice;
 const current=cam<first?0:cam<last?1:2;
 if(original&&zone!==current){zone=current;$('chapter').textContent='II  ·  '+regions[zone]}
 function landscape(index,start,end,opacity){
  const image=landscapes[index];if(!image.naturalWidth||!opacity)return;
  const k=Math.max(w/image.naturalWidth*1.16,h/image.naturalHeight);
  const progress=clamp((cam-start)/(end-start),0,1);
  c.globalAlpha=opacity;
  c.drawImage(image,(w-k*image.naturalWidth)*progress,(h-k*image.naturalHeight)*.44,k*image.naturalWidth,k*image.naturalHeight);
  c.globalAlpha=1;
 }
 if(!water&&(desert<1||!landscapes[1].naturalWidth))landscape(0,-4,original?first+6:arena.x,1);
 if(ice<1||!landscapes[2].naturalWidth)landscape(1,first-6,last+6,desert);
 landscape(2,last-6,arena.x,ice);
 const u=Math.min(h/11.8,w/12),scroll=cam-w/u*.31,baseline=water?h*.5+u*2.3:h*.62+u*(p.y-Math.max(0,p.v)*.02)*.48+u*(p.ground?p.y:p.y-1)*.22;
 c.translate(-scroll*u,baseline);c.scale(u,u);
 function oval(x,y,a,b,col,angle=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,angle,0,6.284);c.fill()}
 function line(x,y,X,Y,width,color){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function poly(points,color){c.fillStyle=color;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fill()}
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function ruin(a,x,b,y){
  const n=Math.ceil(a.w/.96);
  for(let j=0;j<4;j++){
   const inset=j<2?0:(j-1)*.42,step=(a.w-2*inset)/(n-j%2);
   for(let i=0;i<n-j%2;i++){
    const X=x+inset+i*step,Y=y+.33+j*.46;
    rect(X,Y,step,.47,'#713c37');
    rect(X+.02,Y,step-.045,.43,['#d5894a','#bc6138','#914938','#773e39'][j]);
    rect(X+.02,Y,step-.045,.055,'#fbb776');
    if(!j){let mid=X+step/2;poly([[mid,Y+.04],[mid+.18,Y+.2],[mid,Y+.37],[mid-.18,Y+.2]],'#834435');oval(mid,Y+.2,.078,.078,'#49ccc1')}
   }
  }
  rect(x,y,a.w,.34,'#8a4338');rect(x,y+.045,a.w,.2,'#f3a34c');
  line(x+.05,y+.03,b-.05,y+.03,.133,'#ffe396');
  for(let i=0;i<9;i++){let X=x+.21+i*(a.w-.42)/8;oval(X,y+.01,.19,.042+.045*Math.abs(Math.sin(i+a.i)),'#ffe396')}
  if(!a.flag&&a.i%2===0){
   const X=b-.38;
   line(X,y,X,y-.73,.16,'#376a50');line(X,y-.42,X+.25,y-.46,.11,'#376a50');line(X+.25,y-.46,X+.25,y-.66,.11,'#376a50');
   line(X-.03,y,X-.03,y-.7,.042,'#8db85e');oval(X,y-.818,.09,.075,'#ef6042')
  }
 }
 function snowfield(a,x,b,y){
  const g=c.createLinearGradient(0,y,0,y+2.6);g.addColorStop(0,'#83dbff');g.addColorStop(.4,'#447ba6');g.addColorStop(1,'#2d3c64');
  poly([[x,y],[b,y],[b-.15,y+1.18],[b-.92,y+1.3],[a.x-.3,y+2.57],[x+.5,y+1.42]],g);
  for(let i=0;i<12;i++){
   let X=x+.12+(a.w-.24)*i/11,len=.5+Math.pow(Math.sin(a.i*2+i*1.2),4)*1.26;
   poly([[X-.13,y+.18],[X+.13,y+.18],[X,y+len]],'#87cdea');
   poly([[X-.13,y+.18],[X-.01,y+.18],[X,y+len]],'#d5f9ff')
  }
  line(x+.13,y+.22,b-.13,y+.22,.47,'#aedcf6');
  line(x+.14,y+.09,b-.14,y+.09,.35,'#f9ffff');
  for(let i=0;i<13;i++)oval(x+.14+(a.w-.28)*i/12,y+.085,.229,.14+.094*Math.cos(a.i+i*2),'#f9ffff');
  if(a.i%2&&!a.flag){
   const X=x+.38;
   rect(X-.05,y-.6,.1,.6,'#533f43');
   for(let j=0;j<3;j++){
    const Y=y-.15-.29*j,R=.46-.1*j;
    poly([[X-R,Y],[X,Y-.62],[X+R,Y]],'#285674');poly([[X-R,Y-.1],[X,Y-.7],[X+R,Y-.1],[X,Y-.23]],'#ebfbff')
   }
  }
 }
 function snowfall(n,near){
  const H=h/u,W=w/u;
  c.globalAlpha=ice*(near?.87:.63);
  for(let j=0;j<n;j++){
   const size=(near?.064:.036)*(1+.45*Math.sin(j*6.76));
   const px=((j*27.73+t*(near?1.16:.58)+Math.sin(t*1.38+j)*.56-scroll*(near?.8:.26))%W+W)%W;
   const py=(j*7.21+t*((near?2.34:1.35)+.52*Math.sin(j*8.2)))%H;
   oval(scroll+px,py-baseline/u,size,size,'#fff')
  }
  c.globalAlpha=1
 }
 // Paint in world units so effects track the same camera as collision objects.
 const top=-baseline/u,W=w/u,H=h/u
 if(water){
  const sea=c.createLinearGradient(0,top,0,top+H)
  sea.addColorStop(0,'#99ffec');sea.addColorStop(.25,'#18b6c4');sea.addColorStop(.64,'#086090');sea.addColorStop(1,'#102345')
  rect(scroll,top,W,H,sea)
  for(let i=0;i<12;i++){
   const x=scroll+((i*5.37-scroll*.11)%(W+9)+W+9)%(W+9)-2+.45*Math.sin(t*.5+i)
   poly([[x,top],[x+.65,top],[x-2,top+H],[x-6,top+H]],'#cdffed12')
  }
  for(let j=0;j<2;j++)for(let i=0;i<36;i++){
   const x=scroll+((i*2.51-scroll*(.25+.22*j))%(W+6)+W+6)%(W+6)-3
   oval(x,top+H+1,1.8,1.8+H*(.24-.12*j)*(.7+.5*Math.sin(i*33)),j?'#0e284c':'#123d6590')
  }
  for(let i=0;i<55;i++){
   const x=scroll+(i*7.87+t*.19+Math.sin(i+t)*.12)%W,y=top+H-(i*3.12+t*(.42+i%4*.16))%H
   oval(x,y,.05,.055,'#b6fbff70');oval(x,y,.034,.035,'#03789180')
  }
  for(let i=0;i<10;i++){
   const x=scroll+(t*1.17+i*.92)%(W+3)-1,y=top+H*.34+.74*Math.sin(i*7+t)
   oval(x,y,.34,.12,'#03486d85');poly([[x-.25,y],[x-.48,y-.17],[x-.48,y+.16]],'#03486d85')
  }
  for(const v of vents){
   const y=-v.y,r=.64+.05*Math.sin(t*4)
   c.shadowColor='#49fcff';c.shadowBlur=16
   oval(v.x,y,r,r,'#a5ffff');c.shadowBlur=0;oval(v.x,y,r-.06,r-.06,'#1185bf')
   oval(v.x-.25,y-.32,.17,.075,'#eeffff',-.48)
   c.save();c.fillStyle='white';c.font='bold .46px Arial';c.textAlign='center';c.fillText('O₂',v.x,y+.17);c.restore()
   for(let j=0;j<5;j++)oval(v.x+.19*Math.cos(t*2+j),y+2-(t+j*.4)%2,.074,.074,'#beffff88')
  }
 }else if(!original){
  const sunset=c.createLinearGradient(0,top,0,top+H)
  sunset.addColorStop(0,'#733e9aa8');sunset.addColorStop(.43,'#ffaf5785');sunset.addColorStop(1,'#8b386d91')
  rect(scroll,top,W,H,sunset)
  c.shadowColor='#ffd873';c.shadowBlur=45;oval(scroll+W*.78,top+H*.3,1.22,1.22,'#fff3bc');c.shadowBlur=0
  for(let i=Math.floor(scroll*.42/9)-1;i*9-scroll*.42<W+3;i++){
   const x=scroll+i*9-scroll*.42,y=top+H*(.46+.08*Math.sin(i*12))
   const shade='#593456ab'
   poly([[x-.18,y],[x+.18,y],[x+.52,top+H],[x-.52,top+H]],shade)
   for(let j=0;j<4;j++){
    const a=j*1.571+t*.48+i
    line(x,y,x+1.78*Math.cos(a),y+1.78*Math.sin(a),.075,shade)
    line(x+.78*Math.cos(a),y+.78*Math.sin(a),x+1.7*Math.cos(a),y+1.7*Math.sin(a),.21,'#824451ca')
   }
   oval(x,y,.18,.18,'#ffd594')
  }
 }
 function reef(a,x,b,y){
  const rock=c.createLinearGradient(0,y,0,y+3)
  rock.addColorStop(0,'#216675');rock.addColorStop(1,'#132549')
  poly([[x,y],[b,y],[b-.28,y+1],[b-.76,y+1.55],[a.x,y+2.2],[x+.32,y+1.5]],rock)
  line(x+.1,y+.1,b-.1,y+.1,.27,'#39bdab');line(x,y,b,y,.09,'#acffe2')
  for(let j=0;j<8;j++){
   const X=x+.27+j*(a.w-.54)/7,s=Math.sin(a.x+j*2)
   oval(X,y+.55+.18*s,.16,.23,'#153c5a')
   if(j%3===0){
    const col=j?'#ff9375':'#ff6388'
    for(let k=-1;k<2;k++)line(X,y,X+k*.18,y-.42-.19*s+.08*k*k,.087,col)
   }else line(X,y,X+.11*Math.sin(t+j),y-.19-.1*s,.08,'#45ded0')
  }
  if(a.current)for(let j=0;j<5;j++){
   const dir=Math.sign(a.current),x=a.x+dir*((t+j*.8)%4-2),y=-a.y-2.6
   for(let k of [-1,1])line(x,y,x-.26*dir,y+k*.19,.073,'#bafcffb8')
  }
 }

 if(ice>0)snowfall(185,false);
 if(sand>0){
  c.globalAlpha=.45*sand;
  for(let j=0;j<60;j++){
   let X=scroll+(j*4.83+t*(3.7+Math.cos(j)))%(w/u);
   oval(X,-baseline/u+(j*2.3)%(h/u)+.18*Math.sin(j+t*2),j%5?.068:.57,.019,'#ffe5a0',-.09)
  }
  c.globalAlpha=1
 }
 for(let a of pl){
  if(a.x<scroll-5||a.x>scroll+w/u+5)continue;
  let x=a.x-a.w/2,y=-a.y,b=x+a.w;
  if(water)reef(a,x,b,y);
  else if(original&&a.i>=15)snowfield(a,x,b,y);
  else if(a.i>=8&&(original||a.i%3===1))ruin(a,x,b,y);
  else {
  const g=c.createLinearGradient(0,y,0,y+3);g.addColorStop(0,'#a97b4c');g.addColorStop(1,'#3b3947');
  poly([[x,y],[b,y],[b-.18,y+1.05],[b-.75,y+1.58],[a.x+.35,y+2.5],[x+.7,y+1.75],[x+.12,y+.9]],g);
  for(let i=0;i<13;i++){
   let X=x+.18+i*(a.w-.36)/12,f=Math.sin(i*37+a.i);
   oval(X,y+.55,.24,.33+f*.18,'#425f3a');
   if(i%4===0)line(X,y+.3,X+.1,y+1.27+f*.44,.055,'#498648');
  }
  line(x+.1,y+.18,b-.1,y+.18,.43,'#508436');line(x+.06,y+.04,b-.06,y+.04,.17,'#bad84e');
  for(let i=0;i<a.w*10;i++){
   const X=x+i*.1,v=Math.sin(i*73+a.x*8);
   line(X,y,X+v*.08,y-.11-v*.1,.05,i%2?'#96bd39':'#679737');
   if(i%6===1)oval(X,y-.21-v*.1,.065,.065,i%3===1&&v>0?'#ffefa3':'#fff8e8')
  }
  }
  if(a.flag){
   line(x+.7,y,x+.7,y-2,.07,'#623d33');poly([[x+.7,y-2],[x+1.73,y-1.75+.1*Math.sin(t*5)],[x+.7,y-1.41]],checkpoint>=a.i?'#16aaa0':'#f86063')
  }
  if(a===arena&&water){
   poly([[a.x-2,top],[a.x+2,top],[a.x+1,y],[a.x-1,y]],'#c9fff566')
   for(let j=0;j<3;j++){
    const Y=y-.45-(j+t*1.4)%2.6
    for(const side of [-1,1])line(a.x+side*.49,Y,a.x,Y-.35,.12,'#fcffd3')
   }
   for(let j=0;j<12;j++)oval(a.x+.86*Math.sin(j*27),y-(j*.43+t*1.5)%4,.069,.069,'#efffff')
  }else if(a===arena){
   c.shadowColor='#ffe58b';c.shadowBlur=27;oval(a.x,y-1.58,1.23,1.93,'#ffe49b');oval(a.x,y-1.58,1.02,1.71,'#fffce4');c.shadowBlur=0;
   for(let side of [-1,1])line(a.x+side*1.3,y,a.x+side*1.3,y-3.25,.24,'#944430');
   line(a.x-1.68,y-3.23,a.x+1.68,y-3.23,.29,'#383746')
  }
 }
 function star(x,y,r){
  const pts=[];
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5-Math.PI*.5,R=(i%2?.5:1)*r;
   pts.push([x+Math.cos(a)*R,y+Math.sin(a)*R])
  }
  c.save();c.shadowColor='#ffca1b';c.shadowBlur=10;
  poly(pts,'#ac5521');c.shadowBlur=0;
  poly(pts.map(([X,Y])=>[x+(X-x)*.78,y+(Y-y)*.78]),'#ffe652');oval(x-.06,y-.1,.065,.078,'#fffde3');c.restore()
 }
 for(const f of features){
  if(Math.abs(f.x-cam)>w/u+7)continue;
  const x=f.x,y=-f.a.y,b=f.bridge,age=t-f.stamp;
  if(f.type==='flower'){
   const Y=y-.33+.15*Math.sin(age*26)*Math.exp(-age*6);
   for(let j of [-1,1])oval(x+j*.37,y-.13,.38,.14,'#2e7851',-j*.31);
   for(let j=0;j<9;j++){let a=j*6.28/9;oval(x+.53*Math.cos(a),Y+.19*Math.sin(a),.235,.147,j%2?'#fd4787':'#ff91a6',a*.35)}
   oval(x,Y,.4,.187,'#87214a');oval(x,Y-.075,.37,.17,'#ffd451');
   if(!f.got){
    star(f.starX,y-5.1+.09*Math.cos(t*4),.51);
    for(let i=0;i<6;i++){const k=((i/6+t*.57)%1);oval(x+k*2.7,y-.6-4.45*(1-(1-k)**2),.055,.055,'#fff4a0')}
   }
  }else if(f.type==='switch'){
   if(f.active){
    c.save();c.translate(b.x,-b.y);c.transform(1,-b.slope,0,1,0,0);c.translate(-b.x,b.y);
    rect(b.x-b.w/2,-b.y,b.w,.39,'#70412c');
    for(let i=0;i<7;i++)rect(b.x-b.w/2+i*b.w/7,-b.y,b.w/7-.026,.25,'#f7cc76');
    line(b.x-b.w/2,-b.y+.29,b.x+b.w/2,-b.y+.29,.06,'#5bffdb');
    c.restore();
    if(!f.got)star(b.x,-b.y-1.09+.09*Math.sin(t*4),.47)
   }
   rect(x-.76,y-.23,1.52,.28,'#5c3627');
   rect(x-.62,y-(f.active?.24:.48),1.24,f.active?.09:.32,f.active?'#13fad1':'#f55b31');
   line(x-.6,y-(f.active?.24:.48),x+.6,y-(f.active?.24:.48),.07,'#fff5b0')
  }else if(!f.active){
   rect(x-.61,y-1.28,1.22,1.28,'#54c5eae8');
   star(x,y-.64,.5);
   poly([[x-.61,y],[x-.61,y-1.28],[x+.61,y-1.28]],'#ebffff55');
   for(let j of [-1,1]){
    line(x+j*.61,y-1.28,x+j*.61,y,.067,'#287aa8');
    line(x+j*.6,y-1.24,x+j*.27,y-.84,.055,'white')
   }
   line(x-.61,y-1.25,x+.61,y-1.25,.09,'#fff')
  }
  if(!f.active&&f.type!=='flower'){
   const Y=y-2.4+.13*Math.sin(t*6);
   for(let j of [-1,1])line(x+.24*j,Y,x,Y+.23,.096,'#203348')
  }
 }
 for(let s of sparks)if(s.life>0)oval(s.x,-s.y,s.life*.29,s.life*.145,s.color,s.life*11);
 if(smashing)for(let side of [-1,1])line(p.x+side*.47,-p.y-.38,p.x+side*.4,-p.y-2.45,.071,'#fff4a5');
 if(glide){
  for(let j of [-1,1])line(p.x,-p.y-1.16,p.x+j*.79,-p.y-2.08,.04,'#403449');
  for(let j=-2;j<=2;j++)oval(p.x+j*.41,-p.y-2.18+j*j*.044,.34,.245,j%2?'#fff7d3':'#e84156')
 }

 for(let q of coins)if(!q.got&&Math.abs(q.x-cam)<w/u+3){
  let y=-q.a.y-q.y+.09*Math.sin(t*4+q.x),s=.28*(.36+.64*Math.abs(Math.cos(t*3+q.x)));
  oval(q.x,y,s+.045,.36,'#763c16');oval(q.x,y,s,.32,'#ffdc40');oval(q.x,y,s*.6,.22,'#f49a21');oval(q.x-.04,y-.11,.056,.126,'#fffec1',.38)
 }
 for(let e of enemies)if(!e.dead){
  if(water){
   const x=e.x,y=-(e.y??e.a.y+1.55)
   for(let i=0;i<14;i++){let a=i*.449+t*.6;line(x,y,x+.76*Math.cos(a),y+.76*Math.sin(a),.095,'#ff5577')}
   oval(x,y,.51,.51,'#481842');oval(x-.09,y-.09,.37,.34,'#912d60')
   for(const s of [-1,1])oval(x+s*.17,y,.082,.11,'#fff192')
   continue
  }
  let y=-e.a.y-.41,x=e.x;oval(x,y,.53,.43,e.a.i>=15?'#1a486a':e.a.i>=8?'#753328':'#433654');
  for(let s of [-1,1]){oval(x+s*.36,y-.31,.12,.25,'#503c62',s*.62);oval(x+s*.19,y-.04,.09,.12,'#ffdb79')}
 }
 c.save();c.translate(p.x,-p.y);c.scale(p.face,1);
 if(water)c.rotate(.26*Math.abs(p.vx)/5)
 const swing=water?.27*Math.sin(9*t):p.ground?Math.sin(p.walk)*.21:.27;
 for(let f of [-1,1])line(0,-.53,f*swing,-.12,.21,'#2e3040');
 poly([[-.25,-1.12],[-1.01,-1.25+.14*Math.sin(t*9)],[-.84,-.98],[-1.05,-.87],[-.1,-.77]],'#be3e31');
 oval(0,-.74,.36,.43,'#164956');oval(.02,-.78,.31,.37,'#32978c');
 oval(-.04,-1.3,.46,.48,'#332737');oval(.1,-1.32,.37,.36,'#ffd8aa');oval(.29,-1.31,.045,.077,'#322635');
 oval(-.07,-1.55,.46,.19,'#443044',-.17);oval(-.08,-1.68,.46,.24,'#df4140');oval(-.03,-1.59,.54,.074,'#ff6660');
 line(-.25,-1.04,.24,-1.04,.16,'#ef493d');oval(-.31,-.74,.16,.24,'#bb713f');
 if(water){
  oval(.19,-1.33,.35,.22,'#0e374a');oval(.22,-1.35,.28,.15,'#8debf3')
 }
 c.restore();if(water)return
 c.globalAlpha=1-desert;
 for(let j=0;j<32;j++)oval(scroll+(j*7.37+t*.48)%(w/u),-baseline/u+(j*4.23+t*.41)%(h/u),.09,.042,'#ffe0ce',j+t);
 c.globalAlpha=1;if(ice>0)snowfall(85,true)
}
return {begin}
}
function onDeck(a,x,z){
 const dx=Math.abs(x-a.x)/(a.w/2+.13),dz=Math.abs(z-a.z)/(a.depth/2+.13);
 return a.boat||a.flag||a.depth>6?Math.max(dx,dz)<1:dx*dx+dz*dz<1
}
function makeWorld(T,pl,coins,enemies,targets){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.15,155);
 const sky=new T.TextureLoader().load(assets['mill.webp']);sky.colorSpace=T.SRGBColorSpace;
 const mist=new T.Color(0xc9dfda);scene.background=mist;scene.fog=new T.FogExp2(0xffe6bd,.019);
 const sun=new T.DirectionalLight(0xffe2ad,2.6);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:.5,far:58});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.normalBias=.027;sun.shadow.bias=-.00035;
 scene.add(sun,sun.target,new T.HemisphereLight(0xd9edff,0xa47558,1.65));
 const rim=new T.DirectionalLight(0xffedba,1.6);rim.position.set(5,6,-9);scene.add(rim);
 let seed=394;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 const gold=0xe4a341,bright=0xffce4e,ink=0x192d32,green=0x087563,deep=0x074a43,oak=0x914828,wood=0x502e23,red=0xde3729,ivory=0xffedbd;
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,12),tube=new T.CylinderGeometry(1,1,1,40),peg=new T.CylinderGeometry(1,1,1,8),leaf=new T.IcosahedronGeometry(1,0);
 const pat=document.createElement('canvas');pat.width=pat.height=256;
 const ctx=pat.getContext('2d');ctx.fillStyle='#eee9da';ctx.fillRect(0,0,256,256);
 for(let i=0;i<5900;i++){ctx.fillStyle=i%2?'#3221101c':'#ffffff4d';ctx.fillRect(256*rnd(),256*rnd(),rnd()*2,rnd()*5)}
 for(let i=0;i<110;i++){ctx.fillStyle='#35230c12';ctx.fillRect(256*rnd(),256*rnd(),rnd()*3,rnd()*70)}
 const grain=new T.CanvasTexture(pat);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,2);
 const mats={};
 function material(col){
  const metal=[green,deep,ink,gold,bright].includes(col);
  return mats[col]??=new T.MeshStandardMaterial({color:col,roughness:metal?.39:.78,metalness:metal?.35:.02,map:metal||col===oak||col===wood?grain:null,bumpMap:metal?grain:null,bumpScale:.018})
 }
 function group(parent=scene,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function m(g,geo,col,x,y,z,w=1,h=1,d=1){let b=new T.Mesh(geo,material(col));b.scale.set(w,h,d);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;g.add(b);return b}
 function box(g,col,...a){return m(g,cube,col,...a)}
 function orb(g,col,...a){return m(g,ball,col,...a)}
 function cyl(g,col,x,y,z,r,h,d=r){return m(g,tube,col,x,y,z,r,h,d)}
 function ring(g,col,x,y,z,r,s){return m(g,new T.TorusGeometry(r,s,8,48),col,x,y,z)}
 function beam(g,col,a,b,w){const v=new T.Vector3(...a),u=new T.Vector3(...b),dir=u.clone().sub(v),mid=v.lerp(u,.5);let bar=box(g,col,mid.x,mid.y,mid.z,w,dir.length(),w);bar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return bar}
 // Batch the repeated details in local space, including moving assemblies.
 function pack(g,cast=false){
  const sets=new Map();
  for(const o of [...g.children])if(o.isMesh){
   const key=o.geometry.id+' '+o.material.id;if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)
  }
  for(const arr of sets.values()){
   if(arr.length<2){arr[0].castShadow=cast;continue}
   const item=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length);
   arr.forEach((o,i)=>{o.updateMatrix();item.setMatrixAt(i,o.matrix);g.remove(o)});
   item.castShadow=cast;item.receiveShadow=true;g.add(item)
  }
 }
 const arena=pl.at(-1),platforms=[],wheels=[],sets=[];
 function rivets(g,y,r,d,n){for(let j=0;j<n;j++){
  const a=j*6.283/n;m(g,peg,gold,Math.cos(a)*r,y,Math.sin(a)*d,.067,.065,.067)
 }}
 for(const a of pl){
  const g=group(),w=a.w/2,d=a.depth/2;platforms.push(g);
  if(a.boat){
   for(let i=0;i<12;i++)box(g,i%2?oak:0xd18a52,0,-.12,-d+(i+.5)*a.depth/12,a.w,.24,a.depth/12-.02);
   box(g,deep,0,-.5,0,a.w,.58,a.depth);
   for(const side of [-1,1]){
    box(g,gold,0,-.31,d*side,a.w,.1,.07);
    for(const end of [-1,1]){
     const X=(w-.18)*end,Z=(d-.15)*side;
     cyl(g,ink,X,.15,Z,.112,.81);cyl(g,gold,X,.56,Z,.14,.1);
     orb(g,0x75ffff,X,.68,Z,.1,.12,.1)
    }
    box(g,wood,0,.45,(d-.15)*side,a.w,.079,.08);
    cyl(g,green,side*.95,-1.05,0,.51,4.7).rotation.x=Math.PI/2;
   }
  }else if(a.flag||a===arena){
   box(g,wood,0,-.54,0,a.w,1,a.depth);
   const n=Math.ceil(a.w/.5);
   for(let i=0;i<n;i++){
    const x=-w+(i+.5)*a.w/n;
    box(g,[0xc57642,0xb56939,0xc9834b][i%3],x,-.086,0,a.w/n-.023,.17,a.depth);
    for(let side of [-1,1])m(g,peg,ink,x,.002,side*(d-.21),.036,.02,.036)
   }
   for(let side of [-1,1]){
    box(g,green,0,-.43,d*side,a.w,.5,.11);box(g,gold,0,-.24,d*side,a.w,.04,.15);
    for(let j of [-1,1]){cyl(g,wood,(w-.37)*j,-6,(d-.39)*side,.32,12);cyl(g,gold,(w-.37)*j,-1.2,(d-.39)*side,.36,.18)}
    beam(g,oak,[-w+.4,-3,d*side],[w-.4,-.73,d*side],.18)
   }
   if(a.flag){
    cyl(g,gold,-w+.54,1.35,-1.83,.053,2.7);orb(g,bright,-w+.54,2.73,-1.83,.12,.12,.12);
    box(g,red,-w+1.09,2.23,-1.83,1.1,.65,.055);box(g,ivory,-w+1.09,2.23,-1.79,.29,.29,.06).rotation.z=.785;
    for(let j=0;j<2;j++){let x=-w+.53+j*.81;box(g,oak,x,.41,-1,.8,.82,.8);for(let f of [-1,1])box(g,wood,x,.42,-.57,.94,.088,.05).rotation.z=f*.76}
   }
  }else{
   const color=a.lift?0xb84d22:green;
   cyl(g,color,0,-6,0,w*.77,11.2,d*.77);
   for(let [h,r,s,col] of [[-.43,1,.76,color],[-.78,.96,.1,ink],[-.875,.88,.1,gold],[-1.57,.8,.22,deep],[-1.45,.81,.055,gold],[-1.7,.81,.055,gold],[-.07,.99,.125,color],[-.03,.79,.065,gold],[-.018,.755,.044,ink]])cyl(g,col,0,h,0,w*r,s,d*r);
   rivets(g,.013,w*.892,d*.892,22);
   for(let j=-8;j<=8;j++){let v=j/9;box(g,0x3d5352,v*w*.72,.006,0,.071,.035,1.45*d*Math.sqrt(1-v*v))}
   for(let j=0;j<16;j++){let v=j*Math.PI/8;orb(g,gold,w*Math.sin(v),-.41,d*Math.cos(v),.06,.06,.06)}
   const z=d*.79;
   cyl(g,ink,0,-2.43,z,.32,.4).rotation.x=Math.PI/2;
   ring(g,red,0,-2.43,z+.28,.41,.055);
   for(let k=0;k<3;k++)box(g,red,0,-2.43,z+.28,.8,.055,.05).rotation.z=k*1.047;
   orb(g,gold,0,-2.43,z+.33,.115,.115,.08)
  }
  pack(g,true)
 }
 // The working mill race behind the route.
 for(let i=0;i<7;i++){
  const x=6+i*16.7,z=-11-(i%3)*3,base=-1.1+i*.5;
  let g=group(scene,x,base,z);sets.push(g);
  if(i%3!==1){
   const wheel=group(g,0,0,0);wheels.push(wheel);wheel.rotation.y=i%2?.38:-.32;
   for(let side of [-1,1]){
    for(let j=0;j<2;j++)ring(wheel,j?ink:oak,0,0,.64*side,4.96+j*.22,j?.087:.24);
    for(let j=0;j<12;j++){
     let a=j*Math.PI/6;
     box(wheel,wood,2.6*Math.sin(a),2.6*Math.cos(a),side*.63,.26,5,.24).rotation.z=-a;
     orb(wheel,gold,4.95*Math.sin(a),4.95*Math.cos(a),side*.89,.11,.11,.09)
    }
   }
   for(let j=0;j<32;j++){let a=j*Math.PI/16;box(wheel,oak,5.24*Math.sin(a),5.24*Math.cos(a),0,.67,.66,1.58).rotation.z=-a}
   cyl(wheel,ink,0,0,0,.8,2.48).rotation.x=1.57;cyl(wheel,gold,0,0,1.28,.56,.22).rotation.x=1.57;
   pack(wheel);
  }else{
   for(let j=-1;j<=1;j+=2){box(g,wood,j*3,-2,0,.4,15,.4);beam(g,oak,[3*j,2,0],[j,5,0],.34)}
   box(g,wood,0,5.3,0,9,.48,.56);box(g,ink,0,2.91,0,.054,4.76,.054);
   box(g,oak,0,0,0,1.85,1.85,1.85);
   for(let j of [-1,1])box(g,gold,0,0,.94,2.38,.12,.06).rotation.z=j*.78
  }
  for(let j of [-1,1]){
   box(g,wood,6*j,-4,1,.54,11,.55);box(g,gold,6*j,1,1,.62,.18,.62);
   box(g,oak,0,-2+j*.35,1,16.8,.3,.48);
   beam(g,wood,[j*6,-5,1],[j*3,-2,1],.26);
  }
  pack(g)
 }
 const water=new T.Mesh(new T.PlaneGeometry(180,45),new T.ShaderMaterial({
  uniforms:{time:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v;uniform float time;
  void main(){float p=sin(v.y*8.+time*1.7+sin(v.x*1.4+time)*1.8)+.5*cos(v.y*19.-time*2.+v.x*2.)+.35*sin(v.x*4.+v.y*33.+time*2.);
  vec3 col=mix(vec3(.027,.18,.19),vec3(.17,.5,.48),.45+.22*p);
  col+=vec3(.75,.64,.37)*smoothstep(1.12,1.8,p);gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  }`}));
 water.rotation.x=-Math.PI/2;water.position.set(48,-5.7,-3);scene.add(water);
 for(let i=0;i<12;i++){
  let g=group(scene,i*9-3,-5.6,-6.3-rnd()*3);sets.push(g);
  const h=4+rnd()*5;
  cyl(g,wood,0,h*.5,0,.23,h);
  for(let j=0;j<7;j++){
   let x=rnd()*4-2,y=h+rnd()*2-1,z=rnd()*2-1;
   beam(g,wood,[0,h*.6,0],[x,y,z],.13);
   for(let k=0;k<18;k++){
    let f=rnd(),v=.33+rnd()*.88;
    m(g,leaf,[0x3a592e,0x627a2d,0x98ad44,0xd2cb58][Math.floor(f*4)],x+2*rnd()-1,y+f*1.45,z+rnd(),v,v*.64,v*.81).rotation.y=rnd()*6
   }
  }
  pack(g)
 }
 const dustPos=[];for(let i=0;i<480;i++)dustPos.push(rnd()*112-5,rnd()*14-5,rnd()*12-7);
 const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.Float32BufferAttribute(dustPos,3));
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xffe88d,size:.055,transparent:true,opacity:.74,depthWrite:false}));scene.add(dust);
 const hero=group(),legs=[],arms=[],face=group(hero,0,1.37,0);
 const shield=new T.Mesh(new T.IcosahedronGeometry(1.32,1),new T.MeshBasicMaterial({color:0x57ffed,wireframe:true,transparent:true,opacity:.38,depthWrite:false}));scene.add(shield);
 const skin=0xffb482,hair=0x4b281c,cloth=0x008681,leather=0x613327;
 orb(hero,cloth,0,.795,0,.362,.434,.302);
 cyl(hero,leather,0,.668,0,.352,.115,.308);box(hero,gold,0,.67,.309,.13,.1,.04);
 box(hero,oak,0,.819,-.32,.51,.57,.28);box(hero,leather,0,.9,-.46,.52,.135,.08);
 orb(face,hair,0,.013,-.079,.46,.451,.397);orb(face,skin,0,-.05,.119,.42,.369,.354);
 orb(face,skin,0,-.112,.46,.078,.067,.066);
 for(let j of [-1,1]){
  orb(face,hair,j*.362,-.031,.164,.083,.175,.123);
  orb(face,skin,j*.409,-.088,.068,.08,.091,.061);
  orb(face,ink,j*.154,-.071,.451,.045,.082,.026);
  orb(face,ivory,j*.15,-.049,.473,.014,.024,.009);
  const leg=group(hero,.155*j,.56,0);legs.push(leg);
  orb(leg,ink,0,-.158,0,.151,.24,.145);
  cyl(leg,leather,0,-.349,0,.156,.169);
  orb(leg,leather,0,-.43,.063,.161,.124,.233);
  orb(leg,ink,0,-.498,.071,.17,.06,.223);
  const arm=group(hero,j*.34,1.005,0);arms.push(arm);
  orb(arm,cloth,0,-.16,0,.129,.219,.139);
  cyl(arm,gold,0,-.296,0,.134,.069);
  orb(arm,leather,0,-.391,.04,.135,.14,.138);
  orb(arm,leather,-j*.08,-.39,.141,.074,.085,.068);
 }
 orb(face,red,0,.211,0,.501,.295,.47);orb(face,red,0,.148,.264,.475,.063,.39);
 cyl(face,leather,0,.27,0,.483,.116,.453);
 for(let j of [-1,1]){
  let lens=group(face,.19*j,.277,.403);lens.rotation.y=j*.34;
  ring(lens,gold,0,0,0,.149,.035);orb(lens,ink,0,0,0,.145,.143,.056);orb(lens,0x7bd5e0,-.04,.038,.049,.069,.031,.016).rotation.z=.52;
 }
 orb(hero,red,0,1.085,0,.387,.119,.337);
 const scarf=group(hero,0,1.08,-.24);box(scarf,red,0,0,-.34,.244,.067,.72);box(scarf,ivory,0,.003,-.59,.249,.072,.043);
 const tail=group(scarf,0,0,-.65);box(tail,red,0,0,-.18,.24,.065,.39);
 const shade=new T.Mesh(new T.CircleGeometry(.46,32),new T.MeshBasicMaterial({color:0x102024,transparent:true,opacity:.54,depthWrite:false}));shade.rotation.x=-Math.PI/2;scene.add(shade);
 const pieces=coins.map(q=>{
  const g=group(scene,q.x,0,q.z);
  cyl(g,gold,0,0,0,.335,.104).rotation.x=Math.PI/2;
  for(let j of [-1,1]){ring(g,bright,0,0,.054*j,.286,.033);box(g,bright,0,0,.062*j,.171,.171,.036).rotation.z=.785}
  return g
 });
 const foes=enemies.map(e=>{
  let g=group();orb(g,ink,0,.43,0,.51,.39,.45);orb(g,0xee5c20,0,.65,0,.526,.302,.47);cyl(g,gold,0,.609,0,.56,.07,.51);
  for(let j of [-1,1]){orb(g,bright,j*.16,.42,.434,.064,.101,.04);orb(g,wood,j*.247,.119,.1,.205,.122,.263)}
  cyl(g,gold,0,.96,0,.107,.111);return g
 });
 const guard=group(scene,arena.x,arena.y+2.6,-5),wings=[];
 orb(guard,deep,0,0,0,2.15,1.84,1.43);orb(guard,green,0,.87,0,2.08,1.26,1.41);
 cyl(guard,gold,0,.86,0,2.14,.127,1.49);
 for(let j of [-1,1]){
  const eye=group(guard,.78*j,.2,1.27);
  ring(eye,gold,0,0,0,.58,.117);orb(eye,ivory,0,0,0,.54,.54,.24);orb(eye,ink,0,0,.212,.285,.342,.11);orb(eye,ivory,-.08,.12,.307,.076,.09,.03);
  box(eye,wood,0,.55,.12,1.33,.18,.19).rotation.z=j*.32;
  const wing=group(guard,j*1.73,.4,0);wings.push(wing);
  for(let f=0;f<4;f++){orb(wing,f%2?gold:oak,j*(1.4-f*.21),-.38*f,0,1.37-f*.122,.335,.44).rotation.z=j*.34}
  m(guard,new T.ConeGeometry(.53,1.28,8),gold,j*1.32,1.87,0).rotation.z=-j*.57;
 }
 const crown=group(guard,0,0,0);
 for(let i=0;i<4;i++){
  const a=(i-1.5)*.58;
  const gem=m(crown,new T.OctahedronGeometry(.32),bright,Math.sin(a)*2.7,Math.cos(a)*2.7,.7);
  gem.material=new T.MeshBasicMaterial({color:0xff6729})
 }
 const core=orb(guard,red,0,-.714,1.33,.4,.4,.246);ring(guard,gold,0,-.714,1.45,.444,.068);
 const seals=targets.map(q=>{let s=cyl(scene,bright,q.x,arena.y+.067,q.z,1.16,.125);ring(scene,ink,q.x,arena.y+.14,q.z,1.18,.06).rotation.x=1.57;return s});
 const wave=new T.Mesh(new T.RingGeometry(.96,1,96),new T.MeshBasicMaterial({color:0xff244a,side:T.DoubleSide}));wave.rotation.x=-Math.PI/2;wave.position.set(arena.x,arena.y+.22,-5);scene.add(wave);
 const hooks=[];
 const luminous=new T.MeshBasicMaterial({color:0x75fff5});
 const rope=cyl(scene,wood,0,0,0,.031,1),axis=new T.Vector3(0,1,0);
 const mote=new T.InstancedMesh(leaf,new T.MeshBasicMaterial({color:0xffd251}),22);
 mote.frustumCulled=false;scene.add(mote);const unit=new T.Object3D();
 const reticle=ring(scene,red,0,0,0,1.51,.075);reticle.rotation.x=-Math.PI/2;
 const warning=new T.MeshBasicMaterial({color:0xff4433});
 const ready=new T.MeshBasicMaterial({color:0xffdc2a});
 const orbShot=orb(scene,red,0,0,0,.45,.45,.45),flare=ring(scene,gold,0,0,0,.58,.04);
 const impactLight=new T.PointLight(0xff782b,0,6);scene.add(impactLight);
 const foam=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:0xb4eeef,transparent:true,opacity:.52,depthWrite:false}),66);
 foam.frustumCulled=false;scene.add(foam);
 const ferry=pl[6];
 for(const j of [-1,1]){
  beam(scene,ink,[ferry.origin-4,-.28,-.55+j*.8],[ferry.origin+7,-.28,1.2+j*.8],.081);
  for(let k=0;k<2;k++){
   const x=ferry.origin-3.8+k*10.6;
   cyl(scene,wood,x,-3.27,-.55+k*1.75+j*.8,.19,6.6);cyl(scene,gold,x,-.11,-.55+k*1.75+j*.8,.22,.19)
  }
 }
 const cascades=[];
 const flowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 uv0;uniform float time;
   void main(){float x=uv0.x,y=uv0.y;
    float f=.45+.25*sin(x*115.+sin(8.*y+time*6.))+.14*sin(26.*y+time*12.+sin(x*33.)*4.);
    vec3 c=mix(vec3(.13,.42,.43),vec3(.95,.99,1.),f+.2*(1.-y));
    gl_FragColor=vec4(c,(.48+f*.49)*smoothstep(0.,.1,min(x,1.-x)));
    #include <colorspace_fragment>
   }`});
 for(let j=0;j<3;j++){
  const x=12+j*33,z=-8-j%2*3,h=6+j;
  const stream=new T.Mesh(new T.PlaneGeometry(3,h),flowMaterial);scene.add(stream);
  stream.position.set(x,h/2-5.55,z);cascades.push(stream);
  box(scene,wood,x,h-5.75,z-.87,3.3,.36,2);
  for(let side of [-1,1])box(scene,oak,x+side*1.54,h-5.45,z-.89,.24,.45,2)
 }
 function effects(mill,p,t,dt){
  flowMaterial.uniforms.time.value=t;
  for(let i=0;i<66;i++){
   const s=cascades[i%3],a=t*2+i*1.319;
   unit.position.set(s.position.x+Math.sin(i*4.3)*1.58,-5.58+Math.abs(Math.sin(a))*.27,s.position.z+.45*Math.sin(a*.6));
   unit.scale.set(.42,.12+.085*Math.cos(a),.44);unit.updateMatrix();foam.setMatrixAt(i,unit.matrix)
  }
  foam.instanceMatrix.needsUpdate=true;
  const burst=mill.burst,life=burst?(t-burst.start)/.51:2;
  mote.visible=life<1;
  if(mote.visible){
   mote.material.color.setHex(burst.color);
   for(let j=0;j<22;j++){
    const a=j*2.4,r=life*(.8+j%5*.3);
    unit.position.set(burst.x+r*Math.cos(a),burst.y+life*(2+j%4*.5)-life*life*3.4,burst.z+r*Math.sin(a));
    unit.scale.setScalar((1-life)*.092);unit.rotation.set(a,t*7,a);unit.updateMatrix();mote.setMatrixAt(j,unit.matrix)
   }
   mote.instanceMatrix.needsUpdate=true
  }
  mill.anchors.forEach((a,i)=>{
   if(!hooks[i]){
    const g=group(scene,a.x,a.y,a.z);hooks.push(g);
    cyl(g,ink,0,2.85,0,.044,5.1);box(g,gold,0,.49,0,.28,.36,.28);
    const loop=ring(g,green,0,0,0,.45,.085);loop.material=luminous;
    ring(g,gold,0,0,0,.56,.043);
    orb(g,gold,0,0,0,.122,.122,.122)
   }
   const g=hooks[i];g.visible=Math.abs(p.x-a.x)<24;g.rotation.y=Math.atan2(camera.position.x-a.x,camera.position.z-a.z);
   g.children[2].scale.setScalar(1+.07*Math.sin(5*t))
  });
  rope.visible=!!mill.pull;
  if(mill.pull){
   const q=mill.pull.q,v=new T.Vector3(q.x-p.x,q.y-p.y-1.56,q.z-p.z);
   rope.position.set(p.x,p.y+1.56,p.z).addScaledVector(v,.5);rope.scale.y=v.length();rope.quaternion.setFromUnitVectors(axis,v.normalize())
  }
  const shot=mill.shot;reticle.visible=!!shot&&!shot.back;orbShot.visible=flare.visible=!!shot;impactLight.intensity=0;
  if(shot){
   const u=shot.back?shot.returnFrom*Math.max(0,1-shot.age/.48):Math.min(1,shot.age/1.48);
   const mat=shot.back?luminous:shot.age>=.74?ready:warning;
   reticle.material=orbShot.material=mat;reticle.position.set(shot.x,arena.y+.19,shot.z);reticle.scale.setScalar(1+.07*Math.sin(t*14));
   orbShot.position.set(T.MathUtils.lerp(arena.x,shot.x,u),arena.y+2.4*(1-u)+Math.sin(Math.PI*u)*3.9+.3,T.MathUtils.lerp(-5,shot.z,u));
   flare.position.copy(orbShot.position);flare.rotation.set(t*5,t*2,t);impactLight.position.copy(orbShot.position);impactLight.intensity=6
  }
 }
 let heading=1.2,lean=0;

 // Travel offsets and unit directions from the arena to the camera.
 const rig=new CameraController(),aim=new T.Vector3(),blockers=[];
 const offsets=[[-.8,4.65,10.25,0,.49,.872],[-7.2,7.7,9.6,-.35,.59,.73],[0,14.8,4.8,0,.89,.456],[-11,6.1,0,0,.49,.872]];
 const arenaAxis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),corner=new T.Vector3();
 function arenaDistance(aspect){
  arenaAxis.set(eye[3],eye[4],eye[5]).normalize();
  right.set(arenaAxis.z,0,-arenaAxis.x).normalize();up.crossVectors(arenaAxis,right);
  const tan=Math.tan(camera.fov*Math.PI/360);
  let distance=0;
  // Fit the near corners, jumping player, crown and projectile arc inside the HUD.
  function include(x,y,z){
   corner.set(x,y-1.85,z);
   const vertical=corner.dot(up);
   const safe=vertical>0?(innerHeight<510?.63:.78):.81;
   distance=Math.max(distance,corner.dot(arenaAxis)+Math.max(Math.abs(corner.dot(right))/(aspect*.925),Math.abs(vertical)/safe)/tan);
  }
  for(const x of [-7.6,7.6])for(const z of [-6,6]){
   include(x,0,z);include(x,4.8,z)
  }
  for(const x of [-4.7,4.7])include(x,6.5,-5);
  return distance
 }
 const eye=offsets[0].slice();
 let forward=0,last=-1,blend=0,lookY=0,lookZ=0;
 return {
 reset(cs,es,ts){coins=cs;enemies=es;targets=ts;eye.splice(0,6,...offsets[0]);last=-1;heading=1.2;lean=0;forward=0;blend=0;lookY=0;lookZ=0},
 draw(renderer,p,t,cam,shock,flash,pl,victory=0,view=0,mill={anchors:[],hit:-10}){
  const dt=last<0?.1:Math.max(0,Math.min(.1,t-last));last=t;
  effects(mill,p,t,dt);
  const boss=shock>=0||victory>0,aspect=innerWidth/innerHeight;
  blend+=((boss?1:0)-blend)*(1-Math.exp(-dt*4.6));
  const mix=(x,y)=>x+(y-x)*blend;
  forward+=((view===3?1:0)-forward)*(1-Math.exp(-dt*9));
  const vis=(aspect<.85?19:25)+forward*48;
  for(let g of sets)g.visible=Math.abs(g.position.x-cam)<vis+6;
  platforms.forEach((g,i)=>{let a=pl[i];g.visible=Math.abs(a.x-cam)<vis;g.position.set(a.x,a.y,a.z)});
  wheels.forEach((g,i)=>g.rotation.z=t*(i%2?-.25:.26));water.material.uniforms.time.value=t;dust.position.set(Math.sin(t*.64)*1.7,Math.cos(t*.89)*.51,0);
  pieces.forEach((g,i)=>{let q=coins[i];g.visible=!q.got&&Math.abs(q.x-cam)<vis;if(g.visible){g.position.x=q.x;g.position.z=q.z;g.position.y=pl[q.a.i].y+q.y+.12*Math.sin(t*4+i);g.rotation.y=t*2.7+i*.32}});
  foes.forEach((g,i)=>{let e=enemies[i];g.visible=!e.dead&&Math.abs(e.x-cam)<vis;g.position.set(e.x,e.a.y+.03+.12*Math.abs(Math.sin(t*6)),e.z);g.rotation.y=.68*Math.cos(t*2+e.a.i)});
  const stride=Math.min(1,Math.hypot(p.vx,p.vz)/6),swing=p.ground?Math.sin(p.walk)*stride:.95;
  hero.position.set(p.x,p.y+.015+.052*Math.abs(swing),p.z);
  const facing=mill.pull?1.57:Math.atan2(p.vx,p.vz);
  if(stride>.04||mill.pull)heading+=Math.atan2(Math.sin(facing-heading),Math.cos(facing-heading))*(1-Math.exp(-dt*13));
  const landAge=t-(p.land??-1);
  const crouch=landAge<.23?.145*Math.sin(Math.PI*landAge/.23):0;
  hero.scale.set(1+crouch*.35,1-crouch,1+crouch*.35);
  lean+=((mill.pull?-.38:stride*.15+Math.min(.17,-p.v*.013))-lean)*(1-Math.exp(-dt*10));
  hero.rotation.set(lean,heading,0,'YXZ');
  shield.visible=mill.duel&&flash>0&&mill.hit>0&&t-mill.hit<1.25;shield.position.set(p.x,p.y+.93,p.z);shield.rotation.y=t*2;
  hero.visible=shield.visible||flash<=0||Math.sin(t*26)>0;
  face.rotation.z=.04*Math.sin(t*3);face.rotation.x=p.ground?0:-p.v*.016;
  for(let j=0;j<2;j++){legs[j].rotation.x=(j?1:-1)*swing*.94;arms[j].rotation.x=(j?-1:1)*swing*1.09;arms[j].rotation.z=(j?1:-1)*(p.ground?.16:.54)}
  if(mill.pull||mill.parry>0)arms[1].rotation.x=2.72;
  scarf.rotation.x=.14*Math.sin(t*9)-.53*(1-stride);tail.rotation.x=.31*Math.sin(t*9-1);
  const below=pl.find(a=>onDeck(a,p.x,p.z));shade.visible=!!below;
  if(below){shade.position.set(p.x,below.y+.04,p.z);shade.material.opacity=.51/(1+Math.max(0,p.y-below.y))}
  crown.visible=!!mill.duel&&!victory;
  crown.children.forEach((g,i)=>{g.visible=i<mill.hp;g.rotation.y=t*3});
  guard.scale.setScalar(mill.duel&&!victory?1.14+.03*Math.sin(t*7):1);
  guard.visible=Math.abs(arena.x-cam)<vis;guard.position.y=arena.y+2.7+victory*1.9+.31*Math.sin(t*2);guard.rotation.y=2*Math.PI*Math.min(1,victory/1.4);
  guard.rotation.z=mill.hit>0&&t-mill.hit<1.65?.21*Math.sin(12*(t-mill.hit)):0;
  wings.forEach((g,i)=>g.rotation.z=(i?1:-1)*.38*Math.sin(t*(mill.duel?8:4)));core.material=material(victory?green:red);
  seals.forEach(s=>s.visible=!mill.duel);
  seals.forEach((s,i)=>s.material=material(targets[i].lit?green:bright));wave.visible=shock>0;wave.scale.setScalar(Math.max(shock,.01));
  lookY+=(Math.max(-.2,p.y)-lookY)*(1-Math.exp(-dt*(p.ground?8:3.4)));lookZ+=(p.z-lookZ)*(1-Math.exp(-dt*6));
  const focus=mix(T.MathUtils.lerp(cam+Math.min(3.15,2.38*aspect),p.x+3.4,forward),arena.x),depth=mix(lookZ*(.81+.19*forward),0),high=mix(lookY*.85+1.38-forward*.5,arena.y+1.85);
  const scale=Math.max(1,mix(1.12-.34*forward,1.08+.14*forward)/aspect);
  const easing=1-Math.exp(-dt*9);
  camera.fov=T.MathUtils.lerp(camera.fov,mill.pull&&!settings.reduced?52:43,easing);
  for(let j=0;j<6;j++)eye[j]+=(offsets[view][j]-eye[j])*easing;
  const range=arenaDistance(aspect);
  scene.fog.density=mix(.019,Math.min(.012,.24/range));
  camera.aspect=aspect;
  camera.position.set(focus+mix(eye[0]*scale,arenaAxis.x*range),high+mix(eye[1]*scale,arenaAxis.y*range),depth+mix(eye[2]*scale,arenaAxis.z*range));
  aim.set(focus,high,depth)
  if(victory&&!settings.reduced){
   const u=Math.min(1,victory/1.6)
   camera.position.lerp(aim,.22*u);aim.y+=1.5*u
  }
  camera.lookAt(aim);camera.updateProjectionMatrix()
  blockers.length=0
  if(!boss)for(const g of platforms)if(g.visible&&Math.abs(g.position.x-focus)<13){
   g.updateMatrixWorld(true);blockers.push(g)
  }
  rig.update(camera,dt,aim,blockers,24)
  if(sky.image)scene.background=sky;let width=Math.min(.95,aspect/2.5*.84);sky.repeat.set(width,width*2.5/aspect);sky.offset.set((1-width)*T.MathUtils.clamp((cam+3)/(arena.x+6),0,1),.04);sky.updateMatrix();
  sun.position.set(focus-8,high+14,depth+6);sun.target.position.set(focus,high-1,depth);
  
  present(renderer,scene,camera)
 }
 }
}
