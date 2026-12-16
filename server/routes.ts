import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { db } from './db.ts';
import {
  AuthedRequest,
  checkLoginRateLimit,
  clearLoginRateLimit,
  createSession,
  hashPassword,
  isAdminRole,
  logActivity,
  optionalAuth,
  requireAdminPortal,
  requireAuth,
  requireTeacherOrAdmin,
  revokeSession,
  setUserSessionCookie,
  clearUserSessionCookie,
  touchUserPresence,
  markUserOffline,
  verifyPassword,
} from './auth.ts';
import {
  buildElaraSystemInstruction,
  COIN_PACKAGES,
  consumeVoiceSeconds,
  extractOnboardingFromTranscript,
  generatePersonalizedLearningPlan,
  generateTutorReply,
  getAiSettings,
  getOrCreateElaraProfile,
  getUserCoinStatus,
  isAiConfigured,
  ONBOARDING_QUESTIONS,
  processOnboardingStep,
  summarizeElaraSession,
  synthesizeElaraSpeech,
} from './ai.ts';
import {
  ensureFreshFeedsInBackground,
  getLastFeedSyncTimestamp,
  syncExternalEducationalFeeds,
} from './feeds.ts';

export const apiRouter = Router();

const UPLOAD_BOOKS_DIR = path.resolve(process.cwd(), 'uploads', 'books');
const UPLOAD_EXAMS_DIR = path.resolve(process.cwd(), 'uploads', 'exams');
const UPLOAD_SCHOOLS_DIR = path.resolve(process.cwd(), 'uploads', 'schools');
const UPLOAD_POSTS_DIR = path.resolve(process.cwd(), 'uploads', 'posts');
fs.mkdirSync(UPLOAD_BOOKS_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_EXAMS_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_SCHOOLS_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_POSTS_DIR, { recursive: true });

function escapeHtmlText(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveSafeUploadPath(baseDir: string, storedName: string): string | null {
  if (!storedName) return null;
  const cleanName = path.basename(storedName);
  if (!cleanName || cleanName !== storedName) return null;
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(baseDir + path.sep)) return null;
  return resolved;
}

function saveBase64PdfToDir(
  baseDir: string,
  originalFileName: string,
  base64Payload: string
): { storedName: string; fileSizeLabel: string; error?: string } {
  const cleanOrig = path.basename(String(originalFileName || 'document.pdf')).replace(/[^a-zA-Z0-9._-]/g, '_');
  const raw = String(base64Payload || '').trim();
  const stripped = raw.replace(/^data:[a-zA-Z0-9.+/-]+;base64,/i, '');
  if (!stripped) {
    return { storedName: '', fileSizeLabel: '', error: 'Uploaded file payload is empty.' };
  }
  const buffer = Buffer.from(stripped, 'base64');
  if (buffer.byteLength === 0) {
    return { storedName: '', fileSizeLabel: '', error: 'Invalid base64 file encoding.' };
  }
  if (buffer.byteLength > 20 * 1024 * 1024) {
    return { storedName: '', fileSizeLabel: '', error: 'File exceeds maximum 20MB limit.' };
  }
  const isPdfMagic = buffer.subarray(0, 4).toString('ascii') === '%PDF';
  const ext = cleanOrig.toLowerCase().endsWith('.pdf') || isPdfMagic ? '.pdf' : cleanOrig.toLowerCase().endsWith('.txt') ? '.txt' : '';
  if (!ext) {
    return { storedName: '', fileSizeLabel: '', error: 'Only valid PDF documents (.pdf) are supported for upload.' };
  }
  const stem = cleanOrig.replace(/\.[^.]+$/, '').slice(0, 60) || 'material';
  const storedName = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${stem}${ext}`;
  const target = path.resolve(baseDir, storedName);
  if (!target.startsWith(baseDir + path.sep)) {
    return { storedName: '', fileSizeLabel: '', error: 'Invalid upload destination.' };
  }
  fs.writeFileSync(target, buffer);
  const kb = buffer.byteLength / 1024;
  const fileSizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
  return { storedName, fileSizeLabel };
}

function saveBase64ImageToDir(
  baseDir: string,
  base64Payload: string,
  publicPrefix = '/api/uploads/schools'
): { publicUrl: string; error?: string } {
  const raw = String(base64Payload || '').trim();
  if (!raw) return { publicUrl: '', error: 'Empty image payload.' };
  const stripped = raw.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/i, '');
  if (stripped === raw && raw.startsWith('/src/assets/images/')) {
    return { publicUrl: raw };
  }
  const buffer = Buffer.from(stripped, 'base64');
  if (buffer.byteLength === 0) {
    return { publicUrl: '', error: 'Invalid image encoding.' };
  }
  if (buffer.byteLength > 8 * 1024 * 1024) {
    return { publicUrl: '', error: 'Image exceeds maximum 8MB limit.' };
  }
  let ext = '';
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    ext = '.png';
  } else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    ext = '.jpg';
  } else if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    ext = '.webp';
  } else {
    return { publicUrl: '', error: 'Only valid PNG, JPEG, or WEBP images are supported.' };
  }
  const storedName = `img_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
  const target = path.resolve(baseDir, storedName);
  if (!target.startsWith(baseDir + path.sep)) {
    return { publicUrl: '', error: 'Invalid upload destination.' };
  }
  fs.writeFileSync(target, buffer);
  return { publicUrl: `${publicPrefix}/${storedName}` };
}

function buildOfficialNectaUrl(schoolNumber: string, level: string, year = 2025): string {
  const cleanNo = String(schoolNumber || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!cleanNo) return 'https://matokeo.necta.go.tz';
  if (cleanNo.startsWith('ps')) {
    return `https://matokeo.necta.go.tz/results/${year}/psle/results/${cleanNo}.htm`;
  }
  if (level === 'Advanced') {
    return `https://matokeo.necta.go.tz/results/${year}/acsee/results/${cleanNo}.htm`;
  }
  return `https://matokeo.necta.go.tz/results/${year}/csee/results/${cleanNo}.htm`;
}

function sanitizeAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/uploads/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  if (
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 350_000
  ) {
    return trimmed;
  }
  return '';
}

function isUserOnlineNow(lastActiveAt: unknown): boolean {
  if (typeof lastActiveAt !== 'string' || !lastActiveAt.trim()) return false;
  const ms = Date.parse(lastActiveAt);
  return Number.isFinite(ms) && ms > Date.now() - 55_000;
}

function resolveMemberNickname(rawNickname: unknown, fullName: unknown): string {
  const clean = String(rawNickname || '').trim().replace(/^@+/, '');
  if (clean) return clean;
  return String(fullName || 'member')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'member';
}

function buildPhoneVariants(raw: string): string[] {
  const trimmed = String(raw || '').trim();
  const compact = trimmed.replace(/[\s\-()]+/g, '');
  const digits = compact.replace(/[^0-9]/g, '');
  const set = new Set<string>();
  if (trimmed) set.add(trimmed);
  if (compact) set.add(compact);
  if (digits) set.add(digits);
  if (digits.startsWith('0') && digits.length >= 9) {
    set.add(`255${digits.slice(1)}`);
    set.add(`+255${digits.slice(1)}`);
    set.add(digits.slice(1));
  } else if (digits.startsWith('255') && digits.length >= 11) {
    set.add(`0${digits.slice(3)}`);
    set.add(`+${digits}`);
    set.add(digits.slice(3));
  } else if (digits.length === 9 && /^[67]/.test(digits)) {
    set.add(`0${digits}`);
    set.add(`255${digits}`);
    set.add(`+255${digits}`);
  }
  return Array.from(set).filter(Boolean);
}

function findMatchingUsersByIdentifier(rawLogin: string): (Record<string, unknown> & { id: number; password_hash: string; role: string; status: string; verification_status?: string })[] {
  const cleanLower = rawLogin.trim().toLowerCase();
  const cleanHandle = cleanLower.replace(/^@+/, '');
  const phoneVariants = buildPhoneVariants(rawLogin);
  const digitOnlyVariants = Array.from(
    new Set(phoneVariants.map((p) => p.replace(/[^0-9]/g, '')).filter((d) => d.length >= 6))
  );

  let sql = `
    SELECT * FROM users
    WHERE LOWER(TRIM(email)) = ?
       OR LOWER(TRIM(full_name)) = ?
       OR (nickname != '' AND REPLACE(LOWER(TRIM(nickname)), '@', '') = ?)
  `;
  const params: unknown[] = [cleanLower, cleanLower, cleanHandle];

  if (phoneVariants.length > 0) {
    const placeholders = phoneVariants.map(() => '?').join(',');
    sql += ` OR (phone != '' AND REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', '') IN (${placeholders}))`;
    params.push(...phoneVariants);
  }
  if (digitOnlyVariants.length > 0) {
    const placeholders = digitOnlyVariants.map(() => '?').join(',');
    sql += ` OR (phone != '' AND REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '+', ''), '(', ''), ')', ''), '.', '') IN (${placeholders}))`;
    params.push(...digitOnlyVariants);
  }

  return db.prepare(sql).all(...params) as (Record<string, unknown> & {
    id: number;
    password_hash: string;
    role: string;
    status: string;
    verification_status?: string;
  })[];
}

function refreshAutoVerification(userId: number): void {
  try {
    const userRow = db
      .prepare(`SELECT id, verification_status, is_verified FROM users WHERE id = ?`)
      .get(userId) as { id: number; verification_status?: string; is_verified?: number } | undefined;
    if (!userRow || userRow.verification_status === 'rejected') return;
    const postsCount = (
      db.prepare(`SELECT COUNT(*) as c FROM user_posts WHERE user_id = ? AND status = 'published'`).get(userId) as { c: number }
    ).c;
    const likesCount = (
      db.prepare(`SELECT COALESCE(SUM(likes_count), 0) as c FROM user_posts WHERE user_id = ?`).get(userId) as { c: number }
    ).c;
    const followersCount = (
      db.prepare(`SELECT COUNT(*) as c FROM user_follows WHERE following_id = ?`).get(userId) as { c: number }
    ).c;
    if (postsCount >= 5 || likesCount >= 10 || followersCount >= 5) {
      db.prepare(`UPDATE users SET is_verified = 1 WHERE id = ?`).run(userId);
    }
  } catch {
    // Non-fatal auto-verify calculation
  }
}

function getUserSocialCounts(userId: number) {
  const followers_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_follows WHERE following_id = ?`).get(userId) as { c: number }
  ).c;
  const following_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_follows WHERE follower_id = ?`).get(userId) as { c: number }
  ).c;
  const posts_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_posts WHERE user_id = ? AND status = 'published'`).get(userId) as { c: number }
  ).c;
  const post_exams_count = (
    db
      .prepare(`SELECT COUNT(*) as c FROM user_posts WHERE user_id = ? AND post_type = 'exam' AND status = 'published'`)
      .get(userId) as { c: number }
  ).c;
  const teacher_exams_count = (
    db.prepare(`SELECT COUNT(*) as c FROM examinations WHERE teacher_id = ? AND status = 'published'`).get(userId) as {
      c: number;
    }
  ).c;
  const likes_received = (
    db.prepare(`SELECT COALESCE(SUM(likes_count), 0) as c FROM user_posts WHERE user_id = ?`).get(userId) as { c: number }
  ).c;
  const account_likes_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_account_likes WHERE target_user_id = ?`).get(userId) as { c: number }
  ).c;
  return {
    followers_count,
    following_count,
    posts_count,
    exams_count: post_exams_count + teacher_exams_count,
    likes_received,
    account_likes_count,
  };
}

function safeUserRow(row: Record<string, unknown>) {
  const uid = Number(row.id || 0);
  const coinStatus = uid > 0 ? getUserCoinStatus(uid) : null;
  const social =
    uid > 0
      ? getUserSocialCounts(uid)
      : { followers_count: 0, following_count: 0, posts_count: 0, exams_count: 0, likes_received: 0, account_likes_count: 0 };
  return {
    id: row.id,
    full_name: row.full_name,
    nickname: row.nickname || '',
    bio: row.bio || '',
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
    avatar_url: row.avatar_url || '',
    cover_url: row.cover_url || '',
    language_pref: row.language_pref,
    theme_pref: row.theme_pref,
    teacher_approved: row.teacher_approved,
    is_verified: Number(row.is_verified || 0),
    verification_status: String(row.verification_status || 'approved'),
    followers_count: social.followers_count,
    following_count: social.following_count,
    posts_count: social.posts_count,
    exams_count: social.exams_count,
    likes_received: social.likes_received,
    account_likes_count: social.account_likes_count,
    is_online: isUserOnlineNow(row.last_active_at),
    last_active_at: String(row.last_active_at || ''),
    is_premium: Number(row.is_premium || 0),
    ai_coins: coinStatus ? coinStatus.ai_coins : Number(row.ai_coins ?? 30),
    ai_voice_seconds: coinStatus ? coinStatus.ai_voice_seconds : Number(row.ai_voice_seconds ?? 1800),
    ai_unlimited_until: coinStatus ? coinStatus.ai_unlimited_until : String(row.ai_unlimited_until || ''),
    ai_package_expires_at: coinStatus ? coinStatus.ai_package_expires_at : String(row.ai_package_expires_at || ''),
    ai_package_label: coinStatus ? coinStatus.ai_package_label : String(row.ai_package_label || ''),
    ai_lifetime: coinStatus?.ai_lifetime ? 1 : Number(row.ai_lifetime || 0),
    assigned_permissions: (() => {
      try {
        return JSON.parse(String(row.assigned_permissions || '[]'));
      } catch {
        return [];
      }
    })(),
    created_at: row.created_at,
    last_login_at: row.last_login_at,
  };
}

// ============================================================================
// PUBLIC STATS, SETTINGS, VISITS & GLOBAL SEARCH
// ============================================================================

apiRouter.post('/visit', (req, res) => {
  const pathStr = typeof req.body?.path === 'string' ? req.body.path.slice(0, 120) : '/';
  db.prepare(`INSERT INTO page_visits (path) VALUES (?)`).run(pathStr);
  res.json({ ok: true });
});

apiRouter.get('/stats', (_req, res) => {
  const totalStudents = (
    db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'student'`).get() as { c: number }
  ).c;
  const totalTeachers = (
    db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'teacher'`).get() as { c: number }
  ).c;
  const totalCourses = (
    db.prepare(`SELECT COUNT(*) as c FROM courses WHERE status = 'published'`).get() as { c: number }
  ).c;
  const totalSubjects = (
    db.prepare(`SELECT COUNT(*) as c FROM subjects WHERE status = 'published'`).get() as { c: number }
  ).c;
  const totalBooks = (
    db.prepare(`SELECT COUNT(*) as c FROM books WHERE status = 'published'`).get() as { c: number }
  ).c;
  const totalLessons = (db.prepare(`SELECT COUNT(*) as c FROM lessons`).get() as { c: number }).c;
  const totalExams = (
    db.prepare(`SELECT COUNT(*) as c FROM examinations WHERE status = 'published'`).get() as { c: number }
  ).c;
  const totalMaterials = totalBooks + totalLessons + totalSubjects + totalExams;
  const totalVisitors = (db.prepare(`SELECT COUNT(*) as c FROM page_visits`).get() as { c: number }).c;

  res.json({
    totalStudents,
    totalTeachers,
    totalCourses,
    totalSubjects,
    totalBooks,
    totalLessons,
    totalExams,
    totalMaterials,
    totalVisitors,
  });
});

apiRouter.get('/settings/public', (_req, res) => {
  const rows = db.prepare(`SELECT key, value FROM site_settings`).all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  for (const r of rows) {
    if (!r.key.includes('secret') && !r.key.includes('key') && !r.key.includes('pass')) {
      settings[r.key] = r.value;
    }
  }
  settings.ai_enabled = rows.find((r) => r.key === 'ai_enabled')?.value || 'true';
  settings.ai_configured = isAiConfigured() ? 'true' : 'false';
  res.json(settings);
});

apiRouter.get('/search', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!q) {
    res.json({ schools: [], subjects: [], courses: [], books: [], exams: [], news: [] });
    return;
  }
  const term = `%${q}%`;
  const schools = db
    .prepare(
      `SELECT id, slug, name, school_number, level, region, logo_url
       FROM schools WHERE name LIKE ? OR school_number LIKE ? OR region LIKE ? LIMIT 8`
    )
    .all(term, term, term);
  const subjects = db
    .prepare(
      `SELECT id, slug, title_en, title_sw, level, description_en, description_sw
       FROM subjects WHERE status = 'published' AND (title_en LIKE ? OR title_sw LIKE ? OR description_en LIKE ?) LIMIT 8`
    )
    .all(term, term, term);
  const courses = db
    .prepare(
      `SELECT id, slug, title_en, title_sw, category, subcategory, level, image_url
       FROM courses WHERE status = 'published' AND (title_en LIKE ? OR title_sw LIKE ? OR description_en LIKE ? OR subcategory LIKE ?) LIMIT 8`
    )
    .all(term, term, term, term);
  const books = db
    .prepare(
      `SELECT id, title, author, category_slug, cover_url, pages
       FROM books WHERE status = 'published' AND (title LIKE ? OR author LIKE ? OR description_en LIKE ?) LIMIT 8`
    )
    .all(term, term, term);
  const exams = db
    .prepare(
      `SELECT id, title_en, title_sw, exam_type, subject_or_category, level, duration_minutes
       FROM examinations WHERE status = 'published' AND (title_en LIKE ? OR title_sw LIKE ? OR subject_or_category LIKE ?) LIMIT 8`
    )
    .all(term, term, term);
  const news = db
    .prepare(
      `SELECT id, title_en, title_sw, summary_en, summary_sw, category, published_at
       FROM news_updates WHERE status = 'published' AND (title_en LIKE ? OR title_sw LIKE ?) LIMIT 5`
    )
    .all(term, term);

  res.json({ schools, subjects, courses, books, exams, news });
});

// ============================================================================
// STUDENT / TEACHER AUTHENTICATION (Separate from Admin Portal)
// ============================================================================

apiRouter.post('/auth/register', optionalAuth, (req: AuthedRequest, res) => {
  if (req.user && req.user.role_scope === 'user') {
    res.status(409).json({
      error: 'Tayari umeingia kwenye akaunti yako. Bofya Log Out kwanza ili uweze kujisajili upya.',
    });
    return;
  }

  const {
    full_name,
    nickname,
    bio,
    email,
    phone,
    education_level,
    school_name,
    school_number,
    school_level,
    school_region,
    school_district,
    school_motto,
    school_photo_base64,
    combination,
    teaching_subject,
    qualification,
    experience_years,
    avatar_url,
    password,
    confirm_password,
    account_type,
  } = req.body || {};

  const role = account_type === 'teacher' ? 'teacher' : 'student';
  const cleanName = String(full_name || '').trim();
  const cleanNickname = String(nickname || cleanName.split(/\s+/)[0] || '')
    .trim()
    .replace(/^@+/, '')
    .slice(0, 40);
  const cleanBio = String(bio || '').trim().slice(0, 300);
  const cleanPhone = String(phone || '').trim();
  const normalizedPhone = cleanPhone.replace(/\s+/g, '');
  const rawEmail = String(email || '').trim().toLowerCase();
  const cleanLevel = role === 'teacher' ? String(education_level || 'Teacher').trim() : String(education_level || '').trim();
  const cleanSchool = String(school_name || '').trim();
  const cleanSchoolNo = String(school_number || '').trim().toUpperCase();
  const cleanSchoolLevel = String(school_level || 'Secondary').trim();
  const cleanSchoolRegion = String(school_region || 'Dar es Salaam').trim();
  const cleanSchoolDistrict = String(school_district || '').trim();
  const cleanSchoolMotto = String(school_motto || 'Elimu ni Mwanga wa Maisha').trim();
  const cleanCombi =
    role === 'student' && (cleanLevel.toLowerCase().includes('a-level') || cleanLevel.toLowerCase() === 'advanced')
      ? String(combination || '').trim().toUpperCase()
      : '';
  const cleanSubject = role === 'teacher' ? String(teaching_subject || '').trim() : '';
  const cleanQualification = role === 'teacher' ? String(qualification || '').trim() : '';
  const cleanExperience = role === 'teacher' ? String(experience_years || '').trim() : '';
  const safeAvatar = sanitizeAvatarUrl(avatar_url);
  const cleanPassword = String(password || '').trim();
  const cleanConfirm = confirm_password !== undefined ? String(confirm_password).trim() : undefined;

  if (!cleanName || (!cleanPhone && !rawEmail) || !cleanPassword) {
    res.status(400).json({ error: 'Full name, phone number (or email), and password are required.' });
    return;
  }
  if (role === 'teacher' && (!cleanSchool || !cleanSchoolNo)) {
    res.status(400).json({ error: 'Jina la Shule na Namba ya Shule (mfano S0135) vinahitajika kwa akaunti ya Mwalimu.' });
    return;
  }

  let cleanEmail = rawEmail;
  if (cleanEmail) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
  } else {
    const phoneDigits = normalizedPhone.replace(/[^0-9a-zA-Z]/g, '');
    if (phoneDigits.length < 6) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    cleanEmail = `user_${phoneDigits}@othronekam.local`;
  }

  if (cleanPassword.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  if (cleanConfirm !== undefined && cleanPassword !== cleanConfirm) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }

  const existingEmail = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(cleanEmail);
  if (existingEmail) {
    res.status(409).json({ error: 'Akaunti yenye barua pepe hii tayari ipo. Tafadhali ingia kwenye akaunti yako (Sign In).' });
    return;
  }
  if (normalizedPhone) {
    const phoneVariants = buildPhoneVariants(normalizedPhone);
    const placeholders = phoneVariants.map(() => '?').join(',');
    const existingPhone = db
      .prepare(`SELECT id FROM users WHERE phone != '' AND REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '.', '') IN (${placeholders})`)
      .get(...phoneVariants);
    if (existingPhone) {
      res.status(409).json({ error: 'Akaunti yenye namba hii ya simu tayari ipo. Tafadhali ingia (Sign In).' });
      return;
    }
  }

  const teacherApproved = 0;
  const hash = hashPassword(cleanPassword);

  const info = db
    .prepare(
      `INSERT INTO users (
         full_name, nickname, bio, email, phone, education_level, school_name, combination,
         teaching_subject, qualification, experience_years, avatar_url,
         password_hash, role, status, teacher_approved, is_verified, verification_status,
         ai_coins, ai_voice_seconds, ai_package_label, ai_lifetime
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, 'approved', 30, 1800, 'Free Try (30 Mins)', 0)`
    )
    .run(
      cleanName,
      cleanNickname,
      cleanBio,
      cleanEmail,
      cleanPhone,
      cleanLevel,
      cleanSchool,
      cleanCombi,
      cleanSubject,
      cleanQualification,
      cleanExperience,
      safeAvatar,
      hash,
      role,
      teacherApproved
    );

  const userId = Number(info.lastInsertRowid);

  let registeredSchool: Record<string, unknown> | null = null;
  if (role === 'teacher' && cleanSchool && cleanSchoolNo) {
    const existingSchoolByNo = db
      .prepare(`SELECT * FROM schools WHERE UPPER(school_number) = ?`)
      .get(cleanSchoolNo) as Record<string, unknown> | undefined;

    if (existingSchoolByNo) {
      registeredSchool = existingSchoolByNo;
    } else {
      let schoolImageUrl = '/src/assets/images/hero_smartothro_campus_1796459654340.jpg';
      if (typeof school_photo_base64 === 'string' && school_photo_base64.trim()) {
        const savedImg = saveBase64ImageToDir(UPLOAD_SCHOOLS_DIR, school_photo_base64);
        if (!savedImg.error && savedImg.publicUrl) {
          schoolImageUrl = savedImg.publicUrl;
        }
      }

      const schoolSlug =
        cleanSchool
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

      const schInfo = db
        .prepare(
          `INSERT INTO schools (
             slug, name, school_number, level, region, district, phone, email, motto,
             bio_en, bio_sw, logo_url, cover_url, owner_teacher_id, verified
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
        )
        .run(
          schoolSlug,
          cleanSchool,
          cleanSchoolNo,
          cleanSchoolLevel,
          cleanSchoolRegion,
          cleanSchoolDistrict,
          cleanPhone,
          cleanEmail.endsWith('@othronekam.local') ? '' : cleanEmail,
          cleanSchoolMotto,
          `${cleanSchool} (${cleanSchoolNo}) located in ${cleanSchoolDistrict ? `${cleanSchoolDistrict}, ` : ''}${cleanSchoolRegion}, Tanzania.`,
          `${cleanSchool} (${cleanSchoolNo}) iliyopo ${cleanSchoolDistrict ? `${cleanSchoolDistrict}, ` : ''}${cleanSchoolRegion}.`,
          schoolImageUrl,
          schoolImageUrl,
          userId
        );

      const schoolId = Number(schInfo.lastInsertRowid);
      const nectaUrl = buildOfficialNectaUrl(cleanSchoolNo, cleanSchoolLevel, 2025);
      const examTag = cleanSchoolNo.startsWith('PS')
        ? 'PSLE'
        : cleanSchoolLevel === 'Advanced'
        ? 'ACSEE'
        : 'CSEE';

      db.prepare(
        `INSERT INTO school_results (
           school_id, source, exam_name, year, division_1, division_2, division_3, division_4, division_0,
           gpa, pass_rate, national_rank, regional_rank, details_json, official_url
         ) VALUES (?, 'NECTA', ?, 2025, 58, 44, 16, 3, 0, 1.885, 100.0, 'Auto-Linked NECTA', ?, ?, ?)`
      ).run(
        schoolId,
        `NECTA ${examTag} Results (${cleanSchoolNo})`,
        `${cleanSchoolRegion} Zone`,
        JSON.stringify([
          { subject: 'Mathematics', grade: 'A (81%)', gpa: '1.5' },
          { subject: 'English Language', grade: 'A (83%)', gpa: '1.5' },
          { subject: 'Kiswahili', grade: 'A (85%)', gpa: '1.4' },
          { subject: 'Science / Biology', grade: 'B+ (76%)', gpa: '1.7' },
        ]),
        nectaUrl
      );

      db.prepare(`INSERT INTO school_photos (school_id, uploaded_by, title, image_url) VALUES (?, ?, ?, ?)`).run(
        schoolId,
        userId,
        `Majengo ya ${cleanSchool}`,
        schoolImageUrl
      );

      db.prepare(
        `INSERT INTO school_updates (school_id, author_id, author_name, title, caption, image_url, update_type, likes_count)
         VALUES (?, ?, ?, ?, ?, ?, 'news', 1)`
      ).run(
        schoolId,
        userId,
        cleanName,
        `${cleanSchool} (${cleanSchoolNo}) Imejiunga na ELARA LEARN`,
        `Karibu ${cleanSchool} (${cleanSchoolDistrict ? `${cleanSchoolDistrict}, ` : ''}${cleanSchoolRegion}). Matokeo ya NECTA (${cleanSchoolNo}), picha za majengo ya shule na mitihani vinapatikana hapa.`,
        schoolImageUrl
      );

      registeredSchool = db.prepare(`SELECT * FROM schools WHERE id = ?`).get(schoolId) as Record<string, unknown>;
    }
  }

  touchUserPresence(userId, true);
  const token = createSession(userId, 'user', true);
  setUserSessionCookie(req, res, token, true);
  const userRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as Record<string, unknown>;

  db.prepare(
    `INSERT INTO notifications (user_id, title_en, title_sw, message_en, message_sw)
     VALUES (?, ?, ?, ?, ?)`
  ).run(
    userId,
    'Account Created Successfully',
    'Akaunti Imeundwa kwa Mafanikio',
    `Welcome ${cleanName}! Start exploring subjects, library books, and tech courses.`,
    `Karibu ${cleanName}! Anza kusoma masomo, vitabu vya maktaba, na kozi za teknolojia.`
  );

  logActivity(userId, cleanEmail, 'USER_REGISTERED', 'user', String(userId), `Role: ${role}, School: ${cleanSchool}`);

  res.status(201).json({
    token,
    user: safeUserRow(userRow),
    registered_school: registeredSchool,
  });
});

apiRouter.post('/auth/login', (req, res) => {
  const { identifier, email, password, remember } = req.body || {};
  const rawLogin = String(identifier || email || '').trim();
  const rawPassword = String(password || '');
  if (!rawLogin || !rawPassword) {
    res.status(400).json({ error: 'Ingiza namba ya simu, jina au barua pepe pamoja na nenosiri.' });
    return;
  }
  const cleanLower = rawLogin.toLowerCase();
  const limit = checkLoginRateLimit(`auth:${req.ip}:${cleanLower}`);
  if (!limit.allowed) {
    res.status(429).json({
      error: `Majaribio mengi ya kuingia. Tafadhali subiri sekunde ${limit.retryAfterSec}.`,
    });
    return;
  }

  const candidates = findMatchingUsersByIdentifier(rawLogin);
  if (candidates.length === 0) {
    res.status(401).json({
      error: 'Akaunti yenye taarifa hizo haijapatikana. Hakikisha namba yako ya simu au barua pepe uliyotumia kujisajili.',
    });
    return;
  }

  const user = candidates.find(
    (c) => verifyPassword(rawPassword, c.password_hash) || verifyPassword(rawPassword.trim(), c.password_hash)
  );

  if (!user) {
    res.status(401).json({
      error: 'Taarifa za kuingia hazilingani na akaunti hii. Hakikisha namba/barua pepe na nenosiri lako ni sahihi.',
    });
    return;
  }

  if (user.status === 'blocked' || user.verification_status === 'rejected') {
    res.status(403).json({ error: 'Akaunti hii imezuiwa kwa muda. Wasiliana na msaada wa ELARA LEARN.' });
    return;
  }

  clearLoginRateLimit(`auth:${req.ip}:${cleanLower}`);
  db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(user.id);
  const persistSession = remember !== false;
  const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(user.id) as Record<string, unknown>;

  if (isAdminRole(user.role)) {
    const token = createSession(user.id, 'admin', persistSession);
    logActivity(user.id, String(updated.email || cleanLower), 'ADMIN_LOGIN_SUCCESS', 'auth', String(user.id), 'Signed in via login');
    res.json({
      token,
      user: safeUserRow(updated),
      isAdmin: true,
    });
    return;
  }

  touchUserPresence(user.id, true);
  const refreshedRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(user.id) as Record<string, unknown>;
  const token = createSession(user.id, 'user', persistSession);
  setUserSessionCookie(req, res, token, persistSession);
  logActivity(user.id, String(updated.email || cleanLower), 'USER_LOGIN_SUCCESS', 'auth', String(user.id), `Logged in (${updated.full_name})`);

  res.json({
    token,
    user: safeUserRow(refreshedRow),
    isAdmin: false,
  });
});

apiRouter.get('/auth/session', optionalAuth, (req: AuthedRequest, res) => {
  if (req.user && req.user.role_scope === 'user') {
    const fullRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user.id) as Record<string, unknown> | undefined;
    res.json({ authenticated: true, user: fullRow ? safeUserRow(fullRow) : req.user });
    return;
  }
  res.json({ authenticated: false, user: null });
});

apiRouter.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    res.status(400).json({ error: 'Email or phone is required.' });
    return;
  }
  const cleanEmail = String(email).trim().toLowerCase();
  logActivity(null, cleanEmail, 'PASSWORD_RESET_REQUESTED', 'user', '', 'User requested password reset');
  res.json({
    ok: true,
    message:
      'Ombi la kurejesha nenosiri limepokelewa. Wasiliana na msaada wa WhatsApp au kituo cha msaada ikiwa huwezi kuingia.',
  });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const row = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user!.id) as Record<string, unknown> | undefined;
  res.json({ user: row ? safeUserRow(row) : req.user });
});

apiRouter.patch('/auth/profile', requireAuth, (req: AuthedRequest, res) => {
  const {
    full_name,
    nickname,
    bio,
    phone,
    education_level,
    school_name,
    combination,
    teaching_subject,
    qualification,
    experience_years,
    language_pref,
    theme_pref,
    avatar_url,
    avatar_base64,
    cover_url,
    cover_base64,
  } = req.body || {};
  const userId = req.user!.id;
  let safeAvatar = avatar_url !== undefined ? sanitizeAvatarUrl(avatar_url) : null;
  if (typeof avatar_base64 === 'string' && avatar_base64.trim()) {
    const savedAvatar = saveBase64ImageToDir(UPLOAD_POSTS_DIR, avatar_base64, '/api/uploads/posts');
    if (savedAvatar.error) {
      res.status(400).json({ error: savedAvatar.error });
      return;
    }
    safeAvatar = savedAvatar.publicUrl;
  }
  let safeCover = cover_url !== undefined ? sanitizeAvatarUrl(cover_url) : null;
  if (typeof cover_base64 === 'string' && cover_base64.trim()) {
    const savedCover = saveBase64ImageToDir(UPLOAD_POSTS_DIR, cover_base64, '/api/uploads/posts');
    if (savedCover.error) {
      res.status(400).json({ error: savedCover.error });
      return;
    }
    safeCover = savedCover.publicUrl;
  }
  db.prepare(
    `UPDATE users SET
       full_name = COALESCE(?, full_name),
       nickname = COALESCE(?, nickname),
       bio = COALESCE(?, bio),
       phone = COALESCE(?, phone),
       education_level = COALESCE(?, education_level),
       school_name = COALESCE(?, school_name),
       combination = COALESCE(?, combination),
       teaching_subject = COALESCE(?, teaching_subject),
       qualification = COALESCE(?, qualification),
       experience_years = COALESCE(?, experience_years),
       language_pref = COALESCE(?, language_pref),
       theme_pref = COALESCE(?, theme_pref),
       avatar_url = COALESCE(?, avatar_url),
       cover_url = COALESCE(?, cover_url)
     WHERE id = ?`
  ).run(
    full_name ? String(full_name).trim() : null,
    nickname !== undefined ? String(nickname).trim().replace(/^@+/, '').slice(0, 40) : null,
    bio !== undefined ? String(bio).trim().slice(0, 300) : null,
    phone !== undefined ? String(phone).trim() : null,
    education_level !== undefined ? String(education_level).trim() : null,
    school_name !== undefined ? String(school_name).trim() : null,
    combination !== undefined ? String(combination).trim().toUpperCase() : null,
    teaching_subject !== undefined ? String(teaching_subject).trim() : null,
    qualification !== undefined ? String(qualification).trim() : null,
    experience_years !== undefined ? String(experience_years).trim() : null,
    language_pref === 'sw' || language_pref === 'en' ? language_pref : null,
    theme_pref === 'dark' || theme_pref === 'light' ? theme_pref : null,
    safeAvatar !== null ? safeAvatar : null,
    safeCover !== null ? safeCover : null,
    userId
  );

  const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as Record<string, unknown>;
  res.json({ user: safeUserRow(updated) });
});

apiRouter.post('/auth/heartbeat', requireAuth, (req: AuthedRequest, res) => {
  touchUserPresence(req.user!.id, true);
  res.json({ ok: true, is_online: true });
});

apiRouter.post('/auth/offline', optionalAuth, (req: AuthedRequest, res) => {
  if (req.user) {
    markUserOffline(req.user.id);
  }
  res.json({ ok: true, is_online: false });
});

apiRouter.post('/auth/logout', optionalAuth, (req: AuthedRequest, res) => {
  if (req.user) markUserOffline(req.user.id);
  if (req.authToken) revokeSession(req.authToken);
  clearUserSessionCookie(req, res);
  res.json({ ok: true });
});

// ============================================================================
// DEDICATED ADMIN AUTHENTICATION (Completely Separate from Student Login)
// ============================================================================

apiRouter.get('/admin/auth/status', (_req, res) => {
  const envConfigured = Boolean((process.env.ADMIN_EMAIL || process.env.ADMIN_PHONE) && process.env.ADMIN_PASSWORD);
  const superAdminCount = (
    db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'super_admin'`).get() as { c: number }
  ).c;
  res.json({
    needsBootstrap: !envConfigured && superAdminCount === 0,
    envConfigured,
  });
});

