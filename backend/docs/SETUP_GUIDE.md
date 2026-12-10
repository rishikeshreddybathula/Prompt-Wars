# ReUnite AI - Complete Setup Guide

This guide will help you set up the ReUnite AI application with MongoDB Atlas and Firebase integration.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [MongoDB Atlas Setup](#mongodb-atlas-setup)
3. [Firebase Setup](#firebase-setup)
4. [Backend Configuration](#backend-configuration)
5. [Frontend Configuration](#frontend-configuration)
6. [Running the Application](#running-the-application)
7. [API Usage Examples](#api-usage-examples)

---

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- A MongoDB Atlas account
- A Firebase project (Google account required)

---

## MongoDB Atlas Setup

Your MongoDB connection is already configured:

```
mongodb+srv://brishikeshreddy11_db_user:KONoudbt8f2W5X4n@cluster0.ynky6kg.mongodb.net/
```

### Verify Connection

1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Navigate to your cluster (Cluster0)
3. Click "Connect" → "Connect your application"
4. Ensure the connection string matches the one in your `.env` file

---

## Firebase Setup

### Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select an existing one
3. Enable the following services:
   - **Authentication** (Email/Password)
   - **Cloud Storage** (for image uploads)
   - **Firestore Database** (optional, for real-time features)

### Step 2: Get Firebase Configuration

#### For Backend (Firebase Admin SDK):

1. In Firebase Console, go to **Project Settings** → **Service Accounts**
2. Click "Generate new private key"
3. Download the JSON file
4. Extract these values from the JSON:
   - `project_id`
   - `private_key`
   - `client_email`

#### For Frontend (Firebase Client SDK):

1. In Firebase Console, go to **Project Settings** → **General**
2. Scroll down to "Your apps"
3. Click "Add app" → Select "Web" (</> icon)
4. Register your app and copy the config values

### Step 3: Configure Firebase Storage

1. In Firebase Console, go to **Storage**
2. Click "Get Started"
3. Choose "Start in production mode" or "Start in test mode"
4. Set up security rules (example for development):

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

---

## Backend Configuration

### Update `.env` File

Edit `backend/.env` with your Firebase credentials:

```env
# Server Configuration
PORT=5000
FRONTEND_URL=http://localhost:5173

# MongoDB Configuration (Already configured)
MONGODB_URI=mongodb+srv://brishikeshreddy11_db_user:KONoudbt8f2W5X4n@cluster0.ynky6kg.mongodb.net/reunite_ai?retryWrites=true&w=majority
USE_IN_MEMORY_DB=false

# JWT Secret (keep this secure in production)
JWT_SECRET=reunite-ai-local-dev-jwt-secret-2026

# AI Configuration (Optional - for Gemini API)
GEMINI_API_KEY=your-gemini-api-key-here

# File Upload Configuration
MATCH_CONFIDENCE_THRESHOLD=0.62
MAX_UPLOAD_SIZE_MB=5

# Firebase Admin SDK Configuration
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_STORAGE_BUCKET=your-firebase-project-id.appspot.com
```

**Important Notes:**
- Replace `your-firebase-project-id` with your actual Firebase project ID
- The `FIREBASE_PRIVATE_KEY` should include the full key with `\n` for newlines
- Keep the quotes around the private key

### Install Dependencies

```bash
cd backend
npm install
```

---

## Frontend Configuration

### Update `.env` File

Edit `frontend/.env` with your Firebase client configuration:

```env
# API Configuration
VITE_API_URL=http://localhost:5000

# Firebase Client SDK Configuration
VITE_FIREBASE_API_KEY=AIzaSy...your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
```

### Install Dependencies

```bash
cd frontend
npm install
```

---

## Running the Application

### Start Backend Server

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:5000`

You should see:
```
[Firebase] Admin SDK initialized successfully
[DB] Connected to MongoDB at mongodb+srv://...
[Server] ReUnite AI backend running on http://localhost:5000
```

### Start Frontend Development Server

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:5173`

---

## API Usage Examples

### Using the Enhanced API Client

The frontend now has a comprehensive API service layer. Here's how to use it:

#### Authentication

```typescript
import { authService } from '@/api/services';

// Login
const { token, user } = await authService.login({
  email: 'user@example.com',
  password: 'password123'
});

// Register
const { token, user } = await authService.register({
  email: 'newuser@example.com',
  password: 'password123',
  name: 'John Doe',
  role: 'owner'
});

// Get current user profile
const { user } = await authService.getProfile();
```

#### Items Management

```typescript
import { itemsService } from '@/api/services';

// Get all items
const { items, total, pages } = await itemsService.getAll({
  type: 'lost',
  category: 'electronics',
  page: 1,
  limit: 10
});

// Create new item
const { item } = await itemsService.create({
  type: 'lost',
  category: 'electronics',
  description: 'Lost iPhone 13 Pro',
  location: 'Central Park',
  date: '2026-12-10',
  image: fileObject // File from input
});

// Get item by ID
const { item } = await itemsService.getById('item-id-here');

// Update item
const { item } = await itemsService.update('item-id-here', {
  description: 'Updated description'
});

// Delete item
await itemsService.delete('item-id-here');
```

#### Claims Management

```typescript
import { claimsService } from '@/api/services';

// Create claim
const { claim } = await claimsService.create({
  itemId: 'item-id-here',
  description: 'This is my lost item',
  proofDescription: 'I have the original receipt',
  images: [file1, file2] // Array of File objects
});

// Get user's claims
const { claims } = await claimsService.getUserClaims();

// Update claim status (admin only)
await claimsService.updateStatus('claim-id', 'approved');
```

#### Notifications

```typescript
import { notificationsService } from '@/api/services';

// Get all notifications
const { notifications } = await notificationsService.getAll();

// Mark as read
await notificationsService.markAsRead('notification-id');

// Mark all as read
await notificationsService.markAllAsRead();
```

#### Error Handling

```typescript
import { api, ApiRequestError } from '@/api/client';

try {
  const data = await itemsService.getAll();
} catch (error) {
  if (error instanceof ApiRequestError) {
    console.error('Status:', error.statusCode);
    console.error('Message:', error.message);
    console.error('Data:', error.data);
    
    // Handle specific errors
    if (error.statusCode === 401) {
      // Redirect to login
    } else if (error.statusCode === 404) {
      // Show not found message
    }
  }
}
```

---

## Available API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user profile

### Items
- `GET /api/items` - Get all items (with filters)
- `GET /api/items/:id` - Get item by ID
- `POST /api/items` - Create new item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item
- `GET /api/items/my/items` - Get user's items

### Claims
- `POST /api/claims` - Create claim
- `GET /api/claims/:id` - Get claim by ID
- `GET /api/claims/my/claims` - Get user's claims
- `PATCH /api/claims/:id/status` - Update claim status

### Matches
- `GET /api/matches` - Get all matches
- `GET /api/matches/:id` - Get match by ID
- `POST /api/matches/trigger` - Trigger matching algorithm

### Handovers
- `POST /api/handovers` - Create handover
- `GET /api/handovers/:id` - Get handover by ID
- `PATCH /api/handovers/:id/status` - Update handover status
- `POST /api/handovers/:id/complete` - Complete handover

### Notifications
- `GET /api/notifications` - Get all notifications
- `PATCH /api/notifications/:id/read` - Mark as read
- `POST /api/notifications/mark-all-read` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

### Admin
- `GET /api/admin/dashboard` - Get dashboard stats
- `GET /api/admin/claims` - Get all claims
- `POST /api/admin/claims/:id/approve` - Approve claim
- `POST /api/admin/claims/:id/reject` - Reject claim
- `GET /api/admin/audit` - Get audit logs

---

## Troubleshooting

### MongoDB Connection Issues

1. Check if your IP is whitelisted in MongoDB Atlas
2. Verify the connection string is correct
3. Ensure the database user has proper permissions

### Firebase Connection Issues

1. Verify all Firebase configuration values are correct
2. Check if Firebase services are enabled in the console
3. Ensure the private key format is correct (with `\n` for newlines)
4. For frontend: Check browser console for any CORS errors

### Port Already in Use

If you get "port already in use" errors:

```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Or change the port in .env files
```

---

## Security Best Practices

1. **Never commit `.env` files** to version control
2. **Use environment-specific configurations** for development, staging, and production
3. **Rotate JWT secrets** regularly in production
4. **Enable Firebase Security Rules** to protect your data
5. **Use HTTPS** in production
6. **Implement rate limiting** (already configured in the backend)
7. **Validate all user inputs** on both client and server

---

## Next Steps

1. Configure Firebase Security Rules for production
2. Set up CI/CD pipeline
3. Deploy to a hosting service (Vercel, Railway, Render, etc.)
4. Configure custom domain
5. Set up monitoring and logging
6. Implement email notifications (using Firebase or SendGrid)
7. Add real-time features using Firestore

---

## Support

For issues or questions:
- Check the [Firebase Documentation](https://firebase.google.com/docs)
- Check the [MongoDB Atlas Documentation](https://docs.atlas.mongodb.com/)
- Review the application logs in the terminal

---

**Happy Coding! 🚀**
