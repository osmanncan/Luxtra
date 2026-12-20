const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
function load(file, mocks = {}, cache = {}) {
 const resolved = path.resolve(__dirname, '..', file);
 if(cache[resolved])return cache[resolved];
 const exports = {};cache[resolved]=exports;
 const code = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {fileName:resolved,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText;
 // Zustand checks migration instanceof Promise, so run the store in the middleware's realm.
 const localRequire = name => {
  if(name in mocks) return mocks[name];
  if(name.startsWith('.')) return load(path.relative(path.resolve(__dirname,'..'),path.resolve(path.dirname(resolved),name+'.ts')),mocks,cache);
  return require(name);
 };
 vm.compileFunction(code,['exports','require','console'],{filename:resolved})(exports,localRequire,{...console,warn:()=>{}});
 return exports;
}
const dates=load('src/utils/dates.ts');
const spending=load('src/utils/spending.ts');
const period=new Date(2026,11,14,12);
const bill=(id,amount,day,extra={})=>({
 id,name:id,amount,category:'Music',billingCycle:'monthly',currency:'TRY',
 nextBillingDate:new Date(2026,11,day,12).toISOString(),...extra,
});
test('spending summary distinguishes remaining dues from annualized cost and groups categories',()=>{
 const rows=[bill('Music A',80,1),bill('Music B',20,31),
   bill('Plan',2400,14,{category:'Cloud',billingCycle:'yearly'}),
   bill('Later',50,32,{paidDate:period.toISOString()}),bill('Old',10,19,{isPaid:true})];
 const summary=spending.summarize(rows,period);
 assert.equal(summary.due,2500);
 assert.equal(summary.count,3);
 assert.equal(summary.annual,4320);
 assert.equal(summary.average,360);
 assert.deepEqual(summary.categories,[['Cloud',200],['Music',160]]);
 assert.equal(spending.summarize([],period).average,0);
});
test('spending status keeps the receipt distinct from the next unpaid deadline',()=>{
 const rows=[bill('Old',1,13),bill('Today',2,14),bill('Soon',3,20),bill('Next',4,21),bill('Done',5,16,{isPaid:true})];
 assert.deepEqual(rows.map(r=>spending.dueStatus(r,period)),['overdue','today','soon','later','paid']);
 const renewed=bill('Renewal',90,40,{paidDate:period.toISOString()});
 assert.equal(spending.dueStatus(renewed,period),'later');
 assert.equal(spending.paidThisMonth(renewed,period),true);
 assert.equal(spending.paidThisMonth(renewed,new Date(2027,0,14)),false);
});
test('combined filters use converted prices without replacing original billing currency',()=>{
 const rows=[bill('İş',5,14,{currency:'USD'}),bill('Later',190,21),bill('Other',200,18,{category:'Food'})];
 const converted=[{...rows[0],currency:'TRY',amount:200},...rows.slice(1)];
 const filters={...spending.initialFilters,date:'week',category:'Music',min:'190,25',max:'200'};
 const results=spending.filterSubscriptions(rows,converted,filters,'iş','tr',period);
 assert.deepEqual(results,[rows[0]]);
 assert.equal(results[0].currency,'USD');
 assert.equal(spending.filterSubscriptions(rows,null,filters,'','tr',period).length,0);
 assert.equal(spending.amountRange({...filters,max:'180'}),null);
 assert.equal(spending.filterSubscriptions(rows,converted,filters,'müzik','tr',period,()=> 'Müzik').length,1);
});
test('subscription history restricts results by owner, payment kind and record before pagination',async()=>{
 const {historyPage}=load('src/services/tracking.ts');
 const conditions=[];
 const q={select:()=>q,eq:(key,value)=>{conditions.push([key,value]);return q},order:()=>q,limit:()=>q,then:resolve=>resolve({data:[]})};
 await historyPage({from:()=>q},'user-a',undefined,undefined,'subscription-b');
 assert.deepEqual(conditions,[['user_id','user-a'],['kind','payment'],['record_id','subscription-b']]);
});
const {overview,money}=load('src/utils/overview.ts');
test('home week starts today, crosses year boundaries and counts full yearly bills',()=>{
 const base=new Date(2026,11,29,23,59);
 const payment=(day,amount,billingCycle='monthly')=>({name:'Plan',amount,billingCycle,nextBillingDate:day+'T12:00:00Z'});
 const data=overview([
   payment('2026-12-28',30),payment('2026-12-29',80),payment('2026-12-29',20),
   payment('2027-01-04',1200,'yearly'),payment('2027-01-05',65)
 ],[],base);
 assert.equal(data.count,3);
 assert.equal(data.total,1300);
 assert.equal(data.week.length,7);
 assert.equal(data.week[0].amount,100);
 assert.equal(data.week[6].amount,1200);
 assert.equal(data.average,295);
 assert.equal(data.overdue.length,1);
 assert.equal(data.upcoming.length,4);
});
test('home separates overdue and closed items and limits the upcoming list independently',()=>{
 const today=new Date(2026,11,14,9);
 const task=(day)=>({title:'Task',dueDate:new Date(2026,11,14+day,13).toISOString()});
 const home=overview([{name:'Paid',amount:42,isPaid:true,nextBillingDate:today.toISOString()}],
   [task(-3),{...task(-1),isCompleted:true},task(31),task(4),task(3),task(2),task(6),task(1),task(0)],today);
 assert.equal(home.overdue.length,1);
 assert.equal(home.count,0);
 assert.equal(home.upcoming.map(t=>t.days).join(','),'0,1,2,3,4');
 assert.equal(overview([],[],today).largest,undefined);
 assert.equal(overview([],[task(30),task(31)],today).upcoming.length,1);
});
test('home formats large amounts and missing legacy currency codes safely',()=>{
 for(const language of ['en','tr','de','es','fr','ar','it','pt']){
   assert.ok(money(123456789.41,'TRY',language).length>10);
   assert.ok(money(1234,'',language).trim());
 }
 assert.match(money(1200.50,'TRY','tr'),/1\.200,50/);
});
test('category writes persist only confirmed server values and retain them on failure',async()=>{
 const f=await fixture(), store=f.store;
 const category={emoji:'👨‍👩‍👧‍👦',colors:['#AB0011','#00FF12']};
 const calls=[];
 f.client.rpc=async(name,args)=>{
   calls.push([name,args.owner_id,args.category_name]);
   return {data:{Ev:category},error:null};
 };
 assert.equal(await store.getState().addCustomCategory('Ev',category),true);
 assert.deepEqual(calls,[['sync_custom_categories',f.auth.id,'Ev']]);
 assert.deepEqual(f.saved.customCategories.Ev,category);
 f.client.rpc=async()=>({error:new Error('offline')});
 assert.equal(await store.getState().removeCustomCategory('Ev'),false);
 assert.deepEqual(f.saved.customCategories.Ev,category);
});

test('accessibility preferences share a subscription and resist stale initial reads',async()=>{
 let emit, resolveRead, removed=0, subscriptions=0;
 const read=new Promise(resolve=>{resolveRead=resolve});
 const mocks={
   react:{useSyncExternalStore:(subscribe,get)=>({stop:subscribe(()=>{}),get})},
   'react-native':{AccessibilityInfo:{addEventListener:(name,fn)=>{
     assert.equal(name,'reduceMotionChanged');emit=fn;subscriptions++;
     return {remove:()=>removed++};
   }}}
 };
 const {accessibilityPreference}=load('src/hooks/accessibilityPreference.ts',mocks);
 const useMotion=accessibilityPreference('reduceMotionChanged',()=>read);
 const a=useMotion(),b=useMotion();
 assert.equal(subscriptions,1);
 emit(true);resolveRead(false);await read;
 assert.equal(a.get(),true);
 a.stop();assert.equal(removed,0);
 emit(false);assert.equal(b.get(),false);
 b.stop();assert.equal(removed,1);
});

test('normal and high contrast text, status labels and primary actions meet 4.5 across seven themes',()=>{
 let theme,contrast=true;
 const {useThemeColors}=load('src/store/theme.ts',{
   react:{useMemo:fn=>fn()},'react-native':{Platform:{OS:'android'}},
   './useStore':{useStore:select=>select({theme})},
   '../hooks/accessibilityPreference':{accessibilityPreference:()=>()=>contrast},
 });
 function luminance(hex){
   const channels=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)
     .map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);
   return channels.reduce((sum,c,i)=>sum+c*[0.2126,0.7152,0.0722][i],0);
 }
 for(theme of ['light','dark','ocean','forest','burgundy','sunrise','cosmos']){
   contrast=false;const normal=useThemeColors();
   contrast=true;const c=useThemeColors();
   assert.equal(c.base,normal.base);
   const {action}=load('src/store/design.ts');
   for(const palette of [normal,c]){
     const primary=action(palette,'primary');
     const pairs=[[primary.ink,primary.surface.backgroundColor]];
     for(const fg of [palette.muted,palette.dim,palette.subtle,palette.emerald,palette.red,palette.amber,palette.blue,palette.purple])
       for(const bg of [palette.card,palette.base,palette.tabBarBg])pairs.push([fg,bg]);
     for(const [fg,bg] of pairs){
     const a=luminance(fg), b=luminance(bg);
     assert.ok((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)>=4.5,theme+' '+fg+' '+bg);
     }
   }
 }
});
test('calendar dates clamp leap years and retain the original anchor',()=>{
 assert.equal(dates.dayKey(dates.addMonthsClamped('2024-01-31T12:00:00',1)), '2024-02-29');
 assert.equal(dates.dayKey(dates.addMonthsClamped('2024-02-29T12:00:00',1,31)), '2024-03-31');
 assert.equal(dates.dayDifference('2026-10-11','2026-10-12'),1);
 assert.equal(dates.daysUntil(new Date(2026,9,12,12),new Date(2026,9,12,8)),0);
 assert.equal(dates.daysUntil(new Date(2026,9,13,12),new Date(2026,9,12,8)),1);
 assert.throws(()=>dates.parseDateInput('2026-02-31'));
 assert.throws(()=>dates.parseAmount('-1'));
 assert.equal(dates.parseAmount('12,50'),12.5);
});
test('exports escape CSV, spreadsheet formulas and HTML',()=>{
 const ex=load('src/utils/export.ts');
 assert.equal(ex.csvCell('a,"b"\nc'),'"a,""b""\nc"');
 assert.equal(ex.csvCell('=1+1'),'"\'=1+1"');
 assert.ok(ex.reportHtml([['Name'],['<script>']], 'tr').includes('&lt;script&gt;'));
});
async function fixture(initial=null,backup=null,failRead=false) {
 let saved,fail=false,updates=[],notifications=0;
 const auth={id:'owner-a',email:'a@example.invalid',user_metadata:{full_name:'A',is_pro:true},app_metadata:{is_pro:false}};
 let dbUser=auth;
 const query=()=>{const q={order:()=>q,limit:()=>q,insert:()=>Promise.resolve({error:fail?new Error('offline'):null}),update:value=>{updates.push(value);return q},delete:()=>q,select:()=>q,eq:()=>q,single:async()=>({error:fail?new Error('offline'):null}),then:(resolve)=>Promise.resolve({data:[],error:null}).then(resolve)};return q;};
 const client={from:query,rpc:async name=>({data:name==='sync_tracking_preferences'?{revision:null,categories:{}}:name==='reset_tracking_for_owner'?'reset-1':name==='record_subscription_payment'?{next_billing_date:'2027-02-28T12:00:00Z',paid_date:'2027-01-31T12:00:00Z'}:{due_date:'2027-02-28T12:00:00Z',is_completed:false},error:fail?new Error('offline'):null}),auth:{getSession:async()=>({data:{session:{user:dbUser}}}),getUser:async()=>({data:{user:dbUser}}),signOut:async()=>({}),updateUser:async value=>{updates.push(value);return {data:{user:dbUser},error:fail?new Error('offline'):null}}}};
 const purchase={logout:async()=>{},identifyUser:async()=>{},isAvailable:()=>true,checkProStatus:async()=>null};
 const storage={
   getItem:async k=>{if(failRead){failRead=false;throw Error('read failed')}return k==='luxtra-storage'?saved??JSON.stringify(initial):backup},
   setItem:async(k,v)=>{saved=v},removeItem:async k=>{if(k==='luxtra-storage-before-v2')backup=null}
 };
 const {useStore:store}=load('src/store/useStore.ts',{'expo-linking':{createURL:route=>'luxtra://'+route},'../services/sessionStorage':{sessionStorage:storage},'react-native':{Alert:{alert:()=>{}}},'../services/supabase':{requireSupabaseClient:()=>client,getSupabaseClient:()=>client},'../services/notificationService':{NotificationService:{reconcile:async state=>{if(state.ownerId&&state.notificationsEnabled)notifications++},requestPermissions:async()=>true}},'../services/purchaseService':{PurchaseService:purchase},'../services/currencyService':{CurrencyService:{convertAmount:async amount=>amount*.025}}});
 await new Promise(r=>setImmediate(r));if(store.getState().hasHydrated)store.getState().acceptSession(auth);
 return {store,auth,client,purchase,updates,get backup(){return backup},get saved(){return JSON.parse(saved).state},get notifications(){return notifications},set fail(value){fail=value},set dbUser(value){dbUser=value}};
}
const sub={id:'sub',name:'Subscription',amount:100,currency:'TRY',billingCycle:'monthly',nextBillingDate:'2027-01-31T12:00:00Z',category:'General'};
const oldState={
 user:{email:' A@EXAMPLE.INVALID ',isPro:true},monthlyBudget:420,currency:'USD',
 achievements:['first','first'],lastLoginDate:dates.dayKey(),streakCount:4,longestStreak:7,
 tasks:[{title:'old private record'}],subscriptions:[{name:'old private record'}],
 customCategories:{Work:{emoji:'👨🏾‍💻',colors:['#000000','#101010']}},
 theme:'light',language:'es',isBiometricEnabled:true,freeAiQuestionsUsed:99,
};
test('upgrade quarantines settings until a confirmed matching email and successful sync',async()=>{
 const f=await fixture({version:0,state:oldState}),s=f.store;
 assert.equal(s.getState().theme,'light');
 assert.equal(s.getState().isBiometricEnabled,true);
 assert.equal(f.saved.monthlyBudget,0);
 assert.equal(JSON.stringify(f.saved).includes('old private record'),false);
 const seeds=[];
 f.client.rpc=async(_,args)=>{seeds.push(args.seed);return {data:{revision:null,categories:args.seed}}};
 await s.getState().syncData();
 assert.equal(Object.keys(seeds[0]).length,0);
 assert.equal(f.saved.monthlyBudget,0);
 f.dbUser={...f.auth,email_confirmed_at:'2025-01-01'};
 await s.getState().syncData();
 assert.equal(f.saved.monthlyBudget,420);
 assert.equal(f.saved.currency,'USD');
 assert.equal(f.saved.customCategories.Work.emoji,'👨🏾‍💻');
 assert.equal(f.saved.streakCount,4);
 assert.equal(f.saved.longestStreak,7);
 assert.deepEqual(f.saved.achievements,['first']);
 assert.equal(f.saved.pendingPreferences,null);
 assert.equal(s.getState().user.isPro,false);
 assert.equal(s.getState().freeAiQuestionsUsed,0);
 s.getState().setMonthlyBudget(0);
 await s.getState().syncData();
 assert.equal(f.saved.monthlyBudget,0);
});
test('v2 backup prioritizes owner id, preserves recent preferences and survives read retry',async()=>{
 const initial={version:2,state:{monthlyBudget:100,ownerId:'owner-a',currency:'EUR',isBiometricEnabled:true}};
 const f=await fixture(initial,JSON.stringify({...oldState,ownerId:'owner-b'}),true),s=f.store;
 assert.equal(s.getState().storageFailed,true);
 assert.ok(f.backup);
 await s.persist.rehydrate();
 assert.equal(s.getState().storageFailed,false);
 assert.equal(f.backup,null);
 f.dbUser={...f.auth,email_confirmed_at:'2025-01-01'};
 await s.getState().syncData();
 assert.equal(f.saved.monthlyBudget,100);
 assert.equal(f.saved.achievements.length,0);
 assert.equal(f.saved.pendingPreferences.id,'owner-b');
 f.dbUser={...f.auth,id:'owner-b'};
 s.getState().acceptSession({...f.auth,id:'owner-b'});
 await s.getState().syncData();
 assert.equal(f.saved.monthlyBudget,420);
 assert.equal(f.saved.accountPreferences['owner-a'].monthlyBudget,100);
});
test('old server allows record reads but cannot consume the backup or receive a legacy reset',async()=>{
 const f=await fixture({version:0,state:{...oldState,ownerId:'owner-a'}}),s=f.store;
 const calls=[];
 f.client.rpc=async name=>{calls.push(name);return {error:{code:'PGRST202'}}};
 await s.getState().syncData();
 assert.ok(f.saved.lastSync);
 assert.equal(f.saved.monthlyBudget,0);
 assert.equal(await s.getState().resetData(),false);
 assert.ok(f.saved.pendingPreferences);
 assert.deepEqual(calls,['sync_tracking_preferences','reset_tracking_for_owner']);
});
test('a late reset removes only the submitting account’s cached snapshot',async()=>{
 const f=await fixture(),s=f.store;
 let done;
 f.client.rpc=()=>new Promise(resolve=>{done=resolve});
 s.setState({monthlyBudget:45});
 const reset=s.getState().resetData('owner-a');
 await new Promise(r=>setImmediate(r));
 s.getState().acceptSession({...f.auth,id:'owner-b',email:'b@example.invalid'});
 s.setState({monthlyBudget:123});
 done({data:'reset-revision'});
 await reset;
 assert.equal(f.saved.ownerId,'owner-b');
 assert.equal(f.saved.monthlyBudget,123);
 assert.equal(f.saved.accountPreferences['owner-a'],undefined);
});
test('expired or unowned preferences cannot populate a new account',async()=>{
 const {stagePreferences,belongsTo}=load('src/store/legacyPreferences.ts');
 assert.equal(stagePreferences({...oldState,user:null},{}),null);
 const pending=stagePreferences(oldState,{USD:true},Date.now()-31*86400000);
 assert.equal(belongsTo(pending,{email:'a@example.invalid',email_confirmed_at:'2025-01-01'}),false);
});
test('reset keeps lock, quota, device choices and other owners, and failures do not clear data',async()=>{
 const f=await fixture({version:2,state:{}},JSON.stringify(oldState)),s=f.store;
 s.setState({monthlyBudget:55,customCategories:oldState.customCategories,achievements:['first'],isBiometricEnabled:true,
   theme:'forest',language:'fr',notificationsEnabled:false,notificationTime:'08:10',freeAiQuestionsUsed:2,
   accountPreferences:{'owner-a':{monthlyBudget:20},'owner-b':{monthlyBudget:99}}});
 f.fail=true;
 assert.equal(await s.getState().resetData(),false);
 assert.equal(f.saved.monthlyBudget,55);
 assert.ok(f.saved.pendingPreferences);
 f.fail=false;
 assert.equal(await s.getState().resetData('owner-b'),false);
 assert.equal(await s.getState().resetData('owner-a'),true);
 assert.equal(f.saved.monthlyBudget,0);
 assert.equal(f.saved.pendingPreferences,null);
 assert.deepEqual(f.saved.accountPreferences,{'owner-b':{monthlyBudget:99}});
 assert.deepEqual(f.saved.customCategories,{});
 assert.equal(f.saved.isBiometricEnabled,true);
 assert.equal(f.saved.theme,'forest');
 assert.equal(f.saved.language,'fr');
 assert.equal(f.saved.notificationsEnabled,false);
 assert.equal(f.saved.notificationTime,'08:10');
 assert.equal(s.getState().freeAiQuestionsUsed,2);
});
test('another device honors remote reset once and cannot replay its old backup',async()=>{
 const f=await fixture({version:0,state:{...oldState,ownerId:'owner-a'}}),s=f.store;
 s.setState({monthlyBudget:55,customCategories:oldState.customCategories});
 f.client.rpc=async()=>({data:{revision:'reset-1',categories:{}}});
 await s.getState().syncData();
 assert.equal(f.saved.pendingPreferences,null);
 assert.equal(f.saved.monthlyBudget,0);
 assert.deepEqual(f.saved.customCategories,{});
 s.getState().setMonthlyBudget(80);
 await s.getState().syncData();
 assert.equal(f.saved.monthlyBudget,80);
});
test('account isolation, secure entitlement source and persisted lock/categories',async()=>{
 const f=await fixture();const s=f.store;
 assert.equal(s.getState().user.isPro,false);
 s.setState({subscriptions:[sub],customCategories:{Custom:{emoji:'X',colors:['a','b']}},isBiometricEnabled:true});
 assert.equal(f.saved.isBiometricEnabled,true);assert.ok(f.saved.customCategories.Custom);
 await s.getState().logout();assert.equal(s.getState().subscriptions.length,0);assert.equal(s.getState().user,null);
 s.getState().acceptSession({...f.auth,id:'owner-b'});assert.equal(s.getState().subscriptions.length,0);assert.equal(Object.keys(s.getState().customCategories).length,0);
 s.getState().acceptSession(f.auth);assert.ok(s.getState().customCategories.Custom);
});
test('failed insert/update/delete do not mutate local records',async()=>{
 const f=await fixture();f.fail=true;assert.equal(await f.store.getState().addSubscription(sub),false);assert.equal(f.store.getState().subscriptions.length,0);
 f.store.setState({subscriptions:[sub]});assert.equal(await f.store.getState().updateSubscription('sub',{amount:999}),false);assert.equal(f.store.getState().subscriptions[0].amount,100);
 assert.equal(await f.store.getState().removeSubscription('sub'),false);assert.equal(f.store.getState().subscriptions.length,1);
});
test('currency selection preserves source data, profile waits for server and disabled notifications stay disabled',async()=>{
 const f=await fixture(),s=f.store;s.setState({subscriptions:[sub],monthlyBudget:100,notificationsEnabled:false});
 await s.getState().setCurrency('USD');assert.equal(s.getState().subscriptions[0].amount,100);assert.equal(s.getState().subscriptions[0].currency,'TRY');assert.equal(s.getState().monthlyBudget,2.5);
 await s.getState().updateProfile({name:'A',email:'new@example.invalid'});assert.equal(f.updates[0].email,'new@example.invalid');assert.equal(s.getState().user.email,'a@example.invalid');
 const before=f.notifications;assert.equal(await s.getState().addSubscription({...sub,id:'another'}),true);assert.equal(f.notifications,before);
 f.fail=true;await assert.rejects(s.getState().updateProfile({name:'Wrong'}));assert.equal(s.getState().user.name,'A');
});
test('payment and recurrence use server result and reject stale account writes',async()=>{
 const f=await fixture(),s=f.store;s.setState({subscriptions:[sub],tasks:[{id:'task',title:'Renew',dueDate:sub.nextBillingDate,isRecurring:true,isCompleted:false,recurringMonths:1}]});
 assert.equal(await s.getState().markSubscriptionPaid('sub'),true);assert.equal(s.getState().subscriptions[0].nextBillingDate,'2027-02-28T12:00:00Z');
 assert.equal(await s.getState().toggleTask('task'),true);assert.equal(s.getState().tasks[0].isCompleted,false);assert.equal(s.getState().tasks[0].dueDate,'2027-02-28T12:00:00Z');
 f.dbUser={...f.auth,id:'different'};assert.equal(await s.getState().addSubscription({...sub,id:'wrong'}),false);
});

