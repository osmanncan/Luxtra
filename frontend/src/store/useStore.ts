import {ownAvatar} from '../services/avatar';
import {backupKey, belongsTo, stagePreferences, type PendingPreferences} from './legacyPreferences';
import {readCategories} from '../utils/categories';
import {trackingRows} from '../services/tracking';
import { FREE_LIMITS, canAddSubscription, canAddResponsibility } from './proFeatures';
import { translateUi } from './translations/translateUi';
import {sessionStorage as protectedStorage} from '../services/sessionStorage';
import { Alert } from 'react-native';
import { civilDate, dayKey, dayDifference } from '../utils/dates';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
export const SUB_CATEGORIES: Record<string, { emoji: string; colors: [string, string] }> = {
  Entertainment: { emoji: '🎬', colors: ['#7c3aed', '#a855f7'] },
  Music: { emoji: '🎵', colors: ['#ec4899', '#f472b6'] },
  Health: { emoji: '💪', colors: ['#10b981', '#34d399'] },
  Cloud: { emoji: '☁️', colors: ['#3b82f6', '#60a5fa'] },
  Food: { emoji: '🍔', colors: ['#f59e0b', '#fbbf24'] },
  Education: { emoji: '📚', colors: ['#06b6d4', '#22d3ee'] },
  Gaming: { emoji: '🎮', colors: ['#ef4444', '#f87171'] },
  Shopping: { emoji: '🛍️', colors: ['#f43f5e', '#fb7185'] },
  Travel: { emoji: '✈️', colors: ['#0ea5e9', '#38bdf8'] },
  Utilities: { emoji: '💡', colors: ['#eab308', '#facc15'] },
  Insurance: { emoji: '🛡️', colors: ['#64748b', '#94a3b8'] },
  General: { emoji: '💳', colors: ['#6366f1', '#818cf8'] },
};

export interface CategoryConfig {
  emoji: string;
  colors: [string, string];
}

export const CURRENCIES: Record<string, { symbol: string; code: string }> = {
  TRY: { symbol: '₺', code: 'TRY' },
  USD: { symbol: '$', code: 'USD' },
  EUR: { symbol: '€', code: 'EUR' },
  GBP: { symbol: '£', code: 'GBP' },
  JPY: { symbol: '¥', code: 'JPY' },
  CAD: { symbol: 'C$', code: 'CAD' },
  AUD: { symbol: 'A$', code: 'AUD' },
  CHF: { symbol: 'Fr', code: 'CHF' },
  BRL: { symbol: 'R$', code: 'BRL' },
  SAR: { symbol: '﷼', code: 'SAR' },
  AED: { symbol: 'د.إ', code: 'AED' },
  RUB: { symbol: '₽', code: 'RUB' },
  CNY: { symbol: '¥', code: 'CNY' },
};

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly';
  nextBillingDate: string;
  category: string;
  icon?: string;
  description?: string;
  isPaid?: boolean;
  paidDate?: string;
  reminderDays?: number; 
  reminderMonths?: number;
  anchorDay?: number;
  reminderDate?: string; 
}

export interface User {
  name: string;
  email: string;
  id?: string;
  avatar?: string;
  isPro: boolean;
  proStatus?: 'verified' | 'unknown' | 'pending';
}

export interface Task {
  reminderMonths?: number;
  anchorDay?: number;
  id: string;
  title: string;
  dueDate: string;
  isCompleted: boolean;
  priority: 'high' | 'medium' | 'low';
  type: 'life';
  isRecurring: boolean;
  recurringMonths?: number;
  reminderDays?: number; 
  reminderDate?: string; 
}

export type ThemeMode = 'dark' | 'light' | 'ocean' | 'burgundy' | 'forest' | 'sunrise' | 'cosmos';

type AccountPreferences = Pick<AppState, 'customCategories' | 'monthlyBudget' | 'achievements' | 'streakCount' | 'longestStreak' | 'lastLoginDate' | 'currency'>;
interface AppState {
  pendingPreferences: PendingPreferences;
  resetRevisions: Record<string,string>;
  accountPreferences: Record<string, AccountPreferences>;
  ownerId: string | null;
  lastSync: number | null;
  hasHydrated: boolean;
  storageFailed: boolean;
  recoveryMode: boolean;
  signedOutLocally: boolean;
  resetData: (expectedOwner?:string) => Promise<boolean>;
  acceptSession: (user: import('@supabase/supabase-js').User | null) => void;
  subscriptions: Subscription[];
  tasks: Task[];
  user: User | null;
  setUser: (user: User | null) => void;
  login: (email?: string, password?: string) => Promise<
    | { success: false; error: string; needsConfirmation?: undefined; message?: undefined }
    | { success: true; needsConfirmation: true; message: string; error?: undefined }
    | { success: true; error?: undefined; needsConfirmation?: undefined; message?: undefined }
  >;
  register: (name?: string, email?: string, password?: string) => Promise<
    | { success: false; error: string; needsConfirmation?: undefined; message?: undefined }
    | { success: true; needsConfirmation: true; message: string; error?: undefined }
    | { success: true; error?: undefined; needsConfirmation?: undefined; message?: undefined }
  >;
  logout: () => Promise<void>;
  sendPasswordResetEmail: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  language: 'en' | 'tr' | 'es' | 'de' | 'fr' | 'it' | 'pt' | 'ar';
  setLanguage: (lang: 'en' | 'tr' | 'es' | 'de' | 'fr' | 'it' | 'pt' | 'ar') => Promise<void>;
  currency: string;
  setCurrency: (currency: string) => Promise<void>;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  monthlyBudget: number;
  setMonthlyBudget: (amount: number) => void;
  isBiometricEnabled: boolean;
  toggleBiometric: () => void;
  upgradeToPro: (pkg?: import('react-native-purchases').PurchasesPackage) => Promise<boolean>;
  cancelPro: () => Promise<void>;
  refreshProStatus: () => Promise<void>;
  restorePurchases: () => Promise<boolean>;
  aiInsight: string | null;
  aiLoading: boolean;
  setAiInsight: (insight: string | null) => void;
  setAiLoading: (loading: boolean) => void;
  aiPro: boolean | null;
  freeAiQuestionsUsed: number;
  freeAiQuestionResetMonth: string; 
  useAiQuestion: () => boolean; 
  canAskAiFree: () => boolean;

