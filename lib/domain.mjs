export const YEAR = 2026;
// One-time catch-up: the organiser opened 1–10 December on 10 December.
// From 11 December the normal 10:00 Moscow (07:00 UTC) release remains intact.
export const releaseAt = day => Date.UTC(YEAR, 11, day, day===10?-3:7, 0, 0);
export const isUnlocked = (day, now = Date.now()) => now >= releaseAt(day);
export const validDay = day => Number.isInteger(day) && day >= 1 && day <= 31;
export function promptDownload(title,lesson){
  const parts=['ХУЛИГАНСКИЙ АДВЕНТ • '+lesson.day+' декабря',title,'','ПРОМПТ',lesson.prompt];
  if(lesson.format!=='prompt-only')parts.push('','УЛУЧШЕНИЕ',lesson.improve,'','ПРОВЕРКА',...lesson.checks,'',lesson.safety);
  return parts.join('\n');
}
export function validateSummary(summary){
  if(!summary||typeof summary.task!=='string'||summary.task.length<5||summary.task.length>240||!Number.isInteger(summary.readingMinutes)||summary.readingMinutes<1||summary.readingMinutes>60||!Number.isInteger(summary.projectMinutes)||summary.projectMinutes<1||summary.projectMinutes>600||!Number.isInteger(summary.difficulty)||summary.difficulty<1||summary.difficulty>5)throw new Error('Проверьте сводку задания: задача, время чтения, время создания и сложность 1–5.');
  return summary;
}
export function cleanText(value, min, max, label) {
  if (typeof value !== 'string') throw new Error(`Проверьте поле «${label}».`);
  const text = value.trim();
  if (text.length < min || text.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) throw new Error(`«${label}»: от ${min} до ${max} символов.`);
  return text;
}
export function safeLink(value = '') {
  if(typeof value!=='string')throw new Error('Проверьте ссылку.');
  if (!value.trim()) return '';
  let url;
  try { url = new URL(value); } catch { throw new Error('Укажите полную ссылку с https://.'); }
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Нужна ссылка с https:// без логина и пароля.');
  const hosts = ['drive.google.com','docs.google.com','disk.yandex.ru','yadi.sk','rutube.ru','vk.com','vkvideo.ru','youtube.com','www.youtube.com','youtu.be'];
  if (!hosts.includes(url.hostname)) throw new Error('Подойдут ссылки на Google Диск, Яндекс Диск, VK Видео, Rutube или YouTube.');
  if (url.href.length > 2000) throw new Error('Слишком длинная ссылка.');
  return url.href;
}
export function progressValue(days) {
  return { count: new Set(days).size, total: 31, percent: Math.round(new Set(days).size / 31 * 100) };
}