test('double taps do not advance two payment or task periods',async()=>{
 const f=await fixture(),s=f.store, calls=[];
 const rpc=f.client.rpc;
 f.client.rpc=async(name,args)=>{calls.push(args.expected_date);return rpc(name,args)};
 s.setState({subscriptions:[sub]});
 const pay=()=>s.getState().markSubscriptionPaid('sub',sub.nextBillingDate);
 assert.deepEqual(await Promise.all([pay(),pay()]),[true,false]);
 assert.equal(await pay(),false);
 assert.equal(await s.getState().updateSubscription('sub',{name:'stale'},sub),false);
 for(const recurring of [true,false]){
   s.setState({tasks:[{id:'task',dueDate:sub.nextBillingDate,isCompleted:false,isRecurring:recurring}]});
   const complete=()=>s.getState().toggleTask('task',sub.nextBillingDate);
   assert.deepEqual(await Promise.all([complete(),complete()]),[true,false]);
 }
 assert.deepEqual(calls,Array(3).fill(sub.nextBillingDate));
});
test('an edit writes only changed fields and preserves the billing anchor',async()=>{
 const f=await fixture(),s=f.store;
 s.setState({subscriptions:[{...sub,anchorDay:31}]});
 assert.equal(await s.getState().updateSubscription('sub',{name:'renamed',amount:100}),true);
 assert.deepEqual(Object.keys(f.updates[0]),['name']);
 assert.equal(s.getState().subscriptions[0].anchorDay,31);
});
test('slow refresh cannot undo a later insert, delete or reset',async()=>{
 for(const operation of ['add','remove','reset']){
   const f=await fixture(),s=f.store;
   s.setState({subscriptions:operation==='add'?[]:[sub]});
   let release;
   f.client.auth.getUser=()=>new Promise(resolve=>{release=()=>resolve({data:{user:f.auth}})});
   const from=f.client.from;
   f.client.from=table=>{
     const q=from();
     if(table==='subscriptions' && operation!=='add') q.then=resolve=>resolve({data:[sub]});
     return q;
   };
   const refresh=s.getState().syncData();
   await new Promise(resolve=>setImmediate(resolve));
   const ok=await (operation==='add'?s.getState().addSubscription(sub):operation==='remove'?s.getState().removeSubscription(sub.id):s.getState().resetData());
   assert.equal(ok,true);
   release();await refresh;
   assert.equal(s.getState().subscriptions.length,operation==='add'?1:0);
 }
});
test('monthly score uses due month and budget accepts local decimals',()=>{
 const jan='2027-01-31T12:00:00',feb='2027-02-28T12:00:00';
 assert.equal(dates.monthlyPaymentScore([feb],1,'2027-01'),40);
 assert.equal(dates.monthlyPaymentScore([jan,feb],1,'2027-01'),20);
 assert.equal(dates.monthlyPaymentScore([feb],0,'2027-02'),0);
 for(const v of ['125,75','125.75']) assert.equal(dates.parseBudget(v),125.75);
 for(const v of ['125TL','-1','','1.2.3','Infinity']) assert.equal(dates.parseBudget(v),null);
 assert.equal(dates.parseBudget('0'),0);
});
test('first reminder asks once and manual opt-out stays disabled',async()=>{
 const f=await fixture(),s=f.store;
 assert.equal(s.getState().notificationsEnabled,null);
 await s.getState().addSubscription(sub);
 assert.equal(s.getState().notificationsEnabled,true);
 await s.getState().setNotificationsEnabled(false);
 await s.getState().addSubscription({...sub,id:'other'});
 assert.equal(s.getState().notificationsEnabled,false);
});
test('failed server logout leaves a persisted local sign-out',async()=>{
 const f=await fixture();
 f.client.auth.signOut=async()=>({error:new Error('offline')});
 await f.store.getState().logout();
 assert.equal(f.saved.signedOutLocally,true);
 assert.equal(f.saved.user,null);
});

