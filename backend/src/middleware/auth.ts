import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: 'student' | 'admin' | 'owner' | 'finder';
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'reunite-ai-local-dev-jwt-secret-2026';
}

export function signToken(user: AuthUser): string {
  return jwt.sign(user, getJwtSecret(), { expiresIn: '7d' });
}

export async function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthUser;
    const dbUser = await User.findById(decoded.id).lean();
    if (dbUser) {
      req.user = {
        id: dbUser._id.toString(),
        email: dbUser.email,
        full_name: dbUser.full_name,
        phone: dbUser.phone || '',
        role: dbUser.role,
      };
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthUser;
    const dbUser = await User.findById(decoded.id).lean();
    if (!dbUser) {
      res.status(401).json({ error: 'User account not found' });
      return;
    }
    req.user = {
      id: dbUser._id.toString(),
      email: dbUser.email,
      full_name: dbUser.full_name,
      role: dbUser.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin role required for this endpoint' });
    return;
  }
  next();
}
