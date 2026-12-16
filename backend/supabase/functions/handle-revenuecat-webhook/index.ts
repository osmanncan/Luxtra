import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";
serve(async req => {
 const headers = { 'Content-Type':'application/json' };
 const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
 if (req.method !== 'POST' || !secret || req.headers.get('Authorization') !== secret) return new Response('Unauthorized',{status:401});
 try {
  const { event } = await req.json();
  if (!event?.id || !Number.isFinite(event.event_timestamp_ms)) return new Response('Invalid event',{status:400});
  if (event.type === 'TEST') return new Response(JSON.stringify({received:true}),{headers});
  if (event.type === 'TRANSFER' ? !Array.isArray(event.transferred_from) || !Array.isArray(event.transferred_to) : typeof event.app_user_id !== 'string') return new Response('Invalid event',{status:400});
  // Fetch current entitlements rather than interpreting cancellation as expiration.
  const apiKey = Deno.env.get('REVENUECAT_SECRET_API_KEY');
  if (!apiKey) throw new Error('REVENUECAT_SECRET_API_KEY is required');
  if (event.environment === 'SANDBOX' && Deno.env.get('ALLOW_SANDBOX_PURCHASES') !== 'true') return new Response(JSON.stringify({ignored:true}),{headers});
  const ids = event.type === 'TRANSFER' ? [...(event.transferred_from || []),...(event.transferred_to || [])] : [event.app_user_id];
  const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  for (const id of new Set(ids)) {
   if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) continue;
   const result=await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(id)}`,{headers:{Authorization:`Bearer ${apiKey}`},signal:AbortSignal.timeout(15000)});
   if (!result.ok) throw new Error(`RevenueCat ${result.status}`);
   const { subscriber }=await result.json();
   const entitlement=subscriber?.entitlements?.['Luxtra Pro'];
   const subscription=subscriber?.subscriptions?.[entitlement?.product_identifier];
   const paidExpiry=entitlement?.expires_date ?? null;
   const graceExpiry=subscription?.grace_period_expires_date;
   const expires=paidExpiry && graceExpiry && Date.parse(graceExpiry)>Date.parse(paidExpiry) ? graceExpiry : paidExpiry;
   const active=!!entitlement && (!expires || Date.parse(expires)>Date.now());
   const {error}=await admin.rpc('apply_premium_event',{p_user:id,p_active:active,p_expires:expires,p_timestamp:event.event_timestamp_ms,p_event:event.id});
   if(error) throw error;
  }
  return new Response(JSON.stringify({received:true}),{headers});
 } catch(error) { console.error(error); return new Response(JSON.stringify({error:'PROCESSING_FAILED'}),{status:500,headers}); }
});
