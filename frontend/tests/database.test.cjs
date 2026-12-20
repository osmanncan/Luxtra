const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
async function database(stopBefore){
 const db=new PGlite();await db.exec(`
 create role anon;create role authenticated;create role service_role bypassrls; -- Match Supabase server role only in this disposable PGlite database.
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key,raw_app_meta_data jsonb);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid,name text,bucket_id text);
 alter table storage.objects enable row level security;
 grant usage on schema storage,auth to anon,authenticated;
 grant select,insert,update,delete on storage.objects to anon,authenticated;
 create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
 insert into auth.users values('00000000-0000-0000-0000-000000000001','{}'),('00000000-0000-0000-0000-000000000002','{}');
 `);
 const migrations=path.resolve(__dirname,'../../backend/supabase/migrations');
 for (const name of fs.readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()) {
   if(stopBefore&&name>=stopBefore)break;
   await db.exec(fs.readFileSync(path.join(migrations,name),'utf8'));
 }
 return db;
}
test('Postgres migration: atomic history, ownership, recurrence, quota and webhook ordering',async()=>{
 const db=await database();
 const owner='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002',id='10000000-0000-0000-0000-000000000001';
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
 await db.query("insert into subscriptions(id,user_id,name,amount,currency,billing_cycle,next_billing_date,is_paid) values($1,$2,'Sample',10,'TRY','monthly','2024-01-31T12:00:00Z',false)",[id,owner]);
 const category={emoji:'👩🏽‍💻',colors:['#abcdef','#123456']};
 const sync=async (user,seed={},name=null,value=null)=>(await db.query(
   'select sync_custom_categories($1,$2::jsonb,$3,$4::jsonb) as result',[user,seed,name,value])).rows[0].result;
 await db.exec('set role authenticated');
 assert.deepEqual(await sync(owner,{},'İş',category),{'İş':category});
 assert.deepEqual(await sync(owner),{'İş':category});
 await assert.rejects(sync(other),/SESSION_REQUIRED/);
 await assert.rejects(sync(owner,{},'İş',category),/CATEGORY_EXISTS/);
 await sync(owner,{},'İş');
 assert.deepEqual(await sync(owner,{'İş':category}),{});
 assert.deepEqual(await sync(owner,{'Ev':category}),{'Ev':category});
 await db.exec('reset role');
 const pay=await db.query('select record_subscription_payment($1,$2) result',[id,'2024-01-31T12:00:00Z']);assert.ok(pay.rows[0].result.next_billing_date.startsWith('2024-02-29'));
 await assert.rejects(db.query('select record_subscription_payment($1,$2)',[id,'2024-01-31T12:00:00Z']),/STALE_RECORD/);
 await db.query('select record_subscription_payment($1,$2)',[id,pay.rows[0].result.next_billing_date]);
 assert.ok((await db.query('select next_billing_date from subscriptions')).rows[0].next_billing_date.toISOString().startsWith('2024-03-31'));
 assert.equal((await db.query('select count(*)::int n from tracking_history')).rows[0].n,2);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);await assert.rejects(db.query('select record_subscription_payment($1,$2)',[id,'2024-03-31T12:00:00Z']),/NOT_FOUND/);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
 await db.query("insert into tasks(user_id,title,due_date,is_completed) select $1,'active',now(),false from generate_series(1,10)",[owner]);
 await assert.rejects(db.query("insert into tasks(user_id,title,due_date) values($1,'extra',now())",[owner]),/LIMIT_REACHED/);
 await db.query("update tasks set is_completed=true where user_id=$1",[owner]);
 await db.query("insert into tasks(user_id,title,due_date) values($1,'new',now())",[owner]);
 await assert.rejects(db.query("insert into tasks(user_id,title,due_date,is_recurring) values($1,'recurring',now(),true)",[owner]),/LIMIT_REACHED/);
 await db.query("delete from tasks where user_id=$1",[owner]);
 await db.query("select apply_premium_event($1,true,'2099-01-01',10,'start')",[owner]);
 await db.query("insert into tasks(id,user_id,title,due_date,is_completed,is_recurring,recurring_months) values($1,$2,'Task','2024-01-31T12:00:00Z',false,true,1)",[id,owner]);
 const task=await  db.query('select complete_tracking_task($1,$2,false) result',[id,'2024-01-31T12:00:00Z']);assert.equal(task.rows[0].result.is_completed,false);assert.ok(task.rows[0].result.due_date.startsWith('2024-02-29'));
 await db.exec("set role authenticated");
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
 for(const table of ['subscriptions','tasks','tracking_history']) {
   assert.equal((await db.query('select * from '+table)).rows.length,0);
 }
 assert.equal((await db.query("update subscriptions set name='wrong' returning id")).rows.length,0);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
 assert.equal((await db.query("select * from tasks")).rows.length,1);
 assert.equal((await db.query("update subscriptions set name='stale' where next_billing_date='2024-01-31T12:00:00Z' returning id")).rows.length,0);
 await db.exec('reset role');
 const quota=await Promise.all(Array.from({length:5},()=>db.query("select reserve_ai_question($1,'2026-10') n",[owner])));assert.equal(quota.filter(r=>r.rows[0].n>0).length,3);
 await db.query("select refund_ai_question($1,'2026-10')",[owner]);assert.equal((await db.query("select reserve_ai_question($1,'2026-10') n",[owner])).rows[0].n,3);
 await db.query("select apply_premium_event($1,true,'2099-01-01',200,'new')",[owner]);await db.query("select apply_premium_event($1,false,null,100,'old')",[owner]);assert.equal((await db.query('select active from premium_access')).rows[0].active,true);
 await db.exec('set role authenticated');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
 await sync(other,{},'Keep',category);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
 await assert.rejects(db.query('select reset_tracking_for_owner($1)',[other]),/SESSION_REQUIRED/);
 await assert.rejects(db.query('select apply_category_changes($1)',[owner]),/permission denied/);
 const marker=(await db.query('select reset_tracking_for_owner($1) as marker',[owner])).rows[0].marker;
 assert.ok(marker);
 assert.deepEqual(await sync(owner,{Ev:category}),{});
 const remote=(await db.query('select sync_tracking_preferences($1,$2::jsonb) as prefs',[owner,{Ev:category}])).rows[0].prefs;
 assert.deepEqual(remote,{revision:marker,categories:{}});
 assert.deepEqual(await sync(owner,{},'New',category),{New:category});
 await db.exec('select reset_tracking_data()');
 await db.exec('select reset_tracking_data()');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
 assert.deepEqual(await sync(other),{Keep:category});
 await db.exec('reset role');
 for(const table of ['tracking_history','subscriptions','tasks','custom_categories']){
   assert.equal((await db.query('select count(*)::int n from '+table+' where user_id=$1',[owner])).rows[0].n,0);
 }
 assert.equal((await db.query('select count(*)::int n from premium_access')).rows[0].n,1);
 assert.equal((await db.query('select used from ai_monthly_usage')).rows[0].used,3);
 await db.close();
});
test('Luxtra permissions: isolated users, server-only writes, private avatars and account cleanup',async t=>{
 const db=await database();
 t.after(()=>db.close());
 const owner='00000000-0000-0000-0000-000000000001',other='00000000-0000-0000-0000-000000000002';
 const as=async(role,uid='')=>{
   await db.exec('reset role');
   await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);
   await db.exec('set role '+role);
 };
 const rows=async(sql,params=[])=>(await db.query(sql,params)).rows;
 const denied=async(sql,params=[])=>assert.rejects(db.query(sql,params),e=>e.code==='42501');
 const tables=['tasks','subscriptions','tracking_history','ai_monthly_usage','premium_access','custom_categories','tracking_resets'];
 const serverCalls=["reserve_ai_question($1,'2026-12')","refund_ai_question($1,'2026-12')","apply_premium_event($1,true,null,12,'event')"];
 assert.equal((await rows("select count(*)::int n from pg_tables where schemaname='public' and rowsecurity"))[0].n,7);
 assert.deepEqual((await rows("select public,file_size_limit::int as cap from storage.buckets where id='avatars'"))[0],{public:false,cap:2097152});
 await as('anon');
 for(const table of tables) await denied('select * from '+table);
 await denied('select reset_tracking_data()');
 await denied('select sync_tracking_preferences($1)',[owner]);
 assert.deepEqual(await rows('select * from storage.objects'),[]);
 for(const role of ['anon','authenticated']){
   await as(role,role==='anon'?'':owner);
   for(const expr of serverCalls)await denied('select '+expr,[owner]);
   for(const table of tables)assert.equal((await rows("select has_table_privilege(current_user,$1,'TRUNCATE') as ok",[table]))[0].ok,false);
 }
 for(const table of ['custom_categories','tracking_resets','ai_monthly_usage']) await denied('select * from '+table);
 await denied('select event_id from premium_access');
 await denied('update premium_access set active=true');
 await denied('delete from tracking_history');
 await denied('update subscriptions set paid_date=now()');
 await denied('update tasks set user_id=$1',[other]);
 await denied('update subscriptions set id=$1',[other]);
 await denied("insert into tasks(user_id,title,due_date,is_completed) values($1,'done',now(),true)",[owner]);
 await denied("insert into tasks(user_id,title,due_date) values($1,'test',now())",[other]);
 await denied("insert into subscriptions(user_id,name,amount,currency,billing_cycle,next_billing_date,paid_date) values($1,'test',1,'TRY','monthly',now(),now())",[owner]);
 await rows("insert into tasks(user_id,title,due_date,is_completed) values($1,'open',now(),false)",[owner]);
 await rows("insert into subscriptions(user_id,name,amount,currency,billing_cycle,next_billing_date) values($1,'test',1,'TRY','monthly',now())",[owner]);
 await denied('update tasks set is_completed=true');
 await denied('update subscriptions set is_paid=true');
 assert.equal((await rows("update tasks set title='legacy',due_date=due_date,is_completed=false,priority='medium',is_recurring=false,recurring_months=null,reminder_days=1,reminder_months=null,reminder_date=null,anchor_day=14 returning id")).length,1);
 assert.equal((await rows("update subscriptions set name='legacy',currency='EUR',icon='music',is_paid=false returning id")).length,1);
 assert.deepEqual(await rows('select * from tracking_history'),[]);
 assert.equal((await rows("update tasks set title='updated' returning id")).length,1);
 assert.equal((await rows("update subscriptions set amount=5 returning id")).length,1);
 const upload="insert into storage.objects(name,bucket_id) values($1,'avatars')";
 const [{id:task,due}]=await rows('select id,due_date::text as due from tasks');
 const [{id:bill,billing}]=await rows('select id,next_billing_date::text as billing from subscriptions');
 await rows('select complete_tracking_task($1,$2,false)',[task,due]);
 await rows('select record_subscription_payment($1,$2)',[bill,billing]);
 assert.equal((await rows('select * from tracking_history')).length,2);
 await denied('update tasks set is_completed=false');
 assert.equal((await rows("update tasks set title='done',is_completed=true returning id")).length,1);
 await rows(upload,[owner+'/profile.jpg']);
 await denied(upload,[other+'/profile.jpg']);
 assert.equal((await rows('select * from storage.objects')).length,1);
 await as('service_role');
 await rows('select '+serverCalls[2],[owner]);
 await rows('select '+serverCalls[0],[owner]);
 assert.equal((await rows('select used from ai_monthly_usage'))[0].used,1);
 await rows('select '+serverCalls[1],[owner]);
 await as('authenticated',other);
 for(const table of ['storage.objects','tasks','subscriptions','tracking_history'])assert.deepEqual(await rows('select * from '+table),[]);
 assert.deepEqual(await rows('select active from premium_access'),[]);
 assert.deepEqual(await rows("delete from storage.objects returning name"),[]);
 assert.deepEqual(await rows("update tasks set is_completed=true returning id"),[]);
 assert.deepEqual(await rows("update subscriptions set is_paid=false returning id"),[]);
 assert.deepEqual(await rows("delete from tasks returning id"),[]);
 await assert.rejects(db.query('select complete_tracking_task($1,$2,true)',[task,due]),/NOT_FOUND/);
 await assert.rejects(db.query('select record_subscription_payment($1,$2)',[bill,billing]),/NOT_FOUND/);
 await rows("insert into tasks(user_id,title,due_date) values($1,'keep',now())",[other]);
 await as('authenticated',owner);
 assert.equal((await rows('select active from premium_access where user_id=$1',[owner]))[0].active,true);
 assert.equal((await rows('delete from storage.objects returning name')).length,1);
 await db.exec('reset role');
 await rows('delete from auth.users where id=$1',[owner]);
 for(const table of tables)assert.deepEqual(await rows('select * from '+table+' where user_id=$1',[owner]),[]);
 assert.equal((await rows('select title from tasks'))[0].title,'keep');
});

