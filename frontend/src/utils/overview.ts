import type {Subscription, Task} from '../store/useStore';
import {dateIndex} from './dates';

export function overview(records: Subscription[], tasks: Task[], today: Date) {
  const {distance}=dateIndex(today);
  const week = Array.from({length: 7}, (_, i) => ({
    date: new Date(today.getFullYear(), today.getMonth(), today.getDate()+i, 12),
    amount: 0, count: 0,
  }));
  const payments = records.filter(s => !s.isPaid).map(s => ({
    kind:'payment' as const, id:s.id, title:s.name, category:s.category, amount:s.amount,
    currency:s.currency, date:s.nextBillingDate, days:distance(s.nextBillingDate),
  }));
  const openTasks = tasks.filter(t=>!t.isCompleted).map(t=>({
    kind:'task' as const, id:t.id, title:t.title, recurring:t.isRecurring,
    date:t.dueDate, days:distance(t.dueDate),
  }));
  for(const entry of payments) {
    const day=week[entry.days];
    if(day) { day.amount+=entry.amount; day.count++; }
  }
  const items=[...payments,...openTasks].sort((a,b)=>a.days-b.days);
  const overdue=items.filter(i=>i.days<0);
  const upcoming=items.filter(i=>i.days>=0 && i.days<=30).slice(0,5);
  const total=week.reduce((sum,day)=>sum+day.amount,0);
  const count=week.reduce((sum,day)=>sum+day.count,0);
  let largest:{name:string;value:number}|undefined;
  let average=0;
  for(const s of records){
    const value=s.billingCycle==='yearly'?s.amount/12:s.amount;
    average+=value;
    if(!largest||value>largest.value)largest={name:s.name,value};
  }
  return {week, total, count, average, largest, overdue, upcoming};
}

export type Overview = ReturnType<typeof overview>;
export type Entry = Overview['upcoming'][number];

const formatters=new Map<string,Intl.NumberFormat>();
export function money(value:number, currency:string, language:string) {
  if(!/^[A-Z]{3}$/.test(currency)) return value.toLocaleString(language)+' '+(currency || '');
  const key=language+':'+currency;
  let formatter=formatters.get(key);
  if(!formatter){
    formatter=new Intl.NumberFormat(language,{style:'currency',currency,currencyDisplay:'symbol'});
    if(formatters.size>=32) formatters.clear();
    formatters.set(key,formatter);
  }
  return formatter.format(value);
}
