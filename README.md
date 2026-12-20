<p align="center"><img src="frontend/design/assets/images/icon.png" width="96" alt="Luxtra"></p>

# Luxtra

Luxtra is an Android app for tracking expenses, subscriptions and recurring tasks. The timeline brings upcoming payments and reminders together. Marking a bill as paid updates the record without initiating a payment.

**Android** · React Native · Expo SDK 58 · TypeScript · Supabase

## Features

- Track spending across currencies and compare it with monthly budgets.
- Review payment history, recurring tasks and upcoming due dates.
- Schedule local reminders and protect the app with the device’s biometric lock.
- Choose from eight interface languages and seven themes.
- Ask preset budgeting questions through a Gemini Edge Function. The current client sends the selected question and language without adding spending records.
- Manage Luxtra Pro through Google Play and RevenueCat.

## Repository

| Directory | Contents |
| --- | --- |
| [frontend](frontend) | Expo Router screens, shared components, services, assets and tests |
| [backend/supabase](backend/supabase) | Database migrations, access policies and Edge Functions |
| [docs](docs) | Public privacy and account deletion pages served by GitHub Pages |
| [publishing](publishing) | Google Play listing assets and draft pages under review |

## Local development

Use Node.js 24 and npm. From the repository root, install the locked dependencies and run the offline checks.

```sh
cd frontend
npm ci
npm run typecheck
npm test
```

Run `npm run check:backend` for the database, Edge Function and Android version checks. The tests use local fixtures. They do not validate live billing or production provider settings.

For interactive development, create `frontend/.env` with **public client settings for a test environment**.

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_public_anon_key
EXPO_PUBLIC_REVENUE_CAT_API_KEY_ANDROID=your_public_android_sdk_key
EXPO_PUBLIC_LUXTRA_LIVE_ADS=false
```

Apply the [migrations](backend/supabase/migrations) in timestamp order to a clean test project. The Android startup check requires `minimum_android_build`. Leave the minimum at zero until the replacement build is available on Google Play.

Run `npm start` in `frontend`. Use `npm run start:go` for an Expo Go preview on the same network. Native purchases and ad behavior require an Android build.

## Credentials and releases

Values prefixed with `EXPO_PUBLIC_` are visible in the app. Keep service credentials, Gemini keys, RevenueCat server keys, webhook secrets and signing files outside the repository. Configure backend secrets in the corresponding Edge Function environment.

The Android package is `com.luxtra.app`. [EAS profiles](frontend/eas.json) define a preview APK, a Play test bundle with test ads, and a production AAB. EAS uses remote build numbers. Verify the upload certificate and version code against Google Play before publishing.

All rights reserved © 2026 Luxtra.
