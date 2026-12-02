import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {isUnlocked,releaseAt} from '../lib/domain.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const calendar=JSON.parse(await readFile(path.join(root,'content/calendar.json'),'utf8'));
const allLessons=JSON.parse(await readFile(path.join(root,'content/lessons.json'),'utf8'));
const now=Date.now(),lessons=allLessons.filter(l=>isUnlocked(l.day,now));
const snapshot={now,year:2026,calendar:calendar.map(d=>({...d,unlocked:isUnlocked(d.day,now),ready:allLessons.some(l=>l.day===d.day),releaseAt:releaseAt(d.day)}))};
const tools={chatgpt:{name:'ChatGPT',url:'https://chatgpt.com/',note:'Тексты и изображения. Возможности и лимиты — в сервисе.'},claude:{name:'Claude',url:'https://claude.ai/',note:'Тексты, идеи и редактура.'},qwen:{name:'Qwen',url:'https://chat.qwen.ai/',note:'Тексты и доступные инструменты изображений.'},giga:{name:'ГигаЧат',url:'https://giga.chat/',note:'Тексты на русском и картинки по описанию.'}};
let html=await readFile(path.join(root,'public/index.html'),'utf8');
const css=await readFile(path.join(root,'public/style.css'),'utf8'),app=await readFile(path.join(root,'public/app.js'),'utf8');
for(const [file,mime]of [['hero.webp','image/webp'],['favicon.svg','image/svg+xml']])html=html.replaceAll('/assets/'+file,'data:'+mime+';base64,'+(await readFile(path.join(root,'public/assets',file))).toString('base64'));
const shim=`// Preview snapshot. Future lesson bodies are deliberately absent.
(()=>{const state=${JSON.stringify(snapshot)},lessons=${JSON.stringify(lessons)},tools=${JSON.stringify(tools)};
window.fetch=async input=>{const route=String(input).split('?')[0];let status=200,data;
if(route==='/api/state')data=state;
else{const m=/^\\/api\\/days\\/(\\d+)$/.exec(route);if(m){const day=Number(m[1]),card=state.calendar.find(d=>d.day===day),l=lessons.find(x=>x.day===day);if(!card?.unlocked){status=423;data={error:'Откроется '+day+' декабря в 10:00 по Москве.'};}else if(!l){status=503;data={error:'Материалы ещё готовятся.'};}else data={...card,...l,tools:(l.tools||[]).map(t=>tools[t])};}else{status=404;data={error:'Раздел не найден.'};}}
return {ok:status<400,status,json:async()=>data};};
document.addEventListener('click',e=>{const a=e.target.closest('a');const m=a&&/^\\/api\\/days\\/(\\d+)\\/cheatsheet$/.exec(a.getAttribute('href')||'');if(!m)return;e.preventDefault();const l=lessons.find(x=>x.day===Number(m[1]));if(!l)return;const blob=new Blob(['\\uFEFF'+l.prompt+'\\n\\n'+(l.improve||'')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),download=document.createElement('a');download.href=url;download.download='day-'+l.day+'-prompt.txt';download.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});})();`;
html=html.replace('<link rel="stylesheet" href="/style.css">','<style>'+css+'</style>').replace('<script src="/app.js" defer></script>','');
html=html.replace('</body>','<script>'+(shim+'\n'+app).replaceAll('</script','<\\/script')+'</script></body>');
await mkdir(path.join(root,'outputs'),{recursive:true});await mkdir(path.join(root,'docs/previews'),{recursive:true});
for(const name of ['Посмотреть календарь.html','Посмотреть сайт.html','Посмотреть сайт — без регистрации.html'])await writeFile(path.join(root,'outputs',name),html);
await writeFile(path.join(root,'docs/previews/site-preview.html'),html);
console.log(JSON.stringify({preview:'outputs/Посмотреть календарь.html',snapshot:new Date(now).toISOString(),openDays:lessons.map(l=>l.day)}));
