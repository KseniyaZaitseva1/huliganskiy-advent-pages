import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {validateSummary,validDay} from '../lib/domain.mjs';

// Week contents are repository secrets, not credentials. Never print their values.
export function readWeeks(env,{starter}={}){
 const weeks=Array.from({length:5},(_,i)=>env['ADVENT_WEEK_'+(i+1)]).filter(x=>x?.trim());
 if(!weeks.length)throw new Error('Добавьте материалы недели в ADVENT_WEEK_1.');
 const lessons=[];
 for(const value of weeks){let week;try{week=JSON.parse(value);}catch{throw new Error('Материалы недели должны быть корректным JSON.');}if(!Array.isArray(week))throw new Error('Неделя должна содержать массив заданий.');
  if(starter&&week.some(l=>l.day===1&&l.format!=='prompt-only')){
   // The original first week is already stored privately. Shift that known version
   // at build time; it never needs to be made public to insert the new first day.
   if(week.length!==7||week.find(l=>l.day===1)?.trophy!=='Персональное новогоднее стихотворение'||!week.every(l=>l.day>=1&&l.day<=7))throw new Error('Проверьте версию первой недели перед переносом дат.');
   week=week.map(l=>({...l,day:l.day+1}));
  }
  lessons.push(...week);
 }
 if(starter){if(starter.day!==1||starter.format!=='prompt-only'||!starter.prompt||!starter.intro)throw new Error('Проверьте короткий стартовый день.');const existing=lessons.findIndex(l=>l.day===1);if(existing<0)lessons.push(starter);else lessons[existing]=starter;}
 const numbers=new Set();
 for(const lesson of lessons){if(!lesson||!validDay(lesson.day)||numbers.has(lesson.day))throw new Error('Проверьте номера дней: нужны уникальные числа от 1 до 31.');numbers.add(lesson.day);validateSummary(lesson.summary);}
 if(!lessons.length)throw new Error('Добавьте хотя бы одно задание.');
 return lessons.sort((a,b)=>a.day-b.day);
}
if(process.argv[1]&&new URL(import.meta.url).pathname.endsWith('/'+process.argv[1].replaceAll('\\','/').split('/').pop())){
 const starter=JSON.parse(await readFile(new URL('../content/start.json',import.meta.url),'utf8'));
 const lessons=readWeeks(process.env,{starter});
 await mkdir(new URL('../content/',import.meta.url),{recursive:true});
 await writeFile(new URL('../content/lessons.json',import.meta.url),JSON.stringify(lessons));
 console.log('Материалы подготовлены: '+lessons.length+' заданий.');
}
