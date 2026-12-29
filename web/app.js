const app=document.getElementById('app'),$=id=>document.getElementById(id);
const worlds=[
 {name:'جزيرة الحروف',en:'Letter Island',emoji:'🏝️',scene:['palm','boat','shell','palm','wave']},
 {name:'غابة الكلمات',en:'Word Forest',emoji:'🌳',scene:['tree','mushroom','pine','flower']},
 {name:'مدينة الجمل',en:'Sentence Town',emoji:'🏠',scene:['house','lamp','tower','tree']},
 {name:'رحلة المحادثة',en:'Talk Adventure',emoji:'🎈',scene:['balloon','cloud','star','cloud']}
];
const games=[
 {name:'صورة وكلمة',desc:'ما هذه الصورة؟',art:'🍎',type:'picture'},
 {name:'توأم الحروف',desc:'ابحث عن الحرف الصغير',art:'<b lang="en">Aa</b>',type:'match'},
 {name:'استمع واختر',desc:'ماذا سمعت؟',art:'👂',type:'listen'},
 {name:'كوّن كلمة',desc:'رتّب الحروف',art:'🧩',type:'build'}
];
// One sticker per lesson, by lesson ID: [picture, what it says when tapped].
const STICKERS=[['🍎','Apple'],['🦁','Lion'],['🐰','Rabbit'],['🦓','Zebra'],['🐙','Octopus'],['⚽','Ball'],['📚','Three books'],['🥚','An egg'],['👀','Eyes'],['😄','Happy'],['🤝','We are friends'],['🔵','Blue'],['👋','Hello!'],['🌅','Good morning'],['🐶','I see a dog'],['🏆','I am happy'],['🐘','Elephant'],['🍰','Cake'],['🔟','Ten'],['👶','Baby']];
const key='alphino-v2-local-progress',gameKey='alphino-v2-games',letterKey='alphino-v2-letters';
let activeKey=key,activeGameKey=gameKey,activeLetterKey=letterKey,done={},gameWins={},lettersDone={},online=false,sound=true,page='home',lesson=0,cardIndex=0,qIndex=0,selectedAnswers=[],quizItems=[],quizLocked=false,traceIndex=0,trace=null,traceCtx=null,traceCanvas=null,drawing=false,gameType='',gameItems=[],gameIndex=0,gamePoints=0,gameLocked=false,gameOptions=[],buildLetters=[],buildUsed=[],toastTimer;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(k){try{const r=JSON.parse(localStorage.getItem(k));return r&&typeof r==='object'&&!Array.isArray(r)?r:{}}catch{return {}}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}

// ---- progress
function score(i){return Math.max(0,Math.min(3,Number(done[i])||0))}
function totalStars(){return L.reduce((n,l,i)=>n+score(i),0)}
function completed(i){return Object.hasOwn(done,i)}
function countDone(){return L.filter((l,i)=>completed(i)).length}
function countWorld(w){return L.filter((l,i)=>l.w===w&&completed(i)).length}
function sizeWorld(w){return L.filter(l=>l.w===w).length}
// First lesson not done yet; once all are done, the first one still missing stars.
function nextLessonId(){return ORDER.find(i=>!completed(i))??ORDER.find(i=>score(i)<3)??ORDER.at(-1)}
function nextLesson(){openLesson(nextLessonId())}

// ---- sound
// Recorded clips rather than the device's speech engine, which many phones lack or break.
const player=new Audio();
player.addEventListener('playing',()=>document.querySelectorAll('.fox').forEach(f=>f.classList.add('talking')));
for(const e of ['ended','pause','error'])player.addEventListener(e,()=>document.querySelectorAll('.fox').forEach(f=>f.classList.remove('talking')));
function stopVoice(){player.pause()}
function speak(text){if(!sound){toast('الصوت متوقف. اضغط زر السماعة في الأعلى لتشغيله.');return}player.src='audio/'+clipName(text)+'.mp3';player.play().catch(e=>{if(e.name!=='AbortError')toast('تعذر تشغيل الصوت. تحقق من اتصال الإنترنت وحاول مجددًا.')})}
// Said without being asked, so it stays quiet when sound is off or the browser wants a tap first.
function sayNow(text){if(!sound)return;player.src='audio/'+clipName(text)+'.mp3';player.play().catch(()=>{})}
let tones;
function chime(notes){if(!sound)return;try{tones??=new AudioContext();tones.resume();notes.forEach((f,i)=>{const o=tones.createOscillator(),g=tones.createGain(),t=tones.currentTime+i*.11;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g).connect(tones.destination);o.start(t);o.stop(t+.3)})}catch{}}
const YAY=[523,659,784],OOPS=[330,294],FANFARE=[523,659,784,1047,784,1047];
function toggleSound(){sound=!sound;if(!sound)stopVoice();renderTop();toast(sound?'الصوت يعمل':'الصوت متوقف')}
function toast(s){const t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800)}