  addSubscription: (sub: Subscription) => Promise<boolean>;
  removeSubscription: (id: string) => Promise<boolean>;
  updateSubscription: (id: string, updates: Partial<Subscription>, original?: Subscription) => Promise<boolean>;
  markSubscriptionPaid: (id: string, visibleDate?: string) => Promise<boolean>;

  addTask: (task: Task) => Promise<boolean>;
  updateTask: (base: Task, next: Task) => Promise<boolean>;
  toggleTask: (id: string, visibleDate?: string, reopen?: boolean) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  customCategories: Record<string, CategoryConfig>;
  addCustomCategory: (name: string, config: CategoryConfig) => Promise<boolean>;
  removeCustomCategory: (name: string) => Promise<boolean>;
  notificationsEnabled: boolean | null;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  notificationTime: string; 
  setNotificationTime: (time: string) => Promise<void>;
  
  streakCount: number;
  lastLoginDate: string | null;
  longestStreak: number;
  achievements: string[];
  recordLogin: () => void;
  unlockAchievement: (id: string) => void;
  paywallVariant: 'A' | 'B'; 
  syncData: () => Promise<void>;
}

const emptyData = () => ({ lastSync:null, subscriptions: [] as Subscription[], tasks: [] as Task[], customCategories: {} as Record<string, CategoryConfig>, monthlyBudget: 0, achievements: [] as string[], streakCount: 0, longestStreak: 0, lastLoginDate: null as string | null, aiPro:null, freeAiQuestionsUsed: 0, freeAiQuestionResetMonth: '', aiInsight: null, aiLoading: false });
let readRevision = 0;
let proRevision = 0;
let mutationQueue: Promise<unknown> = Promise.resolve();
const pending = new Set<string>();
function oncePerRecord(key: string, action: () => Promise<void>) {
  if (pending.has(key)) return Promise.resolve(false);
  pending.add(key);
  return mutate(action).finally(() => pending.delete(key));
}

async function authenticatedClient() {
  const { requireSupabaseClient } = await import('../services/supabase');
  const client = requireSupabaseClient();
  const { data, error } = await client.auth.getSession();
  if (error || !data.session || data.session.user.id !== useStore.getState().ownerId) throw new Error('SESSION_REQUIRED');
  return { client, id: data.session.user.id };
}
function stillOwner(id: string) { return useStore.getState().ownerId === id; }
function showFailure(error: unknown) {
  if (typeof error==='object' && error && 'message' in error) {
    if(error.message==='CATEGORY_IN_USE'){
      Alert.alert(translateUi(useStore.getState().language,"Move subscriptions out of this category first.","Önce bu kategorideki aboneliklerin kategorisini değiştir."));return;
    }
    if(error.message==='CATEGORY_EXISTS'){
      Alert.alert(translateUi(useStore.getState().language,"Category already exists.","Bu isimde bir kategori zaten var."));return;
    }
  }
  if (typeof error === 'object' && error && 'message' in error && error.message === 'LIMIT_REACHED') {
    Alert.alert(translateUi(useStore.getState().language,"Limit Reached","Limit aşıldı"));return;
  }
  if (typeof error === 'object' && error && 'message' in error && error.message === 'SESSION_REQUIRED') {
    Alert.alert(translateUi(useStore.getState().language,"Back to sign in","Giriş ekranına dön"));return;
  }
  if ((typeof error === 'object' && error && 'message' in error && error.message === 'STALE_RECORD') ||
      (typeof error === 'object' && error && 'code' in error && error.code === 'PGRST116')) {
    Alert.alert(translateUi(useStore.getState().language, "Record changed. Refresh and try again.", "Kayıt değişti. Yenileyip tekrar dene."));
    return;
  }
  Alert.alert(translateUi(useStore.getState().language, "Operation failed", "İşlem tamamlanamadı"), translateUi(useStore.getState().language, "Your change was not saved. Check your connection and try again.", "Değişiklik kaydedilmedi. Bağlantını kontrol edip tekrar dene."));
  console.warn('[Luxtra] Operation failed');
}
function mutate(action: () => Promise<void>): Promise<boolean> {
  const owner = useStore.getState().ownerId;
  const result = mutationQueue.then(async () => {
    if (!owner || !stillOwner(owner)) throw new Error('SESSION_REQUIRED');
    await action();
    return true;
  }).catch(error => { showFailure(error); return false; });
  mutationQueue = result;
  return result;
}
async function rebuildReminders(newRecord?: string) {
  const { NotificationService } = await import('../services/notificationService');
  const initial = useStore.getState();
  const owner = initial.ownerId;
  const first = !!newRecord && !!owner && initial.notificationsEnabled === null;
  if (first) {
    const allowed = await NotificationService.requestPermissions().catch(() => false);
    if (!stillOwner(owner) || useStore.getState().notificationsEnabled !== null) return;
    useStore.setState({notificationsEnabled:allowed});
  }
  const state = useStore.getState();
  const result = await NotificationService.reconcile(state);
  if (!owner || !stillOwner(owner) || state.notificationsEnabled !== useStore.getState().notificationsEnabled) return;
  if (state.notificationsEnabled && result && !result.permitted) {
    useStore.setState({notificationsEnabled:result.permitted});
  }
  const missed = result?.failed ?? [];
  if (newRecord && (first || state.notificationsEnabled) && !result?.scheduled.includes(newRecord) && !missed.includes(newRecord)) missed.push(newRecord);
  if (missed.length) {
    const names = [...state.tasks,...state.subscriptions].filter(r=>missed.includes(r.id)).map(r=>'title' in r?r.title:r.name);
    Alert.alert(translateUi(state.language, "Notification not scheduled", "Bildirim oluşturulamadı"),names.join(', '),[
      {text:translateUi(state.language,'Cancel','İptal')},
      {text:translateUi(state.language,'Retry','Tekrar dene'),onPress:()=>{if(stillOwner(owner)) void rebuildReminders(newRecord)}}
    ]);
  }
}
async function syncCategories(owner:string, seed:Record<string,CategoryConfig>, name?:string, config?:CategoryConfig) {
  const {client,id}=await authenticatedClient();
  if(owner!==id) throw new Error('SESSION_REQUIRED');
  const {data,error}=await client.rpc('sync_custom_categories',{
    owner_id:id, seed, category_name:name??null, category_value:config??null,
  });
  if(error) throw error;
  return readCategories(data);
}

