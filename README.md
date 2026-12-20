<p align="center"><img src="frontend/design/assets/images/icon.png" width="96" alt="Luxtra"></p>

# Luxtra

Luxtra is an Android app for tracking expenses, subscriptions and recurring tasks. The timeline brings upcoming payments and reminders together. Marking a bill as paid updates the record without initiating a payment.

**Android** · React Native · Expo SDK 58 · TypeScript · Supabase

## What's new in 1.2.0

Android build **17** was submitted to Google Play for review. Publication is manual.

- See upcoming payments alongside your monthly budget on the redesigned home screen.
- Search the timeline to find a task by name.
- With Luxtra Pro, export PDF or CSV reports and choose whether to include your history.

[Google Play](https://play.google.com/store/apps/details?id=com.luxtra.app) · [English release notes](publishing/google-play/en-US/release-notes.txt) · [Türkçe sürüm notları](publishing/google-play/tr-TR/release-notes.txt)

## Features

- Track spending across currencies and compare it with monthly budgets.
- Review payment history, recurring tasks and upcoming due dates.
- Schedule local reminders and protect the app with the device’s biometric lock.
- Choose from eight interface languages and seven themes.
- Ask preset budgeting questions through a Gemini Edge Function. The server checks the session and accepts only preset questions in supported languages. Spending records stay out of the prompt.
- Manage Luxtra Pro through Google Play and RevenueCat.

## Repository

| Directory | Contents |
| --- | --- |
| [frontend](frontend) | Expo Router screens, shared components, services, assets and tests |
| [backend/supabase](backend/supabase) | Database migrations, access policies and Edge Functions |
| [docs](docs) | Public privacy and account deletion pages served by GitHub Pages |
| [publishing](publishing) | Google Play descriptions, release notes, artwork and local page templates |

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

The Android package is `com.luxtra.app`. [EAS](frontend/eas.json) manages Android version codes remotely. For 1.2.0, the production bundle submitted to Play uses version code 17. Check the signed artifact and its upload certificate before each release.

| EAS profile | Output | Ads |
| --- | --- | --- |
| `preview` | APK for direct installation | Test |
| `playTest` | AAB for Google Play testing | Test |
| `production` | AAB for Google Play distribution | Live |

The [mobile build filter](frontend/.easignore) limits uploads from the frontend directory to app sources and build inputs. Keep local environment files, signing keys and generated packages out of Git.

All rights reserved © 2026 Luxtra.
