import {copyFileSync,readdirSync} from 'node:fs'
export default {build:{target:'esnext'},base:'./',plugins:[{name:'game-assets',writeBundle(){
 for(const f of readdirSync('.'))if(/\.(webp|jpg|glb|txt)$/.test(f))copyFileSync(f,'dist/'+f)
}}]}
