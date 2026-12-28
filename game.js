import {flock} from './Environment.js'
import {settings} from './UIManager.js'
import {assets} from './AssetManager.js'
import {draw as present} from './PostProcessing.js'
import {CameraController} from './CameraController.js'
import {fixedClock} from './Physics.js'
import * as T from 'three';
const $=id=>document.getElementById(id), clamp=T.MathUtils.clamp, lerp=T.MathUtils.lerp;
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){$('menu').innerHTML='<h2>WebGL unavailable</h2><p>Enable hardware acceleration or try a recent browser to play.</p>';throw e;}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.25:1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;$('world').appendChild(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xb6d4e8);scene.fog=new T.FogExp2(0xb9d2df,.0041);
const camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.15,1100);
const amb=new T.HemisphereLight(0xd0e6ff,0xb89581,1.54);scene.add(amb);
const sun=new T.DirectionalLight(0xffe2b2,3.4);sun.castShadow=true;
sun.shadow.mapSize.set(innerWidth<720?768:1536,innerWidth<720?768:1536);
Object.assign(sun.shadow.camera,{left:-21,right:21,top:22,bottom:-22,near:.5,far:105});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.021;sun.shadow.bias=-.0003;
scene.add(sun,sun.target);
const birds=flock(scene),rig=new CameraController(),simulate=fixedClock(120)
const sky=new T.TextureLoader().load(assets['alpine.webp'],tex=>{
 const env=document.createElement('canvas');env.width=1024;env.height=512;
 const c=env.getContext('2d');c.fillStyle='#4180bf';c.fillRect(0,0,1024,512);
 c.drawImage(tex.image,0,30,1024,410);
 const g=c.createLinearGradient(0,260,0,345);g.addColorStop(0,'rgba(60,71,80,0)');g.addColorStop(1,'#33373c');c.fillStyle=g;c.fillRect(0,260,1024,252);
 const map=new T.CanvasTexture(env);map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace;
 scene.environment=map;scene.environmentIntensity=.83;scene.background=tex
});
sky.colorSpace=T.SRGBColorSpace;
const skyDirection=new T.Vector3();
function renderRace(){
 camera.getWorldDirection(skyDirection);
 const span=Math.min(.94,.78*camera.aspect/2.8),height=span*2.8/camera.aspect;
 sky.repeat.set(span,height);
 sky.offset.set((1-span)*(.5+.42*skyDirection.x),clamp(.50-height/2+skyDirection.y*.48,0,1-height));sky.updateMatrix();
 sun.target.position.copy(pos(distance+8));sun.position.copy(sun.target.position).add(new T.Vector3(-35,35,-22));
 
 climate();present(renderer,scene,camera)
}
const LENGTH=3600,W=16, curve=s=>35*Math.sin(s/136)+46*Math.sin(s/279)-35*Math.sin(0)-46*Math.sin(0), base=s=>1.5*Math.sin(s/100)+4*Math.sin(s/255)+T.MathUtils.smoothstep(s,2400,2600)*(10*Math.sin(s/96)+5*Math.sin(s/58));
const ramps=[290,720,1160,1610,2045,2490,2940,3320];
function rampY(s){let h=0;for(const p of ramps){let d=s-p;if(d>=-20&&d<0)h=Math.max(h,2.8*(d+20)/20);else if(d>=0&&d<30)h=Math.max(h,2.8*(1-d/30));}return h}
const y=s=>base(s)+rampY(s), angle=s=>Math.atan2(curve(s+1)-curve(s-1),2);
function pos(s,off=0,h=0){let a=angle(s);return new T.Vector3(curve(s)+Math.cos(a)*off,y(s)+h,-s+Math.sin(a)*off)}
const mat=(c,rough=.8,metal=0,em=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal,emissive:em});
const mesh=(geo,ma,x=0,y=0,z=0,parent=scene)=>{let m=new T.Mesh(geo,ma);m.position.set(x,y,z);parent.add(m);return m};
// Distance drives the sky, lighting and pavement, including during restarts.
const districts=['Blossom Bridge','Moonveil Realm','Sunstone Pass']
const haze=[0xb9d2df,0x8470ba,0xffbd87].map(v=>new T.Color(v))
const daylight=[0xffe2b2,0xfface6,0xffc185].map(v=>new T.Color(v))
const skyLight=[0xd0e6ff,0x998bff,0xffe1c1].map(v=>new T.Color(v))
const asphaltTint=[0xffffff,0x938bc8,0xf6cbae].map(v=>new T.Color(v))
const panorama=new T.ShaderMaterial({
 depthWrite:false,depthTest:false,toneMapped:false,
 uniforms:{clouds:{value:sky},crop:{value:new T.Vector4()},myth:{value:0},sand:{value:0},aspect:{value:1},seconds:{value:0}},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`varying vec2 v;
 uniform vec4 crop;
 uniform sampler2D clouds;
 uniform float myth,sand,aspect,seconds;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.27,78.23)))*14583.7);}
 void main(){
  vec3 cloud=texture2D(clouds,crop.xy+v*crop.zw).rgb;
  float l=dot(cloud,vec3(.3,.6,.1));
  vec2 q=vec2((v.x-.5)*aspect,v.y);
  vec3 night=mix(vec3(.41,.12,.52),vec3(.012,.009,.087),smoothstep(.36,.99,v.y))+l*vec3(.16,.085,.245);
  vec2 grid=q*58.;
  float h=hash(floor(grid));
  night+=step(.78,h)*(1.-smoothstep(.0,.067,length(fract(grid)-.5)))*(.65+.32*sin(h*180.+seconds));
  float r=length(q-vec2(-min(.28,aspect*.22),.788));
  night+=vec3(.35,.59,.88)*exp(-r*11.);
  night=mix(night,vec3(.85,1.,1.),1.-smoothstep(.078,.08,r));
  vec3 day=mix(vec3(1.,.48,.19),vec3(.055,.28,.49),smoothstep(.42,1.,v.y))+l*vec3(.43,.35,.25);
  day+=vec3(1.,.76,.41)*exp(-length(q-vec2(.25,.76))*10.);
  gl_FragColor=vec4(mix(mix(cloud,night,myth),day,sand),1.);
  #include <colorspace_fragment>
 }`})
const backdrop=mesh(new T.PlaneGeometry(2,2),panorama)
backdrop.frustumCulled=false;backdrop.renderOrder=-1000
function climate(){
 const a=T.MathUtils.smoothstep(distance,1100,1240),b=T.MathUtils.smoothstep(distance,2300,2440)
 backdrop.visible=a>0&&!!sky.image
 const u=panorama.uniforms
 u.myth.value=a;u.sand.value=b;u.aspect.value=camera.aspect;u.seconds.value=waterfallMat.uniforms.time.value
 u.crop.value.set(sky.offset.x,sky.offset.y,sky.repeat.x,sky.repeat.y)
 function blend(color,palette){color.copy(palette[0]).lerp(palette[1],a).lerp(palette[2],b)}
 blend(scene.fog.color,haze);blend(sun.color,daylight);blend(amb.color,skyLight);blend(std.color,asphaltTint)
 scene.fog.density=.0041+.0012*a-.0016*b
 sun.intensity=3.4-1.55*(a-b)
}