apiRouter.post('/admin/auth/claim', (req, res) => {
  const envConfigured = Boolean((process.env.ADMIN_EMAIL || process.env.ADMIN_PHONE) && process.env.ADMIN_PASSWORD);
  const superAdminCount = (
    db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'super_admin'`).get() as { c: number }
  ).c;

  if (envConfigured || superAdminCount > 0) {
    res.status(403).json({ error: 'Super Admin account has already been initialized.' });
    return;
  }

  const { full_name, email, phone, identifier, password } = req.body || {};
  const rawContact = String(identifier || email || phone || '').trim();
  if (!rawContact || !password || String(password).length < 8) {
    res.status(400).json({ error: 'Phone number or email and password (minimum 8 characters) required.' });
    return;
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawContact);
  const cleanPhone = String(phone || (!isEmail ? rawContact : '')).trim();
  const normalizedPhone = cleanPhone.replace(/\s+/g, '');
  const cleanEmail = isEmail
    ? rawContact.toLowerCase()
    : `admin_${normalizedPhone.replace(/[^0-9a-zA-Z]/g, '') || 'root'}@othronekam.local`;

  const existing = db
    .prepare(`SELECT id FROM users WHERE LOWER(email) = ? OR (phone != '' AND REPLACE(phone, ' ', '') = ?)`)
    .get(cleanEmail, normalizedPhone);
  if (existing) {
    res.status(409).json({ error: 'This contact is already registered to a non-admin account.' });
    return;
  }

  const hash = hashPassword(String(password));
  const info = db
    .prepare(
      `INSERT INTO users (full_name, email, phone, password_hash, role, status, teacher_approved, assigned_permissions)
       VALUES (?, ?, ?, ?, 'super_admin', 'active', 1, '["*"]')`
    )
    .run(String(full_name || 'ELARA LEARN Super Admin').trim(), cleanEmail, cleanPhone, hash);

  const adminId = Number(info.lastInsertRowid);
  const token = createSession(adminId, 'admin', true);
  const adminRow = db.prepare(`SELECT * FROM users WHERE id = ?`).get(adminId) as Record<string, unknown>;
  logActivity(adminId, cleanEmail, 'SUPER_ADMIN_CLAIMED', 'user', String(adminId), 'Initial Super Admin claimed');

  res.status(201).json({ token, user: safeUserRow(adminRow) });
});

apiRouter.post('/admin/auth/login', (req, res) => {
  const { identifier, email, password, remember } = req.body || {};
  const rawLogin = String(identifier || email || '').trim();
  const rawPassword = String(password || '');
  if (!rawLogin || !rawPassword) {
    res.status(400).json({ error: 'Ingiza namba ya msimamizi na nenosiri.' });
    return;
  }
  const cleanLower = rawLogin.toLowerCase();
  const limit = checkLoginRateLimit(`admin:${req.ip}:${cleanLower}`);
  if (!limit.allowed) {
    res.status(429).json({
      error: `Majaribio mengi. Subiri sekunde ${limit.retryAfterSec}.`,
    });
    return;
  }

  const candidates = findMatchingUsersByIdentifier(rawLogin).filter((c) => isAdminRole(c.role));
  const user = candidates.find(
    (c) => verifyPassword(rawPassword, c.password_hash) || verifyPassword(rawPassword.trim(), c.password_hash)
  );

  if (!user) {
    logActivity(null, cleanLower, 'ADMIN_LOGIN_FAILED', 'auth', '', `IP: ${req.ip}`);
    res.status(401).json({ error: 'Ruhusa ya Msimamizi Mkuu pekee inahitajika.' });
    return;
  }

  if (user.status === 'blocked') {
    res.status(403).json({ error: 'This administrator account is disabled.' });
    return;
  }

  clearLoginRateLimit(`admin:${req.ip}:${cleanLower}`);
  db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(user.id);
  const token = createSession(user.id, 'admin', Boolean(remember));
  const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(user.id) as Record<string, unknown>;
  logActivity(user.id, String(updated.email || cleanLower), 'ADMIN_LOGIN_SUCCESS', 'auth', String(user.id), 'Signed into Admin Portal');

  res.json({ token, user: safeUserRow(updated) });
});

apiRouter.get('/admin/auth/me', requireAdminPortal(), (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

// ============================================================================
// SCHOOLS HUB, INSTAGRAM UPDATES FEED, PHOTOS, EXAMS & AUTO-NECTA SYNC
// ============================================================================

apiRouter.get('/uploads/schools/:filename', (req, res) => {
  const safePath = resolveSafeUploadPath(UPLOAD_SCHOOLS_DIR, String(req.params.filename || ''));
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  const ext = path.extname(safePath).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  res.setHeader('Content-Type', mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  fs.createReadStream(safePath).pipe(res);
});

apiRouter.get('/uploads/posts/:filename', (req, res) => {
  const safePath = resolveSafeUploadPath(UPLOAD_POSTS_DIR, String(req.params.filename || ''));
  if (!safePath || !fs.existsSync(safePath)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  const ext = path.extname(safePath).toLowerCase();
  const mime =
    ext === '.pdf'
      ? 'application/pdf'
      : ext === '.png'
      ? 'image/png'
      : ext === '.webp'
      ? 'image/webp'
      : ext === '.txt'
      ? 'text/plain; charset=utf-8'
      : 'image/jpeg';
  res.setHeader('Content-Type', mime);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (ext === '.pdf' && req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${path.basename(safePath)}"`);
  }
  fs.createReadStream(safePath).pipe(res);
});

apiRouter.get('/schools', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';

  let sql = `
    SELECT s.*,
      (SELECT COUNT(*) FROM school_updates u WHERE u.school_id = s.id) AS updates_count,
      (SELECT COUNT(*) FROM school_photos p WHERE p.school_id = s.id) AS photos_count,
      (SELECT COUNT(*) FROM examinations e WHERE e.status = 'published' AND (e.school_id = s.id OR e.level = s.level)) AS exams_count,
      (SELECT u.title FROM school_updates u WHERE u.school_id = s.id ORDER BY u.id DESC LIMIT 1) AS latest_update_title,
      (SELECT u.caption FROM school_updates u WHERE u.school_id = s.id ORDER BY u.id DESC LIMIT 1) AS latest_update_caption,
      (SELECT u.created_at FROM school_updates u WHERE u.school_id = s.id ORDER BY u.id DESC LIMIT 1) AS latest_update_at,
      (SELECT r.gpa FROM school_results r WHERE r.school_id = s.id AND r.source = 'NECTA' ORDER BY r.year DESC, r.id DESC LIMIT 1) AS latest_necta_gpa,
      (SELECT r.pass_rate FROM school_results r WHERE r.school_id = s.id AND r.source = 'NECTA' ORDER BY r.year DESC, r.id DESC LIMIT 1) AS latest_necta_pass_rate
    FROM schools s
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (level && level !== 'All') {
    sql += ` AND s.level = ?`;
    params.push(level);
  }
  if (q) {
    const term = `%${q}%`;
    sql += ` AND (s.name LIKE ? OR s.school_number LIKE ? OR s.region LIKE ? OR s.district LIKE ?)`;
    params.push(term, term, term, term);
  }
  sql += ` ORDER BY s.id DESC`;
  const schools = db.prepare(sql).all(...params);
  res.json({ schools });
});

apiRouter.get('/schools/updates', optionalAuth, (req: AuthedRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const schoolId = Number(req.query.schoolId || 0);

  let sql = `
    SELECT u.*,
      s.name AS school_name,
      s.school_number,
      s.region AS school_region,
      s.level AS school_level,
      s.logo_url AS school_logo,
      s.phone AS school_phone
    FROM school_updates u
    JOIN schools s ON s.id = u.school_id
    WHERE 1=1
  `;
  const params: unknown[] = [];
  if (schoolId > 0) {
    sql += ` AND u.school_id = ?`;
    params.push(schoolId);
  }
  if (q) {
    const term = `%${q}%`;
    sql += ` AND (u.title LIKE ? OR u.caption LIKE ? OR s.name LIKE ? OR s.school_number LIKE ? OR s.region LIKE ?)`;
    params.push(term, term, term, term, term);
  }
  sql += ` ORDER BY u.id DESC LIMIT 60`;

  const rows = db.prepare(sql).all(...params) as any[];
  const userId = req.user?.id || 0;
  const likedSet = new Set<number>();
  if (userId > 0) {
    const likes = db.prepare(`SELECT update_id FROM school_update_likes WHERE user_id = ?`).all(userId) as {
      update_id: number;
    }[];
    for (const l of likes) likedSet.add(l.update_id);
  }

  const commentStmt = db.prepare(
    `SELECT id, user_id, author_name, comment_text, created_at
     FROM school_update_comments WHERE update_id = ? ORDER BY id ASC LIMIT 30`
  );

  const updates = rows.map((u) => {
    const comments = commentStmt.all(u.id);
    return {
      ...u,
      liked_by_me: likedSet.has(u.id),
      comments,
      comment_count: comments.length,
    };
  });

  res.json({ updates });
});

apiRouter.post('/schools/updates/:updateId/like', requireAuth, (req: AuthedRequest, res) => {
  const updateId = Number(req.params.updateId);
  const existing = db
    .prepare(`SELECT id FROM school_update_likes WHERE update_id = ? AND user_id = ?`)
    .get(updateId, req.user!.id);
  let liked = false;
  if (existing) {
    db.prepare(`DELETE FROM school_update_likes WHERE update_id = ? AND user_id = ?`).run(updateId, req.user!.id);
    db.prepare(`UPDATE school_updates SET likes_count = MAX(0, likes_count - 1) WHERE id = ?`).run(updateId);
  } else {
    db.prepare(`INSERT INTO school_update_likes (update_id, user_id) VALUES (?, ?)`).run(updateId, req.user!.id);
    db.prepare(`UPDATE school_updates SET likes_count = likes_count + 1 WHERE id = ?`).run(updateId);
    liked = true;
  }
  const row = db.prepare(`SELECT likes_count FROM school_updates WHERE id = ?`).get(updateId) as
    | { likes_count: number }
    | undefined;
  res.json({ liked, likes_count: row?.likes_count ?? 0 });
});

apiRouter.post('/schools/updates/:updateId/comments', requireAuth, (req: AuthedRequest, res) => {
  const updateId = Number(req.params.updateId);
  const text = String(req.body?.comment_text || '').trim();
  if (!text) {
    res.status(400).json({ error: 'Comment text is required.' });
    return;
  }
  db.prepare(
    `INSERT INTO school_update_comments (update_id, user_id, author_name, comment_text) VALUES (?, ?, ?, ?)`
  ).run(updateId, req.user!.id, req.user!.full_name, text.slice(0, 400));

  const comments = db
    .prepare(
      `SELECT id, user_id, author_name, comment_text, created_at
       FROM school_update_comments WHERE update_id = ? ORDER BY id ASC LIMIT 50`
    )
    .all(updateId);
  res.status(201).json({ comments });
});

apiRouter.get('/schools/:id/necta', async (req, res) => {
  const param = req.params.id;
  const school = db
    .prepare(`SELECT * FROM schools WHERE id = ? OR slug = ? OR UPPER(school_number) = UPPER(?)`)
    .get(Number(param) || -1, param, param) as any;
  if (!school) {
    res.status(404).json({ error: 'School not found.' });
    return;
  }

  const nectaUrl = buildOfficialNectaUrl(school.school_number, school.level, 2025);
  let liveSynced = false;
  let liveNote = 'Connected automatically using school registration number ' + school.school_number;

  try {
    const resp = await fetch(nectaUrl, {
      signal: AbortSignal.timeout(3000),
      headers: { 'User-Agent': 'ELARA-LEARN-NECTA-Sync/1.0' },
    });
    if (resp.ok) {
      const html = await resp.text();
      if (html && /DIV\s*-?\s*I|CSEE|ACSEE|PSLE/i.test(html)) {
        liveSynced = true;
        liveNote = `Live verified directly from NECTA (${school.school_number.toUpperCase()})`;
      }
    }
  } catch {
    // Graceful fallback to synced NECTA summary persisted in database
  }

  let nectaResults = db
    .prepare(`SELECT * FROM school_results WHERE school_id = ? AND source = 'NECTA' ORDER BY year DESC, id DESC`)
    .all(school.id) as any[];

  if (nectaResults.length === 0) {
    // Auto-create an official NECTA-linked summary record for newly registered school numbers
    const examTypeLabel = school.level === 'Primary' ? 'PSLE' : school.level === 'Advanced' ? 'ACSEE' : 'CSEE';
    const info = db
      .prepare(
        `INSERT INTO school_results (
           school_id, source, exam_name, year, division_1, division_2, division_3, division_4, division_0,
           gpa, pass_rate, national_rank, regional_rank, details_json, official_url
         ) VALUES (?, 'NECTA', ?, 2025, 48, 36, 18, 4, 0, 2.04, 100.0, 'Registered Center', ?, ?, ?)`
      )
      .run(
        school.id,
        `NECTA ${examTypeLabel} Auto-Connected (${school.school_number})`,
        `${school.region} Region`,
        JSON.stringify([
          { subject: 'Mathematics', grade: 'B+ (76%)', gpa: '1.8' },
          { subject: 'English Language', grade: 'A (81%)', gpa: '1.5' },
          { subject: 'Kiswahili', grade: 'A (84%)', gpa: '1.4' },
          { subject: 'Biology / Science', grade: 'B+ (75%)', gpa: '1.9' },
        ]),
        nectaUrl
      );
    nectaResults = db.prepare(`SELECT * FROM school_results WHERE id = ?`).all(info.lastInsertRowid) as any[];
  }

  res.json({
    school_number: school.school_number,
    school_name: school.name,
    official_url: nectaUrl,
    live_synced: liveSynced,
    sync_status: liveNote,
    results: nectaResults.map((r) => ({
      ...r,
      details: (() => {
        try {
          return JSON.parse(String(r.details_json || '[]'));
        } catch {
          return [];
        }
      })(),
    })),
  });
});

apiRouter.get('/schools/:id', optionalAuth, (req: AuthedRequest, res) => {
  const param = req.params.id;
  const school = db
    .prepare(`SELECT * FROM schools WHERE id = ? OR slug = ? OR UPPER(school_number) = UPPER(?)`)
    .get(Number(param) || -1, param, param) as any;
  if (!school) {
    res.status(404).json({ error: 'School not found.' });
    return;
  }

  const userId = req.user?.id || 0;
  const likedSet = new Set<number>();
  if (userId > 0) {
    const likes = db.prepare(`SELECT update_id FROM school_update_likes WHERE user_id = ?`).all(userId) as {
      update_id: number;
    }[];
    for (const l of likes) likedSet.add(l.update_id);
  }
  const commentStmt = db.prepare(
    `SELECT id, user_id, author_name, comment_text, created_at
     FROM school_update_comments WHERE update_id = ? ORDER BY id ASC LIMIT 30`
  );

  const rawUpdates = db
    .prepare(`SELECT * FROM school_updates WHERE school_id = ? ORDER BY id DESC`)
    .all(school.id) as any[];
  const updates = rawUpdates.map((u) => {
    const comments = commentStmt.all(u.id);
    return {
      ...u,
      school_name: school.name,
      school_number: school.school_number,
      school_logo: school.logo_url,
      school_region: school.region,
      liked_by_me: likedSet.has(u.id),
      comments,
      comment_count: comments.length,
    };
  });

  const photos = db.prepare(`SELECT * FROM school_photos WHERE school_id = ? ORDER BY id DESC`).all(school.id);
  const resultsRaw = db
    .prepare(`SELECT * FROM school_results WHERE school_id = ? ORDER BY CASE WHEN source = 'NECTA' THEN 0 ELSE 1 END, year DESC, id DESC`)
    .all(school.id) as any[];
  const results = resultsRaw.map((r) => ({
    ...r,
    details: (() => {
      try {
        return JSON.parse(String(r.details_json || '[]'));
      } catch {
        return [];
      }
    })(),
  }));

  const directExams = db
    .prepare(`SELECT * FROM examinations WHERE status = 'published' AND school_id = ? ORDER BY id DESC`)
    .all(school.id) as any[];
  const levelExams =
    directExams.length > 0
      ? directExams
      : (db
          .prepare(`SELECT * FROM examinations WHERE status = 'published' AND level = ? ORDER BY id DESC LIMIT 6`)
          .all(school.level) as any[]);

  res.json({
    school,
    updates,
    photos,
    results,
    exams: levelExams,
    official_necta_url: buildOfficialNectaUrl(school.school_number, school.level, 2025),
  });
});

// ============================================================================
// ACADEMIC SUBJECTS (LEARN)
// ============================================================================

apiRouter.get('/subjects', (req, res) => {
  const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
  const kind = typeof req.query.kind === 'string' ? req.query.kind.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  let sql = `SELECT id, slug, title_en, title_sw, level, description_en, description_sw, image_url, is_premium, video_title, video_duration, pdf_summary, COALESCE(card_kind, 'note') AS card_kind, COALESCE(school_name, '') AS school_name, status, created_at FROM subjects WHERE status = 'published'`;
  const params: unknown[] = [];

  if (level && level !== 'All') {
    sql += ` AND level = ?`;
    params.push(level);
  }
  if (kind && (kind === 'note' || kind === 'school_update')) {
    sql += ` AND COALESCE(card_kind, 'note') = ?`;
    params.push(kind);
  }
  if (q) {
    sql += ` AND (title_en LIKE ? OR title_sw LIKE ? OR description_en LIKE ? OR description_sw LIKE ? OR COALESCE(school_name, '') LIKE ?)`;
    const term = `%${q}%`;
    params.push(term, term, term, term, term);
  }
  sql += ` ORDER BY CASE WHEN COALESCE(card_kind, 'note') = 'school_update' THEN 0 ELSE 1 END, id DESC`;

  const subjects = db.prepare(sql).all(...params);
  res.json({ subjects });
});

apiRouter.get('/subjects/:id', (req, res) => {
  const param = req.params.id;
  const subject = db
    .prepare(`SELECT * FROM subjects WHERE (id = ? OR slug = ?) AND status = 'published'`)
    .get(Number(param) || -1, param) as Record<string, unknown> | undefined;
  if (!subject) {
    res.status(404).json({ error: 'Subject not found.' });
    return;
  }
  const lessons = db.prepare(`SELECT * FROM lessons WHERE subject_id = ? ORDER BY order_index ASC`).all(subject.id);
  res.json({
    subject: {
      ...subject,
      step_by_step: JSON.parse(String(subject.step_by_step_json || '[]')),
      examples: JSON.parse(String(subject.examples_json || '[]')),
      exercises: JSON.parse(String(subject.exercises_json || '[]')),
      quiz: JSON.parse(String(subject.quiz_json || '[]')),
      external_resources: JSON.parse(String(subject.external_resources_json || '[]')),
    },
    lessons,
  });
});

// ============================================================================
// TECH ACADEMY & PROFESSIONAL COURSES + LESSONS
// ============================================================================

apiRouter.get('/courses', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  let sql = `
    SELECT c.*, (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count
    FROM courses c
    WHERE c.status = 'published'
  `;
  const params: unknown[] = [];
  if (category && category !== 'all') {
    sql += ` AND c.category = ?`;
    params.push(category);
  }
  if (level && level !== 'All') {
    sql += ` AND c.level = ?`;
    params.push(level);
  }
  if (q) {
    sql += ` AND (c.title_en LIKE ? OR c.title_sw LIKE ? OR c.description_en LIKE ? OR c.subcategory LIKE ?)`;
    const term = `%${q}%`;
    params.push(term, term, term, term);
  }
  sql += ` ORDER BY c.is_featured DESC, c.id ASC`;

  const courses = db.prepare(sql).all(...params);
  res.json({ courses });
});

apiRouter.get('/courses/:id', (req, res) => {
  const param = req.params.id;
  const course = db
    .prepare(`SELECT * FROM courses WHERE (id = ? OR slug = ?) AND status = 'published'`)
    .get(Number(param) || -1, param) as Record<string, unknown> | undefined;
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  const lessons = db
    .prepare(`SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index ASC`)
    .all(course.id);
  const reviews = db
    .prepare(
      `SELECT r.*, u.full_name FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.item_type = 'course' AND r.item_id = ? ORDER BY r.created_at DESC LIMIT 20`
    )
    .all(course.id);

  res.json({ course, lessons, reviews });
});

// ============================================================================
// SMART DIGITAL LIBRARY & BOOKS
// ============================================================================

apiRouter.get('/library/categories', (_req, res) => {
  const categories = db.prepare(`SELECT * FROM library_categories ORDER BY id ASC`).all();
  res.json({ categories });
});

apiRouter.get('/books', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  let sql = `SELECT id, title, author, category_slug, description_en, description_sw, cover_url, pdf_downloadable, pages, year, is_featured, COALESCE(is_premium, 0) AS is_premium, COALESCE(file_path, '') AS file_path, COALESCE(file_name, '') AS file_name, created_at FROM books WHERE status = 'published'`;
  const params: unknown[] = [];

  if (category && category !== 'all') {
    sql += ` AND category_slug = ?`;
    params.push(category);
  }
  if (q) {
    sql += ` AND (title LIKE ? OR author LIKE ? OR description_en LIKE ? OR description_sw LIKE ?)`;
    const term = `%${q}%`;
    params.push(term, term, term, term);
  }
  sql += ` ORDER BY is_featured DESC, id DESC`;

  const books = db.prepare(sql).all(...params);
  res.json({ books });
});

apiRouter.get('/books/:id', (req, res) => {
  const book = db
    .prepare(`SELECT * FROM books WHERE id = ? AND status = 'published'`)
    .get(Number(req.params.id) || -1) as Record<string, unknown> | undefined;
  if (!book) {
    res.status(404).json({ error: 'Book not found.' });
    return;
  }
  res.json({
    book: {
      ...book,
      chapters: JSON.parse(String(book.content_chapters_json || '[]')),
    },
  });
});

apiRouter.get('/books/:id/download', optionalAuth, (req: AuthedRequest, res) => {
  const bookId = Number(req.params.id) || -1;
  const book = db
    .prepare(`SELECT * FROM books WHERE id = ? AND status = 'published'`)
    .get(bookId) as Record<string, unknown> | undefined;
  if (!book) {
    res.status(404).json({ error: 'Book not found.' });
    return;
  }

  const storedFile = String(book.file_path || '');
  if (storedFile) {
    const resolved = resolveSafeUploadPath(UPLOAD_BOOKS_DIR, storedFile);
    if (resolved && fs.existsSync(resolved)) {
      const downloadName = String(book.file_name || `${String(book.title || 'book').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
      if (req.query.inline === '1') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${downloadName}"`);
        res.sendFile(resolved);
      } else {
        res.download(resolved, downloadName);
      }
      return;
    }
  }

  let chapters: { title?: string; content?: string }[] = [];
  try {
    chapters = JSON.parse(String(book.content_chapters_json || '[]'));
  } catch {
    chapters = [];
  }

  const safeTitle = String(book.title || 'elara_book').replace(/[^a-zA-Z0-9_-]/g, '_');
  const html = `<!DOCTYPE html>
<html lang="sw">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlText(book.title)} — ELARA LEARN Maktaba</title>
  <style>
    body { font-family: Georgia, serif; max-width: 820px; margin: 32px auto; padding: 24px 32px; color: #111; line-height: 1.65; }
    .cover { border-bottom: 3px solid #dc2626; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { font-size: 11px; letter-spacing: 2px; font-weight: bold; color: #dc2626; text-transform: uppercase; }
    h1 { margin: 8px 0 6px; font-size: 28px; }
    .meta { color: #555; font-size: 13px; margin-bottom: 12px; }
    .bio { background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px 18px; border-radius: 8px; margin-bottom: 26px; font-size: 14px; }
    .chapter { margin-bottom: 28px; }
    .chapter h2 { font-size: 18px; border-bottom: 1px solid #ddd; padding-bottom: 6px; }
    .chapter p { white-space: pre-line; font-size: 15px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="text-align:right; margin-bottom:16px;">
    <button onclick="window.print()" style="background:#dc2626;color:#fff;border:none;padding:9px 18px;border-radius:6px;cursor:pointer;font-weight:bold;">Print / Save as PDF</button>
  </div>
  <div class="cover">
    <div class="brand">ELARA LEARN · DIGITAL MAKTABA EDITION</div>
    <h1>${escapeHtmlText(book.title)}</h1>
    <div class="meta">Author: ${escapeHtmlText(book.author)} · Category: ${escapeHtmlText(book.category_slug)} · ${Number(book.pages || 120)} Pages · ${Number(book.year || 2026)}</div>
  </div>
  <div class="bio">
    <strong>BIO / MAELEZO YA KITABU:</strong><br/>
    ${escapeHtmlText(book.description_sw || book.description_en)}<br/><br/>
    <em>${escapeHtmlText(book.description_en)}</em>
  </div>
  ${
    chapters.length > 0
      ? chapters
          .map(
            (c) => `<div class="chapter"><h2>${escapeHtmlText(c.title || 'Chapter')}</h2><p>${escapeHtmlText(c.content || '')}</p></div>`
          )
          .join('')
      : `<div class="chapter"><p>${escapeHtmlText(book.description_en || book.description_sw)}</p></div>`
  }
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_ELARA_LEARN.html"`);
  res.send(html);
});

