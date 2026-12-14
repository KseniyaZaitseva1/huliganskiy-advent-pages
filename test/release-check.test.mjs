import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {checkRelease,expectedDays,needsPublication} from '../scripts/check-release.mjs';

const before=Date.parse('2026-12-14T09:59:59+03:00'),after=Date.parse('2026-12-14T10:00:00+03:00');
const state=days=>({year:2026,publishedDays:Array.from({length:days},(_,i)=>i+1)});
test('14 декабря открывается в 10:00 МСК, повторная проверка замечает вчерашнюю публикацию',async()=>{
 assert.deepEqual(expectedDays(before),state(13).publishedDays);
 assert.deepEqual(expectedDays(after),state(14).publishedDays);
 assert.equal(needsPublication(state(13),before),false);
 assert.equal(needsPublication(state(13),after),true);
 assert.equal(needsPublication(state(14),after),false);
 assert.equal((await checkRelease({now:Date.parse('2026-12-14T19:00:00+03:00'),fetchState:async()=>state(13)})).publish,true);
});
test('Повторные проверки без новых дней не запускают публикацию; изменения кода публикуются всегда',async()=>{
 assert.equal((await checkRelease({now:after,fetchState:async()=>state(14)})).publish,false);
 const result=await checkRelease({now:before,force:true,fetchState:async()=>{throw new Error('Не должен вызываться');}});
 assert.deepEqual(result,{publish:true,reason:'source-update'});
});
test('Ошибка чтения сайта не блокирует выпуск; некорректное состояние пересобирается',async()=>{
 assert.equal((await checkRelease({now:after,fetchState:async()=>{throw new Error('Offline');}})).publish,true);
 assert.equal(needsPublication(null,after),true);
 assert.equal(needsPublication({year:2025,publishedDays:state(14).publishedDays},after),true);
 assert.equal(needsPublication(state(15),after),true);
});
test('Расписание имеет повторные проверки весь декабрь, деплой зависит от решения о выпуске',async()=>{
 const workflow=await readFile(new URL('../.github/workflows/pages.yml',import.meta.url),'utf8');
 assert.match(workflow,/cron: '17,47 \* \* 12 \*'/);
 assert.match(workflow,/FORCE_PUBLISH: \$\{\{ github.event_name != 'schedule' \}\}/);
 assert.match(workflow,/if: needs\.build\.outputs\.publish == 'true'/);
});
