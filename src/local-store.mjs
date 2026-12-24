// Durable synthetic-only local audit/review storage. Use a managed database
// and centralized identity/rate limiting before a real multi-instance deployment.
import {DatabaseSync} from 'node:sqlite';
export function createLocalStore(filename){
 const db=new DatabaseSync(filename);
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS drafts (tenant TEXT NOT NULL,id TEXT NOT NULL,citations TEXT NOT NULL,state TEXT NOT NULL CHECK(state IN ('pending','approve_evidence','request_clarification')),created_at TEXT NOT NULL,reviewed_at TEXT,PRIMARY KEY(tenant,id)) STRICT;
 CREATE TABLE IF NOT EXISTS events (tenant TEXT NOT NULL,event_id TEXT NOT NULL,request_id TEXT NOT NULL,event_type TEXT NOT NULL,status INTEGER NOT NULL,role TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(tenant,event_id)) STRICT;
 CREATE INDEX IF NOT EXISTS drafts_tenant_time ON drafts(tenant,created_at);
 CREATE INDEX IF NOT EXISTS events_tenant_time ON events(tenant,created_at);`);
 const readDraft=row=>row&&({id:row.id,citationIds:JSON.parse(row.citations),state:row.state,createdAt:row.created_at,...(row.reviewed_at?{reviewedAt:row.reviewed_at}:{})});
 const readEvent=row=>({eventId:row.event_id,requestId:row.request_id,type:row.event_type,status:row.status,role:row.role,at:row.created_at});
 const trimDraft=db.prepare('DELETE FROM drafts WHERE tenant=? AND id NOT IN (SELECT id FROM drafts WHERE tenant=? ORDER BY created_at DESC,id DESC LIMIT 100)');
 const trimEvent=db.prepare('DELETE FROM events WHERE tenant=? AND event_id NOT IN (SELECT event_id FROM events WHERE tenant=? ORDER BY created_at DESC,event_id DESC LIMIT 100)');
 return {
  mode:'sqlite_local_synthetic',
  createDraft(tenant,draft){db.prepare('INSERT INTO drafts(tenant,id,citations,state,created_at) VALUES(?,?,?,?,?)').run(tenant,draft.id,JSON.stringify(draft.citationIds),draft.state,draft.createdAt);trimDraft.run(tenant,tenant)},
  listDrafts(tenant){return db.prepare('SELECT * FROM drafts WHERE tenant=? ORDER BY created_at DESC,id DESC LIMIT 100').all(tenant).map(readDraft)},
  transitionDraft(tenant,id,action,at){
   const changed=db.prepare("UPDATE drafts SET state=?,reviewed_at=? WHERE tenant=? AND id=? AND state='pending'").run(action,at,tenant,id).changes;
   const row=db.prepare('SELECT * FROM drafts WHERE tenant=? AND id=?').get(tenant,id);
   return changed?{review:readDraft(row)}:row?{error:'already_reviewed',status:409}:{error:'not_found',status:404}
  },
  recordEvent(tenant,event){db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?)').run(tenant,event.eventId,event.requestId,event.type,event.status,event.role,event.at);trimEvent.run(tenant,tenant)},
  listEvents(tenant){return db.prepare('SELECT * FROM events WHERE tenant=? ORDER BY created_at DESC,event_id DESC LIMIT 100').all(tenant).map(readEvent)},
  close(){db.close()}
 };
}