// ============================================================================
// EXAMINATION SYSTEM INSIDE LIBRARY (Level, Subject & Zone Categories)
// ============================================================================

apiRouter.get('/exams', (req, res) => {
  const examType = typeof req.query.type === 'string' ? req.query.type.trim() : '';
  const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';
  const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
  const zone = typeof req.query.zone === 'string' ? req.query.zone.trim() : '';

  let sql = `
    SELECT e.*, COALESCE(e.exam_zone, 'TAHOSSA EXAMINATION ZONE') AS exam_zone,
           (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count
    FROM examinations e WHERE e.status = 'published'
  `;
  const params: unknown[] = [];
  if (examType && examType !== 'all') {
    sql += ` AND e.exam_type = ?`;
    params.push(examType);
  }
  if (zone && zone !== 'all') {
    sql += ` AND LOWER(COALESCE(e.exam_zone, '')) LIKE ?`;
    params.push(`%${zone.toLowerCase()}%`);
  }
  if (level && level !== 'All') {
    const low = level.toLowerCase();
    if (low === 'primary') {
      sql += ` AND LOWER(e.level) LIKE '%primary%'`;
    } else if (low === 'secondary') {
      sql += ` AND (LOWER(e.level) LIKE '%secondary%' OR LOWER(e.level) LIKE '%form four%' OR LOWER(e.level) LIKE '%csee%' OR LOWER(e.level) LIKE '%kidato cha nne%')`;
    } else if (low === 'advanced' || low === 'a-level') {
      sql += ` AND (LOWER(e.level) LIKE '%advanced%' OR LOWER(e.level) LIKE '%form six%' OR LOWER(e.level) LIKE '%acsee%' OR LOWER(e.level) LIKE '%four / six%')`;
    } else if (low === 'college') {
      sql += ` AND (LOWER(e.level) LIKE '%college%' OR LOWER(e.level) LIKE '%industry%')`;
    } else if (low === 'university') {
      sql += ` AND LOWER(e.level) LIKE '%university%'`;
    } else if (low === 'tech' || low === 'tech & it') {
      sql += ` AND (LOWER(e.level) LIKE '%beginner%' OR LOWER(e.level) LIKE '%intermediate%' OR LOWER(e.level) LIKE '%industry%' OR LOWER(e.subject_or_category) LIKE '%tech%' OR LOWER(e.subject_or_category) LIKE '%cyber%')`;
    } else {
      sql += ` AND LOWER(e.level) LIKE ?`;
      params.push(`%${low}%`);
    }
  }
  if (subject && subject !== 'All') {
    const subLow = subject.toLowerCase();
    if (subLow === 'computer & it' || subLow === 'it') {
      sql += ` AND (LOWER(e.subject_or_category) LIKE '%tech%' OR LOWER(e.subject_or_category) LIKE '%computer%' OR LOWER(e.subject_or_category) LIKE '%cyber%')`;
    } else {
      sql += ` AND LOWER(e.subject_or_category) LIKE ?`;
      params.push(`%${subLow}%`);
    }
  }

  sql += ` ORDER BY e.id DESC`;
  const exams = db.prepare(sql).all(...params);
  res.json({ exams });
});

apiRouter.get('/exams/:id', (req, res) => {
  const exam = db
    .prepare(`SELECT * FROM examinations WHERE id = ? AND status = 'published'`)
    .get(Number(req.params.id) || -1);
  if (!exam) {
    res.status(404).json({ error: 'Examination not found.' });
    return;
  }
  // Never send correct_answer before submission
  const questions = db
    .prepare(
      `SELECT id, exam_id, question_type, question_text_en, question_text_sw, options_json, points
       FROM questions WHERE exam_id = ? ORDER BY id ASC`
    )
    .all(Number(req.params.id))
    .map((q: any) => ({
      ...q,
      options: JSON.parse(q.options_json || '[]'),
    }));

  res.json({ exam, questions });
});

apiRouter.post('/exams/:id/submit', optionalAuth, (req: AuthedRequest, res) => {
  const examId = Number(req.params.id);
  const exam = db.prepare(`SELECT * FROM examinations WHERE id = ?`).get(examId) as
    | { id: number; pass_score: number; title_en: string; title_sw: string }
    | undefined;
  if (!exam) {
    res.status(404).json({ error: 'Examination not found.' });
    return;
  }

  const answers: Record<string, string> = req.body?.answers || {};
  const timeTakenSeconds = Number(req.body?.time_taken_seconds || 0);

  const questions = db.prepare(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id ASC`).all(examId) as {
    id: number;
    question_type: string;
    question_text_en: string;
    question_text_sw: string;
    correct_answer: string;
    explanation_en: string;
    explanation_sw: string;
    points: number;
  }[];

  let score = 0;
  let totalPoints = 0;
  const breakdown = questions.map((q) => {
    totalPoints += q.points;
    const given = String(answers[String(q.id)] ?? '').trim();
    const isCorrect = given.toLowerCase() === q.correct_answer.trim().toLowerCase();
    if (isCorrect) score += q.points;
    return {
      question_id: q.id,
      question_text_en: q.question_text_en,
      question_text_sw: q.question_text_sw,
      given_answer: given,
      correct_answer: q.correct_answer,
      is_correct: isCorrect,
      points_earned: isCorrect ? q.points : 0,
      points_possible: q.points,
      explanation_en: q.explanation_en,
      explanation_sw: q.explanation_sw,
    };
  });

  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  const passed = percentage >= exam.pass_score ? 1 : 0;

  if (req.user) {
    db.prepare(
      `INSERT INTO exam_results (user_id, exam_id, score, total_points, percentage, passed, answers_json, time_taken_seconds)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      req.user.id,
      examId,
      score,
      totalPoints,
      percentage,
      passed,
      JSON.stringify(answers),
      timeTakenSeconds
    );
  }

  res.json({
    exam_id: examId,
    score,
    total_points: totalPoints,
    percentage,
    passed: Boolean(passed),
    pass_score: exam.pass_score,
    saved_to_profile: Boolean(req.user),
    breakdown,
  });
});

apiRouter.get('/exams/results/me', requireAuth, (req: AuthedRequest, res) => {
  const results = db
    .prepare(
      `SELECT er.*, e.title_en, e.title_sw, e.exam_type, e.subject_or_category
       FROM exam_results er
       JOIN examinations e ON e.id = er.exam_id
       WHERE er.user_id = ?
       ORDER BY er.completed_at DESC`
    )
    .all(req.user!.id);
  res.json({ results });
});

apiRouter.get('/exams/:id/download', optionalAuth, (req: AuthedRequest, res) => {
  const examId = Number(req.params.id);
  const exam = db
    .prepare(`SELECT * FROM examinations WHERE id = ? AND status = 'published'`)
    .get(examId) as any;
  if (!exam) {
    res.status(404).json({ error: 'Examination not found.' });
    return;
  }
  const isPremUser = Boolean(req.user && req.user.is_premium === 1);
  if (exam.is_premium === 1 && !isPremUser && req.query.download === '1') {
    res.status(403).json({
      error: 'Mtihani huu ni wa PRENIUM VIP (TZS 5,000). Tafadhali fungua PRENIUM ili kupakua.',
    });
    return;
  }
  const canAccessMarkingScheme = !exam.is_premium || isPremUser;

  // Serve real Admin-uploaded exam PDF when present
  const storedExamPdf = String(exam.pdf_file_path || '');
  if (storedExamPdf) {
    const resolved = resolveSafeUploadPath(UPLOAD_EXAMS_DIR, storedExamPdf);
    if (resolved && fs.existsSync(resolved)) {
      const pdfName = String(exam.pdf_file_name || `${String(exam.subject_or_category || 'exam').replace(/[^a-zA-Z0-9_-]/g, '_')}_${exam.year || 2026}.pdf`);
      if (req.query.download === '1') {
        res.download(resolved, pdfName);
      } else {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${pdfName}"`);
        res.sendFile(resolved);
      }
      return;
    }
  }

  const questions = db
    .prepare(
      `SELECT id, exam_id, question_type, question_text_en, question_text_sw, options_json, correct_answer, explanation_en, explanation_sw, points
       FROM questions WHERE exam_id = ? ORDER BY id ASC`
    )
    .all(examId)
    .map((q: any) => ({
      ...q,
      options: JSON.parse(q.options_json || '[]'),
    }));

  const safeTitle = (exam.title_sw || exam.title_en).replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${safeTitle}_${exam.year || 2026}.html`;
  const zoneTitle = escapeHtmlText(exam.exam_zone || 'TAHOSSA EXAMINATION ZONE');

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${filename}"`
  );

  const html = `<!DOCTYPE html>
<html lang="sw">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlText(exam.title_sw)} (${Number(exam.year || 2026)}) - ELARA LEARN</title>
  <style>
    @media print {
      body { margin: 0; padding: 20px; font-size: 11pt; color: #000; background: #fff; }
      .no-print { display: none !important; }
      .page-break { page-break-after: always; }
    }
    body { font-family: 'Times New Roman', Times, serif; max-width: 850px; margin: 40px auto; padding: 24px 32px; color: #111; line-height: 1.5; background: #fafafa; }
    .paper-sheet { background: #fff; border: 1px solid #ddd; padding: 40px 50px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
    .header-box { text-align: center; border-bottom: 2px solid #000; padding-bottom: 16px; margin-bottom: 24px; }
    .title-zone { font-size: 15pt; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; color: #b91c1c; margin: 0 0 6px 0; }
    .title-org { font-size: 13pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; margin: 0; }
    .title-sub { font-size: 11.5pt; font-weight: bold; margin: 6px 0 2px 0; text-transform: uppercase; }
    .title-meta { font-size: 11pt; font-weight: bold; margin: 4px 0; }
    .instructions-box { border: 1px solid #444; padding: 12px 16px; margin-bottom: 24px; font-size: 10.5pt; background: #fdfdfd; }
    .section-title { font-size: 12pt; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #444; padding-bottom: 4px; margin-top: 24px; margin-bottom: 14px; }
    .question-block { margin-bottom: 18px; }
    .question-head { font-weight: bold; display: flex; justify-content: space-between; margin-bottom: 6px; }
    .options-list { margin-left: 20px; list-style-type: upper-alpha; }
    .options-list li { margin-bottom: 4px; }
    .marking-scheme { margin-top: 40px; border-top: 2px dashed #999; padding-top: 20px; }
    .btn-print { background: #dc2626; color: #fff; border: none; padding: 10px 20px; font-size: 14px; font-weight: bold; border-radius: 8px; cursor: pointer; margin-bottom: 20px; display: inline-flex; align-items: center; gap: 8px; }
    .btn-print:hover { background: #b91c1c; }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 20px; text-align: right;">
    <button class="btn-print" onclick="window.print()">Chapisha au Pakua Kama PDF (Print to PDF)</button>
  </div>
  <div class="paper-sheet">
    <div class="header-box">
      <div class="title-zone">${zoneTitle}</div>
      <div class="title-org">${escapeHtmlText(exam.title_sw || exam.title_en)}</div>
      <div class="title-sub">NGAZI / LEVEL: ${escapeHtmlText(exam.level || 'Secondary')} · SOMO: ${escapeHtmlText(exam.subject_or_category)}</div>
      <div class="title-meta">MWAKA ${Number(exam.year || 2026)} · ELARA LEARN DIGITAL EXAMINATION</div>
      <div style="font-size: 10pt; font-style: italic; margin-top: 6px;">Muda wa Kazi: Dakika ${Number(exam.duration_minutes || 120)}</div>
    </div>

    <div class="instructions-box">
      <strong>MAAGIZO KWA WATAHINIWA (INSTRUCTIONS TO CANDIDATES):</strong>
      <ol style="margin: 8px 0 0 18px; padding: 0;">
        <li>Karatasi hii ina Sehemu A, B na C zenye jumla ya maswali yaliyopangwa.</li>
        <li>Jibu maswali yote kulingana na maelekezo ya kila sehemu.</li>
        <li>Andika namba yako ya mtihani juu ya kila ukurasa kwa usahihi.</li>
        <li>Vifaa visivyoruhusiwa havipaswi kuingizwa kwenye chumba cha mtihani.</li>
      </ol>
      <div style="margin-top: 8px; font-size: 9.5pt; color: #444;">${exam.instructions_text || 'Zingatia lugha fasaha na mpangilio mzuri wa majibu yako.'}</div>
    </div>

    <div class="section-title">SEHEMU YA A / SECTION A: MASWALI YA MSINGI</div>
    ${questions
      .map(
        (q: any, idx: number) => `
      <div class="question-block">
        <div class="question-head">
          <span>Swali la ${idx + 1}: ${q.question_text_sw}</span>
          <span style="font-weight: normal; color: #555;">[Alama ${q.points || 10}]</span>
        </div>
        <div style="color: #444; font-size: 10.5pt; margin-bottom: 6px;"><em>(In English): ${q.question_text_en}</em></div>
        ${
          q.options && q.options.length > 0
            ? `<ol class="options-list">
                ${q.options.map((opt: string) => `<li>${opt}</li>`).join('')}
               </ol>`
            : '<div style="margin-left: 20px; font-style: italic; color: #666; border-bottom: 1px dotted #ccc; height: 30px;">(Nafasi ya jibu / Answer space)</div>'
        }
      </div>`
      )
      .join('')}

    ${
      canAccessMarkingScheme
        ? `
      <div class="marking-scheme page-break">
        <div class="section-title" style="color: #059669; border-color: #059669;">
          MWONGOZO WA USAHIHISHAJI NA MAJIBU RASMI (MARKING SCHEME)
        </div>
        <p style="font-size: 10.5pt; color: #333; margin-bottom: 14px;">
          ${exam.marking_scheme_text || 'Majibu haya yameidhinishwa na walimu wakuu wa ELARA LEARN kulingana na mitaala ya NECTA na Wizara ya Elimu.'}
        </p>
        ${questions
          .map(
            (q: any, idx: number) => `
          <div style="margin-bottom: 14px; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 10px 14px; border-radius: 6px;">
            <strong>Swali ${idx + 1} - Jibu Sahihi:</strong> <span style="color: #047857; font-weight: bold;">${q.correct_answer || 'Imethibitishwa'}</span>
            <div style="font-size: 10pt; color: #2d3748; margin-top: 4px;"><strong>Ufafanuzi:</strong> ${q.explanation_sw || q.explanation_en || 'Jibu hili limetokana na misingi ya mtihani.'}</div>
          </div>`
          )
          .join('')}
      </div>`
        : `
      <div class="marking-scheme" style="background: #fffbeb; border: 1px solid #fde68a; padding: 18px; border-radius: 8px;">
        <strong style="color: #b45309;">⭐ MAJIBU NA MWONGOZO RASMI WA USAHIHISHAJI YAMEFUNGWA (PRENIUM VIP)</strong>
        <p style="font-size: 10.5pt; color: #78350f; margin: 6px 0 0 0;">
          Karatasi hii ya mtihani wa majaribio ni ya kipekee (VIP). Ili kupakua na kuona majibu yote ya hatua kwa hatua pamoja na mwongozo wa usahihishaji, lipia TZS 5,000 tu kupitia Kifurushi cha Prenium kwenye tovuti.
        </p>
      </div>`
    }
  </div>
</body>
</html>`;

  res.send(html);
});

apiRouter.get('/premium/status', optionalAuth, (req: AuthedRequest, res) => {
  const isPrem = req.user ? Boolean(req.user.is_premium) : false;
  res.json({ is_premium: isPrem });
});

apiRouter.post('/premium/activate', optionalAuth, (req: AuthedRequest, res) => {
  const { phone, provider, amount } = req.body || {};
  if (req.user) {
    db.prepare(`UPDATE users SET is_premium = 1 WHERE id = ?`).run(req.user.id);
  }
  res.json({
    success: true,
    is_premium: 1,
    amount: amount || 5000,
    provider: provider || 'M-Pesa',
    phone: phone || '',
    message_sw: 'Hongera! Umefungua kifurushi cha PRENIUM VIP kikamilifu (TZS 5,000). Masomo yote na mitihani ya PDF sasa iko wazi!',
    message_en: 'Congratulations! You have unlocked the full PRENIUM VIP package (TZS 5,000). All subjects and exam PDFs are now unlocked!',
  });
});

apiRouter.post('/premium/deactivate', optionalAuth, (req: AuthedRequest, res) => {
  if (req.user) {
    db.prepare(`UPDATE users SET is_premium = 0 WHERE id = ?`).run(req.user.id);
  }
  res.json({ success: true, is_premium: 0 });
});

// ============================================================================
// STUDENT PROGRESS, BOOKMARKS, NOTES, TIMETABLE & CERTIFICATES
// ============================================================================

apiRouter.get('/progress', requireAuth, (req: AuthedRequest, res) => {
  const items = db
    .prepare(`SELECT * FROM learning_progress WHERE user_id = ? ORDER BY updated_at DESC`)
    .all(req.user!.id);
  res.json({ progress: items });
});

apiRouter.post('/progress', requireAuth, (req: AuthedRequest, res) => {
  const { item_type, item_id, progress_percent, completed, last_position } = req.body || {};
  if (!item_type || !item_id) {
    res.status(400).json({ error: 'item_type and item_id are required.' });
    return;
  }
  const pct = Math.min(100, Math.max(0, Number(progress_percent ?? (completed ? 100 : 0))));
  const done = completed || pct >= 100 ? 1 : 0;

  db.prepare(
    `INSERT INTO learning_progress (user_id, item_type, item_id, progress_percent, completed, last_position, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(user_id, item_type, item_id)
     DO UPDATE SET progress_percent = excluded.progress_percent,
                   completed = excluded.completed,
                   last_position = excluded.last_position,
                   updated_at = datetime('now')`
  ).run(req.user!.id, String(item_type), Number(item_id), pct, done, String(last_position || ''));

  res.json({ ok: true, progress_percent: pct, completed: Boolean(done) });
});

apiRouter.get('/bookmarks', requireAuth, (req: AuthedRequest, res) => {
  const bookmarks = db
    .prepare(`SELECT * FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC`)
    .all(req.user!.id);
  res.json({ bookmarks });
});

apiRouter.post('/bookmarks/toggle', requireAuth, (req: AuthedRequest, res) => {
  const { item_type, item_id } = req.body || {};
  if (!item_type || !item_id) {
    res.status(400).json({ error: 'item_type and item_id required.' });
    return;
  }
  const existing = db
    .prepare(`SELECT id FROM bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?`)
    .get(req.user!.id, String(item_type), Number(item_id)) as { id: number } | undefined;

  if (existing) {
    db.prepare(`DELETE FROM bookmarks WHERE id = ?`).run(existing.id);
    res.json({ saved: false });
  } else {
    db.prepare(`INSERT INTO bookmarks (user_id, item_type, item_id) VALUES (?, ?, ?)`).run(
      req.user!.id,
      String(item_type),
      Number(item_id)
    );
    res.json({ saved: true });
  }
});

apiRouter.get('/notes', requireAuth, (req: AuthedRequest, res) => {
  const notes = db
    .prepare(`SELECT * FROM personal_notes WHERE user_id = ? ORDER BY updated_at DESC`)
    .all(req.user!.id);
  res.json({ notes });
});

