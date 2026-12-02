import {readFile,writeFile,mkdir,copyFile,rm,lstat,realpath} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {isUnlocked,releaseAt,validateSummary} from '../lib/domain.mjs';
export const projectRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tools={chatgpt:{name:'ChatGPT',url:'https://chatgpt.com/',note:'Тексты и изображения. Бесплатный доступ имеет лимиты; доступность зависит от региона.'},claude:{name:'Claude',url:'https://claude.ai/',note:'Тексты, идеи и редактура. Для визуальных заданий — помощь с промптом.'},qwen:{name:'Qwen',url:'https://chat.qwen.ai/',note:'Тексты и доступные в аккаунте инструменты изображений.'},giga:{name:'ГигаЧат',url:'https://giga.chat/',note:'Тексты на русском и картинки по описанию. Может понадобиться Сбер ID.'}};
export async function buildPages({now=Date.now(),outputDir=path.join(projectRoot,'dist-pages')}={}){
 if(!Number.isFinite(now))throw new Error('Invalid build time');
 const out=path.resolve(outputDir),tmp=path.join(projectRoot,'tmp')+path.sep;
 if(out!==path.join(projectRoot,'dist-pages')&&!out.startsWith(tmp))throw new Error('Build output must stay in dist-pages or the project tmp directory');
 const old=await lstat(out).catch(()=>null);if(old){const resolved=await realpath(out);if(resolved!==out||old.isSymbolicLink())throw new Error('Refusing to clear linked build output');}
 await rm(out,{recursive:true,force:true});await mkdir(path.join(out,'api/days'),{recursive:true});await mkdir(path.join(out,'prompts'),{recursive:true});await mkdir(path.join(out,'assets'),{recursive:true});
 const calendar=JSON.parse(await readFile(path.join(projectRoot,'content/calendar.json'),'utf8')),all=JSON.parse(await readFile(path.join(projectRoot,'content/lessons.json'),'utf8'));
 for(const lesson of all)validateSummary(lesson.summary);
 const released=all.filter(l=>isUnlocked(l.day,now));
 const state={now,builtAt:new Date(now).toISOString(),year:2026,publishedDays:released.map(l=>l.day),calendar:calendar.map(d=>({...d,unlocked:isUnlocked(d.day,now),ready:released.some(l=>l.day===d.day),releaseAt:releaseAt(d.day)}))};
 let html=await readFile(path.join(projectRoot,'public/index.html'),'utf8');
 html=html.replace('<script src="/app.js" defer></script>','<script src="./pages-data.js" defer></script><script src="./app.js" defer></script>').replaceAll('href="/','href="./').replaceAll('src="/','src="./');
 await writeFile(path.join(out,'index.html'),html);await writeFile(path.join(out,'pages-data.js'),'window.CALENDAR_PAGES=true;\n');await writeFile(path.join(out,'.nojekyll'),'');
 for(const file of ['app.js','style.css','assets/hero.webp','assets/favicon.svg'])await copyFile(path.join(projectRoot,'public',file),path.join(out,file));
 await writeFile(path.join(out,'api/state.json'),JSON.stringify(state));
 for(const l of released){const card=calendar.find(d=>d.day===l.day);await writeFile(path.join(out,'api/days',l.day+'.json'),JSON.stringify({...card,...l,tools:l.tools.map(t=>tools[t])}));const prompt='ХУЛИГАНСКИЙ АДВЕНТ • '+l.day+' декабря\n'+card.title+'\n\nПРОМПТ\n'+l.prompt+'\n\nУЛУЧШЕНИЕ\n'+l.improve+'\n\nПРОВЕРКА\n'+l.checks.join('\n')+'\n\n'+l.safety;await writeFile(path.join(out,'prompts','day-'+l.day+'.txt'),'\uFEFF'+prompt);}
 // Only published material goes into the Pages artifact, never content/lessons.json.
 return {outputDir:out,publishedDays:state.publishedDays,builtAt:state.builtAt};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(await buildPages()));
