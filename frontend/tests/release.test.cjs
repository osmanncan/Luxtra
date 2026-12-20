const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

test('one Expo project, consistent versions and native identifiers', () => {
  for (const name of ['app.json', 'eas.json']) {
    assert.equal(fs.existsSync(path.resolve(__dirname, '../..', name)), false, name);
  }
  const {expo} = require('../app.json');
  const eas = require('../eas.json');
  const lock = require('../package-lock.json');
  for (const entry of [require('../package.json'), lock, lock.packages['']]) {
    assert.equal(entry.version, expo.version);
  }
  assert.equal(expo.ios.bundleIdentifier, 'com.luxtra.app');
  assert.equal(expo.android.package, expo.ios.bundleIdentifier);
  assert.equal(expo.owner,'osmancann');
  assert.equal(expo.extra.eas.projectId, '4ea4c4e1-a84a-4fb0-a168-b2b1e11bc40a');
  assert.equal(eas.cli.appVersionSource, 'remote');
  assert.equal(eas.build.production.autoIncrement, true);
});

test('touchable controls expose roles and icon-only buttons have names', () => {
  const issues = [];
  for (const dir of ['app', 'src/components']) {
    const root = path.resolve(__dirname, '..', dir);
    for (const file of fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.tsx'))) {
      const source = ts.createSourceFile(file, fs.readFileSync(path.join(root,file),'utf8'), ts.ScriptTarget.Latest, true);
      function visit(node) {
        const tag = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null;
        if (tag?.tagName.getText() === 'TouchableOpacity') {
          const attrs = tag.attributes.properties.map(p=>p.name?.getText());
          const pos = file + ':' + (source.getLineAndCharacterOfPosition(tag.getStart()).line+1);
          if (!attrs.includes('accessibilityRole')) issues.push(pos+' role');
          if (!attrs.includes('accessibilityLabel') && !node.getText().includes('<Text')) issues.push(pos+' label');
        }
        ts.forEachChild(node,visit);
      }
      visit(source);
    }
  }
  assert.deepEqual(issues, []);
});

test('Android preview and Play profiles select APK and AAB with restricted permissions',()=>{
 const {build}=require('../eas.json');
 assert.equal(build.preview.android.buildType,'apk');
 assert.equal(build.preview.distribution,'internal');
 assert.equal(build.production.android.buildType,'app-bundle');
 const {android}=require('../app.json').expo;
 assert.equal(android.allowBackup,false);
 assert.ok(android.permissions.includes('com.android.vending.BILLING'));
 for(const permission of ['CAMERA','RECORD_AUDIO','READ_MEDIA_IMAGES','READ_MEDIA_VIDEO','READ_EXTERNAL_STORAGE','WRITE_EXTERNAL_STORAGE','SYSTEM_ALERT_WINDOW']){
   assert.ok(android.blockedPermissions.includes('android.permission.'+permission));
 }
});
const publishing=path.resolve(__dirname,'../../publishing');
const play=path.join(publishing,'google-play');
test('GitHub Pages keeps bilingual published pages separate from unreleased drafts',()=>{
 for(const file of ['index.html','account-deletion.html']){
  const read=dir=>fs.readFileSync(path.join(dir,file),'utf8').replace(/\r\n/g,'\n');
  const live=read(path.resolve(publishing,'../docs'));
  assert.doesNotMatch(live,/Yerel taslak|Local draft/i);
  for(const lang of ['tr','en'])assert.ok(live.includes('id="lang-'+lang+'"'),file);
  assert.ok(live.includes('mailto:osmancann25@gmail.com'),file);
  assert.doesNotMatch(read(path.join(publishing,'docs')),/Yerel taslak|Local draft/i,file);
 }
});
test('Play listing drafts have valid lengths and no embedded store prices',()=>{
 for(const locale of ['tr-TR','en-US']){
  for(const [name,limit] of Object.entries({title:30,'short-description':80,'full-description':4000,'release-notes':500})){
   const value=fs.readFileSync(path.join(play,locale,name+'.txt'),'utf8').trim();
   assert.ok(value.length>0&&value.length<=limit,locale+' '+name);
   assert.doesNotMatch(value,/₺|€|App Store|TestFlight|https?:/i);
  }
 }
});
test('Play icon, feature and four phone drafts have correct PNG headers and dimensions',()=>{
 function inspect(name,width,height,colorType,maxBytes){
  const bytes=fs.readFileSync(path.join(play,name));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),width,name);
  assert.equal(bytes.readUInt32BE(20),height,name);
  assert.equal(bytes[24],8);
  assert.equal(bytes[25],colorType);
  assert.ok(bytes.length<=maxBytes);
 }
 inspect('icon.png',512,512,6,1024*1024);
 inspect('feature.png',1024,500,2,15*1024*1024);
 const drafts=fs.readdirSync(path.join(play,'taslak')).filter(n=>n.endsWith('.png'));
 assert.equal(drafts.length,4);
 for(const file of drafts)inspect('taslak/'+file,1080,1920,2,8*1024*1024);
});
test('privacy and deletion drafts share the Android contact and link both language sections',()=>{
 const read=name=>fs.readFileSync(path.join(publishing,'docs',name+'.html'),'utf8');
 const policy=read('index'),deletion=read('account-deletion');
 assert.ok(policy.includes('href="account-deletion.html"'));
 assert.ok(policy.includes('href="account-deletion.html#en"'));
 assert.match(policy,/yaklaşık konum/);
 assert.match(policy,/approximate location/);
 for(const html of [policy,deletion]){
  assert.ok(html.includes('mailto:osmancann25@gmail.com'));
  assert.doesNotMatch(html,/Apple App Store|Google\/Apple/);
 }
 assert.equal(deletion.split('https://play.google.com/store/account/subscriptions').length,3);
});

