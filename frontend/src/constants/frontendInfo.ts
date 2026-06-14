export const FRONTEND_INFO = {
  projectName: 'Luxtra',
  appShell: {
    entry: 'app/_layout.tsx',
    routeSystem: 'Expo Router stack with tab routes, modal routes, auth routes, and detail routes.',
    globalProviders: [
      'SafeAreaProvider',
      'ThemeProvider',
      'BiometricAuth',
    ],
  },
  screenGroups: {
    auth: [
      'app/onboarding.tsx',
      'app/login.tsx',
      'app/register.tsx',
    ],
    main: [
      'app/(tabs)/index.tsx',
      'app/(tabs)/spending.tsx',
      'app/(tabs)/timeline.tsx',
      'app/(tabs)/settings.tsx',
    ],
    modalsAndDetails: [
      'app/modal.tsx',
      'app/add-subscription.tsx',
      'app/add-responsibility.tsx',
      'app/edit-profile.tsx',
      'app/ai-insights.tsx',
      'app/manage-categories.tsx',
      'app/achievements.tsx',
      'app/subscription/[id].tsx',
    ],
  },
  authFlow: {
    login: 'src/store/useStore.ts calls supabase.auth.signInWithPassword() and then syncs app data.',
    register: 'src/store/useStore.ts calls supabase.auth.signUp() with full_name in user metadata.',
    sessionSync: 'app/_layout.tsx listens to auth state changes and updates the local user store.',
    deepLinks: 'app/_layout.tsx handles Supabase auth redirects by reading access_token and refresh_token from the URL.',
    signOut: 'Logout clears Supabase session and local user state.',
  },
  uiStateAndData: {
    store: 'src/store/useStore.ts is the main client state container for user, subscriptions, tasks, language, currency, theme, reminders, streaks, achievements, and AI state.',
    syncTargets: [
      'subscriptions',
      'tasks',
      'user profile state',
      'Pro status',
    ],
    localOnlyAreas: [
      'theme selection',
      'biometric toggle',
      'notification preferences',
      'streak and achievement tracking',
      'custom categories',
    ],
  },
  clientServices: [
    {
      name: 'Supabase client',
      path: 'src/services/supabase.ts',
      role: 'Creates and caches the Supabase client, keeps auth session in AsyncStorage, and provides the shared client accessor.',
    },
    {
      name: 'AI service',
      path: 'src/services/aiService.ts',
      role: 'Builds prompts from current subscriptions and tasks, then invokes the Supabase AI edge function with fallback local insight text.',
    },
    {
      name: 'Purchase service',
      path: 'src/services/purchaseService.ts',
      role: 'Initializes RevenueCat on supported native builds, checks Pro status, purchases packages, and restores purchases.',
    },
    {
      name: 'Notification service',
      path: 'src/services/notificationService.ts',
      role: 'Requests notification permissions and schedules/cancels local reminder notifications.',
    },
    {
      name: 'Biometrics util',
      path: 'src/utils/biometrics.ts',
      role: 'Handles Face ID or fingerprint checks for app lock and security gating.',
    },
  ],
  componentGroups: {
    shared: [
      'src/components/shared/FormField.tsx',
      'src/components/shared/CustomDatePickerModal.tsx',
      'src/components/shared/HeroCard.tsx',
    ],
    home: [
      'src/components/home/SmartInsight.tsx',
      'src/components/home/SpendingCard.tsx',
      'src/components/home/UpcomingItem.tsx',
    ],
    spending: [
      'src/components/spending/SummaryCard.tsx',
      'src/components/spending/SubscriptionItem.tsx',
      'src/components/spending/SpendingInsight.tsx',
      'src/components/spending/UpcomingPayment.tsx',
    ],
    timeline: [
      'src/components/timeline/TimelineItem.tsx',
    ],
    appWide: [
      'src/components/AnimatedSplashScreen.tsx',
      'src/components/AnimatedTabBar.tsx',
      'src/components/BiometricAuth.tsx',
      'src/components/BiometricGuard.tsx',
      'src/components/AdBanner.tsx',
      'src/components/ProGate.tsx',
      'src/components/SubscriptionRow.tsx',
      'src/components/SwipeableRow.tsx',
      'src/components/TaskCard.tsx',
      'src/components/ConfettiUtils.tsx',
    ],
  },
  featureSeparation: {
    authRelated: [
      'login',
      'register',
      'onboarding',
      'auth session bootstrap',
      'deep link sign-in',
    ],
    financeRelated: [
      'subscriptions',
      'budget view',
      'spending cards',
      'payment reminders',
    ],
    productivityRelated: [
      'tasks',
      'timeline',
      'responsibility creation',
      'reminder scheduling',
    ],
    premiumRelated: [
      'RevenueCat paywall',
      'Pro status sync',
      'purchase restore',
      'feature gating',
    ],
    supportRelated: [
      'language switching',
      'theme switching',
      'biometric lock',
      'achievements',
      'categories',
    ],
  },
} as const;

