import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createInterface} from 'node:readline';
const temp=await mkdtemp(join(tmpdir(),'talentshield-smoke-'));
const alpha=randomBytes(32).toString('hex'),review=randomBytes(32).toString('hex'),beta=randomBytes(32).toString('hex');
// Do not inherit real TS model/API credentials or provider telemetry settings.
const env={PATH:process.env.PATH,HOME:process.env.HOME,TS_ALPHA_VIEW_TOKEN:alpha,TS_ALPHA_REVIEW_TOKEN:review,TS_BETA_VIEW_TOKEN:beta,TS_STATE_DB:join(temp,'state.sqlite')};
const child=spawn(process.execPath,['scripts/server.mjs','--port','0'],{env,stdio:['ignore','pipe','pipe']});
const lines=createInterface({input:child.stdout});
let startupTimer,stderr='';child.stderr.on('data',chunk=>stderr+=chunk);
try{
 const port=await new Promise((resolve,reject)=>{
  startupTimer=setTimeout(()=>reject(Error('server did not start')),15000);
  child.once('exit',code=>reject(Error('server exited '+code)));
  lines.on('line',line=>{const match=line.match(/ready on port (\d+)/);if(match){clearTimeout(startupTimer);resolve(Number(match[1]))}});
 });
 const url='http://127.0.0.1:'+port,samples=[];
 async function call(path,token,body){
  const method=body?'POST':'GET';
  const response=await fetch(url+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(path.startsWith('/api/v2/'))samples.push({path,method,status:response.status,request:body,response:await response.clone().json()});return response;
 }
 const home=await call('/');assert.equal(home.status,200);const html=await home.text();assert.match(html,/OpenAPI & tools/);const {Script}=await import('node:vm');new Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);assert.ok(home.headers.get('Content-Security-Policy'));
 const legacy=await (await call('/api/health')).json();assert.equal(legacy.version,'2.0.0');
 const contract=await (await call('/openapi.json')).json();assert.equal(contract.openapi,'3.1.0');
 assert.equal((await call('/api/v2/tools')).status,401);
 const query={query:'How often can staff work from home?',k:1};
 const a=await (await call('/api/v2/ask',alpha,query)).json(),b=await (await call('/api/v2/ask',beta,query)).json();
 assert.match(a.answer,/three days/);assert.match(b.answer,/one day/);
 assert.equal((await call('/api/v2/reviews',alpha,{draftId:a.draftId,action:'approve_evidence'})).status,403);
 assert.equal((await call('/api/v2/reviews',review,{draftId:a.draftId,action:'approve_evidence'})).status,200);
 const audit=await (await call('/api/v2/audit',review)).json();assert.equal(audit.scope,'sqlite_local_synthetic');assert.ok(audit.events.some(e=>e.type==='review_draft'));
 assert.equal((await call('/api/v2/tools/call',alpha,{name:'get_policy_chunk',arguments:{id:'B-01'}})).status,404);
 const evals=await (await call('/api/v2/rag-evaluation',alpha)).json();assert.equal(evals.pass,true);
 const listing=await call('/api/v2/tools',alpha);assert.equal(listing.status,200);
 const tools=await call('/api/v2/tools/call',alpha,{name:'retrieve_policy',arguments:query});assert.equal(tools.status,200);
 const qkv=await call('/api/v2/tools/call',alpha,{name:'inspect_attention',arguments:{jobSkill:'python',evidenceSkill:'sql'}});assert.equal(qkv.status,200);
 const source=await call('/api/v2/tools/call',alpha,{name:'get_policy_chunk',arguments:{id:'A-01'}});assert.equal(source.status,200);
 const reviews=await call('/api/v2/reviews',alpha);assert.equal(reviews.status,200);
 const unknown=await call('/api/v2/ask',alpha,{query:'Capital of Mars?'});assert.equal(unknown.status,200);
 console.log(JSON.stringify({status:'pass',entryPoint:'real Node HTTP socket',openapi:contract.openapi,alphaAndBetaDistinct:true,reviewerAuthorization:true,persistentStore:audit.scope,ragMetrics:evals.metric}));
 if(process.env.TS_CONTRACT_CHECK==='1'){const validation=spawnSync('python',['scripts/check-contract.py'],{input:JSON.stringify(samples),encoding:'utf8'});assert.equal(validation.status,0,validation.stderr);console.log(validation.stdout.trim())}
 if(process.env.TS_GRAPH_SMOKE==='1'){const {createClientGraph,runGraph}=await import('../examples/langgraph-client/client.mjs');const out=await runGraph(createClientGraph({token:alpha,port}),'How often can staff work from home?');assert.match(out.answer,/three days/);assert.ok(out.trace.includes('verify_exact_sources'));console.log('LangGraph: actual local HTTP retrieval plus independent source validation passed.')}
 if(process.env.TS_BROWSER_SMOKE==='1'){
  const {createRequire}=await import('node:module');
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({headless:true,...(process.env.TS_CHROMIUM?{executablePath:process.env.TS_CHROMIUM}:{}),args:['--no-sandbox']});
  try{
   const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
   await page.getByRole('button',{name:'OpenAPI & tools'}).click();
   await page.locator('#secure-token').fill(alpha);
   assert.equal(await page.getByRole('button',{name:'Approve policy evidence'}).isEnabled(),false);
   await page.getByRole('button',{name:'Retrieve and cite'}).click();await page.locator('#secure-result').filter({hasText:'three days'}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Approve policy evidence'}).isEnabled(),true);
   await page.locator('#secure-question').fill('Unrelated fictional question');
   assert.equal(await page.getByRole('button',{name:'Approve policy evidence'}).isEnabled(),false);
   await page.locator('#secure-question').fill('How often can staff work from home?');
   await page.locator('#secure-token').fill(beta);assert.match(await page.locator('#secure-result').textContent(),/Run a request/);
   await page.getByRole('button',{name:'Retrieve and cite'}).click();await page.locator('#secure-result').filter({hasText:'one day'}).waitFor();
   await page.getByRole('button',{name:'Available tools'}).click();
   await page.locator('#secure-result').filter({hasText:'synthetic_read_only'}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Approve policy evidence'}).isEnabled(),false);
   await page.getByRole('button',{name:'Overview',exact:true}).click();await page.getByRole('button',{name:'OpenAPI & tools'}).click();assert.equal(await page.locator('#secure-token').inputValue(),'');assert.equal(errors.length,0,errors.join(';'));
   console.log('Browser: secure console rendered, both tenant answers displayed, token and previous context cleared, no page errors.');
  }finally{await browser.close()}
 }
}finally{
 clearTimeout(startupTimer);lines.close();if(child.exitCode===null){child.kill('SIGTERM');await once(child,'exit')}
 await rm(temp,{recursive:true,force:true});
 if(stderr&&!stderr.includes('ExperimentalWarning'))console.error(stderr);
}