test('cold start only accepts a verified matching account',async()=>{
 const {verifySession}=load('src/utils/session.ts');
 const session={user:{id:'A'},access_token:'test'};
 for(const [id,status,expected] of [['A',200,'verified'],['B',200,'retry'],['A',401,'expired'],['A',503,'retry']]){
   const result=await verifySession({getUser:async()=>({data:{user:{id}},error:status===200?null:{status}})},session);
   assert.equal(result.status,expected);
 }
});
test('only a successful recovery exchange on the reset route opens recovery',async()=>{
 const {exchangeAuthLink}=load('src/utils/session.ts');
 const reset='luxtra://reset-password',login='luxtra://login';
 const handle=(url,type='PASSWORD_RECOVERY')=>exchangeAuthLink(url,reset,login,async code=>({
   data:{session:code==='valid'?{user:{id:'A'}}:null,redirectType:type},error:null
 }));
 assert.equal((await handle(reset+'?code=valid')).recovery,true);
 assert.equal((await handle(login+'?code=valid','signup')).recovery,false);
 assert.equal(await handle('luxtra://other?code=valid'),null);
 await assert.rejects(handle(reset+'?code=valid&code=other'),/INVALID_LINK/);
 await assert.rejects(handle(reset+'?type=recovery'));
 await assert.rejects(handle(reset+'?code=expired'));
 await assert.rejects(handle(reset+'?code=valid','signup'));
});