// ---- frame
const tabs=[['home','map','رحلتي'],['games','game','ألعابي'],['album','sticker','ملصقاتي']];
function renderTop(){$('top').innerHTML='<button class="who" onclick="go(\'home\')" aria-label="ألفينو، الرئيسية">'+fox('idle')+'<span>ألفينو</span></button><div class="top-end"><span class="purse" role="img" aria-label="لديك '+totalStars()+' نجمة">'+icon('star')+'<b dir="ltr">'+totalStars()+'</b></span><button class="round" onclick="toggleSound()" aria-label="الصوت" aria-pressed="'+sound+'">'+icon(sound?'sound':'mute')+'</button></div>'}
function renderDock(){const busy=['lesson','game','trace'].includes(page);$('dock').hidden=busy;$('top').hidden=busy;$('dock').innerHTML=tabs.map(([id,ic,label])=>'<button onclick="go(\''+id+'\')" '+(page===id?'aria-current="page"':'')+'>'+icon(ic)+'<span>'+label+'</span></button>').join('')}
function setPage(p,look){page=p;document.body.dataset.look=look??p;renderTop();renderDock();window.scrollTo({top:0,behavior:'instant'})}
function go(p){stopVoice();({home,games:gamesPage,album,parents})[p]()}

// ---- the journey map
const ART={
 palm:'<path d="M52 118c4-30 2-50-4-66" stroke="#a5673f" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M48 52C30 34 12 40 6 56c16-6 28-6 42-4zM48 52C44 28 24 18 10 22c16 6 28 16 38 30zM48 52C52 26 72 18 88 24 70 30 58 38 48 52zM48 52c20-14 38-8 44 8-16-8-28-10-44-8z" fill="#2c9c5b"/><circle cx="46" cy="58" r="6" fill="#7a4526"/><circle cx="56" cy="60" r="6" fill="#7a4526"/>',
 boat:'<path d="M50 20v60" stroke="#7a4526" stroke-width="5"/><path d="M54 22c20 12 30 30 32 50H54z" fill="#fff"/><path d="M46 34C32 44 24 58 22 72h24z" fill="#ff7a59"/><path d="M12 80h78c-4 16-14 24-24 24H34c-12 0-20-10-22-24z" fill="#a5673f"/>',
 shell:'<path d="M50 96C20 92 10 66 20 46c8-14 22-14 30-2 8-12 22-12 30 2 10 20 0 46-30 50z" fill="#ffa9a0"/><path d="M50 94V46M50 94L30 48M50 94l20-46" stroke="#f0776c" stroke-width="4" stroke-linecap="round"/>',
 wave:'<path d="M8 60c10-14 20-14 30 0s20 14 30 0 18-12 26-2M16 84c10-12 18-12 28 0s18 12 28 0" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>',
 tree:'<path d="M50 116V76" stroke="#8a5432" stroke-width="12" stroke-linecap="round"/><path d="M50 8c22 0 34 16 32 30 14 6 14 32-6 38-14 8-38 8-52 0C4 70 4 44 18 38 16 24 28 8 50 8z" fill="#2f9150"/><circle cx="36" cy="44" r="6" fill="#ff6b57"/><circle cx="62" cy="34" r="6" fill="#ff6b57"/><circle cx="58" cy="60" r="6" fill="#ff6b57"/>',
 pine:'<path d="M50 118V96" stroke="#8a5432" stroke-width="12" stroke-linecap="round"/><path d="M50 6c10 18 18 28 28 36H66c8 12 16 20 26 28H76c6 10 12 16 18 24-24 8-64 8-88 0 6-8 12-14 18-24H8c10-8 18-16 26-28H22C32 34 40 24 50 6z" fill="#1f7f55"/>',
 mushroom:'<path d="M38 66c-2 20-6 36 0 40h24c6-4 2-20 0-40z" fill="#fff3df"/><path d="M8 66c0-28 18-46 42-46s42 18 42 46c-20 8-64 8-84 0z" fill="#e8483f"/><circle cx="34" cy="48" r="8" fill="#fff"/><circle cx="62" cy="38" r="7" fill="#fff"/><circle cx="72" cy="58" r="6" fill="#fff"/>',
 flower:'<path d="M50 116V60" stroke="#1f7f55" stroke-width="7" stroke-linecap="round"/><path d="M50 98c12-14 24-14 30-12-4 12-16 18-30 12z" fill="#1f7f55"/><g fill="#ff8fb4"><circle cx="50" cy="24" r="14"/><circle cx="70" cy="38" r="14"/><circle cx="62" cy="60" r="14"/><circle cx="38" cy="60" r="14"/><circle cx="30" cy="38" r="14"/></g><circle cx="50" cy="44" r="12" fill="#ffd23f"/>',
 house:'<path d="M18 52h64v60H18z" fill="#fff3df"/><path d="M8 56L50 14l42 42z" fill="#d6453d"/><path d="M42 112V84c0-12 18-12 18 0v28z" fill="#8a5432"/><path d="M26 64h14v14H26zM64 64h12v14H64z" fill="#4db6e2"/>',
 tower:'<path d="M28 30h44v86H28z" fill="#4db6e2"/><path d="M24 32L50 4l26 28z" fill="#24508f"/><circle cx="50" cy="50" r="13" fill="#fff"/><path d="M50 42v8l6 4" stroke="#24508f" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M42 116V92c0-10 16-10 16 0v24z" fill="#24508f"/>',
 lamp:'<path d="M50 118V44" stroke="#24508f" stroke-width="8" stroke-linecap="round"/><path d="M34 44l6-26h20l6 26z" fill="#ffe27a"/><path d="M36 18h28" stroke="#24508f" stroke-width="7" stroke-linecap="round"/>',
 balloon:'<path d="M50 4c26 0 40 18 40 38 0 22-20 36-28 48H38C30 78 10 64 10 42 10 22 24 4 50 4z" fill="#ff6b57"/><path d="M50 4c10 0 16 18 16 38 0 22-8 36-10 48H44c-2-12-10-26-10-48C34 22 40 4 50 4z" fill="#ffd23f"/><path d="M40 100h20l-3 16H43z" fill="#a5673f"/><path d="M40 90v10M60 90v10" stroke="#a5673f" stroke-width="3"/>',
 cloud:'<path d="M22 88c-22 0-22-30-2-32 0-22 30-28 38-10 18-8 32 8 26 20 16 4 12 22-4 22z" fill="#fff"/>',
 star:'<path d="M50 20l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="#ffd23f"/>'};
