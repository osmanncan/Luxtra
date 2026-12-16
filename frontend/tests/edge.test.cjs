const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
function edge(name,{env={},admin={},fetch=async()=>{throw Error('Unexpected fetch')}}={}) {
 let handler;const source=fs.readFileSync(path.resolve(__dirname,'../../backend/supabase/functions',name,'index.ts'),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports:{},Request,Response,AbortSignal,Date,Set,fetch,console:{warn(){},error(){}},Deno:{env:{get:key=>env[key]}},require:name=>name.includes('http/server')?{serve:fn=>handler=fn}:{createClient:()=>admin}});return handler;
}
const user='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002';
const request=body=>new Request('https://example.invalid',{method:'POST',headers:{Authorization:'secret','Content-Type':'application/json'},body:JSON.stringify(body)});
test('webhook authenticates, acknowledges TEST and handles transfer without app_user_id',async()=>{
 let writes=[];const handler=edge('handle-revenuecat-webhook',{env:{REVENUECAT_WEBHOOK_SECRET:'secret',REVENUECAT_SECRET_API_KEY:'server'},admin:{rpc:async(name,args)=>{writes.push(args);return {error:null}}},fetch:async()=>Response.json({subscriber:{}})});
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
function aiFixture({full=false,providerFails=false,pro=false}={}) {
 let calls=[];const query=table=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:table==='premium_access'?{active:pro,expires_at:'2099-01-01'}:{used:full?3:1},error:null})};return q};
 const admin={auth:{getUser:async()=>({data:{user:{id:user,user_metadata:{is_pro:true,free_ai_used:0}}},error:null})},from:query,rpc:async name=>{calls.push(name);return {data:full?-1:1,error:null}}};
 const handler=edge('handle-ai-chat',{env:{GEMINI_API_KEY:'server',GEMINI_MODEL:'configured-model'},admin,fetch:async()=>providerFails?new Response('',{status:503}):Response.json({candidates:[{content:{parts:[{text:'Actual provider answer'}]}}]})});return {handler,calls};
}
test('AI ignores editable premium metadata, enforces quota and refunds failed requests',async()=>{
 const full=aiFixture({full:true});assert.equal((await full.handler(request({prompt:'Question'}))).status,429);assert.deepEqual(full.calls,['reserve_ai_question']);
 const fail=aiFixture({providerFails:true});assert.equal((await fail.handler(request({prompt:'Question'}))).status,503);assert.deepEqual(fail.calls,['reserve_ai_question','refund_ai_question']);
 const ok=aiFixture();const reply=await ok.handler(request({prompt:'Question'}));assert.equal(reply.status,200);assert.equal((await reply.json()).reply,'Actual provider answer');assert.deepEqual(ok.calls,['reserve_ai_question']);
 const pro=aiFixture({pro:true});assert.equal((await pro.handler(request({prompt:'Question'}))).status,200);assert.deepEqual(pro.calls,[]);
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

test('AI switches from an empty Gemini answer to xAI without charging twice',async()=>{
 const calls=[],providers=[];
 const query={select:()=>query,eq:()=>query,maybeSingle:async()=>({data:{used:1},error:null})};
 const admin={auth:{getUser:async()=>({data:{user:{id:user}}})},from:()=>query,
  rpc:async name=>{calls.push(name);return {data:1}}};
 const handler=edge('handle-ai-chat',{env:{GEMINI_API_KEY:'fixture',GEMINI_MODEL:'fixture',GROK_API_KEY:'fixture',GROK_MODEL:'fixture'},
  admin,fetch:async url=>{
   providers.push(url);
   return providers.length===1?Response.json({candidates:[{content:{parts:[{text:'  '}]}}]}):
     Response.json({choices:[{message:{content:'Second provider response'}}]});
  }});
 assert.equal((await handler(request({prompt:'  '}))).status,400);
 assert.equal(calls.length,0);
 const res=await handler(request({prompt:'Plan my week'}));
 assert.equal((await res.json()).reply,'Second provider response');
 assert.equal(providers.length,2);
 assert.deepEqual(calls,['reserve_ai_question']);
});
