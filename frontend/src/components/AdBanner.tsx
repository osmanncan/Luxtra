import {useCallback,useContext,useState,useSyncExternalStore} from 'react';
import {useFocusEffect} from 'expo-router';
import {Alert,Text,TouchableOpacity,View} from 'react-native';
import {adSnapshot,bannerConfig,prepareAds,showAdOptions,subscribeAds} from '../services/adService';
import {useStore} from '../store/useStore';
import {uiText} from '../store/uiText';
import {useThemeColors} from '../store/theme';
import {type} from '../store/design';
import {AdVisibility} from './AdVisibility';

const requestOptions={requestNonPersonalizedAdsOnly:true};

export function AdBanner(){
  const eligible=useStore(s=>!!s.ownerId && s.ownerId===s.user?.id && !s.recoveryMode &&
    s.user.proStatus==='verified' && !s.user.isPro);
  const unlocked=useContext(AdVisibility);
  return eligible&&unlocked?<HomePlacement/>:null;
}

function HomePlacement(){
  const c=useThemeColors();
  const [width,setWidth]=useState(0);
  const [focused,setFocused]=useState(false);
  const [failed,setFailed]=useState(false);
  const {ready}=useSyncExternalStore(subscribeAds,adSnapshot,adSnapshot);
  useFocusEffect(useCallback(()=>{
    setFocused(true);
    if(width>=320&&!failed)void prepareAds();
    return ()=>setFocused(false);
  },[width,failed]));
  // A load failure may retry on the next visit, never in a render loop.
  useFocusEffect(useCallback(()=>()=>setFailed(false),[]));
  if(failed)return null;
  const config=focused&&ready&&width>=320?bannerConfig():null;
  return <View onLayout={event=>setWidth(Math.floor(event.nativeEvent.layout.width))}
    style={{alignSelf:'stretch',alignItems:'center'}}>
    {config&&<>
      <Text style={[type.small,{color:c.muted,paddingTop:12,paddingBottom:8}]}>{uiText('Advertisement','Reklam')}</Text>
      <config.BannerAd key={width} unitId={config.unitId} size={config.size} width={width} maxHeight={100}
        requestOptions={requestOptions} onAdFailedToLoad={()=>setFailed(true)}/>
    </>}
  </View>;
}

export function AdPrivacyOptions(){
  const {options}=useSyncExternalStore(subscribeAds,adSnapshot,adSnapshot);
  const c=useThemeColors();
  if(!options)return null;
  return <TouchableOpacity accessibilityRole="button" style={{minHeight:48,justifyContent:'center',paddingHorizontal:16}}
    onPress={()=>void showAdOptions().catch(()=>Alert.alert('Luxtra',uiText('Could not load. Retry.','Yüklenemedi. Tekrar dene.')))}>
    <Text style={[type.button,{color:c.emerald}]}>{uiText('Ad privacy choices','Reklam gizliliği tercihleri')}</Text>
  </TouchableOpacity>;
}
