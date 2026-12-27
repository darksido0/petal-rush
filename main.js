import {preload} from './AssetManager.js'
try{
 await preload()
 await import('./game.js')
 document.querySelector('#loading').remove()
}catch(e){document.querySelector('#loading').textContent='Could not launch. Check WebGL 2 support and reload.';console.error(e)}
