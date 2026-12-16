import type {ReactNode} from 'react';
import {KeyboardAvoidingView,Platform,ScrollView,StatusBar,Text,TouchableOpacity,View} from 'react-native';
import {useRouter} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {ArrowLeft} from 'lucide-react-native';
import {useThemeColors} from '../../store/theme';
import {uiText} from '../../store/uiText';
import {type,icon} from '../../store/design';

export function SettingsPage({title,children,trailing}:{title:string;children:ReactNode;trailing?:ReactNode}){
  const c=useThemeColors(),router=useRouter(),safe=useSafeAreaInsets();
  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
    style={{flex:1,backgroundColor:c.base,paddingTop:safe.top+6}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <View style={{flex:1,width:'100%',alignSelf:'center',maxWidth:680}}>
      <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:20,gap:8,paddingBottom:12}}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText('Back','Geri')} onPress={()=>router.back()}
          style={{width:44,height:44,justifyContent:'center'}}>
          <ArrowLeft {...icon} color={c.offWhite}/>
        </TouchableOpacity>
        <Text accessibilityRole="header" style={[type.title,{flex:1,color:c.offWhite}]}>{title}</Text>
        {trailing}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        contentContainerStyle={{paddingHorizontal:20,paddingTop:6,paddingBottom:safe.bottom+32,gap:16}}>
        {children}
      </ScrollView>
    </View>
  </KeyboardAvoidingView>;
}
