import {useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {Check,Lock,Trophy} from 'lucide-react-native';
import {SettingsPage} from '../src/components/shared/SettingsPage';
import {panel,type} from '../src/store/design';
import {uiText} from '../src/store/uiText';
import {useThemeColors} from '../src/store/theme';
import {useStore} from '../src/store/useStore';
import {badgeProgress} from '../src/utils/badges';

export const BADGES = [
    { id: 'first_sub', icon: '💳', title: { tr: 'İlk Adım', en: 'First Step' }, desc: { tr: 'İlk aboneliğini ekledin.', en: 'Added your first subscription.' } },
    { id: 'first_task', icon: '📌', title: { tr: 'Sorumluluk Sahibi', en: 'Responsible' }, desc: { tr: 'İlk sorumluluğunu ekledin.', en: 'Added your first task.' } },
    { id: 'streak_3', icon: '🔥', title: { tr: '3 Günlük Seri', en: '3-Day Streak' }, desc: { tr: 'Uygulamayı peş peşe 3 gün kullandın.', en: 'Used the app 3 days in a row.' } },
    { id: 'streak_7', icon: '⚡', title: { tr: 'Haftalık Seri', en: 'Weekly Streak' }, desc: { tr: 'Uygulamayı peş peşe 7 gün kullandın.', en: 'Used the app 7 days in a row.' } },
    { id: 'streak_30', icon: '🏔️', title: { tr: 'Aylık Seri', en: 'Monthly Streak' }, desc: { tr: '30 gün üst üste giriş yaptın!', en: '30 days in a row — incredible!' } },
    { id: 'streak_90', icon: '💎', title: { tr: 'Elmas Seri', en: 'Diamond Streak' }, desc: { tr: '90 gün üst üste — efsane!', en: '90 days straight — legendary!' } },
    { id: 'streak_365', icon: '🏆', title: { tr: 'Yıllık Şampiyon', en: 'Yearly Champion' }, desc: { tr: 'Tam 1 yıl boyunca her gün girdin!', en: 'Used the app every day for a full year!' } },
    { id: 'subs_5', icon: '📊', title: { tr: 'Analist', en: 'Analyst' }, desc: { tr: '5 abonelik takip ediyorsun.', en: 'Tracking 5 subscriptions.' } },
    { id: 'tasks_10', icon: '🎯', title: { tr: 'Düzenli', en: 'Organized' }, desc: { tr: '10 sorumluluğu tamamladın.', en: 'Completed 10 tasks.' } },
    { id: 'saver', icon: '💰', title: { tr: 'Takipçi', en: 'Tracker' }, desc: { tr: 'Bir aboneliği takipten kaldırdın.', en: 'Removed a subscription from tracking.' } },
    { id: 'ai_curious', icon: '🧠', title: { tr: 'AI Meraklısı', en: 'AI Explorer' }, desc: { tr: 'Yapay zekaya ilk sorunu sordun.', en: 'Asked your first AI question.' } },
    { id: 'biometric', icon: '🔒', title: { tr: 'Güvenlikçi', en: 'Security First' }, desc: { tr: 'Biyometrik kilidi aktifleştirdin.', en: 'Enabled biometric lock.' } },
    { id: 'globe', icon: '🌍', title: { tr: 'Gezgin', en: 'Globe Trotter' }, desc: { tr: 'Uygulama dilini değiştirdin.', en: 'Changed app language.' } },
    { id: 'budgeter', icon: '📈', title: { tr: 'Bütçeci', en: 'Budgeter' }, desc: { tr: 'Aylık bütçe hedefi belirledin.', en: 'Set a monthly budget goal.' } },
    { id: 'pro_user', icon: '👑', title: { tr: 'Hayatının Hakimi', en: 'Life Master' }, desc: { tr: 'Luxtra Pro abonesi oldun.', en: 'Became a Luxtra Pro member.' } },
];

function goal(id:string){
  if(id.startsWith('streak_'))return uiText('Use the app {0} days in a row','Uygulamayı art arda {0} gün kullan.',[Number(id.slice(7))]);
  switch(id){
    case 'first_sub':return uiText('Track {0} subscriptions','{0} aboneliği takip et.',[1]);
    case 'first_task':return uiText('Add your first task','İlk görevini ekle.');
    case 'subs_5':return uiText('Track {0} subscriptions','{0} aboneliği takip et.',[5]);
    case 'tasks_10':return uiText('Complete {0} tasks','{0} görev tamamla.',[10]);
    case 'saver':return uiText('Stop tracking a subscription','Bir aboneliği takipten çıkar.');
    case 'ai_curious':return uiText('Ask the AI assistant','AI asistanından bir öneri al.');
    case 'biometric':return uiText('Enable biometric lock','Biyometrik kilidi etkinleştir.');
    case 'globe':return uiText('Change the app language','Uygulama dilini değiştir.');
    case 'budgeter':return uiText('Set a monthly budget','Aylık bütçeni belirle.');
    case 'pro_user':return uiText('Join Luxtra Pro','Luxtra Pro üyesi ol.');
  }
}

export default function AchievementsScreen(){
  const {achievements,user,language}=useStore();
  const c=useThemeColors();
  const {unlocked,locked,ratio}=badgeProgress(BADGES,achievements,!!user?.isPro);
  const [filter,select]=useState<'all'|'earned'|'locked'>('all');
  const labels={all:uiText('All','Tümü'),earned:uiText('Earned','Kazanılanlar'),locked:uiText('Locked','Kilitli')};
  const counts={all:BADGES.length,earned:unlocked.length,locked:locked.length};
  const groups=[{key:'earned',data:unlocked},{key:'locked',data:locked}] as const;
  const row={flexDirection:'row',alignItems:'center',gap:12} as const;
  return <SettingsPage title={uiText('Achievements','Başarımlar')}>
    <View style={[panel(c),{gap:16,borderColor:c.emerald+'55'}]}>
      <View style={row}>
        <View style={{width:52,height:52,borderRadius:17,backgroundColor:c.emerald+'18',alignItems:'center',justifyContent:'center'}}>
          <Trophy size={26} color={c.emerald}/>
        </View>
        <View style={{flex:1,gap:5}}>
          <Text style={[type.small,{color:c.muted}]}>{uiText('Badge Collection','Rozet Koleksiyonu')}</Text>
          <Text style={[type.title,type.numeric,{color:c.offWhite}]}>{unlocked.length} / {BADGES.length}</Text>
        </View>
        <Text style={[type.value,{color:c.emerald}]}>{ratio.toLocaleString(language,{style:'percent'})}</Text>
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={uiText('Badges Unlocked','Rozet Açıldı')}
        accessibilityValue={{min:0,max:BADGES.length,now:unlocked.length}} style={{height:8,backgroundColor:c.inputBg,borderRadius:4}}>
        <View style={{height:8,backgroundColor:c.emerald,borderRadius:4,width:`${ratio*100}%`}}/>
      </View>
    </View>
    <View style={[row,{flexWrap:'wrap',gap:6}]}>
      {(['all','earned','locked'] as const).map(key=><TouchableOpacity key={key} accessibilityRole="button"
        accessibilityState={{selected:key===filter}} onPress={()=>select(key)} disabled={!counts[key]}
        style={{minHeight:44,flexGrow:1,paddingHorizontal:10,justifyContent:'center',alignItems:'center',borderRadius:14,backgroundColor:key===filter?c.emerald+'18':c.inputBg}}>
        <Text style={[type.button,{color:key===filter?c.emerald:c.muted}]}>{labels[key]} · {counts[key]}</Text>
      </TouchableOpacity>)}
    </View>
    {groups.map(({key,data})=>{
      if(!data.length||(filter!=='all'&&filter!==key&&counts[filter]))return null;
      const earned=key==='earned';
      return <View key={key} style={{gap:10}}>
        <Text accessibilityRole="header" style={[type.heading,{color:c.offWhite}]}>{labels[key]}</Text>
        <View style={[panel(c),{paddingVertical:0}]}>
          {data.map((badge,i)=><View key={badge.id} accessible style={[row,{paddingVertical:15,borderTopWidth:i?1:0,borderTopColor:c.cardBorder}]}>
            <View style={{width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:earned?c.emerald+'15':c.inputBg}}>
              {earned?<Text style={{fontSize:22}}>{badge.icon}</Text>:<Lock size={19} color={c.muted}/>}
            </View>
            <View style={{flex:1,gap:5}}>
              <Text style={[type.value,{color:c.offWhite}]}>{uiText(badge.title.en,badge.title.tr)}</Text>
              <Text style={[type.small,{color:c.muted,lineHeight:19}]}>{earned?uiText(badge.desc.en,badge.desc.tr):goal(badge.id)}</Text>
            </View>
            {earned&&<Check size={18} color={c.emerald}/>}
          </View>)}
        </View>
      </View>;
    })}
  </SettingsPage>;
}
