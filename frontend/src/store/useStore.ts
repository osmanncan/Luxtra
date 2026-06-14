import AsyncStorage from '@react-native-async-storage/async-storage';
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
  reminderDate?: string; 
}

export interface User {
  name: string;
  email: string;
  avatar?: string;
  isPro: boolean;
}

export interface Task {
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

interface AppState {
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
  upgradeToPro: (pkg?: any) => Promise<boolean>;
  cancelPro: () => void;
  refreshProStatus: () => Promise<void>;
  restorePurchases: () => Promise<boolean>;
  aiInsight: string | null;
  aiLoading: boolean;
  setAiInsight: (insight: string | null) => void;
  setAiLoading: (loading: boolean) => void;
  freeAiQuestionsUsed: number;
  freeAiQuestionResetMonth: string; 
  useAiQuestion: () => boolean; 
  canAskAiFree: () => boolean;

  addSubscription: (sub: Subscription) => Promise<void>;
  removeSubscription: (id: string) => Promise<void>;
  updateSubscription: (id: string, updates: Partial<Subscription>) => Promise<void>;
  markSubscriptionPaid: (id: string) => Promise<void>;

  addTask: (task: Task) => Promise<void>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  customCategories: Record<string, CategoryConfig>;
  addCustomCategory: (name: string, config: CategoryConfig) => void;
  removeCustomCategory: (name: string) => void;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  notificationTime: string; 
  setNotificationTime: (time: string) => void;
  
  streakCount: number;
  lastLoginDate: string | null;
  longestStreak: number;
  achievements: string[];
  recordLogin: () => void;
  unlockAchievement: (id: string) => void;
  paywallVariant: 'A' | 'B'; 
  syncData: () => Promise<void>;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      language: 'tr',
      currency: 'TRY',
      paywallVariant: Math.random() > 0.5 ? 'A' : 'B',

      theme: 'dark',
      monthlyBudget: 0,
      isBiometricEnabled: false,
      aiInsight: null as string | null,
      customCategories: {} as Record<string, any>,
      aiLoading: false,
      notificationsEnabled: true,
      notificationTime: '09:00',
      streakCount: 0,
      lastLoginDate: null as string | null,
      longestStreak: 0,
      achievements: [] as string[],
      freeAiQuestionsUsed: 0,
      freeAiQuestionResetMonth: new Date().toISOString().slice(0, 7),

      recordLogin: () => {
        const state = get();
        const now = new Date();
        const todayStr = now.toISOString().split('T')[0];
        
        if (!state.lastLoginDate) {
          set({ lastLoginDate: todayStr, streakCount: 1, longestStreak: 1 });
          return;
        }
        
        if (state.lastLoginDate === todayStr) {
          return; 
        }
        
        const lastDate = new Date(state.lastLoginDate);
        const diffTime = Math.abs(now.getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        let newStreak = state.streakCount;
        if (diffDays === 1) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }

        set({
          streakCount: newStreak,
          lastLoginDate: todayStr,
          longestStreak: Math.max(state.longestStreak, newStreak)
        });
      },

      unlockAchievement: (id) => {
        set((state) => {
          if (!state.achievements.includes(id)) {
            return { achievements: [...state.achievements, id] };
          }
          return {};
        });
      },

      user: null as User | null, 
      setUser: (user) => set({ user }),

      login: async (email, password) => {
        const cleanEmail = email?.trim() || '';
        const cleanPassword = password?.trim() || '';

        const { getSupabaseClient } = await import('../services/supabase');
        const supabase = getSupabaseClient();
        if (!supabase) {
          return {
            success: false,
            error: 'Sunucu bağlantısı yapılandırılmamış. Lütfen uygulamayı güncelle veya destek ile iletişime geç.'
          };
        }
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword
        });

