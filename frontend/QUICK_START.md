# ⚡ Quick Start Guide - ReUnite AI

## 🎯 Get Started in 2 Minutes!

### Option 1: Start Immediately (No Setup)

```bash
# 1. Start Backend
cd backend
npm run dev

# 2. Start Frontend (new terminal)
cd frontend  
npm run dev

# 3. Open browser
# Go to http://localhost:5173
```

**That's it!** Login works immediately with JWT mode.

---

### Option 2: With Firebase (10 Minutes)

#### Step 1: Enable Firebase Mode

Edit `frontend/src/App.tsx`:
```typescript
const USE_FIREBASE = true;  // Change false to true
```

#### Step 2: Get Firebase Credentials

See detailed guide: [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)

Quick summary:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create project
3. Enable Authentication → Email/Password
4. Download service account key
5. Get web app config

#### Step 3: Add to .env Files

**Backend `.env`:**
```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@...
FIREBASE_STORAGE_BUCKET=your-project.appspot.com
```

**Frontend `.env`:**
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

#### Step 4: Start the App

```bash
npm run dev
```

---

## 🧪 Test It

### Test Login

1. Go to `http://localhost:5173/login`
2. Click "Create Account"
3. Fill in details
4. Submit
5. ✅ You're logged in!

### Test Mode Switching (Firebase Mode)

On the login page:
- Click "Switch to JWT" 
- Try logging in
- Click "Switch to Firebase"
- Try logging in again

Both work! 🎉

---

## 📊 Current Status

Your setup:
- ✅ MongoDB Atlas connected
- ✅ Firebase installed (backend & frontend)
- ✅ Dual authentication system ready
- ✅ Enhanced login page created
- ✅ All documentation written

---

## 🆘 Need Help?

Run the setup checker:
```bash
node check-setup.js
```

This will verify:
- All files exist
- Environment variables set
- Dependencies installed
- Firebase configured (if using)

---

## 📚 Documentation

| File | Use When |
|------|----------|
| [README.md](./README.md) | Overview & features |
| [SETUP_GUIDE.md](./SETUP_GUIDE.md) | Detailed setup |
| [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) | Firebase configuration |
| [FIREBASE_LOGIN_INTEGRATION.md](./FIREBASE_LOGIN_INTEGRATION.md) | Login integration details |
| [API_REFERENCE.md](./API_REFERENCE.md) | API endpoints |

---

## 🎮 Demo Accounts

Pre-created accounts for testing:

| Email | Password | Role |
|-------|----------|------|
| student@campus.edu | student123 | Student |
| admin@campus.edu | admin123 | Admin |

Click the demo buttons on the login page!

---

## 🚀 You're Ready!

**Current Authentication Status:**
- JWT Mode: ✅ Works immediately
- Firebase Mode: ⚙️ Needs configuration (10 min)

Choose what works best for you and start building! 🎊