test('incomplete exchange rates keep all rows in their original currencies',()=>{
 const {valueRecords}=load('src/hooks/useValuedSubscriptions.ts',{react:{},'../services/currencyService':{}});
 const rows=[sub,{...sub,currency:'USD',amount:10},{...sub,currency:'EUR',amount:20}];
 const partial=valueRecords(rows,'TRY',{USD_TRY:30});
 assert.equal(partial.ready,false);
 assert.equal(partial.subscriptions,rows);
 const complete=valueRecords(rows,'TRY',{USD_TRY:30,EUR_TRY:40});
 assert.equal(complete.ready,true);
 assert.equal(complete.subscriptions[2].amount,800);
 assert.equal(rows[2].amount,20);
});

test('account currency starts in TRY and restores only the owner preference',async()=>{
 const f=await fixture(),s=f.store;
 s.setState({currency:'USD',isBiometricEnabled:true,language:'de'});
 s.getState().acceptSession({...f.auth,id:'B'});
 assert.equal(s.getState().currency,'TRY');
 assert.equal(s.getState().language,'de');
 assert.equal(s.getState().isBiometricEnabled,true);
 s.getState().acceptSession(f.auth);
 assert.equal(s.getState().currency,'USD');
});
test('session synchronization preserves verified membership',async()=>{
 const f=await fixture(),s=f.store;
 s.setState({user:{...s.getState().user,isPro:true,proStatus:'verified'}});
 s.getState().acceptSession(f.auth);
 assert.equal(s.getState().user.isPro,true);
 assert.equal(s.getState().user.proStatus,'verified');
});
test('completed tasks do not occupy a free slot and reopening checks capacity',async()=>{
 const f=await fixture(),s=f.store;
 const task={id:'a',title:'Home',isCompleted:false,dueDate:sub.nextBillingDate,isRecurring:false};
 const archive=Array.from({length:10},(_,i)=>({...task,id:String(i),isCompleted:true}));
 s.setState({tasks:archive});
 assert.equal(await s.getState().addTask(task),true);
 assert.equal(await s.getState().toggleTask('0',task.dueDate,true),true);
 s.setState({tasks:[...archive,...archive.map(t=>({...t,id:'active'+t.id,isCompleted:false}))]});
 assert.equal(await s.getState().toggleTask('1',task.dueDate,true),false);
});
test('calendar projections respect anchor, recurrence interval and leap year',()=>{
 const jan=dates.calendarStamp(new Date(2024,0,31,0,30));
 assert.equal(jan,'2024-01-31T12:00:00.000Z');
 const feb=dates.projectDate(jan,new Date(2024,1,1),1,31);
 assert.equal(dates.dayKey(feb),'2024-02-29');
 assert.equal(dates.dayKey(dates.projectDate(feb,new Date(2024,2,1),1,31)),'2024-03-31');
 assert.equal(dates.projectDate(jan,new Date(2024,1,1),3,31),null);
 assert.equal(dates.projectDate(jan,new Date(2024,1,1),0),null);
 assert.equal(dates.dayKey(dates.calendarStamp(new Date(2027,2,1,0,30))),'2027-03-01');
});
test('custom reminders reject past hours and dates beyond the due date',()=>{
 const now=new Date(2027,0,2,10), due=new Date(2027,0,3);
 assert.equal(dates.validReminder(now,due,'09:00',now),false);
 assert.equal(dates.validReminder(now,due,'11:00',now),true);
 assert.equal(dates.validReminder(new Date(2027,0,4),due,'11:00',now),false);
});
test('AI has one monthly basis and omits record names and category names',()=>{
 const ai=load('src/services/aiService.ts');
 const subscriptions=[{...sub,name:'private1',amount:150},{...sub,name:'private2',billingCycle:'yearly',amount:1200}];
 const result=ai.monthlySummary(subscriptions);
 assert.equal(result.totalMonthly,250);assert.equal(result.sortedSubs[0].amount,150);
 assert.equal(result.sortedCategories[0][1],250);
 const prompt=ai.buildPrompt({language:'tr',subscriptions,tasks:[{title:'private3'}]},'costs');
 assert.doesNotMatch(prompt,/private|General|3000/);assert.match(prompt,/recurring monthly costs/);
});
test('unavailable quota and UTC month rollover cannot invent free questions',async()=>{
 const f=await fixture(),s=f.store;
 assert.equal(s.getState().canAskAiFree(),false);
 s.setState({freeAiQuestionsUsed:2,freeAiQuestionResetMonth:new Date().toISOString().slice(0,7)});
 assert.equal(s.getState().canAskAiFree(),true);
 s.setState({freeAiQuestionResetMonth:'2001-01'});
 assert.equal(s.getState().canAskAiFree(),false);
});
test('report keeps source amounts, localized dates and optional history',()=>{
 const ex=load('src/utils/export.ts');
 const rows=ex.exportRows([sub],[],'tr',[{kind:'payment',title:'prior',amount:15,currency:'EUR',due_date:sub.nextBillingDate,completed_at:sub.nextBillingDate}]);
 assert.equal(rows.length,3);
 assert.equal(rows[1][3],'TRY');assert.equal(rows[2][3],'EUR');assert.equal(rows[2][6],'Ödendi');
 assert.ok(!rows[1][5].includes('T12'));
 assert.equal(ex.exportRows([sub],[],'tr').length,2);
});
test('tracking pages use stable cursors and preserve ties',async()=>{
 const {trackingRows,historyPage}=load('src/services/tracking.ts');
 const rows=Array.from({length:255},(_,id)=>({id:String(id+1).padStart(3,'0')}));
 const orders=[];let predicate;
 const client={from(){let last='',limit=0;const q={select:()=>q,eq:()=>q,order:k=>{orders.push(k);return q},limit:n=>{limit=n;return q},gt:(_,v)=>{last=v;return q},or:v=>{predicate=v;return q},then:resolve=>resolve({data:rows.filter(r=>r.id>last).slice(0,limit)})};return q}};
 assert.equal((await trackingRows(client,'tasks','me')).length,255);
 await historyPage(client,'me',{id:'abc',completed_at:'now'});
 assert.deepEqual(orders.slice(-2),['completed_at','id']);
 assert.match(predicate,/completed_at.eq.now,id.lt.abc/);
});

test('late premium webhook preserves purchase and unavailable sources stay unknown',async()=>{
 const f=await fixture(),s=f.store;
 let server=false, store=true;
 f.purchase.checkProStatus=async()=>store;
 f.client.from=()=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>server===null?{error:Error('offline')}:{data:{active:server}}};return q};
 await s.getState().refreshProStatus();
 assert.equal(s.getState().user.proStatus,'pending');assert.equal(s.getState().user.isPro,true);
 server=true;await s.getState().refreshProStatus();assert.equal(s.getState().user.proStatus,'verified');
 server=null;store=null;await s.getState().refreshProStatus();
 assert.equal(s.getState().user.proStatus,'unknown');assert.equal(s.getState().user.isPro,true);
 server=false;store=false;await s.getState().refreshProStatus();assert.equal(s.getState().user.isPro,false);
});
test('sync failure retains the previous successful time and ten historical tasks unlock the badge',async()=>{
 const f=await fixture(),s=f.store;
 const query=f.client.from;
 f.client.from=table=>{const q=query();if(table==='tracking_history')q.then=resolve=>resolve({count:10});return q};
 await s.getState().syncData();await new Promise(r=>setImmediate(r));
 const last=s.getState().lastSync;
 assert.ok(last);assert.ok(s.getState().achievements.includes('tasks_10'));
 f.client.auth.getUser=async()=>({error:Error('offline')});
 await s.getState().syncData();assert.equal(s.getState().lastSync,last);
 const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);
 s.setState({lastLoginDate:dates.dayKey(yesterday),streakCount:4});
 s.getState().recordLogin();s.getState().recordLogin();assert.equal(s.getState().streakCount,5);
});
test('mobile session adapter protects stored values, restores after restart and clears on sign out',async()=>{
 const map=new Map([['session','legacy']]);let secret;
 const mocks={
  'react-native':{Platform:{OS:'android'}},
  '@react-native-async-storage/async-storage':{getItem:async k=>map.get(k),setItem:async(k,v)=>map.set(k,v),removeItem:async k=>map.delete(k)},
  'expo-secure-store':{getItemAsync:async()=>secret,setItemAsync:async(_,v)=>{secret=v}},
  'expo-crypto':{AESEncryptionKey:{generate:async()=>({encoded:async()=>'device-key'}),import:async v=>{assert.equal(v,secret);return {}}},
  aesEncryptAsync:async value=>({combined:async()=>Buffer.from(value).toString('base64')}),AESSealedData:{fromCombined:v=>v},aesDecryptAsync:async v=>Buffer.from(v,'base64')}
 };
 const storage=()=>load('src/services/sessionStorage.ts',mocks).sessionStorage;
 const protectedCache=storage();
 const raw=JSON.stringify({state:{monthlyBudget:4321,subscriptions:[{name:'private record'}]}});
 map.set('luxtra-storage',raw);
 assert.equal(await protectedCache.getItem('luxtra-storage'),raw);
 assert.ok(map.get('luxtra-storage').startsWith('luxtra.enc.1.'));
 assert.ok(!map.get('luxtra-storage').includes('private record'));
 assert.equal(await storage().getItem('luxtra-storage'),raw);
 await Promise.all([protectedCache.setItem('luxtra-storage','old'),protectedCache.setItem('luxtra-storage','new'),protectedCache.removeItem('luxtra-storage')]);
 assert.equal(await protectedCache.getItem('luxtra-storage'),null);

 assert.equal(await storage().getItem('session'),'legacy');assert.ok(!map.get('session').includes('legacy'));
 await storage().setItem('session','new session');assert.equal(await storage().getItem('session'),'new session');
 await storage().removeItem('session');assert.equal(await storage().getItem('session'),null);
});

