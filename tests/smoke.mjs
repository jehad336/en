import {DatabaseSync} from 'node:sqlite';import {readFileSync,statSync} from 'node:fs';import assert from 'node:assert/strict';import vm from 'node:vm';import {api} from '../worker/api.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_learning.sql','utf8'));
const DB={prepare(query){const stmt=sql.prepare(query);return{bind(...args){return{all:async()=>({results:stmt.all(...args)}),first:async()=>stmt.get(...args)||null,run:async()=>stmt.run(...args)}}}}};
const ctx=vm.createContext({document:{getElementById:()=>({})}});vm.runInContext(readFileSync('web/curriculum.js','utf8'),ctx);const lessons=JSON.parse(vm.runInContext('JSON.stringify(L)',ctx)),order=vm.runInContext('ORDER',ctx);
assert.deepEqual([...order].sort((a,b)=>a-b),lessons.map((_,i)=>i),'ORDER must list every lesson once');
for(const l of lessons){for(const q of l.q)assert.equal(new Set(q[2]).size,3,'duplicate choices: '+q[0]);for(const k of [1,2])assert.equal(new Set(l.cards.map(c=>c[k])).size,l.cards.length,'ambiguous cards: '+l.en)}
const clips=JSON.parse(vm.runInContext('JSON.stringify(spoken())',ctx));assert.equal(new Set(clips.map(c=>c[1])).size,clips.length,'two texts share a clip name');for(const [text,name] of clips)assert.ok(statSync('web/audio/'+name+'.mp3',{throwIfNoEntry:false})?.size>1000,'no recording for: '+text+' (run tools/make-audio.py)');
const stickers=Function('return '+readFileSync('web/app.js','utf8').match(/const STICKERS=(\[.*\]);/)[1])();assert.equal(stickers.length,lessons.length,'one sticker per lesson');for(const [,text] of stickers)assert.ok(clips.some(c=>c[0]===text),'sticker says something unrecorded: '+text);
const strokes=vm.runInContext(readFileSync('web/strokes.js','utf8')+';JSON.stringify(Object.keys(STROKES))',ctx);assert.equal(JSON.parse(strokes).length,52,'strokes for every letter');
for(const n of [1,2,3,4])assert.ok(statSync('web/workbook/week-'+n+'.pdf',{throwIfNoEntry:false}),'missing workbook '+n);
const size=i=>lessons[i].g==='none'?6:5;
const keyed=i=>lessons[i].q.map((q,j)=>[j,q[3]]);
const carded=i=>lessons[i].g==='none'?[]:lessons[i].cards.map((_,j)=>[100+j,j]);
const right=i=>[...keyed(i),...carded(i)].slice(0,size(i));
async function call(path,identity='owner',email='owner@test.example',data){const opts={headers:{'oai-authenticated-user-id':identity,'oai-authenticated-user-email':email}};if(data!==undefined){opts.method='POST';opts.headers.origin='https://site.test';opts.headers['content-type']='application/json';opts.body=JSON.stringify(data)}const r=await api(new Request('https://site.test'+path,opts),{DB});return {status:r.status,data:await r.json()}}
const owner=await call('/api/me');assert.equal(owner.status,200);assert.equal(owner.data.actor.role,'student');
assert.equal((await call('/api/dashboard')).status,403);
assert.equal((await call('/api/accounts','owner','owner@test.example',{name:'x'})).status,403);
assert.equal((await call('/api/me?as=someone')).status,403);
const originalId=owner.data.actor.id;
const send=(lesson,answers)=>call('/api/score','owner','owner@test.example',{lesson,answers});
const best=async lesson=>(await call('/api/student')).data.progress.find(r=>r.lesson===lesson).stars;
for(let lesson=0;lesson<lessons.length;lesson++){
 // Try every question of the lesson, padding each request with other correct answers.
 const all=[...keyed(lesson),...carded(lesson)];
 for(const a of all){const rest=all.filter(x=>x!==a).slice(0,size(lesson)-1),r=await send(lesson,[a,...rest]);assert.equal(r.data.stars,3,'key mismatch '+lesson+' question '+a[0])}
 assert.equal((await send(lesson,[[100+lessons[lesson].cards.length,0],...right(lesson).slice(1)])).status,400,'card count mismatch '+lesson);
}
assert.equal((await send(20,right(0))).status,400);
assert.equal((await send(0,Array(5).fill([0,0]))).status,400,'repeated question');
assert.equal((await send(0,right(0).slice(1))).status,400,'short quiz');
assert.equal((await send(0,[0,1,2,0,0])).status,400,'malformed answers');
assert.equal((await send(0,right(0).map(([q,c])=>[q,(c+1)%3]))).data.stars,0);assert.equal(await best(0),3,'a worse retry must not lower stars');
sql.prepare('UPDATE progress SET stars=3,correct=3,total=3 WHERE lesson=1').run();
await send(1,right(1).map(([q,c],i)=>i<3?[q,c]:[q,(c+1)%3]));assert.equal(await best(1),3,'older 3/3 result must survive a 3/5 retry');
assert.equal((await call('/api/student')).data.progress.length,lessons.length);
const changed=await call('/api/me','new-owner-identity','owner@test.example');assert.equal(changed.data.actor.id,originalId);
assert.equal((await call('/api/student','new-owner-identity','owner@test.example')).data.progress.length,lessons.length);
const other=await call('/api/me','other','other@test.example');assert.equal(other.data.actor.role,'student');assert.notEqual(other.data.actor.id,originalId);
assert.equal((await call('/api/student','other','other@test.example')).data.progress.length,0);
const missingEmail=await call('/api/me','id-without-email','');assert.equal(missingEmail.data.actor.role,'student');
const missingId=await call('/api/me','','email-only@test.example');assert.equal(missingId.data.actor.role,'student');
assert.equal((await call('/api/me','','')).status,403);
assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM accounts WHERE role='admin'").get().n,0);
console.log('PASS: student-only automatic access, all '+lessons.length+' lessons\' answer keys, invalid answers rejected, best score kept, identity recovery, isolated scores, no admin creation, backend denied admin endpoints.');