const art=(name,x,y)=>'<svg class="deco deco-'+name+'" style="left:'+x+'px;top:'+y+'px" viewBox="0 0 100 120" aria-hidden="true">'+ART[name]+'</svg>';
const STEP=158,SIGN=150;
function home(){setPage('home');const wide=Math.min(document.documentElement.clientWidth,620),next=nextLessonId(),swing=wide*.23,gutter=(document.documentElement.clientWidth-wide)/2+60,points=[];let y=0,n=0,sections='',nodes='';
worlds.forEach((w,wi)=>{const ids=ORDER.filter(i=>L[i].w===wi),height=SIGN+ids.length*STEP+30;let deco='';ids.forEach((id,k)=>{const side=Math.sin(n*1.15+.6),x=Math.round(wide/2+swing*side),sy=y+SIGN+k*STEP+56,l=L[id],isNext=id===next,has=completed(id);points.push([x,sy]);if(!isNext)deco+=art(w.scene[k%w.scene.length],side>0?wide*.05:wide*.95-92,sy-y-50);for(let x=170+k%2*70,j=k+1;x<gutter;x+=190,j++)deco+=art(w.scene[j%w.scene.length],-x,sy-y-90+j%3*40)+art(w.scene[(j+2)%w.scene.length],wide+x-92,sy-y-20-j%3*40);
nodes+='<button class="station'+(isNext?' next':has?' done':'')+'" id="station-'+id+'" style="left:'+x+'px;top:'+sy+'px" onclick="openLesson('+id+')" aria-label="'+esc(l.t)+(has?'، مكتمل':isNext?'، درسك التالي':'')+'"><span class="disc" dir="ltr" data-size="'+[...l.icon].length+'">'+(has&&!isNext?STICKERS[id][0]:l.icon)+'</span>'+(has?stars(score(id)):'')+'<span class="name">'+l.t+'</span></button>'+(isNext?'<div class="guide'+(side>0?' flip':'')+'" style="left:'+x+'px;top:'+sy+'px" aria-hidden="true">'+fox('wave')+'<span class="say">'+(countDone()?'هيا نكمل!':'هيا نبدأ!')+'</span></div>':'');n++});
sections+='<section class="land land-'+wi+'" style="height:'+height+'px"><svg class="edge" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60V28C120 0 220 4 340 26s240 26 360 4 220-26 320-6 130 12 180 2v34z"/></svg><h2 class="sign"><span>'+w.name+'</span><small lang="en" dir="ltr">'+w.en+'</small></h2><div class="scenery" style="width:'+wide+'px">'+deco+'</div></section>';y+=height});
let d='M'+points[0];for(let k=1;k<points.length;k++){const [ax,ay]=points[k-1],[bx,by]=points[k],m=(ay+by)/2;d+=' C'+ax+' '+m+' '+bx+' '+m+' '+bx+' '+by}
app.innerHTML='<h1 class="sr">خريطة رحلتي</h1><div class="map">'+sections+'<div class="trail" style="width:'+wide+'px;height:'+y+'px"><svg class="road" width="'+wide+'" height="'+y+'" aria-hidden="true"><path class="road-base" d="'+d+'"/><path class="road-line" d="'+d+'"/></svg>'+nodes+'</div></div>';
const target=$('station-'+next).getBoundingClientRect().top-innerHeight*.45;if(target>120)window.scrollTo({top:target,behavior:'instant'})}
let mapWidth=innerWidth;addEventListener('resize',()=>{if(page==='home'&&innerWidth!==mapWidth){mapWidth=innerWidth;home()}});