export const FRONTEND_INFO_TEXT = `
Luxtra frontend summary

App shell
- Entry: app/_layout.tsx
- Router: Expo Router with tabs, modals, auth screens, and detail screens.
- Global providers: SafeAreaProvider, ThemeProvider, BiometricAuth.

Screen groups
- Auth: app/onboarding.tsx, app/login.tsx, app/register.tsx.
- Main tabs: app/(tabs)/index.tsx, app/(tabs)/spending.tsx, app/(tabs)/timeline.tsx, app/(tabs)/settings.tsx.
- Modals and details: app/modal.tsx, app/add-subscription.tsx, app/add-responsibility.tsx, app/edit-profile.tsx, app/ai-insights.tsx, app/manage-categories.tsx, app/achievements.tsx, app/subscription/[id].tsx.

Auth flow
- src/store/useStore.ts handles sign-in and sign-up.
- app/_layout.tsx listens to Supabase auth state changes and pushes session data into local state.
- app/_layout.tsx also handles email confirmation or magic-link deep links.
- Logout clears the remote session and the local user object.

State and data
- src/store/useStore.ts is the main client state container.
- It stores user, subscriptions, tasks, language, currency, theme, notifications, streaks, achievements, AI state, and custom categories.
- Remote sync is focused on subscriptions, tasks, user profile state, and Pro status.
- Local-only concerns include theme, biometric toggle, notification preferences, streaks, achievements, and custom categories.

Client services
- src/services/supabase.ts: shared Supabase client with AsyncStorage session persistence.
- src/services/aiService.ts: builds AI prompts from the current app state and calls the AI edge function.
- src/services/purchaseService.ts: RevenueCat purchase and entitlement handling on supported native builds.
- src/services/notificationService.ts: local reminder permissions and scheduling.
- src/utils/biometrics.ts: biometric app-lock checks.

Component groups
- Shared UI: src/components/shared/FormField.tsx, src/components/shared/CustomDatePickerModal.tsx, src/components/shared/HeroCard.tsx.
- Home UI: src/components/home/SmartInsight.tsx, src/components/home/SpendingCard.tsx, src/components/home/UpcomingItem.tsx.
- Spending UI: src/components/spending/SummaryCard.tsx, src/components/spending/SubscriptionItem.tsx, src/components/spending/SpendingInsight.tsx, src/components/spending/UpcomingPayment.tsx.
- Timeline UI: src/components/timeline/TimelineItem.tsx.
- App-wide UI: src/components/AnimatedSplashScreen.tsx, src/components/AnimatedTabBar.tsx, src/components/BiometricAuth.tsx, src/components/BiometricGuard.tsx, src/components/AdBanner.tsx, src/components/ProGate.tsx, src/components/SubscriptionRow.tsx, src/components/SwipeableRow.tsx, src/components/TaskCard.tsx, src/components/ConfettiUtils.tsx.

Feature separation
- Auth-related: login, register, onboarding, auth bootstrap, deep-link sign-in.
- Finance-related: subscriptions, budget view, spending cards, payment reminders.
- Productivity-related: tasks, timeline, responsibility creation, reminder scheduling.
- Premium-related: RevenueCat paywall, Pro status sync, purchase restore, feature gating.
- Support-related: language switching, theme switching, biometric lock, achievements, categories.
`.trim();