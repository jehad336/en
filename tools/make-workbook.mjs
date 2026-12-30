// Prints the four weekly workbooks to web/workbook/week-N.pdf from the lessons, so both always teach the same words.
// Needs Playwright. Run from the repository root: node tools/make-workbook.mjs
import {createRequire} from 'node:module';import fs from 'node:fs';import vm from 'node:vm';
const {chromium}=createRequire(import.meta.url)('playwright');
const ctx=vm.createContext({});
vm.runInContext(['curriculum','strokes','pals'].map(f=>fs.readFileSync('web/'+f+'.js','utf8')).join('\n')+';this.d={L,ORDER,WEEKS,COURSE,STROKES,pal,logo}',ctx);
const {L,ORDER,WEEKS,COURSE,STROKES,pal,logo}=ctx.d;
const face=(name,file,weight,extra='')=>`@font-face{font-family:${name};font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')});${extra}}`;
const arabic='unicode-range:U+0600-06FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC',css=[600,800].flatMap(w=>[face('Baloo',`web/fonts/baloo-bhaijaan-2-arabic-${w}-normal.woff2`,w,arabic),face('Baloo',`web/fonts/baloo-bhaijaan-2-latin-${w}-normal.woff2`,w,'unicode-range:U+0000-00FF,U+2000-206F')]).join('')+face('Andika','web/fonts/andika-latin-700-normal.woff2',700)+face('Line','tools/fonts/noto-emoji-emoji-400-normal.woff2',400)+`
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font:600 13pt/1.5 Baloo,sans-serif;color:#1f2857;direction:rtl}
.page{width:210mm;height:296.5mm;padding:11mm 14mm 9mm;break-after:page;display:flex;flex-direction:column;gap:5mm;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center;border-bottom:.6mm solid #1f2857;padding-bottom:2.5mm}
header b{font-size:17pt;font-weight:800;line-height:1.3}header i{font:700 11pt Andika;display:block;direction:ltr;text-align:right}
.name{font-size:11pt}.name u{display:inline-block;width:46mm;border-bottom:.3mm dotted #1f2857;text-decoration:none}
main{flex:1;display:flex;flex-direction:column;gap:5mm;min-height:0}footer{display:flex;justify-content:space-between;font-size:9pt;color:#525b86}
h2{font-size:14pt;font-weight:800;line-height:1.35}h2 i,.en{font:700 11pt Andika;direction:ltr;unicode-bidi:isolate}
[lang=en]{font-family:Andika;font-weight:700;direction:ltr;unicode-bidi:isolate}
.line{font-family:Line;font-weight:400;line-height:1.15;color:#222}
.solid{color:#fff;-webkit-text-stroke:.5mm #222}
.half{flex:1;display:flex;flex-direction:column;gap:3mm;border:.5mm solid #c9d2e8;border-radius:6mm;padding:4mm 5mm;min-height:0}
.show{display:grid;grid-template-columns:1fr 1fr 1.05fr;align-items:center;direction:ltr;text-align:center}
.show svg{height:46mm;max-width:100%}.pic .line{font-size:84pt;display:block}.pic [lang=en]{font-size:20pt}
svg{direction:ltr}svg text{font-family:Andika;font-weight:700}
.row{display:block;width:100%;height:23mm}
.cards{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:3.5mm}
.card{border:.5mm solid #c9d2e8;border-radius:5mm;padding:2mm;text-align:center;overflow:hidden}
.card .line{font-size:var(--p,56pt);display:block;white-space:nowrap}.card small{font-size:11pt;display:block}
.ghost{color:#c3cbdf;font-size:var(--g,24pt);line-height:1.3;border-bottom:.35mm dashed #8c98bd;display:block;white-space:nowrap}
.match{display:grid;grid-template-columns:1fr 1fr;column-gap:52mm;row-gap:2mm;padding:0 14mm}
.match div{display:flex;align-items:center;gap:4mm;min-height:var(--m,15mm);font-size:18pt}.match div:nth-child(even){justify-content:flex-end}
.match .line{font-size:34pt}.match .dot{width:3mm;height:3mm;border-radius:50%;background:#1f2857;flex:none}
.qs{display:grid;gap:3mm}.q{display:flex;align-items:center;justify-content:space-between;gap:4mm;font-size:13pt}
.q span{display:flex;gap:3mm}.q em{font-style:normal;border:.4mm solid #1f2857;border-radius:99mm;padding:.4mm 4mm;font-family:Andika,Baloo;white-space:nowrap}
.cover{align-items:center;justify-content:center;text-align:center;gap:7mm}.cover h1{font-size:38pt;font-weight:800;line-height:1.25}.cover p{font-size:17pt}
.cert{border:3mm double #1f2857;border-radius:10mm;margin:14mm;width:182mm;height:268mm}.cert .name u{width:100mm}.sign{display:flex;gap:20mm;font-size:13pt}`;
// The logo and characters look the same on paper as on the site.
const look=fs.readFileSync('web/extra.css','utf8').match(/\/\* logo \*\/[\s\S]*?(?=\/\* journey)|\/\* Pals \*\/[\s\S]*?(?=@keyframes)/g).join('')+':root{--ink:#1f2857;--red:#da3469;--play:#da3469}.logo{font-family:Baloo}.brand{font-size:74pt;margin-top:12mm}.pair{display:flex;gap:8mm;direction:ltr}.pair .pal{width:58mm}.cert .pair .pal{width:40mm}*{animation:none!important}';
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// Drawn as filled shapes in the font; outlined here so they can be coloured.
const SOLID=/🍎/u;
const line=(e)=>/^\d+$/.test(e)?`<span class="line" style="font-family:Andika;font-weight:700;-webkit-text-stroke:.5mm #222;color:#fff">${e}</span>`:`<span class="line${SOLID.test(e)?' solid':''}">${e.replace(/\uFE0F/g,'')}</span>`;
const hollow=l=>`<text x="0" y="0" font-size="1000" fill="#eef1f8" stroke="#a9b5d6" stroke-width="10">${l}</text>`;
const right=l=>Math.max(...STROKES[l].flat().map(p=>p[0]))+110,left=l=>Math.min(0,...STROKES[l].flat().map(p=>p[0]))-70;
// The big letter with numbered starts and arrows. A number slides along its stroke when another already sits there.
function guide(l){const taken=[];let out=hollow(l);STROKES[l].forEach((s,k)=>{let at=s[0];for(let i=0,step=0;i<s.length-1&&taken.some(t=>Math.hypot(t[0]-at[0],t[1]-at[1])<120);step+=.1){if(step>1){i++;step=0;continue}at=[s[i][0]+(s[i+1][0]-s[i][0])*step,s[i][1]+(s[i+1][1]-s[i][1])*step]}taken.push(at);const dot=Math.hypot(s[0][0]-s.at(-1)[0],s[0][1]-s.at(-1)[1])<10&&s.length<3;out+=(dot?'':`<path d="M${s.join('L')}" fill="none" stroke="#da3469" stroke-width="16" stroke-dasharray="34 24" marker-end="url(#a)"/>`)+`<circle cx="${at[0]}" cy="${at[1]}" r="52" fill="#177a4b"/><text x="${at[0]}" y="${at[1]+25}" font-size="72" fill="#fff" text-anchor="middle">${k+1}</text>`});return `<svg viewBox="${left(l)} -860 ${right(l)-left(l)} 1160"><defs><marker id="a" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.500" markerHeight="4.500" orient="auto"><path d="M0 0L10 5L0 10z" fill="#da3469"/></marker></defs>${out}</svg>`}
// A writing line: letters to go over, then room to write alone.
function row(l,count){const size=62,k=size/1000,gap=78,w=700;let g='';for(let i=0;i<count;i++){const x=14+i*gap;g+=`<g transform="translate(${x} 62) scale(${k})"><text font-size="1000" fill="#d5dbea">${l}</text>${STROKES[l].slice(0,1).map(s=>`<circle cx="${s[0][0]}" cy="${s[0][1]}" r="38" fill="#177a4b"/>`)}</g>`}return `<svg class="row" viewBox="0 0 ${w} 88" preserveAspectRatio="xMidYMid meet"><g stroke="#9aa6c8" fill="none"><path d="M0 17.500H${w}M0 62H${w}"/><path d="M0 31H${w}" stroke-dasharray="6 6" stroke-width=".8"/></g>${g}</svg>`}
const turn=(a,n)=>a.map((_,i)=>a[(i*n+1)%a.length]);// a fixed shuffle: a match never sits level with its pair
const mix=a=>turn(a,a.length%2?2:3).length===new Set(turn(a,a.length%2?2:3)).size?turn(a,a.length%2?2:3):turn(a,1);
let pageNo=0;
const page=(l,w,body)=>`<section class="page"><header><div><b>${l.t}</b><i>${esc(l.en)}</i></div><div class="name">الاسم <span class="en">Name</span> <u></u></div></header><main>${body}</main><footer><span>TalkHop · ${COURSE.title} · ${WEEKS[w]}${l.bonus?' · درس إضافي':''}</span><span>${++pageNo}</span></footer></section>`;
const title=(ar,en)=>`<h2>${ar} <i>${en}</i></h2>`;
const match=(a,b,m='15mm')=>{const s=mix(b);return `<div class="match" style="--m:${m}">${a.map((x,i)=>`<div>${x}<span class="dot"></span></div><div><span class="dot"></span>${s[i]}</div>`).join('')}</div>`};
const questions=l=>{const qs=l.q.filter(q=>!/[🟢😢✋🍎]/u.test(q[0]+q[1]));return qs.length?title('ضع دائرة حول الإجابة الصحيحة','Circle the answer')+`<div class="qs">${qs.map(q=>`<div class="q"><div>${q[0]}</div><span>${q[2].map(o=>`<em dir="auto">${esc(o)}</em>`).join('')}</span></div>`).join('')}</div>`:''};
const en=t=>`<span lang="en">${esc(t)}</span>`,plain=c=>c[2].replace(/\s*\(.*\)/,'');
function lessonPages(l,w){const out=[];
if(l.letters&&l.cards[0][0].length===3){for(let i=0;i<l.cards.length;i+=2)out.push(page(l,w,title('تتبّع واكتب ولوّن','Trace, write and colour')+l.cards.slice(i,i+2).map(c=>{const [A,a]=[c[0][0],c[0][2]];return `<div class="half"><div class="show">${guide(A)}${guide(a)}<div class="pic">${line(c[3])}${en(c[1])}</div></div>${row(A,5)}${row(a,5)}</div>`}).join('')+(l.cards.length-i===1?`<div class="half">${title('اكتب الكلمات','Write the words')}<div class="cards" style="--n:2;--g:30pt">${l.cards.map(k=>`<div class="ghost" lang="en">${k[1]}</div>`).join('')}</div></div>`:'')));
out.push(page(l,w,title('صِل الحرف الكبير بالصغير','Match big and small letters')+match(l.cards.map(c=>en(c[0][0])),l.cards.map(c=>en(c[0][2])),'13mm')+title('صِل الصورة بحرفها الأول','Match the picture to its letter')+match(l.cards.filter(c=>c[1]!=='Box').map(c=>line(c[3])),l.cards.filter(c=>c[1]!=='Box').map(c=>en(c[0])),'16mm')))}
else if(l.g==='none'){for(let i=0;i<l.q.length;i+=12)out.push(page(l,w,questions(l)))}
else{const many=l.cards.length>7,wide=l.cards.some(c=>c[1].length>11),n=wide?2:many?4:3;const color=l.t==='ألوان وأشياء';
out.push(page(l,w,title(color?'لوّن كل شكل بلونه، ثم اكتب الكلمة':'لوّن، ثم اكتب فوق الكلمة',color?'Use the right colour':'Colour and trace')+`<div class="cards" style="--n:${n};--p:${many?44:wide?46:56}pt;--g:${wide?17:many?19:23}pt">${l.cards.map(c=>`<div class="card">${line(c[3])}<span class="ghost" lang="en">${esc(c[1])}</span><small>${c[2]}</small></div>`).join('')}</div>`+(l.g==='meaning'||color?title('صِل الجملة بمعناها','Match the meaning')+match(l.cards.map(c=>en(c[1])),l.cards.map(c=>`<span>${plain(c)}</span>`),'9mm'):l.cards.length>5?'':title('صِل الصورة باسمها','Match the picture to its name')+match(l.cards.map(c=>line(c[3])),l.cards.map(c=>en(c[1])),'13mm'))+(l.cards.length>5?'':questions(l))));
if(l.cards.length>5)out.push(page(l,w,title('صِل الصورة باسمها','Match the picture to its name')+match((l.g==='meaning'?l.cards.map(c=>line(c[3])):l.cards.map(c=>line(c[3]))),l.cards.map(c=>en(c[1])),'13mm')+questions(l)))}
return out}
const pair=`<div class="pair">${pal('wave','hiba')}${pal('idle','aknan')}</div>`;
const names=['جزيرة الحروف','غابة الكلمات','مدينة الجمل','رحلة المحادثة'];
fs.mkdirSync('web/workbook',{recursive:true});const b=await chromium.launch(),p=await b.newPage();
for(let w=0;w<4;w++){pageNo=1;const ids=ORDER.filter(i=>L[i].w===w);
const pages=[`<section class="page cover"><div class="brand">${logo(true)}</div><p>توك هَب</p>${pair}<h1>${WEEKS[w]}</h1><p>${names[w]}</p><p>${COURSE.title}<br>المستوى ${COURSE.level}</p><p class="name">الاسم <span class="en">Name</span> <u></u></p></section>`,...ids.flatMap(i=>lessonPages(L[i],w))];
if(w===3)pages.push(`<section class="page cover cert"><div class="brand" style="font-size:36pt;margin:0">${logo()}</div><h1>شهادة إتمام</h1><span class="en" style="font-size:18pt">Certificate of Completion</span>${pair}<p>نشهد بأن البطل/البطلة</p><p class="name"><u></u></p><p>أتمّ بنجاح ${COURSE.title}، المستوى ${COURSE.level}<br>أنت قادر على تحقيق حلمك!</p><div class="sign"><p class="name">التاريخ <u style="width:40mm"></u></p><p class="name">التوقيع <u style="width:40mm"></u></p></div></section>`);
await p.setContent(`<html lang="ar"><style>${css}${look}</style><body>${pages.join('')}</body></html>`);await p.evaluate(()=>document.fonts.ready);
// Slightly shrink the few pages that hold more than fits.
await p.evaluate(()=>document.querySelectorAll('main').forEach(m=>{for(let z=1;z>.8&&m.scrollHeight>m.clientHeight+1;z-=.02)m.style.zoom=z}));
const over=await p.evaluate(()=>[...document.querySelectorAll('.page')].map(e=>e.querySelector('main')??e).map((e,i)=>[i+1,e.scrollHeight-e.clientHeight,Math.max(0,...[...e.querySelectorAll('.ghost,.card .line,.q')].map(g=>g.scrollWidth-g.clientWidth))]).filter(x=>x[1]>1||x[2]>1));
if(over.length)console.log('week',w+1,'content does not fit [page, down px, across px]:',JSON.stringify(over));
await p.pdf({path:`web/workbook/week-${w+1}.pdf`,preferCSSPageSize:true,printBackground:true});console.log('week',w+1,pages.length,'pages',Math.round(fs.statSync(`web/workbook/week-${w+1}.pdf`).size/1024)+' KB')}
await b.close();
