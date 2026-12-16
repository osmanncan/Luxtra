import {useState} from 'react';
import {Alert,KeyboardAvoidingView,Modal,Platform,ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Check,Plus,Trash2,X} from 'lucide-react-native';
import {SettingsPage} from '../src/components/shared/SettingsPage';
import {action,icon,panel,type} from '../src/store/design';
import {lastSymbol} from '../src/utils/categories';
import {uiText} from '../src/store/uiText';
import type {CategoryConfig} from '../src/store/useStore';
const line={flexDirection:'row',alignItems:'center',gap:10} as const;
import SwipeableRow, {useDeleteAction} from '../src/components/SwipeableRow';
import { useThemeColors } from '../src/store/theme';
import { SUB_CATEGORIES, useStore } from '../src/store/useStore';

const PRESET_COLORS = [
    ['#ef4444', '#f87171'],
    ['#f97316', '#fb923c'],
    ['#f59e0b', '#fbbf24'],
    ['#10b981', '#34d399'],
    ['#06b6d4', '#22d3ee'],
    ['#0ea5e9', '#38bdf8'],
    ['#3b82f6', '#60a5fa'],
    ['#6366f1', '#818cf8'],
    ['#8b5cf6', '#a78bfa'],
    ['#7c3aed', '#a855f7'],
    ['#ec4899', '#f472b6'],
    ['#f43f5e', '#fb7185'],
    ['#14b8a6', '#2dd4bf'],
    ['#84cc16', '#a3e635'],
    ['#64748b', '#94a3b8'],
];

const QUICK_EMOJIS = ['⭐', '🏠', '🚗', '🍔', '🛒', '✈️', '💻', '🎮', '🎧', '🏋️', '🐱', '🐾', '💡', '🛡️', '💰', '📅'];

function CategoryRow({label,category,count,remove}:{label:string;category:CategoryConfig;count:number;remove?:()=>void}){
  const c=useThemeColors(),deletion=useDeleteAction();
  return <View style={[line,{minHeight:64,paddingHorizontal:12}]}>
    <View accessible accessibilityLabel={[label,uiText('Subscriptions','Abonelikler'),count].join(', ')} {...deletion}
      style={[line,{flex:1,paddingVertical:10}]}>
      <View style={{width:40,height:40,borderRadius:13,backgroundColor:category.colors[0]+'20',alignItems:'center',justifyContent:'center'}}>
        <Text style={{fontSize:20}}>{category.emoji}</Text>
      </View>
      <Text style={[type.body,{color:c.offWhite,flex:1}]}>{label}</Text>
      <Text style={[type.button,type.numeric,{color:c.muted}]}>{count}</Text>
    </View>
    {remove&&<TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Delete Category','Kategoriyi Sil')+' · '+label}
      onPress={remove} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
      <Trash2 size={18} color={c.red}/>
    </TouchableOpacity>}
  </View>;
}

export default function ManageCategoriesScreen(){
  const owner=useStore(s=>s.ownerId);
  return <Categories key={owner}/>;
}

