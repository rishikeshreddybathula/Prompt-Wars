import { initializeApp, cert, getApps, App } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

let firebaseInitialized = false;
let firebaseApp: App | null = null;

/**
 * Initialize Firebase Admin SDK
 * Uses environment variables for configuration
 */
export function initializeFirebase(): void {
  if (firebaseInitialized || getApps().length > 0) {
    firebaseInitialized = true;
    console.log('[Firebase] Already initialized');
    return;
  }

  try {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

    if (!projectId || !privateKey || !clientEmail) {
      console.warn('[Firebase] Missing configuration, skipping initialization');
      return;
    }

    firebaseApp = initializeApp({
      credential: cert({
        projectId,
        privateKey,
        clientEmail,
      }),
      storageBucket,
    });

    firebaseInitialized = true;
    console.log('[Firebase] Admin SDK initialized successfully');
  } catch (error) {
    console.error('[Firebase] Initialization error:', error);
  }
}

export function getFirebaseApp(): App {
  if (!firebaseInitialized || !firebaseApp) {
    throw new Error('Firebase Admin SDK not initialized');
  }
  return firebaseApp;
}

export function getFirebaseStorage() {
  return getStorage(getFirebaseApp());
}

export function getFirestore() {
  return getAdminFirestore(getFirebaseApp());
}

export async function uploadToFirebaseStorage(
  file: Buffer,
  destination: string,
  metadata?: Record<string, string>
): Promise<string> {
  try {
    const bucket = getFirebaseStorage().bucket();
    const fileRef = bucket.file(destination);

    await fileRef.save(file, {
      metadata: {
        metadata,
      },
    });

    await fileRef.makePublic();
    return `https://storage.googleapis.com/${bucket.name}/${destination}`;
  } catch (error) {
    console.error('[Firebase Storage] Upload error:', error);
    throw new Error('Failed to upload file to Firebase Storage');
  }
}

export async function deleteFromFirebaseStorage(path: string): Promise<void> {
  try {
    const bucket = getFirebaseStorage().bucket();
    await bucket.file(path).delete();
    console.log(`[Firebase Storage] Deleted file: ${path}`);
  } catch (error) {
    console.error('[Firebase Storage] Delete error:', error);
    throw new Error('Failed to delete file from Firebase Storage');
  }
}

export async function verifyFirebaseToken(token: string) {
  try {
    return await getAuth(getFirebaseApp()).verifyIdToken(token);
  } catch (error) {
    console.error('[Firebase Auth] Token verification error:', error);
    throw new Error('Invalid Firebase token');
  }
}
