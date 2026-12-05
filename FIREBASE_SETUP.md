# BM Collection — Firebase Setup Guide

Your website is already wired up for **Firebase Authentication (Email/Password)** and **Cloud Firestore (Real-time Database)**. Until you paste your Firebase keys, the site safely runs in **Local Demo Mode**.

## Step 1: Create a Free Firebase Project
1. Open [Firebase Console](https://console.firebase.google.com/) and sign in with Google.
2. Click **Create a project** → name it `bm-collection` → Continue → Create Project.

## Step 2: Enable Authentication & Cloud Firestore
1. In the left sidebar, go to **Build → Authentication** → **Get started** → **Sign-in method** → enable **Email/Password**.
2. In the left sidebar, go to **Build → Firestore Database** → **Create database** → choose **Start in test mode** (for development/university demo) → select a region (e.g. `asia-south1`) → **Enable**.

## Step 3: Copy Your Web App Config
1. Click the **Gear icon (Project settings)** next to Project Overview → scroll down to **Your apps**.
2. Click the Web icon **`</>`** → register app as `bm-collection-web` → copy the `firebaseConfig` object.
3. Open `firebase-config.js` in this folder and replace the placeholders (`YOUR_API_KEY`, `YOUR_PROJECT_ID`, etc.) with your real values:

```js
window.BM_FIREBASE_CONFIG = {
  apiKey: "AIzaSy...",
  authDomain: "bm-collection-xxxx.firebaseapp.com",
  projectId: "bm-collection-xxxx",
  storageBucket: "bm-collection-xxxx.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef..."
};
```

## Step 4: Verify Live Connection
1. Open `index.html` in your browser (or via VS Code Live Server).
2. Open **Admin** → unlock with `admin123` → check the top-right status pill: it will say **`Firebase Live (your-project-id)`**.
3. Your default brands, categories, and 12 products will automatically seed into Firestore on first load! Every new product, order, and customer account now syncs in real time across devices.