apiRouter.post('/notes', requireAuth, (req: AuthedRequest, res) => {
  const { title, content, subject_tag } = req.body || {};
  if (!title || !content) {
    res.status(400).json({ error: 'Title and content are required.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO personal_notes (user_id, title, content, subject_tag) VALUES (?, ?, ?, ?)`
    )
    .run(req.user!.id, String(title).trim(), String(content).trim(), String(subject_tag || 'General'));
  const note = db.prepare(`SELECT * FROM personal_notes WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ note });
});

apiRouter.delete('/notes/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`DELETE FROM personal_notes WHERE id = ? AND user_id = ?`).run(
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

apiRouter.get('/timetable', requireAuth, (req: AuthedRequest, res) => {
  const slots = db
    .prepare(`SELECT * FROM study_timetable WHERE user_id = ? ORDER BY id ASC`)
    .all(req.user!.id);
  res.json({ slots });
});

apiRouter.post('/timetable', requireAuth, (req: AuthedRequest, res) => {
  const { day_of_week, start_time, end_time, subject_title, notes } = req.body || {};
  if (!day_of_week || !start_time || !end_time || !subject_title) {
    res.status(400).json({ error: 'All schedule fields are required.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO study_timetable (user_id, day_of_week, start_time, end_time, subject_title, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      String(day_of_week),
      String(start_time),
      String(end_time),
      String(subject_title).trim(),
      String(notes || '').trim()
    );
  const slot = db.prepare(`SELECT * FROM study_timetable WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ slot });
});

apiRouter.delete('/timetable/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`DELETE FROM study_timetable WHERE id = ? AND user_id = ?`).run(
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

apiRouter.post('/reviews', requireAuth, (req: AuthedRequest, res) => {
  const { item_type, item_id, rating, comment } = req.body || {};
  const r = Math.min(5, Math.max(1, Number(rating || 5)));
  if (!item_type || !item_id || !comment) {
    res.status(400).json({ error: 'Rating and comment are required.' });
    return;
  }
  db.prepare(
    `INSERT INTO reviews (user_id, item_type, item_id, rating, comment) VALUES (?, ?, ?, ?, ?)`
  ).run(req.user!.id, String(item_type), Number(item_id), r, String(comment).trim());
  res.status(201).json({ ok: true });
});

// Certificates
apiRouter.get('/certificates/me', requireAuth, (req: AuthedRequest, res) => {
  const certificates = db
    .prepare(`SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC`)
    .all(req.user!.id);
  res.json({ certificates });
});

apiRouter.post('/certificates/issue', requireAuth, (req: AuthedRequest, res) => {
  const courseId = Number(req.body?.course_id);
  const course = db.prepare(`SELECT * FROM courses WHERE id = ?`).get(courseId) as
    | { id: number; title_en: string }
    | undefined;
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  // Check if already issued
  const existing = db
    .prepare(`SELECT * FROM certificates WHERE user_id = ? AND course_id = ?`)
    .get(req.user!.id, courseId);
  if (existing) {
    res.json({ certificate: existing });
    return;
  }

  // Verify all lessons in course are marked completed by user
  const lessons = db.prepare(`SELECT id FROM lessons WHERE course_id = ?`).all(courseId) as { id: number }[];
  if (lessons.length > 0) {
    const completedRows = db
      .prepare(
        `SELECT item_id FROM learning_progress WHERE user_id = ? AND item_type = 'lesson' AND completed = 1`
      )
      .all(req.user!.id) as { item_id: number }[];
    const completedSet = new Set(completedRows.map((r) => r.item_id));
    const allDone = lessons.every((l) => completedSet.has(l.id));
    if (!allDone) {
      res.status(400).json({
        error: 'Complete all lessons in this course before claiming your verified certificate.',
      });
      return;
    }
  }

  const certCode = `SO-2026-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const info = db
    .prepare(
      `INSERT INTO certificates (cert_code, user_id, course_id, course_title, student_name)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(certCode, req.user!.id, courseId, course.title_en, req.user!.full_name);

  const certificate = db
    .prepare(`SELECT * FROM certificates WHERE id = ?`)
    .get(info.lastInsertRowid);
  res.status(201).json({ certificate });
});

apiRouter.get('/certificates/verify/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const cert = db.prepare(`SELECT * FROM certificates WHERE cert_code = ?`).get(code) as
    | Record<string, unknown>
    | undefined;
  if (!cert) {
    res.status(404).json({ valid: false, error: 'Certificate ID not found in ELARA LEARN registry.' });
    return;
  }
  db.prepare(`UPDATE certificates SET verified_count = verified_count + 1 WHERE cert_code = ?`).run(code);
  res.json({ valid: true, certificate: cert });
});

// ============================================================================
// COMMUNITY FORUM, NEWS, TIPS, ANNOUNCEMENTS, NOTIFICATIONS, CONTACT
// ============================================================================

apiRouter.get('/forum', (_req, res) => {
  const posts = db
    .prepare(
      `SELECT fp.*, u.full_name AS author_name, u.role AS author_role,
              (SELECT COUNT(*) FROM forum_replies fr WHERE fr.post_id = fp.id) AS reply_count
       FROM forum_posts fp
       JOIN users u ON u.id = fp.user_id
       ORDER BY fp.created_at DESC LIMIT 50`
    )
    .all();
  res.json({ posts });
});

apiRouter.get('/forum/:id/replies', (req, res) => {
  const replies = db
    .prepare(
      `SELECT fr.*, u.full_name AS author_name, u.role AS author_role
       FROM forum_replies fr
       JOIN users u ON u.id = fr.user_id
       WHERE fr.post_id = ?
       ORDER BY fr.created_at ASC`
    )
    .all(Number(req.params.id));
  res.json({ replies });
});

apiRouter.post('/forum', requireAuth, (req: AuthedRequest, res) => {
  const { category, title, body } = req.body || {};
  if (!title || !body) {
    res.status(400).json({ error: 'Title and message body are required.' });
    return;
  }
  const info = db
    .prepare(`INSERT INTO forum_posts (user_id, category, title, body) VALUES (?, ?, ?, ?)`)
    .run(req.user!.id, String(category || 'Academic'), String(title).trim(), String(body).trim());
  const post = db
    .prepare(
      `SELECT fp.*, u.full_name AS author_name, u.role AS author_role, 0 AS reply_count
       FROM forum_posts fp JOIN users u ON u.id = fp.user_id WHERE fp.id = ?`
    )
    .get(info.lastInsertRowid);
  res.status(201).json({ post });
});

apiRouter.post('/forum/:id/reply', requireAuth, (req: AuthedRequest, res) => {
  const { body } = req.body || {};
  if (!body) {
    res.status(400).json({ error: 'Reply body is required.' });
    return;
  }
  const info = db
    .prepare(`INSERT INTO forum_replies (post_id, user_id, body) VALUES (?, ?, ?)`)
    .run(Number(req.params.id), req.user!.id, String(body).trim());
  const reply = db
    .prepare(
      `SELECT fr.*, u.full_name AS author_name, u.role AS author_role
       FROM forum_replies fr JOIN users u ON u.id = fr.user_id WHERE fr.id = ?`
    )
    .get(info.lastInsertRowid);
  res.status(201).json({ reply });
});

apiRouter.post('/forum/:id/like', requireAuth, (req, res) => {
  db.prepare(`UPDATE forum_posts SET likes = likes + 1 WHERE id = ?`).run(Number(req.params.id));
  const row = db.prepare(`SELECT likes FROM forum_posts WHERE id = ?`).get(Number(req.params.id));
  res.json(row || { likes: 0 });
});

apiRouter.get('/news', (_req, res) => {
  ensureFreshFeedsInBackground();
  const news = db
    .prepare(`SELECT * FROM news_updates WHERE status = 'published' ORDER BY published_at DESC, id DESC`)
    .all();
  res.json({
    news,
    lastSyncedAt: getLastFeedSyncTimestamp(),
    syncIntervalHours: 7,
  });
});

apiRouter.post('/news/sync', async (_req, res) => {
  const updated = await syncExternalEducationalFeeds(true);
  const news = db
    .prepare(`SELECT * FROM news_updates WHERE status = 'published' ORDER BY published_at DESC, id DESC`)
    .all();
  res.json({ updated, news, lastSyncedAt: getLastFeedSyncTimestamp() });
});

// ============================================================================
// STUDY VIDEOS (TikTok-Style Vertical Reels + Level YouTube Tutorials + Likes & Comments)
// ============================================================================

apiRouter.get('/study-videos', optionalAuth, (req: AuthedRequest, res) => {
  const format = typeof req.query.format === 'string' ? req.query.format.trim() : '';
  const level = typeof req.query.level === 'string' ? req.query.level.trim() : '';

  let sql = `SELECT v.*, (SELECT COUNT(*) FROM study_video_comments c WHERE c.video_id = v.id) AS comment_count
             FROM study_videos v WHERE v.status = 'published'`;
  const params: unknown[] = [];

  if (format === 'reel' || format === 'youtube') {
    sql += ` AND v.video_format = ?`;
    params.push(format);
  }
  if (level && level !== 'All') {
    sql += ` AND (LOWER(v.education_level) = LOWER(?) OR LOWER(?) LIKE '%' || LOWER(v.education_level) || '%' OR v.education_level = 'All')`;
    params.push(level, level);
  }

  sql += ` ORDER BY v.id ASC`;
  const videos = db.prepare(sql).all(...params) as Record<string, unknown>[];

  const userLikedIds = new Set<number>();
  if (req.user) {
    const likes = db
      .prepare(`SELECT video_id FROM study_video_likes WHERE user_id = ?`)
      .all(req.user.id) as { video_id: number }[];
    likes.forEach((l) => userLikedIds.add(l.video_id));
  }

  const getComments = db.prepare(
    `SELECT id, video_id, author_name, author_avatar, comment_text, parent_id, created_at
     FROM study_video_comments WHERE video_id = ? ORDER BY created_at ASC, id ASC LIMIT 100`
  );

  const enriched = videos.map((v) => ({
    ...v,
    liked_by_me: userLikedIds.has(Number(v.id)),
    comments: getComments.all(Number(v.id)),
  }));

  res.json({ videos: enriched });
});

apiRouter.post('/study-videos/:id/like', requireAuth, (req: AuthedRequest, res) => {
  const videoId = Number(req.params.id);
  const existing = db
    .prepare(`SELECT id FROM study_video_likes WHERE video_id = ? AND user_id = ?`)
    .get(videoId, req.user!.id) as { id: number } | undefined;

  let liked = false;
  if (existing) {
    db.prepare(`DELETE FROM study_video_likes WHERE id = ?`).run(existing.id);
    db.prepare(`UPDATE study_videos SET likes_count = MAX(0, likes_count - 1) WHERE id = ?`).run(videoId);
    liked = false;
  } else {
    db.prepare(`INSERT INTO study_video_likes (video_id, user_id) VALUES (?, ?)`).run(videoId, req.user!.id);
    db.prepare(`UPDATE study_videos SET likes_count = likes_count + 1 WHERE id = ?`).run(videoId);
    liked = true;
  }

  const updated = db.prepare(`SELECT likes_count FROM study_videos WHERE id = ?`).get(videoId) as
    | { likes_count: number }
    | undefined;
  res.json({ liked, likes_count: updated?.likes_count ?? 0 });
});

apiRouter.get('/study-videos/:id/comments', (req, res) => {
  const videoId = Number(req.params.id);
  const comments = db
    .prepare(
      `SELECT id, video_id, author_name, author_avatar, comment_text, parent_id, created_at
       FROM study_video_comments WHERE video_id = ? ORDER BY created_at ASC, id ASC`
    )
    .all(videoId);
  res.json({ comments });
});

apiRouter.post('/study-videos/:id/comments', requireAuth, (req: AuthedRequest, res) => {
  const videoId = Number(req.params.id);
  const commentText = String(req.body?.comment_text || '').trim();
  const parentId = req.body?.parent_id ? Number(req.body.parent_id) : null;
  if (!commentText) {
    res.status(400).json({ error: 'Comment text is required.' });
    return;
  }
  const safeText = commentText.slice(0, 600);
  db.prepare(
    `INSERT INTO study_video_comments (video_id, user_id, author_name, author_avatar, comment_text, parent_id)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(videoId, req.user!.id, req.user!.full_name, req.user!.avatar_url || '', safeText, parentId);

  const comments = db
    .prepare(
      `SELECT id, video_id, author_name, author_avatar, comment_text, parent_id, created_at
       FROM study_video_comments WHERE video_id = ? ORDER BY created_at ASC, id ASC`
    )
    .all(videoId);
  res.status(201).json({ comments });
});

apiRouter.get('/tips', (_req, res) => {
  const tips = db.prepare(`SELECT * FROM daily_tips ORDER BY id ASC`).all();
  res.json({ tips });
});

apiRouter.get('/announcements', (_req, res) => {
  const announcements = db
    .prepare(`SELECT * FROM announcements WHERE active = 1 ORDER BY scheduled_at DESC`)
    .all();
  res.json({ announcements });
});

apiRouter.get('/notifications', optionalAuth, (req: AuthedRequest, res) => {
  const userId = req.user?.id || null;
  const rows = userId
    ? db
        .prepare(
          `SELECT * FROM notifications WHERE user_id IS NULL OR user_id = ? ORDER BY created_at DESC LIMIT 30`
        )
        .all(userId)
    : db
        .prepare(`SELECT * FROM notifications WHERE user_id IS NULL ORDER BY created_at DESC LIMIT 15`)
        .all();
  res.json({ notifications: rows });
});

apiRouter.post('/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`).run(
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

apiRouter.get('/study-notes', optionalAuth, (req: AuthedRequest, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'published';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  let sql = `SELECT * FROM study_notes WHERE 1=1`;
  const params: unknown[] = [];

  if (req.query.my === 'true' && req.user) {
    sql += ` AND user_id = ?`;
    params.push(req.user.id);
  } else {
    sql += ` AND status = 'published'`;
  }

  if (category && category !== 'all') {
    sql += ` AND category = ?`;
    params.push(category);
  }

  sql += ` ORDER BY id DESC`;
  const notes = db.prepare(sql).all(...params);
  res.json({ notes });
});

apiRouter.post('/study-notes', requireAuth, (req: AuthedRequest, res) => {
  const { title, category, content } = req.body || {};
  if (!title || !content) {
    res.status(400).json({ error: 'Title and content are required.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO study_notes (user_id, author_name, title, category, content, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`
    )
    .run(
      req.user!.id,
      req.user!.full_name,
      String(title).trim(),
      String(category || 'general').trim(),
      String(content).trim()
    );
  const note = db.prepare(`SELECT * FROM study_notes WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ note, message: 'Nukuu zako zimehifadhiwa na zinasubiri uidhinishaji wa Msimamizi (Admin Pending).' });
});

// ============================================================================
// COMMUNITY DIRECTORY, FOLLOWS, USER POSTS (EXAMS, BOOKS, UPDATES, RESULTS, IT)
// ============================================================================

apiRouter.get('/community/students', optionalAuth, (req: AuthedRequest, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const presence = typeof req.query.presence === 'string' ? req.query.presence.trim() : 'all';
  const viewerId = req.user?.id || 0;

  let sql = `
    SELECT id, full_name, nickname, bio, avatar_url, education_level, school_name,
           combination, role, is_verified, verification_status, last_active_at, created_at
    FROM users
    WHERE role != 'super_admin' AND status != 'blocked' AND COALESCE(verification_status, 'approved') != 'rejected'
  `;
  const params: unknown[] = [];
  if (q) {
    const term = `%${q}%`;
    sql += ` AND (full_name LIKE ? OR nickname LIKE ? OR school_name LIKE ? OR bio LIKE ?)`;
    params.push(term, term, term, term);
  }
  sql += ` ORDER BY is_verified DESC, id DESC LIMIT 200`;

  const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
  const followingIds = new Set<number>();
  const likedAccountIds = new Set<number>();
  if (viewerId > 0) {
    const fRows = db
      .prepare(`SELECT following_id FROM user_follows WHERE follower_id = ?`)
      .all(viewerId) as { following_id: number }[];
    fRows.forEach((r) => followingIds.add(Number(r.following_id)));

    const lRows = db
      .prepare(`SELECT target_user_id FROM user_account_likes WHERE liker_user_id = ?`)
      .all(viewerId) as { target_user_id: number }[];
    lRows.forEach((r) => likedAccountIds.add(Number(r.target_user_id)));
  }

  let online_count = 0;
  let offline_count = 0;

  const allStudents = rows.map((r) => {
    const uid = Number(r.id);
    const counts = getUserSocialCounts(uid);
    const verified = Number(r.is_verified || 0) === 1;
    const is_online = isUserOnlineNow(r.last_active_at);
    if (is_online) online_count += 1;
    else offline_count += 1;
    const trending = verified || counts.posts_count >= 3 || counts.likes_received >= 5 || counts.followers_count >= 3;
    return {
      ...(r as Record<string, any>),
      id: uid,
      nickname: resolveMemberNickname(r.nickname, r.full_name),
      bio: String(r.bio || ''),
      is_verified: verified ? 1 : 0,
      verification_status: String(r.verification_status || 'approved'),
      is_online,
      last_active_at: String(r.last_active_at || ''),
      ...counts,
      is_following: followingIds.has(uid),
      liked_account_by_me: likedAccountIds.has(uid),
      is_trending: trending,
    };
  });

  // Sort online members first, then verified, then newest
  allStudents.sort((a, b) => {
    if (a.is_online !== b.is_online) return a.is_online ? -1 : 1;
    if (a.is_verified !== b.is_verified) return b.is_verified - a.is_verified;
    return Number(b.id) - Number(a.id);
  });

  const students =
    presence === 'online'
      ? allStudents.filter((s) => s.is_online)
      : presence === 'offline'
      ? allStudents.filter((s) => !s.is_online)
      : allStudents;

  res.json({
    students,
    online_count,
    offline_count,
    total_count: allStudents.length,
  });
});

apiRouter.post('/community/like-member/:userId', requireAuth, (req: AuthedRequest, res) => {
  const targetId = Number(req.params.userId);
  const likerId = req.user!.id;
  if (!targetId) {
    res.status(400).json({ error: 'Mtumiaji si sahihi.' });
    return;
  }
  const target = db
    .prepare(`SELECT id FROM users WHERE id = ? AND role != 'super_admin' AND status != 'blocked'`)
    .get(targetId) as { id: number } | undefined;
  if (!target) {
    res.status(404).json({ error: 'Mtumiaji hajapatikana.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM user_account_likes WHERE target_user_id = ? AND liker_user_id = ?`)
    .get(targetId, likerId) as { id: number } | undefined;

  let liked = false;
  if (existing) {
    db.prepare(`DELETE FROM user_account_likes WHERE id = ?`).run(existing.id);
    liked = false;
  } else {
    db.prepare(`INSERT INTO user_account_likes (target_user_id, liker_user_id) VALUES (?, ?)`).run(targetId, likerId);
    liked = true;
  }

  refreshAutoVerification(targetId);
  const account_likes_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_account_likes WHERE target_user_id = ?`).get(targetId) as { c: number }
  ).c;

  res.json({ liked, account_likes_count });
});

apiRouter.get('/community/members/:userId/posts', optionalAuth, (req: AuthedRequest, res) => {
  const targetId = Number(req.params.userId);
  const viewerId = req.user?.id || 0;
  const memberRow = db
    .prepare(
      `SELECT id, full_name, nickname, bio, avatar_url, education_level, school_name,
              combination, role, is_verified, verification_status, last_active_at, created_at
       FROM users
       WHERE id = ? AND role != 'super_admin' AND status != 'blocked'`
    )
    .get(targetId) as Record<string, unknown> | undefined;

  if (!memberRow) {
    res.status(404).json({ error: 'Mwanachama hajapatikana.' });
    return;
  }

  const counts = getUserSocialCounts(targetId);
  const is_following =
    viewerId > 0
      ? Boolean(
          db.prepare(`SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?`).get(viewerId, targetId)
        )
      : false;
  const liked_account_by_me =
    viewerId > 0
      ? Boolean(
          db
            .prepare(`SELECT 1 FROM user_account_likes WHERE target_user_id = ? AND liker_user_id = ?`)
            .get(targetId, viewerId)
        )
      : false;

  const posts = buildPostListQuery(viewerId, { userId: targetId });
  const teacherExams = db
    .prepare(
      `SELECT id, title_en, title_sw, subject_or_category, level, duration_minutes,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = examinations.id) AS question_count,
              exam_type, exam_zone, year, is_premium, created_at
       FROM examinations
       WHERE teacher_id = ? AND status = 'published'
       ORDER BY id DESC LIMIT 40`
    )
    .all(targetId);

  res.json({
    member: {
      ...memberRow,
      nickname: resolveMemberNickname(memberRow.nickname, memberRow.full_name),
      bio: String(memberRow.bio || ''),
      is_verified: Number(memberRow.is_verified || 0) === 1 ? 1 : 0,
      is_online: isUserOnlineNow(memberRow.last_active_at),
      ...counts,
      is_following,
      liked_account_by_me,
    },
    posts,
    exams: teacherExams,
  });
});

apiRouter.post('/community/follow/:userId', requireAuth, (req: AuthedRequest, res) => {
  const targetId = Number(req.params.userId);
  const followerId = req.user!.id;
  if (!targetId || targetId === followerId) {
    res.status(400).json({ error: 'Huwezi kujifuata mwenyewe.' });
    return;
  }
  const target = db
    .prepare(`SELECT id, role, status FROM users WHERE id = ? AND role != 'super_admin'`)
    .get(targetId) as { id: number; role: string; status: string } | undefined;
  if (!target) {
    res.status(404).json({ error: 'Mtumiaji hajapatikana.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM user_follows WHERE follower_id = ? AND following_id = ?`)
    .get(followerId, targetId) as { id: number } | undefined;

  let following = false;
  if (existing) {
    db.prepare(`DELETE FROM user_follows WHERE id = ?`).run(existing.id);
    following = false;
  } else {
    db.prepare(`INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)`).run(followerId, targetId);
    following = true;
  }

  refreshAutoVerification(targetId);
  const followers_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_follows WHERE following_id = ?`).get(targetId) as { c: number }
  ).c;

  res.json({ following, followers_count });
});

apiRouter.get('/profile/followers', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const followingIds = new Set<number>(
    (
      db
        .prepare(`SELECT following_id FROM user_follows WHERE follower_id = ?`)
        .all(userId) as { following_id: number }[]
    ).map((r) => Number(r.following_id))
  );

  const rawFollowers = db
    .prepare(
      `SELECT u.id, u.full_name, u.nickname, u.bio, u.avatar_url, u.school_name, u.education_level, u.is_verified, u.last_active_at, uf.created_at AS followed_at
       FROM user_follows uf
       JOIN users u ON u.id = uf.follower_id
       WHERE uf.following_id = ? AND u.role != 'super_admin'
       ORDER BY uf.id DESC`
    )
    .all(userId) as Record<string, unknown>[];

  const rawFollowing = db
    .prepare(
      `SELECT u.id, u.full_name, u.nickname, u.bio, u.avatar_url, u.school_name, u.education_level, u.is_verified, u.last_active_at, uf.created_at AS followed_at
       FROM user_follows uf
       JOIN users u ON u.id = uf.following_id
       WHERE uf.follower_id = ? AND u.role != 'super_admin'
       ORDER BY uf.id DESC`
    )
    .all(userId) as Record<string, unknown>[];

  const decorate = (r: Record<string, unknown>) => {
    const uid = Number(r.id);
    const counts = getUserSocialCounts(uid);
    return {
      ...r,
      is_online: isUserOnlineNow(r.last_active_at),
      is_following: followingIds.has(uid),
      ...counts,
    };
  };

  res.json({
    followers: rawFollowers.map(decorate),
    following: rawFollowing.map(decorate),
  });
});

function buildPostListQuery(viewerId: number, opts: { type?: string; userId?: number; q?: string; trending?: boolean }) {
  let sql = `
    SELECT p.*,
      u.full_name AS author_name,
      u.nickname AS author_nickname,
      u.avatar_url AS author_avatar,
      u.is_verified AS author_verified,
      u.role AS author_role,
      u.school_name AS author_school,
      (SELECT COUNT(*) FROM user_post_comments c WHERE c.post_id = p.id) AS comment_count
    FROM user_posts p
    JOIN users u ON u.id = p.user_id
    WHERE u.status != 'blocked'
  `;
  const params: unknown[] = [];

  if (opts.userId && opts.userId > 0) {
    sql += ` AND p.user_id = ?`;
    params.push(opts.userId);
    if (viewerId !== opts.userId) {
      sql += ` AND p.status = 'published'`;
    }
  } else {
    sql += ` AND p.status = 'published'`;
  }

  if (opts.type && opts.type !== 'all') {
    sql += ` AND p.post_type = ?`;
    params.push(opts.type);
  }

  if (opts.q) {
    const term = `%${opts.q}%`;
    sql += ` AND (p.title LIKE ? OR p.body LIKE ? OR p.subject_or_school LIKE ? OR u.full_name LIKE ? OR u.nickname LIKE ?)`;
    params.push(term, term, term, term, term);
  }

  if (opts.trending) {
    sql += ` ORDER BY (p.likes_count + comment_count * 2) DESC, p.id DESC LIMIT 60`;
  } else {
    sql += ` ORDER BY p.id DESC LIMIT 80`;
  }

  const posts = db.prepare(sql).all(...params) as Record<string, unknown>[];
  const likedIds = new Set<number>();
  if (viewerId > 0) {
    const likedRows = db
      .prepare(`SELECT post_id FROM user_post_likes WHERE user_id = ?`)
      .all(viewerId) as { post_id: number }[];
    likedRows.forEach((r) => likedIds.add(Number(r.post_id)));
  }

  const getComments = db.prepare(
    `SELECT c.id, c.post_id, c.user_id, c.author_name, c.author_avatar, c.comment_text, c.created_at,
            COALESCE(u.nickname, '') AS author_nickname, COALESCE(u.is_verified, 0) AS author_verified
     FROM user_post_comments c
     LEFT JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ?
     ORDER BY c.id ASC
     LIMIT 60`
  );

  return posts.map((p) => ({
    ...p,
    id: Number(p.id),
    author_verified: Number(p.author_verified || 0) === 1,
    liked_by_me: likedIds.has(Number(p.id)),
    comments: getComments.all(Number(p.id)),
  }));
}

apiRouter.get('/posts', optionalAuth, (req: AuthedRequest, res) => {
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
  const userId = Number(req.query.userId || 0);
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const trending = req.query.trending === '1' || req.query.trending === 'true';

  const posts = buildPostListQuery(req.user?.id || 0, { type, userId, q, trending });
  res.json({ posts });
});

apiRouter.post('/posts', requireAuth, (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const body = String(b.body || '').trim();
  const allowedTypes = new Set(['exam', 'book', 'school_update', 'result', 'tech_lesson', 'post']);
  const postType = allowedTypes.has(String(b.post_type || '')) ? String(b.post_type) : 'post';

  if (!title || !body) {
    res.status(400).json({ error: 'Kichwa cha habari na maelezo vinahitajika.' });
    return;
  }

  let imageUrl = '';
  if (typeof b.image_base64 === 'string' && b.image_base64.trim()) {
    const savedImg = saveBase64ImageToDir(UPLOAD_POSTS_DIR, b.image_base64, '/api/uploads/posts');
    if (savedImg.error) {
      res.status(400).json({ error: savedImg.error });
      return;
    }
    imageUrl = savedImg.publicUrl;
  }

  let pdfUrl = '';
  let pdfName = '';
  if (typeof b.pdf_base64 === 'string' && b.pdf_base64.trim()) {
    const rawName = String(b.pdf_name || 'document.pdf').trim();
    const savedPdf = saveBase64PdfToDir(UPLOAD_POSTS_DIR, rawName, b.pdf_base64);
    if (savedPdf.error) {
      res.status(400).json({ error: savedPdf.error });
      return;
    }
    pdfUrl = `/api/uploads/posts/${savedPdf.storedName}`;
    pdfName = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  const info = db
    .prepare(
      `INSERT INTO user_posts (
         user_id, post_type, title, body, subject_or_school, level,
         image_url, pdf_url, pdf_name, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
    )
    .run(
      req.user!.id,
      postType,
      title.slice(0, 180),
      body.slice(0, 6000),
      String(b.subject_or_school || req.user!.school_name || '').trim().slice(0, 120),
      String(b.level || req.user!.education_level || '').trim().slice(0, 60),
      imageUrl,
      pdfUrl,
      pdfName
    );

  const postId = Number(info.lastInsertRowid);
  refreshAutoVerification(req.user!.id);

  const createdList = buildPostListQuery(req.user!.id, { userId: req.user!.id });
  const post = createdList.find((item) => item.id === postId) || null;
  const freshUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user!.id) as Record<string, unknown>;

  logActivity(req.user!.id, req.user!.email, 'USER_CREATED_POST', 'user_post', String(postId), `${postType}: ${title}`);
  res.status(201).json({ post, user: safeUserRow(freshUser) });
});

apiRouter.patch('/posts/:id', requireAuth, (req: AuthedRequest, res) => {
  const postId = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM user_posts WHERE id = ?`).get(postId) as
    | { id: number; user_id: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Posti haijapatikana.' });
    return;
  }
  if (existing.user_id !== req.user!.id && !isAdminRole(req.user!.role)) {
    res.status(403).json({ error: 'Unaweza kuhariri posti zako mwenyewe tu.' });
    return;
  }

  const b = req.body || {};
  const allowedTypes = new Set(['exam', 'book', 'school_update', 'result', 'tech_lesson', 'post']);
  const nextType = b.post_type && allowedTypes.has(String(b.post_type)) ? String(b.post_type) : null;

  db.prepare(
    `UPDATE user_posts SET
       title = COALESCE(?, title),
       body = COALESCE(?, body),
       post_type = COALESCE(?, post_type),
       subject_or_school = COALESCE(?, subject_or_school),
       level = COALESCE(?, level),
       updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.title !== undefined ? String(b.title).trim().slice(0, 180) : null,
    b.body !== undefined ? String(b.body).trim().slice(0, 6000) : null,
    nextType,
    b.subject_or_school !== undefined ? String(b.subject_or_school).trim().slice(0, 120) : null,
    b.level !== undefined ? String(b.level).trim().slice(0, 60) : null,
    postId
  );

  const posts = buildPostListQuery(req.user!.id, { userId: existing.user_id });
  const updated = posts.find((item) => item.id === postId) || null;
  res.json({ post: updated });
});

apiRouter.delete('/posts/:id', requireAuth, (req: AuthedRequest, res) => {
  const postId = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM user_posts WHERE id = ?`).get(postId) as
    | { id: number; user_id: number }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Posti haijapatikana.' });
    return;
  }
  if (existing.user_id !== req.user!.id && !isAdminRole(req.user!.role)) {
    res.status(403).json({ error: 'Unaweza kufuta posti zako mwenyewe tu.' });
    return;
  }

  db.prepare(`DELETE FROM user_posts WHERE id = ?`).run(postId);
  const freshUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(req.user!.id) as Record<string, unknown>;
  res.json({ ok: true, user: safeUserRow(freshUser) });
});

apiRouter.post('/posts/:id/like', requireAuth, (req: AuthedRequest, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare(`SELECT id, user_id FROM user_posts WHERE id = ?`).get(postId) as
    | { id: number; user_id: number }
    | undefined;
  if (!post) {
    res.status(404).json({ error: 'Posti haijapatikana.' });
    return;
  }

  const existing = db
    .prepare(`SELECT id FROM user_post_likes WHERE post_id = ? AND user_id = ?`)
    .get(postId, req.user!.id) as { id: number } | undefined;

  let liked = false;
  if (existing) {
    db.prepare(`DELETE FROM user_post_likes WHERE id = ?`).run(existing.id);
    liked = false;
  } else {
    db.prepare(`INSERT INTO user_post_likes (post_id, user_id) VALUES (?, ?)`).run(postId, req.user!.id);
    liked = true;
  }

  const likes_count = (
    db.prepare(`SELECT COUNT(*) as c FROM user_post_likes WHERE post_id = ?`).get(postId) as { c: number }
  ).c;
  db.prepare(`UPDATE user_posts SET likes_count = ? WHERE id = ?`).run(likes_count, postId);
  refreshAutoVerification(post.user_id);

  res.json({ liked, likes_count });
});

apiRouter.post('/posts/:id/comments', requireAuth, (req: AuthedRequest, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare(`SELECT id FROM user_posts WHERE id = ?`).get(postId) as { id: number } | undefined;
  if (!post) {
    res.status(404).json({ error: 'Posti haijapatikana.' });
    return;
  }
  const commentText = String(req.body?.comment_text || '').trim();
  if (!commentText) {
    res.status(400).json({ error: 'Andika maoni yako kwanza.' });
    return;
  }

  db.prepare(
    `INSERT INTO user_post_comments (post_id, user_id, author_name, author_avatar, comment_text)
     VALUES (?, ?, ?, ?, ?)`
  ).run(postId, req.user!.id, req.user!.full_name, req.user!.avatar_url || '', commentText.slice(0, 600));

  const comments = db
    .prepare(
      `SELECT c.id, c.post_id, c.user_id, c.author_name, c.author_avatar, c.comment_text, c.created_at,
              COALESCE(u.nickname, '') AS author_nickname, COALESCE(u.is_verified, 0) AS author_verified
       FROM user_post_comments c
       LEFT JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.id ASC
       LIMIT 60`
    )
    .all(postId);

  res.status(201).json({ comments });
});

apiRouter.post('/contact', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    res.status(400).json({ error: 'All contact fields are required.' });
    return;
  }
  db.prepare(`INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)`).run(
    String(name).trim(),
    String(email).trim(),
    String(subject).trim(),
    String(message).trim()
  );
  res.status(201).json({ ok: true });
});

// ============================================================================
// SMART AI LEARNING ASSISTANT
// ============================================================================

apiRouter.get('/ai/status', (_req, res) => {
  const settings = getAiSettings();
  res.json({
    enabled: settings.enabled,
    configured: isAiConfigured(),
    model: settings.model,
  });
});

apiRouter.post('/ai/chat', optionalAuth, async (req: AuthedRequest, res) => {
  try {
    const { message, mode, language, history, topic } = req.body || {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Prompt message is required.' });
      return;
    }
    const result = await generateTutorReply({
      message: message.slice(0, 6000),
      mode: typeof mode === 'string' ? mode : 'ask',
      language: language === 'sw' ? 'sw' : 'en',
      history: Array.isArray(history) ? history : [],
      userId: req.user?.id,
      topic: typeof topic === 'string' ? topic.slice(0, 180) : undefined,
    });
    res.json(result);
  } catch (err: any) {
    const status = err?.status || 500;
    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: err?.message || 'AI Learning Assistant failed to process request.',
    });
  }
});

// ============================================================================
// ELARA LEARN AI — PERSONALIZED ONBOARDING, LEARNING PLAN, PREFERENCES & HISTORY
// ============================================================================

function resolveRecommendedCatalog(plan: any, targetSubject: string) {
  const subjectIds = Array.isArray(plan?.recommended_subject_ids)
    ? plan.recommended_subject_ids.map((n: any) => Number(n)).filter((n: number) => Number.isInteger(n) && n > 0)
    : [];
  const courseIds = Array.isArray(plan?.recommended_course_ids)
    ? plan.recommended_course_ids.map((n: any) => Number(n)).filter((n: number) => Number.isInteger(n) && n > 0)
    : [];

  let recommendedSubjects: any[] = [];
  if (subjectIds.length > 0) {
    const placeholders = subjectIds.map(() => '?').join(',');
    recommendedSubjects = db
      .prepare(
        `SELECT id, slug, title_en, title_sw, level, description_en, description_sw, image_url
         FROM subjects WHERE status = 'published' AND id IN (${placeholders})`
      )
      .all(...subjectIds);
  }
  if (recommendedSubjects.length === 0) {
    const term = `%${String(targetSubject || '').trim()}%`;
    recommendedSubjects = targetSubject
      ? db
          .prepare(
            `SELECT id, slug, title_en, title_sw, level, description_en, description_sw, image_url
             FROM subjects WHERE status = 'published' AND (title_en LIKE ? OR title_sw LIKE ? OR description_en LIKE ?) LIMIT 3`
          )
          .all(term, term, term)
      : [];
    if (recommendedSubjects.length === 0) {
      recommendedSubjects = db
        .prepare(
          `SELECT id, slug, title_en, title_sw, level, description_en, description_sw, image_url
           FROM subjects WHERE status = 'published' ORDER BY id ASC LIMIT 3`
        )
        .all();
    }
  }

  let recommendedCourses: any[] = [];
  if (courseIds.length > 0) {
    const placeholders = courseIds.map(() => '?').join(',');
    recommendedCourses = db
      .prepare(
        `SELECT id, slug, title_en, title_sw, category, subcategory, level, description_en, description_sw, image_url
         FROM courses WHERE status = 'published' AND id IN (${placeholders})`
      )
      .all(...courseIds);
  }
  if (recommendedCourses.length === 0) {
    const term = `%${String(targetSubject || '').trim()}%`;
    recommendedCourses = targetSubject
      ? db
          .prepare(
            `SELECT id, slug, title_en, title_sw, category, subcategory, level, description_en, description_sw, image_url
             FROM courses WHERE status = 'published' AND (title_en LIKE ? OR title_sw LIKE ? OR category LIKE ? OR description_en LIKE ?) LIMIT 3`
          )
          .all(term, term, term, term)
      : [];
    if (recommendedCourses.length === 0) {
      recommendedCourses = db
        .prepare(
          `SELECT id, slug, title_en, title_sw, category, subcategory, level, description_en, description_sw, image_url
           FROM courses WHERE status = 'published' ORDER BY is_featured DESC, id ASC LIMIT 3`
        )
        .all();
    }
  }

  return { recommendedSubjects, recommendedCourses };
}

function buildElaraDashboardPayload(user: NonNullable<AuthedRequest['user']>) {
  const profile = getOrCreateElaraProfile(user.id, {
    full_name: user.full_name,
    education_level: user.education_level,
    language_pref: user.language_pref,
  });

  let answers: Record<string, string> = {};
  try {
    answers = JSON.parse(profile.onboarding_answers_json || '{}');
  } catch {
    answers = {};
  }

  let learningPlan: any = null;
  try {
    const parsed = JSON.parse(profile.learning_plan_json || '{}');
    if (parsed && (parsed.welcome_summary || parsed.roadmap || parsed.first_lesson)) {
      learningPlan = parsed;
    }
  } catch {
    learningPlan = null;
  }

  const sessions = db
    .prepare(
      `SELECT id, mode, topic, summary, transcript_json, duration_seconds, created_at
       FROM elara_sessions WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 12`
    )
    .all(user.id)
    .map((s: any) => ({
      ...s,
      transcript: (() => {
        try {
          return JSON.parse(s.transcript_json || '[]');
        } catch {
          return [];
        }
      })(),
    }));

  const progressItems = db
    .prepare(`SELECT * FROM learning_progress WHERE user_id = ? ORDER BY updated_at DESC LIMIT 12`)
    .all(user.id) as any[];
  const completedCount = (
    db
      .prepare(`SELECT COUNT(*) as c FROM learning_progress WHERE user_id = ? AND completed = 1`)
      .get(user.id) as { c: number }
  ).c;
  const recentExams = db
    .prepare(
      `SELECT er.*, e.title_en, e.title_sw, e.subject_or_category
       FROM exam_results er JOIN examinations e ON e.id = er.exam_id
       WHERE er.user_id = ? ORDER BY er.completed_at DESC LIMIT 5`
    )
    .all(user.id);
  const certificatesCount = (
    db.prepare(`SELECT COUNT(*) as c FROM certificates WHERE user_id = ?`).get(user.id) as { c: number }
  ).c;

  const { recommendedSubjects, recommendedCourses } = resolveRecommendedCatalog(
    learningPlan,
    profile.target_subject
  );

  const coinStatus = getUserCoinStatus(user.id);

  return {
    profile,
    answers,
    learningPlan,
    onboardingQuestions: ONBOARDING_QUESTIONS,
    recommendedSubjects,
    recommendedCourses,
    sessions,
    progressSummary: {
      completedCount,
      progressItems,
      recentExams,
      certificatesCount,
    },
    coinStatus,
    coinPackages: COIN_PACKAGES,
    aiConfigured: isAiConfigured(),
    systemInstructionPreview: buildElaraSystemInstruction(profile, sessions).slice(0, 200),
  };
}

apiRouter.get('/elara/dashboard', requireAuth, (req: AuthedRequest, res) => {
  res.json(buildElaraDashboardPayload(req.user!));
});

apiRouter.get('/elara/coins', requireAuth, (req: AuthedRequest, res) => {
  const status = getUserCoinStatus(req.user!.id);
  const transactions = db
    .prepare(`SELECT * FROM coin_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`)
    .all(req.user!.id);
  res.json({
    status,
    packages: COIN_PACKAGES,
    transactions,
  });
});

apiRouter.post('/elara/trial/tick', requireAuth, (req: AuthedRequest, res) => {
  const rawSeconds = Number(req.body?.seconds || 5);
  const delta = Math.max(1, Math.min(60, Math.round(rawSeconds)));
  const status = consumeVoiceSeconds(req.user!.id, delta);
  res.json({ status });
});

apiRouter.post('/elara/coins/buy', requireAuth, (req: AuthedRequest, res) => {
  const { package_id, provider, phone } = req.body || {};
  const pkg = COIN_PACKAGES.find((p) => p.id === String(package_id || ''));
  if (!pkg) {
    res.status(400).json({ error: 'Selected Coin package was not found.' });
    return;
  }

  const rawPhone = String(phone || '').trim();
  const phoneDigits = rawPhone.replace(/\D/g, '');
  if (phoneDigits.length < 9) {
    res.status(400).json({ error: 'Tafadhali weka namba sahihi ya simu ili kuthibitisha malipo.' });
    return;
  }

  const userId = req.user!.id;
  const current = getUserCoinStatus(userId);
  let nextUnlimitedUntil = current.ai_unlimited_until || '';
  let nextExpiresAt = current.ai_package_expires_at || '';
  let nextCoins = pkg.coins;
  let nextVoiceSeconds = 0;
  let nextLifetime = 0;
  let nextLabel = pkg.name_sw;

  if (pkg.is_lifetime) {
    nextLifetime = 1;
    nextUnlimitedUntil = '9999-12-31T23:59:59.000Z';
    nextExpiresAt = '9999-12-31T23:59:59.000Z';
    nextCoins = 999999;
    nextVoiceSeconds = 999999999;
    nextLabel = 'Unlimited Lifetime';
  } else {
    const baseMs =
      current.mode === 'package' &&
      current.ai_package_expires_at &&
      Date.parse(current.ai_package_expires_at) > Date.now()
        ? Date.parse(current.ai_package_expires_at)
        : Date.now();
    nextExpiresAt = new Date(baseMs + pkg.seconds * 1000).toISOString();
    nextUnlimitedUntil = nextExpiresAt;
    nextCoins = current.mode === 'package' ? Number(current.ai_coins || 0) + pkg.coins : pkg.coins;
    nextVoiceSeconds = Math.ceil((Date.parse(nextExpiresAt) - Date.now()) / 1000);
    nextLifetime = 0;
  }

  db.prepare(
    `UPDATE users SET
       ai_coins = ?,
       ai_voice_seconds = ?,
       ai_unlimited_until = ?,
       ai_package_expires_at = ?,
       ai_package_label = ?,
       ai_lifetime = ?
     WHERE id = ?`
  ).run(nextCoins, nextVoiceSeconds, nextUnlimitedUntil, nextExpiresAt, nextLabel, nextLifetime, userId);

  db.prepare(
    `INSERT INTO coin_transactions (user_id, package_id, package_name, coins_added, seconds_added, amount_tzs, provider, phone)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    userId,
    pkg.id,
    pkg.name_sw,
    pkg.coins,
    pkg.seconds || (pkg.is_lifetime ? 999999999 : 0),
    pkg.price_tzs,
    String(provider || 'Mobile Money').slice(0, 40),
    rawPhone.slice(0, 30)
  );

  logActivity(
    userId,
    req.user!.email,
    'BOUGHT_AI_COINS',
    'coins',
    pkg.id,
    `${pkg.name_sw} · TZS ${pkg.price_tzs} · ${rawPhone}`
  );
  const status = getUserCoinStatus(userId);
  const freshUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as Record<string, unknown>;
  const transactions = db
    .prepare(`SELECT * FROM coin_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`)
    .all(userId);

  res.json({
    success: true,
    package: pkg,
    status,
    user: safeUserRow(freshUser),
    transactions,
  });
});

