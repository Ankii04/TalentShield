const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'};
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8'}})}
export default {async fetch(req,env={}){
 try {
 const u=new URL(req.url);
 if(u.pathname==='/openapi.json'||u.pathname.startsWith('/api/v2/'))return secureApi(req,env,u);
 if(req.method!=='GET')return json({error:'Read-only synthetic lab. Human notes are stored in this browser only.'},405);
 if(u.pathname==='/')return new Response(PAGE,{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'"}});
 if(u.pathname==='/api/health')return json({ok:true,version:VERSION,mode:'synthetic-only'});
 if(u.pathname==='/api/roles')return json({roles,taxonomy,asOf:AS_OF,corpus:fixtures.docs.length});
 if(u.pathname==='/api/run')return json(runPipeline(u.searchParams.get('role')||'health-it',u.searchParams.get('mode')||'hybrid'));
 if(u.pathname==='/api/evaluation')return json(evaluate());
 if(u.pathname==='/api/security')return json(securityLab());
 if(u.pathname==='/api/fairness')return json(fairnessLab());
 if(u.pathname==='/api/interview'){const role=roles.find(r=>r.id===u.searchParams.get('role'));const doc=fixtures.docs.find(d=>d.id===u.searchParams.get('id'));if(!role||!doc)return json({error:'Unknown synthetic record'},404);return json(prepareInterview(match(parse(doc),role),role))}
 return json({error:'Not found'},404);
 } catch(e){return json({error:e.message||'Request failed'},400)}
}};
