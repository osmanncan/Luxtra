import {useRef,useState,type ComponentRef} from 'react';
import {ActivityIndicator,Alert,Image,Keyboard,KeyboardAvoidingView,Modal,Platform,ScrollView,StatusBar,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Check,Eye,EyeOff,Globe,Lock,Mail,User} from 'lucide-react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {useStore} from '../../store/useStore';
import {translations} from '../../store/translations';
import {uiText} from '../../store/uiText';
import {useThemeColors} from '../../store/theme';
import {action,icon,panel,type} from '../../store/design';
import {accountErrors,type AccountMode,type AccountValues,type Field} from '../../utils/accountForm';

const languages={tr:'Türkçe',en:'English',es:'Español',de:'Deutsch',fr:'Français',it:'Italiano',pt:'Português',ar:'العربية'};
const row={flexDirection:'row',alignItems:'center',gap:10} as const;

export function AccountHeader({disabled=false}:{disabled?:boolean}){
  const c=useThemeColors(),language=useStore(s=>s.language);
  const [open,toggle]=useState(false);
  const title=uiText('Select Language','Dil Seçin');
  return <View style={[row,{justifyContent:'space-between',flexWrap:'wrap'}]}>
    <View style={row}>
      <Image source={require('../../../design/assets/images/icon.png')} style={{width:38,height:38,borderRadius:12}} accessible={false}/>
      <Text style={[type.heading,{color:c.offWhite}]}>Luxtra</Text>
    </View>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={title+' · '+languages[language]} disabled={disabled}
      onPress={()=>{Keyboard.dismiss();toggle(true)}} style={[row,{minHeight:44,paddingHorizontal:12,borderRadius:14,backgroundColor:c.inputBg}]}>
      <Globe size={17} color={c.muted}/><Text style={[type.button,{color:c.offWhite}]}>{languages[language]}</Text>
    </TouchableOpacity>
    {open&&<Modal visible transparent onRequestClose={()=>toggle(false)} animationType="fade">
      <View style={{flex:1,justifyContent:'center',paddingHorizontal:20,paddingVertical:48,backgroundColor:'#0009'}}>
        <View style={[panel(c),{maxHeight:'100%',width:'100%',maxWidth:440,alignSelf:'center',gap:12}]}>
          <Text accessibilityRole="header" style={[type.heading,{color:c.offWhite}]}>{title}</Text>
          <ScrollView style={{flexGrow:0}}>
            {(Object.keys(languages) as (keyof typeof languages)[]).map(code=>
              <TouchableOpacity key={code} accessibilityRole="button" accessibilityState={{selected:language===code}}
                onPress={()=>{toggle(false);if(language!==code)void useStore.getState().setLanguage(code)}}
                style={[row,{minHeight:50,justifyContent:'space-between',paddingHorizontal:12,borderRadius:12,backgroundColor:code===language?c.inputBg:'transparent'}]}>
                <Text style={[type.body,{color:c.offWhite}]}>{languages[code]}</Text>
                {language===code&&<Check {...icon} color={c.emerald}/>}
              </TouchableOpacity>)}
          </ScrollView>
          <TouchableOpacity accessibilityRole="button" style={action(c,'secondary').surface} onPress={()=>toggle(false)}>
            <Text style={[type.button,{color:c.offWhite}]}>{uiText('Cancel','İptal')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>}
  </View>;
}

type Props={
  mode:AccountMode;
  submit:(values:AccountValues)=>Promise<void>;
  forgot?:(email:string)=>Promise<void>;
  leave?:()=>Promise<void>;
};

export function AccountForm({mode,submit,forgot,leave}:Props){
  const c=useThemeColors(),safe=useSafeAreaInsets(),router=useRouter();
  const language=useStore(s=>s.language),t=translations[language].auth;
  const [values,setValues]=useState<AccountValues>({name:'',email:'',password:'',confirmation:''});
  const [seen,mark]=useState<Partial<Record<Field,boolean>>>({});
  const [shown,reveal]=useState<Partial<Record<Field,boolean>>>({});
  const [focused,focus]=useState<Field|null>(null);
  const [busy,setBusy]=useState(false),lock=useRef(false);
  const inputs=useRef<Partial<Record<Field,ComponentRef<typeof TextInput>|null>>>({});
  const login=mode==='login',reset=mode==='reset';
  const fields:Field[]=login?['email','password']:reset?['password','confirmation']:['name','email','password','confirmation'];
  const errors=accountErrors(mode,values);
  const messages={
    required:uiText('Required field','Bu alanı doldur.'),
    email:uiText('Enter a valid email address.','Geçerli bir e-posta adresi gir.'),
    match:uiText('Passwords do not match','Şifreler eşleşmiyor'),
    length:uiText('Password must be at least 8 characters','Şifre en az 8 karakter olmalı'),
  };
  const labels={
    name:uiText('Your full name','Adınız ve soyadınız'),email:t.emailPlaceholder,
    password:reset?uiText('New password','Yeni şifre'):t.passwordPlaceholder,
    confirmation:uiText('Repeat password','Şifreyi tekrarla'),
  };
  const title=login?t.loginTitle:reset?uiText('Set a new password','Yeni şifre belirle'):uiText('Create Account','Hesap Oluştur');
  const button=login?t.loginBtn:reset?uiText('Save','Kaydet'):t.signUp;
  const primary=action(c,'primary');
  const run=async(fn:()=>Promise<void>)=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);Keyboard.dismiss();
    try{await fn();}
    catch{Alert.alert(uiText('Error','Hata'),uiText('An error occurred.','Bir hata oluştu.'));}
    finally{lock.current=false;setBusy(false);}
  };
  const save=()=>{
    mark({name:true,email:true,password:true,confirmation:true});
    const invalid=fields.find(field=>errors[field]);
    if(invalid){inputs.current[invalid]?.focus();return;}
    void run(()=>submit({...values,name:values.name.trim(),email:values.email.trim()}));
  };
  const requestReset=()=>{
    if(!forgot)return;
    mark(prev=>({...prev,email:true}));
    if(errors.email){inputs.current.email?.focus();return;}
    const address=values.email.trim();
    Alert.alert(uiText('Password Reset','Şifre Sıfırlama'),
      uiText('Send password reset link to:\n\n{0}','Şifre sıfırlama bağlantısını bu adrese gönderelim mi?\n\n{0}',[address]),[
        {text:uiText('Cancel','İptal'),style:'cancel'},
        {text:uiText('Send','Gönder'),onPress:()=>void run(()=>forgot(address))},
      ]);
  };

  return <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,backgroundColor:c.base}}>
    <StatusBar barStyle={c.statusBarStyle}/>
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      contentContainerStyle={{flexGrow:1,width:'100%',maxWidth:500,alignSelf:'center',paddingHorizontal:22,paddingTop:safe.top+16,paddingBottom:safe.bottom+24}}>
      <AccountHeader disabled={busy}/>
      <View style={{flexGrow:1,justifyContent:'center',gap:18,paddingVertical:32}}>
        <View style={{gap:8,marginBottom:6}}>
          <Text accessibilityRole="header" style={[type.title,{fontSize:30,color:c.offWhite}]}>{title}</Text>
          {login&&<Text style={[type.body,{color:c.muted,lineHeight:22}]}>{t.loginSub}</Text>}
        </View>
        {fields.map((field,i)=>{
          const secret=field==='password'||field==='confirmation';
          const Glyph=secret?Lock:field==='name'?User:Mail;
          const error=seen[field]?errors[field]:undefined;
          const active=focused===field;
          const last=i===fields.length-1;
          const Visibility=shown[field]?EyeOff:Eye;
          return <View key={field} style={{gap:7}}>
            <Text style={[type.button,{color:c.offWhite}]}>{labels[field]}</Text>
            <View style={[row,{paddingStart:14,paddingEnd:secret?4:14,minHeight:54,borderRadius:14,borderWidth:1,
              backgroundColor:c.card,borderColor:error?c.red:active?c.emerald:c.cardBorder}]}>
              <Glyph size={19} color={active?c.emerald:c.muted}/>
              <TextInput ref={node=>{inputs.current[field]=node}} accessibilityLabel={labels[field]} accessibilityHint={error?messages[error]:undefined}
                autoComplete={secret?login?'current-password':'new-password':field==='name'?'name':'email'}
                editable={!busy} autoCorrect={false} autoCapitalize={field==='name'?'words':'none'}
                keyboardType={field==='email'?'email-address':'default'} secureTextEntry={secret&&!shown[field]}
                value={values[field]} onChangeText={text=>setValues(prev=>({...prev,[field]:text}))}
                onFocus={()=>focus(field)} onBlur={()=>{focus(null);mark(prev=>({...prev,[field]:true}))}}
                placeholder={field==='email'?'name@example.com':field==='password'&&!login?uiText('At least 8 characters','En az 8 karakter'):''}
                placeholderTextColor={c.dim} returnKeyType={last?'done':'next'} submitBehavior={last?'blurAndSubmit':'submit'}
                onSubmitEditing={()=>last?save():inputs.current[fields[i+1]]?.focus()}
                style={{flex:1,minHeight:50,fontSize:16,color:c.offWhite,textAlign:language==='ar'?'right':'left'}}/>
              {secret&&<TouchableOpacity accessibilityRole="button" disabled={busy}
                accessibilityLabel={(shown[field]?uiText('Hide password','Şifreyi gizle'):uiText('Show password','Şifreyi göster'))+' · '+labels[field]}
                style={{width:44,height:44,alignItems:'center',justifyContent:'center'}} onPress={()=>reveal(prev=>({...prev,[field]:!prev[field]}))}>
                <Visibility {...icon} color={c.muted}/>
              </TouchableOpacity>}
            </View>
            {!!error&&<Text accessibilityLiveRegion="polite" style={[type.small,{color:c.red}]}>{messages[error]}</Text>}
          </View>;
        })}
        {login&&<TouchableOpacity accessibilityRole="button" disabled={busy} onPress={requestReset} style={{alignSelf:'flex-end',minHeight:44,justifyContent:'center',marginVertical:-8}}>
          <Text style={[type.button,{color:c.emerald}]}>{uiText('Forgot Password?','Şifremi Unuttum')}</Text>
        </TouchableOpacity>}
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={button} accessibilityState={{busy,disabled:busy}} disabled={busy}
          style={[primary.surface,{minHeight:54}]} onPress={save}>
          {busy?<ActivityIndicator color={primary.ink}/>:<Text style={[type.value,{color:primary.ink}]}>{button}</Text>}
        </TouchableOpacity>
        {mode==='register'&&<TouchableOpacity accessibilityRole="link" disabled={busy} onPress={()=>router.push('/policies')}>
          <Text style={[type.small,{color:c.muted,textAlign:'center',lineHeight:20,textDecorationLine:'underline'}]}>{uiText('By signing up, you agree to our Terms of Service and Privacy Policy.','Kayıt olarak Kullanım Şartlarını ve Gizlilik Politikasını kabul etmiş olursun.')}</Text>
        </TouchableOpacity>}
      </View>
      <View style={[row,{justifyContent:'center',flexWrap:'wrap',gap:6,borderTopWidth:1,paddingTop:12,borderTopColor:c.cardBorder}]}>
        {!reset&&<Text style={[type.body,{color:c.muted}]}>{login?t.noAccount:uiText('Already have an account? ','Zaten hesabın var mı? ')}</Text>}
        <TouchableOpacity accessibilityRole="button" disabled={busy} style={{minHeight:44,justifyContent:'center'}}
          onPress={()=>{if(leave)void run(leave);else if(login)router.push('/register');else if(router.canGoBack())router.back();else router.replace('/login')}}>
          <Text style={[type.button,{color:c.emerald}]}>{reset?uiText('Back to sign in','Giriş ekranına dön'):login?t.signUp:t.loginBtn}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
