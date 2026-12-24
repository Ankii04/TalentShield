import test from 'node:test';
import assert from 'node:assert/strict';
import {createClientGraph,runGraph} from './client.mjs';
const token='synthetic-local-test-token-00000000000000',chunk={id:'A-01',source:'Synthetic handbook',section:'4.1',version:'2026-12',text:'Fictional Alpha remote three days.'};let attempts=0;
function setup(noMatch=false,changed=false){
 return createClientGraph({token,fetchImpl:async(url,options)=>{
  assert.equal(url,'http://127.0.0.1:5173/api/v2/tools/call');assert.equal(options.headers.Authorization,'Bearer '+token);
  const call=JSON.parse(options.body);
  if(call.name==='retrieve_policy'){attempts++;return new Response(JSON.stringify({scope:'synthetic_only',result:noMatch?[]:[{...chunk,similarity:.7}]}))}
  assert.equal(call.name,'get_policy_chunk');return new Response(JSON.stringify({scope:'synthetic_only',result:changed?{...chunk,text:'Different'}:chunk}))
 }})
}
test('real LangGraph nodes and LangChain tools verify and cite exact evidence',async()=>{
 attempts=0;const r=await runGraph(setup(),'Remote work');assert.equal(r.status,'evidence_found');assert.equal(r.answer,chunk.text+' [A-01]');assert.deepEqual(r.trace,['retrieve','verify_exact_sources','human_review_required']);assert.equal(attempts,1);assert.ok(r.contextTokens>0&&r.contextTokens<=512)
});
test('bounded conditional branch refines once then abstains',async()=>{
 attempts=0;const r=await runGraph(setup(true),'Unknown facts?');assert.equal(r.status,'insufficient_evidence');assert.deepEqual(r.trace,['retrieve','refine_once','retrieve','abstain']);assert.equal(attempts,2)
});
test('source mismatch fails closed and invalid arguments rejected',async()=>{
 await assert.rejects(()=>runGraph(setup(false,true),'Remote work'),/Evidence mismatch/);assert.throws(()=>runGraph(setup(),'x'.repeat(321)))
});

test('substituted citation ID and wrong trust scope are rejected',async()=>{for(const badScope of [false,true]){const graph=createClientGraph({token,fetchImpl:async(url,options)=>{const call=JSON.parse(options.body);return new Response(JSON.stringify({scope:badScope?'untrusted':'synthetic_only',result:call.name==='retrieve_policy'?[{...chunk,similarity:.7}]:{...chunk,id:'B-01'}}))}});await assert.rejects(()=>runGraph(graph,'Remote work'));}});
