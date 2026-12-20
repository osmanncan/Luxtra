import {AdPrivacyOptions} from '../../src/components/AdBanner';
import {shareReport} from '../../src/services/reportService';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {action,icon,radius,type} from '../../src/store/design';
import {money} from '../../src/utils/overview';
import { uiText } from '../../src/store/uiText';
import Constants from 'expo-constants';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import { useRouter } from 'expo-router';
import {
  AlertTriangle, CalendarDays, History, FileText, Check,
  Bell,
  BellOff,
  Brain,
  ChevronRight,
  Clock,
  CreditCard,
  Globe,
  HelpCircle,
  Layers,
  Lock,
  LogOut,
  Moon,
  Palette,
  Radio,
  Shield,
  Sun,
  Unlock,
  User,
  Wallet
} from 'lucide-react-native';
import { parseBudget } from '../../src/utils/dates';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useThemeColors } from '../../src/store/theme';
import { translations } from '../../src/store/translations';
import { CURRENCIES, useStore } from '../../src/store/useStore';

export default function SettingsScreen() {
  const router = useRouter();
  const insets=useSafeAreaInsets();
  const {
    user, language, setLanguage, theme,
    subscriptions, tasks, logout, currency, setCurrency,
    monthlyBudget, setMonthlyBudget,
    isBiometricEnabled, toggleBiometric,
    notificationsEnabled, setNotificationsEnabled,
    notificationTime, setNotificationTime,
    unlockAchievement, achievements,
  } = useStore();
  const c = useThemeColors();
  const t = (translations)[language].settings;
  const isPro = user?.isPro ?? false;
  const curr = CURRENCIES[currency as keyof typeof CURRENCIES] || CURRENCIES.TRY;

  const [budgetInput, setBudgetInput] = useState(monthlyBudget > 0 ? monthlyBudget.toString() : '');
  const [showBudgetInput, setShowBudgetInput] = useState(false);
  const [hasBiometrics, setHasBiometrics] = useState(false);

  useEffect(() => {
    (async () => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setHasBiometrics(compatible && enrolled);
    })();
  }, []);

  const handleSignOut = () => {
    Alert.alert(t.signOut, t.signOutConfirm, [
      { text: uiText("Cancel", "İptal"), style: 'cancel' },
      { text: t.signOut, style: 'destructive', onPress: () => { logout(); } },
    ]);
  };

  useEffect(() => {
    setShowBudgetInput(false);
    setBudgetInput(String(monthlyBudget));
  }, [currency, monthlyBudget, user?.id]);

  const handleBudgetSave = () => {
    const amount = parseBudget(budgetInput);
    if (amount === null) {
      Alert.alert(uiText("Error", "Hata"), uiText("Please enter an amount", "Lütfen tutar girin"));
      return;
    }
    setMonthlyBudget(amount);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowBudgetInput(false);
  };

  const handleExportData = async () => {
    if (!isPro) { router.push('/modal'); return; }
    const exportFile = async (format: 'csv' | 'pdf', includeHistory:boolean) => {
      try {
        if(user?.id) await shareReport(user.id,format,includeHistory);
      } catch (e) { Alert.alert(uiText("Export failed", "Dışa aktarma başarısız"), e instanceof Error ? e.message : String(e)); }
    };
    const chooseFormat=(includeHistory:boolean)=>Alert.alert(uiText("Report format", "Rapor biçimi"), '', [
      { text: 'PDF', onPress: () => void exportFile('pdf',includeHistory) },
      { text: 'CSV', onPress: () => void exportFile('csv',includeHistory) },
      { text: uiText("Cancel", "İptal"), style: 'cancel' },
    ]);
    Alert.alert(uiText("Activity history","İşlem geçmişi"),'',[
      {text:uiText('Current records','Güncel kayıtlar'),onPress:()=>chooseFormat(false)},
      {text:uiText('Include history','Geçmişi dahil et'),onPress:()=>chooseFormat(true)},
      {text:uiText('Cancel','İptal'),style:'cancel'}
    ]);
  };

  type Option = {text:string; selected?:boolean; onPress?:()=>void; style?:string};
  const [picker, setPicker] = useState<{title:string; options:Option[]} | null>(null);
  const selectOption = (title:string, options:Option[]) => setPicker({title,options});
  const shortcuts=[
    {label:uiText("PDF / CSV report","PDF / CSV raporu"),Icon:FileText,run:handleExportData},
    {label:uiText("Calendar & filters","Takvim ve filtreler"),Icon:CalendarDays,run:()=>router.push('/calendar')},
    {label:uiText("Activity history","İşlem geçmişi"),Icon:History,run:()=>router.push('/history')},
  ];

  return (
    <View style={[s.container, { backgroundColor: c.base,paddingTop:insets.top+12 }]}>
      <Modal transparent visible={!!picker} onRequestClose={() => setPicker(null)}>
        <View style={{flex:1, backgroundColor:'#0008', justifyContent:'center', padding:24}}>
          <View style={[s.card,{backgroundColor:c.card,borderColor:c.cardBorder,maxHeight:'80%'}]}>
            <Text style={[s.settingText,{color:c.offWhite,padding:16,flex:undefined}]}>{picker?.title}</Text>
            <ScrollView>
              {picker?.options.map(option => (
                <TouchableOpacity key={option.text} accessibilityRole="button" accessibilityState={{selected:option.selected}} style={s.settingRow}
                  onPress={() => {setPicker(null);option.onPress?.();}}>
                  <Text style={[s.settingText,{color:option.selected?c.emerald:option.style==='cancel'?c.muted:c.offWhite}]}>{option.text}</Text>
                  {option.selected&&<Check {...icon} color={c.emerald}/>}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <StatusBar barStyle={c.statusBarStyle} />

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{width:"100%",maxWidth:680,alignSelf:"center",paddingBottom:insets.bottom+110}}>
        <Text style={[type.title,s.title, { color: c.offWhite }]}>{t.settingsTitle}</Text>

        <View style={[s.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
          <TouchableOpacity accessibilityRole="button"
            style={s.accountRow}
            activeOpacity={0.7}
            onPress={() => { router.push('/edit-profile'); }}
          >
            <View style={[s.avatar, { backgroundColor: c.emerald + '20' }]}>
              <Text style={{ fontSize:22,fontWeight:"700",color:c.emerald }}>
                {user?.name?.charAt(0)?.toUpperCase() || '?'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.name, { color: c.offWhite }]}>{user?.name || 'Luxtra'}</Text>
              <Text style={[s.email, { color: c.subtle }]}>{user?.email || ''}</Text>
            </View>
            {isPro && user?.proStatus==='verified' && (
              <View style={[s.proBadge, { backgroundColor: c.emerald + '18' }]}>
                <Text style={[s.proText, { color: c.emerald }]}>PRO</Text>
              </View>
            )}
            <ChevronRight size={18} color={c.dim} />
          </TouchableOpacity>

            {user?.proStatus!=='verified' && <TouchableOpacity accessibilityRole="button" style={{minHeight:44,justifyContent:"center",paddingHorizontal:18}} onPress={()=>void useStore.getState().refreshProStatus()}><Text style={{color:c.muted}}>{uiText("Checking membership","Üyelik kontrol ediliyor")}</Text></TouchableOpacity>}
          <View style={[s.statsRow, { borderTopColor: c.cardBorder }]}>
            <View style={s.stat}>
              <Text style={[s.statNum, { color: c.offWhite }]}>{subscriptions.length}</Text>
              <Text style={[s.statLabel, { color: c.subtle }]}>{t.subscriptionCount}</Text>
            </View>
            <View style={[s.statDivider, { backgroundColor: c.cardBorder }]} />
            <View style={s.stat}>
              <Text style={[s.statNum, { color: c.offWhite }]}>{tasks.length}</Text>
              <Text style={[s.statLabel, { color: c.subtle }]}>{t.responsibilityCount}</Text>
            </View>
          </View>
        </View>

        <View style={[s.card,{backgroundColor:c.card,borderColor:c.cardBorder}]}>
          {shortcuts.map(({Icon,label,run},index)=>
            <TouchableOpacity key={label} accessibilityRole="button" onPress={run}
              style={[s.settingRow,index>0&&{borderTopWidth:1,borderTopColor:c.cardBorder}]}>
              <Icon {...icon} color={c.emerald}/>
              <Text style={[s.settingText,{color:c.offWhite}]}>{label}</Text>
              <ChevronRight size={16} color={c.dim}/>
            </TouchableOpacity>)}
        </View>

        {!isPro && user?.proStatus==='verified' && (
          <TouchableOpacity accessibilityRole="button"
            style={[s.proCard, { backgroundColor: c.emerald + '10', borderColor: c.emerald + '25' }]}
            activeOpacity={0.8}
            onPress={() => { router.push('/modal'); }}
          >
            <Shield size={20} color={c.emerald} />
            <View style={{ flex: 1 }}>
              <Text style={[s.proTitle, { color: c.emerald }]}>{t.upgradePro}</Text>
              <Text style={[s.proSub, { color: c.subtle }]}>{t.upgradeSubtitle}</Text>
            </View>
            <ChevronRight size={18} color={c.emerald} />
          </TouchableOpacity>
        )}

        <Text style={[s.sectionLabel, { color: c.subtle }]}>{t.appSettings}</Text>
        <View style={[s.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
          <TouchableOpacity accessibilityRole="button" style={s.settingRow} onPress={() => {

            const langs: Array<'en' | 'tr' | 'es' | 'de' | 'fr' | 'it' | 'pt' | 'ar'> = ['en', 'tr', 'es', 'de', 'fr', 'it', 'pt', 'ar'];
            const labels: Record<string, string> = {
              en: 'English', tr: 'Türkçe', es: 'Español', de: 'Deutsch',
              fr: 'Français', it: 'Italiano', pt: 'Português', ar: 'العربية'
            };

            selectOption(uiText("Select Language", "Dil Seçin"),
              [
                ...langs.map(l => ({
                  text: labels[l], selected:language===l,
                  onPress: () => { setLanguage(l);  if (!achievements.includes('globe')) unlockAchievement('globe'); }
                })),
                { text: uiText("Cancel", "İptal"), style: 'cancel' }
              ]
            );
          }}>
            <View style={[s.settingIcon, { backgroundColor: c.blue + '15' }]}>
              <Globe size={18} color={c.blue} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>{t.language}</Text>
            <Text style={[s.settingValue, { color: c.muted }]}>
              {language === 'tr' ? 'Türkçe' :
                language === 'en' ? 'English' :
                  language === 'es' ? 'Español' :
                    language === 'de' ? 'Deutsch' :
                      language === 'fr' ? 'Français' :
                        language === 'it' ? 'Italiano' :
                          language === 'pt' ? 'Português' :
                            language === 'ar' ? 'العربية' : language}
            </Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => {

              const options = Object.keys(CURRENCIES);
              selectOption(uiText("Select Currency", "Para Birimi Seçin"),
                [
                  ...options.map(currKey => ({
                    selected:currency===currKey, text: `${CURRENCIES[currKey].symbol} ${currKey}`,
                    onPress: () => { setCurrency(currKey); }
                  })),
                  { text: uiText("Cancel", "Vazgeç"), style: 'cancel' }
                ]
              );
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.amber + '15' }]}>
              <Wallet size={18} color={c.amber} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>{t.currency}</Text>
            <Text style={[s.settingValue, { color: c.muted }]}>{curr.symbol} {currency}</Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => {

              const themes: Array<{ id: import('../../src/store/useStore').ThemeMode, name: string, isPro: boolean }> = [
                { id: 'light', name: uiText("Light", "Aydınlık"), isPro: false },
                { id: 'dark', name: uiText("Dark", "Karanlık"), isPro: false },
                { id: 'ocean', name: 'Ocean Blue', isPro: true },
                { id: 'burgundy', name: 'Burgundy Elite', isPro: true },
                { id: 'forest', name: 'Forest', isPro: true },
                { id: 'sunrise', name: 'Sunrise', isPro: true },
                { id: 'cosmos', name: 'Cosmos', isPro: true },
              ];

              selectOption(uiText("Select Theme", "Tema Seçin"),
                [
                  ...themes.map(th => ({
                    selected:theme===th.id, text: `${th.name} ${th.isPro && !isPro ? '(Pro 🔒)' : ''}`,
                    onPress: () => {
                      if (th.isPro && !isPro) {
                        router.push('/modal');
                      } else {
                        useStore.getState().setTheme(th.id);
                      }

                    }
                  })),
                  { text: uiText("Cancel", "İptal"), style: 'cancel' }
                ]
              );
            }}>
            <View style={[s.settingIcon, { backgroundColor: c.purple + '15' }]}>
              {theme === 'dark' || theme === 'ocean' || theme === 'burgundy' || theme === 'forest' || theme === 'cosmos' ? <Moon size={18} color={c.purple} /> : <Sun size={18} color={c.purple} />}
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>{t.theme}</Text>
            <Text style={[s.settingValue, { color: c.muted, textTransform: 'capitalize' }]}>
              {theme === 'dark' ? t.darkMode : theme === 'light' ? t.lightMode : theme}
            </Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => {

              setBudgetInput(String(monthlyBudget));
              setShowBudgetInput(!showBudgetInput);
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.emerald + '15' }]}>
              <CreditCard size={18} color={c.emerald} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>{t.budget}</Text>
            <Text style={[s.settingValue, { color: c.muted }]}>{monthlyBudget > 0 ? money(monthlyBudget,currency,language) : uiText('Set', 'Belirle')}</Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          {showBudgetInput && (
            <View style={[s.budgetInputRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}>
              <TextInput accessibilityLabel={t.budgetPlaceholder}
                style={[s.budgetInput, { backgroundColor: c.sectionBg, color: c.offWhite, borderColor: c.cardBorder }]}
                placeholder={t.budgetPlaceholder}
                placeholderTextColor={c.dim}
                keyboardType="decimal-pad"
                value={budgetInput}
                onChangeText={setBudgetInput}
              />
              <TouchableOpacity accessibilityRole="button"
                style={[s.budgetSaveBtn, { backgroundColor: c.emerald }]}
                onPress={handleBudgetSave}
              >
                <Text style={[s.budgetSaveTxt,{color:action(c,'primary').ink}]}>{t.setBudget}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <Text style={[s.sectionLabel, { color: c.subtle }]}>
          {uiText("QUICK ACCESS", "HIZLI ERİŞİM")}
        </Text>
        <View style={[s.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>
          <TouchableOpacity accessibilityRole="button"
            style={s.settingRow}
            onPress={() => {

              router.push('/ai-insights');
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.emerald + '15' }]}>
              <Brain size={18} color={c.emerald} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>
              {uiText("AI Insights", "AI Önerileri")}
            </Text>
            {!isPro && <Text style={[s.settingValue, { color: c.amber }]}>{uiText("AI Insights (3/month)", "Ayda 3 soru")}</Text>}
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={s.settingRow}
            onPress={() => { router.push('/manage-categories'); }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.purple + '15' }]}>
              <Layers size={18} color={c.purple} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>
              {uiText("Manage Categories", "Kategorileri Yönet")}
            </Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => { router.push('/achievements'); }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.amber + '15' }]}>
              <Text style={{ fontSize: 16 }}>🏆</Text>
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>
              {uiText("Achievements", "Başarımlar")}
            </Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => { router.push('/edit-profile'); }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.blue + '15' }]}>
              <User size={18} color={c.blue} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>{t.editProfile}</Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          {isPro && (
            <TouchableOpacity accessibilityRole="button"
              style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
              onPress={() => { router.push('/modal'); }}
            >
              <View style={[s.settingIcon, { backgroundColor: c.purple + '15' }]}>
                <Palette size={18} color={c.purple} />
              </View>
              <Text style={[s.settingText, { color: c.offWhite }]}>
                {uiText("Manage Pro", "Pro Yönetimi")}
              </Text>
              <ChevronRight size={16} color={c.dim} />
            </TouchableOpacity>
          )}
          {!isPro && user?.proStatus==='verified' && (
            <TouchableOpacity accessibilityRole="button"
              style={s.settingRow}
              onPress={() => { router.push('/modal'); }}
            >
              <View style={[s.settingIcon, { backgroundColor: c.amber + '15' }]}>
                <Shield size={18} color={c.amber} />
              </View>
              <Text style={[s.settingText, { color: c.offWhite }]}>
                {uiText("Upgrade Plan", "Premium Plana Geç")}
              </Text>
              <ChevronRight size={16} color={c.dim} />
            </TouchableOpacity>
          )}
          <TouchableOpacity accessibilityRole="button"
            style={s.settingRow}
            onPress={() => {

              Alert.alert(
                uiText("About", "Hakkında"),
                `Luxtra v${Constants.expoConfig?.version ?? '—'}\n© 2026 Luxtra`,
                [{ text: uiText("OK","Tamam"), style: "default" }]
              );
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.dim + '15' }]}>
              <HelpCircle size={18} color={c.dim} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>
              {uiText("About App", "Uygulama Hakkında")}
            </Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>
        </View>

        <Text style={[s.sectionLabel, { color: c.subtle }]}>
          {t.securityAlerts}
        </Text>
        <View style={[s.card, { backgroundColor: c.card, borderColor: c.cardBorder }]}>

          {hasBiometrics && (
            <TouchableOpacity accessibilityRole="switch" accessibilityState={{checked:!!isBiometricEnabled}}
              style={s.settingRow}
              onPress={async () => {

                if (!isBiometricEnabled) {
                  const result = await LocalAuthentication.authenticateAsync({
                    promptMessage: t.appLock,
                  });
                  if (result.success) {
                    toggleBiometric();
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    if (!achievements.includes('biometric')) unlockAchievement('biometric');
                  }
                } else {
                  toggleBiometric();
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }
              }}
            >
              <View style={[s.settingIcon, { backgroundColor: isBiometricEnabled ? c.emerald + '20' : c.red + '15' }]}>
                {isBiometricEnabled ? (
                  <Lock size={18} color={c.emerald} />
                ) : (
                  <Unlock size={18} color={c.red} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.settingText, { color: c.offWhite }]}>
                  {t.appLock}
                </Text>
                <Text style={[{ fontSize: 11, fontWeight: '500', marginTop: 1 }, { color: c.subtle }]}>
                  {t.appLockDesc}
                </Text>
              </View>
              <View style={[
                s.toggle,
                {
                  backgroundColor: isBiometricEnabled ? c.emerald : c.cardBorder,
                  alignItems: isBiometricEnabled ? 'flex-end' : 'flex-start',
                }
              ]}>
                <View style={[s.toggleKnob, { backgroundColor: '#fff' }]} />
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity accessibilityRole="switch" accessibilityState={{checked:!!notificationsEnabled}}
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => {

              setNotificationsEnabled(!notificationsEnabled);
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: notificationsEnabled ? c.blue + '15' : c.dim + '15' }]}>
              {notificationsEnabled ? <Bell size={18} color={c.blue} /> : <BellOff size={18} color={c.dim} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.settingText, { color: c.offWhite }]}>
                {t.notificationsEnabled}
              </Text>
              <Text style={[{ fontSize: 11, fontWeight: '500', marginTop: 1 }, { color: c.subtle }]}>
                {t.notificationsEnabledDesc}
              </Text>
            </View>
            <View style={[
              s.toggle,
              {
                backgroundColor: notificationsEnabled ? c.blue : c.cardBorder,
                alignItems: notificationsEnabled ? 'flex-end' : 'flex-start',
              }
            ]}>
              <View style={[s.toggleKnob, { backgroundColor: '#fff' }]} />
            </View>
          </TouchableOpacity>

          {notificationsEnabled && (
            <TouchableOpacity accessibilityRole="button"
              style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
              onPress={() => {

                const times = ['08:00', '09:00', '10:00', '18:00', '20:00'];
                const idx = times.indexOf(notificationTime);
                setNotificationTime(times[(idx + 1) % times.length]);
              }}
            >
              <View style={[s.settingIcon, { backgroundColor: c.amber + '15' }]}>
                <Clock size={18} color={c.amber} />
              </View>
              <Text style={[s.settingText, { color: c.offWhite }]}>{t.reminderTime}</Text>
              <Text style={[s.settingValue, { color: c.muted }]}>{notificationTime}</Text>
              <ChevronRight size={16} color={c.dim} />
            </TouchableOpacity>
          )}

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={async () => {

              const { NotificationService } = require('../../src/services/notificationService');
              const notificationId = await NotificationService.scheduleNotification(
                'test-notif',
                'Luxtra ⚡',
                uiText("This is a test notification!", "Bu bir test bildirimidir!"),
                new Date(Date.now() + 2000),
                { type: 'test' }
              );
              if (notificationId) Alert.alert(uiText("Success", "Başarılı"), t.testNotifySuccess);
              else Alert.alert(uiText("Notification not scheduled", "Bildirim oluşturulamadı"), uiText("Expo Go does not support this feature or permission was denied. Check permissions in a device build.", "Expo Go bu özelliği çalıştırmıyor veya bildirim izni verilmedi. Cihaz derlemesinde izinleri kontrol et."));
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.emerald + '15' }]}>
              <Radio size={18} color={c.emerald} />
            </View>
            <Text style={[s.settingText, { color: c.offWhite }]}>{t.testNotification}</Text>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => {

              router.push('/policies');
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.blue + '15' }]}>
              <Shield size={18} color={c.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.settingText, { color: c.offWhite }]}>{t.privacyData}</Text>
              <Text style={[{ fontSize: 11, fontWeight: '500', marginTop: 1 }, { color: c.subtle }]}>
                {uiText('Data storage and service details', 'Veri saklama ve hizmet ayrıntıları')}
              </Text>
            </View>
            <ChevronRight size={16} color={c.dim} />
          </TouchableOpacity>
          <AdPrivacyOptions/>

          <TouchableOpacity accessibilityRole="button"
            style={[s.settingRow, { borderTopWidth: 1, borderTopColor: c.cardBorder + '50' }]}
            onPress={() => {

              Alert.alert(
                '⚠️ ' + t.resetData,
                uiText("Delete this account’s tracked subscriptions, tasks, history and custom categories from the cloud? All devices will also reset the budget, currency, badges and streak on sync. This cannot be undone. Your account, store subscription, AI quota and device lock stay unchanged.", "Bu hesabın abonelik kayıtları, görevleri, geçmişi ve özel kategorileri buluttan silinsin mi? Eşitlemede tüm cihazlarda bütçe, para birimi, rozetler ve seri de sıfırlanır. Bu işlem geri alınamaz. Hesap, mağaza aboneliği, AI kotası ve cihaz kilidi korunur."),
                [
                  { text: uiText("Cancel", "İptal"), style: 'cancel' },
                  {
                    text: uiText("Delete", "Sil"),
                    style: 'destructive',
                    onPress: async () => { if (user?.id && await useStore.getState().resetData(user.id) && useStore.getState().ownerId===user.id) Alert.alert(uiText("Tracking data was reset. Other devices will update on sync.", "Takip verileri sıfırlandı. Diğer cihazlar eşitlendiğinde güncellenecek.")); }
                  },
                ]
              );
            }}
          >
            <View style={[s.settingIcon, { backgroundColor: c.red + '15' }]}>
              <AlertTriangle size={18} color={c.red} />
            </View>
            <Text style={[s.settingText, { color: c.red }]}>
              {t.resetData}
            </Text>
            <ChevronRight size={16} color={c.red + '80'} />
          </TouchableOpacity>

        </View>

        <TouchableOpacity accessibilityRole="button"
          style={[s.signOutBtn, { backgroundColor: c.red + '10', borderColor: c.red + '20' }]}
          onPress={() => {  handleSignOut(); }}
          activeOpacity={0.8}
        >
          <LogOut size={18} color={c.red} />
          <Text style={[s.signOutText, { color: c.red }]}>{t.signOut}</Text>
        </TouchableOpacity>

        <Text style={[s.version, { color: c.dim }]}>{`Luxtra v${Constants.expoConfig?.version ?? '—'}`}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,

    paddingHorizontal: 20,
  },
  title:{marginBottom:18},
  card: {
    borderRadius:radius.panel,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    gap: 14,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
  },
  email: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 2,
  },
  proBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  proText: {
    fontSize: 11,
    fontWeight: '800',
  },
  versionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    padding: 2,
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
  },
  statNum: {
    ...type.numeric,
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    textAlign:"center",fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
  },
  proCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
    marginBottom: 24,
  },
  proTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  proSub: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  settingValue: {
    ...type.numeric,maxWidth:"47%",textAlign:"right",
    fontSize: 13,
    fontWeight: '600',
  },
  budgetInputRow: {
    flexWrap:'wrap',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  budgetInput: {
    minWidth:120,
    ...type.numeric,
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    borderWidth: 1,
  },
  budgetSaveBtn: {
    minHeight:48,maxWidth:'48%',
    paddingHorizontal: 18,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetSaveTxt: {

    fontSize: 13,
    fontWeight: '700',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
  },
  signOutText: {
    fontSize: 15,
    fontWeight: '700',
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 8,
  },
});
