import {MissingPage} from '../../src/components/shared/StatusPage';
import {ReminderField,useReminder} from '../../src/components/shared/ReminderField';
import {action} from '../../src/store/design';
import {Details} from '../../src/components/spending/Details';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import { calendarStamp } from '../../src/utils/dates';
import { uiText } from '../../src/store/uiText';
import { dayKey, parseDateInput, readAmount, amountInput } from '../../src/utils/dates';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    ArrowLeft,

    Repeat,
    Save,
    Tag,
    Trash2
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { DateField } from '../../src/components/shared/CustomDatePickerModal';
import { FormField } from '../../src/components/shared/FormField';
import { useThemeColors } from '../../src/store/theme';
import { translations } from '../../src/store/translations';
import { CURRENCIES, SUB_CATEGORIES, useStore } from '../../src/store/useStore';

export default function SubscriptionDetails() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const insets=useSafeAreaInsets();
    const { subscriptions, removeSubscription, updateSubscription, markSubscriptionPaid, language, currency, customCategories } = useStore();
    const c = useThemeColors();
    const t = translations[language].editSubscription;


    const subId = Array.isArray(id) ? id[0] : id;
    const sub = subscriptions.find((s) => s.id === subId);
    const curr = CURRENCIES[sub?.currency || currency] || CURRENCIES.TRY;
    const original = useRef(sub);
    const [isEditing, setIsEditing] = useState(false);
    const [name, setName] = useState(sub?.name || '');
    const [amount,setAmount]=useState(sub?amountInput(sub.amount,language):'');
    const [desc, setDesc] = useState(sub?.description || '');
    const [category, setCategory] = useState(sub?.category || 'General');
    const [cycle, setCycle] = useState<'monthly' | 'yearly'>(sub?.billingCycle || 'monthly');
    const [day, setDay] = useState(sub ? dayKey(sub.nextBillingDate) : dayKey());
    const reminder=useReminder(day,original.current,original.current?.nextBillingDate);
    const [saving,setSaving]=useState(false);
    const numericAmount=readAmount(amount,language);
    const isValid=!!name.trim()&&numericAmount!==null&&reminder.valid();
    const allCategories = { ...SUB_CATEGORIES, ...customCategories };
    if (!sub) return <MissingPage kind="subscription"/>;

    const handleDelete = () => {
        Alert.alert(
            t.deleteSubscription + '?',
            t.deleteConfirm,
            [
                { text: uiText("Cancel", "İptal"), style: 'cancel' },
                {
                    text: uiText("Delete", "Sil"),
                    style: 'destructive',
                    onPress: async () => {
                        if (await removeSubscription(sub.id)) router.back();
                    }
                }
            ]
        );
    };

    const handleSave = async () => {
      if(saving||!isValid||numericAmount===null||!reminder.valid())return;
      setSaving(true);
      try{
        const nextDate=parseDateInput(day);
        const base = original.current;
        if (!base) return;
        const changedDate = day !== dayKey(base.nextBillingDate);

        const success = await updateSubscription(sub.id, {
          name: name.trim(), amount: numericAmount, description: desc || undefined, category, billingCycle: cycle,
          ...(changedDate ? { nextBillingDate: calendarStamp(nextDate), anchorDay: nextDate.getDate() } : {}),
          ...reminder.options,
        }, base);
        if (success) setIsEditing(false);
      } finally {setSaving(false);}
    };

    const handleMarkPaid = () => {
        void markSubscriptionPaid(sub.id, sub.nextBillingDate);
    };



    return (
        <View style={[s.container, { backgroundColor: c.base, paddingTop:insets.top+12 }]}>
            <View style={s.header}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText("Back","Geri")} hitSlop={6} onPress={() => router.back()} style={[s.backBtn, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
                    <ArrowLeft size={22} color={c.offWhite} />
                </TouchableOpacity>
                <Text style={[s.headerTitle, { color: c.offWhite }]}>
                    {isEditing ? t.title : (uiText("Details", "Detaylar"))}
                </Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => {
                    original.current = sub;
                    setName(sub.name);
                    setAmount(amountInput(sub.amount,language));
                    setDesc(sub.description ?? '');
                    setCategory(sub.category);
                    setCycle(sub.billingCycle);
                    setDay(dayKey(sub.nextBillingDate));
                    reminder.reset(sub);
                    setIsEditing(!isEditing);
                }}>
                    <Text style={[s.editText, { color: isEditing ? c.red : c.emerald }]}>
                        {isEditing ? (uiText("Cancel", "İptal")) : (uiText("Edit", "Düzenle"))}
                    </Text>
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom+40 }} showsVerticalScrollIndicator={false}>
                    {!isEditing ? (
                        <Details item={sub} pay={handleMarkPaid}/>
                    ) : (
                        <View style={s.form}>
                            <FormField
                                label={t.nameLabel}
                                icon={<Tag size={16} color={c.dim} />}
                                value={name}
                                onChangeText={setName} error={!name.trim()?uiText('Please enter a name','Lütfen bir isim girin'):undefined}
                                colors={c}
                            />

                            <FormField label={uiText('Amount','Tutar')} value={amount} onChangeText={setAmount}
                              placeholder={(0).toLocaleString(language,{minimumFractionDigits:2})} keyboardType="decimal-pad"
                              error={numericAmount===null?uiText('Enter a positive amount.','Sıfırdan büyük bir tutar gir.'):undefined}
                              onBlur={()=>{if(numericAmount!==null)setAmount(amountInput(numericAmount,language))}}
                              colors={c} suffix={curr.code}/>
                            <DateField label={uiText('Next payment date','Sonraki ödeme tarihi')} value={day} onChange={setDay}/>

                            <View style={s.field}>
                                <Text style={[s.label, { color: c.muted }]}>{t.cycleLabel.toUpperCase()}</Text>
                                <View style={s.cycleRow}>
                                    {(['monthly', 'yearly'] as const).map((opt) => (
                                        <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:cycle===opt}}
                                            key={opt}
                                            onPress={() => setCycle(opt)}
                                            style={[s.cycleBtn, { backgroundColor: c.card, borderColor: cycle === opt ? c.emerald : c.cardBorder }]}
                                        >
                                            <Repeat size={14} color={cycle === opt ? c.emerald : c.dim} />
                                            <Text style={[s.cycleBtnText, { color: cycle === opt ? c.emerald : c.subtle }]}>
                                                {opt === 'monthly' ? (uiText("Monthly", "Aylık")) : (uiText("Yearly", "Yıllık"))}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>



                            <View style={s.field}>
                                <Text style={[s.label, { color: c.muted }]}>{t.categoryLabel.toUpperCase()}</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                                    {[sub.category,...Object.keys(allCategories).filter(key=>key!==sub.category)].map((cat_key) => {
                                        const catConfig = allCategories[cat_key]??SUB_CATEGORIES.General;
                                        const active = category === cat_key;
                                        return (
                                            <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:category===cat_key}}
                                                key={cat_key}
                                                onPress={() => setCategory(cat_key)}
                                                style={[s.catChip, { backgroundColor: c.card, borderColor: active ? c.emerald : c.cardBorder }]}
                                            >
                                                <Text style={{ fontSize: 14 }}>{catConfig.emoji}</Text>
                                                <Text style={[s.catChipText, { color: active ? c.emerald : c.muted }]}>
                                                    {Object.prototype.hasOwnProperty.call(SUB_CATEGORIES,cat_key)?uiText(cat_key):cat_key}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            </View>
                        </View>
                    )}

                    {isEditing ? (
                        <View style={{gap:12,marginTop:12}}>
                            <ReminderField form={reminder}/>
                            <TouchableOpacity accessibilityRole="button" disabled={saving||!isValid} onPress={handleSave} style={[s.saveBtn,{backgroundColor:isValid?c.emerald:c.card}]}>
                                <Save size={18} color={isValid?action(c,'primary').ink:c.muted}/>
                                <Text style={[s.saveText,{color:isValid?action(c,'primary').ink:c.muted}]}>{saving?uiText('Saving...','Kaydediliyor...'):t.saveChanges}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity accessibilityRole="button" onPress={handleDelete} style={[s.deleteBtn, { backgroundColor: c.red + '10', borderColor: c.red + '25' }]} activeOpacity={0.8}>
                                <Trash2 size={18} color={c.red} />
                                <Text style={[s.deleteText, { color: c.red }]}>{t.deleteSubscription}</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity accessibilityRole="button" onPress={handleDelete} style={[s.deleteBtn, { backgroundColor: c.red + '10', borderColor: c.red + '25', marginTop: 12 }]} activeOpacity={0.8}>
                            <Trash2 size={18} color={c.red} />
                            <Text style={[s.deleteText, { color: c.red }]}>{t.deleteSubscription}</Text>
                        </TouchableOpacity>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>


        </View>
    );
}

const s = StyleSheet.create({
    container: {
        flex: 1,
        paddingHorizontal: 20,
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
    editText: {
        fontSize: 15,
        fontWeight: '600',
    },
    form: {
        gap: 4,
        marginBottom: 24,
    },
    field: {
        gap: 8,
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.2,
        marginLeft: 2,
    },
    cycleRow: {
        flexDirection: 'row',
        gap: 12,
    },
    cycleBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        gap: 8,
    },
    cycleBtnText: {
        flexShrink:1,textAlign:'center',
        fontWeight: '700',
        fontSize: 13,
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
    deleteBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 14,
        borderWidth: 1,
        gap: 8,
    },
    deleteText: {
        fontSize: 15,
        fontWeight: '700',
    },
    saveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 14,
        gap: 8,
    },
    saveText: {
        color: '#0F1419',
        fontSize: 15,
        fontWeight: '700',
    },


});