        if (error) {
          let msg = error.message;
          if (msg === 'Invalid login credentials') {
            msg = 'E-posta veya şifre hatalı.';
          } else if (msg.includes('Email not confirmed')) {
            msg = 'Lütfen e-posta adresinizi onaylayın. Gelen kutunuzu (ve spam klasörünü) kontrol edin.';
          }
          return { success: false, error: msg };
        }

        if (!data.user) return { success: false, error: 'Kullanıcı bulunamadı.' };

        const userObj: User = {
          name: data.user.user_metadata.full_name || 'Kullanıcı',
          email: data.user.email!,
          isPro: false
        };
        set({ user: userObj });
        await get().syncData();
        return { success: true };
      },

      sendPasswordResetEmail: async (email) => {
        const cleanEmail = email.trim();
        const { getSupabaseClient } = await import('../services/supabase');
        const supabase = getSupabaseClient();
        if (!supabase) {
          return { success: false, error: 'Sunucu bağlantısı kurulamadı.' };
        }
        
        // Dynamic redirect URL depending on development (Expo Go) or production (standalone)
        const redirectUrl = __DEV__ 
          ? 'exp://192.168.1.103:8081/--/login' 
          : 'luxtra://login';

        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: redirectUrl
        });
        
        if (error) {
          return { success: false, error: error.message };
        }
        
        return { success: true };
      },

      syncData: async () => {
        const { getSupabaseClient } = await import('../services/supabase');
        const supabase = getSupabaseClient();
        if (!supabase) return;
        
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError) {
          if (userError.message.includes('Refresh Token') || userError.message.includes('invalid_grant')) {
             console.warn('[Luxtra] Session expired or invalid, logging out...');
             await get().logout();
          }
          return;
        }
        if (!user) return;

        const currentUser = get().user;
        const isProReal = user.user_metadata?.is_pro === true;

        if (currentUser && currentUser.isPro !== isProReal) {
           set({ user: { ...currentUser, isPro: isProReal } });
        }

        try {
          const [subsRes, tasksRes] = await Promise.all([
            supabase.from('subscriptions').select('*').eq('user_id', user.id),
            supabase.from('tasks').select('*').eq('user_id', user.id)
          ]);

          if (subsRes.data) {
            set({
              subscriptions: subsRes.data.map(s => ({
                id: s.id,
                name: s.name,
                amount: s.amount,
                currency: s.currency,
                billingCycle: s.billing_cycle,
                nextBillingDate: s.next_billing_date,
                category: s.category,
                icon: s.icon,
                isPaid: s.is_paid,
                paidDate: s.paid_date,
                reminderDays: s.reminder_days,
                reminderDate: s.reminder_date
              }))
            });
          }

          if (tasksRes.data) {
            set({
              tasks: tasksRes.data.map(t => ({
                id: t.id,
                title: t.title,
                dueDate: t.due_date,
                isCompleted: t.is_completed,
                priority: t.priority,
                type: 'life',
                isRecurring: t.is_recurring,
                recurringMonths: t.recurring_months,
                reminderDays: t.reminder_days,
                reminderDate: t.reminder_date
              }))
            });
          }
        } catch (error) {
          console.error('Error syncing data:', error);
        }
      },

      register: async (name, email, password) => {
        const cleanEmail = email?.trim() || '';
        const cleanPassword = password?.trim() || '';

        const { getSupabaseClient } = await import('../services/supabase');
        const supabase = getSupabaseClient();
        if (!supabase) {
          return { success: false, error: 'Sunucu bağlantısı yapılandırılmamış. Lütfen daha sonra tekrar dene.' };
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: cleanPassword,
          options: {
            data: { full_name: name },
          },
        });

        if (error) return { success: false, error: error.message };
        if (data.user && !data.session) {
          return {
            success: true,
            needsConfirmation: true,
            message: 'Kayıt başarılı! Lütfen devam etmek için e-postanızı onaylayın.'
          };
        }

        const userObj: User = {
          name: name || 'Kullanıcı',
          email: cleanEmail,
          isPro: false
        };
        set({ user: userObj });
        await get().syncData();
        return { success: true };
      },

      logout: async () => {
        const { getSupabaseClient } = await import('../services/supabase');
        const supabase = getSupabaseClient();
        if (supabase) {
          await supabase.auth.signOut();
        }
        set({ user: null });
      },

      updateProfile: async (updates) => {
        const { getSupabaseClient } = await import('../services/supabase');
        const supabase = getSupabaseClient();
        if (!supabase) return;
        const { error } = await supabase.auth.updateUser({
          data: { full_name: updates.name },
        });
        if (!error) {
          set((state) => ({
            user: state.user ? { ...state.user, ...updates } : null,
          }));
        }
      },

      setLanguage: async (lang) => {
        const currencyMap: Record<string, string> = {
          en: 'USD',
          tr: 'TRY',
          es: 'EUR',
          de: 'EUR',
          fr: 'EUR',
          it: 'EUR',
          pt: 'EUR',
          ar: 'AED',
        };
        const newCurrency = currencyMap[lang] || 'USD';
        const state = get();
        const oldCurrency = state.currency;

        set({ language: lang, currency: newCurrency });
        if (oldCurrency !== newCurrency && state.subscriptions.length > 0) {
          try {
            const { CurrencyService } = await import('../services/currencyService');
            const rates = await CurrencyService.getRates(oldCurrency);

            if (rates && rates[newCurrency]) {
              const conversionRate = rates[newCurrency];
              set((s) => ({
                subscriptions: s.subscriptions.map((sub) => ({
                  ...sub,
                  amount: sub.currency === oldCurrency ? sub.amount * conversionRate : sub.amount,
                  currency: sub.currency === oldCurrency ? newCurrency : sub.currency,
                }))
              }));
              if (state.monthlyBudget > 0) {
                set({ monthlyBudget: state.monthlyBudget * conversionRate });
              }
            }
          } catch (e) {
            console.error('Failed to convert currency automatically:', e);
          }
        }
      },
      setCurrency: async (newCurrency) => {
        const state = get();
        const oldCurrency = state.currency;

        set({ currency: newCurrency });

        if (oldCurrency !== newCurrency && state.subscriptions.length > 0) {
          try {
            const { CurrencyService } = await import('../services/currencyService');
            const rates = await CurrencyService.getRates(oldCurrency);

            if (rates && rates[newCurrency]) {
              const conversionRate = rates[newCurrency];
              set((s) => ({
                subscriptions: s.subscriptions.map((sub) => ({
                  ...sub,
                  amount: sub.currency === oldCurrency ? sub.amount * conversionRate : sub.amount,
                  currency: sub.currency === oldCurrency ? newCurrency : sub.currency,
                }))
              }));
              if (state.monthlyBudget > 0) {
                set({ monthlyBudget: state.monthlyBudget * conversionRate });
              }
            }
          } catch (e) {
            console.error('Failed to convert currency manually:', e);
          }
        }
      },
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((state) => {
        const fallback = state.theme === 'dark' ? 'light' : 'dark';
        if (state.theme !== 'dark' && state.theme !== 'light') {
          return { theme: 'dark' }; 
        }
        return { theme: fallback };
      }),
      setMonthlyBudget: (amount) => set({ monthlyBudget: amount }),
      toggleBiometric: () => set((state) => ({ isBiometricEnabled: !state.isBiometricEnabled })),
      upgradeToPro: async (pkg: any) => {
        try {
          const { PurchaseService } = await import('../services/purchaseService');

          if (!PurchaseService.isAvailable()) {
            console.warn('[Luxtra] In-app purchases not available in this environment.');
            return false;
          }

          const result = await PurchaseService.purchasePackage(pkg);

          if (result.success) {
            set((state: AppState) => ({ user: state.user ? { ...state.user, isPro: true } : null }));
            return true;
          }
          if (result.error !== 'USER_CANCELLED') {
            console.warn('[Luxtra] Purchase failed:', result.error);
          }
          return false;
        } catch (e) {
          console.error('[Luxtra] Unexpected purchase error:', e);
          return false;
        }
      },
      cancelPro: () => set((state) => ({
        user: state.user ? { ...state.user, isPro: false } : null,
      })),
      refreshProStatus: async () => {
        try {
          const { PurchaseService } = await import('../services/purchaseService');
          const isPro = await PurchaseService.checkProStatus();
          set((state) => ({ user: state.user ? { ...state.user, isPro } : null }));
        } catch (e) {
          console.error('[Luxtra] Error refreshing pro status:', e);
        }
      },
      restorePurchases: async () => {
        try {
          const { PurchaseService } = await import('../services/purchaseService');
          const isPro = await PurchaseService.restorePurchases();
          set((state) => ({ user: state.user ? { ...state.user, isPro } : null }));
          return isPro;
        } catch (e) {
          console.error('[Luxtra] Error restoring purchases:', e);
          return false;
        }
      },
      setAiInsight: (insight) => set({ aiInsight: insight }),
      setAiLoading: (loading) => set({ aiLoading: loading }),
      canAskAiFree: (): boolean => {
        const state = get();
        const currentMonth = new Date().toISOString().slice(0, 7);
        if (state.freeAiQuestionResetMonth !== currentMonth) return true;
        return state.freeAiQuestionsUsed < 3;
      },
      useAiQuestion: (): boolean => {
        const state = get();
        if (!state.canAskAiFree()) return false;
        
        const currentMonth = new Date().toISOString().slice(0, 7);
        if (state.freeAiQuestionResetMonth !== currentMonth) {
          set({ freeAiQuestionsUsed: 1, freeAiQuestionResetMonth: currentMonth });
        } else {
          set((s) => ({ freeAiQuestionsUsed: s.freeAiQuestionsUsed + 1 }));
        }
        return true;
      },

      subscriptions: [
        {
          id: '1',
          name: 'Spotify',
          amount: 59.99,
          currency: 'TRY',
          billingCycle: 'monthly',
          nextBillingDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString(),
          category: 'Entertainment',
          isPaid: true
        },
        {
          id: '2',
          name: 'Netflix',
          amount: 149.99,
          currency: 'TRY',
          billingCycle: 'monthly',
          nextBillingDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 5).toISOString(),
          category: 'Entertainment',
        },
        {
          id: '3',
          name: 'Google One',
          amount: 9.99,
          currency: 'TRY',
          billingCycle: 'monthly',
          nextBillingDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 10).toISOString(),
          category: 'Cloud',
        },
        {
          id: '4',
          name: 'Spor Salonu',
          amount: 1200,
          currency: 'TRY',
          billingCycle: 'monthly',
          nextBillingDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString(),
          category: 'Health',
        },
      ] as Subscription[],
      tasks: [
        {
          id: '1',
          title: 'Pasaport Yenileme',
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth() + 2, 10).toISOString(),
          isCompleted: false,
          priority: 'high',
          type: 'life',
          isRecurring: false,
          recurringMonths: 0
        },
        {
          id: '2',
          title: 'Araç Sigortası Yenileme',
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 15).toISOString(),
          isCompleted: false,
          priority: 'medium',
          type: 'life',
          isRecurring: true,
          recurringMonths: 12,
        },
        {
          id: '3',
          title: 'Sağlık Kontrolü',
          dueDate: new Date(new Date().getFullYear(), new Date().getMonth(), 28).toISOString(),
          isCompleted: false,
          priority: 'high',
          type: 'life',
          isRecurring: true,
          recurringMonths: 6,
        },
      ] as Task[],

      addSubscription: async (sub: Subscription) => {
        
        set((state) => {
          const newSubs = [...state.subscriptions, sub];
          return { subscriptions: newSubs };
        });
        try {
          const { NotificationService } = await import('../services/notificationService');
          const billingDate = new Date(sub.nextBillingDate);
          let remindDate = new Date(billingDate);
          if (sub.reminderDate) {
            remindDate = new Date(sub.reminderDate);
          } else {
            remindDate.setDate(remindDate.getDate() - (sub.reminderDays || 1));
          }
          const notifTime = get().notificationTime || '09:00';
          const [hours, mins] = notifTime.split(':').map(Number);
          remindDate.setHours(hours || 9, mins || 0, 0, 0);

          if (remindDate > new Date()) {
            await NotificationService.scheduleNotification(
              sub.id,
              'Ödeme Hatırlatması 💸',
              `${sub.name} yakında ödenecek!`,
              remindDate,
              { id: sub.id, type: 'subscription' }
            );
          }
        } catch (e) { console.log('Notification error:', e); }

        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (!supabase) return;
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();

          if (session && !sessionError) {
            const { error } = await supabase.from('subscriptions').insert({
              id: sub.id,
              user_id: session.user.id,
              name: sub.name,
              amount: sub.amount,
              currency: sub.currency,
              billing_cycle: sub.billingCycle,
              next_billing_date: sub.nextBillingDate,
              category: sub.category,
              icon: sub.icon,
              is_paid: sub.isPaid,
              reminder_days: sub.reminderDays,
              reminder_date: sub.reminderDate
            });

            if (error) {
              console.error('Supabase Subscription Insert Error:', error);
            }
          }
        } catch (dbErr) {
          console.error('Supabase error in addSubscription:', dbErr);
        }
      },
      removeSubscription: async (id: string) => {
        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
              await supabase.from('subscriptions').delete().eq('id', id);
            }
          }
        } catch (e) {
          console.error('Supabase error in removeSubscription:', e);
        }

        set((state) => {
          const newSubs = state.subscriptions.filter((s) => s.id !== id);
          return { subscriptions: newSubs };
        });
        const state = useStore.getState();
        if (!state.achievements.includes('saver')) {
          useStore.getState().unlockAchievement('saver');
        }
      },
      updateSubscription: async (id: string, updates: Partial<Subscription>) => {
        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
              const dbUpdates: any = {};
              if (updates.name !== undefined) dbUpdates.name = updates.name;
              if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
              if (updates.currency !== undefined) dbUpdates.currency = updates.currency;
              if (updates.billingCycle !== undefined) dbUpdates.billing_cycle = updates.billingCycle;
              if (updates.nextBillingDate !== undefined) dbUpdates.next_billing_date = updates.nextBillingDate;
              if (updates.category !== undefined) dbUpdates.category = updates.category;
              if (updates.icon !== undefined) dbUpdates.icon = updates.icon;
              if (updates.isPaid !== undefined) dbUpdates.is_paid = updates.isPaid;
              if (updates.reminderDays !== undefined) dbUpdates.reminder_days = updates.reminderDays;
              if (updates.reminderDate !== undefined) dbUpdates.reminder_date = updates.reminderDate;

              await supabase.from('subscriptions').update(dbUpdates).eq('id', id);
            }
          }
        } catch (e) {
          console.error('Supabase error in updateSubscription:', e);
        }

        set((state) => {
          const newSubs = state.subscriptions.map((s) => s.id === id ? { ...s, ...updates } : s);
          return { subscriptions: newSubs };
        });
      },
      markSubscriptionPaid: async (id: string) => {
        const sub = get().subscriptions.find((s: Subscription) => s.id === id);
        if (!sub) return;

        const newState = !sub.isPaid;
        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
              await supabase.from('subscriptions').update({ is_paid: newState }).eq('id', id);
            }
          }
        } catch (e) {
          console.error('Supabase error in markSubscriptionPaid:', e);
        }

        set((state) => ({
          subscriptions: state.subscriptions.map((s) =>
            s.id === id ? { ...s, isPaid: newState, paidDate: newState ? new Date().toISOString() : undefined } : s
          ),
        }));
      },

      addTask: async (task: Task) => {
        
        set((state) => ({ tasks: [...state.tasks, task] }));
        try {
          const { NotificationService } = await import('../services/notificationService');
          const dueDate = new Date(task.dueDate);
          let remindDate = new Date(dueDate);
          if (task.reminderDate) {
            remindDate = new Date(task.reminderDate);
          } else {
            remindDate.setDate(remindDate.getDate() - (task.reminderDays || 1));
          }
          const notifTime = useStore.getState().notificationTime || '09:00';
          const [hours, mins] = notifTime.split(':').map(Number);
          remindDate.setHours(hours || 9, mins || 0, 0, 0);

          if (remindDate > new Date()) {
            await NotificationService.scheduleNotification(
              task.id,
              'Sorumluluk Hatırlatması 📌',
              `"${task.title}" yaklaşıyor!`,
              remindDate,
              { id: task.id, type: 'responsibility' }
            );
          }
        } catch (e) { console.log('Notification error:', e); }

        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (!supabase) return;
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();

          if (session && !sessionError) {
            const { error } = await supabase.from('tasks').insert({
              id: task.id,
              user_id: session.user.id,
              title: task.title,
              due_date: task.dueDate,
              is_completed: task.isCompleted,
              priority: task.priority,
              is_recurring: task.isRecurring,
              recurring_months: task.recurringMonths,
              reminder_days: task.reminderDays,
              reminder_date: task.reminderDate
            });

            if (error) {
              console.error('Supabase Task Insert Error:', error);
            }
          }
        } catch (dbErr) {
          console.error('Supabase error in addTask:', dbErr);
        }
      },

      toggleTask: async (id: string) => {
        const task = get().tasks.find((t: Task) => t.id === id);
        if (!task) return;

        const newState = !task.isCompleted;
        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
              await supabase.from('tasks').update({ is_completed: newState }).eq('id', id);
            }
          }
        } catch (e) {
          console.error('Supabase error in toggleTask:', e);
        }

        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, isCompleted: newState } : t,
          ),
        }));
      },

      deleteTask: async (id: string) => {
        try {
          const { getSupabaseClient } = await import('../services/supabase');
          const supabase = getSupabaseClient();
          if (supabase) {
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
              await supabase.from('tasks').delete().eq('id', id);
            }
          }
        } catch (e) {
          console.error('Supabase error in deleteTask:', e);
        }

        set((state) => ({
          tasks: state.tasks.filter((t) => t.id !== id),
        }));
      },
      addCustomCategory: (name: string, config: any) => set((state: AppState) => ({
        customCategories: { ...state.customCategories, [name]: config }
      })),
      removeCustomCategory: (name: string) => set((state: AppState) => {
        const newCats = { ...state.customCategories };
        delete newCats[name];
        return { customCategories: newCats };
      }),

      setNotificationsEnabled: (notificationsEnabled: boolean) => set({ notificationsEnabled }),
      setNotificationTime: (notificationTime: string) => set({ notificationTime }),
    }),
    {
      name: 'luxtra-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        subscriptions: state.subscriptions,
        tasks: state.tasks,
        language: state.language,
        currency: state.currency,
        theme: state.theme,
        monthlyBudget: state.monthlyBudget,
        notificationsEnabled: state.notificationsEnabled,
        notificationTime: state.notificationTime,
        streakCount: state.streakCount,
        lastLoginDate: state.lastLoginDate,
        longestStreak: state.longestStreak,
        achievements: state.achievements,
        freeAiQuestionsUsed: state.freeAiQuestionsUsed,
        freeAiQuestionResetMonth: state.freeAiQuestionResetMonth,
      }),
    }
  )
);