test('category symbols retain complete graphemes and reject malformed palettes',()=>{
 const {lastSymbol,readCategories}=load('src/utils/categories.ts');
 for(const symbol of ['👨‍👩‍👧‍👧','🇹🇷','👩🏽‍💻','a\u0301','❤️'])assert.equal(lastSymbol('🎨'+symbol),symbol);
 assert.equal(lastSymbol(' '),'');
 assert.throws(()=>readCategories({Ev:{emoji:'🏠',colors:['red']}}),/INVALID_CATEGORIES/);
});

const agenda=load('src/utils/agenda.ts');
test('timeline keeps tomorrow ahead of week and year boundaries, excludes closed items',()=>{
 const items=agenda.activeItems([bill('closed',1,28,{isPaid:true}),bill('today',5,27),bill('tomorrow',3,28),bill('later',2,32),bill('month',2,30)],[
  {id:'task',isCompleted:true},{id:'open',title:'İş',dueDate:bill('past',1,26).nextBillingDate}]);
 const groups=agenda.groupTimeline(items,new Date(2026,11,27,12));
 assert.deepEqual(groups.map(g=>g.key),['overdue','today','tomorrow','thisMonth','later']);
 assert.equal(items.length,5);
 assert.equal(items.filter(i=>agenda.matches(i,' iş ','tr','task')).length,1);
 assert.equal(items.filter(i=>agenda.matches(i,'music','en','payment')).length,4);
 assert.equal(agenda.groupTimeline([items.find(i=>i.id==='later')],new Date(2026,11,31,12))[0].key,'tomorrow');
});
test('calendar clamps forecasts, separates currencies and excludes paid amounts',()=>{
 const month=new Date(2027,1,1);
 const items=agenda.calendarItems(month,[bill('a',20,31),bill('b',3,31,{currency:'EUR'}),bill('c',15,31),bill('annual',8,31,{billingCycle:'yearly'})],
  [{id:'t',isRecurring:true,recurringMonths:2,dueDate:bill('d',1,31).nextBillingDate}],
  [{kind:'payment',amount:90,currency:'TRY',due_date:'2027-02-28'},{kind:'task',due_date:'2027-03-01'}]);
 assert.ok(items.every(i=>dates.dayKey(i.date)==='2027-02-28'));
 assert.deepEqual(agenda.agendaSummary(items),{payments:3,tasks:1,done:1,forecasts:4,totals:[['TRY',35],['EUR',3]]});
});
test('history groups by local completion day independent of the due date',()=>{
 const rows=[23,14,-1].map(hour=>({completed_at:new Date(2026,11,14,hour).toISOString(),due_date:'2026-12-10'}));
 assert.deepEqual(agenda.historyDays(rows).map(g=>[g.key,g.data.length]),[['2026-12-14',2],['2026-12-13',1]]);
});

test('subscription amounts accept local decimals and pasted grouped prices without changing the value',()=>{
 for(const [text,lang,value] of [['1.249,95','tr',1249.95],['1,249.95','en',1249.95],['12.50','tr',12.5],['12,50','en',12.5],['٠٫٧٥','ar',0.75],['1 234,50','fr',1234.5]]){
  assert.equal(dates.readAmount(text,lang),value);
 }
 for(const lang of ['tr','es','en','de','fr','it','pt','ar']){
  assert.equal(dates.readAmount(dates.amountInput(1599.98,lang),lang),1599.98);
 }
 for(const text of ['',' ','1e3','0x10','-4','0','3,4,5','23.2,50','12,'])assert.equal(dates.readAmount(text,'tr'),null);
});
test('reminder preview uses the same local time and clamped date as scheduling',()=>{
 const due='2028-03-31T12:00:00.000Z';
 const cases=[[{reminderMonths:1},'2028-02-29'],[{reminderDays:7},'2028-03-24'],[{reminderDate:'2028-03-30T12:00:00.000Z',reminderDays:7},'2028-03-30']];
 for(const [options,key] of cases){
  const date=dates.reminderInstant(due,options,'08:05');
  assert.equal(dates.dayKey(date),key);
  assert.equal(date.getHours(),8);
  assert.equal(date.getMinutes(),5);
 }
});

test('plan selection preserves store package identity and never assumes a missing monthly offer',()=>{
 const {availablePlans,yearlySavings}=load('src/utils/plans.ts');
 const offer=(packageType,price,currencyCode='TRY',priceString=String(price))=>({packageType,product:{identifier:packageType==='MONTHLY'?'pro_monthly:monthly-base':'pro_yearly:yearly-base',price,priceString,currencyCode}});
 const month=offer('MONTHLY',100),year=offer('ANNUAL',900);
 assert.deepEqual(availablePlans([{...month,product:{...month.product,identifier:'monthly'}},{...year,product:month.product}]),[]);
 const single=availablePlans([offer('MONTHLY',100,'TRY',' '),year,offer('CUSTOM',1)]);
 assert.equal(single.length,1);assert.equal(single[0],year);assert.equal(yearlySavings(single),null);
 assert.deepEqual(availablePlans([year,month,month]),[month,year]);
 assert.equal(yearlySavings([month,year]),25);
 for(const alternative of [offer('ANNUAL',900,'EUR'),offer('ANNUAL',1200),offer('ANNUAL',0),offer('ANNUAL',1300)])assert.equal(yearlySavings([month,alternative]),null);
});
test('AI summary uses local data while outgoing text depends only on language and topic',()=>{
 const ai=load('src/services/aiService.ts');
 const context={asOf:new Date(2026,11,14,9),language:'tr',currency:'TRY',
  subscriptions:[bill('local-only',1234,14,{billingCycle:'yearly',category:'local-only'})],
  tasks:[{title:'local-only',isRecurring:true},{title:'local-only',isCompleted:true}]};
 const snapshot=ai.insightBasis(context),prompt=ai.buildPrompt(context,'week');
 assert.equal(snapshot.totalMonthly,1234/12);
 assert.equal(snapshot.active,1);assert.equal(snapshot.recurring,1);
 assert.equal(prompt,ai.buildPrompt({language:'tr'},'week'));
 assert.doesNotMatch(prompt,/local-only|1234|102\.83|TRY|2026/);
 assert.throws(()=>ai.buildPrompt(context,'arbitrary text'),/INVALID_TOPIC/);
 assert.throws(()=>ai.buildPrompt({language:'__proto__'}),/INVALID_TOPIC/);
 context.subscriptions[0].amount=9;
 assert.equal(snapshot.sortedSubs[0].amount,1234/12);
});

test('account form keeps login compatible and validates empty or malformed fields',()=>{
 const {accountErrors}=load('src/utils/accountForm.ts');
 const values={name:' ',email:' deniz@example.com ',password:'abc',confirmation:''};
 assert.deepEqual(accountErrors('login',values),{});
 assert.deepEqual(accountErrors('login',{...values,email:'deniz@',password:''}),{email:'email',password:'required'});
 assert.deepEqual(accountErrors('register',values),{password:'length',confirmation:'required'});
 assert.deepEqual(accountErrors('register',{...values,name:'Deniz',password:'12345678',confirmation:'12345678'}),{});
});
test('recovery validates password without asking for login or silently trimming spaces',()=>{
 const {accountErrors}=load('src/utils/accountForm.ts');
 const values={name:'',email:'',password:' 1234567',confirmation:'1234567'};
 assert.deepEqual(accountErrors('reset',values),{confirmation:'match'});
 assert.deepEqual(accountErrors('reset',{...values,confirmation:values.password}),{});
});

test('badge summary counts only visible awards and includes an active Pro badge once',()=>{
 const {badgeProgress}=load('src/utils/badges.ts');
 const badges=[{id:'first_task'},{id:'pro_user'},{id:'budgeter'}];
 for(const awards of [['first_task','legacy','first_task'],['pro_user','first_task']]){
  const view=badgeProgress(badges,awards,true);
  assert.deepEqual(view.unlocked,badges.slice(0,2));
  assert.deepEqual(view.locked,badges.slice(2));
  assert.equal(view.ratio,2/3);
 }
 assert.equal(badgeProgress(badges,[],false).ratio,0);
 assert.equal(badgeProgress(badges,['pro_user'],false).ratio,1/3);
});

