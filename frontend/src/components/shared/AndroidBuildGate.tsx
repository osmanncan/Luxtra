import React,{useEffect,useState} from 'react';
import {Alert,AppState,Linking,Platform} from 'react-native';
import {nativeBuildVersion} from 'expo-application';
import Constants from 'expo-constants';
import * as SplashScreen from 'expo-splash-screen';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {Download,RefreshCw,WifiOff} from 'lucide-react-native';
import {StatusPage} from './StatusPage';
import {uiText} from '../../store/uiText';
import {useStore} from '../../store/useStore';
import {BuildStatus,checkBuild,openPlay} from '../../utils/androidBuild';

const enabled=Platform.OS==='android' && Constants.executionEnvironment!=='storeClient';

export function AndroidBuildGate({children}:{children:React.ReactNode}){
  useStore(s=>s.language);
  const [status,setStatus]=useState<BuildStatus>(enabled?'checking':'allowed');
  const [attempt,retry]=React.useReducer(n=>n+1,0);
  useEffect(()=>{
    if(!enabled)return;
    let active:AbortController|undefined;
    let timer:ReturnType<typeof setTimeout>;
    async function verify(){
      active?.abort();
      clearTimeout(timer);
      const controller=active=new AbortController();
      timer=setTimeout(()=>controller.abort(),8000);
      const result=await checkBuild(nativeBuildVersion,controller.signal);
      if(controller!==active)return;
      clearTimeout(timer);
      setStatus(previous=>result==='retry' && previous!=='checking'?previous:result);
    }
    void verify();
    const sub=AppState.addEventListener('change',state=>{if(state==='active')void verify()});
    return ()=>{sub.remove();clearTimeout(timer);active?.abort();active=undefined};
  },[attempt]);
  useEffect(()=>{if(status!=='allowed')void SplashScreen.hideAsync()},[status]);
  if(status==='allowed')return <>{children}</>;
  const again={label:uiText('Retry'),glyph:RefreshCw,press:()=>{setStatus('checking');retry()}};
  const update=()=>void openPlay(url=>Linking.openURL(url)).catch(()=>
    Alert.alert('Luxtra',uiText('Open Google Play and search for Luxtra.')));
  return <SafeAreaProvider>
    {status==='required'?<StatusPage glyph={Download}
      title={uiText('Update Luxtra to continue')}
      message={uiText('Install the latest version from Google Play. Do not uninstall the app.')}
      button={{label:uiText('Open Google Play'),press:update}} secondary={again}/>
    :<StatusPage glyph={status==='checking'?RefreshCw:WifiOff} busy={status==='checking'}
      title={status==='checking'?uiText('Checking app version…'):uiText('Could not verify the app version. Check your connection.')}
      button={status==='retry'?again:undefined}/>}
  </SafeAreaProvider>;
}
