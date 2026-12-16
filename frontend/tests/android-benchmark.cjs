const fs=require('node:fs'),ts=require('typescript'),path=require('node:path'),vm=require('node:vm'),{performance}=require('node:perf_hooks');
const cache={};
function load(name){
 const file=path.resolve(name+'.ts');
 if(cache[file])return cache[file];
 const exports=cache[file]={};
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 vm.compileFunction(code,['exports','require'])(exports,n=>load(path.resolve(path.dirname(file),n)));
 return exports;
}
const agenda=load('src/utils/agenda'),overview=load('src/utils/overview'),spending=load('src/utils/spending');
const now=new Date(2026,11,15,12),subs=Array.from({length:5000},(_,i)=>({id:String(i),amount:i+0.25,category:'music',currency:'TRY',name:'Item '+i,billingCycle:'monthly',nextBillingDate:new Date(2026,11,1+((i*53)%91),12).toISOString()}));
const tasks=subs.map(s=>({id:'t'+s.id,title:s.name,dueDate:s.nextBillingDate}));
const active=agenda.activeItems(subs,tasks);
const cases={
 timeline:()=>agenda.groupTimeline(active,now),
 spending:()=>spending.filterSubscriptions(subs,subs,spending.initialFilters,'','tr',now),
 overview:()=>overview.overview(subs,tasks,now),
 money:()=>subs.slice(0,500).map(s=>overview.money(s.amount,'TRY','tr'))
};
const report={};
for(const [key,fn] of Object.entries(cases)){
 fn();global.gc();const start=process.memoryUsage().heapUsed;const samples=[];
 for(let i=0;i<7;i++){const t=performance.now();fn();samples.push(performance.now()-t);}
 global.gc();
 report[key]={medianMs:+samples.sort((a,b)=>a-b)[3].toFixed(2),retainedKB:Math.round((process.memoryUsage().heapUsed-start)/1024)};
}
console.log(JSON.stringify(report));