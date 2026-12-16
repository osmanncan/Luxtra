import {useSyncExternalStore} from 'react';
import {AccessibilityInfo} from 'react-native';

type Preference = 'reduceMotionChanged' | 'highTextContrastChanged' | 'darkerSystemColorsChanged';
export function accessibilityPreference(event:Preference, read:()=>Promise<boolean>) {
  const listeners=new Set<()=>void>();
  let enabled:boolean | undefined;
  let disconnect: (()=>void) | undefined;
  function subscribe(listener:()=>void){
    listeners.add(listener);
    if(!disconnect){
      let active=true, changed=false;
      function update(value:boolean){
        if(!active || value===enabled) return;
        enabled=value;
        listeners.forEach(fn=>fn());
      }
      const sub=AccessibilityInfo.addEventListener(event,value=>{changed=true;update(value)});
      void read().then(value=>{if(!changed) update(value)}).catch(()=>{});
      disconnect=()=>{active=false;sub.remove()};
    }
    return ()=>{
      listeners.delete(listener);
      if(!listeners.size){disconnect?.();disconnect=undefined;enabled=undefined;}
    };
  }
  return function usePreference(){
    return useSyncExternalStore(subscribe,()=>enabled,()=>false);
  };
}
