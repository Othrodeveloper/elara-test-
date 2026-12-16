import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  BookOpen,
  Calendar,
  FileText,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  Search,
  Settings,
  GraduationCap,
  Sparkles,
  Users,
} from 'lucide-react';
import { SmartOthroLogo, AnimatedBrandName } from '../components/Logo.tsx';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { PostComposer, SocialPostCard, VerifiedBadge } from '../components/SocialPostsHub.tsx';

const CertificateCard: React.FC<{ cert: any }> = ({ cert }) => {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    const verifyUrl = `${window.location.origin}/verify/${cert.cert_code}`;
    QRCode.toDataURL(verifyUrl, { width: 120, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [cert.cert_code]);

  return (
    <div className="bg-white dark:bg-[#141414] border-2 border-[#0A0A0A] dark:border-[var(--brand-accent)] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <SmartOthroLogo size={32} />
          <span className="text-sm font-bold text-[#0A0A0A] dark:text-white flex items-center gap-1.5">
            <AnimatedBrandName className="text-sm" />
            <span>Verified Certificate</span>
          </span>
        </div>
        <div className="text-xs text-slate-500">Awarded to</div>
        <div className="text-2xl font-bold text-[#0A0A0A] dark:text-white font-display">
          {cert.student_name}
        </div>
        <div className="text-sm text-slate-700 dark:text-slate-200">
          For successfully completing <span className="font-semibold">{cert.course_title}</span>
        </div>
        <div className="text-xs font-mono text-slate-500 pt-2">
          ID: {cert.cert_code} · Issued: {String(cert.issued_at).slice(0, 10)}
        </div>
      </div>

      {qrDataUrl && (
        <div className="flex flex-col items-center shrink-0">
          <img
            src={qrDataUrl}
            alt={`QR verification code for ${cert.cert_code}`}
            className="w-24 h-24 rounded-lg border border-slate-200 bg-white p-1"
          />
          <span className="text-[10px] font-mono text-slate-400 mt-1">Scan to Verify</span>
        </div>
      )}
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const {
    user,
    token,
    navigate,
    logoutUser,
    t,
    language,
    setLanguage,
    openLanguagePicker,
    theme,
    toggleTheme,
    setUserAuth,
    refreshUserSession,
  } = useApp();
  const [tab, setTab] = useState<'overview' | 'posts' | 'notes' | 'timetable' | 'certificates' | 'settings'>('overview');
  const [progress, setProgress] = useState<any[]>([]);
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [examResults, setExamResults] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [followers, setFollowers] = useState<any[]>([]);

  // Form states
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteTag, setNoteTag] = useState('General');
  const [slotDay, setSlotDay] = useState('Monday');
  const [slotStart, setSlotStart] = useState('16:00');
  const [slotEnd, setSlotEnd] = useState('17:30');
  const [slotSubject, setSlotSubject] = useState('');

  const [editName, setEditName] = useState(user?.full_name || '');
  const [editNickname, setEditNickname] = useState(user?.nickname || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [editLevel, setEditLevel] = useState(user?.education_level || '');
  const [editSchool, setEditSchool] = useState(user?.school_name || '');
  const [editCombi, setEditCombi] = useState(user?.combination || '');
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (user) {
      setEditName(user.full_name || '');
      setEditNickname(user.nickname || '');
      setEditBio(user.bio || '');
      setEditPhone(user.phone || '');
      setEditLevel(user.education_level || '');
      setEditSchool(user.school_name || '');
      setEditCombi(user.combination || '');
    }
  }, [user]);

  useEffect(() => {
    if (!token || !user) return;
    apiRequest<{ progress: any[] }>('/api/progress', { token }).then((r) => setProgress(r.progress || [])).catch(() => {});
    apiRequest<{ bookmarks: any[] }>('/api/bookmarks', { token }).then((r) => setBookmarks(r.bookmarks || [])).catch(() => {});
    apiRequest<{ results: any[] }>('/api/exams/results/me', { token }).then((r) => setExamResults(r.results || [])).catch(() => {});
    apiRequest<{ certificates: any[] }>('/api/certificates/me', { token }).then((r) => setCertificates(r.certificates || [])).catch(() => {});
    apiRequest<{ notes: any[] }>('/api/notes', { token }).then((r) => setNotes(r.notes || [])).catch(() => {});
    apiRequest<{ slots: any[] }>('/api/timetable', { token }).then((r) => setTimetable(r.slots || [])).catch(() => {});
    apiRequest<{ posts: any[] }>(`/api/posts?userId=${user.id}`, { token }).then((r) => setMyPosts(r.posts || [])).catch(() => {});
    apiRequest<{ followers: any[] }>('/api/profile/followers', { token }).then((r) => setFollowers(r.followers || [])).catch(() => {});
  }, [token, user?.id]);

  if (!user || !token) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8">
          <h1 className="text-2xl font-bold text-[#0A0A0A] dark:text-white mb-2">{t('myDashboard')}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            {language === 'sw'
              ? 'Ingia au fungua akaunti yako kuhifadhi masomo, matokeo ya mitihani, vyeti, na daftari binafsi.'
              : 'Sign in or create a free ELARA LEARN account to save your lessons, exam scores, notes, study schedule, and certificates.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-6 py-3 rounded-xl theme-accent-btn text-sm font-semibold cursor-pointer"
            >
              {t('signIn')}
            </button>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="px-6 py-3 rounded-xl border border-slate-300 dark:border-neutral-700 text-sm font-semibold cursor-pointer"
            >
              {t('register')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const completedCount = progress.filter((p) => p.completed).length;

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const res = await apiRequest<{ note: any }>('/api/notes', {
      method: 'POST',
      token,
      body: { title: noteTitle, content: noteContent, subject_tag: noteTag },
    });
    setNotes((prev) => [res.note, ...prev]);
    setNoteTitle('');
    setNoteContent('');
  };

  const handleDeleteNote = async (id: number) => {
    await apiRequest(`/api/notes/${id}`, { method: 'DELETE', token });
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotSubject.trim()) return;
    const res = await apiRequest<{ slot: any }>('/api/timetable', {
      method: 'POST',
      token,
      body: { day_of_week: slotDay, start_time: slotStart, end_time: slotEnd, subject_title: slotSubject },
    });
    setTimetable((prev) => [...prev, res.slot]);
    setSlotSubject('');
  };

  const handleDeleteSlot = async (id: number) => {
    await apiRequest(`/api/timetable/${id}`, { method: 'DELETE', token });
    setTimetable((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ user: any }>('/api/auth/profile', {
      method: 'PATCH',
      token,
      body: {
        full_name: editName,
        nickname: editNickname,
        bio: editBio,
        phone: editPhone,
        education_level: editLevel,
        school_name: editSchool,
        combination: editLevel === 'A-Level' ? editCombi : '',
        language_pref: language,
        theme_pref: theme,
      },
    });
    setUserAuth(res.user, token);
    setSaveMsg('Profile preferences updated.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.full_name}
              className="w-16 h-16 rounded-2xl object-cover border-2 theme-accent-border"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl theme-accent-bg flex items-center justify-center text-xl font-bold font-display">
              {user.full_name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-[#0A0A0A] dark:text-white">{user.full_name}</h1>
              <VerifiedBadge verified={user.is_verified} size="md" />
              {user.nickname && <span className="text-xs font-mono theme-accent-text font-semibold">@{user.nickname}</span>}
            </div>
            <p className="text-xs text-slate-500">
              {[
                user.phone || user.email,
                user.role === 'teacher' ? user.teaching_subject : user.education_level,
                user.role === 'teacher' ? user.qualification : '',
                user.school_name,
                user.combination,
                `${followers.length || user.followers_count || 0} followers`,
                `${myPosts.length} posts`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {user.bio && <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xl">{user.bio}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role === 'teacher' && (
            <button
              type="button"
              onClick={() => navigate('teacher')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0284C7] text-white text-xs font-semibold cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{t('teachersPortal')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-red-600 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('logout')}</span>
          </button>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800 w-fit">
        {(
          [
            ['overview', t('myDashboard'), BookOpen],
            ['posts', language === 'sw' ? `Posti & Followers (${myPosts.length})` : `Posts & Followers (${myPosts.length})`, Sparkles],
            ['certificates', t('myCertificates'), Award],
            ['notes', t('myNotes'), FileText],
            ['timetable', t('studyTimetable'), Calendar],
            ['settings', t('accountSettings'), Settings],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
              tab === key
                ? 'theme-accent-bg'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                {completedCount}
              </div>
              <div className="text-xs text-slate-500 mt-1">Completed Modules</div>
            </div>
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                {examResults.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Exams Taken</div>
            </div>
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                {bookmarks.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Saved Materials</div>
            </div>
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl p-5">
              <div className="text-2xl font-bold font-mono tabular-nums theme-accent-text">
                {certificates.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Certificates Earned</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">{t('myExams')}</h2>
              {examResults.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No examinations taken yet. Visit Library → Examinations to start!
                </p>
              ) : (
                <div className="space-y-3">
                  {examResults.map((er) => (
                    <div
                      key={er.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-100 dark:border-neutral-800 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#0A0A0A] dark:text-white">
                          {language === 'sw' ? er.title_sw : er.title_en}
                        </div>
                        <div className="text-slate-500">{String(er.completed_at).slice(0, 10)}</div>
                      </div>
                      <div className="font-mono font-bold text-sm theme-accent-text">
                        {er.percentage}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
                {t('myProgress')}
              </h2>
              {progress.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Start any Academic Subject or Technology Course to track your learning progress.
                </p>
              ) : (
                <div className="space-y-3">
                  {progress.map((p) => (
                    <div key={p.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="capitalize font-medium text-[#0A0A0A] dark:text-white">
                          {p.item_type} #{p.item_id}
                        </span>
                        <span className="font-mono">{p.progress_percent}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full theme-accent-bg" style={{ width: `${p.progress_percent}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'posts' && (
        <div className="space-y-6">
          <PostComposer
            onCreated={(newPost) => {
              setMyPosts((prev) => [newPost, ...prev]);
              refreshUserSession();
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                {language === 'sw' ? `Machapisho Yako (${myPosts.length})` : `My Posts (${myPosts.length})`}
              </h2>
              {myPosts.length === 0 ? (
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 text-xs text-slate-500">
                  {language === 'sw' ? 'Bado hujatuma posti yoyote.' : 'No posts published yet.'}
                </div>
              ) : (
                myPosts.map((post) => (
                  <SocialPostCard
                    key={post.id}
                    post={post}
                    onUpdated={(upd) => setMyPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)))}
                    onDeleted={(id) => {
                      setMyPosts((prev) => prev.filter((p) => Number(p.id) !== id));
                      refreshUserSession();
                    }}
                  />
                ))
              )}
            </div>

            <div className="lg:col-span-4 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3 h-fit">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A] dark:text-white">
                <Users className="w-4 h-4 theme-accent-text" />
                <span>{language === 'sw' ? `Followers Wako (${followers.length})` : `Followers (${followers.length})`}</span>
              </div>
              {followers.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {language === 'sw' ? 'Bado hujapata followers.' : 'No followers yet.'}
                </p>
              ) : (
                <div className="space-y-2">
                  {followers.map((f) => (
                    <div key={f.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] text-xs">
                      <div className="flex items-center gap-1 font-bold text-[#0A0A0A] dark:text-white">
                        <span>{f.full_name}</span>
                        <VerifiedBadge verified={f.is_verified} />
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {f.nickname ? `@${f.nickname} · ` : ''}
                        {f.school_name || f.education_level || 'Student'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="space-y-4">
          {certificates.length === 0 ? (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center">
              <p className="text-sm text-slate-500 mb-4">
                Complete all lessons in any Technology Academy course to generate your QR-verified certificate.
              </p>
              <button
                type="button"
                onClick={() => navigate('tech')}
                className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
              >
                {t('exploreTech')}
              </button>
            </div>
          ) : (
            certificates.map((cert) => <CertificateCard key={cert.id} cert={cert} />)
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddNote}
            className="lg:col-span-5 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">New Personal Note</h2>
            <input
              type="text"
              required
              value={noteTitle ?? ''}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <input
              type="text"
              value={noteTag ?? ''}
              onChange={(e) => setNoteTag(e.target.value)}
              placeholder="Subject tag (e.g. Physics)"
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
            />
            <textarea
              rows={5}
              required
              value={noteContent ?? ''}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write study summaries or key formulas..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Save Note</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {notes.length === 0 ? (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                No personal study notes saved yet.
              </div>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="text-xs theme-accent-text font-semibold">{n.subject_tag}</div>
                      <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">{n.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(n.id)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line">{n.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'timetable' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddSlot}
            className="lg:col-span-4 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Add Study Session</h2>
            <select
              value={slotDay ?? 'Monday'}
              onChange={(e) => setSlotDay(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            >
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                value={slotStart ?? '16:00'}
                onChange={(e) => setSlotStart(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
              />
              <input
                type="time"
                value={slotEnd ?? '17:30'}
                onChange={(e) => setSlotEnd(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
              />
            </div>
            <input
              type="text"
              required
              value={slotSubject ?? ''}
              onChange={(e) => setSlotSubject(e.target.value)}
              placeholder="Subject or Tech Course"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
            >
              Add to Timetable
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6">
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white mb-4">
              {t('studyTimetable')}
            </h2>
            {timetable.length === 0 ? (
              <p className="text-xs text-slate-500">No study sessions scheduled yet.</p>
            ) : (
              <div className="space-y-2.5">
                {timetable.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-100 dark:border-neutral-800"
                  >
                    <div>
                      <div className="text-xs font-mono theme-accent-text">
                        {slot.day_of_week} · {slot.start_time} – {slot.end_time}
                      </div>
                      <div className="text-sm font-bold text-[#0A0A0A] dark:text-white">
                        {slot.subject_title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlot(slot.id)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-[#0A0A0A] dark:text-white">{t('accountSettings')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={editName || ''}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Nickname
              </label>
              <input
                type="text"
                value={editNickname || ''}
                onChange={(e) => setEditNickname(e.target.value)}
                placeholder="@nickname"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Bio
            </label>
            <textarea
              rows={2}
              value={editBio || ''}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder={language === 'sw' ? 'Maelezo mafupi kukuhusu...' : 'Short bio...'}
              className="w-full px-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              {t('phoneLabel')}
            </label>
            <input
              type="text"
              value={editPhone || ''}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t('educationLevelLabel')}
              </label>
              <select
                value={editLevel ?? ''}
                onChange={(e) => setEditLevel(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                <option value="">Select Level</option>
                <option value="Primary">Primary</option>
                <option value="Secondary O-Level">Secondary (O-Level)</option>
                <option value="A-Level">High School (A-Level)</option>
                <option value="College">College</option>
                <option value="University">University</option>
                <option value="Professional">Professional</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t('schoolNameLabel')}
              </label>
              <input
                type="text"
                value={editSchool ?? ''}
                onChange={(e) => setEditSchool(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>
          </div>
          {editLevel === 'A-Level' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {t('combinationLabel')}
              </label>
              <input
                type="text"
                value={editCombi ?? ''}
                onChange={(e) => setEditCombi(e.target.value.toUpperCase())}
                placeholder="PCM, PCB, HGL..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm uppercase"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-4 pt-2">
            <div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                {t('languagePref')}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    language === 'en' ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]' : 'border-slate-300 dark:border-neutral-700'
                  }`}
                >
                  🇬🇧 English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('sw')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    language === 'sw' ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]' : 'border-slate-300 dark:border-neutral-700'
                  }`}
                >
                  🇹🇿 Kiswahili
                </button>
                <button
                  type="button"
                  onClick={openLanguagePicker}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border theme-accent-border theme-accent-text hover:opacity-80 cursor-pointer"
                >
                  {language === 'sw' ? 'Lugha Zote...' : 'All Languages...'}
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                {t('darkMode')}
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 cursor-pointer"
              >
                {theme === 'dark' ? t('darkLabel') : t('lightLabel')}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl theme-accent-bg text-xs font-semibold cursor-pointer"
          >
            Save Settings
          </button>
          {saveMsg && <p className="text-xs text-emerald-600">{saveMsg}</p>}
        </form>
      )}
    </div>
  );
};

export const VerifyCertificatePage: React.FC = () => {
  const { navFocus, clearNavFocus, t } = useApp();
  const [code, setCode] = useState(navFocus.verifyCode || '');
  const [result, setResult] = useState<{ valid: boolean; certificate?: any; error?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (navFocus.verifyCode) {
      verifyCode(navFocus.verifyCode);
      clearNavFocus();
    }
  }, [navFocus.verifyCode, clearNavFocus]);

  const verifyCode = async (target: string) => {
    const clean = target.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await apiRequest<any>(`/api/certificates/verify/${encodeURIComponent(clean)}`);
      setResult(res);
    } catch (err: any) {
      setResult({ valid: false, error: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0A0A0A] dark:text-white mb-2">
          {t('verifyCert')}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
          Enter an ELARA LEARN Certificate ID (for example <span className="font-mono">SO-2026-A1B2C3</span>) to confirm authenticity.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyCode(code);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              value={code ?? ''}
              onChange={(e) => setCode(e.target.value)}
              placeholder="SO-2026-XXXXXX"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl theme-accent-btn text-sm font-semibold cursor-pointer"
          >
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>
      </div>

      {result && (
        result.valid && result.certificate ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <span>Authentic ELARA LEARN Certificate Verified</span>
            </div>
            <CertificateCard cert={result.certificate} />
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
            {result.error || 'Certificate not found.'}
          </div>
        )
      )}
    </div>
  );
};
