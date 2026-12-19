# BM Collection — Node.js + Express Backend Setup Guide

Your project now has a dedicated **Node.js + Express + Firebase Admin SDK** backend inside `server/`. All cart pricing, promo codes, order creation, order tracking, and Admin actions run on the server.

## 1. Download Your Firebase Service Account Key
1. Open [Firebase Console](https://console.firebase.google.com/) → **BM collection** (`bm-collection-d7491`).
2. Click **⚙ Settings → Project settings** → **Service accounts** tab.
3. Click **Generate new private key** → **Generate key** (downloads a `.json` file).
4. Rename that file to `serviceAccountKey.json` and place it inside the `server/` folder:
   `d:\University\Smester 5\Web Techonology\BM collection\server\serviceAccountKey.json`
   *(This file is listed in `.gitignore` — never commit or share it.)*

## 2. Run Locally (Full-Stack)
```powershell
cd "d:\University\Smester 5\Web Techonology\BM collection\server"
npm start
```
Then open: `http://localhost:3000`

## 3. Lock Down Client Firestore Rules
Once your backend is live, update **Firestore → Rules** so browsers **cannot** directly write to `orders` or read `users` — only your Backend Admin SDK writes orders:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{productId} {
      allow read: if true;
      allow write: if false;
    }
    match /brands/{brandId} {
      allow read: if true;
      allow write: if false;
    }
    match /categories/{categoryId} {
      allow read: if true;
      allow write: if false;
    }
    match /users/{userId} {
      allow read, write: if false;
    }
    match /orders/{orderId} {
      allow read, write: if false;
    }
  }
}
```

## 4. Deploy Backend to Production (Free on Render)
1. Push your repo to GitHub (`git push origin main`).
2. Create a **New Web Service** on [Render](https://render.com/) connected to `Mominmajeed/BM-collection`:
   - **Root Directory**: `server` (or leave blank and set Build Command `cd server && npm install`, Start Command `cd server && npm start`)
   - **Environment Variables**:
     - `ADMIN_EMAIL` = `collectionbm456@gmail.com`
     - `ALLOWED_ORIGINS` = `https://bm-collection-otga.netlify.app`
     - `FIREBASE_SERVICE_ACCOUNT_JSON` = *(paste the full contents of `serviceAccountKey.json` as a single line)*
3. Copy your Render URL (e.g. `https://bm-collection-api.onrender.com`), put it into `window.BM_API_BASE` in `api-client.js`, and push to GitHub so Netlify connects to it!
