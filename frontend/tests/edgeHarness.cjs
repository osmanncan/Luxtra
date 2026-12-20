const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
function edge(name,{env={},admin={},fetch=async()=>{throw Error('Unexpected fetch')}}={}) {
 let handler;const source=fs.readFileSync(path.resolve(__dirname,'../../backend/supabase/functions',name,'index.ts'),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports:{},Request,Response,AbortSignal,TextDecoder,Date,Set,fetch,console:{warn(){},error(){}},Deno:{env:{get:key=>env[key]}},require:name=>name.includes('http/server')?{serve:fn=>handler=fn}:{createClient:()=>admin}});return handler;
}
module.exports={edge};
