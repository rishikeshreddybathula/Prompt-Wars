# Firebase Setup Guide - Step by Step

This guide will walk you through setting up Firebase for the ReUnite AI application.

## 🎯 What You'll Set Up

1. Firebase Project
2. Authentication (Email/Password)
3. Cloud Storage (for images)
4. Service Account (for backend)
5. Web App Configuration (for frontend)

---

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** (or **"Create a project"**)
3. Enter project name: `reunite-ai` (or any name you prefer)
4. Choose whether to enable Google Analytics (optional)
5. Click **"Create project"**
6. Wait for the project to be created

---

## Step 2: Enable Authentication

1. In your Firebase project, click **"Authentication"** in the left sidebar
2. Click **"Get started"**
3. Go to the **"Sign-in method"** tab
4. Click on **"Email/Password"**
5. Enable the **"Email/Password"** toggle
6. Click **"Save"**

---

## Step 3: Enable Cloud Storage

1. In the left sidebar, click **"Storage"**
2. Click **"Get started"**
3. Choose **"Start in production mode"** (we'll update rules later)
4. Click **"Next"**
5. Choose your storage location (choose one closest to your users)
6. Click **"Done"**

### Update Storage Rules (Important!)

1. Click on the **"Rules"** tab
2. Replace the rules with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      // Allow read access to all files
      allow read: if true;
      
      // Allow write access only to authenticated users
      allow write: if request.auth != null;
    }
  }
}
```

3. Click **"Publish"**

---

## Step 4: Get Backend Configuration (Service Account)

### Download Service Account Key

1. Click the **gear icon** (⚙️) next to "Project Overview"
2. Click **"Project settings"**
3. Go to the **"Service accounts"** tab
4. Click **"Generate new private key"**
5. Click **"Generate key"** in the popup
6. A JSON file will be downloaded - **keep this file secure!**

### Extract Values for Backend .env

Open the downloaded JSON file and find these values:

```json
{
  "project_id": "your-project-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com"
}
```

### Add to Backend .env

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
```

**Important Notes:**
- Keep the quotes around the private key
- Keep the `\n` characters in the private key (they represent newlines)
- The storage bucket name is usually `{project-id}.appspot.com`

---

## Step 5: Get Frontend Configuration (Web App)

### Register Web App

1. In **Project settings** → **General** tab
2. Scroll down to **"Your apps"**
3. Click the **Web icon** (`</>`)
4. Enter app nickname: `reunite-ai-web`
5. **Do NOT** check "Also set up Firebase Hosting"
6. Click **"Register app"**

### Copy Configuration

You'll see a code snippet like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

### Add to Frontend .env

```env
VITE_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

---

## Step 6: Verify Setup

### Check Your Configuration Files

#### Backend .env
```env
# Should have all these Firebase variables
FIREBASE_PROJECT_ID=reunite-ai
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@reunite-ai.iam.gserviceaccount.com
FIREBASE_STORAGE_BUCKET=reunite-ai.appspot.com
```

#### Frontend .env
```env
# Should have all these Firebase variables
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=reunite-ai.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=reunite-ai
VITE_FIREBASE_STORAGE_BUCKET=reunite-ai.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:...
```

### Run the Setup Checker

```bash
node check-setup.js
```

This script will verify all your configuration.

---

## Step 7: Test the Connection

### Start the Backend

```bash
cd backend
npm run dev
```

You should see:
```
[Firebase] Admin SDK initialized successfully
[DB] Connected to MongoDB at mongodb+srv://...
[Server] ReUnite AI backend running on http://localhost:5000
```

If you see this, Firebase is working! ✅

### Start the Frontend

```bash
cd frontend
npm run dev
```

Check the browser console. You should see:
```
[Firebase] Client SDK initialized successfully
```

---

## 🔐 Security Best Practices

### For Development
- Storage rules are open for read, write for authenticated users
- This is fine for development

### For Production

1. **Update Storage Rules:**
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /items/{itemId}/{fileName} {
      allow read: if true;
      allow write: if request.auth != null 
                  && request.resource.size < 5 * 1024 * 1024
                  && request.resource.contentType.matches('image/.*');
    }
  }
}
```

2. **Enable App Check:**
   - In Firebase Console → App Check
   - Protect Storage and other services

3. **Restrict API Keys:**
   - In Google Cloud Console
   - Restrict the API key to your domain

4. **Monitor Usage:**
   - Set up usage alerts in Firebase Console
   - Monitor for unusual activity

---

## 🐛 Troubleshooting

### "Permission denied" error

**Solution:** Check Storage rules are set correctly

### "Invalid API key" error

**Solution:** Verify VITE_FIREBASE_API_KEY is correct in frontend/.env

### "Private key must be a string" error

**Solution:** Ensure private key has quotes and \n characters:
```env
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour key\n-----END PRIVATE KEY-----\n"
```

### Backend doesn't initialize Firebase

**Solution:** Check all 4 Firebase env variables are set in backend/.env

### "Project ID not found" error

**Solution:** Verify FIREBASE_PROJECT_ID matches your Firebase project

---

## 📊 Storage Organization

The app will organize files like this in Firebase Storage:

```
items/
  ├── {itemId}/
  │   ├── main.jpg
  │   └── thumbnail.jpg
  │
claims/
  ├── {claimId}/
  │   ├── proof1.jpg
  │   └── proof2.jpg
```

---

## 🔄 Optional: Enable Firestore (for real-time features)

If you want real-time features in the future:

1. In Firebase Console → Firestore Database
2. Click "Create database"
3. Choose "Start in production mode"
4. Select location
5. Click "Enable"

The app doesn't use Firestore yet, but it's available if needed.

---

## ✅ Checklist

Before moving forward, verify:

- [ ] Firebase project created
- [ ] Authentication enabled (Email/Password)
- [ ] Storage enabled with rules updated
- [ ] Service account key downloaded
- [ ] Backend .env updated with Firebase Admin config
- [ ] Web app registered in Firebase
- [ ] Frontend .env updated with Firebase Client config
- [ ] Backend starts without Firebase errors
- [ ] Frontend starts without Firebase errors
- [ ] Can see Firebase initialization messages in logs

---

## 🎉 You're Done!

Your Firebase setup is complete! The app can now:
- Store uploaded images in Cloud Storage
- Authenticate users (if you implement Firebase Auth)
- Scale to millions of users

For more information, see:
- [Complete Setup Guide](./SETUP_GUIDE.md)
- [API Reference](./API_REFERENCE.md)
- [Firebase Documentation](https://firebase.google.com/docs)

---

**Need Help?** Check the troubleshooting section or review the Firebase Console for any warnings or errors.
