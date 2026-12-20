import {dateIndex} from '../utils/dates';
import { Subscription, Task } from '../store/useStore';

interface AIContext {
    subscriptions: Subscription[];
    asOf?: Date;
    currency?: string;
    tasks: Task[];
    language: 'en' | 'tr' | 'es' | 'de' | 'fr' | 'it' | 'pt' | 'ar';
}

export function monthlySummary(records:Subscription[]) {
 const sortedSubs=records.map(s=>({...s,amount:s.billingCycle==='yearly'?s.amount/12:s.amount})).sort((a,b)=>b.amount-a.amount);
 const categories:Record<string,number>=Object.create(null);
 for(const sub of sortedSubs) categories[sub.category]=(categories[sub.category]??0)+sub.amount;
 return {sortedSubs,totalMonthly:sortedSubs.reduce((sum,s)=>sum+s.amount,0),sortedCategories:Object.entries(categories).sort((a,b)=>b[1]-a[1])};
}

export function insightBasis(context:AIContext) {
  const {subscriptions,tasks}=context;
  const asOf=context.asOf??new Date();
  const {distance}=dateIndex(asOf);
  const week={payments:0,amount:0,tasks:0};
  const late={payments:0,amount:0,tasks:0};
  const period=(date:string)=>{
    if(!date)return;
    const days=distance(date);
    return days<0?late:days<7?week:undefined;
  };
  for(const sub of subscriptions){
    if(sub.isPaid)continue;
    const due=period(sub.nextBillingDate);
    if(due){due.payments++;due.amount+=sub.amount}
  }
  for(const task of tasks){
    if(task.isCompleted)continue;
    const due=period(task.dueDate);
    if(due)due.tasks++;
  }
  return {
    ...monthlySummary(subscriptions),
    asOf,week,late,
    currency:context.currency??subscriptions[0]?.currency??'unknown',
    active:tasks.filter(t=>!t.isCompleted).length,
    recurring:tasks.filter(t=>!t.isCompleted&&t.isRecurring).length,
  };
}

const topics = {
  priority: 'How can someone prioritize overdue tasks and bills?',
  week: 'How can someone plan payments and tasks for the next seven days?',
  costs: 'How can someone review recurring monthly costs and save money?',
} as const;
const languages = {tr:'Turkish',en:'English',es:'Spanish',de:'German',fr:'French',it:'Italian',pt:'Portuguese',ar:'Arabic'} as const;
export type Topic=keyof typeof topics;
// Keep the legacy wire format until the Edge Function rollout. Never interpolate user data.
export function buildPrompt({language}: Pick<AIContext,'language'>, topic:Topic='week'):string {
  if(!Object.hasOwn(languages,language)||!Object.hasOwn(topics,topic)) throw new Error('INVALID_TOPIC');
  return 'Answer in '+languages[language]+'. '+topics[topic];
}
function validUsage(data:{month?:unknown;used?:unknown;isPro?:unknown} | null){
 return typeof data?.month==='string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(data.month)
   && typeof data.used==='number' && Number.isSafeInteger(data.used) && data.used>=0 && typeof data.isPro==='boolean';
}
export async function refreshAIQuota(): Promise<void> {
  const { requireSupabaseClient } = await import('./supabase');
  const { useStore } = await import('../store/useStore');
  const owner = useStore.getState().ownerId;
  if(!owner)throw new Error('SESSION_REQUIRED');
  try {
    const { data, error } = await requireSupabaseClient().functions.invoke('handle-ai-chat', { body: { action: 'quota' },signal:AbortSignal.timeout(12000) });
    if(error || data?.error || !validUsage(data)) throw new Error('AI_UNAVAILABLE');
    if (owner === useStore.getState().ownerId) useStore.setState({ aiPro:data.isPro===true, freeAiQuestionsUsed: data.used, freeAiQuestionResetMonth: data.month });
  } catch {
    if (owner === useStore.getState().ownerId) useStore.setState({aiPro:null,freeAiQuestionResetMonth:''});
    throw new Error('AI_UNAVAILABLE');
  }
}
export async function getAIInsight(context: Pick<AIContext,'language'>, topic: Topic='week'): Promise<string> {
  const { requireSupabaseClient } = await import('./supabase');
  const { useStore } = await import('../store/useStore');
  const owner = useStore.getState().ownerId;
  if(!owner)throw new Error('SESSION_REQUIRED');
  const { data, error } = await requireSupabaseClient().functions.invoke('handle-ai-chat', { body: { prompt: buildPrompt(context, topic) },signal:AbortSignal.timeout(50000) });
  if (owner !== useStore.getState().ownerId) throw new Error('SESSION_REQUIRED');
  if (error || data?.error) {
    let code = data?.error;
    if (!code && error && 'context' in error) { try { code = (await (error.context as Response).json()).error; } catch {} }
    try { await refreshAIQuota(); } catch {}
    throw new Error(code || 'AI_UNAVAILABLE');
  }
  if(validUsage(data)) useStore.setState({aiPro:data.isPro===true, freeAiQuestionsUsed:data.used,freeAiQuestionResetMonth:data.month});
  else useStore.setState({aiPro:null,freeAiQuestionResetMonth:''});
  if(typeof data?.reply!=='string'||!data.reply.trim())throw new Error('AI_UNAVAILABLE');
  return data.reply.trim();
}