test('Android minimum is opt-in, protects tracking writes and RPCs, and rolls back without deleting records',async t=>{
 const db=await database();
 t.after(()=>db.close());
 const owner='00000000-0000-0000-0000-000000000001';
 const setMinimum=async value=>db.exec(`reset role;
   create or replace function public.minimum_android_build() returns integer
   language sql stable security invoker set search_path=pg_catalog as $$ select ${value} $$;
   set role authenticated;`);
 const header=build=>db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-luxtra-build':build})]);
 await db.exec('set role anon');
 assert.equal((await db.query('select minimum_android_build() as n')).rows[0].n,0);
 await db.exec('set role authenticated');
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
 const insert="insert into tasks(user_id,title,due_date,is_completed) values($1,'open',now(),false) returning id,due_date::text as due";
 const [{id,due}]=(await db.query(insert,[owner])).rows;
 await setMinimum(42);
 const complete=()=>db.query('select complete_tracking_task($1,$2,false)',[id,due]);
 for(const build of [undefined,'41','42.0','abc','9999999999']){
   await header(build);
   await assert.rejects(db.query(insert,[owner]),/UPDATE_REQUIRED/);
   await assert.rejects(db.query("update tasks set title='changed'"),/UPDATE_REQUIRED/);
   await assert.rejects(db.query('delete from tasks'),/UPDATE_REQUIRED/);
   await assert.rejects(complete(),/UPDATE_REQUIRED/);
 }
 assert.deepEqual((await db.query('select title,is_completed from tasks')).rows,[{title:'open',is_completed:false}]);
 assert.deepEqual((await db.query('select * from tracking_history')).rows,[]);
 await header('42');
 await complete();
 await header('43');
 await db.query("update tasks set title='new'");
 await header(undefined);
 await setMinimum(0);
 assert.equal((await db.query("update tasks set title='legacy' returning id")).rows[0].id,id);
 assert.equal((await db.query('select * from tracking_history')).rows.length,1);
});

