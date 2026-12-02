import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {isUnlocked,releaseAt,validDay,safeLink,validateSummary} from './lib/domain.mjs';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const port=Number(process.env.PORT||3000),host=process.env.HOST||'127.0.0.1';
const origin=process.env.APP_ORIGIN||`http://127.0.0.1:${port}`;
if(process.env.NODE_ENV==='production'&&!origin.startsWith('https://'))throw new Error('Укажите HTTPS-адрес сайта в APP_ORIGIN.');
if(process.argv.includes('--demo'))throw new Error('Режим с открытыми будущими днями удалён. Запустите npm start.');
const calendar=JSON.parse(await readFile(path.join(ROOT,'content/calendar.json'),'utf8'));
const lessons=JSON.parse(await readFile(path.join(ROOT,'content/lessons.json'),'utf8'));
const tools={
 chatgpt:{name:'ChatGPT',url:'https://chatgpt.com/',note:'Тексты и изображения. Бесплатный доступ имеет лимиты; доступность зависит от региона.'},
 claude:{name:'Claude',url:'https://claude.ai/',note:'Тексты, идеи и редактура. Для визуальных заданий — помощь с промптом.'},
 qwen:{name:'Qwen',url:'https://chat.qwen.ai/',note:'Тексты и доступные в аккаунте инструменты изображений.'},
 giga:{name:'ГигаЧат',url:'https://giga.chat/',note:'Тексты на русском и картинки по описанию. Может понадобиться Сбер ID.'}
};
if(calendar.length!==31||new Set(calendar.map(x=>x.day)).size!==31)throw new Error('Нужно 31 уникальное хулиганство.');
if(new Set(lessons.map(x=>x.day)).size!==lessons.length)throw new Error('Номера дней не должны повторяться.');
for(const l of lessons){validateSummary(l.summary);if(!validDay(l.day)||!l.intro||!l.prompt||!l.theory?.length||!l.steps?.length||!l.checks?.length||!l.tools?.every(x=>tools[x]))throw new Error('Проверьте материалы дня.');for(const m of l.materials||[])if(!m.label||!m.url||!safeLink(m.url))throw new Error('Проверьте ссылку на материал.');}
const fail=(status,message)=>{const e=new Error(message);e.status=status;throw e;};
function send(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
function openLesson(day){if(!validDay(day))fail(404,'Такого дня нет.');if(!isUnlocked(day))fail(423,`Откроется ${day} декабря в 10:00 по Москве.`);const l=lessons.find(x=>x.day===day);if(!l)fail(503,'Материалы этого дня ещё готовятся.');return l;}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
 if(process.env.NODE_ENV==='production')res.setHeader('Strict-Transport-Security','max-age=31536000');
 try{
  const url=new URL(req.url,origin),route=url.pathname;
  if(!['GET','HEAD'].includes(req.method))fail(405,'Этот сайт только для просмотра календаря.');
  if(route==='/api/state'){const now=Date.now();return send(res,200,{now,year:2026,calendar:calendar.map(x=>({...x,unlocked:isUnlocked(x.day,now),ready:lessons.some(l=>l.day===x.day),releaseAt:releaseAt(x.day)}))});}
  const match=/^\/api\/days\/(\d+)(?:\/(cheatsheet))?$/.exec(route);
  if(match){const day=Number(match[1]),lesson=openLesson(day);if(match[2]){res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':`attachment; filename="day-${day}-prompt.txt"`,'Cache-Control':'no-store'});return res.end('\uFEFF'+`ХУЛИГАНСКИЙ АДВЕНТ • ${day} декабря\n${calendar.find(x=>x.day===day).title}\n\nПРОМПТ\n${lesson.prompt}\n\nУЛУЧШЕНИЕ\n${lesson.improve}\n\nПРОВЕРКА\n${lesson.checks.join('\n')}\n\n${lesson.safety}`);}return send(res,200,{...calendar.find(x=>x.day===day),...lesson,tools:lesson.tools.map(x=>tools[x])});}
  if(route.startsWith('/api/'))fail(404,'Раздел не найден.');
  const routes={'/':'index.html','/style.css':'style.css','/app.js':'app.js','/assets/hero.webp':'assets/hero.webp','/assets/favicon.svg':'assets/favicon.svg'};
  const file=routes[route];if(!file)fail(404,'Страница не найдена.');
  const absolute=path.join(ROOT,'public',file),info=await stat(absolute).catch(()=>null);if(!info?.isFile())fail(404,'Файл не найден.');
  const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml'};
  res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':file.startsWith('assets/')?'public, max-age=3600':'no-cache'});
  res.end(req.method==='HEAD'?undefined:await readFile(absolute));
 }catch(e){if(!res.headersSent)send(res,e.status||500,{error:e.status?e.message:'Не удалось открыть календарь. Попробуйте позже.'});else res.end();}
});
server.requestTimeout=15000;server.headersTimeout=10000;
server.listen(port,host,()=>console.log(`Хулиганский адвент: ${origin} • настоящее время, открытие в 10:00 МСК`));
const stop=()=>server.close(()=>process.exit(0));process.on('SIGTERM',stop);process.on('SIGINT',stop);
