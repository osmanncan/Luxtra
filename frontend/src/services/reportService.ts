import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system/legacy';
import {isAvailableAsync,shareAsync} from 'expo-sharing';
import {useStore} from '../store/useStore';
import {uiText} from '../store/uiText';
import {csvCell,exportRows,reportHtml} from '../utils/export';
import {historyRows} from './tracking';
import {requireSupabaseClient} from './supabase';

let exporting=false;
function canShare(owner:string){
  const {ownerId,user,recoveryMode}=useStore.getState();
  return !recoveryMode && ownerId===owner && user?.id===owner && user.isPro;
}

export async function shareReport(owner:string,format:'csv'|'pdf',includeHistory:boolean){
  if(exporting || !canShare(owner))return;
  exporting=true;
  let uri:string|undefined;
  try{
    if(!await isAvailableAsync())
      throw new Error(uiText('Sharing is unavailable.','Bu cihazda paylaşım kullanılamıyor.'));
    if(!canShare(owner))return;
    const history=includeHistory?await historyRows(requireSupabaseClient(),owner):[];
    if(!canShare(owner))return;
    const {subscriptions,tasks,language}=useStore.getState();
    const rows=exportRows(subscriptions,tasks,language,history);
    if(format==='pdf'){
      uri=(await Print.printToFileAsync({html:reportHtml(rows,language)})).uri;
    }else{
      if(!FileSystem.cacheDirectory)
        throw new Error(uiText('Export failed','Dışa aktarma başarısız'));
      uri=FileSystem.cacheDirectory+'Luxtra_Data_'+Date.now()+'.csv';
      await FileSystem.writeAsStringAsync(uri,'\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n'));
    }
    if(canShare(owner))await shareAsync(uri,{mimeType:format==='pdf'?'application/pdf':'text/csv'});
  }finally{
    try{
      if(uri)await FileSystem.deleteAsync(uri,{idempotent:true});
    }catch{console.warn('Report cleanup failed')}
    exporting=false;
  }
}