function changeCategory(name:string, config?:CategoryConfig) {
  return mutate(async()=>{
    const state=useStore.getState();
    if(!state.ownerId) throw new Error('SESSION_REQUIRED');
    if(!config && state.subscriptions.some(s=>s.category===name)) throw new Error('CATEGORY_IN_USE');
    const customCategories=await syncCategories(state.ownerId,state.customCategories,name,config);
    if(stillOwner(state.ownerId)) useStore.setState({customCategories});
  });
}

function subscriptionRow(s: Subscription, userId: string) {
  return { id: s.id, user_id: userId, name: s.name, amount: s.amount, currency: s.currency, billing_cycle: s.billingCycle, next_billing_date: s.nextBillingDate, category: s.category, icon: s.icon, description: s.description ?? null, is_paid: s.isPaid ?? false, paid_date: s.paidDate ?? null, reminder_days: s.reminderDays ?? 1, reminder_months: s.reminderMonths ?? null, reminder_date: s.reminderDate ?? null, anchor_day: s.anchorDay ?? civilDate(s.nextBillingDate).getDate() };
}
function taskRow(t: Task, userId: string) {
  return { id: t.id, user_id: userId, title: t.title, due_date: t.dueDate, is_completed: t.isCompleted, priority: t.priority, is_recurring: t.isRecurring, recurring_months: t.recurringMonths ?? null, reminder_days: t.reminderDays ?? 1, reminder_months: t.reminderMonths ?? null, reminder_date: t.reminderDate ?? null, anchor_day: t.anchorDay ?? civilDate(t.dueDate).getDate() };
}

const persistedFields = (state: AppState) => ({
  pendingPreferences: state.pendingPreferences && state.pendingPreferences.expires>Date.now() ? state.pendingPreferences : null,
  resetRevisions:state.resetRevisions,
  lastSync:state.lastSync, signedOutLocally: state.signedOutLocally, accountPreferences: state.accountPreferences, ownerId: state.ownerId, user: null, subscriptions: state.subscriptions, tasks: state.tasks, language: state.language, currency: state.currency, theme: state.theme, monthlyBudget: state.monthlyBudget, isBiometricEnabled: state.isBiometricEnabled, customCategories: state.customCategories, notificationsEnabled: state.notificationsEnabled, notificationTime: state.notificationTime, streakCount: state.streakCount, lastLoginDate: state.lastLoginDate, longestStreak: state.longestStreak, achievements: state.achievements });

function restoredPreferences(state:AppState, old:NonNullable<PendingPreferences>) {
  const today=dayKey();
  const delta=old.lastLoginDate ? dayDifference(old.lastLoginDate,today) : -1;
  const streakCount=Math.max(state.streakCount,delta===0 ? old.streakCount : delta===1 ? old.streakCount+1 : 0);
  return {
    ...(state.monthlyBudget===0 && state.currency==='TRY' ? {currency:old.currency,monthlyBudget:old.monthlyBudget} : {}),
    achievements:[...new Set([...state.achievements,...old.achievements])],
    streakCount, longestStreak:Math.max(state.longestStreak,old.longestStreak,old.streakCount,streakCount),
    lastLoginDate:streakCount ? today : state.lastLoginDate,
  };
}

