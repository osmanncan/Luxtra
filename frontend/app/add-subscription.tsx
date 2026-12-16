import {ReminderField,useReminder} from '../src/components/shared/ReminderField';
import {action} from '../src/store/design';
import { calendarStamp } from '../src/utils/dates';
import { uiText } from '../src/store/uiText';
import { dayKey, parseDateInput, readAmount, amountInput } from '../src/utils/dates';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,

  Repeat,
  Tag
} from 'lucide-react-native';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DateField } from '../src/components/shared/CustomDatePickerModal';
import { FormField } from '../src/components/shared/FormField';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import { canAddSubscription, FREE_LIMITS } from '../src/store/proFeatures';
import { useThemeColors } from '../src/store/theme';
import { CURRENCIES, SUB_CATEGORIES, useStore } from '../src/store/useStore';


export default function AddSubscription() {
  const router = useRouter();
  const addSubscription = useStore((s) => s.addSubscription);
  const subscriptions = useStore((s) => s.subscriptions);
  const customCategories = useStore((s) => s.customCategories);
  const isPro = useStore((s) => s.user?.isPro ?? false);
  const language = useStore((s) => s.language);
  const userCurrency = useStore((s) => s.currency);
  const c = useThemeColors();
    const insets=useSafeAreaInsets();
  const curr = CURRENCIES[userCurrency] || CURRENCIES.TRY;

  const allCategories = { ...SUB_CATEGORIES, ...customCategories };

  const [adding, setAdding] = useState(false);

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(dayKey());
  const [cycle, setCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [category, setCategory] = useState('General');

  const reminder=useReminder(day);
  const numericAmount=readAmount(amount,language);
  const isValid=!!name.trim()&&numericAmount!==null&&reminder.valid();

  const handleSave = async () => {
    if (adding) return;
    if (!canAddSubscription(subscriptions.length, isPro)) {
      Alert.alert(
        uiText("Limit Reached", "Limit Aşıldı"),
        uiText("Free plan allows up to {0} subscriptions. Upgrade to Pro!", "Ücretsiz planda en fazla {0} abonelik ekleyebilirsin. Pro'ya geç!", [FREE_LIMITS.maxSubscriptions]),
        [
          { text: uiText("Cancel", "İptal"), style: 'cancel' },
          { text: uiText("Upgrade", "Pro'ya Geç"), onPress: () => router.push('/modal') },
        ]
      );
      return;
    }

    if(!isValid||numericAmount===null||!reminder.valid())return;
    const nextDate=parseDateInput(day);
    const newId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });

    setAdding(true);


    const success = await addSubscription({
      id: newId,
      name: name.trim(),
      amount: numericAmount,
      anchorDay: nextDate.getDate(),
      currency: userCurrency,
      billingCycle: cycle,
      nextBillingDate: calendarStamp(nextDate),
      category,
      ...reminder.options,
    });

    setAdding(false);
    if (!success) return;
    import('expo-haptics').then(Haptics => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
    router.back();
  };

  return (
    <View style={[st.container, { backgroundColor: c.base, paddingTop:insets.top+12 }]}>
      <View style={st.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText("Back","Geri")} hitSlop={6} onPress={() => router.back()} style={[st.backBtn, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
          <ArrowLeft size={22} color={c.offWhite} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={[st.headerTitle, { color: c.offWhite }]}>
          {uiText("New Subscription", "Yeni Abonelik")}
        </Text>
        <View style={{ width: 48 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom+40 }}>



          <FormField
            label={uiText("Service Name", "Hizmet Adı")}
            placeholder={uiText("Netflix, Spotify, Gym...", "Netflix, Spotify, Spor Salonu...")}
            value={name}
            onChangeText={setName} error={!name.trim()?uiText('Please enter a name','Lütfen bir isim girin'):undefined}
            colors={c}
            returnKeyType="done"
            icon={<Tag size={16} color={c.dim}  />}
          />

          <FormField label={uiText('Amount','Tutar')} value={amount} onChangeText={setAmount}
            placeholder={(0).toLocaleString(language,{minimumFractionDigits:2})} keyboardType="decimal-pad"
            error={numericAmount===null?uiText('Enter a positive amount.','Sıfırdan büyük bir tutar gir.'):undefined}
            onBlur={()=>{if(numericAmount!==null)setAmount(amountInput(numericAmount,language))}}
            colors={c} suffix={curr.code}/>
          <DateField label={uiText('Next payment date','Sonraki ödeme tarihi')} value={day} onChange={setDay}/>

          <Text style={[st.label, { color: c.muted }]}>
            {uiText("BILLING CYCLE", "ÖDEME DÖNEMİ")}
          </Text>
          <View style={st.cycleRow}>
            {(['monthly', 'yearly'] as const).map((opt) => (
              <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:cycle===opt}}
                key={opt}
                onPress={() => setCycle(opt)}
                style={[st.cycleBtn, { backgroundColor: c.card, borderColor: cycle === opt ? c.emerald : c.cardBorder }]}
              >
                <Repeat size={14} color={cycle === opt ? c.emerald : c.dim} />
                <Text style={[st.cycleBtnText, { color: cycle === opt ? c.emerald : c.subtle }]}>
                  {opt === 'monthly' ? (uiText("Monthly", "Aylık")) : (uiText("Yearly", "Yıllık"))}
                </Text>
              </TouchableOpacity>
            ))}
          </View>


          <Text style={[st.label, { color: c.muted }]}>
            {uiText("CATEGORY", "KATEGORİ")}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            {['General',...Object.keys(allCategories).filter(key=>key!=='General')].map((cat_key) => {
              const catConfig = allCategories[cat_key]??SUB_CATEGORIES.General;
              const active = category === cat_key;
              return (
                <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:category===cat_key}}
                  key={cat_key}
                  onPress={() => setCategory(cat_key)}
                  style={[st.catChip, { backgroundColor: c.card, borderColor: active ? c.emerald : c.cardBorder }]}
                >
                  <Text style={{ fontSize: 14 }}>{catConfig.emoji}</Text>
                  <Text style={[st.catChipText, { color: active ? c.emerald : c.muted }]}>
                    {Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,cat_key)?uiText(cat_key):cat_key}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <ReminderField form={reminder}/>
          <TouchableOpacity accessibilityRole="button"
            style={[st.saveBtn, { backgroundColor: isValid ? c.emerald : c.card }, !isValid && { borderWidth: 1, borderColor: c.cardBorder }]}
            onPress={handleSave}
            disabled={!isValid || adding}
            activeOpacity={0.85}
          >
            <Text style={[st.saveBtnText, { color: isValid ? action(c,'primary').ink : c.dim }]}>
              {adding ? (uiText("Saving...", "Kaydediliyor...")) : (uiText("Save Subscription", "Aboneliği Kaydet"))}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>


    </View>
  );
}

const st = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    alignSelf:'center',width:'100%',maxWidth:680,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backBtn: {
        width: 48,height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
  },
  headerTitle: {
        flex:1,textAlign:'center',paddingHorizontal:6,
    fontSize: 17,
    fontWeight: '600',
  },

  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
    marginLeft: 4,
  },
  cycleRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  cycleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  cycleBtnText: {
        flexShrink:1,textAlign:'center',
    fontWeight: '700',
    fontSize: 14,
  },
  catChip: {
        minHeight:48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 10,
    gap: 6,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 17,
    fontWeight: '700',
  },
});
