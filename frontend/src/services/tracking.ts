import type {SupabaseClient} from '@supabase/supabase-js';

export interface Entry {
 id:string; record_id:string; kind:'payment'|'task'; title:string;
 due_date:string; completed_at:string; amount:number|null; currency:string|null;
}

export async function historyPage(client:SupabaseClient, owner:string, cursor?:Entry, month?:Date, paymentId?:string) {
 let q=client.from('tracking_history').select('*').eq('user_id',owner)
   .order('completed_at',{ascending:false}).order('id',{ascending:false}).limit(50);
 if(paymentId) q=q.eq('kind','payment').eq('record_id',paymentId);
 if(cursor) q=q.or('completed_at.lt.'+cursor.completed_at+',and(completed_at.eq.'+cursor.completed_at+',id.lt.'+cursor.id+')');
 if(month) q=q.gte('due_date',month.toISOString()).lt('due_date',new Date(month.getFullYear(),month.getMonth()+1,1).toISOString());
 const {data,error}=await q;
 if(error) throw error;
 return data as Entry[];
}

export async function historyRows(client:SupabaseClient,owner:string,month?:Date) {
 const rows:Entry[]=[];
 for(;;){
   const page=await historyPage(client,owner,rows[rows.length-1],month);
   rows.push(...page);
   if(page.length<50) return rows;
 }
}

interface BaseRow {
 id:string; reminder_days?:number; reminder_months?:number; reminder_date?:string; anchor_day?:number;
}
interface TrackingTables {
 tasks: BaseRow & {title:string; due_date:string; is_completed:boolean; priority:'low'|'medium'|'high'; is_recurring:boolean; recurring_months?:number};
 subscriptions: BaseRow & {name:string; amount:number|string; currency:string; billing_cycle:'monthly'|'yearly'; next_billing_date:string; category:string; icon?:string; description?:string; is_paid:boolean; paid_date?:string};
}
export async function trackingRows<K extends keyof TrackingTables>(client:SupabaseClient,table:K,owner:string) {
 const rows:TrackingTables[K][]=[];
 for(;;){
   let q=client.from(table).select('*').eq('user_id',owner).order('id').limit(250);
   if(rows.length) q=q.gt('id',rows[rows.length-1].id);
   const {data,error}=await q;
   if(error) throw error;
   rows.push(...data as TrackingTables[K][]);
   if(data.length<250) return rows;
 }
}
