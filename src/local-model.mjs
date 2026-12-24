// Optional local inference planner. No cloud API, external URL or candidate record.
// This module is imported by Node only, not bundled into the public Worker.
export function buildLocalPlanner({model,fetchImpl=fetch,timeoutMs=5000}={}){
 if(typeof model!=='string'||!/^[a-z0-9][a-z0-9_.:-]{0,80}$/i.test(model))throw Error('Set a valid local Ollama model name');
 return async ({citations})=>{
  // Only fixed synthetic policy chunks, never a caller's raw question or identifier.
  const prompt={instruction:'Return only JSON {citationIds:[...]} listing every supplied evidence ID once, in the most readable order. Do not invent or omit any ID.',evidence:citations.map(c=>({id:c.id,quote:c.quote}))};
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeoutMs);
  try{
   const response=await fetchImpl('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',signal:ctl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({model,stream:false,format:'json',options:{temperature:0,num_predict:120,num_ctx:2048},messages:[{role:'user',content:JSON.stringify(prompt)}]})});
   if(!response.ok)throw Error('provider_error');
   const reader=response.body?.getReader();if(!reader)throw Error('provider_response');
   let bytes=0;const chunks=[];try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>16384){await reader.cancel();throw Error('provider_response_too_large')}chunks.push(value)}}finally{reader.releaseLock()}
   const merged=new Uint8Array(bytes);let offset=0;for(const c of chunks){merged.set(c,offset);offset+=c.byteLength}
   const data=JSON.parse(new TextDecoder().decode(merged));const suggestion=JSON.parse(data.message?.content||'null');
   if(!suggestion||Array.isArray(suggestion)||Object.keys(suggestion).length!==1||!Array.isArray(suggestion.citationIds)||suggestion.citationIds.length!==citations.length||new Set(suggestion.citationIds).size!==citations.length||!suggestion.citationIds.every(id=>citations.some(c=>c.id===id)))throw Error('provider_invalid_output');
   return suggestion.citationIds;
  }finally{clearTimeout(timer)}
 };
}
