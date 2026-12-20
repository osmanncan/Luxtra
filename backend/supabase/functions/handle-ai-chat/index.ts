import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
const topics = {
  priority: 'How can someone prioritize overdue tasks and bills?',
  week: 'How can someone plan payments and tasks for the next seven days?',
  costs: 'How can someone review recurring monthly costs and save money?',
} as const;
const languages = {tr:'Turkish',en:'English',es:'Spanish',de:'German',fr:'French',it:'Italian',pt:'Portuguese',ar:'Arabic'} as const;
// Only canonical server-owned prompts may leave Supabase, including for old clients.
const allowed = new Set(Object.values(languages).flatMap(language=>
  Object.values(topics).map(question=>'Answer in '+language+'. '+question)));
// Recognize historical Luxtra templates without forwarding or retaining their contents.
const upgrade:Record<string,string> = {
  Turkish:'Gizliliğin için eski sürümdeki soru Gemini’ye gönderilmedi. Hazır soruları kullanmak için Luxtra’yı güncelle.',
  English:'For your privacy this question was not sent to Gemini. Update Luxtra to use preset questions.',
  German:'Zum Schutz deiner Daten wurde die Frage nicht an Gemini gesendet. Aktualisiere Luxtra für die vorgegebenen Fragen.',
  Spanish:'Por privacidad, tu pregunta no se envió a Gemini. Actualiza Luxtra para usar las preguntas predefinidas.',
  French:'Par souci de confidentialité, la question n’a pas été envoyée à Gemini. Mets à jour Luxtra pour utiliser les questions prédéfinies.',
  Portuguese:'Por privacidade, a pergunta não foi enviada ao Gemini. Atualize o Luxtra para usar as perguntas predefinidas.',
  Italian:'Per tutelare la tua privacy la domanda non è stata inviata a Gemini. Aggiorna Luxtra per usare le domande predefinite.',
  Arabic:'لحماية خصوصيتك لم نرسل السؤال إلى Gemini. حدّث Luxtra لاستخدام الأسئلة الجاهزة.'
};
function legacyNotice(prompt:unknown) {
  if(typeof prompt!=='string')return null;
  for(const lang of Object.values(languages)){
    if(prompt.startsWith('Answer in '+lang+' in 2-4 short sentences. Give one concrete next step based on the figures below.') ||
       prompt.startsWith('You are Luxtra AI assistant. You help users manage their life — subscriptions, responsibilities, and spending.\nIMPORTANT: Respond ENTIRELY in '+lang+'. ')){
      return upgrade[lang];
    }
  }
  return null;
}
// Historical clients include a 10,000-character message. Also bound chunked requests.
async function readBody(req:Request) {
  const limit=65536;
  if(!req.body || Number(req.headers.get('content-length'))>limit)return null;
  const reader=req.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let text='',size=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>limit){await reader.cancel();return null}
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  } catch {return null} finally {reader.releaseLock()}
}
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Content-Type':'application/json','Cache-Control':'no-store'};
serve(async req=>{
 if(req.method==='OPTIONS') return new Response(null,{headers});
 if(req.method!=='POST') return new Response('{}',{status:405,headers});
 const respond=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
 const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
 let reserved=false, succeeded=false, userId='', month=new Date().toISOString().slice(0,7);
 try {
  const token=req.headers.get('Authorization')?.replace(/^Bearer /,'');
  if(!token) return respond({error:'SESSION_REQUIRED'},401);
  const {data,error}=await admin.auth.getUser(token);
  if(error || !data.user) return respond({error:'SESSION_REQUIRED'},401);
  userId=data.user.id;
  const body=await readBody(req);
  const notice=legacyNotice(body?.prompt);
  if(!body || Object.keys(body).length!==1 || (body.action!=='quota' && !notice && !allowed.has(body.prompt)))
    return respond({error:'INVALID_PROMPT'},400);
  const {data:access,error:accessError}=await admin.from('premium_access').select('active,expires_at').eq('user_id',userId).maybeSingle();
  if(accessError) throw accessError;
  const isPro=!!access?.active && (!access.expires_at || Date.parse(access.expires_at)>Date.now());
  if(body.action==='quota'||notice) {
   const {data:usage,error}=await admin.from('ai_monthly_usage').select('used').eq('user_id',userId).eq('month',month).maybeSingle();
   if(error) throw error;
   return respond({used:usage?.used ?? 0,month,isPro,...(notice?{reply:notice,upgradeRequired:true}:{})});
  }
  if(!isPro) {
   const {data:used,error}=await admin.rpc('reserve_ai_question',{p_user:userId,p_month:month});
   if(error) throw error;
   if(!Number.isInteger(used))throw new Error('QUOTA_UNAVAILABLE');
   if(used<0) return respond({error:'LIMIT_REACHED',used:3,month},429);
   reserved=true;
  }
  const system='You are Luxtra, a subscription, budget and responsibility assistant. Answer only in this scope, in the requested language, in 2-4 concise sentences. Give general educational guidance only. Never assume access to personal records or give investment advice. Do not claim actions were performed.';
  let reply='';
  const geminiKey=Deno.env.get('GEMINI_API_KEY');
  const geminiModel=Deno.env.get('GEMINI_MODEL');
  if(geminiKey && geminiModel) {
   try {
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':geminiKey},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{parts:[{text:body.prompt}]}],generationConfig:{maxOutputTokens:500}}),signal:AbortSignal.timeout(20000)});
    if(response.ok) reply=((await response.json()).candidates?.[0]?.content?.parts || []).filter((part: {thought?: boolean; text?: string})=>!part.thought && typeof part.text === 'string').map((part: {text: string})=>part.text).join('');
   } catch(e) { console.warn('Primary AI provider unavailable'); }
  }
  if(typeof reply!=='string'||!reply.trim()) throw new Error('AI_UNAVAILABLE');
  // A provider answer must survive a transient failure in the follow-up usage query.
  let used:number|null=null;
  try {
   const {data:usage,error}=await admin.from('ai_monthly_usage').select('used').eq('user_id',userId).eq('month',month).maybeSingle();
   if(!error)used=usage?.used??0;
  } catch { console.warn('Usage lookup unavailable'); }
  const result=respond({reply:reply.trim(),used,month,isPro});
  succeeded=true;
  return result;
 } catch(error) { console.error('AI request failed'); return respond({error:'AI_UNAVAILABLE'},503); }
 finally { if(reserved && !succeeded) { try { const {error}=await admin.rpc('refund_ai_question',{p_user:userId,p_month:month}); if(error) console.error('Quota refund failed'); } catch { console.error('Quota refund failed'); } } }
});
