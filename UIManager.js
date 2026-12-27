const $=id=>document.getElementById(id)
export const settings={quality:matchMedia('(pointer:coarse)').matches?1:2,volume:65,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches}
try{Object.assign(settings,JSON.parse(localStorage.getItem('petal.video')))}catch{}
export function save(){try{localStorage.setItem('petal.video',JSON.stringify(settings))}catch{}}
const dialog=$('options')
for(const name of ['volume','quality','reduced']){
 const field=$(name),prop=name==='reduced'?'checked':'value'
 field[prop]=settings[name]
 field.oninput=()=>{settings[name]=name==='reduced'?field.checked:+field.value;save()}
}
$('settings').onclick=()=>dialog.showModal()
$('closeOptions').onclick=()=>dialog.close()
$('screen').hidden=!document.fullscreenEnabled
$('screen').onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{$('screen').textContent='Fullscreen unavailable'}}
window.addEventListener('keydown',e=>{if(dialog.open)e.stopImmediatePropagation()},true)
