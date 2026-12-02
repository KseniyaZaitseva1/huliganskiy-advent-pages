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
test('Новый старт сдвигает закрытую старую неделю один раз и сохраняет уже обновлённые даты',()=>{
 const starter={...lesson(1),format:'prompt-only',intro:'Коротко наметим цели.',prompt:'Задавай вопросы по одному.'};
 const legacy=Array.from({length:7},(_,i)=>({...lesson(i+1),trophy:i===0?'Персональное новогоднее стихотворение':'Результат'}));
 const shifted=readWeeks({ADVENT_WEEK_1:JSON.stringify(legacy)},{starter});
 assert.deepEqual(shifted.map(l=>l.day),[1,2,3,4,5,6,7,8]);
 assert.equal(shifted[1].trophy,'Персональное новогоднее стихотворение');
 const updated=readWeeks({ADVENT_WEEK_1:JSON.stringify(shifted.slice(0,7)),ADVENT_WEEK_2:JSON.stringify(shifted.slice(7))},{starter});
 assert.deepEqual(updated,shifted);
 assert.throws(()=>readWeeks({ADVENT_WEEK_1:JSON.stringify([lesson(1)])},{starter}),/версию/);
});
