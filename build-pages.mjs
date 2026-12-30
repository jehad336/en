// Builds the static site for GitHub Pages: the learning activities without the account backend.
import fs from 'node:fs';
const out='dist/pages';
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const f of ['index.html','app.js','curriculum.js','extra.css','pals.js','strokes.js'])fs.copyFileSync('web/'+f,out+'/'+f);
for(const d of ['audio','fonts','workbook','brand'])fs.cpSync('web/'+d,out+'/'+d,{recursive:true});
