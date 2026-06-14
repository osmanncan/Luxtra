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

- **Client-Side Framework:** [React Native](https://reactnative.dev) / [Expo v54](https://expo.dev/) (SDK 54)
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
- Node.js (v18+) & npm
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

### 3. Run the App
From the root workspace directory, install the required packages and boot the bundler:
```bash
# Install root workspace dependencies
npm install

# Run the Expo development server
npm run start
```
Scan the QR code printed in the terminal using your phone camera (iOS) or the Expo Go app (Android) to load the application.

---

## 🛡️ Security

This repository is hardened against credentials leakage:
- Global `.gitignore` prevents configuration environments (`.env`), build directories (`/android`, `/ios`), and key store keys (`*.keystore`, `*.jks`, `play-store-key.json`) from being pushed to version control.
- API requests to AI Edge Functions are verified via JWT bearer headers verified by Supabase Auth guards.

---

## 📄 License & Copyright

All rights reserved &copy; 2026 Luxtra.
