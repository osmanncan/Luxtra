import { useEffect, useMemo, useState } from 'react';
import type { Subscription } from '../store/useStore';
import { CurrencyService } from '../services/currencyService';
export function valueRecords(records: Subscription[], currency: string, rates: Record<string,number>) {
 const ready = records.every(s => s.currency === currency || rates[s.currency+'_'+currency] > 0);
 if (!ready || records.every(s=>s.currency===currency)) return {subscriptions:records,ready};
 const subscriptions = records.map(s => s.currency === currency ? s : {
   ...s, currency, amount: s.amount * rates[s.currency+'_'+currency],
 });
 return {subscriptions,ready};
}

export function useValuedSubscriptions(records: Subscription[], currency: string) {
 const [rates,setRates]=useState<Record<string,number>>({}),[revision,setRevision]=useState(0),[error,setError]=useState(false);
 const bases=useMemo(()=>[...new Set(records.map(s=>s.currency).filter(c=>c!==currency))].sort().join(','),[records,currency]);
 useEffect(()=>{
  let active=true;setError(false);
  Promise.all(bases.split(',').filter(Boolean).map(async base=>{
   const data=await CurrencyService.getRates(base); const rate=data?.[currency];
   if(!rate || rate <= 0 || !Number.isFinite(rate)) throw new Error('RATES_UNAVAILABLE');
   return [base+'_'+currency,rate] as const;
  })).then(entries=>{if(active)setRates(Object.fromEntries(entries));}).catch(()=>{if(active)setError(true);});
  return ()=>{active=false;};
 },[bases,currency,revision]);
 const valued=useMemo(()=>valueRecords(records,currency,rates),[records,currency,rates]);
 return {...valued,error,retry:()=>setRevision(x=>x+1)};
}