function Categories(){
  const {customCategories,subscriptions,addCustomCategory,removeCustomCategory,ownerId,language}=useStore();
  const c=useThemeColors(),safe=useSafeAreaInsets(),primary=action(c,'primary');
  const [adding,setAdding]=useState(false);
  const [saving,setSaving]=useState(false);
  const [name,setName]=useState('');
  const [emoji,setEmoji]=useState('');
  const [color,setColor]=useState(3);
  const colors=PRESET_COLORS[color];
  const counts=new Map<string,number>();
  for(const item of subscriptions)counts.set(item.category,(counts.get(item.category)??0)+1);
  const key=name.trim();
  const normalize=(text:string)=>text.trim().toLocaleLowerCase(language);
  const duplicate=[...Object.keys(customCategories),...Object.keys(SUB_CATEGORIES),...Object.keys(SUB_CATEGORIES).map(k=>uiText(k))]
    .some(label=>normalize(label)===normalize(key));
  const valid=!!key&&!!emoji&&!duplicate;
  const close=()=>{setName('');setEmoji('');setColor(3);setAdding(false)};
  const add=async()=>{
    if(saving||!valid||ownerId!==useStore.getState().ownerId)return;
    setSaving(true);
    try{
      if(await addCustomCategory(key,{emoji,colors:[colors[0],colors[1]]}))close();
    }finally{setSaving(false);}
  };
  const remove=(label:string)=>{
    const title=uiText('Delete Category','Kategoriyi Sil');
    if(counts.has(label)){
      Alert.alert(title,uiText('Move subscriptions out of this category first.','Önce abonelikleri bu kategoriden taşı.'));return;
    }
    Alert.alert(title,uiText('Are you sure you want to delete "{0}"?','"{0}" kategorisini silmek istediğine emin misin?',[label]),[
      {text:uiText('Cancel','İptal'),style:'cancel'},
      {text:uiText('Delete','Sil'),style:'destructive',onPress:()=>{
        if(ownerId===useStore.getState().ownerId)void removeCustomCategory(label);
      }},
    ]);
  };
  const custom=Object.entries(customCategories);
  const title=uiText('New Category','Yeni Kategori');
  const label=uiText('Category Name','Kategori Adı');
  const addButton=<TouchableOpacity accessibilityRole="button" accessibilityLabel={title} style={primary.surface} onPress={()=>setAdding(true)}>
    <Plus {...icon} color={primary.ink}/>
  </TouchableOpacity>;
  return <SettingsPage title={uiText('Categories','Kategoriler')} trailing={addButton}>
    <View style={[line,{justifyContent:'space-between'}]}>
      <Text style={[type.heading,{color:c.offWhite}]}>{uiText('Custom','Özel')} · {custom.length}</Text>
      <Text style={[type.small,{color:c.muted}]}>{uiText('Subscriptions','Abonelikler')}</Text>
    </View>
    {!custom.length?<TouchableOpacity accessibilityRole="button" onPress={()=>setAdding(true)} style={[panel(c),{alignItems:'center',gap:10,paddingVertical:22}]}>
      <Text style={[type.body,{color:c.muted}]}>{uiText('No custom categories yet.','Henüz özel kategori yok.')}</Text>
      <Text style={[type.button,{color:c.emerald}]}>+ {title}</Text>
    </TouchableOpacity>:<View>
      {custom.map(([key,category])=><SwipeableRow key={key} label={key} onDelete={()=>remove(key)} backgroundColor={c.base} deleteColor={c.red}>
        <View style={[panel(c),{padding:0}]}>
          <CategoryRow label={key} category={category} count={counts.get(key)??0} remove={()=>remove(key)}/>
        </View>
      </SwipeableRow>)}
    </View>}
    <Text style={[type.heading,{color:c.offWhite}]}>{uiText('Default','Varsayılan')} · {Object.keys(SUB_CATEGORIES).length}</Text>
    <View style={[panel(c),{padding:0}]}>
      {Object.entries(SUB_CATEGORIES).map(([key,category],i)=><View key={key} style={{borderTopWidth:i?1:0,borderColor:c.cardBorder}}>
        <CategoryRow label={uiText(key)} category={category} count={counts.get(key)??0}/>
      </View>)}
    </View>
    {adding&&<Modal visible transparent animationType="fade" onRequestClose={()=>{if(!saving)close()}}>
      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{flex:1,backgroundColor:'#0009',justifyContent:'flex-end',paddingTop:safe.top+12}}>
        <View style={{maxHeight:'100%',width:'100%',alignSelf:'center',maxWidth:600,backgroundColor:c.card,borderTopLeftRadius:26,borderTopRightRadius:26}}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,paddingBottom:safe.bottom+24,gap:14}}>
            <View style={line}>
              <Text style={[type.heading,{flex:1,color:c.offWhite}]}>{title}</Text>
              <TouchableOpacity accessibilityRole="button" disabled={saving} accessibilityLabel={uiText('Cancel','İptal')} style={{padding:12}} onPress={close}>
                <X {...icon} color={c.muted}/>
              </TouchableOpacity>
            </View>
            <View style={line}>
              <TextInput accessibilityLabel="Emoji" value={emoji} editable={!saving} onChangeText={value=>setEmoji(lastSymbol(value))}
                placeholder="😃" style={{width:58,minHeight:56,textAlign:'center',fontSize:24,borderRadius:15,color:c.offWhite,backgroundColor:colors[0]+'25',borderWidth:1,borderColor:colors[0]}}/>
              <TextInput accessibilityLabel={label} editable={!saving} placeholder={label} value={name} maxLength={128} onChangeText={setName}
                placeholderTextColor={c.dim} style={[type.body,{flex:1,minHeight:56,paddingHorizontal:12,borderRadius:15,color:c.offWhite,backgroundColor:c.inputBg}]}/>
            </View>
            {duplicate&&<Text accessibilityLiveRegion="polite" style={[type.small,{color:c.red}]}>{uiText('Category already exists.','Bu isimde bir kategori zaten var.')}</Text>}
            <Text style={[type.button,{color:c.muted}]}>{uiText('Quick Emoji Selection','Hızlı Emoji Seç')}</Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:5}}>
              {QUICK_EMOJIS.map(symbol=><TouchableOpacity key={symbol} accessibilityRole="button" accessibilityState={{selected:emoji===symbol}}
                onPress={()=>setEmoji(symbol)} disabled={saving} style={{width:46,minHeight:46,alignItems:'center',justifyContent:'center',
                  borderRadius:12,borderWidth:1,borderColor:emoji===symbol?c.emerald:c.cardBorder,backgroundColor:emoji===symbol?c.emerald+'16':c.card}}>
                <Text style={{fontSize:22}}>{symbol}</Text>
              </TouchableOpacity>)}
            </View>
            <Text style={[type.button,{color:c.muted}]}>{uiText('Pick Color','Renk Seç')}</Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:5}}>
              {PRESET_COLORS.map(([hex],i)=><TouchableOpacity key={hex} accessibilityRole="button" accessibilityState={{selected:i===color}}
                accessibilityLabel={uiText('Pick Color','Renk Seç')+' '+(i+1)} onPress={()=>setColor(i)} disabled={saving}
                style={{width:46,height:46,alignItems:'center',justifyContent:'center',borderRadius:23,borderWidth:2,borderColor:i===color?c.offWhite:'transparent'}}>
                <View style={{width:32,height:32,borderRadius:16,backgroundColor:hex,alignItems:'center',justifyContent:'center'}}>
                  {i===color&&<Check size={17} color="#fff" strokeWidth={3}/>}
                </View>
              </TouchableOpacity>)}
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={add} disabled={!valid||saving}
              style={[primary.surface,!valid&&{backgroundColor:c.inputBg,borderColor:c.cardBorder}]}>
              <Text style={[type.button,{color:valid?primary.ink:c.muted}]}>{saving?uiText('Saving...','Kaydediliyor...'):uiText('Add','Ekle')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>}
  </SettingsPage>;
}
