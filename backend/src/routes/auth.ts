import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User';
import { requireAuth, signToken, AuthRequest } from '../middleware/auth';
import { logAuditEvent } from '../utils/audit';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  full_name: z.string().min(2).max(100),
  phone: z.string().min(7, 'Please enter a valid phone number').max(20),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }

    const password_hash = await bcrypt.hash(data.password, 10);
    const user = await User.create({
      email: data.email.toLowerCase(),
      password_hash,
      full_name: data.full_name,
      phone: data.phone.trim(),
      role: 'student',
    });

    const authUser = {
      id: user._id.toString(),
      email: user.email,
      full_name: user.full_name,
      phone: user.phone || '',
      role: user.role,
    };

    await logAuditEvent({
      actor_id: authUser.id,
      actor_type: 'user',
      action: 'user_registered',
      entity_type: 'user',
      entity_id: authUser.id,
      details: { email: authUser.email },
    });

    res.status(201).json({
      token: signToken(authUser),
      user: authUser,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email.toLowerCase() });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const valid = await bcrypt.compare(data.password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const authUser = {
      id: user._id.toString(),
      email: user.email,
      full_name: user.full_name,
      phone: user.phone || '',
      role: user.role,
    };

    res.json({
      token: signToken(authUser),
      user: authUser,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

export default router;
