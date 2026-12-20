import {ownAvatar,PHOTO_URL_SECONDS} from '../src/services/avatar';
import {action,icon,panel,type} from '../src/store/design';
import {FormField} from '../src/components/shared/FormField';
import {SettingsPage} from '../src/components/shared/SettingsPage';
import { uiText } from '../src/store/uiText';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { requireSupabaseClient } from '../src/services/supabase';
import { useRouter } from 'expo-router';
import {Camera,User,Mail,Trash2} from 'lucide-react-native';
import React,{useState} from 'react';
import {ActivityIndicator,Alert,Image,Text,TouchableOpacity,View} from 'react-native';
import { useThemeColors } from '../src/store/theme';
import { translations } from '../src/store/translations';
import { useStore } from '../src/store/useStore';

export default function EditProfileScreen() {
    const owner=useStore(s=>s.ownerId);
    return <Profile key={owner}/>;
}

function Profile(){
    const router = useRouter();
    const { user, updateProfile, language } = useStore();
    const c = useThemeColors();
    const t = translations[language].profile;

    const [name, setName] = useState(user?.name || '');
    const [email, setEmail] = useState(user?.email || '');
    const [busy, setBusy] = useState(false);
    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    React.useEffect(() => {
      let active = true;
      setAvatarUri(null);
      if (user && ownAvatar(user.id,user.avatar)) void requireSupabaseClient().storage.from('avatars').createSignedUrl(user.avatar, PHOTO_URL_SECONDS).then(({data}) => { if(active) setAvatarUri(data?.signedUrl ?? null); }).catch(()=>{if(active)setAvatarUri(null)});
      return () => { active = false; };
    }, [user?.id,user?.avatar]);

    const handleSave = async () => {
      if (busy) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { Alert.alert(uiText('Enter a valid email address.')); return; }
      setBusy(true);
      try {
        const emailChanged = email.trim() !== user?.email;
        await updateProfile({ id:user?.id, name: name.trim(), email: email.trim() });
        if(useStore.getState().ownerId!==user?.id)return;
        Alert.alert(uiText("Saved", "Kaydedildi"), emailChanged ? (uiText("Confirm the email verification links to complete the change. Your old email remains active until confirmation.", "E-posta değişikliğini tamamlamak için gelen doğrulama bağlantılarını onayla. Eski adres onaya kadar geçerlidir.")) : t.profileUpdated);
        router.back();
      } catch (e) { Alert.alert(t.editProfile, e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
    };
    const choosePhoto = async () => {
      if (busy) return;
      setBusy(true);
      try {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1,1], quality: 0.6 });
        if (result.canceled) return;
        const asset = result.assets[0];
        const file = new File(asset.uri);
        if (file.size > 2 * 1024 * 1024) throw new Error(uiText("Choose a photo smaller than 2 MB.", "En fazla 2 MB fotoğraf seç."));
        const client = requireSupabaseClient();
        const { data } = await client.auth.getUser();
        if (!data.user) throw new Error('SESSION_REQUIRED');
        const mime = asset.mimeType || 'image/jpeg';
        if (!['image/jpeg','image/png','image/webp'].includes(mime)) throw new Error('JPEG, PNG, WebP');
        if (data.user.id !== user?.id) throw new Error('SESSION_REQUIRED');
        const path = data.user.id + '/profile-'+Date.now()+'.' + (mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg');
        const { error } = await client.storage.from('avatars').upload(path, await file.arrayBuffer(), { contentType: mime, upsert: false });
        if (error) throw error;
        try { await updateProfile({ id:data.user.id, avatar: path }); }
        catch(error) {
          const latest=await client.auth.getUser();
          if(latest.data.user?.id===data.user.id && latest.data.user.user_metadata.avatar_url!==path)
            await client.storage.from('avatars').remove([path]);
          throw error;
        }
        if(ownAvatar(data.user.id,user.avatar)) {
          const removed=await client.storage.from('avatars').remove([user.avatar]);
          if(removed.error) console.warn('Avatar cleanup pending');
        }
        setAvatarUri(asset.uri);
      } catch (e) { Alert.alert(t.changePhoto, e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
    };

    const removePhoto=async()=>{
      if(busy || !user?.avatar || !user.id) return;
      setBusy(true);
      try {
        await updateProfile({id:user.id,avatar:''});
        setAvatarUri(null);
        if(!ownAvatar(user.id,user.avatar)) return;
        const {error}=await requireSupabaseClient().storage.from('avatars').remove([user.avatar]);
        if(error) throw error;
      } catch (e){ Alert.alert(t.changePhoto,e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
    };
    if (!user) return null;

    const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const emailChanged=email.trim()!==user.email;
    const changed=name.trim()!==user.name||emailChanged;
    const canSave=changed&&validEmail&&!busy;
    const primary=action(c,'primary');
    const initial=Array.from(name.trim()||user.name||'?')[0].toLocaleUpperCase(language);
    return <SettingsPage title={t.editProfile}>
      <View style={[panel(c),{alignItems:'center',gap:12,paddingVertical:22}]}>
        <View style={{width:94,height:94,alignItems:'center',justifyContent:'center',backgroundColor:c.emerald+'18',
          borderRadius:47,borderWidth:2,borderColor:c.emerald+'55',overflow:'hidden'}}>
          {avatarUri?<Image source={{uri:avatarUri}} style={{width:'100%',height:'100%'}} onError={()=>setAvatarUri(null)}/>:
            <Text style={[type.amount,{color:c.emerald}]}>{initial}</Text>}
        </View>
        <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:8}}>
          <TouchableOpacity accessibilityRole="button" onPress={choosePhoto} disabled={busy} style={action(c,'secondary').surface}>
            <Camera {...icon} color={c.emerald}/><Text style={[type.button,{color:c.offWhite,flexShrink:1}]}>{t.changePhoto}</Text>
          </TouchableOpacity>
          {!!user.avatar&&<TouchableOpacity accessibilityRole="button" disabled={busy} accessibilityLabel={uiText('Delete','Sil')}
            style={action(c,'danger').surface} onPress={()=>Alert.alert(t.changePhoto,uiText('Delete','Sil'),[
              {text:uiText('Cancel','İptal'),style:'cancel'},
              {text:uiText('Delete','Sil'),style:'destructive',onPress:()=>void removePhoto()}
            ])}><Trash2 {...icon} color={c.red}/></TouchableOpacity>}
        </View>
        <Text style={[type.small,{color:c.muted}]}>JPEG · PNG · WebP  /  2 MB</Text>
        <Text style={[type.small,{color:c.muted,textAlign:'center'}]}>{uiText('Photo changes are saved immediately.','Fotoğraf değişiklikleri hemen kaydedilir.')}</Text>
      </View>
      <View style={{marginTop:4}}>
        <FormField label={uiText('Display name (optional)','Görünen ad (isteğe bağlı)')} value={name} onChangeText={setName} colors={c} editable={!busy}
          autoCapitalize="words" autoComplete="off" placeholder="" icon={<User {...icon} color={c.muted}/>}/>
        <FormField label={t.email} value={email} onChangeText={setEmail} colors={c} editable={!busy}
          autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
          placeholder={t.emailPlaceholder} icon={<Mail {...icon} color={c.muted}/>}
          error={!validEmail?uiText('Enter a valid email address.','Geçerli bir e-posta adresi gir.'):undefined}/>
        {emailChanged&&validEmail&&<Text style={[type.small,{color:c.muted,lineHeight:20}]}>{uiText('Confirm your new email to finish the change.','Adres değişikliği için e-postayla gelen bağlantıları onaylaman gerekecek.')}</Text>}
      </View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={t.saveChanges} accessibilityState={{busy,disabled:!canSave}}
        onPress={handleSave} disabled={!canSave} style={[primary.surface,!canSave&&{backgroundColor:c.inputBg,borderColor:c.cardBorder}]}>
        {busy?<ActivityIndicator color={c.emerald}/>:<Text style={[type.button,{color:canSave?primary.ink:c.muted}]}>{t.saveChanges}</Text>}
      </TouchableOpacity>
    </SettingsPage>;
}
