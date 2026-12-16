import React, { useEffect, useState } from 'react';
import {
  Search,
  ArrowLeft,
  Heart,
  MessageCircle,
  Send,
  ExternalLink,
  CheckCircle2,
  Camera,
  FileText,
  Award,
  Download,
  MapPin,
  Phone,
  ChevronRight,
  School,
  Plus,
  RefreshCw,
  Image as ImageIcon,
  Crown,
  Lock,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';

const LEVELS = ['All', 'Primary', 'Secondary', 'Advanced', 'College', 'University'];

export const LearnPage: React.FC = () => {
  const { language, t, navFocus, clearNavFocus, token, user, navigate, accentColor } = useApp();

  // Main landing state
  const [viewMode, setViewMode] = useState<'feed' | 'groups'>('feed');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [query, setQuery] = useState('');
  const [schools, setSchools] = useState<any[]>([]);
  const [allUpdates, setAllUpdates] = useState<any[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  // Selected school profile state
  const [activeSchoolData, setActiveSchoolData] = useState<{
    school: any;
    updates: any[];
    photos: any[];
    results: any[];
    exams: any[];
    official_necta_url?: string;
  } | null>(null);
  const [schoolTab, setSchoolTab] = useState<'updates' | 'necta' | 'photos' | 'exams'>('updates');
  const [nectaLive, setNectaLive] = useState<{
    loading: boolean;
    live_synced: boolean;
    sync_status: string;
    official_url: string;
    results: any[];
  } | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ title: string; image_url: string } | null>(null);

  // Interactive Likes & Comments on Instagram-style update cards
  const [openCommentsId, setOpenCommentsId] = useState<number | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [submittingCommentId, setSubmittingCommentId] = useState<number | null>(null);

  // Fetch registered schools and global school updates feed
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedLevel !== 'All') params.set('level', selectedLevel);
    if (query.trim()) params.set('q', query.trim());

    setLoadingFeed(true);
    Promise.all([
      apiRequest<{ schools: any[] }>(`/api/schools?${params.toString()}`),
      apiRequest<{ updates: any[] }>(
        `/api/schools/updates${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`,
        { token }
      ),
    ])
      .then(([schoolsRes, updatesRes]) => {
        const list = schoolsRes.schools || [];
        setSchools(list);
        const upList = updatesRes.updates || [];
        // Filter updates by selectedLevel if not 'All'
        const filteredUpdates =
          selectedLevel === 'All'
            ? upList
            : upList.filter((u: any) => u.school_level === selectedLevel);
        setAllUpdates(filteredUpdates);
      })
      .catch(() => {})
      .finally(() => setLoadingFeed(false));
  }, [selectedLevel, query, token]);

  // Handle deep-linking to a school from Search or Home
  useEffect(() => {
    if (navFocus.schoolId) {
      openSchoolProfile(navFocus.schoolId);
      clearNavFocus();
    }
  }, [navFocus.schoolId, clearNavFocus]);

  const openSchoolProfile = async (schoolId: number) => {
    try {
      const data = await apiRequest<{
        school: any;
        updates: any[];
        photos: any[];
        results: any[];
        exams: any[];
        official_necta_url?: string;
      }>(`/api/schools/${schoolId}`, { token });
      setActiveSchoolData(data);
      setSchoolTab('updates');
      setNectaLive(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      // Automatically initiate NECTA connection for this school number
      fetchNectaForSchool(schoolId);
    } catch {
      // ignore
    }
  };

  const fetchNectaForSchool = async (schoolId: number) => {
    setNectaLive((prev) => ({
      loading: true,
      live_synced: prev?.live_synced || false,
      sync_status: language === 'sw' ? 'Inaunganisha na mfumo wa NECTA...' : 'Connecting automatically to NECTA...',
      official_url: prev?.official_url || 'https://matokeo.necta.go.tz',
      results: prev?.results || [],
    }));
    try {
      const res = await apiRequest<{
        live_synced: boolean;
        sync_status: string;
        official_url: string;
        results: any[];
      }>(`/api/schools/${schoolId}/necta`);
      setNectaLive({
        loading: false,
        live_synced: res.live_synced,
        sync_status: res.sync_status,
        official_url: res.official_url,
        results: res.results || [],
      });
    } catch {
      setNectaLive((prev) =>
        prev ? { ...prev, loading: false } : null
      );
    }
  };

  const handleToggleLike = async (updateId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    try {
      const res = await apiRequest<{ liked: boolean; likes_count: number }>(
        `/api/schools/updates/${updateId}/like`,
        { method: 'POST', token }
      );
      setAllUpdates((prev) =>
        prev.map((u) =>
          u.id === updateId ? { ...u, liked_by_me: res.liked, likes_count: res.likes_count } : u
        )
      );
      setActiveSchoolData((prev) =>
        prev
          ? {
              ...prev,
              updates: prev.updates.map((u) =>
                u.id === updateId ? { ...u, liked_by_me: res.liked, likes_count: res.likes_count } : u
              ),
            }
          : null
      );
    } catch {
      // ignore
    }
  };

  const handleSubmitComment = async (updateId: number, e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    const text = (commentDrafts[updateId] || '').trim();
    if (!text) return;
    setSubmittingCommentId(updateId);
    try {
      const res = await apiRequest<{ comments: any[] }>(
        `/api/schools/updates/${updateId}/comments`,
        {
          method: 'POST',
          token,
          body: { comment_text: text },
        }
      );
      setAllUpdates((prev) =>
        prev.map((u) =>
          u.id === updateId
            ? { ...u, comments: res.comments, comment_count: res.comments.length }
            : u
        )
      );
      setActiveSchoolData((prev) =>
        prev
          ? {
              ...prev,
              updates: prev.updates.map((u) =>
                u.id === updateId
                  ? { ...u, comments: res.comments, comment_count: res.comments.length }
                  : u
              ),
            }
          : null
      );
      setCommentDrafts((prev) => ({ ...prev, [updateId]: '' }));
    } finally {
      setSubmittingCommentId(null);
    }
  };

  const renderInstagramUpdateCard = (up: any, insideProfile = false) => {
    const comments: any[] = up.comments || [];
    const showComments = openCommentsId === up.id;
    const draft = commentDrafts[up.id] || '';
    const dateLabel = up.created_at ? String(up.created_at).slice(0, 10) : '2026';

    return (
      <article
        key={up.id}
        className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs"
      >
        {/* Instagram Post Header */}
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => !insideProfile && openSchoolProfile(up.school_id)}
            className={`flex items-center gap-3 text-left min-w-0 ${
              !insideProfile ? 'cursor-pointer group' : ''
            }`}
          >
            <div
              className="w-10 h-10 rounded-full p-[2px] shrink-0"
              style={{
                background: `linear-gradient(135deg, ${accentColor}, #F59E0B)`,
              }}
            >
              <img
                src={up.school_logo || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'}
                alt={up.school_name}
                className="w-full h-full rounded-full object-cover border-2 border-white dark:border-[#141414]"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate group-hover:underline">
                  {up.school_name}
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {up.school_number} · {up.school_region} · {dateLabel}
              </div>
            </div>
          </button>

          {!insideProfile && (
            <button
              type="button"
              onClick={() => openSchoolProfile(up.school_id)}
              style={{ color: accentColor }}
              className="text-xs font-bold whitespace-nowrap shrink-0 hover:underline cursor-pointer"
            >
              {language === 'sw' ? 'Fungua Shule' : 'View School'}
            </button>
          )}
        </div>

        {/* Post Media Photo */}
        {up.image_url && (
          <div className="aspect-[4/3] sm:aspect-[16/10] w-full bg-black overflow-hidden">
            <img
              src={up.image_url}
              alt={up.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Action Bar (Like, Comment, Open School Profile) */}
        <div className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => handleToggleLike(up.id)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 transition-transform active:scale-125 ${
                    up.liked_by_me ? 'fill-red-600 text-red-600' : 'text-slate-600 dark:text-slate-300'
                  }`}
                />
                <span>{up.likes_count || 0}</span>
              </button>

              <button
                type="button"
                onClick={() => setOpenCommentsId(showComments ? null : up.id)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                <span>{comments.length}</span>
              </button>
            </div>

            {!insideProfile && (
              <button
                type="button"
                onClick={() => openSchoolProfile(up.school_id)}
                className="text-[11px] font-semibold text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
              >
                {language === 'sw' ? 'Matokeo ya NECTA & Mitihani →' : 'NECTA Results & Exams →'}
              </button>
            )}
          </div>

          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[#0A0A0A] dark:text-white leading-snug">
              {up.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              <span className="font-bold text-[#0A0A0A] dark:text-white mr-1.5">
                {up.school_number}
              </span>
              {up.caption}
            </p>
          </div>

          {/* Expandable Comments Drawer */}
          {showComments && (
            <div className="pt-3 mt-2 border-t border-slate-100 dark:border-neutral-800 space-y-2.5">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {language === 'sw'
                    ? 'Kuwa wa kwanza kutoa maoni kuhusu update hii ya shule.'
                    : 'Be the first to comment on this school update.'}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {comments.map((c: any) => (
                    <div
                      key={c.id}
                      className="text-xs bg-slate-50 dark:bg-[#0F0F0F] px-3 py-2 rounded-xl border border-slate-100 dark:border-neutral-800"
                    >
                      <span className="font-bold text-[#0A0A0A] dark:text-white mr-1.5">
                        {c.author_name}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{c.comment_text}</span>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={(e) => handleSubmitComment(up.id, e)} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft ?? ''}
                  onChange={(e) =>
                    setCommentDrafts((prev) => ({ ...prev, [up.id]: e.target.value }))
                  }
                  placeholder={
                    language === 'sw' ? 'Andika maoni yako...' : 'Write a comment...'
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs text-[#0A0A0A] dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingCommentId === up.id}
                  style={{ backgroundColor: accentColor }}
                  className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      </article>
    );
  };

  // =========================================================================
  // FULL REGISTERED SCHOOL PROFILE VIEW (NECTA Results + Photos + Exams + Updates)
  // =========================================================================
  if (activeSchoolData) {
    const { school, updates, photos, results, exams, official_necta_url } = activeSchoolData;
    const isTeacherOrAdmin =
      user && (user.role === 'teacher' || ['admin', 'super_admin', 'academic_manager'].includes(user.role));

    const displayedNectaResults =
      nectaLive?.results && nectaLive.results.length > 0
        ? nectaLive.results
        : results.filter((r) => r.source === 'NECTA');
    const schoolInternalResults = results.filter((r) => r.source !== 'NECTA');

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveSchoolData(null)}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{language === 'sw' ? 'Rudi Kwenye Shule Zote' : 'Back to All Schools'}</span>
          </button>

          {isTeacherOrAdmin && (
            <button
              type="button"
              onClick={() => navigate('teacher')}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'sw' ? 'Post Update / Picha (Mwalimu)' : 'Post Update / Photo'}</span>
            </button>
          )}
        </div>

        {/* School Profile Banner & Identity Card */}
        <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="relative h-44 sm:h-56 bg-[#0A0A0A]">
            <img
              src={school.cover_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'}
              alt={school.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end gap-4">
              <img
                src={school.logo_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'}
                alt={school.name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-white dark:border-[#141414] shadow-md shrink-0"
              />
              <div className="min-w-0 pb-0.5">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-lg sm:text-2xl font-extrabold text-white truncate">
                    {school.name}
                  </h1>
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                </div>
                <p className="text-xs text-slate-200 truncate">
                  {language === 'sw' ? 'Namba ya Shule:' : 'School No:'}{' '}
                  <span className="font-mono font-bold text-amber-300">{school.school_number}</span>
                  {' · '}
                  {school.level}
                  {' · '}
                  {school.region}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {language === 'sw' ? school.bio_sw || school.bio_en : school.bio_en || school.bio_sw}
            </p>

            {/* Location ilipo Shule + Unboxed Metadata Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <School className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  {language === 'sw' ? 'Namba ya Shule:' : 'NECTA ID:'}{' '}
                  <strong className="font-mono text-[#0A0A0A] dark:text-white">{school.school_number}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A0A0A] dark:text-white">
                  <MapPin className="w-3.5 h-3.5" style={{ color: accentColor }} />
                  {language === 'sw' ? 'Location: ' : 'Location: '}
                  {school.district ? `${school.district}, ` : ''}
                  {school.region}, Tanzania
                </span>
                {school.phone && (
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    {school.phone}
                  </span>
                )}
                {school.motto && (
                  <span className="italic text-slate-500">“{school.motto}”</span>
                )}
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${school.name} ${school.district || ''} ${school.region || ''} Tanzania`
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: accentColor }}
                className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap hover:underline"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{language === 'sw' ? 'Fungua Location (Ramani)' : 'Open Location Map'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Picha za Majengo ya Shule (Campus Buildings Strip) */}
            {photos.length > 0 && (
              <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-[#0A0A0A] dark:text-white flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" style={{ color: accentColor }} />
                    <span>{language === 'sw' ? 'Picha za Majengo ya Shule' : 'School Building Photos'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSchoolTab('photos')}
                    style={{ color: accentColor }}
                    className="text-xs font-bold hover:underline cursor-pointer"
                  >
                    {language === 'sw' ? `Ona Zote (${photos.length}) →` : `View All (${photos.length}) →`}
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {photos.slice(0, 4).map((ph) => (
                    <button
                      key={ph.id}
                      type="button"
                      onClick={() => setLightboxPhoto(ph)}
                      className="group relative aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-black cursor-pointer text-left"
                    >
                      <img
                        src={ph.image_url}
                        alt={ph.title || school.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <span className="absolute bottom-1.5 left-2 right-2 text-[10px] font-bold text-white line-clamp-1">
                        {ph.title || school.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4 Profile Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl w-fit max-w-full overflow-x-auto">
          {(
            [
              ['updates', language === 'sw' ? `Update (${updates.length})` : `Updates (${updates.length})`, MessageCircle],
              ['necta', language === 'sw' ? 'Matokeo (NECTA)' : 'NECTA Results', Award],
              ['photos', language === 'sw' ? `Picha za Majengo (${photos.length})` : `Building Photos (${photos.length})`, Camera],
              ['exams', language === 'sw' ? `Mitihani (${exams.length})` : `Exams (${exams.length})`, FileText],
            ] as const
          ).map(([tabKey, tabLabel, Icon]) => {
            const active = schoolTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setSchoolTab(tabKey)}
                style={active ? { backgroundColor: accentColor } : undefined}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tabLabel}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: SCHOOL UPDATES (INSTAGRAM FEED) */}
        {schoolTab === 'updates' && (
          <div className="space-y-5">
            {updates.length === 0 ? (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                {language === 'sw'
                  ? 'Shule hii bado haijaposti update mpya. Walimu wanaweza kuposti kupitia Kwa Walimu.'
                  : 'No school updates posted yet. Teachers can post updates from the Teacher Portal.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {updates.map((up) => renderInstagramUpdateCard(up, true))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AUTOMATIC NECTA RESULTS + INTERNAL SCHOOL RESULTS */}
        {schoolTab === 'necta' && (
          <div className="space-y-6">
            {/* Automatic NECTA Connection Status Bar */}
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {language === 'sw'
                    ? `NECTA AUTO-SYNC · NAMBA ${school.school_number}`
                    : `NECTA AUTO-SYNC · CENTER ${school.school_number}`}
                </div>
                <h2 className="text-lg font-extrabold text-[#0A0A0A] dark:text-white mt-0.5">
                  {language === 'sw'
                    ? 'Matokeo Kutoka NECTA (Imeunganishwa Otomatiki)'
                    : 'Automatic NECTA Results Connection'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {nectaLive?.sync_status ||
                    (language === 'sw'
                      ? `Imeunganishwa kwa kutumia namba ya usajili ya shule ${school.school_number}`
                      : `Connected automatically via school number ${school.school_number}`)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fetchNectaForSchool(school.id)}
                  disabled={nectaLive?.loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-[#0A0A0A] dark:text-white hover:bg-slate-50 dark:hover:bg-neutral-800 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${nectaLive?.loading ? 'animate-spin' : ''}`} />
                  <span>{language === 'sw' ? 'Sasisha NECTA' : 'Refresh NECTA'}</span>
                </button>
                <a
                  href={nectaLive?.official_url || official_necta_url || 'https://matokeo.necta.go.tz'}
                  target="_blank"
                  rel="noreferrer"
                  style={{ backgroundColor: accentColor }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold whitespace-nowrap"
                >
                  <span>{language === 'sw' ? 'Fungua NECTA Halisi' : 'Official NECTA Sheet'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {displayedNectaResults.map((res: any) => (
              <div
                key={res.id}
                className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-neutral-800">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accentColor }}>
                      NECTA {res.year} · {school.school_number}
                    </div>
                    <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white mt-0.5">
                      {res.exam_name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-slate-500">GPA: </span>
                      <strong className="font-mono text-base text-[#0A0A0A] dark:text-white">
                        {res.gpa}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">{language === 'sw' ? 'Ufaulu:' : 'Pass:'} </span>
                      <strong className="font-mono text-base text-emerald-600 dark:text-emerald-400">
                        {res.pass_rate}%
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Division Breakdown Grid */}
                <div className="grid grid-cols-5 gap-2 sm:gap-3 text-center">
                  {[
                    ['DIV I', res.division_1, 'text-emerald-600 dark:text-emerald-400'],
                    ['DIV II', res.division_2, 'text-blue-600 dark:text-blue-400'],
                    ['DIV III', res.division_3, 'text-amber-600 dark:text-amber-400'],
                    ['DIV IV', res.division_4, 'text-slate-600 dark:text-slate-300'],
                    ['DIV 0', res.division_0, 'text-red-600 dark:text-red-400'],
                  ].map(([divLabel, divCount, colorCls]) => (
                    <div
                      key={String(divLabel)}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-100 dark:border-neutral-800"
                    >
                      <div className="text-[11px] font-bold text-slate-500">{divLabel}</div>
                      <div className={`text-lg sm:text-2xl font-extrabold font-mono mt-0.5 ${colorCls}`}>
                        {divCount}
                      </div>
                    </div>
                  ))}
                </div>

                {Array.isArray(res.details) && res.details.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-neutral-800 text-slate-500">
                          <th className="py-2 pr-4 font-bold">{language === 'sw' ? 'Somo' : 'Subject'}</th>
                          <th className="py-2 pr-4 font-bold">{language === 'sw' ? 'Wastani / Daraja' : 'Grade'}</th>
                          <th className="py-2 font-bold">GPA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {res.details.map((d: any, idx: number) => (
                          <tr
                            key={`${d.subject}-${idx}`}
                            className="border-b border-slate-100 dark:border-neutral-800/70"
                          >
                            <td className="py-2.5 pr-4 font-semibold text-[#0A0A0A] dark:text-white">
                              {d.subject}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                              {d.grade}
                            </td>
                            <td className="py-2.5 font-mono text-slate-600 dark:text-slate-300">
                              {d.gpa}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}

            {/* Internal School Results */}
            {schoolInternalResults.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw' ? 'Matokeo ya Ndani ya Shule & Mock' : 'School Internal & Mock Results'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {schoolInternalResults.map((res: any) => (
                    <div
                      key={res.id}
                      className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3"
                    >
                      <div className="text-[11px] font-bold uppercase text-slate-500">
                        {res.year} · {res.regional_rank || school.region}
                      </div>
                      <h4 className="text-sm font-bold text-[#0A0A0A] dark:text-white">{res.exam_name}</h4>
                      <div className="flex flex-wrap gap-4 text-xs font-mono">
                        <span>Div I: <strong>{res.division_1}</strong></span>
                        <span>Div II: <strong>{res.division_2}</strong></span>
                        <span>Div III: <strong>{res.division_3}</strong></span>
                        <span>GPA: <strong>{res.gpa}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SCHOOL PHOTOS GALLERY */}
        {schoolTab === 'photos' && (
          <div>
            {photos.length === 0 ? (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                {language === 'sw'
                  ? 'Hakuna picha zilizopakiwa kwa shule hii bado.'
                  : 'No photos uploaded for this school yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {photos.map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setLightboxPhoto(ph)}
                    className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-black cursor-pointer text-left"
                  >
                    <img
                      src={ph.image_url}
                      alt={ph.title || school.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 text-xs font-bold text-white line-clamp-1">
                      {ph.title || school.name}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SCHOOL EXAMS (DOWNLOAD HAPA ONLY) */}
        {schoolTab === 'exams' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.length === 0 ? (
              <div className="md:col-span-2 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                {language === 'sw'
                  ? 'Hakuna mitihani iliyoambatanishwa na shule hii bado.'
                  : 'No examinations linked to this school yet.'}
              </div>
            ) : (
              exams.map((ex) => {
                const isVipLocked = Boolean(ex.is_premium) && user?.is_premium !== 1;
                return (
                  <div
                    key={ex.id}
                    className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--brand-accent)] transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: accentColor }}>
                          {ex.exam_zone || school.name}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase">
                          {ex.is_premium ? (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              {isVipLocked ? <Lock className="w-3 h-3" /> : <Crown className="w-3 h-3" />}
                              PRENIUM VIP
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400">FREE</span>
                          )}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#0A0A0A] dark:text-white leading-snug">
                        {language === 'sw' ? ex.title_sw : ex.title_en}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1.5">
                        {ex.subject_or_category} · {ex.level} · {ex.year || 2026} · {ex.pdf_file_size || 'PDF'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                      {isVipLocked ? (
                        <button
                          type="button"
                          onClick={() => navigate('library')}
                          style={{ backgroundColor: accentColor }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold whitespace-nowrap cursor-pointer hover:opacity-95"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>DOWNLOAD HAPA (FUNGUA VIP)</span>
                        </button>
                      ) : (
                        <a
                          href={`/api/exams/${ex.id}/download?download=1`}
                          download={ex.pdf_file_name || `${ex.subject_or_category}_${ex.year || 2026}.html`}
                          style={{ backgroundColor: accentColor }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold whitespace-nowrap hover:opacity-95"
                        >
                          <Download className="w-4 h-4" />
                          <span>DOWNLOAD HAPA</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Photo Lightbox Modal */}
        {lightboxPhoto && (
          <div
            onClick={() => setLightboxPhoto(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-3xl w-full bg-[#141414] rounded-2xl overflow-hidden border border-neutral-800"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={lightboxPhoto.image_url}
                alt={lightboxPhoto.title}
                className="w-full max-h-[75vh] object-contain bg-black"
              />
              <div className="p-4 text-sm font-bold text-white flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-slate-400" />
                <span>{lightboxPhoto.title}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // MAIN SHULE HUB: INSTAGRAM STORIES + ALL SCHOOL UPDATES FEED + WHATSAPP/IG GROUPS LIST
  // =========================================================================
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
      {/* INSTAGRAM-STYLE STORIES BAR (REGISTERED SCHOOLS) */}
      <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {language === 'sw'
              ? `Shule Zilizosajiliwa (${schools.length}) · Bonyeza Kufungua`
              : `Registered Schools (${schools.length}) · Tap to Open`}
          </span>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'feed' ? 'groups' : 'feed')}
            style={{ color: accentColor }}
            className="text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            {viewMode === 'feed'
              ? language === 'sw'
                ? 'Orodha ya Shule Zote →'
                : 'View Schools List →'
              : language === 'sw'
              ? 'Rudi Kwenye Feed →'
              : 'Back to Feed →'}
          </button>
        </div>

        <div className="flex items-start gap-4 overflow-x-auto pb-1">
          {schools.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => openSchoolProfile(sc.id)}
              className="flex flex-col items-center gap-1.5 w-[74px] shrink-0 group cursor-pointer"
            >
              <div
                className="w-16 h-16 rounded-full p-[2.5px] transition-transform group-hover:scale-105"
                style={{
                  background: `linear-gradient(135deg, ${accentColor}, #F59E0B, #7C3AED)`,
                }}
              >
                <img
                  src={sc.logo_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'}
                  alt={sc.name}
                  className="w-full h-full rounded-full object-cover border-2 border-white dark:border-[#141414]"
                />
              </div>
              <span className="text-[11px] font-bold text-[#0A0A0A] dark:text-white line-clamp-1 w-full text-center">
                {sc.name.split(' ').slice(0, 2).join(' ')}
              </span>
              <span className="text-[10px] font-mono text-slate-500 leading-none">
                {sc.school_number}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Search + Mode Tabs + Level Filter */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800 w-fit">
            <button
              type="button"
              onClick={() => setViewMode('feed')}
              style={viewMode === 'feed' ? { backgroundColor: accentColor } : undefined}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'feed'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
              }`}
            >
              {language === 'sw' ? 'Update Zote za Shule' : 'All School Updates'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('groups')}
              style={viewMode === 'groups' ? { backgroundColor: accentColor } : undefined}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                viewMode === 'groups'
                  ? 'text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
              }`}
            >
              {language === 'sw' ? `Shule (${schools.length})` : `Schools (${schools.length})`}
            </button>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query ?? ''}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'sw'
                  ? 'Tafuta shule, namba (mf. S0189) au update...'
                  : 'Search school, NECTA no. (e.g. S0189) or update...'
              }
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs sm:text-sm text-[#0A0A0A] dark:text-white focus:outline-none focus:border-[var(--brand-accent)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800 w-fit max-w-full overflow-x-auto">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedLevel === lvl
                  ? 'theme-accent-bg'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] dark:hover:text-white'
              }`}
            >
              {lvl === 'All' ? t('allLevels') : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* TOP FEED: ALL UPDATES FROM ALL REGISTERED SCHOOLS (INSTAGRAM-STYLE FEED) */}
      {viewMode === 'feed' && (
        <section className="space-y-4">
          {loadingFeed ? (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-10 text-center text-xs text-slate-500">
              {language === 'sw' ? 'Inapakia update za shule...' : 'Loading school updates...'}
            </div>
          ) : allUpdates.length === 0 ? (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-10 text-center text-sm text-slate-500">
              {language === 'sw'
                ? 'Hakuna update ya shule inayolingana na utafutaji wako.'
                : 'No school updates match your filter.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {allUpdates.map((up) => renderInstagramUpdateCard(up, false))}
            </div>
          )}
        </section>
      )}

      {/* BOTTOM LIST: REGISTERED SCHOOLS AS WHATSAPP GROUPS / INSTAGRAM DM CHATS */}
      <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Shule Zilizosajiliwa (Magroup)' : 'Registered Schools Directory'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {language === 'sw'
                ? 'Bonyeza shule yoyote kuona Matokeo ya NECTA, Picha, Mitihani na Update zake zote'
                : 'Tap any school group below to view NECTA results, photos, exams, and updates'}
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-500 shrink-0">
            {schools.length} {language === 'sw' ? 'Shule' : 'Schools'}
          </span>
        </div>

        {schools.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {language === 'sw' ? 'Hakuna shule zilizopatikana.' : 'No registered schools found.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-neutral-800">
            {schools.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => openSchoolProfile(sc.id)}
                className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3.5 text-left hover:bg-slate-50 dark:hover:bg-neutral-900/70 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="relative shrink-0">
                    <img
                      src={sc.logo_url || '/src/assets/images/hero_smartothro_campus_1796459654340.jpg'}
                      alt={sc.name}
                      className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-neutral-700"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm sm:text-base font-bold text-[#0A0A0A] dark:text-white truncate">
                          {sc.name}
                        </span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      </div>
                      <span className="text-[11px] font-mono font-bold shrink-0" style={{ color: accentColor }}>
                        {sc.school_number}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 truncate mt-0.5">
                      {sc.latest_update_title || sc.bio_sw || sc.bio_en}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1 truncate">
                      <span>{sc.region}</span>
                      <span>·</span>
                      <span>{sc.level}</span>
                      <span>·</span>
                      <span>
                        {sc.updates_count || 0} {language === 'sw' ? 'updates' : 'updates'}
                      </span>
                      {sc.latest_necta_gpa && (
                        <>
                          <span>·</span>
                          <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            NECTA GPA {sc.latest_necta_gpa}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
