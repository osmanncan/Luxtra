import {civilDate} from './dates';
import type {Entry} from '../services/tracking';
import type { Subscription, Task } from '../store/useStore';
export function csvCell(value: unknown): string {
 let text=String(value ?? '');
 if (/^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
const reportLabels: Record<string, string[]> = {
 en: ['Type','Name','Amount','Currency','Category','Date','Subscription','Task'],
 tr: ['Tür','Ad','Tutar','Para birimi','Kategori','Tarih','Abonelik','Görev'],
 es: ['Tipo','Nombre','Importe','Moneda','Categoría','Fecha','Suscripción','Tarea'],
 de: ['Typ','Name','Betrag','Währung','Kategorie','Datum','Abonnement','Aufgabe'],
 fr: ['Type','Nom','Montant','Devise','Catégorie','Date','Abonnement','Tâche'],
 it: ['Tipo','Nome','Importo','Valuta','Categoria','Data','Abbonamento','Attività'],
 pt: ['Tipo','Nome','Valor','Moeda','Categoria','Data','Assinatura','Tarefa'],
 ar: ['النوع','الاسم','المبلغ','العملة','الفئة','التاريخ','اشتراك','مهمة'],
};
const statuses:Record<string,string[]>={
 en:['Status','Open','Completed','Paid','Completed on'],tr:['Durum','Açık','Tamamlandı','Ödendi','İşlem tarihi'],
 es:['Estado','Pendiente','Completado','Pagado','Fecha de finalización'],de:['Status','Offen','Erledigt','Bezahlt','Abschlussdatum'],
 fr:['Statut','Ouvert','Terminé','Payé','Terminé le'],it:['Stato','Aperto','Completato','Pagato','Data completamento'],
 pt:['Estado','Aberto','Concluído','Pago','Conclusão'],ar:['الحالة','مفتوح','مكتمل','مدفوع','تاريخ الإنجاز']
};
export function exportRows(subscriptions:Subscription[],tasks:Task[],language='en',history:Entry[]=[]):unknown[][]{
 const l=reportLabels[language]??reportLabels.en;
 const s=statuses[language]??statuses.en;
 const date=(v:string)=>civilDate(v).toLocaleDateString(language);
 return [
   [...l.slice(0,6),s[0],s[4]],
   ...subscriptions.map(r=>[l[6],r.name,r.amount,r.currency,r.category,date(r.nextBillingDate),r.isPaid?s[3]:s[1],'']),
   ...tasks.map(t=>[l[7],t.title,'','','',date(t.dueDate),t.isCompleted?s[2]:s[1],'']),
   ...history.map(r=>[r.kind==='payment'?l[6]:l[7],r.title,r.amount??'',r.currency??'','',date(r.due_date),r.kind==='payment'?s[3]:s[2],new Date(r.completed_at).toLocaleString(language)])
 ];
}
export const escapeHtml=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export function reportHtml(rows: unknown[][],language:string) {
 return `<!doctype html><html lang="${escapeHtml(language)}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><style>@page{margin:28px}body{font-family:Arial,sans-serif;color:#172033}h1{color:#047857}table{border-collapse:collapse;width:100%;font-size:10px;table-layout:fixed}td,th{border:1px solid #ddd;padding:8px;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body><h1>Luxtra</h1><p>${new Date().toLocaleDateString(language)}</p><table><thead><tr>${rows[0].map(c=>`<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(row=>`<tr>${row.map(c=>`<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
}