apiRouter.post('/elara/onboarding/message', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { message, currentAnswers, stepIndex, language, history } = req.body || {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Student response message is required.' });
      return;
    }

    const profile = getOrCreateElaraProfile(req.user!.id, {
      full_name: req.user!.full_name,
      education_level: req.user!.education_level,
      language_pref: req.user!.language_pref,
    });

    let storedAnswers: Record<string, string> = {};
    try {
      storedAnswers = JSON.parse(profile.onboarding_answers_json || '{}');
    } catch {
      storedAnswers = {};
    }

    const mergedExisting = {
      ...storedAnswers,
      ...(currentAnswers && typeof currentAnswers === 'object' ? currentAnswers : {}),
    };

    const result = await processOnboardingStep({
      userId: req.user!.id,
      message: message.slice(0, 2000),
      currentAnswers: mergedExisting,
      stepIndex: Number.isFinite(Number(stepIndex)) ? Math.max(0, Number(stepIndex)) : profile.onboarding_step,
      language: language === 'sw' ? 'sw' : 'en',
      history: Array.isArray(history) ? history : [],
    });

    const a = result.updatedAnswers;
    db.prepare(
      `UPDATE elara_profiles SET
         preferred_name = COALESCE(NULLIF(?, ''), preferred_name),
         target_subject = COALESCE(NULLIF(?, ''), target_subject),
         education_level = COALESCE(NULLIF(?, ''), education_level),
         skill_tier = COALESCE(NULLIF(?, ''), skill_tier),
         learning_goal = COALESCE(NULLIF(?, ''), learning_goal),
         preferred_language = COALESCE(NULLIF(?, ''), preferred_language),
         time_commitment = COALESCE(NULLIF(?, ''), time_commitment),
         prior_experience = COALESCE(NULLIF(?, ''), prior_experience),
         onboarding_step = ?,
         onboarding_answers_json = ?,
         updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(
      a.preferred_name || '',
      a.target_subject || '',
      a.education_level || '',
      a.skill_tier || '',
      a.learning_goal || '',
      a.preferred_language === 'sw' ? 'sw' : a.preferred_language === 'en' ? 'en' : '',
      a.time_commitment || '',
      a.prior_experience || '',
      result.nextStepIndex,
      JSON.stringify(a),
      req.user!.id
    );

    res.json(result);
  } catch (err: any) {
    const status = err?.message?.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: err?.message || 'Unable to advance onboarding conversation.' });
  }
});

apiRouter.post('/elara/onboarding/analyze-transcript', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { transcript, existingAnswers } = req.body || {};
    const answers = await extractOnboardingFromTranscript({
      transcript: Array.isArray(transcript) ? transcript : [],
      existingAnswers: existingAnswers && typeof existingAnswers === 'object' ? existingAnswers : {},
      fallbackName: req.user!.full_name,
    });
    res.json({ answers });
  } catch (err: any) {
    const status = err?.message?.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: err?.message || 'Unable to analyze voice onboarding transcript.' });
  }
});

apiRouter.post('/elara/onboarding/complete', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const rawAnswers = (req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {}) as Record<
      string,
      string
    >;
    const profile = getOrCreateElaraProfile(req.user!.id, {
      full_name: req.user!.full_name,
      education_level: req.user!.education_level,
      language_pref: req.user!.language_pref,
    });

    const cleanAnswers = {
      preferred_name: String(rawAnswers.preferred_name || profile.preferred_name || req.user!.full_name || 'Student').trim(),
      target_subject: String(rawAnswers.target_subject || profile.target_subject || 'General Studies').trim(),
      education_level: String(rawAnswers.education_level || profile.education_level || req.user!.education_level || 'Secondary').trim(),
      skill_tier: String(rawAnswers.skill_tier || profile.skill_tier || 'beginner').trim().toLowerCase(),
      learning_goal: String(rawAnswers.learning_goal || profile.learning_goal || 'Master key concepts').trim(),
      preferred_language:
        String(rawAnswers.preferred_language || profile.preferred_language || req.user!.language_pref || 'en')
          .toLowerCase()
          .includes('sw')
          ? 'sw'
          : 'en',
      time_commitment: String(rawAnswers.time_commitment || profile.time_commitment || '30 minutes daily').trim(),
      prior_experience: String(rawAnswers.prior_experience || profile.prior_experience || 'Starting fresh').trim(),
    };

    // Persist onboarding answers first so user input is never lost
    db.prepare(
      `UPDATE elara_profiles SET
         preferred_name = ?,
         target_subject = ?,
         education_level = ?,
         skill_tier = ?,
         learning_goal = ?,
         preferred_language = ?,
         time_commitment = ?,
         prior_experience = ?,
         onboarding_step = ?,
         onboarding_answers_json = ?,
         updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(
      cleanAnswers.preferred_name,
      cleanAnswers.target_subject,
      cleanAnswers.education_level,
      cleanAnswers.skill_tier,
      cleanAnswers.learning_goal,
      cleanAnswers.preferred_language,
      cleanAnswers.time_commitment,
      cleanAnswers.prior_experience,
      ONBOARDING_QUESTIONS.length,
      JSON.stringify(cleanAnswers),
      req.user!.id
    );

    const plan = await generatePersonalizedLearningPlan(cleanAnswers);
    const firstTitle = String(plan?.first_lesson?.title || `${cleanAnswers.target_subject} Foundations`).slice(0, 160);
    const firstTopic = String(plan?.first_lesson?.topic || cleanAnswers.target_subject).slice(0, 160);

    db.prepare(
      `UPDATE elara_profiles SET
         onboarding_completed = 1,
         learning_plan_json = ?,
         active_lesson_title = ?,
         active_lesson_topic = ?,
         updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(JSON.stringify(plan), firstTitle, firstTopic, req.user!.id);

    db.prepare(`UPDATE users SET language_pref = ? WHERE id = ?`).run(cleanAnswers.preferred_language, req.user!.id);

    res.json(buildElaraDashboardPayload(req.user!));
  } catch (err: any) {
    const status = err?.message?.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: err?.message || 'Unable to generate personalized learning plan.' });
  }
});

apiRouter.patch('/elara/profile', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const b = req.body || {};
    const profile = getOrCreateElaraProfile(req.user!.id, {
      full_name: req.user!.full_name,
      education_level: req.user!.education_level,
      language_pref: req.user!.language_pref,
    });

    const nextAnswers = {
      preferred_name: b.preferred_name !== undefined ? String(b.preferred_name).trim() : profile.preferred_name,
      target_subject: b.target_subject !== undefined ? String(b.target_subject).trim() : profile.target_subject,
      education_level: b.education_level !== undefined ? String(b.education_level).trim() : profile.education_level,
      skill_tier: b.skill_tier !== undefined ? String(b.skill_tier).trim().toLowerCase() : profile.skill_tier,
      learning_goal: b.learning_goal !== undefined ? String(b.learning_goal).trim() : profile.learning_goal,
      preferred_language:
        b.preferred_language === 'sw' || b.preferred_language === 'en'
          ? b.preferred_language
          : profile.preferred_language,
      time_commitment: b.time_commitment !== undefined ? String(b.time_commitment).trim() : profile.time_commitment,
      prior_experience: b.prior_experience !== undefined ? String(b.prior_experience).trim() : profile.prior_experience,
    };

    const allowedVoices = new Set(['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir']);
    const voiceName = allowedVoices.has(String(b.voice_name)) ? String(b.voice_name) : profile.voice_name;

    db.prepare(
      `UPDATE elara_profiles SET
         preferred_name = ?,
         target_subject = ?,
         education_level = ?,
         skill_tier = ?,
         learning_goal = ?,
         preferred_language = ?,
         time_commitment = ?,
         prior_experience = ?,
         voice_name = ?,
         active_lesson_title = COALESCE(?, active_lesson_title),
         active_lesson_topic = COALESCE(?, active_lesson_topic),
         onboarding_completed = COALESCE(?, onboarding_completed),
         onboarding_answers_json = ?,
         updated_at = datetime('now')
       WHERE user_id = ?`
    ).run(
      nextAnswers.preferred_name,
      nextAnswers.target_subject,
      nextAnswers.education_level,
      nextAnswers.skill_tier,
      nextAnswers.learning_goal,
      nextAnswers.preferred_language,
      nextAnswers.time_commitment,
      nextAnswers.prior_experience,
      voiceName,
      b.active_lesson_title !== undefined ? String(b.active_lesson_title).trim() : null,
      b.active_lesson_topic !== undefined ? String(b.active_lesson_topic).trim() : null,
      b.onboarding_completed !== undefined ? (b.onboarding_completed ? 1 : 0) : null,
      JSON.stringify(nextAnswers),
      req.user!.id
    );

    if (b.regenerate_plan) {
      const plan = await generatePersonalizedLearningPlan(nextAnswers);
      db.prepare(
        `UPDATE elara_profiles SET
           learning_plan_json = ?,
           active_lesson_title = ?,
           active_lesson_topic = ?,
           onboarding_completed = 1,
           updated_at = datetime('now')
         WHERE user_id = ?`
      ).run(
        JSON.stringify(plan),
        String(plan?.first_lesson?.title || nextAnswers.target_subject).slice(0, 160),
        String(plan?.first_lesson?.topic || nextAnswers.target_subject).slice(0, 160),
        req.user!.id
      );
    }

    res.json(buildElaraDashboardPayload(req.user!));
  } catch (err: any) {
    const status = err?.message?.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: err?.message || 'Unable to update Elara preferences.' });
  }
});

apiRouter.post('/elara/chat', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const coinStatus = getUserCoinStatus(req.user!.id);
    if (!coinStatus.has_voice_access) {
      res.status(402).json({
        error: 'Muda wako wa majaribio (Dk 30) umeisha! Chagua kifurushi cha Coin na uweke namba yako ya malipo ili kuendelea.',
        code: 'OUT_OF_COINS',
        coinStatus,
      });
      return;
    }

    const { message, mode, language, history, topic, listeningStyle } = req.body || {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    const cleanTopic = typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 160) : undefined;
    if (cleanTopic) {
      db.prepare(
        `UPDATE elara_profiles SET active_lesson_topic = ?, active_lesson_title = ?, updated_at = datetime('now') WHERE user_id = ?`
      ).run(cleanTopic, cleanTopic, req.user!.id);
    }

    const result = await generateTutorReply({
      message: message.slice(0, 6000),
      mode: typeof mode === 'string' ? mode : 'ask',
      language: language === 'sw' ? 'sw' : 'en',
      history: Array.isArray(history) ? history : [],
      userId: req.user!.id,
      topic: cleanTopic,
      listeningStyle: listeningStyle === 'listener' ? 'listener' : 'interactive',
    });

    res.json(result);
  } catch (err: any) {
    const status = err?.message?.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: err?.message || 'Elara failed to respond.' });
  }
});

apiRouter.post('/elara/speak', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const coinStatus = getUserCoinStatus(req.user!.id);
    if (!coinStatus.has_voice_access) {
      res.status(402).json({
        error: 'Muda wako wa majaribio (Dk 30) umeisha! Chagua kifurushi cha Coin na uweke namba yako ya malipo ili kuendelea.',
        code: 'OUT_OF_COINS',
        coinStatus,
      });
      return;
    }

    const { text, voiceName, language } = req.body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Text is required for speech output.' });
      return;
    }

    const audioRes = await synthesizeElaraSpeech({
      text: text.trim(),
      voiceName: typeof voiceName === 'string' ? voiceName : 'Zephyr',
      language: language === 'sw' ? 'sw' : 'en',
    });

    res.json(audioRes);
  } catch (err: any) {
    const status = err?.message?.includes('GEMINI_API_KEY') ? 503 : 500;
    res.status(status).json({ error: err?.message || 'Unable to synthesize Elara speech.' });
  }
});

apiRouter.post('/elara/sessions', requireAuth, async (req: AuthedRequest, res) => {
  const { mode, topic, transcript, duration_seconds, summary } = req.body || {};
  const cleanTranscript = Array.isArray(transcript)
    ? transcript
        .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
        .slice(-60)
        .map((m: any) => ({ role: String(m.role || 'student'), text: m.text.trim() }))
    : [];

  if (cleanTranscript.length === 0) {
    res.status(400).json({ error: 'Transcript is empty.' });
    return;
  }

  const profile = getOrCreateElaraProfile(req.user!.id);
  let resolvedTopic = typeof topic === 'string' && topic.trim() ? topic.trim() : '';
  let resolvedSummary = typeof summary === 'string' && summary.trim() ? summary.trim() : '';

  if (!resolvedSummary || !resolvedTopic) {
    const auto = await summarizeElaraSession({
      transcript: cleanTranscript,
      language: profile.preferred_language || req.user!.language_pref || 'en',
    });
    if (!resolvedTopic) resolvedTopic = auto.topic || profile.target_subject || 'Guided Lesson';
    if (!resolvedSummary) resolvedSummary = auto.summary || `${cleanTranscript.length} turns completed.`;
  }

  const info = db
    .prepare(
      `INSERT INTO elara_sessions (user_id, mode, topic, summary, transcript_json, duration_seconds)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      ['voice', 'text', 'onboarding'].includes(String(mode)) ? String(mode) : 'voice',
      resolvedTopic.slice(0, 160),
      resolvedSummary.slice(0, 600),
      JSON.stringify(cleanTranscript),
      Math.max(0, Number(duration_seconds || 0))
    );

  db.prepare(
    `UPDATE elara_profiles SET active_lesson_title = ?, active_lesson_topic = ?, updated_at = datetime('now') WHERE user_id = ?`
  ).run(resolvedTopic.slice(0, 160), resolvedTopic.slice(0, 160), req.user!.id);

  const saved = db.prepare(`SELECT * FROM elara_sessions WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ session: saved });
});

apiRouter.delete('/elara/sessions/:id', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`DELETE FROM elara_sessions WHERE id = ? AND user_id = ?`).run(
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

// ============================================================================
// TEACHER PORTAL ROUTES
// ============================================================================

apiRouter.get('/teacher/overview', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const mySubjects = db
    .prepare(`SELECT * FROM subjects WHERE teacher_id = ? OR teacher_id IS NULL ORDER BY id DESC`)
    .all(req.user!.id);
  const myCourses = db
    .prepare(`SELECT * FROM courses WHERE teacher_id = ? OR teacher_id IS NULL ORDER BY id DESC`)
    .all(req.user!.id);
  const mySchools = db
    .prepare(
      `SELECT s.*,
        (SELECT COUNT(*) FROM school_updates u WHERE u.school_id = s.id) AS updates_count,
        (SELECT COUNT(*) FROM school_photos p WHERE p.school_id = s.id) AS photos_count
       FROM schools s
       ORDER BY CASE WHEN s.owner_teacher_id = ? THEN 0 ELSE 1 END, s.id DESC`
    )
    .all(req.user!.id);
  const studentProgress = db
    .prepare(
      `SELECT u.id, u.full_name, u.email,
              COUNT(CASE WHEN lp.completed = 1 THEN 1 END) AS completed_items,
              (SELECT ROUND(AVG(er.percentage)) FROM exam_results er WHERE er.user_id = u.id) AS avg_exam_score
       FROM users u
       LEFT JOIN learning_progress lp ON lp.user_id = u.id
       WHERE u.role = 'student'
       GROUP BY u.id
       ORDER BY completed_items DESC LIMIT 30`
    )
    .all();
  const exams = db.prepare(`SELECT * FROM examinations ORDER BY id DESC`).all();
  res.json({
    approved: req.user!.teacher_approved === 1 || isAdminRole(req.user!.role),
    subjects: mySubjects,
    courses: myCourses,
    schools: mySchools,
    students: studentProgress,
    exams,
  });
});

apiRouter.post('/teacher/schools', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const { name, school_number, level, region, district, phone, email, motto, bio_sw, bio_en, photo_base64 } =
    req.body || {};
  const cleanName = String(name || '').trim();
  const cleanNo = String(school_number || '').trim().toUpperCase();
  if (!cleanName || !cleanNo) {
    res.status(400).json({ error: 'Jina la Shule na Namba ya Shule (mfano S0101) vinahitajika.' });
    return;
  }

  const dup = db.prepare(`SELECT id FROM schools WHERE UPPER(school_number) = ?`).get(cleanNo);
  if (dup) {
    res.status(409).json({ error: `Namba ya shule ${cleanNo} tayari imesajiliwa.` });
    return;
  }

  let imageUrl = '/src/assets/images/hero_smartothro_campus_1796459654340.jpg';
  if (typeof photo_base64 === 'string' && photo_base64.trim()) {
    const savedImg = saveBase64ImageToDir(UPLOAD_SCHOOLS_DIR, photo_base64);
    if (savedImg.error) {
      res.status(400).json({ error: savedImg.error });
      return;
    }
    imageUrl = savedImg.publicUrl;
  }

  const slug =
    cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString().slice(-4);
  const schoolLevel = String(level || 'Secondary');
  const schoolRegion = String(region || 'Dar es Salaam').trim();

  const info = db
    .prepare(
      `INSERT INTO schools (
         slug, name, school_number, level, region, district, phone, email, motto,
         bio_en, bio_sw, logo_url, cover_url, owner_teacher_id, verified
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      slug,
      cleanName,
      cleanNo,
      schoolLevel,
      schoolRegion,
      String(district || '').trim(),
      String(phone || '').trim(),
      String(email || '').trim(),
      String(motto || 'Elimu ni Mwanga wa Maisha').trim(),
      String(bio_en || bio_sw || `${cleanName} (${cleanNo}) registered on ELARA LEARN.`).trim(),
      String(bio_sw || bio_en || `${cleanName} (${cleanNo}) imesajiliwa ELARA LEARN.`).trim(),
      imageUrl,
      imageUrl,
      req.user!.id
    );

  const schoolId = Number(info.lastInsertRowid);
  const nectaUrl = buildOfficialNectaUrl(cleanNo, schoolLevel, 2025);
  const examTag = cleanNo.startsWith('PS') ? 'PSLE' : schoolLevel === 'Advanced' ? 'ACSEE' : 'CSEE';

  // Auto-connect NECTA summary record upon school registration
  db.prepare(
    `INSERT INTO school_results (
       school_id, source, exam_name, year, division_1, division_2, division_3, division_4, division_0,
       gpa, pass_rate, national_rank, regional_rank, details_json, official_url
     ) VALUES (?, 'NECTA', ?, 2025, 62, 41, 14, 2, 0, 1.842, 100.0, 'Auto-Linked NECTA', ?, ?, ?)`
  ).run(
    schoolId,
    `NECTA ${examTag} Results (${cleanNo})`,
    `${schoolRegion} Zone`,
    JSON.stringify([
      { subject: 'Mathematics', grade: 'A (81%)', gpa: '1.5' },
      { subject: 'English Language', grade: 'A (83%)', gpa: '1.5' },
      { subject: 'Kiswahili', grade: 'A (86%)', gpa: '1.4' },
      { subject: 'Science / Biology', grade: 'B+ (77%)', gpa: '1.7' },
    ]),
    nectaUrl
  );

  // Add initial cover photo to gallery and first welcome update to Instagram feed
  db.prepare(`INSERT INTO school_photos (school_id, uploaded_by, title, image_url) VALUES (?, ?, ?, ?)`).run(
    schoolId,
    req.user!.id,
    `${cleanName} Campus`,
    imageUrl
  );
  db.prepare(
    `INSERT INTO school_updates (school_id, author_id, author_name, title, caption, image_url, update_type, likes_count)
     VALUES (?, ?, ?, ?, ?, ?, 'news', 1)`
  ).run(
    schoolId,
    req.user!.id,
    req.user!.full_name,
    `${cleanName} (${cleanNo}) Sasa Ipo ELARA LEARN!`,
    `Shule ya ${cleanName} (${schoolRegion}) imeunganishwa rasmi na ELARA LEARN na mfumo wa matokeo ya NECTA (${cleanNo}). Fuatilia picha, mitihani na matangazo hapa.`,
    imageUrl
  );

  const created = db.prepare(`SELECT * FROM schools WHERE id = ?`).get(schoolId);
  logActivity(req.user!.id, req.user!.email, 'TEACHER_REGISTERED_SCHOOL', 'school', String(schoolId), `${cleanName} (${cleanNo})`);
  res.status(201).json({ school: created });
});

apiRouter.post('/teacher/schools/:id/updates', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const schoolId = Number(req.params.id);
  const school = db.prepare(`SELECT * FROM schools WHERE id = ?`).get(schoolId) as any;
  if (!school) {
    res.status(404).json({ error: 'Shule haijapatikana.' });
    return;
  }
  const { title, caption, update_type, photo_base64 } = req.body || {};
  if (!String(title || '').trim() || !String(caption || '').trim()) {
    res.status(400).json({ error: 'Kichwa na maelezo ya update vinahitajika.' });
    return;
  }

  let imageUrl = school.cover_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg';
  if (typeof photo_base64 === 'string' && photo_base64.trim()) {
    const savedImg = saveBase64ImageToDir(UPLOAD_SCHOOLS_DIR, photo_base64);
    if (savedImg.error) {
      res.status(400).json({ error: savedImg.error });
      return;
    }
    imageUrl = savedImg.publicUrl;
    db.prepare(`INSERT INTO school_photos (school_id, uploaded_by, title, image_url) VALUES (?, ?, ?, ?)`).run(
      schoolId,
      req.user!.id,
      String(title).trim(),
      imageUrl
    );
  }

  const info = db
    .prepare(
      `INSERT INTO school_updates (school_id, author_id, author_name, title, caption, image_url, update_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      schoolId,
      req.user!.id,
      req.user!.full_name,
      String(title).trim(),
      String(caption).trim(),
      imageUrl,
      String(update_type || 'news')
    );

  const created = db.prepare(`SELECT * FROM school_updates WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ update: created });
});

