import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Layers,
  PlaySquare,
  Library,
  Book,
  FileText,
  ClipboardCheck,
  Cpu,
  Sparkles,
  Award,
  Newspaper,
  Megaphone,
  Bell,
  MessageSquare,
  Home,
  Globe,
  Settings,
  Plug,
  HardDrive,
  BarChart3,
  History,
  Shield,
  Database,
  UserCog,
  LogOut,
  Eye,
  EyeOff,
  Menu,
  X,
  Plus,
  Trash2,
  Download,
  ArrowLeft,
  Film,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Image as ImageIcon,
  UserCheck,
  Coins,
  School,
  Inbox,
  Edit3,
  Crown,
  Check,
  Gamepad2,
  Tv,
  Radio,
} from 'lucide-react';
import { SmartOthroLogo } from '../components/Logo.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, downloadTextAsFile } from '../lib/api.ts';

type AdminSection =
  | 'dashboard'
  | 'logins'
  | 'students'
  | 'teachers'
  | 'coin_payments'
  | 'schools'
  | 'user_posts'
  | 'academic'
  | 'subjects'
  | 'courses'
  | 'lessons'
  | 'videos'
  | 'study_notes'
  | 'library'
  | 'books'
  | 'pdfs'
  | 'exams'
  | 'tech_academy'
  | 'games'
  | 'movies'
  | 'channels'
  | 'radios'
  | 'ai_management'
  | 'certificates'
  | 'news'
  | 'announcements'
  | 'notifications'
  | 'community'
  | 'contact_messages'
  | 'homepage'
  | 'language'
  | 'website_settings'
  | 'integrations'
  | 'storage'
  | 'reports'
  | 'logs'
  | 'security'
  | 'backup'
  | 'admin_users';

