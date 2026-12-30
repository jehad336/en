// Draws the site icon and the picture shown when a link is shared, into web/brand/.
// Needs Playwright. Run from the repository root: node tools/make-brand.mjs
import {createRequire} from 'node:module';import fs from 'node:fs';import vm from 'node:vm';import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync('web/pals.js','utf8')+';this.d={PALS,pal,logo,palFace}',ctx);const {PALS,pal,logo}=ctx.d;
fs.mkdirSync('web/brand',{recursive:true});
const svg=PALS.hiba.svg,head=svg.slice(svg.indexOf('<g class="pal-head">'),svg.lastIndexOf('</svg>'));
// On pink, Hiba's pink bows and dress and the pink half of the name would vanish, so they turn light here.
const light=html=>html.replaceAll('#ef4a7b','#ffe1ea').replaceAll('#c22d5c','#fff');
const icon=(r)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -34 248 248"><style>.pal-eyes-happy,.pal-brows,.pal-smile,.pal-small{display:none}</style><rect x="-14" y="-34" width="248" height="248" rx="${r}" fill="#e8557f"/>${light(head)}</svg>`;
fs.writeFileSync('web/brand/icon.svg',icon(58));
const b=await chromium.launch(),p=await b.newPage(),tmp='web/brand/.page.html';
const shot=async(w,h,html,out)=>{fs.writeFileSync(tmp,`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../extra.css"><style>:root{--play:#fff3df;--red:#fff3df}body{min-height:0;background:#e8557f}</style>${html}`);await p.setViewportSize({width:w,height:h});await p.emulateMedia({reducedMotion:'reduce'});await p.goto(pathToFileURL(tmp).href);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await p.screenshot({path:out})};
await shot(180,180,icon(0).replace('<svg','<svg width="180" height="180" style="display:block"'),'web/brand/icon-180.png');
await shot(1200,630,`<div lang="ar" dir="rtl" style="height:630px;display:flex;align-items:center;justify-content:space-between;padding:0 50px 0 70px;direction:ltr"><div style="width:270px">${pal('idle','aknan')}</div><div style="text-align:center"><div style="font-size:150px;padding-top:50px">${light(logo(true))}</div><p style="font-size:60px;font-weight:800;line-height:1.5;color:#fff">توك هَب</p><p style="font-size:42px;font-weight:800;line-height:1.4;color:#fff">إنجليزيتي تبدأ هنا</p></div><div style="width:270px">${light(pal('wave','hiba'))}</div></div>`,'web/brand/share.png');
fs.unlinkSync(tmp);await b.close();
