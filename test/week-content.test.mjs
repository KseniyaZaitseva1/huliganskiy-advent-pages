import test from 'node:test';
import assert from 'node:assert/strict';
import {readWeeks} from '../scripts/import-week-content.mjs';
const lesson=day=>({day,summary:{task:'Создать новогодний проект',readingMinutes:10,projectMinutes:10,difficulty:1}});
test('Материалы недель объединяются по дням, ошибки не раскрывают исходный текст',()=>{
 assert.deepEqual(readWeeks({ADVENT_WEEK_1:JSON.stringify([lesson(2)]),ADVENT_WEEK_2:JSON.stringify([lesson(1)])}).map(x=>x.day),[1,2]);
 assert.throws(()=>readWeeks({}),/ADVENT_WEEK_1/);
 assert.throws(()=>readWeeks({ADVENT_WEEK_1:'invalid private text'}),e=>!e.message.includes('invalid private text'));
 assert.throws(()=>readWeeks({ADVENT_WEEK_1:JSON.stringify([lesson(1),lesson(1)])}),/уникальные/);
 assert.throws(()=>readWeeks({ADVENT_WEEK_1:JSON.stringify([lesson(32)])}),/от 1 до 31/);
});