function resetFields(state:AppState,id:string,revision:string,email=state.ownerId===id ? state.user?.email.trim().toLowerCase() : undefined) {
  const accountPreferences={...state.accountPreferences};
  delete accountPreferences[id];
  const pending=state.pendingPreferences;
  const matches=pending && (pending.id ? pending.id===id : pending.email===email);
  return {
    accountPreferences, resetRevisions:{...state.resetRevisions,[id]:revision},
    pendingPreferences:matches ? null : pending,
    ...(state.ownerId===id ? {...emptyData(),currency:'TRY',aiPro:state.aiPro,
      freeAiQuestionsUsed:state.freeAiQuestionsUsed,freeAiQuestionResetMonth:state.freeAiQuestionResetMonth} : {}),
  };
}

// Retire the full backup only after the smaller replacement is durably written.
let retireBackup=false;
let storageFailed=false;
const storage=createJSONStorage<Partial<ReturnType<typeof persistedFields>>>(()=>({
  getItem:key=>protectedStorage.getItem(key),
  removeItem:key=>protectedStorage.removeItem(key),
  async setItem(key,value){
    if(storageFailed) return;
    await protectedStorage.setItem(key,value);
    if (retireBackup) {
      try { await protectedStorage.removeItem(backupKey); retireBackup=false; }
      catch { console.warn('Legacy backup cleanup will be retried.'); }
    }
  },
}));

