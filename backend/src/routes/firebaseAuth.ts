import { Router } from 'express';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { verifyFirebaseToken } from '../config/firebase';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

// Firebase Login - Verify Firebase ID token and sync with database
router.post('/firebase-login', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Firebase token' });
    }

    const firebaseToken = authHeader.substring(7);
    
    // Verify Firebase ID token
    const decodedToken = await verifyFirebaseToken(firebaseToken);
    const firebaseUid = decodedToken.uid;
    const email = decodedToken.email;

    if (!email) {
      return res.status(400).json({ error: 'Email not found in Firebase token' });
    }

    // Find or create user in database
    let user = await User.findOne({ email });
    
    if (!user) {
      // Create new user if doesn't exist
      user = await User.create({
        email,
        password_hash: 'firebase-managed', // Password managed by Firebase
        full_name: decodedToken.name || email.split('@')[0],
        phone: decodedToken.phone_number || '',
        role: 'owner',
        firebase_uid: firebaseUid,
      });
    } else {
      // Update Firebase UID if not set
      if (!user.firebase_uid) {
        user.firebase_uid = firebaseUid;
        await user.save();
      }
    }

    // Generate JWT for backend API access
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Firebase login error:', error);
    res.status(401).json({ error: 'Invalid Firebase token' });
  }
});

// Firebase Register - Verify Firebase ID token and create user in database
router.post('/firebase-register', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Firebase token' });
    }

    const firebaseToken = authHeader.substring(7);
    
    // Verify Firebase ID token
    const decodedToken = await verifyFirebaseToken(firebaseToken);
    const firebaseUid = decodedToken.uid;
    const email = decodedToken.email;

    if (!email) {
      return res.status(400).json({ error: 'Email not found in Firebase token' });
    }

    // Parse request body
    const schema = z.object({
      full_name: z.string().min(1),
      phone: z.string().min(7),
    });

    const body = schema.parse(req.body);

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Create new user
    const user = await User.create({
      email,
      password_hash: 'firebase-managed', // Password managed by Firebase
      full_name: body.full_name,
      phone: body.phone,
      role: 'owner',
      firebase_uid: firebaseUid,
    });

    // Generate JWT for backend API access
    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid request data', details: error.errors });
    }
    console.error('Firebase register error:', error);
    res.status(401).json({ error: 'Invalid Firebase token' });
  }
});

// Firebase Verify - Verify Firebase token and return user info
router.post('/firebase-verify', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Firebase token' });
    }

    const firebaseToken = authHeader.substring(7);
    
    // Verify Firebase ID token
    const decodedToken = await verifyFirebaseToken(firebaseToken);
    const firebaseUid = decodedToken.uid;

    // Find user by Firebase UID
    const user = await User.findOne({ firebase_uid: firebaseUid });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found in database' });
    }

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        full_name: user.full_name,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Firebase verify error:', error);
    res.status(401).json({ error: 'Invalid Firebase token' });
  }
});

export default router;
