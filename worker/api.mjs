const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json;charset=utf-8','cache-control':'no-store'}});
const bad=(message,status=400)=>json({error:message},status);
const uuid=()=>crypto.randomUUID();
// Mirrors web/curriculum.js; npm test fails if the two drift apart.
const usual=[1,0,2],answerKeys=[[0,1,2],...Array(11).fill(usual),usual,usual,usual,[1,0,2,0,1,0,1,2,0,1,2,0],usual,usual,usual,usual];
const cardCounts=[6,7,7,6,5,4,4,4,5,5,5,5,5,5,4,0,7,7,10,7];
const CARD_QUESTION=100,quizSize=i=>cardCounts[i]?5:6;
const validLesson=i=>Number.isInteger(i)&&i>=0&&i<answerKeys.length;
// An answer is [question, choice]. Questions from 100 up ask about card n-100, and the right choice is that card.
function grade(i,answers){
 if(!Array.isArray(answers)||answers.length!==quizSize(i))return null;
 const seen=new Set();let correct=0;
 for(const a of answers){
  if(!Array.isArray(a)||a.length!==2||!a.every(x=>Number.isInteger(x)&&x>=0)||seen.has(a[0]))return null;
  const [q,choice]=a,card=q-CARD_QUESTION;seen.add(q);
  if(q<answerKeys[i].length){if(choice>2)return null;if(choice===answerKeys[i][q])correct++}
  else if(card>=0&&card<cardCounts[i]){if(choice>=cardCounts[i])return null;if(choice===card)correct++}
  else return null;
 }
 return correct;
}
const rows=async(q,...args)=>(await q.bind(...args).all()).results;
const one=async(q,...args)=>q.bind(...args).first();
async function identity(request,db){
 const rawId=request.headers.get('oai-authenticated-user-id')?.trim();
 const email=request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()||null;
 const id=rawId||(email?'verified-email:'+email:null);
 if(!id)return null;
 let u=await one(db.prepare('SELECT * FROM accounts WHERE identity=?'),id);
 if(!u&&email){
  const linked=await one(db.prepare('SELECT * FROM accounts WHERE email=?'),email);
  if(linked){
   if(!linked.active)return null;
   // Recover the same verified account across hosting identity changes.
   await db.prepare('UPDATE accounts SET identity=?, role=? WHERE id=?').bind(id,'student',linked.id).run();
   u=await one(db.prepare('SELECT * FROM accounts WHERE identity=?'),id);
  }
 }
 if(!u){
  const accountId=uuid();
  await db.prepare('INSERT INTO accounts(id,name,username,email,identity,role,active) VALUES(?,?,?,?,?,?,1) ON CONFLICT(identity) DO NOTHING').bind(accountId,'بطل الإنجليزية','student_'+accountId.replace(/-/g,'').slice(0,20),email,id,'student').run();
  u=await one(db.prepare('SELECT * FROM accounts WHERE identity=?'),id);
 }
 if(!u||!u.active)return null;
 if(u.role==='admin'){
  await db.prepare('UPDATE accounts SET role=?,name=? WHERE id=?').bind('student','بطل الإنجليزية',u.id).run();
  u={...u,role:'student',name:'بطل الإنجليزية'};
 }
 return {...u,role:'student'};
}
const publicAccount=u=>({id:u.id,name:u.name,username:u.username,email:u.email,role:u.role,group_id:u.group_id,active:u.active});
async function actor(request,db,u){
 const id=new URL(request.url).searchParams.get('as');
 if(!id||id===u.id)return u;
 if(u.role!=='admin')return null;
 return one(db.prepare("SELECT * FROM accounts WHERE id=? AND active=1 AND role!='admin'"),id);
}
async function api(request,env){
 const db=env.DB;if(!db)return bad('قاعدة البيانات غير متاحة',503);
 const url=new URL(request.url),path=url.pathname;
 if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return bad('طلب غير مصرح',403);
 const u=await identity(request,db);
 if(!u)return bad('تعذر التحقق من جلسة حساب الطالب. يمكنك مواصلة التعلم على هذا الجهاز.',403);
 if(url.searchParams.has('as'))return bad('وضع الطالب فقط',403);
 const a=u;
 if(path==='/api/me'&&request.method==='GET')return json({owner:publicAccount(u),actor:publicAccount(a)});
 if(path==='/api/student'&&request.method==='GET'){
  if(a.role!=='student')return bad('غير مصرح',403);
  return json({progress:await rows(db.prepare('SELECT lesson,stars,correct,total,updated_at FROM progress WHERE student_id=?'),a.id),assignments:a.group_id?await rows(db.prepare('SELECT id,lesson,title,due_date FROM assignments WHERE class_id=? ORDER BY created_at DESC'),a.group_id):[]});
 }
 if(path==='/api/score'&&request.method==='POST'){
  if(a.role!=='student')return bad('غير مصرح',403);
  const b=await request.json(),i=b.lesson;if(!validLesson(i))return bad('إجابة غير صالحة');
  const correct=grade(i,b.answers);if(correct===null)return bad('إجابة غير صالحة');
  const total=quizSize(i),stars=Math.round(correct/total*3);
  await db.prepare('INSERT INTO progress(student_id,lesson,stars,correct,total) VALUES(?,?,?,?,?) ON CONFLICT(student_id,lesson) DO UPDATE SET stars=excluded.stars,correct=excluded.correct,total=excluded.total,updated_at=CURRENT_TIMESTAMP WHERE excluded.correct*progress.total>=progress.correct*excluded.total').bind(a.id,i,stars,correct,total).run();
  return json({stars,correct,total});
 }
 if(path==='/api/dashboard'&&request.method==='GET'){
  if(a.role==='student')return bad('غير مصرح',403);
  const admin=a.role==='admin';
  const accounts=admin?await rows(db.prepare('SELECT id,name,username,email,role,group_id,active FROM accounts ORDER BY created_at DESC')):await rows(db.prepare("SELECT a.id,a.name,a.username,a.role,a.group_id,a.active FROM accounts a JOIN classes c ON a.group_id=c.id WHERE c.teacher_id=? AND a.role='student'"),a.id);
  const classes=admin?await rows(db.prepare('SELECT * FROM classes ORDER BY created_at DESC')):await rows(db.prepare('SELECT * FROM classes WHERE teacher_id=?'),a.id);
  const progress=admin?await rows(db.prepare('SELECT * FROM progress')):await rows(db.prepare('SELECT p.* FROM progress p JOIN accounts a ON a.id=p.student_id JOIN classes c ON c.id=a.group_id WHERE c.teacher_id=?'),a.id);
  const assignments=admin?await rows(db.prepare('SELECT * FROM assignments ORDER BY created_at DESC')):await rows(db.prepare('SELECT a.* FROM assignments a JOIN classes c ON c.id=a.class_id WHERE c.teacher_id=? ORDER BY a.created_at DESC'),a.id);
  return json({accounts,classes,progress,assignments});
 }
 if(path==='/api/accounts'&&request.method==='POST'){
  if(u.role!=='admin'||a.role!=='admin')return bad('غير مصرح',403);
  const b=await request.json(),name=String(b.name||'').trim(),username=String(b.username||'').trim().toLowerCase(),email=String(b.email||'').trim().toLowerCase(),role=b.role,group=b.group_id||null;
  if(!name||name.length>70||!/^[-a-z0-9_.]{3,40}$/.test(username)||!['teacher','student'].includes(role)||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||(email&&email.length>160))return bad('تحقق من بيانات الحساب');
  if(group&&(!await one(db.prepare('SELECT id FROM classes WHERE id=?'),group)||role!=='student'))return bad('الفصل غير صالح');
  try{const id=uuid();await db.prepare('INSERT INTO accounts(id,name,username,email,role,group_id) VALUES(?,?,?,?,?,?)').bind(id,name,username,email||null,role,group).run();return json({id},201)}catch{return bad('اسم المستخدم أو البريد مستخدم سابقًا',409)}
 }
 if(path==='/api/accounts/update'&&request.method==='POST'){
  if(u.role!=='admin'||a.role!=='admin')return bad('غير مصرح',403);
  const b=await request.json(),target=await one(db.prepare("SELECT * FROM accounts WHERE id=? AND role!='admin'"),String(b.id||''));if(!target)return bad('الحساب غير موجود',404);
  if(b.action==='toggle'){await db.prepare('UPDATE accounts SET active=? WHERE id=?').bind(target.active?0:1,target.id).run();return json({ok:true})}
  if(b.action==='group'&&target.role==='student'){const g=b.group_id||null;if(g&&!await one(db.prepare('SELECT id FROM classes WHERE id=?'),g))return bad('الفصل غير صالح');await db.prepare('UPDATE accounts SET group_id=? WHERE id=?').bind(g,target.id).run();return json({ok:true})}
  return bad('طلب غير صالح');
 }
 if(path==='/api/classes'&&request.method==='POST'){
  if(a.role!=='admin')return bad('غير مصرح',403);
  const b=await request.json(),name=String(b.name||'').trim(),teacher=String(b.teacher_id||'');if(!name||name.length>70||!await one(db.prepare("SELECT id FROM accounts WHERE id=? AND role='teacher' AND active=1"),teacher))return bad('اختر اسم الفصل والمعلم');
  await db.prepare('INSERT INTO classes(id,name,teacher_id) VALUES(?,?,?)').bind(uuid(),name,teacher).run();return json({ok:true},201)
 }
 if(path==='/api/assignments'&&request.method==='POST'){
  if(!['admin','teacher'].includes(a.role))return bad('غير مصرح',403);
  const b=await request.json(),c=await one(db.prepare('SELECT * FROM classes WHERE id=?'),String(b.class_id||'')),title=String(b.title||'').trim(),due=String(b.due_date||'');
  if(!c||(a.role==='teacher'&&c.teacher_id!==a.id))return bad('غير مصرح للفصل',403);
  if(!validLesson(b.lesson)||!title||title.length>100||(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)))return bad('تحقق من بيانات الواجب');
  await db.prepare('INSERT INTO assignments(id,class_id,teacher_id,lesson,title,due_date) VALUES(?,?,?,?,?,?)').bind(uuid(),c.id,a.id,b.lesson,title,due||null).run();return json({ok:true},201)
 }
 return bad('غير موجود',404)
}
export {api};
