import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const engine=await readFile('src/engine.js','utf8'),ui=await readFile('src/index.html','utf8'),api=await readFile('src/api.js','utf8');
await writeFile('dist/server/index.js',engine+'\nconst PAGE='+JSON.stringify(ui)+';\n'+api);
// Optional hosting manifest; ordinary GitHub checkouts build without a Site identity.
try { await copyFile('.openai/hosting.json','dist/.openai/hosting.json'); } catch(e) { if(e.code!=='ENOENT') throw e; }
