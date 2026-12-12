import React, { useState, useRef } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  LogOut,
  Home,
  UserCheck,
  CheckCircle2,
  Camera,
  GraduationCap,
  BookOpen,
  Trash2,
} from 'lucide-react';
import { SmartOthroLogo, AnimatedBrandName } from '../components/Logo.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

const EDUCATION_LEVELS = [
  { value: 'Primary', labelEn: 'Primary School', labelSw: 'Shule ya Msingi' },
  { value: 'Secondary O-Level', labelEn: 'Secondary (O-Level)', labelSw: 'Sekondari (O-Level)' },
  { value: 'A-Level', labelEn: 'High School (A-Level)', labelSw: 'Sekondari ya Juu (A-Level)' },
  { value: 'College', labelEn: 'College / Diploma', labelSw: 'Chuo cha Kati' },
  { value: 'University', labelEn: 'University / Degree', labelSw: 'Chuo Kikuu' },
  { value: 'Professional', labelEn: 'Skills & Career', labelSw: 'Ujuzi wa Kazi' },
];

const A_LEVEL_COMBIS = ['PCM', 'PCB', 'PGM', 'EGM', 'HGL', 'HKL', 'HGK', 'CBG', 'ECA', 'PMC'];

const TEACHER_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Kiswahili',
  'Programming & IT',
  'AI & Data Science',
  'Business & Economics',
];

const TEACHER_QUALIFICATIONS = [
  { value: 'Certificate in Education', labelEn: 'Certificate in Education', labelSw: 'Cheti cha Ualimu' },
  { value: 'Diploma in Education', labelEn: 'Diploma in Education', labelSw: 'Stashahada ya Ualimu (Diploma)' },
  { value: 'Bachelor Degree (B.Ed / B.Sc)', labelEn: "Bachelor's Degree (B.Ed / B.Sc)", labelSw: 'Shahada ya Kwanza (Degree)' },
  { value: 'Master Degree', labelEn: "Master's Degree", labelSw: 'Shahada ya Uzamili (Masters)' },
  { value: 'PhD / Doctorate', labelEn: 'PhD / Doctorate', labelSw: 'Uzamivu (PhD)' },
  { value: 'Certified Tech Instructor', labelEn: 'Certified Tech Instructor', labelSw: 'Mtaalamu wa Teknolojia / IT' },
];

const EXPERIENCE_RANGES = [
  { value: '< 1 year', labelEn: 'Less than 1 year', labelSw: 'Chini ya mwaka 1' },
  { value: '1 - 3 years', labelEn: '1 - 3 years', labelSw: 'Miaka 1 - 3' },
  { value: '4 - 7 years', labelEn: '4 - 7 years', labelSw: 'Miaka 4 - 7' },
  { value: '8+ years', labelEn: '8+ years', labelSw: 'Miaka 8 na zaidi' },
];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const size = 220;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function compressLandscapeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const FieldTick: React.FC<{ ok: boolean }> = ({ ok }) =>
  ok ? (
    <CheckCircle2
      className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
      aria-label="Completed"
    />
  ) : null;

