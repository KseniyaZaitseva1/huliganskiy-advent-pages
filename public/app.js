const $=selector=>document.querySelector(selector);
let state,receivedAt=0,refreshing=false,toastTimer,lessonRequest=0;
const modal=$('#modal');
function node(tag,attrs={},...children){const n=document.createElement(tag);for(const [key,value]of Object.entries(attrs)){if(key.startsWith('on'))n.addEventListener(key.slice(2),value);else if(key==='class')n.className=value;else if(key==='text')n.textContent=value;else if(key in n&&!key.startsWith('aria'))n[key]=value;else n.setAttribute(key,String(value));}for(const c of children.flat())if(c!==undefined&&c!==null)n.append(typeof c==='string'?document.createTextNode(c):c);return n;}
function button(text,action,cls='button'){return node('button',{type:'button',class:cls,text,onclick:action});}
function toast(text){clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,5000);}
async function api(url){
 let target=url;
 if(window.CALENDAR_PAGES){const day=/^\/api\/days\/(\d+)$/.exec(url);const file=url==='/api/state'?'api/state.json':day?'api/days/'+day[1]+'.json':null;if(!file)throw new Error('Раздел не найден.');target=new URL(file,document.baseURI);target.searchParams.set('v',String(Date.now()));}
 const r=await fetch(target,{cache:'no-store',credentials:'omit'});if(!r.ok){let message='Материал пока не опубликован. Загляните позже.';try{const error=await r.json();message=error.error||message;}catch{}throw new Error(message);}
 const data=await r.json();
 if(window.CALENDAR_PAGES&&url==='/api/state'){const timestamp=Date.parse(r.headers.get('date')||'');data.now=Number.isFinite(timestamp)?timestamp:Date.now();data.calendar=data.calendar.map(d=>({...d,unlocked:data.now>=d.releaseAt,ready:data.publishedDays.includes(d.day)}));}
 return data;
}
const moscowDate=timestamp=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'long'}).format(timestamp);
async function refresh(){if(refreshing)return;refreshing=true;try{state=await api('/api/state');receivedAt=performance.now();renderCalendar();}finally{refreshing=false;}}
function renderCalendar(){
 const open=state.calendar.filter(d=>d.unlocked&&d.ready),next=state.calendar.find(d=>!d.unlocked);
 $('#today-status').textContent='Сегодня '+moscowDate(state.now)+' · '+(open.length?'открыто '+open.length+' из 31':'ждём первое хулиганство');
 $('#next-release').textContent=next?'Следующее — '+next.day+' декабря в 10:00 МСК':'Все дверцы открыты';
 $('#calendar-grid').replaceChildren(...state.calendar.map(d=>{
  const available=d.unlocked&&d.ready;
  const attrs={class:'day-card '+d.color+(available?' available':' locked')+(d.day===1?' featured':''),'data-day':d.day,'aria-label':d.day+' декабря. '+d.title+'. '+(available?'Открыть задание':!d.unlocked?'Закрыто до '+d.day+' декабря, 10:00 МСК':'Материалы готовятся')};
  if(available){attrs.type='button';attrs.onclick=()=>openDay(d.day);}else attrs['aria-disabled']='true';
  const card=node(available?'button':'article',attrs);
  card.append(node('div',{class:'day-top'},node('span',{text:'ДЕКАБРЬ · 2026'}),node('span',{class:'day-status',text:available?'ОТКРЫТО':'▣'})),node('span',{class:'day-number',text:String(d.day).padStart(2,'0')}),node('h3',{text:d.title}),node('p',{text:d.teaser}),node('div',{class:'day-bottom'},node('span',{text:available?'Создание: ~ '+d.minutes+' мин':d.day+' декабря · 10:00 МСК'}),...(available?[node('strong',{text:'Открыть задание'})]:[])),node('span',{class:'day-art','aria-hidden':'true',text:d.icon}));return card;
 }));
}
function section(title,...children){return node('section',{class:'lesson-section'},node('h3',{text:title}),...children);}
function summaryCard(s){
 const item=(label,value,cls='')=>node('div',{class:'summary-item '+cls},node('dt',{text:label}),node('dd',{},value));
 return node('section',{class:'challenge-summary','aria-label':'Коротко о задании'},node('dl',{},item('Задача:',s.task,'summary-task'),item('Время чтения:','около '+s.readingMinutes+' минут'),item('Время создания проекта:','около '+s.projectMinutes+' минут'),item('Сложность:',node('span',{class:'difficulty'},node('span',{class:'difficulty-stars','aria-hidden':'true',text:'★'.repeat(s.difficulty)+'☆'.repeat(5-s.difficulty)}),node('span',{class:'difficulty-caption',text:s.difficulty+' из 5'})))));
}
function communityCard(){return node('section',{class:'lesson-community','aria-label':'Общение и результаты'},node('h3',{text:'Покажите, что получилось'}),node('p',{text:'В нашей группе можно поделиться результатом, задать вопрос и обсудить идеи. А в канале я делюсь полезными находками о нейросетях.'}),node('div',{class:'community-actions'},node('a',{class:'button group-button',href:'https://t.me/+Gfd3ptgyXttlZWE6',target:'_blank',rel:'noopener noreferrer',text:'Поделиться результатом в группе'}),node('a',{class:'button',href:'https://t.me/kseniyazaitsevaneuro',target:'_blank',rel:'noopener noreferrer',text:'Подписаться на канал'})));}
async function openDay(day){
 const d=state.calendar.find(x=>x.day===day);if(!d?.unlocked||!d.ready)return;
 const request=++lessonRequest;
 try{const l=await api('/api/days/'+day);if(request!==lessonRequest)return;
  $('#modal-kicker').textContent=day+' ДЕКАБРЯ · '+(l.format==='prompt-only'?'НАЧИНАЕМ С ПРОСТОГО':'ХУЛИГАНСТВО ДНЯ');
  const box=$('#modal-content');
  if(l.format==='prompt-only'){
   box.replaceChildren(node('h2',{class:'modal-title',id:'modal-title',text:l.title}),node('p',{class:'modal-intro',text:l.intro}),section('Ваш промпт',node('div',{class:'prompt-box'},node('pre',{text:l.prompt}),button('Скопировать промпт',()=>copy(l.prompt)))),communityCard());
  }else{
  box.replaceChildren(node('h2',{class:'modal-title',id:'modal-title',text:l.title}),summaryCard(l.summary),node('p',{class:'modal-intro',text:l.intro}));
  box.append(section('Немного теории',...l.theory.map(t=>node('p',{text:t}))),section('Нейросети для этого задания',node('div',{class:'tool-grid'},l.tools.map(t=>node('a',{class:'tool-card',href:t.url,target:'_blank',rel:'noopener noreferrer'},node('strong',{text:t.name}),node('span',{text:t.note}))))),section('Пошаговая инструкция',node('ol',{class:'lesson-steps'},l.steps.map(t=>node('li',{text:t})))));
  box.append(section('Теперь ваша очередь',node('p',{text:'Замените текст в квадратных скобках своими деталями.'}),node('div',{class:'prompt-box'},node('pre',{text:l.prompt}),button('Скопировать промпт',()=>copy(l.prompt)))),section('Сделаем ещё лучше',node('div',{class:'prompt-box'},node('pre',{text:l.improve}),button('Скопировать запрос на улучшение',()=>copy(l.improve)))),section('Вот что может получиться',node('div',{class:'example-box',text:l.example})),section('Проверьте свой результат',node('ul',{class:'check-list'},l.checks.map(t=>node('li',{text:t})))),section('Для любителей экспериментов',node('p',{text:l.bonus})),section('Если хочется попроще',node('p',{text:l.easy})),node('p',{class:'safety-note',text:l.safety}),node('div',{class:'lesson-actions'},node('a',{class:'button',href:window.CALENDAR_PAGES?new URL('prompts/day-'+day+'.txt',document.baseURI).href:'/api/days/'+day+'/cheatsheet',download:'day-'+day+'-prompt.txt',text:'Скачать промпт · TXT'}),...(l.materials||[]).map(m=>node('a',{class:'button',href:m.url,target:'_blank',rel:'noopener noreferrer',text:m.label}))),communityCard());
  }
  if(!modal.open)modal.showModal();modal.scrollTop=0;
 }catch(e){toast(e.message);}
}
async function copy(text){try{await navigator.clipboard.writeText(text);toast('Скопировано. Можно вставлять в нейросеть.');}catch{toast('Выделите текст и скопируйте вручную: браузер не разрешил доступ к буферу.');}}
function close(){lessonRequest++;modal.close();}
$('#modal-close').addEventListener('click',close);modal.addEventListener('cancel',()=>lessonRequest++);
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
refresh().catch(()=>{$('#calendar-grid').replaceChildren(node('p',{class:'load-error',text:'Не удалось открыть календарь. Обновите страницу.'}),button('Попробовать ещё раз',()=>refresh().catch(e=>toast(e.message))));});
setInterval(()=>{if(!modal.open)refresh().catch(()=>{});},30000);
setInterval(()=>{if(!state||refreshing||modal.open)return;const now=state.now+(performance.now()-receivedAt);if(state.calendar.some(d=>!d.unlocked&&d.releaseAt<=now))refresh().catch(()=>{});},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh().catch(()=>{});});