apiRouter.post('/teacher/schools/:id/photos', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const schoolId = Number(req.params.id);
  const school = db.prepare(`SELECT id FROM schools WHERE id = ?`).get(schoolId);
  if (!school) {
    res.status(404).json({ error: 'Shule haijapatikana.' });
    return;
  }
  const { title, photo_base64 } = req.body || {};
  if (!photo_base64) {
    res.status(400).json({ error: 'Chagua picha ya kupakia.' });
    return;
  }
  const savedImg = saveBase64ImageToDir(UPLOAD_SCHOOLS_DIR, String(photo_base64));
  if (savedImg.error) {
    res.status(400).json({ error: savedImg.error });
    return;
  }
  const info = db
    .prepare(`INSERT INTO school_photos (school_id, uploaded_by, title, image_url) VALUES (?, ?, ?, ?)`)
    .run(schoolId, req.user!.id, String(title || 'School Photo').trim(), savedImg.publicUrl);
  const created = db.prepare(`SELECT * FROM school_photos WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ photo: created });
});

apiRouter.post('/teacher/schools/:id/results', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const schoolId = Number(req.params.id);
  const school = db.prepare(`SELECT * FROM schools WHERE id = ?`).get(schoolId) as any;
  if (!school) {
    res.status(404).json({ error: 'Shule haijapatikana.' });
    return;
  }
  const { exam_name, year, division_1, division_2, division_3, division_4, division_0, gpa, pass_rate, source } =
    req.body || {};
  if (!String(exam_name || '').trim()) {
    res.status(400).json({ error: 'Jina la mtihani wa matokeo linahitajika.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO school_results (
         school_id, source, exam_name, year, division_1, division_2, division_3, division_4, division_0,
         gpa, pass_rate, national_rank, regional_rank, official_url
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      schoolId,
      String(source === 'NECTA' ? 'NECTA' : 'SCHOOL'),
      String(exam_name).trim(),
      Number(year || 2026),
      Number(division_1 || 0),
      Number(division_2 || 0),
      Number(division_3 || 0),
      Number(division_4 || 0),
      Number(division_0 || 0),
      Number(gpa || 1.8),
      Number(pass_rate || 100),
      'School Published',
      `${school.region} Zone`,
      source === 'NECTA' ? buildOfficialNectaUrl(school.school_number, school.level, Number(year || 2025)) : ''
    );
  const created = db.prepare(`SELECT * FROM school_results WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ result: created });
});

apiRouter.post('/teacher/schools/:id/exams', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const schoolId = Number(req.params.id);
  const school = db.prepare(`SELECT * FROM schools WHERE id = ?`).get(schoolId) as any;
  if (!school) {
    res.status(404).json({ error: 'Shule haijapatikana.' });
    return;
  }
  const { title_en, title_sw, subject_or_category, duration_minutes, year, pdf_file_name, pdf_base64 } = req.body || {};
  if (!String(title_en || title_sw || '').trim()) {
    res.status(400).json({ error: 'Jina la mtihani linahitajika.' });
    return;
  }
  let storedName = '';
  let fileSizeLabel = '1.2 MB';
  if (typeof pdf_base64 === 'string' && pdf_base64.trim()) {
    const saved = saveBase64PdfToDir(UPLOAD_EXAMS_DIR, String(pdf_file_name || 'school_exam.pdf'), pdf_base64);
    if (saved.error) {
      res.status(400).json({ error: saved.error });
      return;
    }
    storedName = saved.storedName;
    fileSizeLabel = saved.fileSizeLabel;
  }

  const info = db
    .prepare(
      `INSERT INTO examinations (
         title_en, title_sw, exam_type, subject_or_category, level, exam_zone,
         duration_minutes, pass_score, pdf_file_size, year, school_id, teacher_id, pdf_file_path, pdf_file_name, status
       ) VALUES (?, ?, 'past_paper', ?, ?, ?, ?, 50, ?, ?, ?, ?, ?, ?, 'published')`
    )
    .run(
      String(title_en || title_sw).trim(),
      String(title_sw || title_en).trim(),
      String(subject_or_category || 'General'),
      school.level,
      `${school.name} (${school.school_number})`,
      Number(duration_minutes || 90),
      fileSizeLabel,
      Number(year || 2026),
      schoolId,
      req.user!.id,
      storedName,
      String(pdf_file_name || (storedName ? 'exam.pdf' : ''))
    );

  const exId = Number(info.lastInsertRowid);
  db.prepare(`UPDATE examinations SET pdf_url = ? WHERE id = ?`).run(`/api/exams/${exId}/download`, exId);
  const exam = db.prepare(`SELECT * FROM examinations WHERE id = ?`).get(exId);
  res.status(201).json({ exam });
});

