import {readFile,writeFile} from 'node:fs/promises';
const engine=await readFile('src/engine.js','utf8'),exp=await readFile('src/engine-export.js','utf8');
const {fixtures}=await import('data:text/javascript;base64,'+Buffer.from(engine+'\n'+exp).toString('base64'));
await writeFile('fixtures/records.json',JSON.stringify(fixtures.docs.filter((_,i)=>i%30===0),null,2)+'\n');