test('launcher shortcuts only open the two supported creation forms',()=>{
 const {quickDestination}=load('src/utils/quickDestination.ts');
 for(const href of ['/add-subscription','/add-responsibility'])
  assert.equal(quickDestination({params:{href}}),href);
 for(const href of [undefined,'/history','/add-subscription?user=1','https://example.org'])
  assert.equal(quickDestination({params:{href}}),null);
 assert.equal(quickDestination(),null);
});
test('all eight dictionaries provide the same nonempty text keys',()=>{
 const {translations}=load('src/store/translations/index.ts');
 function keys(value,path=''){
  if(typeof value==='string'){assert.ok(value.trim(),path);return [path]}
  return Object.entries(value).flatMap(([k,v])=>keys(v,path+'.'+k)).sort();
 }
 assert.equal(Object.keys(translations).length,8);
 const reference=keys(translations.en);
 for(const [lang,dict] of Object.entries(translations))assert.deepEqual(keys(dict),reference,lang);
});
test('cached date comparisons keep same-day ordering and input arrays intact',()=>{
 const raw=[bill('z',2,14),bill('a',3,14),bill('b',1,13)];
 const visible=spending.filterSubscriptions(raw,null,spending.initialFilters,'','tr',period);
 assert.deepEqual(visible.map(r=>r.id),['b','z','a']);
 assert.deepEqual(raw.map(r=>r.id),['z','a','b']);
 const groups=agenda.groupTimeline(agenda.activeItems(raw,[]),period);
 assert.deepEqual(groups[1].data.map(r=>r.id),['a','z']);
});
test('currency formatting stays isolated by locale and currency',()=>{
 const {money}=load('src/utils/overview.ts');
 for(const [lang,code] of [['tr','TRY'],['en','TRY'],['en','USD'],['tr','TRY']])
  assert.equal(money(1530.23,code,lang),new Intl.NumberFormat(lang,{style:'currency',currency:code}).format(1530.23));
});

test('date watcher pauses in background and unsubscribes on blur',()=>{
 let listener,removed=false;
 const AppState={currentState:'active',addEventListener(_,callback){
  listener=callback;return {remove(){removed=true}};
 }};
 const {watchDate}=load('src/hooks/useToday.ts',{'react-native':{AppState},'expo-router':{}});
 let calls=0;
 const stop=watchDate(()=>calls++);
 try{
  assert.equal(calls,1);
  listener('background');
  assert.equal(calls,1);
  listener('active');
  assert.equal(calls,2);
 }finally{stop()}
 assert.equal(removed,true);
});
test('rate requests coalesce while pending and refresh after completion',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return {ok:true,json:async()=>({result:'success',rates:{TRY:2}})}});
 const {CurrencyService}=load('src/services/currencyService.ts');
 const requests=[CurrencyService.getRates('USD'),CurrencyService.getRates('USD'),CurrencyService.getRates('EUR')];
 await Promise.all(requests);
 assert.equal(calls,2);
 assert.equal((await CurrencyService.getRates('USD')).TRY,2);
 assert.equal(calls,3);
});

test('registration awaits confirmation without opening an account and uses a separate password reset link',async()=>{
 const f=await fixture(),s=f.store;
 s.getState().acceptSession(null);
 let registration,reset;
 f.client.auth.signUp=async request=>{registration=request;return {data:{user:f.auth,session:null}}};
 const result=await s.getState().register('Ada',' a@example.invalid ','demo-password');
 assert.equal(result.needsConfirmation,true);
 assert.equal(registration.email,'a@example.invalid');
 assert.equal(registration.options.emailRedirectTo,'luxtra://login');
 assert.equal(registration.options.data.full_name,'Ada');
 await s.getState().register('  ','a@example.invalid','demo-password');
 assert.equal('data' in registration.options,false);
 await s.getState().register(undefined,'a@example.invalid','demo-password');
 assert.equal('data' in registration.options,false);
 assert.equal(s.getState().ownerId,null);
 f.client.auth.resetPasswordForEmail=async(email,config)=>{reset={email,...config};return {error:null}};
 assert.equal((await s.getState().sendPasswordResetEmail(' a@example.invalid ')).success,true);
 assert.deepEqual(reset,{email:'a@example.invalid',redirectTo:'luxtra://reset-password'});
 f.client.auth.resetPasswordForEmail=async()=>({error:Error('offline')});
 assert.equal((await s.getState().sendPasswordResetEmail('a@example.invalid')).success,false);
 assert.equal(s.getState().recoveryMode,false);
});
test('two local clients see updates and deletions on sync without sharing device preferences',async()=>{
 const a=await fixture(),b=await fixture();
 a.store.setState({theme:'forest'});
 b.store.setState({theme:'ocean'});
 let rows=[];
 for(const f of [a,b]){
  const original=f.client.from;
  f.client.from=table=>{
   const q=original(table);
   if(table==='subscriptions')q.then=resolve=>Promise.resolve({data:rows,error:null}).then(resolve);
   return q;
  };
 }
 rows=[{id:'one',name:'First',amount:30,currency:'TRY',category:'General',billing_cycle:'monthly',next_billing_date:'2027-01-01',user_id:a.auth.id}];
 await a.store.getState().syncData();
 rows=[{...rows[0],name:'Updated'}];
 await b.store.getState().syncData();
 assert.equal(a.store.getState().subscriptions[0].name,'First');
 assert.equal(b.store.getState().subscriptions[0].name,'Updated');
 await a.store.getState().syncData();
 assert.equal(a.store.getState().subscriptions[0].name,'Updated');
 rows=[];
 await Promise.all([a.store.getState().syncData(),b.store.getState().syncData()]);
 for(const f of [a,b])assert.equal(f.store.getState().subscriptions.length,0);
 assert.equal(a.store.getState().theme,'forest');
 assert.equal(b.store.getState().theme,'ocean');
});
test('AI response and quota belong to the requesting account, invalid usage stays unknown',async()=>{
 const f=await fixture(),store=f.store;
 const ai=load('src/services/aiService.ts',{'./supabase':{requireSupabaseClient:()=>f.client},'../store/useStore':{useStore:store}});
 const context={subscriptions:[],tasks:[],language:'tr'};
 const data={month:'2026-12',used:2,isPro:false,reply:'  Örnek  '};
 f.client.functions={invoke:async()=>({data})};
 assert.equal(await ai.getAIInsight(context),'Örnek');
 assert.equal(store.getState().freeAiQuestionsUsed,2);
 data.used=-1;
 await assert.rejects(ai.refreshAIQuota(),/AI_UNAVAILABLE/);
 assert.equal(store.getState().aiPro,null);
 data.used=3;data.reply=' ';
 await assert.rejects(ai.getAIInsight(context),/AI_UNAVAILABLE/);
 f.client.functions.invoke=async()=>{store.getState().acceptSession({...f.auth,id:'other'});return {data:{...data,reply:'Old'}}};
 await assert.rejects(ai.getAIInsight(context),/SESSION_REQUIRED/);
 assert.equal(store.getState().freeAiQuestionResetMonth,'');
});

function reportFixture(){
 const state={ownerId:'A',user:{id:'A',isPro:true},language:'tr',tasks:[],subscriptions:[{...sub,name:'Şubat, <test>'}]};
 const calls={shared:[],deleted:[],html:'',csv:''};
 const print={printToFileAsync:async({html})=>{calls.html=html;return {uri:'cache/report.pdf'}}};
 const files={cacheDirectory:'cache/',writeAsStringAsync:async(_,text)=>{calls.csv=text},deleteAsync:async uri=>calls.deleted.push(uri)};
 const sharing={isAvailableAsync:async()=>true,shareAsync:async(uri,opts)=>calls.shared.push([uri,opts.mimeType])};
 const {shareReport}=load('src/services/reportService.ts',{
  'expo-print':print,'expo-sharing':sharing,'expo-file-system/legacy':files,
  '../store/useStore':{useStore:{getState:()=>state}},'../store/uiText':{uiText:key=>key},
  './supabase':{requireSupabaseClient:()=>({})},
  './tracking':{historyRows:async(_,owner)=>{assert.equal(owner,'A');return [{kind:'payment',title:'Past',due_date:'2026-11-01',completed_at:'2026-11-02'}]}}
 });
 return {shareReport,state,calls,sharing,print,files};
}
test('PDF and CSV use matching MIME types, preserve Turkish text, include history on request and clean up',async()=>{
 const {shareReport,calls}=reportFixture();
 await shareReport('A','pdf',true);
 await shareReport('A','csv',false);
 assert.match(calls.html,/Şubat, &lt;test&gt;/);
 assert.match(calls.html,/Past/);
 assert.equal(calls.csv.charCodeAt(0),0xfeff);
 assert.match(calls.csv,/"Şubat, <test>"/);
 assert.doesNotMatch(calls.csv,/Past/);
 assert.deepEqual(calls.shared.map(x=>x[1]),['application/pdf','text/csv']);
 assert.deepEqual(calls.deleted,calls.shared.map(x=>x[0]));
});
test('account changes cancel report sharing and failed sharing still removes the file',async()=>{
 const {shareReport,state,calls,sharing,print}=reportFixture();
 print.printToFileAsync=async()=>{state.ownerId='B';return {uri:'cache/private.pdf'}};
 await shareReport('A','pdf',false);
 assert.equal(calls.shared.length,0);
 assert.deepEqual(calls.deleted,['cache/private.pdf']);
 state.ownerId='A';
 sharing.shareAsync=async()=>{throw Error('cancelled')};
 await assert.rejects(shareReport('A','csv',false),/cancelled/);
 assert.equal(calls.deleted.length,2);
 state.user.isPro=false;
 await shareReport('A','csv',false);
 assert.equal(calls.deleted.length,2);
});

