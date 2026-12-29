import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import {api} from '../worker/api.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_learning.sql','utf8'));
const DB={prepare(query){const stmt=sql.prepare(query);return{bind(...args){return{all:async()=>({results:stmt.all(...args)}),first:async()=>stmt.get(...args)||null,run:async()=>stmt.run(...args)}}}}};
const ctx=vm.createContext({document:{getElementById:()=>({})}});vm.runInContext(readFileSync('web/curriculum.js','utf8'),ctx);const keys=vm.runInContext('L.map(l=>l.q.map(q=>q[3]))',ctx);
async function call(path,identity='owner',email='owner@test.example',data){const opts={headers:{'oai-authenticated-user-id':identity,'oai-authenticated-user-email':email}};if(data!==undefined){opts.method='POST';opts.headers.origin='https://site.test';opts.headers['content-type']='application/json';opts.body=JSON.stringify(data)}const r=await api(new Request('https://site.test'+path,opts),{DB});return {status:r.status,data:await r.json()}}
const owner=await call('/api/me');assert.equal(owner.status,200);assert.equal(owner.data.actor.role,'student');
assert.equal((await call('/api/dashboard')).status,403);
assert.equal((await call('/api/accounts','owner','owner@test.example',{name:'x'})).status,403);
assert.equal((await call('/api/me?as=someone')).status,403);
const originalId=owner.data.actor.id;
for(let lesson=0;lesson<16;lesson++){const result=await call('/api/score','owner','owner@test.example',{lesson,answers:keys[lesson]});assert.equal(result.data.stars,3,'key mismatch '+lesson)}
assert.equal((await call('/api/student')).data.progress.length,16);
const changed=await call('/api/me','new-owner-identity','owner@test.example');assert.equal(changed.data.actor.id,originalId);
assert.equal((await call('/api/student','new-owner-identity','owner@test.example')).data.progress.length,16);
const other=await call('/api/me','other','other@test.example');assert.equal(other.data.actor.role,'student');assert.notEqual(other.data.actor.id,originalId);
assert.equal((await call('/api/student','other','other@test.example')).data.progress.length,0);
const missingEmail=await call('/api/me','id-without-email','');assert.equal(missingEmail.data.actor.role,'student');
const missingId=await call('/api/me','','email-only@test.example');assert.equal(missingId.data.actor.role,'student');
assert.equal((await call('/api/me','','')).status,403);
assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM accounts WHERE role='admin'").get().n,0);
console.log('PASS: student-only automatic access, all 16 answer keys, identity recovery, isolated scores, no admin creation, backend denied admin endpoints.');
