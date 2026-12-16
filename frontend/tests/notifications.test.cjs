const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
function fixture(expoGo=false,os='android'){
 let scheduled=[{identifier:'old',content:{data:{localId:'old'}}}],cancelled=[];
 const native={AndroidImportance:{MAX:5},setNotificationChannelAsync:async()=>{},setNotificationHandler(){},getAllScheduledNotificationsAsync:async()=>scheduled,getPermissionsAsync:async()=>({status:'granted'}),cancelScheduledNotificationAsync:async id=>{cancelled.push(id);scheduled=scheduled.filter(n=>n.identifier!==id)},SchedulableTriggerInputTypes:{DATE:'date'},scheduleNotificationAsync:async n=>{scheduled.push(n);return n.identifier}};
 function load(file){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,{exports,Date,Promise,console,require:name=>name==='expo-constants'?{executionEnvironment:expoGo?'storeClient':'standalone'}:name==='react-native'?{Platform:{OS:os}}:name==='expo-notifications'?native:load('src/utils/dates.ts')});return exports;}
 return {native,service:load('src/services/notificationService.ts').NotificationService,get scheduled(){return scheduled},cancelled};
}
const state={ownerId:'owner',notificationsEnabled:true,notificationTime:'08:30',language:'tr',subscriptions:[{id:'sub',name:'Renewal',nextBillingDate:'2099-03-31T12:00:00',reminderMonths:1}],tasks:[{id:'done',title:'Done',dueDate:'2099-01-01T12:00:00',isCompleted:true}]};
test('reminders replace old schedules, clamp months, honor time, skip completed records and clear on logout/disable',async()=>{
 const f=fixture();await f.service.reconcile(state);assert.deepEqual(f.cancelled,['old']);assert.equal(f.scheduled.length,1);const date=f.scheduled[0].trigger.date;assert.equal(date.getMonth(),1);assert.equal(date.getDate(),28);assert.equal(date.getHours(),8);assert.equal(date.getMinutes(),30);
 await f.service.reconcile({...state,notificationTime:'15:00'});assert.equal(f.scheduled[0].trigger.date.getHours(),15);
 await f.service.reconcile({...state,notificationsEnabled:false});assert.equal(f.scheduled.length,0);
 await f.service.reconcile(state);await f.service.reconcile({...state,ownerId:null});assert.equal(f.scheduled.length,0);
});
test('Expo Go never reports a successfully scheduled reminder',async()=>{const f=fixture(true);assert.equal(await f.service.requestPermissions(),false);assert.equal(await f.service.scheduleNotification('test','title','body',new Date('2099-01-01')),null)});

test('permission and actual scheduled records are reported separately',async()=>{
 const f=fixture();
 const result=await f.service.reconcile(state);
 assert.equal(result.permitted,true);assert.equal(result.scheduled[0],'sub');
 f.native.scheduleNotificationAsync=async()=>null;
 assert.equal(f.scheduled[0].content.body,'Hatırlatıcı');
 const failed=await f.service.reconcile({...state,notificationTime:'12:00'});
 assert.equal(failed.scheduled.length,0);assert.equal(failed.failed[0],'sub');assert.equal(f.scheduled.length,1);
 f.native.getPermissionsAsync=async()=>({status:'denied'});
 assert.equal((await f.service.reconcile(state)).permitted,false);
});

test('Android creates the channel before requesting permission and binds both reminder kinds',async()=>{
 const f=fixture(),order=[];
 f.native.setNotificationChannelAsync=async(id,config)=>{order.push(id);assert.equal(config.importance,5)};
 f.native.getPermissionsAsync=async()=>({status:'undetermined'});
 f.native.requestPermissionsAsync=async()=>{order.push('permission');return {status:'granted'}};
 assert.equal(await f.service.requestPermissions(),true);
 assert.deepEqual(order,['default','permission']);
 f.native.getPermissionsAsync=async()=>({status:'granted'});
 const current={...state,tasks:[{...state.subscriptions[0],title:'Due',dueDate:state.subscriptions[0].nextBillingDate}]};
 await f.service.reconcile(current);
 assert.equal(f.scheduled.length,2);
 assert.equal(new Set(f.scheduled.map(x=>x.identifier)).size,2);
 for(const n of f.scheduled)assert.equal(n.trigger.channelId,'default');
 await f.service.reconcile(current);
 assert.equal(f.scheduled.length,2);
});
test('cold-start and live taps on the same notification open once, and stop after cleanup',async()=>{
 const f=fixture(),opened=[];
 let receive,removed=false;
 const response={notification:{request:{identifier:'1',content:{data:{id:'sub'}}}}};
 f.native.getLastNotificationResponseAsync=async()=>response;
 f.native.clearLastNotificationResponseAsync=async()=>{};
 f.native.addNotificationResponseReceivedListener=fn=>{receive=fn;return {remove(){removed=true}}};
 const stop=f.service.listen(data=>opened.push(data.id));
 receive(response);
 await new Promise(resolve=>setImmediate(resolve));
 stop();
 receive({notification:{request:{identifier:'2',content:{data:{id:'other'}}}}});
 assert.deepEqual(opened,['sub']);
 assert.equal(removed,true);
});
