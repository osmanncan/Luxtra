// Persist day-only deadlines at UTC noon. A local noon copy keeps the calendar day stable.
export function civilDate(value: string | Date): Date {
  const d = new Date(value);
  if (typeof value === 'string' && d.getUTCHours() === 12 && !d.getUTCMinutes() && !d.getUTCSeconds() && !d.getUTCMilliseconds())
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(),12);
  return d;
}
export function calendarStamp(day: Date) { return dayKey(day)+'T12:00:00.000Z'; }

export function validReminder(value: Date, due: Date, time: string, now = new Date()) {
 const scheduled = new Date(value);
 const [hour,minute] = time.split(':').map(Number);
 scheduled.setHours(hour,minute,0,0);
 return scheduled > now && dayKey(value) <= dayKey(due);
}

export function projectDate(value:string, month:Date, interval:number, anchor?:number) {
 const start=civilDate(value);
 const delta=(month.getFullYear()-start.getFullYear())*12+month.getMonth()-start.getMonth();
 if(delta===0) return value;
 if(delta<0 || !interval || delta%interval!==0) return null;
 return calendarStamp(addMonthsClamped(start,delta,anchor));
}

export function dayKey(value: Date | string = new Date()): string {
  const date = civilDate(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function dayDifference(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

export function addMonthsClamped(value: string | Date, months: number, anchorDay?: number): Date {
  const date = new Date(value);
  const day = anchorDay ?? date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  return date;
}

export function parseDateInput(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('INVALID_DATE');
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (dayKey(date) !== value) throw new Error('INVALID_DATE');
  return date;
}

export function parseAmount(value: string): number {
  const amount = Number(value.trim().replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('INVALID_AMOUNT');
  return amount;
}

export function parseBudget(value: string): number | null {
  const input = value.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(input)) return null;
  const amount = Number(input.replace(',', '.'));
  return Number.isFinite(amount) ? amount : null;
}

export function monthlyPaymentScore(dueDates: string[], paid: number, month: string) {
  const inMonth = (value: string) => dayKey(value).slice(0, 7) === month;
  const due = dueDates.filter(inMonth).length;
  return paid + due ? 40 * paid / (paid + due) : 0;
}

export function daysUntil(value: string | Date, now: Date = new Date()): number {
 return dayDifference(dayKey(now), dayKey(value));
}

export type ReminderOptions = {reminderDate?:string; reminderDays?:number; reminderMonths?:number};

export function reminderInstant(due:string, options:ReminderOptions, time:string) {
  let date = civilDate(options.reminderDate || due);
  if (!options.reminderDate) {
    if (options.reminderMonths) date = addMonthsClamped(date, -options.reminderMonths);
    else date.setDate(date.getDate() - (options.reminderDays ?? 1));
  }
  const [hour, minute] = time.split(':').map(Number);
  date.setHours(hour, minute, 0, 0);
  return date;
}

export function amountInput(value:number, language:string) {
  return value.toLocaleString(language,{useGrouping:false,maximumFractionDigits:20});
}

export function readAmount(text:string, language:string):number | null {
  const digits = text.trim().replace(/[٠-٩۰-۹]/g, d=>String(d.charCodeAt(0)&15)).replace(/٫/g,'.');
  const parts = new Intl.NumberFormat(language).formatToParts(12345.6);
  const group = parts.find(p=>p.type==='group')?.value;
  const decimal = parts.find(p=>p.type==='decimal')?.value.replace('٫','.') ?? '.';
  let raw = digits;
  // Only remove grouping when the decimal separator explicitly disambiguates it.
  if(group && digits.includes(decimal) && digits.includes(group)){
    const [whole, fraction, ...extra] = digits.split(decimal);
    const blocks=whole.split(group);
    if(extra.length || !/^\d{1,3}$/.test(blocks[0]) || blocks.slice(1).some(b=>!/^\d{3}$/.test(b)) || !/^\d+$/.test(fraction))return null;
    raw=blocks.join('')+'.'+fraction;
  }
  if(!/^(?:\d+|\d*[.,]\d+)$/.test(raw))return null;
  try{return parseAmount(raw);}catch{return null;}
}

// Cache only for one calculation so a timezone change cannot reuse stale days.
export function dateIndex(now:Date){
 const today=dayKey(now);
 const days=new Map<string,string>(), distances=new Map<string,number>();
 function key(value:string){
  let result=days.get(value);
  if(result===undefined){result=dayKey(value);days.set(value,result);}
  return result;
 }
 function distance(value:string){
  const date=key(value);
  let result=distances.get(date);
  if(result===undefined){result=dayDifference(today,date);distances.set(date,result);}
  return result;
 }
 return {key,distance,today};
}
