import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm,readdir} from 'node:fs/promises';
import path from 'node:path';
import {TOOLS} from '../lib/tools.mjs';
import {releaseAt,isUnlocked} from '../lib/domain.mjs';
import {buildPages,projectRoot} from '../scripts/build-pages.mjs';

test('Все дни 1–10 доступны 10 декабря, 11-й ждёт 10:00 по Москве',()=>{
 const open=now=>Array.from({length:31},(_,i)=>i+1).filter(d=>isUnlocked(d,Date.parse(now)));
 assert.deepEqual(open('2026-12-09T23:59:59+03:00'),Array.from({length:9},(_,i)=>i+1));
 for(const now of ['2026-12-10T00:00:00+03:00','2026-12-10T08:30:00+03:00','2026-12-11T09:59:59+03:00'])assert.deepEqual(open(now),Array.from({length:10},(_,i)=>i+1));
 assert.equal(open('2026-12-11T10:00:00+03:00').length,11);
 for(let day=11;day<=31;day++){assert.equal(isUnlocked(day,releaseAt(day)-1),false);assert.equal(isUnlocked(day,releaseAt(day)),true);}
});

test('В новых заданиях есть теория, шаги, правка, пример, проверка и доступный простой вариант',async()=>{
 const lessons=JSON.parse(await readFile(new URL('../content/lessons.json',import.meta.url),'utf8'));
 const calendar=JSON.parse(await readFile(new URL('../content/calendar.json',import.meta.url),'utf8'));
 for(const l of lessons.filter(l=>l.day>=9)){
  assert.ok(l.theory.length>=2&&l.steps.length>=5&&l.checks.length>=3,'Структура дня '+l.day);
  for(const key of ['prompt','improve','example','easy','bonus','safety'])assert.ok(typeof l[key]==='string'&&l[key].length>=35,'Поле '+key+' дня '+l.day);
  assert.ok(l.tools.length&&l.tools.every(id=>TOOLS[id]),'Ссылки дня '+l.day);
  assert.equal(calendar.find(c=>c.day===l.day).minutes,l.summary.projectMinutes);
  assert.deepEqual(l.materials,[]);
 }
});

test('Публичная сборка открывает только 1–10, затем выпускает 11-й без утечки будущих промптов',async t=>{
 await mkdir(path.join(projectRoot,'tmp'),{recursive:true});const out=await mkdtemp(path.join(projectRoot,'tmp/full-month-test-'));
 t.after(()=>rm(out,{recursive:true,force:true}));
 await buildPages({now:Date.parse('2026-12-10T08:30:00+03:00'),outputDir:out});
 assert.equal((await readdir(path.join(out,'api/days'))).length,10);
 const state=JSON.parse(await readFile(path.join(out,'api/state.json'),'utf8'));assert.deepEqual(state.publishedDays,Array.from({length:10},(_,i)=>i+1));
 const future=JSON.parse(await readFile(new URL('../content/lessons.json',import.meta.url),'utf8')).filter(l=>l.day>10);
 const files=await readdir(out,{recursive:true});let emitted='';for(const file of files.filter(f=>/\.(?:html|js|json|txt)$/.test(f)))emitted+=await readFile(path.join(out,file),'utf8');
 for(const l of future)assert.equal(emitted.includes(JSON.stringify(l.prompt)),false,'Закрытый промпт дня '+l.day);
 await buildPages({now:releaseAt(11)-1,outputDir:out});assert.equal((await readdir(path.join(out,'api/days'))).length,10);
 await buildPages({now:releaseAt(11),outputDir:out});assert.equal((await readdir(path.join(out,'api/days'))).length,11);
 await buildPages({now:releaseAt(31),outputDir:out});assert.equal((await readdir(path.join(out,'api/days'))).length,31);
});