test('Upgrade rehearsal: preserve existing records, roll back DDL, run AI quota and Android check on migrated SQL',async t=>{
 const db=await database('20261219');
 t.after(()=>db.close());
 const id='00000000-0000-0000-0000-000000000001';
 const month=new Date().toISOString().slice(0,7);
 await db.exec(`
 insert into tasks(user_id,title,due_date,is_completed) values('${id}','private-title',now(),true);
 insert into subscriptions(user_id,name,currency,amount,next_billing_date,billing_cycle,is_paid)
 values('${id}','private-name','TRY',321.45,now(),'monthly',true);
 insert into tracking_history(id,user_id,record_id,kind,title,due_date,completed_at)
 values(gen_random_uuid(),'${id}',gen_random_uuid(),'task','private-history',now(),now());
 insert into premium_access(user_id,active,event_timestamp) values('${id}',false,1);
 insert into ai_monthly_usage(user_id,month,used) values('${id}','${month}',1);
 insert into custom_categories(user_id,name) values('${id}','private-category');
 insert into tracking_resets(user_id,revision) values('${id}',gen_random_uuid());
 insert into storage.objects(name,bucket_id) values('${id}/profile.jpg','avatars');`);
 const snapshot=async()=>Promise.all(['auth.users','tasks','subscriptions','tracking_history','premium_access','ai_monthly_usage','custom_categories','tracking_resets','storage.objects'].map(async name=>
   (await db.query('select to_jsonb(x)::text as record from '+name+' x order by 1')).rows));
 const before=await snapshot();
 const dir=path.resolve(__dirname,'../../backend/supabase/migrations');
 const changes=fs.readdirSync(dir).filter(f=>f>='20261219'&&f.endsWith('.sql')).sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
 for(const end of ['rollback','commit']){
   await db.exec('begin;\n'+changes+'\n'+end+';');
   assert.deepEqual(await snapshot(),before);
   const installed=(await db.query("select to_regprocedure('public.minimum_android_build()') is not null as ok")).rows[0].ok;
   assert.equal(installed,end==='commit');
 }
 await db.exec('set role anon');
 const source=fs.readFileSync(path.resolve(__dirname,'../src/utils/androidBuild.ts'),'utf8');
 const ts=require('typescript'),api={};
 require('node:vm').runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
   {exports:api,process:{env:{EXPO_PUBLIC_SUPABASE_URL:'https://local.invalid',EXPO_PUBLIC_SUPABASE_ANON_KEY:'anon'}},
    fetch:async url=>{assert.ok(url.endsWith('/rpc/minimum_android_build'));return Response.json((await db.query('select minimum_android_build() n')).rows[0].n)}});
 const check=()=>api.checkBuild('42',new AbortController().signal);
 assert.equal(await check(),'allowed');
 await db.exec("reset role;begin;create or replace function public.minimum_android_build() returns integer language sql stable set search_path=pg_catalog as $$ select 43 $$;set role anon");
 assert.equal(await check(),'required');
 await db.exec('rollback;set role service_role');
 const admin={auth:{getUser:async()=>({data:{user:{id}}})},
 from(table){
   const filters={};
   return {select(){return this},eq(k,v){filters[k]=v;return this},async maybeSingle(){
     const premium=table==='premium_access';
     if(!premium)assert.equal(table,'ai_monthly_usage');
     const sql=premium?'select active,expires_at from premium_access where user_id=$1':'select used from ai_monthly_usage where user_id=$1 and month=$2';
     return {data:(await db.query(sql,premium?[filters.user_id]:[filters.user_id,filters.month])).rows[0]};
   }};
 },
 async rpc(name,args){
   assert.ok(['reserve_ai_question','refund_ai_question'].includes(name));
   return {data:(await db.query('select '+name+'($1,$2) as result',[args.p_user,args.p_month])).rows[0].result};
 }};
 let fail=true;
 const sent=[];
 const handler=require('./edgeHarness.cjs').edge('handle-ai-chat',{admin,env:{GEMINI_API_KEY:'sample',GEMINI_MODEL:'sample'},
   fetch:async(url,opts)=>{sent.push(opts.body);return fail?new Response('',{status:503}):Response.json({candidates:[{content:{parts:[{text:'ok'}]}}]})}});
 const call=body=>handler(new Request('https://local.invalid',{method:'POST',headers:{Authorization:'Bearer fixture'},body:JSON.stringify(body)}));
 const prompt='Answer in Turkish. How can someone plan payments and tasks for the next seven days?';
 assert.equal((await call({prompt:'private-title'})).status,400);
 assert.equal((await call({prompt})).status,503);
 assert.equal((await (await call({action:'quota'})).json()).used,1);
 fail=false;
 const results=await Promise.all([call({prompt}),call({prompt}),call({prompt})]);
 assert.deepEqual(results.map(x=>x.status).sort(),[200,200,429]);
 assert.equal((await (await call({action:'quota'})).json()).used,3);
 assert.equal(sent.length,3);
 for(const body of sent){assert.ok(body.includes(prompt));assert.ok(!body.includes(id));assert.doesNotMatch(body,/private-|321\.45/)}
});

test('Android migration preserves a preinstalled minimum version RPC',async t=>{
 const db=await database('20261220000200');
 t.after(()=>db.close());
 await db.exec('create function public.minimum_android_build() returns integer language sql stable security invoker set search_path=pg_catalog as $$ select 13 $$;');
 await db.exec(fs.readFileSync(path.resolve(__dirname,'../../backend/supabase/migrations/20261220000200_android_build.sql'),'utf8'));
 for(const role of ['anon','authenticated']){
   await db.exec('set role '+role);
   assert.equal((await db.query('select public.minimum_android_build() as minimum')).rows[0].minimum,13);
   await db.exec('reset role');
 }
});
