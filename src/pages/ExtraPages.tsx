import React, { useEffect, useState, useRef } from 'react';
import {
  ThumbsUp,
  MessageSquare,
  Send,
  HelpCircle,
  CheckCircle2,
  Check,
  Users,
  UserPlus,
  UserCheck,
  TrendingUp,
  Search,
  Sparkles,
  BadgeCheck,
  Heart,
  FileText,
  Pencil,
  Grid,
  List,
  PlusSquare,
  Camera,
  Eye,
  X,
  Wifi,
  WifiOff,
  BookOpen,
  GraduationCap,
  Image as ImageIcon,
  Settings as SettingsIcon,
  Globe,
  Sun,
  Moon,
  Phone,
  Mail,
  Calendar,
} from 'lucide-react';
import { useApp, WEBSITE_COLOR_PALETTE, UserSession } from '../context/AppContext.tsx';
import { apiRequest } from '../lib/api.ts';
import {
  POST_TYPES,
  PostComposer,
  SocialPostCard,
  VerifiedBadge,
  MemberProfileModal,
} from '../components/SocialPostsHub.tsx';

export const CommunityPage: React.FC = () => {
  const { user, token, navigate, navFocus, clearNavFocus, t, language, accentColor, refreshUserSession } = useApp();
  const [activeTab, setActiveTab] = useState<'students' | 'feed' | 'trending' | 'forum'>(
    navFocus.communityTab || 'students'
  );

  // Social Feed state
  const [socialPosts, setSocialPosts] = useState<any[]>([]);
  const [postTypeFilter, setPostTypeFilter] = useState('all');
  const [postSearch, setPostSearch] = useState('');

  // Members Directory + Live Presence state
  const [students, setStudents] = useState<any[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [offlineCount, setOfflineCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [presenceFilter, setPresenceFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [viewMemberId, setViewMemberId] = useState<number | null>(navFocus.memberId || null);

  // Classic Forum state
  const [posts, setPosts] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [body, setBody] = useState('');
  const [openPostId, setOpenPostId] = useState<number | null>(null);
  const [replies, setReplies] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (navFocus.communityTab || navFocus.memberId) {
      if (navFocus.communityTab) setActiveTab(navFocus.communityTab);
      if (navFocus.memberId) setViewMemberId(navFocus.memberId);
      clearNavFocus();
    }
  }, [navFocus.communityTab, navFocus.memberId, clearNavFocus]);

  const loadSocialPosts = () => {
    const params = new URLSearchParams();
    if (postTypeFilter !== 'all') params.set('type', postTypeFilter);
    if (postSearch.trim()) params.set('q', postSearch.trim());
    if (activeTab === 'trending') params.set('trending', '1');
    apiRequest<{ posts: any[] }>(`/api/posts?${params.toString()}`, { token })
      .then((r) => setSocialPosts(r.posts || []))
      .catch(() => {});
  };

  const loadStudents = () => {
    const params = new URLSearchParams();
    if (studentSearch.trim()) params.set('q', studentSearch.trim());
    if (presenceFilter !== 'all') params.set('presence', presenceFilter);
    apiRequest<{ students: any[]; online_count: number; offline_count: number; total_count: number }>(
      `/api/community/students?${params.toString()}`,
      { token }
    )
      .then((r) => {
        setStudents(r.students || []);
        setOnlineCount(Number(r.online_count || 0));
        setOfflineCount(Number(r.offline_count || 0));
        setTotalCount(Number(r.total_count ?? (r.students || []).length));
      })
      .catch(() => {});
  };

  const loadForumPosts = () => {
    apiRequest<{ posts: any[] }>('/api/forum')
      .then((r) => setPosts(r.posts || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadSocialPosts();
  }, [postTypeFilter, postSearch, activeTab, token]);

  useEffect(() => {
    loadStudents();
    const timer = setInterval(loadStudents, 15000);
    return () => clearInterval(timer);
  }, [studentSearch, presenceFilter, token]);

  useEffect(() => {
    loadForumPosts();
  }, []);

  const handleToggleFollow = async (targetUserId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    try {
      const res = await apiRequest<{ following: boolean; followers_count: number }>(
        `/api/community/follow/${targetUserId}`,
        { method: 'POST', token }
      );
      setStudents((prev) =>
        prev.map((s) =>
          Number(s.id) === targetUserId
            ? { ...s, is_following: res.following, followers_count: res.followers_count }
            : s
        )
      );
      refreshUserSession();
    } catch {
      // ignore
    }
  };

  const handleToggleMemberLike = async (targetUserId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    try {
      const res = await apiRequest<{ liked: boolean; account_likes_count: number }>(
        `/api/community/like-member/${targetUserId}`,
        { method: 'POST', token }
      );
      setStudents((prev) =>
        prev.map((s) =>
          Number(s.id) === targetUserId
            ? { ...s, liked_account_by_me: res.liked, account_likes_count: res.account_likes_count }
            : s
        )
      );
    } catch {
      // ignore
    }
  };

  const handleCreateForum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    const res = await apiRequest<{ post: any }>('/api/forum', {
      method: 'POST',
      token,
      body: { category, title, body },
    });
    setPosts((prev) => [res.post, ...prev]);
    setTitle('');
    setBody('');
  };

  const toggleReplies = async (postId: number) => {
    if (openPostId === postId) {
      setOpenPostId(null);
      return;
    }
    setOpenPostId(postId);
    const res = await apiRequest<{ replies: any[] }>(`/api/forum/${postId}/replies`);
    setReplies(res.replies || []);
  };

  const handleReply = async (e: React.FormEvent, postId: number) => {
    e.preventDefault();
    if (!token) {
      navigate('login');
      return;
    }
    const res = await apiRequest<{ reply: any }>(`/api/forum/${postId}/reply`, {
      method: 'POST',
      token,
      body: { body: replyText },
    });
    setReplies((prev) => [...prev, res.reply]);
    setReplyText('');
    loadForumPosts();
  };

  const handleLikeForum = async (postId: number) => {
    if (!token) {
      navigate('login');
      return;
    }
    await apiRequest(`/api/forum/${postId}/like`, { method: 'POST', token });
    loadForumPosts();
  };

  const trendingCreators = students
    .filter((s) => s.is_verified || s.is_trending)
    .sort((a, b) => (b.likes_received + b.followers_count * 2 + b.posts_count) - (a.likes_received + a.followers_count * 2 + a.posts_count))
    .slice(0, 6);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white mb-1">
            {language === 'sw' ? 'Wanachama & Jamii ya ELARA' : 'ELARA Members & Community'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {language === 'sw'
              ? 'Ona wanachama wote walio Online na Offline, fuata na like akaunti zao, tazama posti na mitihani yao, kisha like na comment.'
              : 'See all online & offline members, follow & like accounts, open their posts & exams, and comment live.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800">
          {(
            [
              ['students', language === 'sw' ? `Wanachama (${totalCount})` : `Members (${totalCount})`, Users],
              ['feed', language === 'sw' ? 'Machapisho Yote' : 'All Posts', FileText],
              ['trending', language === 'sw' ? 'Trending & Verified' : 'Trending & Verified', TrendingUp],
              ['forum', language === 'sw' ? 'Majadiliano' : 'Forum', MessageSquare],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === key ? 'theme-accent-bg' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Online & Offline Presence Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('students');
            setPresenceFilter('all');
          }}
          className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
            activeTab === 'students' && presenceFilter === 'all'
              ? 'bg-white dark:bg-[#141414] theme-accent-border'
              : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-800'
          }`}
        >
          <div className="text-xs text-slate-500 flex items-center justify-between">
            <span>{language === 'sw' ? 'Wanachama Wote' : 'All Registered Members'}</span>
            <Users className="w-4 h-4 theme-accent-text" />
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white mt-1">
            {totalCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('students');
            setPresenceFilter('online');
          }}
          className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
            activeTab === 'students' && presenceFilter === 'online'
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500'
              : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-800'
          }`}
        >
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{language === 'sw' ? 'Walio Online Sasa' : 'Online Right Now'}</span>
            </span>
            <Wifi className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
            {onlineCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('students');
            setPresenceFilter('offline');
          }}
          className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
            activeTab === 'students' && presenceFilter === 'offline'
              ? 'bg-slate-100 dark:bg-neutral-900 border-slate-400 dark:border-neutral-600'
              : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-800'
          }`}
        >
          <div className="text-xs text-slate-500 font-semibold flex items-center justify-between">
            <span>{language === 'sw' ? 'Walio Offline (Hawajawasha Data)' : 'Offline (Away / No Data)'}</span>
            <WifiOff className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white mt-1">
            {offlineCount}
          </div>
        </button>
      </div>

      {/* Trending & Verified Creators Spotlight */}
      {trendingCreators.length > 0 && activeTab !== 'forum' && (
        <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0A0A0A] dark:text-white">
              <TrendingUp className="w-4 h-4 theme-accent-text" />
              <span>{language === 'sw' ? 'Wanaovuma & Waliothibitishwa' : 'Trending & Verified Creators'}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className="text-xs font-semibold theme-accent-text hover:underline cursor-pointer"
            >
              {language === 'sw' ? 'Ona Wanachama Wote →' : 'View All Members →'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {trendingCreators.map((st) => {
              const isSelf = Boolean(user && Number(user.id) === Number(st.id));
              return (
                <div
                  key={`tr-${st.id}`}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setViewMemberId(Number(st.id))}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <div className="relative shrink-0">
                      {st.avatar_url ? (
                        <img src={st.avatar_url} alt={st.full_name} className="w-10 h-10 rounded-full object-cover" />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-full text-white flex items-center justify-center text-xs font-bold"
                          style={{ backgroundColor: accentColor }}
                        >
                          {String(st.full_name || 'U').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span
                        title={st.is_online ? 'Online' : 'Offline'}
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[#0F0F0F] ${
                          st.is_online ? 'bg-emerald-500' : 'bg-slate-400'
                        }`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-[#0A0A0A] dark:text-white truncate">{st.full_name}</span>
                        <VerifiedBadge verified={st.is_verified} />
                      </div>
                      <div className="text-[11px] text-slate-500 truncate font-mono tabular-nums">
                        @{st.nickname || String(st.full_name || 'member').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')} ·{' '}
                        <span className={st.is_online ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                          {st.is_online ? 'Online' : 'Offline'}
                        </span>{' '}
                        · {st.followers_count} followers
                      </div>
                    </div>
                  </button>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => (st.is_following ? setViewMemberId(Number(st.id)) : handleToggleFollow(Number(st.id)))}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                        st.is_following
                          ? 'border border-[var(--brand-accent)] theme-accent-text'
                          : 'theme-accent-btn'
                      }`}
                    >
                      {st.is_following ? (language === 'sw' ? 'View Post' : 'View Post') : 'Follow'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {(activeTab === 'feed' || activeTab === 'trending') && (
        <div className="space-y-6">
          {user && token ? (
            <PostComposer
              onCreated={(newPost) => {
                setSocialPosts((prev) => [newPost, ...prev]);
              }}
            />
          ) : (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {language === 'sw'
                  ? 'Ingia au jisajili ili uposti mitihani, vitabu, matokeo, u-follow wenzako, like na u-comment.'
                  : 'Sign in or register to post exams, books, updates, follow peers, like, and comment.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="px-4 py-2 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
              >
                {t('signIn')}
              </button>
            </div>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setPostTypeFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  postTypeFilter === 'all'
                    ? 'theme-accent-bg theme-accent-border'
                    : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {language === 'sw' ? 'Zote' : 'All'}
              </button>
              {POST_TYPES.map((pt) => (
                <button
                  key={pt.key}
                  type="button"
                  onClick={() => setPostTypeFilter(pt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    postTypeFilter === pt.key
                      ? 'theme-accent-bg theme-accent-border'
                      : 'bg-white dark:bg-[#141414] border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {language === 'sw' ? pt.labelSw : pt.labelEn}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={postSearch || ''}
                onChange={(e) => setPostSearch(e.target.value)}
                placeholder={language === 'sw' ? 'Tafuta posti, shule...' : 'Search posts, school...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-xs"
              />
            </div>
          </div>

          <div className="space-y-4">
            {socialPosts.length === 0 ? (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                {language === 'sw'
                  ? 'Bado hakuna machapisho kwenye kategoria hii. Kuwa wa kwanza kuposti hapo juu!'
                  : 'No posts in this category yet. Publish the first one above!'}
              </div>
            ) : (
              socialPosts.map((post) => (
                <SocialPostCard
                  key={post.id}
                  post={post}
                  onAuthorClick={(uid) => setViewMemberId(uid)}
                  onUpdated={(upd) => setSocialPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)))}
                  onDeleted={(id) => setSocialPosts((prev) => prev.filter((p) => Number(p.id) !== id))}
                />
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch || ''}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder={language === 'sw' ? 'Tafuta jina, @nickname au shule...' : 'Search member, @nickname, or school...'}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-700 text-sm"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#141414] rounded-xl border border-slate-200 dark:border-neutral-800">
              {(
                [
                  ['all', language === 'sw' ? `Wote (${totalCount})` : `All (${totalCount})`],
                  ['online', `Online (${onlineCount})`],
                  ['offline', `Offline (${offlineCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPresenceFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    presenceFilter === key
                      ? 'bg-white dark:bg-[#222222] text-[#0A0A0A] dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-[#0A0A0A] dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {students.length === 0 ? (
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-10 text-center text-sm text-slate-500">
              {language === 'sw'
                ? 'Hakuna mwanachama aliyepatikana kwa kichujio hiki.'
                : 'No members matched your filter.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {students.map((st) => {
                const isSelf = Boolean(user && Number(user.id) === Number(st.id));
                const totalPostsAndExams = Number(st.posts_count || 0) + Number(st.exams_count || 0);
                return (
                  <div
                    key={st.id}
                    className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setViewMemberId(Number(st.id))}
                          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                        >
                          <div className="relative shrink-0">
                            {st.avatar_url ? (
                              <img
                                src={st.avatar_url}
                                alt={st.full_name}
                                className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-neutral-700"
                              />
                            ) : (
                              <div
                                className="w-12 h-12 rounded-full text-white flex items-center justify-center text-sm font-bold"
                                style={{ backgroundColor: accentColor }}
                              >
                                {String(st.full_name || 'S').slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <span
                              title={st.is_online ? 'Online' : 'Offline'}
                              className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#141414] ${
                                st.is_online ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate hover:underline">
                                {st.full_name}
                              </h3>
                              <VerifiedBadge verified={st.is_verified} />
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              @{st.nickname || String(st.full_name || 'member').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')} ·{' '}
                              <span className={st.is_online ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                                {st.is_online ? 'Online' : 'Offline'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {[st.education_level, st.school_name, st.combination].filter(Boolean).join(' · ') || st.role}
                            </div>
                          </div>
                        </button>
                      </div>

                      {st.bio && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">{st.bio}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-mono tabular-nums pt-1">
                        <span>{st.followers_count || 0} followers</span>
                        <span>·</span>
                        <span>{st.account_likes_count || 0} likes</span>
                        <span>·</span>
                        <span>{st.posts_count || 0} posts</span>
                        <span>·</span>
                        <span>{st.exams_count || 0} exams</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleMemberLike(Number(st.id))}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                            st.liked_account_by_me
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-600'
                              : 'border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-neutral-800'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${st.liked_account_by_me ? 'fill-rose-600 text-rose-600' : ''}`} />
                          <span className="font-mono tabular-nums">{st.account_likes_count || 0}</span>
                          <span>Like</span>
                        </button>

                        {!isSelf ? (
                          <button
                            type="button"
                            onClick={() => handleToggleFollow(Number(st.id))}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                              st.is_following
                                ? 'border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-slate-200'
                                : 'theme-accent-btn'
                            }`}
                          >
                            {st.is_following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                            <span>{st.is_following ? (language === 'sw' ? 'Unfollow' : 'Following') : 'Follow'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate('settings')}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            {language === 'sw' ? 'Akaunti Yangu' : 'My Profile'}
                          </button>
                        )}
                      </div>

                      {st.is_following ? (
                        <button
                          type="button"
                          onClick={() => setViewMemberId(Number(st.id))}
                          style={{ backgroundColor: accentColor }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-bold hover:opacity-95 transition-opacity cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {language === 'sw'
                              ? `View the Post (${totalPostsAndExams})`
                              : `View the Post (${totalPostsAndExams})`}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setViewMemberId(Number(st.id))}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[var(--brand-accent)] cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {language === 'sw'
                              ? `Ona Posti & Mitihani (${totalPostsAndExams})`
                              : `Inspect Posts & Exams (${totalPostsAndExams})`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <MemberProfileModal
        memberId={viewMemberId}
        onClose={() => setViewMemberId(null)}
        onMemberSync={(updated) => {
          setStudents((prev) =>
            prev.map((s) => (Number(s.id) === Number(updated.id) ? { ...s, ...updated } : s))
          );
        }}
      />

      {activeTab === 'forum' && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateForum}
            className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
          >
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">Start a Discussion</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={title || ''}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Discussion topic..."
                className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              />
              <select
                value={category || 'Academic'}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
              >
                <option value="Academic">Academic</option>
                <option value="Technology">Technology</option>
                <option value="Exams">Exams & Study Tips</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={body || ''}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Ask your question or share insights..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
            >
              Publish Discussion
            </button>
          </form>

          <div className="space-y-4">
            {posts.length === 0 ? (
              <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                No discussions yet. Start the first thread above!
              </div>
            ) : (
              posts.map((post) => (
                <div
                  key={post.id}
                  className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-3"
                >
                  <div className="text-xs text-slate-500">
                    {post.category} · {post.author_name} · {String(post.created_at).slice(0, 10)}
                  </div>
                  <h3 className="text-lg font-bold text-[#0A0A0A] dark:text-white">{post.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{post.body}</p>

                  <div className="flex items-center gap-4 pt-2 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => handleLikeForum(post.id)}
                      className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[var(--brand-accent)] cursor-pointer"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="font-mono">{post.likes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReplies(post.id)}
                      className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-[#0A0A0A] cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{post.reply_count} Replies</span>
                    </button>
                  </div>

                  {openPostId === post.id && (
                    <div className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-3">
                      {replies.map((r) => (
                        <div
                          key={r.id}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] text-xs space-y-1"
                        >
                          <div className="font-semibold text-[#0A0A0A] dark:text-white">{r.author_name}</div>
                          <p className="text-slate-600 dark:text-slate-300">{r.body}</p>
                        </div>
                      ))}
                      <form onSubmit={(e) => handleReply(e, post.id)} className="flex gap-2">
                        <input
                          type="text"
                          required
                          value={replyText || ''}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a reply..."
                          className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl theme-accent-bg text-xs font-semibold cursor-pointer"
                        >
                          Reply
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const NewsPage: React.FC = () => {
  const { language, t } = useApp();
  const [news, setNews] = useState<any[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);

  useEffect(() => {
    apiRequest<{ news: any[] }>('/api/news').then((r) => setNews(r.news || [])).catch(() => {});
  }, []);

  if (selectedArticle) {
    const isPending = selectedArticle.live_status === 'pending';
    const related = news
      .filter((n) => n.id !== selectedArticle.id)
      .sort((a, b) => (a.category === selectedArticle.category ? -1 : b.category === selectedArticle.category ? 1 : 0))
      .slice(0, 4);

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => setSelectedArticle(null)}
          className="inline-flex items-center gap-2 text-xs font-bold theme-accent-text hover:underline cursor-pointer"
        >
          ← {language === 'sw' ? 'Rudi kwenye Taarifa Zote' : 'Back to All Updates'}
        </button>

        <article className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden">
          {selectedArticle.image_url && (
            <div className="aspect-[16/8] bg-neutral-900 relative overflow-hidden">
              <img
                src={selectedArticle.image_url}
                alt={language === 'sw' ? selectedArticle.title_sw : selectedArticle.title_en}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide shadow animate-pulse ${
                    isPending ? 'bg-amber-500 text-black' : 'bg-red-600 text-white'
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
                  </span>
                  <span>{isPending ? 'PENDING' : 'LIVE'}</span>
                </span>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-bold theme-accent-text">
                {selectedArticle.source_name || selectedArticle.category} · {selectedArticle.category}
              </span>
              <span className="font-mono">{String(selectedArticle.published_at).slice(0, 10)}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0A0A0A] dark:text-white leading-tight">
              {language === 'sw' ? selectedArticle.title_sw : selectedArticle.title_en}
            </h1>
            <div className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-100 dark:border-neutral-800">
              {language === 'sw' ? selectedArticle.body_sw : selectedArticle.body_en}
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Taarifa Nyingine Zinazofanana' : 'Similar Related Updates'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => {
                    setSelectedArticle(rel);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-left bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden hover:shadow-md transition-shadow flex gap-3 p-3 cursor-pointer"
                >
                  {rel.image_url && (
                    <img
                      src={rel.image_url}
                      alt={language === 'sw' ? rel.title_sw : rel.title_en}
                      referrerPolicy="no-referrer"
                      className="w-24 h-20 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="text-[11px] font-semibold theme-accent-text truncate">
                        {rel.source_name || rel.category}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#0A0A0A] dark:text-white line-clamp-2 mt-0.5">
                        {language === 'sw' ? rel.title_sw : rel.title_en}
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {String(rel.published_at).slice(0, 10)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('educationalNews')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {news.map((item) => {
          const isPending = item.live_status === 'pending';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedArticle(item);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-left bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col hover:shadow-md transition-shadow cursor-pointer"
            >
              {item.image_url && (
                <div className="aspect-[16/9] w-full bg-neutral-900 relative overflow-hidden">
                  <img
                    src={item.image_url}
                    alt={language === 'sw' ? item.title_sw : item.title_en}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    {isPending ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/95 text-black text-[11px] font-extrabold uppercase tracking-wide shadow animate-pulse">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-black" />
                        </span>
                        <span>PENDING</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-600/95 text-white text-[11px] font-extrabold uppercase tracking-wide shadow animate-pulse">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-90" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
                        </span>
                        <span>LIVE</span>
                      </span>
                    )}
                  </div>
                </div>
              )}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-3 w-full">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span className="font-semibold theme-accent-text">{item.source_name || item.category}</span>
                    <span className="font-mono">{String(item.published_at).slice(0, 10)}</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#0A0A0A] dark:text-white mb-2">
                    {language === 'sw' ? item.title_sw : item.title_en}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {language === 'sw' ? item.summary_sw : item.summary_en}
                  </p>
                </div>
                <div className="text-xs font-bold theme-accent-text pt-1">
                  {t('viewBtn')} →
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { t, siteSettings } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/contact', {
      method: 'POST',
      body: { name, email, subject, message },
    });
    setSent(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-5 space-y-4">
        <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('contactUs')}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Reach our academic team, technical support desk, or institutional partnership office.
        </p>
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 space-y-2 text-xs">
          <div>Email: {siteSettings.contact_email || 'hello@elaralearn.edu'}</div>
          <div>Phone: {siteSettings.contact_phone || '+255 712 000 450'}</div>
          <div>Address: {siteSettings.contact_address || 'Dar es Salaam, Tanzania'}</div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="md:col-span-7 bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-4"
      >
        {sent && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Your message has been delivered to our team.</span>
          </div>
        )}
        <input
          type="text"
          required
          value={name ?? ''}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Full Name"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <input
          type="email"
          required
          value={email ?? ''}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <input
          type="text"
          required
          value={subject ?? ''}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <textarea
          rows={4}
          required
          value={message ?? ''}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we help?"
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl theme-accent-btn text-sm font-semibold cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Send Message</span>
        </button>
      </form>
    </div>
  );
};

export const HelpCenterPage: React.FC = () => {
  const { t } = useApp();
  const faqs = [
    {
      q: 'How do I choose from all world languages?',
      a: 'Click the globe button in the top navigation bar or open Settings and press "All Languages" to search and choose your preferred language.',
    },
    {
      q: 'Where are Online Examinations and Past Papers located?',
      a: 'Open Library from the navigation bar and select the "Exams & Quizzes" tab inside the Library.',
    },
    {
      q: 'How do I earn and verify an ELARA LEARN certificate?',
      a: 'Sign in as a student, complete every lesson inside a Tech course, and click "Claim Verified Certificate". Each certificate includes a unique ID and scannable QR code.',
    },
    {
      q: 'How can teachers publish subjects and exam questions?',
      a: 'Register or sign in with a Teacher account and visit the Teachers Portal from the top menu or Profile page.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{t('helpCenter')} & FAQ</h1>
      <div className="space-y-4">
        {faqs.map((item, i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6"
          >
            <div className="flex items-start gap-2.5 font-bold text-base text-[#0A0A0A] dark:text-white mb-2">
              <HelpCircle className="w-5 h-5 theme-accent-text shrink-0 mt-0.5" />
              <span>{item.q}</span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed pl-7">{item.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const {
    user,
    token,
    setUserAuth,
    refreshUserSession,
    navigate,
    language,
    setLanguage,
    openLanguagePicker,
    theme,
    toggleTheme,
    accentColor,
    setAccentColor,
    t,
  } = useApp();

  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [feedPosts, setFeedPosts] = useState<any[]>([]);
  const [followers, setFollowers] = useState<any[]>([]);
  const [following, setFollowing] = useState<any[]>([]);
  const [igTab, setIgTab] = useState<'grid' | 'feed' | 'exams' | 'followers' | 'about'>('grid');
  const [friendsSubTab, setFriendsSubTab] = useState<'followers' | 'following'>('followers');
  const [composerOpen, setComposerOpen] = useState(true);
  const [composerType, setComposerType] = useState<string>('post');
  const [selectedPostModal, setSelectedPostModal] = useState<any | null>(null);
  const [viewMemberId, setViewMemberId] = useState<number | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [schoolName, setSchoolName] = useState(user?.school_name || '');
  const [educationLevel, setEducationLevel] = useState(user?.education_level || '');
  const [combination, setCombination] = useState(user?.combination || '');
  const [avatarBase64, setAvatarBase64] = useState('');
  const [savingMedia, setSavingMedia] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setNickname(user.nickname || '');
      setBio(user.bio || '');
      setPhone(user.phone || '');
      setSchoolName(user.school_name || '');
      setEducationLevel(user.education_level || '');
      setCombination(user.combination || '');
    }
  }, [user]);

  const loadSocialGraph = () => {
    if (!user || !token) return;
    apiRequest<{ posts: any[] }>(`/api/posts?userId=${user.id}`, { token })
      .then((r) => setMyPosts(r.posts || []))
      .catch(() => {});
    apiRequest<{ posts: any[] }>('/api/posts?limit=15', { token })
      .then((r) => setFeedPosts(r.posts || []))
      .catch(() => {});
    apiRequest<{ followers: any[]; following: any[] }>('/api/profile/followers', { token })
      .then((r) => {
        setFollowers(r.followers || []);
        setFollowing(r.following || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSocialGraph();
  }, [user?.id, token]);

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 400;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setAvatarBase64(dataUrl);
        setSavingMedia(true);
        try {
          const res = await apiRequest<{ user: UserSession }>('/api/auth/profile', {
            method: 'PATCH',
            token,
            body: { avatar_base64: dataUrl },
          });
          setUserAuth(res.user, token);
          setAvatarBase64('');
          setProfileMsg(language === 'sw' ? 'Picha ya profile imebadilishwa!' : 'Profile photo updated!');
        } catch (err: any) {
          setProfileMsg(err.message || 'Unable to update photo.');
        } finally {
          setSavingMedia(false);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setProfileMsg('');
    try {
      const res = await apiRequest<{ user: UserSession }>('/api/auth/profile', {
        method: 'PATCH',
        token,
        body: {
          full_name: fullName,
          nickname,
          bio,
          phone,
          school_name: schoolName,
          education_level: educationLevel,
          combination,
          ...(avatarBase64 ? { avatar_base64: avatarBase64 } : {}),
        },
      });
      setUserAuth(res.user, token);
      setAvatarBase64('');
      setEditingProfile(false);
      setProfileMsg(language === 'sw' ? 'Wasifu wako umehifadhiwa!' : 'Profile updated!');
    } catch (err: any) {
      setProfileMsg(err.message || 'Unable to save.');
    }
  };

  const handleToggleFollowPerson = async (targetUserId: number) => {
    if (!token) return;
    try {
      await apiRequest(`/api/community/follow/${targetUserId}`, { method: 'POST', token });
      loadSocialGraph();
      refreshUserSession();
    } catch {
      // ignore
    }
  };

  const handleSlug =
    String(user?.nickname || user?.full_name || 'student')
      .trim()
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9_]+/g, '_') || 'student';
  const firstName = String(user?.full_name || 'Student').split(' ')[0];
  const totalLikesCount =
    Number(user?.account_likes_count || 0) + myPosts.reduce((sum, p) => sum + Number(p.likes_count || 0), 0);
  const examPosts = myPosts.filter((p) => p.post_type === 'exam');

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* INSTAGRAM-STYLE PROFILE & SETTINGS */}
      {user && token ? (
        <div className="space-y-5">
          {/* 1. INSTAGRAM PROFILE HEADER CARD */}
          <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-3xl p-5 sm:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
              {/* Circular Avatar with Instagram Gradient Ring */}
              <div className="relative self-start sm:self-center shrink-0">
                <div
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-full p-[3.5px] shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${accentColor}, #F59E0B, #EC4899)`,
                  }}
                >
                  <div className="w-full h-full rounded-full border-[3px] border-white dark:border-[#141414] bg-white dark:bg-[#141414] overflow-hidden">
                    {avatarBase64 || user.avatar_url ? (
                      <img
                        src={avatarBase64 || user.avatar_url}
                        alt={user.full_name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full text-white flex items-center justify-center text-3xl sm:text-4xl font-extrabold"
                        style={{ backgroundColor: accentColor }}
                      >
                        {user.full_name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                </div>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarFile}
                  className="hidden"
                />

                <button
                  type="button"
                  disabled={savingMedia}
                  onClick={() => avatarInputRef.current?.click()}
                  title={language === 'sw' ? 'Badilisha picha ya profile' : 'Change profile photo'}
                  className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-white dark:bg-[#1E1E1E] text-[#0A0A0A] dark:text-white flex items-center justify-center shadow-md border border-slate-200 dark:border-neutral-700 hover:scale-105 transition-transform cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <span
                  title="Online"
                  className="absolute top-2 right-2 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-[#141414]"
                />
              </div>

              {/* Instagram Username, Actions, Stats Row, Name & Bio */}
              <div className="flex-1 min-w-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-[#0A0A0A] dark:text-white tracking-tight">
                      @{handleSlug}
                    </h1>
                    <VerifiedBadge verified={user.is_verified} size="md" />
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Online</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingProfile((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-neutral-800 text-[#0A0A0A] dark:text-white text-xs font-bold hover:bg-slate-200 dark:hover:bg-neutral-700 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerOpen((v) => !v)}
                      style={{ backgroundColor: accentColor }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                    >
                      <PlusSquare className="w-3.5 h-3.5" />
                      <span>{composerOpen ? (language === 'sw' ? 'Funga Sehemu ya Post' : 'Hide Post Box') : (language === 'sw' ? '+ Posti Sasa' : '+ New Post')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('community', { communityTab: 'students' })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-[#0A0A0A] dark:text-white hover:border-[var(--brand-accent)] cursor-pointer"
                    >
                      <Users className="w-3.5 h-3.5 theme-accent-text" />
                      <span>{language === 'sw' ? 'Wanachama' : 'Members'}</span>
                    </button>
                  </div>
                </div>

                {/* Instagram Horizontal Stats Row: Posts | Followers | Following | Likes */}
                <div className="grid grid-cols-4 gap-2 py-3 px-3 sm:px-4 rounded-2xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200/80 dark:border-neutral-800 text-center">
                  <button
                    type="button"
                    onClick={() => setIgTab('grid')}
                    className="hover:opacity-80 cursor-pointer"
                  >
                    <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                      {myPosts.length}
                    </div>
                    <div className="text-[11px] text-slate-500">{language === 'sw' ? 'posts' : 'posts'}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFriendsSubTab('followers');
                      setIgTab('followers');
                    }}
                    className="hover:opacity-80 cursor-pointer"
                  >
                    <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                      {followers.length || user.followers_count || 0}
                    </div>
                    <div className="text-[11px] text-slate-500">followers</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFriendsSubTab('following');
                      setIgTab('followers');
                    }}
                    className="hover:opacity-80 cursor-pointer"
                  >
                    <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#0A0A0A] dark:text-white">
                      {following.length || user.following_count || 0}
                    </div>
                    <div className="text-[11px] text-slate-500">following</div>
                  </button>
                  <div>
                    <div className="text-base sm:text-lg font-extrabold font-mono tabular-nums theme-accent-text">
                      {totalLikesCount}
                    </div>
                    <div className="text-[11px] text-slate-500">likes</div>
                  </div>
                </div>

                {/* Full Name, Bio, School Details & Mini Follower Strip */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-bold text-[#0A0A0A] dark:text-white">
                      {user.full_name}
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      · {user.role}
                    </span>
                  </div>

                  {user.bio ? (
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {user.bio}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingProfile(true)}
                      className="text-xs font-semibold theme-accent-text hover:underline cursor-pointer"
                    >
                      {language === 'sw' ? '+ Weka Bio yako hapa' : '+ Add a bio'}
                    </button>
                  )}

                  {(user.school_name || user.education_level || user.combination) && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                      {user.school_name && <span>{user.school_name}</span>}
                      {user.education_level && <span>· {user.education_level}</span>}
                      {user.combination && <span>· {user.combination}</span>}
                    </div>
                  )}

                  {followers.length > 0 && (
                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex -space-x-2">
                        {followers.slice(0, 5).map((f) => (
                          <button
                            key={`ig-mini-${f.id}`}
                            type="button"
                            onClick={() => setViewMemberId(Number(f.id))}
                            title={`@${f.nickname || f.full_name}`}
                            className="w-6 h-6 rounded-full border-2 border-white dark:border-[#141414] overflow-hidden bg-slate-200 dark:bg-neutral-800 cursor-pointer"
                          >
                            {f.avatar_url ? (
                              <img src={f.avatar_url} alt={f.full_name} className="w-full h-full object-cover" />
                            ) : (
                              <span
                                className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white"
                                style={{ backgroundColor: accentColor }}
                              >
                                {String(f.full_name || 'U').slice(0, 1).toUpperCase()}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setFriendsSubTab('followers');
                          setIgTab('followers');
                        }}
                        className="text-xs text-slate-500 hover:underline cursor-pointer"
                      >
                        {language === 'sw'
                          ? `Anafuatwa na ${followers[0]?.full_name || ''}${followers.length > 1 ? ` na wengine ${followers.length - 1}` : ''}`
                          : `Followed by ${followers[0]?.full_name || ''}${followers.length > 1 ? ` and ${followers.length - 1} others` : ''}`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {profileMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
                <span>{profileMsg}</span>
                <button type="button" onClick={() => setProfileMsg('')} className="cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* INSTAGRAM HIGHLIGHTS CIRCLES */}
            <div className="flex items-center gap-4 overflow-x-auto pb-1">
              {[
                {
                  id: 'hl-post',
                  label: language === 'sw' ? 'Posti Mpya' : 'Create',
                  icon: PlusSquare,
                  onClick: () => {
                    setComposerType('post');
                    setComposerOpen(true);
                  },
                },
                {
                  id: 'hl-exam',
                  label: language === 'sw' ? 'Mitihani' : 'Exams',
                  icon: FileText,
                  onClick: () => {
                    setComposerType('exam');
                    setComposerOpen(true);
                    setIgTab('exams');
                  },
                },
                {
                  id: 'hl-book',
                  label: language === 'sw' ? 'Vitabu' : 'Books',
                  icon: BookOpen,
                  onClick: () => {
                    setComposerType('book');
                    setComposerOpen(true);
                  },
                },
                {
                  id: 'hl-feed',
                  label: language === 'sw' ? 'Feed Yote' : 'All Feed',
                  icon: List,
                  onClick: () => setIgTab('feed'),
                },
                {
                  id: 'hl-friends',
                  label: 'Followers',
                  icon: Users,
                  onClick: () => setIgTab('followers'),
                },
              ].map((hl) => {
                const HlIcon = hl.icon;
                return (
                  <button
                    key={hl.id}
                    type="button"
                    onClick={hl.onClick}
                    className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                  >
                    <span className="w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 group-hover:scale-105 transition-transform">
                      <span className="w-full h-full rounded-full bg-white dark:bg-[#141414] flex items-center justify-center border-2 border-white dark:border-[#141414]">
                        <HlIcon className="w-5 h-5 text-[#0A0A0A] dark:text-white" />
                      </span>
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{hl.label}</span>
                  </button>
                );
              })}
            </div>

            {/* INSTAGRAM PROFILE NAVIGATION TABS */}
            <div className="pt-1 border-t border-slate-200 dark:border-neutral-800 flex items-center justify-around sm:justify-start overflow-x-auto gap-1 sm:gap-6">
              {(
                [
                  { key: 'grid', label: language === 'sw' ? 'POSTS GRID' : 'POSTS GRID', icon: Grid },
                  { key: 'feed', label: language === 'sw' ? `FEED YOTE (${feedPosts.length})` : `FEED (${feedPosts.length})`, icon: List },
                  { key: 'exams', label: language === 'sw' ? `MITIHANI (${examPosts.length})` : `EXAMS (${examPosts.length})`, icon: FileText },
                  { key: 'followers', label: language === 'sw' ? `FOLLOWERS (${followers.length})` : `FOLLOWERS (${followers.length})`, icon: Users },
                  { key: 'about', label: language === 'sw' ? 'KUHUSU' : 'ABOUT', icon: GraduationCap },
                ] as const
              ).map((tabItem) => {
                const Icon = tabItem.icon;
                const active = igTab === tabItem.key;
                return (
                  <button
                    key={tabItem.key}
                    type="button"
                    onClick={() => setIgTab(tabItem.key)}
                    style={active ? { borderColor: accentColor, color: accentColor } : undefined}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-3 text-[11px] sm:text-xs font-extrabold tracking-wider border-t-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? ''
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0A0A0A] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tabItem.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* INLINE EDIT PROFILE DRAWER */}
          {editingProfile && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-neutral-800">
                <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                  {language === 'sw' ? 'Hariri Profile Yako' : 'Edit Profile'}
                </h2>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="text-xs font-semibold theme-accent-text hover:underline cursor-pointer"
                >
                  {language === 'sw' ? 'Badilisha Picha ya Profile' : 'Change Profile Photo'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={fullName || ''}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={language === 'sw' ? 'Jina Kamili' : 'Full Name'}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="text"
                  value={nickname || ''}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Username / @Nickname"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="text"
                  value={phone || ''}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={language === 'sw' ? 'Namba ya Simu' : 'Phone Number'}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="text"
                  value={schoolName || ''}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder={language === 'sw' ? 'Shule / Chuo' : 'School / Institution'}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="text"
                  value={educationLevel || ''}
                  onChange={(e) => setEducationLevel(e.target.value)}
                  placeholder={language === 'sw' ? 'Ngazi ya Elimu (mfano Form Four)' : 'Education Level'}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
                <input
                  type="text"
                  value={combination || ''}
                  onChange={(e) => setCombination(e.target.value)}
                  placeholder={language === 'sw' ? 'Combination (mfano PCM, PCB, IT)' : 'Combination / Major'}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
                />
              </div>

              <textarea
                rows={2}
                value={bio || ''}
                onChange={(e) => setBio(e.target.value)}
                placeholder={language === 'sw' ? 'Andika Bio yako (Utambulisho mfupi)...' : 'Write your short bio...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0F0F0F] border border-slate-200 dark:border-neutral-700 text-xs"
              />

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-bold cursor-pointer"
                >
                  {language === 'sw' ? 'Hifadhi Mabadiliko' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  {language === 'sw' ? 'Funga' : 'Cancel'}
                </button>
              </div>
            </form>
          )}

          {/* VISIBLE SEHEMU YA KUPOST (INSTAGRAM CREATE POST AREA) */}
          <section className="space-y-3">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.full_name} className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-neutral-700" />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full text-white flex items-center justify-center text-xs font-bold"
                    style={{ backgroundColor: accentColor }}
                  >
                    {user.full_name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="text-sm font-extrabold text-[#0A0A0A] dark:text-white">
                    {language === 'sw' ? `Sehemu ya Kupost (@${handleSlug})` : `Create Instagram Post (@${handleSlug})`}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {language === 'sw'
                      ? `Posti picha, mtihani, kitabu au notes hapa chini, ${firstName}`
                      : `Share photos, exams, books, or study notes right from your profile, ${firstName}`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setComposerType('post');
                    setComposerOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{language === 'sw' ? 'Picha / Posti' : 'Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComposerType('exam');
                    setComposerOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-neutral-800 text-xs font-semibold cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-rose-600" />
                  <span>{language === 'sw' ? 'Mtihani' : 'Exam'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setComposerOpen((v) => !v)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-xs font-bold cursor-pointer"
                >
                  {composerOpen ? (language === 'sw' ? 'Kunja' : 'Collapse') : (language === 'sw' ? 'Fungua' : 'Expand')}
                </button>
              </div>
            </div>

            {composerOpen && (
              <PostComposer
                key={composerType}
                defaultType={composerType}
                onCreated={(newPost) => {
                  setMyPosts((prev) => [newPost, ...prev]);
                  setFeedPosts((prev) => [newPost, ...prev]);
                  refreshUserSession();
                }}
              />
            )}
          </section>

          {/* TAB 1: INSTAGRAM 3-COLUMN GRID + VISIBLE POSTS */}
          {igTab === 'grid' && (
            <section className="space-y-6">
              {/* My Instagram Photo & Post Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                    {language === 'sw' ? `Posti Zako (${myPosts.length})` : `Your Posts Grid (${myPosts.length})`}
                  </h2>
                  {myPosts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIgTab('feed')}
                      className="text-xs font-bold theme-accent-text hover:underline cursor-pointer"
                    >
                      {language === 'sw' ? 'Fungua Feed Kamili →' : 'View Full Feed →'}
                    </button>
                  )}
                </div>

                {myPosts.length === 0 ? (
                  <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 text-center space-y-2">
                    <Camera className="w-7 h-7 mx-auto text-slate-400" />
                    <p className="text-xs text-slate-500">
                      {language === 'sw'
                        ? 'Bado hujatuma posti yako — tumia kisanduku cha kupost hapo juu kuweka picha au mtihani wako wa kwanza!'
                        : 'You have not posted yet — use the post box above to publish your first photo or exam!'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                    {myPosts.map((post) => (
                      <button
                        key={`ig-cell-${post.id}`}
                        type="button"
                        onClick={() => setSelectedPostModal(post)}
                        className="group relative aspect-square rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-slate-100 dark:bg-[#111] text-left cursor-pointer"
                      >
                        {post.image_url ? (
                          <img
                            src={post.image_url}
                            alt={post.title || 'Post'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full p-2.5 sm:p-4 flex flex-col justify-between bg-gradient-to-br from-slate-900 via-[#141414] to-neutral-900 text-white">
                            <span
                              className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md self-start"
                              style={{ backgroundColor: accentColor }}
                            >
                              {post.post_type === 'exam' ? 'EXAM' : post.post_type === 'tech_lesson' ? 'IT' : 'POST'}
                            </span>
                            <div className="space-y-1">
                              <div className="text-xs sm:text-sm font-bold line-clamp-2 leading-snug">{post.title}</div>
                              <div className="hidden sm:block text-[11px] text-slate-300 line-clamp-2">{post.content}</div>
                            </div>
                          </div>
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent text-white flex items-center justify-between text-[10px] sm:text-[11px] font-mono">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3 h-3 fill-white" />
                            {post.likes_count || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" />
                            {Array.isArray(post.comments) ? post.comments.length : 0}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Visible Instagram Posts Feed right underneath so posts are ALWAYS visible */}
              {feedPosts.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">
                      {language === 'sw'
                        ? `Posti za Hivi Karibuni (${feedPosts.length})`
                        : `Instagram Posts Feed (${feedPosts.length})`}
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('community', { communityTab: 'feed' })}
                      className="text-xs font-bold theme-accent-text hover:underline cursor-pointer"
                    >
                      {language === 'sw' ? 'Ona Jamii Yote →' : 'Open Community →'}
                    </button>
                  </div>
                  <div className="space-y-4">
                    {feedPosts.map((post) => (
                      <SocialPostCard
                        key={`ig-feed-${post.id}`}
                        post={post}
                        onUpdated={(upd) => {
                          setFeedPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)));
                          setMyPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)));
                        }}
                        onDeleted={(id) => {
                          setFeedPosts((prev) => prev.filter((p) => Number(p.id) !== id));
                          setMyPosts((prev) => prev.filter((p) => Number(p.id) !== id));
                          refreshUserSession();
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB 2: TIMELINE / FEED VIEW */}
          {igTab === 'feed' && (
            <div className="space-y-4">
              {feedPosts.length === 0 && myPosts.length === 0 ? (
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-10 text-center text-xs text-slate-500">
                  {language === 'sw'
                    ? 'Hakuna posti bado. Tumia sehemu ya kupost hapo juu kuanza!'
                    : 'No posts yet. Use the post box above to share!'}
                </div>
              ) : (
                <div className="space-y-4">
                  {(myPosts.length > 0 ? [...myPosts, ...feedPosts.filter((fp) => !myPosts.some((mp) => mp.id === fp.id))] : feedPosts).map((post) => (
                    <SocialPostCard
                      key={post.id}
                      post={post}
                      onUpdated={(upd) => {
                        setMyPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)));
                        setFeedPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)));
                      }}
                      onDeleted={(id) => {
                        setMyPosts((prev) => prev.filter((p) => Number(p.id) !== id));
                        setFeedPosts((prev) => prev.filter((p) => Number(p.id) !== id));
                        refreshUserSession();
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: EXAMS TAB */}
          {igTab === 'exams' && (
            <section className="space-y-4">
              {examPosts.length === 0 ? (
                <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 text-center space-y-3">
                  <p className="text-xs text-slate-500">
                    {language === 'sw' ? 'Bado hujatuma mtihani wowote.' : 'You have not posted any exams yet.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setComposerType('exam');
                      setComposerOpen(true);
                    }}
                    style={{ backgroundColor: accentColor }}
                    className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                  >
                    {language === 'sw' ? '+ Tuma Mtihani' : '+ Post Exam'}
                  </button>
                </div>
              ) : (
                examPosts.map((post) => (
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
            </section>
          )}

          {/* TAB 4: FOLLOWERS & FOLLOWING */}
          {igTab === 'followers' && (
            <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0F0F0F] rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFriendsSubTab('followers')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      friendsSubTab === 'followers' ? 'theme-accent-bg' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Followers ({followers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFriendsSubTab('following')}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                      friendsSubTab === 'following' ? 'theme-accent-bg' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Following ({following.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('community', { communityTab: 'students' })}
                  className="text-xs font-semibold theme-accent-text hover:underline cursor-pointer"
                >
                  {language === 'sw' ? 'Tafuta Wanachama →' : 'Discover People →'}
                </button>
              </div>

              {(friendsSubTab === 'followers' ? followers : following).length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  {friendsSubTab === 'followers'
                    ? language === 'sw'
                      ? 'Bado hujapata followers.'
                      : 'No followers yet.'
                    : language === 'sw'
                    ? 'Hujamfuata mwanachama yeyote bado.'
                    : 'Not following anyone yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(friendsSubTab === 'followers' ? followers : following).map((f) => (
                    <div
                      key={f.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-neutral-800 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMemberId(Number(f.id))}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <div className="relative shrink-0">
                          {f.avatar_url ? (
                            <img src={f.avatar_url} alt={f.full_name} className="w-12 h-12 rounded-full object-cover" />
                          ) : (
                            <div
                              className="w-12 h-12 rounded-full text-white flex items-center justify-center text-sm font-bold"
                              style={{ backgroundColor: accentColor }}
                            >
                              {String(f.full_name || 'U').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span
                            className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-[#141414] ${
                              f.is_online ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-bold text-[#0A0A0A] dark:text-white truncate">{f.full_name}</span>
                            <VerifiedBadge verified={f.is_verified} />
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            @{f.nickname || String(f.full_name || 'member').trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_')} ·{' '}
                            <span className={f.is_online ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                              {f.is_online ? 'Online' : 'Offline'}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex flex-col gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewMemberId(Number(f.id))}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-[11px] font-bold hover:border-[var(--brand-accent)] cursor-pointer"
                        >
                          View the Post
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFollowPerson(Number(f.id))}
                          style={!f.is_following ? { backgroundColor: accentColor } : undefined}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            f.is_following
                              ? 'bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-slate-200'
                              : 'text-white'
                          }`}
                        >
                          {f.is_following ? 'Following' : 'Follow Back'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 5: ABOUT TAB */}
          {igTab === 'about' && (
            <section className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
                <h2 className="text-base font-extrabold text-[#0A0A0A] dark:text-white">
                  {language === 'sw' ? 'Taarifa za Akaunti' : 'Account Details'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-neutral-800 text-xs font-bold cursor-pointer"
                >
                  {language === 'sw' ? 'Edit Profile' : 'Edit Profile'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <GraduationCap className="w-5 h-5 theme-accent-text shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500">{language === 'sw' ? 'Shule / Chuo' : 'School / Institution'}</div>
                      <div className="font-semibold text-[#0A0A0A] dark:text-white">{user.school_name || '—'}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <BookOpen className="w-5 h-5 theme-accent-text shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500">{language === 'sw' ? 'Ngazi & Masomo' : 'Level & Subjects'}</div>
                      <div className="font-semibold text-[#0A0A0A] dark:text-white">
                        {[user.education_level, user.combination].filter(Boolean).join(' · ') || '—'}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Phone className="w-5 h-5 theme-accent-text shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500">{language === 'sw' ? 'Namba ya Simu' : 'Phone'}</div>
                      <div className="font-semibold font-mono text-[#0A0A0A] dark:text-white">{user.phone || '—'}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 theme-accent-text shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500">{language === 'sw' ? 'Barua Pepe' : 'Email'}</div>
                      <div className="font-semibold text-[#0A0A0A] dark:text-white">{user.email}</div>
                    </div>
                  </div>
                </div>
              </div>
              {!user.is_verified && (
                <div className="pt-3 border-t border-slate-100 dark:border-neutral-800 text-xs text-slate-500">
                  {language === 'sw'
                    ? `Blue Tick: ${myPosts.length}/5 posti · ${totalLikesCount}/10 likes · ${followers.length}/5 followers`
                    : `Verified blue tick unlocks at 5 posts, 10 likes, or 5 followers`}
                </div>
              )}
            </section>
          )}

          {/* Post Lightbox Modal */}
          {selectedPostModal && (
            <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
              <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#141414] rounded-2xl p-2 relative">
                <button
                  type="button"
                  onClick={() => setSelectedPostModal(null)}
                  className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <SocialPostCard
                  post={selectedPostModal}
                  onUpdated={(upd) => {
                    setMyPosts((prev) => prev.map((p) => (p.id === upd.id ? upd : p)));
                    setSelectedPostModal(upd);
                  }}
                  onDeleted={(id) => {
                    setMyPosts((prev) => prev.filter((p) => Number(p.id) !== id));
                    setSelectedPostModal(null);
                    refreshUserSession();
                  }}
                />
              </div>
            </div>
          )}

          <MemberProfileModal
            memberId={viewMemberId}
            onClose={() => setViewMemberId(null)}
            onMemberSync={() => loadSocialGraph()}
          />
        </div>
      ) : (
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
              {language === 'sw' ? 'Ingia kuona Profile Yako Kama Instagram' : 'Sign in for Your Instagram-Style Profile'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {language === 'sw'
                ? 'Utaweza kuona jina lako, @nickname, picha, followers, kuposti mitihani/picha na kuhariri profile.'
                : 'View your photo, @nickname, followers, posts grid, exams, and customize your bio.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('login')}
            className="px-5 py-2.5 rounded-xl theme-accent-btn text-xs font-semibold cursor-pointer"
          >
            {language === 'sw' ? 'Ingia Sasa' : 'Sign In'}
          </button>
        </div>
      )}

      {/* Website Preferences Card */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">{t('websiteColor')}</h2>
          <div className="flex flex-wrap gap-2.5">
            {WEBSITE_COLOR_PALETTE.map((col) => {
              const active = accentColor.toLowerCase() === col.hex.toLowerCase();
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setAccentColor(col.hex)}
                  title={language === 'sw' ? col.nameSw : col.nameEn}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    active ? 'border-[#0A0A0A] dark:border-white' : 'border-slate-200 dark:border-neutral-700'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: col.hex }}
                  >
                    {active && <Check className="w-3 h-3 text-white" />}
                  </span>
                  <span className="text-[#0A0A0A] dark:text-white">
                    {language === 'sw' ? col.nameSw : col.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-neutral-800">
          <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">{t('languagePref')}</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                language === 'en'
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'border-slate-200 dark:border-neutral-700'
              }`}
            >
              🇬🇧 English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('sw')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                language === 'sw'
                  ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                  : 'border-slate-200 dark:border-neutral-700'
              }`}
            >
              🇹🇿 Kiswahili
            </button>
            <button
              type="button"
              onClick={openLanguagePicker}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold border theme-accent-border theme-accent-text hover:opacity-80 cursor-pointer"
            >
              {language === 'sw' ? 'Chagua Kati ya Lugha Zote...' : 'Choose From All Languages...'}
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-neutral-800">
          <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white mb-3">{t('darkMode')}</h2>
          <button
            type="button"
            onClick={toggleTheme}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-sm font-semibold cursor-pointer"
          >
            {theme === 'dark' ? `${t('darkLabel')} (Switch to Light)` : `${t('lightLabel')} (Switch to Dark)`}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AboutAndLegalPage: React.FC<{ mode: 'about' | 'privacy' | 'terms' }> = ({ mode }) => {
  const { t, language } = useApp();
  const content = {
    about: {
      title: t('aboutUs'),
      body:
        language === 'sw'
          ? 'ELARA LEARN ("Jifunze Leo, Jenga Kesho.") ni tovuti ya kawaida na rahisi inayounganisha masomo ya shule na chuo, maktaba ya vitabu, mitihani, ujuzi wa teknolojia, na msaada wa AI kwa lugha zote.'
          : 'ELARA LEARN ("Jifunze Leo, Jenga Kesho.") is a friendly, everyday learning site bringing together school and college subjects, digital books, exams, practical tech skills, and an AI study helper.',
    },
    privacy: {
      title: t('privacyPolicy'),
      body: 'ELARA LEARN collects only essential account, learning progress, and examination history records needed to deliver personalized education and verifiable certificates. Passwords are encrypted using industry-standard cryptographic hashing, and API secrets remain strictly on the server.',
    },
    terms: {
      title: t('termsConditions'),
      body: 'Learners and instructors agree to use ELARA LEARN educational materials, cybersecurity labs, and AI assistance strictly for ethical academic and professional growth in authorized environments.',
    },
  }[mode];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-neutral-800 rounded-2xl p-8 space-y-4">
        <h1 className="text-3xl font-bold text-[#0A0A0A] dark:text-white">{content.title}</h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">{content.body}</p>
      </div>
    </div>
  );
};
