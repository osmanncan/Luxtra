const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require('@electric-sql/pglite');
test('Postgres migration: atomic history, ownership, recurrence, quota and webhook ordering',async()=>{
 const db=new PGlite();await db.exec(`
 create role anon;create role authenticated;create role service_role;
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key,raw_app_meta_data jsonb);
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to authenticated;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid,name text,bucket_id text);
 create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
 insert into auth.users values('00000000-0000-0000-0000-000000000001','{}'),('00000000-0000-0000-0000-000000000002','{}');
 `);
 const migrations=path.resolve(__dirname,'../../backend/supabase/migrations');
 for (const name of fs.readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()) {
   await db.exec(fs.readFileSync(path.join(migrations,name),'utf8'));
 }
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
