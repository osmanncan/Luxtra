import {useCallback,useState} from 'react';
import {AppState} from 'react-native';
import {useFocusEffect} from 'expo-router';

// Recompute local boundaries after sleep, including days with a DST change.
export function watchDate(update:(now:Date)=>void,boundary:'day'|'greeting'|'quota'='day'){
  let timer:ReturnType<typeof setTimeout>|undefined;
  function schedule(state=AppState.currentState){
    clearTimeout(timer);
    if(state!=='active')return;
    const now=new Date();
    const greeting=boundary==='greeting';
    const hour=greeting&&now.getHours()<12?12:greeting&&now.getHours()<18?18:24;
    const next=boundary==='quota'?new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1)):
      new Date(now.getFullYear(),now.getMonth(),now.getDate(),hour);
    timer=setTimeout(()=>schedule(),Math.min(2147483647,Math.max(100,next.getTime()-now.getTime()+100)));
    update(now);
  }
  const listener=AppState.addEventListener('change',schedule);
  schedule();
  return ()=>{clearTimeout(timer);listener.remove()};
}

export function useToday(greeting=false){
  const [now,setNow]=useState(()=>new Date());
  useFocusEffect(useCallback(()=>watchDate(setNow,greeting?'greeting':'day'),[greeting]));
  return now;
}
