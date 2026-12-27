import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {settings} from './UIManager.js'
import {light} from './Environment.js'
let composer,base,grade,fxaa,last=0,avg=20,frames=0,scale=1,quality=-1
const size=new T.Vector2()
function setup(r){
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType})
 rt.depthTexture=new T.DepthTexture(1,1)
 composer=new EffectComposer(r,rt)
 base=new RenderPass(null,null)
 grade=new ShaderPass({
 uniforms:{tDiffuse:{value:null},depth:{value:null},pixel:{value:new T.Vector2()},near:{value:.15},power:{value:.04}},
 vertexShader:FXAAShader.vertexShader,
 fragmentShader:`
 varying vec2 vUv;
 uniform sampler2D tDiffuse,depth;
 uniform vec2 pixel;
 uniform float near,power;
 float z(vec2 p){return near/max(.00001,1.-texture2D(depth,p).r);}
 void main(){
  vec3 c=texture2D(tDiffuse,vUv).rgb;
  vec3 glow=vec3(0.);
  float center=z(vUv),ao=0.;
  for(int i=0;i<8;i++){
   float a=float(i)*.785398;
   vec2 dir=vec2(cos(a),sin(a))*pixel;
   vec3 s=texture2D(tDiffuse,vUv+dir*(3.+mod(float(i),2.)*4.)).rgb;
   glow+=min(max(s-1.22,0.),vec3(3.));
   float dz=(center-z(vUv+dir*4.))/center;
   ao+=smoothstep(.008,.035,dz)*(1.-smoothstep(.05,.14,dz));
  }
  c=c*(1.-ao*.016)+glow*power;
  c*=mix(vec3(.98,1.,1.035),vec3(1.025,1.,.976),smoothstep(.12,1.,c.g));
  gl_FragColor=vec4(c*(1.-.16*dot(vUv-.5,vUv-.5)),1.);
 }`
 })
 fxaa=new ShaderPass(FXAAShader)
 for(const pass of [base,grade,fxaa,new OutputPass()])composer.addPass(pass)
}
export function draw(r,scene,camera){
 const q=settings.quality,now=performance.now()
 if(!scene.environment)light(r,scene)
 if(q!==quality){quality=q;scale=1;frames=0}
 if(now-last<130)avg+=(now-last-avg)*.045
 last=now
 if(++frames>90){scale=T.MathUtils.clamp(scale+(avg>26?-.1:avg<18?.05:0),.65,1);frames=0}
 const ratio=Math.min(devicePixelRatio,[.88,1.18,1.5,2][q])*scale
 if(r.getPixelRatio()!==ratio)r.setPixelRatio(ratio)
 r.shadowMap.enabled=q>0;r.shadowMap.type=T.PCFSoftShadowMap
 if(q<2||!r.extensions.has('EXT_color_buffer_float'))return r.render(scene,camera)
 if(!composer)setup(r)
 r.getDrawingBufferSize(size)
 if(composer.renderTarget1.width!==size.x||composer.renderTarget1.height!==size.y){
  composer.setPixelRatio(1);composer.setSize(size.x,size.y)
 }
 base.scene=scene;base.camera=camera
 grade.uniforms.depth.value=composer.readBuffer.depthTexture
 grade.uniforms.near.value=camera.near
 grade.uniforms.power.value=q===3?.026:.016
 grade.uniforms.pixel.value.set(1/size.x,1/size.y)
 fxaa.uniforms.resolution.value.copy(grade.uniforms.pixel.value)
 composer.render()
}
