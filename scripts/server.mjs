import {createServer} from 'node:http';
await import('./build.mjs');
const {default:app}=await import('../dist/server/index.js');
const arg=(name,fallback)=>{const i=process.argv.indexOf(name);return i>=0?process.argv[i+1]:fallback};
const env=Object.fromEntries(['TS_ALPHA_VIEW_TOKEN','TS_ALPHA_REVIEW_TOKEN','TS_BETA_VIEW_TOKEN','TS_BETA_REVIEW_TOKEN'].map(k=>[k,process.env[k]]));
if(process.env.TS_STATE_DB){
 const {createLocalStore}=await import('../src/local-store.mjs');
 env.TS_STORE=createLocalStore(process.env.TS_STATE_DB);
}
if(process.env.TS_LOCAL_MODEL){
 const {buildLocalPlanner}=await import('../src/local-model.mjs');
 env.TS_LOCAL_MODEL_PLANNER=buildLocalPlanner({model:process.env.TS_LOCAL_MODEL});
}
const server=createServer(async(req,res)=>{
 try{
  const method=req.method||'GET',opts={method,headers:Object.fromEntries(Object.entries(req.headers).filter(([,v])=>typeof v==='string'))};
  if(!['GET','HEAD'].includes(method)){opts.body=req;opts.duplex='half'}
  const r=await app.fetch(new Request('http://localhost'+req.url,opts),env);
  res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());
 }catch{res.writeHead(400,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'invalid_request'}))}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=5000;
server.listen(Number(arg('--port',process.env.PORT||5173)),arg('--host','127.0.0.1'),()=>console.log('TalentShield synthetic lab ready on port '+server.address().port));

process.on('SIGTERM',()=>server.close(()=>{env.TS_STORE?.close();process.exit(0)}));