const std=mat(0xc1d7de,.57,.14), shoulder=mat(0xe97862,.47,.22), metal=mat(0x394f70,.5,.25), glow=new T.MeshBasicMaterial({color:0x87fff9}), deep=mat(0x1b3f61);
let seed=17;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}, rr=(a,b)=>a+(b-a)*rand();
const asphalt=new T.TextureLoader().load(assets['asphalt.jpg']);asphalt.colorSpace=T.SRGBColorSpace;
asphalt.wrapT=T.RepeatWrapping;asphalt.repeat.y=.5625;asphalt.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
std.map=asphalt;std.color.setHex(0xffffff);std.roughness=.74;std.metalness=.035;std.bumpMap=asphalt;std.bumpScale=.008;
function strip(l,r,h,ma,step=3,start=-55,end=LENGTH+100){let v=[],uv=[],idx=[];for(let s=start,i=0;s<=end;s+=step,i++){for(let o of [l,r]){let p=pos(s,o,h);v.push(p.x,p.y,p.z);uv.push((o-l)/(r-l),s/9)}if(i){let a=2*i-2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return mesh(g,ma)}
strip(-8,8,0,std,1).receiveShadow=true;strip(-8.85,8.85,-.65,deep);
function barrier(x,h1,h2,ma){
 const v=[],idx=[];
 for(let s=-55,i=0;s<=LENGTH+100;s+=2,i++){
  for(let h of [h1,h2]){const p=pos(s,x,h);v.push(p.x,p.y,p.z)}
  if(i){let j=i*2;idx.push(j-2,j-1,j,j-1,j+1,j)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();ma.side=T.DoubleSide;
 const m=mesh(geo,ma);m.castShadow=true;m.receiveShadow=true;
}
const railFinish=mat(0xa3aab1,.36,.61),railBase=mat(0x464b51,.73,.18);
for(let side of [-1,1]){
 const x=side*8;
 barrier(x,-.74,.23,railBase);
 for(let h of [.31,.63]){
  barrier(x,h,h+.18,railFinish);strip(x-.12,x+.12,h+.18,railFinish,2);
  barrier(x-.016*side,h+.025,h+.05,railBase)
 }
}
const padMat=new T.MeshBasicMaterial({color:0x35e8e6,side:T.DoubleSide}), padPink=new T.MeshBasicMaterial({color:0xff85b9,side:T.DoubleSide});
let pads=[];for(let s=130,i=0;s<LENGTH-60;s+=145,i++){let o=[-4,0,4][i%3];pads.push({s,o});strip(o-2,o+2,.045,padMat,1,s,s+6);for(let j=0;j<3;j++){let p=pos(s+1+j*1.7,o,.07);let m=mesh(new T.BoxGeometry(2.8,.025,.4),glow,p.x,p.y,p.z);m.rotation.y=-angle(s)}}for(const s of ramps){strip(-7.5,7.5,.05,padPink,1,s-18,s+1);for(let i=0;i<4;i++){let p=pos(s-17+i*4,0,.1);let m=mesh(new T.BoxGeometry(12,.03,.21),glow,p.x,p.y,p.z);m.rotation.y=-angle(s)}}
const dummy=new T.Object3D(), batches={};
function batch(name,geo,material){batches[name]={geo,material,arr:[]}}
function inst(name,x,y,z,sx,sy,sz,rot=0,color=null){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,rot,0);dummy.updateMatrix();batches[name].arr.push([dummy.matrix.clone(),color])}
batch('rock',new T.CylinderGeometry(.95,.48,1,8,1),mat(0xffffff,.94));
batch('grass',new T.CylinderGeometry(1,1.04,1,9,1),mat(0xffffff,.9));
batch('stone',new T.DodecahedronGeometry(1,0),mat(0xffffff));
batch('trunk',new T.CylinderGeometry(.13,.24,1,7),mat(0x8a5b62));
batch('leaves',new T.IcosahedronGeometry(1,1),mat(0xffffff,.92));
batch('petals',new T.IcosahedronGeometry(1,0),mat(0xffffff,.9));
const rockColors=[0x74655b,0x645b58,0x937461,0x544d52];
function pick(a){return a[Math.floor(rand()*a.length)]}
batch('pine',new T.ConeGeometry(1,1,8),mat(0xffffff,.94));
const gardens=[
 {turf:[0x67883e,0x8ba74d,0x5e884a],types:['cherry','cherry','peach','maple','cherry','cedar']},
 {turf:[0x3eac8b,0x5ec59d,0x70bd6b],types:['willow','willow','cedar','cherry','pine','willow']},
 {turf:[0x87bf9c,0x84ac82,0x9eca84],types:['pine','pine','maple','cedar','pine','peach']}
];
const foliage={cherry:[0xd74986,0xff80b1,0xffbad2],peach:[0xed867f,0xffb79c,0xffe3cd],maple:[0xcd482b,0xff802a,0xffce54],cedar:[0x136353,0x299674,0x69bc77],pine:[0x14415b,0x1b746e,0x4dad99],willow:[0x478c46,0x85c846,0xbadc70]};
const up=new T.Vector3(0,1,0);
function limb(a,b,width){
 const v=b.clone().sub(a);
 dummy.position.copy(a).lerp(b,.5);dummy.scale.set(width,v.length(),width);
 dummy.quaternion.setFromUnitVectors(up,v.normalize());dummy.updateMatrix();
 batches.trunk.arr.push([dummy.matrix.clone(),null]);
}
function tree(x,h,z,k,kind){
 const colors=foliage[kind],root=new T.Vector3(x,h-.1,z),spin=rr(0,6.28);
 const evergreen=kind==='pine'||kind==='cedar';
 const top=root.clone().add(new T.Vector3(evergreen?0:rr(-.65,.65),evergreen?4.1:rr(2.3,3.5),evergreen?0:rr(-.5,.5)).multiplyScalar(k));
 limb(root,top,k*1.35);
 if(evergreen){
  const tall=kind==='pine',width=rr(1.55,2.2)*(tall?.85:1.24)*k;
  for(let j=0;j<3;j++){
   let radius=width*(1-j*.19);
   inst('pine',x,h+k*(2.6+j*(tall?1.52:1.06)),z,radius,k*(tall?4.1:3.25),radius,spin+.4*j,colors[j]);
  }
  return;
 }
 const willow=kind==='willow',spread=rr(1.25,2.3)*k,n=pick([3,4,5]);
 for(let j=0;j<n;j++){
  const a=spin+6.28*j/n+rr(-.2,.2),r=spread*rr(.65,1.1);
  const end=top.clone().add(new T.Vector3(Math.cos(a)*r,rr(.4,1.35)*k,Math.sin(a)*r));
  limb(root.clone().lerp(top,.65),end,k*.67);
  inst('leaves',end.x,end.y,end.z,1.6*k,rr(.72,1.2)*k,1.29*k,a,colors[j%2]);
  if(willow){
   for(let q of [-.4,.4]){
    let len=rr(.95,1.65)*k;
    inst('leaves',end.x+Math.cos(a+q)*k,end.y-len*.66,end.z+Math.sin(a+q)*k,.56*k,len,.48*k,a,colors[1+(j%2)]);
   }
  }else inst('petals',end.x,end.y+.68*k,end.z,1.35*k,.68*k,1.15*k,a,colors[2]);
 }
 inst('leaves',top.x,top.y+1.45*k,top.z,spread*1.1,1.18*k,spread,spin,colors[2]);
}
function grove(x,h,z,r,garden,far){
 const main=pick(garden.types),open=rand()<.19;
 const count=open?0:far?pick([1,2,3]):pick([1,2,3,4,6,8]);
 const planted=[],phase=rr(0,6.28);
 for(let i=0;i<count;i++){
  const k=(count===1?rr(1.65,2.25):rr(.65,1.58))*Math.min(1,r/13);
  const a=phase+i*2.4,d=r*(count===1?.14:rr(.22,.72));
  const tx=x+Math.cos(a)*d,tz=z+Math.sin(a)*d*.8;
  if(planted.some(([px,pz,size])=>Math.hypot(tx-px,tz-pz)<2.1*(k+size)))continue;
  tree(tx,h,tz,k,rand()<.72?main:pick(garden.types));planted.push([tx,tz,k]);
 }
 if(far)return;
 const patch=pick([0xfff1b1,0xff8ca9,0xe4bdff,0xfff9f1]);
 for(let i=0;i<(open?5:3);i++){
  const a=rr(0,6.28),d=r*rr(.35,.78),px=x+d*Math.cos(a),pz=z+d*.8*Math.sin(a);
  inst('petals',px,h+.28,pz,rr(1,2.7),.75,1.45,a,pick(garden.turf));
  for(let j=0;j<5;j++)inst('petals',px+rr(-1,1),h+rr(.78,1.1),pz+rr(-.7,.7),.34,.32,.34,a,patch);
 }
}
const waterfallMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float time;varying vec2 v;void main(){float t=sin(v.x*50.+sin(v.y*13.+time*2.)*2.)*.5+.5;float streak=sin(v.x*110.+v.y*5.)*.5+.5;float f=pow(1.-abs(v.x*2.-1.),.28);vec3 col=mix(vec3(.13,.72,.84),vec3(.88,1.,1.),.25+t*.45+streak*.2);gl_FragColor=vec4(col,f*(.67+.16*sin(v.y*40.+time*8.)));}'});
const waterfalls=[];
function island(x,yy,z,r,depth,water){const garden=gardens[clamp(Math.floor(-z/1200),0,2)],far=Math.abs(x-curve(-z))>73;let rot=rr(0,6);inst('rock',x,yy-depth/2,z,r,depth,r*.82,rot,pick(rockColors));inst('grass',x,yy-.3,z,r*1.02,.65,r*.84,rot,pick(garden.turf));for(let j=0;j<7;j++){let a=rr(0,Math.PI*2),R=r*rr(.5,.88);inst('stone',x+Math.cos(a)*R,yy-rr(3,depth*.6),z+Math.sin(a)*R*.82,rr(1.8,4.2),rr(2.3,7),rr(1.8,3.6),a,pick(rockColors))}
grove(x,yy+.05,z,r,garden,far);
for(let j=0;j<8;j++){let a=rr(0,6.28),R=rr(.3,.88)*r;inst('petals',x+Math.cos(a)*R,yy+.35,z+Math.sin(a)*R*.8,rr(.5,1.7),rr(.35,.65),rr(.5,1.3),a,pick(garden.turf))}
if(water){let w=rr(2.4,5.5),height=depth*.95+5;let m=mesh(new T.PlaneGeometry(w,height),waterfallMat,x+(x>curve(-z)?-r*.50:r*.5),yy-height/2,z+r*.65);m.rotation.y=x>curve(-z)?-.56:.56;waterfalls.push(m);inst('stone',m.position.x,yy-.1,m.position.z,w*.6,.45,2,0,0xb9fbff)}
}
for(let side of [-1,1]){for(let s=side<0?24:53;s<LENGTH+340;s+=rr(42,82)){
 const vista=ramps.some(q=>s>q&&s<q+90)&&side===(Math.floor(s/450)%2?1:-1);
 const r=rr(12,24),off=side*(14+r+rr(0,10)+(vista?34:0));
 island(curve(s)+off,base(s)+(vista?rr(-16,-8):rr(-5,3)),-s,r,rr(19,43),s>1200&&s<2400?rand()>.12:rand()>.64);if(rand()>.18){let r2=rr(17,34);island(curve(s)+side*rr(70,135),base(s)+rr(-19,8),-s+rr(-30,30),r2,rr(32,60),rand()>.35)}}}
for(let s=0;s<LENGTH;s+=130){let side=rand()>.5?1:-1;island(curve(s)+side*rr(160,255),rr(-35,7),-s,rr(25,54),rr(35,85),true)}
batch('post',new T.BoxGeometry(),railBase);
batch('reflector',new T.BoxGeometry(),new T.MeshBasicMaterial({color:0xffbf55}));
for(let s=-45;s<LENGTH+95;s+=4.5)for(let side of [-1,1]){
 const p=pos(s,side*8.17,.3);inst('post',p.x,p.y,p.z,.26,1.09,.19,-angle(s));
 const q=pos(s,side*7.97,.73);inst('reflector',q.x,q.y,q.z,.11,.13,.38,-angle(s))
}
for(const [name,b] of Object.entries(batches))if(name!=='post'&&name!=='reflector')b.arr=b.arr.filter(([transform])=>transform.elements[14]>-2390)
for(const w of waterfalls)if(w.position.z<-2380)scene.remove(w)
// Instanced landmarks use a separate random stream so race pickups stay put.
const courseSeed=seed
seed=719
batch('temple',new T.CylinderGeometry(.87,1,1,12),mat(0xffffff,.53,.24))
batch('crystal',new T.OctahedronGeometry(1),mat(0x66eeff,.19,.32,0x168bb2))
batch('halo',new T.TorusGeometry(1,.018,8,64),new T.MeshBasicMaterial({color:0xffdc81}))
batch('glyph',new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0x92fff9}))
for(let s=1190;s<2370;s+=rr(34,76)){
 const side=rand()<.5?-1:1
 for(let i=0;i<3;i++){
  const p=pos(s+i*6,side*rr(19,42),rr(3,22))
  const size=rr(.9,3.4)
  inst('crystal',p.x,p.y,p.z,size,size*2.7,size,i)
  inst('halo',p.x,p.y,p.z,size*1.56,size*1.56,size*1.56,-angle(s))
 }
}
for(const s of [1200,1420,1730,1980,2270]){
 const p=pos(s,0,3)
 for(const r of [13,14.4])inst('halo',p.x,p.y,p.z,r,r,r,-angle(s))
 for(let j=0;j<11;j++){
  const a=j*Math.PI/10,v=pos(s,13.7*Math.cos(a),3+13.7*Math.sin(a))
  inst('glyph',v.x,v.y,v.z,.38,.78,.38,0)
 }
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const v=pos(s+j*8,side*(12.6+j*.83)),h=14+j*3
  inst('temple',v.x,v.y+h/2-5,v.z,1.36,h+10,1.36,0,0x53417f)
  for(const k of [0,1.6,h-1,h])inst('temple',v.x,v.y+k,v.z,1.8,.62,1.8,0,0xffc062)
  inst('crystal',v.x,v.y+h+2.6,v.z,1.1,2.8,1.1,0)
 }
}
// Layered canyon walls follow each bend. The inner strip stays below the rail.
const cliffMat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:1})
const bands=[0xd18b59,0xedac6d,0xc76642,0x9e4338,0xe38c5b,0xb85437,0xffb36d,0xa84b37,0xffca84]
for(const side of [-1,1]){
 const verts=[],indices=[],colors=[]
 for(let i=0;i<=250;i++){
  const s=2370+i*6
  const ridge=Math.pow(.5+.5*Math.sin(s/58+side*1.6),2)
  const height=(5+ridge*42+rr(-2,3))*T.MathUtils.smoothstep(s,2370,2450)
  const edge=rr(24,32)+9*Math.sin(s/89)
  const offsets=[7.8,12,edge,edge+4,edge+6,edge+9,edge+10,edge+12,edge+33]
  const levels=[-.84,-1,-2,.12,.32,.39,.84,1,.95]
  for(let j=0;j<9;j++){
   const u=offsets[j],p=pos(s,side*u)
   verts.push(p.x,base(s)+(j<3?levels[j]:levels[j]*height-2),p.z)
   const tint=new T.Color(bands[j]).multiplyScalar(rr(.81,1.09))
   colors.push(tint.r,tint.g,tint.b)
   const k=i*9+j
   if(i&&j)indices.push(k-10,k-9,k,k-10,k,k-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const wall=mesh(geo,cliffMat);wall.receiveShadow=true
}
batch('mesa',new T.CylinderGeometry(.83,1,1,8),mat(0xffffff))
batch('cactus',new T.CapsuleGeometry(.28,1,3,6),mat(0x428665))
for(let side of [-1,1])for(let s=2400;s<3880;s+=rr(13,30)){
 const p=pos(s,side*rr(11,13)),h=rr(1.5,3.6),ground=base(s)-1.3
 for(let k=0;k<5;k++){
  const rock=pos(s+rr(-7,7),side*rr(14,20)),size=rr(.45,2.8)
  inst('stone',rock.x,ground-.3,rock.z,size,size*.72,size*.88,rr(0,6),pick([0xcd7242,0x9f4f38,0xeeaa68]))
 }
 inst('cactus',p.x,ground+h*.5,p.z,1,h/1.49,1,0)
 for(const j of [-1,1]){
  inst('cactus',p.x+j*.54,ground+h*(.55+.1*j),p.z,.69,h*.23,.7,0)
  inst('cactus',p.x+j*.3,ground+h*(.42+.1*j),p.z,1.36,.25,.65,0)
 }
 if(rand()<.64){
  const m=pos(s,side*rr(70,136)),r=rr(17,34),H=rr(26,82)
  let floor=-38,width=r*1.32
  for(const [fraction,color] of [[.55,0x9b4335],[.21,0xd37243],[.055,0xf7b277],[.15,0xae4934],[.035,0xffb76a]]){
   const height=(H+38)*fraction
   inst('mesa',m.x,floor+height/2,m.z,width,height,width*.84,0,color)
   width*=fraction>.1?.77:.98
   floor+=height
  }
 }
}
seed=courseSeed

const scenery=[];for(let name in batches){let b=batches[name],chunks=new Map();for(let v of b.arr){let k=Math.floor(v[0].elements[14]/180);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(v)}for(let arr of chunks.values()){let m=new T.InstancedMesh(b.geo,b.material,arr.length);for(let i=0;i<arr.length;i++){m.setMatrixAt(i,arr[i][0]);if(arr[i][1]!=null)m.setColorAt(i,new T.Color(arr[i][1]))}m.name=name;m.computeBoundingSphere();m.receiveShadow=true;scenery.push(m);scene.add(m)}}
const archMat=mat(0x2c678b,.42,.65),archGlow=new T.MeshBasicMaterial({color:0x71fbff});
function arch(s,final=false){let g=new T.Group();g.position.copy(pos(s));g.rotation.y=-angle(s);scene.add(g);let col=final?mat(0xffa45f,.5,.5):archMat;for(let o of [-9,9]){mesh(new T.BoxGeometry(.9,7,.95),col,o,3.5,0,g);mesh(new T.BoxGeometry(.17,6,.13),archGlow,o,3.6,.55,g);mesh(new T.BoxGeometry(1.8,.6,2),metal,o,.25,0,g)}mesh(new T.BoxGeometry(19,.8,1.1),col,0,7,0,g);mesh(new T.BoxGeometry(17,.17,.18),archGlow,0,6.75,.63,g);
let label=document.createElement('canvas');label.width=512;label.height=64;let c=label.getContext('2d');c.fillStyle='#143554';c.fillRect(0,0,512,64);c.font='bold italic 30px Arial';c.textAlign='center';c.fillStyle='#d4fcff';c.fillText(final?'F I N I S H':s===0?'P E T A L   R U S H':districts[s/1200].toUpperCase(),256,43);let tx=new T.CanvasTexture(label);tx.colorSpace=T.SRGBColorSpace;mesh(new T.PlaneGeometry(11,1.38),new T.MeshBasicMaterial({map:tx}),0,7,.57,g)}
[0,1200,2400,3600].forEach(s=>arch(s,s===3600));
let rings=[];const ringMat=mat(0xffd230,.26,.68,0x745000),rimMat=new T.MeshBasicMaterial({color:0xfff4a0});const ringGeo=new T.CylinderGeometry(.62,.62,.17,24).rotateX(Math.PI/2),rimGeo=new T.TorusGeometry(.51,.045,6,24);
for(let s=50,i=0;s<LENGTH-25;s+=13,i++){let o=[0,-4,-4,0,4,4,0][Math.floor(i/5)%7];let m=new T.Group();mesh(ringGeo,ringMat,0,0,0,m);mesh(rimGeo,rimMat,0,0,.12,m);m.position.copy(pos(s,o,1.48));scene.add(m);rings.push({m,s,o,taken:false})}
const obstacleMat=mat(0xfb725c,.3,.25), obsGlow=new T.MeshBasicMaterial({color:0xffc153});let obstacles=[];for(let s=210,i=0;s<LENGTH-50;s+=215,i++){let o=[4,-4,0][i%3];let g=new T.Group();g.position.copy(pos(s,o));g.rotation.y=-angle(s);mesh(new T.BoxGeometry(2.6,1.2,1.5),obstacleMat,0,.6,0,g);mesh(new T.BoxGeometry(2.45,.2,.05),obsGlow,0,.78,.78,g);for(let x of [-.8,0,.8]){let m=mesh(new T.BoxGeometry(.16,.7,.06),metal,x,.6,.8,g);m.rotation.z=-.45}g.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(g);obstacles.push({s,o,g,hit:false})}
const car=new T.Group();scene.add(car);
const hull=new T.MeshPhysicalMaterial({color:0xe51c40,roughness:.24,metalness:.45,clearcoat:1,clearcoatRoughness:.12});
const glass=new T.MeshPhysicalMaterial({color:0x102332,roughness:.13,metalness:.58,clearcoat:1});
const trim=mat(0x12171d,.33,.32),silver=mat(0xb2bdc4,.26,.7),tire=mat(0x14161a,.73,.03),carbon=mat(0x24292e,.45,.5);
const rearLamp=new T.MeshBasicMaterial({color:0xff1727,toneMapped:false}),headLamp=new T.MeshBasicMaterial({color:0xe4fbff,toneMapped:false});
const blockGeo=new T.BoxGeometry(),hubGeo=new T.CylinderGeometry(1,1,1,32).rotateZ(Math.PI/2);
function panelPart(g,material,x,h,z,w,k,d,parent=car){let m=mesh(g,material,x,h,z,parent);m.scale.set(w,k,d);return m}
function slab(ma,...args){return panelPart(blockGeo,ma,...args)}
// Cross sections run from nose to tail. Each contour wraps around the car's longitudinal axis.
function shell(ma,sections,shape){
 const vertices=[],idx=[],n=shape.length;
 sections.forEach(([z,width,low,top],i)=>{
  for(let j=0;j<n;j++){
   let [x,h]=shape[j];vertices.push(x*width,low+(top-low)*h,z);
   if(i){const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  }
 });
 const last=(sections.length-1)*n;
 for(let j=1;j<n-1;j++)idx.push(0,j+1,j,last,last+j,last+j+1);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,ma,0,0,0,car)
}
const profile=[[1,.4],[1,.72],[.96,.94],[.87,1],[.64,.94],[0,.94],[-.64,.94],[-.87,1],[-.96,.94],[-1,.72],[-1,.4],[-.91,.03],[-.73,0],[.73,0],[.91,.03]];
shell(hull,[[-2.64,1.03,-.29,.04],[-2.51,1.17,-.33,.18],[-2.06,1.26,-.32,.42],[-1.6,1.28,-.31,.55],[-1.17,1.23,-.31,.54],[-.56,1.12,-.33,.47],[.4,1.13,-.32,.5],[1.18,1.28,-.31,.61],[1.65,1.31,-.31,.63],[2.05,1.28,-.27,.59],[2.45,1.2,-.21,.49],[2.49,1.13,-.17,.43]],profile);
shell(glass,[[-1.39,.94,.38,.47],[-1.19,.99,.39,.57],[-.45,.916,.4,1.034],[-.26,.913,.42,1.085],[.54,.91,.45,1.08],[.83,.96,.46,1.02],[1.65,1.045,.49,.606]],[[1,0],[.93,.3],[.79,.88],[.71,.965],[.47,1],[0,1.02],[-.47,1],[-.71,.965],[-.79,.88],[-.93,.3],[-1,0]]);
shell(hull,[[-.42,.66,1,1.06],[-.2,.742,1.02,1.125],[.53,.75,1.015,1.124],[.78,.695,1,1.065]],[[1,0],[.95,.67],[.6,1],[-.6,1],[-.95,.67],[-1,0]]);
slab(trim,0,-.28,0,2.25,.13,5.07);
slab(trim,0,.205,2.49,2.27,.293,.068);slab(trim,0,-.146,2.474,2.18,.268,.12);
slab(rearLamp,0,.278,2.535,2.17,.033,.028);
slab(trim,0,-.306,-2.53,2.38,.06,.32);
slab(trim,0,-.104,-2.632,1.42,.205,.045);
slab(silver,0,.155,2.54,.139,.074,.021).rotation.z=.48;
for(let i=-4;i<=4;i++)slab(carbon,i*.182,-.247,2.435,.038,.23,.394).rotation.x=-.17;
for(let i=0;i<5;i++)slab(carbon,0,.604-i*.017,1.68+i*.119,1.41,.032,.061);
for(let j of [-1,1]){
 slab(trim,1.13*j,-.292,0,.21,.09,2.33);
 slab(trim,1.133*j,.055,.565,.105,.37,.58).rotation.y=.26*j;
 slab(hull,.79*j,.76,.882,.135,.124,1.27).rotation.x=.485;
 slab(trim,.836*j,.75,-.855,.076,.077,1.054).rotation.x=-.536;
 slab(trim,j*1.058,.56,-.727,.33,.065,.08);
 panelPart(new T.SphereGeometry(1,14,8),hull,j*1.235,.62,-.71,.182,.095,.165);
 slab(headLamp,j*.887,.193,-2.455,.445,.058,.15).rotation.y=-.18*j;
 slab(rearLamp,j*.802,.199,2.538,.546,.062,.025);
 slab(rearLamp,j*1.06,.24,2.54,.05,.101,.025);
 slab(carbon,j*.85,.688,2.158,.071,.484,.159).rotation.x=.32;
 slab(carbon,j*1.303,.91,2.188,.04,.23,.57);
 for(let k=0;k<2;k++)panelPart(new T.CylinderGeometry(k?.098:.126,k?.098:.126,.19,24).rotateX(Math.PI/2),k?trim:silver,j*.938,-.095,2.53+.014*k,1,1,1);
}
slab(carbon,0,.927,2.18,2.64,.082,.395).rotation.x=-.115;
slab(hull,0,.955,2.358,2.63,.042,.05);
const wheelGroups=[];
for(let j of [-1,1])for(let z of [-1.61,1.59]){
 let w=new T.Group();car.add(w);w.position.set(j*1.16,0,z);w.name='wheel';wheelGroups.push(w);
 const disc=(ma,x,d,r)=>panelPart(hubGeo,ma,x*j,0,0,d,r,r,w);
 disc(tire,0,.395,.475);disc(trim,.197,.027,.375);disc(silver,.21,.022,.325);disc(carbon,.225,.024,.292);disc(silver,.25,.053,.081);
 for(let i=0;i<7;i++){
  let a=i*Math.PI*2/7;
  slab(silver,.242*j,.172*Math.cos(a),.172*Math.sin(a),.039,.278,.043,w).rotation.x=a+.18;
 }
 for(let k of [-1,1])panelPart(new T.TorusGeometry(.436,.042,7,36).rotateY(Math.PI/2),tire,j*k*.162,0,0,1,1,1,w)
}
// Combine static details by finish to keep the draw count manageable on phones.
function consolidate(parent){
 const groups=new Map();
 for(let m of [...parent.children])if(m.isMesh){
  if(!groups.has(m.material))groups.set(m.material,[]);
  groups.get(m.material).push(m);
 }
 for(const [ma,parts] of groups){
  const data={position:[],normal:[],uv:[]};
  for(const part of parts){
   part.updateMatrix();
   const geo=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();geo.applyMatrix4(part.matrix);
   for(const name in data){const attr=geo.getAttribute(name);data[name].push(...(attr?attr.array:new Float32Array(geo.attributes.position.count*2)))}
   parent.remove(part);geo.dispose()
  }
  let g=new T.BufferGeometry();for(const name in data)g.setAttribute(name,new T.Float32BufferAttribute(data[name],name==='uv'?2:3));
  let m=mesh(g,ma,0,0,0,parent);m.castShadow=true;m.receiveShadow=true
 }
}
wheelGroups.forEach(consolidate);consolidate(car);
const shadowTex=document.createElement('canvas');shadowTex.width=128;shadowTex.height=128;let sh=shadowTex.getContext('2d'),grad=sh.createRadialGradient(64,64,6,64,64,64);grad.addColorStop(0,'rgba(18,37,60,.65)');grad.addColorStop(1,'rgba(18,37,60,0)');sh.fillStyle=grad;sh.fillRect(0,0,128,128);const shadow=mesh(new T.PlaneGeometry(5.5,8),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false}),0,0,0);shadow.rotation.x=-Math.PI/2;
const jetMat=new T.MeshBasicMaterial({color:0x7efcff,transparent:true,opacity:.63,depthWrite:false,blending:T.AdditiveBlending});let jets=[];for(let o of [-.938,.938]){let m=mesh(new T.ConeGeometry(.105,4,12,1,true),jetMat,o,-.095,3.7,car);m.rotation.x=Math.PI/2;jets.push(m)}
const trails=new T.Group();scene.add(trails);let sparkGeo=new T.BufferGeometry(),sparkPositions=new Float32Array(120*6);sparkGeo.setAttribute('position',new T.BufferAttribute(sparkPositions,3));let sparkMat=new T.LineBasicMaterial({color:0xc8ffff,transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false});let streaks=new T.LineSegments(sparkGeo,sparkMat);streaks.frustumCulled=false;scene.add(streaks);
let state='menu',distance=10,speed=0,offset=0,lateral=0,energy=100,total=0,elapsed=0,count=0,launch=0,jumpHeight=0,padCooldown=0,toastTime=0,sector=0,shake=0;
const keys={left:false,right:false,brake:false,boost:false},mobile=matchMedia('(pointer:coarse)').matches||innerWidth<700;
if(mobile){document.body.classList.add('touchmode');$('boostlabel').textContent='BOOST ENERGY';}
const fmt=t=>{let m=Math.floor(t/60),s=Math.floor(t%60),ms=Math.floor(t%1*1000);return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+'.'+String(ms).padStart(3,'0')};
let best=0;try{best=Number(localStorage.getItem('petalrush-best'))||0}catch{}if(best)$('bestInfo').textContent='PERSONAL BEST  '+fmt(best);
function showToast(t){$('toast').textContent=t;$('toast').style.opacity=1;toastTime=1.6}
function panel(name){for(let id of ['menu','paused','finish'])$(id).classList.toggle('hidden',id!==name);$('overlay').classList.toggle('hidden',!name);$('touch').classList.toggle('hidden',!!name);}
function clearKeys(){for(let k in keys)keys[k]=false;document.querySelectorAll('.touchkey').forEach(e=>e.classList.remove('active'))}
let stun=0,race=true,audio,combo=0,topCombo=0,chainTimer=0,roll=0,tricks=0,boostLock=false,lastCount=0;
const place=()=>1+bots.filter(b=>b.s>distance).length;
const ord=n=>['','1st','2nd','3rd','4th','5th'][n];
function fx(freq,end,len=.13,vol=.045,type='sine'){
 if(!audio||!settings.volume)return;vol*=settings.volume/100;
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g);g.connect(audio.destination);o.start();o.stop(t+len);
}
const bots=[0x07e2ce,0xffb018,0x8862ff,0x248cff].map((color,i)=>{
 const model=car.clone(),paint=hull.clone(),dot=document.createElement('b');
 paint.color.setHex(color);
 for(let m of model.children){if(m.material===hull)m.material=paint;if(m.material===rearLamp)m.material=rearLamp.clone();if(m.material===jetMat)m.visible=false}
 dot.style.background='#'+color.toString(16).padStart(6,'0');$('progress').parentElement.appendChild(dot);
 const shade=shadow.clone();scene.add(model,shade);
 return {model,shade,dot,i,s:0,x:0,v:0};
});
let saved;
try{saved=JSON.parse(localStorage.getItem('petal-story'));if(![2,3].includes(saved?.act))saved=null}catch{}
function saveStory(data){
 saved=data;$('continue').hidden=!data;
 if(data)$('continue').textContent='Continue · '+(data.act===2?'II   '+({2:'Coral Sound',3:'Sunset Cliffs'}[data.stage]||'Windmill Valley'):'III   Sky Citadel');
 try{if(data)localStorage.setItem('petal-story',JSON.stringify(data));else localStorage.removeItem('petal-story')}catch{}
}
saveStory(saved);
function mode(value){
 race=value;
 $('grand').setAttribute('aria-pressed',race);$('solo').setAttribute('aria-pressed',!race);
 $('practice').hidden=$('practice2').hidden=!race; $('start').textContent=race?'Start adventure':'Start time trial'; $('continue').hidden=!race||!saved;
 $('intro').textContent=race?'Race four rivals, explore three landscapes and face the Sky Guardian. Keep your coins across all three acts.':'Chase your fastest finish. Chain five coins for a speed burst. Tap boost in the air to roll and turbo on landing.';
 $('split').textContent=race?'I · SKY RACE':'TIME TRIAL';
 best=0;try{best=Number(localStorage.getItem(race?'petalrush-race':'petalrush-best'))||0}catch{}
 $('bestInfo').textContent=(best?'BEST  '+fmt(best)+'   ·   ':'')+(race?'I   RACE    /    II   VALLEY    /    III   CITADEL':'3.6 KM   /   AUTO-ACCELERATION');
}
$('grand').onclick=()=>mode(true);$('solo').onclick=()=>mode(false);
$('back').onclick=$('home').onclick=()=>{state='menu';clearKeys();panel('menu');document.body.classList.add('home');speed=launch=jumpHeight=lateral=roll=0;mode(race)};
mode(true);
function resetRace(){
 document.body.classList.remove('home');
 try{{audio??=new AudioContext();audio.resume()}}catch{}
 stun=combo=topCombo=tricks=chainTimer=roll=lastCount=0;boostLock=false;
 for(let b of bots){b.s=17+Math.floor(b.i/2)*9;b.x=b.i%2?4:-4;b.v=0}
}
function rivals(dt){
 for(let b of bots){
 const {i,model,shade,dot}=b;
 const active=race&&state!=='menu';
 dot.hidden=!active;model.visible=shade.visible=active&&b.s>distance-1.5&&b.s<distance+250;
 if(!active)continue;
 if(state==='race'){
 let lane=(i%2?1:-1)*(3.4+2*Math.sin(elapsed*1.4+i*3));
 for(let o of obstacles)if(o.s>b.s&&o.s-b.s<62&&Math.abs(o.o-lane)<2.4)lane=o.o?0:(i%2?5:-5);
 const old=b.s;
 b.x+=clamp(lane-b.x,-dt*9,dt*9);
 let target=87+i*5.4+Math.sin(elapsed*1.2+i*2)*5+((elapsed+i*2)%8<1.25?14:0);
 b.v=lerp(b.v,target,1-Math.exp(-dt*1.65));b.s+=b.v*dt;
 if(old>=distance-speed*dt&&b.s<distance){showToast('PASS  +15 BOOST');energy=Math.min(100,energy+15);fx(370,950,.24)}
 }
 dot.style.left=clamp(b.s/LENGTH*100,0,100)+'%';
 if(!model.visible)continue;
 let lift=0;for(let r of ramps)if(b.s>=r&&b.s<r+85)lift=4*Math.sin(Math.PI*(b.s-r)/85);
 model.position.copy(pos(b.s,b.x,.485+lift));model.rotation.set(Math.atan((y(b.s+1)-y(b.s-1))*.5),-angle(b.s),0,'YXZ');
 for(let w of model.children)if(w.name==='wheel')w.rotation.x=-b.s/.475;
 shade.position.copy(pos(b.s,b.x,.04));shade.rotation.z=-angle(b.s);
 }
}
function trick(){
 if(state==='race'&&launch>.38&&!roll){roll=launch;fx(210,1150,.4);showToast('BARREL ROLL')}
}
window.addEventListener('keydown',e=>{if(!e.repeat&&mapping[e.code]==='boost')trick()});
document.querySelector('.boostkey').addEventListener('pointerdown',trick);
const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffdd54}),48);sparks.frustumCulled=false;scene.add(sparks);
let flash=0;
function burst(){flash=.34}
function animateBurst(dt){
 flash=Math.max(0,flash-dt);sparks.visible=flash>0;if(!flash)return;
 for(let i=0;i<48;i++){let a=i*2.4,k=(.34-flash)*(5+i%9);dummy.position.copy(pos(distance-(i%7)*k*.4,offset+Math.cos(a)*k,1.4+jumpHeight+Math.sin(a)*k));dummy.scale.set(.22*flash,.31*flash,.8*flash);dummy.rotation.set(a,a,0);dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix)}
 sparks.instanceMatrix.needsUpdate=true;
}

