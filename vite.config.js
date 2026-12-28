import {copyFileSync,readdirSync} from 'node:fs'
export default {build:{target:'esnext'},base:'./',plugins:[{name:'game-assets',transformIndexHtml:{order:'pre',handler(html){
 // The static Pages checkout needs the import map. Vite bundles these modules.
 return html.replace(/<script type="importmap">.*?<\/script>/,'')
}},writeBundle(){
 for(const f of readdirSync('.'))if(/\.(webp|jpg|glb|txt)$/.test(f))copyFileSync(f,'dist/'+f)
}}]}
