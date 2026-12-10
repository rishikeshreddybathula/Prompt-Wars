"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeFirebase = initializeFirebase;
exports.getFirebaseApp = getFirebaseApp;
exports.getFirebaseStorage = getFirebaseStorage;
exports.getFirestore = getFirestore;
exports.uploadToFirebaseStorage = uploadToFirebaseStorage;
exports.deleteFromFirebaseStorage = deleteFromFirebaseStorage;
exports.verifyFirebaseToken = verifyFirebaseToken;
const app_1 = require("firebase-admin/app");
const storage_1 = require("firebase-admin/storage");
const firestore_1 = require("firebase-admin/firestore");
const auth_1 = require("firebase-admin/auth");
let firebaseInitialized = false;
let firebaseApp = null;
/**
 * Initialize Firebase Admin SDK
 * Uses environment variables for configuration
 */
function initializeFirebase() {
    if (firebaseInitialized || (0, app_1.getApps)().length > 0) {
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
        firebaseApp = (0, app_1.initializeApp)({
            credential: (0, app_1.cert)({
                projectId,
                privateKey,
                clientEmail,
            }),
            storageBucket,
        });
        firebaseInitialized = true;
        console.log('[Firebase] Admin SDK initialized successfully');
    }
    catch (error) {
        console.error('[Firebase] Initialization error:', error);
    }
}
function getFirebaseApp() {
    if (!firebaseInitialized || !firebaseApp) {
        throw new Error('Firebase Admin SDK not initialized');
    }
    return firebaseApp;
}
function getFirebaseStorage() {
    return (0, storage_1.getStorage)(getFirebaseApp());
}
function getFirestore() {
    return (0, firestore_1.getFirestore)(getFirebaseApp());
}
async function uploadToFirebaseStorage(file, destination, metadata) {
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
    }
    catch (error) {
        console.error('[Firebase Storage] Upload error:', error);
        throw new Error('Failed to upload file to Firebase Storage');
    }
}
async function deleteFromFirebaseStorage(path) {
    try {
        const bucket = getFirebaseStorage().bucket();
        await bucket.file(path).delete();
        console.log(`[Firebase Storage] Deleted file: ${path}`);
    }
    catch (error) {
        console.error('[Firebase Storage] Delete error:', error);
        throw new Error('Failed to delete file from Firebase Storage');
    }
}
async function verifyFirebaseToken(token) {
    try {
        return await (0, auth_1.getAuth)(getFirebaseApp()).verifyIdToken(token);
    }
    catch (error) {
        console.error('[Firebase Auth] Token verification error:', error);
        throw new Error('Invalid Firebase token');
    }
}
