# 90 Day Learning Command Center

A production-ready, PWA-installable SaaS productivity and learning command center built with **React 19, TypeScript, Vite, Express, Tailwind CSS v4, Recharts, React Hook Form + Zod, Firebase Auth + Firestore, and Gemini AI**.

## Core Modules

- **Authentication & Privacy**: Google Sign-In, Email/Password login, Registration with email verification, Forgot Password reset, and per-user Firestore Security Rules (`users/{uid}`).
- **Main Command Center**: Real-time KPIs calculated directly from Firestore records (Current Day / 90, Completion %, Streak, XP, Level, Today's Focus, Completed Tasks, Smart Recommendations, and AI Learning Mentor).
- **9 Structured Learning Tracks**: Web Development, Data Analytics, Machine Learning, Python Programming, Cybersecurity, UI/UX Design, Android Development, Data Structures & Algorithms, and Cloud & DevOps.
- **90-Day Interactive Tracker**: 90-day visual completion heatmap, status logging (Done / Partial / Missed / Pending), customizable topics, daily checklists, quiz scores, and reflection notes.
- **Pomodoro Focus Timer**: 25m Focus / 5m Short Break / 15m Long Break timer that logs sessions and credits daily focus minutes + XP automatically.
- **Spaced-Repetition Flashcards**: SM-2 scheduling with Again / Good / Easy ratings, due-today counts, and revision history.
- **Notes & Journal, Resources, Projects & Career Hub, Analytics (CSV + Printable PDF), Gamification & Certificate, Settings (EN / हिन्दी, Light / Dark)**.
- **Installable PWA**: Configured with `vite-plugin-pwa`, Web App Manifest, 192x192 & 512x512 icons, maskable icon, Apple Touch Icon, offline cache, and in-app install button.

## Firebase Setup Instructions

Google Sign-In and Firestore are pre-configured via `firebase-applet-config.json`.
To also enable **Email/Password** authentication:
1. Open [Firebase Console](https://console.firebase.google.com) and select your project (`topperzone-c52a3`).
2. Go to **Authentication -> Sign-in method -> Add new provider -> Email/Password** and enable it.
3. Verify your production domain under **Authentication -> Settings -> Authorized domains** when deploying.

## Environment Variables

See `.env.example`:
- `GEMINI_API_KEY`: Server-side key for the AI Learning Mentor endpoint (`/api/mentor`).
- `APP_URL`: Application base URL injected by the hosting environment.

## Local Development & Deployment

```bash
npm install
npm run dev       # Starts Express + Vite dev server on port 3000
npm run build     # Builds production client assets to dist/
NODE_ENV=production npm start  # Serves API + built app via node server.ts
```