const jsxRuntime={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'fragment'};
test('home banner requires a verified free account and a visible unlocked home',()=>{
 const state={ownerId:'A'};
 let unlocked=true;
 const {AdBanner}=load('src/components/AdBanner.tsx',{
  'react/jsx-runtime':jsxRuntime,react:{useContext:()=>unlocked},'react-native':{},'expo-router':{},
  './AdVisibility':{},'../services/adService':{},'../store/uiText':{},'../store/theme':{},'../store/design':{},
  '../store/useStore':{useStore:selector=>selector(state)}
 });
 for(state.user of [undefined,{id:'A',isPro:false,proStatus:'unknown'},{id:'A',isPro:true,proStatus:'verified'},
    {id:'B',isPro:false,proStatus:'verified'}])assert.equal(AdBanner(),null);
 state.user={id:'A',isPro:false,proStatus:'verified'};
 assert.ok(AdBanner());
 unlocked=false;assert.equal(AdBanner(),null);
 unlocked=true;state.recoveryMode=true;assert.equal(AdBanner(),null);
});
function adFixture({go=false,missing=false,granted=true}={}){
 let starts=0,forms=0,loads=0;
 const info=canRequestAds=>({canRequestAds,privacyOptionsRequirementStatus:'REQUIRED'});
 const sdk={default:()=>({initialize:async()=>{starts++}}),BannerAd:'banner',TestIds:{BANNER:'demo'},
  BannerAdSize:{INLINE_ADAPTIVE_BANNER:'inline'},AdsConsent:{
   gatherConsent:async()=>{forms++;return info(granted)},
   showPrivacyOptionsForm:async()=>info(!granted),getConsentInfo:async()=>info(false)
  }};
 const ads=load('src/services/adService.ts',{
  'expo-constants':{executionEnvironment:go?'storeClient':'standalone'},
  'react-native':{Platform:{OS:'android'}},
  get 'react-native-google-mobile-ads'(){loads++;if(missing)throw Error('missing');return sdk}
 });
 return {ads,sdk,get starts(){return starts},get forms(){return forms},get loads(){return loads}};
}
test('Android waits for consent, initializes only once, uses test ads and reacts to privacy changes',async()=>{
 const f=adFixture(),ads=f.ads;
 const previous=globalThis.__DEV__;
 try{
  globalThis.__DEV__=true;
  assert.equal(ads.bannerConfig(),null);
  await Promise.all([ads.prepareAds(),ads.prepareAds()]);
  assert.equal(f.forms,1);
  assert.equal(f.starts,1);
  assert.equal(ads.bannerConfig().unitId,'demo');
  assert.equal(ads.bannerConfig().size,'inline');
  await ads.showAdOptions();
  assert.equal(ads.bannerConfig(),null);
  assert.equal(f.starts,1);
 }finally{if(previous===undefined)delete globalThis.__DEV__;else globalThis.__DEV__=previous}
});
test('Expo Go, missing ad modules and unavailable consent never initialize ads',async()=>{
 for(const options of [{go:true},{missing:true},{granted:false}]){
  const f=adFixture(options);
  await f.ads.prepareAds();
  assert.equal(f.starts,0);
  assert.equal(f.ads.bannerConfig(),null);
  if(options.go)assert.equal(f.loads,0);
  if(options.granted===false){
   assert.equal(f.ads.adSnapshot().options,true);
   await f.ads.showAdOptions();
   assert.equal(f.starts,1);
  }
 }
});
test('reset form checks the current recovery session before updating and exits recovery on success',async()=>{
 const state={ownerId:'A',recoveryMode:true};
 const useStore=Object.assign(()=>state,{getState:()=>state,setState:v=>Object.assign(state,v)});
 let id='B',route,updates=0;
 const auth={getSession:async()=>({data:{session:{user:{id}}}}),updateUser:async()=>{updates++;return {error:null}}};
 const reset=load('app/reset-password.tsx',{
  'react/jsx-runtime':jsxRuntime,'react-native':{Alert:{alert(){}}},'expo-router':{useRouter:()=>({replace:r=>route=r})},
  '../src/components/shared/AccountForm':{AccountForm:'form'},'../src/services/supabase':{requireSupabaseClient:()=>({auth})},
  '../src/store/useStore':{useStore},'../src/store/uiText':{uiText:key=>key}
 }).default;
 const {submit}=reset().props;
 await submit({password:'demo-password'});
 assert.equal(updates,0);
 id='A';
 await submit({password:'demo-password'});
 assert.equal(updates,1);
 assert.equal(route,'/');
 assert.equal(reset(),null);
});
test('Android lock discards a delayed prompt after backgrounding, retries and relocks on account change',async()=>{
 const state={isBiometricEnabled:true,ownerId:'A',tasks:[],subscriptions:[]};
 const useStore=Object.assign(fn=>fn(state),{getState:()=>state});
 let cursor=0,transition,finish;
 const slots=[],effects=[];
 const hooks={
  useState(initial){const i=cursor++;if(!(i in slots))slots[i]=initial;return [slots[i],value=>slots[i]=value]},
  useRef(initial){const i=cursor++;return slots[i]??={current:initial}},
  useEffect(fn,deps){
   const i=cursor++,old=slots[i];
   if(!old||deps.some((v,j)=>old.deps[j]!==v))effects.push(()=>{
    old?.stop?.();slots[i]={deps,stop:fn()};
   });
  }
 };
 const AppState={currentState:'active',addEventListener(_,fn){transition=fn;return {remove(){}}}};
 const screen=load('src/components/BiometricAuth.tsx',{
  './AdVisibility':{AdVisibility:{Provider:'visibility'}},
  'react/jsx-runtime':jsxRuntime,react:hooks,'react-native':{AppState,Modal:'modal'},
  'expo-local-authentication':{authenticateAsync:()=>new Promise(resolve=>finish=resolve)},
  'expo-router':{useRouter:()=>({})},'zustand/react/shallow':{useShallow:f=>f},
  '../store/useStore':{useStore},'lucide-react-native':{},'./shared/StatusPage':{StatusPage:'page'},
  '../store/uiText':{uiText:key=>key},'../services/notificationService':{NotificationService:{listen:()=>()=>{}}}
 }).default;
 function render(){
  cursor=0;
  const modal=screen({children:'private'}).props.children[1].props;
  for(const effect of effects.splice(0))effect();
  return modal;
 }
 assert.equal(render().visible,true);
 transition('background');transition('active');
 finish({success:true});await new Promise(r=>setImmediate(r));
 assert.equal(render().visible,true);
 const retry=render().children.props.button.press();
 finish({success:true});await retry;
 assert.equal(render().visible,false);
 state.ownerId='B';
 assert.equal(render().visible,true);
 finish({success:false});await new Promise(r=>setImmediate(r));
 assert.equal(render().visible,true);
});

test('registration with an immediate session synchronizes the user, while a rejected request stays signed out',async()=>{
 const f=await fixture(),s=f.store;
 s.getState().acceptSession(null);
 f.client.auth.signUp=async()=>({error:Error('offline')});
 assert.equal((await s.getState().register('Ada',f.auth.email,'demo')).success,false);
 assert.equal(s.getState().ownerId,null);
 f.client.auth.signUp=async()=>({data:{user:f.auth,session:{user:f.auth}}});
 assert.equal((await s.getState().register('Ada',f.auth.email,'demo')).success,true);
 assert.equal(s.getState().ownerId,f.auth.id);
 assert.equal(s.getState().signedOutLocally,false);
});
test('a quota rejection refreshes the monthly balance from the service',async()=>{
 const f=await fixture(),store=f.store;
 const ai=load('src/services/aiService.ts',{'./supabase':{requireSupabaseClient:()=>f.client},'../store/useStore':{useStore:store}});
 f.client.functions={invoke:async(_,request)=>request.body.action==='quota'?
  {data:{month:'2026-12',isPro:false,used:3}}:
  {error:{context:{json:async()=>({error:'LIMIT_REACHED'})}}}};
 await assert.rejects(ai.getAIInsight({subscriptions:[],tasks:[],language:'tr'}),/LIMIT_REACHED/);
 assert.equal(store.getState().freeAiQuestionsUsed,3);
 assert.equal(store.getState().freeAiQuestionResetMonth,'2026-12');
});
test('duplicate export taps produce one share sheet and no files when sharing is unavailable',async()=>{
 const {shareReport,calls,sharing}=reportFixture();
 await Promise.all([shareReport('A','csv',false),shareReport('A','csv',false)]);
 assert.equal(calls.shared.length,1);
 sharing.isAvailableAsync=async()=>false;
 await assert.rejects(shareReport('A','pdf',false),/Sharing is unavailable/);
 assert.equal(calls.html,'');
 assert.equal(calls.deleted.length,1);
});