export const useStore = create<AppState>()(persist<AppState, [], [], Partial<ReturnType<typeof persistedFields>>>((set, get): AppState => ({
  ...emptyData(), pendingPreferences:null, resetRevisions:{}, accountPreferences: {}, ownerId: null, hasHydrated: false, storageFailed:false, recoveryMode: false, signedOutLocally: false,
  language: 'tr', currency: 'TRY', theme: 'dark', isBiometricEnabled: false,
  notificationsEnabled: null, notificationTime: '09:00', paywallVariant: 'A', user: null,
  setUser: user => set({ user }),
  acceptSession: authUser => {
    const current = get();
    if (current.ownerId !== authUser?.id) {readRevision++;proRevision++;}
    const accountPreferences = { ...current.accountPreferences };
    if (current.ownerId && current.ownerId !== authUser?.id) {
      const { customCategories, monthlyBudget, achievements, streakCount, longestStreak, lastLoginDate, currency } = current;
      accountPreferences[current.ownerId] = { customCategories, monthlyBudget, achievements, streakCount, longestStreak, lastLoginDate, currency };
    }
    if (!authUser) {
      set({ ...emptyData(), accountPreferences, ownerId: null, user: null, recoveryMode: false });
      void rebuildReminders();
      return;
    }
    const changed = get().ownerId !== authUser.id;
    const profile=authUser.user_metadata;
    const name=typeof profile?.full_name==='string' ? profile.full_name.trim() : '';
    const avatar=ownAvatar(authUser.id,profile?.avatar_url) ? profile.avatar_url : undefined;
    set({ ...(changed ? { recoveryMode: false, ...emptyData(), ...accountPreferences[authUser.id], currency:accountPreferences[authUser.id]?.currency ?? 'TRY' } : {}), accountPreferences, ownerId: authUser.id, user: { id: authUser.id, name, email: authUser.email || '', avatar, isPro: changed || !current.user ? authUser.app_metadata?.is_pro === true : current.user?.isPro ?? false,
      proStatus: changed || !current.user ? 'unknown' : current.user?.proStatus } });
    if (changed) void rebuildReminders();
  },
  login: async (email, password) => {
    try {
      const { requireSupabaseClient } = await import('../services/supabase');
      const { data, error } = await requireSupabaseClient().auth.signInWithPassword({ email: email?.trim() || '', password: password || '' });
      if (error) throw error;
      set({ signedOutLocally: false });
      get().acceptSession(data.user);
      await get().syncData();
      return { success: true };
    } catch (e) { return { success: false, error: e instanceof Error ? e.message : String(e) }; }
  },
  register: async (name, email, password) => {
    try {
      const { requireSupabaseClient } = await import('../services/supabase');
      const Linking = await import('expo-linking');
      const { data, error } = await requireSupabaseClient().auth.signUp({ email: email?.trim() || '', password: password || '', options: { ...(name?.trim() ? {data:{full_name:name.trim()}} : {}), emailRedirectTo: Linking.createURL('login') } });
      if (error) throw error;
      if (!data.session) return { success: true, needsConfirmation: true, message: translateUi(get().language, "Confirm the link in your email to continue.", "E-postandaki bağlantıyı onaylayarak devam et.") };
      set({ signedOutLocally: false });
      get().acceptSession(data.user);
      await get().syncData();
      return { success: true };
    } catch (e) { return { success: false, error: e instanceof Error ? e.message : String(e) }; }
  },
  logout: async () => {
    set({ signedOutLocally: true });
    get().acceptSession(null);
    const { getSupabaseClient } = await import('../services/supabase');
    const { PurchaseService } = await import('../services/purchaseService');
    await Promise.all([
      PurchaseService.logout().catch(() => console.warn('Purchase logout failed')),
      (async () => {
        try {
          const result = await getSupabaseClient()?.auth.signOut({ scope: 'local' });
          if (result?.error) throw result.error;
        } catch { console.warn('Signed out locally. Remote sign-out unavailable.'); }
      })(),
    ]);
  },
  sendPasswordResetEmail: async email => {
    try {
      const { requireSupabaseClient } = await import('../services/supabase');
      const Linking = await import('expo-linking');
      const { error } = await requireSupabaseClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL('reset-password') });
      if (error) throw error;
      return { success: true };
    } catch (e) { return { success: false, error: e instanceof Error ? e.message : String(e) }; }
  },
  updateProfile: async updates => {
    const { client, id } = await authenticatedClient();
    if (updates.id && updates.id !== id) throw new Error('SESSION_REQUIRED');
    const current=get().user;
    if(!current || current.id!==id)throw new Error('SESSION_REQUIRED');
    const metadata:{full_name?:string|null;avatar_url?:string|null}={};
    if(updates.name!==undefined && updates.name.trim()!==current.name)
      metadata.full_name=updates.name.trim()||null;
    if('avatar' in updates){
      if(updates.avatar && !ownAvatar(id,updates.avatar))throw new Error('INVALID_AVATAR');
      metadata.avatar_url=updates.avatar||null;
    }
    const email=updates.email?.trim();
    const patch={
      ...(email && email!==current.email ? {email} : {}),
      ...(Object.keys(metadata).length ? {data:metadata} : {}),
    };
    if(!Object.keys(patch).length)return;
    const { data, error } = await client.auth.updateUser(patch);
    if (error) throw error;
    if (stillOwner(id)) get().acceptSession(data.user);
  },
  syncData: async () => {
    const revision = ++readRevision;
    const writes = mutationQueue;
    await writes;
    const stale = () => revision !== readRevision || writes !== mutationQueue;
    if (stale()) return;
    try {
      const { client, id } = await authenticatedClient();
      if(!stillOwner(id)) return;
      const auth=await client.auth.getUser();
      if (stale()) return;
      if (auth.error) throw auth.error;
      if (!stillOwner(id)) return;
      if (auth.data.user?.id !== id) return;
      const pending=get().pendingPreferences;
      const legacy=pending && belongsTo(pending,auth.data.user) ? pending : null;
      const {data:preferences,error:preferencesError}=await client.rpc('sync_tracking_preferences',{
        owner_id:id, seed:{...legacy?.customCategories,...get().customCategories},
      });
      if (stale() || !stillOwner(id)) return;
      // Older servers can still supply records. Never consume a backup without
      // checking the server's reset revision or fall back to an unscoped reset.
      const awaitingUpgrade=preferencesError?.code==='PGRST202';
      if (preferencesError && !awaitingUpgrade) throw preferencesError;
      const marker:unknown=awaitingUpgrade ? null : preferences?.revision;
      if (marker!==null && typeof marker!=='string') throw new Error('INVALID_REVISION');
      const customCategories=awaitingUpgrade ? get().customCategories : readCategories(preferences.categories);
      const [subs,tasks]=await Promise.all([
        trackingRows(client,'subscriptions',id), trackingRows(client,'tasks',id),
      ]);
      if (stale() || !stillOwner(id)) return;
      const changed=marker && marker!==get().resetRevisions[id];
      get().acceptSession(auth.data.user);
      set({
        ...(changed ? resetFields(get(),id,marker) : {}),
        ...(legacy && !awaitingUpgrade && !marker ? restoredPreferences(get(),legacy) : {}),
        ...((legacy && !awaitingUpgrade) || (pending && pending.expires<=Date.now()) ? {pendingPreferences:null} : {}),
        customCategories,
        lastSync: Date.now(), subscriptions: subs.map(s => ({ id: s.id, name: s.name, amount: Number(s.amount), currency: s.currency, billingCycle: s.billing_cycle, nextBillingDate: s.next_billing_date, category: s.category, icon: s.icon, description: s.description, isPaid: s.is_paid, paidDate: s.paid_date, reminderDays: s.reminder_days, reminderMonths: s.reminder_months, reminderDate: s.reminder_date, anchorDay: s.anchor_day })),
        tasks: tasks.map(t => ({ id: t.id, title: t.title, dueDate: t.due_date, isCompleted: t.is_completed, priority: t.priority, type: 'life', isRecurring: t.is_recurring, recurringMonths: t.recurring_months, reminderDays: t.reminder_days, reminderMonths: t.reminder_months, reminderDate: t.reminder_date, anchorDay: t.anchor_day })),
      });
      await rebuildReminders();
      void Promise.resolve(client.from('tracking_history').select('id',{head:true,count:'exact'}).eq('kind','task').eq('user_id',id))
        .then(({count})=>{if(!stale() && stillOwner(id) && count && count>=10) get().unlockAchievement('tasks_10');}).catch(()=>{});
    } catch (error) { if (!stale()) {
      const last=get().lastSync;
      Alert.alert(translateUi(get().language,"Could not load. Retry.","Yüklenemedi. Tekrar dene."),last ? translateUi(get().language,"Last sync","Son eşitleme")+' · '+new Date(last).toLocaleString(get().language):'');
    } }
  },
  resetData: (expectedOwner=get().ownerId ?? undefined) => mutate(async () => {
    const { client, id } = await authenticatedClient();
    if (!expectedOwner || expectedOwner!==id) throw new Error('SESSION_REQUIRED');
    const email=get().user?.email.trim().toLowerCase();
    const { data, error } = await client.rpc('reset_tracking_for_owner',{owner_id:id});
    if (error) throw error;
    if (typeof data!=='string' || !data) throw new Error('INVALID_REVISION');
    await set(resetFields(get(),id,data,email));
    if(stillOwner(id)) await rebuildReminders();
  }),
  setLanguage: async language => { set({ language }); await rebuildReminders(); },
  setCurrency: async currency => {
    const owner = get().ownerId; const previous = get().currency; const previousBudget = get().monthlyBudget;
    if (currency === get().currency) return;
    try {
      const { CurrencyService } = await import('../services/currencyService');
      const monthlyBudget = get().monthlyBudget ? await CurrencyService.convertAmount(get().monthlyBudget, get().currency, currency) : 0;
      if (owner === get().ownerId && previous === get().currency && previousBudget === get().monthlyBudget) set({ currency, monthlyBudget });
    } catch {
      if (get().ownerId===owner) Alert.alert(translateUi(get().language,"Exchange rates are unavailable. Totals are paused to avoid mixing currencies. Your records are safe.","Kur alınamadı. Para birimi değişmedi."));
    }
  },
  setTheme: theme => set({ theme }),
  toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),
  setMonthlyBudget: monthlyBudget => { if (Number.isFinite(monthlyBudget) && monthlyBudget >= 0) set({ monthlyBudget }); },
  toggleBiometric: () => set({ isBiometricEnabled: !get().isBiometricEnabled }),
  upgradeToPro: async pkg => {
    const buyer=get().ownerId;
    const { PurchaseService } = await import('../services/purchaseService');
    if (!buyer || !stillOwner(buyer)) return false;
    const result = await PurchaseService.purchasePackage(pkg, buyer);
    if (!buyer || !stillOwner(buyer)) return false;
    if (!result.success) { if (result.error !== 'USER_CANCELLED') Alert.alert(translateUi(get().language,"An error occurred during purchase. Please try again.","Satın alma işlemi sırasında bir hata oluştu. Tekrar dene.")); return false; }
    if(get().user) set({user:{...get().user!,isPro:true,proStatus:'pending'}});
    await get().refreshProStatus();
    return stillOwner(buyer) && !!get().user?.isPro;
  },
  cancelPro: async () => { const { PurchaseService } = await import('../services/purchaseService'); await PurchaseService.manageSubscription(); },
  refreshProStatus: async () => {
    const owner=get().ownerId;
    const revision=++proRevision;
    if (!owner) return;
    const { PurchaseService } = await import('../services/purchaseService');
    const { requireSupabaseClient } = await import('../services/supabase');
    if(revision!==proRevision || !stillOwner(owner))return;
    if(PurchaseService.isAvailable())
      await PurchaseService.identifyUser(owner).catch(()=>{});
    if(revision!==proRevision || !stillOwner(owner))return;
    const [store,server] = await Promise.all([
      PurchaseService.checkProStatus(owner).catch(()=>null),
      Promise.resolve().then(()=>requireSupabaseClient().from('premium_access').select('active,expires_at').eq('user_id',owner).maybeSingle())
        .then(({data,error})=>error ? null : !!data?.active && (!data.expires_at || Date.parse(data.expires_at)>Date.now())).catch(()=>null),
    ]);
    const user = get().user;
    if (!user || revision!==proRevision || !stillOwner(owner)) return;
    // A single negative result cannot rule out a purchase when the other check failed.
    const unknown = !store && !server && (server===null || (store===null && PurchaseService.isAvailable()));
    const differs = store !== null && server !== null && store !== server;
    set({user:{...user, isPro: unknown ? user.isPro : !!(store || server),
      proStatus: unknown ? 'unknown' : differs ? 'pending' : 'verified'} });
  },
  restorePurchases: async () => {
    const owner = get().ownerId;
    const { PurchaseService } = await import('../services/purchaseService');
    if (!owner || !stillOwner(owner)) throw new Error('SESSION_REQUIRED');
    const isPro = await PurchaseService.restorePurchases(owner);
    if (!owner || !stillOwner(owner)) throw new Error('SESSION_REQUIRED');
    await get().refreshProStatus();
    if (!stillOwner(owner) || !get().user || get().user?.proStatus === 'unknown') throw new Error('STATUS_UNKNOWN');
    return isPro || !!get().user?.isPro;
  },
  setAiInsight: aiInsight => set({ aiInsight }), setAiLoading: aiLoading => set({ aiLoading }),
  canAskAiFree: () => get().freeAiQuestionResetMonth === new Date().toISOString().slice(0,7) && (get().aiPro === true || get().freeAiQuestionsUsed < FREE_LIMITS.monthlyQuestions),
  useAiQuestion: () => get().canAskAiFree(), // The server is the only quota authority.
  addSubscription: sub => mutate(async () => {
    if (!sub.name.trim() || !Number.isFinite(sub.amount) || sub.amount <= 0 || !Number.isFinite(Date.parse(sub.nextBillingDate))) throw new Error('INVALID_SUBSCRIPTION');
    if (!canAddSubscription(get().subscriptions.length, !!get().user?.isPro)) throw new Error('LIMIT_REACHED');
    const { client, id } = await authenticatedClient();
    const { error } = await client.from('subscriptions').insert(subscriptionRow(sub, id));
    if (error) throw error;
    if (stillOwner(id)) set({ subscriptions: [...get().subscriptions, sub] });
    if (stillOwner(id)) await rebuildReminders(sub.id);
  }),
  removeSubscription: id => mutate(async () => {
    const { client, id: owner } = await authenticatedClient();
    const { error } = await client.from('subscriptions').delete().eq('id', id).eq('user_id', owner).select('id').single();
    if (error) throw error;
    if (stillOwner(owner)) { set({ subscriptions: get().subscriptions.filter(s => s.id !== id) }); get().unlockAchievement('saver'); }
    await rebuildReminders();
  }),
  updateSubscription: (id, updates, original) => oncePerRecord('sub:' + id, async () => {
    const sub = get().subscriptions.find(s => s.id === id);
    if (!sub) throw new Error('NOT_FOUND');
    const base = original ?? sub;
    if (base.id !== id || base.nextBillingDate !== sub.nextBillingDate) throw new Error('STALE_RECORD');
    const next = { ...sub, ...updates };
    if (!next.name.trim() || !Number.isFinite(next.amount) || next.amount <= 0 || !Number.isFinite(Date.parse(next.nextBillingDate))) throw new Error('INVALID_SUBSCRIPTION');
    const { client, id: owner } = await authenticatedClient();
    // Compare the displayed version of each edited field in the same UPDATE.
    const before = subscriptionRow(base, owner);
    const after = subscriptionRow({ ...base, ...updates }, owner);
    const editable = ['name','amount','description','category','billing_cycle','next_billing_date',
      'anchor_day','reminder_days','reminder_months','reminder_date'] as const;
    const changed = editable.filter(k => before[k] !== after[k]);
    if (!changed.length) return;
    const patch = Object.fromEntries(changed.map(k => [k, after[k]]));
    let query = client.from('subscriptions').update(patch).eq('id', id).eq('user_id', owner)
      .eq('next_billing_date', base.nextBillingDate);
    for (const key of changed) {
      if (key === 'next_billing_date' || key === 'anchor_day') continue;
      const value = key === 'reminder_days' ? base.reminderDays : before[key];
      query = value == null ? query.is(key, null) : query.eq(key, value);
    }
    const { error } = await query.select('id').single();
    if (error) throw error;
    const effective = Object.fromEntries(Object.entries(updates).filter(([key,value]) =>
      (value ?? null) !== (base[key as keyof Subscription] ?? null)));
    if (stillOwner(owner)) set({ subscriptions: get().subscriptions.map(s => s.id === id ? {...s, ...effective} : s) });
    if (stillOwner(owner)) await rebuildReminders(id);
  }),
  markSubscriptionPaid: (id, visibleDate = get().subscriptions.find(s => s.id === id)?.nextBillingDate) =>
    oncePerRecord('sub:' + id, async () => {
    const sub = get().subscriptions.find(s => s.id === id);
    if (!sub || sub.nextBillingDate !== visibleDate || sub.isPaid) throw new Error('STALE_RECORD');
    const { client, id: owner } = await authenticatedClient();
    const { data, error } = await client.rpc('record_subscription_payment', { subscription_id: id, expected_date: sub.nextBillingDate });
    if (error) throw error;
    if (stillOwner(owner)) set({ subscriptions: get().subscriptions.map(s => s.id === id ? { ...s, nextBillingDate: data.next_billing_date, paidDate: data.paid_date, isPaid: false, reminderDate: undefined } : s) });
    await rebuildReminders();
  }),
  addTask: task => mutate(async () => {
    if (!task.title.trim() || !Number.isFinite(Date.parse(task.dueDate)) || (task.isRecurring && (!Number.isInteger(task.recurringMonths) || task.recurringMonths! < 1 || task.recurringMonths! > 120))) throw new Error('INVALID_TASK');
    if (!canAddResponsibility(get().tasks.filter(t=>!t.isCompleted).length, !!get().user?.isPro) || (!get().user?.isPro && task.isRecurring)) throw new Error('LIMIT_REACHED');
    const { client, id } = await authenticatedClient();
    const { error } = await client.from('tasks').insert(taskRow(task, id));
    if (error) throw error;
    if (stillOwner(id)) set({ tasks: [...get().tasks, task] });
    if (stillOwner(id)) await rebuildReminders(task.id);
  }),
  updateTask: (base, next) => oncePerRecord('task:'+base.id, async () => {
    if (!next.title.trim() || !Number.isFinite(Date.parse(next.dueDate)) || base.id !== next.id) throw new Error('INVALID_TASK');
    if (next.isRecurring && !base.isRecurring && !get().user?.isPro) throw new Error('LIMIT_REACHED');
    const {client,id} = await authenticatedClient();
    const old = taskRow(base,id), row = taskRow(next,id);
    // Completion and reopening are atomic server operations with history.
    if (row.is_completed !== old.is_completed) throw new Error('STALE_RECORD');
    const {id: _, user_id, is_completed, ...patch} = row;
    let query = client.from('tasks').update(patch).eq('user_id',id).eq('id',base.id)
      .eq('due_date',old.due_date).eq('is_completed',old.is_completed).eq('title',old.title);
    for (const key of ['is_recurring','recurring_months','reminder_date','reminder_months'] as const) {
      query = old[key] == null ? query.is(key,null) : query.eq(key,old[key]);
    }
    const {error} = await query.select('id').single();
    if(error) throw error;
    if(stillOwner(id)) {
      set({tasks:get().tasks.map(t=>t.id===base.id?next:t)});
      await rebuildReminders(next.id);
    }
  }),
  toggleTask: (id, visibleDate = get().tasks.find(t => t.id === id)?.dueDate, reopen = false) =>
    oncePerRecord('task:' + id, async () => {
    const task = get().tasks.find(t => t.id === id);
    if (!task || task.dueDate !== visibleDate || task.isCompleted !== reopen) throw new Error('STALE_RECORD');
    const { client, id: owner } = await authenticatedClient();
    if (reopen && !canAddResponsibility(get().tasks.filter(t=>!t.isCompleted).length,!!get().user?.isPro)) throw new Error('LIMIT_REACHED');
    const { data, error } = await client.rpc('complete_tracking_task', { task_id: id, expected_date: task.dueDate, expected_completed: task.isCompleted });
    if (error) throw error;
    if (!reopen && stillOwner(owner)) {
      void Promise.resolve(client.from('tracking_history').select('id',{count:'exact',head:true}).eq('user_id',owner).eq('kind','task'))
        .then(({count})=>{if(stillOwner(owner) && count && count>=10) get().unlockAchievement('tasks_10');}).catch(()=>{});
    }
    if (stillOwner(owner)) set({ tasks: get().tasks.map(t => t.id === id ? { ...t, dueDate: data.due_date, isCompleted: data.is_completed, reminderDate: data.reminder_date } : t) });
    await rebuildReminders();
  }),
  deleteTask: id => mutate(async () => {
    const { client, id: owner } = await authenticatedClient();
    const { error } = await client.from('tasks').delete().eq('id', id).eq('user_id', owner).select('id').single();
    if (error) throw error;
    if (stillOwner(owner)) set({ tasks: get().tasks.filter(t => t.id !== id) });
    await rebuildReminders();
  }),
  addCustomCategory: changeCategory,
  removeCustomCategory: name=>changeCategory(name),
  setNotificationsEnabled: async enabled => {
    const { NotificationService } = await import('../services/notificationService');
    if (enabled && !await NotificationService.requestPermissions().catch(() => false)) { set({notificationsEnabled:false}); Alert.alert(translateUi(get().language, "Notifications are unavailable or permission was denied.", "Bildirim izni yok veya bu ortam desteklenmiyor.")); return; }
    set({ notificationsEnabled: enabled }); await rebuildReminders();
  },
  setNotificationTime: async notificationTime => { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(notificationTime)) return; set({ notificationTime }); await rebuildReminders(); },
  recordLogin: () => {
    const today = dayKey(); const last = get().lastLoginDate;
    if (last === today) return;
    const count = last && dayDifference(last, today) === 1 ? get().streakCount + 1 : 1;
    set({ lastLoginDate: today, streakCount: count, longestStreak: Math.max(count, get().longestStreak) });
  },
  unlockAchievement: id => { if (!get().achievements.includes(id)) set({ achievements: [...get().achievements, id] }); },
}), {
  name: 'luxtra-storage', storage, version: 3,
  migrate: async (persisted: unknown,version) => {
    const saved = persisted && typeof persisted === 'object' ? persisted as Partial<ReturnType<typeof persistedFields>> : {};
    if(version===2){
      const raw=await protectedStorage.getItem(backupKey);
      let pendingPreferences:PendingPreferences=null;
      if(raw){
        try { pendingPreferences=stagePreferences(JSON.parse(raw),CURRENCIES); }
        catch { console.warn('Invalid legacy backup.'); }
      }
      return {...saved,pendingPreferences};
    }
    return {
      pendingPreferences:stagePreferences(saved,CURRENCIES),
      language:saved.language && ['en','tr','es','de','fr','it','pt','ar'].includes(saved.language) ? saved.language : 'tr',
      theme:saved.theme && ['dark','light','ocean','burgundy','forest','sunrise','cosmos'].includes(saved.theme) ? saved.theme : 'dark',
      notificationsEnabled:typeof saved.notificationsEnabled==='boolean' ? saved.notificationsEnabled : null,
      notificationTime:saved.notificationTime && /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.notificationTime) ? saved.notificationTime : '09:00',
      isBiometricEnabled:saved.isBiometricEnabled===true,
    };
  },
  merge:(stored,current)=>{
    const saved=stored as Partial<ReturnType<typeof persistedFields>> | undefined;
    const pending=saved?.pendingPreferences;
    return {...current,...saved,user:null,pendingPreferences:pending && pending.expires>Date.now() ? pending : null};
  },
  partialize: persistedFields,
  onRehydrateStorage: () => {
    storageFailed=false;
    return (_state,error)=>{
      storageFailed=!!error;
      if(error) console.warn('Storage load failed');
      else retireBackup=true;
      useStore.setState({hasHydrated:!error,storageFailed});
    };
  },
}));
