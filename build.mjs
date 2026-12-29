import fs from 'node:fs';
const file=n=>fs.readFileSync('web/'+n,'utf8');
const files={'/':file('index.html'),'/app.js':file('app.js'),'/curriculum.js':file('curriculum.js'),'/extra.css':file('extra.css')};
const mascot=fs.readFileSync('web/assets/mascot.webp').toString('base64');
const api=fs.readFileSync('worker/api.mjs','utf8').replace('export {api};','');
const script=api+'\nconst files='+JSON.stringify(files)+';\nconst mascot='+JSON.stringify(mascot)+';\nexport default {async fetch(req,env){const p=new URL(req.url).pathname;try{if(p.startsWith("/api/"))return await api(req,env);if(p==="/mascot.webp")return new Response(Uint8Array.from(atob(mascot),c=>c.charCodeAt(0)),{headers:{"content-type":"image/webp","cache-control":"public,max-age=86400"}});const x=files[p];if(x===undefined)return new Response("Not found",{status:404});return new Response(x,{headers:{"content-type":p.endsWith(".js")?"application/javascript;charset=utf-8":p.endsWith(".css")?"text/css;charset=utf-8":"text/html;charset=utf-8","cache-control":"no-cache"}})}catch(e){console.error(e);return bad("حدث خطأ. حاول مرة أخرى.",500)}}};';
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist/server',{recursive:true});fs.writeFileSync('dist/server/index.js',script);fs.mkdirSync('dist/.openai',{recursive:true});fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