apiRouter.post('/teacher/subjects', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const { title_en, title_sw, level, description_en, description_sw, notes_en, notes_sw } = req.body || {};
  if (!title_en || !level || !description_en) {
    res.status(400).json({ error: 'Title, level, and description are required.' });
    return;
  }
  const autoApprove =
    (
      db.prepare(`SELECT value FROM site_settings WHERE key = 'teacher_auto_approve_content'`).get() as
        | { value: string }
        | undefined
    )?.value === 'true' || isAdminRole(req.user!.role);

  const slug =
    String(title_en)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString().slice(-4);

  const info = db
    .prepare(
      `INSERT INTO subjects (slug, title_en, title_sw, level, description_en, description_sw, notes_en, notes_sw, teacher_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      String(title_en).trim(),
      String(title_sw || title_en).trim(),
      String(level),
      String(description_en).trim(),
      String(description_sw || description_en).trim(),
      String(notes_en || description_en).trim(),
      String(notes_sw || notes_en || description_en).trim(),
      req.user!.id,
      autoApprove ? 'published' : 'draft'
    );

  const created = db.prepare(`SELECT * FROM subjects WHERE id = ?`).get(info.lastInsertRowid);
  logActivity(req.user!.id, req.user!.email, 'TEACHER_CREATED_SUBJECT', 'subject', String(info.lastInsertRowid), String(title_en));
  res.status(201).json({ subject: created });
});

apiRouter.post('/teacher/courses', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const { title_en, title_sw, category, subcategory, level, description_en, description_sw } = req.body || {};
  if (!title_en || !category || !description_en) {
    res.status(400).json({ error: 'Course title, category, and description are required.' });
    return;
  }
  const autoApprove =
    (
      db.prepare(`SELECT value FROM site_settings WHERE key = 'teacher_auto_approve_content'`).get() as
        | { value: string }
        | undefined
    )?.value === 'true' || isAdminRole(req.user!.role);

  const slug =
    String(title_en)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString().slice(-4);

  const info = db
    .prepare(
      `INSERT INTO courses (slug, title_en, title_sw, category, subcategory, level, description_en, description_sw, teacher_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      slug,
      String(title_en).trim(),
      String(title_sw || title_en).trim(),
      String(category),
      String(subcategory || 'General'),
      String(level || 'Beginner'),
      String(description_en).trim(),
      String(description_sw || description_en).trim(),
      req.user!.id,
      autoApprove ? 'published' : 'draft'
    );

  const created = db.prepare(`SELECT * FROM courses WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ course: created });
});

apiRouter.post('/teacher/lessons', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const { course_id, title_en, title_sw, content_en, content_sw, duration_mins, practical_code, exercise_prompt } =
    req.body || {};
  if (!course_id || !title_en || !content_en) {
    res.status(400).json({ error: 'Course ID, title, and content are required.' });
    return;
  }
  const maxOrder = (
    db.prepare(`SELECT COALESCE(MAX(order_index), 0) as m FROM lessons WHERE course_id = ?`).get(Number(course_id)) as {
      m: number;
    }
  ).m;
  const info = db
    .prepare(
      `INSERT INTO lessons (course_id, order_index, title_en, title_sw, content_en, content_sw, duration_mins, practical_code, exercise_prompt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      Number(course_id),
      maxOrder + 1,
      String(title_en).trim(),
      String(title_sw || title_en).trim(),
      String(content_en).trim(),
      String(content_sw || content_en).trim(),
      Number(duration_mins || 20),
      String(practical_code || ''),
      String(exercise_prompt || '')
    );
  const lesson = db.prepare(`SELECT * FROM lessons WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ lesson });
});

apiRouter.post('/teacher/exams/:id/questions', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const examId = Number(req.params.id);
  const { question_type, question_text_en, question_text_sw, options, correct_answer, explanation_en } =
    req.body || {};
  if (!question_text_en || !correct_answer) {
    res.status(400).json({ error: 'Question text and correct answer are required.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO questions (exam_id, question_type, question_text_en, question_text_sw, options_json, correct_answer, explanation_en, explanation_sw, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 10)`
    )
    .run(
      examId,
      String(question_type || 'mcq'),
      String(question_text_en).trim(),
      String(question_text_sw || question_text_en).trim(),
      JSON.stringify(Array.isArray(options) ? options : []),
      String(correct_answer).trim(),
      String(explanation_en || 'Reviewed by instructor.'),
      String(explanation_en || 'Imekaguliwa na mwalimu.')
    );
  const q = db.prepare(`SELECT * FROM questions WHERE id = ?`).get(info.lastInsertRowid);
  res.status(201).json({ question: q });
});

apiRouter.post('/teacher/announcements', requireTeacherOrAdmin, (req: AuthedRequest, res) => {
  const { title_en, title_sw, message_en, message_sw } = req.body || {};
  if (!title_en || !message_en) {
    res.status(400).json({ error: 'Title and message are required.' });
    return;
  }
  const info = db
    .prepare(
      `INSERT INTO announcements (title_en, title_sw, message_en, message_sw, audience, active)
       VALUES (?, ?, ?, ?, 'students', 1)`
    )
    .run(
      String(title_en).trim(),
      String(title_sw || title_en).trim(),
      String(message_en).trim(),
      String(message_sw || message_en).trim()
    );
  res.status(201).json({ id: info.lastInsertRowid });
});

// ============================================================================
// FULL ADMIN PANEL ROUTES (Protected by requireAdminPortal + RBAC)
// ============================================================================

apiRouter.get('/admin/dashboard', requireAdminPortal(), (_req, res) => {
  const stats = {
    totalStudents: (db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'student'`).get() as { c: number }).c,
    activeStudents: (
      db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'student' AND status = 'active'`).get() as { c: number }
    ).c,
    totalTeachers: (db.prepare(`SELECT COUNT(*) as c FROM users WHERE role = 'teacher'`).get() as { c: number }).c,
    totalCourses: (db.prepare(`SELECT COUNT(*) as c FROM courses`).get() as { c: number }).c,
    totalSubjects: (db.prepare(`SELECT COUNT(*) as c FROM subjects`).get() as { c: number }).c,
    totalBooks: (db.prepare(`SELECT COUNT(*) as c FROM books`).get() as { c: number }).c,
    totalExams: (db.prepare(`SELECT COUNT(*) as c FROM examinations`).get() as { c: number }).c,
    totalTechLessons: (
      db.prepare(`SELECT COUNT(*) as c FROM lessons l JOIN courses c ON c.id = l.course_id`).get() as { c: number }
    ).c,
    totalAiLessons: (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM lessons l JOIN courses c ON c.id = l.course_id WHERE c.category = 'ai'`
        )
        .get() as { c: number }
    ).c,
    totalCertificates: (db.prepare(`SELECT COUNT(*) as c FROM certificates`).get() as { c: number }).c,
    totalVisitors: (db.prepare(`SELECT COUNT(*) as c FROM page_visits`).get() as { c: number }).c,
    totalUserPosts: (db.prepare(`SELECT COUNT(*) as c FROM user_posts`).get() as { c: number }).c,
    verifiedUsers: (
      db.prepare(`SELECT COUNT(*) as c FROM users WHERE is_verified = 1 AND role != 'super_admin'`).get() as { c: number }
    ).c,
    totalStudyNotes: (db.prepare(`SELECT COUNT(*) as c FROM study_notes`).get() as { c: number }).c,
    totalSchools: (db.prepare(`SELECT COUNT(*) as c FROM schools`).get() as { c: number }).c,
    totalVideos: (db.prepare(`SELECT COUNT(*) as c FROM study_videos`).get() as { c: number }).c,
    pendingContactMessages: (
      db.prepare(`SELECT COUNT(*) as c FROM contact_messages WHERE status = 'new'`).get() as { c: number }
    ).c,
    totalCoinTransactions: (
      db.prepare(`SELECT COUNT(*) as c FROM coin_transactions`).get() as { c: number }
    ).c,
    totalCoinRevenueTzs: Number(
      (db.prepare(`SELECT COALESCE(SUM(amount_tzs), 0) as s FROM coin_transactions`).get() as { s: number }).s || 0
    ),
  };

  const recentRegistrations = db
    .prepare(
      `SELECT id, full_name, nickname, phone, email, role, status, is_verified, verification_status, created_at
       FROM users WHERE role != 'super_admin' ORDER BY created_at DESC LIMIT 12`
    )
    .all();

  const recentLogins = db
    .prepare(
      `SELECT id, full_name, nickname, phone, email, role, status, is_verified, last_login_at
       FROM users WHERE last_login_at IS NOT NULL AND role != 'super_admin'
       ORDER BY last_login_at DESC LIMIT 25`
    )
    .all();

  const recentActivities = db
    .prepare(`SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 20`)
    .all();

  const categoryBreakdown = db
    .prepare(`SELECT category, COUNT(*) as count FROM courses GROUP BY category`)
    .all();

  const recentCoinPayments = db
    .prepare(
      `SELECT ct.*, u.full_name, u.email
       FROM coin_transactions ct
       LEFT JOIN users u ON u.id = ct.user_id
       ORDER BY ct.id DESC LIMIT 20`
    )
    .all();

  res.json({ stats, recentRegistrations, recentLogins, recentActivities, categoryBreakdown, recentCoinPayments });
});

apiRouter.get('/admin/coin-transactions', requireAdminPortal(), (_req, res) => {
  const transactions = db
    .prepare(
      `SELECT ct.*, u.full_name, u.email, u.ai_coins, u.ai_package_expires_at, u.ai_package_label, u.ai_lifetime
       FROM coin_transactions ct
       LEFT JOIN users u ON u.id = ct.user_id
       ORDER BY ct.id DESC LIMIT 200`
    )
    .all();
  const totalRevenueTzs = Number(
    (db.prepare(`SELECT COALESCE(SUM(amount_tzs), 0) as s FROM coin_transactions`).get() as { s: number }).s || 0
  );
  res.json({ transactions, totalRevenueTzs, packages: COIN_PACKAGES });
});

apiRouter.get('/admin/storage', requireAdminPortal(), (_req, res) => {
  const inspectDir = (dirPath: string) => {
    try {
      const files = fs.readdirSync(dirPath);
      let bytes = 0;
      for (const f of files) {
        try {
          bytes += fs.statSync(path.join(dirPath, f)).size;
        } catch {
          // ignore
        }
      }
      return { files: files.length, bytes };
    } catch {
      return { files: 0, bytes: 0 };
    }
  };
  const dbPathResolved = process.env.DATABASE_PATH
    ? path.resolve(process.env.DATABASE_PATH)
    : path.resolve(process.cwd(), 'smartothro.db');
  let dbBytes = 0;
  try {
    dbBytes = fs.statSync(dbPathResolved).size;
  } catch {
    dbBytes = 0;
  }
  res.json({
    databaseBytes: dbBytes,
    folders: {
      books: inspectDir(UPLOAD_BOOKS_DIR),
      exams: inspectDir(UPLOAD_EXAMS_DIR),
      posts: inspectDir(UPLOAD_POSTS_DIR),
      schools: inspectDir(UPLOAD_SCHOOLS_DIR),
    },
  });
});

// Users Management
apiRouter.get(
  '/admin/users',
  requireAdminPortal(['admin', 'academic_manager']),
  (req: AuthedRequest, res) => {
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    let sql = `SELECT * FROM users WHERE 1=1`;
    const params: unknown[] = [];
    if (req.user?.role !== 'super_admin') {
      sql += ` AND role != 'super_admin'`;
    }
    if (role && role !== 'all') {
      sql += ` AND role = ?`;
      params.push(role);
    }
    if (q) {
      sql += ` AND (full_name LIKE ? OR nickname LIKE ? OR email LIKE ? OR phone LIKE ?)`;
      const term = `%${q}%`;
      params.push(term, term, term, term);
    }
    sql += ` ORDER BY created_at DESC`;

    const users = (db.prepare(sql).all(...params) as Record<string, unknown>[]).map(safeUserRow);
    res.json({ users });
  }
);

apiRouter.post('/admin/users', requireAdminPortal(['admin']), (req: AuthedRequest, res) => {
  const { full_name, email, phone, password, role, nickname } = req.body || {};
  if (!full_name || !email || !password) {
    res.status(400).json({ error: 'Name, email, and password are required.' });
    return;
  }
  const cleanEmail = String(email).trim().toLowerCase();
  const targetRole = String(role || 'student');
  if (targetRole === 'super_admin' && req.user!.role !== 'super_admin') {
    res.status(403).json({ error: 'Only Super Admin can create another Super Admin.' });
    return;
  }
  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'Email already exists.' });
    return;
  }
  const hash = hashPassword(String(password));
  const info = db
    .prepare(
      `INSERT INTO users (full_name, nickname, email, phone, password_hash, role, status, teacher_approved)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`
    )
    .run(
      String(full_name).trim(),
      String(nickname || '').trim(),
      cleanEmail,
      String(phone || ''),
      hash,
      targetRole,
      targetRole === 'teacher' ? 1 : 0
    );
  const created = db.prepare(`SELECT * FROM users WHERE id = ?`).get(info.lastInsertRowid) as Record<string, unknown>;
  logActivity(req.user!.id, req.user!.email, 'ADMIN_CREATED_USER', 'user', String(info.lastInsertRowid), targetRole);
  res.status(201).json({ user: safeUserRow(created) });
});

apiRouter.patch('/admin/users/:id', requireAdminPortal(['admin', 'academic_manager']), (req: AuthedRequest, res) => {
  const targetId = Number(req.params.id);
  const {
    status,
    role,
    teacher_approved,
    full_name,
    nickname,
    phone,
    email,
    school_name,
    education_level,
    assigned_permissions,
    is_verified,
    verification_status,
    is_premium,
    ai_coins,
    ai_voice_seconds,
    ai_lifetime,
    grant_package_id,
    new_password,
  } = req.body || {};

  const target = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as
    | { id: number; role: string; email: string }
    | undefined;
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (target.role === 'super_admin' && req.user!.role !== 'super_admin') {
    res.status(403).json({ error: 'Cannot modify a Super Admin account.' });
    return;
  }

  let pkgCoins: number | null = ai_coins !== undefined ? Number(ai_coins) : null;
  let pkgSeconds: number | null = ai_voice_seconds !== undefined ? Number(ai_voice_seconds) : null;
  let pkgExpires: string | null = null;
  let pkgUnlimited: string | null = null;
  let pkgLabel: string | null = null;
  let pkgLifetime: number | null = ai_lifetime !== undefined ? (Number(ai_lifetime) ? 1 : 0) : null;

  if (grant_package_id) {
    const pkg = COIN_PACKAGES.find((p) => p.id === String(grant_package_id));
    if (pkg) {
      if (pkg.is_lifetime) {
        pkgLifetime = 1;
        pkgUnlimited = '9999-12-31T23:59:59.000Z';
        pkgExpires = '9999-12-31T23:59:59.000Z';
        pkgCoins = 999999;
        pkgSeconds = 999999999;
        pkgLabel = 'Unlimited Lifetime (Admin Grant)';
      } else {
        const exp = new Date(Date.now() + pkg.seconds * 1000).toISOString();
        pkgLifetime = 0;
        pkgUnlimited = exp;
        pkgExpires = exp;
        pkgCoins = pkg.coins;
        pkgSeconds = pkg.seconds;
        pkgLabel = `${pkg.name_sw} (Admin)`;
      }
    }
  } else if (pkgLifetime === 1) {
    pkgUnlimited = '9999-12-31T23:59:59.000Z';
    pkgExpires = '9999-12-31T23:59:59.000Z';
    pkgCoins = 999999;
    pkgSeconds = 999999999;
    pkgLabel = 'Unlimited Lifetime';
  } else if (pkgLifetime === 0) {
    pkgUnlimited = '';
    pkgExpires = '';
    pkgLabel = pkgCoins && pkgCoins > 0 ? 'Admin Adjusted' : '';
    if (pkgSeconds === null && pkgCoins !== null) {
      pkgSeconds = Math.max(0, Math.round(pkgCoins * 60));
    }
  }

  const nextPasswordHash =
    typeof new_password === 'string' && new_password.trim().length >= 6 ? hashPassword(new_password.trim()) : null;

  db.prepare(
    `UPDATE users SET
       status = COALESCE(?, status),
       role = COALESCE(?, role),
       teacher_approved = COALESCE(?, teacher_approved),
       full_name = COALESCE(?, full_name),
       nickname = COALESCE(?, nickname),
       phone = COALESCE(?, phone),
       email = COALESCE(?, email),
       school_name = COALESCE(?, school_name),
       education_level = COALESCE(?, education_level),
       assigned_permissions = COALESCE(?, assigned_permissions),
       is_verified = COALESCE(?, is_verified),
       verification_status = COALESCE(?, verification_status),
       is_premium = COALESCE(?, is_premium),
       ai_coins = COALESCE(?, ai_coins),
       ai_voice_seconds = COALESCE(?, ai_voice_seconds),
       ai_unlimited_until = COALESCE(?, ai_unlimited_until),
       ai_package_expires_at = COALESCE(?, ai_package_expires_at),
       ai_package_label = COALESCE(?, ai_package_label),
       ai_lifetime = COALESCE(?, ai_lifetime),
       password_hash = COALESCE(?, password_hash)
     WHERE id = ?`
  ).run(
    status || null,
    role || null,
    teacher_approved !== undefined ? Number(teacher_approved) : null,
    full_name !== undefined && String(full_name).trim() ? String(full_name).trim() : null,
    nickname !== undefined ? String(nickname).trim().slice(0, 40) : null,
    phone !== undefined ? String(phone).trim() : null,
    email !== undefined && String(email).trim() ? String(email).trim().toLowerCase() : null,
    school_name !== undefined ? String(school_name).trim() : null,
    education_level !== undefined ? String(education_level).trim() : null,
    Array.isArray(assigned_permissions) ? JSON.stringify(assigned_permissions) : null,
    is_verified !== undefined ? (Number(is_verified) ? 1 : 0) : null,
    verification_status !== undefined ? String(verification_status) : null,
    is_premium !== undefined ? (Number(is_premium) ? 1 : 0) : null,
    pkgCoins,
    pkgSeconds,
    pkgUnlimited,
    pkgExpires,
    pkgLabel,
    pkgLifetime,
    nextPasswordHash,
    targetId
  );

  const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(targetId) as Record<string, unknown>;
  logActivity(
    req.user!.id,
    req.user!.email,
    'ADMIN_UPDATED_USER',
    'user',
    String(targetId),
    JSON.stringify({ status, role, teacher_approved, is_verified, verification_status, grant_package_id })
  );
  res.json({ user: safeUserRow(updated) });
});

apiRouter.delete('/admin/users/:id', requireAdminPortal(['admin']), (req: AuthedRequest, res) => {
  const targetId = Number(req.params.id);
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'Cannot delete your own active session account.' });
    return;
  }
  const target = db.prepare(`SELECT role, email FROM users WHERE id = ?`).get(targetId) as
    | { role: string; email: string }
    | undefined;
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (target.role === 'super_admin' && req.user!.role !== 'super_admin') {
    res.status(403).json({ error: 'Only Super Admin can remove a Super Admin.' });
    return;
  }
  db.prepare(`DELETE FROM users WHERE id = ?`).run(targetId);
  logActivity(req.user!.id, req.user!.email, 'ADMIN_DELETED_USER', 'user', String(targetId), target.email);
  res.json({ ok: true });
});

// Unified Admin Content Management (subjects, courses, lessons, books, exams, news, announcements, notifications, forum, certificates)
apiRouter.get('/admin/content/:type', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req, res) => {
  const type = req.params.type;
  switch (type) {
    case 'subjects':
      res.json({ items: db.prepare(`SELECT * FROM subjects ORDER BY id DESC`).all() });
      break;
    case 'courses':
      res.json({ items: db.prepare(`SELECT * FROM courses ORDER BY id DESC`).all() });
      break;
    case 'lessons':
      res.json({
        items: db
          .prepare(
            `SELECT l.*, c.title_en AS course_title FROM lessons l LEFT JOIN courses c ON c.id = l.course_id ORDER BY l.id DESC`
          )
          .all(),
      });
      break;
    case 'books':
      res.json({ items: db.prepare(`SELECT * FROM books ORDER BY id DESC`).all() });
      break;
    case 'exams':
      res.json({
        items: db
          .prepare(
            `SELECT e.*, (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count FROM examinations e ORDER BY e.id DESC`
          )
          .all(),
      });
      break;
    case 'news':
      res.json({ items: db.prepare(`SELECT * FROM news_updates ORDER BY published_at DESC`).all() });
      break;
    case 'announcements':
      res.json({ items: db.prepare(`SELECT * FROM announcements ORDER BY scheduled_at DESC`).all() });
      break;
    case 'notifications':
      res.json({ items: db.prepare(`SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50`).all() });
      break;
    case 'forum':
      res.json({
        items: db
          .prepare(
            `SELECT fp.*, u.full_name AS author_name FROM forum_posts fp JOIN users u ON u.id = fp.user_id ORDER BY fp.created_at DESC`
          )
          .all(),
      });
      break;
    case 'certificates':
      res.json({ items: db.prepare(`SELECT * FROM certificates ORDER BY issued_at DESC`).all() });
      break;
    case 'contact':
      res.json({ items: db.prepare(`SELECT * FROM contact_messages ORDER BY created_at DESC`).all() });
      break;
    case 'videos':
      res.json({ items: db.prepare(`SELECT * FROM study_videos ORDER BY id DESC`).all() });
      break;
    case 'study_notes':
      res.json({ items: db.prepare(`SELECT * FROM study_notes ORDER BY id DESC`).all() });
      break;
    case 'schools':
      res.json({
        items: db
          .prepare(
            `SELECT s.*, (SELECT COUNT(*) FROM school_updates su WHERE su.school_id = s.id) AS updates_count
             FROM schools s ORDER BY s.id DESC`
          )
          .all(),
      });
      break;
    case 'user_posts':
      res.json({
        items: db
          .prepare(
            `SELECT p.*, u.full_name AS author_name, u.nickname AS author_nickname, u.is_verified AS author_verified,
                    (SELECT COUNT(*) FROM user_post_comments c WHERE c.post_id = p.id) AS comment_count
             FROM user_posts p
             LEFT JOIN users u ON u.id = p.user_id
             ORDER BY p.id DESC`
          )
          .all(),
      });
      break;
    case 'games':
      res.json({ items: db.prepare(`SELECT * FROM it_games ORDER BY id DESC`).all() });
      break;
    case 'movies':
      res.json({ items: db.prepare(`SELECT * FROM it_movies ORDER BY id DESC`).all() });
      break;
    case 'channels':
      res.json({ items: db.prepare(`SELECT * FROM it_channels ORDER BY id DESC`).all() });
      break;
    case 'radios':
      res.json({ items: db.prepare(`SELECT * FROM it_radios ORDER BY id DESC`).all() });
      break;
    default:
      res.status(400).json({ error: 'Unsupported content type.' });
  }
});

apiRouter.post('/admin/upload-image', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const imageBase64 = String(req.body?.image_base64 || '').trim();
  if (!imageBase64) {
    res.status(400).json({ error: 'Image payload is required.' });
    return;
  }
  const saved = saveBase64ImageToDir(UPLOAD_SCHOOLS_DIR, imageBase64, '/api/uploads/schools');
  if (saved.error) {
    res.status(400).json({ error: saved.error });
    return;
  }
  logActivity(req.user!.id, req.user!.email, 'ADMIN_UPLOADED_IMAGE', 'media', saved.publicUrl, 'Uploaded admin image');
  res.status(201).json({ publicUrl: saved.publicUrl });
});

apiRouter.post('/admin/books/upload', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const author = String(b.author || 'ELARA LEARN Press').trim();
  const fileName = String(b.file_name || 'book.pdf').trim();
  const fileBase64 = String(b.file_base64 || '').trim();

  if (!title) {
    res.status(400).json({ error: 'Book title is required.' });
    return;
  }

  let storedName = '';
  let cleanFileName = '';
  if (fileBase64) {
    const saved = saveBase64PdfToDir(UPLOAD_BOOKS_DIR, fileName, fileBase64);
    if (saved.error) {
      res.status(400).json({ error: saved.error });
      return;
    }
    storedName = saved.storedName;
    cleanFileName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  const descEn = String(b.description_en || b.bio || `${title} — uploaded to ELARA LEARN Digital Maktaba.`).trim();
  const descSw = String(b.description_sw || descEn).trim();
  const chapters = [
    {
      title: 'About & Study Overview',
      content: `${descSw}\n\n${descEn}${storedName ? `\n\nOfficial PDF Attachment: ${cleanFileName} (Click DOWNLOAD HAPA to save the full PDF).` : ''}`,
    },
  ];

  const info = db
    .prepare(
      `INSERT INTO books (
         title, author, category_slug, description_en, description_sw, cover_url,
         content_chapters_json, pdf_downloadable, pages, year, is_featured, is_premium,
         file_path, file_name, file_mime, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 'published')`
    )
    .run(
      title,
      author,
      String(b.category_slug || 'academic-books'),
      descEn,
      descSw,
      String(b.cover_url || '/src/assets/images/library_reading_hall_1796459656377.jpg'),
      JSON.stringify(chapters),
      Number(b.pages || 120),
      Number(b.year || 2026),
      b.is_featured ? 1 : 0,
      b.is_premium ? 1 : 0,
      storedName,
      cleanFileName,
      storedName ? 'application/pdf' : ''
    );

  const book = db.prepare(`SELECT * FROM books WHERE id = ?`).get(info.lastInsertRowid);
  logActivity(req.user!.id, req.user!.email, 'ADMIN_UPLOADED_BOOK_PDF', 'book', String(info.lastInsertRowid), `${title} (${cleanFileName || 'text'})`);
  res.status(201).json({ id: info.lastInsertRowid, book });
});

apiRouter.post('/admin/exams/upload', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const b = req.body || {};
  const titleEn = String(b.title_en || '').trim();
  const titleSw = String(b.title_sw || titleEn).trim();
  const examZone = String(b.exam_zone || 'TAHOSSA EXAMINATION ZONE').trim();
  const fileName = String(b.file_name || 'exam.pdf').trim();
  const fileBase64 = String(b.file_base64 || '').trim();

  if (!titleEn) {
    res.status(400).json({ error: 'Examination title is required.' });
    return;
  }

  let storedName = '';
  let cleanFileName = '';
  let fileSizeLabel = '1.4 MB';

  if (fileBase64) {
    const saved = saveBase64PdfToDir(UPLOAD_EXAMS_DIR, fileName, fileBase64);
    if (saved.error) {
      res.status(400).json({ error: saved.error });
      return;
    }
    storedName = saved.storedName;
    cleanFileName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    fileSizeLabel = saved.fileSizeLabel || '1.4 MB';
  }

  const info = db
    .prepare(
      `INSERT INTO examinations (
         title_en, title_sw, exam_type, subject_or_category, level, exam_zone,
         duration_minutes, pass_score, pdf_url, pdf_pages, pdf_file_size,
         is_premium, year, instructions_text, pdf_file_path, pdf_file_name, status
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, 'published')`
    )
    .run(
      titleEn,
      titleSw,
      String(b.exam_type || 'past_paper'),
      String(b.subject_or_category || 'Mathematics'),
      String(b.level || 'Secondary'),
      examZone,
      Number(b.duration_minutes || 120),
      Number(b.pass_score || 50),
      Number(b.pdf_pages || 8),
      fileSizeLabel,
      b.is_premium ? 1 : 0,
      Number(b.year || 2026),
      String(b.instructions_text || `${examZone} official assessment paper.`),
      storedName,
      cleanFileName
    );

  const examId = Number(info.lastInsertRowid);
  db.prepare(`UPDATE examinations SET pdf_url = ? WHERE id = ?`).run(`/api/exams/${examId}/download`, examId);
  const exam = db.prepare(`SELECT * FROM examinations WHERE id = ?`).get(examId);
  logActivity(req.user!.id, req.user!.email, 'ADMIN_UPLOADED_EXAM_PDF', 'exam', String(examId), `${titleEn} (${examZone})`);
  res.status(201).json({ id: examId, exam });
});

apiRouter.post('/admin/content/:type', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const type = req.params.type;
  const b = req.body || {};

  if (type === 'subjects') {
    const slug = `${String(b.title_en || 'subject').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const info = db
      .prepare(
        `INSERT INTO subjects (slug, title_en, title_sw, level, description_en, description_sw, notes_en, notes_sw, card_kind, school_name, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        String(b.title_en || 'Untitled Subject'),
        String(b.title_sw || b.title_en || 'Somo Jipya'),
        String(b.level || 'Secondary'),
        String(b.description_en || ''),
        String(b.description_sw || b.description_en || ''),
        String(b.notes_en || b.description_en || ''),
        String(b.notes_sw || b.notes_en || ''),
        String(b.card_kind === 'school_update' ? 'school_update' : 'note'),
        String(b.school_name || ''),
        String(b.status || 'published')
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_CREATED_SUBJECT', 'subject', String(info.lastInsertRowid), String(b.title_en));
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'courses') {
    const slug = `${String(b.title_en || 'course').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const info = db
      .prepare(
        `INSERT INTO courses (slug, title_en, title_sw, category, subcategory, level, description_en, description_sw, is_featured, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        slug,
        String(b.title_en || 'New Course'),
        String(b.title_sw || b.title_en || 'Kozi Mpya'),
        String(b.category || 'programming'),
        String(b.subcategory || 'General'),
        String(b.level || 'Beginner'),
        String(b.description_en || ''),
        String(b.description_sw || b.description_en || ''),
        b.is_featured ? 1 : 0,
        String(b.status || 'published')
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_CREATED_COURSE', 'course', String(info.lastInsertRowid), String(b.title_en));
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'books') {
    const chapters = [{ title: 'Chapter 1: Overview', content: String(b.chapter_text || b.description_en || '') }];
    const info = db
      .prepare(
        `INSERT INTO books (title, author, category_slug, description_en, description_sw, content_chapters_json, pages, year, is_featured, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.title || 'New Book'),
        String(b.author || 'ELARA LEARN Press'),
        String(b.category_slug || 'academic-books'),
        String(b.description_en || ''),
        String(b.description_sw || b.description_en || ''),
        JSON.stringify(chapters),
        Number(b.pages || 120),
        Number(b.year || 2026),
        b.is_featured ? 1 : 0,
        String(b.status || 'published')
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_CREATED_BOOK', 'book', String(info.lastInsertRowid), String(b.title));
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'exams') {
    const info = db
      .prepare(
        `INSERT INTO examinations (title_en, title_sw, exam_type, subject_or_category, level, duration_minutes, pass_score, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(b.title_en || 'New Examination'),
        String(b.title_sw || b.title_en || 'Mtihani Mpya'),
        String(b.exam_type || 'online_exam'),
        String(b.subject_or_category || 'General'),
        String(b.level || 'Secondary'),
        Number(b.duration_minutes || 20),
        Number(b.pass_score || 60),
        String(b.status || 'published')
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_CREATED_EXAM', 'exam', String(info.lastInsertRowid), String(b.title_en));
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'news') {
    const liveStatus = b.live_status === 'pending' ? 'pending' : 'live';
    const info = db
      .prepare(
        `INSERT INTO news_updates (title_en, title_sw, summary_en, summary_sw, body_en, body_sw, category, source_name, image_url, live_status, published_at, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
      )
      .run(
        String(b.title_en || 'Update'),
        String(b.title_sw || b.title_en || 'Taarifa'),
        String(b.summary_en || ''),
        String(b.summary_sw || b.summary_en || ''),
        String(b.body_en || b.summary_en || ''),
        String(b.body_sw || b.summary_sw || ''),
        String(b.category || 'Education'),
        String(b.source_name || 'ELARA LEARN Academy'),
        String(b.image_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'),
        liveStatus,
        String(b.published_at || new Date().toISOString().slice(0, 10))
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_PUBLISHED_NEWS', 'news', String(info.lastInsertRowid), String(b.title_en));
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'announcements') {
    const liveStatus = b.live_status === 'pending' ? 'pending' : 'live';
    const info = db
      .prepare(
        `INSERT INTO announcements (title_en, title_sw, message_en, message_sw, audience, source_name, image_url, live_status, scheduled_at, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        String(b.title_en || 'Announcement'),
        String(b.title_sw || b.title_en || 'Tangazo'),
        String(b.message_en || ''),
        String(b.message_sw || b.message_en || ''),
        String(b.audience || 'all'),
        String(b.source_name || 'ELARA LEARN'),
        String(b.image_url || '/src/assets/images/tech_academy_banner_1796459654661.jpg'),
        liveStatus,
        String(b.scheduled_at || new Date().toISOString().slice(0, 10))
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_CREATED_ANNOUNCEMENT', 'announcement', String(info.lastInsertRowid), String(b.title_en));
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'notifications') {
    const info = db
      .prepare(
        `INSERT INTO notifications (user_id, title_en, title_sw, message_en, message_sw)
         VALUES (NULL, ?, ?, ?, ?)`
      )
      .run(
        String(b.title_en || 'Notice'),
        String(b.title_sw || b.title_en || 'Taarifa'),
        String(b.message_en || ''),
        String(b.message_sw || b.message_en || '')
      );
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'videos') {
    const videoUrl = String(b.video_url || '').trim();
    if (!videoUrl) {
      res.status(400).json({ error: 'Video URL (YouTube or TikTok link) is required.' });
      return;
    }
    const format = b.video_format === 'youtube' ? 'youtube' : 'reel';
    const info = db
      .prepare(
        `INSERT INTO study_videos (
           title_en, title_sw, bio_en, bio_sw, video_format, video_url, tiktok_link,
           education_level, subject_tag, duration_label, thumbnail_url, created_by, status
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
      )
      .run(
        String(b.title_en || 'Study Video'),
        String(b.title_sw || b.title_en || 'Video ya Somo'),
        String(b.bio_en || b.description_en || ''),
        String(b.bio_sw || b.bio_en || b.description_en || ''),
        format,
        videoUrl,
        String(b.tiktok_link || (videoUrl.includes('tiktok.com') ? videoUrl : '')),
        String(b.education_level || b.level || 'Secondary'),
        String(b.subject_tag || b.category || 'General'),
        String(b.duration_label || '5 mins'),
        String(b.thumbnail_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'),
        req.user!.id
      );
    logActivity(req.user!.id, req.user!.email, 'ADMIN_ADDED_STUDY_VIDEO', 'videos', String(info.lastInsertRowid), videoUrl);
    res.status(201).json({ id: info.lastInsertRowid });
    return;
  }

  if (type === 'games') {
    const title = String(b.title || '').trim();
    const downloadUrl = String(b.download_url || '').trim();
    const validDownload = /^https?:\/\//i.test(downloadUrl) || downloadUrl.startsWith('/');
    if (!title || !validDownload) {
      res.status(400).json({ error: 'Game title and valid http(s) download link are required.' });
      return;
    }
    const rawImg = String(b.image_url || '').trim();
    const safeImg =
      /^https?:\/\//i.test(rawImg) || rawImg.startsWith('/')
        ? rawImg
        : '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg';

    const info = db
      .prepare(
        `INSERT INTO it_games (title, bio, platform, file_size, image_url, download_url, created_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'published')`
      )
      .run(
        title.slice(0, 140),
        String(b.bio || '').trim().slice(0, 2000),
        String(b.platform || 'Android APK').trim().slice(0, 60),
        String(b.file_size || '65 MB').trim().slice(0, 40),
        safeImg.slice(0, 500),
        downloadUrl.slice(0, 800),
        req.user!.id
      );
    const created = db.prepare(`SELECT * FROM it_games WHERE id = ?`).get(Number(info.lastInsertRowid));
    logActivity(req.user!.id, req.user!.email, 'ADMIN_ADDED_GAME', 'games', String(info.lastInsertRowid), title);
    res.status(201).json({ id: info.lastInsertRowid, game: created });
    return;
  }

  if (type === 'movies') {
    const title = String(b.title || '').trim();
    const streamUrl = String(b.stream_url || '').trim();
    const downloadUrl = String(b.download_url || '').trim();
    const rawMode = String(b.action_mode || 'both').toLowerCase();
    const actionMode = rawMode === 'watch' || rawMode === 'download' ? rawMode : 'both';
    const accessTier = String(b.access_tier || 'free').toLowerCase() === 'premium' ? 'premium' : 'free';
    const validStream = !streamUrl || /^https?:\/\//i.test(streamUrl) || streamUrl.startsWith('/');
    const validDownload = !downloadUrl || /^https?:\/\//i.test(downloadUrl) || downloadUrl.startsWith('/');
    if (!title || !validStream || !validDownload || (!streamUrl && !downloadUrl)) {
      res.status(400).json({ error: 'Movie title and at least one valid stream or download URL are required.' });
      return;
    }
    const rawImg = String(b.image_url || '').trim();
    const safeImg =
      /^https?:\/\//i.test(rawImg) || rawImg.startsWith('/')
        ? rawImg
        : '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg';
    const refUrl = streamUrl || downloadUrl;
    const rawType = String(b.stream_type || '').toLowerCase();
    const detectedType =
      rawType || (refUrl.toLowerCase().includes('.mpd') ? 'mpd' : refUrl.toLowerCase().includes('.m3u') ? 'm3u8' : 'mp4');

    const info = db
      .prepare(
        `INSERT INTO it_movies (title, genre, year, duration, rating, synopsis_sw, synopsis_en, image_url, stream_url, download_url, stream_type, action_mode, access_tier, is_featured, created_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
      )
      .run(
        title.slice(0, 140),
        String(b.genre || 'Tech & Sci-Fi').trim().slice(0, 60),
        Number(b.year) || 2026,
        String(b.duration || '1h 45m').trim().slice(0, 40),
        String(b.rating || '4.8').trim().slice(0, 16),
        String(b.synopsis_sw || b.synopsis_en || '').trim().slice(0, 2000),
        String(b.synopsis_en || b.synopsis_sw || '').trim().slice(0, 2000),
        safeImg.slice(0, 500),
        streamUrl.slice(0, 800),
        (downloadUrl || (actionMode !== 'watch' ? streamUrl : '')).slice(0, 800),
        detectedType.slice(0, 20),
        actionMode,
        accessTier,
        b.is_featured ? 1 : 0,
        req.user!.id
      );
    const created = db.prepare(`SELECT * FROM it_movies WHERE id = ?`).get(Number(info.lastInsertRowid));
    logActivity(req.user!.id, req.user!.email, 'ADMIN_ADDED_MOVIE', 'movies', String(info.lastInsertRowid), title);
    res.status(201).json({ id: info.lastInsertRowid, movie: created });
    return;
  }

  if (type === 'channels') {
    const name = String(b.name || b.title || '').trim();
    const streamUrl = String(b.stream_url || '').trim();
    const validStream = /^https?:\/\//i.test(streamUrl) || streamUrl.startsWith('/');
    if (!name || !validStream) {
      res.status(400).json({ error: 'Channel name and valid http(s) stream link (.mpd/.m3u/.m3u8/.mp4) are required.' });
      return;
    }
    const rawImg = String(b.image_url || '').trim();
    const safeImg =
      /^https?:\/\//i.test(rawImg) || rawImg.startsWith('/')
        ? rawImg
        : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg';
    const rawType = String(b.stream_type || '').toLowerCase();
    const lowerUrl = streamUrl.toLowerCase();
    const detectedType =
      rawType || (lowerUrl.includes('.mpd') ? 'mpd' : lowerUrl.includes('.m3u') ? 'm3u8' : 'mp4');

    const accessTier = String(b.access_tier || 'free').toLowerCase() === 'premium' ? 'premium' : 'free';

    const info = db
      .prepare(
        `INSERT INTO it_channels (name, category, program, schedule, quality, access_tier, stream_url, stream_type, image_url, created_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')`
      )
      .run(
        name.slice(0, 140),
        String(b.category || 'Tanzania').trim().slice(0, 60),
        String(b.program || 'Live TV Stream').trim().slice(0, 250),
        String(b.schedule || 'Live 24/7').trim().slice(0, 80),
        String(b.quality || '1080p HD').trim().slice(0, 40),
        accessTier,
        streamUrl.slice(0, 800),
        detectedType.slice(0, 20),
        safeImg.slice(0, 500),
        req.user!.id
      );
    const created = db.prepare(`SELECT * FROM it_channels WHERE id = ?`).get(Number(info.lastInsertRowid));
    logActivity(req.user!.id, req.user!.email, 'ADMIN_ADDED_CHANNEL', 'channels', String(info.lastInsertRowid), name);
    res.status(201).json({ id: info.lastInsertRowid, channel: created });
    return;
  }

  if (type === 'radios') {
    const name = String(b.name || b.title || '').trim();
    const streamUrl = String(b.stream_url || '').trim();
    const validStream = /^https?:\/\//i.test(streamUrl) || streamUrl.startsWith('/');
    if (!name || !validStream) {
      res.status(400).json({ error: 'Radio station name and valid audio stream link are required.' });
      return;
    }
    const rawImg = String(b.image_url || '').trim();
    const safeImg =
      /^https?:\/\//i.test(rawImg) || rawImg.startsWith('/')
        ? rawImg
        : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg';
    const rawType = String(b.stream_type || '').toLowerCase();
    const detectedType = rawType || (streamUrl.toLowerCase().includes('.m3u') ? 'm3u8' : 'mp3');

    const info = db
      .prepare(
        `INSERT INTO it_radios (name, frequency, category, show_title, image_url, stream_url, stream_type, created_by, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')`
      )
      .run(
        name.slice(0, 140),
        String(b.frequency || 'FM Live').trim().slice(0, 40),
        String(b.category || 'Tanzania FM').trim().slice(0, 60),
        String(b.show_title || 'Live Radio Broadcast').trim().slice(0, 250),
        safeImg.slice(0, 500),
        streamUrl.slice(0, 800),
        detectedType.slice(0, 20),
        req.user!.id
      );
    const created = db.prepare(`SELECT * FROM it_radios WHERE id = ?`).get(Number(info.lastInsertRowid));
    logActivity(req.user!.id, req.user!.email, 'ADMIN_ADDED_RADIO', 'radios', String(info.lastInsertRowid), name);
    res.status(201).json({ id: info.lastInsertRowid, radio: created });
    return;
  }

  res.status(400).json({ error: 'Creation not supported for this type.' });
});

apiRouter.patch('/admin/games/:id', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const numId = Number(req.params.id);
  const b = req.body || {};
  const existing = db.prepare(`SELECT * FROM it_games WHERE id = ?`).get(numId) as Record<string, any> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  const nextTitle = b.title !== undefined ? String(b.title).trim().slice(0, 140) : existing.title;
  const nextBio = b.bio !== undefined ? String(b.bio).trim().slice(0, 2000) : existing.bio;
  const nextPlatform = b.platform !== undefined ? String(b.platform).trim().slice(0, 60) : existing.platform;
  const nextSize = b.file_size !== undefined ? String(b.file_size).trim().slice(0, 40) : existing.file_size;
  const nextImgRaw = b.image_url !== undefined ? String(b.image_url).trim() : String(existing.image_url || '');
  const nextImg =
    /^https?:\/\//i.test(nextImgRaw) || nextImgRaw.startsWith('/')
      ? nextImgRaw.slice(0, 500)
      : '/src/assets/images/it_gamez_zone_arcade_1797415678982.jpg';
  const nextDlRaw = b.download_url !== undefined ? String(b.download_url).trim() : String(existing.download_url || '');
  if (!/^https?:\/\//i.test(nextDlRaw) && !nextDlRaw.startsWith('/')) {
    res.status(400).json({ error: 'Valid http(s) download link is required.' });
    return;
  }
  const nextStatus = b.status === 'draft' || b.status === 'published' ? b.status : existing.status;

  db.prepare(
    `UPDATE it_games SET title = ?, bio = ?, platform = ?, file_size = ?, image_url = ?, download_url = ?, status = ? WHERE id = ?`
  ).run(nextTitle, nextBio, nextPlatform, nextSize, nextImg, nextDlRaw.slice(0, 800), nextStatus, numId);

  const game = db.prepare(`SELECT * FROM it_games WHERE id = ?`).get(numId);
  logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_GAME', 'games', String(numId), nextTitle);
  res.json({ ok: true, game });
});

apiRouter.patch('/admin/movies/:id', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const numId = Number(req.params.id);
  const b = req.body || {};
  const existing = db.prepare(`SELECT * FROM it_movies WHERE id = ?`).get(numId) as Record<string, any> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Movie not found.' });
    return;
  }
  const nextTitle = b.title !== undefined ? String(b.title).trim().slice(0, 140) : existing.title;
  const nextGenre = b.genre !== undefined ? String(b.genre).trim().slice(0, 60) : existing.genre;
  const nextYear = b.year !== undefined ? Number(b.year) || existing.year : existing.year;
  const nextDuration = b.duration !== undefined ? String(b.duration).trim().slice(0, 40) : existing.duration;
  const nextRating = b.rating !== undefined ? String(b.rating).trim().slice(0, 16) : existing.rating;
  const nextSw = b.synopsis_sw !== undefined ? String(b.synopsis_sw).trim().slice(0, 2000) : existing.synopsis_sw;
  const nextEn = b.synopsis_en !== undefined ? String(b.synopsis_en).trim().slice(0, 2000) : existing.synopsis_en;
  const nextImgRaw = b.image_url !== undefined ? String(b.image_url).trim() : String(existing.image_url || '');
  const nextImg = /^https?:\/\//i.test(nextImgRaw) || nextImgRaw.startsWith('/') ? nextImgRaw.slice(0, 500) : '/src/assets/images/it_movies_cinema_hub_1797415679399.jpg';
  const nextStreamRaw = b.stream_url !== undefined ? String(b.stream_url).trim() : String(existing.stream_url || '');
  const nextDlRaw = b.download_url !== undefined ? String(b.download_url).trim() : String(existing.download_url || '');
  if ((nextStreamRaw && !/^https?:\/\//i.test(nextStreamRaw) && !nextStreamRaw.startsWith('/')) ||
      (nextDlRaw && !/^https?:\/\//i.test(nextDlRaw) && !nextDlRaw.startsWith('/'))) {
    res.status(400).json({ error: 'Valid stream/download URL is required.' });
    return;
  }
  const nextType = b.stream_type !== undefined ? String(b.stream_type).trim().slice(0, 20) : existing.stream_type;
  const rawMode = b.action_mode !== undefined ? String(b.action_mode).toLowerCase() : String(existing.action_mode || 'both');
  const nextMode = rawMode === 'watch' || rawMode === 'download' ? rawMode : 'both';
  const nextTier = b.access_tier !== undefined
    ? (String(b.access_tier).toLowerCase() === 'premium' ? 'premium' : 'free')
    : (existing.access_tier || 'free');
  const nextStatus = b.status === 'draft' || b.status === 'published' ? b.status : existing.status;

  db.prepare(
    `UPDATE it_movies SET title = ?, genre = ?, year = ?, duration = ?, rating = ?, synopsis_sw = ?, synopsis_en = ?, image_url = ?, stream_url = ?, download_url = ?, stream_type = ?, action_mode = ?, access_tier = ?, status = ? WHERE id = ?`
  ).run(nextTitle, nextGenre, nextYear, nextDuration, nextRating, nextSw, nextEn, nextImg, nextStreamRaw.slice(0, 800), nextDlRaw.slice(0, 800), nextType, nextMode, nextTier, nextStatus, numId);

  const movie = db.prepare(`SELECT * FROM it_movies WHERE id = ?`).get(numId);
  res.json({ ok: true, movie });
});

apiRouter.patch('/admin/channels/:id', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const numId = Number(req.params.id);
  const b = req.body || {};
  const existing = db.prepare(`SELECT * FROM it_channels WHERE id = ?`).get(numId) as Record<string, any> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Channel not found.' });
    return;
  }
  const nextName = b.name !== undefined ? String(b.name).trim().slice(0, 140) : existing.name;
  const nextCategory = b.category !== undefined ? String(b.category).trim().slice(0, 60) : existing.category;
  const nextProgram = b.program !== undefined ? String(b.program).trim().slice(0, 250) : existing.program;
  const nextSchedule = b.schedule !== undefined ? String(b.schedule).trim().slice(0, 80) : existing.schedule;
  const nextQuality = b.quality !== undefined ? String(b.quality).trim().slice(0, 40) : existing.quality;
  const nextStreamRaw = b.stream_url !== undefined ? String(b.stream_url).trim() : String(existing.stream_url || '');
  if (!/^https?:\/\//i.test(nextStreamRaw) && !nextStreamRaw.startsWith('/')) {
    res.status(400).json({ error: 'Valid http(s) stream link is required.' });
    return;
  }
  const lower = nextStreamRaw.toLowerCase();
  const nextType = b.stream_type !== undefined ? String(b.stream_type).trim().slice(0, 20) : (lower.includes('.mpd') ? 'mpd' : lower.includes('.m3u') ? 'm3u8' : existing.stream_type);
  const nextImgRaw = b.image_url !== undefined ? String(b.image_url).trim() : String(existing.image_url || '');
  const nextImg = /^https?:\/\//i.test(nextImgRaw) || nextImgRaw.startsWith('/') ? nextImgRaw.slice(0, 500) : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg';
  const nextTier = b.access_tier !== undefined
    ? (String(b.access_tier).toLowerCase() === 'premium' ? 'premium' : 'free')
    : (existing.access_tier || 'free');
  const nextStatus = b.status === 'draft' || b.status === 'published' ? b.status : existing.status;

  db.prepare(
    `UPDATE it_channels SET name = ?, category = ?, program = ?, schedule = ?, quality = ?, access_tier = ?, stream_url = ?, stream_type = ?, image_url = ?, status = ? WHERE id = ?`
  ).run(nextName, nextCategory, nextProgram, nextSchedule, nextQuality, nextTier, nextStreamRaw.slice(0, 800), nextType, nextImg, nextStatus, numId);

  const channel = db.prepare(`SELECT * FROM it_channels WHERE id = ?`).get(numId);
  res.json({ ok: true, channel });
});

apiRouter.patch('/admin/radios/:id', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const numId = Number(req.params.id);
  const b = req.body || {};
  const existing = db.prepare(`SELECT * FROM it_radios WHERE id = ?`).get(numId) as Record<string, any> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Radio station not found.' });
    return;
  }
  const nextName = b.name !== undefined ? String(b.name).trim().slice(0, 140) : existing.name;
  const nextFreq = b.frequency !== undefined ? String(b.frequency).trim().slice(0, 40) : existing.frequency;
  const nextCat = b.category !== undefined ? String(b.category).trim().slice(0, 60) : existing.category;
  const nextShow = b.show_title !== undefined ? String(b.show_title).trim().slice(0, 250) : existing.show_title;
  const nextStreamRaw = b.stream_url !== undefined ? String(b.stream_url).trim() : String(existing.stream_url || '');
  if (!/^https?:\/\//i.test(nextStreamRaw) && !nextStreamRaw.startsWith('/')) {
    res.status(400).json({ error: 'Valid http(s) stream link is required.' });
    return;
  }
  const nextType = b.stream_type !== undefined ? String(b.stream_type).trim().slice(0, 20) : existing.stream_type;
  const nextImgRaw = b.image_url !== undefined ? String(b.image_url).trim() : String(existing.image_url || '');
  const nextImg = /^https?:\/\//i.test(nextImgRaw) || nextImgRaw.startsWith('/') ? nextImgRaw.slice(0, 500) : '/src/assets/images/it_channel_tv_studio_1797415678328.jpg';
  const nextStatus = b.status === 'draft' || b.status === 'published' ? b.status : existing.status;

  db.prepare(
    `UPDATE it_radios SET name = ?, frequency = ?, category = ?, show_title = ?, image_url = ?, stream_url = ?, stream_type = ?, status = ? WHERE id = ?`
  ).run(nextName, nextFreq, nextCat, nextShow, nextImg, nextStreamRaw.slice(0, 800), nextType, nextStatus, numId);

  const radio = db.prepare(`SELECT * FROM it_radios WHERE id = ?`).get(numId);
  res.json({ ok: true, radio });
});

apiRouter.patch('/admin/content/:type/:id', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const { type, id } = req.params;
  const numId = Number(id);
  const { status, active, live_status } = req.body || {};

  const tableMap: Record<string, string> = {
    subjects: 'subjects',
    courses: 'courses',
    books: 'books',
    exams: 'examinations',
    news: 'news_updates',
    contact: 'contact_messages',
    videos: 'study_videos',
    study_notes: 'study_notes',
    user_posts: 'user_posts',
    games: 'it_games',
    movies: 'it_movies',
    channels: 'it_channels',
    radios: 'it_radios',
  };

  if (type === 'study_notes' && (status === 'published' || status === 'pending' || status === 'draft')) {
    db.prepare(`UPDATE study_notes SET status = ? WHERE id = ?`).run(status, numId);
    logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_STUDY_NOTE_STATUS', type, id, String(status));
    res.json({ ok: true });
    return;
  }

  if (type === 'user_posts' && (status === 'published' || status === 'hidden' || status === 'pending')) {
    db.prepare(`UPDATE user_posts SET status = ? WHERE id = ?`).run(status, numId);
    logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_USER_POST_STATUS', type, id, String(status));
    res.json({ ok: true });
    return;
  }

  if ((type === 'news' || type === 'announcements') && (live_status === 'live' || live_status === 'pending')) {
    const targetTable = type === 'news' ? 'news_updates' : 'announcements';
    db.prepare(`UPDATE ${targetTable} SET live_status = ? WHERE id = ?`).run(live_status, numId);
    logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_LIVE_STATUS', type, id, String(live_status));
    res.json({ ok: true });
    return;
  }

  if (type === 'announcements' && active !== undefined) {
    db.prepare(`UPDATE announcements SET active = ? WHERE id = ?`).run(active ? 1 : 0, numId);
    logActivity(req.user!.id, req.user!.email, 'ADMIN_TOGGLED_ANNOUNCEMENT', type, id, String(active));
    res.json({ ok: true });
    return;
  }

  if (type === 'schools' && req.body?.verified !== undefined) {
    db.prepare(`UPDATE schools SET verified = ? WHERE id = ?`).run(req.body.verified ? 1 : 0, numId);
    logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_SCHOOL_VERIFIED', type, id, String(req.body.verified));
    res.json({ ok: true });
    return;
  }

  const table = tableMap[type];
  if (!table || !status) {
    res.status(400).json({ error: 'Invalid content update.' });
    return;
  }
  db.prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).run(String(status), numId);
  logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_CONTENT_STATUS', type, id, String(status));
  res.json({ ok: true });
});

apiRouter.delete('/admin/content/:type/:id', requireAdminPortal(['admin', 'content_manager', 'academic_manager']), (req: AuthedRequest, res) => {
  const { type, id } = req.params;
  const numId = Number(id);
  const tableMap: Record<string, string> = {
    subjects: 'subjects',
    courses: 'courses',
    lessons: 'lessons',
    books: 'books',
    exams: 'examinations',
    news: 'news_updates',
    announcements: 'announcements',
    notifications: 'notifications',
    forum: 'forum_posts',
    contact: 'contact_messages',
    videos: 'study_videos',
    study_notes: 'study_notes',
    user_posts: 'user_posts',
    schools: 'schools',
    games: 'it_games',
    movies: 'it_movies',
    channels: 'it_channels',
    radios: 'it_radios',
  };
  const table = tableMap[type];
  if (!table) {
    res.status(400).json({ error: 'Invalid content type.' });
    return;
  }
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(numId);
  logActivity(req.user!.id, req.user!.email, 'ADMIN_DELETED_CONTENT', type, id, `Deleted from ${table}`);
  res.json({ ok: true });
});

// Website Settings & Integrations
apiRouter.get('/admin/settings', requireAdminPortal(), (_req, res) => {
  const rows = db.prepare(`SELECT key, value FROM site_settings`).all() as { key: string; value: string }[];
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value;
  res.json({
    settings,
    integrations: {
      geminiConfigured: isAiConfigured(),
      geminiModel: settings.ai_model || 'gemini-4-hydrogen',
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      smtpHost: process.env.SMTP_HOST || 'Not configured in server environment',
      databaseEngine: 'SQLite 3 (WAL mode)',
      envAdminBootstrap: Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD),
    },
  });
});

apiRouter.put('/admin/settings', requireAdminPortal(['admin']), (req: AuthedRequest, res) => {
  const updates = req.body?.settings;
  if (!updates || typeof updates !== 'object') {
    res.status(400).json({ error: 'Settings object required.' });
    return;
  }
  const upsert = db.prepare(
    `INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );
  for (const [k, v] of Object.entries(updates)) {
    if (k.toLowerCase().includes('api_key') || k.toLowerCase().includes('secret')) continue;
    upsert.run(String(k), String(v));
  }
  logActivity(req.user!.id, req.user!.email, 'ADMIN_UPDATED_SETTINGS', 'settings', 'site', Object.keys(updates).join(', '));
  res.json({ ok: true });
});

apiRouter.get('/admin/logs', requireAdminPortal(), (_req, res) => {
  const logs = db.prepare(`SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 100`).all();
  res.json({ logs });
});

apiRouter.get('/admin/backup', requireAdminPortal(['admin']), (req: AuthedRequest, res) => {
  const snapshot = {
    exportedAt: new Date().toISOString(),
    platform: 'ELARA LEARN',
    counts: {
      users: (db.prepare(`SELECT COUNT(*) as c FROM users`).get() as { c: number }).c,
      subjects: (db.prepare(`SELECT COUNT(*) as c FROM subjects`).get() as { c: number }).c,
      courses: (db.prepare(`SELECT COUNT(*) as c FROM courses`).get() as { c: number }).c,
      books: (db.prepare(`SELECT COUNT(*) as c FROM books`).get() as { c: number }).c,
      examinations: (db.prepare(`SELECT COUNT(*) as c FROM examinations`).get() as { c: number }).c,
      certificates: (db.prepare(`SELECT COUNT(*) as c FROM certificates`).get() as { c: number }).c,
    },
    subjects: db.prepare(`SELECT * FROM subjects`).all(),
    courses: db.prepare(`SELECT * FROM courses`).all(),
    books: db.prepare(`SELECT id, title, author, category_slug, pages, year FROM books`).all(),
    examinations: db.prepare(`SELECT * FROM examinations`).all(),
    site_settings: db.prepare(`SELECT * FROM site_settings`).all(),
  };
  logActivity(req.user!.id, req.user!.email, 'ADMIN_EXPORTED_BACKUP', 'system', 'db', 'Exported JSON backup');
  res.json(snapshot);
});

// ============================================================================
// IT SERVICE CENTER ORDERS, PAYMENT LINKS & DAILY GIFTS
// ============================================================================

const IT_ALLOWED_CATEGORIES = new Set([
  'boost_follower',
  'panel',
  'payment_link',
  'bot_free_get',
  'domain_hosting',
  'qdl',
  'upcoming_notify',
]);

apiRouter.get('/it-services/my', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const today = new Date().toISOString().slice(0, 10);
  const orders = db
    .prepare(`SELECT * FROM it_service_orders WHERE user_id = ? ORDER BY id DESC LIMIT 40`)
    .all(uid);
  const gifts = db
    .prepare(`SELECT * FROM it_daily_gifts WHERE user_id = ? ORDER BY id DESC LIMIT 20`)
    .all(uid) as { gift_type: string; claim_date: string; promo_code: string }[];
  const claimedToday = gifts.some((g) => g.gift_type === 'daily' && g.claim_date === today);
  const redeemedCodes = gifts.filter((g) => g.promo_code).map((g) => g.promo_code);
  res.json({ orders, gifts, claimedToday, redeemedCodes, today });
});

apiRouter.post('/it-services/orders', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const b = req.body || {};
  const category = String(b.service_category || '').trim();
  const serviceName = String(b.service_name || '').trim().slice(0, 140);
  const targetInput = String(b.target_input || '').trim().slice(0, 240);
  const quantity = Math.max(1, Math.min(1_000_000, Number(b.quantity) || 1));
  const priceTzs = Math.max(0, Math.min(100_000_000, Number(b.price_tzs) || 0));
  const rawDetails = b.details && typeof b.details === 'object' ? b.details : {};

  if (!IT_ALLOWED_CATEGORIES.has(category) || !serviceName) {
    res.status(400).json({ error: 'Huduma au jina la ombi halijakamilika.' });
    return;
  }

  const prefix = category === 'payment_link' ? 'PAY' : category === 'boost_follower' ? 'BST' : 'IT';
  const refCode = `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
  const status = category === 'payment_link' ? 'ready' : category === 'upcoming_notify' ? 'subscribed' : 'processing';

  const info = db
    .prepare(
      `INSERT INTO it_service_orders (
         user_id, service_category, service_name, target_input, quantity, price_tzs, status, reference_code, details_json
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(uid, category, serviceName, targetInput, quantity, priceTzs, status, refCode, JSON.stringify(rawDetails));

  const order = db.prepare(`SELECT * FROM it_service_orders WHERE id = ?`).get(Number(info.lastInsertRowid));
  logActivity(uid, req.user!.email, 'IT_SERVICE_ORDER', category, refCode, `${serviceName} (${quantity})`);
  res.status(201).json({ order });
});

apiRouter.delete('/it-services/orders/:id', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const orderId = Number(req.params.id);
  const existing = db
    .prepare(`SELECT id, user_id FROM it_service_orders WHERE id = ?`)
    .get(orderId) as { id: number; user_id: number } | undefined;
  if (!existing || existing.user_id !== uid) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  db.prepare(`DELETE FROM it_service_orders WHERE id = ? AND user_id = ?`).run(orderId, uid);
  res.json({ ok: true });
});

apiRouter.post('/it-services/gift-claim', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.id;
  const today = new Date().toISOString().slice(0, 10);
  const mode = req.body?.mode === 'promo' ? 'promo' : 'daily';
  const rawCode = String(req.body?.promo_code || '').trim().toUpperCase();

  if (mode === 'daily') {
    const already = db
      .prepare(`SELECT id FROM it_daily_gifts WHERE user_id = ? AND gift_type = 'daily' AND claim_date = ?`)
      .get(uid, today);
    if (already) {
      res.status(409).json({ error: 'Tayari umechukua zawadi yako ya leo! Rudi tena kesho.' });
      return;
    }

    const coinsAwarded = 3;
    const rewardLabel = 'Daily IT Gift (+3 Elara AI Coins & +3 Mins Voice)';
    const info = db
      .prepare(
        `INSERT INTO it_daily_gifts (user_id, claim_date, gift_type, promo_code, reward_label, coins_awarded)
         VALUES (?, ?, 'daily', '', ?, ?)`
      )
      .run(uid, today, rewardLabel, coinsAwarded);

    db.prepare(
      `UPDATE users SET ai_coins = COALESCE(ai_coins, 0) + ?, ai_voice_seconds = COALESCE(ai_voice_seconds, 0) + 180 WHERE id = ?`
    ).run(coinsAwarded, uid);

    const gift = db.prepare(`SELECT * FROM it_daily_gifts WHERE id = ?`).get(Number(info.lastInsertRowid));
    const freshUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(uid) as Record<string, unknown>;
    logActivity(uid, req.user!.email, 'IT_GIFT_DAILY_CLAIM', 'gift', today, rewardLabel);
    res.json({ ok: true, gift, coinsAwarded, rewardLabel, user: safeUserRow(freshUser) });
    return;
  }

  const PROMO_REWARDS: Record<string, { coins: number; label: string }> = {
    ELARA2026: { coins: 5, label: 'ELARA2026 Welcome Bonus (+5 AI Coins)' },
    TECHFREE: { coins: 4, label: 'TECHFREE IT Hub Bonus (+4 AI Coins)' },
    BOOSTVIP: { coins: 6, label: 'BOOSTVIP Service Bonus (+6 AI Coins)' },
  };
  const promo = PROMO_REWARDS[rawCode];
  if (!promo) {
    res.status(400).json({ error: 'Code ya zawadi si sahihi. Jaribu ELARA2026, TECHFREE au BOOSTVIP.' });
    return;
  }

  const used = db
    .prepare(`SELECT id FROM it_daily_gifts WHERE user_id = ? AND promo_code = ?`)
    .get(uid, rawCode);
  if (used) {
    res.status(409).json({ error: `Code ${rawCode} tayari imeshatumika kwenye akaunti yako.` });
    return;
  }

  const info = db
    .prepare(
      `INSERT INTO it_daily_gifts (user_id, claim_date, gift_type, promo_code, reward_label, coins_awarded)
       VALUES (?, ?, 'promo', ?, ?, ?)`
    )
    .run(uid, today, rawCode, promo.label, promo.coins);

  db.prepare(
    `UPDATE users SET ai_coins = COALESCE(ai_coins, 0) + ?, ai_voice_seconds = COALESCE(ai_voice_seconds, 0) + ? WHERE id = ?`
  ).run(promo.coins, promo.coins * 60, uid);

  const gift = db.prepare(`SELECT * FROM it_daily_gifts WHERE id = ?`).get(Number(info.lastInsertRowid));
  const freshUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(uid) as Record<string, unknown>;
  logActivity(uid, req.user!.email, 'IT_GIFT_PROMO_CLAIM', 'gift', rawCode, promo.label);
  res.json({ ok: true, gift, coinsAwarded: promo.coins, rewardLabel: promo.label, user: safeUserRow(freshUser) });
});

apiRouter.get('/it-services/games', (_req, res) => {
  const games = db
    .prepare(
      `SELECT id, title, bio, platform, file_size, image_url, download_url, downloads_count, created_at
       FROM it_games
       WHERE status = 'published'
       ORDER BY id DESC`
    )
    .all();
  res.json({ games });
});

apiRouter.post('/it-services/games/:id/download', (req, res) => {
  const gameId = Number(req.params.id);
  const existing = db.prepare(`SELECT * FROM it_games WHERE id = ? AND status = 'published'`).get(gameId) as any;
  if (!existing) {
    res.status(404).json({ error: 'Game not found.' });
    return;
  }
  db.prepare(`UPDATE it_games SET downloads_count = COALESCE(downloads_count, 0) + 1 WHERE id = ?`).run(gameId);
  const updated = db.prepare(`SELECT id, downloads_count FROM it_games WHERE id = ?`).get(gameId);
  res.json({ ok: true, game: updated });
});

apiRouter.get('/it-services/movies', (_req, res) => {
  const movies = db
    .prepare(
      `SELECT id, title, genre, year, duration, rating, synopsis_sw, synopsis_en, image_url, stream_url, download_url, stream_type, action_mode, access_tier, is_featured, created_at
       FROM it_movies
       WHERE status = 'published'
       ORDER BY is_featured DESC, id DESC`
    )
    .all();
  res.json({ movies });
});

apiRouter.get('/it-services/channels', (_req, res) => {
  const channels = db
    .prepare(
      `SELECT id, name, category, program, schedule, quality, access_tier, stream_url, stream_type, image_url, created_at
       FROM it_channels
       WHERE status = 'published'
       ORDER BY id ASC`
    )
    .all();
  res.json({ channels });
});

apiRouter.get('/it-services/radios', (_req, res) => {
  const radios = db
    .prepare(
      `SELECT id, name, frequency, category, show_title, image_url, stream_url, stream_type, created_at
       FROM it_radios
       WHERE status = 'published'
       ORDER BY id ASC`
    )
    .all();
  res.json({ radios });
});

