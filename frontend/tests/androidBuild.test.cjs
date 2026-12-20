const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
function load(fetch){
 const source=fs.readFileSync(path.join(__dirname,'../src/utils/androidBuild.ts'),'utf8');
 const exports={};
 vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
  {exports,fetch,process:{env:{EXPO_PUBLIC_SUPABASE_URL:'https://test.invalid/',EXPO_PUBLIC_SUPABASE_ANON_KEY:'example'}}});
 return exports;
}
test('Android gate reads only the public minimum, compares native builds and retries on failure',async()=>{
 const signal=new AbortController().signal;
 let value=42;
 const {checkBuild,buildHeaders}=load(async(url,options)=>{
   assert.equal(url,'https://test.invalid/rest/v1/rpc/minimum_android_build');
   assert.equal(options.signal,signal);
   assert.equal(options.headers.Authorization,undefined);
   assert.equal(options.body,'{}');
   return Response.json(value);
 });
 assert.equal(buildHeaders('42')['x-luxtra-build'],'42');
 assert.equal(await checkBuild('41',signal),'required');
 for(const build of ['42','43','100'])assert.equal(await checkBuild(build,signal),'allowed');
 for(const build of [null,'','1.1.1','0','2147483648'])assert.equal(await checkBuild(build,signal),'retry');
 for(value of [null,'42',false,-1,1.5,{},2200000000])assert.equal(await checkBuild('41',signal),'retry');
 value=0;
 assert.equal(await checkBuild('1',signal),'allowed');
 for(const fetch of [async()=>{throw Error('offline')},async()=>new Response('0',{status:503}),async()=>new Response('invalid')])
   assert.equal(await load(fetch).checkBuild('41',signal),'retry');
});
test('Play opens the exact Android listing with browser fallback and reports total failure',async()=>{
 const {openPlay}=load();
 const urls=[];
 await openPlay(async url=>{urls.push(url);if(url.startsWith('market:'))throw Error('unavailable')});
 assert.deepEqual(urls,['market://details?id=com.luxtra.app','https://play.google.com/store/apps/details?id=com.luxtra.app']);
 await assert.rejects(openPlay(async()=>{throw Error('offline')}),/offline/);
});
