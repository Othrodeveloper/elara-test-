import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.ts';

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  education_level: string;
  school_name: string;
  combination: string;
  teaching_subject: string;
  qualification: string;
  experience_years: string;
  role: string;
  status: string;
  avatar_url: string;
  language_pref: string;
  theme_pref: string;
  teacher_approved: number;
  assigned_permissions: string[];
  role_scope: string;
  is_premium: number;
  ai_coins: number;
  ai_voice_seconds: number;
  ai_unlimited_until: string;
  ai_package_expires_at: string;
  ai_package_label: string;
  ai_lifetime: number;
  nickname: string;
  bio: string;
  is_verified: number;
  verification_status: string;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
  authToken?: string;
}

export const USER_SESSION_COOKIE = 'othro_user_session';

const ADMIN_ROLES = new Set([
  'super_admin',
  'admin',
  'content_manager',
  'academic_manager',
]);

export function isAdminRole(role: string): boolean {
  return ADMIN_ROLES.has(role);
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 12);
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId: number, roleScope: 'user' | 'admin', remember = false): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const days = remember ? 30 : 7;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, role_scope, expires_at) VALUES (?, ?, ?, ?)`
  ).run(tokenHash, userId, roleScope, expiresAt);

  return rawToken;
}

export function revokeSession(rawToken: string): void {
  const tokenHash = hashToken(rawToken);
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
}

export function setUserSessionCookie(req: Request, res: Response, rawToken: string, remember = true): void {
  const maxAge = (remember ? 30 : 7) * 24 * 60 * 60;
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieParts = [
    `${USER_SESSION_COOKIE}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (isSecure) {
    cookieParts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

export function clearUserSessionCookie(req: Request, res: Response): void {
  const isSecure = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const cookieParts = [
    `${USER_SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isSecure) {
    cookieParts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

export function getUserFromToken(rawToken: string): AuthUser | null {
  const tokenHash = hashToken(rawToken);
  const row = db
    .prepare(
      `SELECT u.id, u.full_name, u.email, u.phone,
              COALESCE(u.education_level, '') as education_level,
              COALESCE(u.school_name, '') as school_name,
              COALESCE(u.combination, '') as combination,
              COALESCE(u.teaching_subject, '') as teaching_subject,
              COALESCE(u.qualification, '') as qualification,
              COALESCE(u.experience_years, '') as experience_years,
              u.role, u.status, u.avatar_url,
              u.language_pref, u.theme_pref, u.teacher_approved, u.assigned_permissions,
              COALESCE(u.is_premium, 0) as is_premium,
              COALESCE(u.ai_coins, 30) as ai_coins,
              COALESCE(u.ai_voice_seconds, 1800) as ai_voice_seconds,
              COALESCE(u.ai_unlimited_until, '') as ai_unlimited_until,
              COALESCE(u.ai_package_expires_at, '') as ai_package_expires_at,
              COALESCE(u.ai_package_label, '') as ai_package_label,
              COALESCE(u.ai_lifetime, 0) as ai_lifetime,
              COALESCE(u.nickname, '') as nickname,
              COALESCE(u.bio, '') as bio,
              COALESCE(u.is_verified, 0) as is_verified,
              COALESCE(u.verification_status, 'approved') as verification_status,
              s.role_scope, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as (Omit<AuthUser, 'assigned_permissions'> & {
      assigned_permissions: string;
      expires_at: string;
    }) | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }
  if (row.status === 'blocked') return null;

  let perms: string[] = [];
  try {
    perms = JSON.parse(row.assigned_permissions || '[]');
  } catch {
    perms = [];
  }

  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    education_level: row.education_level || '',
    school_name: row.school_name || '',
    combination: row.combination || '',
    teaching_subject: row.teaching_subject || '',
    qualification: row.qualification || '',
    experience_years: row.experience_years || '',
    role: row.role,
    status: row.status,
    avatar_url: row.avatar_url,
    language_pref: row.language_pref,
    theme_pref: row.theme_pref,
    teacher_approved: row.teacher_approved,
    assigned_permissions: perms,
    role_scope: row.role_scope,
    is_premium: Number(row.is_premium || 0),
    ai_coins: Number(row.ai_coins ?? 30),
    ai_voice_seconds: Number(row.ai_voice_seconds ?? 1800),
    ai_unlimited_until: String(row.ai_unlimited_until || ''),
    ai_package_expires_at: String(row.ai_package_expires_at || ''),
    ai_package_label: String(row.ai_package_label || ''),
    ai_lifetime: Number(row.ai_lifetime || 0),
    nickname: row.nickname || '',
    bio: row.bio || '',
    is_verified: Number(row.is_verified || 0),
    verification_status: row.verification_status || 'approved',
  };
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export function extractUserCookieToken(req: { headers: { cookie?: string } }): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === USER_SESSION_COOKIE) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim()) || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function passesCsrfCheck(req: Request): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (origin && expectedHost) {
    try {
      return new URL(origin).host === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

export function resolveUserAuth(req: Request): { token: string; viaCookie: boolean } | null {
  const bearer = extractBearerToken(req);
  if (bearer) return { token: bearer, viaCookie: false };
  const cookieTok = extractUserCookieToken(req);
  if (cookieTok) return { token: cookieTok, viaCookie: true };
  return null;
}

const presenceTouchCache = new Map<number, number>();

export function touchUserPresence(userId: number, force = false): void {
  if (!userId || userId <= 0) return;
  const now = Date.now();
  const prev = presenceTouchCache.get(userId) || 0;
  if (!force && now - prev < 15000) return;
  presenceTouchCache.set(userId, now);
  try {
    db.prepare(`UPDATE users SET last_active_at = ? WHERE id = ?`).run(new Date(now).toISOString(), userId);
  } catch {
    // non-fatal
  }
}

export function markUserOffline(userId: number): void {
  if (!userId || userId <= 0) return;
  presenceTouchCache.delete(userId);
  try {
    const staleIso = new Date(Date.now() - 3600_000).toISOString();
    db.prepare(`UPDATE users SET last_active_at = ? WHERE id = ?`).run(staleIso, userId);
  } catch {
    // non-fatal
  }
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const authInfo = resolveUserAuth(req);
  if (authInfo && (!authInfo.viaCookie || passesCsrfCheck(req))) {
    const user = getUserFromToken(authInfo.token);
    if (user && (!authInfo.viaCookie || user.role_scope === 'user')) {
      req.user = user;
      req.authToken = authInfo.token;
      if (!req.path.endsWith('/offline') && !req.path.endsWith('/logout')) {
        touchUserPresence(user.id);
      }
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authInfo = resolveUserAuth(req);
  if (!authInfo) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (authInfo.viaCookie && !passesCsrfCheck(req)) {
    res.status(403).json({ error: 'Cross-site request validation failed' });
    return;
  }
  const user = getUserFromToken(authInfo.token);
  if (!user || (authInfo.viaCookie && user.role_scope !== 'user')) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.user = user;
  req.authToken = authInfo.token;
  if (!req.path.endsWith('/offline') && !req.path.endsWith('/logout')) {
    touchUserPresence(user.id);
  }
  next();
}

export function requireAdminPortal(allowedRoles?: string[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Administrator authentication required' });
      return;
    }
    const user = getUserFromToken(token);
    if (!user || user.role_scope !== 'admin' || !isAdminRole(user.role)) {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    if (allowedRoles && user.role !== 'super_admin' && !allowedRoles.includes(user.role)) {
      res.status(403).json({ error: 'Insufficient role permissions for this module' });
      return;
    }
    req.user = user;
    req.authToken = token;
    next();
  };
}

export function requireTeacherOrAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authInfo = resolveUserAuth(req);
  if (!authInfo) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (authInfo.viaCookie && !passesCsrfCheck(req)) {
    res.status(403).json({ error: 'Cross-site request validation failed' });
    return;
  }
  const user = getUserFromToken(authInfo.token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  if (user.role !== 'teacher' && !isAdminRole(user.role)) {
    res.status(403).json({ error: 'Teacher or Administrator role required' });
    return;
  }
  req.user = user;
  req.authToken = authInfo.token;
  next();
}

// Sliding window login rate limiter (max 10 attempts per 15 minutes per key)
const loginAttempts = new Map<string, number[]>();

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 10;
  const timestamps = (loginAttempts.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxAttempts) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    loginAttempts.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }
  timestamps.push(now);
  loginAttempts.set(key, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function clearLoginRateLimit(key: string): void {
  loginAttempts.delete(key);
}

export function logActivity(
  actorId: number | null,
  actorEmail: string,
  action: string,
  targetType = '',
  targetId = '',
  details = ''
): void {
  try {
    db.prepare(
      `INSERT INTO activity_logs (actor_id, actor_email, action, target_type, target_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(actorId, actorEmail, action, targetType, String(targetId), details);
  } catch {
    // Non-fatal logging failure
  }
}
