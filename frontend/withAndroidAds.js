// AdMob is linked only on Android. Keep iOS free of test identifiers and tracking prompts.
const {AndroidConfig,withAndroidManifest}=require('expo/config-plugins');
module.exports=(config,{androidAppId})=>withAndroidManifest(config,mod=>{
 if (!androidAppId) throw new Error('Android AdMob ID missing');
 const doc=mod.modResults;
 AndroidConfig.Manifest.ensureToolsAvailable(doc);
 const app=AndroidConfig.Manifest.getMainApplicationOrThrow(doc);
 const metadata=app['meta-data']??=[];
 const values={
   APPLICATION_ID:androidAppId,
   DELAY_APP_MEASUREMENT_INIT:'true',
   'flag.OPTIMIZE_INITIALIZATION':'true',
   'flag.OPTIMIZE_AD_LOADING':'true',
 };
 for(const [key,value] of Object.entries(values)){
   const name='com.google.android.gms.ads.'+key;
   const item=metadata.find(r=>r.$['android:name']===name);
   const attrs={'android:name':name,'android:value':value,'tools:replace':'android:value'};
   if(item) Object.assign(item.$,attrs);
   else metadata.push({$:attrs});
 }
 return mod;
});
