import {createServer} from 'node:http';
await import('./build.mjs');const {default:app}=await import('../dist/server/index.js');
const arg=(name,fallback)=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:fallback};
createServer(async(req,res)=>{let r=await app.fetch(new Request('http://localhost'+req.url,{method:req.method}));res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text())}).listen(Number(arg('--port',process.env.PORT||5173)),arg('--host','0.0.0.0'),()=>console.log('TalentShield synthetic lab ready'));