// ---- shared activity frame
const FRIEND='<div class="coach">'+'FOX'+'<p class="bubble" id="bubble" aria-live="polite"></p></div>';
const coach=(text,mood='idle')=>FRIEND.replace('FOX',fox(mood)).replace('</p>',text+'</p>');
function cheer(text,mood,ms){const b=$('bubble');b.textContent=text;b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');setMood(mood,ms)}
function frame(label,step,total,back){return '<div class="bar"><button class="round" onclick="'+back+'" aria-label="خروج">'+icon('close')+'</button><div class="steps" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+step+'"><i style="width:'+step/total*100+'%"></i></div><button class="round" onclick="toggleSound();this.innerHTML=icon(sound?\'sound\':\'mute\')" aria-label="الصوت">'+icon(sound?'sound':'mute')+'</button></div>'}
const big=(action,label,ic='next',extra='')=>'<button class="big" onclick="'+action+'" '+extra+'><span>'+label+'</span>'+icon(ic)+'</button>';
const small=(action,label,ic)=>'<button class="small" onclick="'+action+'">'+icon(ic)+'<span>'+label+'</span></button>';
const speaker=(text,label)=>'<button class="speaker" data-say="'+esc(text)+'" onclick="speak(this.dataset.say)" aria-label="'+label+'">'+icon('sound')+'</button>';

// ---- lesson
function openLesson(i){stopVoice();lesson=i;cardIndex=0;setPage('lesson','land-'+L[i].w);renderLearn()}
function renderLearn(){const l=L[lesson],c=l.cards[cardIndex],last=cardIndex===l.cards.length-1,letter=l.letters&&c[0].length<4;
app.innerHTML='<div class="play">'+frame(l.t,cardIndex+1,l.cards.length,'go(\'home\')')+'<section class="card"><h1 class="sr">'+l.t+'</h1>'+(letter?'<button class="letter" lang="en" dir="ltr" data-say="'+c[0].charAt(0)+'" onclick="speak(this.dataset.say)" aria-label="اسم الحرف '+c[0].charAt(0)+'">'+c[0]+icon('sound')+'</button>':'')+'<button class="picture" data-say="'+esc(c[1])+'" onclick="speak(this.dataset.say)" aria-label="استمع: '+esc(c[1])+'"><span class="emoji" data-size="'+[...c[3]].length+'">'+c[3]+'</span><span class="word" lang="en" dir="ltr">'+c[1]+'</span>'+icon('sound')+'</button><p class="arabic">'+c[2]+(c[4]?' <span class="ipa" dir="ltr">'+c[4]+'</span>':'')+'</p></section>'+coach(cardIndex?['اضغط الصورة وكرر معي!','قلها بصوت عالٍ!','رائع، واحدة أخرى!'][cardIndex%3]:l.hint)+'<div class="actions">'+(cardIndex?small('prevCard()','السابق','prev'):'')+big('nextCard()',last?(l.letters?'هيا نكتب':'هيا نلعب'):'التالي',last&&l.letters?'pen':'next')+'</div></div>';sayNow(c[1])}
function prevCard(){if(cardIndex>0){cardIndex--;renderLearn()}}
function nextCard(){if(cardIndex<L[lesson].cards.length-1){cardIndex++;renderLearn()}else if(L[lesson].letters){traceIndex=0;renderTrace(false)}else startQuiz()}

// ---- quiz
function shuffle(items){for(let i=items.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}return items}
const meaning=c=>c[2].replace(/\s*\(.*\)/,'');
// Every quiz mixes written questions with ones made from the lesson's cards, so a repeat visit differs.
// Picture answers come first where the lesson allows them: many players cannot read yet.
function buildQuiz(i){const l=L[i],written=shuffle(l.q.map((q,id)=>({id,prompt:q[0],word:q[1],options:q[2].map((x,k)=>[x,k]),answer:q[3]})));if(l.g==='none')return written.slice(0,FINAL_SIZE);
const picked=written.slice(0,l.g==='meaning'?2:1),used=picked.map(q=>q.prompt+' '+q.word).join(' '),kinds=l.g==='meaning'?['meaning']:sound?['hear','read','name','listen']:['read','name'];
const cards=shuffle(l.cards.map((_,k)=>k)).sort((a,b)=>used.includes(l.cards[a][1])-used.includes(l.cards[b][1])).slice(0,QUIZ_SIZE-picked.length);
const made=cards.map((k,n)=>{const c=l.cards[k],kind=kinds[n%kinds.length],pictures=kind==='hear'||kind==='read',others=shuffle(l.cards.map((_,j)=>j).filter(j=>j!==k)).slice(0,2),label=j=>pictures?l.cards[j][3]:kind==='meaning'?meaning(l.cards[j]):l.cards[j][1];
return{id:CARD_QUESTION+k,prompt:{hear:'أين الصورة التي سمعتها؟',read:'أين صورة هذه الكلمة؟',name:'ما اسم هذه الصورة؟',listen:'ماذا سمعت؟',meaning:'ما معنى هذه الكلمة؟'}[kind],pictures,word:kind==='read'||kind==='meaning'?c[1]:'',visual:kind==='name'?c[3]:'',say:kind==='name'?'':c[1],options:[k,...others].map(j=>[label(j),j]),answer:k}});return[...made.slice(0,2),...shuffle([...picked,...made.slice(2)])]}
function startQuiz(){qIndex=0;selectedAnswers=[];quizItems=buildQuiz(lesson);renderQuiz()}
function renderQuiz(){const q=quizItems[qIndex],choices=shuffle([...q.options]);quizLocked=false;
app.innerHTML='<div class="play">'+frame('التحدي',qIndex+1,quizItems.length,'go(\'home\')')+'<section class="card"><h1>'+q.prompt+'</h1>'+(q.visual?'<div class="emoji" data-size="'+[...q.visual].length+'" aria-hidden="true">'+q.visual+'</div>':'')+(q.word?'<p class="word" dir="ltr" lang="en">'+q.word+'</p>':'')+(q.say?speaker(q.say,'استمع للكلمة'):'')+'<div class="choices'+(q.pictures?' pictures':'')+'">'+choices.map(([x,i])=>'<button class="choice" dir="auto" data-answer="'+i+'" onclick="answerQuiz(this,'+i+')"'+(q.pictures?' aria-label="'+esc(meaning(L[lesson].cards[i]))+'"':'')+'><span>'+x+'</span></button>').join('')+'</div></section>'+coach('فكّر، ثم اختر!')+'<div class="actions">'+big('nextQuestion()','التالي','next','id="quiz-next" disabled')+'</div></div>';if(q.say)sayNow(q.say)}
function mark(btn,good){btn.classList.add(good?'correct':'wrong');btn.insertAdjacentHTML('beforeend',icon(good?'check':'close'))}
function answerQuiz(btn,index){if(quizLocked)return;quizLocked=true;const q=quizItems[qIndex],good=index===q.answer;selectedAnswers.push([q.id,index]);document.querySelectorAll('.choice').forEach(b=>{b.disabled=true;if(Number(b.dataset.answer)===q.answer)mark(b,true)});if(!good)mark(btn,false);react(good,q.options.find(o=>o[1]===q.answer)[0]);$('quiz-next').disabled=false}
const PRAISE=['أحسنت!','رائع!','يا بطل!','ممتاز!'];
function react(good,answer){chime(good?YAY:OOPS);cheer(good?PRAISE[Math.floor(Math.random()*PRAISE.length)]:'لا بأس! الإجابة: '+answer,good?'happy':'oops',good?2200:0);if(good)celebrate(8)}
async function nextQuestion(){if(!quizLocked)return;quizLocked=false;if(qIndex<quizItems.length-1){qIndex++;renderQuiz();return}$('quiz-next').disabled=true;const selected=[...selectedAnswers],id=lesson,total=quizItems.length,correct=selected.filter((a,i)=>a[1]===quizItems[i].answer).length,won=Math.round(correct/total*3),fresh=!completed(id),following=ORDER[ORDER.indexOf(id)+1];await saveScore(id,selected,won);if(page!=='lesson'||lesson!==id)return;
app.innerHTML='<div class="play result"><section class="card"><h1>'+(won===3?'أنت نجم اليوم!':'أحسنت المحاولة!')+'</h1>'+stars(won)+'<p class="arabic">'+correct+' من '+total+' إجابات صحيحة</p><button class="sticker'+(fresh?' fresh':'')+'" data-say="'+esc(STICKERS[id][1])+'" onclick="speak(this.dataset.say)" aria-label="ملصق '+esc(L[id].t)+'">'+STICKERS[id][0]+'</button><p class="prize">'+(fresh?'ربحت ملصقًا جديدًا!':'هذا الملصق في ألبومك')+'</p></section>'+coach(won===3?'أنا فخور بك!':'أعد الدرس لتجمع نجومًا أكثر!',won>1?'happy':'wave')+'<div class="actions">'+small('openLesson('+id+')','أعد الدرس','again')+(following!==undefined?big('openLesson('+following+')','الدرس التالي'):big('go(\'album\')','ألبومي','sticker'))+'</div></div>';window.scrollTo({top:0,behavior:'instant'});chime(FANFARE);celebrate(won===3?28:12)}

// ---- writing
function allLetters(){return page==='trace'?[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].flatMap(x=>[x,x.toLowerCase()]):[...L[lesson].letters].flatMap(x=>[x,x.toLowerCase()])}
function openTrace(){traceIndex=Math.max(0,[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].flatMap(x=>[x,x.toLowerCase()]).findIndex(c=>!lettersDone[c]));setPage('trace','games');renderTrace(true)}
function renderTrace(alone){const letters=allLetters(),letter=letters[traceIndex],last=traceIndex===letters.length-1;app.innerHTML='<div class="play">'+frame('كتابة الحروف',traceIndex+1,letters.length,alone?'go(\'games\')':'go(\'home\')')+'<section class="card"><h1>اكتب الحرف بإصبعك</h1><div class="trace"><canvas id="trace-guide" aria-hidden="true"></canvas><canvas id="trace-canvas" role="img" aria-label="مساحة كتابة الحرف '+letter+'"></canvas></div><div class="tools">'+(traceIndex?small('moveTrace(-1)','السابق','prev'):'')+small('clearTrace()','مسح','again')+speaker(letter.toUpperCase(),'اسم الحرف')+'</div></section>'+coach('امشِ فوق الحرف!')+'<div class="actions">'+(alone?'':small('startQuiz()','إلى التحدي','play'))+(last&&!alone?big('startQuiz()','هيا نلعب'):big('moveTrace(1)','التالي'))+'</div></div>';document.fonts.load('700 100px Andika').catch(()=>{}).then(()=>{if($('trace-canvas')&&letters[traceIndex]===letter)initTrace(letter)});initTrace(letter);sayNow(letter.toUpperCase())}
function moveTrace(d){const letters=allLetters();traceIndex=(traceIndex+d+letters.length)%letters.length;renderTrace(page==='trace')}
// Tolerances are shares of the writing area's height; thresholds are shares of the letter.
const TRACE={reach:.05,slack:.015,covered:.94,inside:.82};
// The guide letter is drawn on its own canvas so that what the child sees is exactly what is checked.
function drawLetter(ctx,letter,w,h,color){const size=h*.72;ctx.fillStyle=color;ctx.font='700 '+size+'px Andika,Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(letter,w/2,h*.7)}
function initTrace(letter){traceCanvas=document.getElementById('trace-canvas');const guide=document.getElementById('trace-guide'),r=traceCanvas.getBoundingClientRect(),dpr=devicePixelRatio;for(const c of [traceCanvas,guide]){c.width=r.width*dpr;c.height=r.height*dpr;c.getContext('2d').scale(dpr,dpr)}drawLetter(guide.getContext('2d'),letter,r.width,r.height,'#bfe6e8');
const mask=document.createElement('canvas');mask.width=Math.round(r.width);mask.height=Math.round(r.height);drawLetter(mask.getContext('2d',{willReadFrequently:true}),letter,r.width,r.height,'#000');
trace={letter,strokes:[],w:mask.width,h:mask.height,mask:mask.getContext('2d').getImageData(0,0,mask.width,mask.height).data,done:false};
traceCtx=traceCanvas.getContext('2d');traceCtx.lineWidth=9;traceCtx.lineCap='round';traceCtx.lineJoin='round';traceCtx.strokeStyle='#e4572e';const pos=e=>{const r=traceCanvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};traceCanvas.onpointerdown=e=>{drawing=true;try{traceCanvas.setPointerCapture(e.pointerId)}catch{}const p=pos(e);trace.strokes.push([p]);traceCtx.beginPath();traceCtx.moveTo(...p);traceCtx.lineTo(p[0]+.1,p[1]);traceCtx.stroke()};traceCanvas.onpointermove=e=>{if(drawing){const p=pos(e);trace.strokes.at(-1).push(p);traceCtx.lineTo(...p);traceCtx.stroke()}};traceCanvas.onpointercancel=traceCanvas.onpointerup=()=>{if(!drawing)return;drawing=false;checkTrace()}}
function clearTrace(){if(!traceCtx||!traceCanvas)return;traceCtx.clearRect(0,0,traceCanvas.width,traceCanvas.height);trace.strokes=[];trace.done=false;traceMessage('')}
function traceMessage(text,mood='idle'){cheer(text||'امشِ فوق الحرف!',mood,mood==='happy'?2200:0)}
// covered: how much of the letter's centre line was written. inside: how much of the writing stayed on the letter.
// Counting only the centre line stops a missing bar from hiding behind a thick letter's total area.
function letterCore(){const {w,h,mask}=trace,r=h*.03,ring=[0,1,2,3,4,5,6,7].map(a=>[Math.round(r*Math.cos(a*Math.PI/4)),Math.round(r*Math.sin(a*Math.PI/4))]),core=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(onLetter(x,y)&&ring.every(([i,j])=>onLetter(x+i,y+j)))core.push([x,y]);return core}
function onLetter(x,y){const {w,h,mask}=trace;return x>=0&&y>=0&&x<w&&y<h&&mask[(y*w+x)*4+3]>127}
// The .1 nudge below matters: canvas draws nothing for a zero-length line, and i and j need their dot.
function measureTrace(){const {w,h,strokes}=trace,core=trace.core||=letterCore(),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.lineWidth=h*TRACE.reach*2;x.lineCap=x.lineJoin='round';for(const s of strokes){x.beginPath();x.moveTo(...s[0]);x.lineTo(s[0][0]+.1,s[0][1]);s.forEach(p=>x.lineTo(...p));x.stroke()}const ink=x.getImageData(0,0,w,h).data,hit=core.filter(([a,b])=>ink[(b*w+a)*4+3]>127).length;
const slack=Math.round(h*TRACE.slack),near=(a,b)=>{for(let j=-slack;j<=slack;j+=2)for(let i=-slack;i<=slack;i+=2)if(i*i+j*j<=slack*slack&&onLetter(a+i,b+j))return true;return onLetter(a,b)};let steps=0,good=0;for(const s of strokes)for(let i=0;i<s.length;i++){const [ax,ay]=s[Math.max(0,i-1)],[bx,by]=s[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/3));for(let k=1;k<=n;k++){steps++;if(near(Math.round(ax+(bx-ax)*k/n),Math.round(ay+(by-ay)*k/n)))good++}}
return{covered:core.length?hit/core.length:0,inside:steps?good/steps:0}}
function checkTrace(){if(trace.done)return;const {covered,inside}=measureTrace();if(inside<TRACE.inside){traceMessage('اقترب من الحرف! اضغط «مسح» وحاول ثانية.','oops');return}if(covered<TRACE.covered){traceMessage('جميل! أكمل باقي الحرف.','idle');return}trace.done=true;lettersDone[trace.letter]=1;store(activeLetterKey,lettersDone);traceMessage('ممتاز! كتبت الحرف '+trace.letter,'happy');chime(YAY);celebrate(10)}

// ---- games
// Game words come from the lessons' single-word cards, so new lessons enlarge the games too.
const words=[...new Map(L.filter(l=>!l.g).flatMap(l=>l.cards).filter(c=>/^[A-Za-z]{2,}$/.test(c[1])&&!UNCLEAR.includes(c[1])).map(c=>[c[1],[c[3],c[1]]])).values()];
const wrongWords=w=>shuffle(words.filter(x=>x[1]!==w[1])).slice(0,2).map(x=>x[1]);
function gamesPage(){setPage('games');app.innerHTML='<div class="page"><h1>ماذا نلعب اليوم؟</h1><div class="toys">'+[...games.map(g=>[g.art,g.name,g.desc,'startGame(\''+g.type+'\')',gameWins[g.type]]),['✏️','رسام الحروف','اكتب بإصبعك','openTrace()',Object.keys(lettersDone).length===52]].map(([a,name,desc,action,won])=>'<button class="toy" onclick="'+action+'"><span class="toy-art">'+a+'</span><strong>'+name+'</strong><small>'+desc+'</small>'+(won?'<i class="won" role="img" aria-label="فزت بها">'+icon('star')+'</i>':'')+'</button>').join('')+'</div></div>'}
function startGame(t){gameType=t;gameIndex=gamePoints=0;const alphabet=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];gameItems=t==='match'?shuffle(alphabet).slice(0,5).map(x=>[x,x.toLowerCase(),shuffle(alphabet.filter(y=>y!==x)).slice(0,2).map(y=>y.toLowerCase())]):t==='build'?shuffle(words.filter(w=>w[1].length>2&&w[1].length<5)).slice(0,5).map(w=>[w[0],w[1].toUpperCase(),[]]):shuffle([...words]).slice(0,5).map(w=>[...w,wrongWords(w)]);setPage('game','games');renderGame()}
function renderGame(){gameLocked=false;buildUsed=[];if(gameIndex===gameItems.length){const all=gamePoints===gameItems.length;if(all){gameWins[gameType]=true;store(activeGameKey,gameWins)}app.innerHTML='<div class="play result"><section class="card"><h1>'+(all?'فزت باللعبة!':'لعبت جيدًا!')+'</h1><div class="score">'+icon('star')+'<b>'+gamePoints+' من '+gameItems.length+'</b></div></section>'+coach(all?'لا أحد يغلبك!':'العب مرة أخرى لتجمعها كلها!','happy')+'<div class="actions">'+small('go(\'games\')','الألعاب','game')+big('startGame(\''+gameType+'\')','مرة أخرى','again')+'</div></div>';chime(FANFARE);celebrate(all?28:10);return}
const q=gameItems[gameIndex],prompt={picture:'ما هذه الصورة؟',match:'أين الحرف الصغير؟',listen:'ماذا سمعت؟',build:'رتّب الحروف'}[gameType];const visual=gameType==='listen'?speaker(q[1],'استمع للكلمة'):gameType==='match'?'<p class="word huge" lang="en" dir="ltr">'+q[0]+'</p>':'<div class="emoji" aria-hidden="true">'+q[0]+'</div>';gameOptions=shuffle([q[1],...q[2]]);let fields;
if(gameType==='build'){do buildLetters=shuffle([...q[1]]);while(buildLetters.join('')===q[1]);fields='<div id="build-answer" class="slots" dir="ltr" lang="en"></div><div class="tiles" id="build-options" dir="ltr">'+buildLetters.map((c,i)=>'<button class="tile" lang="en" onclick="pickLetter('+i+')" data-tile="'+i+'">'+c+'</button>').join('')+'</div><div class="tools">'+small('resetBuild()','مسح','again')+'</div>'}
else fields='<div class="choices">'+gameOptions.map((v,i)=>'<button class="choice" dir="ltr" lang="en" data-index="'+i+'" onclick="answerGame(this,'+i+')"><span>'+v+'</span></button>').join('')+'</div>';
app.innerHTML='<div class="play">'+frame(prompt,gameIndex+1,gameItems.length,'go(\'games\')')+'<section class="card"><h1>'+prompt+'</h1>'+visual+fields+'</section>'+coach('أنت تستطيع!')+'<div class="actions">'+big('gameIndex++;renderGame()','التالي','next','id="game-next" disabled')+'</div></div>';if(gameType==='build')drawSlots();if(gameType==='listen')sayNow(q[1])}
function answerGame(btn,i){if(gameLocked)return;gameLocked=true;const right=gameItems[gameIndex][1],good=gameOptions[i]===right;document.querySelectorAll('.choice').forEach(b=>{b.disabled=true;if(gameOptions[Number(b.dataset.index)]===right)mark(b,true)});if(!good)mark(btn,false);finishGameAnswer(good,right)}
function drawSlots(){$('build-answer').innerHTML=buildLetters.map((_,i)=>'<span class="'+(buildUsed[i]!==undefined?'full':'')+'">'+(buildLetters[buildUsed[i]]??'')+'</span>').join('')}
// The last letter checks the word by itself: one step fewer for small hands.
function pickLetter(i){if(gameLocked||buildUsed.includes(i))return;buildUsed.push(i);document.querySelector('[data-tile="'+i+'"]').disabled=true;drawSlots();if(buildUsed.length<buildLetters.length)return;gameLocked=true;const right=gameItems[gameIndex][1],good=buildUsed.map(j=>buildLetters[j]).join('')===right;$('build-answer').classList.add(good?'correct':'wrong');finishGameAnswer(good,right)}
function resetBuild(){if(gameLocked)return;buildUsed=[];document.querySelectorAll('[data-tile]').forEach(b=>b.disabled=false);drawSlots()}
function finishGameAnswer(good,right){if(good)gamePoints++;react(good,right);if(gameType!=='match'){const word=gameType==='build'?words.find(w=>w[1].toUpperCase()===right)[1]:right;setTimeout(()=>{if(page==='game'&&gameLocked)sayNow(word)},450)}$('game-next').disabled=false}
function celebrate(n){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const colors=['#ffd23f','#ff6b57','#35bfc9','#6cc24a','#ff8fb4'];for(let i=0;i<n;i++){const e=document.createElement('i');e.className='confetti';e.style.cssText='left:'+Math.random()*100+'vw;background:'+colors[i%5]+';animation-delay:'+Math.random()*.3+'s;border-radius:'+(i%3?'3px':'50%');document.body.appendChild(e);setTimeout(()=>e.remove(),2400)}}

// ---- sticker album
function album(){setPage('album');const n=countDone();app.innerHTML='<div class="page"><h1>ألبوم ملصقاتي</h1><p class="lead">'+(n===L.length?'جمعتها كلها! أنت بطل ألفينو.':n?'جمعت '+n+' من '+L.length+'. اضغط الملصق ليتكلم!':'أكمل درسًا لتربح أول ملصق!')+'</p>'+worlds.map((w,wi)=>'<section class="album land-'+wi+'"><h2>'+w.name+'</h2><div class="slots-grid">'+ORDER.filter(i=>L[i].w===wi).map(i=>completed(i)?'<button class="sticker" data-say="'+esc(STICKERS[i][1])+'" onclick="speak(this.dataset.say)" aria-label="'+esc(L[i].t)+'">'+STICKERS[i][0]+'</button>':'<button class="empty" onclick="openLesson('+i+')" aria-label="ملصق ناقص: '+esc(L[i].t)+'">؟</button>').join('')+'</div></section>').join('')+'<button class="grown" onclick="go(\'parents\')">صفحة ولي الأمر</button></div>'}

// ---- for parents
function parents(){setPage('parents');const review=ORDER.filter(i=>completed(i)&&score(i)<2),next=nextLessonId(),row=(i,label)=>'<li><div><strong>'+L[i].t+'</strong><span>'+label+'</span></div><button class="small" onclick="openLesson('+i+')">افتح الدرس</button></li>';
app.innerHTML='<div class="page calm"><h1>صفحة ولي الأمر</h1><p class="lead">أكمل طفلك '+countDone()+' من '+L.length+' درسًا، وجمع '+totalStars()+' من '+L.length*3+' نجمة، وكتب '+Object.keys(lettersDone).length+' من 52 حرفًا كبيرًا وصغيرًا، وفاز في '+Object.keys(gameWins).filter(x=>gameWins[x]).length+' من '+games.length+' ألعاب.</p><h2>ماذا بعد؟</h2><ul class="rows">'+review.map(i=>row(i,'يحتاج إلى مراجعة: أفضل نتيجة '+score(i)+' من 3 نجوم')).join('')+(review.includes(next)?'':row(next,score(next)===3?'أكمل طفلك كل الدروس بتفوق':completed(next)?'يمكن تحسين نتيجته':'الدرس المقترح التالي'))+'</ul><h2>التقدم في العوالم</h2><ul class="rows">'+worlds.map((w,i)=>'<li><div><strong>'+w.name+'</strong><span>'+countWorld(i)+' من '+sizeWorld(i)+' دروس</span></div><meter min="0" max="'+sizeWorld(i)+'" value="'+countWorld(i)+'" aria-label="'+w.name+'"></meter></li>').join('')+'</ul><p class="note">'+(online?'نتائج الدروس محفوظة في الحساب، والألعاب والكتابة على هذا الجهاز.':'التقدم محفوظ في متصفح هذا الجهاز فقط، ويضيع إذا مُسحت بيانات المتصفح.')+' تُحسب النجوم لأفضل نتيجة في كل درس.</p></div>'}

// ---- account
async function req(path,data){const r=await fetch(path,data===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});if(!r.ok)throw Error('تعذر الاتصال');return r.json()}
async function saveScore(id,answers,stars){done[id]=Math.max(score(id),stars);store(activeKey,done);if(online){try{await req('/api/score',{lesson:id,answers})}catch{online=false;toast('تم حفظ تقدمك على هذا الجهاز')}}}
async function boot(){done=load(key);gameWins=load(gameKey);lettersDone=load(letterKey);home();try{const me=await req('/api/me');if(me.actor?.role!=='student')return;const info=await req('/api/student');activeKey=key+'-'+me.actor.id;activeGameKey=gameKey+'-'+me.actor.id;done=Object.fromEntries(info.progress.map(r=>[r.lesson,r.stars]));gameWins=load(activeGameKey);activeLetterKey=letterKey+'-'+me.actor.id;lettersDone=load(activeLetterKey);online=true;store(activeKey,done);if(['home','games','album','parents'].includes(page))go(page)}catch{online=false}}
boot();
