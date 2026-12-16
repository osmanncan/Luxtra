import {useState} from 'react';
import {Keyboard,Modal,ScrollView,Text,TouchableOpacity,useWindowDimensions,View} from 'react-native';
import {CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react-native';
import {useStore} from '../../store/useStore';
import {useThemeColors} from '../../store/theme';
import {action,icon,panel,type} from '../../store/design';
import {uiText} from '../../store/uiText';
import {translations} from '../../store/translations';
import {dayKey,parseDateInput} from '../../utils/dates';

type Props={label:string; value:string; onChange:(key:string)=>void; min?:string; max?:string};

export function DateField(props:Props){
  const {label,value}=props;
  const [open,setOpen]=useState(false);
  const c=useThemeColors(),lang=useStore(s=>s.language);
  return <View style={{marginBottom:18,gap:7}}>
    <Text style={[type.button,{color:c.muted}]}>{label}</Text>
    <TouchableOpacity accessibilityRole="button" onPress={()=>{Keyboard.dismiss();setOpen(true)}}
      style={[action(c,'secondary').surface,{justifyContent:'flex-start',minHeight:54}]}>
      <CalendarDays {...icon} color={c.emerald}/>
      <Text style={[type.value,{color:c.offWhite,flex:1}]}>{value?parseDateInput(value).toLocaleDateString(lang,{day:'numeric',month:'long',year:'numeric',weekday:'short'}):uiText('Pick date','Tarih seç')}</Text>
      <ChevronRight {...icon} color={c.muted}/>
    </TouchableOpacity>
    {open&&<CustomDatePickerModal {...props} close={()=>setOpen(false)}/>}
  </View>;
}

function CustomDatePickerModal({label,value,onChange,min,max,close}:Props & {close:()=>void}){
  const c=useThemeColors(),lang=useStore(s=>s.language);
  const today=dayKey();
  const {width,fontScale}=useWindowDimensions();
  const [cursor,move]=useState(()=>parseDateInput(value||min||today));
  const y=cursor.getFullYear(),m=cursor.getMonth();
  const offset=(new Date(y,m,1).getDay()+6)%7;
  const days=new Date(y,m+1,0).getDate();
  const valid=(key:string)=>(!min||min<=key)&&(!max||key<=max);
  const select=(key:string)=>{onChange(key);close()};
  const step=(amount:number)=>{
    const next=new Date(y,m+amount,1);
    if(next.getFullYear()>=1000&&next.getFullYear()<=9999)move(next);
  };
  const row={flexDirection:'row',alignItems:'center',justifyContent:'space-between'} as const;
  return <Modal transparent visible animationType="fade" onRequestClose={close}>
    <View style={{flex:1,backgroundColor:'#0009',justifyContent:'center',paddingHorizontal:12,paddingVertical:36}}>
      <ScrollView style={{flexGrow:0,width:'100%',maxWidth:440,alignSelf:'center'}} contentContainerStyle={[panel(c),{padding:12,gap:8}]}>
        <Text accessibilityRole="header" style={[type.heading,{color:c.offWhite,padding:6}]}>{label}</Text>
        <View style={row}>
          <TouchableOpacity accessibilityRole="button" onPress={()=>step(-12)} style={{padding:12}}><Text style={[type.button,{color:c.muted}]}>‹ {y-1}</Text></TouchableOpacity>
          <Text style={[type.value,{color:c.emerald}]}>{y}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={()=>step(12)} style={{padding:12}}><Text style={[type.button,{color:c.muted}]}>{y+1} ›</Text></TouchableOpacity>
        </View>
        <View style={row}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Previous month','Önceki ay')} onPress={()=>step(-1)} style={{padding:12}}><ChevronLeft {...icon} color={c.offWhite}/></TouchableOpacity>
          <Text style={[type.heading,{color:c.offWhite,flexShrink:1}]}>{cursor.toLocaleDateString(lang,{month:'long'})}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Next month','Sonraki ay')} onPress={()=>step(1)} style={{padding:12}}><ChevronRight {...icon} color={c.offWhite}/></TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',flexWrap:'wrap'}}>
          {Array.from({length:7},(_,i)=><Text key={'h'+i} style={[type.small,{width:'14.28%',textAlign:'center',color:c.muted,paddingVertical:8}]}>{new Date(2026,9,12+i).toLocaleDateString(lang,{weekday:width/fontScale<370?'narrow':'short'})}</Text>)}
          {Array.from({length:offset+days},(_,i)=>{
            const day=i-offset+1;
            if(day<1)return <View key={i} style={{width:'14.28%'}}/>;
            const date=new Date(y,m,day),key=dayKey(date),chosen=key===value,disabled=!valid(key);
            return <TouchableOpacity key={key} accessibilityRole="button" accessibilityLabel={date.toLocaleDateString(lang,{dateStyle:'full'})}
              accessibilityState={{selected:chosen,disabled}} onPress={()=>select(key)} disabled={disabled}
              style={{width:'14.28%',minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:14,borderWidth:1,
                borderColor:key===today?c.emerald:'transparent',backgroundColor:chosen?c.emerald:'transparent',opacity:disabled?0.35:1}}>
              <Text style={[type.body,{color:chosen?action(c,'primary').ink:c.offWhite}]}>{day}</Text>
            </TouchableOpacity>;
          })}
        </View>
        <View style={row}>
          <TouchableOpacity accessibilityRole="button" onPress={close} style={{padding:14}}><Text style={[type.button,{color:c.muted}]}>{uiText('Cancel','İptal')}</Text></TouchableOpacity>
          {valid(today)&&<TouchableOpacity accessibilityRole="button" onPress={()=>select(today)} style={{padding:14}}><Text style={[type.button,{color:c.emerald}]}>{translations[lang].home.today}</Text></TouchableOpacity>}
        </View>
      </ScrollView>
    </View>
  </Modal>;
}
