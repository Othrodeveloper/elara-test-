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
} from 'lucide-react';
import { SmartOthroLogo } from '../components/Logo.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest, downloadTextAsFile } from '../lib/api.ts';

type AdminSection =
  | 'dashboard'
  | 'students'
  | 'teachers'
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
  | 'ai_management'
  | 'certificates'
  | 'news'
  | 'announcements'
  | 'notifications'
  | 'community'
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
  const [newUserName, setNewUserName] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRole, setNewUserRole] = useState('student');

  // Subjects Card Kind & School Update fields
  const [subjectCardKind, setSubjectCardKind] = useState<'note' | 'school_update'>('note');
  const [subjectSchoolName, setSubjectSchoolName] = useState('');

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
      if (sec === 'dashboard' || sec === 'reports' || sec === 'storage') {
        const res = await apiRequest<any>('/api/admin/dashboard', { token: tok });
        setDashData(res);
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
        library: 'books',
        books: 'books',
        pdfs: 'books',
        exams: 'exams',
        certificates: 'certificates',
        news: 'news',
        announcements: 'announcements',
        notifications: 'notifications',
        community: 'forum',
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

          <form onSubmit={handleAdminLogin} className="space-y-4">
            {needsBootstrap && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Administrator Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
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
                value={email}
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
                  value={password}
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
                    checked={remember}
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

  // 29-ITEM ADMIN SIDEBAR
  const sidebarItems: { key: AdminSection | 'logout'; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: '1. Dashboard', icon: LayoutDashboard },
    { key: 'students', label: '2. Students Management', icon: Users },
    { key: 'teachers', label: '3. Teachers Management', icon: GraduationCap },
    { key: 'academic', label: '4. Academic Management', icon: Layers },
    { key: 'subjects', label: '5. Subjects Management', icon: BookOpen },
    { key: 'courses', label: '6. Courses Management', icon: PlaySquare },
    { key: 'lessons', label: '7. Lessons Management', icon: FileText },
    { key: 'videos', label: '7b. Study Videos (TikTok & YouTube)', icon: Film },
    { key: 'study_notes', label: '7c. Student Study Notes (Pending Approvals)', icon: FileText },
    { key: 'library', label: '8. Library Management', icon: Library },
    { key: 'books', label: '9. Books Management', icon: Book },
    { key: 'pdfs', label: '10. PDF Materials', icon: FileText },
    { key: 'exams', label: '11. Examination Management', icon: ClipboardCheck },
    { key: 'tech_academy', label: '12. Technology Academy', icon: Cpu },
    { key: 'ai_management', label: '13. AI Learning Management', icon: Sparkles },
    { key: 'certificates', label: '14. Certificates', icon: Award },
    { key: 'news', label: '15. News and Updates', icon: Newspaper },
    { key: 'announcements', label: '16. Announcements', icon: Megaphone },
    { key: 'notifications', label: '17. Notifications', icon: Bell },
    { key: 'community', label: '18. Community Management', icon: MessageSquare },
    { key: 'homepage', label: '19. Homepage Management', icon: Home },
    { key: 'language', label: '20. Language Management', icon: Globe },
    { key: 'website_settings', label: '21. Website Settings', icon: Settings },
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

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        token: adminToken,
        body: {
          full_name: newUserName,
          email: newUserEmail,
          password: newUserPass,
          role: newUserRole,
        },
      });
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPass('');
      notify('User account created.');
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err.message);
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
          description_en: newDesc,
          summary_en: newDesc,
          message_en: newDesc,
        },
      });
      setNewTitle('');
      setNewTitleSw('');
      setNewDesc('');
      setSubjectSchoolName('');
      notify(`Created new ${type} entry.`);
      loadSectionData(section, adminToken);
    } catch (err: any) {
      notify(err.message);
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
    library: 'books',
    books: 'books',
    pdfs: 'books',
    exams: 'exams',
    certificates: 'certificates',
    news: 'news',
    announcements: 'announcements',
    notifications: 'notifications',
    community: 'forum',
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
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {[
                  ['Total Students', dashData.stats.totalStudents],
                  ['Active Students', dashData.stats.activeStudents],
                  ['Total Teachers', dashData.stats.totalTeachers],
                  ['Total Courses', dashData.stats.totalCourses],
                  ['Total Subjects', dashData.stats.totalSubjects],
                  ['Total Books', dashData.stats.totalBooks],
                  ['Total Exams', dashData.stats.totalExams],
                  ['Tech Lessons', dashData.stats.totalTechLessons],
                  ['AI Lessons', dashData.stats.totalAiLessons],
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
              </div>
            </div>
          )}

          {/* 2, 3, 28. USERS, TEACHERS & ADMIN RBAC MANAGEMENT */}
          {(section === 'students' || section === 'teachers' || section === 'admin_users') && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateUser}
                className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <input
                  type="text"
                  required
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="Full Name"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="email"
                  required
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  placeholder="Email"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="password"
                  required
                  value={newUserPass}
                  onChange={(e) => setNewUserPass(e.target.value)}
                  placeholder="Initial Password"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <select
                  value={newUserRole}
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
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name or email..."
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
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 pr-4">Email</th>
                        <th className="py-2 pr-4">Role</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {usersList.map((u) => (
                        <tr key={u.id} className="border-b border-slate-100 dark:border-neutral-800/60">
                          <td className="py-2.5 pr-4 font-semibold text-[#0A0A0A] dark:text-white">
                            {u.full_name}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-500">{u.email}</td>
                          <td className="py-2.5 pr-4">
                            <select
                              value={u.role}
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
                          <td className="py-2.5 pr-4 font-mono">{u.status}</td>
                          <td className="py-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleUserAction(u.id, {
                                  status: u.status === 'active' ? 'blocked' : 'active',
                                })
                              }
                              className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 hover:border-[var(--brand-accent)] cursor-pointer"
                            >
                              {u.status === 'active' ? 'Block' : 'Activate'}
                            </button>
                            {u.role === 'teacher' && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUserAction(u.id, {
                                    teacher_approved: u.teacher_approved ? 0 : 1,
                                  })
                                }
                                className="px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 cursor-pointer"
                              >
                                {u.teacher_approved ? 'Revoke Approval' : 'Approve Teacher'}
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
                  onSubmit={handleCreateVideo}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                    Add TikTok Study Reel or Level-Based YouTube Lesson
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={videoFormat}
                      onChange={(e) => setVideoFormat(e.target.value === 'youtube' ? 'youtube' : 'reel')}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    >
                      <option value="reel">TikTok / Short Study Reel</option>
                      <option value="youtube">YouTube Tutorial (By Level)</option>
                    </select>
                    <select
                      value={videoLevel}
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
                      value={videoSubject}
                      onChange={(e) => setVideoSubject(e.target.value)}
                      placeholder="Subject (e.g. Mathematics, Physics, ICT)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Video Title (English)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newTitleSw}
                      onChange={(e) => setNewTitleSw(e.target.value)}
                      placeholder="Video Title (Kiswahili)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={videoDuration}
                      onChange={(e) => setVideoDuration(e.target.value)}
                      placeholder="Duration (e.g. 60s or 12 mins)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="url"
                      required
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="Video Link (YouTube URL or TikTok URL)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="url"
                      value={tiktokLink}
                      onChange={(e) => setTiktokLink(e.target.value)}
                      placeholder="Optional TikTok Study Link (https://www.tiktok.com/...)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <textarea
                      rows={2}
                      required
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Lesson BIO (English) - shown beneath video..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={videoBioSw}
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
                      value={bookTitle}
                      onChange={(e) => setBookTitle(e.target.value)}
                      placeholder="Book Title"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={bookAuthor}
                      onChange={(e) => setBookAuthor(e.target.value)}
                      placeholder="Author Name"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <select
                      value={bookCategory}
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
                      value={bookBioEn}
                      onChange={(e) => setBookBioEn(e.target.value)}
                      placeholder="Book BIO (English)..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={bookBioSw}
                      onChange={(e) => setBookBioSw(e.target.value)}
                      placeholder="Maelezo / BIO ya Kitabu (Kiswahili)..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <input
                      type="number"
                      min={1}
                      value={bookPages}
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
                      value={examTitleEn}
                      onChange={(e) => setExamTitleEn(e.target.value)}
                      placeholder="Exam Title (English)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={examTitleSw}
                      onChange={(e) => setExamTitleSw(e.target.value)}
                      placeholder="Jina la Mtihani (Kiswahili)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      required
                      list="exam-zone-presets"
                      value={examZone}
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
                      value={examLevel}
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
                      value={examSubject}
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
                      value={examType}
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
                      value={examYear}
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
                          checked={examIsPremium}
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

              {['subjects', 'courses', 'news', 'announcements', 'notifications'].includes(
                activeContentType
              ) && (
                <form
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
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Title (English)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newTitleSw}
                      onChange={(e) => setNewTitleSw(e.target.value)}
                      placeholder="Title (Kiswahili)"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                    <input
                      type="text"
                      value={newMeta}
                      onChange={(e) => setNewMeta(e.target.value)}
                      placeholder="Level / Author / Category"
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                    />
                  </div>
                  {activeContentType === 'subjects' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={subjectCardKind}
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
                        value={subjectSchoolName}
                        onChange={(e) => setSubjectSchoolName(e.target.value)}
                        placeholder="School Name (e.g. Feza Boys High School)"
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                      />
                    </div>
                  )}
                  <textarea
                    rows={2}
                    required
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Description or body text..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl theme-accent-btn text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Publish to Database</span>
                  </button>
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
                          {item.title_en || item.title || item.cert_code || item.course_title}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-500">
                          {activeContentType === 'videos'
                            ? `${item.video_format === 'reel' ? 'TikTok Reel' : 'YouTube'} · ${item.education_level} · ${item.subject_tag}`
                            : item.level || item.author || item.category || item.student_name || item.course_title || '—'}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {item.status || (item.active !== undefined ? (item.active ? 'active' : 'paused') : 'issued')}
                        </td>
                        <td className="py-2.5 flex items-center gap-2">
                          {item.status && (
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
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={settingsData.contact_email || ''}
                    onChange={(e) => setSettingsData({ ...settingsData, contact_email: e.target.value })}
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

          {/* 23. STORAGE MANAGEMENT */}
          {section === 'storage' && (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Storage & Assets</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Visual course banners, library book covers, and SQLite persistent database storage are served directly from verified application assets and local persistent volume.
              </p>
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
                Database Backup & Snapshot Export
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
    </div>
  );
};
