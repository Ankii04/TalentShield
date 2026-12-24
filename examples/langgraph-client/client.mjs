// Real optional LangChain tool + LangGraph orchestration client. Synthetic local service only.
// Disable optional trace upload before loading framework packages.
process.env.LANGSMITH_TRACING='false';
process.env.LANGCHAIN_TRACING_V2='false';
const {tool}=await import('@langchain/core/tools');
const {Annotation,StateGraph,START,END}=await import('@langchain/langgraph');
const {z}=await import('zod');
const {getEncoding}=await import('js-tiktoken');
const tokenizer=getEncoding('cl100k_base');
const Query=z.object({query:z.string().min(1).max(320),k:z.number().int().min(1).max(3)}).strict();
const Chunk=z.object({id:z.string().regex(/^[AB]-0[1-4]$/),source:z.string(),section:z.string(),version:z.string(),text:z.string(),similarity:z.number().min(0).max(1)}).strict();
const VerifiedChunk=Chunk.omit({similarity:true});
const State=Annotation.Root({
 query:Annotation(), refined:Annotation(), evidence:Annotation(), attempts:Annotation(), trace:Annotation(), status:Annotation(),answer:Annotation(),citations:Annotation(),contextTokens:Annotation()
});
export function createClientGraph({token,port=5173,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!/^\S{32,256}$/.test(token))throw Error('Set a synthetic tenant viewer token');
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid loopback port');
 const call=async(name,args)=>{
  const r=await fetchImpl('http://127.0.0.1:'+port+'/api/v2/tools/call',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({name,arguments:args}),signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw Error('Tool request rejected: '+r.status);
  const result=z.object({result:z.unknown(),scope:z.literal('synthetic_only')}).strict().parse(await r.json());
  return result.result;
 };
 // LangChain structured tools use strict Zod schemas; the API independently validates again.
 const retrieve=tool(async(args)=>JSON.stringify(z.array(Chunk).parse(await call('retrieve_policy',args))),{name:'retrieve_policy',description:'Retrieve versioned synthetic policy chunks in the authenticated tenant',schema:Query});
 const verify=tool(async(args)=>JSON.stringify(VerifiedChunk.parse(await call('get_policy_chunk',args))),{name:'get_policy_chunk',description:'Verify a single tenant-scoped source chunk',schema:z.object({id:z.string().regex(/^[AB]-0[1-4]$/)}).strict()});
 return new StateGraph(State)
  .addNode('retrieve',async s=>{
   const val=await retrieve.invoke({query:s.refined||s.query,k:2});
   return {evidence:JSON.parse(val),attempts:s.attempts+1,trace:[...s.trace,'retrieve']};
  })
  .addNode('refine',s=>({refined:s.query.normalize('NFKC').replace(/[^a-z0-9 ]/gi,' ').replace(/\s+/g,' ').trim().slice(0,320)||s.query,trace:[...s.trace,'refine_once']}))
  .addNode('verify_answer',async s=>{
   const cited=[];let chars=0,contextTokens=0;
   for(const item of s.evidence){if(item.similarity<.15||chars+item.text.length>1800)continue;const checked=JSON.parse(await verify.invoke({id:item.id}));
    if(checked.id!==item.id||checked.text!==item.text||checked.version!==item.version||checked.source!==item.source||checked.section!==item.section)throw Error('Evidence mismatch');
    const tokens=tokenizer.encode(checked.text+' ['+checked.id+']').length;if(contextTokens+tokens>512)continue;
    chars+=checked.text.length;contextTokens+=tokens;cited.push(checked);
   }
   if(cited.length===0)return {status:'insufficient_evidence',answer:'No fictional evidence found.',citations:[],trace:[...s.trace,'abstain']};
   return {status:'evidence_found',answer:cited.map(c=>c.text+' ['+c.id+']').join('\n'),citations:cited,contextTokens,trace:[...s.trace,'verify_exact_sources','human_review_required']};
  })
  .addNode('abstain',s=>({status:'insufficient_evidence',answer:'No sufficiently relevant fictional evidence found.',citations:[],trace:[...s.trace,'abstain']}))
  .addEdge(START,'retrieve')
  .addConditionalEdges('retrieve',s=>s.evidence[0]?.similarity>=.15?'verify_answer':s.attempts<2?'refine':'abstain',['verify_answer','refine','abstain'])
  .addEdge('refine','retrieve')
  .addEdge('verify_answer',END)
  .addEdge('abstain',END)
  .compile();
}
export function runGraph(graph,query){
 Query.parse({query,k:2});return graph.invoke({query,refined:'',attempts:0,evidence:[],trace:[]},{recursionLimit:8});
}
if(process.argv[1]?.endsWith('/client.mjs')){
 try{const graph=createClientGraph({token:process.env.TS_CLIENT_TOKEN,port:Number(process.env.TS_CLIENT_PORT||5173)});const result=await runGraph(graph,process.argv.slice(2).join(' ')||'How often can staff work from home?');console.log(JSON.stringify({status:result.status,answer:result.answer,citations:result.citations,trace:result.trace,contextTokens:result.contextTokens??0,contextEncoding:'cl100k_base (illustrative, not local model tokenizer)',reviewRequired:true,framework:'LangChain tools + LangGraph StateGraph'},null,2));}
 catch(e){console.error('Synthetic graph rejected or unavailable:',e.message);process.exitCode=1;}
}