const AuthShell: React.FC<{ initialMode: 'login' | 'register' }> = ({ initialMode }) => {
  const { navigate, setUserAuth, setAdminAuth, logoutUser, user, t, language, accentColor } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const schoolPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Sign In state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotContact, setForgotContact] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  // Sign Up shared state
  const [accountType, setAccountType] = useState<'student' | 'teacher'>('student');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Student-only state
  const [educationLevel, setEducationLevel] = useState('Secondary O-Level');
  const [combination, setCombination] = useState('');

  // Teacher-only state + School Registration details
  const [teachingSubject, setTeachingSubject] = useState('');
  const [qualification, setQualification] = useState('Bachelor Degree (B.Ed / B.Sc)');
  const [experienceYears, setExperienceYears] = useState('1 - 3 years');
  const [schoolNumber, setSchoolNumber] = useState('');
  const [schoolLevel, setSchoolLevel] = useState('Secondary');
  const [schoolRegion, setSchoolRegion] = useState('Dar es Salaam');
  const [schoolDistrict, setSchoolDistrict] = useState('');
  const [schoolMotto, setSchoolMotto] = useState('');
  const [schoolPhotoBase64, setSchoolPhotoBase64] = useState('');
  const [schoolPhotoUploading, setSchoolPhotoUploading] = useState(false);

  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  // Validation ticks for green checkmarks
  const validPhoto = Boolean(avatarUrl);
  const validName = fullName.trim().length >= 3;
  const validPhone = phone.replace(/\s+/g, '').length >= 6;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const validSchool = schoolName.trim().length >= 2;
  const validSchoolNumber = schoolNumber.trim().length >= 4;
  const validSchoolDistrict = schoolDistrict.trim().length >= 2;
  const validLevel = Boolean(educationLevel);
  const validCombi = educationLevel !== 'A-Level' || combination.trim().length >= 2;
  const validSubject = teachingSubject.trim().length >= 2;
  const validQualification = Boolean(qualification);
  const validExperience = Boolean(experienceYears);
  const validPass = regPassword.length >= 6;
  const validConfirm = confirmPassword.length >= 6 && confirmPassword === regPassword;
  const validLoginId = identifier.trim().length >= 3;
  const validLoginPass = loginPassword.length >= 4;

  const inputRingClass = (ok: boolean) =>
    ok
      ? 'border-emerald-500/80 dark:border-emerald-500/70 bg-emerald-50/30 dark:bg-emerald-950/15'
      : 'border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-[#0F0F0F]';

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError(language === 'sw' ? 'Chagua picha ya PNG, JPG au WEBP.' : 'Please choose a PNG, JPG, or WEBP image.');
      return;
    }
    setError('');
    setPhotoUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch {
      setError(language === 'sw' ? 'Imeshindikana kupakia picha.' : 'Unable to process image.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleSchoolPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      setError(language === 'sw' ? 'Chagua picha ya PNG, JPG au WEBP.' : 'Please choose a PNG, JPG, or WEBP image.');
      return;
    }
    setError('');
    setSchoolPhotoUploading(true);
    try {
      const dataUrl = await compressLandscapeImageToDataUrl(file);
      setSchoolPhotoBase64(dataUrl);
    } catch {
      setError(language === 'sw' ? 'Imeshindikana kupakia picha ya shule.' : 'Unable to process school photo.');
    } finally {
      setSchoolPhotoUploading(false);
    }
  };

  // If user is already logged in, keep them signed in until they explicitly click Sign Out
  if (user) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="w-14 h-14 rounded-xl object-cover border-2 border-emerald-500"
              />
            ) : (
              <div
                className="w-12 h-12 rounded-xl text-white flex items-center justify-center"
                style={{ backgroundColor: accentColor }}
              >
                <UserCheck className="w-6 h-6" />
              </div>
            )}
            <div>
              <h1 className="text-xl font-bold text-[#0A0A0A] dark:text-white">{t('signedInNotice')}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.full_name} {user.phone ? `· ${user.phone}` : ''}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">{t('fullNameLabel')}:</span>
              <span className="font-semibold text-[#0A0A0A] dark:text-white">{user.full_name}</span>
            </div>
            {user.phone && (
              <div className="flex justify-between">
                <span className="text-slate-500">{t('phoneLabel')}:</span>
                <span className="font-semibold text-[#0A0A0A] dark:text-white">{user.phone}</span>
              </div>
            )}
            {user.role === 'teacher' ? (
              <>
                {user.teaching_subject && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('teachingSubjectLabel')}:</span>
                    <span className="font-semibold theme-accent-text">{user.teaching_subject}</span>
                  </div>
                )}
                {user.qualification && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t('qualificationLabel')}:</span>
                    <span className="font-semibold text-[#0A0A0A] dark:text-white">{user.qualification}</span>
                  </div>
                )}
              </>
            ) : (
              user.education_level && (
                <div className="flex justify-between">
                  <span className="text-slate-500">{t('educationLevelLabel')}:</span>
                  <span className="font-semibold text-[#0A0A0A] dark:text-white">{user.education_level}</span>
                </div>
              )
            )}
            {user.school_name && (
              <div className="flex justify-between">
                <span className="text-slate-500">{t('schoolNameLabel')}:</span>
                <span className="font-semibold text-[#0A0A0A] dark:text-white">{user.school_name}</span>
              </div>
            )}
            {user.combination && (
              <div className="flex justify-between">
                <span className="text-slate-500">{t('combinationLabel')}:</span>
                <span className="font-semibold" style={{ color: accentColor }}>
                  {user.combination}
                </span>
              </div>
            )}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t('signOutToRegister')}
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('home')}
              style={{ backgroundColor: accentColor }}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-white text-sm font-semibold cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>{t('navHome')}</span>
            </button>
            <button
              type="button"
              onClick={logoutUser}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('logout')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: any; isAdmin?: boolean }>('/api/auth/login', {
        method: 'POST',
        body: { identifier, password: loginPassword, remember },
      });
      if (res.isAdmin) {
        setAdminAuth(res.user, res.token);
        navigate('admin');
      } else {
        setUserAuth(res.user, res.token);
        navigate('home');
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (regPassword !== confirmPassword) {
      setError(language === 'sw' ? 'Nenosiri halifanani.' : 'Passwords do not match.');
      return;
    }
    if (accountType === 'student' && educationLevel === 'A-Level' && !combination.trim()) {
      setError(
        language === 'sw'
          ? 'Tafadhali jaza Combi / Tahasusi yako ya A-Level.'
          : 'Please enter your A-Level combination.'
      );
      return;
    }
    if (accountType === 'teacher' && !teachingSubject.trim()) {
      setError(
        language === 'sw'
          ? 'Tafadhali jaza somo au fani unayofundisha.'
          : 'Please enter the subject or specialty you teach.'
      );
      return;
    }
    if (accountType === 'teacher' && (!schoolName.trim() || !schoolNumber.trim())) {
      setError(
        language === 'sw'
          ? 'Tafadhali jaza Jina la Shule na Namba ya Shule (mfano S0135).'
          : 'Please enter your School Name and School NECTA Number (e.g. S0135).'
      );
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: any }>('/api/auth/register', {
        method: 'POST',
        body: {
          full_name: fullName,
          phone,
          email,
          avatar_url: avatarUrl,
          education_level: accountType === 'student' ? educationLevel : 'Teacher',
          school_name: schoolName,
          school_number: accountType === 'teacher' ? schoolNumber.trim().toUpperCase() : '',
          school_level: accountType === 'teacher' ? schoolLevel : '',
          school_region: accountType === 'teacher' ? schoolRegion : '',
          school_district: accountType === 'teacher' ? schoolDistrict.trim() : '',
          school_motto: accountType === 'teacher' ? schoolMotto.trim() : '',
          school_photo_base64: accountType === 'teacher' ? schoolPhotoBase64 : '',
          combination:
            accountType === 'student' && educationLevel === 'A-Level'
              ? combination.trim().toUpperCase()
              : '',
          teaching_subject: accountType === 'teacher' ? teachingSubject.trim() : '',
          qualification: accountType === 'teacher' ? qualification : '',
          experience_years: accountType === 'teacher' ? experienceYears : '',
          password: regPassword,
          confirm_password: confirmPassword,
          account_type: accountType,
        },
      });
      setUserAuth(res.user, res.token);
      navigate('ai', { elaraAction: 'onboarding' });
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: forgotContact },
      });
      setForgotMsg(res.message);
    } catch (err: any) {
      setForgotMsg(err.message);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <SmartOthroLogo size={40} />
            <div>
              <AnimatedBrandName className="text-lg" />
              <p className="text-xs text-slate-500">Jifunze Leo, Jenga Kesho.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-xs font-semibold text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
          >
            ← {t('navHome')}
          </button>
        </div>

        {/* Step Notice */}
        <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
          {language === 'sw'
            ? 'Jisajili au ingia hapa ili kufungua ukurasa mkuu wa Home (Dashibodi ya matangazo, kategoria za picha, masomo na maktaba).'
            : 'Register or sign in here to unlock the full Home dashboard, category cards, school subjects, and library.'}
        </p>

        {/* Sign Up / Sign In Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[#0A0A0A] rounded-xl mb-6 border border-slate-200 dark:border-neutral-800">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            style={mode === 'register' ? { backgroundColor: accentColor } : undefined}
            className={`py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              mode === 'register' ? 'text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t('register')} (Sign Up)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            style={mode === 'login' ? { backgroundColor: accentColor } : undefined}
            className={`py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              mode === 'login' ? 'text-white shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {t('signIn')} (Sign In)
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {mode === 'register' ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            {/* Distinct Student vs Teacher Account Toggle */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setAccountType('student')}
                style={accountType === 'student' ? { borderColor: accentColor, backgroundColor: 'var(--brand-accent-soft)' } : undefined}
                className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl border-2 text-xs font-bold transition-colors cursor-pointer ${
                  accountType === 'student'
                    ? 'text-[#0A0A0A] dark:text-white'
                    : 'border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0F0F0F]'
                }`}
              >
                <BookOpen className="w-4 h-4" style={accountType === 'student' ? { color: accentColor } : undefined} />
                <span>{language === 'sw' ? 'Mwanafunzi (Student)' : 'Student Account'}</span>
                {accountType === 'student' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </button>

              <button
                type="button"
                onClick={() => setAccountType('teacher')}
                style={accountType === 'teacher' ? { borderColor: accentColor, backgroundColor: 'var(--brand-accent-soft)' } : undefined}
                className={`flex items-center justify-center gap-2 py-3 px-3 rounded-xl border-2 text-xs font-bold transition-colors cursor-pointer ${
                  accountType === 'teacher'
                    ? 'text-[#0A0A0A] dark:text-white'
                    : 'border-slate-200 dark:border-neutral-800 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#0F0F0F]'
                }`}
              >
                <GraduationCap className="w-4 h-4" style={accountType === 'teacher' ? { color: accentColor } : undefined} />
                <span>{language === 'sw' ? 'Mwalimu (Teacher)' : 'Teacher Account'}</span>
                {accountType === 'teacher' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </button>
            </div>

            {/* Profile Photo Upload Card */}
            <div
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                validPhoto
                  ? 'border-emerald-500/80 bg-emerald-50/30 dark:bg-emerald-950/15'
                  : 'border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F]'
              }`}
            >
              <div className="flex items-center gap-3">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile preview"
                    className="w-12 h-12 rounded-xl object-cover border-2 border-emerald-500"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 flex items-center justify-center text-slate-400">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A0A0A] dark:text-white">
                    <span>
                      {accountType === 'teacher'
                        ? language === 'sw'
                          ? 'Picha ya Mwalimu'
                          : 'Teacher Profile Photo'
                        : language === 'sw'
                        ? 'Picha ya Mwanafunzi'
                        : 'Student Profile Photo'}
                    </span>
                    <FieldTick ok={validPhoto} />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {photoUploading
                      ? language === 'sw'
                        ? 'Inapakia picha...'
                        : 'Processing photo...'
                      : validPhoto
                      ? language === 'sw'
                        ? 'Picha imepakiwa vizuri'
                        : 'Photo uploaded'
                      : language === 'sw'
                      ? 'Pakia picha yako (JPG / PNG)'
                      : 'Upload your photo (JPG / PNG)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ backgroundColor: accentColor }}
                  className="px-3 py-2 rounded-lg text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  {validPhoto
                    ? language === 'sw'
                      ? 'Badili'
                      : 'Change'
                    : language === 'sw'
                    ? 'Weka Picha'
                    : 'Upload'}
                </button>
                {validPhoto && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    aria-label="Remove photo"
                    className="p-2 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <span>
                  {accountType === 'teacher'
                    ? language === 'sw'
                      ? 'Jina Kamili la Mwalimu *'
                      : 'Teacher Full Name *'
                    : `${t('fullNameLabel')} *`}
                </span>
                <FieldTick ok={validName} />
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={accountType === 'teacher' ? 'Mwl. Hassan Bakari' : 'Amina Juma'}
                  className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validName)}`}
                />
                {validName && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            {/* Phone + Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <span>{t('phoneLabel')} *</span>
                  <FieldTick ok={validPhone} />
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0712 000 000"
                    className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validPhone)}`}
                  />
                  {validPhone && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
              </div>
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <span>{t('emailOptionalLabel')}</span>
                  <FieldTick ok={validEmail} />
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={accountType === 'teacher' ? 'mwalimu@school.edu' : 'amina@example.com'}
                    className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validEmail)}`}
                  />
                  {validEmail && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>
              </div>
            </div>

            {/* STUDENT VS TEACHER SPECIFIC SECTIONS */}
            {accountType === 'student' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <span>{t('educationLevelLabel')} *</span>
                      <FieldTick ok={validLevel} />
                    </label>
                    <select
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validLevel)}`}
                    >
                      {EDUCATION_LEVELS.map((lvl) => (
                        <option key={lvl.value} value={lvl.value}>
                          {language === 'sw' ? lvl.labelSw : lvl.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <span>{t('schoolNameLabel')} *</span>
                      <FieldTick ok={validSchool} />
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder={language === 'sw' ? 'Mfano: Azania Secondary / UDSM' : 'e.g. Azania High School'}
                        className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validSchool)}`}
                      />
                      {validSchool && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Conditional Combination Box when A-Level is selected */}
                {educationLevel === 'A-Level' && (
                  <div
                    className={`p-4 rounded-xl border space-y-2.5 transition-colors ${
                      validCombi && combination.trim()
                        ? 'border-emerald-500/80 bg-emerald-50/30 dark:bg-emerald-950/15'
                        : 'border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#0F0F0F]'
                    }`}
                  >
                    <label className="flex items-center justify-between text-xs font-bold text-[#0A0A0A] dark:text-white">
                      <span>{t('combinationLabel')} *</span>
                      <FieldTick ok={Boolean(combination.trim().length >= 2)} />
                    </label>
                    <input
                      type="text"
                      required
                      value={combination}
                      onChange={(e) => setCombination(e.target.value.toUpperCase())}
                      placeholder="PCM, PCB, PGM, EGM, HGL, HKL..."
                      className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm font-semibold uppercase text-[#0A0A0A] dark:text-white focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {A_LEVEL_COMBIS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCombination(c)}
                          style={
                            combination === c
                              ? { backgroundColor: accentColor, color: '#fff', borderColor: accentColor }
                              : undefined
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* TEACHER-SPECIFIC REGISTRATION FIELDS */
              <div className="p-4 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-[#0F0F0F]/80 space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: accentColor }}>
                  <GraduationCap className="w-4 h-4" />
                  <span>
                    {language === 'sw'
                      ? 'Taarifa Maalum za Mwalimu'
                      : 'Teacher Professional Details'}
                  </span>
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    <span>{t('teachingSubjectLabel')} *</span>
                    <FieldTick ok={validSubject} />
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={teachingSubject}
                      onChange={(e) => setTeachingSubject(e.target.value)}
                      placeholder={
                        language === 'sw'
                          ? 'Mfano: Hisabati, Fizikia, Programming...'
                          : 'e.g. Mathematics, Physics, Programming...'
                      }
                      className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validSubject)}`}
                    />
                    {validSubject && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {TEACHER_SUBJECTS.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setTeachingSubject(subj)}
                        style={
                          teachingSubject === subj
                            ? { backgroundColor: accentColor, color: '#fff', borderColor: accentColor }
                            : undefined
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-[11px] font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <span>{t('qualificationLabel')} *</span>
                      <FieldTick ok={validQualification} />
                    </label>
                    <select
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validQualification)}`}
                    >
                      {TEACHER_QUALIFICATIONS.map((q) => (
                        <option key={q.value} value={q.value}>
                          {language === 'sw' ? q.labelSw : q.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      <span>{t('experienceLabel')} *</span>
                      <FieldTick ok={validExperience} />
                    </label>
                    <select
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validExperience)}`}
                    >
                      {EXPERIENCE_RANGES.map((ex) => (
                        <option key={ex.value} value={ex.value}>
                          {language === 'sw' ? ex.labelSw : ex.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-neutral-800 space-y-3">
                  <div className="text-xs font-bold text-[#0A0A0A] dark:text-white">
                    {language === 'sw'
                      ? 'Sajili Shule Yako Hapa (Itaonekana Kwenye Shule & Kuunganishwa na NECTA)'
                      : 'Register Your School Details (Appears in Shule Hub & Connects to NECTA)'}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        <span>{language === 'sw' ? 'Jina la Shule *' : 'School Name *'}</span>
                        <FieldTick ok={validSchool} />
                      </label>
                      <input
                        type="text"
                        required
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder={
                          language === 'sw'
                            ? 'Mfano: Kibaha Secondary School'
                            : 'e.g. Kibaha Secondary School'
                        }
                        className={`w-full px-4 py-2.5 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validSchool)}`}
                      />
                    </div>

                    <div>
                      <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        <span>{language === 'sw' ? 'Namba ya Shule (NECTA) *' : 'School Number (NECTA) *'}</span>
                        <FieldTick ok={validSchoolNumber} />
                      </label>
                      <input
                        type="text"
                        required
                        value={schoolNumber}
                        onChange={(e) => setSchoolNumber(e.target.value.toUpperCase())}
                        placeholder="Mfano: S0135 / PS0101"
                        className={`w-full px-4 py-2.5 rounded-xl border font-mono uppercase text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validSchoolNumber)}`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {language === 'sw' ? 'Ngazi ya Shule' : 'School Level'}
                      </label>
                      <select
                        value={schoolLevel}
                        onChange={(e) => setSchoolLevel(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-sm text-[#0A0A0A] dark:text-white focus:outline-none"
                      >
                        <option value="Primary">Primary</option>
                        <option value="Secondary">Secondary (O-Level)</option>
                        <option value="Advanced">Advanced (A-Level)</option>
                        <option value="College">College / Diploma</option>
                        <option value="University">University</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        {language === 'sw' ? 'Mkoa *' : 'Region *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={schoolRegion}
                        onChange={(e) => setSchoolRegion(e.target.value)}
                        placeholder="Dar es Salaam / Pwani"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-sm text-[#0A0A0A] dark:text-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        <span>{language === 'sw' ? 'Wilaya / Mahali (Location)' : 'District / Location'}</span>
                        <FieldTick ok={validSchoolDistrict} />
                      </label>
                      <input
                        type="text"
                        value={schoolDistrict}
                        onChange={(e) => setSchoolDistrict(e.target.value)}
                        placeholder="Mfano: Ilala / Kinondoni"
                        className={`w-full px-3 py-2.5 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none ${inputRingClass(validSchoolDistrict)}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {language === 'sw' ? 'Kauli Mbiu ya Shule (Motto)' : 'School Motto (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={schoolMotto}
                      onChange={(e) => setSchoolMotto(e.target.value)}
                      placeholder={language === 'sw' ? 'Mfano: Elimu ni Mwanga wa Maisha' : 'e.g. Knowledge is Power'}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] text-sm text-[#0A0A0A] dark:text-white focus:outline-none"
                    />
                  </div>

                  {/* School Campus / Building Photo Upload */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141414] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {schoolPhotoBase64 ? (
                        <img
                          src={schoolPhotoBase64}
                          alt="School campus"
                          className="w-16 h-11 rounded-lg object-cover border border-emerald-500 shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-11 rounded-lg bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 flex items-center justify-center text-slate-400 shrink-0">
                          <Camera className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A0A0A] dark:text-white">
                          <span>{language === 'sw' ? 'Picha ya Majengo ya Shule' : 'School Building Photo'}</span>
                          <FieldTick ok={Boolean(schoolPhotoBase64)} />
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {schoolPhotoUploading
                            ? language === 'sw'
                              ? 'Inapakia picha ya shule...'
                              : 'Uploading school photo...'
                            : schoolPhotoBase64
                            ? language === 'sw'
                              ? 'Picha ya majengo imewekwa'
                              : 'Building photo ready'
                            : language === 'sw'
                            ? 'Pakia picha ya majengo au nembo ya shule'
                            : 'Upload campus building or school photo'}
                        </p>
                      </div>
                    </div>

                    <input
                      ref={schoolPhotoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleSchoolPhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => schoolPhotoInputRef.current?.click()}
                      style={{ backgroundColor: accentColor }}
                      className="px-3 py-2 rounded-lg text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {schoolPhotoBase64
                        ? language === 'sw'
                          ? 'Badili'
                          : 'Change'
                        : language === 'sw'
                        ? 'Weka Picha'
                        : 'Upload'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Password & Confirm Password with Hide/Unhide + Green Checkmarks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <span>{language === 'sw' ? 'Nenosiri (herufi 6+) *' : 'Password (min 6 chars) *'}</span>
                  <FieldTick ok={validPass} />
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validPass)}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <span>{language === 'sw' ? 'Thibitisha Nenosiri *' : 'Confirm Password *'}</span>
                  <FieldTick ok={validConfirm} />
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validConfirm)}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((p) => !p)}
                    aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: accentColor }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span>
                {loading
                  ? language === 'sw'
                    ? 'Inatengeneza akaunti...'
                    : 'Creating Account...'
                  : t('register')}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <span>{t('usernamePhoneEmailLabel')}</span>
                <FieldTick ok={validLoginId} />
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="0712 000 000 / student@example.com"
                  className={`w-full px-4 py-2.5 pr-10 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validLoginId)}`}
                />
                {validLoginId && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                )}
              </div>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <span>{language === 'sw' ? 'Nenosiri' : 'Password'}</span>
                <FieldTick ok={validLoginPass} />
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-2.5 pr-11 rounded-xl border text-sm text-[#0A0A0A] dark:text-white focus:outline-none transition-colors ${inputRingClass(validLoginPass)}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>{language === 'sw' ? 'Nikumbuke hadi nitoke' : 'Keep me signed in'}</span>
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen((f) => !f)}
                style={{ color: accentColor }}
                className="font-semibold hover:underline cursor-pointer"
              >
                {language === 'sw' ? 'Umesahau nenosiri?' : 'Forgot Password?'}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ backgroundColor: accentColor }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <span>{loading ? (language === 'sw' ? 'Inaingia...' : 'Signing in...') : t('signIn')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {mode === 'login' && forgotOpen && (
          <form
            onSubmit={handleForgot}
            className="mt-5 pt-5 border-t border-slate-200 dark:border-neutral-800 space-y-3"
          >
            <div className="text-xs font-semibold text-[#0A0A0A] dark:text-white">Reset Password</div>
            <input
              type="text"
              required
              value={forgotContact}
              onChange={(e) => setForgotContact(e.target.value)}
              placeholder="Enter your phone number or email"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0A0A0A] dark:bg-neutral-800 text-white text-xs font-semibold cursor-pointer"
            >
              Send Reset Instructions
            </button>
            {forgotMsg && <p className="text-xs text-slate-600 dark:text-slate-300">{forgotMsg}</p>}
          </form>
        )}
      </div>
    </div>
  );
};

export const LoginPage: React.FC = () => <AuthShell initialMode="login" />;
export const RegisterPage: React.FC = () => <AuthShell initialMode="register" />;
