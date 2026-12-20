const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
const {edge}=require('./edgeHarness.cjs');
const user='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002';
const request=body=>new Request('https://example.invalid',{method:'POST',headers:{Authorization:'secret','Content-Type':'application/json'},body:JSON.stringify(body)});
test('webhook authenticates, acknowledges TEST and handles transfer without app_user_id',async()=>{
 let writes=[];const handler=edge('handle-revenuecat-webhook',{env:{REVENUECAT_WEBHOOK_SECRET:'secret',REVENUECAT_SECRET_API_KEY:'server'},admin:{rpc:async(name,args)=>{writes.push(args);return {error:null}}},fetch:async()=>Response.json({subscriber:{entitlements:{}}})});
 assert.equal((await handler(new Request('https://example.invalid',{method:'POST'}))).status,401);
 assert.equal((await handler(request({event:{id:'test',type:'TEST',event_timestamp_ms:1}}))).status,200);
 assert.equal((await handler(request({event:{id:'transfer',type:'TRANSFER',transferred_from:[user],transferred_to:[other],event_timestamp_ms:2}}))).status,200);
 assert.equal(writes.length,2);assert.equal(writes[0].p_active,false);
});
test('webhook retains entitlement during billing grace period and cancellation before expiry',async()=>{
 let result;const handler=edge('handle-revenuecat-webhook',{env:{REVENUECAT_WEBHOOK_SECRET:'secret',REVENUECAT_SECRET_API_KEY:'server'},admin:{rpc:async(_,args)=>{result=args;return {error:null}}},fetch:async()=>Response.json({subscriber:{entitlements:{'Luxtra Pro':{product_identifier:'pro',expires_date:'2020-01-01'}},subscriptions:{pro:{grace_period_expires_date:'2099-01-01'}}}})});
 assert.equal((await handler(request({event:{id:'billing',type:'BILLING_ISSUE',app_user_id:user,event_timestamp_ms:3}}))).status,200);
 assert.equal(result.p_active,true);assert.equal(result.p_expires,'2099-01-01');
});
const question='Answer in Turkish. How can someone plan payments and tasks for the next seven days?';
function aiFixture({full=false,providerFails=false,pro=false}={}) {
 let calls=[];const query=table=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:table==='premium_access'?{active:pro,expires_at:'2099-01-01'}:{used:full?3:1},error:null})};return q};
 const admin={auth:{getUser:async()=>({data:{user:{id:user,user_metadata:{is_pro:true,free_ai_used:0}}},error:null})},from:query,rpc:async name=>{calls.push(name);return {data:full?-1:1,error:null}}};
 const handler=edge('handle-ai-chat',{env:{GEMINI_API_KEY:'server',GEMINI_MODEL:'configured-model'},admin,fetch:async()=>providerFails?new Response('',{status:503}):Response.json({candidates:[{content:{parts:[{text:'Actual provider answer'}]}}]})});return {handler,calls};
}
test('AI ignores editable premium metadata, enforces quota and refunds failed requests',async()=>{
 const full=aiFixture({full:true});assert.equal((await full.handler(request({prompt:question}))).status,429);assert.deepEqual(full.calls,['reserve_ai_question']);
 const fail=aiFixture({providerFails:true});assert.equal((await fail.handler(request({prompt:question}))).status,503);assert.deepEqual(fail.calls,['reserve_ai_question','refund_ai_question']);
 const ok=aiFixture();const reply=await ok.handler(request({prompt:question}));assert.equal(reply.status,200);assert.equal((await reply.json()).reply,'Actual provider answer');assert.deepEqual(ok.calls,['reserve_ai_question']);
 const pro=aiFixture({pro:true});assert.equal((await pro.handler(request({prompt:question}))).status,200);assert.deepEqual(pro.calls,[]);
});

test('monthly and yearly access follows current expiry after cancellation',async()=>{
 for(const product of ['pro_monthly','pro_yearly']){
   let expires,active;
   const handler=edge('handle-revenuecat-webhook',{
     env:{REVENUECAT_WEBHOOK_SECRET:'secret',REVENUECAT_SECRET_API_KEY:'server'},
     admin:{rpc:async(_,args)=>{active=args.p_active;return {error:null}}},
     fetch:async()=>Response.json({subscriber:{entitlements:{'Luxtra Pro':{product_identifier:product,expires_date:expires}}}})
   });
   for(const [type,date,expected] of [['INITIAL_PURCHASE','2099-01-01',true],['CANCELLATION','2099-01-01',true],['EXPIRATION','2020-01-01',false]]){
     expires=date;
     const res=await handler(request({event:{id:type,type,app_user_id:user,event_timestamp_ms:12}}));
     assert.equal(res.status,200);assert.equal(active,expected);
   }
 }
});