test('live ad units are reserved for production and Android defers ad measurement',()=>{
 const {build}=require('../eas.json');
 for(const name of ['preview','development','playTest','production']){
  assert.equal(build[name].env.EXPO_PUBLIC_LUXTRA_LIVE_ADS,name==='production'?'true':'false');
 }
 const plugin=require('../withAndroidAds.js');
 const config=plugin({name:'Luxtra',slug:'Luxtra'},{androidAppId:'demo'});
 const manifest={manifest:{$:{},application:[{$:{'android:name':'.MainApplication'}}]}};
 return config.mods.android.manifest({modResults:manifest,modRequest:{platform:'android',modName:'manifest'}}).then(result=>{
  const meta=result.modResults.manifest.application[0]['meta-data'];
  const delay=meta.find(item=>item.$['android:name']==='com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT');
  assert.equal(delay.$['android:value'],'true');
 });
});

test('KVKK controller, revision status, transfers and disabled backup schedule match both app and web',()=>{
 const app=fs.readFileSync(path.resolve(__dirname,'../app/policies.tsx'),'utf8');
 const policy=fs.readFileSync(path.join(publishing,'docs/index.html'),'utf8');
 const deletion=fs.readFileSync(path.join(publishing,'docs/account-deletion.html'),'utf8');
 for(const page of [policy,deletion,app]){
   for(const value of ['Osmancan Altınkaynak','osmancann25@gmail.com','30 gün','30 days'])assert.ok(page.includes(value),value);
   assert.doesNotMatch(page,/Yerel taslak|Local draft|kabul etmiş sayılırsınız|by using this app you agree/i);
 }
 for(const page of [policy,app])for(const name of ['Otomatik yerel yedekleme ve süreye bağlı otomatik silme durduruldu','Automatic local backups and scheduled deletion have stopped','OneDrive’a otomatik yedek gönderimi durduruldu','Automatic backups to Microsoft OneDrive have stopped','Supabase','Gemini','RevenueCat','m.9','m.11','m.5/2-c'])assert.ok(page.includes(name),name);
 for(const page of [policy,deletion]){
   assert.equal(page.match(/id="lang-tr"/g)?.length,1);
   assert.equal(page.match(/id="lang-en"/g)?.length,1);
 }
});

test('Every Turkish and English agreement, privacy and deletion paragraph matches the local web draft',()=>{
 const source=fs.readFileSync(path.resolve(__dirname,'../app/policies.tsx'),'utf8').split('const copy=')[1];
 const copy=JSON.parse(source.slice(0,source.lastIndexOf('}')+1));
 for(const language of ['tr','en'])for(const [index,file] of [[0,'index'],[1,'index'],[2,'account-deletion']]){
   const web=fs.readFileSync(path.join(publishing,'docs',file+'.html'),'utf8');
   const section=web.split('id="lang-'+language+'"')[1].split('id="lang-')[0];
   assert.ok(copy[language][index].length);
   for(const paragraph of copy[language][index])assert.ok(section.includes(paragraph),language+' '+file+' '+paragraph.slice(0,35));
 }
});

test('Local Android manifest follows backup, blocked permissions and ad measurement settings when generated',async t=>{
 const manifest=path.resolve(__dirname,'../android/app/src/main/AndroidManifest.xml');
 if(!fs.existsSync(manifest))return t.skip('Managed Expo checkout without generated Android directory');
 const api=require('expo/config-plugins').AndroidConfig.Manifest;
 const doc=await api.readAndroidManifestAsync(manifest);
 const app=api.getMainApplicationOrThrow(doc);
 assert.equal(app.$['android:allowBackup'],'false');
 for(const permission of require('../app.json').expo.android.blockedPermissions){
   const entries=doc.manifest['uses-permission'].filter(p=>p.$['android:name']===permission);
   assert.ok(entries.length&&entries.every(p=>p.$['tools:node']==='remove'),permission);
 }
 assert.equal(app['meta-data'].find(m=>m.$['android:name']==='com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT')?.$['android:value'],'true');
});
