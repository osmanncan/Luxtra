<h1 align="center">
  <img src="./frontend/design/assets/images/icon.png" alt="Luxtra Logo" width="120" style="border-radius: 24px;">
  <br>Luxtra
</h1>

<p align="center">
  <b>Your Private Life & Financial Assistant</b><br>
  Manage your finances, recurring subscriptions, daily responsibilities, and insightful AI features seamlessly in one sleek, secure application.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React__Native-000000?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Deno-000000?style=for-the-badge&logo=deno&logoColor=white" alt="Deno" />
</p>

---

## ✨ Features

- 💸 **Subscription & Expense Tracker:** Log and analyze your recurring subscriptions and payments. Set monthly budgets to optimize your savings.
- 🤖 **Personal AI Insights:** Get personalized budgeting advice, optimization insights, and motivational planning powered by Gemini AI and Grok.
- 📌 **Responsibility Timeline:** Track and visualize your non-financial duties and custom tasks with adaptive notifications.
- 🔒 **Biometric Guard:** Protect your data using face recognition (FaceID) or fingerprint scanner authentication.
- 🌍 **Global App Localization:** Fully translated into 8 languages: English, Turkish, Spanish, German, French, Italian, Portuguese, and Arabic.
- 🏆 **Gamified Milestones:** Earn achievements while building healthy financial habits.
- 💎 **Premium Tiering:** Subscription gating with RevenueCat for premium features like unlimited AI and unlimited tracking slots.

---

## 📁 Repository Structure

The project is structured as a workspace (monorepo) holding both frontend mobile client and backend cloud components:

```
├── backend/
│   └── supabase/               # Supabase Database configurations
│       ├── functions/          # Deno Edge Functions (handle-ai-chat, handle-revenuecat-webhook)
│       └── migrations/         # Database migration files
├── frontend/                   # React Native mobile client (Expo Router app)
│   ├── app/                    # File-based routing navigation screens
│   ├── design/                 # Visual design assets (fonts, icons, themes)
│   └── src/                    # App source code (components, services, store, utilities)
└── package.json                # Workspace script manager
```

---

## 🛠 Tech Stack

- **Client-Side Framework:** [React Native](https://reactnative.dev) / [Expo](https://expo.dev/) (SDK 58)
- **Routing Engine:** [Expo Router](https://docs.expo.dev/router/introduction/) (Typed Routes Enabled)
- **State Store:** [Zustand](https://github.com/pmndrs/zustand)
- **Theme & Styles:** [NativeWind v4](https://www.nativewind.dev/) (Tailwind CSS)
- **Backend-as-a-Service:** [Supabase](https://supabase.com/) & PostgreSQL
- **Backend Logic:** [Deno](https://deno.com/) (Supabase Edge Functions)
- **Payment & Paywall:** [RevenueCat SDK](https://www.revenuecat.com/)

---

## 🚀 Getting Started

Follow these steps to run the Luxtra ecosystem locally on your machine.

### Prerequisites
- Node.js 22.13+ (22.x) & npm
- Expo Go App installed on your mobile device (for testing)
- Supabase CLI (optional, for local backend development)

### 1. Setup the Repository
Clone the project and enter the directory:
```bash
git clone https://github.com/osmanncan/Luxtra.git
cd Luxtra
```

### 2. Configure Environment Variables
Inside the `frontend/` directory, create a `.env` file based on the environment variables needed:
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID=your_revenuecat_android_api_key
EXPO_PUBLIC_REVENUE_CAT_API_KEY_IOS=your_revenuecat_ios_api_key
```

### 3. Run and validate the app

The Expo and EAS project directory is `frontend/`. From the repository root run

```bash
cd frontend
npm ci
npm run typecheck
npm test
npm start
```

For Expo Go, run `npm run start:go` online from `frontend/` and scan the current QR code on the same Wi-Fi. The CLI and Expo Go accounts need access to [@ossmancan/Luxtra](https://expo.dev/accounts/ossmancan/projects/Luxtra). Check the CLI account with `npx expo whoami`. Avoid starting offline when the development certificate is missing or expired.

This new EAS project has its own build history, credentials, environment and remote build counters. Before a store release, verify the original signing credentials, environment and build numbers against the last published versions. The native identifiers remain `com.luxtra.app`.

Use a native development build for native billing. The root npm scripts delegate to this same directory.
Use only public client credentials in the four EXPO_PUBLIC variables above. Configure them per EAS environment as well. Service role keys, webhook secrets and AI provider keys belong on the backend.

### 4. Release configuration

Run Expo and EAS commands from `frontend/`. The sole active Expo manifest is `frontend/app.json`. Its `expo.version` sets the display version on both platforms. Update the package version and both root package entries in `frontend/package-lock.json` together with it. Production builds use remote build numbers with auto-increment in `frontend/eas.json`. The local Android versionCode does not determine the next remote build number.

Check both JavaScript bundles locally with `npx expo export --platform android --platform ios --output-dir .expo/validation`. For an approved native release use `eas build --profile production --platform android` and `eas build --profile production --platform ios` from that directory. Apply the backend migrations in order before releasing the client. Category writes require `20261213000200_custom_categories.sql`. Apply `20261213000300_tracking_reset.sql` next for owner-scoped resets and legacy preference recovery. On an older server the app can fetch records, but defers recovery and never sends a reset to the legacy endpoint.

Files in `legacy-snapshots/` preserve retired components and inactive root manifests for reference. The archived Expo project ID differs from the active ID. Do not build from these snapshots.

---

## 🛡️ Security

This repository is hardened against credentials leakage:
- Global `.gitignore` prevents configuration environments (`.env`), build directories (`/android`, `/ios`), and key store keys (`*.keystore`, `*.jks`, `play-store-key.json`) from being pushed to version control.
- API requests to AI Edge Functions are verified via JWT bearer headers verified by Supabase Auth guards.

---

## 📄 License & Copyright

All rights reserved &copy; 2026 Luxtra.
