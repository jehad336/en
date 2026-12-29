// Builds the static site for GitHub Pages: the learning activities without the account backend.
import fs from 'node:fs';
const out='dist/pages';
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
for(const f of ['index.html','app.js','curriculum.js','extra.css','assets/mascot.webp'])fs.copyFileSync('web/'+f,out+'/'+f.split('/').pop());
fs.cpSync('web/audio',out+'/audio',{recursive:true});