function start(){if(state==='quest')return;document.activeElement?.blur();resetRace();state='count';distance=10;speed=0;offset=lateral=elapsed=total=sector=launch=jumpHeight=padCooldown=toastTime=shake=0;energy=100;count=3;clearKeys();for(let r of rings){r.taken=false;r.m.visible=true}for(let o of obstacles){o.hit=false}panel(null);$('count').classList.remove('hidden');$('toast').style.opacity=0;updateHUD();}
function pause(){if(state==='race'||state==='count'){state=state==='count'?'pausedcount':'paused';clearKeys();panel('paused');$('count').classList.add('hidden')}else if(state==='paused'||state==='pausedcount'){state=state==='pausedcount'?'count':'race';panel(null)}}
function finish(){state='finish';clearKeys();let record=!best||elapsed<best;if(record){best=elapsed;try{localStorage.setItem(race?'petalrush-race':'petalrush-best',best)}catch{}}$('finalTime').textContent=fmt(elapsed);$('finalRings').textContent=total;$('finishLabel').textContent=record?'NEW PERSONAL BEST':'CIRCUIT COMPLETE';$('finalBest').textContent='Personal best: '+fmt(best)+' · Keep chasing the perfect line.';$('finish').querySelector('h1').textContent=race?(place()===1?'VICTORY!':ord(place()).toUpperCase()+' PLACE'):'FINISHED!';
$('finalBest').textContent='Best '+fmt(best)+' · Longest chain '+topCombo+' · Rolls '+tricks;fx(330,1320,.7);if(race){enterStory({act:2,coins:total,rank:ord(place()),time:fmt(elapsed)})}else panel('finish')}
$('start').onclick=$('reset').onclick=$('retry').onclick=$('again').onclick=start;$('pause').onclick=pause;$('resume').onclick=pause;
const mapping={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',ShiftLeft:'boost',ShiftRight:'boost',Space:'boost'};
window.addEventListener('keydown',e=>{if(state==='quest')return;if(mapping[e.code]){e.preventDefault();keys[mapping[e.code]]=true}if(e.code==='Escape'&&!e.repeat)pause();if(e.code==='KeyR'&&!e.repeat)start();if(e.target?.tagName!=='BUTTON'&&e.code==='Enter'&&!e.repeat&&(state==='menu'||state==='finish'))start()});window.addEventListener('keyup',e=>{if(mapping[e.code])keys[mapping[e.code]]=false});
document.querySelectorAll('.touchkey').forEach(el=>{let key=el.dataset.key;el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);keys[key]=true;el.classList.add('active')});let off=e=>{keys[key]=false;el.classList.remove('active')};el.addEventListener('pointerup',off);el.addEventListener('pointercancel',off);el.addEventListener('lostpointercapture',off)});
window.addEventListener('blur',()=>{if(state==='race'||state==='count')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&(state==='race'||state==='count'))pause()});
function updateHUD(){
$('rank').textContent=race?ord(place())+' / 5':'';
$('chain').textContent=combo>1?combo+' × CHAIN':'';
document.querySelector('.boostkey').textContent=launch>.38&&!roll?'ROLL':'BOOST';
if(launch>.38&&!roll)$('boostlabel').textContent=mobile?'TAP TO ROLL':'SHIFT TO ROLL';
else $('boostlabel').textContent=mobile?'BOOST ENERGY':'BOOST · SHIFT';$('rings').textContent=String(total).padStart(3,'0');$('boost').style.width=energy+'%';$('speed').textContent=Math.round(speed*3.6);$('time').textContent=fmt(elapsed);$('progress').style.width=clamp(distance/LENGTH*100,0,100)+'%';$('sector').textContent='0'+(sector+1)+' / 03';$('sectorName').textContent=districts[sector];$('hint').textContent=padCooldown>.1?'Boost engaged!':launch>0?'Airborne!':'Collect coins to recharge';}
const camPos=new T.Vector3(),lookPos=new T.Vector3();let previous=performance.now(),hudDelay=0;let particles=Array.from({length:120},()=>({x:rr(-25,25),y:rr(-5,15),s:rr(0,115)}));
let boosting=false;function frame(now){if(state==="quest"){requestAnimationFrame(frame);previous=now;return}for(const m of scenery){const depth=-m.boundingSphere.center.z-distance;const far=depth>125+settings.quality*44;
m.visible=depth>-160&&depth<300+settings.quality*80&&!(far&&['petals','stone','reflector'].includes(m.name));
if(m.name==='leaves')m.geometry=far?batches.petals.geo:batches.leaves.geo;
m.castShadow=Math.abs(depth)<130}requestAnimationFrame(frame);let dt=Math.min(.06,(now-previous)/1000);previous=now;let clock=now/1000;waterfallMat.uniforms.time.value=clock;
if(state==='count'){count-=dt;if(lastCount!==Math.ceil(count)){lastCount=Math.ceil(count);fx(count>0?480:960,count>0?480:960,.18)}$('count').classList.remove('hidden');$('count').textContent=count>0?Math.ceil(count):'GO!';if(count<=0){state='race';showToast('GO!');$('count').classList.add('hidden');}}
simulate(dt,simulateRace);
function simulateRace(dt){
if(energy<1)boostLock=true;if(!keys.boost||energy>=18)boostLock=false;
rivals(dt);
let accelerating=state==='race';boosting=accelerating&&((keys.boost&&!boostLock&&energy>1)||padCooldown>0);
if(accelerating){elapsed+=dt;chainTimer-=dt;if(chainTimer<=0)combo=0;let prev=distance;let steer=(keys.right?1:0)-(keys.left?1:0);let max=padCooldown>0?122:boosting?106:78;stun=Math.max(0,stun-dt);let target=stun>0?41:keys.brake?26:max;if(Math.abs(offset)>6.8)target*=.84;speed=lerp(speed,target,1-Math.exp(-dt*(boosting?2.5:1.35)));if(keys.boost&&!boostLock&&energy>1&&padCooldown<=0)energy=Math.max(0,energy-dt*47);else energy=Math.min(100,energy+dt*2.2);lateral=lerp(lateral,steer*(8+speed*.082),1-Math.exp(-dt*8));offset=clamp(offset+lateral*dt,-7.1,7.1);if(Math.abs(offset)>=7.1)shake=.14;distance+=speed*dt;padCooldown=Math.max(0,padCooldown-dt);
for(let p of pads){if(prev<p.s+4&&distance>=p.s&&Math.abs(offset-p.o)<2.35&&padCooldown===0){padCooldown=1.1;energy=Math.min(100,energy+12);showToast('BOOST PAD');}}
for(let r of rings){if(r.s>distance+10||r.s<prev-5||r.taken)continue;if(Math.abs(distance-r.s)<3.7&&Math.abs(offset-r.o)<1.65){r.taken=true;total+=1;combo++;chainTimer=.52;topCombo=Math.max(combo,topCombo);
fx(620+combo%5*90,920+combo%5*90);burst();
if(combo%5===0){padCooldown=Math.max(padCooldown,.79);showToast(combo+' COINS · TURBO');fx(260,980,.35)}energy=Math.min(100,energy+3);r.m.visible=false;}}
for(let o of obstacles){if(!o.hit&&distance>=o.s-2&&prev<o.s+1&&Math.abs(offset-o.o)<2.25&&jumpHeight<.7){o.hit=true;stun=.74;combo=0;padCooldown=0;fx(122,32,.38,.09,'triangle');speed*=.31;total=Math.max(0,total-3);energy=Math.max(0,energy-12);shake=.7;showToast('IMPACT · -3 COINS')}}
for(let r of ramps){if(prev<r&&distance>=r){launch=1.0;roll=0;showToast(mobile?'TAP BOOST TO ROLL':'TAP SHIFT TO ROLL');energy=Math.min(100,energy+10)}}
if(launch>0){launch=Math.max(0,launch-dt);if(launch===0&&roll){tricks++;roll=0;padCooldown=1.95;energy=Math.min(100,energy+18);burst();showToast('PERFECT LANDING');fx(160,910,.48)}
jumpHeight=4.4*Math.sin(Math.PI*(1-launch))}else jumpHeight=0;
let nextSector=Math.min(2,Math.floor(distance/1200));if(nextSector>sector){sector=nextSector;showToast(districts[sector]+' · '+fmt(elapsed))}
if(distance>=LENGTH){distance=LENGTH;finish()}
} else if(state==='menu'){distance=17;offset=Math.sin(clock*.4)*.25;}
}

if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').style.opacity=0;}
shake=Math.max(0,shake-dt*2.5);
animateBurst(dt);const pitch=Math.atan((y(distance+1)-y(distance-1))*.5);
const cp=pos(distance,offset,.486+jumpHeight);car.position.copy(cp);car.rotation.set(pitch,-angle(distance)-lateral*.007,-lateral*.0018+(roll?Math.PI*2*(1-launch/roll):0),'YXZ');
shadow.position.copy(pos(distance,offset,.035));shadow.rotation.set(pitch-Math.PI/2,-angle(distance),0,'YXZ');shadow.scale.setScalar(1+jumpHeight*.14);shadow.material.opacity=1-jumpHeight*.11;
for(let j of jets){j.visible=boosting;j.scale.y=.48+.08*Math.sin(clock*74);j.position.z=2.607+2*j.scale.y}
rearLamp.color.setHex(keys.brake?0xff9584:0xff102b);
for(let wheel of wheelGroups)wheel.rotation.x=-distance/.475;
for(let r of rings){let vis=!r.taken&&r.s>distance-40&&r.s<distance+320;r.m.visible=vis;if(vis){r.m.rotation.y=clock*3+r.s*.02;let arc=0;for(let q of ramps)if(r.s>q&&r.s<q+90)arc=4.4*Math.sin(Math.PI*(r.s-q)/90);r.m.position.y=y(r.s)+arc+1.48+Math.sin(clock*3+r.s*.06)*.15}}
for(let o of obstacles)o.g.visible=o.s>distance-40&&o.s<distance+450;
const chase=pos(distance-9.35,offset*.85,4.25+jumpHeight*.67+(boosting?.3:0));birds(dt,clock,cp);if(settings.reduced)shake=0;chase.x+=shake*(Math.random()-.5);chase.y+=shake*(Math.random()-.5);const look=pos(distance+18,offset*.42,.72+jumpHeight*.28);
if(state==='menu'){
 const portrait=innerWidth<innerHeight;
 const eye=pos(distance-(portrait?8.2:6.65),-4.6+(settings.reduced?0:.48*Math.sin(clock*.45)),2.4);
 const aim=pos(distance,0,portrait?.47:.89);
 camera.position.copy(eye);camera.lookAt(aim);camera.rotateY(portrait?0:Math.atan(.205*camera.aspect));rig.update(camera,dt,aim,null,10);camera.fov=portrait?68:49;camera.updateProjectionMatrix();renderRace();return;
}
camPos.copy(chase);lookPos.copy(look)
camera.position.copy(camPos);camera.lookAt(lookPos);
if(state==='finish'&&!settings.reduced){
 camera.position.copy(pos(distance-6,4*Math.sin(clock*.45),2.3));camera.lookAt(cp)
}
rig.update(camera,dt,cp,null,state==='race'?45:11);
camera.position.y=Math.max(camera.position.y,y(-camera.position.z)+1.2);
camera.fov=lerp(camera.fov,(mobile?69:62)+(settings.reduced?0:boosting?9:speed*.035),1-Math.exp(-dt*4));camera.updateProjectionMatrix();
streaks.visible=boosting&&!settings.reduced;let k=0;if(boosting)for(let p of particles){p.s-=dt*(speed+70);if(p.s<0){p.s+=115;p.x=rr(-24,24);p.y=rr(-3,14)}let z=distance+p.s;let v=pos(z,p.x,p.y);sparkPositions[k++]=v.x;sparkPositions[k++]=v.y;sparkPositions[k++]=v.z;sparkPositions[k++]=v.x;sparkPositions[k++]=v.y;sparkPositions[k++]=v.z+3.5}sparkGeo.attributes.position.needsUpdate=true;
$('vignette').style.opacity=boosting?.34:0;hudDelay+=dt;if(hudDelay>.085){hudDelay=0;updateHUD()}renderRace();}
window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
requestAnimationFrame(frame);

import {adventure} from './quest.js';
const story=adventure(T,renderer,fx,saveStory,()=>{state='finish';$('home').onclick()});
function enterStory(data){state='quest';clearKeys();panel(null);document.body.classList.remove('home');story.begin(data)}
$('continue').onclick=()=>{if(saved){try{{audio??=new AudioContext();audio.resume()}}catch{}enterStory(saved)}};

$('practice').onclick=()=>{
 try{{audio??=new AudioContext();audio.resume()}}catch{}
 enterStory({act:3,practice:true,coins:0})
};

$('practice2').onclick=()=>{
 try{{audio??=new AudioContext();audio.resume()}}catch{}
 enterStory({act:2,practice:true,coins:0})
};