export const AdminPortalPage: React.FC = () => {
  const { adminUser, adminToken, setAdminAuth, logoutAdmin, navigate, refreshSettings } = useApp();

  // Auth / First-run bootstrap state
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('ELARA LEARN Super Admin');
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(true);
  const [forgotNotice, setForgotNotice] = useState(false);

  // Portal Navigation & Data
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashData, setDashData] = useState<any | null>(null);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [contentItems, setContentItems] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<Record<string, string>>({});
  const [integrationsInfo, setIntegrationsInfo] = useState<any>({});
  const [logs, setLogs] = useState<any[]>([]);
  const [toast, setToast] = useState('');

  // Quick Create States
  const [newTitle, setNewTitle] = useState('');
  const [newTitleSw, setNewTitleSw] = useState('');
  const [newMeta, setNewMeta] = useState('Secondary');
  const [newDesc, setNewDesc] = useState('');
  const [videoFormat, setVideoFormat] = useState<'reel' | 'youtube'>('reel');
  const [videoUrl, setVideoUrl] = useState('');
  const [tiktokLink, setTiktokLink] = useState('');
  const [videoLevel, setVideoLevel] = useState('Secondary');
  const [videoSubject, setVideoSubject] = useState('General');
  const [videoDuration, setVideoDuration] = useState('4 mins');
  const [videoBioSw, setVideoBioSw] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRole, setNewUserRole] = useState('student');

  // Full Admin Extensions: Coin Ledger, Real Storage, Edit/Grant User Modal, Safe Delete
  const [coinLedger, setCoinLedger] = useState<{
    transactions: any[];
    totalRevenueTzs: number;
    packages: any[];
  } | null>(null);
  const [storageInfo, setStorageInfo] = useState<{
    databaseBytes: number;
    folders: Record<string, { files: number; bytes: number }>;
  } | null>(null);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    nickname: '',
    phone: '',
    email: '',
    school_name: '',
    education_level: '',
    role: 'student',
    status: 'active',
    is_verified: 0,
    is_premium: 0,
    ai_coins: '30',
    ai_lifetime: 0,
    grant_package_id: '',
    new_password: '',
  });
  const [savingEditUser, setSavingEditUser] = useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);

  // Subject Card Kind, School Update & Admin Image Upload fields
  const [subjectCardKind, setSubjectCardKind] = useState<'note' | 'school_update'>('note');
  const [subjectSchoolName, setSubjectSchoolName] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Admin Community Post (Image + PDF) fields
  const [adminPostType, setAdminPostType] = useState('school_update');
  const [adminPostImageB64, setAdminPostImageB64] = useState('');
  const [adminPostPdfName, setAdminPostPdfName] = useState('');
  const [adminPostPdfB64, setAdminPostPdfB64] = useState('');

  // Book PDF Upload fields
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookCategory, setBookCategory] = useState('academic-books');
  const [bookPages, setBookPages] = useState('140');
  const [bookBioEn, setBookBioEn] = useState('');
  const [bookBioSw, setBookBioSw] = useState('');
  const [bookPdfName, setBookPdfName] = useState('');
  const [bookPdfBase64, setBookPdfBase64] = useState('');
  const [uploadingBookPdf, setUploadingBookPdf] = useState(false);

  // Exam PDF Upload fields
  const [examTitleEn, setExamTitleEn] = useState('');
  const [examTitleSw, setExamTitleSw] = useState('');
  const [examZone, setExamZone] = useState('TAHOSSA EXAMINATION ZONE');
  const [examLevel, setExamLevel] = useState('Secondary');
  const [examSubject, setExamSubject] = useState('Physics');
  const [examType, setExamType] = useState('past_paper');
  const [examYear, setExamYear] = useState('2026');
  const [examIsPremium, setExamIsPremium] = useState(false);
  const [examPdfName, setExamPdfName] = useState('');
  const [examPdfBase64, setExamPdfBase64] = useState('');
  const [uploadingExamPdf, setUploadingExamPdf] = useState(false);

  // Admin Gamez Zone (Downloadable Games with Cover Image, BIO & Download Link)
  const [gameTitle, setGameTitle] = useState('');
  const [gamePlatform, setGamePlatform] = useState('Android APK');
  const [gameSize, setGameSize] = useState('85 MB');
  const [gameDownloadUrl, setGameDownloadUrl] = useState('');
  const [gameImageUrl, setGameImageUrl] = useState('');
  const [gameBio, setGameBio] = useState('');
  const [editingGameId, setEditingGameId] = useState<number | null>(null);
  const [savingGame, setSavingGame] = useState(false);

  // Admin Movies (Netflix Hub)
  const [movieTitle, setMovieTitle] = useState('');
  const [movieGenre, setMovieGenre] = useState('Tech & Sci-Fi');
  const [movieYear, setMovieYear] = useState('2026');
  const [movieDuration, setMovieDuration] = useState('1h 45m');
  const [movieRating, setMovieRating] = useState('4.9');
  const [movieStreamUrl, setMovieStreamUrl] = useState('');
  const [movieDownloadUrl, setMovieDownloadUrl] = useState('');
  const [movieActionMode, setMovieActionMode] = useState<'both' | 'watch' | 'download'>('both');
  const [movieAccessTier, setMovieAccessTier] = useState<'free' | 'premium'>('free');
  const [movieImageUrl, setMovieImageUrl] = useState('');
  const [movieBio, setMovieBio] = useState('');
  const [editingMovieId, setEditingMovieId] = useState<number | null>(null);
  const [savingMovie, setSavingMovie] = useState(false);

  // Admin Live TV Channels (MPD / M3U8 / MP4)
  const [channelName, setChannelName] = useState('');
  const [channelCategory, setChannelCategory] = useState('Tanzania');
  const [channelProgram, setChannelProgram] = useState('');
  const [channelQuality, setChannelQuality] = useState('1080p HD');
  const [channelTier, setChannelTier] = useState<'free' | 'premium'>('free');
  const [channelStreamUrl, setChannelStreamUrl] = useState('');
  const [channelImageUrl, setChannelImageUrl] = useState('');
  const [editingChannelId, setEditingChannelId] = useState<number | null>(null);
  const [savingChannel, setSavingChannel] = useState(false);

  // Admin Radio Stations Live
  const [radioName, setRadioName] = useState('');
  const [radioFrequency, setRadioFrequency] = useState('88.5 FM');
  const [radioCategory, setRadioCategory] = useState('Tanzania FM');
  const [radioShow, setRadioShow] = useState('');
  const [radioStreamUrl, setRadioStreamUrl] = useState('');
  const [radioImageUrl, setRadioImageUrl] = useState('');
  const [editingRadioId, setEditingRadioId] = useState<number | null>(null);
  const [savingRadio, setSavingRadio] = useState(false);

  useEffect(() => {
    apiRequest<{ needsBootstrap: boolean }>('/api/admin/auth/status')
      .then((res) => setNeedsBootstrap(res.needsBootstrap))
      .catch(() => {});
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadSectionData = async (sec: AdminSection, tok: string) => {
    try {
      if (sec === 'dashboard' || sec === 'reports' || sec === 'logins') {
        const res = await apiRequest<any>('/api/admin/dashboard', { token: tok });
        setDashData(res);
      }
      if (sec === 'coin_payments') {
        const res = await apiRequest<{ transactions: any[]; totalRevenueTzs: number; packages: any[] }>(
          '/api/admin/coin-transactions',
          { token: tok }
        );
        setCoinLedger(res);
      }
      if (sec === 'storage') {
        const [dashRes, storRes] = await Promise.all([
          apiRequest<any>('/api/admin/dashboard', { token: tok }),
          apiRequest<{ databaseBytes: number; folders: Record<string, { files: number; bytes: number }> }>(
            '/api/admin/storage',
            { token: tok }
          ),
        ]);
        setDashData(dashRes);
        setStorageInfo(storRes);
      }
      if (sec === 'students' || sec === 'teachers' || sec === 'admin_users') {
        const roleFilter =
          sec === 'students' ? 'student' : sec === 'teachers' ? 'teacher' : 'all';
        const res = await apiRequest<{ users: any[] }>(
          `/api/admin/users?role=${roleFilter}&q=${encodeURIComponent(userSearch)}`,
          { token: tok }
        );
        setUsersList(res.users || []);
      }
      const contentMap: Partial<Record<AdminSection, string>> = {
        academic: 'subjects',
        subjects: 'subjects',
        courses: 'courses',
        tech_academy: 'courses',
        lessons: 'lessons',
        videos: 'videos',
        study_notes: 'study_notes',
        user_posts: 'user_posts',
        schools: 'schools',
        library: 'books',
        books: 'books',
        pdfs: 'books',
        exams: 'exams',
        games: 'games',
        movies: 'movies',
        channels: 'channels',
        radios: 'radios',
        certificates: 'certificates',
        news: 'news',
        announcements: 'announcements',
        notifications: 'notifications',
        community: 'forum',
        contact_messages: 'contact',
      };
      const cType = contentMap[sec];
      if (cType) {
        const res = await apiRequest<{ items: any[] }>(`/api/admin/content/${cType}`, { token: tok });
        setContentItems(res.items || []);
      }
      if (
        ['ai_management', 'homepage', 'language', 'website_settings', 'integrations', 'security'].includes(sec)
      ) {
        const res = await apiRequest<{ settings: Record<string, string>; integrations: any }>(
          '/api/admin/settings',
          { token: tok }
        );
        setSettingsData(res.settings || {});
        setIntegrationsInfo(res.integrations || {});
      }
      if (sec === 'logs') {
        const res = await apiRequest<{ logs: any[] }>('/api/admin/logs', { token: tok });
        setLogs(res.logs || []);
      }
    } catch (err: any) {
      notify(err.message || 'Unable to load admin data.');
    }
  };

  useEffect(() => {
    if (adminToken) {
      loadSectionData(section, adminToken);
    }
  }, [adminToken, section]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = needsBootstrap ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const body = needsBootstrap
        ? { full_name: fullName, identifier: email, password }
        : { identifier: email, password, remember };
      const res = await apiRequest<{ token: string; user: any }>(endpoint, {
        method: 'POST',
        body,
      });
      setNeedsBootstrap(false);
      setAdminAuth(res.user, res.token);
    } catch (err: any) {
      setAuthError(err.message || 'Administrator authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  // ADMIN LOGIN SCREEN
  if (!adminUser || !adminToken) {
    return (
      <div className="min-h-screen bg-[#0F0F0F] text-white flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-md bg-[#141414] border border-slate-800 rounded-2xl p-7 sm:p-9 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <SmartOthroLogo size={40} />
              <div>
                <div className="text-base font-bold font-display">ELARA LEARN Admin</div>
                <div className="text-xs theme-accent-text">Executive Control Center</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Site</span>
            </button>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1">
            {needsBootstrap ? 'Initialize Super Admin' : 'Welcome Back, Administrator'}
          </h1>
          <p className="text-xs text-slate-400 mb-6 leading-relaxed">
            {needsBootstrap
              ? 'First-run setup: claim the initial Super Administrator account using a phone number or email. Once created, this setup locks automatically.'
              : 'Sign in with your administrator phone number, username, or email credentials.'}
          </p>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-200">
              {authError}
            </div>
          )}

          <form key={needsBootstrap ? 'admin-bootstrap-form' : 'admin-login-form'} onSubmit={handleAdminLogin} className="space-y-4">
            {needsBootstrap && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Administrator Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName ?? ''}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0F0F0F] border border-slate-700 text-sm text-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Phone Number, Username, or Email
              </label>
              <input
                type="text"
                required
                value={email ?? ''}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="07... or admin@elaralearn.edu"
                className="w-full px-4 py-2.5 rounded-xl bg-[#0F0F0F] border border-slate-700 text-sm text-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={needsBootstrap ? 8 : 4}
                  value={password ?? ''}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 pr-11 rounded-xl bg-[#0F0F0F] border border-slate-700 text-sm text-white focus:outline-none focus:border-[var(--brand-accent)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label="Show or hide password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!needsBootstrap && (
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(remember)}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="rounded border-slate-700"
                  />
                  <span>Remember Me</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotNotice((p) => !p)}
                  className="text-[#FB923C] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            {forgotNotice && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
                To rotate Super Admin credentials, update ADMIN_EMAIL and ADMIN_PASSWORD in server environment secrets and restart the server.
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl theme-accent-btn text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {authLoading && (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              )}
              <span>
                {authLoading
                  ? 'Authenticating...'
                  : needsBootstrap
                  ? 'Create Super Admin & Enter'
                  : 'Secure Login'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ADMIN SIDEBAR
  const sidebarItems: { key: AdminSection | 'logout'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: '1. Dashboard', icon: LayoutDashboard },
    { key: 'logins', label: '1b. Loginers & Recent Logins', icon: UserCheck },
    { key: 'students', label: '2. Students & Coins', icon: Users },
    { key: 'teachers', label: '3. Teachers Management', icon: GraduationCap },
    { key: 'coin_payments', label: '3c. Coin Payments & Revenue', icon: Coins },
    { key: 'schools', label: '3d. Schools Hub Directory', icon: School },
    { key: 'user_posts', label: '3b. User Posts (Image & PDF)', icon: Sparkles },
    { key: 'academic', label: '4. Academic Management', icon: Layers },
    { key: 'subjects', label: '5. Subjects Management', icon: BookOpen },
    { key: 'courses', label: '6. Courses Management', icon: PlaySquare },
    { key: 'lessons', label: '7. Lessons Management', icon: FileText },
    { key: 'videos', label: '7b. Study Videos (TikTok & YouTube)', icon: Film },
    { key: 'study_notes', label: '7c. Nukuu / Study Notes', icon: FileText },
    { key: 'library', label: '8. Library Management', icon: Library },
    { key: 'books', label: '9. Books Management', icon: Book },
    { key: 'pdfs', label: '10. PDF Materials', icon: FileText },
    { key: 'exams', label: '11. Examination Management', icon: ClipboardCheck },
    { key: 'tech_academy', label: '12. Technology Academy', icon: Cpu },
    { key: 'games', label: '12b. Gamez Zone (Download Games)', icon: Gamepad2 },
    { key: 'movies', label: '12c. Movies (Netflix Hub)', icon: Film },
    { key: 'channels', label: '12d. Live TV Channels (MPD/M3U/MP4)', icon: Tv },
    { key: 'radios', label: '12e. Radio Stations Live', icon: Radio },
    { key: 'ai_management', label: '13. AI Learning Management', icon: Sparkles },
    { key: 'certificates', label: '14. Certificates', icon: Award },
    { key: 'news', label: '15. News and Updates', icon: Newspaper },
    { key: 'announcements', label: '16. Announcements', icon: Megaphone },
    { key: 'notifications', label: '17. Notifications', icon: Bell },
    { key: 'community', label: '18. Community Forum', icon: MessageSquare },
    { key: 'contact_messages', label: '18b. Contact Inbox Messages', icon: Inbox },
    { key: 'homepage', label: '19. Homepage Management', icon: Home },
    { key: 'language', label: '20. Language Management', icon: Globe },
    { key: 'website_settings', label: '21. Website & Copyright Settings', icon: Settings },
    { key: 'integrations', label: '22. API Integrations', icon: Plug },
    { key: 'storage', label: '23. Storage Management', icon: HardDrive },
    { key: 'reports', label: '24. Reports and Analytics', icon: BarChart3 },
    { key: 'logs', label: '25. Activity Logs', icon: History },
    { key: 'security', label: '26. Security Settings', icon: Shield },
    { key: 'backup', label: '27. Backup Management', icon: Database },
    { key: 'admin_users', label: '28. Admin Users & Permissions', icon: UserCog },
    { key: 'logout', label: '29. Logout', icon: LogOut },
  ];

  const handleUserAction = async (userId: number, patch: Record<string, unknown>) => {
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        token: adminToken,
        body: patch,
      });
      notify('User account updated.');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err.message);
    }
  };

  const openEditUserModal = (u: any) => {
    setEditingUser(u);
    setEditForm({
      full_name: u.full_name || '',
      nickname: u.nickname || '',
      phone: u.phone || '',
      email: u.email || '',
      school_name: u.school_name || '',
      education_level: u.education_level || '',
      role: u.role || 'student',
      status: u.status || 'active',
      is_verified: Number(u.is_verified || 0),
      is_premium: Number(u.is_premium || 0),
      ai_coins: String(u.ai_coins ?? 30),
      ai_lifetime: Number(u.ai_lifetime || 0),
      grant_package_id: '',
      new_password: '',
    });
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !adminToken || savingEditUser) return;
    setSavingEditUser(true);
    try {
      const payload: Record<string, unknown> = {
        full_name: editForm.full_name,
        nickname: editForm.nickname,
        phone: editForm.phone,
        email: editForm.email,
        school_name: editForm.school_name,
        education_level: editForm.education_level,
        role: editForm.role,
        status: editForm.status,
        is_verified: editForm.is_verified,
        is_premium: editForm.is_premium,
      };
      if (editForm.grant_package_id) {
        payload.grant_package_id = editForm.grant_package_id;
      } else {
        payload.ai_coins = Number(editForm.ai_coins || 0);
        payload.ai_lifetime = editForm.ai_lifetime;
      }
      if (editForm.new_password.trim().length >= 6) {
        payload.new_password = editForm.new_password.trim();
      }
      await apiRequest(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        token: adminToken,
        body: payload,
      });
      setEditingUser(null);
      notify('User profile, password & AI Coin package updated.');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Failed to update user.');
    } finally {
      setSavingEditUser(false);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (!adminToken) return;
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      setConfirmDeleteUserId(null);
      notify('User account deleted.');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to delete user.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        token: adminToken,
        body: {
          full_name: newUserName,
          email: newUserEmail,
          phone: newUserPhone,
          password: newUserPass,
          role: newUserRole,
        },
      });
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPhone('');
      setNewUserPass('');
      notify('User account created.');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err.message);
    }
  };

  const handleAdminImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    setUploadingImage(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await apiRequest<{ publicUrl: string }>('/api/admin/upload-image', {
            method: 'POST',
            token: adminToken,
            body: { image_base64: String(reader.result || '') },
          });
          setUploadedImageUrl(res.publicUrl);
          notify('Image uploaded successfully!');
        } catch (err: any) {
          notify(err?.message || 'Image upload failed.');
        } finally {
          setUploadingImage(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingImage(false);
    }
  };

  const handleAdminPublishUserPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      await apiRequest('/api/posts', {
        method: 'POST',
        token: adminToken,
        body: {
          post_type: adminPostType,
          title: newTitle,
          body: newDesc,
          subject_or_school: newMeta,
          image_base64: adminPostImageB64,
          pdf_base64: adminPostPdfB64,
          pdf_name: adminPostPdfName,
        },
      });
      setNewTitle('');
      setNewDesc('');
      setAdminPostImageB64('');
      setAdminPostPdfName('');
      setAdminPostPdfB64('');
      notify('Post published to all users with image & PDF!');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to publish post.');
    }
  };

  const handleCreateContent = async (type: string, e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/admin/content/${type}`, {
        method: 'POST',
        token: adminToken,
        body: {
          title: newTitle,
          title_en: newTitle,
          title_sw: newTitleSw || newTitle,
          level: newMeta,
          category: newMeta,
          author: newMeta,
          subject_or_category: newMeta,
          card_kind: subjectCardKind,
          school_name: subjectSchoolName,
          image_url: uploadedImageUrl || undefined,
          description_en: newDesc,
          summary_en: newDesc,
          message_en: newDesc,
        },
      });
      setNewTitle('');
      setNewTitleSw('');
      setNewDesc('');
      setSubjectSchoolName('');
      setUploadedImageUrl('');
      notify(`Created new ${type} entry.`);
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err.message);
    }
  };

  const handleSaveGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || savingGame) return;
    setSavingGame(true);
    try {
      const payload = {
        title: gameTitle,
        platform: gamePlatform,
        file_size: gameSize,
        download_url: gameDownloadUrl,
        image_url: gameImageUrl || uploadedImageUrl,
        bio: gameBio,
      };
      if (editingGameId) {
        await apiRequest(`/api/admin/games/${editingGameId}`, {
          method: 'PATCH',
          token: adminToken,
          body: payload,
        });
        notify('Game details & download link updated.');
      } else {
        await apiRequest('/api/admin/content/games', {
          method: 'POST',
          token: adminToken,
          body: payload,
        });
        notify('Game published to Gamez Zone!');
      }
      setEditingGameId(null);
      setGameTitle('');
      setGamePlatform('Android APK');
      setGameSize('85 MB');
      setGameDownloadUrl('');
      setGameImageUrl('');
      setGameBio('');
      setUploadedImageUrl('');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to save game.');
    } finally {
      setSavingGame(false);
    }
  };

  const handleSaveMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || savingMovie) return;
    setSavingMovie(true);
    try {
      const payload = {
        title: movieTitle,
        genre: movieGenre,
        year: Number(movieYear) || 2026,
        duration: movieDuration,
        rating: movieRating,
        stream_url: movieStreamUrl,
        download_url: movieDownloadUrl,
        action_mode: movieActionMode,
        access_tier: movieAccessTier,
        image_url: movieImageUrl || uploadedImageUrl,
        synopsis_sw: movieBio,
        synopsis_en: movieBio,
      };
      if (editingMovieId) {
        await apiRequest(`/api/admin/movies/${editingMovieId}`, {
          method: 'PATCH',
          token: adminToken,
          body: payload,
        });
        notify('Movie updated.');
      } else {
        await apiRequest('/api/admin/content/movies', {
          method: 'POST',
          token: adminToken,
          body: payload,
        });
        notify('Movie published to ELARAFLIX!');
      }
      setEditingMovieId(null);
      setMovieTitle('');
      setMovieStreamUrl('');
      setMovieDownloadUrl('');
      setMovieActionMode('both');
      setMovieAccessTier('free');
      setMovieImageUrl('');
      setMovieBio('');
      setUploadedImageUrl('');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to save movie.');
    } finally {
      setSavingMovie(false);
    }
  };

  const handleSaveChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || savingChannel) return;
    setSavingChannel(true);
    try {
      const payload = {
        name: channelName,
        category: channelCategory,
        program: channelProgram || 'Live TV Broadcast',
        quality: channelQuality,
        access_tier: channelTier,
        stream_url: channelStreamUrl,
        image_url: channelImageUrl || uploadedImageUrl,
      };
      if (editingChannelId) {
        await apiRequest(`/api/admin/channels/${editingChannelId}`, {
          method: 'PATCH',
          token: adminToken,
          body: payload,
        });
        notify('Live TV channel updated.');
      } else {
        await apiRequest('/api/admin/content/channels', {
          method: 'POST',
          token: adminToken,
          body: payload,
        });
        notify('Live TV channel added to ELARA TV MAX!');
      }
      setEditingChannelId(null);
      setChannelName('');
      setChannelTier('free');
      setChannelProgram('');
      setChannelStreamUrl('');
      setChannelImageUrl('');
      setUploadedImageUrl('');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to save channel.');
    } finally {
      setSavingChannel(false);
    }
  };

  const handleSaveRadio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || savingRadio) return;
    setSavingRadio(true);
    try {
      const payload = {
        name: radioName,
        frequency: radioFrequency,
        category: radioCategory,
        show_title: radioShow || 'Live FM Broadcast',
        stream_url: radioStreamUrl,
        image_url: radioImageUrl || uploadedImageUrl,
      };
      if (editingRadioId) {
        await apiRequest(`/api/admin/radios/${editingRadioId}`, {
          method: 'PATCH',
          token: adminToken,
          body: payload,
        });
        notify('Radio station updated.');
      } else {
        await apiRequest('/api/admin/content/radios', {
          method: 'POST',
          token: adminToken,
          body: payload,
        });
        notify('Radio station published!');
      }
      setEditingRadioId(null);
      setRadioName('');
      setRadioShow('');
      setRadioStreamUrl('');
      setRadioImageUrl('');
      setUploadedImageUrl('');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to save radio station.');
    } finally {
      setSavingRadio(false);
    }
  };

  const handleSelectPdfFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    onDone: (name: string, b64: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 18 * 1024 * 1024) {
      notify('PDF file is too large (max 18 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      onDone(file.name, result);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadBookPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || uploadingBookPdf) return;
    setUploadingBookPdf(true);
    try {
      await apiRequest('/api/admin/books/upload', {
        method: 'POST',
        token: adminToken,
        body: {
          title: bookTitle,
          author: bookAuthor || 'ELARA LEARN Press',
          category_slug: bookCategory,
          pages: Number(bookPages || 120),
          description_en: bookBioEn,
          description_sw: bookBioSw || bookBioEn,
          file_name: bookPdfName,
          file_base64: bookPdfBase64,
        },
      });
      setBookTitle('');
      setBookAuthor('');
      setBookBioEn('');
      setBookBioSw('');
      setBookPdfName('');
      setBookPdfBase64('');
      notify('Book & PDF uploaded to Maktaba successfully!');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to upload book PDF.');
    } finally {
      setUploadingBookPdf(false);
    }
  };

  const handleUploadExamPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || uploadingExamPdf) return;
    setUploadingExamPdf(true);
    try {
      await apiRequest('/api/admin/exams/upload', {
        method: 'POST',
        token: adminToken,
        body: {
          title_en: examTitleEn,
          title_sw: examTitleSw || examTitleEn,
          exam_zone: examZone,
          level: examLevel,
          subject_or_category: examSubject,
          exam_type: examType,
          year: Number(examYear || 2026),
          is_premium: examIsPremium,
          file_name: examPdfName,
          file_base64: examPdfBase64,
        },
      });
      setExamTitleEn('');
      setExamTitleSw('');
      setExamPdfName('');
      setExamPdfBase64('');
      notify('Examination PDF uploaded and published to Mitihani!');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err?.message || 'Unable to upload exam PDF.');
    } finally {
      setUploadingExamPdf(false);
    }
  };

  const handleCreateVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/content/videos', {
        method: 'POST',
        token: adminToken,
        body: {
          title_en: newTitle,
          title_sw: newTitleSw || newTitle,
          video_format: videoFormat,
          video_url: videoUrl.trim(),
          tiktok_link: tiktokLink.trim() || (videoUrl.includes('tiktok.com') ? videoUrl.trim() : ''),
          education_level: videoLevel,
          subject_tag: videoSubject || 'General',
          duration_label: videoDuration || '5 mins',
          bio_en: newDesc,
          bio_sw: videoBioSw || newDesc,
        },
      });
      setNewTitle('');
      setNewTitleSw('');
      setNewDesc('');
      setVideoBioSw('');
      setVideoUrl('');
      setTiktokLink('');
      notify('Study video link published.');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err.message || 'Unable to save video link.');
    }
  };

  const handleToggleContentStatus = async (type: string, item: any) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    await apiRequest(`/api/admin/content/${type}/${item.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: nextStatus },
    });
    notify(`Status updated to ${nextStatus}.`);
    loadSectionData(section, adminToken);
  };

  const handleDeleteContent = async (type: string, id: number) => {
    await apiRequest(`/api/admin/content/${type}/${id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    notify('Item deleted.');
    loadSectionData(section, adminToken);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/admin/settings', {
      method: 'PUT',
      token: adminToken,
      body: { settings: settingsData },
    });
    await refreshSettings();
    notify('Platform settings saved to database.');
  };

  const handleDownloadBackup = async () => {
    const data = await apiRequest('/api/admin/backup', { token: adminToken });
    downloadTextAsFile(
      `othronekam-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(data, null, 2)
    );
    notify('Database snapshot exported.');
  };

  const contentTypeForSection: Partial<Record<AdminSection, string>> = {
    academic: 'subjects',
    subjects: 'subjects',
    courses: 'courses',
    tech_academy: 'courses',
    lessons: 'lessons',
    videos: 'videos',
    study_notes: 'study_notes',
    user_posts: 'user_posts',
    schools: 'schools',
    library: 'books',
    books: 'books',
    pdfs: 'books',
    exams: 'exams',
    games: 'games',
    movies: 'movies',
    channels: 'channels',
    radios: 'radios',
    certificates: 'certificates',
    news: 'news',
    announcements: 'announcements',
    notifications: 'notifications',
    community: 'forum',
    contact_messages: 'contact',
  };

  const activeContentType = contentTypeForSection[section];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0F0F0F] flex">
      {/* Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0A0A0A] text-slate-200 border-r border-slate-800 flex flex-col transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <SmartOthroLogo size={28} />
            <span className="text-sm font-bold text-white font-display">Admin Console</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  if (item.key === 'logout') {
                    logoutAdmin();
                  } else {
                    setSection(item.key);
                  }
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'theme-accent-bg text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white dark:bg-[#141414] border-b border-slate-200 dark:border-neutral-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-bold text-[#0A0A0A] dark:text-white capitalize">
              {sidebarItems.find((i) => i.key === section)?.label || 'Dashboard'}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-slate-500">
              {adminUser.full_name} ({adminUser.role})
            </span>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 font-semibold text-[#0A0A0A] dark:text-white cursor-pointer"
            >
              Public Site
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl">
          {toast && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {toast}
            </div>
          )}

          {/* 1. DASHBOARD & 24. REPORTS */}
          {(section === 'dashboard' || section === 'reports') && dashData && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  ['Total Students', dashData.stats.totalStudents],
                  ['Active Students', dashData.stats.activeStudents],
                  ['Verified Accounts', dashData.stats.verifiedUsers ?? 0],
                  ['Total Teachers', dashData.stats.totalTeachers],
                  ['Coin Revenue (TZS)', Number(dashData.stats.totalCoinRevenueTzs ?? 0).toLocaleString()],
                  ['Coin Orders', dashData.stats.totalCoinTransactions ?? 0],
                  ['Schools Hub', dashData.stats.totalSchools ?? 0],
                  ['User Posts', dashData.stats.totalUserPosts ?? 0],
                  ['Study Notes', dashData.stats.totalStudyNotes ?? 0],
                  ['Study Videos', dashData.stats.totalVideos ?? 0],
                  ['Total Courses', dashData.stats.totalCourses],
                  ['Total Subjects', dashData.stats.totalSubjects],
                  ['Total Books', dashData.stats.totalBooks],
                  ['Total Exams', dashData.stats.totalExams],
                  ['Contact Inbox', dashData.stats.pendingContactMessages ?? 0],
                  ['Certificates', dashData.stats.totalCertificates],
                  ['Total Visitors', dashData.stats.totalVisitors],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl p-4"
                  >
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                      {val}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{label}</div>
                  </div>
                ))}
              </div>

              {/* Analytics Bar Chart */}
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
                <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                  Technology Academy Distribution
                </h2>
                <div className="space-y-3">
                  {(dashData.categoryBreakdown || []).map((row: any) => (
                    <div key={row.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="capitalize font-medium text-[#0A0A0A] dark:text-white">
                          {row.category.replace('_', ' ')}
                        </span>
                        <span className="font-mono">{row.count} courses</span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full theme-accent-bg"
                          style={{ width: `${Math.min(100, row.count * 25)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
                  <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                    Recent Registrations
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    {(dashData.recentRegistrations || []).map((u: any) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800"
                      >
                        <div>
                          <div className="font-semibold text-[#0A0A0A] dark:text-white">{u.full_name}</div>
                          <div className="text-slate-500">{u.email}</div>
                        </div>
                        <span className="font-mono uppercase theme-accent-text">{u.role}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
                  <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                    Loginers & Recent Sign-Ins
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    {(dashData.recentLogins || []).slice(0, 8).map((u: any) => (
                      <div
                        key={`login-${u.id}`}
                        className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800"
                      >
                        <div>
                          <div className="font-semibold text-[#0A0A0A] dark:text-white flex items-center gap-1">
                            <span>{u.full_name}</span>
                            {u.is_verified ? <BadgeCheck className="w-3.5 h-3.5 text-sky-500" /> : null}
                          </div>
                          <div className="text-slate-500">{u.phone || u.email}</div>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400">
                          {String(u.last_login_at || '').slice(0, 16)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
                  <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                    Recent Audit Activities
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    {(dashData.recentActivities || []).map((act: any) => (
                      <div
                        key={act.id}
                        className="py-2 border-b border-slate-100 dark:border-neutral-800"
                      >
                        <div className="font-mono font-semibold text-[#0A0A0A] dark:text-white">
                          {act.action}
                        </div>
                        <div className="text-slate-500">
                          {act.actor_email} · {String(act.created_at).slice(0, 16)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                      Recent Elara Coin Payments
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('coin_payments')}
                      className="text-xs font-bold theme-accent-text hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {(dashData.recentCoinPayments || []).length === 0 ? (
                      <p className="text-slate-500 py-2">No coin purchases recorded yet.</p>
                    ) : (
                      (dashData.recentCoinPayments || []).slice(0, 8).map((tx: any) => (
                        <div
                          key={`tx-${tx.id}`}
                          className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-neutral-800"
                        >
                          <div>
                            <div className="font-semibold text-[#0A0A0A] dark:text-white">
                              {tx.full_name || 'Student'} · {tx.package_name}
                            </div>
                            <div className="text-slate-500 font-mono">{tx.phone}</div>
                          </div>
                          <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                            TZS {Number(tx.amount_tzs || 0).toLocaleString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3c. COIN PAYMENTS & REVENUE LEDGER */}
          {section === 'coin_payments' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5">
                  <div className="text-xs text-slate-500">Total Coin Revenue</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                    TZS {Number(coinLedger?.totalRevenueTzs || 0).toLocaleString()}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5">
                  <div className="text-xs text-slate-500">Total Coin Orders</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white mt-1">
                    {coinLedger?.transactions?.length ?? 0}
                  </div>
                </div>
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5">
                  <div className="text-xs text-slate-500">Active Coin Tiers</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white mt-1">
                    {coinLedger?.packages?.length ?? 7}
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 overflow-x-auto">
                <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                  Elara AI Coin Payments &amp; Access Subscriptions
                </h2>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                      <th className="py-2 pr-4">Student</th>
                      <th className="py-2 pr-4">Package</th>
                      <th className="py-2 pr-4">Coins</th>
                      <th className="py-2 pr-4">Amount (TZS)</th>
                      <th className="py-2 pr-4">Payment Phone</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(coinLedger?.transactions || []).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-500">
                          No coin transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      (coinLedger?.transactions || []).map((tx: any) => (
                        <tr key={tx.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                          <td className="py-2.5 pr-4">
                            <div className="font-semibold text-[#0A0A0A] dark:text-white">
                              {tx.full_name || `User #${tx.user_id}`}
                            </div>
                            <div className="text-[11px] text-slate-400">{tx.email}</div>
                          </td>
                          <td className="py-2.5 pr-4 font-semibold">
                            {tx.package_name}
                            {tx.ai_lifetime ? (
                              <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] font-mono text-amber-500">
                                <Crown className="w-3 h-3" />
                                LIFETIME
                              </span>
                            ) : null}
                          </td>
                          <td className="py-2.5 pr-4 font-mono tabular-nums">
                            {tx.coins_added >= 999999 ? '∞' : `+${tx.coins_added}`}
                          </td>
                          <td className="py-2.5 pr-4 font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {Number(tx.amount_tzs || 0).toLocaleString()}
                          </td>
                          <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {tx.phone || '—'}
                          </td>
                          <td className="py-2.5 font-mono tabular-nums text-slate-500">
                            {String(tx.created_at || '').slice(0, 16)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 1b. DEDICATED LOGINERS & RECENT SIGN-INS */}
          {section === 'logins' && dashData && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4 overflow-x-auto">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                Loginers Registry (Recent Account Logins)
              </h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Nickname</th>
                    <th className="py-2 pr-4">Phone / Email</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Last Login</th>
                  </tr>
                </thead>
                <tbody>
                  {(dashData.recentLogins || []).map((u: any) => (
                    <tr key={u.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                      <td className="py-2.5 pr-4 font-semibold text-[#0A0A0A] dark:text-white flex items-center gap-1">
                        <span>{u.full_name}</span>
                        {u.is_verified ? <BadgeCheck className="w-3.5 h-3.5 text-sky-500" /> : null}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-slate-500">{u.nickname ? `@${u.nickname}` : '—'}</td>
                      <td className="py-2.5 pr-4 text-slate-500">{u.phone || u.email}</td>
                      <td className="py-2.5 pr-4 uppercase font-mono">{u.role}</td>
                      <td className="py-2.5 pr-4 font-mono">{u.status}</td>
                      <td className="py-2.5 font-mono text-slate-500">{String(u.last_login_at || '').slice(0, 19)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 2, 3, 28. USERS, TEACHERS & ADMIN RBAC MANAGEMENT */}
          {(section === 'students' || section === 'teachers' || section === 'admin_users') && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateUser}
                className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3"
              >
                <input
                  type="text"
                  required
                  value={newUserName ?? ''}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="tel"
                  value={newUserPhone ?? ''}
                  onChange={(e) => setNewUserPhone(e.target.value)}
                  placeholder="Phone (e.g. 0712...)"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="email"
                  required
                  value={newUserEmail ?? ''}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="Email"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="password"
                  required
                  value={newUserPass ?? ''}
                  onChange={(e) => setNewUserPass(e.target.value)}
                  placeholder="Initial Password"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <select
                  value={newUserRole ?? 'student'}
                  onChange={(e) => setNewUserRole(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="academic_manager">Academic Manager</option>
                  <option value="content_manager">Content Manager</option>
                  <option value="admin">Administrator</option>
                  <option value="super_admin">Super Admin</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Account</span>
                </button>
              </form>

              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Accounts Registry</h2>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={userSearch ?? ''}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, phone or email..."
                      className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => loadSectionData(section, adminToken)}
                      className="px-3 py-1.5 rounded-lg bg-[#0A0A0A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Search
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                        <th className="py-2 pr-4">Name &amp; Nickname</th>
                        <th className="py-2 pr-4">Phone / Email</th>
                        <th className="py-2 pr-4">Role</th>
                        <th className="py-2 pr-4">Coins &amp; Plan</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Actions (Verify / Edit / Grant / Delete)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersList.map((u) => (
                        <tr key={u.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                          <td className="py-2.5 pr-4">
                            <div className="flex items-center gap-1 font-semibold text-[#0A0A0A] dark:text-white">
                              <span>{u.full_name}</span>
                              {u.is_verified ? <BadgeCheck className="w-4 h-4 text-sky-500 shrink-0" /> : null}
                              {u.is_premium ? <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" /> : null}
                            </div>
                            {u.nickname && <div className="text-[11px] font-mono text-slate-400">@{u.nickname}</div>}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-500">
                            <div className="font-mono tabular-nums">{u.phone || '—'}</div>
                            <div className="text-[11px]">{u.email}</div>
                          </td>
                          <td className="py-2.5 pr-4">
                            <select
                              value={u.role || 'student'}
                              onChange={(e) => handleUserAction(u.id, { role: e.target.value })}
                              className="px-2 py-1 rounded bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                            >
                              <option value="student">student</option>
                              <option value="teacher">teacher</option>
                              <option value="academic_manager">academic_manager</option>
                              <option value="content_manager">content_manager</option>
                              <option value="admin">admin</option>
                              <option value="super_admin">super_admin</option>
                            </select>
                          </td>
                          <td className="py-2.5 pr-4 font-mono tabular-nums">
                            {u.ai_lifetime ? (
                              <span className="text-amber-500 font-bold">∞ Lifetime</span>
                            ) : u.ai_package_expires_at && Date.parse(u.ai_package_expires_at) > Date.now() ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                {u.ai_coins}C · {u.ai_package_label || 'Active'}
                              </span>
                            ) : Number(u.ai_voice_seconds ?? 1800) > 0 ? (
                              <span>Try {Math.ceil(Number(u.ai_voice_seconds ?? 1800) / 60)}m</span>
                            ) : (
                              <span className="text-red-500">Expired</span>
                            )}
                          </td>
                          <td className="py-2.5 pr-4 font-mono">
                            <div>{u.status}</div>
                            <div className="text-[11px] text-slate-400">
                              {u.verification_status || 'approved'} · {u.is_verified ? 'verified' : 'standard'}
                            </div>
                          </td>
                          <td className="py-2.5 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditUserModal(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 text-[#0A0A0A] dark:text-white text-[11px] font-semibold hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Edit / Coins</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUserAction(u.id, {
                                  is_verified: u.is_verified ? 0 : 1,
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                                u.is_verified
                                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-600'
                                  : 'border-slate-200 dark:border-neutral-700'
                              }`}
                            >
                              <BadgeCheck className="w-3.5 h-3.5" />
                              <span>{u.is_verified ? 'Tick ON' : 'Give Tick'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUserAction(u.id, {
                                  verification_status: 'approved',
                                  status: 'active',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUserAction(u.id, {
                                  verification_status: 'rejected',
                                  status: 'blocked',
                                  is_verified: 0,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-300 dark:border-red-900 text-red-600 text-[11px] font-semibold cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                            {u.role === 'teacher' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUserAction(u.id, {
                                    teacher_approved: u.teacher_approved ? 0 : 1,
                                  })
                                }
                                className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 text-[11px] cursor-pointer"
                              >
                                {u.teacher_approved ? 'Revoke Teacher' : 'Approve Teacher'}
                              </button>
                            )}
                            {confirmDeleteUserId === u.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Confirm Delete</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-neutral-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 text-[11px] cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CONTENT MANAGEMENT SECTIONS (Subjects, Courses, Lessons, Videos, Library, Books, Exams, News, Announcements, Community, Certificates) */}
          {activeContentType && (
            <div className="space-y-6">
              {activeContentType === 'videos' && (
                <form
                  key="content-form-videos"
                  onSubmit={handleCreateVideo}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                    Add TikTok Study Reel or Level-Based YouTube Lesson
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={videoFormat ?? 'reel'}
                      onChange={(e) => setVideoFormat(e.target.value === 'youtube' ? 'youtube' : 'reel')}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="reel">TikTok / Short Study Reel</option>
                      <option value="youtube">YouTube Tutorial (By Level)</option>
                    </select>
                    <select
                      value={videoLevel ?? 'Secondary'}
                      onChange={(e) => setVideoLevel(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Primary">Primary</option>
                      <option value="Secondary">Secondary (O-Level)</option>
                      <option value="Advanced">Advanced (A-Level)</option>
                      <option value="College">College</option>
                      <option value="University">University</option>
                      <option value="Professional">Professional</option>
                      <option value="All">All Levels</option>
                    </select>
                    <input
                      type="text"
                      value={videoSubject ?? ''}
                      onChange={(e) => setVideoSubject(e.target.value)}
                      placeholder="Subject (e.g. Mathematics, Physics, ICT)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newTitle ?? ''}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Video Title (English)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newTitleSw ?? ''}
                      onChange={(e) => setNewTitleSw(e.target.value)}
                      placeholder="Video Title (Kiswahili)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={videoDuration ?? ''}
                      onChange={(e) => setVideoDuration(e.target.value)}
                      placeholder="Duration (e.g. 60s or 12 mins)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      required
                      value={videoUrl ?? ''}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="Video Link (YouTube URL or TikTok URL)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="url"
                      value={tiktokLink ?? ''}
                      onChange={(e) => setTiktokLink(e.target.value)}
                      placeholder="Optional TikTok Study Link (https://www.tiktok.com/...)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <textarea
                      rows={2}
                      required
                      value={newDesc ?? ''}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Lesson BIO (English) - shown beneath video..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={videoBioSw ?? ''}
                      onChange={(e) => setVideoBioSw(e.target.value)}
                      placeholder="Maelezo Mafupi / BIO (Kiswahili)..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Publish Study Video Link</span>
                  </button>
                </form>
              )}

              {activeContentType === 'books' && (
                <form
                  key="content-form-books"
                  onSubmit={handleUploadBookPdf}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                    Upload Book or PDF Material to Maktaba (Students See Cover, BIO &amp; DOWNLOAD HAPA)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={bookTitle ?? ''}
                      onChange={(e) => setBookTitle(e.target.value)}
                      placeholder="Book Title"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={bookAuthor ?? ''}
                      onChange={(e) => setBookAuthor(e.target.value)}
                      placeholder="Author Name"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <select
                      value={bookCategory ?? 'academic-books'}
                      onChange={(e) => setBookCategory(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="academic-books">Academic Books</option>
                      <option value="programming-books">Programming &amp; IT</option>
                      <option value="science-books">Science Books</option>
                      <option value="mathematics-books">Mathematics</option>
                      <option value="business-books">Business &amp; Finance</option>
                      <option value="novels">Novels &amp; Literature</option>
                      <option value="dictionaries">Dictionaries</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <textarea
                      rows={2}
                      required
                      value={bookBioEn ?? ''}
                      onChange={(e) => setBookBioEn(e.target.value)}
                      placeholder="Book BIO (English)..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={bookBioSw ?? ''}
                      onChange={(e) => setBookBioSw(e.target.value)}
                      placeholder="Maelezo / BIO ya Kitabu (Kiswahili)..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <input
                      type="number"
                      min={1}
                      value={bookPages ?? ''}
                      onChange={(e) => setBookPages(e.target.value)}
                      placeholder="Pages (e.g. 140)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                        <FileText className="w-4 h-4 theme-accent-text" />
                        <span>{bookPdfName ? bookPdfName : 'Choose PDF File (Max 18MB)'}</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={(e) =>
                            handleSelectPdfFile(e, (name, b64) => {
                              setBookPdfName(name);
                              setBookPdfBase64(b64);
                            })
                          }
                          className="hidden"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={uploadingBookPdf}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{uploadingBookPdf ? 'Uploading PDF...' : 'Upload Book & PDF'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {activeContentType === 'exams' && (
                <form
                  key="content-form-exams"
                  onSubmit={handleUploadExamPdf}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                    Upload Examination PDF (TAHOSSA / NECTA / CSSC Zone + Level &amp; Subject Category)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={examTitleEn ?? ''}
                      onChange={(e) => setExamTitleEn(e.target.value)}
                      placeholder="Exam Title (English)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={examTitleSw ?? ''}
                      onChange={(e) => setExamTitleSw(e.target.value)}
                      placeholder="Jina la Mtihani (Kiswahili)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      required
                      list="exam-zone-presets"
                      value={examZone ?? ''}
                      onChange={(e) => setExamZone(e.target.value)}
                      placeholder="Zone (e.g. TAHOSSA EXAMINATION ZONE)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <datalist id="exam-zone-presets">
                      <option value="TAHOSSA EXAMINATION ZONE" />
                      <option value="NECTA NATIONAL ZONE" />
                      <option value="CSSC REGIONAL ZONE" />
                      <option value="ELARA TECH ZONE" />
                    </datalist>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <select
                      value={examLevel ?? 'Secondary'}
                      onChange={(e) => setExamLevel(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Primary">Primary</option>
                      <option value="Secondary">Secondary</option>
                      <option value="Advanced">Advanced (A-Level)</option>
                      <option value="College">College</option>
                      <option value="University">University</option>
                      <option value="Tech">Tech &amp; IT</option>
                    </select>
                    <select
                      value={examSubject ?? 'Physics'}
                      onChange={(e) => setExamSubject(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Mathematics">Mathematics</option>
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Biology">Biology</option>
                      <option value="English">English</option>
                      <option value="Kiswahili">Kiswahili</option>
                      <option value="Geography">Geography</option>
                      <option value="History">History</option>
                      <option value="Computer & IT">Computer &amp; IT</option>
                    </select>
                    <select
                      value={examType ?? 'past_paper'}
                      onChange={(e) => setExamType(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="past_paper">Past Paper</option>
                      <option value="online_exam">Online Examination</option>
                      <option value="practice_test">Practice Test</option>
                      <option value="daily_quiz">Daily Quiz</option>
                    </select>
                    <input
                      type="number"
                      value={examYear ?? ''}
                      onChange={(e) => setExamYear(e.target.value)}
                      placeholder="Year (2026)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                        <FileText className="w-4 h-4 theme-accent-text" />
                        <span>{examPdfName ? examPdfName : 'Choose Exam PDF (Max 18MB)'}</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={(e) =>
                            handleSelectPdfFile(e, (name, b64) => {
                              setExamPdfName(name);
                              setExamPdfBase64(b64);
                            })
                          }
                          className="hidden"
                        />
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(examIsPremium)}
                          onChange={(e) => setExamIsPremium(e.target.checked)}
                        />
                        <span>PRENIUM VIP Exam</span>
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={uploadingExamPdf}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{uploadingExamPdf ? 'Uploading Exam...' : 'Publish Exam PDF'}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeContentType === 'games' && (
                <form
                  key="content-form-games"
                  onSubmit={handleSaveGame}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                      {editingGameId
                        ? `Edit Game #${editingGameId} (Link, Cover Photo & BIO)`
                        : 'Add Downloadable Game to Gamez Zone (Cover Photo, BIO & Download Link)'}
                    </div>
                    {editingGameId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGameId(null);
                          setGameTitle('');
                          setGameDownloadUrl('');
                          setGameImageUrl('');
                          setGameBio('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={gameTitle ?? ''}
                      onChange={(e) => setGameTitle(e.target.value)}
                      placeholder="Game Name (e.g. GTA San Andreas Lite)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <select
                      value={gamePlatform ?? 'Android APK'}
                      onChange={(e) => setGamePlatform(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Android APK">Android APK</option>
                      <option value="PC Windows">PC Windows</option>
                      <option value="Android APK & PC">Android APK &amp; PC</option>
                      <option value="PPSSPP / ISO">PPSSPP / ISO</option>
                      <option value="PlayStation / Console">PlayStation / Console</option>
                    </select>
                    <input
                      type="text"
                      value={gameSize ?? ''}
                      onChange={(e) => setGameSize(e.target.value)}
                      placeholder="File Size (e.g. 120 MB)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      required
                      value={gameDownloadUrl ?? ''}
                      onChange={(e) => setGameDownloadUrl(e.target.value)}
                      placeholder="Direct Download Link (https://...)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={gameImageUrl || uploadedImageUrl || ''}
                      onChange={(e) => setGameImageUrl(e.target.value)}
                      placeholder="Game Cover Image URL (or upload below)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>

                  <textarea
                    rows={3}
                    required
                    value={gameBio ?? ''}
                    onChange={(e) => setGameBio(e.target.value)}
                    placeholder="Game BIO & maelezo mafupi ya jinsi ya ku-install au kucheza..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                      <ImageIcon className="w-4 h-4 text-sky-500" />
                      <span>
                        {uploadingImage
                          ? 'Uploading game photo...'
                          : gameImageUrl || uploadedImageUrl
                          ? 'Game Cover Image Ready'
                          : 'Upload Game Cover Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAdminImageUpload}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="submit"
                      disabled={savingGame}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {savingGame
                          ? 'Saving...'
                          : editingGameId
                          ? 'Update Game'
                          : 'Publish Game & Download Link'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {activeContentType === 'movies' && (
                <form
                  key="content-form-movies"
                  onSubmit={handleSaveMovie}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                      {editingMovieId
                        ? `Edit Movie #${editingMovieId}`
                        : 'Add Movie to ELARAFLIX (Netflix Cinema Hub)'}
                    </div>
                    {editingMovieId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMovieId(null);
                          setMovieTitle('');
                          setMovieStreamUrl('');
                          setMovieDownloadUrl('');
                          setMovieActionMode('both');
                          setMovieAccessTier('free');
                          setMovieImageUrl('');
                          setMovieBio('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      value={movieTitle ?? ''}
                      onChange={(e) => setMovieTitle(e.target.value)}
                      placeholder="Movie Title"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <select
                      value={movieGenre ?? 'Tech & Sci-Fi'}
                      onChange={(e) => setMovieGenre(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Tech & Sci-Fi">Tech &amp; Sci-Fi</option>
                      <option value="Swahili Cinema">Swahili Cinema</option>
                      <option value="Documentary">Documentary</option>
                      <option value="Action">Action</option>
                      <option value="Drama">Drama</option>
                    </select>
                    <input
                      type="text"
                      value={movieYear ?? ''}
                      onChange={(e) => setMovieYear(e.target.value)}
                      placeholder="Year (e.g. 2026)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={movieDuration ?? ''}
                      onChange={(e) => setMovieDuration(e.target.value)}
                      placeholder="Duration (e.g. 1h 50m)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={movieActionMode ?? 'both'}
                      onChange={(e) => setMovieActionMode(e.target.value as 'both' | 'watch' | 'download')}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold"
                    >
                      <option value="both">Tazama &amp; Download (Vyote)</option>
                      <option value="watch">Tazama Tu (Watch Only)</option>
                      <option value="download">Download Tu (Download Only)</option>
                    </select>
                    <select
                      value={movieAccessTier ?? 'free'}
                      onChange={(e) => setMovieAccessTier(e.target.value as 'free' | 'premium')}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold"
                    >
                      <option value="free">FREE (Bure)</option>
                      <option value="premium">PREMIUM</option>
                    </select>
                    <input
                      type="text"
                      value={movieRating ?? ''}
                      onChange={(e) => setMovieRating(e.target.value)}
                      placeholder="Rating (e.g. 4.9)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      required={movieActionMode !== 'download'}
                      value={movieStreamUrl ?? ''}
                      onChange={(e) => setMovieStreamUrl(e.target.value)}
                      placeholder="Stream URL (.mp4, .m3u8, .mpd)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="url"
                      required={movieActionMode === 'download'}
                      value={movieDownloadUrl ?? ''}
                      onChange={(e) => setMovieDownloadUrl(e.target.value)}
                      placeholder="Direct Download URL (.mp4 / .mkv / .zip — optional if same)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={movieImageUrl || uploadedImageUrl || ''}
                    onChange={(e) => setMovieImageUrl(e.target.value)}
                    placeholder="Movie Poster Image URL (or upload below)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <textarea
                    rows={2}
                    required
                    value={movieBio ?? ''}
                    onChange={(e) => setMovieBio(e.target.value)}
                    placeholder="Movie synopsis / maelezo mafupi ya filamu..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                      <ImageIcon className="w-4 h-4 text-red-500" />
                      <span>{uploadingImage ? 'Uploading poster...' : 'Upload Poster Image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAdminImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingMovie}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{savingMovie ? 'Saving...' : editingMovieId ? 'Update Movie' : 'Publish Movie'}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeContentType === 'channels' && (
                <form
                  key="content-form-channels"
                  onSubmit={handleSaveChannel}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                      {editingChannelId
                        ? `Edit ELARA TV MAX Channel #${editingChannelId}`
                        : 'Add Live TV Channel to ELARA TV MAX (MPD / M3U / M3U8 / MP4)'}
                    </div>
                    {editingChannelId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingChannelId(null);
                          setChannelName('');
                          setChannelTier('free');
                          setChannelProgram('');
                          setChannelStreamUrl('');
                          setChannelImageUrl('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      required
                      value={channelName ?? ''}
                      onChange={(e) => setChannelName(e.target.value)}
                      placeholder="Channel Name (e.g. ELARA Sports 1 HD)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <select
                      value={channelCategory ?? 'Tanzania'}
                      onChange={(e) => setChannelCategory(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Tanzania">Tanzania</option>
                      <option value="Sports">Sports</option>
                      <option value="Entertainment">Entertainment</option>
                      <option value="Habari & News">Habari &amp; News</option>
                      <option value="Tech & Science">Tech &amp; Science</option>
                    </select>
                    <select
                      value={channelTier ?? 'free'}
                      onChange={(e) => setChannelTier(e.target.value === 'premium' ? 'premium' : 'free')}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="free">FREE (Bure)</option>
                      <option value="premium">PREMIUM (VIP)</option>
                    </select>
                    <input
                      type="text"
                      value={channelQuality ?? ''}
                      onChange={(e) => setChannelQuality(e.target.value)}
                      placeholder="Quality (e.g. 1080p HD)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      required
                      value={channelStreamUrl ?? ''}
                      onChange={(e) => setChannelStreamUrl(e.target.value)}
                      placeholder="Live Stream URL (.mpd, .m3u8, .m3u, .mp4)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={channelProgram ?? ''}
                      onChange={(e) => setChannelProgram(e.target.value)}
                      placeholder="Program Description (e.g. Ligi Kuu Live)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={channelImageUrl || uploadedImageUrl || ''}
                    onChange={(e) => setChannelImageUrl(e.target.value)}
                    placeholder="Channel Thumbnail Image URL (or upload below)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                      <ImageIcon className="w-4 h-4 text-sky-500" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Channel Cover'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAdminImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingChannel}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{savingChannel ? 'Saving...' : editingChannelId ? 'Update Channel' : 'Publish TV Channel'}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeContentType === 'radios' && (
                <form
                  key="content-form-radios"
                  onSubmit={handleSaveRadio}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                      {editingRadioId
                        ? `Edit Radio Station #${editingRadioId}`
                        : 'Add Live Radio Station (Audio Stream & Category)'}
                    </div>
                    {editingRadioId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRadioId(null);
                          setRadioName('');
                          setRadioShow('');
                          setRadioStreamUrl('');
                          setRadioImageUrl('');
                        }}
                        className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={radioName ?? ''}
                      onChange={(e) => setRadioName(e.target.value)}
                      placeholder="Station Name (e.g. Clouds FM)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={radioFrequency ?? ''}
                      onChange={(e) => setRadioFrequency(e.target.value)}
                      placeholder="Frequency (e.g. 88.5 FM)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <select
                      value={radioCategory ?? 'Tanzania FM'}
                      onChange={(e) => setRadioCategory(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="Tanzania FM">Tanzania FM</option>
                      <option value="Music & Vibe">Music &amp; Vibe</option>
                      <option value="Tech & Campus">Tech &amp; Campus</option>
                      <option value="Habari & Jamii">Habari &amp; Jamii</option>
                      <option value="Gospel & Dini">Gospel &amp; Dini</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      required
                      value={radioStreamUrl ?? ''}
                      onChange={(e) => setRadioStreamUrl(e.target.value)}
                      placeholder="Audio Stream URL (https://... .mp3 / .aac / .m3u8)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={radioShow ?? ''}
                      onChange={(e) => setRadioShow(e.target.value)}
                      placeholder="Current Show Name"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={radioImageUrl || uploadedImageUrl || ''}
                    onChange={(e) => setRadioImageUrl(e.target.value)}
                    placeholder="Radio Icon / Cover Image URL (or upload below)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                      <ImageIcon className="w-4 h-4 text-emerald-500" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Radio Image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAdminImageUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={savingRadio}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{savingRadio ? 'Saving...' : editingRadioId ? 'Update Radio' : 'Publish Radio Station'}</span>
                    </button>
                  </div>
                </form>
              )}

              {activeContentType === 'user_posts' && (
                <form
                  key="content-form-user_posts"
                  onSubmit={handleAdminPublishUserPost}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                    Publish Official Post / Exam / Book / School Update / IT Lesson (Image &amp; PDF Upload)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={adminPostType || 'school_update'}
                      onChange={(e) => setAdminPostType(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="exam">Exam (Mtihani)</option>
                      <option value="book">Book (Kitabu)</option>
                      <option value="school_update">School Update (Taarifa ya Shule)</option>
                      <option value="result">Exam Results (Matokeo)</option>
                      <option value="tech_lesson">IT / Tech Lesson</option>
                      <option value="post">General Post</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={newTitle || ''}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Post Title"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newMeta || ''}
                      onChange={(e) => setNewMeta(e.target.value)}
                      placeholder="School / Subject"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={newDesc || ''}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Full post body..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                      <ImageIcon className="w-4 h-4 text-sky-500" />
                      <span>{adminPostImageB64 ? 'Image Selected' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => setAdminPostImageB64(String(reader.result || ''));
                          reader.readAsDataURL(file);
                        }}
                        className="hidden"
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                      <FileText className="w-4 h-4 text-red-500" />
                      <span>{adminPostPdfName ? adminPostPdfName : 'Upload PDF'}</span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={(e) =>
                          handleSelectPdfFile(e, (name, b64) => {
                            setAdminPostPdfName(name);
                            setAdminPostPdfB64(b64);
                          })
                        }
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Publish Admin Post</span>
                    </button>
                  </div>
                </form>
              )}

              {['subjects', 'courses', 'news', 'announcements', 'notifications'].includes(
                activeContentType
              ) && (
                <form
                  key={`content-form-${activeContentType}`}
                  onSubmit={(e) => handleCreateContent(activeContentType, e)}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white capitalize">
                    Add New {activeContentType} Item
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newTitle || ''}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Title (English)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newTitleSw || ''}
                      onChange={(e) => setNewTitleSw(e.target.value)}
                      placeholder="Title (Kiswahili)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newMeta || ''}
                      onChange={(e) => setNewMeta(e.target.value)}
                      placeholder="Level / Author / Category"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  {activeContentType === 'subjects' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={subjectCardKind ?? 'note'}
                        onChange={(e) =>
                          setSubjectCardKind(e.target.value === 'school_update' ? 'school_update' : 'note')
                        }
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                      >
                        <option value="note">Study Notes Card (Nukuu)</option>
                        <option value="school_update">School Update Card (Update ya Shule)</option>
                      </select>
                      <input
                        type="text"
                        value={subjectSchoolName || ''}
                        onChange={(e) => setSubjectSchoolName(e.target.value)}
                        placeholder="School Name (e.g. Feza Boys High School)"
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                      />
                    </div>
                  )}
                  <textarea
                    rows={2}
                    required
                    value={newDesc || ''}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Description or body text..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    {['news', 'announcements'].includes(activeContentType) && (
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer">
                        <ImageIcon className="w-4 h-4 text-sky-500" />
                        <span>
                          {uploadingImage
                            ? 'Uploading image...'
                            : uploadedImageUrl
                            ? 'Image Ready'
                            : 'Upload Cover Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleAdminImageUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Publish to Database</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                      <th className="py-2 pr-4">ID</th>
                      <th className="py-2 pr-4">Title / Summary</th>
                      <th className="py-2 pr-4">Details</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contentItems.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                        <td className="py-2.5 pr-4 font-mono">#{item.id}</td>
                        <td className="py-2.5 pr-4 font-semibold text-[#0A0A0A] dark:text-white">
                          {activeContentType === 'schools' ||
                          activeContentType === 'channels' ||
                          activeContentType === 'radios'
                            ? item.name
                            : activeContentType === 'contact'
                            ? `${item.name} — ${item.subject}`
                            : item.title_en || item.title || item.cert_code || item.course_title}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-500">
                          {activeContentType === 'videos'
                            ? `${item.video_format === 'reel' ? 'TikTok Reel' : 'YouTube'} · ${item.education_level} · ${item.subject_tag}`
                            : activeContentType === 'games'
                            ? `${item.platform} · ${item.file_size} · ${item.downloads_count || 0} downloads`
                            : activeContentType === 'movies'
                            ? `${String(item.access_tier || 'free').toUpperCase()} · ${
                                item.action_mode === 'watch'
                                  ? 'Tazama Tu'
                                  : item.action_mode === 'download'
                                  ? 'Download Tu'
                                  : 'Tazama & Download'
                              } · ${item.genre} · ${item.year}`
                            : activeContentType === 'channels'
                            ? `${String(item.access_tier || 'free').toUpperCase()} · ${item.category} · ${item.quality} · ${String(item.stream_type || 'm3u8').toUpperCase()}`
                            : activeContentType === 'radios'
                            ? `${item.frequency} · ${item.category} · ${item.show_title || ''}`
                            : activeContentType === 'schools'
                            ? `${item.school_number} · ${item.level} · ${item.region} (${item.updates_count || 0} updates)`
                            : activeContentType === 'contact'
                            ? `${item.email || '—'} · ${String(item.message || '').slice(0, 75)}`
                            : item.level || item.author || item.category || item.student_name || item.course_title || '—'}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {activeContentType === 'schools'
                            ? item.verified
                              ? 'verified'
                              : 'unverified'
                            : item.status || (item.active !== undefined ? (item.active ? 'active' : 'paused') : 'issued')}
                        </td>
                        <td className="py-2.5 flex flex-wrap items-center gap-2">
                          {activeContentType === 'games' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGameId(item.id);
                                setGameTitle(item.title || '');
                                setGamePlatform(item.platform || 'Android APK');
                                setGameSize(item.file_size || '65 MB');
                                setGameDownloadUrl(item.download_url || '');
                                setGameImageUrl(item.image_url || '');
                                setGameBio(item.bio || '');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {activeContentType === 'movies' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMovieId(item.id);
                                setMovieTitle(item.title || '');
                                setMovieGenre(item.genre || 'Tech & Sci-Fi');
                                setMovieYear(String(item.year || '2026'));
                                setMovieDuration(item.duration || '1h 45m');
                                setMovieRating(item.rating || '4.8');
                                setMovieStreamUrl(item.stream_url || '');
                                setMovieDownloadUrl(item.download_url || '');
                                setMovieActionMode(
                                  item.action_mode === 'watch' || item.action_mode === 'download' ? item.action_mode : 'both'
                                );
                                setMovieAccessTier(item.access_tier === 'premium' ? 'premium' : 'free');
                                setMovieImageUrl(item.image_url || '');
                                setMovieBio(item.synopsis_sw || item.synopsis_en || '');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {activeContentType === 'channels' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChannelId(item.id);
                                setChannelName(item.name || '');
                                setChannelCategory(item.category || 'Tanzania');
                                setChannelTier(item.access_tier === 'premium' ? 'premium' : 'free');
                                setChannelProgram(item.program || '');
                                setChannelQuality(item.quality || '1080p HD');
                                setChannelStreamUrl(item.stream_url || '');
                                setChannelImageUrl(item.image_url || '');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {activeContentType === 'radios' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRadioId(item.id);
                                setRadioName(item.name || '');
                                setRadioFrequency(item.frequency || 'FM Live');
                                setRadioCategory(item.category || 'Tanzania FM');
                                setRadioShow(item.show_title || '');
                                setRadioStreamUrl(item.stream_url || '');
                                setRadioImageUrl(item.image_url || '');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {activeContentType === 'schools' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/content/schools/${item.id}`, {
                                  method: 'PATCH',
                                  token: adminToken,
                                  body: { verified: !item.verified },
                                });
                                notify(`School verification ${!item.verified ? 'enabled' : 'removed'}.`);
                                loadSectionData(section, adminToken);
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                            >
                              {item.verified ? 'Unverify' : 'Verify School'}
                            </button>
                          )}
                          {activeContentType === 'contact' && item.status !== 'resolved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/content/contact/${item.id}`, {
                                  method: 'PATCH',
                                  token: adminToken,
                                  body: { status: 'resolved' },
                                });
                                notify('Contact message marked as resolved.');
                                loadSectionData(section, adminToken);
                              }}
                              className="px-2.5 py-1 rounded border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 cursor-pointer"
                            >
                              Mark Resolved
                            </button>
                          )}
                          {item.status && activeContentType !== 'contact' && (
                            <button
                              type="button"
                              onClick={() => handleToggleContentStatus(activeContentType, item)}
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                            >
                              {item.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                          )}
                          {activeContentType !== 'certificates' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteContent(activeContentType, item.id)}
                              className="text-red-600 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* WEBSITE SETTINGS, HOMEPAGE, LANGUAGE, AI MANAGEMENT, SECURITY */}
          {['ai_management', 'homepage', 'language', 'website_settings', 'security'].includes(section) && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                Platform Configuration
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Website Name</label>
                  <input
                    type="text"
                    value={settingsData.site_name || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, site_name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Tagline</label>
                  <input
                    type="text"
                    value={settingsData.tagline || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, tagline: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Hero Title (English)</label>
                  <input
                    type="text"
                    value={settingsData.hero_banner_title_en || ''}
                    onChange={(e) =>
                      setSettingsData({ ...settingsData, hero_banner_title_en: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Hero Title (Kiswahili)</label>
                  <input
                    type="text"
                    value={settingsData.hero_banner_title_sw || ''}
                    onChange={(e) =>
                      setSettingsData({ ...settingsData, hero_banner_title_sw: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Copyright Text (Footer Across Site)
                  </label>
                  <input
                    type="text"
                    value={settingsData.copyright_text || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, copyright_text: e.target.value })}
                    placeholder="Copyright © 2026 ELARA LEARN. All Rights Reserved."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={settingsData.contact_email || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, contact_email: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={settingsData.contact_phone || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, contact_phone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Contact Address</label>
                  <input
                    type="text"
                    value={settingsData.contact_address || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, contact_address: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    WhatsApp Customer Help Number
                  </label>
                  <input
                    type="text"
                    value={settingsData.whatsapp_number || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, whatsapp_number: e.target.value })}
                    placeholder="+255 712 000 450"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    WhatsApp Support URL (wa.me link)
                  </label>
                  <input
                    type="text"
                    value={settingsData.whatsapp_url || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, whatsapp_url: e.target.value })}
                    placeholder="https://wa.me/255712000450"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Official Channel Name
                  </label>
                  <input
                    type="text"
                    value={settingsData.channel_name || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, channel_name: e.target.value })}
                    placeholder="ELARA LEARN Official Channel"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Official Channel URL
                  </label>
                  <input
                    type="text"
                    value={settingsData.channel_url || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, channel_url: e.target.value })}
                    placeholder="https://whatsapp.com/channel/..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">SEO Keywords</label>
                  <input
                    type="text"
                    value={settingsData.seo_keywords || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, seo_keywords: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Teacher Content Approval
                  </label>
                  <select
                    value={settingsData.teacher_auto_approve_content || 'false'}
                    onChange={(e) =>
                      setSettingsData({ ...settingsData, teacher_auto_approve_content: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  >
                    <option value="false">Require Admin Review (Draft first)</option>
                    <option value="true">Auto-Publish Teacher Submissions</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    AI Tutor Status
                  </label>
                  <select
                    value={settingsData.ai_enabled || 'true'}
                    onChange={(e) => setSettingsData({ ...settingsData, ai_enabled: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  >
                    <option value="true">Enabled</option>
                    <option value="false">Paused</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Site Maintenance Mode
                  </label>
                  <select
                    value={settingsData.maintenance_mode || 'false'}
                    onChange={(e) => setSettingsData({ ...settingsData, maintenance_mode: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  >
                    <option value="false">Live (Public Access Active)</option>
                    <option value="true">Maintenance Banner On</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">YouTube Channel URL</label>
                  <input
                    type="text"
                    value={settingsData.youtube_url || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, youtube_url: e.target.value })}
                    placeholder="https://youtube.com/@elaralearn"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Instagram Profile URL</label>
                  <input
                    type="text"
                    value={settingsData.instagram_url || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, instagram_url: e.target.value })}
                    placeholder="https://instagram.com/elaralearn"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Facebook Page URL</label>
                  <input
                    type="text"
                    value={settingsData.facebook_url || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, facebook_url: e.target.value })}
                    placeholder="https://facebook.com/elaralearn"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">TikTok Profile URL</label>
                  <input
                    type="text"
                    value={settingsData.tiktok_url || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, tiktok_url: e.target.value })}
                    placeholder="https://tiktok.com/@elaralearn"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Website SEO Description
                </label>
                <input
                  type="text"
                  value={settingsData.site_description || ''}
                  onChange={(e) => setSettingsData({ ...settingsData, site_description: e.target.value })}
                  placeholder="ELARA LEARN — African AI Education & Smart Academic Hub"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Footer About Text (English)
                  </label>
                  <textarea
                    rows={2}
                    value={settingsData.footer_about_en || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, footer_about_en: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Footer About Text (Kiswahili)
                  </label>
                  <textarea
                    rows={2}
                    value={settingsData.footer_about_sw || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, footer_about_sw: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  AI Tutor System Instructions
                </label>
                <textarea
                  rows={3}
                  value={settingsData.ai_system_prompt || ''}
                  onChange={(e) => setSettingsData({ ...settingsData, ai_system_prompt: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
              >
                Save Configuration
              </button>
            </form>
          )}

          {/* 22. API INTEGRATIONS (Environment Status Only — No Raw Secret Inputs) */}
          {section === 'integrations' && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                Server Environment & API Integrations
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Secret credentials are managed strictly via server environment variables (Settings &gt; Secrets) and never stored in browser bundles.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
                  <div className="font-bold text-[#0A0A0A] dark:text-white mb-1">Gemini AI Provider</div>
                  <div className="text-slate-500">
                    Model: {integrationsInfo.geminiModel || 'gemini-4-hydrogen'}
                  </div>
                  <div className="mt-2 font-semibold theme-accent-text">
                    {integrationsInfo.geminiConfigured
                      ? 'Connected via GEMINI_API_KEY'
                      : 'Awaiting GEMINI_API_KEY in Server Secrets'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
                  <div className="font-bold text-[#0A0A0A] dark:text-white mb-1">Email SMTP Gateway</div>
                  <div className="text-slate-500">Host: {integrationsInfo.smtpHost}</div>
                  <div className="mt-2 font-semibold text-[#0284C7]">
                    {integrationsInfo.smtpConfigured
                      ? 'Configured via Server Environment'
                      : 'Configure SMTP_HOST / SMTP_USER in Server Secrets'}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
                  <div className="font-bold text-[#0A0A0A] dark:text-white mb-1">Relational Database</div>
                  <div className="text-slate-500">{integrationsInfo.databaseEngine || 'SQLite 3'}</div>
                  <div className="mt-2 font-semibold text-emerald-600">Operational</div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
                  <div className="font-bold text-[#0A0A0A] dark:text-white mb-1">Admin Bootstrap Policy</div>
                  <div className="text-slate-500">
                    {integrationsInfo.envAdminBootstrap
                      ? 'Managed via ADMIN_EMAIL / ADMIN_PASSWORD'
                      : 'Database Super Admin Claim Active'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 23. STORAGE MANAGEMENT (Real SQLite & Disk Metrics) */}
          {section === 'storage' && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Storage &amp; Disk Usage</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Real-time persistent SQLite database footprint and uploaded PDFs/images across folders.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800">
                  <div className="text-xs text-slate-500">SQLite Database</div>
                  <div className="text-xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white mt-1">
                    {((storageInfo?.databaseBytes || 0) / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </div>
                {(['books', 'exams', 'posts', 'schools'] as const).map((folder) => {
                  const info = storageInfo?.folders?.[folder] || { files: 0, bytes: 0 };
                  return (
                    <div
                      key={folder}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800"
                    >
                      <div className="text-xs text-slate-500 capitalize">Uploads: {folder}</div>
                      <div className="text-xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white mt-1">
                        {info.files} files
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {(info.bytes / (1024 * 1024)).toFixed(2)} MB
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 25. ACTIVITY LOGS */}
          {section === 'logs' && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 overflow-x-auto">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">Audit Activity Logs</h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                    <th className="py-2 pr-4">Timestamp</th>
                    <th className="py-2 pr-4">Actor</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                      <td className="py-2 pr-4 font-mono text-slate-500">{String(l.created_at).slice(0, 19)}</td>
                      <td className="py-2 pr-4">{l.actor_email}</td>
                      <td className="py-2 pr-4 font-mono font-semibold theme-accent-text">{l.action}</td>
                      <td className="py-2 text-slate-500">{l.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 27. BACKUP MANAGEMENT */}
          {section === 'backup' && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                Database Backup &amp; Snapshot Export
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Download a complete JSON snapshot of subjects, courses, books, examinations, and website configuration from the live SQLite database.
              </p>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Database Snapshot (JSON)</span>
              </button>
            </div>
          )}
        </main>
      </div>

      {/* EDIT USER, RESET PASSWORD & GRANT ELARA COIN PACKAGE MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                  Edit User &amp; AI Coin Access — #{editingUser.id}
                </h3>
                <p className="text-xs text-slate-500">{editingUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form key={`edit-user-${editingUser.id}`} onSubmit={handleSaveEditUser} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editForm.full_name ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Nickname</label>
                  <input
                    type="text"
                    value={editForm.nickname ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, nickname: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Phone</label>
                  <input
                    type="text"
                    value={editForm.phone ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={editForm.email ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">School Name</label>
                  <input
                    type="text"
                    value={editForm.school_name ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, school_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Education Level</label>
                  <input
                    type="text"
                    value={editForm.education_level ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, education_level: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Account Status</label>
                  <select
                    value={editForm.status ?? 'active'}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  >
                    <option value="active">Active</option>
                    <option value="blocked">Blocked</option>
                    <option value="pending">Pending</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Reset Password (Optional, 6+ chars)</label>
                  <input
                    type="password"
                    value={editForm.new_password ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, new_password: e.target.value })}
                    placeholder="Leave blank to keep existing"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 space-y-3">
                <div className="font-bold text-[#0A0A0A] dark:text-white">
                  Elara AI Coins, Lifetime Pass &amp; Badges
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1">Grant Coin Package Directly</label>
                    <select
                      value={editForm.grant_package_id ?? ''}
                      onChange={(e) => setEditForm({ ...editForm, grant_package_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700"
                    >
                      <option value="">-- Keep / Edit Coins Manually --</option>
                      <option value="pack_8_2h">8 Coins · Saa 2 (TZS 1,000)</option>
                      <option value="pack_20_1d">20 Coins · Siku 1 (TZS 2,000)</option>
                      <option value="pack_40_3d">40 Coins · Siku 3 (TZS 3,000)</option>
                      <option value="pack_50_2w">50 Coins · Wiki 2 (TZS 5,000)</option>
                      <option value="pack_70_1m">70 Coins · Mwezi 1 (TZS 7,000)</option>
                      <option value="pack_100_3m">100 Coins · Miezi 3 (TZS 12,000)</option>
                      <option value="pack_unlimited_lifetime">Unlimited Coins · Lifetime (TZS 20,000)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 mb-1">Manual Coin Balance</label>
                    <input
                      type="number"
                      min={0}
                      disabled={Boolean(editForm.grant_package_id)}
                      value={editForm.ai_coins ?? '0'}
                      onChange={(e) => setEditForm({ ...editForm, ai_coins: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 font-mono"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editForm.is_verified)}
                      onChange={(e) => setEditForm({ ...editForm, is_verified: e.target.checked ? 1 : 0 })}
                    />
                    <span>Verified Blue Tick</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editForm.is_premium)}
                      onChange={(e) => setEditForm({ ...editForm, is_premium: e.target.checked ? 1 : 0 })}
                    />
                    <span>PRENIUM VIP Member</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editForm.ai_lifetime)}
                      onChange={(e) => setEditForm({ ...editForm, ai_lifetime: e.target.checked ? 1 : 0 })}
                    />
                    <span>Unlimited Lifetime AI Pass</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEditUser}
                  className="px-5 py-2 rounded-xl theme-accent-btn text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingEditUser ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
