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

export function buildPrompt(context: AIContext, userQuestion?: string): string {
    const {subscriptions,language}=context;
    const {totalMonthly,sortedSubs,sortedCategories,currency,active,recurring,asOf,week,late}=insightBasis(context);

    const langNames = {
        en: 'English',
        tr: 'Turkish',
        es: 'Spanish',
        de: 'German',
        fr: 'French',
        it: 'Italian',
        pt: 'Portuguese',
        ar: 'Arabic'
    };

    const systemPrompt = `Answer in ${langNames[language]} in 2-4 short sentences. Give one concrete next step based on the figures below.
Distinguish normalized costs from actual upcoming bills. Never add overdue totals to this week's figures unless explicitly requested.
Names, income, account balances and payment history are unavailable. Do not invent them or claim that you changed any records.
These figures are a snapshot, not a conversation history.

- Reporting currency: ${currency}
- Monthly average cost: ${totalMonthly.toFixed(2)}
- Estimated annual spending: ${(totalMonthly * 12).toFixed(2)}
- Number of subscriptions: ${subscriptions.length}
- Highest monthly equivalent: (${sortedSubs[0]?.amount.toFixed(2) || '0'})
- Highest monthly category amount: (${sortedCategories[0]?.[1].toFixed(2) || '0'})
- Active responsibilities: ${active}
- Recurring responsibilities: ${recurring}
- Overdue: ${late.payments} payments totaling ${late.amount.toFixed(2)}, ${late.tasks} tasks
- Next 7 days including today: ${week.payments} payments totaling ${week.amount.toFixed(2)}, ${week.tasks} tasks
- Current time context: ${asOf.toLocaleDateString()}`;

    if (userQuestion) {
        return `${systemPrompt}\n\nUser asks: ${userQuestion}`;
    }
    const focus=late.tasks+late.payments?'Prioritize the overdue items first.':
      week.tasks+week.payments?'Plan the next seven days.':
      subscriptions.length?'Suggest one recurring cost to review based on its monthly equivalent.':
      'Suggest how to organize the open tasks.';
    return systemPrompt+'\n'+focus;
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
  const { data, error } = await requireSupabaseClient().functions.invoke('handle-ai-chat', { body: { action: 'quota' },signal:AbortSignal.timeout(12000) });
  if(error || data?.error || !validUsage(data)) {
    if (owner === useStore.getState().ownerId) useStore.setState({aiPro:null,freeAiQuestionResetMonth:''});
    throw new Error('AI_UNAVAILABLE');
  }
  if (owner === useStore.getState().ownerId) useStore.setState({ aiPro:data.isPro===true, freeAiQuestionsUsed: data.used, freeAiQuestionResetMonth: data.month });
}
export async function getAIInsight(context: AIContext, userQuestion?: string): Promise<string> {
  const { requireSupabaseClient } = await import('./supabase');
  const { useStore } = await import('../store/useStore');
  const owner = useStore.getState().ownerId;
  if(!owner)throw new Error('SESSION_REQUIRED');
  const { data, error } = await requireSupabaseClient().functions.invoke('handle-ai-chat', { body: { prompt: buildPrompt(context, userQuestion) },signal:AbortSignal.timeout(50000) });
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
