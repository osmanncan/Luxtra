import {Alert} from 'react-native';
import {useRouter} from 'expo-router';
import {AccountForm} from '../src/components/shared/AccountForm';
import {useStore} from '../src/store/useStore';
import {uiText} from '../src/store/uiText';

export default function RegisterScreen(){
  const router=useRouter();
  const register=useStore(s=>s.register);
  return <AccountForm mode="register" submit={async({name,email,password})=>{
    const result=await register(name,email,password);
    if(!result.success){Alert.alert(uiText('Registration Error','Kayıt Hatası'),result.error);return;}
    if(!result.needsConfirmation){router.replace('/');return;}
    Alert.alert(uiText('Success','Başarılı'),uiText('Account created. Please check your email.','Kaydınız oluşturuldu. Lütfen e-postanızı kontrol edin.'),
      [{text:uiText('Confirm','Tamam'),onPress:()=>router.replace('/login')}]);
  }}/>;
}
