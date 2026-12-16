import {MissingPage} from '../src/components/shared/StatusPage';
import {ReminderField,useReminder} from '../src/components/shared/ReminderField';
import {action} from '../src/store/design';
import { uiText } from '../src/store/uiText';
import {calendarStamp,dayKey,dayDifference,parseDateInput} from '../src/utils/dates';
import type {Task} from '../src/store/useStore';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {ArrowLeft,RefreshCw} from 'lucide-react-native';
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
import { canAddResponsibility, FREE_LIMITS } from '../src/store/proFeatures';
import { useThemeColors } from '../src/store/theme';
import { useStore } from '../src/store/useStore';

export default function AddResponsibility() {
    const {id} = useLocalSearchParams<{id?:string}>();
    const task = useStore(s=>s.tasks.find(t=>t.id===id));
    return <TaskForm key={id ?? 'new'} base={task} editing={!!id}/>;
}
function TaskForm({base,editing}:{base?:Task;editing:boolean}) {
    const router=useRouter();
    const [original]=useState(base);
    const [today]=useState(()=>dayKey());
    const initialDays=original?String(dayDifference(today,dayKey(original.dueDate))):'';
    const addTask = useStore((s) => s.addTask);
    const tasks = useStore((s) => s.tasks);
    const isPro = useStore((s) => s.user?.isPro ?? false);

    const c = useThemeColors();
    const insets=useSafeAreaInsets();

    const [title, setTitle] = useState(original?.title ?? '');
    const [saving, setSaving] = useState(false);
    const [daysDue, setDaysDue] = useState(initialDays);
    const [isRecurring, setIsRecurring] = useState(original?.isRecurring ?? false);
    const [recurringMonths, setRecurringMonths] = useState(original?.recurringMonths?.toString() ?? '');
    const keepDate=original&&initialDays===daysDue;
    const daysValid=keepDate||(/^\d+$/.test(daysDue)&&Number(daysDue)<=36500);
    const due=parseDateInput(today);
    if(daysValid)due.setDate(due.getDate()+Number(daysDue));
    const day=daysValid?dayKey(due):'';
    const reminder=useReminder(day,original,original?.dueDate);
    const months=Number(recurringMonths);
    const repeatValid=!isRecurring||(/^\d+$/.test(recurringMonths)&&months>=1&&months<=120);
    const isValid=!!title.trim()&&daysValid&&repeatValid&&reminder.valid();
    const handleSave = async () => {
        if (saving) return;
        if (!editing && !canAddResponsibility(tasks.filter(t=>!t.isCompleted).length, isPro)) {
            Alert.alert(
                uiText("Limit Reached", "Limit Aşıldı"),
                uiText("Free plan allows up to {0} responsibilities. Upgrade to Pro!", "Ücretsiz planda en fazla {0} sorumluluk ekleyebilirsin. Pro'ya geç!", [FREE_LIMITS.maxResponsibilities]),
                [
                    { text: uiText("Cancel", "İptal"), style: 'cancel' },
                    { text: uiText("Upgrade", "Pro'ya Geç"), onPress: () => router.push('/modal') },
                ]
            );
            return;
        }

        if(!isValid||!reminder.valid())return;
        if (isRecurring && !isPro && !original?.isRecurring) {
            Alert.alert(
                uiText("Pro Feature", "Pro Özelliği"),
                uiText("Recurring tasks are a Pro feature. Would you like to upgrade?", "Tekrarlayan görevler Pro özelliğidir. Yükseltmek ister misin?"),
                [
                    { text: uiText("Cancel", "İptal"), style: 'cancel' },
                    { text: uiText("Upgrade", "Pro'ya Geç"), onPress: () => router.push('/modal') },
                ]
            );
            return;
        }



        const newId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });


        setSaving(true);
        const task:Task = {
            id: original?.id ?? newId,
            title: title.trim(),
            dueDate: keepDate ? original.dueDate : calendarStamp(due),
            anchorDay: keepDate ? original.anchorDay : due.getDate(),
            isCompleted: false,
            priority: original?.priority ?? 'medium',
            type: 'life',
            isRecurring,
            recurringMonths: isRecurring ? months : undefined,
            ...reminder.options,
        };
        const success = original ? await useStore.getState().updateTask(original,task) : await addTask(task);

        setSaving(false);
        if (!success) return;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
    };

    if(editing && (!original || !base || base.isCompleted)) return <MissingPage kind="task"/>;


    return (
        <View style={[s.container, { backgroundColor: c.base, paddingTop:insets.top+12 }]}>
            <View style={s.header}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={uiText("Back","Geri")} hitSlop={6} onPress={() => router.back()} style={[s.backBtn, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
                    <ArrowLeft size={22} color={c.offWhite} strokeWidth={2.5} />
                </TouchableOpacity>
                <Text style={[s.headerTitle, { color: c.offWhite }]}>
                    {editing ? uiText("Edit","Düzenle") : uiText("New Responsibility", "Yeni Sorumluluk")}
                </Text>
                <View style={{ width: 48 }} />
            </View>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom+40 }} showsVerticalScrollIndicator={false}>



                    <FormField
                        label={uiText("Title", "Başlık")}
                        placeholder={uiText("e.g. Renew Car Insurance", "örn. Araç Sigortası Yenile")}
                        value={title}
                        onChangeText={setTitle} error={!title.trim()?uiText('Please enter a title','Lütfen bir başlık girin'):undefined}
                        colors={c}
                        returnKeyType="done"
                    />

                    <FormField
                        label={uiText("Due In (Days)", "Kaç Gün Sonra")}
                        placeholder={uiText("e.g. 14", "örn. 14")}
                        keyboardType="number-pad"
                        value={daysDue}
                        onChangeText={setDaysDue}
                        colors={c}
                        error={!daysValid?uiText('Please enter due days','Lütfen kaç gün sonra olduğunu girin'):undefined}
                        suffix={uiText("days from now", "gün sonra")}
                    />
                    <DateField label={uiText('Due date','Vade tarihi')} value={day} min={today}
                      onChange={key=>setDaysDue(String(dayDifference(today,key)))}/>
                    <Text style={[s.label, { color: c.muted }]}>
                        {uiText("RECURRING?", "TEKRARLAYAN MI?")}
                    </Text>
                    <TouchableOpacity accessibilityRole="switch" accessibilityState={{checked:isRecurring}}
                        style={[s.recurToggle, { backgroundColor: c.card, borderColor: isRecurring ? c.blue : c.cardBorder }]}
                        onPress={()=>setIsRecurring(!isRecurring)}
                        activeOpacity={0.8}
                    >
                        <RefreshCw size={18} color={isRecurring ? c.blue : c.dim} />
                        <Text style={[s.recurLabel, { color: isRecurring ? c.blue : c.muted }]}>
                            {isRecurring ? (uiText("Recurring task", "Tekrarlayan görev")) : (uiText("One-time task", "Tek seferlik görev"))}
                        </Text>
                        <View style={[s.recurDot, { backgroundColor: isRecurring ? c.blue : c.dim }]} />
                    </TouchableOpacity>

                    {isRecurring && (
                        <View style={{ marginTop: 8 }}>
                            <FormField label={uiText('REPEAT EVERY (MONTHS)','KAÇ AYDA BİR')} colors={c}
                              value={recurringMonths} keyboardType="number-pad" onChangeText={setRecurringMonths}
                              error={!repeatValid?uiText('Repeat interval must be a whole number from 1 to 120 months.','Tekrar aralığı 1–120 ay arasında tam sayı olmalı.'):undefined}/>
                            <View style={s.recurOptions}>
                                {[3, 6, 12].map(m => (
                                    <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:Number(recurringMonths)===m}}
                                        key={m}
                                        style={[s.recurOption, {
                                            backgroundColor: months === m ? c.blue + '20' : c.card,
                                            borderColor: months === m ? c.blue : c.cardBorder,
                                        }]}
                                        onPress={() => setRecurringMonths(m.toString())}
                                    >
                                        <Text style={[s.recurOptionText, { color: months === m ? c.blue : c.muted }]}>
                                            {m} {uiText("mo", "ay")}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    )}

                    <ReminderField form={reminder}/>
                    <TouchableOpacity accessibilityRole="button"
                        style={[s.saveBtn, { backgroundColor: isValid ? c.emerald : c.card }, !isValid && { borderWidth: 1, borderColor: c.cardBorder }]}
                        onPress={handleSave}
                        disabled={saving || !isValid}
                        activeOpacity={0.85}
                    >
                        <Text style={[s.saveText, { color: isValid ? action(c,'primary').ink : c.dim }]}>
                            {saving?uiText('Saving...','Kaydediliyor...'):uiText('Save','Kaydet')}
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>


        </View>
    );
}

const s = StyleSheet.create({
    container: {
        flex: 1,
        alignSelf:'center',width:'100%',maxWidth:680,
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

    label: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1.2,
        marginBottom: 8,
        marginLeft: 4,
    },

    saveBtn: {
        borderRadius: 14,
        paddingVertical: 18,
        alignItems: 'center',
    },
    saveText: {
        fontSize: 16,
        fontWeight: '700',
    },
    recurToggle: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 18,
        paddingVertical: 14,
        gap: 12,
        marginBottom: 16,
    },
    recurLabel: {
        flex: 1,
        fontSize: 15,
        fontWeight: '600',
    },
    recurDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    recurOptions: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 16,
    },
    recurOption: {
        minHeight:48,
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
    },
    recurOptionText: {
        fontSize: 14,
        fontWeight: '700',
    },

});
