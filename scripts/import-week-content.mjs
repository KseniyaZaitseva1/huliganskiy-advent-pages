import {writeFile,mkdir} from 'node:fs/promises';
import {validateSummary,validDay} from '../lib/domain.mjs';

// Week contents are repository secrets, not credentials. Never print their values.
export function readWeeks(env){
 const weeks=Array.from({length:5},(_,i)=>env['ADVENT_WEEK_'+(i+1)]).filter(x=>x?.trim());
 if(!weeks.length)throw new Error('Добавьте материалы недели в ADVENT_WEEK_1.');
 const lessons=[];
 for(const value of weeks){let week;try{week=JSON.parse(value);}catch{throw new Error('Материалы недели должны быть корректным JSON.');}if(!Array.isArray(week))throw new Error('Неделя должна содержать массив заданий.');lessons.push(...week);}
 const numbers=new Set();
 for(const lesson of lessons){if(!lesson||!validDay(lesson.day)||numbers.has(lesson.day))throw new Error('Проверьте номера дней: нужны уникальные числа от 1 до 31.');numbers.add(lesson.day);validateSummary(lesson.summary);}
 if(!lessons.length)throw new Error('Добавьте хотя бы одно задание.');
 return lessons.sort((a,b)=>a.day-b.day);
}
if(process.argv[1]&&new URL(import.meta.url).pathname.endsWith('/'+process.argv[1].replaceAll('\\','/').split('/').pop())){
 const lessons=readWeeks(process.env);
 await mkdir(new URL('../content/',import.meta.url),{recursive:true});
 await writeFile(new URL('../content/lessons.json',import.meta.url),JSON.stringify(lessons));
 console.log('Материалы подготовлены: '+lessons.length+' заданий.');
}
