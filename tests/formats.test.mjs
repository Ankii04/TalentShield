import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const engine=await readFile('src/engine.js','utf8'),exp=await readFile('src/engine-export.js','utf8');
const {parse,fixtures}=await import('data:text/javascript;base64,'+Buffer.from(engine+'\n'+exp).toString('base64'));
const rows=JSON.parse(await readFile('fixtures/roundtrip.json','utf8'));
test('local synthetic PDF, DOCX, TXT source evidence passes actual parser',()=>{assert.equal(rows.length,12);for(const r of rows){assert.ok(r.exact);const expected=parse(fixtures.docs.find(d=>d.id===r.id));assert.deepEqual(parse({id:r.id,text:r.text}),expected)}});
