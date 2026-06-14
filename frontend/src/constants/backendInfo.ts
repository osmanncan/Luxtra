export const BACKEND_INFO = {
  projectName: 'Luxtra',
  architecture: 'Expo client + Supabase Auth/Database + Supabase Edge Functions + RevenueCat + AI providers',
  clientSideEnv: [
    'EXPO_PUBLIC_SUPABASE_URL',
    'EXPO_PUBLIC_SUPABASE_ANON_KEY',
    'EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID',
    'EXPO_PUBLIC_REVENUE_CAT_API_KEY_IOS',
  ],
  serverSideEnv: [
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'REVENUECAT_WEBHOOK_SECRET',
    'GEMINI_API_KEY',
    'GROK_API_KEY',
  ],
  clientBackendFlow: {
    supabaseClient: 'src/services/supabase.ts creates a cached Supabase client with AsyncStorage session persistence.',
    authBootstrapping: 'app/_layout.tsx listens to Supabase auth state, syncs the user into Zustand, identifies the user in RevenueCat, and refreshes Pro status.',
    deepLinkAuth: 'app/_layout.tsx handles Supabase auth deep links by reading access_token and refresh_token from the URL and calling supabase.auth.setSession().',
    dataSync: 'src/store/useStore.ts loads subscriptions and tasks from Supabase using user_id and maps snake_case database fields to the app state shape.',
  },
  tables: [
    {
      name: 'subscriptions',
      description: 'User subscription rows synced to app state.',
      fields: [
        'id',
        'user_id',
        'name',
        'amount',
        'currency',
        'billing_cycle',
        'next_billing_date',
        'category',
        'icon',
        'is_paid',
        'paid_date',
        'reminder_days',
        'reminder_date',
      ],
      appMapping: [
        'billing_cycle -> billingCycle',
        'next_billing_date -> nextBillingDate',
        'is_paid -> isPaid',
        'paid_date -> paidDate',
        'reminder_days -> reminderDays',
        'reminder_date -> reminderDate',
      ],
    },
    {
      name: 'tasks',
      description: 'User responsibility rows synced to app state.',
      fields: [
        'id',
        'user_id',
        'title',
        'due_date',
        'is_completed',
        'priority',
        'is_recurring',
        'recurring_months',
        'reminder_days',
        'reminder_date',
      ],
      appMapping: [
        'due_date -> dueDate',
        'is_completed -> isCompleted',
        'is_recurring -> isRecurring',
        'recurring_months -> recurringMonths',
        'reminder_days -> reminderDays',
        'reminder_date -> reminderDate',
      ],
    },
  ],
  userMetadata: [
    'full_name is written during sign-up and used as the display name.',
    'is_pro is used to track Pro entitlement status.',
    'free_ai_month and free_ai_used are used by the AI edge function to enforce the 3 free questions per month limit.',
  ],
  edgeFunctions: [
    {
      name: 'handle-ai-chat',
      path: 'supabase/functions/handle-ai-chat/index.ts',
      purpose: 'Answers AI requests for the app, limited to subscriptions, budgeting, responsibilities, and personal productivity.',
      auth: 'Requires an Authorization header and validates the JWT with Supabase auth.getUser().',
      providers: [
        'Primary: Gemini via GEMINI_API_KEY',
        'Fallback: Grok via GROK_API_KEY',
      ],
      behavior: [
        'Returns early for missing auth, invalid session, empty prompt, or free-tier limit reached.',
        'Allows 3 free AI questions per month for non-Pro users.',
        'Updates user_metadata.free_ai_month and user_metadata.free_ai_used for non-Pro users.',
        'Uses a strict system prompt that blocks out-of-scope questions.',
      ],
      env: ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'GEMINI_API_KEY', 'GROK_API_KEY'],
    },
    {
      name: 'handle-revenuecat-webhook',
      path: 'supabase/functions/handle-revenuecat-webhook/index.ts',
      purpose: 'Receives RevenueCat webhook events and updates the user Pro flag in Supabase auth metadata.',
      auth: 'Checks the request Authorization header against REVENUECAT_WEBHOOK_SECRET.',
      supportedEvents: [
        'INITIAL_PURCHASE',
        'RENEWAL',
        'UNCANCELLATION',
        'CANCELLATION',
        'EXPIRATION',
        'BILLING_ISSUE',
      ],
      behavior: [
        'Uses SUPABASE_SERVICE_ROLE_KEY so it can call auth.admin.updateUserById().',
        'Sets user_metadata.is_pro to true or false depending on the webhook type.',
        'Ignores event types outside the supported subscription lifecycle events.',
      ],
      env: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'REVENUECAT_WEBHOOK_SECRET'],
    },
  ],
  runtimeNotes: [
    'Notification scheduling is handled on the client through expo-notifications, but the reminder timestamps are persisted in Supabase.',
    'RevenueCat is initialized on the client only when the native module is available and a platform-specific API key exists.',
    'The app uses Supabase auth state changes to keep local state, Pro status, and synced records aligned.',
    'The Supabase local config enables API, auth, realtime, storage, and the two edge functions in supabase/config.toml.',
  ],
} as const;

export const BACKEND_INFO_TEXT = `
Luxtra backend summary

Architecture
- Expo client + Supabase Auth/Database + Supabase Edge Functions + RevenueCat + AI providers.

Client-side environment variables
- EXPO_PUBLIC_SUPABASE_URL
- EXPO_PUBLIC_SUPABASE_ANON_KEY
- EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID
- EXPO_PUBLIC_REVENUE_CAT_API_KEY_IOS

Server-side environment variables
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- REVENUECAT_WEBHOOK_SECRET
- GEMINI_API_KEY
- GROK_API_KEY

Client backend flow
- src/services/supabase.ts creates a cached Supabase client with AsyncStorage persistence.
- app/_layout.tsx listens to auth state changes, syncs the signed-in user into Zustand, identifies the user in RevenueCat, and refreshes Pro status.
- app/_layout.tsx also handles Supabase auth deep links by reading access_token and refresh_token from the URL and calling auth.setSession().
- src/store/useStore.ts loads subscriptions and tasks from Supabase by user_id and maps snake_case database fields into the app state shape.

Database tables
- subscriptions: id, user_id, name, amount, currency, billing_cycle, next_billing_date, category, icon, is_paid, paid_date, reminder_days, reminder_date.
- tasks: id, user_id, title, due_date, is_completed, priority, is_recurring, recurring_months, reminder_days, reminder_date.
- User metadata used by the app: full_name, is_pro, free_ai_month, free_ai_used.

Edge functions
- handle-ai-chat: AI assistant endpoint for subscriptions, budgeting, responsibilities, and personal productivity.
- handle-ai-chat auth: validates the Supabase JWT from Authorization and rejects missing or invalid sessions.
- handle-ai-chat limits: non-Pro users get 3 free questions per month, tracked in user_metadata.free_ai_month and user_metadata.free_ai_used.
- handle-ai-chat providers: Gemini first, Grok as fallback.
- handle-revenuecat-webhook: receives RevenueCat events and updates user_metadata.is_pro through Supabase admin auth.
- handle-revenuecat-webhook auth: compares Authorization with REVENUECAT_WEBHOOK_SECRET.

Operational notes
- Notifications are scheduled client-side, but reminder timestamps are stored in Supabase.
- RevenueCat is only initialized when the native module is available and a platform API key exists.
- Supabase local config enables API, auth, realtime, storage, and the two edge functions.
`.trim();