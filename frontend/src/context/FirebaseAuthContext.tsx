import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as AppUser } from '../types';
import { apiRequest } from '../api/client';
import {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from '../config/firebase';

interface AuthContextValue {
  user: AppUser | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  loginWithFirebase: (email: string, password: string) => Promise<AppUser>;
  registerWithFirebase: (email: string, password: string, fullName: string, phone: string) => Promise<AppUser>;
  login: (email: string, password: string) => Promise<AppUser>;
  register: (email: string, password: string, fullName: string, phone: string) => Promise<AppUser>;
  logout: () => Promise<void>;
  authMode: 'firebase' | 'jwt';
  switchAuthMode: (mode: 'firebase' | 'jwt') => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'firebase' | 'jwt'>('jwt'); // Default to JWT for compatibility

  // Listen to Firebase auth state changes
  useEffect(() => {
    if (authMode !== 'firebase' || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      
      if (fbUser) {
        try {
          // Get ID token from Firebase
          const idToken = await fbUser.getIdToken();
          
          // Sync with backend
          const res = await apiRequest<{ user: AppUser }>('/api/auth/firebase-verify', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${idToken}`
            }
          });
          
          setUser(res.user);
        } catch (error) {
          console.error('Failed to sync Firebase user with backend:', error);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, [authMode]);

  // Load JWT user on mount (for JWT mode)
  useEffect(() => {
    if (authMode !== 'jwt') {
      return;
    }

    const token = localStorage.getItem('reunite_token');
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest<{ user: AppUser }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem('reunite_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [authMode]);

  // Firebase Login
  async function loginWithFirebase(email: string, password: string): Promise<AppUser> {
    if (!auth) {
      throw new Error(
        'Firebase is not configured. Set the VITE_FIREBASE_* variables in frontend/.env (see .env.example), or use the JWT login mode.'
      );
    }
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();
      
      // Sync with backend
      const res = await apiRequest<{ token: string; user: AppUser }>('/api/auth/firebase-login', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      });
      
      setUser(res.user);
      setFirebaseUser(userCredential.user);
      return res.user;
    } catch (error: any) {
      console.error('Firebase login error:', error);
      throw new Error(error.message || 'Failed to login with Firebase');
    }
  }

  // Firebase Register
  async function registerWithFirebase(
    email: string,
    password: string,
    fullName: string,
    phone: string
  ): Promise<AppUser> {
    if (!auth) {
      throw new Error(
        'Firebase is not configured. Set the VITE_FIREBASE_* variables in frontend/.env (see .env.example), or use the JWT register mode.'
      );
    }
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();
      
      // Sync with backend
      const res = await apiRequest<{ token: string; user: AppUser }>('/api/auth/firebase-register', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({ 
          email, 
          full_name: fullName, 
          phone 
        })
      });
      
      setUser(res.user);
      setFirebaseUser(userCredential.user);
      return res.user;
    } catch (error: any) {
      console.error('Firebase register error:', error);
      throw new Error(error.message || 'Failed to register with Firebase');
    }
  }

  // JWT Login (original)
  async function login(email: string, password: string): Promise<AppUser> {
    const res = await apiRequest<{ token: string; user: AppUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('reunite_token', res.token);
    setUser(res.user);
    return res.user;
  }

  // JWT Register (original)
  async function register(
    email: string,
    password: string,
    fullName: string,
    phone: string
  ): Promise<AppUser> {
    const res = await apiRequest<{ token: string; user: AppUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name: fullName, phone }),
    });
    localStorage.setItem('reunite_token', res.token);
    setUser(res.user);
    return res.user;
  }

  // Logout
  async function logout() {
    if (authMode === 'firebase' && firebaseUser && auth) {
      await signOut(auth);
    }
    localStorage.removeItem('reunite_token');
    setUser(null);
    setFirebaseUser(null);
  }

  // Switch authentication mode
  function switchAuthMode(mode: 'firebase' | 'jwt') {
    setAuthMode(mode);
    setLoading(true);
    // Clear current auth state when switching
    setUser(null);
    setFirebaseUser(null);
    if (mode === 'jwt') {
      if (auth) {
        signOut(auth).catch(() => {});
      } else {
        setLoading(false);
      }
    } else {
      localStorage.removeItem('reunite_token');
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
        loginWithFirebase,
        registerWithFirebase,
        login,
        register,
        logout,
        authMode,
        switchAuthMode
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useFirebaseAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useFirebaseAuth must be used within FirebaseAuthProvider');
  return ctx;
}
