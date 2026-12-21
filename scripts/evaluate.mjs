import {readFile,writeFile,mkdir} from 'node:fs/promises';
const engine=await readFile('src/engine.js','utf8'),exp=await readFile('src/engine-export.js','utf8');
const {evaluate}=await import('data:text/javascript;base64,'+Buffer.from(engine+'\n'+exp).toString('base64'));
const result=evaluate();await mkdir('docs',{recursive:true});await writeFile('docs/evaluation.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({corpus:result.corpus,security:result.security.filter(x=>x.passed).length+'/'+result.security.length,fairness:result.fairness.filter(x=>x.passed).length+'/'+result.fairness.length,credential:result.credentialCases.filter(x=>x.passed).length+'/'+result.credentialCases.length,extraction:result.extraction,latency:result.latency},null,2));
