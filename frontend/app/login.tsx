import {Alert} from 'react-native';
import {useRouter} from 'expo-router';
import {AccountForm} from '../src/components/shared/AccountForm';
import {useStore} from '../src/store/useStore';
import {uiText} from '../src/store/uiText';

export default function LoginScreen(){
  const router=useRouter();
  const {login,sendPasswordResetEmail}=useStore();
  return <AccountForm mode="login" submit={async({email,password})=>{
    const result=await login(email,password);
    if(result.success)router.replace('/');
    else Alert.alert(uiText('Login Failed','Giriş Başarısız'),result.error);
  }} forgot={async email=>{
    const result=await sendPasswordResetEmail(email);
    if(result.success)Alert.alert(uiText('Success','Başarılı'),
      uiText('Password reset email sent. Please check your inbox (and spam folder).','Şifre sıfırlama e-postası gönderildi. Lütfen gelen kutunuzu (ve spam klasörünü) kontrol edin.'));
    else Alert.alert(uiText('Error','Hata'),result.error||uiText('An error occurred.','Bir hata oluştu.'));
  }}/>;
}