test('AI separates full bills due this week, overdue items and annualized cost without sending names',()=>{
 const ai=load('src/services/aiService.ts');
 const context={asOf:period,language:'tr',currency:'TRY',subscriptions:[
   bill('hidden-z',1200,14,{billingCycle:'yearly'}),bill('hidden-x',40,20),bill('hidden-y',50,21),
   bill('hidden-older',90,13),bill('hidden-paid',10,13,{isPaid:true})],
   tasks:[{title:'secret',dueDate:bill('b',1,16).nextBillingDate},
    {title:'secret',dueDate:bill('c',2,10).nextBillingDate,isRecurring:true},
    {title:'secret',dueDate:bill('d',3,10).nextBillingDate,isCompleted:true,isRecurring:true}]};
 const basis=ai.insightBasis(context);
 assert.deepEqual(basis.week,{amount:1240,payments:2,tasks:1});
 assert.deepEqual(basis.late,{amount:90,payments:1,tasks:1});
 assert.equal(basis.recurring,1);
 assert.equal(basis.totalMonthly,290);
 const prompt=ai.buildPrompt(context);
 assert.doesNotMatch(prompt,/1240|290|TRY/);
 assert.doesNotMatch(prompt,/hidden|secret|Music/);
});

test('banner waits for a measured safe width, requests non-personalized ads and removes failed slots',()=>{
 const state={ownerId:'A',user:{id:'A',isPro:false,proStatus:'verified'}};
 const slots=[];
 let cursor=0,starts=0;
 const react={
  useContext:()=>true,useCallback:cb=>cb,useSyncExternalStore:()=>({ready:true}),
  useState(initial){const i=cursor++;if(!(i in slots))slots[i]=initial;return [slots[i],v=>slots[i]=v]}
 };
 const {AdBanner}=load('src/components/AdBanner.tsx',{
  'react/jsx-runtime':jsxRuntime,react,'react-native':{View:'view',Text:'text'},'expo-router':{useFocusEffect:cb=>cb()},
  './AdVisibility':{},'../services/adService':{prepareAds:()=>starts++,bannerConfig:()=>({BannerAd:'banner',unitId:'demo',size:'inline'})},
  '../store/uiText':{uiText:key=>key},'../store/theme':{useThemeColors:()=>({})},'../store/design':{type:{}},
  '../store/useStore':{useStore:selector=>selector(state)}
 });
 function render(){cursor=0;return AdBanner().type()}
 const layout=width=>render().props.onLayout({nativeEvent:{layout:{width}}});
 layout(290);
 assert.equal(render().props.children,null);
 assert.equal(starts,0);
 layout(360);
 const ad=render().props.children.props.children[1].props;
 assert.equal(ad.width,360);
 assert.equal(ad.maxHeight,100);
 assert.equal(ad.requestOptions.requestNonPersonalizedAdsOnly,true);
 ad.onAdFailedToLoad();
 assert.equal(render(),null);
});
test('native storage keeps the original record on encryption or decryption failure',async()=>{
 let original='previous';
 const storage=load('src/services/sessionStorage.ts',{
  'react-native':{Platform:{OS:'android'}},
  '@react-native-async-storage/async-storage':{getItem:async()=>original,setItem:async(_,v)=>{original=v}},
  'expo-secure-store':{getItemAsync:async()=>'mock'},
  'expo-crypto':{AESEncryptionKey:{import:async()=>({})},aesEncryptAsync:async()=>{throw Error('unavailable')},
    AESSealedData:{fromCombined:v=>v},aesDecryptAsync:async()=>{throw Error('unavailable')}}
 }).sessionStorage;
 for(const value of ['previous','luxtra.enc.1.unreadable']){
   original=value;
   await assert.rejects(storage.getItem('luxtra-storage'),/unavailable/);
   assert.equal(original,value);
 }
});
test('Only owner-scoped image paths are eligible for signed links',()=>{
 const {ownAvatar,PHOTO_URL_SECONDS}=load('src/services/avatar.ts');
 assert.equal(PHOTO_URL_SECONDS,300);
 for(const path of ['u/profile-123.jpg','u/avatar.png','u/profile.webp'])assert.equal(ownAvatar('u',path),true);
 for(const path of [null,{},'v/profile.jpg','u/other/a.jpg','u/photo.svg','https://example.invalid/photo.png'])assert.equal(ownAvatar('u',path),false);
});

test('Profile is rebuilt after verification and only changed metadata is sent',async()=>{
 const f=await fixture(),s=f.store;
 assert.equal(s.getState().user.name,'A');
 assert.equal(f.saved.user,null);
 await s.getState().updateProfile({name:'A',email:f.auth.email});
 assert.equal(f.updates.length,0);
 await s.getState().updateProfile({avatar:'owner-a/profile.jpg'});
 assert.deepEqual(f.updates[0],{data:{avatar_url:'owner-a/profile.jpg'}});
 await assert.rejects(s.getState().updateProfile({avatar:'owner-b/private.jpg'}),/INVALID_AVATAR/);
 await s.getState().updateProfile({name:' '});
 assert.deepEqual(f.updates[1],{data:{full_name:null}});
 await s.getState().updateProfile({name:'A',email:'change@example.invalid'});
 assert.deepEqual(f.updates[2],{email:'change@example.invalid'});
 s.getState().acceptSession({...f.auth,user_metadata:{full_name:42,avatar_url:'https://example.invalid/avatar'}});
 assert.equal(s.getState().user.name,'');
 assert.equal(s.getState().user.avatar,undefined);
 assert.equal(f.saved.user,null);
});

test('Interrupted ad preferences suspend requests until the next successful consent check',async()=>{
 const f=adFixture();
 await f.ads.prepareAds();
 f.sdk.AdsConsent.showPrivacyOptionsForm=async()=>{throw Error('offline')};
 await assert.rejects(f.ads.showAdOptions(),/offline/);
 assert.equal(f.ads.adSnapshot().ready,false);
 assert.equal(f.ads.adSnapshot().options,true);
 await f.ads.prepareAds();
 assert.equal(f.forms,2);
 assert.equal(f.starts,1);
 assert.equal(f.ads.adSnapshot().ready,true);
});

test('One missing membership source cannot classify a native user as free',async()=>{
 const f=await fixture(),s=f.store;
 let server=false,store=null;
 f.purchase.checkProStatus=async()=>store;
 f.client.from=()=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>server===null?{error:Error('offline')}:{data:{active:server}}};return q};
 await s.getState().refreshProStatus();
 assert.equal(s.getState().user.proStatus,'unknown');
 store=false;server=null;
 await s.getState().refreshProStatus();
 assert.equal(s.getState().user.proStatus,'unknown');
 server=false;
 await s.getState().refreshProStatus();
 assert.equal(s.getState().user.proStatus,'verified');
 assert.equal(s.getState().user.isPro,false);
});

test('Delayed free result cannot overwrite a newer confirmed subscription',async()=>{
 const f=await fixture(),s=f.store;
 let finish;
 f.client.from=()=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:{active:false}})};return q};
 f.purchase.checkProStatus=()=>new Promise(resolve=>{finish=resolve});
 const slow=s.getState().refreshProStatus();
 await new Promise(r=>setImmediate(r));
 f.purchase.checkProStatus=async()=>true;
 f.client.from=()=>{const q={select:()=>q,eq:()=>q,maybeSingle:async()=>({data:{active:true}})};return q};
 await s.getState().refreshProStatus();
 finish(false);await slow;
 assert.equal(s.getState().user.isPro,true);
 assert.equal(s.getState().user.proStatus,'verified');
});

test('Invalid exchange rates, mismatched bases and overflows never produce monetary totals',async t=>{
 const {CurrencyService}=load('src/services/currencyService.ts');
 const {valueRecords}=load('src/hooks/useValuedSubscriptions.ts',{react:{},'../services/currencyService':{}});
 let response;
 t.mock.method(globalThis,'fetch',async()=>Response.json(response));
 for(const rate of [-1,0,'3',Number.MAX_VALUE,null]){
   response={result:'success',rates:{TRY:rate}};
   await assert.rejects(CurrencyService.convertAmount(10,'USD','TRY'),/RATES_UNAVAILABLE/);
   assert.equal(valueRecords([{amount:10,currency:'USD'}],'TRY',{USD_TRY:rate}).ready,false);
 }
 response={result:'success',base_code:'EUR',rates:{TRY:2}};
 assert.equal(await CurrencyService.getRates('USD'),null);
});
test('AI quota transport failure clears the previous entitlement and month',async()=>{
 const f=await fixture(),store=f.store;
 const ai=load('src/services/aiService.ts',{'./supabase':{requireSupabaseClient:()=>f.client},'../store/useStore':{useStore:store}});
 store.setState({aiPro:true,freeAiQuestionResetMonth:'2026-01'});
 f.client.functions={invoke:async()=>{throw Error('offline')}};
 await assert.rejects(ai.refreshAIQuota(),/AI_UNAVAILABLE/);
 assert.equal(store.getState().aiPro,null);
 assert.equal(store.getState().freeAiQuestionResetMonth,'');
});
test('Timeline buckets preserve day, kind and id ordering without mutating the source',()=>{
 const input=[['z','task',17],['b','task',16],['a','payment',16],['a','task',16],['x','payment',17]].map(([id,kind,d])=>({id,kind,date:new Date(2026,11,d,12).toISOString()}));
 const original=JSON.stringify(input);
 assert.deepEqual(agenda.groupTimeline(input,period).flatMap(g=>g.data.map(i=>i.kind+i.id)),['paymenta','taska','taskb','paymentx','taskz']);
 assert.equal(JSON.stringify(input),original);
});

test('Only registration requires active agreement acceptance',()=>{
 const {requiresAgreement}=load('src/utils/accountForm.ts');
 assert.equal(requiresAgreement('register',false),true);
 assert.equal(requiresAgreement('register',true),false);
 for(const mode of ['login','reset'])assert.equal(requiresAgreement(mode,false),false);
});