test('Only canonical topic and language pairs reach Gemini. Unknown input costs no quota',async()=>{
 const calls=[],providers=[];
 const query={select:()=>query,eq:()=>query,maybeSingle:async()=>({data:{used:1},error:null})};
 const admin={auth:{getUser:async()=>({data:{user:{id:user}}})},from:()=>query,rpc:async name=>{calls.push(name);return {data:1}}};
 const handler=edge('handle-ai-chat',{env:{GEMINI_API_KEY:'fixture',GEMINI_MODEL:'fixture',GROK_API_KEY:'fixture',GROK_MODEL:'fixture'},
  admin,fetch:async (url,opts)=>{providers.push({url,body:JSON.parse(opts.body)});return Response.json({candidates:[]})}});
 for(const input of [null,{prompt:'personal text'},{prompt:question,payments:42},{prompt:question+' 99'}, {action:'quota',prompt:'x'}]){
  assert.equal((await handler(request(input))).status,400);
 }
 assert.deepEqual(calls,[]);assert.deepEqual(providers,[]);
 const res=await handler(request({prompt:question}));
 assert.equal(res.status,503);
 assert.equal(providers.length,1);
 assert.equal(providers[0].body.contents[0].parts[0].text,question);
 assert.deepEqual(calls,['reserve_ai_question','refund_ai_question']);
});
test('All 24 Android presets are accepted unchanged by the server and contain no records',async()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../src/services/aiService.ts'),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const api={};vm.runInNewContext(code,{exports:api,require:()=>({})});
 const prompts=new Set();
 for(const language of ['tr','en','es','de','fr','it','pt','ar']){
  for(const topic of ['priority','week','costs']){
   const prompt=api.buildPrompt({language,currency:'private',tasks:[{title:'private'}],subscriptions:[{amount:123456}]},topic);
   assert.doesNotMatch(prompt,/private|123456/);
   prompts.add(prompt);
   assert.equal((await aiFixture().handler(request({prompt}))).status,200);
  }
 }
 assert.equal(prompts.size,24);
});
test('Malformed RevenueCat snapshots never change existing access',async()=>{
 let writes=0;
 for(const subscriber of [{},{entitlements:{'Luxtra Pro':{product_identifier:'monthly'}}}]){
  const handler=edge('handle-revenuecat-webhook',{env:{REVENUECAT_WEBHOOK_SECRET:'secret',REVENUECAT_SECRET_API_KEY:'fixture'},
    admin:{rpc:async()=>{writes++;return {}}},fetch:async()=>Response.json({subscriber})});
  assert.equal((await handler(request({event:{id:'event',type:'RENEWAL',app_user_id:user,event_timestamp_ms:2}}))).status,500);
 }
 assert.equal(writes,0);
});
test('Local Supabase auth policy matches Android callbacks and protected endpoints',()=>{
 const config=fs.readFileSync(path.resolve(__dirname,'../../backend/supabase/config.toml'),'utf8');
 const section=name=>config.split('['+name+']')[1].split('\n[')[0];
 assert.match(section('auth'),/^site_url = "luxtra:\/\/login"$/m);
 assert.match(section('auth'),/^additional_redirect_urls = \["luxtra:\/\/login", "luxtra:\/\/reset-password"\]$/m);
 assert.match(section('auth'),/^enable_anonymous_sign_ins = false$/m);
 assert.match(section('auth'),/^enable_refresh_token_rotation = true$/m);
 for(const option of ['secure_password_change','enable_confirmations','double_confirm_changes']){
   assert.ok(section('auth.email').includes(option+' = true'));
 }
 assert.match(section('functions.handle-ai-chat'),/verify_jwt = true/);
 assert.match(section('functions.handle-revenuecat-webhook'),/verify_jwt = false/);
});

test('Both historical AI formats return localized notices without sending data or reserving quota',async()=>{
 let hits=0;
 const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:{used:2,active:false}})};
 const unexpected=async()=>{hits++;throw Error('unexpected call')};
 const handler=edge('handle-ai-chat',{env:{GEMINI_API_KEY:'mock',GEMINI_MODEL:'mock'},admin:{
   auth:{getUser:async()=>({data:{user:{id:user}}})},from:()=>q,rpc:unexpected},fetch:unexpected});
 const replies=new Set();
 for(const language of ['Turkish','English','Spanish','German','French','Italian','Portuguese','Arabic']){
   for(const prefix of [
     'Answer in '+language+' in 2-4 short sentences. Give one concrete next step based on the figures below.',
     'You are Luxtra AI assistant. You help users manage their life — subscriptions, responsibilities, and spending.\nIMPORTANT: Respond ENTIRELY in '+language+'. Be warm and personal.'
   ]){
     const prompt=prefix+'\nprivate-marker €'.repeat(60);
     const req=request({prompt});
     req.headers.set('Content-Length',String(Buffer.byteLength(JSON.stringify({prompt}))));
     const res=await handler(req);
     assert.equal(res.status,200);
     const data=await res.json();
     assert.equal(data.upgradeRequired,true);
     assert.equal(data.used,2);
     assert.equal(data.isPro,false);
     assert.match(data.month,/^\d{4}-\d{2}$/);
     assert.match(data.reply,/Gemini/);
     assert.doesNotMatch(data.reply,/private-marker/);
     replies.add(data.reply);
     assert.equal((await handler(request({prompt,extra:true}))).status,400);
     assert.equal((await handler(request({prompt:prefix+'€'.repeat(22000)}))).status,400);
   }
 }
 assert.equal(replies.size,8);
 const quota=await (await handler(request({action:'quota'}))).json();
 assert.equal(quota.used,2);
 assert.equal(quota.reply,undefined);
 assert.equal(hits,0);
});
