const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
function fixture(os="android"){const urls=[];let apiKey;let current=null,fail=false,configured=0,buys=0;const sdk={
 getOfferings:async()=>({current:{availablePackages:[{packageType:'MONTHLY'},{packageType:'ANNUAL'}]}}),
 restorePurchases:async()=>({entitlements:{active:{'Luxtra Pro':{}}}}),
 configure:options=>{apiKey=options.apiKey;configured++},logIn:async id=>{current=id},logOut:async()=>{current=null},getCustomerInfo:async()=>{if(fail)throw Error('offline');return {entitlements:{active:{'Luxtra Pro':{}}}}},purchasePackage:async()=>{buys++;return {customerInfo:{entitlements:{active:{'Luxtra Pro':{}}}}}}};const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.resolve(__dirname,'../src/services/purchaseService.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Promise,process:{env:{EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID:'android-demo',EXPO_PUBLIC_REVENUE_CAT_API_KEY_IOS:'ios-demo'}},console:{log(){},warn(){},error(){}},require:name=>name==='react-native'?{NativeModules:{RNPurchases:{}},Platform:{OS:os,select:o=>o[os]},Linking:{openURL:async url=>urls.push(url)}}:{default:sdk}});return {urls,sdk,get apiKey(){return apiKey},service:exports.PurchaseService,get configured(){return configured},get buys(){return buys},get current(){return current},set fail(x){fail=x}};}
test('purchases require matching identity, initialize once and preserve unknown status on connection failure',async()=>{
 const f=fixture(),p=f.service;await p.initialize();await p.initialize();assert.equal(f.configured,1);
 assert.equal((await p.purchasePackage({},'a')).success,false);assert.equal(f.buys,0);
 await p.identifyUser('a');assert.equal(await p.checkProStatus('a'),true);f.fail=true;assert.equal(await p.checkProStatus('a'),null);f.fail=false;
 await Promise.all([p.identifyUser('b'),p.identifyUser('c')]);assert.equal(f.current,'c');assert.equal(await p.checkProStatus('a'),null);assert.equal((await p.purchasePackage({},'a')).success,false);assert.equal((await p.purchasePackage({},'c')).success,true);
 await p.logout();assert.equal(await p.checkProStatus('c'),null);
});

test('monthly and annual offers are returned and restore requires the identified user',async()=>{
 const p=fixture().service;
 await p.identifyUser('A');
 assert.deepEqual((await p.getPackages()).map(item=>item.packageType),['MONTHLY','ANNUAL']);
 assert.equal(await p.restorePurchases('A'),true);
 await assert.rejects(p.restorePurchases('B'),/PURCHASE_ACCOUNT_NOT_READY/);
});

test('Android uses its own key, opens Play subscriptions and keeps cancelled purchases inactive',async()=>{
 const f=fixture();
 await f.service.identifyUser('A');
 assert.equal(f.apiKey,'android-demo');
 await f.service.manageSubscription();
 assert.deepEqual(f.urls,['https://play.google.com/store/account/subscriptions']);
 f.sdk.purchasePackage=async()=>{throw {userCancelled:true}};
 const result=await f.service.purchasePackage({},'A');
 assert.equal(result.success,false);
 assert.equal(result.error,'USER_CANCELLED');
 f.sdk.restorePurchases=async()=>({entitlements:{active:{}}});
 assert.equal(await f.service.restorePurchases('A'),false);
});

test('RevenueCat identity stays with the purchaser until the Play operation finishes',async()=>{
 for(const operation of ['purchasePackage','restorePurchases']){
  const f=fixture(),p=f.service;
  await p.identifyUser('a');
  let finish;
  f.sdk[operation]=()=>new Promise(resolve=>{finish=resolve});
  const transaction=operation==='purchasePackage'?p.purchasePackage({},'a'):p.restorePurchases('a');
  await new Promise(r=>setImmediate(r));
  const next=p.identifyUser('b');
  await new Promise(r=>setImmediate(r));
  assert.equal(f.current,'a');
  const info={entitlements:{active:{'Luxtra Pro':{}}}};
  finish(operation==='purchasePackage'?{customerInfo:info}:info);
  await transaction;await next;
  assert.equal(f.current,'b');
  assert.equal(await p.checkProStatus('a'),null);
 }
});
