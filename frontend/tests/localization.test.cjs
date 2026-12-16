const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
function load(file){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.resolve(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require:()=>load('src/store/translations/uiCatalog.ts')});return exports;}
const {uiCatalog}=load('src/store/translations/uiCatalog.ts');
test('supplemental interface catalog covers all six additional languages and preserves placeholders',()=>{
 const vars=s=>[...s.matchAll(/\{\d+\}/g)].map(m=>m[0]).sort().join(',');
 for(const [key,translations]of Object.entries(uiCatalog))for(const lang of ['es','de','fr','it','pt','ar']){assert.ok(translations[lang]?.trim(),`${lang}: ${key}`);assert.equal(vars(translations[lang]),vars(key),`${lang} placeholders: ${key}`)}
 const {translateUi}=load('src/store/translations/translateUi.ts');assert.equal(translateUi('de','Due in {0} days','{0} gün sonra',[3]),'Fällig in 3 Tagen');assert.equal(translateUi('tr','Due in {0} days','{0} gün sonra',[3]),'3 gün sonra');
});
test('all literal interface translation calls have translations',()=>{
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isDirectory())walk(p);else if(/\.tsx?$/.test(p)){const source=fs.readFileSync(p,'utf8'),ast=ts.createSourceFile(p,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);function visit(n){if(ts.isCallExpression(n)&&n.expression.getText(ast)==='uiText'&&ts.isStringLiteral(n.arguments[0]))assert.ok(uiCatalog[n.arguments[0].text],`${p}: ${n.arguments[0].text}`);ts.forEachChild(n,visit)}visit(ast)}}}
 walk(path.resolve(__dirname,'../app'));walk(path.resolve(__dirname,'../src/components'));
});
