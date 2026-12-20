import type {Subscription,Task} from '../store/useStore';
import type {Entry} from '../services/tracking';
import {dayKey,dateIndex,projectDate} from './dates';

export type AgendaItem={
  id:string; title:string; date:string; kind:'payment'|'task';
  amount?:number; currency?:string; category?:string;
  recurringMonths?:number; forecast?:boolean; done?:boolean;
};
export type Kind='all'|AgendaItem['kind'];

export function activeItems(subscriptions:Subscription[],tasks:Task[]):AgendaItem[]{
  return [
    ...subscriptions.filter(s=>!s.isPaid).map(s=>({
      kind:'payment' as const,id:s.id,title:s.name,date:s.nextBillingDate,
      category:s.category,amount:s.amount,currency:s.currency,
    })),
    ...tasks.filter(t=>!t.isCompleted).map(t=>({
      kind:'task' as const,id:t.id,title:t.title,date:t.dueDate,
      recurringMonths:t.isRecurring?t.recurringMonths||1:undefined,
    })),
  ];
}

export function matches(item:AgendaItem,query:string,language:string,kind:Kind='all'){
  const term=query.trim().toLocaleLowerCase(language);
  return (kind==='all'||kind===item.kind) &&
    (!term || [item.title,item.category??''].some(text=>text.toLocaleLowerCase(language).includes(term)));
}

export const periods=['overdue','today','tomorrow','thisWeek','thisMonth','later'] as const;

export function groupTimeline(items:AgendaItem[],now:Date){
  const weekEnd=7-(now.getDay()||7);
  const {key,distance,today}=dateIndex(now);
  const month=today.slice(0,7);
  // Group by local calendar day once instead of recalculating it on each comparison.
  const days=new Map<string,AgendaItem[]>();
  for(const item of items){
    const day=key(item.date);
    const bucket=days.get(day);
    if(bucket)bucket.push(item);
    else days.set(day,[item]);
  }
  const groups=periods.map(key=>({key,data:[] as AgendaItem[]}));
  for(const day of [...days.keys()].sort()){
    const bucket=days.get(day)!;
    const diff=distance(bucket[0].date);
    const group=diff<0?0:diff===0?1:diff===1?2:diff<=weekEnd?3:day.startsWith(month)?4:5;
    bucket.sort((a,b)=>a.kind.localeCompare(b.kind)||a.id.localeCompare(b.id));
    for(const item of bucket)groups[group].data.push(item);
  }
  return groups.filter(group=>group.data.length);
}

export function calendarItems(month:Date,subscriptions:Subscription[],tasks:Task[],past:Entry[]){
  const items:AgendaItem[]=[];
  const {key,today}=dateIndex(month);
  const tag=today.slice(0,7);
  function add(item:AgendaItem,interval:number,anchor?:number){
    const date=projectDate(item.date,month,interval,anchor);
    if(date) items.push({...item,date,forecast:date!==item.date});
  }
  for(const s of subscriptions) if(!s.isPaid) add({
    kind:'payment',id:s.id,title:s.name,date:s.nextBillingDate,amount:s.amount,currency:s.currency,category:s.category,
  },s.billingCycle==='yearly'?12:1,s.anchorDay);
  for(const t of tasks) if(!t.isCompleted) add({
    kind:'task',id:t.id,title:t.title,date:t.dueDate,
  },t.isRecurring?t.recurringMonths||1:0,t.anchorDay);
  for(const e of past) if(dayKey(e.due_date).startsWith(tag)) items.push({
    id:e.id,kind:e.kind,date:e.due_date,title:e.title,done:true,
    currency:e.currency??undefined,amount:e.amount??undefined,
  });
  return items.sort((a,b)=>key(a.date).localeCompare(key(b.date)));
}

export function agendaSummary(items:AgendaItem[]){
  const totals=new Map<string,number>();
  let tasks=0,payments=0,done=0,forecasts=0;
  for(const item of items){
    if(item.done){done++;continue;}
    if(item.forecast)forecasts++;
    if(item.kind==='task'){tasks++;continue;}
    payments++;
    if(item.currency && item.amount!==undefined)
      totals.set(item.currency,(totals.get(item.currency)??0)+item.amount);
  }
  return {totals:[...totals],tasks,payments,done,forecasts};
}

export function historyDays(entries:Entry[]){
  const days=new Map<string,Entry[]>();
  for(const entry of entries){
    const date=dayKey(new Date(entry.completed_at));
    const rows=days.get(date)??[];
    rows.push(entry);
    days.set(date,rows);
  }
  return Array.from(days,([key,data])=>({key,data}));
}
