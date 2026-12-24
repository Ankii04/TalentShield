import {writeFile} from 'node:fs/promises';
const jsonSchema=(schema)=>({content:{'application/json':{schema}}});
const errorSchema={type:'object',required:['error','requestId'],properties:{error:{type:'string'},requestId:{type:'string',format:'uuid'}},additionalProperties:false};
const requestBody=schema=>({required:true,...jsonSchema(schema)});
const response=(description,schema)=>({description,...jsonSchema(schema),headers:{'X-Request-ID':{schema:{type:'string',format:'uuid'}}}});
const errors=Object.fromEntries(['400','401','403','404','409','413','415','422','429','500','503'].map(s=>[s,response('Structured failure: '+s,errorSchema)]));
const object=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const str={type:'string'}, uuid={type:'string',format:'uuid'}, num={type:'number'}, flag={type:'boolean'};
const query=object({query:{type:'string',minLength:1,maxLength:320},k:{type:'integer',minimum:1,maximum:3}},['query']);
const skillEnum=['python','sql','api','security','privacy','cloud','hl7','ehr','linux','network','incident','audit','nursing','triage','medication','infection','llm','rag','vector','typescript','communication','documentation','testing'];
const op=(operationId,summary,schema,body)=>({operationId,summary,...(body?{requestBody:requestBody(body)}:{}),responses:{200:response('Successful synthetic result',schema),...errors}});
const source=object({id:str,source:str,section:str,version:str,quote:str});
const retrieval=object({id:str,source:str,section:str,version:str,text:str,similarity:num});
const chunk=object({id:str,source:str,section:str,version:str,text:str});
const review=object({id:uuid,citationIds:{type:'array',items:str},state:{enum:['pending','approve_evidence','request_clarification']},createdAt:{type:'string',format:'date-time'},reviewedAt:{type:'string',format:'date-time'}},['id','citationIds','state','createdAt']);
const reviewRequest=object({draftId:uuid,action:{enum:['approve_evidence','request_clarification']}});
const toolRequest={oneOf:[
 object({name:{const:'retrieve_policy'},arguments:query}),
 object({name:{const:'get_policy_chunk'},arguments:object({id:{type:'string',minLength:4,maxLength:4,pattern:'^[AB]-0[1-4]$'}})}),
 object({name:{const:'inspect_attention'},arguments:object({jobSkill:{enum:skillEnum},evidenceSkill:{enum:skillEnum}})})
]};
const schema={openapi:'3.1.0',info:{title:'TalentShield synthetic secure API',version:'2.0.0',description:'Educational synthetic-only API. No applicant input or employment decisions. Legacy /api routes are public fixtures; organization isolation is demonstrated on /api/v2 only.'},servers:[{url:'/'}],security:[{BearerAuth:[]}],paths:{
 '/api/v2/tools':{get:op('listTools','List allowlisted tools',object({tools:{type:'array',items:object({name:str,description:str,inputSchema:{type:'object'}})},scope:str}))},
 '/api/v2/tools/call':{post:op('callTool','Run schema-validated synthetic read tool',object({result:{oneOf:[{type:'array',items:retrieval},chunk,{type:'object',required:['score','rows','dimension','logit'],properties:{score:num,rows:{type:'array',items:{type:'object'}},dimension:{type:'integer'},logit:num}}]},scope:str}),toolRequest)},
 '/api/v2/ask':{post:op('askPolicy','Retrieve, cite or abstain; create policy evidence review draft',object({status:{enum:['evidence_found','insufficient_evidence']},answer:str,citations:{type:'array',items:source},trace:{type:'array',items:{type:'object'}},generation:str,reviewRequired:flag,contextCharacters:{type:'integer',maximum:1800},draftId:uuid},['status','answer','citations','trace','generation','reviewRequired']),query)},
 '/api/v2/reviews':{get:op('listReviews','List current tenant policy review drafts',object({reviews:{type:'array',items:review}})),post:op('reviewDraft','Reviewer only: approve evidence or request clarification',object({review,scope:str}),reviewRequest)},
 '/api/v2/audit':{get:op('readAudit','Reviewer only: list bounded synthetic audit events (process-local or optional SQLite)',object({scope:str,events:{type:'array',items:object({eventId:uuid,requestId:uuid,type:str,status:{type:'integer'},role:{enum:['viewer','reviewer']},at:{type:'string',format:'date-time'}})}}))},
 '/api/v2/rag-evaluation':{get:op('evaluateRag','Reproduce small synthetic policy retrieval and abstention checks',{type:'object',required:['dataset','metric','cases','pass'],properties:{dataset:str,metric:{type:'object'},cases:{type:'array',items:{type:'object'}},pass:flag}})}
},components:{securitySchemes:{BearerAuth:{type:'http',scheme:'bearer',description:'One configured synthetic tenant viewer/reviewer token of at least 32 characters. No real user identity provider.'}}}};
export default schema;
if(process.argv[1]?.endsWith('openapi.mjs'))await writeFile('docs/openapi.json',JSON.stringify(schema,null,2)+'\n');
