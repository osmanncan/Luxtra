import {useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {Bell} from 'lucide-react-native';
import {useStore} from '../../store/useStore';
import {useThemeColors} from '../../store/theme';
import {uiText} from '../../store/uiText';
import {type,icon} from '../../store/design';
import {calendarStamp,dayKey,parseDateInput,reminderInstant,validReminder,type ReminderOptions} from '../../utils/dates';
import {DateField} from './CustomDatePickerModal';

function draft(record?:ReminderOptions){
  return {
    mode:record?.reminderDate?'custom':record?.reminderMonths?'months':'days',
    days:record?.reminderDays??1,months:record?.reminderMonths??1,
    custom:record?.reminderDate?dayKey(record.reminderDate):'',
  } as const;
}
export function useReminder(due:string,record?:ReminderOptions,originalDue?:string){
  const [value,set]=useState(()=>draft(record));
  const {notificationTime,notificationsEnabled,language}=useStore();
  const {mode,days,months,custom}=value;
  const unchanged=record?.reminderDate && originalDue && dayKey(originalDue)===due && dayKey(record.reminderDate)===custom;
  const options:ReminderOptions={
    reminderDays:mode==='days'?days:1,
    reminderMonths:mode==='months'?months:undefined,
    reminderDate:mode==='custom'&&custom?(unchanged?record.reminderDate:calendarStamp(parseDateInput(custom))):undefined,
  };
  const valid=()=>mode!=='custom'||!!unchanged||!!(custom&&due&&validReminder(parseDateInput(custom),parseDateInput(due),notificationTime));
  const instant=due&&valid()?reminderInstant(calendarStamp(parseDateInput(due)),options,notificationTime):null;
  return {value,set,options,valid,instant,due,language,notificationsEnabled,reset:(record:ReminderOptions)=>set(draft(record))};
}

export function ReminderField({form}:{form:ReturnType<typeof useReminder>}){
  const c=useThemeColors();
  const {value,set,instant,due,language,notificationsEnabled}=form;
  const {mode,days,months,custom}=value;
  const labels={days:uiText('Days','Gün'),months:uiText('Months','Ay'),custom:uiText('Custom','Özel')};
  const choices=mode==='days'?[1,2,3,5,7]:[1,2,3];
  const current=mode==='days'?days:months;
  if(!choices.includes(current))choices.push(current);
  const invalid=!form.valid();
  const warning=invalid?uiText('Select a future time on or before the due date.','Vade gününü geçmeyen, henüz geçmemiş bir hatırlatma tarihi seç.'):
    notificationsEnabled===false?uiText('Notifications are off.','Bildirimler kapalı.'):
    instant&&instant.getTime()<=Date.now()?uiText('Reminder time has passed. No alert will be sent.','Hatırlatma zamanı geçti. Bildirim gönderilmeyecek.'):'';
  const tint=invalid?c.red:warning?c.amber:c.emerald;
  const row={flexDirection:'row',flexWrap:'wrap',gap:6} as const;
  function option(key:string,label:string,chosen:boolean,select:()=>void){
    return <TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{selected:chosen}} onPress={select}
      style={{flexGrow:1,alignItems:'center',justifyContent:'center',minHeight:44,borderRadius:12,padding:8,
        backgroundColor:chosen?c.emerald+'18':c.card,borderWidth:1,borderColor:chosen?c.emerald:c.cardBorder}}>
      <Text style={[type.button,{color:chosen?c.emerald:c.muted}]}>{label}</Text>
    </TouchableOpacity>;
  }
  return <View style={{gap:10,marginBottom:20}}>
    <Text style={[type.button,{color:c.muted}]}>{uiText('REMINDER','HATIRLATMA')}</Text>
    <View style={row}>{(['days','months','custom'] as const).map(k=>option(k,labels[k],mode===k,()=>set({...value,mode:k})))}</View>
    {mode==='custom'?<DateField value={custom} onChange={custom=>set({...value,custom})} label={uiText('Custom Reminder Date','Özel Hatırlatma Tarihi')} min={dayKey()} max={due}/>:
      <View style={row}>{choices.map(n=>option(String(n),mode==='days'?uiText('{0} days','{0} gün',[n]):n+' '+uiText('mo','ay'),current===n,()=>set({...value,[mode]:n})))}</View>}
    {(!!instant||!!warning)&&<View accessibilityLiveRegion="polite" style={{flexDirection:'row',gap:10,padding:14,borderRadius:14,backgroundColor:tint+'10'}}>
      <Bell {...icon} color={tint}/>
      <View style={{flex:1,gap:4}}>
        <Text style={[type.small,{color:c.muted}]}>{uiText('Reminder preview','Hatırlatma önizlemesi')}</Text>
        {instant&&<Text style={[type.value,{color:c.offWhite}]}>{instant.toLocaleDateString(language,{day:'numeric',month:'long',year:'numeric'})} · {instant.toLocaleTimeString(language,{hour:'2-digit',minute:'2-digit'})}</Text>}
        {!!warning&&<Text style={[type.small,{color:tint}]}>{warning}</Text>}
      </View>
    </View>}
  </View>;
}
