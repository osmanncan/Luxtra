import {Alert} from 'react-native';
import {useRouter} from 'expo-router';
import {AccountForm} from '../src/components/shared/AccountForm';
import {requireSupabaseClient} from '../src/services/supabase';
import {useStore} from '../src/store/useStore';
import {uiText} from '../src/store/uiText';

export default function ResetPassword(){
  const router=useRouter();
  const {recoveryMode,ownerId}=useStore();
  if(!recoveryMode)return null;
  return <AccountForm key={ownerId} mode="reset" submit={async({password})=>{
    try{
      const client=requireSupabaseClient();
      const {data}=await client.auth.getSession();
      if(!data.session||!useStore.getState().recoveryMode||data.session.user.id!==ownerId||ownerId!==useStore.getState().ownerId)
        throw new Error(uiText('Open the password reset link in your email.','E-postandaki sıfırlama bağlantısını aç.'));
      const {error}=await client.auth.updateUser({password});
      if(error)throw error;
      if(ownerId!==useStore.getState().ownerId)return;
      useStore.setState({recoveryMode:false});
      Alert.alert(uiText('Password updated.','Şifren güncellendi.'));
      router.replace('/');
    }catch(e){
      Alert.alert(uiText('Could not update password','Şifre değiştirilemedi'),e instanceof Error?e.message:String(e));
    }
  }} leave={async()=>{
    await useStore.getState().logout();
    useStore.setState({recoveryMode:false});
    router.replace('/login');
  }}/>;
}
