// Builds the static site for GitHub Pages: the learning activities without the account backend.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const out='dist/pages';
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const f of ['index.html','app.js','curriculum.js','extra.css','pals.js','strokes.js'])fs.copyFileSync('web/'+f,out+'/'+f);
for(const d of ['audio','fonts','workbook','brand'])fs.cpSync('web/'+d,out+'/'+d,{recursive:true});
// GitHub Pages lets browsers keep files for ten minutes. Naming each file's version in the page stops a phone
// from pairing a new page with old code.
const stamp=f=>f+'?v='+createHash('sha256').update(fs.readFileSync(out+'/'+f)).digest('hex').slice(0,8);
const page=out+'/index.html';
fs.writeFileSync(page,fs.readFileSync(page,'utf8').replace(/(?<=(?:src|href)=")[a-z]+\.(?:js|css)(?=")/g,stamp));
