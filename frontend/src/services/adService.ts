import Constants from 'expo-constants';
import {Platform} from 'react-native';

type Ads=typeof import('react-native-google-mobile-ads');
type Consent=import('react-native-google-mobile-ads').AdsConsentInfo;
const listeners=new Set<()=>void>();
let state={ready:false,options:false};
let pending:Promise<void>|undefined;
let initialized=false;
let checked=false;
let sdk:Ads|undefined;

export const adSnapshot=()=>state;
export function subscribeAds(fn:()=>void){
  listeners.add(fn);
  return ()=>{listeners.delete(fn)};
}
function update(ready:boolean,options:boolean){
  state={ready,options};
  listeners.forEach(fn=>fn());
}
export function bannerConfig(){
  if(!state.ready || !sdk)return null;
  const live=!__DEV__ && process.env.EXPO_PUBLIC_LUXTRA_LIVE_ADS==='true';
  return {BannerAd:sdk.BannerAd,size:sdk.BannerAdSize.INLINE_ADAPTIVE_BANNER,
    unitId:live?'ca-app-pub-9012359046048383/3137109540':sdk.TestIds.BANNER};
}
async function applyConsent(ads:Ads,info:Consent){
  const options=info.privacyOptionsRequirementStatus==='REQUIRED';
  checked=true;
  update(false,options);
  if(!info.canRequestAds)return;
  if(!initialized){
    await ads.default().initialize();
    initialized=true;
  }
  update(true,options);
}
export function prepareAds(){
  if(Platform.OS!=='android'||Constants.executionEnvironment==='storeClient'||checked)return;
  if(pending)return pending;
  pending=(async()=>{
    try{
      const ads=sdk??=require('react-native-google-mobile-ads') as Ads;
      let info:Consent;
      try{info=await ads.AdsConsent.gatherConsent()}
      catch{info=await ads.AdsConsent.getConsentInfo()}
      await applyConsent(ads,info);
    }catch{checked=false;update(false,state.options)}
  })().finally(()=>{pending=undefined});
  return pending;
}
export async function showAdOptions(){
  if(!sdk||!state.options||pending)return;
  const ads=sdk;
  update(false,true);
  pending=(async()=>{
    try{
      const info=await ads.AdsConsent.showPrivacyOptionsForm();
      await applyConsent(ads,info);
    }catch(error){
      // Never reuse the previous permission after an interrupted form.
      checked=false;
      update(false,true);
      throw error;
    }
  })().finally(()=>{pending=undefined});
  return pending;
}
