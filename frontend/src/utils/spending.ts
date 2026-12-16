import type {Subscription} from '../store/useStore';
import {dayKey,dateIndex,daysUntil,parseBudget} from './dates';

export type Status='overdue'|'today'|'soon'|'later'|'paid';
export type Filters={
  category:string|null;
  status:Status|'all';
  date:'all'|'week'|'month';
  min:string;
  max:string;
};
export const initialFilters:Filters={category:null,status:'all',date:'all',min:'',max:''};

export function dueStatus(s:Subscription,now:Date):Status {
  if(s.isPaid) return 'paid';
  const days=daysUntil(s.nextBillingDate,now);
  return days<0?'overdue':days===0?'today':days<7?'soon':'later';
}

// A recorded payment advances the due date. Keep that receipt separate from the next bill.
export function paidThisMonth(s:Subscription,now:Date){
  return !!s.isPaid || (!!s.paidDate && dayKey(new Date(s.paidDate)).slice(0,7)===dayKey(now).slice(0,7));
}

export function summarize(rows:Subscription[],now:Date){
  const month=dayKey(now).slice(0,7);
  const groups=new Map<string,number>();
  let annual=0,due=0,count=0;
  for(const s of rows){
    const cost=s.amount*(s.billingCycle==='monthly'?12:1);
    annual+=cost;
    groups.set(s.category,(groups.get(s.category)??0)+cost/12);
    if(!s.isPaid && dayKey(s.nextBillingDate).slice(0,7)===month){
      due+=s.amount;
      count++;
    }
  }
  return {annual,average:annual/12,due,count,categories:[...groups].sort((a,b)=>b[1]-a[1])};
}

export function amountRange(filters:Filters) {
  const low=filters.min.trim()?parseBudget(filters.min):0;
  const high=filters.max.trim()?parseBudget(filters.max):Infinity;
  return low===null || high===null || low>high ? null : {low,high};
}

export function filterSubscriptions(raw:Subscription[],converted:Subscription[]|null,filters:Filters,query:string,lang:string,now:Date,categoryLabel=(name:string)=>name) {
  const amounts=filters.min.trim()||filters.max.trim()?new Map(converted?.map(s=>[s.id,s.amount])):null;
  const {key,today}=dateIndex(now);
  const checkStatus=filters.date==='week'||(filters.status!=='all'&&filters.status!=='paid');
  const range=amountRange(filters);
  const search=query.trim().toLocaleLowerCase(lang);
  return raw.filter(s=>{
    if(search && ![s.name,s.category,categoryLabel(s.category)].some(v=>v.toLocaleLowerCase(lang).includes(search))) return false;
    if(filters.category!==null && filters.category!==s.category) return false;
    const status=checkStatus?dueStatus(s,now):null;
    if(filters.status==='paid'?!paidThisMonth(s,now):filters.status!=='all' && filters.status!==status) return false;
    if(filters.date==='week' && status!=='today' && status!=='soon')return false;
    if(filters.date==='month' && key(s.nextBillingDate).slice(0,7)!==today.slice(0,7))return false;
    if(amounts){
      const value=amounts.get(s.id);
      if(!range || value===undefined || value<range.low || value>range.high)return false;
    }
    return true;
  }).sort((a,b)=>key(a.nextBillingDate).localeCompare(key(b.nextBillingDate)));
}
