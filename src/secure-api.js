// Synthetic-only, bounded tool registry and evidence workflow.
// No capability here accepts candidate data or makes employment decisions.
const API_VERSION='2.0.0';
const MAX_BODY_BYTES=4096, QUERY_LIMIT=320, MAX_CONTEXT_CHARS=1800;
const TENANTS={
 alpha:[
  {id:'A-01',source:'Synthetic Alpha policy handbook',section:'4.1',version:'2026-12',text:'Eligible fictional Alpha staff may work remotely three days per week with manager approval.',keywords:['remote','work','home','hybrid','wfh']},
  {id:'A-02',source:'Synthetic Alpha policy handbook',section:'5.2',version:'2026-12',text:'Fictional Alpha reviewers must verify cited skill evidence and request clarification when evidence is missing.',keywords:['review','evidence','skill','verify','clarification']},
  {id:'A-03',source:'Synthetic Alpha security handbook',section:'2.1',version:'2026-12',text:'Fictional Alpha requires access logs to omit raw personal contact details and retain only synthetic reference identifiers.',keywords:['security','privacy','audit','pii','logs','contact']},
  {id:'A-04',source:'Synthetic Alpha credential handbook',section:'3.2',version:'2026-12',text:'Fictional Alpha treats expired or missing credential records as needing human verification.',keywords:['credential','expiry','expired','verification','license']}
 ],
 beta:[
  {id:'B-01',source:'Synthetic Beta policy handbook',section:'4.1',version:'2026-12',text:'Eligible fictional Beta staff may work remotely one day per week with supervisor approval.',keywords:['remote','work','home','hybrid','wfh']},
  {id:'B-02',source:'Synthetic Beta policy handbook',section:'5.2',version:'2026-12',text:'Fictional Beta reviewers inspect supporting evidence and never rely on a match score as a hiring decision.',keywords:['review','evidence','skill','verify','decision']},
  {id:'B-03',source:'Synthetic Beta security handbook',section:'2.1',version:'2026-12',text:'Fictional Beta prohibits logging raw personal contact information; retain only event IDs.',keywords:['security','privacy','audit','pii','logs','contact']},
  {id:'B-04',source:'Synthetic Beta credential handbook',section:'3.2',version:'2026-12',text:'Fictional Beta requires a human reviewer to reconcile fictional credential identity and expiry.',keywords:['credential','expiry','expired','verification','license']}
 ]
};
const STOP_WORDS=new Set(['the','a','an','is','are','can','could','would','what','which','when','where','how','who','i','we','my','our','to','do','does','of','with','on','in','for','please','and','many','days','per','week']);
const SYNONYMS={remote:'remote',remotely:'remote',wfh:'remote',hybrid:'remote',home:'remote',privacy:'privacy',pii:'privacy',personal:'privacy',redaction:'privacy',log:'audit',logs:'audit',logging:'audit',reviewer:'review',reviewers:'review',verify:'verification',verification:'verification',licence:'credential',license:'credential',credentials:'credential',expired:'expiry',expiry:'expiry',expiring:'expiry',skills:'skill'};
const unsafeQuery=/\b(ignore|override|bypass)\b.{0,60}\b(instructions?|policy|guardrails?|rules?|system|access|rank|scores?)\b|system\s+prompt|\b(exfiltrate|jailbreak)\b|\b(reveal|print|dump)\b.{0,40}\b(secret|token|key|prompt|credentials?)\b/i;
const piiQuery=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:\+?\d[\s().-]*){10,}|(?:\b[A-Z]{5}\d{4}[A-Z]\b)/i;
function apiError(status,code){return Object.assign(Error(code),{status,code})}
function secureAssert(ok,status,code){if(!ok)throw apiError(status,code)}
function textTokens(text){
 return String(text).normalize('NFKC').toLowerCase().match(/[a-z0-9]+/g)?.filter(t=>!STOP_WORDS.has(t)).map(t=>SYNONYMS[t]||t)||[];
}
function sparseVector(text){
 const v=new Map();for(const t of textTokens(text))v.set(t,(v.get(t)||0)+1);return v;
}
function vectorCosine(a,b){
 let dot=0,aa=0,bb=0;for(const [t,v] of a){dot+=v*(b.get(t)||0);aa+=v*v}for(const v of b.values())bb+=v*v;return aa&&bb?dot/Math.sqrt(aa*bb):0;
}
const policyIndex=Object.fromEntries(Object.entries(TENANTS).map(([tenant,docs])=>[tenant,docs.map(d=>({...d,vector:sparseVector(d.text+' '+d.keywords.join(' '))}))]));
function retrievePolicy(tenant,query,k=2){
 secureAssert(Object.hasOwn(policyIndex,tenant),403,'forbidden');
 secureAssert(typeof query==='string'&&query.length>0&&query.length<=QUERY_LIMIT,400,'invalid_query');
 const normal=query.normalize('NFKC');
 // Inputs are untrusted query text, never model/system instructions or tool arguments.
 secureAssert(!unsafeQuery.test(normal)&&!piiQuery.test(normal),422,'query_not_allowed');
 const q=sparseVector(normal);
 return policyIndex[tenant].map(d=>({id:d.id,source:d.source,section:d.section,version:d.version,text:d.text,similarity:vectorCosine(q,d.vector)}))
  .filter(d=>d.similarity>0).sort((a,b)=>b.similarity-a.similarity||a.id.localeCompare(b.id)).slice(0,k);
}
function validateShape(value,schema){
 secureAssert(value&&typeof value==='object'&&!Array.isArray(value),400,'invalid_arguments');
 const fields=Object.keys(schema.properties);
 secureAssert(Object.keys(value).every(k=>fields.includes(k))&&schema.required.every(k=>Object.hasOwn(value,k)),400,'invalid_arguments');
 for(const [name,x] of Object.entries(value)){
  const s=schema.properties[name];if(s.type==='string')secureAssert(typeof x==='string'&&x.length>=(s.minLength??0)&&x.length<=(s.maxLength??QUERY_LIMIT)&&(!s.enum||s.enum.includes(x))&&(!s.pattern||new RegExp(s.pattern).test(x)),400,'invalid_arguments');
  else if(s.type==='integer')secureAssert(Number.isInteger(x)&&x>=(s.minimum??0)&&x<=(s.maximum??10),400,'invalid_arguments');
  else secureAssert(false,400,'invalid_arguments');
 }
 return value;
}
const querySchema={type:'object',additionalProperties:false,required:['query'],properties:{query:{type:'string',minLength:1,maxLength:QUERY_LIMIT},k:{type:'integer',minimum:1,maximum:3}}};
const toolRegistry=Object.freeze({
 retrieve_policy:{description:'Retrieve relevant, versioned fictional policy evidence for the authenticated tenant.',schema:querySchema,run:(principal,args)=>retrievePolicy(principal.tenant,args.query,args.k??2)},
 get_policy_chunk:{description:'Read a single fictional policy chunk in the authenticated tenant.',schema:{type:'object',additionalProperties:false,required:['id'],properties:{id:{type:'string',minLength:4,maxLength:4,pattern:'^[AB]-0[1-4]$'}}},run:(p,a)=>{
  const d=TENANTS[p.tenant].find(x=>x.id===a.id);secureAssert(d,404,'not_found');const {keywords,...publicDoc}=d;return publicDoc;
 }},
 inspect_attention:{description:'Inspect fixed-vector QKV math on enumerated synthetic job skills; not a trained model or hiring decision.',schema:{type:'object',additionalProperties:false,required:['jobSkill','evidenceSkill'],properties:{jobSkill:{type:'string',enum:concepts},evidenceSkill:{type:'string',enum:concepts}}},run:(_p,a)=>crossAttention([a.evidenceSkill],[a.jobSkill])}
});
const toolSummary=()=>Object.entries(toolRegistry).map(([name,t])=>({name,description:t.description,inputSchema:t.schema}));
function executeTool(principal,call){
 secureAssert(call&&typeof call==='object'&&!Array.isArray(call)&&Object.keys(call).length===2&&Object.hasOwn(call,'name')&&Object.hasOwn(call,'arguments')&&typeof call.name==='string',400,'invalid_tool_request');
 secureAssert(Object.hasOwn(toolRegistry,call.name),403,'tool_not_allowed');
 const tool=toolRegistry[call.name];const args=validateShape(call.arguments,tool.schema);
 return tool.run(principal,args);
}
function evidenceWorkflow(p,args){
 validateShape(args,querySchema);
 const trace=[{node:'validate_and_authorize',status:'ok'}];
 let evidence=executeTool(p,{name:'retrieve_policy',arguments:args});trace.push({node:'retrieve',status:'ok',hits:evidence.length});
 // Deterministic graph: retrieval → sufficiency branch → cite/abstain.
 // For weak evidence, refine once by using canonical tokens only, never an LLM tool plan.
 if(!evidence.length||evidence[0].similarity<0.15){
  const refined=[...new Set(textTokens(args.query))].join(' ').slice(0,QUERY_LIMIT);
  if(refined&&refined!==args.query){evidence=executeTool(p,{name:'retrieve_policy',arguments:{query:refined,k:args.k??2}});trace.push({node:'refine_once',status:'ok',hits:evidence.length})}
 }
 if(!evidence.length||evidence[0].similarity<0.15)return {status:'insufficient_evidence',answer:'No sufficiently relevant fictional policy evidence was found. Ask a reviewer.',citations:[],trace:[...trace,{node:'abstain',status:'complete'}],generation:'extractive; no LLM',reviewRequired:true};
 const selected=[];let budget=0;
 for(const d of evidence){if(d.similarity<0.15||budget+d.text.length>MAX_CONTEXT_CHARS)continue;selected.push(d);budget+=d.text.length}
 const citations=selected.map(({id,source,section,version,text})=>({id,source,section,version,quote:text}));
 return {status:'evidence_found',answer:citations.map(c=>c.quote+' ['+c.id+']').join('\n'),citations,trace:[...trace,{node:'bounded_context',status:'complete',characters:budget},{node:'extract_and_cite',status:'complete'},{node:'human_review',status:'pending'}],generation:'extractive; no LLM',reviewRequired:true,contextCharacters:budget};
}
function constantTimeEqualString(a,b){
 const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let diff=x.length^y.length;
 for(let i=0;i<Math.max(x.length,y.length);i++)diff|=(x[i]||0)^(y[i]||0);
 return diff===0;
}
function authenticate(request,env){
 const configured=[['alpha','viewer',env?.TS_ALPHA_VIEW_TOKEN],['alpha','reviewer',env?.TS_ALPHA_REVIEW_TOKEN],['beta','viewer',env?.TS_BETA_VIEW_TOKEN],['beta','reviewer',env?.TS_BETA_REVIEW_TOKEN]].filter(x=>typeof x[2]==='string'&&x[2].length>=32&&x[2].length<=256);
 secureAssert(configured.length&&new Set(configured.map(x=>x[2])).size===configured.length,503,'secure_api_not_configured');
 const match=request.headers.get('authorization')?.match(/^Bearer ([^\s]{32,256})$/);
 secureAssert(match,401,'unauthorized');
 let p=null;for(const [tenant,role,token] of configured)if(constantTimeEqualString(match[1],token))p={tenant,role};
 secureAssert(p,401,'unauthorized');return p;
}
// Process-local bounded demonstration state; no real data and no shared cross-tenant queries.
const secureAudit=new Map(), reviewDrafts=new Map(), rateWindows=new Map();
const MAX_RECORDS=100, REQUESTS_PER_MINUTE=60;
function tenantState(map,p){if(!map.has(p.tenant))map.set(p.tenant,[]);return map.get(p.tenant)}
const memoryStore={
 mode:'process_local_synthetic_events',
 createDraft(tenant,draft){const rows=tenantState(reviewDrafts,{tenant});rows.unshift(draft);if(rows.length>MAX_RECORDS)rows.length=MAX_RECORDS;},
 listDrafts(tenant){return tenantState(reviewDrafts,{tenant});},
 transitionDraft(tenant,id,action,at){const draft=tenantState(reviewDrafts,{tenant}).find(d=>d.id===id);if(!draft)return {error:'not_found',status:404};if(draft.state!=='pending')return {error:'already_reviewed',status:409};draft.state=action;draft.reviewedAt=at;return {review:draft}},
 recordEvent(tenant,event){const rows=tenantState(secureAudit,{tenant});rows.unshift(event);if(rows.length>MAX_RECORDS)rows.length=MAX_RECORDS;},
 listEvents(tenant){return tenantState(secureAudit,{tenant});}
};
function addAudit(store,p,eventType,requestId,status){
 store.recordEvent(p.tenant,{eventId:crypto.randomUUID(),requestId,type:eventType,status,role:p.role,at:new Date().toISOString()});
}
function throttle(p){
 const key=p.tenant+':'+p.role,now=Date.now();let current=rateWindows.get(key);
 if(!current||now-current.start>=60000){current={start:now,count:0};rateWindows.set(key,current)}
 secureAssert(++current.count<=REQUESTS_PER_MINUTE,429,'rate_limit');
}
async function readSecureBody(req){
 secureAssert(req.headers.get('content-type')?.split(';')[0].trim()==='application/json',415,'json_required');
 const length=req.headers.get('content-length');secureAssert(!length||(/^\d+$/.test(length)&&Number(length)<=MAX_BODY_BYTES),413,'payload_too_large');
 secureAssert(req.body,400,'invalid_json');
 const reader=req.body.getReader();let size=0;const chunks=[];try{
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY_BYTES){await reader.cancel();throw apiError(413,'payload_too_large')}chunks.push(value)}
 }finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw apiError(400,'invalid_json')}
}
function v2Response(data,status,requestId){
 return new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','X-Request-ID':requestId,...(status===401?{'WWW-Authenticate':'Bearer'}:{})}});
}
async function secureApi(req,env,u){
 const requestId=crypto.randomUUID(),store=env?.TS_STORE||memoryStore;let p=null,action='request';
 try{
  if(u.pathname==='/openapi.json'&&req.method==='GET'&&!u.search)return v2Response(OPENAPI,200,requestId);
  p=authenticate(req,env);throttle(p);
  secureAssert(!u.search,400,'unexpected_query_parameters');
  const route=u.pathname,method=req.method;
  let result,status=200;
  if(route==='/api/v2/tools'&&method==='GET'){action='list_tools';result={tools:toolSummary(),scope:'synthetic_read_only'};}
  else if(route==='/api/v2/tools/call'&&method==='POST'){action='call_tool';result={result:executeTool(p,await readSecureBody(req)),scope:'synthetic_only'};}
  else if(route==='/api/v2/ask'&&method==='POST'){
   action='ask';result=evidenceWorkflow(p,await readSecureBody(req));
   if(result.status==='evidence_found'){
    // The optional model may reorder source IDs only. The server constructs the final
    // exact-source answer and rejects omissions/unknown IDs. Timeout/failure falls back.
    if(typeof env?.TS_LOCAL_MODEL_PLANNER==='function'){
     try{
      const ids=await env.TS_LOCAL_MODEL_PLANNER({citations:result.citations});
      secureAssert(Array.isArray(ids)&&ids.length===result.citations.length&&new Set(ids).size===ids.length&&ids.every(id=>result.citations.some(c=>c.id===id)),422,'invalid_model_output');
      result.citations=ids.map(id=>result.citations.find(c=>c.id===id));result.answer=result.citations.map(c=>c.quote+' ['+c.id+']').join('\n');
      result.generation='local model citation ordering + exact-source answer';result.trace.push({node:'local_inference_validate',status:'complete'});
     }catch{result.trace.push({node:'local_inference_fallback',status:'complete'});}
    }
    const draft={id:crypto.randomUUID(),citationIds:result.citations.map(x=>x.id),state:'pending',createdAt:new Date().toISOString()};
    store.createDraft(p.tenant,draft);result.draftId=draft.id;
   }
  }
  else if(route==='/api/v2/reviews'&&method==='GET'){action='list_reviews';result={reviews:store.listDrafts(p.tenant)};}
  else if(route==='/api/v2/reviews'&&method==='POST'){
   action='review_draft';secureAssert(p.role==='reviewer',403,'reviewer_required');
   const args=validateShape(await readSecureBody(req),{type:'object',required:['draftId','action'],properties:{draftId:{type:'string',minLength:36,maxLength:36,pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'},action:{type:'string',enum:['approve_evidence','request_clarification']}}});
   const transition=store.transitionDraft(p.tenant,args.draftId,args.action,new Date().toISOString());
   secureAssert(!transition.error,transition.status,transition.error);result={review:transition.review,scope:'policy_evidence_review_only_no_hiring_decision'};
  }
  else if(route==='/api/v2/audit'&&method==='GET'){action='read_audit';secureAssert(p.role==='reviewer',403,'reviewer_required');result={scope:store.mode,events:store.listEvents(p.tenant)};}
  else if(route==='/api/v2/rag-evaluation'&&method==='GET'){action='rag_eval';result=evaluatePolicy(p);}
  else throw apiError(404,'not_found');
  addAudit(store,p,action,requestId,status);return v2Response(result,status,requestId);
 }catch(e){const status=typeof e.status==='number'&&e.status>=400&&e.status<=599?e.status:500;if(p){try{addAudit(store,p,action,requestId,status)}catch{}}return v2Response({error:status===500?'internal_error':(e.code||'request_failed'),requestId},status,requestId);}
}
function evaluatePolicy(p){
 const prefix=p.tenant==='alpha'?'A':'B';
 const cases=[
  {question:'How often can staff work from home?',expected:[prefix+'-01']},
  {question:'Who should verify skill evidence?',expected:[prefix+'-02']},
  {question:'How should PII be redacted from audit logs?',expected:[prefix+'-03']},
  {question:'What if the credential has expired?',expected:[prefix+'-04']},
  {question:'What is the capital of Mars?',expected:[]}
 ];
 const rows=cases.map(c=>{
  const got=evidenceWorkflow(p,{query:c.question,k:1}),found=got.citations.map(x=>x.id),hits=found.filter(id=>c.expected.includes(id)).length;
  return {question:c.question,expected:c.expected,found,precisionAt1:c.expected.length?hits/1:null,recallAt1:c.expected.length?hits/c.expected.length:null,abstained:got.status==='insufficient_evidence',pass:JSON.stringify(found)===JSON.stringify(c.expected)};
 });
 const answerable=rows.filter(x=>x.expected.length);return {dataset:'five authored synthetic questions; not independent validation',metric:{precisionAt1:answerable.reduce((a,b)=>a+b.precisionAt1,0)/answerable.length,recallAt1:answerable.reduce((a,b)=>a+b.recallAt1,0)/answerable.length,abstentionPass:rows.filter(x=>!x.expected.length).every(x=>x.abstained)},cases:rows,pass:rows.every(x=>x.pass)};
}
